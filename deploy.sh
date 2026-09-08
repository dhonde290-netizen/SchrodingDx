#!/bin/bash
# deploy.sh
# Run this on your AWS EC2 instance (Ubuntu) to deploy the backend.

# 1. Update system and install Python/pip
sudo apt update && sudo apt upgrade -y
sudo apt install -y python3-pip python3-venv git

# 2. Clone the repository (Replace with your actual git URL)
# git clone https://github.com/your-username/SchrodingDx.git
# cd SchrodingDx/backend

# Or if you copied the files directly, just navigate to the backend directory:
cd ~/backend

# 3. Create a virtual environment and install dependencies
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# 4. Run the FastAPI server in the background using nohup
nohup uvicorn main:app --host 0.0.0.0 --port 8000 > backend.log 2>&1 &

echo "Backend deployed and running on port 8000!"
