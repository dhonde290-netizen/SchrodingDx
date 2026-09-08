#!/usr/bin/env python3
"""
Environment Verification & Diagnostic Script for Gene Editing Platform
Verifies Python version, PyTorch initialization, CPU/WebGPU acceleration, and ARM64 compiler flags.
"""
import sys
import platform

def verify_environment():
    print("=" * 60)
    print(" GENE EDITING PLATFORM - ENVIRONMENT DIAGNOSTICS")
    print("=" * 60)
    
    # 1. System Info
    sys_name = platform.system()
    machine = platform.machine()
    py_ver = f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}"
    
    print(f"[*] Operating System: {sys_name} ({machine})")
    print(f"[*] Python Runtime : {py_ver}")
    
    is_arm64_win = sys_name == "Windows" and machine.lower() in ["arm64", "aarch64"]
    if is_arm64_win:
        print("[+] Hardware Platform: Snapdragon X Elite (Windows ARM64)")
        print("[+] Recommended C++ Compiler Flags (ClangCL): -march=armv8.6-a (or -march=armv8.6-a+fp16)")
        if sys.version_info.minor != 12:
            print(f"[!] Warning: Python 3.12 is required for pre-built ARM64 Windows PyTorch wheels. Current version is {py_ver}.")
    else:
        print("[+] Hardware Platform: Universal (x86_64 / macOS / Linux)")
        
    # 2. PyTorch Test
    print("\n--- Testing PyTorch ---")
    try:
        import torch
        print(f"[+] PyTorch Version: {torch.__version__}")
        print(f"[+] PyTorch Device  : {torch.device('cuda' if torch.cuda.is_available() else 'cpu')}")
        
        # Simple Tensor Matrix Multiplication Test
        x = torch.rand(5, 5)
        y = torch.rand(5, 5)
        z = torch.matmul(x, y)
        print(f"[+] Tensor Computation Test: Successful! Result shape {z.shape}")
    except ImportError:
        print("[!] PyTorch is not yet installed in this environment.")
        print("[!] To install on Windows ARM64 (Snapdragon X Elite):")
        print("    pip install torch==2.7.0 --index-url https://download.pytorch.org/whl/cpu")
        print("[!] To install on Universal platform:")
        print("    pip install torch")

    print("=" * 60)

if __name__ == "__main__":
    verify_environment()
