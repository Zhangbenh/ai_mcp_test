#!/usr/bin/env bash

set -euo pipefail

editor_url="https://python.microbit.org/v/3"

if [[ -d "/Applications/Google Chrome.app" ]]; then
  open -a "Google Chrome" "$editor_url"
  echo "Opened micro:bit Python Editor in Google Chrome"
  exit 0
fi

if [[ -d "/Applications/Microsoft Edge.app" ]]; then
  open -a "Microsoft Edge" "$editor_url"
  echo "Opened micro:bit Python Editor in Microsoft Edge"
  exit 0
fi

echo "No supported Chrome-based browser found. Install Google Chrome or Microsoft Edge to use WebUSB flashing." >&2
exit 1
