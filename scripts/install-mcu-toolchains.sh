#!/usr/bin/env bash

set -euo pipefail

repo_root="$(cd "$(dirname "$0")/.." && pwd)"
python_bin="$repo_root/.venv/bin/python"

if [[ ! -x "$python_bin" ]]; then
  echo "Configured Python environment not found at $python_bin" >&2
  echo "Run the workspace Python environment setup first." >&2
  exit 1
fi

"$python_bin" -m pip install --upgrade pip
"$python_bin" -m pip install platformio uflash

"$repo_root/.venv/bin/pio" --version
"$python_bin" - <<'PY'
from importlib import metadata

print(f"uflash {metadata.version('uflash')}")
PY
