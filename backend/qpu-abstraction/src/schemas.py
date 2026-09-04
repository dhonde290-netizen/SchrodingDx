"""
schemas.py — QPU Abstraction Layer
Pydantic v2 request/response models for all API endpoints.
Strict typing prevents malformed QASM or out-of-bound qubit counts
from ever reaching the circuit executor.
"""
from __future__ import annotations

from enum import Enum
from typing import Any

from pydantic import BaseModel, Field, field_validator


# ── Enums ─────────────────────────────────────────────────────────────────────

class ExecutionBackend(str, Enum):
    CLOUD_QPU = "cloud_qpu"
    LOCAL_SIM = "local_sim"  # pennylane-lightning C++ AVX-512
    FALLBACK_SIM = "fallback_sim"  # default.qubit pure-Python


class CircuitEncoding(str, Enum):
    ANGLE = "angle"
    ZZ_FEATURE_MAP = "zz_feature_map"


# ── Requests ──────────────────────────────────────────────────────────────────

class ExecuteCircuitRequest(BaseModel):
    """
    Sent by qml-engine (Node 4 HybridExecutionAgent) to execute a quantum circuit.

    Fields
    ------
    task_id         Correlates this request to a QuantumDiseaseState checkpoint.
    qasm_circuit    OpenQASM 3.0 source string.  The container validates syntax
                    before execution and returns 422 on malformed input.
    n_qubits        Number of qubits in the circuit.  Hard-capped at MAX_QUBITS=12
                    at the API boundary — any value above is rejected with 400.
    circuit_depth   Number of entangling layers.  Hard-capped at MAX_DEPTH=3.
    features        Pre-encoded angular features (arctan-scaled).  Used to inject
                    Ry(θ) rotation angles when re-running the circuit with
                    parameter-shift for Q-XAI attribution.
    shots           Number of measurement shots for sampling backends.
                    0 means analytical (exact statevector).
    encoding        Encoding strategy — informs which observables to measure.
    """
    task_id: str = Field(..., min_length=1, max_length=128)
    qasm_circuit: str = Field(..., min_length=1)
    n_qubits: int = Field(..., ge=1, le=12)
    circuit_depth: int = Field(..., ge=1, le=3)
    features: list[float] = Field(default_factory=list)
    shots: int = Field(default=0, ge=0, le=10_000)
    encoding: CircuitEncoding = CircuitEncoding.ANGLE

    @field_validator("n_qubits")
    @classmethod
    def cap_qubits(cls, v: int) -> int:
        if v > 12:
            raise ValueError(f"n_qubits={v} exceeds the hard memory-wall cap of 12. "
                             "State vector would require >65 KB, causing OOM on batched inference.")
        return v

    @field_validator("circuit_depth")
    @classmethod
    def cap_depth(cls, v: int) -> int:
        if v > 3:
            raise ValueError(f"circuit_depth={v} exceeds max depth of 3. "
                             "Deeper circuits hit exponential gate-error accumulation on NISQ hardware.")
        return v


class TelemetryRequest(BaseModel):
    """Trigger an explicit telemetry check (used by qml-engine before deciding routing)."""
    pass


# ── Responses ─────────────────────────────────────────────────────────────────

class TelemetryResult(BaseModel):
    """
    Result of the 4-binary-check cloud QPU telemetry evaluation.
    All 4 checks must PASS for cloud dispatch; any FAIL triggers local sim.
    """
    tcp_reachable: bool = Field(description="Check 1: TCP socket to ibm-quantum.com:443")
    queue_ok: bool = Field(description="Check 2: pending_jobs ≤ QPU_MAX_PENDING_JOBS")
    gate_error_ok: bool = Field(description="Check 3: median ε_CX ≤ QPU_MAX_GATE_ERROR (1.8%)")
    no_faulty_qubit_overlap: bool = Field(description="Check 4: faulty_qubits ∩ active_wires = ∅")
    all_pass: bool = Field(description="True only when all 4 checks pass")
    elapsed_ms: float = Field(description="Total time for all 4 checks in milliseconds")
    details: dict[str, Any] = Field(default_factory=dict, description="Diagnostic info per check")


class ExecutionResult(BaseModel):
    """
    Returned to the qml-engine after circuit execution.

    Fields
    ------
    task_id              Correlates back to QuantumDiseaseState.
    expectation_values   ⟨Zⱼ⟩ ∈ [-1, +1] for each qubit j.
                         Positive → spin-up (malignancy signal).
                         Negative → spin-down (healthy signal).
    state_purity         Tr(ρ²) estimate ∈ [0, 1].
                         1.0 = pure state (no noise).
                         < 0.5 = highly mixed (noisy hardware).
    execution_backend    Which backend actually ran the circuit.
    telemetry            Full 4-check result (for logging / audit).
    latency_ms           Wall-clock time for circuit execution only (excluding telemetry).
    error_message        Set only on partial failure (e.g., cloud timeout → local retry).
    """
    task_id: str
    expectation_values: list[float]
    state_purity: float = Field(ge=0.0, le=1.0)
    execution_backend: ExecutionBackend
    telemetry: TelemetryResult
    latency_ms: float
    error_message: str | None = None


class HealthResponse(BaseModel):
    status: str
    local_device: str
    cloud_qpu_configured: bool
    max_qubits: int
    max_depth: int
