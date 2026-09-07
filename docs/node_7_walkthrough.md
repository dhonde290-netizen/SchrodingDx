# Walkthrough: CRISPR Therapeutic Engine (Tx Pipeline)

The `crispr-engine` (Therapeutics pipeline) has been successfully built, integrated into the repository, and pushed to the main branch. 

## 1. What Was Built
The Therapeutics side (Nodes 7A-7F) has been fully implemented inside `backend/crispr-engine/`:
- **Node 7A (PAMScanner)**: Identifies precise PAM sites natively via NCBI Entrez sequence queries.
- **Node 7B (gRNADesigner)**: Extracts 20bp spacers + PAM logic from sequences.
- **Node 7C (OnTargetScorer)**: Uses the newly-trained `CRISPRActivityModel` to score and gate guides based on efficiency (`>0.60` threshold).
- **Node 7D (OffTargetPredictor)**: Evaluates safety margins for the guides that survive. 
- **Node 7E (RepairOutcomePredictor)**: Uses the `RepairOutcomePredictor` model to predict the probability of pathways (HDR, NHEJ, MMEJ, frameshifts) tailored to the specified delivery mechanism (e.g. LNP or AAV).
- **Node 7F (TherapeuticRanker)**: Aggregates a composite score combining on-target efficiency, safety margin, and repair suitability.
- **TxOrchestrator**: The overarching state-machine pipeline that chains all six nodes, manages resilient fallbacks, and dumps progress to Redis checkpoints.
- **FastAPI API**: Exposed on port `8002` to interface with the LangGraph diagnostics engine.

## 2. Model Training & Checkpoints
- We successfully trained the `CRISPRActivityModel` locally on synthetic datasets. It achieved a strong validation loss of `0.059`.
- We created the data-generation pipeline for `RepairOutcomePredictor` using biology-based heuristic rules and successfully trained the GRU network. 
- Checkpoints have been placed directly in `backend/crispr-engine/checkpoints/` and are hooked up to the engine.

## 3. Infrastructure & Database Integrations
- [init.sql](file:///d:/Engineering/SY/EDI/gene-editing/backend/infra/db/init.sql): Created the `therapeutic_sessions` and `delivery_recommendations` PostgreSQL tables.
- [docker-compose.yml](file:///d:/Engineering/SY/EDI/gene-editing/docker-compose.yml): Registered the `crispr-engine` service, configured it to bridge on the shared `crispr-net`, and set it up to share the `/data` volume for checkpoints.
- [.env.example](file:///d:/Engineering/SY/EDI/gene-editing/.env.example): Added the relevant `TX_*` configurable threshold gates.

## 4. Verification
- A local integration smoke test (`integration_test.py`) was successfully executed, proving that nodes 7B through 7F can correctly filter a list of candidate sites down to ranked therapeutic guides, compute repair probabilities, and gracefully recover if components fail.

## 5. Next Steps
The engine is ready. For local development you can run:
```bash
docker-compose up --build
```
This will launch both the Dx and Tx components of the platform in tandem!
