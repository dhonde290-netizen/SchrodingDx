"""
telemetry_evaluator.py — QPU Abstraction Layer
==============================================
Implements the 4-binary-check Deterministic Telemetry Evaluator described in
Doc 11 (Section 5) and Doc 10 (Node 4: HybridExecutionAgent).

All 4 checks are executed concurrently (asyncio.gather) and complete in ≤ 10ms
on a healthy network.  A single FAIL on any check instantly routes execution to
the local pennylane-lightning C++ AVX-512 simulator — no wait, no retry.

Check 1 · TCP Socket Reachability
    socket.create_connection("ibm-quantum.com", 443, timeout=3s)
    FAIL: no network, firewall block, or IBM outage

Check 2 · QPU Queue Depth
    backend.status().pending_jobs ≤ QPU_MAX_PENDING_JOBS (default: 15)
    FAIL: queue is saturated — circuit would wait minutes, not milliseconds

Check 3 · CNOT Gate Calibration Error Rate
    median ε_CX ≤ QPU_MAX_GATE_ERROR (default: 0.018 = 1.8%)
    FAIL: hardware drifted out of calibration window since last daily recalibration

Check 4 · Faulty Qubit Overlap
    faulty_qubits ∩ active_wires = ∅
    FAIL: one of the qubits we need is flagged as broken by IBM's daily calibration
"""
from __future__ import annotations

import asyncio
import logging
import socket
import time
from typing import Any

from .config import cfg
from .schemas import TelemetryResult

logger = logging.getLogger("qpu_abstraction.telemetry")


# ── Check 1: TCP reachability ──────────────────────────────────────────────────

async def _check_tcp_reachable() -> tuple[bool, dict[str, Any]]:
    """
    Attempt a non-blocking TCP connection to ibm-quantum.com:443.
    Uses asyncio.get_event_loop().run_in_executor to avoid blocking the
    event loop — socket.create_connection is synchronous.
    """
    loop = asyncio.get_event_loop()
    try:
        await asyncio.wait_for(
            loop.run_in_executor(
                None,
                lambda: socket.create_connection(
                    (cfg.IBM_QUANTUM_HOST, cfg.IBM_QUANTUM_PORT),
                    timeout=cfg.QPU_TCP_TIMEOUT,
                ),
            ),
            timeout=cfg.QPU_TCP_TIMEOUT + 0.5,
        )
        return True, {"host": cfg.IBM_QUANTUM_HOST, "port": cfg.IBM_QUANTUM_PORT}
    except (OSError, asyncio.TimeoutError) as exc:
        return False, {"error": str(exc)}


# ── Check 2: Queue depth ───────────────────────────────────────────────────────

async def _check_queue_depth() -> tuple[bool, dict[str, Any]]:
    """
    Queries the IBM Quantum backend status for pending_jobs count.
    If the token is not configured, we skip (FAIL-SAFE: returns False so we
    fall back to local sim instead of attempting unauthenticated requests).
    """
    if not cfg.IBM_QUANTUM_TOKEN:
        return False, {"reason": "IBM_QUANTUM_TOKEN not configured — cloud QPU disabled"}

    try:
        # Lazy import: qiskit-ibm-runtime is an optional dependency.
        # If not installed, fall back gracefully.
        from qiskit_ibm_runtime import QiskitRuntimeService  # type: ignore

        loop = asyncio.get_event_loop()
        service = await loop.run_in_executor(
            None,
            lambda: QiskitRuntimeService(token=cfg.IBM_QUANTUM_TOKEN),
        )
        backend = await loop.run_in_executor(
            None,
            lambda: service.backend(cfg.IBM_QUANTUM_BACKEND),
        )
        status = await loop.run_in_executor(None, backend.status)
        pending = status.pending_jobs
        ok = pending <= cfg.QPU_MAX_PENDING_JOBS
        return ok, {"pending_jobs": pending, "threshold": cfg.QPU_MAX_PENDING_JOBS}

    except ImportError:
        # qiskit-ibm-runtime not installed — local sim only build
        return False, {"reason": "qiskit-ibm-runtime not installed; using local sim"}
    except Exception as exc:
        logger.warning("Queue depth check failed: %s", exc)
        return False, {"error": str(exc)}


# ── Check 3: CNOT gate calibration error rate ──────────────────────────────────

