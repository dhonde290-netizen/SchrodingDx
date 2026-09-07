"""
config.py — Typed environment config for crispr-engine
=======================================================
All configuration is read from environment variables (set via docker-compose / .env).
Import the singleton `cfg` object anywhere in the service.
"""
from __future__ import annotations
import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Config:
    # ── Service ───────────────────────────────────────────────────────────────
    port:       int   = int(os.getenv("PORT", "8002"))
    log_level:  str   = os.getenv("LOG_LEVEL", "info").upper()
    data_dir:   str   = os.getenv("DATA_DIR", "/data")

    # ── NCBI ──────────────────────────────────────────────────────────────────
    ncbi_api_key:  str = os.getenv("NCBI_API_KEY", "")
    ncbi_email:    str = os.getenv("NCBI_EMAIL", "crispr@schrodingdx.ai")

    # ── Redis ─────────────────────────────────────────────────────────────────
    redis_url:    str = os.getenv("REDIS_URL", "redis://redis-cache:6379/1")
    pam_cache_ttl: int = int(os.getenv("PAM_CACHE_TTL", "86400"))

    # ── Upstream services ─────────────────────────────────────────────────────
    mcp_server_url: str = os.getenv("MCP_SERVER_URL", "http://bioinformatics-mcp:8004")

    # ── Model checkpoint paths ────────────────────────────────────────────────
    @property
    def activity_ckpt(self) -> str:
        return os.getenv(
            "ACTIVITY_CKPT_PATH",
            os.path.join(self.data_dir, "checkpoints", "crispr_activity.ckpt"),
        )

    @property
    def repair_ckpt(self) -> str:
        return os.getenv(
            "REPAIR_CKPT_PATH",
            os.path.join(self.data_dir, "checkpoints", "repair_outcome_best.ckpt"),
        )

    @property
    def ot_ensemble_dir(self) -> str:
        return os.getenv(
            "OT_ENSEMBLE_DIR",
            os.path.join(self.data_dir, "v3_ensemble"),
        )

    @property
    def grna_reference_db(self) -> str:
        return os.getenv(
            "GRNA_REFERENCE_DB",
            os.path.join(self.data_dir, "grna", "validated_grna_db.pkl"),
        )

    # ── Pipeline gates ────────────────────────────────────────────────────────
    efficiency_gate:        float = float(os.getenv("TX_EFFICIENCY_GATE", "0.60"))
    off_target_threshold:   float = float(os.getenv("TX_OFF_TARGET_THRESHOLD", "0.35"))
    max_guides:             int   = int(os.getenv("TX_MAX_GUIDES", "5"))
    max_candidates:         int   = int(os.getenv("TX_MAX_CANDIDATES", "20"))
    max_pam_sites:          int   = int(os.getenv("PAM_MAX_SITES", "200"))
    pam_gc_min:             float = float(os.getenv("PAM_GC_MIN", "0.40"))
    pam_gc_max:             float = float(os.getenv("PAM_GC_MAX", "0.70"))

    # ── Off-target scanning ───────────────────────────────────────────────────
    ot_max_mismatches:      int   = int(os.getenv("OT_MAX_MISMATCHES", "4"))
    ot_top_sites:           int   = int(os.getenv("OT_TOP_SITES", "10"))
    ot_warn_threshold:      float = float(os.getenv("OT_WARN_THRESHOLD", "0.10"))


# Singleton — import this everywhere
cfg = Config()
