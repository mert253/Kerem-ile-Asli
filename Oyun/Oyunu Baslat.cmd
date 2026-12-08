@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 goto node_missing
if not exist "node_modules\vite\bin\vite.js" (
  call npm.cmd ci
  if errorlevel 1 goto failed
)
call npm.cmd run build
if errorlevel 1 goto failed
node "node_modules\vite\bin\vite.js" preview --host 127.0.0.1 --port 4178 --strictPort --open
if not errorlevel 1 exit /b 0
:failed
echo Oyun baslatilamadi. Yukaridaki hata mesajini kontrol edin.
pause
exit /b 1
:node_missing
echo Node.js kurulu degil. Node.js kurup tekrar deneyin.
pause
exit /b 1
