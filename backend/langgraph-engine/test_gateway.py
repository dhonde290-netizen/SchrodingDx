import requests
import time

def test_ray_serve():
    # The endpoint where FastAPI gateway is running
    url = "http://localhost:8001/predict/activity"
    
    # Simulating the LangGraph SafetyAgent sending 3 candidate guide RNAs
    payload = {
        "sequences": [
            "ATCGATCGATCGATCGATCGNGG",
            "GGCCGGCCGGCCGGCCGGCCNGG",
            "TTTTAAAATTTTAAAATTTTNGG"
        ]
    }
    
    print("Sending test request to Ray Serve gateway at", url)
    print("Payload:", payload["sequences"])
    print("-" * 30)
    
    start_time = time.time()
    try:
        response = requests.post(url, json=payload)
        
        if response.status_code == 200:
            print(f"Success! Gateway responded in {time.time() - start_time:.3f} seconds.")
            print("Predicted Cleavage Scores (0.0 to 1.0):")
            scores = response.json().get("scores", [])
            for seq, score in zip(payload["sequences"], scores):
                print(f" - {seq}: {score:.4f}")
        else:
            print(f"Error: HTTP {response.status_code}")
            print(response.text)
            
    except requests.exceptions.ConnectionError:
        print("Connection Error: Is the Ray Serve gateway running?")
        print("Run `serve run src.serve.gateway:gateway_app` in your terminal first.")

if __name__ == "__main__":
    test_ray_serve()
