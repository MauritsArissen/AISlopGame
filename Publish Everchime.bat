@echo off
setlocal
cd /d "%~dp0"
title Publish Everchime
node tools\publish.mjs --check
if errorlevel 1 goto done
echo.
echo This publishes the source and a version tag to the public repository.
echo The tag starts GitHub Actions and, when configured, the VPS deployment.
choice /C YN /M "Publish this version now"
if errorlevel 2 goto done
node tools\publish.mjs --release
:done
pause
endlocal

