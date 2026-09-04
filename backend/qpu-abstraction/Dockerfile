# ─────────────────────────────────────────────────────────────────────────────
# qpu-abstraction — Dockerfile
# Multi-stage build:
#   Stage 1 (builder): compile C extensions, install all deps
#   Stage 2 (runtime): copy only the installed packages — slim final image
#
# Estimated final image: ~600 MB
#   pennylane-lightning C++ wheel:  ~350 MB (AVX-512 compiled binaries)
#   qiskit + qiskit-ibm-runtime:    ~150 MB (optional cloud QPU client)
#   python:3.11-slim base:          ~50 MB
#   fastapi + uvicorn + pydantic:   ~15 MB
#
# Security:
#   - Runs as non-root user `appuser` (UID 1000)
#   - No host port exposed (internal-only container on crispr-net)
# ─────────────────────────────────────────────────────────────────────────────

# ── Stage 1: builder ──────────────────────────────────────────────────────────
FROM python:3.11-slim AS builder

# Install build tools needed to compile pennylane-lightning C++ extensions
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    gcc \
    g++ \
    cmake \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /build

# Copy and install dependencies into a prefix directory.
# This lets us COPY only the installed packages in the runtime stage,
# dramatically reducing the final image footprint.
COPY requirements.txt .
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt


# ── Stage 2: runtime ──────────────────────────────────────────────────────────
FROM python:3.11-slim AS runtime

# Create a non-root user for security
RUN useradd --uid 1000 --no-create-home --shell /bin/false appuser

# Copy installed packages from builder stage
COPY --from=builder /install /usr/local

# Copy application source
WORKDIR /app
COPY src/ ./src/

# Set Python path so `from src.xxx import yyy` resolves correctly
ENV PYTHONPATH=/app \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

# Switch to non-root
USER appuser

# Internal port — not exposed to host; only reachable within crispr-net
EXPOSE 8005

# Docker HEALTHCHECK — used by docker-compose depends_on conditions
HEALTHCHECK --interval=10s --timeout=5s --retries=3 --start-period=30s \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8005/health')"

# Entrypoint: uvicorn with single worker (circuits are CPU/GPU bound, not I/O)
CMD ["python", "-m", "uvicorn", "src.main:app", \
     "--host", "0.0.0.0", \
     "--port", "8005", \
     "--workers", "1", \
     "--loop", "asyncio", \
     "--log-level", "info"]
