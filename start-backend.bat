@echo off
echo =====================================================
echo  Nila - Backend Startup
echo =====================================================
cd /d "%~dp0backend"

if not exist ".env" (
  echo [WARN] .env not found, copying from .env.example
  copy .env.example .env
  echo [ACTION] Please edit .env and add your DEEPSEEK_API_KEY
)

echo Starting FastAPI server on http://localhost:8000
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
