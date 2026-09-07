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

> **Pipeline contract:** Node 7 (`step_therapeutic_handoff` in `langgraph_qml.py`) POSTs to
> `http://crispr-engine:8002/api/therapeutic/design` with `{oncogene, disease_probability, task_id, delivery_mode, nuclease_mode}`.
> Every container below lives on `crispr-net` and mounts `crispr-data-vol:/data`.

---

### Container A — `crispr-engine` (Python 3.11 · port `:8002`) [LINEAR NODES 7A → 7F]

This is the main Tx orchestrator. It runs a **6-sub-node sequential pipeline** triggered by Node 7 of the Dx LangGraph.

#### Node 7A — `PAMScannerAgent` ✅ COMPLETE
- [x] Dual-strand PAM scanner — iterate both `+` and `−` strands of the target gene FASTA  (**Fix G-1**)
- [x] PAM fallback cascade: `NGG → NAG → NG → SpRY` per-site (**Fix G-6**)
- [x] Redis PAM Gene Cache lookup first (24h TTL, key `pam:{gene}:{pam_type}`) — only scan NCBI if cache MISS
- [x] GC content filter (40–70%) + site count cap (MAX_SITES=200) + descending GC sort
- [x] NCBI FASTA fetch via `bioinformatics-mcp` HTTP; Biopython Entrez direct fallback if MCP down
- [x] `PAMScanResult` dataclass — `sites[]`, `cache_hit`, `wall_ms`, `error`, `pam_used`
- [x] `to_pipeline_dict()` — serialises result into `tx_orchestrator` state format
- [x] Smoke-test entrypoint (`python -m src.agents.pam_scanner`) for KRAS / BRCA1 / TP53
- [x] Write `src/agents/pam_scanner.py`

#### Node 7B — `gRNADesignAgent`
- [ ] For each PAM site from 7A: extract 20 nt protospacer + 3 nt PAM context
- [ ] Apply seed region rules (positions 1–12 from PAM, mismatches penalized ×2)
- [ ] GC content filter: keep candidates with 40 %–70 % GC
- [ ] Generate up to 20 candidate gRNA sequences per target gene
- [ ] Write `src/agents/grna_designer.py`

#### Node 7C — `OnTargetScoringAgent`
- [ ] Load `CRISPRActivityModel` checkpoint from `/data/checkpoints/crispr_activity.ckpt`
  - CNN → Transformer → Sigmoid regression head (`src/models/crispr_activity_model.py` already exists)
- [ ] Batch-score all candidates → `on_target_efficiency: float [0,1]`
- [ ] Apply **≥60% efficiency gate** — drop candidates below threshold (**Fix G-9**)
- [ ] Emit efficiency warning in response payload if fewer than 3 candidates pass gate
- [ ] Write `src/agents/on_target_scorer.py`

#### Node 7D — `OffTargetPredictorAgent`
- [ ] Load `OffTargetPredictorV3` ensemble (3 × `.ckpt` in `/data/v3_ensemble/`) via `src/models/off_target_predictor_v3.py`
- [ ] For each surviving candidate: generate top-10 genomic off-target sites (Smith-Waterman ≤4 mismatches)
- [ ] Predict cleavage probability per off-target site — batch across all candidates simultaneously (**Fix G-2**)
- [ ] Aggregate: `max_off_target_prob`, `off_target_count_above_10pct` per candidate
- [ ] Hard filter: reject any candidate with `max_off_target_prob ≥ 0.35`
- [ ] Write `src/agents/off_target_predictor_agent.py`

#### Node 7E — `RepairOutcomeAgent`
- [ ] Load `RepairOutcomePredictor` from `src/models/repair_outcome_predictor.py`
  - CNN → BiGRU → MLP head; 60 bp cut-site context window
- [ ] Predict per-candidate: `{nhej_prob, hdr_prob, mmej_prob, frameshift_prob, deletion_size_est}`
- [ ] Annotate each candidate with preferred repair pathway given `delivery_mode` (LNP/AAV/RNP/electroporation)
  - `LNP → HDR preferred`, `electroporation → KO/NHEJ preferred`
- [ ] Write `src/agents/repair_outcome_agent.py`

