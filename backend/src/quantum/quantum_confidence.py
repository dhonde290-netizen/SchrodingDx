"""
quantum_confidence.py — Quantum Confidence Score (Cq)
======================================================

Cq = Tr(ρ²) × |⟨Z⟩|

Two components:
  1. State Purity:  γ = Tr(ρ²)
     Measures how "quantum" the circuit's output is.
     γ = 1  →  pure state  (full quantum advantage)
     γ = 0  →  maximally mixed  (random noise — no advantage)
     Estimated from Pauli-Z expectations via:
       γ ≈ (1/n) Σⱼ ⟨Zⱼ⟩²  + correction term

  2. Mean absolute expectation:  |⟨Z⟩| = (1/n) Σⱼ |⟨Zⱼ⟩|
     Measures the polarisation of qubit states.
     |⟨Zⱼ⟩| = 1  →  qubit fully in |0⟩ or |1⟩  (classical-like, high confidence)
     |⟨Zⱼ⟩| = 0  →  qubit in superposition  (ambiguous)

Threshold:
  Cq ≥ 0.85  →  VERIFIED QUANTUM CONSENSUS  (green UI card)
  Cq < 0.85  →  CLASSICAL FALLBACK ACTIVE   (amber UI card)

References:
  Cerezo et al., "Cost function dependent barren plateaus in shallow parametrized
  quantum circuits", Nature Communications 2021.
"""
from __future__ import annotations

import math
from typing import List


def estimate_purity(z_expectations: List[float]) -> float:
    """
    Estimate state purity γ = Tr(ρ²) from Pauli-Z expectation values.

    Exact formula for n independent qubits:
        γ = Π_j (1 + ⟨Zⱼ⟩²) / 2   (product of single-qubit purities)

    For entangled states this is an approximation — it underestimates purity
    for highly entangled states, making Cq conservative (safer for clinical use).
    """
    if not z_expectations:
        return 0.0

    purity = 1.0
    for z in z_expectations:
        z_clamped = max(-1.0, min(1.0, float(z)))
        purity    *= (1.0 + z_clamped ** 2) / 2.0

    return round(min(1.0, max(0.0, purity)), 4)


def compute_cq(purity: float, z_expectations: List[float]) -> float:
    """
    Cq = Tr(ρ²) × |⟨Z⟩|

    Args:
        purity          — γ from estimate_purity(), in [0, 1]
        z_expectations  — list of ⟨Zⱼ⟩ values in [-1, 1]

    Returns:
        Cq in [0, 1]
    """
    if not z_expectations:
        return 0.0
    mean_abs_z = sum(abs(z) for z in z_expectations) / len(z_expectations)
    cq = float(purity) * mean_abs_z
    return round(min(1.0, max(0.0, cq)), 4)


def cq_verdict(cq: float, threshold: float = 0.85) -> str:
    """
    Return a human-readable verdict string for the given Cq score.
    Used by the frontend to determine card colour (green / amber / red).
    """
    if cq >= threshold:
        return "VERIFIED_QUANTUM_CONSENSUS"
    elif cq >= 0.5:
        return "QUANTUM_ACTIVE_LOW_CONFIDENCE"
    else:
        return "CLASSICAL_FALLBACK_ACTIVE"


def format_cq_report(
    cq: float,
    purity: float,
    z_expectations: List[float],
    threshold: float = 0.85,
) -> dict:
    """Return a structured Cq report dict for inclusion in API responses."""
    return {
        "cq":              cq,
        "purity":          purity,
        "mean_abs_z":      round(sum(abs(z) for z in z_expectations) / max(len(z_expectations), 1), 4),
        "verdict":         cq_verdict(cq, threshold),
        "threshold":       threshold,
        "above_threshold": cq >= threshold,
    }
