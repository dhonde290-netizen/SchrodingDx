"""
main.py — QPU Abstraction Layer (FastAPI entrypoint)
====================================================
HTTP API surface for the qpu-abstraction container.

All endpoints are internal-only (no host port exposure).
The qml-engine and langgraph-engine are the only callers.

Endpoints
---------
GET  /health             Docker HEALTHCHECK + readiness probe
GET  /readyz             Strict readiness: fails if PennyLane import broken
POST /api/qpu/telemetry  Run 4 telemetry checks, return TelemetryResult
POST /api/qpu/execute    Execute circuit: telemetry → route → execute → result
"""
from __future__ import annotations

import logging
import os
import sys
import time
from contextlib import asynccontextmanager
from typing import AsyncIterator

import uvicorn
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import cfg
from .schemas import (
    ExecuteCircuitRequest,
    ExecutionResult,
    HealthResponse,
    TelemetryRequest,
    TelemetryResult,
)
from .telemetry_evaluator import evaluate_telemetry
from .circuit_executor import execute_circuit

# ── Logging ───────────────────────────────────────────────────────────────────

logging.basicConfig(
    level=getattr(logging, cfg.LOG_LEVEL.upper(), logging.INFO),
    format="%(asctime)s | %(name)s | %(levelname)s | %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
logger = logging.getLogger("qpu_abstraction")


# ── PennyLane availability probe ───────────────────────────────────────────────

_pennylane_ok = False
_pennylane_device_name = "unavailable"

def _probe_pennylane() -> None:
    global _pennylane_ok, _pennylane_device_name
    try:
        import pennylane as qml  # type: ignore
        dev = qml.device(cfg.LOCAL_DEVICE, wires=2)
        _pennylane_device_name = cfg.LOCAL_DEVICE
        _pennylane_ok = True
        logger.info("PennyLane device '%s' loaded successfully.", cfg.LOCAL_DEVICE)
    except Exception as e:
        logger.warning(
            "Primary device '%s' unavailable (%s); trying '%s'.",
            cfg.LOCAL_DEVICE, e, cfg.LOCAL_DEVICE_FALLBACK,
        )
        try:
            import pennylane as qml  # type: ignore
            qml.device(cfg.LOCAL_DEVICE_FALLBACK, wires=2)
            _pennylane_device_name = cfg.LOCAL_DEVICE_FALLBACK
            _pennylane_ok = True
            logger.info("Fallback device '%s' loaded successfully.", cfg.LOCAL_DEVICE_FALLBACK)
        except Exception as e2:
            logger.error("Both PennyLane devices failed: %s", e2)
            _pennylane_ok = False


# ── Lifespan ───────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Startup: probe PennyLane.  Shutdown: log goodbye."""
    logger.info("qpu-abstraction starting up | MAX_QUBITS=%d | MAX_DEPTH=%d",
                cfg.MAX_QUBITS, cfg.MAX_DEPTH)
    _probe_pennylane()
    if not _pennylane_ok:
        logger.critical("PennyLane unavailable — container will serve 503 on /api/qpu/execute")
    yield
    logger.info("qpu-abstraction shutting down.")


# ── FastAPI app ────────────────────────────────────────────────────────────────

app = FastAPI(
    title="QPU Abstraction Layer",
    description=(
        "Hardware-agnostic quantum circuit execution layer for the "
        "SchrodingDx Hybrid QML Platform.  Implements 4-binary-check "
        "deterministic telemetry (≤10ms) to route circuits to IBM Quantum "
        "cloud QPU or local pennylane-lightning C++ AVX-512 simulator.  "
        "Enforces n≤12 qubit and depth≤3 memory-wall caps at the API boundary."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# Internal network only — CORS locked to crispr-net services
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://langgraph-engine:8000",
        "http://qml-engine",
        "http://quantum-gateway:8001",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


# ── Middleware: request timing ─────────────────────────────────────────────────

@app.middleware("http")
async def add_request_timing(request: Request, call_next):
    t0 = time.perf_counter()
    response = await call_next(request)
    elapsed_ms = (time.perf_counter() - t0) * 1000
    response.headers["X-Response-Time-Ms"] = f"{elapsed_ms:.1f}"
    return response


# ── Health endpoints ───────────────────────────────────────────────────────────

@app.get("/health", response_model=HealthResponse, tags=["Health"])
async def health() -> HealthResponse:
    """
    Liveness probe — always returns 200 if the process is alive.
    Used by Docker HEALTHCHECK and depends_on conditions in docker-compose.
    """
    return HealthResponse(
        status="ok",
        local_device=_pennylane_device_name,
        cloud_qpu_configured=bool(cfg.IBM_QUANTUM_TOKEN),
        max_qubits=cfg.MAX_QUBITS,
        max_depth=cfg.MAX_DEPTH,
    )


@app.get("/readyz", tags=["Health"])
async def readyz() -> JSONResponse:
    """
    Readiness probe — returns 200 only if PennyLane loaded successfully.
    Downstream containers (langgraph-engine) should wait for this before
    sending circuit execution requests.
    """
    if not _pennylane_ok:
        raise HTTPException(
            status_code=503,
            detail="PennyLane is not available. Circuit execution disabled.",
        )
    return JSONResponse({"status": "ready", "device": _pennylane_device_name})


# ── Telemetry endpoint ─────────────────────────────────────────────────────────

@app.post("/api/qpu/telemetry", response_model=TelemetryResult, tags=["QPU"])
async def telemetry_check(_req: TelemetryRequest) -> TelemetryResult:
    """
    Run all 4 deterministic telemetry checks concurrently.

    Called by the qml-engine (Node 4) before routing a batch of circuits
    to understand whether cloud QPU is available for this request window.

    The 4 checks run concurrently via asyncio.gather and complete in ≤ 10ms
    on a healthy network connection.

    Returns `all_pass=true` only when ALL 4 checks pass:
      1. TCP socket to ibm-quantum.com:443
      2. Pending jobs in cloud queue ≤ 15
      3. Median CNOT gate error ≤ 1.8%
      4. No faulty qubits overlapping active circuit wires
    """
    return await evaluate_telemetry()


# ── Circuit execution endpoint ─────────────────────────────────────────────────

@app.post("/api/qpu/execute", response_model=ExecutionResult, tags=["QPU"])
async def execute(req: ExecuteCircuitRequest) -> ExecutionResult:
    """
    Execute a quantum circuit and return expectation values + state purity.

    **Memory-wall enforcement** (checked before any circuit runs):
    - `n_qubits` hard cap: **12**  →  2^12 = 4,096 complex128 ≈ 65 KB
    - `circuit_depth` hard cap: **3**

    **Routing logic**:
    1. Run 4 telemetry checks (≤ 10ms) in background
    2. `all_pass=True` + token configured → dispatch to Cloud QPU (IBM Quantum Runtime)
    3. `all_pass=False` OR no token → use `pennylane-lightning` C++ AVX-512 sim
    4. Cloud QPU timeout or error → automatic fallback to local sim (transparent to caller)

    **Returns**:
    - `expectation_values`: ⟨Zⱼ⟩ ∈ [-1, +1] per qubit (positive = malignancy signal)
    - `state_purity`: Tr(ρ²) ≈ Πⱼ (1 + ⟨Zⱼ⟩²)/2  ∈ [0, 1]
    - `execution_backend`: which backend actually ran the circuit
    - `latency_ms`: wall-clock time for execution (excluding telemetry)
    """
    if not _pennylane_ok:
        raise HTTPException(
            status_code=503,
            detail="PennyLane is not available. Cannot execute quantum circuits.",
        )

    # Extract active wires for Check 4 (faulty qubit overlap)
    active_wires = list(range(req.n_qubits))

    # Run telemetry and execution
    telemetry = await evaluate_telemetry(active_wires=active_wires)
    result = await execute_circuit(req, telemetry)
    return result


# ── Entrypoint ─────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host=cfg.HOST,
        port=cfg.PORT,
        log_level=cfg.LOG_LEVEL,
        loop="asyncio",
    )
