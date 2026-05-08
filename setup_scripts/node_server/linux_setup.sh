#!/usr/bin/env bash

set -e

########################################
# ROOT DIRECTORY (robust)
########################################

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

echo "======================================"
echo " Full Project Bootstrap (Linux)"
echo "======================================"

########################################
# PATHS
########################################

SERVER_DIR="$ROOT_DIR/server"
CLIENT_DIR="$ROOT_DIR/client"
PYTHON_DIR="$ROOT_DIR/python_server"

########################################
# SERVER .ENV SETUP (SOURCE OF TRUTH)
########################################

echo
echo "==> Checking server .env"

if [ ! -f "$SERVER_DIR/.env" ]; then
    if [ -f "$SERVER_DIR/.env.example" ]; then
        echo "==> Creating server .env from .env.example"
        cp "$SERVER_DIR/.env.example" "$SERVER_DIR/.env"
    else
        echo "ERROR: server/.env.example not found"
        exit 1
    fi
else
    echo "==> server .env already exists"
fi

########################################
# LOAD SERVER ENV
########################################

set -a
source "$SERVER_DIR/.env"
set +a

########################################
# ROOT NODE MODULES
########################################

echo
echo "==> Installing root node modules"
npm install

########################################
# CLIENT MODULES
########################################

if [ -f "$CLIENT_DIR/package.json" ]; then
    echo
    echo "==> Installing client modules"
    cd "$CLIENT_DIR"
    npm install
    cd "$ROOT_DIR"
fi

########################################
# SERVER MODULES
########################################

if [ -f "$SERVER_DIR/package.json" ]; then
    echo
    echo "==> Installing server modules"
    cd "$SERVER_DIR"
    npm install
    cd "$ROOT_DIR"
fi

########################################
# PYTHON VENV SETUP
########################################

echo
echo "==> Setting up Python venv"

cd "$PYTHON_DIR"

if [ ! -d "venv" ]; then
    python3 -m venv venv
fi

source venv/bin/activate

if [ -f "requirements.txt" ]; then
    pip install --upgrade pip
    pip install -r requirements.txt
fi

cd "$ROOT_DIR"

########################################
# MYSQL DATABASE INIT
########################################

echo
echo "==> Initializing MySQL database"

if [ -f "$ROOT_DIR/server/database/Schema.sql" ]; then

    mysql \
        -h "$DB_HOST" \
        -P "$DB_PORT" \
        -u "$DB_USER" \
        -p"$DB_PASSWORD" \
        -e "CREATE DATABASE IF NOT EXISTS \`$DB_NAME\`;"

    mysql \
        -h "$DB_HOST" \
        -P "$DB_PORT" \
        -u "$DB_USER" \
        -p"$DB_PASSWORD" \
        "$DB_NAME" < "$ROOT_DIR/server/database/Schema.sql"

    echo "==> Database initialized"
fi

########################################
# START PROJECT
########################################

echo
echo "======================================"
echo " Starting Project (npm start)"
echo "======================================"

npm start
