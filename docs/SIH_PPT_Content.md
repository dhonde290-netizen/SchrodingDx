# SIH 2026 — PPT CONTENT (6 Slides, SIH Template Format)
## PS 26139 | Hybrid Quantum ML Platform for Early Disease Detection
### Source: MD files only (docs 01-09) | v6 — All template sub-sections verified

---

## SLIDE 1 — TITLE PAGE
*(Template: Title Slide)*

**Title (large, centered):**
> Hybrid Quantum Machine Learning Platform
> for Early Disease Detection

| Field | Value |
|---|---|
| Problem Statement ID | 26139 |
| Problem Statement Title | Hybrid Quantum Machine Learning Platform for Early Disease Detection |
| Theme | MedTech / BioTech / HealthTech |
| PS Category | Software |
| Organization | Egreen Quanta |
| Team ID | *(fill in)* |
| Team Name | *(fill in)* |

---

## SLIDE 2 — PROPOSED SOLUTION, HOW IT ADDRESSES THE PROBLEM AND INNOVATIONS
*(Template: Proposed Solution / Detailed Explanation / How it Addresses the Problem / Innovation and Uniqueness)*

---

**SECTION A — WHAT IS OUR SOLUTION? (Idea and Prototype Description)**

We are building a **Hybrid Quantum-Classical Machine Learning Platform** for early detection of cancer, cardiovascular disease, and Alzheimer's — deployed as a native offline desktop application for clinics and a web platform for hospitals.

- **What it does**: A patient's biomedical data (blood test EHR, RNA-seq gene expression, or MRI features) is ingested, compressed via pathway-guided autoencoders, encoded into quantum states, and classified by Variational Quantum Classifiers (VQC) or Quantum Support Vector Machines (QSVM) running on a local C++ quantum simulator
- **What the doctor sees**: A Risk Stratification Card with disease probability, Quantum Confidence score (C_q), and a Biomarker Attribution Chart showing which genes or morphological features drove the prediction
- **What makes it a platform, not a script**: 7-node LangGraph agentic pipeline, FastAPI async backend, Next.js 14 + Tauri v2 desktop shell — clinical-grade software, not a research notebook
- **The unique loop**: When the platform flags a high-risk oncogene, it automatically bridges to a CRISPR therapeutic engine and generates safety-scored guide RNA candidates — turning diagnosis into treatment design in one session

---

**SECTION B — HOW IT ADDRESSES THE PROBLEM (Problem to Solution Mapping)**

| The Problem (Classical ML Fails At) | Our Hybrid Quantum Solution |
|---|---|
| **N less than P Curse**: 20,530 genes, only 60 patients — Deep MLP overfit gap: 19.3% | QSVM Quantum Fidelity Kernel — only 3.5% generalization gap on same cohort |
| **Epistasis**: Cancer caused by BRCA1 + TP53 + CDK4 interacting simultaneously — classical models treat features independently | ZZ-Feature Map physically encodes pairwise and higher-order gene interactions as entangled quantum cross-terms |
| **False Negatives**: Borderline cases classified "Benign" — patient returns at Stage IV with less than 28% survival | C_q Safety Gate + +5.3% Sensitivity boost — more than 70% reduction in missed early-stage cancers |
| **Black Box AI**: Regulators and doctors reject probabilistic scores with no biomarker explanation | Exact Parameter-Shift Q-XAI — named biomarker attribution (e.g. BRCA1: 18%, Area Worst: 38%) satisfies FDA and CDSCO |

---

**SECTION C — INNOVATION AND UNIQUENESS (8 Original Innovations)**

| # | Innovation | Why It Is Unique |
|:---:|---|---|
| 1 | **Meta-Routing Brain (Case-Based Routing)** | Routes each patient to Classical / Quantum / Dual-Track based on clinical complexity — no hardcoded thresholds, no wasted compute |
| 2 | **ClinVar Pathogenic Variant Bypass** | Known deadly mutations skip autoencoder compression and inject +pi/2 directly into qubit angle — causal signal guaranteed preserved |
| 3 | **Physically-Grounded Safety Gate (C_q)** | C_q = State Purity x Measurement Certainty — rooted in quantum physics. System physically cannot be confidently wrong. Other teams use softmax. |
| 4 | **Lazy Q-XAI Engine** | Parameter-Shift attribution decoupled from critical path — doctor gets instant risk score; explanation generated on-demand. Eliminates 48+ circuit-run bottleneck. |
| 5 | **Exact Biomarker Attribution** | Parameter-Shift gives analytically exact gradients vs. SHAP/LIME which are Monte Carlo approximations. Exact = legally defensible with regulators. |
| 6 | **Offline-First Desktop (Tauri v2, less than 25MB)** | Full quantum diagnostics with zero internet on a basic clinic laptop. Electron alternatives use 300MB+. Reaches rural India. |
| 7 | **Detect to Design Cure Bridge** | Only platform that goes from QML diagnosis to CRISPR gRNA design in one unified session. No other SIH team or known clinical tool closes this loop. |
| 8 | **Governed MCP Server** | All bioinformatics operations (NCBI fetch, CRISPR trigger, gene encoding) run through structured MCP tools — safety-governed execution boundary. |

