#!/bin/sh
set -eu

cd "$(dirname "$0")"
python=python3
if [ -x .venv/bin/python ]; then
    python=.venv/bin/python
elif ! command -v python3 >/dev/null 2>&1; then
    python=python
fi
exec "$python" -m mkdocs serve --config-file DOC/mkdocs.yml "$@"
