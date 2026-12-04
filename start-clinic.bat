@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ==================================================
echo   杏林醫案 — 香港中醫診所及飲片配藥系統
echo ==================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [錯誤] 尚未安裝 Node.js，請先至 https://nodejs.org/ 安裝 Node.js 22 LTS。
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/3] 首次執行：正在安裝系統套件...
  call npm install
  if %errorlevel% neq 0 (
    echo [錯誤] 套件安裝失敗。
    pause
    exit /b 1
  )
)

if not exist ".next" (
  echo [2/3] 正在編譯正式版應用程式...
  call npm run build
  if %errorlevel% neq 0 (
    echo [錯誤] 編譯失敗。
    pause
    exit /b 1
  )
)

echo [3/3] 正在啟動本機診所伺服器 (http://localhost:3000)...
echo       請勿關閉此視窗；使用完畢按 Ctrl+C 即可安全停止。
echo.
start "" "http://localhost:3000"
call npm start -- --port 3000
pause
