@echo off
cd /d "%~dp0"
node -e "if(parseInt(process.versions.node)<22) process.exit(1)" 2>nul
if errorlevel 1 (
 echo Please install Node.js 22 or 24 LTS from https://nodejs.org/
 pause
 exit /b 1
)
if not exist "node_modules\@ffmpeg-installer\win32-x64\ffmpeg.exe" (
 call npm ci --include=optional --no-audit --no-fund
 if errorlevel 1 (
 pause
 exit /b 1
 )
)
set "PORT=18737"
set "SVA_LOCAL=1"
node local.js
pause
