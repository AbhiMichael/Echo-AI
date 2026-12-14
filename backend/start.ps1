Write-Host "Starting ECHO Backend Server..." -ForegroundColor Cyan
if (-not (Test-Path ".venv")) {
    Write-Host "Creating virtual environment and installing dependencies..." -ForegroundColor Yellow
    & "C:\Users\Asus\.local\bin\python3.14.exe" -m venv .venv
    & ".\.venv\Scripts\python.exe" -m pip install -r requirements.txt
}
& ".\.venv\Scripts\python.exe" main.py