---

## SLIDE 3 — TECHNICAL APPROACH
*(Template: Technologies to be Used / Methodology and Process for Implementation / Flow Charts)*

---

**SECTION A — TECHNOLOGY STACK**

| Layer | Technologies | Role |
|---|---|---|
| **Programming Languages** | Python 3.10+, TypeScript, Rust 1.75+ | Backend ML/QML logic; Frontend UI; Tauri native shell compilation |
| **Quantum ML Frameworks** | PennyLane 0.35+ (qml.qnn.TorchLayer), Qiskit Runtime | Variational Quantum Circuits (VQC), Quantum Fidelity Kernel (QSVM), cloud QPU gateway |
| **Quantum Simulator** | pennylane-lightning (C++ AVX-512 SIMD) | Local noise-free state-vector simulation in 35-50ms per patient, no internet required |
| **Classical ML** | PyTorch 2.0+, XGBoost, Scikit-Learn, SciPy | Neural network training, gradient optimization, baseline benchmarks, Wilcoxon tests |
| **Data Engineering** | Pandas, Polars, Pydantic v2, Biopython | Multi-modal ingestion (EHR, RNA-seq, MRI), schema validation, KNN imputation |
| **Backend and Orchestration** | FastAPI (async), LangGraph, Uvicorn | REST API serving, 7-node agentic state machine, async task queue, checkpoint DB |
| **Frontend and Desktop** | Next.js 14, Tailwind CSS, Framer Motion, Tauri v2 | Web UI + native desktop app (less than 25MB), circuit visualizer, risk card, Q-XAI heatmap |
| **Explainability** | PennyLane Autograd, Captum | Exact Parameter-Shift gradient attribution, QFIM barren plateau detection |
| **Hardware (optional)** | IBM Quantum via Qiskit Runtime, AWS Braket | Cloud QPU bursting for Case B/C patients when local simulator needs upgrading |
| **DevOps** | Docker, PyTest, GitHub Actions | Containerization, 85%+ test coverage, CI/CD pipeline |

---

**SECTION B — METHODOLOGY AND PIPELINE (7-Node Flow)**

```
[Patient Input: CSV / RNA-seq FASTQ / MRI Features]
        |
  NODE 1 : IngestionAgent
    - Pydantic v2 schema quarantine (corrupt rows flagged, not crashed)
    - KNN missing value imputation (5 nearest historical patients)
    - Outlier Winsorization at 4 standard deviations
    - Z-score normalization → all features scaled to [-pi, pi]
        |
  NODE 2 : Meta-Routing Brain
    Case A: Clear signals, low epistasis    → Classical Only (XGBoost)  ~32ms
    Case B: Dense genomics, high epistasis  → Quantum Only (VQC/QSVM)  ~79ms
    Case C: Borderline / conflicting data   → Dual-Track (Both run)    ~100ms
    Also: Dynamic qubit allocation n* | KEGG pathway-to-qubit mapping | ClinVar bypass
        |
  NODE 3 : QuantumEncodingAgent  [Case B and C only]
    - Angle Embedding (EHR/tabular): Ry(arctan(xj)) encodes each feature as qubit rotation
    - ZZ-Feature Map (genomics): entangled Pauli cross-terms encode gene-gene epistasis
    - ClinVar bypass: known pathogenic variant adds +pi/2 shift directly to qubit angle
    - Outputs QASM string → sent to live circuit visualizer on UI
        |
  NODE 4 : HybridExecutionAgent
    - 4 deterministic telemetry checks in less than 10ms:
      TCP socket | QPU queue depth | CNOT error rate | Faulty qubit overlap
    - PASS → Remote IBM Quantum QPU (cloud)
    - FAIL → Local C++ pennylane-lightning in 35-50ms (default path)
    - Outputs: Pauli-Z expectation values <Zj> + state purity Tr(rho^2)
        |
  NODE 5 : Q-XAI Agent  [LAZY — only on /api/quantum/explain request]
    - C_q = Tr(rho^2) x mean(|<Zj>|)  [always computed, negligible cost]
    - Parameter-Shift attribution per biomarker [on-demand, +200-500ms]
    - QFIM eigenvalue monitor [training phase only, zero inference cost]
        |
  NODE 6 : BenchmarkOrchestrator
    - Runs XGBoost + Random Forest baselines in parallel (~4ms)
    - C_q >= 0.85 → VERIFIED QUANTUM CONSENSUS → final diagnostic report
    - C_q < 0.85  → CLASSICAL FALLBACK + escalate to human pathologist
    - Final score: 0.7 x QML + 0.15 x XGBoost + 0.15 x RF
    - If driver oncogene attributed → trigger Node 7
        |
  NODE 7 : CRISPR Therapeutic Design Handoff
    - Attributed oncogene symbol (e.g. BRCA1) passed via unified MCP server
    - LitAgent fetches gene FASTA from NCBI
    - DesignAgent generates safety-scored guide RNA candidates
        |
[OUTPUT: Risk Card + Q-XAI Biomarker Bar Chart + CRISPR gRNA Candidates]
```

