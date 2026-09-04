# Schrodinger Platform: Build TODO List

This document tracks the step-by-step construction of the Hybrid Quantum-Classical CRISPR Platform, divided into the **Dx (Diagnostic/Early Detection)** and **Tx (Therapeutic)** pipelines.

## Phase 1: Dx Pipeline (Early Disease Detection)
*Repository: `SchrodingDx` (`EDI - Gene Editing`)*

### 1. `quantum-gateway` (Go)
- [ ] Initialize Go module (`go mod init quantum-gateway`)
- [ ] Setup Fiber/Gin high-performance web framework
- [ ] Implement `POST /api/quantum/predict` schema validation
- [ ] Implement internal proxy routing to `qml-engine` and `langgraph-engine`
- [ ] Write Dockerfile (multi-stage build)

### 2. `langgraph-engine` (Python 3.11)
- [ ] Create `langgraph_qml.py` skeleton and state definitions
- [ ] Implement Node 1: IngestionAgent (Pydantic quarantine)
- [ ] Implement Node 2: Meta-Routing Brain (Clinical profiling)
- [ ] Implement Node 3: QuantumEncodingAgent (Angle embedding, ZZ map)
- [ ] Implement Node 4: HybridExecutionAgent (Calls QPU abstraction)
- [ ] Implement Node 5: QXaiAgent (Lazy gradient attribution)
- [ ] Implement Node 6: BenchmarkOrchestrator (Quantum vs Classical arbitration)
- [ ] Implement Node 7: CRISPRTherapeuticHandoff (`TherapeuticHandoffClient` over HTTP)

### 3. `preprocessor` (Python 3.11)
- [ ] Implement KNN Imputation pipeline
- [ ] Implement β-VAE Disentangler (Separates multi-morbidity signals)
- [ ] Implement Biological Pathway Decomposer (KEGG mapping)
- [ ] Write Dockerfile

### 4. `qml-engine` (Python 3.11 + PyTorch + PennyLane)
- [ ] Implement Variational Quantum Classifier (`vqc_model.py`)
- [ ] Implement Quantum Kernel SVM (`qsvm_model.py`)
- [ ] Implement Classical Baselines (`classical_baselines.py` - XGBoost, RF)
- [ ] Implement Quantum Confidence (Cq) calculator
- [ ] Write Dockerfile (Heavy image)

### 5. `qpu-abstraction` (Python + pennylane-lightning) ✅ COMPLETE
- [x] Implement Deterministic Telemetry Evaluator (TCP socket, queue, error rate checks) — `src/telemetry_evaluator.py`
- [x] Setup fallback routing to local `pennylane-lightning` (C++ AVX-512) — `src/circuit_executor.py`
- [x] Write Dockerfile (multi-stage: builder compiles C++ extensions → slim runtime) — `Dockerfile`
- [x] Pydantic v2 schemas with qubit/depth cap validation — `src/schemas.py`
- [x] Typed environment-driven config — `src/config.py`
- [x] FastAPI entrypoint with `/health`, `/readyz`, `/api/qpu/telemetry`, `/api/qpu/execute` — `src/main.py`
- [x] `.env.example` with all tuneable knobs documented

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

### 7. Orchestration & Caching
- [ ] Write root `docker-compose.yml` to orchestrate both repositories
- [ ] Setup `crispr-data-vol` named volume (Zero-copy file bus for genomic data)
- [ ] Implement Redis-backed Async Worker queues (URGENT, STANDARD, BACKGROUND)
- [ ] Implement Redis PAM Gene Cache (24h TTL)

### 8. `bioinformatics-mcp` (Python 3.11)
- [ ] Containerize existing MCP server
- [ ] Expose on internal port `:8004`

---

## Phase 4: Frontend UI
*Repository: `SchrodingDx`*

### 9. `frontend` (Next.js + Tauri / Rust)
- [ ] Scaffold Tauri + Next.js UI
- [ ] Build Patient Data Ingestion Portal (Multipart file upload to volume)
- [ ] Build Disease Risk Stratification Card (Cq badge)
- [ ] Build Q-XAI Biomarker Attribution Heatmap
- [ ] Build SSE real-time task status polling from Redis
