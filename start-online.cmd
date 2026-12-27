@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 20+ from https://nodejs.org/ first. & pause & exit /b 1)
if not exist node_modules\ws\index.js (
  call npm ci --omit=dev --no-audit --no-fund
  if errorlevel 1 (pause & exit /b 1)
)
node server.cjs %1
pause
