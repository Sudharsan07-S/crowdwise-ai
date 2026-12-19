$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting CrowdWise AI services..." -ForegroundColor Cyan

Start-Process powershell -ArgumentList @(
  '-NoExit',
  '-Command',
  "Set-Location '$root\ml-service'; Write-Host 'CrowdWise ML Service (Port 8000)' -ForegroundColor Cyan; .\.venv\Scripts\python.exe -m uvicorn app:app --host 127.0.0.1 --port 8000"
)

Start-Process powershell -ArgumentList @(
  '-NoExit',
  '-Command',
  "Set-Location '$root\backend'; Write-Host 'CrowdWise Backend API (Port 5000)' -ForegroundColor Green; npm run dev"
)

Start-Process powershell -ArgumentList @(
  '-NoExit',
  '-Command',
  "Set-Location '$root\frontend'; Write-Host 'CrowdWise Frontend (Port 5173)' -ForegroundColor Blue; npm run dev"
)

Write-Host "All 3 terminals launched. Open http://localhost:5173 once ready." -ForegroundColor Green
