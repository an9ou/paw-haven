#!/usr/bin/env bash
# Builds the password-gated test copy and deploys it to https://test.doodledoggo.app: the Worker "doodle-doggo-test" (owner, 18 Nov 2026).
# It replaces the GitHub Pages test copy (an9ou.github.io/paw-haven), which stops working once the repo is private.
#   BUILD_ONLY=1 bash tools/cf_test_deploy.sh [git ref]   build _site_test/ and _cftest/ only; no network at all
#   DRY_RUN=1    bash tools/cf_test_deploy.sh [git ref]   build, then print every Cloudflare request and send none
#   bash tools/cf_test_deploy.sh [git ref]                build, check TEST_PASSWORD, upload the Worker, attach test.doodledoggo.app, check
# [git ref]: build the game from that ref (a temporary git worktree) instead of this checkout; the deploy tools (tools/pages.js, tools/cf_test.js,
# tools/test_gate.mjs) always come from this checkout.
# What the copy is: the GitHub Pages build (dev button kept, Friends / Cantonese / Missions v2 / What's new test flags on) built with
# node tools/pages.js --test: no in-page password screen (this Worker has the real gate, tools/test_gate.mjs) and payments off (window.__ddNoPay;
# the API also refuses /shop/checkout from https://test.doodledoggo.app).
# The password is the Worker secret TEST_PASSWORD. It is never in the repo or in this script, and this script never sets it: the owner sets it in
# the dashboard (below). Without it this script refuses to deploy. On the very first run the Worker does not exist yet, so the script uploads a
# placeholder that only answers 503 (no domain), and asks the owner to add the secret to it; then run this again.
# Needs Workers Scripts: Edit and Zone > Workers Routes: Edit on doodledoggo.app. In a Claude cloud session the proxy adds the API token; anywhere
# else export CLOUDFLARE_API_TOKEN. CLOUDFLARE_ACCOUNT_ID is optional (else the first account from GET /accounts).
# The merch sandbox run (opt-in, SANDBOX.md part F): MERCH_PAGE=<a checkout of merch/shop> adds the "My dog" page at /merch/ (tools/cf_test.js
# --merch), and MERCH_TEST_CFG=<file> the merch test Worker's token file at /merch/test_cfg.json (--merch-cfg; only with MERCH_PAGE). Relative
# paths are from the repo root. With neither set the test copy is exactly the game, as before.
# Open and close (owner, 13 Dec 2026). An open copy is the owner's explicit choice, each time; it is never the default:
#   OPEN=1 bash tools/cf_test_deploy.sh [git ref]   the OPEN copy: no password, anyone with the address can play it. Built with tools/pages.js --test
#                     --open (the itch.io strip: no dev button or panel, no test flags; payments off and noindex kept) and tools/cf_test.js --open (the
#                     same files and headers, no password page, no TEST_PASSWORD needed). Same upload, workers.dev off, same domain; the end check
#                     wants 200 without a cookie. It stays open until CLOSE=1 or a normal (gated) deploy. Never with MERCH_PAGE / MERCH_TEST_CFG.
#   CLOSE=1 bash tools/cf_test_deploy.sh            take the copy down: uploads the 503 placeholder below (the secrets are kept), so the address
#                     answers "not set up yet" again. No build, no git ref.
# BUILD_ONLY=1 and DRY_RUN=1 work with both.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$(pwd)
HOST=test.doodledoggo.app; SCRIPT=doodle-doggo-test; ZONE=doodledoggo.app; DATE=2026-08-01
CF=https://api.cloudflare.com/client/v4
DRY=${DRY_RUN:-0}; BUILD_ONLY=${BUILD_ONLY:-0}; REF=${1:-}; OPEN=${OPEN:-0}; CLOSE=${CLOSE:-0}
AUTH=(); if [ -n "${CLOUDFLARE_API_TOKEN:-}" ] && [ "$CLOUDFLARE_API_TOKEN" != "proxy-injected" ]; then AUTH=(-H "Authorization: Bearer $CLOUDFLARE_API_TOKEN"); fi
py() { python3 -c "$@"; }
ok() { py "import json,sys; d=json.load(sys.stdin); sys.exit(0 if d.get('success') else (print(d.get('errors'), file=sys.stderr) or 1))"; }
cf() { # METHOD PATH [json body]: one JSON call; DRY_RUN=1 prints it and answers an empty success
  local m=$1 p=$2 b=${3:-}
  if [ "$DRY" = "1" ]; then echo "DRY_RUN: $m $CF$p${b:+  $b}" >&2; echo '{"success":true,"result":[]}'; return 0; fi
  if [ -n "$b" ]; then curl -sS -X "$m" "$CF$p" "${AUTH[@]}" -H 'Content-Type: application/json' --data-binary "$b"
  else curl -sS -X "$m" "$CF$p" "${AUTH[@]}"; fi
}
GIT=git; command -v git >/dev/null 2>&1 || GIT="/Applications/GitHub Desktop.app/Contents/Resources/app/git/bin/git"
# the placeholder (first run, and CLOSE=1): 503 everywhere, noindex, never cached
PLACEHOLDER_JS="export default { fetch() { return new Response('The test copy is not set up yet.', { status: 503, headers: { 'x-robots-tag': 'noindex, nofollow', 'cache-control': 'private, no-store' } }); } };"
put_placeholder() { # upload PLACEHOLDER_JS as the Worker (keep_bindings keeps the secrets), workers.dev off
  local ph; ph=$(mktemp -d); printf '%s\n' "$PLACEHOLDER_JS" > "$ph/worker.js"
  if [ "$DRY" = "1" ]; then echo "DRY_RUN: PUT $API/workers/scripts/$SCRIPT  multipart: metadata (keep_bindings secret_text) + worker.js (the 503 placeholder)" >&2
  else curl -sS --fail-with-body -X PUT "$API/workers/scripts/$SCRIPT" "${AUTH[@]}" \
      -F "metadata={\"main_module\":\"worker.js\",\"compatibility_date\":\"$DATE\",\"keep_bindings\":[\"secret_text\"]};type=application/json" \
      -F "worker.js=@$ph/worker.js;type=application/javascript+module" | ok; fi
  rm -rf "$ph"
  cf POST "/accounts/$ACC/workers/scripts/$SCRIPT/subdomain" '{"enabled":false,"previews_enabled":false}' | ok
}
SECRET_HELP="  The owner sets it once, in the Cloudflare dashboard (never in chat or in the repo):
    Workers & Pages > $SCRIPT > Settings > Variables and Secrets > Add > Type: Secret, Name: TEST_PASSWORD, Value: the password > Deploy.
  (Optional: a second secret TEST_COOKIE_KEY, any long random text, signs the 30-day login cookie; without it the key comes from the password,
  so a new password logs everyone out.) Then run: bash tools/cf_test_deploy.sh"

