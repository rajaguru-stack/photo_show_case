@echo off
title Rajaguru Photography Portfolio
cd /d "%~dp0"

echo ==================================================
echo   Rajaguru Visual Stories - Starting Local Server
echo ==================================================
echo.

if not exist "node_modules" (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo.
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
)

echo Generating photo manifest and starting dev server...
echo Browser will open at http://localhost:4200
echo Press Ctrl+C to stop the server.
echo.

call npm start -- --open

if errorlevel 1 (
  echo.
  echo [ERROR] Server exited with an error.
  pause
  exit /b 1
)

pause
