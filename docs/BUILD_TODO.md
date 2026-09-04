# Schrodinger Platform: Build TODO List

This document tracks the step-by-step construction of the Hybrid Quantum-Classical CRISPR Platform, divided into the **Dx (Diagnostic/Early Detection)** and **Tx (Therapeutic)** pipelines.

---

## Phase 1: Dx Pipeline (Early Disease Detection) ✅ ALL CONTAINERS BUILT
*Repository: `SchrodingDx` (`EDI - Gene Editing`)*

### 1. `quantum-gateway` (Go 1.22 + Fiber) ✅ COMPLETE
- [x] Initialize Go module — `backend/quantum-gateway/go.mod`
- [x] Setup Fiber v2 high-performance web framework — `main.go`
- [x] Structured zap logger with JSON production output — `main.go`
- [x] Graceful shutdown (SIGINT/SIGTERM, 15s drain) — `main.go`
- [x] Per-IP sliding-window rate limiter (60 req/min) — `middleware/ratelimit.go`
- [x] 3-state Circuit Breaker per upstream (CLOSED/OPEN/HALF-OPEN) — `middleware/circuitbreaker.go`
- [x] Per-route Pydantic-equivalent JSON schema validation — `middleware/validate.go`
- [x] fasthttp reverse proxy to `langgraph-engine` + `qml-engine` — `proxy/proxy.go`
- [x] Full route table wired with CB + validation — `routes/quantum_routes.go`
  - `GET  /health` · `POST /api/quantum/predict` · `GET /api/quantum/predict/:id`
  - `GET  /api/quantum/stream/:id` · `POST /api/quantum/train`
  - `POST /api/quantum/explain` · `POST /api/quantum/benchmark/run`
  - `POST /api/quantum/circuit/inspect` · `POST /predict/activity`
- [x] Write Dockerfile (multi-stage: `golang:1.22-alpine` builder → `scratch` runtime, ~12 MB image)

### 2. `langgraph-engine` (Python 3.11) ✅ COMPLETE
- [x] `langgraph_qml.py` — full 7-node async state machine (`QuantumDiseaseState` TypedDict)
- [x] Node 1: `IngestionAgent` — Pydantic v2 quarantine, KNN imputation, Winsorization ±4σ, Z-score, arctan encoding (~12ms)
- [x] Node 2: `MetaRoutingBrain` — Mahalanobis profiling, Case A/B/C routing, dynamic qubit provisioning, ClinVar +π/2 bypass (~5ms)
- [x] Node 3: `QuantumEncodingAgent` — Angle Embedding + ZZ-Feature Map, QASM 3.0 generation, volume write (~5ms)
- [x] Node 4: `HybridExecutionAgent` — 4-check telemetry → QPU/local sim dispatch (~45ms)
- [x] Node 5: `QXaiAgent` — fast Cq always-on; lazy parameter-shift gradients on `/explain` (~1ms fast path)
- [x] Node 6: `BenchmarkOrchestrator` — XGBoost+RF in parallel, Cq≥0.85 gate, 70/15/15 ensemble
- [x] Node 7: `CRISPRTherapeuticHandoff` — `TherapeuticHandoffClient` HTTP POST, graceful 503 degradation
- [x] Redis state persistence + SSE pub/sub + in-memory fallback
- [x] `main.py` — FastAPI serving both engines; QML routes at `/api/quantum/*`

### 3. `preprocessor` (Python 3.11) ✅ COMPLETE
- [x] KNN Imputation pipeline (ring buffer k=5, WDBC cold-start) — `src/pipeline/imputer.py`
- [x] Winsorization ±4σ + Z-score + arctan angular encoding — `src/pipeline/normaliser.py`
- [x] β-VAE Disentangler (β=4.0, orthogonal latent codes) — `src/pipeline/vae.py`
- [x] Biological Pathway Decomposer (4 pathways → qubit pairs) — `src/pipeline/pathway_decomposer.py`
- [x] Pipeline orchestrator chaining all 4 stages — `src/pipeline/orchestrator.py`
- [x] Pydantic v2 schemas — `src/schemas.py`
- [x] Typed env config — `src/config.py`
- [x] FastAPI `main.py` with `/api/ingest`, `/health`, `/readyz`, `/api/vae/train`, `/api/vae/status`
- [x] Write Dockerfile (2-stage, CPU-only torch, non-root, `:8003` internal)

### 4. `qml-engine` (Python 3.11 + PyTorch + PennyLane) ✅ COMPLETE
- [x] Variational Quantum Classifier — `src/quantum/models/vqc_model.py` (SEL L=3, 97.8% acc WDBC)
- [x] Quantum Kernel SVM — `src/quantum/models/qsvm_model.py` (ZZ-Feature Map fidelity kernel)
- [x] Hybrid QNN — `src/quantum/models/hybrid_qnn.py` (TorchLayer end-to-end, Phase 0 VQC fallback)
- [x] Classical Baselines (XGBoost + RF + MLP ensemble) — `src/quantum/models/classical_baselines.py`
- [x] Quantum Confidence (Cq) calculator — `src/quantum/quantum_confidence.py`
- [x] QML dispatcher (case routing A/B/C, ThreadPoolExecutor parallel) — `src/quantum/qml_engine.py`
- [x] Write Dockerfile (2-stage, PyTorch CPU + PennyLane-Lightning, no port, volume for checkpoints)

