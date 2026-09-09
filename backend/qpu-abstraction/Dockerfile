FROM schrodingdx-base:latest

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY src/ ./src/

RUN useradd --uid 1000 --no-create-home --shell /bin/false appuser
USER appuser

EXPOSE 8004
ENTRYPOINT ["python", "-m", "uvicorn", "src.main:app", "--host", "0.0.0.0", "--port", "8004", "--workers", "1"]
