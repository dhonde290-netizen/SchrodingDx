# V3 Ensemble Model Weights

Due to large file sizes, the `.ckpt` weights for the V3 Ensemble models are not committed to source control.

To run the pipeline locally with real V3 ensemble predictions instead of fallback heuristics, please download the following files into this directory:
- `member_1_seed42.ckpt`
- `member_2_seed123.ckpt`
- `member_3_seed777.ckpt`

You can obtain these checkpoint files from the internal model registry.

**Note**: If these files are not present, the `langgraph_engine.py` orchestrator will gracefully degrade to safe fallbacks.
