"""
schemas.py — Pydantic v2 request/response schemas for the preprocessor API.

Defines the exact JSON contract between the quantum-gateway → preprocessor.
All downstream consumers (langgraph-engine, qml-engine) trust this schema.
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional, Union
from pydantic import BaseModel, Field, model_validator


# ─────────────────────────────────────────────────────────────────────────────
# Request schemas
# ─────────────────────────────────────────────────────────────────────────────

class IngestRequest(BaseModel):
    """
    POST /api/ingest — raw clinical or genomic feature map.

    `features` is intentionally typed as Dict[str, Any] because clinical data
    arrives as mixed types: float lab values, str rsIDs, int counts, None for
    missing values.  The preprocessor's job is to validate and homogenise.
    """
    patient_id:        str                      = Field(..., min_length=1, max_length=128)
    modality:          str                      = Field(
        default="clinical",
        pattern="^(clinical|rna_seq|multimodal)$",
        description="clinical | rna_seq | multimodal"
    )
    features:          Dict[str, Any]           = Field(..., min_length=1)
    genome_assembly:   str                      = Field(default="hg38")
    desired_repair:    Optional[str]            = Field(
        default=None,
        description="KO | HDR | base_edit — used to label repair outcome downstream"
    )
    request_id:        Optional[str]            = Field(default=None)

    @model_validator(mode="after")
    def check_features_not_all_none(self) -> "IngestRequest":
        non_null = sum(1 for v in self.features.values() if v is not None)
        if non_null == 0:
            raise ValueError("features must contain at least one non-null value")
        return self


class TrainVAERequest(BaseModel):
    """POST /api/vae/train — trigger offline β-VAE fine-tuning on a new cohort."""
    dataset_path:  str   = Field(..., description="Path to CSV on shared /data volume")
    n_epochs:      int   = Field(default=100, ge=1, le=2000)
    beta:          float = Field(default=4.0, ge=0.1, le=20.0)
    latent_dim:    int   = Field(default=8, ge=2, le=64)


# ─────────────────────────────────────────────────────────────────────────────
# Response schemas
# ─────────────────────────────────────────────────────────────────────────────

class PathwayScores(BaseModel):
    dna_repair:  float
    cell_cycle:  float
    growth_sig:  float
    apoptosis:   float


class PreprocessedResult(BaseModel):
    """
    Full output of the preprocessing pipeline.
    Consumed directly by langgraph-engine Node 1 (bypasses its own imputation
    when this payload is present) and by qml-engine's encoding layer.
    """
    patient_id:           str
    modality:             str
    request_id:           Optional[str]

    # Stage 1 — cleaned
    cleaned_features:     Dict[str, float]      = Field(description="After KNN + Winsorize + Z-score")
    imputed_fields:       List[str]             = Field(description="Fields that required imputation")
    winsorized_fields:    List[str]             = Field(description="Fields that hit ±4σ cap")
    warnings:             List[str]

    # Stage 2 — disentangled latent space (β-VAE output)
    latent_vector:        Optional[List[float]] = Field(
        default=None,
        description="β-VAE z vector — orthogonal latent codes [z_cardio, z_oncology, ...]"
    )
    reconstruction_loss:  Optional[float]       = Field(
        default=None,
        description="VAE reconstruction loss — proxy for sample anomaly score"
    )

    # Stage 3 — angular encoding ready for qml-engine
    angular_features:     List[float]           = Field(
        description="arctan(z-score) mapped to [-π/2, π/2] per feature"
    )
    n_qubits:             int                   = Field(
        description="Recommended qubit count: clip(⌈log₂(EffDim)⌉, 4, 12)"
    )
    encoding_strategy:    str                   = Field(
        description="angle | zz_feature_map"
    )
    qasm_ready:           bool                  = Field(
        description="True when angular_features are QASM-safe (finite, in range)"
    )

    # Stage 4 — pathway decomposition
    pathway_scores:       PathwayScores
    clinvar_bypasses:     List[str]             = Field(description="rsIDs that got Δθ = +π/2")

    # Metadata
    pipeline_ms:          float
    vae_available:        bool


class HealthResponse(BaseModel):
    status:       str
    service:      str = "preprocessor"
    version:      str = "1.0.0"
    vae_loaded:   bool
    uptime_s:     float
    warnings:     List[str] = []


class TrainResponse(BaseModel):
    status:       str
    message:      str
    epochs_run:   int
    final_loss:   float
