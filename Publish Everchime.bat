@echo off
setlocal
cd /d "%~dp0"
title Publish Everchime
node tools\publish.mjs --check
if errorlevel 1 goto done
echo.
echo This sends the source and a version tag to the GitHub repository.
echo The tag starts GitHub Actions. When configured, it delivers the game
echo and the realm to server.mauritsa.nl. Players then receive the update.
choice /C YN /M "Publish this version now"
if errorlevel 2 goto done
node tools\publish.mjs --release
:done
pause
endlocal

