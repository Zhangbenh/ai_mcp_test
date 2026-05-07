#!/usr/bin/env bash

set -euo pipefail

repo_root="$(cd "$(dirname "$0")/.." && pwd)"
venv_bin="$repo_root/.venv/bin"

echo "== Host Baseline =="
node -v
npm -v
(cd "$HOME" && pnpm --version)
go version
python3 --version

echo
echo "== MCU Toolchains =="
if [[ -x "$venv_bin/pio" ]]; then
  "$venv_bin/pio" --version
else
  echo "PlatformIO Core: missing"
fi

if [[ -x "$venv_bin/python" ]]; then
  "$venv_bin/python" - <<'PY'
from importlib import metadata

try:
    print(f"uflash {metadata.version('uflash')}")
except metadata.PackageNotFoundError:
    print("uflash: missing")
PY
else
  echo "uflash: missing"
fi

if command -v screen >/dev/null 2>&1; then
  screen -v
else
  echo "screen: missing"
fi

echo
echo "== Serial Ports =="
serial_ports="$(ls /dev/cu.* 2>/dev/null || true)"
if [[ -n "$serial_ports" ]]; then
  echo "$serial_ports"
else
  echo "No serial ports detected"
fi

echo
echo "== Target Device Detection =="
target_devices="$(system_profiler SPUSBDataType | grep -E 'Arduino|Espressif|STMicro|BBC micro:bit|USB Serial|CP210|CH340|ST-LINK' || true)"
if [[ -n "$target_devices" ]]; then
  echo "$target_devices"
else
  echo "No benchmark MCU devices currently detected"
fi

echo
echo "== Toolchain Paths =="
if [[ -x "$venv_bin/pio" ]]; then
  echo "PlatformIO path: $venv_bin/pio"
fi
if [[ -x "$venv_bin/python" ]]; then
  echo "micro:bit helper path: $venv_bin/python -m uflash"
fi