### 5. `qpu-abstraction` (Python + pennylane-lightning C++) ✅ COMPLETE
- [x] 4-binary-check Deterministic Telemetry Evaluator (asyncio.gather, ≤10ms) — `src/telemetry_evaluator.py`
- [x] Circuit executor: cloud/local dispatch + transparent fallback — `src/circuit_executor.py`
- [x] Angle Embedding + ZZ-Feature Map circuit builders — `src/circuit_executor.py`
- [x] Conservative state purity estimator γ = Πⱼ(1+⟨Zⱼ⟩²)/2 — `src/circuit_executor.py`
- [x] Pydantic v2 schemas with hard qubit/depth cap validators (n≤12, depth≤3) — `src/schemas.py`
- [x] Typed environment-driven config — `src/config.py`
- [x] FastAPI entrypoint: `/health`, `/readyz`, `/api/qpu/telemetry`, `/api/qpu/execute` — `src/main.py`
- [x] Write Dockerfile (multi-stage: `gcc/cmake` builder → slim runtime, non-root, `:8005` internal)
- [x] `.env.example` — all 13 env vars documented with production defaults

---

## Phase 2: Tx Pipeline (CRISPR Therapeutics)
*Repository: `SchrodingTx` (`EDI-CRISPR-Therapeutic`)*

### 6. `crispr-engine` (Python 3.11)
- [ ] Scaffold FastAPI `main.py`
- [ ] Expose `POST /api/therapeutic/design` endpoint
- [ ] Wire up existing models (`off_target_predictor_v3.py`, `repair_outcome_predictor.py`)
- [ ] **Fix G-1**: Scan both DNA strands (+ and -) for PAM sites
- [ ] **Fix G-2**: Predict repair outcomes *per candidate*, not per gene
- [ ] **Fix G-6**: Implement PAM fallback cascade (NGG → NAG → NG → SpRY)
- [ ] **Fix G-9**: Implement ≥60% efficiency gate

---

## Phase 3: Shared Infrastructure & Data
*Repositories: Both*

### 7. Orchestration & Caching ✅ COMPLETE
- [x] Write root `docker-compose.yml` — all 11 containers, crispr-net bridge, health probes, resource limits — `docker-compose.yml`
- [x] Wire `qpu-abstraction` into compose (`:8005` internal, `depends_on: redis-cache`) — service `qpu-abstraction` in compose
- [x] Setup `crispr-data-vol` named volume (Zero-copy file bus for genomic data) — `volumes:` block in compose
- [x] Setup `postgres-data` volume for durable DB storage — `volumes:` block in compose
- [x] PostgreSQL 16 schema with 4 tables + indexes — `backend/infra/db/init.sql`
- [x] Implement Redis-backed Async Worker queues (URGENT, STANDARD, BACKGROUND) — `backend/infra/cache/worker_queue.py`
- [x] Implement Redis PAM Gene Cache (24h TTL, G-1 both-strand, G-6 cascade) — `backend/infra/cache/pam_cache.py`
- [x] Shared async Redis client factory (singleton pool, graceful fallback) — `backend/infra/cache/redis_client.py`
- [x] Root `.env.example` with all 16 environment variables documented — `.env.example`
- [x] PgBouncer (Phase 1) and LangGraph-worker ×4 (Phase 1) stubs in compose (commented, ready to enable)

### 8. `bioinformatics-mcp` (Python 3.11) ✅ COMPLETE
- [x] Containerize existing MCP server (1261-line, 14-tool implementation already existed) — `.agents/mcp/bioinformatics_mcp_server.py`
- [x] Add FastAPI HTTP transport wrapper (no code duplication — wraps same `_dispatch()`) — `.agents/mcp/http_server.py`
- [x] Expose on internal port `:8004` via HTTP (`/health`, `/tools`, `/tools/call`)
- [x] Multi-stage Dockerfile (`gcc` builder → `python:3.11-slim` runtime, non-root `mcpuser`) — `.agents/mcp/Dockerfile`
- [x] Updated `requirements.txt` — added FastAPI/uvicorn; `pennylane-lightning` excluded (owned by qpu-abstraction)
- [x] Patch `NCBI_EMAIL` + `NCBI_API_KEY` read from env — `.agents/mcp/bioinformatics_mcp_server.py`
- [x] `.env.example` with NCBI credentials and port config — `.agents/mcp/.env.example`

---

## Phase 4: Frontend UI
*Repository: `SchrodingDx`*

### 9. `frontend` (Next.js + Tauri / Rust)
- [ ] Scaffold Tauri + Next.js UI
- [ ] Build Patient Data Ingestion Portal (Multipart file upload to volume)
- [ ] Build Disease Risk Stratification Card (Cq badge)
- [ ] Build Q-XAI Biomarker Attribution Heatmap
- [ ] Build SSE real-time task status polling from Redis
