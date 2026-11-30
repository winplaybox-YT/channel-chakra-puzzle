#!/usr/bin/env bash
# Renders the golden frames (posts 1/7/15/30, rendered by the live Winplaybox/Remotion engine) with this repo's
# props and fails if any frame's SSIM is below 0.98. Needs the private packages (npm run private, or CI).
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
out="$root/output/golden"; mkdir -p "$out"
npx remotion bundle src/index.tsx --out-dir "$out/bundle" --log=error >/dev/null
fail=0
for g in tests/golden/frames/*.png; do
  name="$(basename "$g" .png)"; n="${name%%-*}"; n="${n#day}"; frame="${name##*-f}"
  npx tsx -e "process.stdout.write(JSON.stringify(require('./src/channel').resolve($n)))" > "$out/props-$n.json"
  npx remotion still "$out/bundle" ChakraPuzzle "$out/$name.png" --props="$out/props-$n.json" --frame="$frame" --log=error
  ssim="$(ffmpeg -i "$out/$name.png" -i "$g" -lavfi ssim -f null - 2>&1 | sed -n 's/.*All:\([0-9.]*\).*/\1/p' | tail -1)"
  if awk -v s="$ssim" 'BEGIN { exit !(s >= 0.98) }'; then echo "✓ $name SSIM $ssim"; else echo "✗ $name SSIM $ssim (< 0.98)"; fail=1; fi
done
exit "$fail"
