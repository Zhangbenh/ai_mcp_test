#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RUNTIME_DIR="$ROOT_DIR/.dev-stack"
PID_DIR="$RUNTIME_DIR/pids"
LOG_DIR="$RUNTIME_DIR/logs"
WEB_PORT_FILE="$RUNTIME_DIR/web.port"

mkdir -p "$PID_DIR" "$LOG_DIR"

load_root_env() {
  if [[ -f "$ROOT_DIR/.env" ]]; then
    set -a
    # shellcheck disable=SC1091
    source "$ROOT_DIR/.env"
    set +a
  fi
}

load_root_env

CLOUD_PORT="${CLOUD_PORT:-4000}"
COMPANION_PORT="${COMPANION_PORT:-4400}"
NEXT_PUBLIC_CLOUD_API_BASE_URL="${NEXT_PUBLIC_CLOUD_API_BASE_URL:-http://localhost:${CLOUD_PORT}}"
NEXT_PUBLIC_COMPANION_BASE_URL="${NEXT_PUBLIC_COMPANION_BASE_URL:-http://localhost:${COMPANION_PORT}}"

export CLOUD_PORT
export COMPANION_PORT
export NEXT_PUBLIC_CLOUD_API_BASE_URL
export NEXT_PUBLIC_COMPANION_BASE_URL

require_command() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Missing required command: $1" >&2
    exit 1
  fi
}

require_command curl
require_command lsof
require_command pnpm

service_pid_file() {
  echo "$PID_DIR/$1.pid"
}

service_log_file() {
  echo "$LOG_DIR/$1.log"
}

read_pid() {
  local pid_file="$1"

  if [[ -f "$pid_file" ]]; then
    tr -d '[:space:]' <"$pid_file"
  fi
}

pid_is_running() {
  local pid="$1"

  [[ -n "$pid" ]] && kill -0 "$pid" >/dev/null 2>&1
}

cleanup_stale_pid_file() {
  local pid_file="$1"
  local pid

  pid="$(read_pid "$pid_file")"
  if [[ -n "$pid" ]] && ! pid_is_running "$pid"; then
    rm -f "$pid_file"
  fi
}

http_ready() {
  local url="$1"

  curl --silent --show-error --fail --max-time 2 "$url" >/dev/null 2>&1
}

wait_for_http() {
  local url="$1"
  local timeout_seconds="$2"
  local started_at

  started_at="$(date +%s)"
  while true; do
    if http_ready "$url"; then
      return 0
    fi

    if (( $(date +%s) - started_at >= timeout_seconds )); then
      return 1
    fi

    sleep 1
  done
}

port_is_in_use() {
  local port="$1"

  lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1
}

listener_pid_for_url() {
  local url="$1"
  local host_port
  local port

  host_port="${url#*://}"
  host_port="${host_port%%/*}"
  port="${host_port##*:}"

  if [[ -z "$port" || "$port" == "$host_port" ]]; then
    return 1
  fi

  lsof -nP -t -iTCP:"$port" -sTCP:LISTEN 2>/dev/null | head -n 1
}

pid_working_directory() {
  local pid="$1"

  lsof -a -p "$pid" -d cwd -Fn 2>/dev/null | awk '/^n/ { sub(/^n/, ""); print; exit }'
}

service_expected_cwd_prefix() {
  case "$1" in
    cloud|web)
      echo "$ROOT_DIR"
      ;;
    companion)
      echo "$ROOT_DIR/apps/companion"
      ;;
    *)
      return 1
      ;;
  esac
}

adopt_responding_service() {
  local service_name="$1"
  local readiness_url="$2"
  local pid_file="$3"
  local pid
  local cwd
  local expected_prefix

  pid="$(listener_pid_for_url "$readiness_url")"
  if [[ -z "$pid" ]]; then
    return 1
  fi

  cwd="$(pid_working_directory "$pid")"
  if [[ -z "$cwd" ]]; then
    return 1
  fi

  expected_prefix="$(service_expected_cwd_prefix "$service_name")"
  if [[ -z "$expected_prefix" || "$cwd" != "$expected_prefix"* ]]; then
    return 1
  fi

  echo "$pid" >"$pid_file"
  echo "[adopt] ${service_name} already responding at ${readiness_url} (pid ${pid})"
  return 0
}

