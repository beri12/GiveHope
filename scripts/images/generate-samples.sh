#!/usr/bin/env bash
# Generates the sample (AI-generated) photos listed in samples.txt with the free Pollinations image service.
# Usage: bash scripts/images/generate-samples.sh [--force]   (about 50 s per image on the free tier)
# Existing files are kept unless --force is given. Only the generic prompts in samples.txt are sent.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="$ROOT/apps/web/public/images"
STYLE="editorial documentary photograph, natural warm light, soft muted colours, no text, no watermark"
FORCE="${1:-}"
fail=0
while IFS='|' read -r path w h prompt; do
  [[ -z "$path" || "$path" == \#* ]] && continue
  dest="$OUT/$path"
  if [[ -s "$dest" && "$FORCE" != "--force" ]]; then continue; fi
  mkdir -p "$(dirname "$dest")"
  q=$(python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))' "$prompt, $STYLE")
  seed=$(printf '%s' "$path" | cksum | cut -d' ' -f1)
  ok=0
  for attempt in 1 2 3 4 5 6 7 8; do   # the free tier rate-limits (503); back off and retry
    if curl -sf --max-time 180 -o "$dest.tmp" "https://image.pollinations.ai/prompt/$q?width=$w&height=$h&nologo=true&seed=$((seed % 100000))" \
       && file "$dest.tmp" | grep -q 'image data'; then
      mv "$dest.tmp" "$dest"; python3 -I "$ROOT/scripts/images/trim.py" "$dest"; ok=1; echo "ok   $path"; sleep "${PAUSE:-47}"; break   # free tier: 1 image / 45 s per IP
    fi
    sleep "${PAUSE:-47}"
  done
  rm -f "$dest.tmp"
  if [[ $ok -eq 0 ]]; then echo "FAIL $path"; fail=1; fi
done < "$(dirname "$0")/samples.txt"
exit $fail
