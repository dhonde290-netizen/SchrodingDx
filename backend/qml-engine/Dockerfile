FROM python:3.11-slim AS builder

WORKDIR /build

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc g++ cmake make git \
    && rm -rf /var/lib/apt/lists/*

COPY src/requirements.txt .
RUN pip install --prefix=/install --no-cache-dir \
    --extra-index-url https://download.pytorch.org/whl/cpu \
    -r requirements.txt \
    fastapi uvicorn pydantic httpx

FROM python:3.11-slim AS runtime

WORKDIR /app

# Copy installed packages from builder
COPY --from=builder /install /usr/local

# Copy source
COPY src/ ./src/
COPY main.py .

# Add /app to PYTHONPATH so src module can be resolved
ENV PYTHONPATH=/app

# Data volume for checkpoints (written by training jobs)
VOLUME ["/data/checkpoints"]

# Non-root user
RUN adduser --disabled-password --gecos "" appuser
USER appuser

# Expose port for FastAPI
EXPOSE 8001

# Health stub
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8001/health')" || exit 1

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8001"]
