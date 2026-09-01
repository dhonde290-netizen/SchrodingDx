# 02 — Complete System Architecture & Node-by-Node Breakdown
## Hybrid Quantum Machine Learning Platform for Early Disease Detection

> **Purpose**: This document explains every single component of the platform — what it does, how it connects to everything else, and why we built it that way. Written so that anyone — even someone who has never seen the codebase before — can understand the entire architecture in simple language.

---

## Table of Contents

1. [The 30,000-Foot View: How Everything Connects](#1-the-30000-foot-view-how-everything-connects)
2. [Diagram A — Full System Overview](#2-diagram-a--full-system-overview)
3. [Diagram B — LangGraph Node-by-Node Flow (Detailed)](#3-diagram-b--langgraph-node-by-node-flow-detailed)
4. [Deep Dive: The 6 LangGraph Nodes in Plain English](#4-deep-dive-the-6-langgraph-nodes-in-plain-english)
5. [Diagram C — Quantum Machine Learning Model Architectures](#5-diagram-c--quantum-machine-learning-model-architectures)
6. [Diagram D — Full Request Lifecycle (Sequence Diagram)](#6-diagram-d--full-request-lifecycle-sequence-diagram)
7. [The Shared State Schema: `QuantumDiseaseState`](#7-the-shared-state-schema-quantumdiseasestate)
8. [The 6 System Layers Explained](#8-the-6-system-layers-explained)

---

## 1. The 30,000-Foot View: How Everything Connects

Think of this system like a **cutting-edge medical diagnostic hospital with 6 specialized departments working in harmony**:

```
[ 🖥️ Layer 1: Next.js + Tauri Desktop UI ]
  (The Clinic Reception & Doctor's Dashboard)
                     │
                     ▼  (HTTP / JSON API calls)
[ ⚡ Layer 2: FastAPI Backend Engine ]
  (The Hospital Coordinator & Data Router)
                     │
                     ▼
[ 🧠 Layer 3: LangGraph 6-Node State Machine ]
  (The Chief Medical AI Brain — 6 Diagnostic Stations)
                     │
        ┌────────────┴────────────┐
        ▼                         ▼
[ ⚛️ Layer 4: Quantum Core ]  [ ⚖️ Layer 5: Classical Baselines ]
  (PennyLane + PyTorch)         (XGBoost, Random Forest, SVM)
        │                         │
        └────────────┬────────────┘
                     ▼
[ 💾 Layer 6: State Checkpoint Database ]
  (Real-Time Audit Trail & Task Memory)
```

---

## 2. Diagram A — Full System Overview

```mermaid
graph TB
    subgraph UI["🖥️ USER INTERFACE — Next.js 14 + Tauri v2 Desktop"]
        Upload["Biomedical Ingestion Portal<br/>(EHR CSV · Gene Expression · Biopsy Data)"]
        CircView["Interactive Quantum Circuit Visualizer<br/>(Live Qubits · Rotation Gates · CNOT Ladders)"]
        BenchView["Classical vs Quantum Battleground<br/>(Live ROC Curves · Precision-Recall · Radar Charts)"]
        XaiView["Q-XAI Clinical Biomarker Heatmap<br/>(Parameter-Shift Saliency · Biomarker Attribution)"]
        DiagReport["Patient Risk Stratification Card<br/>(Cancer / Heart / Neuro Early Detection Probability)"]
    end

    subgraph API["⚡ BACKEND API — FastAPI · main.py · port 8000"]
        EP_Ingest["POST /api/quantum/ingest<br/>Clean, normalize, impute missing values"]
        EP_Circ["POST /api/quantum/circuit/inspect<br/>Generate dynamic QASM & SVG diagrams"]
        EP_Train["POST /api/quantum/train<br/>Asynchronous hybrid quantum training job"]
        EP_Pred["POST /api/quantum/predict<br/>Fast inference on patient sample"]
        EP_Bench["POST /api/quantum/benchmark/run<br/>Run 5-fold CV vs Classical Baselines"]
        EP_Explain["POST /api/quantum/explain<br/>Compute Q-XAI parameter-shift attribution"]
    end

    subgraph LG["🧠 LANGGRAPH STATE MACHINE — backend/langgraph_qml.py"]
        N1["Node 1 · IngestionAgent<br/>Schema quarantine, KNN imputation & normalization"]
        N2["Node 2 · DynamicQuantumAllocationAgent<br/>Compute QUS · Dynamic Qubits · Pathway Decomposition"]
        N3["Node 3 · QuantumEncodingAgent<br/>Angle Embedding · ZZ-Feature Map · QASM generation"]
        N4["Node 4 · HybridExecutionAgent<br/>VQC · QSVM · Hybrid QNN Execution"]
        N5["Node 5 · QXaiAgent<br/>Parameter-shift gradients · Quantum Confidence Cq"]
        N6["Node 6 · BenchmarkOrchestrator<br/>Dual-track arbitration · Classical fail-safe"]
        State[("QuantumDiseaseState<br/>Shared diagnostic dictionary<br/>passed through all 6 nodes")]
    end

    subgraph QML["⚛️ HYBRID QUANTUM-CLASSICAL ENGINE — backend/src/quantum/"]
        VQC["Variational Quantum Classifier<br/>(Strongly Entangling Layers)"]
        QSVM["Quantum Support Vector Machine<br/>(Quantum State Fidelity Kernel)"]
        HQNN["Hybrid Quantum Neural Net<br/>(Autoencoder → PQC → Dense Head)"]
        Classic["Classical Baseline Ensemble<br/>(XGBoost · Random Forest · RBF-SVM · MLP)"]
    end

    subgraph Sim["🔮 HARDWARE ABSTRACTION & TELEMETRY — simulator_backend.py"]
        Telemetry["Deterministic Telemetry Evaluator<br/>(Socket status · Packet drop ≤ 1.5% · CNOT drift ≤ 1.8%)"]
        PL_Sim["Local C++ Simulator<br/>(pennylane-lightning · AVX-512)"]
        QPU["Remote Cloud QPU<br/>(IBM Quantum / AWS Braket)"]
    end

    subgraph Storage["💾 IN-MEMORY STATE STORE"]
        DB[("STATE_CHECKPOINT_DB<br/>dict keyed by task_id<br/>holds QuantumDiseaseState snapshots")]
    end

    %% UI to API
    Upload -->|"Upload Data"| EP_Ingest
    CircView <-->|"Inspect Circuit"| EP_Circ
    BenchView <-->|"Compare Metrics"| EP_Bench
    XaiView <-->|"Get Biomarkers"| EP_Explain
    DiagReport <-->|"Patient Diagnostic"| EP_Pred

    %% API to LangGraph
    EP_Pred -->|"Run Pipeline"| N1
    EP_Train -->|"Run Training"| N1

    %% LangGraph Flow
    N1 --> N2 --> N3 --> N4 --> N5 --> N6
    N1 & N2 & N3 & N4 & N5 & N6 <-->|"Read / Write"| State
    State -->|"Snapshot after each step"| DB

    %% Execution
    N4 --> Telemetry
    Telemetry -->|"Passed checks"| QPU
    Telemetry -->|"Failed checks"| PL_Sim
    PL_Sim & QPU --> VQC & QSVM & HQNN
    N6 --> Classic
```

---

## 3. Diagram B — LangGraph Node-by-Node Flow (Detailed)

This flowchart shows the exact step-by-step thinking process that occurs when patient data enters the system:

```mermaid
flowchart TD
    Start(["🟢 Diagnostic Request Started\n(POST /api/quantum/predict)"])

    subgraph Init["Initialize Shared State"]
        IS["Create QuantumDiseaseState\ntask_id · patient_id · disease_category\nraw_features · current_status = 'initializing'"]
    end

    subgraph Node1["Node 1 — IngestionAgent  📥  (The Bouncer)"]
        I1["Pydantic v2 Schema Quarantine Check"]
        I2{"Any corrupted or\nmissing values?"}
        I3["Apply KNN Imputation & Z-Score Normalization"]
        I4["Log schema warning in state['errors']"]
        I5["Update status: 'data_validated'"]
    end

    subgraph Node2["Node 2 — DynamicQuantumAllocationAgent  🧠  (The Strategist)"]
        A1["Calculate Mutual Information & Entanglement Entropy"]
        A2["Compute Quantum Utility Score QUS(x)"]
        A3{"QUS Score Level?"}
        A4["Path A: QUS < 0.35\nLinear pathology → Flag Pure Classical"]
        A5["Path B: 0.35 ≤ QUS ≤ 0.85\nDynamic Qubits: n* = clip(⌈log₂ Dim⌉, 4, 14)\nPathway Decomposition (DNA Repair, Cell Cycle)"]
        A6["Path C: QUS > 0.85\nHigh epistasis → Full ZZ-Quantum Kernel"]
        A7["Check ClinVar Pathogenic Mutation Bypass\n(If high-risk mutation present, skip compression!)"]
        A8["Apply β-VAE Disentanglement (Isolate inflammation)"]
        A9["Update status: 'features_allocated'"]
    end

    subgraph Node3["Node 3 — QuantumEncodingAgent  ⚛️  (The Translator)"]
        E1{"Selected Quantum\nEncoding Method?"}
        E2["Angle Embedding: Ry(x_j) into [-π, π]"]
        E3["Amplitude Embedding: Normalized State Vector"]
        E4["ZZ-Feature Map: Second-order entangled Pauli"]
        E5["Generate dynamic QASM string & SVG for visualizer"]
        E6["Update status: 'quantum_encoded'"]
    end

    subgraph Node4["Node 4 — HybridExecutionAgent  ⚡  (The Engine)"]
        H1["Run Deterministic Protocol Telemetry Check\n(TCP drop ≤ 1.5%, pending jobs ≤ 15, CNOT error ≤ 1.8%)"]
        H2{"Telemetry Passed?"}
        H3["Dispatch to Remote IBM Quantum Cloud QPU"]
        H4["Execute on Local Fast C++ Engine (pennylane-lightning)"]
        H5["Execute VQC, QSVM, or Hybrid QNN"]
        H6["Measure Pauli-Z Expectation ⟨Z_j⟩ & Density Matrix Purity γ"]
        H7["Update status: 'quantum_executed'"]
    end

    subgraph Node5["Node 5 — QXaiAgent  🔍  (The Detective)"]
        X1["Compute Analytical Parameter-Shift Gradients\ng_j = [f(θ + π/2) - f(θ - π/2)] / 2"]
        X2["Map gradients to clinical biomarker names (e.g. BRCA1, Area Worst)"]
        X3["Compute Quantum Confidence:\nC_q = Tr(ρ²) × |⟨Z⟩|"]
        X4["Evaluate Quantum Fisher Information (QFIM) for barren plateaus"]
        X5["Update status: 'explained'"]
    end

    subgraph Node6["Node 6 — BenchmarkOrchestrator  ⚖️  (The Judge)"]
        O1["Execute Classical Baselines in parallel (XGBoost, Random Forest)"]
        O2{"Is Quantum Confidence\nC_q ≥ 0.85?"}
        O3["✅ High Confidence!\nStatus = 'verified_quantum_consensus'\nPrimary Diagnosis = Quantum Model"]
        O4{"Does Classical Baseline\nagree with Quantum?"}
        O5["⚠️ Warning: Low Quantum Confidence\nStatus = 'classical_fallback_needs_human'\nDefault to Classical Consensus"]
        O6["Escalate to Human Pathologist Review (`needs_human`)"]
    end

    End(["🏁 Deliver Final Diagnostic JSON Report\n(UI renders Risk Card, Biomarkers & Circuit)"])

    Start --> Init --> Node1
    I1 --> I2
    I2 -->|Yes| I3 --> I4 --> I5
    I2 -->|No| I5
    I5 --> Node2
    A1 --> A2 --> A3
    A3 -->|< 0.35| A4 --> A8
    A3 -->|0.35 - 0.85| A5 --> A7 --> A8
    A3 -->|> 0.85| A6 --> A7 --> A8
    A8 --> A9 --> Node3
    E1 -->|Angle| E2 --> E5
    E1 -->|Amplitude| E3 --> E5
    E1 -->|ZZ-Map| E4 --> E5
    E5 --> E6 --> Node4
    H1 --> H2
    H2 -->|Passed| H3 --> H5
    H2 -->|Failed| H4 --> H5
    H5 --> H6 --> H7 --> Node5
    X1 --> X2 --> X3 --> X4 --> X5 --> Node6
    O1 --> O2
    O2 -->|Yes| O3 --> End
    O2 -->|No| O4
    O4 -->|Agree| O5 --> End
    O4 -->|Disagree| O6 --> End
```

---

## 4. Deep Dive: The 6 LangGraph Nodes in Plain English

Here is why each node exists, what it does, and what would fail if it were removed:

---

### 📥 Node 1: IngestionAgent (The Bouncer)
- **What it does in one sentence:** Validates incoming patient data, stops corrupted or adversarial inputs, and repairs missing values.
- **Why it matters:** Doctors and researchers upload real-world messy CSVs with missing blood test numbers, negative blood pressure typos, or text in numeric columns. If bad data enters a quantum circuit, rotation angles become `NaN` and crash the math.
- **How it works:** Uses **Pydantic v2 validation**. If values are missing, it applies **K-Nearest Neighbors (KNN) imputation** using historical baselines and normalizes numbers using Z-score scaling.
- **Analogy:** Like a hospital triage nurse who checks a patient's chart at the door, catches missing paperwork, and fixes obvious typos before the doctor sees them.

---

### 🧠 Node 2: DynamicQuantumAllocationAgent (The Strategist)
- **What it does in one sentence:** Decides whether this specific patient actually needs quantum computing, how many qubits to provision, and preserves critical cancer mutations from being lost in compression.
- **Why it matters:** 
  - **No Hardcoded Rules:** Older prototypes hardcoded "always use 8 qubits." That is bad engineering. Some diseases are simple and should run on classical models to save compute. Other diseases involve complex multi-gene epistasis and need 12 qubits.
  - **The ClinVar Pathogenic Mutation Bypass:** If a patient has a known, deadly mutation (e.g. *BRCA1* point mutation), this agent bypasses compression and connects that mutation directly to a quantum rotation gate.
  - **$\beta$-VAE Disentanglement:** Isolates general heart inflammation from subtle tumor signals so they don't corrupt each other.
- **Analogy:** Like a senior chief medical officer who looks at a case and says: *"This is a simple case, send it to standard lab tests. But this other case is an intricate genetic puzzle — route it to our advanced quantum research unit."*

---

### ⚛️ Node 3: QuantumEncodingAgent (The Translator)
- **What it does in one sentence:** Translates classical patient numbers (blood pressure, gene counts) into physical quantum rotation angles and generates the interactive circuit diagram.
- **Why it matters:** Quantum computers do not understand raw numbers like `cholesterol = 240`. They only understand quantum states ($|\psi\rangle$). This node scales numbers into angles $[-\pi, \pi]$ and applies rotation gates ($R_y, R_z$) and entanglement operations (CNOTs). It also writes the **QASM code** that powers the live circuit visualizer on the frontend.
- **Analogy:** Like an expert interpreter translating English medical records into musical sheet notes so a symphony orchestra (the quantum computer) can play the tune.

---

### ⚡ Node 4: HybridExecutionAgent (The Quantum Engine)
- **What it does in one sentence:** Evaluates network and QPU hardware telemetry and executes the quantum circuit either on a local high-speed C++ engine or remote IBM Quantum hardware.
- **Why it matters:**
  - **Deterministic Telemetry (No Timeouts):** Instead of waiting for arbitrary 2-minute timeouts, it checks TCP packet loss ($\le 1.5\%$), QPU queue length (`pending_jobs <= 15`), and physical CNOT gate error rates ($\le 1.8\%$).
  - **Local vs. Cloud:** If internet drops or IBM queues are backed up, it instantly executes locally on `pennylane-lightning` using compiled C++ AVX-512 instructions in **under 50 milliseconds**.
- **Analogy:** Like a smart dual-engine hybrid vehicle that seamlessly switches between electric and fuel engines based on battery health without the driver ever feeling a stutter.

---

### 🔍 Node 5: QXaiAgent (The Detective & Explainer)
- **What it does in one sentence:** Calculates the exact mathematical confidence of the quantum measurement and explains *why* the disease was diagnosed.
- **Why it matters:** Doctors will never trust a "black box" AI. This node uses the quantum **Parameter-Shift Rule** to compute analytical derivatives, creating an interactive biomarker attribution bar chart (e.g., *Area Worst: 38%*, *Concave Points: 26%*, *BRCA1: 18%*). It also calculates **Quantum Confidence ($C_q$)** from state purity and observable variance.
- **Analogy:** Like a forensic scientist who doesn't just say "Guilty," but provides the fingerprint analysis, DNA match, and timeline explaining exactly how the crime happened.

---

### ⚖️ Node 6: BenchmarkOrchestrator (The Judge & Safety Arbiter)
- **What it does in one sentence:** Compares the quantum diagnosis against classical baselines (XGBoost / Random Forest) and acts as the ultimate patient safety gatekeeper.
- **Why it matters:** Patient lives are at stake. If the quantum circuit's confidence is low ($C_q < 0.85$) or if the case is an ambiguous edge case, the system **refuses to make a blind guess**. It automatically falls back to the classical ensemble and escalates the file to a human pathologist (`needs_human`).
- **Analogy:** Like a hospital medical review board that double-checks an experimental test against standard hospital lab results before signing the final medical report.

---

## 5. Diagram C — Quantum Machine Learning Model Architectures

```mermaid
graph LR
    subgraph VQC["1. Variational Quantum Classifier (VQC) — vqc_model.py"]
        direction TB
        INV["Input: Scaled Latent Features [x1 ... xn] ∈ [-π, π]"]
        EMBV["Angle Embedding Layer\nQubit j: Ry(xj) |0⟩"]
        ANS["Strongly Entangling Layers (L = 3)\nSingle-qubit Euler Rotations Rz·Ry·Rz\nCyclic CNOT Entanglement Ladders"]
        MEASV["Local Pauli-Z Measurements\n⟨Zj⟩ = ⟨0| U†(θ,x) Zj U(θ,x) |0⟩ ∈ [-1, 1]"]
        HEADV["Classical Linear Head\ny_hat = σ(Σ w_j ⟨Zj⟩ + b)"]
        INV --> EMBV --> ANS --> MEASV --> HEADV
    end

    subgraph QSVM["2. Quantum Support Vector Machine (QSVM) — qsvm_model.py"]
        direction TB
        INQ["Input: High-Dimensional Gene Vectors xi, xj"]
        ZZMAP["ZZ-Feature Map (2nd Order Pauli)\nU_Φ(x) = exp(i Σ xj Zj + i Σ (π-xj)(π-xk) Zj Zk) H⊗n"]
        FID["Quantum State Fidelity Kernel\nK(xi, xj) = |⟨ϕ(xi) | ϕ(xj)⟩|²"]
        DUAL["Classical SVM Dual Quadratic Solver\nmax_α Σ αi - 0.5 Σ αi αj yi yj K(xi, xj)"]
        INQ --> ZZMAP --> FID --> DUAL
    end

    subgraph HQNN["3. Hybrid Quantum Neural Network (HQNN) — hybrid_qnn.py"]
        direction TB
        INH["Input: Multi-Modal Raw Data (20,000 RNA + Clinical EHR)"]
        PRE["Classical PyTorch Dense Autoencoder\n20,000 ──> 256 ──> 64 ──> n* Latent Features"]
        QLAY["PennyLane qml.qnn.TorchLayer\nParameterized Quantum Circuit (PQC)"]
        POST["Classical Softmax Classification Head\nMulti-Class Risk Output (Stage 0, I, II, III)"]
        INH --> PRE --> QLAY --> POST
    end
```

---

## 6. Diagram D — Full Request Lifecycle (Sequence Diagram)

Here is the complete chronological journey of a single patient diagnosis request:

```mermaid
sequenceDiagram
    actor Doctor as 👨‍⚕️ Clinician / Researcher
    participant UI as 🖥️ Next.js Frontend
    participant API as ⚡ FastAPI Backend
    participant LG as 🧠 LangGraph Engine
    participant Agent as 🤖 Allocation Agent
    participant Telemetry as 🔮 Telemetry Evaluator
    participant QPU as ⚛️ Quantum Simulator (C++)
    participant DB as 💾 State Checkpoint DB

    Doctor->>UI: Selects "Breast Cancer", Uploads Patient Biopsy CSV
    UI->>API: POST /api/quantum/predict { patient_id: "PT-9042", features: [...] }
    API->>LG: run_pipeline(patient_id, features, disease="oncology")

    Note over LG: Node 1 — IngestionAgent
    LG->>LG: Pydantic schema validation & KNN imputation
    LG->>DB: Checkpoint state (status: "data_validated")

    Note over LG: Node 2 — DynamicQuantumAllocationAgent
    LG->>Agent: Evaluate Mutual Information & Epistasis
    Agent->>Agent: Compute QUS(x) score ──> QUS = 0.74
    Agent->>Agent: Provision dynamic qubits: n* = 8
    Agent->>Agent: Check ClinVar bypass & apply β-VAE disentanglement
    LG->>DB: Checkpoint state (status: "features_allocated")

    Note over LG: Node 3 — QuantumEncodingAgent
    LG->>LG: Encode features via Angle Embedding into [-π, π]
    LG->>LG: Generate dynamic QASM & SVG circuit representation
    LG->>DB: Checkpoint state (status: "quantum_encoded")

    Note over LG: Node 4 — HybridExecutionAgent
    LG->>Telemetry: Check socket drop & QPU calibration drift
    Telemetry-->>LG: Telemetry verified (Local fast C++ selected)
    LG->>QPU: Execute 8-Qubit VQC with Strongly Entangling Layers
    QPU-->>LG: Pauli-Z expectation values ⟨Zj⟩ & State Purity γ = 0.984
    LG->>DB: Checkpoint state (status: "quantum_executed")

    Note over LG: Node 5 — QXaiAgent
    LG->>LG: Compute Parameter-Shift gradients for all features
    LG->>LG: Map gradients to named biomarkers (Area Worst, BRCA1)
    LG->>LG: Compute Quantum Confidence: Cq = 0.942
    LG->>DB: Checkpoint state (status: "explained")

    Note over LG: Node 6 — BenchmarkOrchestrator
    LG->>LG: Run classical XGBoost / Random Forest in parallel
    LG->>LG: Verify Cq = 0.942 ≥ 0.85 threshold ──> PASS!
    LG->>DB: Checkpoint state (status: "verified_quantum_consensus")

    LG-->>API: Return final QuantumDiseaseState
    API-->>UI: JSON { prediction: "Malignant", probability: 0.938, Cq: 0.942, biomarkers: [...] }
    UI->>Doctor: Renders Patient Risk Card + Interactive Circuit + Biomarker Heatmap
```

---

## 7. The Shared State Schema: `QuantumDiseaseState`

The entire platform communicates using a single, unified Python `TypedDict` that travels through all 6 nodes:

```python
class QuantumDiseaseState(TypedDict):
    # ── 1. Patient & Job Identity ──────────────────────────────────────────
    task_id:                    str          # Unique task UUID (e.g. "qtask-4f81c9")
    patient_id:                 str          # Anonymized patient ID (e.g. "PT-9042")
    disease_category:           str          # "oncology" | "cardiovascular" | "neurology"
    dataset_source:             str          # "WDBC" | "TCGA_BRCA" | "CLEVELAND" | "OASIS"

    # ── 2. Raw & Preprocessed Data ─────────────────────────────────────────
    raw_biomedical_features:    Dict[str, float]  # Original input parameters
    cleaned_features:           List[float]       # Imputed, scaled continuous values
    compressed_latent_features: List[float]       # Latent pathway vector (length = n*)
    clinvar_bypass_flags:       List[str]         # Identified pathogenic mutations

    # ── 3. Dynamic Agentic Allocation ──────────────────────────────────────
    quantum_utility_score:      float        # QUS metric (0.0 to 1.0)
    allocated_qubit_count:      int          # Dynamic budget n* (e.g. 8 qubits)
    circuit_depth:              int          # Layer depth L (e.g. 3 layers)
    selected_encoding:          str          # "angle" | "amplitude" | "zz_feature_map"
    quantum_circuit_qasm:       str          # Dynamic QASM string for UI visualizer

    # ── 4. Execution Telemetry ─────────────────────────────────────────────
    execution_backend:          str          # "pennylane_lightning" | "ibm_quantum"
    telemetry_status:           str          # "verified_nominal" | "local_failover"
    measured_state_purity:      float        # Density matrix purity Tr(ρ²)

    # ── 5. Diagnostic Predictions & Confidence ─────────────────────────────
    predicted_condition:        str          # "Malignant" | "Benign" | "High_Risk_CAD"
    malignancy_probability:     float        # Continuous disease probability [0.0, 1.0]
    quantum_confidence_score:   float        # Unified Cq metric [0.0, 1.0]

    # ── 6. Explainability (Q-XAI) ──────────────────────────────────────────
    biomarker_attributions:     List[Dict]   # [{name: "Area Worst", importance: 0.38}, ...]
    qfim_eigenvalue_max:        float        # Barren plateau monitoring metric

    # ── 7. Classical Benchmark Consensus ───────────────────────────────────
    classical_baseline_consensus: Dict       # {xgboost: 0.912, random_forest: 0.905}
    arbitration_decision:       str          # "quantum_primary" | "classical_fallback"
    quality_status:             str          # "verified_quantum_consensus" | "needs_human"
    errors:                     List[str]    # Append-only audit error log
```

---

## 8. The 6 System Layers Explained

| Layer # | Layer Name | Technology Stack | Primary Function |
|---|---|---|---|
| **Layer 1** | **User Interface & Desktop Shell** | Next.js 14, Tailwind CSS, Tauri v2, Rust | Visual dashboard, file uploader, live interactive quantum circuit visualizer, and biomarker radar charts. |
| **Layer 2** | **Backend API Gateway** | FastAPI, Uvicorn, Pydantic v2 | High-concurrency async REST API handling authentication, request routing, and job polling. |
| **Layer 3** | **Workflow State Machine** | LangGraph, Python 3.10+ | Orchestrates the 6 diagnostic nodes with persistent checkpointing (`STATE_CHECKPOINT_DB`). |
| **Layer 4** | **Quantum ML Model Cluster** | PennyLane, PyTorch (`TorchLayer`), Qiskit | Implements the VQC, QSVM, and Hybrid QNN models. |
| **Layer 5** | **Classical Baseline Ensemble** | Scikit-Learn, XGBoost | Parallel validation ensemble ensuring the system never underperforms classical state-of-the-art. |
| **Layer 6** | **Telemetry & Simulation Abstraction** | PennyLane-Lightning (C++ AVX-512), IBM Qiskit Runtime | Manages zero-timeout deterministic hardware health checks and sub-second simulation execution. |
