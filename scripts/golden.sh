#!/usr/bin/env bash
# Renders the golden frames (Chakra Puzzle posts 1/7/15/30 = day<n>-*, marathon episodes 1/15 = marathon<n>-*) with this repo's props and fails if any frame's SSIM against the live
# Winplaybox/Remotion engine is below 0.98. Needs the private packages (npm run private, or CI).
# References: tests/golden/frames/ (rendered by the live engine on a dev box). With GOLDEN_LIVE=1 (default on CI) the
# live engine at versions.json "remotion-live" renders them again on this machine, so Chrome/font differences between
# machines don't count as parity failures. LIVE_REPO_DIR reuses an existing Remotion checkout at that SHA.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
out="$root/output/golden"; mkdir -p "$out"
npx remotion bundle src/index.tsx --out-dir "$out/bundle" --log=error >/dev/null
ref="tests/golden/frames"
if [ "${GOLDEN_LIVE:-${CI:-}}" = "1" ] || [ "${GOLDEN_LIVE:-${CI:-}}" = "true" ]; then
  sha="$(jq -r '.["remotion-live"]' versions.json)"
  live="${LIVE_REPO_DIR:-$out/remotion-live}"
  if [ -z "${LIVE_REPO_DIR:-}" ]; then
    rm -rf "$live" && git init -q "$live"
    git -C "$live" fetch -q --depth 1 https://github.com/Winplaybox/Remotion.git "$sha" && git -C "$live" checkout -q FETCH_HEAD
    (cd "$live" && npm ci --no-audit --no-fund --silent)
  fi
  [ "$(git -C "$live" rev-parse HEAD)" = "$sha" ] || { echo "live repo is not at $sha"; exit 1; }
  (cd "$live" && npx remotion bundle apps/studio/src/remotion/index.ts --out-dir "$out/live-bundle" --log=error >/dev/null)
  ref="$out/live"; mkdir -p "$ref"
  echo "references: Winplaybox/Remotion@${sha:0:7}, rendered on this machine"
fi
fail=0
for g in tests/golden/frames/*.png; do
  name="$(basename "$g" .png)"; post="${name%%-*}"; frame="${name##*-f}"
  case "$post" in
    marathon*) n="${post#marathon}"; module=marathon; composition=ChakraMarathon ;;
    *) n="${post#day}"; module=channel; composition=ChakraPuzzle ;;
  esac
  props="$out/props-$post.json"
  npx tsx -e "process.stdout.write(JSON.stringify(require('./src/$module').resolve($n)))" > "$props"
  npx remotion still "$out/bundle" "$composition" "$out/$name.png" --props="$props" --frame="$frame" --log=error
  if [ "$ref" != "tests/golden/frames" ]; then
    (cd "$live" && npx remotion still "$out/live-bundle" "$composition" "$ref/$name.png" --props="$props" --frame="$frame" --log=error)
  fi
  g="$ref/$name.png"
  ssim="$(ffmpeg -i "$out/$name.png" -i "$g" -lavfi ssim -f null - 2>&1 | sed -n 's/.*All:\([0-9.]*\).*/\1/p' | tail -1)"
  if awk -v s="$ssim" 'BEGIN { exit !(s >= 0.98) }'; then echo "✓ $name SSIM $ssim"; else echo "✗ $name SSIM $ssim (< 0.98)"; fail=1; fi
done
exit "$fail"