# 0. the modes: OPEN and CLOSE are separate choices; the merch sandbox is only ever behind the password
if [ "$OPEN" = "1" ] && [ "$CLOSE" = "1" ]; then echo "cf_test_deploy: refused. OPEN=1 and CLOSE=1 together: choose one." >&2; exit 2; fi
if [ "$OPEN" = "1" ] && { [ -n "${MERCH_PAGE:-}" ] || [ -n "${MERCH_TEST_CFG:-}" ]; }; then
  echo "cf_test_deploy: refused. The merch sandbox (MERCH_PAGE, MERCH_TEST_CFG) never goes on an open copy: deploy it with the password gate." >&2; exit 2; fi
if [ "$CLOSE" = "1" ] && { [ -n "$REF" ] || [ -n "${MERCH_PAGE:-}" ] || [ -n "${MERCH_TEST_CFG:-}" ]; }; then
  echo "cf_test_deploy: refused. CLOSE=1 builds nothing: give it no git ref and no MERCH_PAGE / MERCH_TEST_CFG." >&2; exit 2; fi
OPENF=(); [ "$OPEN" = "1" ] && OPENF=(--open)
if [ "$CLOSE" = "1" ] && [ "$BUILD_ONLY" = "1" ]; then echo "BUILD_ONLY: CLOSE=1 builds nothing (it uploads the 503 placeholder); nothing sent"; exit 0; fi

