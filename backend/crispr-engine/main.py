"""
main.py — crispr-engine FastAPI entrypoint
==========================================
Exposes 4 routes that the Dx LangGraph Node 7 handoff calls.

Routes
------
  POST  /api/therapeutic/design          — full 6-node Tx pipeline
  GET   /api/therapeutic/health          — liveness probe (Docker + compose)
  GET   /api/therapeutic/status/{task_id} — Redis pipeline progress lookup
  GET   /api/therapeutic/candidates/{task_id} — cached result retrieval

Startup
-------
  - TxOrchestrator instantiated once (all model loads are lazy)
  - Redis connection validated; falls back to in-memory gracefully
  - Model checkpoint directories created if missing
"""
from __future__ import annotations

import logging
import os
import time
from contextlib import asynccontextmanager
from typing import Any, Dict

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from config import cfg
from schemas import (
    TherapeuticDesignRequest,
    TherapeuticDesignResponse,
    HealthResponse,
    StatusResponse,
    ApproveRequest,
    ApproveResponse,
)
from src.pipeline.tx_orchestrator import TxOrchestrator, _redis_get

# ── Logging ───────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=getattr(logging, cfg.log_level, logging.INFO),
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("crispr-engine.api")

_START_TIME = time.time()
_orchestrator: TxOrchestrator | None = None


# ── Lifespan ──────────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    global _orchestrator

    # Ensure checkpoint dirs exist
    os.makedirs(os.path.join(cfg.data_dir, "checkpoints"), exist_ok=True)
    os.makedirs(os.path.join(cfg.data_dir, "v3_ensemble"),  exist_ok=True)

    # Pre-warm orchestrator (lazy model loads happen on first request)
    _orchestrator = TxOrchestrator()
    logger.info("crispr-engine started. Port=%d DataDir=%s", cfg.port, cfg.data_dir)

    yield

    logger.info("crispr-engine shutting down.")
    try:
        from infra.cache.redis_client import close_redis
        await close_redis()
    except Exception:
        pass


# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="SchrodingTx — CRISPR Therapeutic Engine",
    version="1.0.0",
    description="6-Node CRISPR gRNA Design Pipeline (Nodes 7A–7F)",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:8000",          # langgraph-engine (Dx)
        "http://langgraph-engine:8000",   # Docker internal
        "tauri://localhost",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)


# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/api/therapeutic/health", response_model=HealthResponse, tags=["Health"])
async def health() -> HealthResponse:
    """Liveness probe — Docker healthcheck + Dx Node 7 pre-flight."""
    return HealthResponse(
        status="ok",
        service="crispr-engine",
        version="1.0.0",
    )


@app.post(
    "/api/therapeutic/design",
    response_model=TherapeuticDesignResponse,
    tags=["Therapeutic Pipeline"],
)
async def design_therapeutic(request: TherapeuticDesignRequest) -> TherapeuticDesignResponse:
    """
    Full 6-node Tx pipeline:
    PAMScan → gRNADesign → OnTarget → OffTarget → RepairOutcome → Rank

    Returns up to 5 ranked therapeutic guides with full safety metadata.
    """
    if _orchestrator is None:
        raise HTTPException(status_code=503, detail="Orchestrator not initialised")

    logger.info(
        "[API] design request task=%s oncogene=%s delivery=%s",
        request.task_id, request.oncogene, request.delivery_mode,
    )
    return await _orchestrator.run(request)


@app.get(
    "/api/therapeutic/status/{task_id}",
    response_model=StatusResponse,
    tags=["Pipeline Status"],
)
async def pipeline_status(task_id: str) -> StatusResponse:
    """
    Return the current node checkpoint for a running or recently completed pipeline.
    """
    data = await _redis_get(f"tx:{task_id}:node")
    if data is None:
        return StatusResponse(task_id=task_id, found=False)
    import json
    return StatusResponse(task_id=task_id, found=True, data=json.loads(data))


@app.get(
    "/api/therapeutic/candidates/{task_id}",
    response_model=StatusResponse,
    tags=["Pipeline Status"],
)
async def get_candidates(task_id: str) -> StatusResponse:
    """
    Return the cached full result for a completed pipeline run.
    """
    data = await _redis_get(f"tx:{task_id}:result")
    if data is None:
        return StatusResponse(task_id=task_id, found=False)
    import json
    return StatusResponse(task_id=task_id, found=True, data=json.loads(data))


@app.post(
    "/api/therapeutic/approve",
    response_model=ApproveResponse,
    tags=["Therapeutic Pipeline"],
)
async def approve_guide(request: ApproveRequest) -> ApproveResponse:
    """
    Approve a specific candidate guide for a task.
    In a full production environment, this would trigger downstream wet-lab or clinical trial workflows.
    """
    logger.info("Approving guide %s for task %s", request.guide_id, request.task_id)
    
    # In a real scenario, we might update a database record here.
    # We can also store the approved status in Redis.
    from src.pipeline.tx_orchestrator import _redis_set
    await _redis_set(f"tx:{request.task_id}:approved", request.guide_id, expire=86400)
    
    return ApproveResponse(task_id=request.task_id, guide_id=request.guide_id)


@app.get("/api/therapeutic/metrics", tags=["Health"])
async def metrics() -> Dict[str, Any]:
    """Service metadata and uptime (for monitoring)."""
    return {
        "service":     "crispr-engine",
        "uptime_s":    round(time.time() - _START_TIME, 1),
        "data_dir":    cfg.data_dir,
        "gates": {
            "efficiency_gate":      cfg.efficiency_gate,
            "off_target_threshold": cfg.off_target_threshold,
            "max_guides":           cfg.max_guides,
        },
    }


# ── Dev entrypoint ────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=cfg.port,
        log_level=cfg.log_level.lower(),
        reload=False,
    )