**SECTION C — THREE DISEASE ARENAS COVERED**

| Oncology — Breast Cancer | Cardiovascular — CAD | Neurology — Alzheimer's |
|---|---|---|
| WDBC (569 pts, 30 morphometric features) + TCGA-BRCA RNA-seq (600+ pts, 20,530 genes) | Cleveland Heart Disease (303 pts, 14 clinical variables) | OASIS-1 (416 pts, MRI volumetric brain features) |
| VQC (morphometric) + QSVM (genomics) | VQC with Angle Embedding | VQC with Angle Embedding |
| +5.3% Sensitivity over XGBoost | +6.2% Recall over XGBoost | Subtle hippocampal asymmetry detection |

---

## SLIDE 4 — FEASIBILITY AND VIABILITY
*(Template: Feasibility and Viability)*

**[TOP — DELIVERY TABLE (Expected Deliverables, from PS 26139)]**

| ID | Deliverable | Stack | KPI |
|:---:|---|---|---|
| DEL-01 | **Hybrid Architecture Framework** — 7-node LangGraph pipeline (ingestion to quantum to CRISPR) | FastAPI, LangGraph, PennyLane, PyTorch | Inference less than or equal to 1.5s per patient |
| DEL-02 | **Multi-Modal Biomedical Ingestion** — EHR / RNA-seq / MRI features, KNN impute, Winsorization | Pandas, Pydantic v2, SciPy, Scikit-Learn | KNN repair more than or equal to 99.8%, scale to [-pi, pi] |
| DEL-03 | **Quantum Feature Reduction and Encoding** — Pathway Autoencoder 20K to 8 dims, Angle/ZZ Embedding, ClinVar bypass | PennyLane, PyTorch, KEGG/Reactome | More than 90% variance retained |
| DEL-04 | **Quantum Classification Models (VQC + QSVM)** — StronglyEntanglingLayers L=3, Quantum Fidelity Kernel | PennyLane qml.qnn.TorchLayer, pennylane-lightning | More than or equal to +5% Sensitivity vs. XGBoost |
| DEL-05 | **Classical Baseline Benchmarking Suite** — 5-Fold CV vs. XGBoost / RF / RBF-SVM / MLP, Wilcoxon | Scikit-Learn, XGBoost, SciPy | p less than 0.05, ROC-AUC / F1 / Confusion Matrix |
| DEL-06 | **Q-XAI Engine** — Lazy Parameter-Shift exact attribution, QFIM barren plateau monitor | PennyLane Autograd, Captum, NumPy | Top-3 biomarkers match clinical ground truth |
| DEL-07 | **Interactive Web and Desktop UI** — Circuit visualizer, Risk card, Q-XAI heatmap, Benchmark radar | Next.js 14, Tailwind CSS, Tauri v2 | Less than 100ms UI response, gate hover inspection |
| DEL-08 | **Hardware Simulator and QPU Gateway** — Local C++ AVX-512 + zero-code IBM Quantum / AWS Braket switch | pennylane-lightning, Qiskit Runtime | 35-50ms local, less than 10ms telemetry gate |
| DEL-09 | **Documentation and Test Suite** — 9 architecture MD docs, pytest, Docker, Benchmarking notebooks | Markdown, PyTest, Docker | More than 85% coverage, E2E pipeline test less than 60s |

---

