#!/usr/bin/env bash
# Pinterest API demo — runs against the SANDBOX (trial apps can't post to production).
# Usage: bash scripts/pinterest-demo.sh
set -e
cd "$(dirname "$0")/.."
TOKEN=$(grep '^PINTEREST_SANDBOX_TOKEN=' .env.local | cut -d= -f2-)
BASE=https://api-sandbox.pinterest.com/v5

echo "=== 1) Authenticate: GET /v5/user_account (whoami) ==="
curl -s "$BASE/user_account" -H "Authorization: Bearer $TOKEN"
echo; echo
echo "=== 2) Read feature: GET /v5/boards (list my boards) ==="
curl -s "$BASE/boards?page_size=10" -H "Authorization: Bearer $TOKEN"
echo; echo
echo "=== 3) Write feature: POST /v5/pins (create a Pin) ==="
curl -s -X POST "$BASE/pins" -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" --data @scripts/demo-pin.json
echo
