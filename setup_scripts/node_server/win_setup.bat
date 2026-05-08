@echo off
setlocal enabledelayedexpansion

cd /d "%~dp0\..\.."

echo ======================================
echo   Full Project Bootstrap (Windows)
echo ======================================

REM #######################################
REM PATHS
REM #######################################

set SERVER_DIR=server
set CLIENT_DIR=client
set PYTHON_DIR=python_server

REM #######################################
REM CREATE SERVER .ENV FROM .ENV.EXAMPLE
REM #######################################

if not exist "%SERVER_DIR%\.env" (
    if exist "%SERVER_DIR%\.env.example" (
        echo Creating server .env from .env.example
        copy "%SERVER_DIR%\.env.example" "%SERVER_DIR%\.env" >nul
    ) else (
        echo ERROR: server\.env.example not found
        pause
        exit /b 1
    )
) else (
    echo server .env already exists
)

REM #######################################
REM LOAD SERVER .ENV (SAFE PARSER)
REM #######################################

for /f "usebackq tokens=* delims=" %%i in ("%SERVER_DIR%\.env") do (
    set line=%%i
    for /f "tokens=1,* delims==" %%a in ("!line!") do (
        set %%a=%%b
    )
)

REM #######################################
REM ROOT NODE MODULES
REM #######################################

echo.
echo ==> Installing root node modules
call npm install

REM #######################################
REM CLIENT MODULES
REM #######################################

if exist "%CLIENT_DIR%\package.json" (
    echo.
    echo ==> Installing client modules
    cd %CLIENT_DIR%
    call npm install
    cd ..
)

REM #######################################
REM SERVER MODULES
REM #######################################

if exist "%SERVER_DIR%\package.json" (
    echo.
    echo ==> Installing server modules
    cd %SERVER_DIR%
    call npm install
    cd ..
)

REM #######################################
REM PYTHON VENV SETUP
REM #######################################

echo.
echo ==> Setting up Python venv

cd %PYTHON_DIR%

if not exist "venv" (
    python -m venv venv
)

set PYTHON=venv\Scripts\python.exe

%PYTHON% -m pip install --upgrade pip

if exist "requirements.txt" (
    %PYTHON% -m pip install -r requirements.txt
)

cd ..

REM #######################################
REM MYSQL DATABASE INIT
REM #######################################

echo.
echo ==> Initializing MySQL database

if exist "server\database\Schema.sql" (

    mysql -h %DB_HOST% -P %DB_PORT% -u %DB_USER% -p%DB_PASSWORD% -e "CREATE DATABASE IF NOT EXISTS %DB_NAME%;"

    mysql -h %DB_HOST% -P %DB_PORT% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% < server\database\Schema.sql

    echo Database initialized
)

REM #######################################
REM START PROJECT
REM #######################################

echo.
echo ======================================
echo   Starting Project (npm start)
echo ======================================

call npm start
