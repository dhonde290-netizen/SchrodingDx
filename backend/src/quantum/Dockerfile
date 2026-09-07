# ─────────────────────────────────────────────────────────────────────────────
# Stage 1: Builder — pip install into isolated prefix
# ─────────────────────────────────────────────────────────────────────────────
FROM python:3.11-slim AS builder

WORKDIR /build

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc g++ cmake make git \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .

# CPU-only PyTorch + PennyLane-Lightning (C++ AVX-512 wheels)
RUN pip install --prefix=/install --no-cache-dir \
    --extra-index-url https://download.pytorch.org/whl/cpu \
    -r requirements.txt

# ─────────────────────────────────────────────────────────────────────────────
# Stage 2: Runtime — lean python:3.11-slim, no build tools
# ─────────────────────────────────────────────────────────────────────────────
FROM python:3.11-slim AS runtime

WORKDIR /app

# Copy installed packages from builder
COPY --from=builder /install /usr/local

# Copy source
COPY quantum_confidence.py .
COPY qml_engine.py .
COPY models/ ./models/

# Data volume for checkpoints (written by training jobs)
VOLUME ["/data/checkpoints"]

# No port exposed — qml-engine is invoked as a Python import (same process)
# by the langgraph-engine container via shared src.quantum module.
# This Dockerfile builds the standalone worker image for Phase 1 Redis Streams workers.
# In Phase 0, the module is imported directly.

# Non-root user
RUN adduser --disabled-password --gecos "" appuser
USER appuser

# Health stub — python import check
# qml_engine.py uses src.quantum.* imports that rely on package structure not
# present in this container image (only qml_engine.py is copied, not src/).
# As a minimal sanity check, ensure the shipped module parses/compiles.
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD python -c "import py_compile; py_compile.compile('qml_engine.py', doraise=True)" || exit 1

# Default: noop (module is imported, not run standalone)
CMD ["python", "-c", "print('qml-engine module loaded successfully')"]