pick_web_port() {
  local requested_port="${WEB_PORT:-}"
  local remembered_port=""
  local candidate

  if [[ -f "$WEB_PORT_FILE" ]]; then
    remembered_port="$(tr -d '[:space:]' <"$WEB_PORT_FILE")"
  fi

  if [[ -n "$requested_port" ]]; then
    echo "$requested_port"
    return 0
  fi

  for candidate in "$remembered_port" 3000 3001 3002 3003 3004; do
    if [[ -z "$candidate" ]]; then
      continue
    fi

    if [[ "$candidate" == "$remembered_port" ]] && http_ready "http://127.0.0.1:${candidate}"; then
      echo "$candidate"
      return 0
    fi

    if ! port_is_in_use "$candidate"; then
      echo "$candidate"
      return 0
    fi
  done

  echo "Unable to find an available web port. Set WEB_PORT explicitly in .env or the shell." >&2
  exit 1
}

start_background_process() {
  local pid_file="$1"
  local log_file="$2"
  shift 2

  (
    cd "$ROOT_DIR"
    nohup "$@" >"$log_file" 2>&1 &
    echo $! >"$pid_file"
  )
}

ensure_service() {
  local service_name="$1"
  local readiness_url="$2"
  local timeout_seconds="$3"
  shift 3

  local pid_file
  local log_file
  local pid

  pid_file="$(service_pid_file "$service_name")"
  log_file="$(service_log_file "$service_name")"
  cleanup_stale_pid_file "$pid_file"
  pid="$(read_pid "$pid_file")"

  if [[ -n "$pid" ]] && pid_is_running "$pid"; then
    if wait_for_http "$readiness_url" 5; then
      echo "[skip] ${service_name} already running at ${readiness_url} (pid ${pid})"
      return 0
    fi

    echo "[wait] ${service_name} process exists but is not ready yet, continuing to wait..."
    if wait_for_http "$readiness_url" "$timeout_seconds"; then
      echo "[ready] ${service_name} is now responding at ${readiness_url}"
      return 0
    fi
  fi

  if http_ready "$readiness_url"; then
    if adopt_responding_service "$service_name" "$readiness_url" "$pid_file"; then
      return 0
    fi

    echo "[skip] ${service_name} already responding at ${readiness_url} (external process, not managed)"
    return 0
  fi

  echo "[start] ${service_name}"
  start_background_process "$pid_file" "$log_file" "$@"
  pid="$(read_pid "$pid_file")"

  if ! wait_for_http "$readiness_url" "$timeout_seconds"; then
    echo "[error] ${service_name} failed to become ready. Recent log output:" >&2
    tail -n 40 "$log_file" >&2 || true
    exit 1
  fi

  echo "[ready] ${service_name} started at ${readiness_url} (pid ${pid})"
}

stop_service() {
  local service_name="$1"
  local pid_file
  local pid
  local started_at

  pid_file="$(service_pid_file "$service_name")"
  cleanup_stale_pid_file "$pid_file"
  pid="$(read_pid "$pid_file")"

  if [[ -z "$pid" ]]; then
    echo "[skip] ${service_name} has no tracked process"
    return 0
  fi

  if ! pid_is_running "$pid"; then
    rm -f "$pid_file"
    echo "[skip] ${service_name} pid file was stale"
    return 0
  fi

  echo "[stop] ${service_name} (pid ${pid})"
  kill "$pid" >/dev/null 2>&1 || true
  started_at="$(date +%s)"

  while pid_is_running "$pid"; do
    if (( $(date +%s) - started_at >= 10 )); then
      echo "[kill] ${service_name} did not exit in time, sending SIGKILL"
      kill -9 "$pid" >/dev/null 2>&1 || true
      break
    fi

    sleep 1
  done

  rm -f "$pid_file"
}

