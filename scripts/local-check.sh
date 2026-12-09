#!/usr/bin/env bash
# Full local check of frontend + backend together:
#   type-check and build both apps, run API unit + e2e tests, re-seed the demo data, start the built API and web
#   app, wait until both answer, run the browser smoke test and the end-to-end user journey, then stop the servers.
# Needs PostgreSQL with the dev database (apps/api/.env) and the test database (see docs/TESTING.md), and Playwright.
# Usage: bash scripts/local-check.sh [--skip-e2e]
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$(pwd)
API_PORT=${API_PORT:-4000}; WEB_PORT=${WEB_PORT:-3000}
export API_URL="http://localhost:$API_PORT/api" WEB_URL="http://localhost:$WEB_PORT"
export NEXT_PUBLIC_API_URL="$API_URL"   # baked into the web build
step() { printf "\n== %s\n" "$*"; }
pids=()
# Each server runs in its own process group (setsid) so the whole tree, including next-server, is stopped.
# (macOS has no setsid: there the servers are stopped by port instead.)
SETSID=$(command -v setsid || true)
cleanup() {
  for p in "${pids[@]:-}"; do [[ -n "$p" ]] && { kill -- "-$p" 2>/dev/null || kill "$p" 2>/dev/null || true; }; done
  if [[ -z "$SETSID" ]] && command -v lsof >/dev/null; then lsof -ti "tcp:$API_PORT" -ti "tcp:$WEB_PORT" -sTCP:LISTEN | xargs kill 2>/dev/null || true; fi
}
trap cleanup EXIT

for port in "$API_PORT" "$WEB_PORT"; do
  if (exec 3<>"/dev/tcp/127.0.0.1/$port") 2>/dev/null; then echo "Port $port is in use; stop the server on it first."; exit 1; fi
done

step "Database migrations";  (cd apps/api && npx prisma migrate deploy)
step "Type-check";            (cd apps/api && npx tsc --noEmit -p tsconfig.json) && (cd apps/web && npx tsc --noEmit)
step "API unit tests";        npm test -w apps/api
if [[ "${1:-}" != "--skip-e2e" ]]; then step "API e2e tests"; npm run test:e2e -w apps/api; fi
step "Seed demo data";        npm run db:seed
step "Build";                 npm run build

step "Start API and web"
(cd apps/api && PORT=$API_PORT WEB_ORIGIN="$WEB_URL" exec $SETSID node dist/main > "$ROOT/.local-api.log" 2>&1) & pids+=($!)
(cd apps/web && exec $SETSID npx next start -p "$WEB_PORT" > "$ROOT/.local-web.log" 2>&1) & pids+=($!)
for url in "$API_URL/health" "$WEB_URL"; do
  for i in $(seq 1 60); do curl -sf -o /dev/null "$url" && break; sleep 1; [[ $i == 60 ]] && { echo "$url did not answer; see .local-*.log"; exit 1; }; done
  echo "up: $url"
done

step "Browser smoke test";    node scripts/browser/smoke.js
step "Browser user journey";  node scripts/browser/journey.js
step "All local checks passed"
