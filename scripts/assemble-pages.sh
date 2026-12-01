#!/usr/bin/env bash
# Assembles the GitHub Pages site into <out>:
#
#   /Resquest-approvals/                          redirects to the handoff docs
#   /Resquest-approvals/projects/ra-handoff-doc/  the handoff docs (from main)
#   /Resquest-approvals/prototype/                the built prototype (from the vercel-static branch)
#
# Usage: scripts/assemble-pages.sh <built-prototype-dir> <out-dir>
# The prototype is built for "/" (Vercel), so here its base href, its absolute /assets/ paths and its
# deep links are rewritten for the sub-path, and its service worker is dropped (its cache lists are absolute).
set -euo pipefail

PROTO_SRC="${1:?built prototype dir}"
OUT="${2:?output dir}"
SITE_PATH="/Resquest-approvals"
PREFIX="$SITE_PATH/prototype"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

rm -rf "$OUT"
mkdir -p "$OUT/projects" "$OUT/prototype"

cp "$ROOT/index.html" "$OUT/index.html"
rsync -a --exclude README.md --exclude vercel.json --exclude .gitignore --exclude .DS_Store \
  "$ROOT/projects/ra-handoff-doc/" "$OUT/projects/ra-handoff-doc/"

rsync -a --exclude .git --exclude handoff --exclude vercel.json --exclude ngsw.json --exclude ngsw-worker.js \
  "$PROTO_SRC/" "$OUT/prototype/"

# Base href and absolute asset paths
sed -i.bak "s#<base href=\"/\">#<base href=\"$PREFIX/\">#" "$OUT/prototype/index.html"
find "$OUT/prototype" -maxdepth 1 -name '*.js' -print0 |
  xargs -0 perl -pi -e "s{([\"'\`])/assets/}{\$1$PREFIX/assets/}g"

# Deep links: Pages answers an unknown path with the root 404.html, which sends the visitor to the
# prototype with the path in ?__p=; the prototype restores it before Angular starts.
perl -0 -pi -e "s{(<base href=\"[^\"]*\">)}{\$1\n    <script>(function(){var m=/[?&]__p=([^&]*)/.exec(location.search);if(m){history.replaceState(null,'','$PREFIX/'+decodeURIComponent(m[1]));}})();</script>}" "$OUT/prototype/index.html"
cat > "$OUT/404.html" <<HTML
<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><title>Redirecting…</title>
<script>
(function () {
  var prefix = '$PREFIX/';
  if (location.pathname.indexOf(prefix) === 0) {
    location.replace(prefix + '?__p=' + encodeURIComponent(location.pathname.slice(prefix.length) + location.search + location.hash));
  } else {
    location.replace('$SITE_PATH/');
  }
})();
</script></head><body>Page not found. <a href="$SITE_PATH/">Go to the handoff docs</a>.</body></html>
HTML
rm -f "$OUT/prototype/index.html.bak"
echo "Site ready in $OUT ($(du -sh "$OUT" | cut -f1))"
