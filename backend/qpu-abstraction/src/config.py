"""
config.py — QPU Abstraction Layer
Environment-driven typed configuration. All tunable knobs live here;
nothing is hardcoded in application logic.
"""
from __future__ import annotations

import os


class Config:
    # ── Qubit & depth safety caps ────────────────────────────────────────────
    MAX_QUBITS: int = int(os.getenv("MAX_QUBITS", "12"))
    MAX_DEPTH: int = int(os.getenv("MAX_DEPTH", "3"))

    # ── Telemetry thresholds ─────────────────────────────────────────────────
    # Check 2: maximum tolerable pending jobs in the cloud QPU queue
    QPU_MAX_PENDING_JOBS: int = int(os.getenv("QPU_MAX_PENDING_JOBS", "15"))
    # Check 3: maximum tolerable median CNOT error rate
    QPU_MAX_GATE_ERROR: float = float(os.getenv("QPU_MAX_GATE_ERROR", "0.018"))
    # TCP connect timeout in seconds (Check 1)
    QPU_TCP_TIMEOUT: float = float(os.getenv("QPU_TCP_TIMEOUT", "3.0"))

    # ── Cloud QPU credentials (injected via .env / Docker secrets) ────────────
    IBM_QUANTUM_TOKEN: str = os.getenv("IBM_QUANTUM_TOKEN", "")
    IBM_QUANTUM_HOST: str = os.getenv("IBM_QUANTUM_HOST", "ibm-quantum.com")
    IBM_QUANTUM_PORT: int = int(os.getenv("IBM_QUANTUM_PORT", "443"))
    IBM_QUANTUM_BACKEND: str = os.getenv("IBM_QUANTUM_BACKEND", "ibm_brisbane")

    # ── Local simulator ──────────────────────────────────────────────────────
    # "lightning.qubit" (C++ AVX-512) or "default.qubit" (pure-Python fallback)
    LOCAL_DEVICE: str = os.getenv("PENNYLANE_DEVICE", "lightning.qubit")
    LOCAL_DEVICE_FALLBACK: str = "default.qubit"

    # ── Service ──────────────────────────────────────────────────────────────
    HOST: str = os.getenv("QPU_HOST", "0.0.0.0")
    PORT: int = int(os.getenv("QPU_PORT", "8005"))
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "info")

    # ── Execution timeouts ───────────────────────────────────────────────────
    # Maximum seconds to wait for a cloud QPU result before giving up
    CLOUD_QPU_TIMEOUT: float = float(os.getenv("CLOUD_QPU_TIMEOUT", "30.0"))


cfg = Config()
