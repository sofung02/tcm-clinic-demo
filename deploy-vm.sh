#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# 杏林醫案 — Linux Private VM One-Click Installer (No Docker Required)
# Installs Node.js 22 LTS + native SQLite build tools, builds Next.js,
# and registers a persistent systemd service (tcm-clinic.service).
#
# Usage:
#   ./deploy-vm.sh [--port 3000] [--host 0.0.0.0] [--tailscale-only]
# ==============================================================================

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVICE_NAME="tcm-clinic"
PORT="3000"
HOST="0.0.0.0"
TAILSCALE_ONLY="false"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --port)
      PORT="$2"
      shift 2
      ;;
    --host)
      HOST="$2"
      shift 2
      ;;
    --tailscale-only)
      TAILSCALE_ONLY="true"
      shift
      ;;
    -h|--help)
      echo "Usage: $0 [--port 3000] [--host 0.0.0.0] [--tailscale-only]"
      exit 0
      ;;
    *)
      echo "Unknown option: $1"
      exit 1
      ;;
  esac
done

SUDO=""
if [[ "${EUID}" -ne 0 ]]; then
  if command -v sudo >/dev/null 2>&1; then
    SUDO="sudo"
  else
    echo "[ERROR] Please run as root or install sudo."
    exit 1
  fi
fi

APP_OWNER="$(stat -c '%U' "${APP_DIR}")"
APP_GROUP="$(stat -c '%G' "${APP_DIR}")"
RUN_USER="${SUDO_USER:-$(whoami)}"
RUN_GROUP="$(id -gn "${RUN_USER}")"

# If RUN_USER cannot traverse/access APP_DIR (e.g., cloned under /root), fall back to APP_OWNER
if ! ${SUDO} -u "${RUN_USER}" test -r "${APP_DIR}" 2>/dev/null || ! ${SUDO} -u "${RUN_USER}" test -x "${APP_DIR}" 2>/dev/null; then
  echo "[INFO] 使用者 ${RUN_USER} 無法存取 ${APP_DIR}，自動改以目錄擁有者 ${APP_OWNER} 執行服務。"
  RUN_USER="${APP_OWNER}"
  RUN_GROUP="${APP_GROUP}"
fi

echo "=================================================="
echo "  杏林醫案 — Linux VM 自動安裝與部署腳本"
echo "  Directory : ${APP_DIR}"
echo "  Run User  : ${RUN_USER}"
echo "=================================================="

# 1. Detect Tailscale IP if present
TAILSCALE_IP=""
if command -v tailscale >/dev/null 2>&1; then
  TAILSCALE_IP="$(tailscale ip -4 2>/dev/null | head -n1 || true)"
fi

if [[ "${TAILSCALE_ONLY}" == "true" ]]; then
  if [[ -z "${TAILSCALE_IP}" ]]; then
    echo "[ERROR] --tailscale-only was specified, but no Tailscale IPv4 was found."
    exit 1
  fi
  HOST="${TAILSCALE_IP}"
  echo "[INFO] Binding strictly to Tailscale IP: ${HOST}"
fi

# 2. Install system build tools & Node.js 22 LTS if needed
install_deps_apt() {
  echo "[1/4] 安裝系統編譯套件 (curl, ca-certificates, build-essential, python3)..."
  ${SUDO} apt-get update -y
  ${SUDO} apt-get install -y curl ca-certificates gnupg build-essential python3

  local need_node="true"
  if command -v node >/dev/null 2>&1; then
    local major
    major="$(node -v | sed 's/^v//' | cut -d. -f1)"
    if [[ "${major}" -ge 20 ]]; then
      need_node="false"
      echo "[INFO] 已偵測到 Node.js $(node -v)，跳過安裝。"
    fi
  fi

  if [[ "${need_node}" == "true" ]]; then
    echo "[1/4] 安裝 Node.js 22 LTS (NodeSource)..."
    curl -fsSL https://deb.nodesource.com/setup_22.x | ${SUDO} -E bash -
    ${SUDO} apt-get install -y nodejs
  fi
}

