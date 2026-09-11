@echo off
title KrishimitraAI Launcher
echo ===================================================
echo     Starting KrishimitraAI Full-Stack Platform
echo ===================================================
echo.

set PORT=8001
set PYTHONPATH=%~dp0backend

echo [1/2] Launching FastAPI Backend on http://127.0.0.1:8001 ...
start "KrishimitraAI Backend" cmd /k "cd /d %~dp0backend && set PYTHONPATH=%~dp0backend && set PORT=8001 && python -m uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload"

echo [2/2] Launching React Frontend on http://localhost:3000 ...
cd /d %~dp0frontend
set NODE_OPTIONS=--openssl-legacy-provider
npm start