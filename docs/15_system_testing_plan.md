# 15 — Complete System Testing & QA Plan
## SchrodingDx Hybrid Quantum-Classical Platform

> **Purpose**: A comprehensive strategy for verifying and validating all components of the SchrodingDx platform. This document outlines the testing methodology, tools, and coverage requirements for the frontend, backend, quantum machine learning engine, therapeutic CRISPR engine, and infrastructure.

---

## Table of Contents

1. [Testing Philosophy](#1-testing-philosophy)
2. [Backend & LangGraph Engine Testing](#2-backend--langgraph-engine-testing)
3. [Quantum Machine Learning (QML) Testing](#3-quantum-machine-learning-qml-testing)
4. [Therapeutic (CRISPR) Engine Testing](#4-therapeutic-crispr-engine-testing)
5. [Frontend & Tauri UI Testing](#5-frontend--tauri-ui-testing)
6. [End-to-End (E2E) & Integration Testing](#6-end-to-end-e2e--integration-testing)
7. [Performance & Load Testing](#7-performance--load-testing)
8. [Clinical & Safety Validation](#8-clinical--safety-validation)

---

## 1. Testing Philosophy

The SchrodingDx platform deals with critical medical diagnoses. The testing philosophy is governed by:
- **Zero Mocked Math**: Mathematical transformations and quantum circuit outputs must be tested against analytical ground truths, not just mocked responses.
- **Deterministic Hardware Evaluation**: Telemetry and fallback mechanisms must be tested by forcibly failing network sockets and injecting simulated queue depths.
- **Clinical Safety Gates**: Tests must ensure the system strictly respects the `P(Malignant) >= 0.85` and Quantum Confidence ($C_q$) thresholds before prescribing therapies.

---

## 2. Backend & LangGraph Engine Testing

**Tooling**: `pytest`, `pytest-asyncio`, `httpx` (for API testing), `fakeredis` (for state mocks).

### 2.1. API Route Testing
- **Endpoints**: `POST /api/quantum/predict`, `POST /api/quantum/explain`, `GET /api/quantum/stream/{task_id}`.
- **Strategy**: Send valid/invalid Pydantic schemas. Verify HTTP 422 for malformed requests. Ensure `task_id` is generated and SSE stream initializes correctly.
- **Graceful Degradation**: Test API behavior when the database or Redis cache is unavailable (must fallback to in-memory state without crashing).

### 2.2. LangGraph Node Unit Tests
- **Node 0 (Routing)**: Provide heavily correlated features (Case B) and ensure output routes to `quantum_encoded`. Provide orthogonal features (Case A) and ensure output routes directly to `benchmarking`.
- **Node 5 (Therapeutic Handoff)**: Mock `TherapeuticHandoffClient`. Ensure it only triggers if $C_q >= 0.85$ and disease is actionable. Test network timeout exceptions to ensure the diagnostic pipeline completes even if the CRISPR engine is unreachable.

---

## 3. Quantum Machine Learning (QML) Testing

**Tooling**: `pytest`, `pennylane`, `torch`.

### 3.1. Circuit Execution & Gradients
- **Circuit Validity**: Test `vqc_model` and `qsvm_model` with $n=4, 8, 12$ qubits. Assert output expectation values are strictly within $[-1, 1]$.
- **Parameter-Shift Rule**: Use `torch.autograd` to compute gradients and assert they exactly match the analytical gradients produced by the manual parameter-shift lazy node (`Node 5`).
- **ClinVar Bypass**: Provide a known pathogenic rsID flag and assert that the generated QASM includes the exact $+\frac{\pi}{2}$ rotation on the targeted pathway qubit.

### 3.2. Telemetry Evaluator
- **Socket Mocks**: Mock `socket.create_connection` to throw `OSError`. Assert the evaluator instantly returns `False` for hardware feasibility and falls back to `pennylane-lightning`.
- **Queue Simulation**: Mock the IBM Quantum backend status. Assert that `pending_jobs > 15` triggers the local C++ fallback.

---

## 4. Therapeutic (CRISPR) Engine Testing

*(Repository: `EDI-CRISPR-Therapeutic`)*
**Tooling**: `pytest`, `biopython` mocks.

### 4.1. Core Logic
- **PAM Scanner**: Provide a synthetic sequence with known NGG, NAG, and NG sites on both `+` and `-` strands. Assert the scanner identifies all of them and correctly categorizes them.
- **Target Efficiency Gate**: Mock the neural surrogate to return efficiency scores of 0.40 and 0.65. Assert that the 0.40 candidate is flagged/dropped by the $>= 60\%$ safety gate (Gap G-9).
- **Bioinformatics MCP**: Test the integration with external APIs (NCBI, Ensembl, ClinVar) using pre-recorded `vcrpy` cassette responses to ensure deterministic testing without hitting rate limits.

---

## 5. Frontend & Tauri UI Testing

**Tooling**: `Jest`, `React Testing Library`, `Playwright` (for E2E).

### 5.1. Component Unit Tests
- **DiseaseRiskCard**: Feed mock state with $C_q = 0.60$. Assert the amber "Classical Fallback Active" banner renders and the red malignant badge does *not* render.
- **SSEProgressBar**: Simulate incoming EventSource messages mapping to nodes 0 through 5. Assert the UI correctly pulses the active node and checks off completed ones.
- **CircuitViewer**: Provide a mock QASM string. Assert the SVG renders the correct number of horizontal wire lines and gate boxes.
- **QuantumPreprocess**: Provide a mock dataset with PII. Assert `stripPII` drops sensitive fields, `imputeMissingValues` fills NaNs accurately, `winsorize` caps at $\pm4\sigma$, and `zScoreToAngles` returns valid $[- \pi, \pi]$ rotations.

### 5.2. Tauri Native OS Testing
- **Filesystem Permissions**: Test drag-and-drop file upload capabilities within the Tauri isolated webview.
- **Window Management**: Verify that the application renders correctly at $1440 \times 900$ and scales fluidly without overflow.

---

## 6. End-to-End (E2E) & Integration Testing

**Tooling**: `Docker Compose`, `Playwright`.

### 6.1. Full Pipeline Run (The "Golden Path")
1. Spin up the entire multi-container environment via `docker-compose up`.
2. Playwright navigates to `localhost:3000`.
3. Simulates uploading `wdbc_breast_cancer.csv`.
4. Clicks "Run Quantum Analysis".
5. Asserts the SSE progress bar moves from Ingestion to Completed within 5 seconds.
6. Asserts the `DiseaseRiskCard` renders with a valid probability.
7. Clicks "Generate Biomarker Explanation" and asserts the QXaiHeatmap renders.

### 6.2. Failure Mode Simulations
- **Kill Redis**: Run `docker kill redis-cache` mid-pipeline. Assert the UI gracefully switches from SSE to fallback HTTP polling, and the diagnostic result still renders.
- **Kill CRISPR Engine**: Run `docker kill crispr-engine`. Assert the UI shows the "Therapeutic Engine offline" amber banner but the diagnostic result is fully intact.

---

## 7. Performance & Load Testing

**Tooling**: `k6`, `locust`.

### 7.1. Gateway Throughput
- Target the Go/Fiber `quantum-gateway` on port `8001`.
- Simulate 1,200 concurrent patient evaluations per minute.
- **Success Criteria**: 99th percentile latency $< 150ms$, zero `502 Bad Gateway` errors, rate limiter strictly enforces 60 req/min per IP.

### 7.2. QPU Simulator Concurrency
- Flood the `langgraph-engine` with 50 parallel Case B (High Epistasis) requests.
- **Success Criteria**: The `pennylane-lightning` C++ layer must process these concurrently without memory leaks or OOM crashes (maximum RAM usage $< 2GB$).

---

## 8. Clinical & Safety Validation

These tests require bioinformatician review and form the core of the FDA/CDSCO software compliance package.

- **Baseline Parity Check**: Run 5-fold cross-validation on the WDBC dataset. Assert that the Hybrid VQC model's AUC is strictly greater than or equal to the XGBoost baseline AUC. If quantum performs worse, the test fails.
- **Pathology Preservation**: Manually modify a benign patient profile to include a heavily mutated BRCA1 ClinVar rsID. Assert that the final $P(\text{Malignant})$ shifts dramatically upward, proving the bypass rotation works correctly.
- **Explainability Grounding**: Assert that the top 3 biomarkers identified by the Q-XAI parameter-shift engine map to scientifically established oncogenic drivers for the selected disease arena.
