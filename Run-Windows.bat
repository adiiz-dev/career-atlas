@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 24 or newer from nodejs.org and reopen this file. & pause & exit /b 1)
node start.mjs
pause
