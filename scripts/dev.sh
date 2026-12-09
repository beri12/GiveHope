#!/usr/bin/env bash
# Starts the API (http://localhost:4000/api) and the web app (http://localhost:3000) together for local work.
# Ctrl-C stops both. Needs PostgreSQL running and apps/api/.env (see README "Quick start").
set -euo pipefail
cd "$(dirname "$0")/.."
trap 'kill 0' EXIT INT TERM
npm run start:dev -w apps/api 2>&1 | sed -u 's/^/[api] /' &
npm run dev -w apps/web 2>&1 | sed -u 's/^/[web] /' &
wait
