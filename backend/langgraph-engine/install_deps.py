#!/usr/bin/env python3
import sys
import platform
import subprocess

def check_python_version():
    major, minor = sys.version_info[:2]
    print(f"[INFO] Current Python Version: {major}.{minor}.{sys.version_info.micro} on {platform.system()} ({platform.machine()})")
    
    is_win_arm64 = platform.system() == "Windows" and (platform.machine().lower() in ["arm64", "aarch64"])
    
    if is_win_arm64 and (major != 3 or minor != 12):
        print("[WARNING] Windows ARM64 (Snapdragon X Elite) pre-built PyTorch wheel requires Python 3.12 exactly.")
        print("[WARNING] Please ensure Python 3.12 is used when installing torch on Snapdragon X Elite.")

def install_pytorch():
    system = platform.system()
    machine = platform.machine().lower()
    
    print("\n--- Installing PyTorch Dependencies ---")
    if system == "Windows" and machine in ["arm64", "aarch64"]:
        print("[TARGET] Windows ARM64 (Snapdragon X Elite) detected.")
        cmd = [sys.executable, "-m", "pip", "install", "torch==2.7.0", "--index-url", "https://download.pytorch.org/whl/cpu"]
    else:
        print(f"[TARGET] Universal / Standard Platform ({system} {machine}) detected.")
        cmd = [sys.executable, "-m", "pip", "install", "torch", "torchvision", "torchaudio"]
        
    print(f"[EXEC] Running: {' '.join(cmd)}")
    subprocess.run(cmd, check=True)

def install_requirements():
    print("\n--- Installing Universal Requirements ---")
    req_cmd = [sys.executable, "-m", "pip", "install", "-r", "requirements.txt"]
    print(f"[EXEC] Running: {' '.join(req_cmd)}")
    subprocess.run(req_cmd, check=True)

if __name__ == "__main__":
    check_python_version()
    try:
        install_pytorch()
        install_requirements()
        print("\n[SUCCESS] Backend dependencies installation complete!")
    except Exception as e:
        print(f"\n[ERROR] Installation step failed: {e}")
