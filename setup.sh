#!/usr/bin/env bash
# ==============================================================================
# setup.sh — Cai dat moi truong (Java, Maven, Node.js, PM2) + install/build BE & FE
# Cach dung:
#   chmod +x setup.sh
#   ./setup.sh            # Cai moi truong, tao .env mau (khong ghi de .env co san), install & build BE/FE
#   ./setup.sh --start    # Rebuild FE (neu vua sua Frontend/.env) & khoi chay/reload BE + FE bang PM2
# ==============================================================================

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/Backend"
FRONTEND_DIR="$ROOT_DIR/Frontend"
ECOSYSTEM_FILE="$ROOT_DIR/ecosystem.config.cjs"

START_PM2=false
SKIP_SYSTEM_INSTALL=false

for arg in "$@"; do
  case "$arg" in
    --start)
      START_PM2=true
      ;;
    --skip-system)
      SKIP_SYSTEM_INSTALL=true
      ;;
    -h|--help)
      echo "Cach dung: ./setup.sh [--start] [--skip-system]"
      echo "  --start        Khoi chay/reload BE + FE bang PM2 sau khi cai va build"
      echo "  --skip-system  Bo qua buoc cai goi he thong (Java/Maven/Node) neu da cai san"
      exit 0
      ;;
    *)
      echo "[ERROR] Tham so khong hop le: $arg (dung --help de xem huong dan)"
      exit 1
      ;;
  esac
done

SUDO=""
if [ "${EUID:-$(id -u)}" -ne 0 ] && command -v sudo >/dev/null 2>&1; then
  SUDO="sudo"
fi

log()  { echo -e "\n\033[1;32m==>\033[0m \033[1m$*\033[0m"; }
warn() { echo -e "\033[1;33m[WARN]\033[0m $*"; }
err()  { echo -e "\033[1;31m[ERROR]\033[0m $*" >&2; }

apt_updated=false
apt_install() {
  if ! command -v apt-get >/dev/null 2>&1; then
    err "Khong tim thay apt-get. Vui long cai thu cong goi: $*"
    exit 1
  fi
  if [ "$apt_updated" = false ]; then
    $SUDO apt-get update -y
    apt_updated=true
  fi
  $SUDO apt-get install -y "$@"
}

# ------------------------------------------------------------------------------
# 1. Cai dat moi truong he thong: Java 17+, Maven, Node.js 20+, PM2
# ------------------------------------------------------------------------------
if [ "$SKIP_SYSTEM_INSTALL" = false ]; then
  log "1/5. Kiem tra & cai dat cong cu he thong (Java, Maven, Node.js)"

  # Java >= 17
  JAVA_MAJOR=0
  if command -v java >/dev/null 2>&1; then
    JAVA_MAJOR=$(java -version 2>&1 | awk -F '"' '/version/ {print $2}' | awk -F '.' '{print ($1=="1"?$2:$1)}' | sed 's/[^0-9].*//')
  fi
  if [ "${JAVA_MAJOR:-0}" -lt 17 ]; then
    log "Cai dat OpenJDK 21 (hoac OpenJDK 17)..."
    apt_install openjdk-21-jdk || apt_install openjdk-17-jdk
  else
    echo "  - Java OK (JDK $JAVA_MAJOR)"
  fi

  # Maven
  if ! command -v mvn >/dev/null 2>&1; then
    log "Cai dat Apache Maven..."
    apt_install maven
  else
    echo "  - Maven OK ($(mvn -v | head -n 1))"
  fi

  # Node.js >= 20
  NODE_MAJOR=0
  if command -v node >/dev/null 2>&1; then
    NODE_MAJOR=$(node -v | sed 's/^v//' | cut -d. -f1)
  fi
  if [ "${NODE_MAJOR:-0}" -lt 20 ]; then
    log "Cai dat Node.js 20 LTS..."
    apt_install ca-certificates curl gnupg
    curl -fsSL https://deb.nodesource.com/setup_20.x | $SUDO -E bash -
    $SUDO apt-get install -y nodejs
  else
    echo "  - Node.js OK ($(node -v), npm $(npm -v))"
  fi
