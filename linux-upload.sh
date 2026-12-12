#!/bin/sh
set -eu

cd "$(dirname "$0")"

if ! command -v git >/dev/null 2>&1; then
    echo "Error: Git is not installed or is not available in PATH." >&2
    exit 1
fi

if [ ! -e .git ]; then
    echo "Error: this script must be in the repository root." >&2
    exit 1
fi

if ! git symbolic-ref --quiet HEAD >/dev/null 2>&1; then
    echo "Error: cannot push without a checked-out branch." >&2
    exit 1
fi

remote_url="https://github.com/Shuaiwen-Cui/EASY-AI.git"
if git remote get-url origin >/dev/null 2>&1; then
    git remote set-url origin "$remote_url"
    git remote set-url --push origin "$remote_url"
else
    git remote add origin "$remote_url"
fi

git add -A
if git diff --cached --quiet; then
    echo "No new changes to commit."
else
    status=$?
    [ "$status" -eq 1 ] || exit "$status"
    git commit -m "${*:-Upload repository}"
fi

git push --set-upstream origin HEAD
echo "Upload completed successfully."
