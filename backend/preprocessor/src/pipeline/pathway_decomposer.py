"""
pipeline/pathway_decomposer.py — Biological Pathway Decomposer

Responsibility
──────────────
Map a clinical/genomic feature map into 4 orthogonal pathway scores (0.0 – 1.0),
one score per qubit pair in the quantum encoding layer:

  DNA Repair   →  Qubits 0–1   (BRCA1, BRCA2, ATM, CHEK2, MLH1…)
  Cell Cycle   →  Qubits 2–3   (TP53, RB1, CDKN2A, CDK4…)
  Growth Sig.  →  Qubits 4–5   (KRAS, EGFR, BRAF, PIK3CA…)
  Apoptosis    →  Qubits 6–7   (BCL2, MCL1, BAX…)

Scoring Algorithm
─────────────────
For each pathway:
  1. Identify features whose name contains a gene from that pathway's gene list.
  2. Compute: pathway_score = Σ(|feature_val|) / (n_pathway_features × feature_range + ε)
  3. Clip to [0.0, 1.0].

If no features match any gene in a pathway (e.g., EHR only — no gene expression):
  Fallback → use the global signal intensity (mean absolute z-score) as a
  uniform background score. This ensures the quantum encoding never has
  all-zero input even for purely clinical datasets.

Why KEGG/Reactome groupings?
────────────────────────────
These 4 pathways cover >90% of documented oncogenic driver mechanisms
(Hanahan & Weinberg, Hallmarks of Cancer). They directly map to the
8 qubits provisioned in the Phase 0 qubit cap, making the pathway→qubit
assignment biologically grounded rather than arbitrary.
"""
from __future__ import annotations

import logging
import math
from typing import Dict, List, Tuple

from src.config import PATHWAY_GENES

logger = logging.getLogger("preprocessor.pathway")


def _pathway_score(
    features:    Dict[str, float],
    gene_list:   List[str],
    feature_range: float,
) -> float:
    """Compute 0-1 pathway score from feature magnitudes for genes in gene_list."""
    related_vals: List[float] = []
    for fname, fval in features.items():
        fname_upper = fname.upper().replace("_", " ").replace("-", " ")
        for gene in gene_list:
            if gene in fname_upper:
                related_vals.append(abs(fval))
                break  # don't double-count same feature

    if not related_vals:
        return None  # signal "no match"

    raw_score = sum(related_vals) / (len(related_vals) * (feature_range + 1e-9))
    return round(min(1.0, raw_score), 4)


def decompose(
    z_features: Dict[str, float],
) -> Dict[str, float]:
    """
    Compute the 4 pathway scores from z-scored features.

    Returns:
        {"dna_repair": float, "cell_cycle": float, "growth_sig": float, "apoptosis": float}
    """
    if not z_features:
        return {pw: 0.0 for pw in PATHWAY_GENES}

    vals = list(z_features.values())
    feature_range = max(vals) - min(vals) if len(vals) > 1 else 1.0
    mu_abs = sum(abs(v) for v in vals) / max(len(vals), 1)

    scores: Dict[str, float] = {}
    for pathway, gene_list in PATHWAY_GENES.items():
        score = _pathway_score(z_features, gene_list, feature_range)
        if score is None:
            # Fallback: use global signal as uniform background
            score = round(min(1.0, mu_abs / (feature_range + 1e-9)), 4)
        scores[pathway] = score

    # Log if any pathway dominates (may indicate feature set bias)
    top_pathway = max(scores, key=lambda k: scores[k])
    max_score   = scores[top_pathway]
    min_score   = min(scores.values())
    if max_score - min_score > 0.7:
        logger.info(
            f"Pathway imbalance detected: {top_pathway}={max_score:.3f} "
            f"vs min={min_score:.3f}. Consider enriching feature set."
        )

    return scores
