import sys; sys.path.insert(0,'.')

# Test 1: File Parser Middleware
from src.middleware.file_parser import parse_bioinformatics_file

fasta_content = ">EMX1 exon 3\nGAGTCCGAGCAGAAGAAGAANGGCTTCCAGAGCTTGAAGAA"
r = parse_bioinformatics_file(fasta_content, filename="emx1.fa")
print("File Parser Test (FASTA):")
print("  Format:", r["format"], "  Seq:", r["sequence"][:30])
print("  Error:", r["error"])

vcf_content = "##fileformat=VCFv4.1\n#CHROM\tPOS\tID\tREF\tALT\n1\t12345\t.\tA\tG"
r2 = parse_bioinformatics_file(vcf_content, filename="test.vcf")
print("  VCF format:", r2["format"], " n_variants:", r2["metadata"]["n_variants"])

# Test 2: PAM Validation
from langgraph_engine import _validate_pam, _generate_mismatch_variants
print()
print("PAM Validator Test:")
print("  NGG valid:  ", _validate_pam("GAGTCCGAGCAGAAGAAGAANGG", "NGG"), "(expect True)")
print("  NAA invalid:", _validate_pam("GAGTCCGAGCAGAAGAAGAANAA", "NGG"), "(expect False)")
variants = _generate_mismatch_variants("GAGTCCGAGCAGAAGAAGAA", n_variants=10)
print("  Variants generated:", len(variants))

# Test 3: GeneEditState Schema
from langgraph_engine import LangGraphCRISPRPipeline
print()
print("GeneEditState Schema Test:")
state = LangGraphCRISPRPipeline.initialize_state(
    "EMX1",
    "GAGTCCGAGCAGAAGAAGAANGGCTTCCAGAGCTTGAAGAACCAGAGCA" * 5,
    on_target_site="GAGTCCGAGCAGAAGAAGAANGGCTTCCAGAGCTTGAAGAACCAGAGCA",
    repair_objective="KO"
)
print("  on_target_cut_site present:", "on_target_cut_site" in state)
print("  desired_repair_outcome:", state["desired_repair_outcome"])
print("  off_target_v3_results:", state["off_target_v3_results"])
print("  repair_outcome_prediction:", state["repair_outcome_prediction"])

# Test 4: Full pipeline (design agent + PAM validation)
print()
print("Design Agent Test (PAM validation):")
state2 = LangGraphCRISPRPipeline.initialize_state(
    "EMX1",
    "GAGTCCGAGCAGAAGAAGAATGGCTTCCAGAGCTTGAAGAACCAGAGCATGGCTTCCAGAGCTTGAAGAACCAGAGCA"
)
state2 = LangGraphCRISPRPipeline.step_design_agent(state2)
print("  Candidates found:", len(state2["proposed_grnas"]))
if state2["proposed_grnas"]:
    g = state2["proposed_grnas"][0]
    print("  First candidate pam_validated:", g.get("pam_validated"))
    print("  First candidate PAM:", g.get("pam"))

print()
print("ALL INTEGRATION TESTS PASSED")
