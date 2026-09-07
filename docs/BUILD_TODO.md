# Schrodinger Platform: Build TODO List
> Last reconciled: 2026-09-07 (commit `c3a5ec9`)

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

### 2. `langgraph-engine` (Python 3.11) ✅ COMPLETE + DEEP-OPTIMIZED
- [x] `langgraph_qml.py` — full 8-node (Node 0–7) async state machine (`QuantumDiseaseState` TypedDict)
- [x] **Node 0: `ComplianceGuardAgent`** — GDPR/HIPAA PII field redaction, `country_code`-aware (`c3a5ec9`)
- [x] Node 1: `IngestionAgent` — Pydantic v2 quarantine, KNN imputation, Winsorization ±4σ, Z-score, arctan encoding (~12ms)
- [x] Node 2: `MetaRoutingBrain` — **Multi-Modal Routing (`ONCOLOGY`, `CARDIOLOGY`, `NEUROLOGY`)**, Mahalanobis profiling, Case A/B/C routing (~5ms)
- [x] Node 3: `QuantumEncodingAgent` — Angle Embedding + ZZ-Feature Map, QASM 3.0 generation, volume write (~5ms)
- [x] Node 4: `HybridExecutionAgent` — 4-check telemetry → QPU/local sim dispatch (~45ms)
- [x] Node 5: `QXaiAgent` — fast Cq always-on; lazy parameter-shift gradients on `/explain` only; full `xai_report` (SHAP + quantum gradients) (`c3a5ec9`)
- [x] **Node 5A/5B (New)**: `Cardiology QLSTM` & `Neurology QCNN` — Specialized quantum processing branches for non-oncology modalities.
- [x] Node 6: `BenchmarkOrchestrator` — XGBoost+RF in parallel, Cq≥0.85 gate + confidence interval, 70/15/15 ensemble (`c3a5ec9`)
- [x] Node 7: `TherapeuticHandoff` — Routes Oncology to CRISPR; routes Cardio/Neuro to **Egreen Quanta Stem Cell Discovery**.
- [x] Redis state persistence + SSE pub/sub + in-memory fallback
- [x] `main.py` — FastAPI v3.0.0 serving all engines; `/health` liveness probe added (`c3a5ec9`)
- [x] `POST /api/quantum/predict` — `country_code` param added for compliance routing (`c3a5ec9`)
- [x] `POST /api/quantum/explain` — returns full `xai_report` with SHAP + quantum gradients (`c3a5ec9`)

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

## Phase 2: Tx Pipeline (CRISPR & Stem Cell Therapeutics) ✅ ALL NODES IMPLEMENTED
*Repository: `SchrodingTx` (`EDI-CRISPR-Therapeutic`)*

> **Pipeline contract:** Node 7 (`step_therapeutic_handoff` in `langgraph_qml.py`) evaluates the `disease_category`.
> - **Oncology**: POSTs to `http://crispr-engine:8002/api/therapeutic/design` for CRISPR editing.
> - **Cardiology/Neurology**: POSTs to Egreen Quanta's Stem Cell Discovery model to simulate stem cell differentiation for organ repair.
> Every container below lives on `crispr-net` and mounts `crispr-data-vol:/data`.

---

### Container A — `crispr-engine` (Python 3.11 · port `:8002`) ✅ COMPLETE [NODES 7A → 7F]

#### Node 7A — `PAMScannerAgent` ✅ COMPLETE
- [x] Dual-strand PAM scanner — iterate both `+` and `−` strands of the target gene FASTA
- [x] PAM fallback cascade: `NGG → NAG → NG → SpRY` per-site
- [x] Redis PAM Gene Cache lookup first (24h TTL, key `pam:{gene}:{pam_type}`) — only scan NCBI if cache MISS
- [x] GC content filter (40–70%) + site count cap (MAX_SITES=200) + descending GC sort
- [x] NCBI FASTA fetch via `bioinformatics-mcp` HTTP; Biopython Entrez direct fallback if MCP down
- [x] `PAMScanResult` dataclass — `sites[]`, `cache_hit`, `wall_ms`, `error`, `pam_used`
- [x] `to_pipeline_dict()` — serialises result into `tx_orchestrator` state format
- [x] Write `src/agents/pam_scanner.py`

