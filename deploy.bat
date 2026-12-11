@echo off
setlocal
cd /d "%~dp0"
echo ========================================
echo          XIRO STORE - CLOUDFLARE
echo ========================================
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install Node.js LTS first: https://nodejs.org/
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo npm was not found. Reinstall Node.js LTS and try again.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing project packages...
  call npm install
  if errorlevel 1 goto failed
)
echo.
echo If this is your first deploy, Wrangler may ask you to log in to Cloudflare.
echo.
call npx wrangler login
if errorlevel 1 goto failed
echo.
echo Building and deploying XIRO Store to Cloudflare Workers...
call npm run deploy
if errorlevel 1 goto failed
echo.
echo Deployment command completed. Check the Worker URL shown above.
pause
exit /b 0
:failed
echo.
echo Deployment stopped. Check the error above and try again.
pause
exit /b 1