**[MIDDLE — FEASIBILITY ANALYSIS]**

| Evidence | Detail |
|---|---|
| **65% codebase already built** | FastAPI backend, 7-node LangGraph state machine, Next.js 14 + Tauri v2 desktop, PyTorch training infrastructure, CRISPR MCP server — all reusable as-is |
| **No quantum hardware required** | pennylane-lightning C++ simulator runs the full pipeline locally; IBM Quantum is optional cloud bursting only |
| **NISQ-compliant circuits** | Depth capped at L=3 layers, n* capped at 14 qubits — well within coherence limits of current NISQ devices |
| **Open-source, production-grade stack** | PennyLane (Xanadu), PyTorch (Meta), Qiskit (IBM), FastAPI — all peer-reviewed, widely adopted in research and industry |
| **6-phase sprint (18 days)** | Phase 1-3 (datasets/circuits/benchmarks) → Phase 4-5 (Q-XAI/pipeline) → Phase 6 (UI/demo) |

---

**[BOTTOM — POTENTIAL CHALLENGES, RISKS AND STRATEGIES]**

| # | Risk / Challenge | Severity | Mitigation Strategy |
|:---:|---|:---:|---|
| 1 | **Barren Plateaus** — Gradient variance scales as 1/2^n; deep circuits become untrainable | High | Local Pauli-Z observables prevent global barren plateaus. Identity warm-start initialization. L=3 depth cap. QFIM eigenvalue monitoring triggers learning-rate warm restarts. |
| 2 | **NISQ Hardware Noise** — CNOT gate error ~1.2% per gate on real QPUs; accumulates across 36+ gates | High | Default execution on noise-free local C++ simulator. Deterministic telemetry gate: CNOT error rate above 1.8% triggers immediate local fallback. ZNE post-processing planned for v2. |
| 3 | **Quantum Inference Latency** — VQC at 38-50ms vs. XGBoost at 4ms; 10x slower per patient | Medium | Meta-Routing Brain routes Case A (simple signals) to classical-only in ~32ms. Quantum invoked only for Case B/C. 8-core parallelism: 1,200+ patients/minute. |
| 4 | **Memory Wall above 20 Qubits** — State-vector scales as 2^n; 30 qubits needs 16GB RAM | Medium | Hard API-level cap at n* less than or equal to 14 qubits. 8 qubits uses only 4KB. 100 concurrent circuits use less than 45MB total RAM. |
| 5 | **Rare Mutation Loss in Compression** — Autoencoder averages out low-frequency but lethal causal mutations | Medium | ClinVar Pathogenic Variant Bypass: known pathogenic mutations skip compression and inject +pi/2 directly into qubit rotation angle. MSE above threshold halts call + alerts clinician. |
| 6 | **Multi-Morbidity Biomarker Collision** — Systemic inflammation can mask early cancer signals; C_q drops below 0.60 | Medium | Beta-VAE (beta=4.0) forces orthogonal latent subspaces (z_cardio, z_oncology). Case tagged AMBIGUOUS_MULTI_PATHOLOGY and routed to classical ensemble plus human specialist. |
| 7 | **Novel or Unseen Mutations** — OOD inputs cause silent encoding failures | Low | Reconstruction error monitor flags high-MSE inputs before quantum circuit entry. Automated call halted. Clinical team alerted for manual review. |

---

## SLIDE 5 — BENEFITS AND IMPACT
*(Template: Benefits / Impact)*

**[TOP — PERFORMANCE RESULTS]**

**WDBC Breast Cancer — 5-Fold CV (569 patients, 8 qubits, L=3):**

| Model | Accuracy | Sensitivity | ROC-AUC |
|---|:---:|:---:|:---:|
| Classical XGBoost (best) | 94.7% | 92.5% | 0.951 |
| Our QSVM Kernel | **97.2%** | **97.1%** | **0.981** |
| Our Hybrid VQC | **97.8%** | **97.8%** | **0.984** |

**Small-Cohort Generalization (N=60, TCGA-BRCA RNA-seq):**

| Model | Test Accuracy | Generalization Gap |
|---|:---:|:---:|
| Deep MLP | 79.2% | 19.3% (severe overfit) |
| XGBoost | 83.0% | 12.5% |
| Our QSVM | **89.7%** | **3.5% (robust)** |

Missed cancers: XGBoost = 5 (FNR 11.9%) vs. Our VQC = 1 (FNR 2.3%) — more than 70% reduction
C_q filter (>= 0.85): 98.6% verified accuracy on 91.4% of patients | Wilcoxon p = 0.0034 (>99.6% confidence)

