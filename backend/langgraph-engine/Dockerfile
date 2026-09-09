# ── SchrodingDx: LangGraph Engine ─────────────────────────────────────────────
# 7-Node Quantum Disease Detection State Machine + FastAPI entrypoint
# Base: python:3.11-slim  |  Port: 8000 (host-exposed)
# ─────────────────────────────────────────────────────────────────────────────

FROM python:3.11-slim AS base

# System deps: gcc for PyTorch C-extensions, curl for healthcheck
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc g++ libgomp1 curl git \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# ── Install Python dependencies ───────────────────────────────────────────────
COPY backend/langgraph-engine/requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir --extra-index-url https://download.pytorch.org/whl/cpu -r requirements.txt

# ── Copy application source ───────────────────────────────────────────────────
COPY backend/langgraph-engine/ .
COPY public/config.json ./config.json

# ── Non-root user ─────────────────────────────────────────────────────────────
RUN useradd -m -s /bin/bash lguser && chown -R lguser:lguser /app
USER lguser

EXPOSE 8000

# ── Healthcheck ───────────────────────────────────────────────────────────────
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD curl -f http://localhost:8000/health || exit 1

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
