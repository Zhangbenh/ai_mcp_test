#!/usr/bin/env bash

set -euo pipefail

if ! command -v go >/dev/null 2>&1; then
  echo "Go 1.22+ is required for the Companion placeholder. Install it with: brew install go" >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
BINARY_DIR="$ROOT_DIR/.dev-stack/bin"
BINARY_PATH="$BINARY_DIR/companion-dev"

mkdir -p "$BINARY_DIR"

cd "$ROOT_DIR/apps/companion"
go build -o "$BINARY_PATH" ./cmd/companion

exec "$BINARY_PATH"