#### Node 7F — `TherapeuticRankerAgent`
- [ ] Composite score: `0.4×on_target + 0.35×(1−max_off_target) + 0.25×repair_suitability`
- [ ] Sort candidates descending; return **top 5 guides** as `therapeutic_guides[]`
- [ ] Attach full metadata per guide: `{sequence, pam, strand, position, gc_pct, on_target_eff, off_target_risk, repair_outcomes, composite_score}`
- [ ] Write `src/agents/therapeutic_ranker.py`

#### FastAPI scaffold
- [ ] `src/main.py` — FastAPI app serving all Tx routes
  - `POST /api/therapeutic/design` — full 6-node pipeline (Nodes 7A→7F)
  - `GET  /api/therapeutic/health` — liveness (`{"status":"ok"}`)
  - `GET  /api/therapeutic/status/{task_id}` — retrieve cached result from Redis
  - `GET  /api/therapeutic/candidates/{task_id}` — return raw candidate list before ranking
- [ ] `src/pipeline/tx_orchestrator.py` — chains Nodes 7A→7F sequentially; writes checkpoint to Redis at each node
- [ ] `src/schemas.py` — Pydantic v2 schemas: `TherapeuticDesignRequest`, `TherapeuticGuide`, `TherapeuticDesignResponse`
- [ ] `src/config.py` — typed env config (NCBI key, Redis URL, model paths, port, log level)
- [ ] `Dockerfile` — multi-stage; `python:3.11-slim` builder → slim runtime; non-root `txuser`; port `:8002`
- [ ] `requirements.txt` — torch (CPU), pytorch-lightning, biopython, httpx, fastapi, uvicorn, redis, pydantic[v2]

---

### Container B — `tx-quantum-engine` (Python 3.11 + PennyLane · **quantum nodes**, no exposed port)

Quantum-accelerated scoring layer — called **internally** by `crispr-engine` Node 7C and 7D over HTTP.

#### Quantum Node QA — `QuantumGRNAEncoder`
- [ ] Encode 20 nt gRNA sequence as quantum state
  - Nucleotide → angle map: `A→0, C→π/2, G→π, T→3π/2`
  - Apply amplitude encoding for GC content bias into ancilla qubit
- [ ] Generate 4-qubit variational circuit (one qubit per codon triplet pair)
- [ ] Write `src/quantum/grna_encoder.py`

#### Quantum Node QB — `QuantumOffTargetClassifier`
- [ ] VQC-based binary classifier: `high_risk / low_risk` for each off-target site
  - Input: 8 features (mismatch count, seed mismatches, PAM match, GC, bulge flags ×3, position_weight)
  - Circuit: 4 qubits, StronglyEntanglingLayers L=2, `lightning.qubit` device
  - Output: expectation `⟨Z₀⟩` → sigmoid → risk probability
- [ ] Load pre-trained weights from `/data/checkpoints/quantum_ot_classifier.npz` (or random init if absent)
- [ ] Write `src/quantum/quantum_ot_classifier.py`

#### Quantum Node QC — `QuantumRepairPathwayPredictor`
- [ ] Hybrid QNN for repair pathway classification
  - Classical CNN feature extractor → 6-dim latent → angle embedding → 6-qubit circuit
  - `RY + CNOT` entanglement block × 3 layers
  - 4 measurement heads: NHEJ / HDR / MMEJ / other
- [ ] Write `src/quantum/quantum_repair_predictor.py`

#### Quantum Node QD — `QuantumConfidenceBooster`
- [ ] Compute quantum Confidence score `Cq_tx` for the Tx pipeline (analogous to Dx `Cq`)
  - `Cq_tx = Π_j (1 + ⟨Z_j⟩²) / 2` — same formula as `qpu-abstraction` state purity estimator
- [ ] If `Cq_tx < 0.75` → fall back to classical scores from Node 7C/7D; log warning
- [ ] Write `src/quantum/tx_confidence.py`

#### FastAPI scaffold (quantum sidecar)
- [ ] `src/main.py` — internal FastAPI; routes:
  - `POST /api/tx-quantum/score-grna` — Nodes QA + QB combined scoring
  - `POST /api/tx-quantum/repair-predict` — Node QC
  - `GET  /health` — liveness
