"""
main.py — Preprocessor FastAPI Entrypoint
==========================================

Internal microservice on port :8003.
Called exclusively by the quantum-gateway (POST /api/ingest).
Never directly exposed to the internet.

Endpoints:
  POST /api/ingest        — Run full preprocessing pipeline, return QASM-ready tensors
  GET  /health            — Liveness probe (Docker health check)
  GET  /readyz            — Readiness probe (waits for VAE warmup)
  POST /api/vae/train     — Offline β-VAE fine-tuning on cohort CSV (background task)
  GET  /api/vae/status    — Training job status

Async strategy:
  The preprocessing pipeline is CPU-bound (no I/O).
  It runs in a ThreadPoolExecutor via asyncio.get_event_loop().run_in_executor()
  so FastAPI's event loop is never blocked.
"""
from __future__ import annotations

import asyncio
import logging
import time
from concurrent.futures import ThreadPoolExecutor
from typing import Optional

import uvicorn
from fastapi import BackgroundTasks, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from src.config       import PORT, LOG_LEVEL
from src.schemas      import (
    IngestRequest, TrainVAERequest,
    PreprocessedResult, HealthResponse, TrainResponse,
)
from src.pipeline.orchestrator import run as preprocess_run
from src.pipeline.vae          import train_online as vae_train_online

# ── Structured logger ────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("preprocessor.api")
_START_TIME = time.time()

# ── Thread pool for CPU-bound preprocessing ──────────────────────────────────
# 4 workers = can preprocess 4 patients concurrently without blocking event loop
_EXECUTOR = ThreadPoolExecutor(max_workers=4, thread_name_prefix="preproc")

# ── VAE training job state (lightweight, single-node Phase 0) ────────────────
_train_job: dict = {"status": "idle", "started_at": None, "result": None}

# ── FastAPI app ──────────────────────────────────────────────────────────────
app = FastAPI(
    title="SchrodingDx — Preprocessor Service",
    version="1.0.0",
    description="KNN Imputation · β-VAE Disentanglement · Angular Encoding · Pathway Decomposition",
    docs_url="/docs",
    redoc_url=None,
)

# CORS: only the quantum-gateway and langgraph-engine may call this service
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://quantum-gateway:8001",
        "http://langgraph-engine:8000",
        "http://localhost:8000",
        "http://localhost:8001",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "X-Request-ID"],
)


# ─────────────────────────────────────────────────────────────────────────────
# Health probes
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/health", response_model=HealthResponse)
async def health():
    """
    Liveness probe — always returns 200 if process is alive.
    Docker health check: GET /health every 10s.
    """
    from src.pipeline.vae import _model_cache
    return HealthResponse(
        status="ok",
        vae_loaded=bool(_model_cache),
        uptime_s=round(time.time() - _START_TIME, 1),
    )


@app.get("/readyz", response_model=HealthResponse)
async def readyz():
    """
    Readiness probe — 200 when ready to serve (VAE models warmed up or gracefully absent).
    Used by Docker Compose depends_on healthcheck before allowing downstream start.
    """
    from src.pipeline.vae import _TORCH_AVAILABLE
    warnings = []
    if not _TORCH_AVAILABLE:
        warnings.append("PyTorch not installed — β-VAE unavailable (raw z-scores used).")
    return HealthResponse(
        status="ready",
        vae_loaded=_TORCH_AVAILABLE,
        uptime_s=round(time.time() - _START_TIME, 1),
        warnings=warnings,
    )


# ─────────────────────────────────────────────────────────────────────────────
# POST /api/ingest — main preprocessing endpoint
# ─────────────────────────────────────────────────────────────────────────────

