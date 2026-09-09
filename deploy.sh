#!/bin/bash
# deploy.sh
# Run this on your AWS EC2 instance (Ubuntu) to deploy the SchrodingDx platform.

set -e

echo "Updating system..."
sudo apt update && sudo apt upgrade -y

echo "Checking for Docker..."
if ! command -v docker &> /dev/null
then
    echo "Docker not found. Installing Docker..."
    sudo apt install -y apt-transport-https ca-certificates curl software-properties-common
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
    sudo apt update
    sudo apt install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
    sudo usermod -aG docker $USER
    echo "Docker installed. Please log out and back in to apply the docker group, or run 'newgrp docker'."
else
    echo "Docker is already installed."
fi

echo "Building shared PyTorch base image to save disk space..."
sudo docker build -t schrodingdx-base:latest ./backend/base-image

echo "Deploying the SchrodingDx platform using Docker Compose..."
sudo docker compose up -d --build

echo "Deployment complete! The platform is now running in the background."
echo "Frontend: http://localhost:3000"
echo "LangGraph Engine: http://localhost:8000"
echo "To view logs, run: docker compose logs -f"
