"""
circuit_executor.py — QPU Abstraction Layer
===========================================
Executes quantum circuits using one of three backends, selected
by the telemetry_evaluator result:

    PASS  →  ☁️  Cloud QPU   (IBM Quantum Runtime / AWS Braket)
    FAIL  →  ⚡  lightning.qubit  (C++ AVX-512, 35–50ms, 1200+ evals/min)
    ERR   →  🐍  default.qubit   (pure-Python PennyLane fallback)

Memory-wall protection is enforced before any circuit reaches an executor:
    n_qubits ≤ 12  →  2^12 = 4,096 complex128 = ~65 KB state vector
    depth    ≤  3  →  prevents exponential gate-error accumulation on NISQ

The executor computes:
    • Pauli-Z expectation values   ⟨Zⱼ⟩ ∈ [-1, +1]  per qubit
    • State purity estimate        γ = Tr(ρ²) ≈ Π_j (1 + ⟨Zⱼ⟩²) / 2
      (product of single-qubit purities — conservative, underestimates
       for entangled states, which is clinically safe)
"""
from __future__ import annotations

import asyncio
import logging
import time
from typing import Any

from .config import cfg
from .schemas import ExecuteCircuitRequest, ExecutionBackend, ExecutionResult, TelemetryResult

logger = logging.getLogger("qpu_abstraction.executor")


# ── PennyLane device factory ──────────────────────────────────────────────────

def _make_device(n_qubits: int, backend: ExecutionBackend) -> tuple[Any, ExecutionBackend]:
    """
    Construct the PennyLane device for the given backend.
    Falls back through the chain:
        lightning.qubit  →  default.qubit  →  classical_heuristic (rare)
    Returns (device, actual_backend_used).
    """
    import pennylane as qml  # type: ignore

    if backend == ExecutionBackend.CLOUD_QPU:
        # Cloud QPU: construction happens in _run_on_cloud_qpu().
        # This should never be called with CLOUD_QPU — handled separately.
        raise RuntimeError("Use _run_on_cloud_qpu() for cloud execution.")

    device_name = cfg.LOCAL_DEVICE  # "lightning.qubit" by default
    actual_backend = ExecutionBackend.LOCAL_SIM
    try:
        dev = qml.device(device_name, wires=n_qubits)
        return dev, actual_backend
    except Exception as e:
        logger.warning("lightning.qubit unavailable (%s), falling back to default.qubit", e)
        dev = qml.device(cfg.LOCAL_DEVICE_FALLBACK, wires=n_qubits)
        return dev, ExecutionBackend.FALLBACK_SIM


# ── Purity estimator ──────────────────────────────────────────────────────────

def _estimate_purity(expectation_values: list[float]) -> float:
    """
    Conservative product-of-single-qubit-purities estimate.

    γ = Tr(ρ²) ≈ Π_j (1 + ⟨Zⱼ⟩²) / 2

    This underestimates purity for entangled states (the cross-terms
    of Tr(ρ²) are dropped), which is intentionally conservative — we
    prefer to underestimate confidence than overestimate it.

    Returns a float in [0, 1].  The value for a perfectly pure single-qubit
    state with |⟨Z⟩| = 1 is 1.0; for a maximally mixed state 0.5^n_qubits.
    We clamp to [0, 1] as a safety rail.
    """
    purity = 1.0
    for ev in expectation_values:
        purity *= (1.0 + ev ** 2) / 2.0
    return float(max(0.0, min(1.0, purity)))


# ── Local simulation execution ────────────────────────────────────────────────

async def _run_on_local_sim(
    req: ExecuteCircuitRequest,
) -> tuple[list[float], float, ExecutionBackend]:
    """
    Execute the circuit on the local PennyLane simulator and return
    (expectation_values, state_purity, actual_backend).

    The QASM circuit is re-built from angular features using the
    angle-embedding or ZZ-feature-map strategy inferred from req.encoding.
    We don't parse the raw QASM string on local sim — we rebuild it
    from features for correctness and speed.
    """
    import pennylane as qml  # type: ignore
    import numpy as np

    dev, actual_backend = await asyncio.get_event_loop().run_in_executor(
        None, lambda: _make_device(req.n_qubits, ExecutionBackend.LOCAL_SIM)
    )

    features = req.features or [0.0] * req.n_qubits
    # Pad / truncate features to n_qubits
    if len(features) < req.n_qubits:
        features = features + [0.0] * (req.n_qubits - len(features))
    features = features[: req.n_qubits]
    features_arr = np.array(features, dtype=float)

    @qml.qnode(dev)
    def _angle_embedding_circuit(feats):
        """Angle embedding: Ry(arctan(x_j))|0⟩ on each qubit + SEL ansatz."""
        import numpy as _np
        # Encode
        for j in range(req.n_qubits):
            qml.RY(_np.arctan(feats[j]), wires=j)
        # Entangling layers (Strongly Entangling Layers, depth = circuit_depth)
        if req.n_qubits > 1:
            for _ in range(req.circuit_depth):
                for j in range(req.n_qubits):
                    qml.CNOT(wires=[j, (j + 1) % req.n_qubits])
                for j in range(req.n_qubits):
                    qml.RY(feats[j] * 0.5, wires=j)
        return [qml.expval(qml.PauliZ(j)) for j in range(req.n_qubits)]

    @qml.qnode(dev)
    def _zz_feature_map_circuit(feats):
        """ZZ-Feature Map: second-order Pauli expansion + CNOT cross-terms."""
        import numpy as _np
        n = req.n_qubits
        # First-order H + Rz
        for j in range(n):
            qml.Hadamard(wires=j)
            qml.RZ(feats[j], wires=j)
        # Second-order ZZ cross-terms
        for j in range(n):
            for k in range(j + 1, min(n, j + 3)):  # local coupling only
                angle = (_np.pi - feats[j]) * (_np.pi - feats[k])
                qml.CNOT(wires=[j, k])
                qml.RZ(angle, wires=k)
                qml.CNOT(wires=[j, k])
        # Depth repetitions
        for _ in range(req.circuit_depth - 1):
            for j in range(n):
                qml.RY(feats[j] * 0.3, wires=j)
            for j in range(n - 1):
                qml.CNOT(wires=[j, j + 1])
        return [qml.expval(qml.PauliZ(j)) for j in range(n)]

    loop = asyncio.get_event_loop()

    from .schemas import CircuitEncoding
    if req.encoding == CircuitEncoding.ZZ_FEATURE_MAP:
        raw_evs = await loop.run_in_executor(
            None, lambda: _zz_feature_map_circuit(features_arr)
        )
    else:
        raw_evs = await loop.run_in_executor(
            None, lambda: _angle_embedding_circuit(features_arr)
        )

    # Ensure Python list of floats
    evs = [float(v) for v in raw_evs]
    purity = _estimate_purity(evs)
    return evs, purity, actual_backend


