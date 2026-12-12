#!/bin/sh
# Update the Linux checkout and publish static files for Nginx or Apache.
set -eu
umask 022
CDPATH='' cd "$(dirname "$0")"

if [ ! -e .git ] || [ ! -f DOC/mkdocs.yml ]; then
    echo "Ops.sh must be run from a Git checkout of EASY-AI." >&2
    exit 1
fi

# Prevent overlapping scheduled builds on Linux.
mkdir -p DOC/.cache
if command -v flock >/dev/null 2>&1; then
    exec 9>DOC/.cache/ops.lock
    flock -n 9 || { echo "Another EASY-AI update is running." >&2; exit 1; }
fi

echo "Updating EASY-AI from the current branch's upstream..."
GIT_TERMINAL_PROMPT=0 git pull --ff-only

if [ -L DOC/site ] || { [ -e DOC/site ] && [ ! -d DOC/site ]; }; then
    echo "Expected DOC/site to be a regular directory." >&2
    exit 1
fi

site_complete() {
    for file in index.html zh/index.html javascripts/labs.js; do
        [ -s "$1/$file" ] || return 1
    done
}

# An empty URL gives relative links instead of the preview server's address.
export EASY_AI_SITE_URL="${EASY_AI_SITE_URL:-}"
revision=$(git rev-parse HEAD)
build_key="$revision $EASY_AI_SITE_URL"
if [ "${1:-}" = "--if-changed" ] && site_complete DOC/site &&
    [ -f DOC/.cache/ops.last ] && [ "$(cat DOC/.cache/ops.last)" = "$build_key" ]; then
    echo "EASY-AI is up to date."
    exit 0
fi

if [ ! -x .venv/bin/python ]; then
    python3 -m venv .venv
fi
.venv/bin/python -m pip install --disable-pip-version-check --no-input -q -r DOC/requirements.txt

# Leave the public directory untouched until the new site passes its checks.
stage=$(mktemp -d "$PWD/DOC/.cache/ops.XXXXXXXX")
cleanup() {
    if [ -d "$stage/previous" ] && [ ! -e DOC/site ]; then
        mv -T "$stage/previous" DOC/site || return 1
    fi
    rm -rf -- "${stage:?}"
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM

.venv/bin/python -m mkdocs build --strict --config-file DOC/mkdocs.yml --site-dir "$stage/site"
if ! site_complete "$stage/site"; then
    echo "Build incomplete. Missing or empty $file." >&2
    exit 1
fi

if [ -e DOC/site ]; then
    mv -T DOC/site "$stage/previous"
fi
mv -T "$stage/site" DOC/site
printf '%s\n' "$build_key" > DOC/.cache/ops.last
echo "Published EASY-AI $revision to $PWD/DOC/site/"