# 1. build: the test copy (tools/pages.js --test, with OPEN=1 --test --open) into _site_test/, then the Worker into _cftest/ (with OPEN=1 --open)
SRC=$ROOT; TMP=
if [ "$CLOSE" = "1" ]; then :
elif [ -n "$REF" ]; then
  TMP=$(mktemp -d "${TMPDIR:-/tmp}/dd-test-build.XXXXXX"); trap '[ -n "$TMP" ] && "$GIT" -C "$ROOT" worktree remove --force "$TMP" >/dev/null 2>&1; rm -rf "$TMP"' EXIT
  "$GIT" -C "$ROOT" worktree add --detach "$TMP" "$REF" >/dev/null
  cp tools/pages.js "$TMP/tools/pages.js" # this checkout's build wrapper (it knows --test)
  SRC=$TMP; echo "building the test copy from $REF ($("$GIT" -C "$TMP" rev-parse --short HEAD))"
fi
if [ "$CLOSE" != "1" ]; then
node "$SRC/tools/pages.js" --build --test ${OPENF[@]+"${OPENF[@]}"} --out "$ROOT/_site_test"
MERCH=(); [ -n "${MERCH_PAGE:-}" ] && MERCH+=(--merch "$MERCH_PAGE"); [ -n "${MERCH_TEST_CFG:-}" ] && MERCH+=(--merch-cfg "$MERCH_TEST_CFG")
node tools/cf_test.js --from "$ROOT/_site_test" --out "$ROOT/_cftest" ${OPENF[@]+"${OPENF[@]}"} ${MERCH[@]+"${MERCH[@]}"}
[ "$BUILD_ONLY" = "1" ] && { echo "BUILD_ONLY: _site_test/ and _cftest/ are ready$([ "$OPEN" = "1" ] && echo " (the OPEN copy: no password)"); nothing sent"; exit 0; }
fi

# 2. account and zone
if [ "$DRY" = "1" ]; then ACC=${CLOUDFLARE_ACCOUNT_ID:-'<account_id>'}; cf GET /accounts >/dev/null; cf GET "/zones?name=$ZONE" >/dev/null; ZID='<zone_id>'
else
  ACC=${CLOUDFLARE_ACCOUNT_ID:-$(cf GET /accounts | py "import json,sys; r=json.load(sys.stdin).get('result') or []; print(r[0]['id'] if r else '')")}
  [ -n "$ACC" ] || { echo "cf_test_deploy: no Cloudflare account visible to this token" >&2; exit 1; }
  ZID=$(cf GET "/zones?name=$ZONE" | py "import json,sys; r=json.load(sys.stdin).get('result') or []; print(r[0]['id'] if r else '')")
  [ -n "$ZID" ] || { echo "cf_test_deploy: zone $ZONE not found" >&2; exit 1; }
fi
API="$CF/accounts/$ACC"

# CLOSE=1: the placeholder replaces the game (the Custom Domain stays, so the address answers 503 "not set up yet"), then the check
if [ "$CLOSE" = "1" ]; then
  put_placeholder
  [ "$DRY" = "1" ] && { echo "DRY_RUN: then the check on https://$HOST (503 without a cookie, noindex, nothing cached)"; exit 0; }
  echo "uploaded the 503 placeholder as $SCRIPT"; sleep 5; fail=0
  H=$(curl -sS --max-time 20 -D - -o /dev/null "https://$HOST/" | tr -d '\r')
  [ "$(echo "$H" | head -1 | awk '{print $2}')" = 503 ] && echo "ok   https://$HOST/ answers 503" || { echo "FAIL https://$HOST/ does not answer 503 yet"; fail=1; }
  [ "$(echo "$H" | sed -n 's/^x-robots-tag: //Ip')" = "noindex, nofollow" ] && echo "ok   X-Robots-Tag noindex" || { echo "FAIL X-Robots-Tag"; fail=1; }
  [ $fail = 0 ] && echo "TEST COPY CLOSED: https://$HOST answers 503 (not set up yet). Deploy again (with the gate, or OPEN=1) to bring it back." || { echo "TEST COPY CLOSE CHECK FAILED"; exit 1; }
  exit 0
fi

