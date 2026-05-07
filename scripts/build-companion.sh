#!/usr/bin/env bash

set -euo pipefail

if ! command -v go >/dev/null 2>&1; then
  echo "Go 1.22+ is required to build the Companion placeholder. Install it with: brew install go" >&2
  exit 1
fi

cd "$(dirname "$0")/../apps/companion"
mkdir -p bin
go build -o ./bin/companion ./cmd/companion
