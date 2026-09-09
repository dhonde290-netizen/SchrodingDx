"""
schemas.py — Pydantic v2 schemas for crispr-engine
====================================================
Shared between main.py (FastAPI request/response validation)
and tx_orchestrator.py (internal pipeline state).
"""
from __future__ import annotations
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, field_validator


# ── Inbound (from Dx Node 7 handoff) ─────────────────────────────────────────

class TherapeuticDesignRequest(BaseModel):
    """POST /api/therapeutic/design — sent by langgraph_qml Node 7."""
    source:               str   = Field(default="early_detection")
    task_id:              str   = Field(..., description="Dx pipeline task_id")
    oncogene:             str   = Field(..., description="HGNC gene symbol, e.g. KRAS")
    disease_probability:  float = Field(..., ge=0.0, le=1.0)
    disease_category:     str   = Field(default="oncology")
    delivery_mode:        str   = Field(default="LNP",
                                        description="LNP | AAV | RNP | electroporation")
    nuclease_mode:        str   = Field(default="single",
                                        description="single | dual | nickase | base_editor")
    pam_type:             str   = Field(default="CASCADE",
                                        description="NGG | NAG | NG | SpRY | CASCADE")
    tissue_type:          Optional[str] = Field(default=None)

    @field_validator("oncogene")
    @classmethod
    def upper_gene(cls, v: str) -> str:
        return v.upper().strip()

    @field_validator("delivery_mode")
    @classmethod
    def validate_delivery(cls, v: str) -> str:
        allowed = {"LNP", "AAV", "RNP", "electroporation"}
        if v not in allowed:
            raise ValueError(f"delivery_mode must be one of {allowed}")
        return v


# ── Per-guide output ──────────────────────────────────────────────────────────

class RepairOutcomes(BaseModel):
    nhej_prob:        float
    hdr_prob:         float
    mmej_prob:        float
    other_prob:       float
    frameshift_prob:  float
    deletion_size_est: float
    preferred_pathway: str    # "HDR" | "NHEJ" | "MMEJ"


class TherapeuticGuide(BaseModel):
    rank:               int
    sequence:           str      # 20 nt protospacer
    pam:                str      # 3 nt PAM sequence
    strand:             str      # "+" | "-"
    position:           int      # 0-indexed on scanned strand
    gc_pct:             float    # GC fraction [0,1]
    on_target_eff:      float    # CRISPRActivityModel score [0,1]
    off_target_risk:    float    # max off-target cleavage prob [0,1]
    off_target_sites:   int      # count of sites above 10% cleavage
    repair_outcomes:    RepairOutcomes
    composite_score:    float    # 0.4×on_target + 0.35×(1-off_target) + 0.25×repair


# ── Pipeline outbound ─────────────────────────────────────────────────────────

class TherapeuticDesignResponse(BaseModel):
    task_id:             str
    oncogene:            str
    pipeline_status:     str     # "success" | "partial" | "no_candidates" | "error"
    pam_used:            str     # resolved PAM type
    sites_scanned:       int
    candidates_screened: int
    therapeutic_guides:  List[TherapeuticGuide]
    efficiency_warning:  Optional[str] = None
    errors:              List[str]     = Field(default_factory=list)
    wall_ms:             float         = 0.0


class HealthResponse(BaseModel):
    status:  str = "ok"
    service: str = "crispr-engine"
    version: str = "1.0.0"


class StatusResponse(BaseModel):
    task_id: str
    found:   bool
    data:    Optional[Dict[str, Any]] = None


class ApproveRequest(BaseModel):
    task_id: str = Field(..., description="The task ID associated with the candidates")
    guide_id: str = Field(..., description="The ID or sequence of the guide to approve")


class ApproveResponse(BaseModel):
    status: str = "success"
    task_id: str
    guide_id: str
    message: str = "Guide approved successfully"
