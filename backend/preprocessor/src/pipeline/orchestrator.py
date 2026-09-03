"""
pipeline/orchestrator.py — Preprocessing Pipeline Orchestrator

Runs the 4 preprocessing stages in sequence and collects timing metrics.
Called by the FastAPI handler; returns a PreprocessedResult.

Stages (all synchronous — CPU-bound, no I/O):
  Stage 1 · KNNImputer          ~8–12ms
  Stage 2 · Winsorization + Z-score + Angular encoding  ~2ms
  Stage 3 · β-VAE disentanglement  ~0.5ms (CPU, single forward pass)
  Stage 4 · Pathway decomposition   ~0.5ms

Total: ~11–15ms per patient sample.
"""
from __future__ import annotations

import logging
import time
import math
from typing import Dict, Any

from src.pipeline.imputer           import KNNImputer
from src.pipeline.normaliser        import winsorise, z_score, angular_encode, apply_clinvar_bypass, recommend_qubits
from src.pipeline.vae               import encode as vae_encode
from src.pipeline.pathway_decomposer import decompose as pathway_decompose
from src.schemas                    import PreprocessedResult, PathwayScores

logger = logging.getLogger("preprocessor.orchestrator")


def run(
    patient_id:   str,
    modality:     str,
    raw_features: Dict[str, Any],
    request_id:   str | None = None,
) -> PreprocessedResult:
    """
    Full preprocessing pipeline → PreprocessedResult.
    All stages are CPU-bound; this function is synchronous and safe to
    call from asyncio via run_in_executor.
    """
    t0 = time.perf_counter()
    all_warnings = []

    # ── Stage 1: KNN Imputation ───────────────────────────────────────────────
    t1 = time.perf_counter()
    cleaned, imputed_fields, imp_warnings = KNNImputer.impute(raw_features, modality)
    all_warnings.extend(imp_warnings)
    logger.debug(f"[{patient_id}] Stage1 impute done in {(time.perf_counter()-t1)*1000:.1f}ms "
                 f"({len(imputed_fields)} imputed)")

    if not cleaned:
        # Nothing to work with — return minimal result
        return PreprocessedResult(
            patient_id=patient_id,
            modality=modality,
            request_id=request_id,
            cleaned_features={},
            imputed_fields=imputed_fields,
            winsorized_fields=[],
            warnings=["No numeric features found — cannot preprocess."],
            latent_vector=None,
            reconstruction_loss=None,
            angular_features=[],
            n_qubits=4,
            encoding_strategy="angle",
            qasm_ready=False,
            pathway_scores=PathwayScores(dna_repair=0.0, cell_cycle=0.0, growth_sig=0.0, apoptosis=0.0),
            clinvar_bypasses=[],
            pipeline_ms=round((time.perf_counter() - t0) * 1000, 2),
            vae_available=False,
        )

    # ── Stage 2a: Winsorization ───────────────────────────────────────────────
    t2 = time.perf_counter()
    winsorized, winsorized_fields = winsorise(cleaned)
    if winsorized_fields:
        all_warnings.append(f"Winsorized {len(winsorized_fields)} outlier field(s): {winsorized_fields}")

    # ── Stage 2b: Z-score ─────────────────────────────────────────────────────
    z_features = z_score(winsorized)

    # ── Stage 2c: Angular encoding ────────────────────────────────────────────
    angles_raw = angular_encode(z_features)
    logger.debug(f"[{patient_id}] Stage2 normalise done in {(time.perf_counter()-t2)*1000:.1f}ms")

    # ── Stage 2d: ClinVar bypass ──────────────────────────────────────────────
    angles, bypassed = apply_clinvar_bypass(angles_raw, raw_features)
    if bypassed:
        all_warnings.append(f"ClinVar bypass applied for variants: {bypassed}")

    # ── Stage 3: β-VAE disentanglement ───────────────────────────────────────
    t3 = time.perf_counter()
    latent_vec, recon_loss = vae_encode(winsorized)
    vae_available = latent_vec is not None
    logger.debug(f"[{patient_id}] Stage3 VAE done in {(time.perf_counter()-t3)*1000:.1f}ms "
                 f"vae_available={vae_available}")

    # ── Stage 4: Pathway decomposition ───────────────────────────────────────
    t4 = time.perf_counter()
    pathway_scores = pathway_decompose(z_features)
    logger.debug(f"[{patient_id}] Stage4 pathways done in {(time.perf_counter()-t4)*1000:.1f}ms")

    # ── Qubit recommendation ──────────────────────────────────────────────────
    latent_dim = len(latent_vec) if latent_vec else 0
    n_qubits, encoding_strategy = recommend_qubits(len(cleaned), latent_dim)

    # ── QASM safety check ─────────────────────────────────────────────────────
    qasm_ready = (
        bool(angles)
        and all(math.isfinite(a) for a in angles)
        and all(-math.pi / 2 <= a <= math.pi / 2 for a in angles)
    )
    if not qasm_ready:
        all_warnings.append("Angular features failed QASM safety check — "
                            "contains non-finite or out-of-range values.")

    pipeline_ms = round((time.perf_counter() - t0) * 1000, 2)
    logger.info(f"[{patient_id}] Preprocessing complete in {pipeline_ms}ms "
                f"features={len(cleaned)} n_qubits={n_qubits} "
                f"strategy={encoding_strategy} vae={vae_available} "
                f"bypasses={bypassed}")

    return PreprocessedResult(
        patient_id=patient_id,
        modality=modality,
        request_id=request_id,
        cleaned_features=winsorized,
        imputed_fields=imputed_fields,
        winsorized_fields=winsorized_fields,
        warnings=all_warnings,
        latent_vector=latent_vec,
        reconstruction_loss=recon_loss,
        angular_features=[round(a, 6) for a in angles],
        n_qubits=n_qubits,
        encoding_strategy=encoding_strategy,
        qasm_ready=qasm_ready,
        pathway_scores=PathwayScores(
            dna_repair=pathway_scores.get("dna_repair", 0.0),
            cell_cycle=pathway_scores.get("cell_cycle", 0.0),
            growth_sig=pathway_scores.get("growth_sig", 0.0),
            apoptosis=pathway_scores.get("apoptosis", 0.0),
        ),
        clinvar_bypasses=bypassed,
        pipeline_ms=pipeline_ms,
        vae_available=vae_available,
    )
