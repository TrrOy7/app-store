@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [ERROR] Node.js is required to run the store and IPA signing server.
  echo         Install Node.js 18+ from https://nodejs.org then run this file again.
  echo.
  pause
  exit /b 1
)
node "%~dp0signer\server.js" %*
if errorlevel 1 pause
