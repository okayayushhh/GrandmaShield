#!/bin/sh
# One entry point for extracted ZIPs, including those without executable bits.
set -eu
cd "$(dirname "$0")"
case "${1:-}" in
  -h|--help)
    echo "Usage: sh start.sh [--scan | --json | --no-open]"
    echo "No arguments opens the dashboard. --scan prints a read-only report."
    echo "--json prints a machine-readable report. --no-open prints a private dashboard link."
    echo "If needed, a verified Node.js runtime will be cached in your account."
    echo "Set GRANDMASHIELD_OFFLINE=1 to prevent the runtime download."
    exit 0 ;;
esac
case "$(uname -s)" in
  Darwin|Linux) ;;
  *) echo "Live scans support macOS and Linux." >&2; exit 1 ;;
esac
if [ "$(id -u)" = 0 ]; then
  echo "Please run GrandmaShield from your normal account without sudo." >&2
  exit 1
fi
if [ "$#" -gt 1 ]; then echo "Run sh start.sh --help for options." >&2; exit 1; fi
case "${1:-}" in
  '') set -- --open ;;
  --scan|--json|--no-open|--open) ;;
  *) echo "Unknown option. Run sh start.sh --help for options." >&2; exit 1 ;;
esac
. ./scripts/runtime.sh
exec "$runtime" server.js "$@"
