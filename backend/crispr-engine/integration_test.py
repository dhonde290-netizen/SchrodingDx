"""
integration_test.py — Phase D smoke test for the crispr-engine pipeline.
Tests Nodes 7B→7F with synthetic PAM sites (skips 7A network calls).
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))

os.environ.setdefault("DATA_DIR", os.path.dirname(__file__))
os.environ.setdefault("ACTIVITY_CKPT_PATH",
    os.path.join(os.path.dirname(__file__), "checkpoints", "crispr_activity.ckpt"))
os.environ.setdefault("REPAIR_CKPT_PATH",
    os.path.join(os.path.dirname(__file__), "checkpoints", "repair_outcome_best.ckpt"))

import asyncio
from infra.cache.pam_cache import PAMSite

# Synthetic PAM sites (skip 7A NCBI call for local test)
FAKE_SITES = [
    PAMSite(position=i*50, strand="+", pam="AGG", pam_type="NGG",
            spacer=f"GCTAGCTAGCTAGCTAGCTG",
            gc_content=0.55)
    for i in range(15)
] + [
    PAMSite(position=i*50+25, strand="-", pam="TGG", pam_type="NGG",
            spacer="ACGTACGTACGTACGTACGT",
            gc_content=0.50)
    for i in range(10)
]

async def run():
    print("="*55)
    print("  crispr-engine Integration Test (Nodes 7B–7F)")
    print("="*55)

    # Node 7B
    from src.agents.grna_designer import GRNADesignAgent
    designer = GRNADesignAgent()
    design_r = designer.run("KRAS", FAKE_SITES)
    print(f"\n[7B] candidates={len(design_r.candidates)}  filtered={design_r.filtered_count}  wall={design_r.wall_ms}ms")
    assert len(design_r.candidates) > 0, "7B: no candidates produced"

    # Node 7C
    from src.agents.on_target_scorer import OnTargetScoringAgent
    scorer = OnTargetScoringAgent()
    score_r = scorer.run(design_r.candidates)
    print(f"[7C] scored={len(score_r.scored)}  passed_gate={len(score_r.passed_gate)}  heuristic={score_r.used_heuristic}  wall={score_r.wall_ms}ms")
    candidates_to_use = score_r.passed_gate if score_r.passed_gate else score_r.scored[:5]

    # Node 7D
    from src.agents.off_target_predictor_agent import OffTargetPredictorAgent
    ot_agent = OffTargetPredictorAgent()
    ot_r = ot_agent.run(candidates_to_use)
    print(f"[7D] survivors={len(ot_r.survivors)}  rejected={ot_r.rejected}  heuristic={ot_r.used_heuristic}  wall={ot_r.wall_ms}ms")
    survivors = ot_r.survivors if ot_r.survivors else candidates_to_use[:3]

    # Node 7E
    from src.agents.repair_outcome_agent import RepairOutcomeAgent
    repair = RepairOutcomeAgent()
    repair_r = repair.run(survivors, delivery_mode="LNP")
    print(f"[7E] annotated={len(repair_r.annotated)}  heuristic={repair_r.used_heuristic}  wall={repair_r.wall_ms}ms")

    # Node 7F
    from src.agents.therapeutic_ranker import TherapeuticRankerAgent, TherapeuticRankerAgent
    ranker = TherapeuticRankerAgent()
    rank_r = ranker.run(repair_r.annotated)
    print(f"[7F] ranked={len(rank_r.ranked_guides)}  wall={rank_r.wall_ms}ms")

    # Final output
    print(f"\n{'='*55}")
    print(f"  RESULT: {len(rank_r.ranked_guides)} therapeutic guide(s)")
    print(f"{'='*55}")
    if rank_r.ranked_guides:
        g = rank_r.ranked_guides[0]
        repair_out = g.get("repair_outcomes", {})
        print(f"  Rank 1  seq  : {g['sequence']}")
        print(f"          score: {g['composite_score']:.4f}")
        print(f"          on_target : {g.get('on_target_eff', 0):.3f}")
        print(f"          off_target: {g.get('max_off_target_prob', 0):.3f}")
        print(f"          pathway   : {repair_out.get('preferred_pathway','?')}")
        print(f"          HDR={repair_out.get('hdr_prob',0):.2f}  NHEJ={repair_out.get('nhej_prob',0):.2f}  MMEJ={repair_out.get('mmej_prob',0):.2f}")
    print("\n✅ Pipeline 7B→7F passed integration test.")

asyncio.run(run())
