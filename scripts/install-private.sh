#!/usr/bin/env bash
# Local dev: packs video-core and style-neon-arcade from sibling checkouts (../video-core, ../style-neon-arcade) and
# installs them without touching package-lock.json. CI does the same with video-actions/private-package at the refs
# in versions.json. Run after every `npm ci`.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
out="$(mktemp -d)"
for r in video-core style-neon-arcade; do
  dir="$root/../$r"
  [ -f "$dir/package.json" ] || { echo "$r not found at $dir" >&2; exit 1; }
  (cd "$dir" && { [ -d node_modules ] || npm ci --no-audit --no-fund --silent; } && { [ "$r" = video-core ] || VIDEO_CORE_DIR="$root/../video-core" npm run core >/dev/null; } && npm run build >/dev/null && npm pack --silent --pack-destination "$out" >/dev/null)
done
cd "$root" && npm install --no-save --no-audit --no-fund --silent "$out"/*.tgz
npx video-core-assets public >/dev/null
echo "installed: $(ls "$out" | tr '\n' ' ')"
