# SchrodingDx: Frontend UI Demo & Testing Script

Use this step-by-step script to test the frontend UI. It covers all three disease categories and ensures you trigger both the **Classical Bypasses (Case A)** and the **Complex Quantum Routes (Case B/C)**.

---

## 🟢 Scenario 1: Oncology (Breast Cancer - Quantum ZZ-Map)
**Goal:** Trigger the deep quantum feature map (Node 3) and offload to the CRISPR Engine (Node 7).

### Step 1: Patient Data Entry
1. Open the **Patient Data Portal** in the UI.
2. Select **Disease Category:** `Oncology`.
3. **File Upload Alternative:** Instead of typing manually, click the upload button and attach the file:
   👉 `testing/oncology_case_b_complex.json`
4. *Or to enter manually*, type:
   - **BRCA1 Expression:** `0.95`
   - **TP53 Mutation Score:** `0.88`
   - **Area Worst:** `1.2`

### Step 2: Observe the Routing
1. Click **Run Diagnosis**.
2. **What to look for:** 
   - The UI should display the **Quantum Circuit Visualizer**. You should see the angles dynamically generated from your inputs.
   - The status badge should read something like: `Hybrid VQC Mode (High Epistasis)`.

### Step 3: Analyze the Results
1. Wait for the **Disease Risk Card**. It should show a high probability (e.g., `> 90%`) and a stage like `Stage III-IV`.
2. Check the **Q-XAI Biomarker Bar Chart**. It should highlight `BRCA1` and `TP53` as the primary drivers of the diagnosis.
3. **Therapeutic Handoff:** Look for the CRISPR gRNA generation panel (Node 7). Because `BRCA1` was flagged, it should suggest a CRISPR target.

---

## 🫀 Scenario 2: Cardiology (Classical Bypass & Stem Cell)
**Goal:** Trigger a Case A (Classical Bypass) to show how the system saves compute on simple cases.

### Step 1: Patient Data Entry
1. Click **New Patient**.
2. Select **Disease Category:** `Cardiology`.
3. **File Upload Alternative:** Instead of typing manually, click the upload button and attach the file:
   👉 `testing/cardiology_case_a_simple.json`
4. *Or to enter manually*, type:
   - **Age:** `65`
   - **Resting BP:** `140`
   - **Cholesterol:** `240`
   - **Troponin / BNP:** Keep these low (e.g., `0.2` and `80`).

### Step 2: Observe the Routing
1. Click **Run Diagnosis**.
2. **What to look for:**
   - The Quantum Circuit Visualizer should **NOT** activate. 
   - The status badge should say `Classical Bypass (Case A) - Node 6`.
   - The system should return results almost instantly ($< 0.1s$).

### Step 3: Analyze the Results
1. The **Disease Risk Card** should show a low/moderate probability.
2. It will display the domain-specific metrics: `Arrhythmia Probability` and `Ischemia Probability`.
3. Stem Cell Guidance will likely say `Not Triggered` because the severity is too low.

---

## 🧠 Scenario 3: Neurology (Alzheimer's - QCNN & Stem Cell)
**Goal:** Trigger the Quantum CNN (Node 5B) and the Egreen Quanta Stem Cell handoff.

### Step 1: Patient Data Entry
1. Click **New Patient**.
2. Select **Disease Category:** `Neurology`.
3. **File Upload Alternative:** Instead of typing manually, click the upload button and attach the file:
   👉 `testing/neurology_case_b_complex.json`
   *(Note: The Quantum Engine requires MRI data to be pre-processed into 16-dimensional latent vectors and volume metrics. If your UI allows raw MRI image uploads, ensure the frontend passes the image through a classical CNN first to extract these latent features before sending the JSON to the backend.)*
4. *Or to enter manually*, type:
   - **APOE Genotype:** `e4/e4` (Homozygous high-risk)
   - **MMSE Score:** `18.0` (Severe cognitive decline)
   - **MRI Hippocampal Volume:** `2100.0` (Low volume)
   - **Tau/Amyloid PET:** `1.8` / `1.6` (Elevated)

### Step 2: Observe the Routing
1. Click **Run Diagnosis**.
2. **What to look for:**
   - The status badge should indicate `Neurology QCNN Agent (Node 5B)` activated.
   - You should see the Q-XAI chart processing the entanglement between the MRI spatial data and the APOE allele.

### Step 3: Analyze the Results
1. The **Disease Risk Card** should output `Moderate-Severe AD` with a very high probability (e.g., `> 90%`).
2. **Therapeutic Handoff:** Because this is a severe, non-oncology case, Node 7 should trigger the **Egreen Quanta Stem Cell Discovery**. Look for an output recommending `Neural Stem Cell (iPSC Protocol: Dual_SMAD_NSC_Protocol_v3)` with an estimated efficiency.

---

## 📊 Scenario 4: Bulk Ingestion (Batch Testing)
**Goal:** Test the robustness of the `Node 1: IngestionAgent` by processing multiple patients simultaneously.

### Step 1: File Upload
1. Navigate to the **Bulk Upload / Batch Processing** view in the UI.
2. Upload the file: 
   👉 `testing/bulk_upload_sample.csv`

### Step 2: Observe Results
1. The UI should display a table of 5 distinct patients spanning Oncology, Cardiology, and Neurology.
2. The `MetaRoutingBrain` should successfully triage each row independently (e.g., Patient 1 goes Classical, Patient 3 goes Quantum).
