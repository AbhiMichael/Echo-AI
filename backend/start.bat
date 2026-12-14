@echo off
echo Starting ECHO Backend Server...
if not exist ".venv" (
    echo Creating virtual environment...
    python3.14 -m venv .venv
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt
)
.\.venv\Scripts\python.exe main.py
