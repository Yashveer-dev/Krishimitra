# KrishimitraAI Full-Stack PowerShell Launcher
Write-Host "===================================================" -ForegroundColor Green
Write-Host "    Starting KrishimitraAI Full-Stack Platform" -ForegroundColor Green
Write-Host "===================================================" -ForegroundColor Green

$Root = $PSScriptRoot
$env:PORT = "8001"
$env:PYTHONPATH = "$Root\backend"

Write-Host "`n[1/2] Starting Backend Server (Uvicorn on http://127.0.0.1:8001)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$Root\backend'; `$env:PYTHONPATH='$Root\backend'; `$env:PORT='8001'; python -m uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload"

Write-Host "`n[2/2] Starting Frontend Server (React on http://localhost:3000)..." -ForegroundColor Cyan
Set-Location "$Root\frontend"
$env:NODE_OPTIONS = "--openssl-legacy-provider"
npm start