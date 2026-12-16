Write-Host "Starting PromiseTrace AI (FastAPI NLP Backend + Vite Frontend)..." -ForegroundColor Yellow
$env:NODE_OPTIONS = "--tls-max-v1.2"

Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot'; python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload"
Start-Sleep -Seconds 2
npm.cmd run dev