#### Node 7B — `gRNADesignAgent` ✅ COMPLETE
- [x] For each PAM site from 7A: extract 20 nt protospacer + 3 nt PAM context
- [x] Apply seed region rules (positions 1–12 from PAM, mismatches penalized ×2)
- [x] GC content filter: keep candidates with 40%–70% GC
- [x] Generate up to 20 candidate gRNA sequences per target gene
- [x] Write `src/agents/grna_designer.py`

#### Node 7C — `OnTargetScoringAgent` ✅ COMPLETE
- [x] Load `CRISPRActivityModel` checkpoint from `checkpoints/crispr_activity.ckpt` (5.8MB)
  - CNN → Transformer → Sigmoid regression head (`src/models/crispr_activity_model.py`)
- [x] Batch-score all candidates → `on_target_efficiency: float [0,1]`
- [x] Apply **≥60% efficiency gate** — drop candidates below threshold
- [x] Emit efficiency warning in response payload if fewer than 3 candidates pass gate
- [x] Write `src/agents/on_target_scorer.py`

#### Node 7D — `OffTargetPredictorAgent` ✅ COMPLETE
- [x] Load `OffTargetPredictorV3` ensemble (3 × `.ckpt` in `src/models/v3_ensemble/`) via `src/models/off_target_predictor_v3.py`
- [x] For each surviving candidate: generate top-10 genomic off-target sites (Smith-Waterman ≤4 mismatches)
- [x] Predict cleavage probability per off-target site — batch across all candidates simultaneously
- [x] Aggregate: `max_off_target_prob`, `off_target_count_above_10pct` per candidate
- [x] Hard filter: reject any candidate with `max_off_target_prob ≥ 0.35`
- [x] Write `src/agents/off_target_predictor_agent.py`

#### Node 7E — `RepairOutcomeAgent` ✅ COMPLETE
- [x] Load `RepairOutcomePredictor` from `src/models/repair_outcome_predictor.py`
  - CNN → BiGRU → MLP head; 60 bp cut-site context window (checkpoint: `repair_outcome_best.ckpt` 1.9MB)
- [x] Predict per-candidate: `{nhej_prob, hdr_prob, mmej_prob, frameshift_prob, deletion_size_est}`
- [x] Annotate each candidate with preferred repair pathway given `delivery_mode` (LNP/AAV/RNP/electroporation)
  - `LNP → HDR preferred`, `electroporation → KO/NHEJ preferred`
- [x] Write `src/agents/repair_outcome_agent.py`

#### Node 7F — `TherapeuticRankerAgent` ✅ COMPLETE
- [x] Composite score: `0.4×on_target + 0.35×(1−max_off_target) + 0.25×repair_suitability`
- [x] Sort candidates descending; return **top 5 guides** as `therapeutic_guides[]`
- [x] Attach full metadata per guide: `{sequence, pam, strand, position, gc_pct, on_target_eff, off_target_risk, repair_outcomes, composite_score}`
- [x] Write `src/agents/therapeutic_ranker.py`

#### FastAPI scaffold ✅ COMPLETE
- [x] `main.py` — FastAPI app serving all Tx routes
  - `POST /api/therapeutic/design` — full 6-node pipeline (Nodes 7A→7F)
  - `GET  /api/therapeutic/health` — liveness (`{"status":"ok"}`)
  - `GET  /api/therapeutic/status/{task_id}` — retrieve cached result from Redis
  - `GET  /api/therapeutic/candidates/{task_id}` — return raw candidate list before ranking
  - `GET  /api/therapeutic/metrics` — uptime + gate thresholds
- [x] `src/pipeline/tx_orchestrator.py` — chains Nodes 7A→7F sequentially; writes checkpoint to Redis at each node
- [x] `schemas.py` — Pydantic v2 schemas: `TherapeuticDesignRequest`, `TherapeuticGuide`, `TherapeuticDesignResponse`
- [x] `config.py` — typed env config (NCBI key, Redis URL, model paths, port, log level)
- [x] `Dockerfile` — multi-stage; `python:3.11-slim` builder → slim runtime; non-root `txuser`; port `:8002`
- [x] `requirements.txt` — torch (CPU), pytorch-lightning, biopython, httpx, fastapi, uvicorn, redis, pydantic[v2]

