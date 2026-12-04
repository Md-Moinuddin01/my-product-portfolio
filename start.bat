@echo off
cd /d "%~dp0"
if not exist "node_modules" (
  echo Installing dependencies...
  call npm.cmd install
)
echo Starting dev server on http://localhost:8080/
call npm.cmd run dev
pause
