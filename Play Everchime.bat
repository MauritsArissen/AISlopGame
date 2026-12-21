@echo off
setlocal
cd /d "%~dp0"
title Everchime - Bellhaven Local
set "NODE=node"
if exist "runtime\node.exe" set "NODE=%~dp0runtime\node.exe"
"%NODE%" -e "process.exit(typeof require('node:crypto').argon2 === 'function' ? 0 : 1)"
if errorlevel 1 (
  echo Use the complete release or install Node.js 24.16 or newer.
  pause
  exit /b 1
)
if exist "client\Everchime.exe" if not exist "bin\everchime-gate.exe" (
  echo Extract the entire ZIP including the bin folder.
  pause
  exit /b 1
)
if not exist "client\Everchime.exe" (
  echo Checking the native build...
  cargo build --release --locked
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
set "PORT=0"
"%NODE%" tools\local.mjs --stdin
if errorlevel 1 (
  echo Everchime stopped with an error. Read the message above.
  pause
  exit /b 1
)
endlocal