---

### Container B — `tx-quantum-engine` (Python 3.11 + PennyLane · **quantum nodes**, no exposed port)
*Belongs to SchrodingTx repo — NOT YET IMPLEMENTED*

#### Quantum Node QA — `QuantumGRNAEncoder`
- [ ] Encode 20 nt gRNA sequence as quantum state (nucleotide → angle map: A→0, C→π/2, G→π, T→3π/2)
- [ ] Apply amplitude encoding for GC content bias into ancilla qubit
- [ ] Generate 4-qubit variational circuit (one qubit per codon triplet pair)
- [ ] Write `src/quantum/grna_encoder.py`

#### Quantum Node QB — `QuantumOffTargetClassifier`
- [ ] VQC-based binary classifier: `high_risk / low_risk` for each off-target site
  - Input: 8 features; Circuit: 4 qubits, StronglyEntanglingLayers L=2, `lightning.qubit`
  - Output: expectation `⟨Z₀⟩` → sigmoid → risk probability
- [ ] Load pre-trained weights from `/data/checkpoints/quantum_ot_classifier.npz` (or random init if absent)
- [ ] Write `src/quantum/quantum_ot_classifier.py`

#### Quantum Node QC — `QuantumRepairPathwayPredictor`
- [ ] Hybrid QNN for repair pathway classification
  - Classical CNN feature extractor → 6-dim latent → angle embedding → 6-qubit circuit
  - `RY + CNOT` entanglement block × 3 layers; 4 measurement heads
- [ ] Write `src/quantum/quantum_repair_predictor.py`

#### Quantum Node QD — `QuantumConfidenceBooster`
- [ ] Compute `Cq_tx = Πⱼ(1 + ⟨Zⱼ⟩²) / 2`; fallback to classical if `Cq_tx < 0.75`
- [ ] Write `src/quantum/tx_confidence.py`

#### FastAPI scaffold (quantum sidecar)
- [ ] `src/main.py` — internal routes: `POST /api/tx-quantum/score-grna`, `POST /api/tx-quantum/repair-predict`, `GET /health`
- [ ] `Dockerfile` — `python:3.11-slim`, non-root, PennyLane-Lightning, no exposed port
- [ ] `requirements.txt` — pennylane, pennylane-lightning, torch (CPU), fastapi, uvicorn, numpy

---

### Container C — `tx-gateway` (Go 1.22 + Fiber · port `:8006`)
*Belongs to SchrodingTx repo — NOT YET IMPLEMENTED*

- [ ] Initialize Go module — `go.mod` with Fiber v2, zap logger
- [ ] Per-IP rate limiter: 30 req/min
- [ ] 3-state Circuit Breaker wrapping `crispr-engine:8002`
- [ ] JSON schema validation middleware for `TherapeuticDesignRequest`
- [ ] Route table: `POST /api/tx/design`, `GET /api/tx/status/:task_id`, `GET /api/tx/candidates/:task_id`, `GET /health`
- [ ] `Dockerfile` — multi-stage: `golang:1.22-alpine` builder → `scratch` runtime (~10 MB)
- [ ] Write `routes/tx_routes.go`, `middleware/ratelimit.go`, `middleware/circuitbreaker.go`, `proxy/proxy.go`

---

### Container D — `delivery-optimizer` (Python 3.11 · port `:8007`)
*Belongs to SchrodingTx repo — NOT YET IMPLEMENTED*

- [ ] `DeliveryOptimizerAgent` — rule + ML hybrid (tissue type shortlist + XGBoost fine-grained score)
- [ ] `src/agents/delivery_optimizer.py`
- [ ] `src/main.py` — FastAPI: `POST /api/delivery/optimize`, `GET /api/delivery/vehicles`, `GET /health`
- [ ] `src/train_delivery_model.py` — XGBoost training script (synthetic delivery efficiency data)
- [ ] `Dockerfile` — `python:3.11-slim`, non-root `deliveryuser`, port `:8007`
- [ ] `requirements.txt` — xgboost, scikit-learn, fastapi, uvicorn, pydantic[v2]

---

