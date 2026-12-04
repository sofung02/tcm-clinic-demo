#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

echo "=================================================="
echo "  杏林醫案 — 香港中醫診所及飲片配藥系統"
echo "=================================================="
echo ""

if ! command -v node >/dev/null 2>&1; then
  echo "[錯誤] 尚未安裝 Node.js，請先至 https://nodejs.org/ 安裝 Node.js 22 LTS。"
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "[1/3] 首次執行：正在安裝系統套件..."
  npm install
fi

if [ ! -d ".next" ]; then
  echo "[2/3] 正在編譯正式版應用程式..."
  npm run build
fi

echo "[3/3] 正在啟動本機診所伺服器 (http://localhost:3000)..."
echo "      請勿關閉此視窗；使用完畢按 Ctrl+C 即可安全停止。"
echo ""

(sleep 2 && open "http://localhost:3000" 2>/dev/null || true) &
npm start -- --port 3000
