@echo off
setlocal enabledelayedexpansion

REM #######################################
REM CONFIG
REM #######################################

set LLAMAFILE_VERSION=0.9.3

set LLAMAFILE_BIN=llamafile.exe

set MODEL_FILE=Llama-3.2-3B-Instruct-Q4_K_M.gguf

REM Correct Windows EXE URL
set LLAMAFILE_URL=https://github.com/Mozilla-Ocho/llamafile/releases/download/%LLAMAFILE_VERSION%/llamafile-%LLAMAFILE_VERSION%.exe

set MODEL_URL=https://huggingface.co/bartowski/Llama-3.2-3B-Instruct-GGUF/resolve/main/Llama-3.2-3B-Instruct-Q4_K_M.gguf

REM #######################################
REM CHECK CURL
REM #######################################

where curl >nul 2>nul

if %errorlevel% neq 0 (
    echo ERROR: curl not found
    echo Please install curl or use newer Windows 10/11
    pause
    exit /b 1
)

REM #######################################
REM DOWNLOAD LLAMAFILE
REM #######################################

if not exist "%LLAMAFILE_BIN%" (

    echo.
    echo ==> Downloading llamafile v%LLAMAFILE_VERSION%
    echo.

    curl -L "%LLAMAFILE_URL%" -o "%LLAMAFILE_BIN%"

    if %errorlevel% neq 0 (
        echo Failed to download llamafile
        pause
        exit /b 1
    )
) else (
    echo ==> llamafile already exists
)

REM #######################################
REM DOWNLOAD MODEL
REM #######################################

if not exist "%MODEL_FILE%" (

    echo.
    echo ==> Downloading model
    echo.

    curl -L "%MODEL_URL%" -o "%MODEL_FILE%"

    if %errorlevel% neq 0 (
        echo Failed to download model
        pause
        exit /b 1
    )
) else (
    echo ==> model already exists
)

REM #######################################
REM GPU DETECTION
REM #######################################

set GPU_ARGS=

where nvidia-smi >nul 2>nul

if %errorlevel%==0 (
    echo ==> NVIDIA GPU detected
    set GPU_ARGS=-ngl 999
) else (
    echo ==> No NVIDIA GPU detected
)

REM #######################################
REM START SERVER
REM #######################################

echo.
echo ==> Starting llama server
echo.

"%LLAMAFILE_BIN%" ^
    -m "%MODEL_FILE%" ^
    --server ^
    --nobrowser ^
    --host 0.0.0.0 ^
    --port 8080 ^
    %GPU_ARGS%

pause
