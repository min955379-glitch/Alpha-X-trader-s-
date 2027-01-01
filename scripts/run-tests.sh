#!/usr/bin/env bash
# Run all syntax, browser/signal-freshness and owner/Binance security tests.
set -euo pipefail
cd "$(dirname "$0")/.."
for f in assets/*.js api/*.js tests/*.js; do node --check "$f"; done
node -e 'JSON.parse(require("fs").readFileSync("vercel.json"))'
bash -n scripts/backup-supabase.sh
if ! node -e 'require("jsdom")' >/dev/null 2>&1; then
  npm install --no-save --no-audit --no-fund jsdom
fi
node tests/browser.test.js
node tests/auth.test.js
echo "ALL_TESTS_PASSED"