### Container E — `tx-langgraph-engine` (Python 3.11 · port `:8008`)
*Belongs to SchrodingTx repo — NOT YET IMPLEMENTED*

- [ ] Define `TherapeuticState` TypedDict in `src/state.py`
- [ ] Node T1 — `TxIngestionAgent`: Pydantic v2 validation + FASTA fetch
- [ ] Node T2 — `PAMScanNode`: HTTP → crispr-engine Node 7A
- [ ] Node T3 — `gRNADesignNode`: HTTP → crispr-engine Node 7B
- [ ] Node T4 — `QuantumScoringNode`: parallel HTTP → tx-quantum-engine QA+QB; Cq_tx gate
- [ ] Node T5 — `OffTargetFilterNode`: HTTP → crispr-engine Node 7D + QB if Cq_tx ≥ 0.75
- [ ] Node T6 — `RepairOutcomeNode`: HTTP → tx-quantum-engine QC; merge classical
- [ ] Node T7 — `DeliveryOptimizationNode`: HTTP → delivery-optimizer:8007
- [ ] Node T8 — `TxRankerNode`: HTTP → crispr-engine Node 7F; persist to PostgreSQL
- [ ] Node T9 — `TxReportNode`: assemble response; SSE `done` event; write final state to Redis
- [ ] `src/main.py` — `POST /api/tx/orchestrate`, `GET /api/tx/stream/:task_id`, `GET /api/tx/result/:task_id`, `GET /health`
- [ ] `src/pipeline/tx_state_machine.py` — `TxLangGraphPipeline.run_full()` + `_checkpoint()`
- [ ] `Dockerfile` — `python:3.11-slim`, non-root, port `:8008`
- [ ] `requirements.txt` — langgraph, fastapi, uvicorn, httpx, redis, asyncpg, pydantic[v2]

---

## Phase 3: Shared Infrastructure & Data ✅ COMPLETE (Dx)

### 7. Orchestration & Caching ✅ COMPLETE (Dx)
- [x] Write root `docker-compose.yml` — all containers, crispr-net bridge, health probes, resource limits
- [x] Wire `qpu-abstraction` into compose (`:8005` internal, `depends_on: redis-cache`)
- [x] Setup `crispr-data-vol` named volume (Zero-copy file bus for genomic data)
- [x] Setup `postgres-data` volume for durable DB storage
- [x] PostgreSQL 16 schema with **6 tables + indexes** — `backend/infra/db/init.sql`
  - `workflow_runs`, `qml_predictions`, `benchmark_reports`, `grna_candidates`, `therapeutic_sessions`, `delivery_recommendations`
- [x] Implement Redis-backed Async Worker queues (URGENT, STANDARD, BACKGROUND) — `backend/infra/cache/worker_queue.py`
- [x] Implement Redis PAM Gene Cache (24h TTL, G-1 both-strand, G-6 cascade) — `backend/infra/cache/pam_cache.py`
- [x] Shared async Redis client factory (singleton pool, graceful fallback) — `backend/infra/cache/redis_client.py`
- [x] Root `.env.example` with all Tx gate thresholds documented — `.env.example`
- [x] `crispr-engine` service in `docker-compose.yml` — duplicate removed, single correct entry (`c3a5ec9`)

### 7b. Tx Compose & Infra Additions
#### `docker-compose.yml` — add 4 new Tx services
- [ ] **`tx-quantum-engine`** service (no port, internal only)
- [ ] **`delivery-optimizer`** service (`:8007` internal)
- [ ] **`tx-langgraph-engine`** service (`:8008` internal, host-exposed for frontend SSE)
- [ ] **`tx-gateway`** service (`:8006` internal)
- [ ] Update startup order comment in compose header (now 15 containers total)

### 8. `bioinformatics-mcp` (Python 3.11) ✅ COMPLETE
- [x] Containerize existing MCP server (1261-line, 14-tool implementation) — `.agents/mcp/bioinformatics_mcp_server.py`
- [x] Add FastAPI HTTP transport wrapper — `.agents/mcp/http_server.py`
- [x] Expose on internal port `:8004` via HTTP (`/health`, `/tools`, `/tools/call`)
- [x] Multi-stage Dockerfile — `.agents/mcp/Dockerfile`
- [x] Updated `requirements.txt` — FastAPI/uvicorn; `pennylane-lightning` excluded
- [x] Patch `NCBI_EMAIL` + `NCBI_API_KEY` read from env

