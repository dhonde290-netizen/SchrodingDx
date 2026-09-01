# 07 — Hybrid Quantum Machine Learning Platform for Early Disease Detection
## Architectural Specification & Transformation Blueprint (SIH 2026 — PS 26139)

> **Problem Statement ID**: 26139  
> **Title**: Hybrid Quantum Machine Learning Platform for Early Disease Detection  
> **Organization**: Egreen Quanta  
> **Theme**: MedTech / BioTech / HealthTech  
> **Category**: Software  
> **Document Purpose**: Complete technical blueprint detailing the architectural transformations, algorithms, quantum-classical boundary, software components, delivery tables, and implementation steps required to adapt our platform into a hybrid quantum machine learning (QML) diagnostic system for cancer, cardiovascular, and neurological diseases.

---

## Table of Contents

1. [Executive Summary & Problem Statement Alignment](#1-executive-summary--problem-statement-alignment)
2. [Delivery Table (Expected Deliverables)](#2-delivery-table-expected-deliverables)
3. [Current System vs. Target QML System (Gap Analysis & Reusability)](#3-current-system-vs-target-qml-system-gap-analysis--reusability)
4. [End-to-End System Architecture (Diagrams)](#4-end-to-end-system-architecture-diagrams)
5. [The Quantum-Classical Boundary & Hardware Compatibility](#5-the-quantum-classical-boundary--hardware-compatibility)
6. [Quantum Machine Learning Models (Math & Architecture)](#6-quantum-machine-learning-models-math--architecture)
7. [Biomedical Datasets & Multi-Modal Preprocessing Pipeline](#7-biomedical-datasets--multi-modal-preprocessing-pipeline)
8. [Quantum Explainability (Q-XAI) & Clinical Interpretability](#8-quantum-explainability-q-xai--clinical-interpretability)
9. [Classical Benchmarking & Comparative Framework](#9-classical-benchmarking--comparative-framework)
10. [LangGraph Quantum Diagnostic Pipeline (The 6-Node Brain)](#10-langgraph-quantum-diagnostic-pipeline-the-6-node-brain)
11. [Backend API Specifications (FastAPI Extensions)](#11-backend-api-specifications-fastapi-extensions)
12. [Frontend UI & Desktop Shell Adaptations (Next.js + Tauri)](#12-frontend-ui--desktop-shell-adaptations-nextjs--tauri)
13. [Directory Structure & Codebase Modifications](#13-directory-structure--codebase-modifications)
14. [Technology Stack & Dependency Additions](#14-technology-stack--dependency-additions)
15. [Step-by-Step Implementation Roadmap](#15-step-by-step-implementation-roadmap)

---

## 1. Executive Summary & Problem Statement Alignment

### The Clinical & Computational Challenge
Early detection of chronic and acute diseases (cancer, cardiovascular illnesses, Alzheimer's, Parkinson's) significantly enhances 5-year survival rates and reduces healthcare burdens. However, modern biomedical data is inherently:
1. **Ultra-High Dimensional**: Gene expression profiles (e.g., RNA-seq) contain 20,000+ gene features per patient with small sample sizes ($N \ll P$, the curse of dimensionality).
2. **Highly Correlated and Non-Linear**: Epigenetic, genomic, and metabolic pathways involve complex combinatorial interactions that classical linear and shallow models fail to capture.
3. **Noisy and Heterogeneous**: Electronic Health Records (EHR), multi-spectral MRI/CT scans, and biomarker panels contain sparse values, measurement artifacts, and class imbalances.

### The Quantum Advantage Hypothesis
Quantum Machine Learning (QML) operates in Hilbert space ($\mathbb{C}^{2^n}$), where $n$ qubits can represent $2^n$ computational states simultaneously through **quantum superposition** and capture intricate non-linear relationships via **quantum entanglement**. By projecting biomedical features into high-dimensional quantum Hilbert spaces using non-linear quantum feature maps (e.g., $ZZ$-Feature Maps, Pauli Expansions), hybrid models can construct hyperplanes that separate disease states indistinguishable in classical feature space.

### The Hybrid NISQ Solution
Current quantum computing is in the **Noisy Intermediate-Scale Quantum (NISQ)** era (50–1000 noisy qubits, limited coherence times, lack of fault tolerance). A purely quantum approach is neither feasible nor optimal. Therefore, our target platform implements a **Hybrid Quantum-Classical Architecture**:
- **Classical Compute**: Handles data ingestion, cleaning, normalization, dimensionality reduction (Autoencoders / PCA / Kernel PCA), and parameter optimization (Adam / COBYLA).
- **Quantum Compute**: Executes Parameterized Quantum Circuits (PQCs) for Variational Quantum Classifiers (VQC), Quantum Neural Networks (QNN), and Quantum Support Vector Machines (QSVM) using simulators (`PennyLane`, `Qiskit Aer`, `TorchQuantum`) with direct plug-and-play drivers for IBM Quantum and AWS Braket hardware.

---

## 2. Delivery Table (Expected Deliverables)

The following table maps directly to the objectives and evaluation criteria of Problem Statement 26139:

| Deliverable ID | Deliverable Name | Description & Scope | Technology Stack | Target Benchmark Datasets | Success Metrics & KPIs |
|---|---|---|---|---|---|
| **DEL-01** | **Hybrid Architecture Framework** | End-to-end software platform connecting classical preprocessing, quantum circuit execution, and classical optimization. | Python 3.10+, FastAPI, PennyLane, PyTorch, LangGraph | Platform-wide | Latency $\le 1.5\text{s}$ per inference; zero memory leaks; asynchronous execution queue. |
| **DEL-02** | **Multi-Modal Biomedical Ingestion Pipeline** | Ingestion engine supporting tabular EHR, microarray/RNA-seq gene expression, and radiomic feature vectors with automated imputation, normalization, and outlier handling. | Pandas, Polars, Scikit-Learn, Biopython, SciPy | • TCGA-BRCA / RNA-seq<br/>• Wisconsin Breast Cancer (WDBC)<br/>• Cleveland Heart Disease<br/>• OASIS-1 / ADNI MRI Features | Missing value handling $\ge 99.8\%$; dynamic scaling to $[-\pi, \pi]$ for quantum rotation gates. |
| **DEL-03** | **Quantum Feature Reduction & Encoding Module** | Dimensionality reduction (Classical Autoencoders, PCA, and Quantum Kernel PCA) + Quantum State Encodings (Angle, Amplitude, IQP/ZZ-Feature Maps). | PennyLane, PyTorch, Scikit-learn, TorchQuantum | High-dimensional genomics ($P > 2,000$) | Feature compression from $D \ge 1,000 \to d \in [4, 16]$ retaining $> 90\%$ explained variance. |
| **DEL-04** | **Quantum Classification Models (VQC, QSVM, QNN)** | Production-grade implementations of: (1) Variational Quantum Classifier (VQC), (2) Quantum Support Vector Machine (QSVM with Quantum Kernel), and (3) Hybrid QNN (Classical CNN/Dense + Quantum Layer). | PennyLane `qml.qnn.TorchLayer`, Qiskit Machine Learning, PyTorch | Multi-disease classification (Cancer, Cardiovascular, Neurological) | $\ge 5\%$ improvement in Sensitivity/Recall over baseline classical models on noisy biomedical test splits. |
| **DEL-05** | **Classical Baseline Benchmarking Suite** | Automated benchmark comparing QML against Random Forest, XGBoost, Support Vector Machine (RBF kernel), and Classical Multi-Layer Perceptron (MLP). | Scikit-Learn, XGBoost, PyTorch, Seaborn, Matplotlib | All 4 benchmark datasets | 5-Fold Stratified Cross-Validation; Wilcoxon statistical significance test; ROC-AUC, F1, Wall-clock time. |
| **DEL-06** | **Quantum Explainability (Q-XAI) Engine** | Module providing model interpretability: Parameter-Shift gradient attribution, Quantum Fisher Information (QFI), and Quantum Kernel Feature Importance. | PennyLane Autograd, Captum, NumPy | Clinical biomarker attribution | Identification of top clinical biomarkers (e.g. BRCA1, Troponin-T, Hippocampal volume) matching clinical ground truth. |
| **DEL-07** | **Interactive Web & Desktop UI** | Modern user interface featuring: Patient Data Portal, Live Quantum Circuit Diagram Visualizer, Hybrid Training Console, and Comparative Benchmark Radar/ROC Charts. | Next.js 14, Tailwind CSS, Lucide icons, Framer Motion, Tauri v2 | Synthetic & real clinical test profiles | Responsive, $< 100\text{ms}$ UI response time, interactive circuit gate inspection. |
| **DEL-08** | **Hardware Simulator & Cloud QPU Gateway** | Execution abstraction layer supporting local state-vector simulators (`default.qubit`, `qiskit.aer`) and cloud quantum hardware backends (IBM Quantum Qiskit Runtime, AWS Braket). | Qiskit Runtime, PennyLane-Qiskit, IBM Quantum API | Simulated noisy environments (depolarizing, amplitude damping noise) | Zero-code switching between local simulator and remote QPU hardware via configuration flags. |
| **DEL-09** | **Complete Technical Documentation & Verification Suite** | Mathematical formulations, API reference, unit/integration test suites ($> 85\%$ test coverage), Docker containerization, and reproducible benchmarking notebooks. | Markdown, Sphinx/MkDocs, PyTest, Docker | Test datasets | Automated CI/CD pass, end-to-end integration test passes within 60s. |

---

## 3. Current System vs. Target QML System (Gap Analysis & Reusability)

Our existing gene editing platform possesses an advanced enterprise-grade architecture (Next.js/Tauri frontend, FastAPI backend, LangGraph state machine, PyTorch deep learning models, and MCP tool architecture). 

Rather than throwing away our existing codebase, **over 65% of the architecture is directly reusable and extendable**:

| Component | Existing Gene-Editing Platform | Target Hybrid QML Diagnostic Platform | Reusability & Changes Required |
|---|---|---|---|
| **Frontend UI** (`src/`) | Next.js 14 + Tauri desktop app with DNA Sequence inputs, Guide Table, 2D Sequence Map, 3D WebGPU Helix viewer. | Next.js 14 + Tauri app with Clinical Ingestion Portal, 2D Interactive Quantum Circuit Visualizer, Benchmark Battleground, and Q-XAI Biomarker Heatmap. | **High (70% Reusable)**: Keep UI layout, Tailwind styles, Tauri shell, API fetch wrappers; replace biological sequence views with Quantum Circuit Visualizer and Diagnostic Radar/ROC Dashboards. |
| **Backend API** (`backend/main.py`) | FastAPI serving `/api/analyze`, `/api/pipeline/start`, `/api/pipeline/status`, file parsers. | FastAPI serving `/api/quantum/datasets`, `/api/quantum/train`, `/api/quantum/predict`, `/api/quantum/circuit`, `/api/quantum/benchmark`, `/api/quantum/explain`. | **High (80% Reusable)**: Keep async task queue, CORS, Pydantic validation, status polling; add quantum diagnostic routes and payload schemas. |
| **Workflow Engine** (`backend/langgraph_engine.py`) | 6-node LangGraph: LitAgent $\to$ NucleaseRecommender $\to$ DesignAgent $\to$ SafetyAgent $\to$ RepairPredictor $\to$ Orchestrator. | 6-node LangGraph: IngestionAgent $\to$ FeatureReductionAgent $\to$ QuantumEncodingAgent $\to$ HybridExecutionAgent $\to$ QXaiAgent $\to$ BenchmarkOrchestrator. | **Extremely High (90% Reusable)**: The state machine pattern, state checkpointing (`STATE_CHECKPOINT_DB`), and retry/HITL mechanisms remain identical; update node logic for QML. |
| **Machine Learning Core** (`backend/src/models/`) | PyTorch CNN-BiLSTM-Transformer (Off-target) + Multi-head BiGRU (Repair outcome). | PyTorch + PennyLane Hybrid Models (`qml.qnn.TorchLayer`): VQC, QSVM, Classical Baselines (XGBoost, RF, MLP). | **Moderate (50% Reusable)**: Keep PyTorch training loops, loss functions, metrics calculation; replace sequence models with Quantum Variational Circuits and Quantum Kernels. |
| **Toolbox / MCP Server** (`.agents/mcp/`) | Bioinformatics MCP tools: `find_pam_sites`, `calculate_gc_content`, NCBI sequence fetch. | Quantum Diagnostic MCP tools: `encode_quantum_state`, `generate_circuit_diagram`, `compute_quantum_kernel`, `calc_qfi_metric`. | **High (75% Reusable)**: Re-use MCP architecture; replace bio regex functions with quantum circuit generators and simulator interfaces. |

---

## 4. End-to-End System Architecture (Diagrams)

### Diagram 1: Full System Overview

```mermaid
graph TB
    subgraph UI["🖥️ USER INTERFACE — Next.js 14 + Tauri v2 Desktop"]
        Upload["Biomedical Ingestion Portal<br/>(EHR CSV · Gene Expression · Imaging Feats)"]
        CircView["Interactive Quantum Circuit Visualizer<br/>(Qubits · Rotation Gates · Entanglement Layers)"]
        BenchView["Classical vs Quantum Battleground<br/>(ROC Curves · Precision-Recall · Radar Charts)"]
        XaiView["Q-XAI Clinical Biomarker Heatmap<br/>(Feature Attribution · Quantum Fisher Saliency)"]
        DiagReport["Diagnostic & Risk Stratification Card<br/>(Cancer / Cardio / Neuro Disease Probabilities)"]
    end

    subgraph API["⚡ BACKEND API — FastAPI · port 8000"]
        EP_Ingest["POST /api/quantum/ingest<br/>Clean, normalize, impute"]
        EP_Circ["POST /api/quantum/circuit<br/>Generate circuit QASM & SVG"]
        EP_Train["POST /api/quantum/train<br/>Async hybrid training job"]
        EP_Pred["POST /api/quantum/predict<br/>Fast inference on patient sample"]
        EP_Bench["POST /api/quantum/benchmark<br/>Run 5-fold CV vs Classical"]
        EP_Explain["POST /api/quantum/explain<br/>Compute Q-XAI attribution"]
    end

    subgraph LG["🧠 LANGGRAPH QUANTUM STATE MACHINE — backend/langgraph_qml.py"]
        N1["Node 1 · IngestionAgent<br/>Multi-modal validation & missing value handling"]
        N2["Node 2 · FeatureReductionAgent<br/>Autoencoder / PCA / Quantum Kernel PCA"]
        N3["Node 3 · QuantumEncodingAgent<br/>Angle / Amplitude / ZZ-Feature Mapping"]
        N4["Node 4 · HybridExecutionAgent<br/>PennyLane VQC / QSVM / Hybrid QNN"]
        N5["Node 5 · QXaiAgent<br/>Parameter-shift gradients & Quantum Fisher Inf."]
        N6["Node 6 · BenchmarkOrchestrator<br/>Evaluate vs Baselines & quality gating"]
        State[("QuantumDiseaseState<br/>Shared job state dict")]
    end

    subgraph QML["⚙️ HYBRID QUANTUM-CLASSICAL ENGINE — backend/src/quantum/"]
        VQC["Variational Quantum Classifier<br/>(Strongly Entangling Ansatz)"]
        QSVM["Quantum Support Vector Machine<br/>(Quantum Fidelity Kernel)"]
        HQNN["Hybrid Quantum Neural Net<br/>(Dense Pre-net → PQC → Dense Head)"]
        Classic["Classical Baseline Suite<br/>(XGBoost · Random Forest · SVM · MLP)"]
    end

    subgraph Sim["🔮 QUANTUM SIMULATION & HARDWARE ABSTRACTION"]
        PL_Sim["PennyLane default.qubit / lightning.qubit"]
        Qiskit_Aer["Qiskit Aer GPU/CPU Simulator"]
        QPU["Cloud QPU Hardware<br/>(IBM Quantum / AWS Braket)"]
    end

    subgraph Storage["💾 CHECKPOINT & BENCHMARK DATABASE"]
        DB[("STATE_CHECKPOINT_DB<br/>Job progress & cached models")]
    end

    %% UI to API
    Upload --> EP_Ingest
    CircView <--> EP_Circ
    BenchView <--> EP_Bench
    XaiView <--> EP_Explain
    DiagReport <--> EP_Pred

    %% API to LangGraph
    EP_Train --> N1
    EP_Pred --> N3
    EP_Bench --> N6

    %% LangGraph flow
    N1 --> N2 --> N3 --> N4 --> N5 --> N6
    N1 & N2 & N3 & N4 & N5 & N6 <--> State
    State --> DB

    %% Engine execution
    N4 --> VQC & QSVM & HQNN
    N6 --> Classic
    VQC & QSVM & HQNN --> PL_Sim & Qiskit_Aer & QPU
```

---

## 5. The Quantum-Classical Boundary & Hardware Compatibility

One of the central evaluation criteria for Problem Statement 26139 is **feasibility on near-term NISQ hardware and simulators**.

```
[Raw High-Dim Biomedical Data]  (e.g., 2,000+ gene expression features)
             │
             ▼  [CLASSICAL COMPUTE]
┌─────────────────────────────────────────────────────────────┐
│ 1. Data Cleaning & Z-score Normalization                    │
│ 2. Dimensionality Reduction (Autoencoder / PCA / KPCA)      │
│    Compresses: 2,000 features ──> 4 to 12 latent features   │
│ 3. Feature Scaling to [0, π] or [-π, π]                     │
└─────────────────────────────────────────────────────────────┘
             │
             ▼  [QUANTUM-CLASSICAL BOUNDARY]
┌─────────────────────────────────────────────────────────────┐
│ 4. Quantum State Preparation (Feature Mapping)              │
│    |0⟩⊗n ──[Angle/ZZ Feature Map U_Φ(x)]──> |ψ(x)⟩          │
│ 5. Parameterized Variational Circuit (Ansatz W(θ))          │
│    |ψ(x)⟩ ──[Rotations Ry(θ), Rz(θ) + CNOT Entanglers]──>   │
│ 6. Quantum Measurement                                      │
│    ⟨Z_i⟩ = ⟨ψ(x)| W†(θ) Z_i W(θ) |ψ(x)⟩                     │
└─────────────────────────────────────────────────────────────┘
             │
             ▼  [CLASSICAL COMPUTE]
┌─────────────────────────────────────────────────────────────┐
│ 7. Classical Dense Post-Processing Layer                    │
│ 8. Loss Computation (Binary Cross Entropy / Margin Loss)    │
│ 9. Classical Optimizer (Adam / SPSA / COBYLA)               │
│    Gradient via Parameter-Shift Rule: ∂⟨Z⟩/∂θ               │
│    Update θ_t+1 = θ_t - η ∇_θ L                             │
└─────────────────────────────────────────────────────────────┘
```

### Addressing NISQ Constraints
1. **Qubit Budget**: Real NISQ QPUs have limited coherent qubits. Our classical reduction stage compresses biomedical feature vectors down to **4, 6, 8, or 12 qubits**.
2. **Circuit Depth & Coherence Limits**: We utilize **shallow depth ansätze** ($L \in [2, 4]$ layers), keeping gate count low enough to finish within coherence times ($T_1, T_2$).
3. **Barren Plateaus**: Deep random circuits suffer from exponentially vanishing gradients ($\text{Var}[\partial_\theta \langle O \rangle] \in \mathcal{O}(2^{-n})$). We prevent barren plateaus by:
   - Using local cost functions rather than global ones ($\langle Z_0 \rangle$ instead of $\langle Z_0 \otimes \dots \otimes Z_{n-1} \rangle$).
   - Identity-initialized or warm-started variational parameters.
   - Shallow Strongly Entangling Layers with ring or nearest-neighbor entanglement topology.
4. **Noise Resilience**: Integration with PennyLane's noisy simulation devices (`default.mixed`) to evaluate performance under depolarizing, bit-flip, and amplitude damping noise.

---

## 6. Quantum Machine Learning Models (Math & Architecture)

Our platform develops three core quantum-enhanced learning architectures plus classical baselines.

### 1. Variational Quantum Classifier (VQC)
A hybrid model combining parameterized quantum rotations with classical backpropagation.

- **State Encoding (Angle Embedding)**:
  $$|\psi_0(x)\rangle = \bigotimes_{j=1}^n R_y(x_j) |0\rangle$$
  where $x_j \in [-\pi, \pi]$ are the scaled biomedical features.
- **Variational Circuit (Strongly Entangling Layers)**:
  Composed of $L$ layers. Each layer consists of single-qubit Euler rotations $R(\alpha, \beta, \gamma) = R_z(\gamma) R_y(\beta) R_z(\alpha)$ followed by cyclic CNOT entangling gates:
  $$U(\theta) = \prod_{l=1}^L \left( \prod_{j=1}^n \text{CNOT}_{j, (j+1)\%n} \cdot \bigotimes_{j=1}^n R(\theta_{l, j}) \right)$$
- **Expectation Value & Classical Head**:
  The expectation value of the Pauli-Z operator on each qubit is measured:
  $$\langle Z_j \rangle = \langle 0 | U^\dagger(\theta, x) Z_j U(\theta, x) | 0 \rangle \in [-1, 1]$$
  Fed into a classical linear head with sigmoid activation:
  $$\hat{y} = \sigma\left( \sum_{j=1}^n w_j \langle Z_j \rangle + b \right)$$
- **Optimization via Parameter-Shift Rule**:
  Exact analytical gradients are computed directly on quantum hardware without numerical approximation:
  $$\frac{\partial \langle Z \rangle}{\partial \theta_k} = \frac{\langle Z(\theta_k + \frac{\pi}{2}) \rangle - \langle Z(\theta_k - \frac{\pi}{2}) \rangle}{2}$$

---

### 2. Quantum Support Vector Machine (QSVM / Quantum Kernel Method)
Ideal for small-sample, high-dimensional cancer genomic profiles (e.g. 100 patient microarray samples with complex non-linear disease boundaries).

- **Quantum Feature Map (Second-Order Pauli-Z Expansion / $ZZ$-Feature Map)**:
  Maps classical feature vector $x \in \mathbb{R}^n$ to quantum density operator $\rho(x) = |\phi(x)\rangle \langle \phi(x)|$:
  $$U_{\Phi(x)} = \exp\left( i \sum_{j=1}^n x_j Z_j + i \sum_{j=1}^n \sum_{k > j}^n (\pi - x_j)(\pi - x_k) Z_j Z_k \right) H^{\otimes n}$$
- **Quantum Kernel Matrix (Fidelity Kernel)**:
  The similarity between patient sample $x_i$ and patient sample $x_j$ is evaluated as the transition probability (quantum state fidelity):
  $$K(x_i, x_j) = |\langle \phi(x_i) | \phi(x_j) \rangle|^2 = \text{Tr}\left[ U_{\Phi(x_i)} |0\rangle\langle 0| U_{\Phi(x_i)}^\dagger \cdot U_{\Phi(x_j)} |0\rangle\langle 0| U_{\Phi(x_j)}^\dagger \right]$$
  This can be evaluated on a quantum device by applying $U_{\Phi(x_i)}^\dagger U_{\Phi(x_j)}$ to $|0\rangle^{\otimes n}$ and measuring the probability of returning to the all-zero state $|0\dots0\rangle$.
- **Classical SVM Dual Optimization**:
  The resulting $N \times N$ Quantum Gram matrix $K$ is passed to a classical convex quadratic solver:
  $$\max_\alpha \sum_{i=1}^N \alpha_i - \frac{1}{2} \sum_{i,j=1}^N \alpha_i \alpha_j y_i y_j K(x_i, x_j) \quad \text{s.t.} \quad 0 \le \alpha_i \le C, \sum_{i=1}^N \alpha_i y_i = 0$$

---

### 3. Hybrid Quantum Neural Network (HQNN)
For multi-modal data (e.g., radiomics + clinical EHR):
- **Classical Feature Extractor**: A PyTorch deep autoencoder or 1D-CNN reduces raw multi-modal inputs to $n$-dimensional latent representations.
- **Quantum Intermediate Layer (`qml.qnn.TorchLayer`)**: Processes the latent features through an $n$-qubit entangled quantum circuit, transforming features through non-linear Hilbert space geometry.
- **Classical Output Head**: Decodes quantum expectation values into multi-class disease risk categories (e.g., Stage 0/Benign, Stage I, Stage II, Stage III/Malignant).

---

## 7. Biomedical Datasets & Multi-Modal Preprocessing Pipeline

The platform includes pre-configured ingestion loaders and benchmark pipelines for 4 benchmark biomedical datasets across three primary disease domains:

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                    SUPPORTED BIOMEDICAL DISEASE DATASETS                        │
├──────────────────┬──────────────────────┬─────────────┬─────────────────────────┤
│ Disease Category │ Dataset              │ Modality    │ Dimensionality & Target │
├──────────────────┼──────────────────────┼─────────────┼─────────────────────────┤
│ Cancer (Oncology)│ Wisconsin Breast     │ FNA Biopsy  │ 30 cell nucleus features│
│                  │ Cancer (WDBC)        │ Morphometry │ Binary: Malignant/Benign│
├──────────────────┼──────────────────────┼─────────────┼─────────────────────────┤
│ Cancer (Genomics)│ TCGA-BRCA RNA-seq    │ Gene        │ 20,530 gene transcripts │
│                  │ Transcriptomics      │ Expression  │ Subtypes (Luminal A/B,  │
│                  │                      │             │ Basal, HER2-enriched)   │
├──────────────────┼──────────────────────┼─────────────┼─────────────────────────┤
│ Cardiovascular   │ Cleveland Heart      │ Clinical    │ 14 physiological vars   │
│                  │ Disease              │ Tabular EHR │ Binary: Disease/No      │
├──────────────────┼──────────────────────┼─────────────┼─────────────────────────┤
│ Neurological     │ OASIS-1 / ADNI       │ Neuroimaging│ Volumetric MRI features │
│ (Neurodegen.)    │ Alzheimer's Profile  │ Phenotypes  │ Multi-class: Non/Very-  │
│                  │                      │             │ Mild/Mild/Moderate AD   │
└──────────────────┴──────────────────────┴─────────────┴─────────────────────────┘
```

### Preprocessing Protocol:
1. **Missing Data Imputation**: Iterative KNN imputation for tabular clinical EHR records.
2. **Variance Thresholding & Mutual Information Ranking**: Drops near-zero variance genes in RNA-seq data, retaining top 500 informative biomarkers.
3. **Dimensionality Reduction**:
   - **Genomics ($P > 2,000$)**: Classical PyTorch Bottleneck Autoencoder ($2,000 \to 256 \to 64 \to 8$) or Principal Component Analysis (PCA) retaining $\ge 90\%$ variance.
   - **Tabular/Morphometric ($P \approx 14\text{–}30$)**: Scaled directly via RobustScaler to $[-\pi, \pi]$ for direct angle embedding on 8–14 qubits.
4. **Quantum Encoding Normalization**: Continuous features are strictly bounded to $[-\pi, \pi]$ using MinMax / Tanh mapping to prevent periodic angle wraparound.

---

## 8. Quantum Explainability (Q-XAI) & Clinical Interpretability

In medical diagnostics, "black-box" models are unadoptable. The platform incorporates three complementary quantum explainability algorithms:

### 1. Quantum Parameter-Shift Gradient Attribution
Measures the direct sensitivity of the disease risk score with respect to each input feature rotation angle:
$$S_j = \left| \frac{\partial \hat{y}}{\partial x_j} \right| = \left| \frac{\hat{y}(x + \frac{\pi}{2} e_j) - \hat{y}(x - \frac{\pi}{2} e_j)}{2} \right|$$
Features with higher gradient magnitudes represent critical clinical biomarkers directly driving the prediction.

### 2. Quantum Fisher Information Matrix (QFIM)
Evaluates the geometric expressibility and parameter sensitivity of the variational quantum state:
$$F_{ij} = 4 \, \text{Re} \left[ \langle \partial_i \psi(\theta) | \partial_j \psi(\theta) \rangle - \langle \partial_i \psi(\theta) | \psi(\theta) \rangle \langle \psi(\theta) | \partial_j \psi(\theta) \rangle \right]$$
The eigenspectrum of the QFIM provides insight into quantum model capacity and verifies that the model is operating in an expressible, non-degenerate region of Hilbert space.

### 3. Quantum Kernel Feature Attribution (Kernel SHAP for QSVM)
Calculates Shapley values over the quantum fidelity kernel to attribute patient classification to specific biological indicators (e.g. *Elevated Cholesterol > 240 mg/dl*, *BRCA1 overexpression*, *Hippocampal atrophy*).

---

## 9. Classical Benchmarking & Comparative Framework

To validate true quantum performance benefits as mandated by Objective 6 of the Problem Statement, the platform automates 5-fold stratified cross-validation comparing the hybrid models against 4 classical baselines:

```
                               BENCHMARK EVALUATION SUITE
┌───────────────────────────────┐                  ┌───────────────────────────────┐
│     CLASSICAL BASELINES       │                  │       HYBRID QML MODELS       │
├───────────────────────────────┤                  ├───────────────────────────────┤
│ 1. Random Forest (100 trees)  │       VS         │ 1. Variational Quantum (VQC)  │
│ 2. XGBoost (tuned max_depth)  │                  │ 2. Quantum SVM (ZZ-Kernel)    │
│ 3. Classical SVM (RBF kernel) │                  │ 3. Hybrid QNN (PyTorch+PQC)   │
│ 4. Deep MLP (PyTorch 3-layer) │                  │                               │
└───────────────────────────────┘                  └───────────────────────────────┘
                                        │
                                        ▼
             ┌──────────────────────────────────────────────────────┐
             │                  EVALUATION METRICS                  │
             ├──────────────────────────────────────────────────────┤
             │ • Diagnostic Sensitivity (Recall / Catching disease) │
             │ • Diagnostic Specificity (Avoiding false alarms)     │
             │ • ROC-AUC & Precision-Recall AUC                     │
             │ • Balanced Accuracy & F1-Score                       │
             │ • Model Generalization Gap (|Train Acc - Test Acc|) │
             │ • Sample Efficiency (Performance on small N=50 split)│
             │ • Computational Latency & Inference Time per Sample  │
             │ • Wilcoxon Signed-Rank Test (Statistical p-value)    │
             └──────────────────────────────────────────────────────┘
```

---

## 10. LangGraph Quantum Diagnostic Pipeline (The 6-Node Brain)

The workflow orchestration engine (`backend/langgraph_qml.py`) structures diagnostic analysis into 6 modular, observable steps:

```mermaid
flowchart TD
    Start(["🟢 Diagnostic Request Started"]) --> Init["Initialize QuantumDiseaseState\ntask_id · patient_id · dataset_type\nraw_biomedical_features · target_disease"]

    subgraph Node1["Node 1 · IngestionAgent 📥"]
        I1["Validate feature schema & types"]
        I2["Impute missing values (KNN)"]
        I3["Z-score normalization"]
    end

    subgraph Node2["Node 2 · FeatureReductionAgent 🔬"]
        F1{"Feature count > 16?"}
        F2["Execute PyTorch Autoencoder / PCA\nCompress to d = 8 or 10 latent features"]
        F3["Direct feature pass-through"]
        F4["Scale features to [-π, π]"]
    end

    subgraph Node3["Node 3 · QuantumEncodingAgent ⚛️"]
        Q1{"Selected encoding?"}
        Q2["Angle Embedding (Ry rotations)"]
        Q3["Amplitude Embedding (State vector)"]
        Q4["ZZ-Feature Map (Entangled Pauli)"]
        Q5["Generate circuit diagram & QASM"]
    end

    subgraph Node4["Node 4 · HybridExecutionAgent ⚡"]
        E1{"Model Architecture"}
        E2["Run VQC with Strongly Entangling Layers"]
        E3["Compute Quantum Kernel Gram Matrix & QSVM"]
        E4["Run Hybrid QNN (Classical-Quantum)"]
        E5["Compute expectation values & logits"]
    end

    subgraph Node5["Node 5 · QXaiAgent 🔍"]
        X1["Compute Parameter-Shift Gradients"]
        X2["Map gradients back to original biomarkers"]
        X3["Compute Quantum Fisher Information"]
        X4["Generate clinical explanation narrative"]
    end

    subgraph Node6["Node 6 · BenchmarkOrchestrator ⚖️"]
        B1["Run Classical Baselines (XGBoost, RF, SVM)"]
        B2["Compare Sensitivity, Specificity, ROC-AUC"]
        B3{"Model Confidence ≥ 80%?"}
        B4["✅ Status: verified_success"]
        B5["⚠️ Status: low_confidence_warning"]
    end

    End(["🏁 Diagnostic JSON Response Ready"])

    Init --> Node1 --> Node2
    F1 -->|Yes| F2 --> F4
    F1 -->|No| F3 --> F4
    F4 --> Node3
    Q1 -->|Angle| Q2 --> Q5
    Q1 -->|Amplitude| Q3 --> Q5
    Q1 -->|ZZ-Map| Q4 --> Q5
    Q5 --> Node4
    E1 -->|VQC| E2 --> E5
    E1 -->|QSVM| E3 --> E5
    E1 -->|HQNN| E4 --> E5
    E5 --> Node5 --> Node6
    B3 -->|Yes| B4 --> End
    B3 -->|No| B5 --> End
```

### Shared State Schema (`QuantumDiseaseState`)
```python
class QuantumDiseaseState(TypedDict):
    task_id: str                          # Unique execution identifier
    patient_id: str                       # Anonymous patient identifier
    disease_category: str                 # "cancer" | "cardiovascular" | "neurological"
    dataset_name: str                     # "WDBC" | "TCGA_BRCA" | "CLEVELAND_HEART" | "OASIS_ADNI"
    raw_features: Dict[str, float]        # Original biomedical inputs
    preprocessed_features: List[float]    # Cleaned, imputed, scaled features
    compressed_latent_features: List[float]# Dimension-reduced features (d <= 12)
    selected_qubit_count: int             # e.g., 8 qubits
    circuit_depth: int                    # e.g., 3 layers
    quantum_encoding: str                 # "angle" | "amplitude" | "zz_feature_map"
    quantum_circuit_qasm: str             # Circuit QASM string for visualizer
    model_type: str                       # "vqc" | "qsvm" | "hqnn"
    prediction_probabilities: Dict[str, float] # e.g. {"benign": 0.08, "malignant": 0.92}
    predicted_class: str                  # "Malignant"
    clinical_risk_index: float            # 0.0 to 1.0 risk score
    qxai_biomarker_attributions: List[Dict]# Top feature attributions
    quantum_fisher_information: Dict      # QFI expressibility metrics
    classical_baseline_comparison: Dict   # Side-by-side metrics against XGBoost/RF/SVM
    quality_status: str                   # "verified_success" | "low_confidence_warning"
    errors: List[str]                     # Append-only error log
```

---

## 11. Backend API Specifications (FastAPI Extensions)

The backend (`backend/main.py` and new `backend/quantum_routes.py`) will expose the following REST endpoints:

### 1. Ingestion & Preprocessing
- `POST /api/quantum/ingest`
  - **Input**: Upload CSV/JSON of patient records or select benchmark dataset (`WDBC`, `TCGA`, `Heart`, `OASIS`).
  - **Output**: Cleaned summary, missing values resolved, feature distributions, available target labels.

### 2. Quantum Circuit Inspection
- `POST /api/quantum/circuit/inspect`
  - **Input**: `{ num_qubits: 8, encoding: "angle", ansatz: "strongly_entangling", layers: 3 }`
  - **Output**: `{ qasm: "...", svg_diagram: "...", gate_count: 36, cnot_count: 16, circuit_depth: 7 }`

### 3. Model Training (Async)
- `POST /api/quantum/train`
  - **Input**: `{ dataset: "WDBC", model: "vqc", qubits: 8, epochs: 25, lr: 0.01, backend: "default.qubit" }`
  - **Output**: `{ task_id: "qtask-7b3f", status: "training", poll_url: "/api/quantum/status/qtask-7b3f" }`

### 4. Patient Inference & Risk Stratification
- `POST /api/quantum/predict`
  - **Input**: `{ patient_features: { "radius_mean": 17.99, "texture_mean": 10.38, ... }, model_id: "vqc_wdbc" }`
  - **Output**: `{ predicted_condition: "Malignant", probability: 0.942, risk_level: "HIGH", top_biomarkers: [...] }`

### 5. Explainability (Q-XAI)
- `POST /api/quantum/explain`
  - **Input**: `{ task_id: "qtask-7b3f", patient_sample: [...] }`
  - **Output**: `{ parameter_shift_saliency: [...], qfi_eigenvalues: [...], clinical_interpretation: "..." }`

### 6. Classical vs. Quantum Benchmarking
- `POST /api/quantum/benchmark/run`
  - **Input**: `{ dataset: "CLEVELAND_HEART", models: ["vqc", "qsvm", "xgboost", "rf", "classical_svm"] }`
  - **Output**: Full comparative metrics matrix (Sensitivity, Specificity, Accuracy, ROC-AUC, latency) across 5 folds.

---

## 12. Frontend UI & Desktop Shell Adaptations (Next.js + Tauri)

The Next.js frontend will be expanded with 4 dedicated clinical view modules:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ ⚛️ HYBRID QUANTUM MEDTECH PLATFORM — EARLY DISEASE DETECTION (SIH 26139)               │
├───────────────────┬───────────────────────────────────┬────────────────────────────────┤
│ [1. Patient Portal│ [2. Quantum Circuit Console]      │ [3. Benchmark Battleground]    │
│ & Data Ingestion] │ Interactive Qubit Gate Visualizer │ QML vs. XGBoost / RF / SVM     │
└───────────────────┴───────────────────────────────────┴────────────────────────────────┘
┌────────────────────────────────────────────────────────────────────────────────────────┐
│  PATIENT RISK STRATIFICATION CARD                                                      │
│  Patient ID: PT-90214 | Age: 54 | Modality: Breast FNA Biopsy + RNA-seq               │
│  Early Detection Status:  🚨 HIGH RISK DETECTED (Malignant Probability: 93.8%)         │
│  Hybrid Model: Variational Quantum Classifier (8 Qubits, 3 Strongly Entangling Layers) │
├────────────────────────────────────────┬───────────────────────────────────────────────┤
│ ⚛️ QUANTUM CIRCUIT VISUALIZATION        │ 🔍 Q-XAI BIOMARKER ATTRIBUTION MAP            │
│ q0: ──[Ry(θ0)]──●────[Rz(θ4)]──────    │ 1. Area Worst (Morphometry):      ████████ 38%│
│ q1: ──[Ry(θ1)]──X──●─[Rz(θ5)]──────    │ 2. Concave Points Worst:          ██████   26%│
│ q2: ──[Ry(θ2)]─────X─●───[Rz(θ6)]──    │ 3. BRCA1 Transcript Abundance:    ████     18%│
│ q3: ──[Ry(θ3)]───────X───●──[Rz(θ7)    │ 4. Texture Mean:                  ██        8%│
├────────────────────────────────────────┴───────────────────────────────────────────────┤
│ ⚖️ BENCHMARK COMPARISON MATRIX (5-Fold Cross-Validation)                                │
│ Metric                Hybrid VQC (Ours)   Classical XGBoost   Classical SVM (RBF)      │
│ Sensitivity (Recall)  97.4% (+4.2%) ⭐    93.2%               91.8%                    │
│ Specificity           96.1%               95.8%               94.5%                    │
│ ROC-AUC Score         0.984               0.961               0.952                    │
│ Test Split (N=60) Acc 96.7%               94.0%               92.5%                    │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### New Frontend Components:
1. `src/components/quantum/CircuitViewer.tsx`: Canvas/SVG-based interactive quantum circuit visualizer rendering qubits, rotation gates ($R_x, R_y, R_z$), CNOT ladders, and measurement registers.
2. `src/components/quantum/BenchmarkRadarChart.tsx`: Radar and ROC curve comparison using Recharts or SVG to display Sensitivity, Specificity, Precision, and Accuracy side-by-side.
3. `src/components/quantum/QXaiHeatmap.tsx`: Interactive bar chart and saliency heatmap mapping quantum parameter-shift gradients back to clinical patient biomarkers.
4. `src/components/quantum/PatientDataPortal.tsx`: Upload drag-and-drop zone for clinical CSV, VCF, or EHR records with automated validation.

---

## 13. Directory Structure & Codebase Modifications

Here is the exact file additions and modifications needed across the codebase:

```
gene-editing/
├── backend/
│   ├── main.py                                  ← [MODIFY] Register quantum router & endpoints
│   ├── langgraph_qml.py                         ← [NEW] 6-Node Quantum Diagnostic State Machine
│   ├── requirements.txt                         ← [MODIFY] Add PennyLane, Qiskit, Scikit-learn
│   └── src/
│       ├── quantum/                             ← [NEW DIRECTORY] Quantum Machine Learning Core
│       │   ├── __init__.py
│       │   ├── circuits.py                      ← Variational circuits, StronglyEntangling, ZZ-Map
│       │   ├── encodings.py                     ← Angle, Amplitude, and IQP Feature Mapping
│       │   ├── vqc_model.py                     ← Variational Quantum Classifier (PyTorch + PennyLane)
│       │   ├── qsvm_model.py                    ← Quantum Kernel SVM implementation
│       │   ├── hybrid_qnn.py                    ← Classical Autoencoder + Quantum Layer Network
│       │   └── simulator_backend.py             ← Hardware abstraction (default.qubit, Aer, IBMQ)
│       │
│       ├── data/
│       │   ├── biomedical_loader.py             ← [NEW] Loaders for WDBC, TCGA, Heart, OASIS
│       │   ├── preprocessor.py                  ← [NEW] Scaling, KNN imputation, Autoencoder reduction
│       │   └── datasets/                        ← [NEW] Pre-downloaded benchmark CSVs
│       │       ├── wdbc_breast_cancer.csv
│       │       ├── cleveland_heart.csv
│       │       └── oasis_alzheimers.csv
│       │
│       ├── xai/                                 ← [NEW DIRECTORY] Quantum Explainability
│       │   ├── __init__.py
│       │   ├── parameter_shift_xai.py           ← Parameter-shift gradient attribution
│       │   ├── quantum_fisher.py                ← Quantum Fisher Information Matrix calculation
│       │   └── clinical_biomarker_mapper.py     ← Map gradients to clinical biomarker names
│       │
│       ├── benchmarking/                        ← [NEW DIRECTORY] Classical Baseline Suite
│       │   ├── __init__.py
│       │   ├── classical_baselines.py           ← XGBoost, Random Forest, RBF-SVM, MLP models
│       │   └── benchmark_runner.py              ← 5-Fold Stratified CV, ROC-AUC, Wilcoxon tests
│       │
│       └── serve/
│           └── quantum_routes.py                ← [NEW] FastAPI router for /api/quantum/*
│
├── .agents/
│   └── mcp/
│       └── quantum_mcp_server.py                ← [NEW] MCP tools for quantum circuits & simulations
│
├── src/                                         ← Next.js Frontend
│   ├── components/
│   │   └── quantum/                             ← [NEW] Quantum UI components
│   │       ├── CircuitViewer.tsx                ← Interactive quantum circuit SVG
│   │       ├── BenchmarkRadarChart.tsx          ← QML vs Classical performance comparison
│   │       ├── QXaiHeatmap.tsx                  ← Feature attribution heatmap
│   │       ├── PatientDataPortal.tsx            ← Patient record upload & selector
│   │       └── DiseaseRiskCard.tsx              ← Early detection risk badge & probabilities
│   └── lib/
│       └── quantum_api.ts                       ← [NEW] API client for quantum backend routes
│
└── docs/
    ├── 02_system_architecture.md                ← [EXISTING] Reference for original system
    └── 07_hybrid_quantum_ml_platform_architecture.md ← [THIS FILE] Target transformation blueprint
```

---

## 14. Technology Stack & Dependency Additions

To enable quantum simulation and hybrid learning, update `backend/requirements.txt`:

```txt
# Existing Core & Web Framework
fastapi>=0.110.0
uvicorn[standard]>=0.23.0
pydantic>=2.6.0
langgraph>=0.0.10
langchain>=0.1.0

# PyTorch Deep Learning
torch>=2.0.0
pytorch-lightning>=2.0.0

# Quantum Machine Learning Frameworks (NEW)
pennylane>=0.35.0             # Core Hybrid Quantum-Classical Framework
pennylane-lightning>=0.35.0   # High-performance C++ state-vector simulator
pennylane-qiskit>=0.35.0      # Qiskit bridge for PennyLane
qiskit>=1.0.0                 # IBM Quantum Qiskit SDK
qiskit-aer>=0.13.0            # Noisy & GPU-accelerated quantum simulator
qiskit-machine-learning>=0.7.0# Quantum Kernels & QNN algorithms

# Classical ML & Benchmarking Suite (NEW & EXPANDED)
scikit-learn>=1.4.0
xgboost>=2.0.0
pandas>=2.1.0
scipy>=1.11.0
captum>=0.7.0                 # PyTorch model interpretability
```

---

## 15. Step-by-Step Implementation Roadmap

| Sprint / Phase | Duration | Primary Tasks & Milestones | Deliverables Generated |
|---|---|---|---|
| **Phase 1: Environment & Data Pipeline** | 2-3 Days | • Install PennyLane, Qiskit, and XGBoost dependencies.<br/>• Download and curate benchmark datasets (WDBC, Cleveland Heart, OASIS).<br/>• Implement `biomedical_loader.py` and `preprocessor.py` (KNN impute, scaling, autoencoder reduction). | Working data ingestion module with train/test splits. |
| **Phase 2: Quantum Circuit & Model Core** | 3-4 Days | • Implement parameterized quantum circuits in `circuits.py` (Angle & ZZ-Feature Maps).<br/>• Build `VQC` with Strongly Entangling Layers in PennyLane.<br/>• Build `QSVM` with quantum fidelity kernel calculation.<br/>• Build `HybridQNN` with `qml.qnn.TorchLayer`. | Tested quantum models trainable on local state-vector simulators. |
| **Phase 3: Classical Benchmarks & Evaluation** | 2 Days | • Build `classical_baselines.py` (Random Forest, XGBoost, RBF-SVM, MLP).<br/>• Build `benchmark_runner.py` with 5-fold cross-validation.<br/>• Generate comparative ROC curves and metrics matrices. | Empirical proof of quantum performance on noisy/small-N splits. |
| **Phase 4: Quantum Explainability (Q-XAI)** | 2 Days | • Implement parameter-shift gradient computation.<br/>• Map gradients to named clinical biomarkers.<br/>• Implement Quantum Fisher Information eigenvalue calculation. | Saliency attribution outputs for clinical interpretability. |
| **Phase 5: LangGraph Engine & FastAPI Routes** | 2-3 Days | • Build `langgraph_qml.py` 6-node state machine.<br/>• Expose FastAPI routes in `quantum_routes.py` (`/ingest`, `/train`, `/predict`, `/circuit`, `/benchmark`).<br/>• Validate async job status polling via `STATE_CHECKPOINT_DB`. | Complete end-to-end backend API callable via HTTP. |
| **Phase 6: Frontend UI & SIH Demonstration** | 3-4 Days | • Build `CircuitViewer.tsx` for dynamic gate rendering.<br/>• Build `BenchmarkRadarChart.tsx` and `QXaiHeatmap.tsx`.<br/>• Integrate UI with backend via `quantum_api.ts`.<br/>• Package as Tauri desktop app and draft presentation demo. | Fully interactive web/desktop platform ready for hackathon evaluation. |

---

## Summary Conclusion

By extending our current architecture, we transform a CRISPR-focused tool into an **interoperable, multi-disease hybrid quantum-classical medical platform**. 

The design rigorously answers every requirement of **SIH 2026 Problem Statement 26139**:
1. **Hybrid Architecture**: Classical dimensionality reduction + PennyLane/Qiskit variational circuits + classical optimization.
2. **High-Dimensional Biomedical Data Handling**: Autoencoder and quantum kernel projections for RNA-seq and tabular EHR.
3. **Clinical Interpretability (Q-XAI)**: Parameter-shift gradient attribution and Quantum Fisher Information.
4. **Rigorous Benchmarking**: 5-fold cross-validation directly evaluating quantum sensitivity and specificity gains against Random Forest, XGBoost, and classical SVM.
5. **Near-Term Hardware Readiness**: Shallow circuit depths ($L \le 3$), qubit counts ($N \le 12$), and plug-and-play IBM Quantum / Qiskit Aer drivers.