fi

# PM2
log "2/5. Kiem tra & cai dat PM2"
if ! command -v pm2 >/dev/null 2>&1; then
  if [ -w "$(npm prefix -g 2>/dev/null || echo /usr/local)/lib/node_modules" ] 2>/dev/null; then
    npm install -g pm2
  else
    $SUDO npm install -g pm2
  fi
else
  echo "  - PM2 OK (v$(pm2 -v))"
fi

# ------------------------------------------------------------------------------
# 2. Chuan bi file .env (TUYET DOI khong ghi de .env da co de ban tu chinh)
# ------------------------------------------------------------------------------
log "3/5. Kiem tra file .env (khong ghi de neu da ton tai)"

if [ ! -f "$BACKEND_DIR/.env" ] && [ -f "$BACKEND_DIR/.env.example" ]; then
  cp "$BACKEND_DIR/.env.example" "$BACKEND_DIR/.env"
  warn "Da tao moi Backend/.env tu .env.example — hay chinh lai DB_PASSWORD, JWT_SECRET, CORS_ALLOWED_ORIGINS truoc khi chay!"
else
  echo "  - Giu nguyen Backend/.env hien co."
fi

if [ ! -f "$FRONTEND_DIR/.env" ] && [ -f "$FRONTEND_DIR/.env.example" ]; then
  cp "$FRONTEND_DIR/.env.example" "$FRONTEND_DIR/.env"
  warn "Da tao moi Frontend/.env tu .env.example — hay chinh lai VITE_API_BASE_URL / VITE_BACKEND_PROXY_TARGET neu can!"
else
  echo "  - Giu nguyen Frontend/.env hien co."
fi

# ------------------------------------------------------------------------------
# 3. Install & build Backend (Spring Boot JAR)
# ------------------------------------------------------------------------------
log "4/5. Cai dat & build Backend (Spring Boot)"
cd "$BACKEND_DIR"
mvn clean package -DskipTests
echo "  - Backend JAR san sang: $BACKEND_DIR/target/football-booking-backend-0.0.1-SNAPSHOT.jar"

# ------------------------------------------------------------------------------
# 4. Install & build Frontend (React + Vite)
# ------------------------------------------------------------------------------
log "5/5. Cai dat & build Frontend (React + Vite)"
cd "$FRONTEND_DIR"
if [ -f "package-lock.json" ]; then
  npm ci || npm install
else
  npm install
fi
npm run build
echo "  - Frontend build san sang: $FRONTEND_DIR/dist"

# ------------------------------------------------------------------------------
# 5. Khoi chay bang PM2 (neu truyen --start) hoac in huong dan sau khi sua .env
# ------------------------------------------------------------------------------
cd "$ROOT_DIR"

if [ "$START_PM2" = true ]; then
  log "Khoi chay / reload Backend & Frontend bang PM2..."
  pm2 startOrReload "$ECOSYSTEM_FILE" --update-env
  pm2 save
  echo ""
  pm2 status
  echo ""
  echo "Xem log:          pm2 logs"
  echo "Tu chay khi boot: pm2 startup   (chay lenh sudo ma PM2 in ra, roi chay 'pm2 save')"
else
  echo ""
  echo "=============================================================================="
  echo " CAI DAT & BUILD HOAN TAT!"
  echo "=============================================================================="
  echo " Buoc tiep theo:"
  echo "   1. Chinh bien moi truong cua ban:"
  echo "        nano $BACKEND_DIR/.env"
  echo "        nano $FRONTEND_DIR/.env"
  echo ""
  echo "   2. (Neu co sua Frontend/.env) Build lai Frontend de nap bien VITE_*:"
  echo "        cd $FRONTEND_DIR && npm run build"
  echo ""
  echo "   3. Khoi chay BE + FE bang PM2:"
  echo "        cd $ROOT_DIR && pm2 start ecosystem.config.cjs && pm2 save"
  echo "      (Hoac chay nhanh: ./setup.sh --start)"
  echo ""
  echo "   4. Cau hinh tu khoi dong PM2 cung server:"
  echo "        pm2 startup"
  echo "=============================================================================="
fi
