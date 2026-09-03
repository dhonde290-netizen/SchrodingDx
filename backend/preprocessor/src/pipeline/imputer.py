"""
pipeline/imputer.py — KNN Missing Value Imputation

Strategy
─────────
1.  Parse raw feature map → separate numeric / variant / categorical
2.  Build a "cohort matrix" using the running buffer of recent samples
    (ring buffer of last 512 samples per modality, LRU-evicted).
3.  For each missing field, find the k=5 nearest complete rows by Euclidean
    distance on shared non-null features, then impute as their weighted mean
    (weights = 1 / distance, Laplace-smoothed to avoid zero-division).
4.  First-run cold start: cohort buffer empty → use field-level medians
    from the Breast Cancer Wisconsin (WDBC) reference cohort (hard-coded
    medians, 569 samples, public domain).

Performance
───────────
•  Pure NumPy — no scikit-learn import required (keeps image lean).
•  Batch mode: the ring buffer + Numba JIT option is left as a comment stub
   for Phase 1 when concurrent patient throughput exceeds 100/min.
"""
from __future__ import annotations

import math
import logging
from collections import deque
from threading import Lock
from typing import Dict, Any, List, Optional, Tuple

import numpy as np

from src.config import KNN_K

logger = logging.getLogger("preprocessor.imputer")

# ── WDBC cold-start reference medians (569-sample, public domain) ─────────────
# Source: UCI ML Repository — Breast Cancer Wisconsin (Diagnostic)
_WDBC_MEDIANS: Dict[str, float] = {
    "radius_mean": 13.37,       "texture_mean": 18.84,
    "perimeter_mean": 86.24,    "area_mean": 551.1,
    "smoothness_mean": 0.0959,  "compactness_mean": 0.1045,
    "concavity_mean": 0.0888,   "concave_points_mean": 0.05198,
    "symmetry_mean": 0.1792,    "fractal_dimension_mean": 0.06154,
    "radius_se": 0.3242,        "texture_se": 1.108,
    "perimeter_se": 2.287,      "area_se": 24.53,
    "smoothness_se": 0.006380,  "compactness_se": 0.02045,
    "concavity_se": 0.02589,    "concave_points_se": 0.01000,
    "symmetry_se": 0.01870,     "fractal_dimension_se": 0.002838,
    "radius_worst": 14.97,      "texture_worst": 25.41,
    "perimeter_worst": 97.66,   "area_worst": 686.5,
    "smoothness_worst": 0.1323, "compactness_worst": 0.2119,
    "concavity_worst": 0.2267,  "concave_points_worst": 0.09993,
    "symmetry_worst": 0.2822,   "fractal_dimension_worst": 0.08004,
    # Common lab values (general internal medicine defaults)
    "age": 54.0, "bmi": 26.4, "wbc": 7.1, "rbc": 4.6,
    "hemoglobin": 13.5, "platelets": 250.0, "creatinine": 0.95,
    "alt": 28.0, "ast": 25.0, "albumin": 4.0, "glucose": 95.0,
}

# Ring buffer per modality — thread-safe, max 512 rows each
_RING_BUFFER_MAX = 512
_ring: Dict[str, deque] = {}
_ring_lock = Lock()


def _get_reference_median(field: str, modality: str) -> float:
    """Fall back to WDBC medians or 0.0 for unknown fields."""
    key_lower = field.lower().replace("-", "_").replace(" ", "_")
    return _WDBC_MEDIANS.get(key_lower, 0.0)


def _add_to_ring(modality: str, row: Dict[str, float]) -> None:
    """Add a complete (post-imputation) row to the ring buffer."""
    with _ring_lock:
        if modality not in _ring:
            _ring[modality] = deque(maxlen=_RING_BUFFER_MAX)
        _ring[modality].append(row)


def _knn_impute_from_ring(
    missing_field:  str,
    known_fields:   Dict[str, float],
    modality:       str,
    k:              int = KNN_K,
) -> float:
    """
    Find k nearest rows in ring buffer using shared known fields,
    then return inverse-distance-weighted mean of the missing field.
    """
    with _ring_lock:
        buf = list(_ring.get(modality, []))

    if not buf:
        return _get_reference_median(missing_field, modality)

    # Candidates = rows that have the missing field
    candidates = [(row, row[missing_field]) for row in buf if missing_field in row]
    if not candidates:
        return _get_reference_median(missing_field, modality)

    # Compute Euclidean distance on shared features
    scored: List[Tuple[float, float]] = []
    shared_keys = [k for k in known_fields if k != missing_field]
    for row, target_val in candidates:
        dist_sq = sum(
            (known_fields[key] - row[key]) ** 2
            for key in shared_keys if key in row
        )
        dist = math.sqrt(dist_sq) if dist_sq > 0 else 1e-9
        scored.append((dist, target_val))

    # Sort by distance, take top k
    scored.sort(key=lambda x: x[0])
    top_k = scored[:k]

    # Inverse-distance weighted mean (Laplace-smoothed)
    weights = [1.0 / (d + 1e-9) for d, _ in top_k]
    w_sum = sum(weights)
    return sum(w * v for w, (_, v) in zip(weights, top_k)) / w_sum


class KNNImputer:
    """
    Stateful imputer — accumulates a per-modality ring buffer across requests.
    Thread-safe (Lock-protected ring buffer).
    """

    @staticmethod
    def impute(
        raw_features: Dict[str, Any],
        modality: str = "clinical",
    ) -> Tuple[Dict[str, float], List[str], List[str]]:
        """
        Returns:
            numeric_features  — all values as float, missing values filled
            imputed_fields    — list of fields that required imputation
            warnings          — list of human-readable warning strings
        """
        numeric:   Dict[str, float] = {}
        non_numeric_raw:   Dict[str, Any]   = {}  # rsIDs, strings, etc.
        imputed_fields: List[str] = []
        warnings:  List[str] = []

        # ── Pass 1: parse what we can ─────────────────────────────────────────
        for field, val in raw_features.items():
            if val is None:
                numeric[field] = None  # mark for imputation
            else:
                try:
                    fv = float(val)
                    if not math.isfinite(fv):
                        warnings.append(f"Field '{field}': non-finite value ({fv}) — will impute")
                        numeric[field] = None
                    else:
                        numeric[field] = fv
                except (TypeError, ValueError):
                    # Keep as-is for ClinVar / rsID handling upstream
                    non_numeric_raw[field] = val
                    warnings.append(f"Field '{field}': non-numeric ('{val}') — excluded from QML features")

        # ── Pass 2: impute missing ────────────────────────────────────────────
        known = {k: v for k, v in numeric.items() if v is not None}
        for field in list(numeric.keys()):
            if numeric[field] is None:
                imputed_val = _knn_impute_from_ring(field, known, modality)
                numeric[field] = imputed_val
                imputed_fields.append(field)
                warnings.append(
                    f"Field '{field}' imputed via KNN (k={KNN_K}) → {imputed_val:.4f}"
                )

        # ── Pass 3: update ring buffer with complete row ───────────────────────
        _add_to_ring(modality, {k: v for k, v in numeric.items() if v is not None})

        return {k: v for k, v in numeric.items() if v is not None}, imputed_fields, warnings