- [ ] `Dockerfile` — same pattern as `qml-engine`; `python:3.11-slim`, non-root, PennyLane-Lightning, no exposed port
- [ ] `requirements.txt` — pennylane, pennylane-lightning, torch (CPU), fastapi, uvicorn, numpy

---

### Container C — `tx-gateway` (Go 1.22 + Fiber · port `:8006`)

Lightweight API gateway in front of `crispr-engine` — mirrors the pattern of `quantum-gateway`.

- [ ] Initialize Go module — `go.mod` with Fiber v2, zap logger
- [ ] Per-IP rate limiter: 30 req/min (therapeutic calls are heavier than diagnostic)
- [ ] 3-state Circuit Breaker wrapping `crispr-engine:8002` (failure threshold=3, timeout=60s)
- [ ] JSON schema validation middleware for `TherapeuticDesignRequest`
- [ ] Route table:
  - `POST /api/tx/design` → proxy to `crispr-engine:8002/api/therapeutic/design`
  - `GET  /api/tx/status/:task_id` → proxy to `crispr-engine:8002/api/therapeutic/status/:task_id`
  - `GET  /api/tx/candidates/:task_id` → proxy to `crispr-engine:8002/api/therapeutic/candidates/:task_id`
  - `GET  /health` → local health response
- [ ] `Dockerfile` — multi-stage: `golang:1.22-alpine` builder → `scratch` runtime (~10 MB)
- [ ] Write `routes/tx_routes.go`, `middleware/ratelimit.go`, `middleware/circuitbreaker.go`, `proxy/proxy.go`

---

### Container D — `delivery-optimizer` (Python 3.11 · port `:8007`)

Standalone microservice for delivery vehicle selection and payload optimization.

- [ ] `DeliveryOptimizerAgent` — rule + ML hybrid:
  - Rules: tissue type → shortlist (LNP → liver/lung, AAV → CNS/muscle, RNP → ex-vivo HSC)
  - Gradient-boosted model (XGBoost) for fine-grained payload efficiency score
  - Input: `{gene, tissue_type, patient_weight_kg, delivery_mode}` + gRNA GC content
  - Output: `{recommended_vehicle, payload_efficiency_score, dose_estimate_pmol_per_kg}`
- [ ] `src/agents/delivery_optimizer.py` — XGBoost model + rules engine
- [ ] `src/main.py` — FastAPI; routes:
  - `POST /api/delivery/optimize` — full optimization
  - `GET  /api/delivery/vehicles` — list available delivery systems
  - `GET  /health`
- [ ] `src/models/delivery_xgb.pkl` — XGBoost model (train script included)
- [ ] `src/train_delivery_model.py` — training script using synthetic delivery efficiency data
- [ ] `Dockerfile` — `python:3.11-slim`, non-root `deliveryuser`, port `:8007`
- [ ] `requirements.txt` — xgboost, scikit-learn, fastapi, uvicorn, pydantic[v2]

---

### Container E — `tx-langgraph-engine` (Python 3.11 · port `:8008`) [**QUANTUM** — full Tx state machine]

A **dedicated LangGraph orchestrator** for the Tx side — symmetric to the Dx `langgraph-engine` but wired for CRISPR therapeutics end-to-end. Exposes SSE streaming progress per `task_id`.

#### State: `TherapeuticState` (TypedDict)
- [ ] Define `TherapeuticState` in `src/state.py`:
  - Identity: `task_id`, `patient_id`, `oncogene`, `disease_probability`
  - Config: `delivery_mode`, `nuclease_mode`, `tissue_type`
  - Pipeline outputs: `pam_sites[]`, `grna_candidates[]`, `on_target_scores{}`, `off_target_risks{}`, `repair_outcomes{}`, `quantum_cq_tx`, `ranked_guides[]`, `delivery_recommendation{}`
  - Meta: `current_node`, `errors[]`, `total_wall_ms`