install_deps_dnf() {
  echo "[1/4] 安裝系統編譯套件 (curl, gcc-c++, make, python3)..."
  ${SUDO} dnf install -y curl gcc-c++ make python3

  local need_node="true"
  if command -v node >/dev/null 2>&1; then
    local major
    major="$(node -v | sed 's/^v//' | cut -d. -f1)"
    if [[ "${major}" -ge 20 ]]; then
      need_node="false"
      echo "[INFO] 已偵測到 Node.js $(node -v)，跳過安裝。"
    fi
  fi

  if [[ "${need_node}" == "true" ]]; then
    echo "[1/4] 安裝 Node.js 22 LTS (NodeSource)..."
    curl -fsSL https://rpm.nodesource.com/setup_22.x | ${SUDO} -E bash -
    ${SUDO} dnf install -y nodejs
  fi
}

if command -v apt-get >/dev/null 2>&1; then
  install_deps_apt
elif command -v dnf >/dev/null 2>&1; then
  install_deps_dnf
else
  if ! command -v node >/dev/null 2>&1; then
    echo "[ERROR] Unsupported package manager and Node.js is not installed. Please install Node.js 22 LTS, python3, make, and g++ first."
    exit 1
  fi
  echo "[INFO] Using existing Node.js $(node -v)."
fi

NODE_BIN="$(command -v node)"
NODE_DIR="$(dirname "${NODE_BIN}")"
NEXT_BIN="${APP_DIR}/node_modules/next/dist/bin/next"

# 3. Install npm packages and build production bundle
echo "[2/4] 安裝 Node 套件並編譯正式版應用程式..."
cd "${APP_DIR}"
mkdir -p "${APP_DIR}/data"
npm ci
NEXT_TELEMETRY_DISABLED=1 npm run build
if [[ "${EUID}" -eq 0 ]]; then
  chown -R "${RUN_USER}:${RUN_GROUP}" "${APP_DIR}/data" "${APP_DIR}/.next" "${APP_DIR}/node_modules"
fi

# 4. Configure systemd service (or background fallback)
if command -v systemctl >/dev/null 2>&1 && [[ -d /run/systemd/system ]]; then
  echo "[3/4] 設定 systemd 背景服務 (${SERVICE_NAME}.service)..."
  SERVICE_FILE="/etc/systemd/system/${SERVICE_NAME}.service"

  ${SUDO} tee "${SERVICE_FILE}" >/dev/null <<EOF
[Unit]
Description=TCM Clinic EHR & Herbal Dispensary (Next.js + SQLite)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=${RUN_USER}
Group=${RUN_GROUP}
WorkingDirectory=${APP_DIR}
Environment=PATH=${NODE_DIR}:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
Environment=NODE_ENV=production
Environment=NEXT_TELEMETRY_DISABLED=1
Environment=TZ=Asia/Hong_Kong
Environment=PORT=${PORT}
Environment=HOSTNAME=${HOST}
Environment=TCM_DB_PATH=${APP_DIR}/data/tcm-clinic.db
ExecStart=${NODE_BIN} ${NEXT_BIN} start -H ${HOST} -p ${PORT}
Restart=on-failure
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

  echo "[4/4] 啟動並設定開機自動執行..."
  ${SUDO} systemctl daemon-reload
  ${SUDO} systemctl enable --now "${SERVICE_NAME}"
  ${SUDO} systemctl restart "${SERVICE_NAME}"
  sleep 2
  ${SUDO} systemctl --no-pager --lines=5 status "${SERVICE_NAME}" || true
else
  echo "[3/4] 未偵測到 systemd，改以背景程序啟動..."
  pkill -f "next start" 2>/dev/null || true
  nohup env NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 TZ=Asia/Hong_Kong \
    PORT="${PORT}" HOSTNAME="${HOST}" TCM_DB_PATH="${APP_DIR}/data/tcm-clinic.db" \
    "${NODE_BIN}" "${NEXT_BIN}" start -H "${HOST}" -p "${PORT}" \
    > "${APP_DIR}/data/server.log" 2>&1 &
  echo "[4/4] 背景伺服器已啟動，日誌位於 ${APP_DIR}/data/server.log"
fi

echo ""
echo "=================================================="
echo "  部署完成！杏林醫案已啟動"
echo "=================================================="
if [[ -n "${TAILSCALE_IP}" ]]; then
  echo "  Tailscale 存取網址 : http://${TAILSCALE_IP}:${PORT}"
fi
echo "  本機存取網址       : http://localhost:${PORT}"
echo "  資料庫路徑         : ${APP_DIR}/data/tcm-clinic.db"
echo "  查看服務日誌       : sudo journalctl -u ${SERVICE_NAME} -f"
echo "  日後更新指令       : git pull && ./deploy-vm.sh"
echo "=================================================="
