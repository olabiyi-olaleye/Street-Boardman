#!/usr/bin/env bash
# Public DEMO from any PC with Docker, at no cost: the single-server stack
# (docker-compose.oracle.yml) behind a Cloudflare quick tunnel. Used while
# there is no hosting budget; works in Git Bash on Windows, macOS and Linux.
#
#   ops/tunnel-demo.sh init    # once: fresh secrets + demo logins
#   ops/tunnel-demo.sh start   # every time; keep the window open
#
# Needs `cloudflared` on PATH or in the demo folder. Everything secret lives
# in the demo folder (default ~/streetboardman-demo), never in the repo.
# A quick tunnel gets a new random link on every start; `start` points the
# app (CLIENT_ORIGIN) at it and prints it. The site is up only while this
# PC is awake and the window stays open.
set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
DEMO_DIR="${DEMO_DIR:-$HOME/streetboardman-demo}"
PROJECT="${DEMO_PROJECT:-sbdemo}"
ENV_FILE="$DEMO_DIR/demo.env"
ACCOUNTS_FILE="$DEMO_DIR/DEMO_ACCOUNTS.txt"
LOG="$DEMO_DIR/tunnel.log"
PID_FILE="$DEMO_DIR/tunnel.pid"
SEEDED="$DEMO_DIR/.seeded"
TUNNEL_TARGET="http://localhost:8080"

compose() {
  docker compose -p "$PROJECT" --env-file "$ENV_FILE" \
    -f "$REPO/docker-compose.yml" -f "$REPO/docker-compose.oracle.yml" "$@"
}

find_cloudflared() {
  if command -v cloudflared >/dev/null 2>&1; then command -v cloudflared; return; fi
  for candidate in "$DEMO_DIR/cloudflared.exe" "$DEMO_DIR/cloudflared"; do
    if [ -x "$candidate" ]; then echo "$candidate"; return; fi
  done
  echo "cloudflared not found: install it, or put it in $DEMO_DIR" >&2
  exit 1
}

init() {
  if [ -e "$ENV_FILE" ]; then
    echo "Refusing to overwrite $ENV_FILE (delete it yourself if you really mean to)." >&2
    exit 1
  fi
  mkdir -p "$DEMO_DIR"
  secret() { openssl rand -hex 32; }
  # Typed by hand, so shorter; 16 hex chars still clears the 12-character
  # staff password rule for the admin.
  login() { openssl rand -hex 8; }
  local admin_pw boardman_pw better_pw
  admin_pw="$(login)"; boardman_pw="$(login)"; better_pw="$(login)"

  umask 077
  cat >"$ENV_FILE" <<EOF
# StreetBoardman tunnel demo, generated $(date -u +%Y-%m-%d). Never commit.
# DEMO_DOMAIN is rewritten by 'ops/tunnel-demo.sh start' on every start.
DEMO_DOMAIN=pending.invalid
COMPOSE_DB_OWNER_PASSWORD=$(secret)
COMPOSE_APP_DB_PASSWORD=$(secret)
COMPOSE_JWT_ACCESS_SECRET=$(secret)
COMPOSE_JWT_REFRESH_SECRET=$(secret)
COMPOSE_JWT_MFA_SECRET=$(secret)
SEED_ADMIN_PHONE=08000000000
SEED_ADMIN_PASSWORD=$admin_pw
SEED_BOARDMAN_PHONE=08011111111
SEED_BOARDMAN_PASSWORD=$boardman_pw
SEED_BETTER_PHONE=08022222222
SEED_BETTER_PASSWORD=$better_pw
EOF
  cat >"$ACCOUNTS_FILE" <<EOF
StreetBoardman demo logins (keep private; send each tester only their own)

Admin     phone 08000000000   password $admin_pw   (sets up two-factor at first login)
Boardman  phone 08011111111   password $boardman_pw
Better    phone 08022222222   password $better_pw
EOF
  echo "Wrote $ENV_FILE and $ACCOUNTS_FILE"
  echo "Next: ops/tunnel-demo.sh start"
}

# A Git Bash pid only means something inside the window that started it, so
# a tunnel left running by a closed window can't be stopped by the saved
# pid. It then holds the log and the new tunnel never reports its link. On
# Windows, find leftovers by their command line instead (FEAT-073).
stop_old_tunnel() {
  if [ -f "$PID_FILE" ]; then
    kill "$(cat "$PID_FILE")" 2>/dev/null || true
    rm -f "$PID_FILE"
  fi
  case "$(uname -s)" in
    MINGW* | MSYS* | CYGWIN*)
      powershell.exe -NoProfile -NonInteractive -Command \
        "Get-CimInstance Win32_Process -Filter \"Name='cloudflared.exe'\" | Where-Object { \$_.CommandLine -like '*--url $TUNNEL_TARGET*' } | ForEach-Object { Stop-Process -Id \$_.ProcessId -Force }" \
        >/dev/null 2>&1 || true
      ;;
  esac
}

start() {
  [ -f "$ENV_FILE" ] || { echo "Run 'ops/tunnel-demo.sh init' first." >&2; exit 1; }
  docker info >/dev/null 2>&1 || { echo "Start Docker first, then run this again." >&2; exit 1; }
  local cloudflared url
  cloudflared="$(find_cloudflared)"

  stop_old_tunnel
  "$cloudflared" tunnel --no-autoupdate --url "$TUNNEL_TARGET" >"$LOG" 2>&1 &
  echo $! >"$PID_FILE"
  trap stop_old_tunnel EXIT

  url=""
  # Cloudflare usually answers in seconds, but a slow line can take longer.
  for _ in $(seq 1 60); do
    url="$(grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' "$LOG" | head -1 || true)"
    [ -n "$url" ] && break
    sleep 1
  done
  if [ -z "$url" ]; then
    echo "Tunnel did not start. Last lines of $LOG:" >&2
    tail -n 5 "$LOG" >&2 || true
    exit 1
  fi

  # CLIENT_ORIGIN must be the public https origin or the same-origin check
  # rejects every browser POST; up -d recreates api/worker when it changes.
  sed -i.bak "s|^DEMO_DOMAIN=.*|DEMO_DOMAIN=${url#https://}|" "$ENV_FILE" && rm -f "$ENV_FILE.bak"
  echo "Starting the app (the first run builds images and takes a few minutes)..."
  compose --progress quiet up -d --build --remove-orphans

  # Check locally, never the new public link: looking a brand-new tunnel
  # name up before Cloudflare publishes it caches "no such domain" in DNS
  # for minutes, and the link then looks dead.
  local healthy=""
  for _ in $(seq 1 60); do
    if curl -fs http://127.0.0.1:8080/health >/dev/null 2>&1; then healthy=1; break; fi
    sleep 2
  done
  [ -n "$healthy" ] || { echo "App did not become healthy; run: docker compose -p $PROJECT logs api" >&2; exit 1; }

  # Once only: re-running the seed on every start would undo testers' data.
  if [ ! -f "$SEEDED" ]; then
    compose --progress quiet run --rm migrate npx prisma db seed >/dev/null
    touch "$SEEDED"
    echo "Seeded demo accounts (logins: $ACCOUNTS_FILE)"
  fi

  echo
  echo "StreetBoardman demo is live at: $url"
  echo "(A new link can take a few minutes before it opens.)"
  echo "Keep this window open; Ctrl+C stops the tunnel."
  wait
}

case "${1:-}" in
  init) init ;;
  start) start ;;
  *) echo "usage: ops/tunnel-demo.sh init|start" >&2; exit 1 ;;
esac
