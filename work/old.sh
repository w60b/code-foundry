#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
umask 077
export PYTHONPATH="$PWD/.runtime/lib${PYTHONPATH:+:$PYTHONPATH}"
export PYTHONDONTWRITEBYTECODE=1
export XDG_CACHE_HOME="$PWD/.runtime/cache"
export GSETTINGS_BACKEND=memory
mkdir -p .runtime/lib .runtime/cache .runtime/profile
if ! /usr/bin/python3 -c 'import webview' 2>/dev/null; then
  /usr/bin/python3 -m pip install --disable-pip-version-check --target "$PWD/.runtime/lib" 'pywebview==6.2.1'
fi
exec /usr/bin/python3 "$PWD/overlay.py"
