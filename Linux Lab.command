#!/bin/bash
set -eu
cd "$(dirname "$0")"
[[ "$(uname -ms)" == 'Darwin arm64' && $EUID -ne 0 ]] || { echo 'Use an Apple silicon Mac with a regular account.'; exit 1; }
. ./scripts/runtime.sh
bash lab/prepare.sh
exec "$runtime" lab/host.js --open
