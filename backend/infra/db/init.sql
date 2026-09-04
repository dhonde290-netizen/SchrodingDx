-- ─────────────────────────────────────────────────────────────────────────────
-- init.sql — SchrodingDx Platform Database Schema
-- PostgreSQL 16 · Run automatically on first container startup
-- ─────────────────────────────────────────────────────────────────────────────

-- Workflow run history — one row per POST /api/quantum/predict call
CREATE TABLE IF NOT EXISTS workflow_runs (
    task_id         UUID PRIMARY KEY,
    patient_id      TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    completed_at    TIMESTAMPTZ,
    status          TEXT NOT NULL DEFAULT 'pending',
    -- status ∈ {'pending', 'running', 'completed', 'failed'}
    case_type       TEXT,          -- 'A_classical' | 'B_quantum' | 'C_dual'
    n_qubits        INT,
    circuit_depth   INT,
    execution_backend TEXT         -- 'cloud_qpu' | 'local_sim' | 'fallback_sim'
);

-- QML model prediction results — one row per model per workflow run
CREATE TABLE IF NOT EXISTS qml_predictions (
    id              BIGSERIAL PRIMARY KEY,
    task_id         UUID REFERENCES workflow_runs(task_id) ON DELETE CASCADE,
    model           TEXT NOT NULL,  -- 'vqc' | 'qsvm' | 'hqnn' | 'xgboost' | 'random_forest'
    p_malignant     FLOAT NOT NULL,
    cq_score        FLOAT,          -- Quantum Confidence ∈ [0, 1]
    state_purity    FLOAT,
    latency_ms      FLOAT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Benchmark reports — 5-fold CV comparison results
CREATE TABLE IF NOT EXISTS benchmark_reports (
    id              BIGSERIAL PRIMARY KEY,
    task_id         UUID REFERENCES workflow_runs(task_id) ON DELETE CASCADE,
    report_json     JSONB NOT NULL,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- gRNA therapeutic candidates — populated by crispr-engine on Node 7 handoff
CREATE TABLE IF NOT EXISTS grna_candidates (
    id                  BIGSERIAL PRIMARY KEY,
    task_id             UUID REFERENCES workflow_runs(task_id) ON DELETE CASCADE,
    gene_symbol         TEXT NOT NULL,
    oncogene_confirmed  BOOLEAN DEFAULT FALSE,
    spacer              TEXT NOT NULL,           -- 20 nt protospacer
    strand              TEXT NOT NULL,           -- '+' or '-'
    pam                 TEXT NOT NULL,           -- exact PAM sequence
    pam_type            TEXT NOT NULL,           -- 'NGG' | 'NAG' | 'NG' | 'SpRY'
    gc_content          FLOAT,
    efficiency_score    FLOAT,                   -- predicted on-target cleavage %
    off_target_score    FLOAT,                   -- CNN-BiLSTM safety score ∈ [0,1]
    repair_outcome      JSONB,                   -- {NHEJ, HDR, MMEJ, frameshift} per candidate
    surrogate_dg        FLOAT,                   -- ΔG binding energy (kcal/mol)
    quantum_similarity  FLOAT,                   -- QSVM kernel similarity vs. reference DB
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_workflow_runs_status
    ON workflow_runs (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_qml_predictions_task
    ON qml_predictions (task_id, model);
CREATE INDEX IF NOT EXISTS idx_grna_candidates_task
    ON grna_candidates (task_id, efficiency_score DESC);
CREATE INDEX IF NOT EXISTS idx_grna_candidates_gene
    ON grna_candidates (gene_symbol, pam_type);
