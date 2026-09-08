import asyncio
import json
import time
import sys
sys.path.insert(0, r"D:\Engineering\SY\EDI\gene-editing")
import tracemalloc
from backend.langgraph_qml import QuantumDiagnosticPipeline, step_ingestion_agent

async def test_node1():
    # Load sample data
    with open(r"D:\Engineering\SY\EDI\gene-editing\testing\oncology_case_b_complex.json") as f:
        data = json.load(f)
    
    # Initialize the base state using the pipeline's helper
    state = QuantumDiagnosticPipeline.initialize_state(
        patient_id=data["patient_id"],
        raw_features=data["features"],
        disease_category=data["disease_category"],
        country_code=data["country_code"]
    )

    print("=== Testing Node 1: IngestionAgent ===")
    print(f"Input Raw Features: {state['raw_features']}")
    
    tracemalloc.start()
    t0 = time.perf_counter()
    
    # Execute Node 1
    state = await step_ingestion_agent(state)
    
    t1 = time.perf_counter()
    current, peak = tracemalloc.get_traced_memory()
    tracemalloc.stop()

    print("\n--- Output State ---")
    print(f"Cleaned Features: {state.get('cleaned_features')}")
    print(f"Angular Features: {state.get('angular_features')}")
    print(f"Warnings: {state.get('feature_warnings')}")
    
    print("\n--- Metrics ---")
    print(f"Latency: {(t1 - t0) * 1000:.2f} ms")
    print(f"Peak RAM Usage during execution: {peak / (1024 * 1024):.4f} MB")

if __name__ == "__main__":
    asyncio.run(test_node1())