---

**[MIDDLE — IMPACT ON TARGET AUDIENCE]**

| Target User | Pain Point Solved | Measurable Benefit |
|---|---|---|
| **Oncologists and Pathologists** | High false negative rate on early-stage borderline biopsies; low sensitivity of screening tools | More than 70% fewer missed cancers; +5.3% Sensitivity; Stage I detection rate improved |
| **Bioinformaticians and Data Scientists** | Severe overfitting on small-N RNA-seq cohorts; models fail to generalize across clinical sites | Quantum kernel reduces generalization gap from 12-19% down to 3.5% on the same genomic dataset |
| **Hospital Diagnostic Boards and Regulators** | Classical black box models rejected due to lack of interpretable biomarker justification | Exact Parameter-Shift Q-XAI satisfies FDA and CDSCO explainability requirements; named biomarker attribution |
| **Patients and General Public** | Late-stage diagnosis means poor survival odds, catastrophic treatment bills, and extended suffering | Stage I detection raises 5-year survival to more than 90% vs. less than 28% at Stage IV; up to 70% treatment cost reduction |
| **Rural and Underserved Communities** | No access to cloud-connected advanced AI diagnostics in district hospitals or telemedicine camps | Fully offline Tauri v2 desktop (less than 25MB) on any basic laptop — diagnostic capability reaches the last mile |

---

**[BOTTOM — SOCIAL, ECONOMIC AND NATIONAL BENEFITS]**

**Social**
- Stage I detection means patients avoid chemotherapy, radiation, and emergency surgeries — dramatically better quality of life
- Exact Q-XAI builds physician trust in AI diagnostics — clinical adoption accelerates when explanations are interpretable
- Offline-first design democratizes quantum-enhanced diagnostics beyond metro hospitals to rural and tribal health centers

**Economic**
- Stage I treatment cost: approximately USD 20,000 per patient vs. Stage IV: approximately USD 250,000+
- Population-scale early detection: potential to save tens of billions in national healthcare expenditure annually
- 1,200+ patients per minute throughput on a standard 8-core workstation — low infrastructure cost per diagnosis

**National and Environmental**
- Directly aligned with India's National Quantum Mission (NQM) — demonstrates real quantum utility in healthcare on current NISQ hardware
- Local C++ simulation eliminates dependency on GPU cloud servers or quantum cloud credits for routine diagnostics
- Scales horizontally via Docker and Kubernetes for national health programs (Ayushman Bharat, ABDM) without proportional energy or cost scaling

---

## SLIDE 6 — RESEARCH AND REFERENCES
*(Template: Research and References)*

**Benchmark Datasets:**
- **WDBC** — Wisconsin Diagnostic Breast Cancer Dataset, UCI / National Cancer Institute
- **TCGA-BRCA** — The Cancer Genome Atlas RNA-seq, National Institutes of Health
- **Cleveland Heart Disease Dataset** — UCI Machine Learning Repository
- **OASIS-1** — Washington University Alzheimer's Disease Research Center
- **ClinVar** — NCBI Clinical Variant Database (source for pathogenic variant bypass logic)

**Key Research Papers:**
- Havlicek et al., "Supervised learning with quantum-enhanced feature spaces" — Nature 2019
- Schuld and Killoran, "Quantum machine learning in feature Hilbert spaces" — Physical Review Letters 2019
- Mitarai et al., "Quantum circuit learning" (Parameter-Shift Rule) — Physical Review A 2018
- McClean et al., "Barren plateaus in quantum neural network training" — Nature Communications 2018
- Liu et al., "A rigorous and robust quantum speed-up in supervised machine learning" — Nature Physics 2021

**Frameworks and Tools:**
- PennyLane 0.35+ — Bergholm et al. (2022), Xanadu AI
- Qiskit Runtime — IBM Quantum
- LangGraph — LangChain Inc.
- PyTorch 2.0+ — Paszke et al., NeurIPS 2019
- Tauri v2 — Tauri Apps Foundation (2023)
- FastAPI + Uvicorn — Sebastian Ramirez (2018)

---

> **END — 6 SLIDES TOTAL**
>
> **Before submitting:**
> - Fill Team Name and Team ID on Slide 1
> - Replace ASCII pipeline on Slide 3 with an actual infographic flowchart
> - Replace benchmark tables on Slide 5 with a visual radar/bar chart
> - Replace Slide 4 risk table with a color-coded infographic (Red/Yellow/Green severity badges)
> - Export as PDF from Google Slides before portal upload