#### LangGraph Nodes (sequential linear backbone)
- [ ] **Node T1 — `TxIngestionAgent`**: Pydantic v2 validation of incoming `TherapeuticDesignRequest`; fetch gene FASTA from NCBI (via `bioinformatics-mcp`) or volume cache
- [ ] **Node T2 — `PAMScanNode`**: HTTP call to `crispr-engine` Node 7A PAM scanner; store `pam_sites[]`
- [ ] **Node T3 — `gRNADesignNode`**: Call `crispr-engine` Node 7B; store `grna_candidates[]`
- [ ] **Node T4 — `QuantumScoringNode`** *(quantum)*: Parallel HTTP calls to `tx-quantum-engine` QA+QB; merge classical `on_target_scores` with `Cq_tx`-weighted quantum scores; if `Cq_tx < 0.75` use classical fallback
- [ ] **Node T5 — `OffTargetFilterNode`**: Call `crispr-engine` Node 7D; filter to survivors; call `tx-quantum-engine` QB if `Cq_tx ≥ 0.75`
- [ ] **Node T6 — `RepairOutcomeNode`** *(quantum)*: Call `tx-quantum-engine` QC; merge with classical `repair_outcome_predictor` output
- [ ] **Node T7 — `DeliveryOptimizationNode`**: HTTP call to `delivery-optimizer:8007`; attach `delivery_recommendation` to state
- [ ] **Node T8 — `TxRankerNode`**: Call `crispr-engine` Node 7F ranker; write `ranked_guides[]` to state + persist to PostgreSQL `therapeutic_sessions` table
- [ ] **Node T9 — `TxReportNode`**: Assemble final `TherapeuticDesignResponse`; publish SSE `done` event; write final state to Redis

#### FastAPI + SSE
- [ ] `src/main.py` — FastAPI serving:
  - `POST /api/tx/orchestrate` — trigger full T1→T9 pipeline (async, returns `task_id` immediately)
  - `GET  /api/tx/stream/:task_id` — SSE endpoint for real-time node progress
  - `GET  /api/tx/result/:task_id` — fetch completed result from Redis/DB
  - `GET  /health`
- [ ] Redis pub/sub per `task_id` — same pattern as Dx `langgraph-engine` SSE
- [ ] `src/pipeline/tx_state_machine.py` — `TxLangGraphPipeline.run_full()` + `_checkpoint()`
- [ ] `Dockerfile` — `python:3.11-slim`, non-root, port `:8008`
- [ ] `requirements.txt` — langgraph, fastapi, uvicorn, httpx, redis, asyncpg, pydantic[v2]

---

## Phase 3: Shared Infrastructure & Data
*Repositories: Both*

### 7. Orchestration & Caching ✅ COMPLETE (Dx)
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

### 7b. Tx Compose & Infra Additions

#### `docker-compose.yml` — add 4 new Tx services
- [ ] **`tx-quantum-engine`** service (no port, internal only)
  - `build: ../SchrodingTx/tx-quantum-engine`
  - `depends_on: qpu-abstraction (healthy), redis-cache (healthy)`
  - `volumes: crispr-data-vol:/data`
  - `memory: 4G` (PennyLane weight matrices)
  - healthcheck: `python -c "import urllib.request; urllib.request.urlopen('http://localhost:8009/health')"`
- [ ] **`delivery-optimizer`** service (`:8007` internal)
  - `build: ../SchrodingTx/delivery-optimizer`
  - `depends_on: redis-cache (healthy)`
  - `volumes: crispr-data-vol:/data`
  - `memory: 512M`
  - healthcheck: GET `/health`
- [ ] **`tx-langgraph-engine`** service (`:8008` internal)
  - `build: ../SchrodingTx/tx-langgraph-engine`
  - `depends_on: crispr-engine (healthy), tx-quantum-engine (healthy), delivery-optimizer (healthy), redis-cache (healthy), database (healthy)`
  - `ports: 8008:8008` (host-exposed for frontend SSE)
  - `volumes: crispr-data-vol:/data`
  - `memory: 1G`
  - healthcheck: GET `/health`
- [ ] **`tx-gateway`** service (`:8006` internal)
  - `build: ../SchrodingTx/tx-gateway`
  - `depends_on: tx-langgraph-engine (healthy)`
  - `memory: 64M`
  - healthcheck: `/tx-gateway --health-check`
- [ ] Update `langgraph-engine` environment to add `TX_LANGGRAPH_URL: http://tx-langgraph-engine:8008`
- [ ] Update startup order comment in compose header (now 15 containers total)