# ── Cloud QPU execution ────────────────────────────────────────────────────────

async def _run_on_cloud_qpu(
    req: ExecuteCircuitRequest,
) -> tuple[list[float], float, ExecutionBackend]:
    """
    Dispatch the circuit to IBM Quantum Runtime using Qiskit Sampler.
    Falls back to local sim on any error or timeout.
    Returns (expectation_values, state_purity, actual_backend).
    """
    try:
        from qiskit_ibm_runtime import QiskitRuntimeService, SamplerV2 as Sampler  # type: ignore
        from qiskit import QuantumCircuit  # type: ignore
        from qiskit.qasm3 import loads as qasm3_loads  # type: ignore

        loop = asyncio.get_event_loop()

        def _dispatch():
            service = QiskitRuntimeService(token=cfg.IBM_QUANTUM_TOKEN)
            backend = service.backend(cfg.IBM_QUANTUM_BACKEND)
            qc: QuantumCircuit = qasm3_loads(req.qasm_circuit)
            qc.measure_all()
            sampler = Sampler(mode=backend)
            job = sampler.run([qc], shots=max(req.shots, 1024))
            result = job.result()
            counts_raw = result[0].data.meas.get_counts()
            n = req.n_qubits
            evs: list[float] = []
            total = sum(counts_raw.values())
            for j in range(n):
                # ⟨Zⱼ⟩ from bitstring counts
                z_exp = sum(
                    (1 if ((int(bits, 2) >> j) & 1) == 0 else -1) * cnt
                    for bits, cnt in counts_raw.items()
                ) / total
                evs.append(float(z_exp))
            return evs

        evs = await asyncio.wait_for(
            loop.run_in_executor(None, _dispatch),
            timeout=cfg.CLOUD_QPU_TIMEOUT,
        )
        purity = _estimate_purity(evs)
        return evs, purity, ExecutionBackend.CLOUD_QPU

    except Exception as exc:
        logger.warning(
            "Cloud QPU execution failed (%s); falling back to local sim.", exc
        )
        return await _run_on_local_sim(req)


# ── Public entry point ─────────────────────────────────────────────────────────

async def execute_circuit(
    req: ExecuteCircuitRequest,
    telemetry: TelemetryResult,
) -> ExecutionResult:
    """
    Main dispatch logic:
        telemetry.all_pass=True   →  attempt cloud QPU (with local fallback)
        telemetry.all_pass=False  →  directly use local pennylane-lightning sim

    Parameters
    ----------
    req         Validated circuit execution request.
    telemetry   Pre-computed telemetry result from evaluate_telemetry().

    Returns
    -------
    ExecutionResult with expectation_values, state_purity, backend used, latency.
    """
    t0 = time.perf_counter()
    error_msg: str | None = None

    if telemetry.all_pass and cfg.IBM_QUANTUM_TOKEN:
        logger.info("task_id=%s | Telemetry PASS → dispatching to Cloud QPU", req.task_id)
        evs, purity, backend_used = await _run_on_cloud_qpu(req)
        # If cloud fell back, note it
        if backend_used != ExecutionBackend.CLOUD_QPU:
            error_msg = "Cloud QPU execution failed; fell back to local simulator."
    else:
        reason = "no token" if not cfg.IBM_QUANTUM_TOKEN else "telemetry FAIL"
        logger.info(
            "task_id=%s | %s → using local pennylane-lightning sim", req.task_id, reason
        )
        evs, purity, backend_used = await _run_on_local_sim(req)

    latency_ms = (time.perf_counter() - t0) * 1000
    logger.info(
        "task_id=%s | backend=%s | ⟨Z⟩=%s | purity=%.3f | %.1fms",
        req.task_id, backend_used.value, [round(v, 4) for v in evs], purity, latency_ms,
    )

    return ExecutionResult(
        task_id=req.task_id,
        expectation_values=evs,
        state_purity=round(purity, 6),
        execution_backend=backend_used,
        telemetry=telemetry,
        latency_ms=round(latency_ms, 2),
        error_message=error_msg,
    )
