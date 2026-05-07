#!/usr/bin/env bash

set -euo pipefail

if ! command -v go >/dev/null 2>&1; then
  echo "Go 1.22+ is required to validate the Companion workspace. Install it with: brew install go" >&2
  exit 1
fi

cd "$(dirname "$0")/../apps/companion"

unformatted="$(gofmt -l .)"
if [[ -n "$unformatted" ]]; then
  echo "The following Go files require gofmt:" >&2
  echo "$unformatted" >&2
  exit 1
fi

go test ./...