@app.post("/api/ingest", response_model=PreprocessedResult)
async def ingest(req: IngestRequest):
    """
    Run the full 4-stage preprocessing pipeline on raw clinical or genomic features.
    Returns QASM-ready tensors directly consumable by the qml-engine.

    Latency: ~11–15ms per patient on CPU (β-VAE CPU forward pass: ~0.5ms).
    Concurrency: up to 4 parallel patients via ThreadPoolExecutor.
    """
    logger.info(
        f"POST /api/ingest patient={req.patient_id} modality={req.modality} "
        f"features={len(req.features)} request_id={req.request_id}"
    )

    loop = asyncio.get_event_loop()
    try:
        result: PreprocessedResult = await loop.run_in_executor(
            _EXECUTOR,
            preprocess_run,
            req.patient_id,
            req.modality,
            dict(req.features),   # copy — avoids mutation across threads
            req.request_id,
        )
    except Exception as e:
        logger.exception(f"Preprocessing failed for patient={req.patient_id}")
        raise HTTPException(status_code=500, detail=f"Preprocessing error: {e}")

    if not result.qasm_ready:
        logger.warning(
            f"patient={req.patient_id} result NOT qasm_ready — "
            f"warnings={result.warnings}"
        )

    return result


# ─────────────────────────────────────────────────────────────────────────────
# POST /api/vae/train — offline β-VAE fine-tuning
# ─────────────────────────────────────────────────────────────────────────────

@app.post("/api/vae/train", response_model=TrainResponse)
async def vae_train(req: TrainVAERequest, background_tasks: BackgroundTasks):
    """
    Trigger β-VAE fine-tuning on a cohort CSV from the shared /data volume.
    Runs as a background task — returns immediately with 202-style response.
    Not on the critical inference path.
    """
    global _train_job

    if _train_job["status"] == "running":
        return TrainResponse(
            status="already_running",
            message="A training job is already in progress.",
            epochs_run=0,
            final_loss=0.0,
        )

    _train_job = {"status": "running", "started_at": time.time(), "result": None}

    def _train_bg():
        global _train_job
        try:
            status_msg, epochs_run, final_loss = vae_train_online(
                req.dataset_path, req.n_epochs, req.beta, req.latent_dim
            )
            _train_job["status"] = "done"
            _train_job["result"] = {
                "message": status_msg, "epochs_run": epochs_run, "final_loss": final_loss
            }
        except Exception as e:
            _train_job["status"] = "failed"
            _train_job["result"] = {"message": str(e), "epochs_run": 0, "final_loss": 0.0}

    background_tasks.add_task(_train_bg)

    return TrainResponse(
        status="accepted",
        message=f"β-VAE training started on '{req.dataset_path}' for {req.n_epochs} epochs.",
        epochs_run=0,
        final_loss=0.0,
    )


@app.get("/api/vae/status")
async def vae_status():
    """Return the current training job status."""
    return {
        "status":     _train_job["status"],
        "started_at": _train_job["started_at"],
        "result":     _train_job.get("result"),
        "elapsed_s":  (
            round(time.time() - _train_job["started_at"], 1)
            if _train_job["started_at"] else None
        ),
    }


# ─────────────────────────────────────────────────────────────────────────────
# Startup / Shutdown
# ─────────────────────────────────────────────────────────────────────────────

@app.on_event("startup")
async def _startup():
    logger.info(f"Preprocessor starting on :{PORT}")
    # Warm up VAE with a dummy forward pass so first real request isn't cold
    loop = asyncio.get_event_loop()
    dummy = {"area_worst": 500.0, "radius_worst": 14.0, "concavity_mean": 0.1}
    try:
        await loop.run_in_executor(
            _EXECUTOR, preprocess_run, "_warmup", "clinical", dummy, None
        )
        logger.info("Preprocessor warmup complete.")
    except Exception as e:
        logger.warning(f"Warmup failed (non-fatal): {e}")


@app.on_event("shutdown")
async def _shutdown():
    _EXECUTOR.shutdown(wait=False)
    logger.info("Preprocessor shutting down.")


if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=PORT,
        log_level=LOG_LEVEL,
        workers=1,          # 1 process — parallelism via ThreadPoolExecutor
        reload=False,
    )
