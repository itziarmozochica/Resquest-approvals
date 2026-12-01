#!/usr/bin/env bash
# Publishes dist/static-site (see build-static-site.sh) to the `pages-build` branch of `origin`, which the
# GitHub Pages workflow serves at /prototype/.
# The branch holds only the built site, no source, and is replaced on every run (force push), so build artifacts
# never pile up in the history of `main`.
set -euo pipefail

cd "$(dirname "$0")/.."
"$(pwd)/scripts/build-static-site.sh"

REMOTE="$(git remote get-url origin)"
SHA="$(git rev-parse --short HEAD)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

cp -R dist/static-site/. "$TMP/"
cd "$TMP"
git init -q -b pages-build
git add -A
git commit -q -m "Static build of the prototype and its handoff docs (source ${SHA})"
git push -f "$REMOTE" pages-build
echo "Pushed branch pages-build (source ${SHA})."