# 3. TEST_PASSWORD must be on the Worker (names only: the API never shows a secret's value). Not for the open copy, which needs no password.
if [ "$OPEN" = "1" ]; then HAVE=open; echo "OPEN=1: no TEST_PASSWORD check (the open copy has no password)" >&2
elif [ "$DRY" = "1" ]; then cf GET "/accounts/$ACC/workers/scripts/$SCRIPT/secrets" >/dev/null; HAVE=yes; echo "DRY_RUN: (a real run stops here unless TEST_PASSWORD is in that list)" >&2
else
  SEC=$(curl -sS "$API/workers/scripts/$SCRIPT/secrets" "${AUTH[@]}")
  HAVE=$(echo "$SEC" | py "import json,sys
d=json.load(sys.stdin)
if not d.get('success'): print('missing' if any(e.get('code') in (10007,) or 'not found' in str(e.get('message','')).lower() for e in d.get('errors') or []) else 'error:' + json.dumps(d.get('errors')))
else: print('yes' if any(s.get('name')=='TEST_PASSWORD' for s in d.get('result') or []) else 'no')")
fi
case "$HAVE" in
  open) ;;
  yes) [ "$DRY" = "1" ] || echo "TEST_PASSWORD is set on $SCRIPT" ;;
  missing)
    # first run: a placeholder Worker that answers 503 everywhere (no domain, no workers.dev), so the owner has somewhere to add the secret
    put_placeholder
    echo "cf_test_deploy: made the empty Worker $SCRIPT (it answers 503 and has no domain yet). Refused to deploy the game: TEST_PASSWORD is not set." >&2
    echo "$SECRET_HELP" >&2; exit 2 ;;
  no) echo "cf_test_deploy: refused. The Worker $SCRIPT has no TEST_PASSWORD secret." >&2; echo "$SECRET_HELP" >&2; exit 2 ;;
  *) echo "cf_test_deploy: could not list the secrets of $SCRIPT: $HAVE" >&2; exit 1 ;;
esac

# 4. upload the Worker (keep_bindings keeps TEST_PASSWORD and TEST_COOKIE_KEY), workers.dev off: only test.doodledoggo.app answers
OPEN_LINE="THE TEST COPY IS OPEN: anyone with the address https://$HOST can play it (no password) until it is closed (CLOSE=1 bash tools/cf_test_deploy.sh) or redeployed with the gate."
FORM=(-F "metadata={\"main_module\":\"worker.js\",\"compatibility_date\":\"$DATE\",\"keep_bindings\":[\"secret_text\"]};type=application/json"
      -F "worker.js=@_cftest/worker.js;type=application/javascript+module")
while read -r name type; do [ -n "$name" ] && FORM+=(-F "$name=@_cftest/$name;filename=$name;type=$type"); done < _cftest/parts.txt
if [ "$DRY" = "1" ]; then echo "DRY_RUN: PUT $API/workers/scripts/$SCRIPT  multipart: metadata (keep_bindings secret_text) + worker.js + $(grep -c . _cftest/parts.txt) modules from _cftest/parts.txt" >&2
else curl -sS --fail-with-body -X PUT "$API/workers/scripts/$SCRIPT" "${AUTH[@]}" "${FORM[@]}" | ok; echo "uploaded Worker $SCRIPT"; fi
cf POST "/accounts/$ACC/workers/scripts/$SCRIPT/subdomain" '{"enabled":false,"previews_enabled":false}' | ok

# 5. the Custom Domain (idempotent)
CUR=$(cf GET "/accounts/$ACC/workers/domains?hostname=$HOST" | py "import json,sys; r=[d for d in (json.load(sys.stdin).get('result') or []) if d.get('hostname')=='$HOST']; print(r[0].get('service','') if r else '')")
if [ "$CUR" = "$SCRIPT" ]; then echo "$HOST is already the Custom Domain of $SCRIPT"
else
  [ -n "$CUR" ] && { echo "cf_test_deploy: $HOST belongs to the Worker '$CUR'. Stop: change it by hand if that is really wanted." >&2; exit 1; }
  RECS=$(cf GET "/zones/$ZID/dns_records?name=$HOST" | py "import json,sys; print(' '.join(r['type'] for r in (json.load(sys.stdin).get('result') or [])))")
  [ -n "$RECS" ] && { echo "cf_test_deploy: $HOST already has DNS records ($RECS). Delete them in the dashboard (DNS > Records), then run this again." >&2; exit 1; }
  cf PUT "/accounts/$ACC/workers/domains" "{\"hostname\":\"$HOST\",\"service\":\"$SCRIPT\",\"zone_id\":\"$ZID\",\"environment\":\"production\"}" | ok
  [ "$DRY" = "1" ] || echo "attached $HOST -> $SCRIPT"
