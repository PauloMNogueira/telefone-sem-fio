#!/bin/bash
# Roda um dia do experimento. Uso: scripts/dia.sh --repo OWNER/NAME [--force]
exec python3 -I "$(cd "$(dirname "$0")" && pwd)/run_day.py" "$@"