#### PostgreSQL schema additions — `backend/infra/db/init.sql`
- [ ] Add `therapeutic_sessions` table:
  ```sql
  CREATE TABLE therapeutic_sessions (
    task_id          TEXT PRIMARY KEY,
    dx_task_id       TEXT REFERENCES diagnostic_results(task_id),
    oncogene         TEXT NOT NULL,
    disease_prob     FLOAT NOT NULL,
    delivery_mode    TEXT,
    ranked_guides    JSONB,
    pipeline_status  TEXT DEFAULT 'pending',
    created_at       TIMESTAMPTZ DEFAULT NOW(),
    updated_at       TIMESTAMPTZ DEFAULT NOW()
  );
  CREATE INDEX ON therapeutic_sessions(dx_task_id);
  CREATE INDEX ON therapeutic_sessions(oncogene);
  ```
- [ ] Add `grna_candidates` table for persisting raw (pre-ranked) candidate pool per session
- [ ] Add `delivery_recommendations` table keyed by `task_id`

#### `.env.example` additions
- [ ] `TX_QUANTUM_ENGINE_URL=http://tx-quantum-engine:8009`
- [ ] `DELIVERY_OPTIMIZER_URL=http://delivery-optimizer:8007`
- [ ] `TX_LANGGRAPH_URL=http://tx-langgraph-engine:8008`
- [ ] `TX_GATEWAY_URL=http://tx-gateway:8006`
- [ ] `TX_EFFICIENCY_GATE=0.60`
- [ ] `TX_OFF_TARGET_THRESHOLD=0.35`
- [ ] `TX_MAX_GUIDES=5`
- [ ] `TX_CQ_THRESHOLD=0.75`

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

#### Dx Panels
- [ ] Scaffold Tauri + Next.js UI
- [ ] Build Patient Data Ingestion Portal (Multipart file upload to volume)
- [ ] Build Disease Risk Stratification Card (Cq badge — green/amber/red thresholds at 0.85/0.65)
- [ ] Build Q-XAI Biomarker Attribution Heatmap (parameter-shift gradients from Node 5)
- [ ] Build SSE real-time task status polling — Dx pipeline node progress bar (Nodes 1→7)

#### Tx Panels (triggered after Node 7 fires)
- [ ] **Therapeutic Trigger Banner** — display when `therapeutic_status !== 'not_triggered'`; show oncogene + `disease_prob`
- [ ] **gRNA Candidate Table** — ranked top-5 guide panel:
  - Columns: Rank, Sequence (monospace), PAM, Strand, GC%, On-Target Eff, Off-Target Risk, Repair Pathway, Composite Score
  - Color-code off-target risk (green < 10%, amber 10–35%)
  - `Cq_tx` badge alongside each quantum-scored row
- [ ] **Repair Outcome Donut Chart** — per-guide breakdown: NHEJ / HDR / MMEJ / other probabilities
- [ ] **Delivery Recommendation Card** — show `recommended_vehicle`, `payload_efficiency_score`, `dose_estimate_pmol_per_kg`
- [ ] **Tx SSE Progress Bar** — stream node progress for T1→T9 from `tx-langgraph-engine:8008/api/tx/stream/:task_id`
- [ ] **Export to PDF** — one-click therapeutic report (gRNA table + repair chart + delivery card)

---

## Quick Reference — Port Map (full 15-container stack)

| Container | Port | Repo |
|---|---|---|
| `database` (PostgreSQL) | internal | SchrodingDx |
| `redis-cache` | internal | SchrodingDx |
| `bioinformatics-mcp` | `:8004` internal | SchrodingDx |
| `preprocessor` | `:8003` internal | SchrodingDx |
| `qpu-abstraction` | `:8005` internal | SchrodingDx |
| `qml-engine` | internal (module) | SchrodingDx |
| `crispr-engine` | `:8002` internal | SchrodingTx |
| `quantum-gateway` | `:8001` internal | SchrodingDx |
| `langgraph-engine` | `:8000` **host** | SchrodingDx |
| `frontend` | `:3000` **host** | SchrodingDx |
| `tx-quantum-engine` | `:8009` internal | SchrodingTx |
| `delivery-optimizer` | `:8007` internal | SchrodingTx |
| `tx-langgraph-engine` | `:8008` **host** | SchrodingTx |
| `tx-gateway` | `:8006` internal | SchrodingTx |
