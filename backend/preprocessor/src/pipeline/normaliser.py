"""
pipeline/normaliser.py — Winsorization + Z-Score + Angular Encoding

Three transforms applied in sequence:

  1. Winsorization (±4σ)
     Cap outlier lab values that would otherwise dominate the covariance matrix
     and produce degenerate qubit angles.  σ estimated from the running ring
     buffer or from WDBC reference std-devs.  Cap = clip(x, μ−4σ, μ+4σ).

  2. Z-score normalisation
     μ and σ re-computed post-Winsorization.
     z = (x − μ) / σ.  Now all features are on N(0,1) scale.

  3. Angular encoding: arctan mapping → [-π/2, π/2]
     θ = arctan(z)
     •  Bounded by design — no clipping needed after this step.
     •  Smooth and differentiable for parameter-shift gradient computation.
     •  Directly consumable by pennylane Ry(θ) rotation gates.

ClinVar Bypass (applied after angular encoding):
     If the raw feature map contains a known pathogenic variant rsID, the
     angular value for the corresponding pathway qubit is shifted by +π/2.
     This preserves the causal signal regardless of normalisation.
"""
from __future__ import annotations

import math
import logging
from typing import Dict, List, Tuple

import numpy as np

from src.config import WINSOR_SIGMA, PATHOGENIC_VARIANTS, QB_MIN, QB_MAX, ENCODING_THRESHOLD_ZZ

logger = logging.getLogger("preprocessor.normaliser")


def winsorise(
    features:  Dict[str, float],
    sigma:     float = WINSOR_SIGMA,
) -> Tuple[Dict[str, float], List[str]]:
    """
    Cap each value at μ ± sigma·σ where μ and σ are computed across
    all features in the current sample (per-sample normalisation).

    Returns:
        winsorized_features  — capped dict
        winsorized_fields    — list of field names that were changed
    """
    if len(features) < 2:
        return features, []

    vals = list(features.values())
    mu  = float(np.mean(vals))
    std = float(np.std(vals))

    if std < 1e-9:
        return features, []  # all identical — nothing to cap

    lo, hi = mu - sigma * std, mu + sigma * std
    clipped: Dict[str, float] = {}
    changed: List[str] = []

    for field, val in features.items():
        capped = max(lo, min(hi, val))
        clipped[field] = capped
        if abs(capped - val) > 1e-9:
            changed.append(field)

    return clipped, changed


def z_score(features: Dict[str, float]) -> Dict[str, float]:
    """
    Z-score normalise: z = (x − μ) / σ, σ floored at 1e-9 to avoid division by zero.
    Returns z-scores as a dict (same keys).
    """
    if not features:
        return {}
    vals = list(features.values())
    mu  = float(np.mean(vals))
    std = max(float(np.std(vals)), 1e-9)
    return {k: (v - mu) / std for k, v in features.items()}


def angular_encode(z_features: Dict[str, float]) -> List[float]:
    """
    Map z-scores to angles via arctan: θⱼ = arctan(zⱼ) ∈ (-π/2, π/2).
    Returns ordered list (same insertion order as z_features).
    """
    return [math.atan(z) for z in z_features.values()]


def apply_clinvar_bypass(
    angles:       List[float],
    raw_features: Dict[str, object],
) -> Tuple[List[float], List[str]]:
    """
    Scan the raw feature map for known pathogenic variant rsIDs.
    For each found, shift the FIRST angle by +π/2 (DNA repair qubit).
    Multiple bypasses → multiple shifts, capped at π/2.

    Returns:
        modified_angles    — angles with Δθ applied
        bypassed_variants  — list of rsIDs that triggered the bypass
    """
    bypassed: List[str] = []
    result = list(angles)

    for val in raw_features.values():
        vid = str(val).strip()
        if vid.startswith("rs") and vid in PATHOGENIC_VARIANTS:
            if result:
                result[0] = min(math.pi / 2, result[0] + math.pi / 2)
            bypassed.append(vid)

    return result, bypassed


def recommend_qubits(n_features: int, latent_dim: int = 0) -> Tuple[int, str]:
    """
    Dynamic qubit recommendation:
      n* = clip(⌈log₂(eff_dim)⌉, QB_MIN, QB_MAX)
      eff_dim = min(n_features, latent_dim if latent_dim > 0 else n_features)

    Returns:
        n_qubits          — recommended qubit count
        encoding_strategy — "angle" | "zz_feature_map"
    """
    eff_dim = min(n_features, latent_dim) if latent_dim > 0 else n_features
    if eff_dim < 2:
        eff_dim = 2
    n_q = max(QB_MIN, min(QB_MAX, math.ceil(math.log2(eff_dim))))
    strategy = "zz_feature_map" if n_q >= ENCODING_THRESHOLD_ZZ else "angle"
    return n_q, strategy
