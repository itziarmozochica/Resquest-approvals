#!/usr/bin/env bash
# Publishes the prototype to GitHub Pages in one command: builds it, force-pushes the build to the `pages-build`
# branch (built site only, no history) and runs the Pages workflow on `main`, waiting for it.
# A push to `pages-build` does not trigger the workflow by itself: that branch has no workflow file.
#
# Prints one line on success. The full log goes to dist/publish.log, read it only when the run fails.
set -euo pipefail

cd "$(dirname "$0")/.."
LOG="$(pwd)/dist/publish.log"
mkdir -p dist
: > "$LOG"

fail() {
  echo "FAILED: $1. Last lines of $LOG:"
  tail -n 20 "$LOG"
  exit 1
}

"$(pwd)/scripts/build-static-site.sh" >> "$LOG" 2>&1 || fail "build"

REMOTE="$(git remote get-url origin)"
REPO="$(echo "$REMOTE" | sed -E 's#(git@github.com:|https://github.com/)##; s#\.git$##')"
SHA="$(git rev-parse --short HEAD)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

cp -R dist/static-site/. "$TMP/"
(
  cd "$TMP"
  git init -q -b pages-build
  git add -A
  git commit -q -m "Static build of the prototype and its handoff docs (source ${SHA})"
  git push -q -f --no-verify "$REMOTE" pages-build
) >> "$LOG" 2>&1 || fail "push to pages-build"

gh workflow run "Deploy GitHub Pages" --repo "$REPO" --ref main >> "$LOG" 2>&1 || fail "workflow dispatch"
sleep 8
RUN="$(gh run list --repo "$REPO" --workflow "Deploy GitHub Pages" --limit 1 --json databaseId -q '.[0].databaseId')"
gh run watch "$RUN" --repo "$REPO" --exit-status >> "$LOG" 2>&1 || fail "Pages deploy (run $RUN)"

echo "Published ${SHA}: https://itziarmozochica.github.io/Resquest-approvals/prototype/"