fi
if [ "$DRY" = "1" ] && [ "$OPEN" = "1" ]; then echo "DRY_RUN: then the checks on https://$HOST (the game 200 without a cookie + noindex, no password page, payments off, robots.txt, nothing cached publicly)"; echo "DRY_RUN (a real run would end with): $OPEN_LINE"; exit 0; fi
[ "$DRY" = "1" ] && { echo "DRY_RUN: then the checks on https://$HOST (gate 401 + noindex, robots.txt, a wrong password 401, nothing cached publicly)"; exit 0; }

# 6. check (the right password is never known here: the owner logs in once in a browser)
sleep 5; fail=0
chk() { if [ "$1" = "$2" ]; then echo "ok   $3"; else echo "FAIL $3 (got '$1', want '$2')"; fail=1; fi; }
if [ "$OPEN" = "1" ]; then # the open copy: the game itself without a cookie, the same headers, no password page
  B=$(mktemp); H=$(curl -sS --max-time 20 -D - -o "$B" "https://$HOST/" | tr -d '\r')
  chk "$(echo "$H" | head -1 | awk '{print $2}')" 200 "no cookie: the game (200)"
  chk "$(echo "$H" | sed -n 's/^x-robots-tag: //Ip')" "noindex, nofollow" "X-Robots-Tag noindex"
  chk "$(echo "$H" | sed -n 's/^cache-control: //Ip')" "private, no-store" "the page is never cached publicly"
  chk "$(grep -c 'action="/__gate"' "$B" || true)" 0 "no password page"
  chk "$(grep -c '<script>window.__ddNoPay=1' "$B" || true)" 1 "payments off"
  chk "$(grep -c 'id="itchNoDevJs"' "$B" || true)" 1 "no dev button (the itch.io strip)"
  rm -f "$B"
  chk "$(curl -sS --max-time 20 "https://$HOST/robots.txt" | tail -1)" "Disallow: /" "robots.txt disallows everything"
  chk "$(curl -sS --max-time 20 -o /dev/null -w '%{http_code}' "https://$HOST/index.html")" 200 "the game itself: 200 without a cookie"
  [ $fail = 0 ] && { echo "TEST COPY OK (OPEN): https://$HOST"; echo "$OPEN_LINE"; exit 0; } || { echo "TEST COPY CHECK FAILED"; echo "$OPEN_LINE"; exit 1; }
fi
H=$(curl -sS --max-time 20 -D - -o /dev/null "https://$HOST/" | tr -d '\r')
chk "$(echo "$H" | head -1 | awk '{print $2}')" 401 "no cookie: the gate page (401)"
chk "$(echo "$H" | sed -n 's/^x-robots-tag: //Ip')" "noindex, nofollow" "X-Robots-Tag noindex"
chk "$(echo "$H" | sed -n 's/^cache-control: //Ip')" "private, no-store" "the gate is never cached"
chk "$(curl -sS --max-time 20 -o /dev/null -w '%{http_code}' -X POST "https://$HOST/__gate" -H 'Content-Type: application/x-www-form-urlencoded' --data 'password=not-the-password-1&next=/')" 401 "a wrong password: 401"
chk "$(curl -sS --max-time 20 "https://$HOST/robots.txt" | tail -1)" "Disallow: /" "robots.txt disallows everything"
chk "$(curl -sS --max-time 20 -o /dev/null -w '%{http_code}' "https://$HOST/index.html")" 401 "the game itself needs the cookie"
[ $fail = 0 ] && echo "TEST COPY OK: https://$HOST (log in once in a browser with the owner's password)" || { echo "TEST COPY CHECK FAILED"; exit 1; }