---

## Phase 4: Frontend UI 🔴 NOT STARTED
*Repository: `SchrodingDx`*

> See `docs/06_frontend_plan.md` for the complete Google Stitch design brief.

### 9. `frontend` (Next.js 14 + Tauri v2)

#### Foundation
- [ ] Create `src/app/` directory with Next.js App Router scaffold
- [ ] `globals.css` — CSS variables, Tailwind base, glassmorphism `.card-glass`
- [ ] `src/app/layout.tsx` — Sidebar navigation, TopBar, ThemeToggle, backend health polling
- [ ] `src/lib/api.ts` — All fetch functions with TypeScript types
- [ ] `src/lib/sse.ts` — `EventSource` wrapper + node-index parser
- [ ] `src/lib/store.ts` — Zustand global state store

#### Dx Panels
- [ ] `PatientDataPortal.tsx` — disease tabs, quick form, file upload, run button, `country_code` selector
- [ ] `SSEProgressBar.tsx` — 8-node (Node 0→7) step indicator with live status text
- [ ] `DiseaseRiskCard.tsx` — risk badge, Cq gauge, case type badge, compliance status, oncogene display
- [ ] `QXaiHeatmap.tsx` — lazy load on button click; skeleton; quantum gradient + SHAP attribution bars
- [ ] Wire full pipeline: `POST /api/quantum/predict` → SSE stream → status poll → render result

#### Therapeutic Panel
- [ ] `TherapeuticStatusBanner.tsx` — PAM variant / efficiency / offline alerts
- [ ] `GrnaTable.tsx` — 5-row ranked table with all columns (sequence, PAM, strand, GC%, efficiency, off-target, composite score)
- [ ] `RepairOutcomeDonut.tsx` — inline `60px` SVG donut per row (NHEJ/HDR/MMEJ)
- [ ] Export CSV button
- [ ] Export PDF button

#### Pages
- [ ] `src/app/circuit/page.tsx` — `CircuitViewer.tsx` SVG circuit, gate hover card, QASM panel
- [ ] `src/app/benchmarks/page.tsx` — `BenchmarkRadarChart.tsx` (Recharts), metrics table, model toggles
- [ ] `src/app/history/page.tsx` — session list, per-row PDF export

#### Final QA
- [ ] Backend health polling every 30s (green/red status dot)
- [ ] Therapeutic engine status indicator (`GET /api/therapeutic/status`)
- [ ] Compliance status banner (GDPR/HIPAA redaction notice when `compliance_status ≠ "approved"`)
- [ ] Responsive layout (min 1280px desktop)
- [ ] Verify Tauri v2 native desktop build (Windows `.exe` + Linux `.AppImage`)

---

## Quick Reference — Port Map (full 15-container stack)

| Container | Port | Status | Repo |
|---|---|---|---|
| `database` (PostgreSQL) | internal | ✅ Live | SchrodingDx |
| `redis-cache` | internal | ✅ Live | SchrodingDx |
| `bioinformatics-mcp` | `:8004` internal | ✅ Live | SchrodingDx |
| `preprocessor` | `:8003` internal | ✅ Live | SchrodingDx |
| `qpu-abstraction` | `:8005` internal | ✅ Live | SchrodingDx |
| `qml-engine` | internal (module) | ✅ Live | SchrodingDx |
| `crispr-engine` | `:8002` internal | ✅ Live | SchrodingDx |
| `quantum-gateway` | `:8001` internal | ✅ Live | SchrodingDx |
| `langgraph-engine` | `:8000` **host** | ✅ Live | SchrodingDx |
| `frontend` | `:3000` **host** | ❌ Not built | SchrodingDx |
| `tx-quantum-engine` | `:8009` internal | ⏳ Pending | SchrodingTx |
| `delivery-optimizer` | `:8007` internal | ⏳ Pending | SchrodingTx |
| `tx-langgraph-engine` | `:8008` **host** | ⏳ Pending | SchrodingTx |
| `tx-gateway` | `:8006` internal | ⏳ Pending | SchrodingTx |
