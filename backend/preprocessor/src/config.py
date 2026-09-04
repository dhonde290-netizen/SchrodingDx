"""
config.py — Preprocessor configuration
All values read from environment variables with production-safe defaults.
"""
from __future__ import annotations
import os
import math

# ── Server ────────────────────────────────────────────────────────────────────
PORT: int              = int(os.getenv("PREPROCESSOR_PORT", "8003"))
WORKERS: int           = int(os.getenv("PREPROCESSOR_WORKERS", "1"))
LOG_LEVEL: str         = os.getenv("LOG_LEVEL", "info")

# ── KNN Imputation ────────────────────────────────────────────────────────────
KNN_K: int             = int(os.getenv("KNN_K", "5"))        # k-nearest neighbours
KNN_METRIC: str        = os.getenv("KNN_METRIC", "euclidean")

# ── Winsorization ─────────────────────────────────────────────────────────────
WINSOR_SIGMA: float    = float(os.getenv("WINSOR_SIGMA", "4.0"))  # ±4σ cap

# ── β-VAE ─────────────────────────────────────────────────────────────────────
VAE_LATENT_DIM: int    = int(os.getenv("VAE_LATENT_DIM", "8"))
VAE_BETA: float        = float(os.getenv("VAE_BETA", "4.0"))    # β = 4.0 disentanglement
VAE_EPOCHS: int        = int(os.getenv("VAE_EPOCHS", "100"))
VAE_LR: float          = float(os.getenv("VAE_LR", "1e-3"))
VAE_CKPT_PATH: str     = os.getenv("VAE_CKPT_PATH", "/data/checkpoints/vae_disentangler.pt")

# ── Qubit cap ─────────────────────────────────────────────────────────────────
QB_MIN: int            = int(os.getenv("QPU_QUBITS_MIN", "4"))
QB_MAX: int            = int(os.getenv("QPU_QUBITS_MAX", "12"))

# ── Pathway gene map (KEGG/Reactome groups, frozen for Phase 0) ───────────────
PATHWAY_GENES: dict[str, list[str]] = {
    "dna_repair":  ["BRCA1", "BRCA2", "ATM", "CHEK2", "PALB2", "MLH1", "MSH2", "RAD51", "ERCC1"],
    "cell_cycle":  ["TP53", "RB1", "CDKN2A", "CDK4", "CDK6", "CCND1", "CCNE1", "E2F1"],
    "growth_sig":  ["KRAS", "EGFR", "BRAF", "PIK3CA", "AKT1", "NRAS", "MET", "HER2", "PTEN"],
    "apoptosis":   ["BCL2", "MCL1", "BAX", "BCL2L1", "CASP3", "CASP9", "APAF1", "FAS"],
}

# ── ClinVar known pathogenic variants — bypass list ───────────────────────────
PATHOGENIC_VARIANTS: frozenset[str] = frozenset({
    # BRCA1/2
    "rs28897696", "rs80357382", "rs80357065", "rs1799966", "rs1800561", "rs80357472",
    # TP53
    "rs121913237", "rs730882028", "rs1057519999",
    # KRAS
    "rs121913529", "rs121913530",
    # EGFR
    "rs28929495", "rs121434569",
    # BRAF V600E
    "rs113488022",
})

# ── Biological modality labels ────────────────────────────────────────────────
ENCODING_THRESHOLD_ZZ: int = 6   # use ZZ-Feature Map when n_qubits >= 6