print_service_status() {
  local service_name="$1"
  local readiness_url="$2"
  local pid_file
  local log_file
  local pid

  pid_file="$(service_pid_file "$service_name")"
  log_file="$(service_log_file "$service_name")"
  cleanup_stale_pid_file "$pid_file"
  pid="$(read_pid "$pid_file")"

  if [[ -n "$pid" ]] && pid_is_running "$pid"; then
    echo "- ${service_name}: running (pid ${pid})"
  elif http_ready "$readiness_url"; then
    echo "- ${service_name}: responding at ${readiness_url} (external process)"
  else
    echo "- ${service_name}: stopped"
  fi

  echo "  url: ${readiness_url}"
  echo "  log: ${log_file}"
}

start_stack() {
  local web_port

  web_port="$(pick_web_port)"
  export WEB_PORT="$web_port"
  echo "$web_port" >"$WEB_PORT_FILE"

  echo "[info] Using web port ${WEB_PORT}"
  echo "[info] Cloud API base URL: ${NEXT_PUBLIC_CLOUD_API_BASE_URL}"
  echo "[info] Companion API base URL: ${NEXT_PUBLIC_COMPANION_BASE_URL}"

  ensure_service \
    "cloud" \
    "http://127.0.0.1:${CLOUD_PORT}/health" \
    30 \
    env PORT="$CLOUD_PORT" pnpm --filter @mcu-ai-platform/cloud dev

  ensure_service \
    "companion" \
    "http://127.0.0.1:${COMPANION_PORT}/local/health" \
    30 \
    env COMPANION_PORT="$COMPANION_PORT" bash ./scripts/dev-companion.sh

  ensure_service \
    "web" \
    "http://127.0.0.1:${WEB_PORT}" \
    60 \
    env PORT="$WEB_PORT" pnpm --filter @mcu-ai-platform/web exec next dev --port "$WEB_PORT"

  echo
  echo "[done] Development stack is ready"
  echo "- web: http://127.0.0.1:${WEB_PORT}"
  echo "- cloud: http://127.0.0.1:${CLOUD_PORT}/health"
  echo "- companion: http://127.0.0.1:${COMPANION_PORT}/local/health"
  echo "- logs: ${LOG_DIR}"
}

stop_stack() {
  stop_service "web"
  stop_service "cloud"
  stop_service "companion"
}

status_stack() {
  local web_port="${WEB_PORT:-}"

  if [[ -z "$web_port" && -f "$WEB_PORT_FILE" ]]; then
    web_port="$(tr -d '[:space:]' <"$WEB_PORT_FILE")"
  fi

  if [[ -z "$web_port" ]]; then
    web_port="3000"
  fi

  echo "Development stack status"
  print_service_status "web" "http://127.0.0.1:${web_port}"
  print_service_status "cloud" "http://127.0.0.1:${CLOUD_PORT}/health"
  print_service_status "companion" "http://127.0.0.1:${COMPANION_PORT}/local/health"
}

usage() {
  cat <<'EOF'
Usage:
  bash ./scripts/dev-stack.sh         Start or reuse the whole local stack
  bash ./scripts/dev-stack.sh start   Same as default
  bash ./scripts/dev-stack.sh stop    Stop tracked local stack processes
  bash ./scripts/dev-stack.sh status  Show current stack status and log paths

Optional environment:
  WEB_PORT           Preferred web port. If omitted, the script reuses the last
                     working port or automatically falls back from 3000 to 3001+.
EOF
}

main() {
  local command="${1:-start}"

  case "$command" in
    start)
      start_stack
      ;;
    stop)
      stop_stack
      ;;
    status)
      status_stack
      ;;
    help|-h|--help)
      usage
      ;;
    *)
      echo "Unknown command: ${command}" >&2
      usage >&2
      exit 1
      ;;
  esac
}

main "$@"