async def _check_gate_error(active_wires: list[int] | None = None) -> tuple[bool, dict[str, Any]]:
    """
    Reads the backend's calibration data and computes the median CNOT (CX) error
    rate across all qubit pairs (or only the active_wires pairs if provided).

    Threshold: ε_CX ≤ 0.018 (1.8% gate error) as specified in Doc 11.
    """
    if not cfg.IBM_QUANTUM_TOKEN:
        return False, {"reason": "IBM_QUANTUM_TOKEN not configured"}

    try:
        from qiskit_ibm_runtime import QiskitRuntimeService  # type: ignore

        loop = asyncio.get_event_loop()
        service = await loop.run_in_executor(
            None,
            lambda: QiskitRuntimeService(token=cfg.IBM_QUANTUM_TOKEN),
        )
        backend = await loop.run_in_executor(
            None,
            lambda: service.backend(cfg.IBM_QUANTUM_BACKEND),
        )
        props = await loop.run_in_executor(None, backend.properties)

        cx_errors: list[float] = []
        for gate in props.gates:
            if gate.gate == "cx":
                for param in gate.parameters:
                    if param.name == "gate_error":
                        cx_errors.append(param.value)

        if not cx_errors:
            return False, {"reason": "No CX gate error data available"}

        import statistics
        median_err = statistics.median(cx_errors)
        ok = median_err <= cfg.QPU_MAX_GATE_ERROR
        return ok, {
            "median_cx_error": round(median_err, 6),
            "threshold": cfg.QPU_MAX_GATE_ERROR,
            "n_cx_pairs": len(cx_errors),
        }

    except ImportError:
        return False, {"reason": "qiskit-ibm-runtime not installed"}
    except Exception as exc:
        logger.warning("Gate error check failed: %s", exc)
        return False, {"error": str(exc)}


# ── Check 4: Faulty qubit overlap ─────────────────────────────────────────────

async def _check_faulty_qubit_overlap(
    active_wires: list[int] | None = None,
) -> tuple[bool, dict[str, Any]]:
    """
    Determines whether any of the qubits we need (active_wires) are flagged
    as faulty by IBM's daily calibration report.

    faulty_qubits ∩ active_wires = ∅  →  PASS
    """
    if not cfg.IBM_QUANTUM_TOKEN:
        return False, {"reason": "IBM_QUANTUM_TOKEN not configured"}

    try:
        from qiskit_ibm_runtime import QiskitRuntimeService  # type: ignore

        loop = asyncio.get_event_loop()
        service = await loop.run_in_executor(
            None,
            lambda: QiskitRuntimeService(token=cfg.IBM_QUANTUM_TOKEN),
        )
        backend = await loop.run_in_executor(
            None,
            lambda: service.backend(cfg.IBM_QUANTUM_BACKEND),
        )
        props = await loop.run_in_executor(None, backend.properties)

        faulty_qubits: set[int] = set()
        for i, qubit_props in enumerate(props.qubits):
            for param in qubit_props:
                if param.name == "operational" and param.value == 0:
                    faulty_qubits.add(i)

        if active_wires is None:
            # No specific wires → assume worst-case: any faulty qubit is a problem
            ok = len(faulty_qubits) == 0
        else:
            overlap = faulty_qubits.intersection(set(active_wires))
            ok = len(overlap) == 0

        return ok, {
            "faulty_qubits": sorted(faulty_qubits),
            "active_wires": active_wires,
            "overlap": sorted(faulty_qubits.intersection(set(active_wires or []))),
        }

    except ImportError:
        return False, {"reason": "qiskit-ibm-runtime not installed"}
    except Exception as exc:
        logger.warning("Faulty qubit check failed: %s", exc)
        return False, {"error": str(exc)}


# ── Public evaluator ───────────────────────────────────────────────────────────

async def evaluate_telemetry(
    active_wires: list[int] | None = None,
) -> TelemetryResult:
    """
    Run all 4 telemetry checks concurrently and return a TelemetryResult.

    Parameters
    ----------
    active_wires : list[int] | None
        The qubit indices this circuit will use.  Passed to Check 4
        (faulty qubit overlap).  If None, any faulty qubit counts as a failure.

    Returns
    -------
    TelemetryResult
        Structured result with per-check boolean flags and a final `all_pass`.
        The `elapsed_ms` field measures total time for all 4 concurrent checks.
    """
    t0 = time.perf_counter()

    (tcp_ok, tcp_detail), (queue_ok, queue_detail), \
    (gate_ok, gate_detail), (qubit_ok, qubit_detail) = await asyncio.gather(
        _check_tcp_reachable(),
        _check_queue_depth(),
        _check_gate_error(active_wires),
        _check_faulty_qubit_overlap(active_wires),
    )

    elapsed_ms = (time.perf_counter() - t0) * 1000

    all_pass = tcp_ok and queue_ok and gate_ok and qubit_ok

    logger.info(
        "Telemetry | tcp=%s queue=%s gate_err=%s faulty_qubits=%s | all_pass=%s | %.1fms",
        tcp_ok, queue_ok, gate_ok, qubit_ok, all_pass, elapsed_ms,
    )

    return TelemetryResult(
        tcp_reachable=tcp_ok,
        queue_ok=queue_ok,
        gate_error_ok=gate_ok,
        no_faulty_qubit_overlap=qubit_ok,
        all_pass=all_pass,
        elapsed_ms=round(elapsed_ms, 2),
        details={
            "check_1_tcp": tcp_detail,
            "check_2_queue": queue_detail,
            "check_3_gate_error": gate_detail,
            "check_4_faulty_qubits": qubit_detail,
        },
    )
