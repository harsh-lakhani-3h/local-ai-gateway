#!/usr/bin/env bash

set -e

########################################
# CONFIG
########################################

LLAMAFILE_VERSION="0.9.3"

MODEL_FILE="Llama-3.2-3B-Instruct-Q4_K_M.gguf"

LLAMAFILE_URL="https://github.com/Mozilla-Ocho/llamafile/releases/download/${LLAMAFILE_VERSION}/llamafile-${LLAMAFILE_VERSION}"

MODEL_URL="https://huggingface.co/bartowski/Llama-3.2-3B-Instruct-GGUF/resolve/main/Llama-3.2-3B-Instruct-Q4_K_M.gguf"

########################################
# OS DETECTION
########################################

LLAMAFILE_BIN="./llamafile.exe"

########################################
# DOWNLOAD LLAMAFILE
########################################

if [ ! -f "$LLAMAFILE_BIN" ]; then
    echo "==> downloading llamafile v${LLAMAFILE_VERSION}"

    curl -L "$LLAMAFILE_URL" -o "$LLAMAFILE_BIN"

    chmod +x "$LLAMAFILE_BIN"
fi

########################################
# DOWNLOAD MODEL
########################################

if [ ! -f "$MODEL_FILE" ]; then
    echo "==> downloading model"

    curl -L "$MODEL_URL" -o "$MODEL_FILE"
fi

########################################
# GPU DETECTION
########################################

GPU_ARGS=""

if command -v nvidia-smi >/dev/null 2>&1; then
    echo "==> NVIDIA GPU detected"

    GPU_ARGS="-ngl 999"
else
    echo "==> no NVIDIA GPU detected, using CPU"
fi

########################################
# START SERVER
########################################

echo "==> starting llama server"

"$LLAMAFILE_BIN" \
    -m "$MODEL_FILE" \
    --server \
    --nobrowser \
    --host 0.0.0.0 \
    --port 8080 \
    $GPU_ARGS
