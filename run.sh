#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
umask 077
export PYTHONDONTWRITEBYTECODE=1
export XDG_CACHE_HOME="$PWD/.runtime/cache"
export GSETTINGS_BACKEND=memory
mkdir -p .runtime/cache
exec /usr/bin/python3 -B "$PWD/overlay.py" "$@"
