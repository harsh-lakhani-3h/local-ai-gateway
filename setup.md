# Local Setup Guide

## 1) Configure environment variables
Edit `server/.env` and replace DB credentials for your machine:
- `DB_HOST`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`

Keep/adjust other values as needed:
- `PORT` (Node API port, default `5000`)
- `EMBEDDINGS_API_URL` (Python API, usually `http://localhost:8001`)
- `JWT_SECRET`

## 2) Start local LLM inference server
Run this first (new terminal):
- Linux: `bash setup_scripts/llm_server_installation/linux_start.sh`
- Windows: `setup_scripts\\llm_server_installation\\windows_start.bat`

What this script does :
- Downloads `llamafile` binary if missing
- Downloads the model file if missing
- Detects NVIDIA GPU and applies GPU args if available
- Starts LLM server on `0.0.0.0:8080`

## 3) Run full node/python/mysql setup
Run this in project root (new terminal):
- Linux: `bash setup_scripts/node_server/linux_setup.sh`
- Windows: `setup_scripts\\node_server\\win_setup.bat`

What this script does (short):
- Ensures `server/.env` exists (creates from `.env.example` if missing)
- Installs npm dependencies (root + client + server)
- Creates Python venv and installs `python_server/requirements.txt`
- Initializes MySQL database from `server/database/Schema.sql`
- Starts app via `npm start`

## 4) Access services
- App/UI: `http://localhost:5173` (or as shown by your frontend runner)
- Node API: `http://localhost:5000`
- Python embeddings API: `http://localhost:8001`
- LLM inference server: `http://localhost:8080`

## Notes
- Run LLM script first, then node setup script.
- If DB init fails, recheck `DB_HOST/DB_PORT/DB_USER/DB_PASSWORD` and MySQL server availability.
- Admin username : `harsh@gmail.com`, password : `123`
- User username : `harsh123@gmail.com`, password : `harsh123`

