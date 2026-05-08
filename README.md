# Project V2 docker

Private Assistant platform with a React UI, Node.js API, Python embedding/RAG service, MySQL, and a local LLM inference server.

## Architecture (short)
- `client/` -> React frontend for chat and admin panel.
- `server/` -> Node.js API (auth, users, chat/session APIs, orchestration).
- `python_server/` -> FastAPI service for embeddings and RAG operations.
- `database/` -> SQL bootstrap/init scripts for MySQL.
- `setup_scripts/` -> one-command scripts for LLM server and full node/python/mysql setup.

Runtime flow:
- Browser -> Node API (`:5000`)
- Node API -> Python embeddings API (`:8001`)
- Node API -> MySQL (`DB_*` from `server/.env`)
- Node API -> LLM inference server (`:8080`)

## Local setup
Use the instructions in `setup.md`.
