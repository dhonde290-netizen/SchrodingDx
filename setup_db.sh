#!/bin/bash
set -e

echo "Updating and installing PostgreSQL..."
sudo apt-get update
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y postgresql postgresql-contrib

echo "Starting PostgreSQL..."
sudo systemctl start postgresql
sudo systemctl enable postgresql

if [ -z "$CRISPR_DB_PASSWORD" ]; then
    echo "Error: CRISPR_DB_PASSWORD environment variable not set."
    exit 1
fi

echo "Setting up database and user..."
sudo -u postgres psql -c "CREATE USER crispr_user WITH PASSWORD '${CRISPR_DB_PASSWORD}';" || echo "User already exists"
sudo -u postgres psql -c "CREATE DATABASE crispr_platform OWNER crispr_user;" || echo "Database already exists"

echo "Configuring remote access..."
# Find the postgresql version folder dynamically (usually 14 or 16 on Ubuntu)
PG_VERSION=$(ls /etc/postgresql | head -n 1)
PG_HBA="/etc/postgresql/${PG_VERSION}/main/pg_hba.conf"
PG_CONF="/etc/postgresql/${PG_VERSION}/main/postgresql.conf"

sudo sed -i "s/#listen_addresses = 'localhost'/listen_addresses = '*'/g" $PG_CONF
# Add rule to allow all IP addresses to connect
if ! sudo grep -q "host    all             all             0.0.0.0/0" $PG_HBA; then
    echo "host    all             all             0.0.0.0/0               md5" | sudo tee -a $PG_HBA
fi

sudo systemctl restart postgresql
echo "PostgreSQL setup complete and accessible remotely!"
