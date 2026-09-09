FROM python:3.11-slim

# System deps required for scientific/ML Python packages
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc g++ libgomp1 cmake make git curl \
    && rm -rf /var/lib/apt/lists/*

# Upgrade pip and install the large PyTorch CPU wheel + NumPy once.
# This prevents all 5 Python microservices from downloading and storing it separately,
# which was causing the 8GB disk space exhaustion.
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir --extra-index-url https://download.pytorch.org/whl/cpu \
    torch==2.3.0+cpu \
    numpy>=1.26.0 \
    scipy==1.13.0 \
    pydantic>=2.6.0 \
    fastapi>=0.110.0 \
    uvicorn[standard]>=0.23.0
