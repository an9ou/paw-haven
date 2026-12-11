// Doodle Doggo cloud save API (v2.8.1 "Cloudflare login"). Worker "pawhaven-api" + D1 "pawhaven" (cloudflare/schema.sql).
// Contract: docs/CLOUDFLARE_LOGIN.md. The game's client is game/src/22b_cloud.js; tests: game/test_worker.js.
//
//   POST /guest                      -> { token, user }            a guest: no email, no password
//   POST /register {email,password,fresh?}  -> { token, user, upgraded }  a guest's session (and no fresh) becomes the account.
//                                    One email, one account: 409 email_exists for an email already here
//   POST /forgot   {email}           -> { ok, mail }   always the same answer (no account lookup leaks); emails a 6-digit code (v2.9.2)
//   POST /reset-code {email, code, password} -> { token, user }   the code sets the new password, logs out every other device and
//                                    logs this one in. 400 wrong_code { left } / too_many_tries (5 wrong: the code is dead) / expired
//   POST /reset    {token, password} -> 400 expired       v2.8.2 emailed links: none has worked since v2.9.2 (30 minutes each), so it only says so
//   Account safety (2 Dec 2026, V224.md 4.5): reset codes have daily and weekly limits per email, a login a daily one; an IPv6 address counts as its /64;
//   a request whose Origin is not one of the game's own is refused 403 (not the Stripe and Resend webhooks or the letters pages); a deleted account's
//   rows go with it (schema_triggers.sql users_data_gone); guests with no login left are removed by tidy()
//   POST /login    {email,password}  -> { token, user }
//   POST /migrate  -> 410 gone (v2.9.1: Supabase is switched off, nothing carries over any more)
//   POST /logout   GET /me   POST /password {current, password}   the current password is required; a bearer token alone changes nothing
//   POST /logout/all -> { ok }        every login of this account ends, this device's too (10 an hour). A login ends after SESSION_IDLE_DAYS unused
//   Every user in an answer carries the email masked (mailMask: "a…@gmail.com", the game's own clMask form), never the full address
//   GET  /save[?meta=1] -> { save: {data,rev,changed_at,device,updated_at} | null }
//   PUT  /save {data,rev,changed_at,device} -> { rev }   409 { error:'stale', rev, changed_at } if the cloud has a newer rev, or a higher rev whose changed_at is older
//   GET  /backups -> { backups: [{id,data,reason,created_at}] }   POST /backups {data,reason}  (the newest 5 are kept)
//   Dog Cards (v2.11, V211.md section 5.5). No free text anywhere: only integers and fixed tokens, checked by dcCardOf().
//   GET    /card                     -> { id, name, dogs, paws, at } | null      my card (at: last update, ms)
//   PUT    /card {name, dogs}        -> my card   email accounts only (403 no_account for guests), 400 bad_card, 20 an hour
//   DELETE /card                     -> { ok }    stop sharing: the card and its paws are deleted
//   GET    /cards/visit?n=2&not=ids  -> [{ id, name, dogs, paws }]   no session needed (120 an hour per IP); never the caller's own
//   POST   /paw {id}                 -> { paws, given }   one paw per card per Japan day per account (guests too), never your own, 100 an hour
//   Friends (v2.19, V219.md sections 1, 2 and 7). A bearer token (guest or email). No free text, and no user id, email or
//   exact time in any answer. seen is only today / week / older. Errors are { error: 'code' }.
//   GET  /friends                          -> { me, friends }     120/h   an official account (users.official, D1 only) gets its newest 50
//   POST /friends/me { name:[a,b] }        -> me                  20/h
//   POST /friends/code/new                 -> me                  5 per Japan day
//   POST /friends/add { code }             -> { ok }              10/h per user and 30/h per IP; misses count
//   POST /friends/remove { fid }           -> { ok }              30/h
//   POST /friends/block { fid }            -> { ok }              30/h
//   PUT  /friends/yard { yard }            -> { ok }              30/h
//   GET  /friends/yard?fid=                -> { yard }            120/h   friends only, otherwise not_found
//   POST /friends/send { fid, kind, data } -> { ok }              60/h    limit when today's send is used
//   GET  /friends/inbox                    -> { events }          120/h   at most 30: pets and notes first, then gifts and walks, oldest first in each
//   POST /friends/inbox/claim { ids }      -> { ok }              120/h
//   POST /friends/leave                    -> { ok }              30/h    V219.md gives leave no limit; same as remove and block
//   v2.33 "Helping paws" (V233.md 1 and 2): helps on a yard visit and sleepovers, in their own table friend_acts. Shut until HP_FROM (below; the
//     same text as HP_FROM in game/src/60_helps.js: 2026-11-26, '' = no launch date; env.HP_FROM: ms, an ISO time, '0' open, 'off' shut). Shut, every route
//     answers exactly as the v2.32 Worker: no hp, the new kinds and note 12 are 400 bad, a snapshot with hp is 400 bad, ?hp=1 is ignored, acts in a
//     claim is 400 bad. Open:
//   GET  /friends                          -> { me, friends, hp: 1 }   each row's sent adds bowl, water, wish, sleep (today, from friend_acts)
//   POST /friends/send { fid, kind, data } kind also bowl | water (data {} or none), wish ({ w: 0 | 1 } or { w: 2, a }: w in HP_WISH_DO, a snack
//     always names its treat, a an FR_GIFTS index), sleep ({ dog }: a Dog Card dog). note takes i 0..12 (12: "Thank you for helping!"). A help once per (from, to, kind, Japan
//     day), a sleep once per (from, Japan day) to anyone: 400 limit. To an official account the row is born claimed (the limits hold, nothing is delivered)
//   PUT  /friends/yard { yard }            yard may carry hp: { d: 'YYYY-MM-DD', g: 0..6, w?: 0..12, a?: an FR_GIFTS index, only with w 2 }
//   GET  /friends/inbox?hp=1               -> { events, acts, hp: 1 }   acts: my unclaimed friend_acts, helps before sleeps, oldest first, at most
//     30, each { id, from: { fid, name }, kind, data, day }. Without ?hp=1: events without notes i >= 12 (an older game knows 12 notes)
//   POST /friends/inbox/claim { ids, acts? }  acts: at most 30 act ids, claimed where they are mine
//   remove / block delete the unclaimed acts between the two (both ways); leave deletes my acts, sent and received; frTidy and the 30-day delete cover them
//   Kind shop (v2.24, V224.md 4; Stripe Managed Payments, Stripe is the merchant of record). Every /shop/* route answers 503
//   { error: 'shop_closed' } while STRIPE_KEY is unset (the webhook also needs STRIPE_WEBHOOK_SECRET). Prices come from SHOP_ITEMS
//   below and the SHOP_PRICES secret (JSON), never from the game. Setup: docs/design/kind-shop-stripe-setup.md.
//   GET  /shop/catalog                     -> { items: [{ id, usd, once, on }] }   no session; usd in US cents, on: a Stripe price is set
//   POST /shop/checkout { item }           -> { url }      email accounts only (403 no_account), never from the test copy (503 shop_closed), 20/h, 409 paused (refund protection, below; every item),
//     409 owned (a one-time item owned),
//     409 refunded (the Supporter Pack bought and fully refunded: never for sale again; any other one-time item can be bought again), 409 pending (the Comfort Kit / a tool Checkout that
//     covers it was paid and its webhook has not landed), 503 busy. A second tap while Checkout is open returns that same url; an open
//     Comfort Kit Checkout is expired at Stripe before a tool Checkout opens (and the other way round).
//   POST /shop/webhook  (Stripe; raw body + Stripe-Signature) -> { received: true }   400 bad_signature / stale (signed more than 5 minutes
//     ago or ahead; Stripe signs each retry afresh). shop_events dedupes event.id (security pass, 17 Nov 2026; V224.md 4.5).
//     A paid session is granted only after the Worker re-reads it from Stripe (GET /checkout/sessions/:id?expand[]=line_items): one line,
//     quantity 1, a Price id known for metadata.item in SHOP_PRICES (the current one or one of its "prev" ids), amount_total above 0.
//     502 stripe_error (and no shop_events row) when that read fails, so Stripe retries. A paid session Stripe returned that fails the check
//     is never granted and never dropped quietly: a shop_review row and a console.error, and its hold is released (the owner settles it by hand).
//     Also checkout.session.expired and checkout.session.async_payment_failed, which drop that session's hold, and charge.dispute.created
//     (purchases.disputed_at, matched on payment_intent like charge.refunded; the items stay).
//   Refund protection (owner, 14 Nov 2026; V224.md 4.4): an account with 2 full refunds or 1 bank dispute in purchases is paused (409 paused
//     at checkout, coin packs too; coins buys in the game are untouched). shop_flags (set by hand with tools/shop_flag.sh): 'block' on
//     u:<user id> or e:<lowercased email> pauses that account or every account with that email; 'allow' on either lifts the auto pause.
//     When a paused account is deleted, the D1 trigger users_shop_keep keeps only 'h:<SHA-256 of "dd-shop-v1:" + email>' as a block, so a
//     new account with that email is paused too until an 'allow' (user, email or hash) lifts it.
//   GET  /shop/owned                       -> { purchases: [{ id, item, at, refunded, coins }] }   120/h
//     coins: Paw Coins that row grants (the client takes them back when the row is refunded). A coin pack from before v2.24.2 is its old
//     size. The Supporter 2,000 sits on one row: the oldest not refunded, else the oldest.
//   A Founding Friend (a supporter purchase, not refunded) gets ff: 1 on its Dog Card and friend yard, set here from purchases.
//   Gift codes (v2.25.5, PROMO.md). Codes are made with tools/promo.sh (D1). Signed-in email accounts only (401 no_session without a live login, 403 login for a guest).
//   POST /promo/redeem { code }            -> { ok, code, key, reward: { items, coins, treats }, at }   10/h per account, 30/h per IP (misses count)
//     404 unknown (also expired, not started, disabled: one answer), 409 used (this account), 409 batch_used (another code of the batch), 409 gone (cap reached /
//     a unique code used), 429 rate_limited. Coins are at most PROMO_COIN_MAX (500) whatever the row says.
//   GET  /promo/mine                       -> { redemptions: [{ code, key, at, reward }] }   120/h   what each redemption granted, oldest first
//   v2.30 "Better together" (V230.md). Bearer token (guest or email) unless said. No coins anywhere, no names but friend names, no user ids.
//     Shut until the launch (BT_FROM, 25 Nov 2026 00:00 JST less 10 minutes; env.BT_FROM moves it): before it all four answer 404 not_found { soon: true }.
//   POST /invite/join { code }             -> { ok, gift: 'now' | 'later' }   after /friends/add from an invite link: records me as invited by the
//     code's owner, once ever per new player. 10/h per account, 30/h per IP, 5 new rows a Japan day per IP. 404 no_code (unknown code; never the
//     plain not_found, which an older Worker answers for a route it does not have), 400 self, 409 not_friends, 409 official (the game's official
//     Friends account gives no invite gift, owner 17 Nov), 409 not_new (my account older than INV_NEW_DAYS, or the inviter's newer), 409 used.
//   GET  /invite/gifts                     -> email: { mine: { name } | null, joined: [{ t, name }] }  guest: { guest: true, mine: 0|1, joined: n }
//     joined: new players I invited who have an email account now, oldest first, at most INV_CAP (10); t is an opaque token for the row (the game
//     thanks each t once), never a user id; no times. 120/h
//   POST /town/goal { n }                  -> { ok, took, month, goal, n, done, mine, part }   n 1..40; one post per 2 minutes per account; a Japan day
//     takes at most GL_DAY_U per account and GL_DAY_IP per IP (took is what counted; part: this account posted this month, even when a cap took 0).
//     Guests count too (V230.md 6: why)
//   GET  /town/goal                        -> { month, goal, n, done, mine, part, last: { ... }, owed: [...] }   token optional (mine 0 and no owed
//     without one; owed: the account's months that reached the goal, the last 12): 120/h per
//     account with a token, 120/h per IP without; the town's totals are cached for GL_CACHE_S in the isolate
//   v2.32 "A letter from your dog" (V232_letters.md): an opt-in weekly email, built only from the account's own cloud save. Shut (404 not_found
//     { soon: true }) until LETTERS_FROM and until the secrets RESEND_API_KEY and LETTERS_KEY are set. Texts: letters_text.js (tools/letters_pack.js).
//   GET  /letters                          -> { state: 'off' | 'pending' | 'on' | 'stopped', lang, day, hour }   email accounts only (403 no_account), 120/h
//   POST /letters { on?, lang? }           -> the same   on: true -> pending + one confirmation email (3 a Japan day and 6 in 30 days per account, 10/h per IP); on: false ->
//     the row is deleted; lang alone updates the language. 409 stopped (a bounce or a complaint), 400 bad, 20/h
//   GET  /letters/confirm?t=  /letters/unsub?t=   -> a small HTML page with one button; POST to the same address does it (also RFC 8058 one-click).
//     A bad, forged or expired token: a kind page, 400. 60/h per IP. A valid unsubscribe link works even while the gate is shut
//   POST /letters/hook                     -> { received: true }   Resend's webhook (Svix signature, RESEND_WEBHOOK_SECRET): a permanent bounce or a complaint stops the letters
//   Cron (scheduled): Sundays 10:00 JST and hourly for 48 hours: at most LETTERS_CAP rows a run and LETTERS_DAY letters a UTC day, one letter per account per week
//
// Passwords: PBKDF2-SHA256, 100k iterations, 16-byte salt. Sessions: a random 32-byte bearer token, only its SHA-256 is stored.
// Nothing here logs a password, a token or a save.

import { LT_LANGS, LT_TEXT, LT_BREEDS, LT_TRICKS, ltFormat } from './letters_text.js'; // generated: node tools/letters_pack.js (the letter texts, 12 languages)

const ORIGINS = new Set([
  'https://doodledoggo.app', 'https://www.doodledoggo.app', 'https://an9ou.github.io',
  'https://html-classic.itch.zone', 'https://html.itch.zone',
  'https://test.doodledoggo.app' // the password-gated test copy (owner, 18 Nov 2026; tools/cf_test_deploy.sh): cloud save yes, payments no
]);
const TEST_ORIGIN = 'https://test.doodledoggo.app'; // POST /shop/checkout refuses it (shop_closed): nobody pays in the test copy
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;
const PW_MIN = 8, PW_MAX = 200, ITER = 100000, MAX_SAVE = 524288, MAX_BODY = 600000, KEEP = 5;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/; // any address an account may already have: log in, Forgot password, the bounce hook
// a new sign-up, and every address a mail goes to: one plain address (plus tags, dots, new TLDs and non-Latin letters are fine)
const EMAIL_NEW = /^[^@\s<>()[\]\\,;:"\u0000-\u001f\u007f]+@[^@\s<>()[\]\\,;:"\u0000-\u001f\u007f]+\.[^@\s<>()[\]\\,;:"\u0000-\u001f\u007f]+$/;
// the paths that answer whatever the Origin: the Stripe and Resend webhooks (server to server) and the letters pages opened from an email
const ANY_ORIGIN = new Set(['/shop/webhook', '/letters/hook', '/letters/confirm', '/letters/unsub']);
const DUMMY_SALT = '0'.repeat(32); // POST /login hashes the password once whether or not the email has an account
// code mails and letters confirmation mails a UTC day, each its own budget. The letters send only on UTC Sunday and Monday (the crons in wrangler.toml,
// ltRun's 48-hour window from Sunday 01:00 UTC): those days, and Tuesday as a margin, code mails keep 12 so that with LT_DAY (80) and the 8
// confirmations they fit Resend's 100 a day; Wednesday to Saturday the letters send nothing and code mails get 60. env.MAIL_RESET_DAY overrides both.
const MAIL_RESET_DAY = 12, MAIL_RESET_DAY_FREE = 60, MAIL_CONFIRM_DAY = 8;
const mailResetDay = (env, now) => ltInt(env.MAIL_RESET_DAY, new Date(now).getUTCDay() >= 3 ? MAIL_RESET_DAY_FREE : MAIL_RESET_DAY, 0, 1e6);
const SESSION_IDLE_MS = 60 * 864e5, GUEST_IDLE_MS = 400 * 864e5; // a login ends after 60 days unused (was 400); a guest's after 400 (its token is its only way back); every use slides it on
const GUEST_GONE_AT_ONCE = 100, GUEST_KEEP = 2; // tidy(): guests with no login left removed a run; backups a guest keeps
const enc = new TextEncoder();

export default {
  async fetch(req, env, ctx) {
    const origin = req.headers.get('Origin'), cors = corsFor(origin);
    if (req.method === 'OPTIONS') return new Response(null, { status: cors ? 204 : 403, headers: cors || {} });
    // a browser on another site: refused before any work (a request with no Origin, from an app or a server, goes on as before)
    if (origin !== null && !cors && !ANY_ORIGIN.has(new URL(req.url).pathname.replace(/\/+$/, ''))) return fail('forbidden', 403);
    let res;
    try { res = await route(req, env, ctx); } catch (e) { console.error('pawhaven-api error', (e && e.message) || 'unknown'); res = json({ error: 'busy' }, 503); }
    if (cors) for (const k in cors) res.headers.set(k, cors[k]);
    if (env.TIDY) await tidy(env); // tests: tidy after every request
    else if (Math.random() < 0.01 && ctx && ctx.waitUntil) ctx.waitUntil(tidy(env).catch(() => {}));
    return res;
  },
  // v2.32: the weekly letters (Cron Triggers, tools/cf_api_deploy.sh). The handler itself decides whether this hour is inside the send window
  async scheduled(event, env, ctx) {
    const p = ltRun(env, (event && Number(event.scheduledTime)) || Date.now()).catch((e) => { console.error('pawhaven-api letters', (e && e.message) || 'unknown'); return { ran: false, why: 'error' }; });
    if (ctx && ctx.waitUntil) ctx.waitUntil(p);
    return p;
  }
};

function corsFor(origin) {
  if (!origin || !(ORIGINS.has(origin) || LOCAL.test(origin))) return null;
  return {
    'Access-Control-Allow-Origin': origin, 'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400'
  };
}
function json(o, status) { return new Response(JSON.stringify(o), { status: status || 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } }); }
const fail = (error, status, more) => json(Object.assign({ error }, more || {}), status);

async function route(req, env, ctx) {
  const url = new URL(req.url), p = url.pathname.replace(/\/+$/, '') || '/', m = req.method;
  const ip = ipKey(req.headers.get('CF-Connecting-IP'));
  if (p === '/' && m === 'GET') return json({ ok: true, name: 'pawhaven-api' });
  if (p === '/shop/webhook' && m === 'POST') return shopWebhook(req, env); // Stripe, server to server: the signature covers the raw body, so it is read before any JSON parsing
  // v2.30 (final review): its routes open with the game (BT_FROM), not with the deploy. Before that they answer like a Worker without them (the game
  // reads 404 not_found as "not here yet" and keeps what is waiting); soon: true tells a deployed, closed Worker from an older one
  if (BT_PATHS.has(p) && Date.now() < btFrom(env)) return fail('not_found', 404, { soon: true });
  // v2.32 letters: shut until the launch and its secrets. A valid unsubscribe link always works. The pages and the webhook are not JSON routes
  if (LT_PATHS.has(p)) {
    const now = Date.now();
    if (!ltOpen(env, now) && !(p === '/letters/unsub' && (await ltTokenRead(env, url.searchParams.get('t'), 'u', now)))) return fail('not_found', 404, { soon: true });
    if (p === '/letters/hook') return m === 'POST' ? ltHook(req, env) : fail('not_found', 404);
    if (p !== '/letters') return m === 'GET' || m === 'POST' ? ltPage(req, env, url, p === '/letters/confirm' ? 'c' : 'u', m, ip) : fail('not_found', 404);
  }
  const R = ROUTES[m + ' ' + p];
  if (!R) return fail('not_found', 404);
  let body = null;
  if (m === 'POST' || m === 'PUT') {
    const t = await req.text();
    if (t.length > MAX_BODY) return fail('too_big', 413);
    try { body = t ? JSON.parse(t) : {}; } catch (e) { return fail('bad_json', 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return fail('bad_json', 400);
  }
  let me = null;
  if (R.auth !== false) { me = await who(req, env); if (R.auth && !me) return fail('no_session', 401); }
  return R.fn({ req, env, ctx, url, ip, body, me });
}

// the rate-limit key of an address: IPv4 as it is, IPv6 as its /64 (one home line or phone has a whole /64)
function ipKey(raw) {
  const s = String(raw || '').trim().toLowerCase().replace(/%.*$/, '');
  if (!s) return 'local';
  if (!s.includes(':')) return s;
  if (/\d+\.\d+\.\d+\.\d+$/.test(s)) return s.slice(s.lastIndexOf(':') + 1); // an IPv4 address written as IPv6
  const parts = s.split('::'), head = parts[0] ? parts[0].split(':') : [], tail = parts.length > 1 && parts[1] ? parts[1].split(':') : [];
  const g = parts.length > 1 ? head.concat(new Array(Math.max(0, 8 - head.length - tail.length)).fill('0'), tail) : head;
  return g.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}

/* ---------------- crypto ---------------- */
const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (s) => new Uint8Array(s.match(/../g).map((h) => parseInt(h, 16)));
function rnd(n) { const b = new Uint8Array(n); crypto.getRandomValues(b); return b; }
function b64url(b) { let s = ''; b.forEach((x) => { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
async function sha256(s) { return hex(await crypto.subtle.digest('SHA-256', enc.encode(s))); }
async function pbkdf2(pw, saltHex) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(saltHex), iterations: ITER }, k, 256));
}
function same(a, b) { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
async function newHash(pw) { const salt = hex(rnd(16)); return { salt, hash: await pbkdf2(pw, salt) }; }

/* ---------------- D1 helpers ---------------- */
const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
const run = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).run();
const norm = (e) => String(e || '').trim().toLowerCase();
// the email as the game shows it (game/src/22b_cloud.js clMask): the first character, an ellipsis, the domain. The full address never goes back out
function mailMask(e) {
  const s = String(e || ''), at = s.indexOf('@');
  if (!s) return null;
  return at > 0 ? Array.from(s.slice(0, at))[0] + '\u2026' + s.slice(at) : '\u2026';
}
const pub = (u) => ({ id: u.id, email: mailMask(u.email), guest: !!u.guest });

// one counter per key and window; true when this request is over the limit
async function limited(env, key, max, sec) {
  const now = Date.now(); max *= Number(env.RATE_SCALE) || 1; // the game's test suites raise the limits (many logins in a few minutes)
  const r = await one(env, `insert into rate (k, n, reset_at) values (?1, 1, ?2)
    on conflict(k) do update set n = case when rate.reset_at <= ?3 then 1 else rate.n + 1 end,
                                 reset_at = case when rate.reset_at <= ?3 then ?2 else rate.reset_at end
    returning n`, key, now + sec * 1000, now);
  return !!r && r.n > max;
}
// the same counter, only read: is it used up already? (nothing is counted)
async function usedUp(env, key, max) {
  const r = await one(env, 'select n, reset_at from rate where k = ?1', key);
  return !!r && r.reset_at > Date.now() && r.n >= max * (Number(env.RATE_SCALE) || 1);
}
async function tidy(env) {
  const now = Date.now();
  try { await run(env, 'delete from shop_events where at < ?1', now - SHOP_EVENT_KEEP_MS); } catch (e) { /* security pass: shop_events not made yet (schema first) */ }
  const fill = env.DB.prepare('select id, email from users where email is not null and shop_hash is null limit 200'); // refund protection: older accounts without their one-way email code (the delete trigger needs it)
  const st = [
    env.DB.prepare('delete from rate where reset_at < ?1').bind(now),
    env.DB.prepare('delete from reset_codes where expires_at < ?1').bind(now),
    env.DB.prepare('delete from resets where expires_at < ?1').bind(now),
    env.DB.prepare('delete from sessions where last_seen < ?1 or (last_seen < ?2 and user_id in (select id from users where guest = 0))').bind(now - GUEST_IDLE_MS, now - SESSION_IDLE_MS),
    env.DB.prepare('delete from paws where day < ?1').bind(dcDay(now - 3 * 864e5)), // Dog Cards: paws only matter for today (index paws_day)
    env.DB.prepare('delete from purchases where user_id not in (select id from users) and exists (select 1 from users)'), // v2.24: a deleted account's purchases go with it (Stripe keeps its own records)
    env.DB.prepare('delete from shop_holds where user_id not in (select id from users)'),
    env.DB.prepare('delete from shop_holds where created_at < ?1').bind(now - SHOP_HOLD_MS) // an abandoned Checkout expires with its Stripe session
  ];
  // v2.25.5 gift codes, and (1 in 10 of these runs) v2.30's btTidy and v2.32's ltTidySt in the same round trip (no extra one); a table not made yet (schema first): the promo one alone
  const promo = env.DB.prepare('delete from promo_redemptions where user_id not in (select id from users)');
  try { await env.DB.batch([promo].concat(env.TIDY || Math.random() < 0.1 ? btTidySt(env, now).concat(ltTidySt(env, now), acTidySt(env, now)) : [])); }
  catch (e) { console.error('pawhaven-api tidy batch failed'); try { await promo.run(); } catch (e2) { /* promo tables not made yet */ } } // the line carries no data
  let out;
  try { out = await env.DB.batch(st.concat([fill])); } // the lookup rides in the same batch: no extra round trip when there is nothing to fill
  catch (e) { if (!/shop_hash/.test(String((e && e.message) || e))) throw e; await env.DB.batch(st); return; } // users.shop_hash not added yet
  const rows = out && out[out.length - 1] && Array.isArray(out[out.length - 1].results) ? out[out.length - 1].results : [];
  if (rows.length) await shopHashFill(env, rows);
}
// Accounts (2 Dec 2026): guests that no device is logged in to any more (no row in sessions: never again reachable), a few a run, and the rows of
// accounts deleted before the trigger users_data_gone (schema_triggers.sql) existed. Deleting a users row fires that trigger, so a removed guest's
// save and backups go with it. A guest with a login, however old, stays; a guest that added an email is no guest (guest 0).
// The 10 minutes: POST /guest writes the user before its session. The sweeps never run on an empty users table (a restore gone wrong is not a deletion).
function acTidySt(env, now) {
  const any = 'and exists (select 1 from users)';
  return [
    env.DB.prepare(`delete from users where id in (select u.id from users u where u.guest = 1 and u.email is null and u.created_at < ?1
      and not exists (select 1 from sessions s where s.user_id = u.id) limit ${GUEST_GONE_AT_ONCE})`).bind(now - 10 * 60e3),
    env.DB.prepare(`delete from saves where user_id not in (select id from users) ${any}`),
    env.DB.prepare(`delete from save_backups where user_id not in (select id from users) ${any}`),
    env.DB.prepare(`delete from sessions where user_id not in (select id from users) ${any}`),
    env.DB.prepare(`delete from resets where user_id not in (select id from users) ${any}`)
  ];
}
// Dog Cards: a deleted account's card and paws (both ways). Runs only from the card routes (about 1 in 50 of their requests), not on every route.
async function dcTidy(env) {
  await env.DB.batch([
    env.DB.prepare('delete from cards where user_id not in (select id from users)'),
    env.DB.prepare('delete from paws where card_id not in (select id from cards)'),
    env.DB.prepare('delete from paws where from_id not in (select id from users)')
  ]);
}
function dcTidySoon(env, ctx) {
  if (env.TIDY) return dcTidy(env); // tests: at once
  if (Math.random() < 0.02 && ctx && ctx.waitUntil) ctx.waitUntil(dcTidy(env).catch(() => {}));
}

async function newSession(env, uid) {
  const tok = b64url(rnd(32)), now = Date.now();
  await run(env, 'insert into sessions (token_hash, user_id, created_at, last_seen) values (?1, ?2, ?3, ?3)', await sha256(tok), uid, now);
  return tok;
}
async function who(req, env) {
  const m = (req.headers.get('Authorization') || '').match(/^Bearer ([A-Za-z0-9_-]{20,100})$/);
  if (!m) return null;
  const th = await sha256(m[1]);
  const r = await one(env, 'select s.user_id as id, s.last_seen, u.email, u.guest from sessions s join users u on u.id = s.user_id where s.token_hash = ?1', th);
  if (!r || Date.now() - r.last_seen > (r.guest ? GUEST_IDLE_MS : SESSION_IDLE_MS)) return null; // unused too long: ended (tidy() deletes the row)
  if (Date.now() - r.last_seen > 36e5) await run(env, 'update sessions set last_seen = ?1 where token_hash = ?2', Date.now(), th);
  return { id: r.id, email: r.email, guest: !!r.guest, th };
}
const pwBad = (pw) => typeof pw !== 'string' || pw.length < PW_MIN || pw.length > PW_MAX;


/* ---------------- email (v2.9.2: Forgot password sends a 6-digit code, through Resend) ---------------- */
const RESET_MS = 30 * 60 * 1000, CODE_TRIES = 5;
function mailOn(env) { return !!env.RESEND_API_KEY; }
// six digits, every value equally likely (4294000000 is a multiple of a million)
function code6() { const b = new Uint32Array(1); do crypto.getRandomValues(b); while (b[0] >= 4294000000); return String(b[0] % 1e6).padStart(6, '0'); }
function codeMail(code) {
  const text = `Your Doodle Doggo code is ${code}. It works for 30 minutes. If you didn't ask for it, ignore this email.

Type it in the game, under Log in > Forgot your password?

Doodle Doggo`;
  const html = `<div style="font-family:Georgia,serif;font-size:17px;line-height:1.5;color:#2b2622;max-width:520px">
<p>Your Doodle Doggo code is</p>
<p style="font-family:Menlo,Consolas,monospace;font-size:34px;font-weight:bold;letter-spacing:6px;margin:6px 0 14px">${code}</p>
<p>It works for 30 minutes. If you didn't ask for it, ignore this email.</p>
<p style="color:#6b6058">Type it in the game, under Log in &gt; Forgot your password?<br>Doodle Doggo</p></div>`;
  return { subject: 'Your Doodle Doggo code', text, html };
}
async function sendMail(env, to, m) {
  if (!EMAIL_NEW.test(String(to || ''))) return false; // one plain address, never a list or a display name
  const f = env.MAIL_FETCH || fetch; // tests pass a fake
  const r = await f('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM || 'Doodle Doggo <noreply@doodledoggo.app>', to: [to], subject: m.subject, text: m.text, html: m.html })
  });
  if (!r.ok) console.error('pawhaven-api mail', r.status); // the answer to the player stays the same either way
  return r.ok;
}

/* ---------------- Dog Cards (v2.11): no free text anywhere ---------------- */
// The game keeps the lists (game/src/40_dogcards.js: DC_WORDS_A, DC_WORDS_B, DC_DOG_NAMES, DC_OUTFITS, and PawGenes BREEDS). They are
// append-only, so a card is only indices into them. When a list grows, raise its count here in the same release (test_v211_cards checks).
const DC_LIM = { a: 40, b: 40, n: 120, breed: 40, outfit: 76 }; // v2.12: 35 breeds (80 pet names + 35 breed words), 50 outfits; v2.21: 40 breeds (+5 breed words), deployed with the v2.21 launch; v2.24: 57 outfits (+ the Golden Name Tag and the Tokyo Street six); v2.25.5 gift codes: +1 outfit (the Follower Star Bandana, appended last: 57 -> 58; a game copy meeting an older Worker drops it from its card, 40_dogcards.js DC_OUTFITS_OLD); v2.30: + the Friendship Bandana (the invite gift, V230.md 3): 58 -> 59, deployed with the v2.30 launch; v2.34 Nice City (V234.md 5): + the six Nice City Sunset looks, then the five Nice City coin wearables: 59 -> 70, deployed before the v2.34 game; v2.35.1 More Nice City: + five, 70 -> 75, deployed before the v2.35.1 game; v2.36 Draw your own (V236.md 6): + the Doodle Bandana, 75 -> 76, deployed before the v2.36 game
// v2.19 Friends. Part 2 (game/src/50_friends.js) builds FR_GIFTS in this order and must keep FR_LIM in step (its test checks lengths):
//   notes 12: the twelve FR_NOTES lines in V219.md section 4
//   gifts 47: every FOOD row in table order except Fresh Water (33) + Wild Berries and Duck's Picnic Sandwich (walk t) +
//             6 seed packets + 6 garden crops. Golden Bone stays out (rare +60 Bond; gifts give only a little Bond).
//   decor 36: HM_DECOR yard entries (missing room counts as yard). House decor and furniture are not included. v2.25.5 gift codes: + the Paw-Print
//             Pennant at 31 (32 in all, live); v2.26: + the four yard toys (Tug Post, Puddle Pool, Play Tunnel, Bubble Fountain) at 32-35 (36 in all;
//             deployed with the v2.26-v2.29 launch). A game copy that meets the 32 Worker sends its yard again without the toys
//             (game/src/50_friends.js FR_DECOR_OLD 32). Sakura adds its yard items after the toys.
//   houses 15: every HOUSES row (v2.24: + the Golden Paw Cottage, the Supporter House)
//   v2.33: notes 13 (+ "Thank you for helping!", Say thanks), taken only while the Helping paws gate is open (FR_NOTES_OLD before it)
//   v2.34 Nice City (V234.md 5), appended: gifts 49 (+ Frozen Mango Pops, Banana Palm Biscuits), decor 42 (+ the six Nice City decorations at
//             36-41), houses 16 (+ the Sunset Bungalow at 15). Deployed before the v2.34 game; an older game copy only sends smaller indices.
//   v2.36 Draw your own (V236.md 6), appended: decor 43 (+ the Doodle Flag at 42). Deployed before the v2.36 game.
const FR_LIM = { notes: 13, gifts: 49, decor: 43, houses: 16 }; // v2.25.5: + the Paw-Print Pennant; v2.26: + the four yard toys (after the Pennant); v2.33: + note 12; v2.34: + Nice City; v2.36: + the Doodle Flag
const DC_COAT = { B: ['B', 'b'], D: ['D', 'd'], E: ['E', 'e'], S: ['S', 'sp'], M: ['M', 'm'], Bl: ['Bl', 'bl'], A: ['at', 'a'], I: ['I', 'i'] }; // allele tokens (mods/genes.js LOCI; v2.21: A = TAN, the Aussie's copper, sent by the game only with MS2_LIVE; I = RED_I, the fox red Lab and dark golden, optional)
const DC_DOGS = 4, DC_MAX = 2048, DC_DAYS = 30, DC_ID = /^[A-Za-z0-9_-]{22}$/;
const dcInt = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const dcKeys = (o, keys) => !!o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).every((k) => keys.includes(k)) && keys.every((k) => k in o);
const dcDay = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10); // the Japan day (JST), the same day the game uses (jstISO)
function dcCoat(c) {
  if (c === null) return null; // a dog with no genes: its breed's own coat
  if (typeof c === 'string') return /^#[0-9a-fA-F]{6}$/.test(c) ? c.toLowerCase() : undefined;
  if (!c || typeof c !== 'object' || Array.isArray(c)) return undefined;
  const ks = Object.keys(c); if (!ks.length || ks.some((k) => !Object.hasOwn(DC_COAT, k))) return undefined; // own names only (never constructor, __proto__)
  const out = {};
  for (const k of Object.keys(DC_COAT)) {
    if (!Object.hasOwn(c, k)) continue; const v = c[k];
    if (!Array.isArray(v) || v.length !== 2 || !v.every((x) => DC_COAT[k].includes(x))) return undefined;
    out[k] = [v[0], v[1]];
  }
  if (out.M && out.M[0] === 'M' && out.M[1] === 'M') return undefined; // never a double merle
  return Object.keys(out).length ? out : undefined;
}
// one Dog Card dog in the Worker's own shape, or null. Friends use the same checks (a yard may hold 5, a card 4).
// v2.23: two optional keys. e = the dog's eyes (an index into the game's DC_EYES: brown, amber, blue, odd), p = its coat-pattern seed (a 32-bit
// number, the hash of the dog's local id). A dog without them (every card and yard before v2.23) is stored and served exactly as before.
const DC_DOG_KEYS = ['b', 'c', 'o', 'a', 's', 'sp', 'n'], DC_DOG_OPT = ['e', 'p'], DC_EYES_N = 4;
function dcDog(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d) || !DC_DOG_KEYS.every((k) => Object.hasOwn(d, k)) || Object.keys(d).some((k) => !DC_DOG_KEYS.includes(k) && !DC_DOG_OPT.includes(k))) return null;
  const c = dcCoat(d.c);
  if (c === undefined || !dcInt(d.b, 0, DC_LIM.breed - 1) || !dcInt(d.o, -1, DC_LIM.outfit - 1) || !dcInt(d.n, 0, DC_LIM.n - 1) || !dcInt(d.sp, 0, 1)) return null;
  if (d.a !== 'pup' && d.a !== 'adult') return null;
  if (d.s !== 'm' && d.s !== 'f') return null;
  if (Object.hasOwn(d, 'e') && !dcInt(d.e, 0, DC_EYES_N - 1)) return null;
  if (Object.hasOwn(d, 'p') && !dcInt(d.p, 0, 4294967295)) return null;
  const out = { b: d.b, c, o: d.o, a: d.a, s: d.s, sp: d.sp, n: d.n };
  if (Object.hasOwn(d, 'e')) out.e = d.e;
  if (Object.hasOwn(d, 'p')) out.p = d.p;
  return out;
}
// the body of PUT /card -> { a, b, dogs } in the Worker's own shape, or null (400 bad_card). Anything not on the lists is refused.
function dcCardOf(body) {
  if (JSON.stringify(body).length > DC_MAX || !ffOk(body)) return null;
  body = ffStrip(body); // v2.24: the game may send ff; the badge is the server's to give (from purchases)
  if (!dcKeys(body, ['name', 'dogs'])) return null;
  const nm = body.name, ds = body.dogs;
  if (!Array.isArray(nm) || nm.length !== 2 || !dcInt(nm[0], 0, DC_LIM.a - 1) || !dcInt(nm[1], 0, DC_LIM.b - 1)) return null;
  if (!Array.isArray(ds) || ds.length < 1 || ds.length > DC_DOGS) return null;
  const dogs = [];
  for (const d of ds) { const dog = dcDog(d); if (!dog) return null; dogs.push(dog); }
  return { a: nm[0], b: nm[1], dogs };
}
// a stored row -> what another player sees: the card id, the two name words, the dogs, the paws. Never a user id or an email.
function dcPub(r, mine) {
  let dogs = []; try { dogs = JSON.parse(r.dogs); } catch (e) { dogs = []; }
  const o = { id: r.id, name: [r.name_a | 0, r.name_b | 0], dogs, paws: r.paws | 0 };
  if (r.ff) o.ff = 1; // v2.24: a Founding Friend, from the purchases table (never from the client)
  if (mine) o.at = Number(r.updated_at) || 0; // a millisecond time. `| 0` keeps only 32 bits, so `at` was never a real clock and the game republished the card on every sync.
  return o;
}
// a Founding Friend: a supporter purchase that was not refunded (v2.24)
const FF_SQL = (col) => `exists (select 1 from purchases fp where fp.user_id = ${col} and fp.item = 'supporter' and fp.refunded_at is null)`;
const DC_COLS = `c.id, c.name_a, c.name_b, c.dogs, c.paws, c.updated_at, ${FF_SQL('c.user_id')} as ff`;

/* ---------------- Friends (v2.19) ---------------- */
// Codes skip 0, O, 1, I and L, so a crayon card is readable. 31 letters, about 28.6 million codes.
const FR_ALPH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const FR_CODE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{5}$/;
const FR_KINDS = ['pet', 'note', 'gift', 'walk'];
const FR_SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const FR_MAX_FRIENDS = 50, FR_OFFICIAL_LIST = 50, FR_YARD_MAX = 16384, FR_DOGS = 5, FR_DECOR_N = 40, FR_KEEP = 30 * 864e5, FR_INBOX = 30;
// Rate-limit keys. test_worker.js looks these up to check each limit.
const frKey = {
  list: (id) => 'fr:list:' + id, me: (id) => 'fr:me:' + id, code: (id, day) => 'fr:code:' + id + ':' + day,
  add: (id) => 'fr:add:' + id, addip: (ip) => 'fr:addip:' + ip, rm: (id) => 'fr:rm:' + id, block: (id) => 'fr:block:' + id,
  yard: (id) => 'fr:yard:' + id, yardGet: (id) => 'fr:yardget:' + id, send: (id) => 'fr:send:' + id,
  inbox: (id) => 'fr:in:' + id, claim: (id) => 'fr:claim:' + id, leave: (id) => 'fr:leave:' + id
};
// DOG- plus 5 characters, from crypto.getRandomValues. 248 is 8*31, so the leftover byte values are thrown away
// and every character is equally likely (the same idea as the 6-digit password code).
function frCode() {
  const b = new Uint8Array(1);
  let s = 'DOG-';
  for (let i = 0; i < 5; i++) {
    let x;
    do { crypto.getRandomValues(b); x = b[0]; } while (x >= 248);
    s += FR_ALPH[x % 31];
  }
  return s;
}
// Case does not matter. Spaces and the DOG- prefix are optional, and so is the hyphen in that prefix.
function frNormCode(s) {
  if (typeof s !== 'string' || s.length > 40) return null;
  let t = s.replace(/\s+/g, '').toUpperCase();
  if (t.startsWith('DOG-')) t = t.slice(4);
  else if (t.startsWith('DOG')) t = t.slice(3);
  return FR_CODE.test(t) ? 'DOG-' + t : null;
}
const frFidOk = (s) => typeof s === 'string' && DC_ID.test(s);
function frOnly(o, required, optional) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
  const ks = Object.keys(o), allow = required.concat(optional || []);
  return ks.every((k) => allow.includes(k)) && required.every((k) => ks.includes(k));
}
function frName(v) {
  if (!Array.isArray(v) || v.length !== 2 || !dcInt(v[0], 0, DC_LIM.a - 1) || !dcInt(v[1], 0, DC_LIM.b - 1)) return null;
  return [v[0], v[1]];
}
// What another player is allowed to see. Never the user id, the email, or a clock time.
function frPub(r) { return { fid: r.fid, code: r.code, name: [r.name_a | 0, r.name_b | 0] }; }
// today: that Japan day. week: the six Japan days before it. older: anything else, including never.
function frSeen(ms, now) {
  ms = Number(ms) || 0;
  if (ms <= 0) return 'older';
  const today = dcDay(now), day = dcDay(ms);
  if (day >= today) return 'today';
  const diff = Math.round((Date.parse(today + 'T00:00:00Z') - Date.parse(day + 'T00:00:00Z')) / 864e5);
  return diff < 7 ? 'week' : 'older';
}
function frDogsOf(text) {
  if (!text) return [];
  let y; try { y = JSON.parse(text); } catch (e) { return []; }
  if (!y || !Array.isArray(y.dogs)) return [];
  const out = [];
  for (const d of y.dogs) { const dog = dcDog(d); if (!dog) continue; out.push(dog); if (out.length === FR_DOGS) break; }
  return out;
}
// The snapshot from section 2, in the Worker's own shape, or null (400 bad). Anything else is refused.
// hpOk (v2.33, the Helping paws gate open): the snapshot may carry hp (hpSnap); otherwise a yard with hp is refused like any unknown key
function frYard(yard, hpOk) {
  let raw; try { raw = JSON.stringify(yard); } catch (e) { return null; }
  if (!raw || raw.length > FR_YARD_MAX) return null;
  if (!ffOk(yard)) return null;
  yard = ffStrip(yard); // v2.24: the game may send ff; GET /friends/yard sets it from purchases
  let hp = null;
  if (hpOk && yard && typeof yard === 'object' && !Array.isArray(yard) && Object.hasOwn(yard, 'hp')) {
    hp = hpSnap(yard.hp); if (!hp) return null;
    yard = Object.assign({}, yard); delete yard.hp;
  }
  if (!dcKeys(yard, ['v', 'name', 'house', 'season', 'dogs', 'decor'])) return null;
  if (yard.v !== 1) return null;
  const name = frName(yard.name);
  if (!name || !dcInt(yard.house, 0, FR_LIM.houses - 1) || typeof yard.season !== 'string' || !FR_SEASONS.includes(yard.season)) return null;
  if (!Array.isArray(yard.dogs) || yard.dogs.length > FR_DOGS || !Array.isArray(yard.decor) || yard.decor.length > FR_DECOR_N) return null;
  const dogs = [];
  for (const d of yard.dogs) { const dog = dcDog(d); if (!dog) return null; dogs.push(dog); }
  const decor = [];
  for (const p of yard.decor) {
    if (!dcKeys(p, ['i', 'x', 'y']) || !dcInt(p.i, 0, FR_LIM.decor - 1) || !dcInt(p.x, 0, 1200) || !dcInt(p.y, 0, 800)) return null;
    decor.push({ i: p.i, x: p.x, y: p.y });
  }
  const out = { v: 1, name, house: yard.house, season: yard.season, dogs, decor };
  if (hp) out.hp = hp;
  if (JSON.stringify(out).length > FR_YARD_MAX) return null;
  return out;
}
function frPet(data) { if (data == null) return {}; return dcKeys(data, []) ? {} : null; }
// n: how many notes this request may use (FR_NOTES_OLD while the Helping paws gate is shut, FR_LIM.notes once it is open)
function frNote(data, n) {
  if (!dcKeys(data, ['i']) || !dcInt(data.i, 0, (n || FR_NOTES_OLD) - 1)) return null;
  return { i: data.i };
}
function frGift(data) {
  if (!dcKeys(data, ['i', 'n']) || !dcInt(data.i, 0, FR_LIM.gifts - 1) || data.n !== 1) return null;
  return { i: data.i, n: 1 };
}
// dog is an index into that friend's snapshot. mine is the sender's leader, checked like a Dog Card dog.
// t, when present, is a gift-list index (the walk's treasure). No snapshot, or an index past its dogs: null.
function frWalk(data, dogs) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const ks = Object.keys(data);
  if (!ks.includes('dog') || !ks.includes('mine') || ks.some((k) => k !== 'dog' && k !== 'mine' && k !== 't')) return null;
  if (!dcInt(data.dog, 0, 4) || !Array.isArray(dogs) || data.dog >= dogs.length) return null;
  const mine = dcDog(data.mine);
  if (!mine) return null;
  const out = { dog: data.dog, mine };
  if (ks.includes('t')) { if (!dcInt(data.t, 0, FR_LIM.gifts - 1)) return null; out.t = data.t; }
  return out;
}
const frMine = (env, uid) => one(env, 'select fid, code, name_a, name_b, seen_at from friend_ids where user_id = ?1', uid);
const frByFid = (env, fid) => one(env, 'select user_id, fid, code, name_a, name_b from friend_ids where fid = ?1', fid);
const frByCode = (env, code) => one(env, 'select user_id, fid, name_a, name_b, seen_at from friend_ids where code = ?1', code);
// v2.22.3 official accounts (V219.md "Official accounts"): users.official = 1, set by hand in D1 only (no route writes it).
// An official account has no friend cap, a friendship with one does not count toward the other player's 50, and its own
// GET /friends lists only its newest FR_OFFICIAL_LIST friends.
const frIsOfficial = async (env, uid) => { const r = await one(env, 'select official from users where id = ?1', uid); return !!(r && r.official); };
// My friends that count toward the 50: official accounts left out.
const FR_COUNT_SQL = (p) => `(select count(*) from friends cf left join users cu on cu.id = cf.friend_id where cf.user_id = ${p} and coalesce(cu.official, 0) = 0)`;
const frCount = async (env, uid) => { const r = await one(env, `select ${FR_COUNT_SQL('?1')} as n`, uid); return r ? r.n | 0 : 0; };
const frFriends = async (env, a, b) => !!(await one(env, 'select 1 as x from friends where user_id = ?1 and friend_id = ?2', a, b));
const frBlocked = async (env, a, b) => !!(await one(env, 'select 1 as x from friend_blocks where (user_id = ?1 and blocked_id = ?2) or (user_id = ?2 and blocked_id = ?1)', a, b));
async function frSnapDogs(env, uid) {
  const y = await one(env, 'select data from yards where user_id = ?1', uid);
  if (!y) return null;
  try { const o = JSON.parse(y.data); return Array.isArray(o.dogs) ? o.dogs : []; } catch (e) { return []; }
}
// A new fid and code. A clash (two players rolling the same one) tries again. seen_at stays 0 until a yard save or an inbox read.
async function frCreate(env, uid, a, b) {
  for (let i = 0; i < 8; i++) {
    const fid = b64url(rnd(16)), code = frCode(), now = Date.now();
    const row = await one(env, `insert into friend_ids (user_id, fid, code, name_a, name_b, created_at, code_at, seen_at)
      select ?1, ?2, ?3, ?4, ?5, ?6, ?6, 0
      where not exists (select 1 from friend_ids where user_id = ?1 or fid = ?2 or code = ?3)
      returning fid, code, name_a, name_b`, uid, fid, code, a, b, now);
    if (row) return row;
    const cur = await one(env, 'select fid, code, name_a, name_b from friend_ids where user_id = ?1', uid);
    if (cur) return cur;
  }
  return null;
}
async function frRotate(env, uid) {
  for (let i = 0; i < 8; i++) {
    const code = frCode();
    const row = await one(env, `update friend_ids set code = ?1, code_at = ?2
      where user_id = ?3 and not exists (select 1 from friend_ids where code = ?1)
      returning fid, code, name_a, name_b`, code, Date.now(), uid);
    if (row) return row;
  }
  return null;
}
// hp (v2.33, the gate open): a top-level hp: 1 and each row's sent also says bowl, water, wish, sleep (sent to that friend today, from friend_acts)
async function frList(env, uid, hp) {
  const mine = await frMine(env, uid), day = dcDay(Date.now()), now = Date.now();
  // An official account can have thousands: it gets its newest FR_OFFICIAL_LIST only (then oldest first, like everyone else's).
  const cap = (await frIsOfficial(env, uid)) ? ` limit ${FR_OFFICIAL_LIST}` : '';
  const rows = await all(env, `select * from (select f.friend_id as uid, fi.fid as fid, fi.name_a as name_a, fi.name_b as name_b, fi.seen_at as seen_at, y.data as yard,
      coalesce(u.official, 0) as official, f.created_at as at
    from friends f join friend_ids fi on fi.user_id = f.friend_id left join yards y on y.user_id = f.friend_id left join users u on u.id = f.friend_id
    where f.user_id = ?1 order by f.created_at desc, fi.fid desc${cap}) order by at asc, fid asc`, uid);
  const ev = await all(env, 'select to_id, kind from friend_events where from_id = ?1 and day = ?2', uid, day);
  if (hp) ev.push(...(await all(env, 'select to_id, kind from friend_acts where from_id = ?1 and day = ?2', uid, day)));
  const sent = new Map();
  for (const e of ev) { if (!sent.has(e.to_id)) sent.set(e.to_id, new Set()); sent.get(e.to_id).add(e.kind); }
  const friends = rows.map((r) => {
    const kinds = sent.get(r.uid) || new Set();
    const f = {
      fid: r.fid, name: [r.name_a | 0, r.name_b | 0], dogs: frDogsOf(r.yard), seen: frSeen(r.seen_at, now),
      sent: { pet: kinds.has('pet'), note: kinds.has('note'), gift: kinds.has('gift'), walk: kinds.has('walk') }
    };
    if (hp) for (const k of HP_KINDS) f.sent[k] = kinds.has(k);
    if (r.official) f.official = true; // only on an official account's row: everyone else's answer is as before
    return f;
  });
  const out = { me: mine ? frPub(mine) : null, friends };
  if (hp) out.hp = 1;
  return out;
}
// Both rows, or neither. The WHERE is the race backstop for the 50 cap, a block and a double add.
// The cap is off when either side is official (the official side has none, and it does not count for the other side);
// otherwise each side's non-official friends must be under 50.
async function frLink(env, a, b) {
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare(`insert into friends (user_id, friend_id, created_at)
      select ?1, ?2, ?3
      where (coalesce((select official from users where id = ?1), 0) = 1 or coalesce((select official from users where id = ?2), 0) = 1
          or (${FR_COUNT_SQL('?1')} < ${FR_MAX_FRIENDS} and ${FR_COUNT_SQL('?2')} < ${FR_MAX_FRIENDS}))
        and not exists (select 1 from friends where user_id = ?1 and friend_id = ?2)
        and not exists (select 1 from friends where user_id = ?2 and friend_id = ?1)
        and not exists (select 1 from friend_blocks where (user_id = ?1 and blocked_id = ?2) or (user_id = ?2 and blocked_id = ?1))`).bind(a, b, now),
    env.DB.prepare(`insert into friends (user_id, friend_id, created_at)
      select ?2, ?1, ?3
      where exists (select 1 from friends where user_id = ?1 and friend_id = ?2)
        and not exists (select 1 from friends where user_id = ?2 and friend_id = ?1)`).bind(a, b, now)
  ]);
  return frFriends(env, a, b);
}
async function frUnlink(env, a, b) {
  await env.DB.batch([
    env.DB.prepare('delete from friends where (user_id = ?1 and friend_id = ?2) or (user_id = ?2 and friend_id = ?1)').bind(a, b),
    env.DB.prepare('delete from friend_events where claimed_at is null and ((from_id = ?1 and to_id = ?2) or (from_id = ?2 and to_id = ?1))').bind(a, b),
    env.DB.prepare('delete from friend_acts where claimed_at is null and ((from_id = ?1 and to_id = ?2) or (from_id = ?2 and to_id = ?1))').bind(a, b) // v2.33
  ]);
}
// Like dcTidy: drop friend rows whose user id is gone. About 1 in 50 friend requests; every time under env.TIDY (tests).
async function frTidy(env) {
  await env.DB.batch([
    env.DB.prepare('delete from friend_ids where user_id not in (select id from users)'),
    env.DB.prepare('delete from friends where user_id not in (select id from users) or friend_id not in (select id from users)'),
    env.DB.prepare('delete from friend_blocks where user_id not in (select id from users) or blocked_id not in (select id from users)'),
    env.DB.prepare('delete from yards where user_id not in (select id from users)'),
    env.DB.prepare('delete from friend_events where from_id not in (select id from users) or to_id not in (select id from users)'),
    env.DB.prepare('delete from friend_acts where from_id not in (select id from users) or to_id not in (select id from users)') // v2.33
  ]);
}
function frTidySoon(env, ctx) {
  if (env.TIDY) return frTidy(env);
  if (Math.random() < 0.02 && ctx && ctx.waitUntil) ctx.waitUntil(frTidy(env).catch(() => {}));
}

/* ---------------- v2.33 "Helping paws" (V233.md 1 and 2): helps and sleepovers in friend_acts ---------------- */
// The launch gate: HP_FROM is the same text as HP_FROM in game/src/60_helps.js ('YYYY-MM-DD' = 00:00 JST that
// day, less 10 minutes for a device clock that runs a little fast; '' = no launch date: shut; test_v233_worker checks the two agree). env.HP_FROM (ms, an ISO time, '0' =
// open now, 'off' = shut) moves it without a new Worker. Shut, every friends route answers exactly as the v2.32 Worker did.
const HP_FROM = '2026-11-26'; // LAUNCH DATE (owner's go-ahead 24 Nov 2026): 26 Nov 2026 00:00 JST
const HP_KINDS = ['bowl', 'water', 'wish', 'sleep'];
const HP_LIM = { wish: 13 }; // the length of HP_WISH in game/src/60_helps.js (append only)
const HP_WISH_DO = [0, 1, 2]; // the wish kinds a visitor can make come true: pet, ball, snack (a later doable kind is appended to HP_WISH and added here)
const HP_WISH_SNACK = 2; // only a snack wish names a food (a), an FR_GIFTS index
const HP_GROW_MAX = 6; // garden plots
const FR_NOTES_OLD = 12; // the notes a game copy from before v2.33 knows: notes from 12 on are left out of an inbox read without ?hp=1
function hpFrom(env) {
  const built = /^\d{4}-\d{2}-\d{2}$/.test(HP_FROM) ? Date.parse(HP_FROM + 'T00:00:00+09:00') - 10 * 60e3 : Infinity;
  const v = env.HP_FROM; if (v === undefined || v === null || v === '') return built;
  const s = String(v).trim(); if (/^\d+$/.test(s)) return Number(s);
  if (s.toLowerCase() === 'off') return Infinity;
  const n = Date.parse(s); return Number.isFinite(n) ? n : built;
}
const hpOpen = (env) => Date.now() >= hpFrom(env);
// the snapshot's hp: { d, g, w?, a? } in the Worker's own shape, or null (the whole snapshot is then 400 bad)
function hpSnap(h) {
  if (!h || typeof h !== 'object' || Array.isArray(h)) return null;
  const ks = Object.keys(h);
  if (!ks.includes('d') || !ks.includes('g') || ks.some((k) => !['d', 'g', 'w', 'a'].includes(k))) return null;
  if (typeof h.d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(h.d) || !dcInt(h.g, 0, HP_GROW_MAX)) return null;
  const out = { d: h.d, g: h.g };
  if (ks.includes('w')) { if (!dcInt(h.w, 0, HP_LIM.wish - 1)) return null; out.w = h.w; }
  if (ks.includes('a')) { if (out.w !== HP_WISH_SNACK || !dcInt(h.a, 0, FR_LIM.gifts - 1)) return null; out.a = h.a; }
  return out;
}
// POST /friends/send data for a new kind, or null (400 bad). bowl and water carry nothing, like a pet. A snack wish (w 2) always carries a,
// the treat the visitor gave from the bag (60_helps.js hpSnackGive): { w: 2 } alone would grant a snack wish with no treat given
function hpData(kind, data) {
  if (kind === 'bowl' || kind === 'water') return frPet(data);
  if (kind === 'wish') {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    const ks = Object.keys(data);
    if (!ks.includes('w') || ks.some((k) => k !== 'w' && k !== 'a') || !Number.isInteger(data.w) || !HP_WISH_DO.includes(data.w) || data.w >= HP_LIM.wish) return null;
    if (!ks.includes('a')) return data.w === HP_WISH_SNACK ? null : { w: data.w };
    if (data.w !== HP_WISH_SNACK || !dcInt(data.a, 0, FR_LIM.gifts - 1)) return null;
    return { w: data.w, a: data.a };
  }
  if (kind === 'sleep') {
    if (!dcKeys(data, ['dog'])) return null;
    const dog = dcDog(data.dog);
    return dog ? { dog } : null;
  }
  return null;
}
// POST /friends/send for a help or a sleepover (the gate open, the friendship checked): one friend_acts row. A help once per (from, to, kind,
// Japan day), a sleepover once per (from, Japan day) to anyone: a repeat is 400 limit (the pre-check, then the unique index for a race).
// To an official account the row is born claimed: the limits hold, nothing is delivered (its yard is everyone's and must not drown)
async function hpSend(env, me, them, body) {
  const data = hpData(body.kind, body.data);
  if (!data) return fail('bad', 400);
  const now = Date.now(), day = dcDay(now);
  // the kind test is written out so each pre-check reads its own partial unique index (a bound kind cannot prove the index's WHERE);
  // test_v233_worker section 11 fails if any of these plans as a SCAN
  const dup = body.kind === 'sleep'
    ? await one(env, "select id from friend_acts where from_id = ?1 and kind = 'sleep' and day = ?2", me.id, day)
    : await one(env, "select id from friend_acts where from_id = ?1 and to_id = ?2 and kind = ?3 and day = ?4 and kind != 'sleep'", me.id, them.user_id, body.kind, day);
  if (dup) return fail('limit', 400);
  const claimed = (await frIsOfficial(env, them.user_id)) ? now : null;
  try {
    const row = await one(env, `insert into friend_acts (to_id, from_id, kind, data, day, created_at, claimed_at) values (?1, ?2, ?3, ?4, ?5, ?6, ?7) returning id`,
      them.user_id, me.id, body.kind, JSON.stringify(data), day, now, claimed);
    if (!row) return fail('limit', 400);
  } catch (e) {
    if (/unique/i.test(String(e && e.message))) return fail('limit', 400);
    throw e;
  }
  return json({ ok: true });
}

/* ---------------- Kind shop (v2.24, V224.md 4): Stripe Checkout with Managed Payments, through fetch (no SDK) ---------------- */
// The catalogue. usd: US cents (Stripe shows the local currency at checkout). once: one live purchase per account. After a full refund the
// items and coins go back; the Supporter Pack is then never for sale again (SHOP_ONCE_EVER), every other one-time item is (owner, 13 Nov 2026). coins: Paw Coins that purchase grants. Must match
// KS_SUP_COINS and KS_ITEMS pack sizes in game/src/52_kindshop.js (v2.24.2: 2,000 / 5,000 / 14,000). old: the pack size of a purchase
// made before v2.24.2 was live everywhere (SHOP_PACKS_AT), which is what the game granted then and what a refund takes back.
// The Stripe price ids come from the SHOP_PRICES secret (JSON): { "supporter": "price_...", ... } or { "supporter": { "price": "price_...", "usd": 499 } }.
// After a price is rotated, keep the old id in "prev" ({ "supporter": { "price": "price_new", "prev": ["price_old"] } }) for at least a day: a
// Checkout opened before the change (open up to 23.5 hours) is still paid at the old price, and the webhook grants only a known price id.
// The game never sends a price: checkout looks the item up here.
const SHOP_ITEMS = {
  supporter: { usd: 499, once: true, coins: 2000 }, tokyo: { usd: 299, once: true }, cozy: { usd: 299, once: true }, nicecity: { usd: 299, once: true }, // nicecity: v2.34 Nice City Sunset (V234.md 5)
  robo: { usd: 199, once: true }, sprinkler: { usd: 99, once: true }, bowl: { usd: 99, once: true }, comfort: { usd: 299, once: true },
  coins_1k: { usd: 99, once: false, coins: 2000, old: 1000 }, coins_3k: { usd: 199, once: false, coins: 5000, old: 3000 }, coins_8k: { usd: 499, once: false, coins: 14000, old: 8000 }
};
// v2.24.2 "Better deals" was live everywhere at 15:57 UTC on 11 Nov 2026 (CHANGELOG, the commit that renamed the live Stripe coin products).
// A coin-pack row created before 16:00 UTC that day is the old size (a few minutes late is the kind side: less is taken back). KS_PACKS_AT in the game.
const SHOP_PACKS_AT = Date.UTC(2026, 10, 11, 16, 0, 0);
const SHOP_TOOLS = ['robo', 'sprinkler', 'bowl'];
const SHOP_ONCE_EVER = ['supporter']; // bought once, ever: a full refund does not put it back on sale (409 refunded). Owner, 13 Nov 2026
const SHOP_TOL = 300; // seconds: a webhook signed more than 5 minutes ago (or ahead) is refused. Stripe signs each retry with a fresh timestamp
const SHOP_EVENT_KEEP_MS = 30 * 864e5; // shop_events rows: 30 days, as long as Stripe keeps an event that can be resent by hand
const SHOP_HOLD_MS = 24 * 60 * 60 * 1000; // the hold lives 24 hours
const SHOP_EXPIRE_MS = 23.5 * 60 * 60 * 1000; // its Checkout Session's expires_at: from the hold's created_at, so the session always ends before its hold
const SHOP_TRY_MS = 60 * 1000; // a hold with no url whose Stripe request is older than this died on the way (a timeout, a killed Worker): retried once
const SHOP_PAUSE_REFUNDS = 2, SHOP_PAUSE_DISPUTES = 1; // refund protection (owner, 14 Nov 2026): this many full refunds, or bank disputes, pause paid items
// the Paw Coins one purchase row of this item grants; at: the row's created_at (a coin pack bought before v2.24.2 is its old size)
const shopCoinBase = (id, at) => {
  const b = SHOP_ITEMS[id]; if (!b || !Number.isInteger(b.coins) || b.coins <= 0) return 0;
  return Number.isInteger(b.old) && Number(at) > 0 && Number(at) < SHOP_PACKS_AT ? b.old : b.coins;
};
const SHOP_OK_URL = 'https://doodledoggo.app/thanks?ok=1', SHOP_NO_URL = 'https://doodledoggo.app/thanks?ok=0';
const SHOP_SID = /^cs_[A-Za-z0-9_]{6,250}$/, SHOP_PI = /^pi_[A-Za-z0-9_]{6,250}$/, SHOP_PRICE = /^price_[A-Za-z0-9_]{4,250}$/;
const shopOpen = (env) => !!env.STRIPE_KEY;
function shopPrices(env) {
  let o = {}; try { o = env.SHOP_PRICES ? JSON.parse(env.SHOP_PRICES) : {}; } catch (e) { o = {}; }
  return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
}
// one catalogue row { id, usd, once, price, prices } (price: the Stripe price id, or null while it is not set up; prices: every id the webhook
// grants for this item, the current one and its "prev" ids), or null for an unknown id
function shopItem(env, id) {
  if (typeof id !== 'string' || !Object.hasOwn(SHOP_ITEMS, id)) return null;
  const P = shopPrices(env), base = SHOP_ITEMS[id], c = Object.hasOwn(P, id) ? P[id] : null;
  const price = typeof c === 'string' ? c : c && typeof c.price === 'string' ? c.price : null;
  const usd = c && typeof c === 'object' && Number.isInteger(c.usd) && c.usd > 0 ? c.usd : base.usd;
  const cur = price && SHOP_PRICE.test(price) ? price : null;
  const prev = c && typeof c === 'object' && Array.isArray(c.prev) ? c.prev.filter((x) => typeof x === 'string' && SHOP_PRICE.test(x)).slice(0, 10) : [];
  return { id, usd, once: base.once, price: cur, prices: (cur ? [cur] : []).concat(prev) };
}
const shopFF = async (env, uid) => { const r = await one(env, `select ${FF_SQL('?1')} as ff`, uid); return !!(r && r.ff); };
// ff on a card or a yard from the game: a boolean (or 0 / 1) when present, then dropped (shopFF decides)
const ffOk = (o) => !o || typeof o !== 'object' || Array.isArray(o) || !Object.hasOwn(o, 'ff') || [true, false, 0, 1].includes(o.ff);
function ffStrip(o) { if (!o || typeof o !== 'object' || Array.isArray(o) || !Object.hasOwn(o, 'ff')) return o; const c = Object.assign({}, o); delete c.ff; return c; }
// one-time ownership. ever: bought at least once, refunded or not (for SHOP_ONCE_EVER only: 409 refunded). live: a purchase that was not
// refunded (409 owned). The Comfort Kit covers its three tools, and all three tools cover the Kit.
async function shopSets(env, uid) {
  const bought = await all(env, 'select distinct item from purchases where user_id = ?1', uid);
  const live = await all(env, 'select distinct item from purchases where user_id = ?1 and refunded_at is null', uid);
  return { ever: new Set(bought.map((r) => r.item)), live: new Set(live.map((r) => r.item)) };
}
// the items whose purchase (or open Checkout) would cover id: the Kit for a tool; for the Kit, the three tools together
const shopCoverers = (id) => (SHOP_TOOLS.includes(id) ? ['comfort'] : id === 'comfort' ? SHOP_TOOLS : []);
function shopCovered(has, id) {
  if (SHOP_TOOLS.includes(id)) return has('comfort');
  return id === 'comfort' && SHOP_TOOLS.every(has);
}
// why this one-time item cannot open a Checkout now: 'owned', 'refunded' (the Supporter Pack after a full refund) or null
async function shopBlocked(env, uid, id) {
  const sets = await shopSets(env, uid);
  if (sets.live.has(id) || shopCovered((t) => sets.live.has(t), id)) return { why: 'owned', sets };
  if (SHOP_ONCE_EVER.includes(id) && sets.ever.has(id)) return { why: 'refunded', sets };
  return { why: null, sets };
}
// The one-way code of an account email for refund protection (owner, 14 Nov 2026): hex SHA-256 of "dd-shop-v1:" + the lowercased, trimmed
// email. Kept in users.shop_hash while the account lives (set at register, filled in for older accounts by tidy() and at checkout), so the
// D1 trigger users_shop_keep (cloudflare/schema_triggers.sql) can keep it as an 'h:' block when a paused account is deleted. tools/shop_flag.sh
// computes the same code. Never change the prefix: every stored 'h:' row would stop matching.
const shopHash = (email) => sha256('dd-shop-v1:' + norm(email));
async function shopHashSet(env, uid, email) {
  try { await run(env, 'update users set shop_hash = ?1 where id = ?2', await shopHash(email), uid); }
  catch (e) { console.error('pawhaven-api shop: users.shop_hash not added yet', String((e && e.message) || e).slice(0, 80)); }
}
// tidy(): fill in users.shop_hash for email accounts made before it existed (rows: { id, email }, 200 at a time)
async function shopHashFill(env, rows) {
  try {
    const st = []; for (const r of rows) st.push(env.DB.prepare('update users set shop_hash = ?1 where id = ?2 and shop_hash is null').bind(await shopHash(r.email), r.id));
    await env.DB.batch(st);
  } catch (e) { console.error('pawhaven-api shop: shop_hash fill', String((e && e.message) || e).slice(0, 80)); }
}
// Refund protection (owner, 14 Nov 2026; V224.md 4.4): true when paid items are paused for this account. A 'block' row in shop_flags for
// the user or its email always pauses (a new account with the same email too); otherwise an 'allow' row for the user, the email or its
// hash lifts the pause; otherwise an 'h:' block (an account with this email was deleted while paused) pauses; otherwise 2 full refunds or
// 1 dispute on this user's purchases pause it. Before cf_api_deploy.sh has added purchases.disputed_at, shop_flags or users.shop_hash,
// the parts it can read still count, so checkout keeps working.
async function shopPaused(env, me) {
  const h = me.email ? await shopHash(me.email) : null;
  const keys = ['u:' + me.id, me.email ? 'e:' + norm(me.email) : 'u:' + me.id, h ? 'h:' + h : 'u:' + me.id];
  let flags = [];
  try { flags = await all(env, 'select key, mode from shop_flags where key in (?1, ?2, ?3)', keys[0], keys[1], keys[2]); }
  catch (e) { console.error('pawhaven-api shop: shop_flags unreadable', String((e && e.message) || e).slice(0, 80)); }
  if (h) { try { await run(env, 'update users set shop_hash = ?1 where id = ?2 and shop_hash is null', h, me.id); } catch (e) { /* users.shop_hash not added yet */ } }
  if (flags.some((f) => f.mode === 'block' && !String(f.key).startsWith('h:'))) return true;
  if (flags.some((f) => f.mode === 'allow')) return false;
  if (flags.some((f) => f.mode === 'block')) return true; // an account with this email was deleted while paused
  let c = null;
  try { c = await one(env, 'select count(refunded_at) as r, count(disputed_at) as d from purchases where user_id = ?1', me.id); }
  catch (e) {
    console.error('pawhaven-api shop: purchases.disputed_at missing, counting refunds only', String((e && e.message) || e).slice(0, 80));
    c = await one(env, 'select count(refunded_at) as r, 0 as d from purchases where user_id = ?1', me.id);
  }
  return !!c && (Number(c.r) >= SHOP_PAUSE_REFUNDS || Number(c.d) >= SHOP_PAUSE_DISPUTES);
}
async function shopFreshHold(env, uid, item) {
  const row = await one(env, 'select session_id, url, created_at, tried_at, nonce from shop_holds where user_id = ?1 and item = ?2', uid, item);
  if (!row) return null;
  if (Date.now() - Number(row.created_at) > SHOP_HOLD_MS) {
    await run(env, 'delete from shop_holds where user_id = ?1 and item = ?2 and created_at = ?3', uid, item, row.created_at);
    return null;
  }
  return row;
}
const shopHoldUrl = (h) => !!h && typeof h.url === 'string' && /^https:\/\//.test(h.url);
const shopHoldTried = (h) => Number(h.tried_at) || Number(h.created_at) || 0;
// drop the hold for this one Checkout Session (paid, refunded, expired or failed), never a newer hold of the same item that is still being made
async function shopRelease(env, uid, item, sid) {
  if (typeof uid !== 'string' || !uid || typeof item !== 'string' || !item || typeof sid !== 'string' || !sid) return;
  await run(env, 'delete from shop_holds where user_id = ?1 and item = ?2 and session_id = ?3', uid, item, sid);
}
// A Comfort Kit Checkout left open (or the three tool Checkouts) would block a tool (or the Kit) for 24 hours. Before the new Checkout,
// each conflicting open hold is closed: its Stripe session is expired (POST /v1/checkout/sessions/:id/expire), then the hold goes.
// Returns null when nothing blocks any more, 'pending' when the other Checkout was paid and its webhook has not landed yet, 'busy' otherwise.
async function shopClearConflicts(env, uid, id, live) {
  const openNow = async () => new Set((await all(env, 'select item from shop_holds where user_id = ?1 and created_at > ?2', uid, Date.now() - SHOP_HOLD_MS)).map((r) => r.item));
  const open0 = await openNow();
  if (!shopCovered((t) => live.has(t) || open0.has(t), id)) return null; // nothing blocks: an open Robo Scoop Checkout stays open when the Kit is tapped
  for (const t of shopCoverers(id)) {
    if (!open0.has(t)) continue;
    if (live.has(t)) continue;
    const h = await shopFreshHold(env, uid, t); if (!h) continue;
    if (!h.session_id) {
      if (Date.now() - shopHoldTried(h) < SHOP_TRY_MS) return 'busy'; // that Checkout is being made right now
      await run(env, 'delete from shop_holds where user_id = ?1 and item = ?2 and created_at = ?3 and session_id is null', uid, t, h.created_at); // never shown to anyone
      continue;
    }
    let st = null;
    try {
      const x = await shopStripe(env, '/checkout/sessions/' + encodeURIComponent(h.session_id) + '/expire', {});
      st = x.ok && x.data ? x.data.status : null;
      if (st !== 'expired') { const g = await shopStripe(env, '/checkout/sessions/' + encodeURIComponent(h.session_id), null); st = g.ok && g.data ? g.data.status : null; }
    } catch (e) { st = null; }
    if (st === 'expired') { await shopRelease(env, uid, t, h.session_id); continue; }
    if (st === 'complete') return 'pending'; // paid: the purchase arrives with its webhook
    return 'busy';
  }
  const open1 = await openNow();
  return shopCovered((t) => live.has(t) || open1.has(t), id) ? 'pending' : null;
}
// a fresh hold's nonce: random, so two holds of one item made in the same millisecond never share an Idempotency-Key
const shopNonce = () => hex(crypto.getRandomValues(new Uint8Array(8)));
// the Idempotency-Key of a hold: ks_<user>_<item>_<created_at>_<nonce>. A hold from before the nonce column keeps its old key (no nonce part),
// so a retry of it still gets its own session back.
const shopKey = (uid, item, h) => 'ks_' + uid + '_' + item + '_' + Number(h.created_at) + (h.nonce ? '_' + h.nonce : '');
// one Stripe Checkout for this hold (h: { created_at, nonce }). A retry of a hold whose first request died sends the same Idempotency-Key and the
// same expires_at (both from the hold), so Stripe gives that same session back. Stripe 409 (the same key still in flight): the hold stays and
// the tap is busy (the next tap after a minute retries it). Any other failure (Stripe says no, a network error, a timeout) deletes the hold,
// so the next tap starts clean.
async function shopCreate(env, me, it, h, tried) {
  const at = Number(h.created_at), nonce = h.nonce || null;
  let r = null;
  try {
    r = await shopStripe(env, '/checkout/sessions', {
      mode: 'payment', 'line_items[0][price]': it.price, 'line_items[0][quantity]': 1,
      'managed_payments[enabled]': env.SHOP_MANAGED === '0' ? undefined : 'true', // Stripe as merchant of record (docs.stripe.com/payments/managed-payments/set-up)
      client_reference_id: me.id, 'metadata[item]': it.id, 'metadata[user]': me.id, customer_email: me.email,
      expires_at: Math.floor((at + SHOP_EXPIRE_MS) / 1000), // ends before its 24-hour hold, so the hold never outlives a payable session
      success_url: env.SHOP_SUCCESS_URL || SHOP_OK_URL, cancel_url: env.SHOP_CANCEL_URL || SHOP_NO_URL
    }, { 'Idempotency-Key': shopKey(me.id, it.id, h) });
  } catch (e) { r = { ok: false, status: 0, data: null, err: String((e && e.message) || e).slice(0, 80) }; }
  const url = r.data && r.data.url;
  const sid = r.data && typeof r.data.id === 'string' && SHOP_SID.test(r.data.id) ? r.data.id : null;
  if (!r.ok || typeof url !== 'string' || !/^https:\/\//.test(url)) {
    console.error('pawhaven-api shop: checkout', r.status, (r.data && r.data.error && r.data.error.code) || r.err || '');
    if (r.status === 409) return fail('busy', 503); // the first request with this key is still running at Stripe: keep the hold, it answers soon
    await run(env, "delete from shop_holds where user_id = ?1 and item = ?2 and created_at = ?3 and coalesce(nonce, '') = ?4 and url is null and tried_at = ?5", me.id, it.id, at, nonce || '', tried);
    return fail('busy', 503);
  }
  await run(env, "update shop_holds set session_id = ?1, url = ?2 where user_id = ?3 and item = ?4 and created_at = ?5 and coalesce(nonce, '') = ?6", sid, url, me.id, it.id, at, nonce || '');
  return json({ url });
}
// review 13 Nov (race): the purchase can land between the ownership check and the hold read (the paid webhook inserts the purchase, then
// releases the hold), so a tap would find no hold and open a second Checkout. Checked again once this tap holds the item: if it is now owned
// (or, for the Supporter Pack, ever bought), the hold this tap made (no url yet) goes and the tap gets 409, not a second Checkout.
async function shopRecheck(env, me, it, h) {
  if (!it.once) return null;
  const b = await shopBlocked(env, me.id, it.id);
  if (!b.why) return null;
  await run(env, "delete from shop_holds where user_id = ?1 and item = ?2 and created_at = ?3 and coalesce(nonce, '') = ?4 and url is null", me.id, it.id, Number(h.created_at), h.nonce || '');
  return fail(b.why, 409);
}
// GET /shop/owned rows, oldest first. coins is what that row grants (a coin pack from before v2.24.2 its old size). A one-time coin grant (the
// Supporter Pack) sits on one row only: the oldest one not refunded, else the oldest. So a second paid session adds none, a fresh device that
// restores gets the 2,000 from the live row, and a refund of every row takes back the one grant. Each coin-pack row carries its own coins.
function shopPurchaseView(rows) {
  const carrier = {};
  for (const r of rows) {
    if (!shopCoinBase(r.item) || !SHOP_ITEMS[r.item].once) continue;
    const c = carrier[r.item];
    if (!c || (c.refunded_at != null && r.refunded_at == null)) carrier[r.item] = r; // rows come oldest first: the first live row wins, else the first
  }
  return rows.map((r) => {
    const base = shopCoinBase(r.item, r.created_at);
    const coins = !base ? 0 : SHOP_ITEMS[r.item].once ? (carrier[r.item] === r ? base : 0) : base;
    return { id: r.id, item: r.item, at: Number(r.created_at) || 0, refunded: r.refunded_at != null, coins };
  });
}
// form encoding for the Stripe API (nested keys written out, e.g. line_items[0][price]); undefined values are left out
const shopForm = (o) => Object.keys(o).filter((k) => o[k] !== undefined && o[k] !== null).map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(String(o[k]))).join('&');
// form null: a GET (path carries its own query string)
async function shopStripe(env, path, form, extra) {
  const f = env.STRIPE_FETCH || fetch; // tests pass a fake: they never reach the real Stripe
  const h = { Authorization: 'Bearer ' + env.STRIPE_KEY };
  if (form) h['Content-Type'] = 'application/x-www-form-urlencoded';
  if (env.STRIPE_VERSION) h['Stripe-Version'] = env.STRIPE_VERSION; // else the account's default API version (Managed Payments: 2025-03-31.basil or later)
  if (extra) Object.keys(extra).forEach((k) => { if (extra[k]) h[k] = extra[k]; });
  const r = await f('https://api.stripe.com/v1' + path, form ? { method: 'POST', headers: h, body: shopForm(form) } : { method: 'GET', headers: h });
  let data = null; try { data = await r.json(); } catch (e) { data = null; }
  return { ok: r.ok, status: r.status, data };
}
// Stripe-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256 of `${t}.${raw}` with the endpoint's signing secret>[,v1=...]. -> true, 'stale' or false
async function shopSigOk(env, raw, header) {
  if (typeof header !== 'string' || header.length > 2000) return false;
  let t = null; const v1 = [];
  for (const part of header.split(',')) {
    const i = part.indexOf('='); if (i < 0) continue;
    const k = part.slice(0, i).trim(), v = part.slice(i + 1).trim();
    if (k === 't' && /^\d{1,12}$/.test(v)) t = v; else if (k === 'v1' && /^[0-9a-f]{64}$/.test(v)) v1.push(v);
  }
  if (!t || !v1.length) return false;
  const key = await crypto.subtle.importKey('raw', enc.encode(env.STRIPE_WEBHOOK_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const want = hex(await crypto.subtle.sign('HMAC', key, enc.encode(t + '.' + raw)));
  let good = false; for (const s of v1) if (same(s, want)) good = true; // constant time, and every candidate is checked
  if (!good) return false;
  return Math.abs(Date.now() / 1000 - Number(t)) <= SHOP_TOL ? true : 'stale';
}
// true when this Stripe event id was already finished. A missing shop_events table (schema not applied yet) is "not seen", so the event still runs.
async function shopEventSeen(env, eid) {
  try { return !!(await one(env, 'select id from shop_events where id = ?1', eid)); }
  catch (e) { return false; }
}
async function shopEventNote(env, eid, type) {
  if (!eid) return;
  try { await run(env, 'insert into shop_events (id, type, at) values (?1, ?2, ?3) on conflict(id) do nothing', eid, String(type || '').slice(0, 80), Date.now()); }
  catch (e) { console.error('pawhaven-api shop: shop_events', String((e && e.message) || e).slice(0, 80)); }
}
// GET the Checkout Session from Stripe, with its line items. The webhook body is not what we grant from.
async function shopFetchSession(env, sid) {
  return shopStripe(env, '/checkout/sessions/' + encodeURIComponent(sid) + '?expand[]=line_items', null);
}
// The Price id of a session's one line item ('' when there is none)
const shopLinePrice = (line) => (line && typeof line.price === 'string' ? line.price : line && line.price && typeof line.price.id === 'string' ? line.price.id : '');
// A paid session Stripe returned -> { v } to grant, or { why } when it must not be granted. v: { id, item, uid, pi, amount, currency }.
// The grant needs one line item, quantity 1, a Price id known for metadata.item (shopItem().prices), amount_total above 0, and
// client_reference_id equal to metadata.user. A 100% coupon would be payment_status no_payment_required (and Checkout here takes no codes), so
// amount_total 0 on a paid session is not expected: it goes to review too.
function shopPaidCheck(env, cs, sid) {
  if (!cs || typeof cs !== 'object' || cs.id !== sid) return { why: 'session_id' };
  const md = cs.metadata && typeof cs.metadata === 'object' ? cs.metadata : {};
  const it = shopItem(env, md.item);
  if (!it) return { why: 'item' };
  const uid = cs.client_reference_id;
  if (typeof uid !== 'string' || !uid || uid.length > 64 || (md.user && md.user !== uid)) return { why: 'user' };
  const lines = cs.line_items && Array.isArray(cs.line_items.data) ? cs.line_items.data : null;
  if (!lines || lines.length !== 1) return { why: 'lines' };
  if (Number(lines[0] && lines[0].quantity) !== 1) return { why: 'quantity' };
  if (!it.prices.includes(shopLinePrice(lines[0]))) return { why: 'price' };
  if (!Number.isInteger(cs.amount_total) || cs.amount_total <= 0) return { why: 'amount' };
  let pi = null;
  if (typeof cs.payment_intent === 'string' && SHOP_PI.test(cs.payment_intent)) pi = cs.payment_intent;
  else if (cs.payment_intent && typeof cs.payment_intent === 'object' && typeof cs.payment_intent.id === 'string' && SHOP_PI.test(cs.payment_intent.id)) pi = cs.payment_intent.id;
  return { v: { id: cs.id, item: it.id, uid, pi, amount: cs.amount_total, currency: typeof cs.currency === 'string' ? cs.currency.slice(0, 8) : null } };
}
// A paid session that cannot be granted: kept in shop_review for the owner (V224.md 4.5), never dropped quietly, and the player's hold on it is
// released so the shop does not stay on "pending". false when the row could not be written (no shop_review table yet): the caller answers 502
// so Stripe retries until the schema is in.
async function shopReview(env, cs, sid, why) {
  const md = cs && cs.metadata && typeof cs.metadata === 'object' ? cs.metadata : {};
  const str = (x, n) => (typeof x === 'string' ? x.slice(0, n) : null);
  const lines = cs && cs.line_items && Array.isArray(cs.line_items.data) ? cs.line_items.data : [];
  const uid = str(cs && cs.client_reference_id, 64), item = str(md.item, 40);
  const pi = typeof (cs && cs.payment_intent) === 'string' ? cs.payment_intent : cs && cs.payment_intent && typeof cs.payment_intent.id === 'string' ? cs.payment_intent.id : null;
  console.error('pawhaven-api shop: a paid session needs review', sid.slice(0, 60), why);
  try {
    await run(env, `insert into shop_review (id, user_id, item, price, quantity, amount, currency, payment_intent, reason, created_at) values (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
      on conflict(id) do nothing`, sid, uid, item, str(shopLinePrice(lines[0]), 120) || null, lines.length === 1 && Number.isInteger(lines[0] && lines[0].quantity) ? lines[0].quantity : null,
      Number.isInteger(cs && cs.amount_total) ? cs.amount_total : null, str(cs && cs.currency, 8), str(pi, 120), why, Date.now());
  } catch (e) { console.error('pawhaven-api shop: shop_review not writable', String((e && e.message) || e).slice(0, 80)); return false; }
  for (const u of new Set([uid, str(md.user, 64)])) if (u && item) await shopRelease(env, u, item, sid);
  return true;
}
// POST /shop/webhook: no session, no CORS (Stripe calls it server to server). 200 only after the work is stored (or the event is one it does not grant).
// A 502 leaves shop_events empty so Stripe's retry is processed. A second delivery of the same event.id is a no-op.
async function shopWebhook(req, env) {
  if (!shopOpen(env) || !env.STRIPE_WEBHOOK_SECRET) return fail('shop_closed', 503);
  const raw = await req.text();
  if (raw.length > MAX_BODY) return fail('too_big', 413);
  const sig = await shopSigOk(env, raw, req.headers.get('Stripe-Signature'));
  if (sig === 'stale') return fail('stale', 400);
  if (sig !== true) return fail('bad_signature', 400);
  let ev; try { ev = JSON.parse(raw); } catch (e) { return fail('bad_json', 400); }
  const o = ev && ev.data && ev.data.object, type = String((ev && ev.type) || '');
  const eid = ev && typeof ev.id === 'string' && /^[A-Za-z0-9_]{1,255}$/.test(ev.id) ? ev.id : '';
  if (eid && await shopEventSeen(env, eid)) return json({ received: true }); // already finished: the purchase row is in place
  const ack = async () => { await shopEventNote(env, eid, type); return json({ received: true }); };
  if (!o || typeof o !== 'object') return ack();
  if (type === 'checkout.session.completed' || type === 'checkout.session.async_payment_succeeded') {
    const sid = typeof o.id === 'string' ? o.id : '';
    if (!SHOP_SID.test(sid)) { console.error('pawhaven-api shop: a paid session the Worker cannot place', sid.slice(0, 40) || '?'); return ack(); }
    if (o.payment_status !== 'paid') return ack(); // a delayed method: checkout.session.async_payment_succeeded follows when it is paid
    let got = null;
    try { got = await shopFetchSession(env, sid); }
    catch (e) { console.error('pawhaven-api shop: session read failed', String((e && e.message) || e).slice(0, 80)); return fail('stripe_error', 502); } // Stripe retries; the event is not marked done
    // Any failed read, including 429 and a short 404, must not be marked done.
    if (!got || !got.ok || !got.data) { console.error('pawhaven-api shop: session read failed', got && got.status); return fail('stripe_error', 502); }
    const cs = got.data;
    if (cs.payment_status !== 'paid') { console.error('pawhaven-api shop: the event says paid, Stripe says', String(cs.payment_status).slice(0, 30)); return ack(); }
    const c = shopPaidCheck(env, cs, sid);
    if (!c.v) return (await shopReview(env, cs, sid, c.why)) ? ack() : fail('review_unwritable', 502);
    const v = c.v;
    // idempotent on the session id: Stripe retries, and completed and async_payment_succeeded can both arrive for one session.
    // refunded_at (a refund got here first) and disputed_at are kept.
    await run(env, `insert into purchases (id, user_id, item, amount, currency, payment_intent, created_at, refunded_at) values (?1, ?2, ?3, ?4, ?5, ?6, ?7, null)
      on conflict(id) do update set payment_intent = coalesce(purchases.payment_intent, excluded.payment_intent)`,
      v.id, v.uid, v.item, v.amount, v.currency, v.pi, Date.now());
    await shopRelease(env, v.uid, v.item, v.id); // this Checkout is finished; a coin pack can open another, a one-time item is now owned
    return ack(); // 200 only after the purchase row is written
  }
  if (type === 'checkout.session.expired' || type === 'checkout.session.async_payment_failed') { // that Checkout cannot be paid any more: its hold goes
    const md = o.metadata && typeof o.metadata === 'object' ? o.metadata : {}, uid = o.client_reference_id;
    if (typeof o.id === 'string' && SHOP_SID.test(o.id) && shopItem(env, md.item) && typeof uid === 'string' && uid && uid.length <= 64 && (!md.user || md.user === uid)) await shopRelease(env, uid, md.item, o.id);
    return ack();
  }
  if (type === 'charge.refunded') { // a full refund only (charge.refunded true): a partial refund keeps the item
    const pi = typeof o.payment_intent === 'string' && SHOP_PI.test(o.payment_intent) ? o.payment_intent : null;
    if (!pi || o.refunded !== true) return ack();
    const t = Date.now();
    const had = await all(env, 'select id, user_id, item from purchases where payment_intent = ?1', pi);
    await run(env, 'update purchases set refunded_at = ?1 where payment_intent = ?2 and refunded_at is null', t, pi);
    for (const row of had) await shopRelease(env, row.user_id, row.item, row.id); // only this session's hold; a newer coin-pack Checkout stays
    if (had.length) return ack();
    // v2.24.1: the refund came before its checkout.session.completed (Stripe does not promise an order). Look the session up and
    // write the purchase already refunded, so the completed event that follows (an upsert that keeps refunded_at) gives nothing.
    const r = await shopStripe(env, '/checkout/sessions?limit=1&payment_intent=' + encodeURIComponent(pi), null);
    if (!r.ok) { console.error('pawhaven-api shop: a refund before its purchase, and the session lookup failed', r.status); return fail('stripe_error', 502); } // Stripe retries
    const cs = r.data && Array.isArray(r.data.data) ? r.data.data[0] : null, md = cs && cs.metadata && typeof cs.metadata === 'object' ? cs.metadata : {}, uid = cs && cs.client_reference_id;
    if (!cs || typeof cs.id !== 'string' || !SHOP_SID.test(cs.id) || !shopItem(env, md.item) || typeof uid !== 'string' || !uid || uid.length > 64 || (md.user && md.user !== uid)) return ack(); // not a shop session
    await run(env, `insert into purchases (id, user_id, item, amount, currency, payment_intent, created_at, refunded_at) values (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
      on conflict(id) do update set payment_intent = coalesce(purchases.payment_intent, excluded.payment_intent), refunded_at = coalesce(purchases.refunded_at, excluded.refunded_at)`,
      cs.id, uid, md.item, Number.isInteger(cs.amount_total) ? cs.amount_total : null, typeof cs.currency === 'string' ? cs.currency.slice(0, 8) : null, pi, t, t);
    await shopRelease(env, uid, md.item, cs.id);
    return ack();
  }
  if (type === 'charge.dispute.created') { // refund protection (owner, 14 Nov 2026; V224.md 4.4): a bank dispute pauses paid items for that account. The items stay
    const pi = typeof o.payment_intent === 'string' && SHOP_PI.test(o.payment_intent) ? o.payment_intent : null;
    if (!pi) { console.error('pawhaven-api shop: a dispute without a payment_intent', typeof o.id === 'string' ? o.id.slice(0, 40) : '?'); return ack(); }
    const t = Date.now();
    const had = await all(env, 'select id from purchases where payment_intent = ?1', pi);
    await run(env, 'update purchases set disputed_at = ?1 where payment_intent = ?2 and disputed_at is null', t, pi);
    if (had.length) return ack();
    // the dispute came before its checkout.session.completed: the purchase is written now with disputed_at, and the completed upsert keeps it
    const r = await shopStripe(env, '/checkout/sessions?limit=1&payment_intent=' + encodeURIComponent(pi), null);
    if (!r.ok) { console.error('pawhaven-api shop: a dispute before its purchase, and the session lookup failed', r.status); return fail('stripe_error', 502); } // Stripe retries
    const cs = r.data && Array.isArray(r.data.data) ? r.data.data[0] : null, md = cs && cs.metadata && typeof cs.metadata === 'object' ? cs.metadata : {}, uid = cs && cs.client_reference_id;
    if (!cs || typeof cs.id !== 'string' || !SHOP_SID.test(cs.id) || !shopItem(env, md.item) || typeof uid !== 'string' || !uid || uid.length > 64 || (md.user && md.user !== uid)) return ack(); // not a shop session
    await run(env, `insert into purchases (id, user_id, item, amount, currency, payment_intent, created_at, refunded_at, disputed_at) values (?1, ?2, ?3, ?4, ?5, ?6, ?7, null, ?7)
      on conflict(id) do update set payment_intent = coalesce(purchases.payment_intent, excluded.payment_intent), disputed_at = coalesce(purchases.disputed_at, excluded.disputed_at)`,
      cs.id, uid, md.item, Number.isInteger(cs.amount_total) ? cs.amount_total : null, typeof cs.currency === 'string' ? cs.currency.slice(0, 8) : null, pi, t);
    await shopRelease(env, uid, md.item, cs.id);
    return ack();
  }
  return ack();
}

/* ---------------- Gift codes (v2.25.5, PROMO.md; owner, 16 Nov 2026) ----------------
   promo_codes rows are made by hand with tools/promo.sh (D1 API), never by the game. Nothing here is paid. The game sends only the code typed.
   A code compares upper case with spaces and dashes left out (full-width letters from a phone keyboard count as plain ones). Unknown, expired,
   not yet started and disabled codes all answer the same 'unknown', so codes cannot be probed by their answers. */
const PROMO_COIN_MAX = 500; // the most Paw Coins one code can give, whatever its row says (walks stay the main income); tools/promo.sh refuses more
const PROMO_ITEMS_MAX = 6, PROMO_TREATS_MAX = 6, PROMO_TREAT_Q = 10, PROMO_NAME = 60; // a reward's size: item names, treat kinds, each treat's count, a name's length
const PROMO_KEY = /^[A-Z0-9]{4,40}$/;
const PROMO_MAX_U = 10, PROMO_MAX_IP = 30; // redeem attempts an hour, per account and per IP; every attempt counts, a miss too
function promoNorm(s) {
  if (typeof s !== 'string' || s.length > 80) return '';
  const k = s.normalize('NFKC').toUpperCase().replace(/[\s\-_.‐-―−ー・－]/g, '');
  return PROMO_KEY.test(k) ? k : '';
}
const promoName = (n) => typeof n === 'string' && n.length > 0 && n.length <= PROMO_NAME && !/[\u0000-\u001f<>]/.test(n);
// a reward as the game may see it: { items, coins, treats }, coins clamped to PROMO_COIN_MAX; null when the JSON is broken or empty
function promoReward(text) {
  let r = null; try { r = typeof text === 'string' ? JSON.parse(text) : text; } catch (e) { return null; }
  if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
  const items = [...new Set((Array.isArray(r.items) ? r.items : []).filter(promoName))].slice(0, PROMO_ITEMS_MAX);
  const coins = Math.max(0, Math.min(PROMO_COIN_MAX, Math.floor(Number(r.coins) || 0)));
  const treats = {};
  if (r.treats && typeof r.treats === 'object' && !Array.isArray(r.treats)) {
    for (const k of Object.keys(r.treats)) { const q = Math.floor(Number(r.treats[k]) || 0); if (promoName(k) && q > 0 && Object.keys(treats).length < PROMO_TREATS_MAX) treats[k] = Math.min(PROMO_TREAT_Q, q); }
  }
  return items.length || coins || Object.keys(treats).length ? { items, coins, treats } : null;
}
const promoAcct = (me) => !!me && !me.guest && !!me.email; // signed-in cloud-save accounts only (an email account), like the Kind shop

/* ---------------- routes ---------------- */
const ROUTES = {
  'POST /guest': { auth: false, async fn({ env, ip }) {
    if (await limited(env, 'guest:' + ip, 60, 3600)) return fail('rate_limited', 429);
    const u = { id: crypto.randomUUID(), email: null, guest: 1 };
    await run(env, 'insert into users (id, email, created_at, guest) values (?1, null, ?2, 1)', u.id, Date.now());
    return json({ token: await newSession(env, u.id), user: pub(u) });
  } },

  'POST /register': { async fn({ env, ip, body, me }) {
    const email = norm(body.email), pw = body.password;
    if (!EMAIL_NEW.test(email) || email.length > 254) return fail('invalid_email', 400); // stricter than EMAIL: only new addresses
    if (pwBad(pw)) return fail('weak_password', 400);
    if (await limited(env, 'reg:' + ip, 10, 3600)) return fail('rate_limited', 429);
    if (await one(env, 'select id from users where email = ?1', email)) return fail('email_exists', 409);
    const h = await newHash(pw);
    try {
      if (me && me.guest && !body.fresh) { // the guest becomes the account: same user id, same save
        await env.DB.batch([
          env.DB.prepare('update users set email = ?1, pw_hash = ?2, pw_salt = ?3, guest = 0 where id = ?4 and guest = 1').bind(email, h.hash, h.salt, me.id),
          env.DB.prepare('delete from sessions where token_hash = ?1').bind(me.th)
        ]);
        await shopHashSet(env, me.id, email);
        return json({ token: await newSession(env, me.id), user: { id: me.id, email: mailMask(email), guest: false }, upgraded: true });
      }
      const id = crypto.randomUUID();
      await run(env, 'insert into users (id, email, pw_hash, pw_salt, created_at, guest) values (?1, ?2, ?3, ?4, ?5, 0)', id, email, h.hash, h.salt, Date.now());
      await shopHashSet(env, id, email);
      return json({ token: await newSession(env, id), user: { id, email: mailMask(email), guest: false }, upgraded: false });
    } catch (e) {
      if (/unique/i.test(String(e && e.message))) return fail('email_exists', 409);
      throw e;
    }
  } },

  'POST /login': { auth: false, async fn({ env, ip, body }) {
    const email = norm(body.email), pw = body.password;
    if (!EMAIL.test(email) || typeof pw !== 'string' || !pw || pw.length > PW_MAX) return fail('invalid_credentials', 401);
    const ek = await sha256(email);
    if ((await limited(env, 'login:' + ip, 30, 600)) || (await limited(env, 'login:' + ek, 10, 600)) || (await limited(env, 'login:d:' + ek, 100, 86400))) return fail('rate_limited', 429);
    const u = await one(env, 'select * from users where email = ?1', email);
    if (u && u.pw_hash) {
      if (!same(await pbkdf2(pw, u.pw_salt), u.pw_hash)) return fail('invalid_credentials', 401);
      return json({ token: await newSession(env, u.id), user: pub(u) });
    }
    await pbkdf2(pw, DUMMY_SALT); // the same work as a wrong password, so the time does not tell whether the email has an account
    return fail('invalid_credentials', 401); // an unknown email, or an old login with no password here: wrong email or password
  } },

  'POST /migrate': { auth: false, async fn() { return fail('gone', 410); } }, // v2.9.1: Supabase is gone, nothing carries over any more

  'POST /forgot': { auth: false, async fn({ env, ctx, ip, body }) {
    const email = norm(body.email);
    if (!EMAIL.test(email) || email.length > 254) return fail('invalid_email', 400);
    if (!mailOn(env)) return json({ ok: true, mail: false }); // no email service set up yet: the game says so
    if (await limited(env, 'forgot:' + ip, 10, 3600)) return fail('rate_limited', 429);
    const now = Date.now(), dayKey = 'mail:r:' + new Date(now).toISOString().slice(0, 10), dayMax = mailResetDay(env, now);
    if (await usedUp(env, dayKey, dayMax)) { // the day's code mails are used up: say so, the same for every email, and count nothing
      console.error('pawhaven-api mail budget used');
      return json({ ok: true, mail: false });
    }
    const answer = json({ ok: true, mail: true }); // the same answer whether or not the email has an account
    const k = await sha256(email);
    if ((await limited(env, 'forgot:' + k, 5, 3600)) || (await limited(env, 'forgot:d:' + k, 8, 86400))) return answer; // quietly: at most 5 codes an hour and 8 a day per email
    // Every email gets a code row, with or without an account, so /reset-code answers the same for both (only accounts get the mail).
    // A new code replaces the old one. Only a salted SHA-256 of the code is kept.
    const code = code6(), salt = hex(rnd(16));
    await run(env, `insert into reset_codes (k, code_hash, salt, created_at, expires_at, tries) values (?1, ?2, ?3, ?4, ?5, 0)
      on conflict(k) do update set code_hash = excluded.code_hash, salt = excluded.salt, created_at = excluded.created_at, expires_at = excluded.expires_at, tries = 0`,
      k, await sha256(salt + ':' + code), salt, now, now + RESET_MS);
    const u = await one(env, 'select id from users where email = ?1 and guest = 0', email);
    if (u) { // the mail goes out after the answer, so an email with an account isn't answered any slower (tests set MAIL_WAIT to see it at once).
      // The day's code mails have their own budget (MAIL_RESET_DAY), so neither the letters nor their confirmations can use it up
      const sent = (async () => {
        if (!EMAIL_NEW.test(email)) return; // no mail can go to it: it takes no place
        if (await limited(env, dayKey, dayMax, 2 * 86400)) return;
        await sendMail(env, email, codeMail(code));
      })().catch((e) => { console.error('pawhaven-api mail', (e && e.message) || 'failed'); });
      if (ctx && ctx.waitUntil && !env.MAIL_WAIT) ctx.waitUntil(sent); else await sent;
    }
    return answer;
  } },

  'POST /reset-code': { auth: false, async fn({ env, ip, body }) {
    const email = norm(body.email), code = String(body.code == null ? '' : body.code).replace(/\s+/g, ''), pw = body.password;
    if (!EMAIL.test(email) || email.length > 254) return fail('invalid_email', 400);
    if (pwBad(pw)) return fail('weak_password', 400); // checked first: a short password costs no try
    if (!/^\d{6}$/.test(code)) return fail('wrong_code', 400, { left: null }); // not six digits: a typo, costs no try
    const k = await sha256(email);
    if (await limited(env, 'code:' + ip, 30, 600)) return fail('rate_limited', 429);
    const now = Date.now();
    // every check takes a try first (atomically), so racing requests still get at most 5 between them
    const r = await one(env, 'update reset_codes set tries = tries + 1 where k = ?1 and expires_at > ?2 and tries < ?3 returning code_hash, salt, tries', k, now, CODE_TRIES);
    if (!r) { // no live code: this try can never succeed, so it counts against no limit of the email
      const d = await one(env, 'select expires_at from reset_codes where k = ?1', k);
      return fail(d && d.expires_at > now ? 'too_many_tries' : 'expired', 400);
    }
    // per email, tries at a live code: 20 an hour, 10 a day and 20 a week, whatever the address they come from (each code also dies after CODE_TRIES wrong ones)
    if ((await limited(env, 'code:' + k, 20, 3600)) || (await limited(env, 'code:d:' + k, 10, 86400)) || (await limited(env, 'code:w:' + k, 20, 7 * 86400))) {
      await run(env, 'update reset_codes set tries = tries - 1 where k = ?1 and code_hash = ?2 and tries > 0', k, r.code_hash); // refused before the compare: the code keeps its try
      return fail('rate_limited', 429);
    }
    if (!same(await sha256(r.salt + ':' + code), r.code_hash)) return fail(r.tries >= CODE_TRIES ? 'too_many_tries' : 'wrong_code', 400, { left: CODE_TRIES - r.tries });
    if (!(await one(env, 'delete from reset_codes where k = ?1 and code_hash = ?2 returning k', k, r.code_hash))) return fail('expired', 400); // single use
    const u = await one(env, 'select id from users where email = ?1 and guest = 0', email);
    if (!u) return fail('expired', 400);
    const h = await newHash(pw);
    await env.DB.batch([
      env.DB.prepare('update users set pw_hash = ?1, pw_salt = ?2 where id = ?3').bind(h.hash, h.salt, u.id),
      env.DB.prepare('delete from sessions where user_id = ?1').bind(u.id), // a new password logs every device out
      env.DB.prepare('delete from resets where user_id = ?1').bind(u.id)
    ]);
    const nu = await one(env, 'select * from users where id = ?1', u.id);
    return json({ token: await newSession(env, u.id), user: pub(nu) }); // and this device logs straight in
  } },

  // v2.8.2 emailed links (30 minutes each, none sent since v2.9.2): every one has expired, so the route only says so, as it did for them
  'POST /reset': { auth: false, async fn({ body }) { return fail(pwBad(body.password) ? 'weak_password' : 'expired', 400); } },

  'POST /logout': { async fn({ env, me }) {
    if (me) await run(env, 'delete from sessions where token_hash = ?1', me.th);
    return json({ ok: true });
  } },

  'POST /logout/all': { auth: true, async fn({ env, me }) { // "Log out on all devices": this one too
    if (me.guest) return fail('no_account', 403); // a guest's token is its only way back to its cloud copy
    if (await limited(env, 'loa:' + me.id, 10, 3600)) return fail('rate_limited', 429);
    await run(env, 'delete from sessions where user_id = ?1', me.id);
    return json({ ok: true });
  } },

  'GET /me': { auth: true, async fn({ me }) { return json({ user: pub(me) }); } },

  'POST /password': { auth: true, async fn({ env, body, me }) {
    if (me.guest) return fail('no_account', 403);
    const cur = body.current, pw = body.password;
    if (typeof cur !== 'string' || !cur || cur.length > PW_MAX) return fail('invalid_credentials', 400); // 400, not 401: the session is still good. 401 would log this device out.
    if (pwBad(pw)) return fail('weak_password', 400); // a short new password costs no try and changes nothing
    if (await limited(env, 'pw:' + me.id, 10, 3600)) return fail('rate_limited', 429);
    const u = await one(env, 'select pw_hash, pw_salt from users where id = ?1', me.id);
    if (!u || !u.pw_hash || !same(await pbkdf2(cur, u.pw_salt), u.pw_hash)) return fail('invalid_credentials', 400); // wrong current password: every session stays
    const h = await newHash(pw);
    await env.DB.batch([
      env.DB.prepare('update users set pw_hash = ?1, pw_salt = ?2 where id = ?3').bind(h.hash, h.salt, me.id),
      env.DB.prepare('delete from sessions where user_id = ?1 and token_hash != ?2').bind(me.id, me.th) // other devices lose the old password's sessions. This device keeps its token.
    ]);
    return json({ ok: true });
  } },

  'GET /save': { auth: true, async fn({ env, url, me }) {
    if (url.searchParams.get('meta')) {
      const r = await one(env, 'select rev, changed_at from saves where user_id = ?1', me.id);
      return json({ save: r ? { rev: r.rev, changed_at: r.changed_at } : null });
    }
    const r = await one(env, 'select data, rev, changed_at, device, updated_at from saves where user_id = ?1', me.id);
    if (!r) return json({ save: null });
    // the stored JSON goes out as it is, so the game gets back exactly the text it saved
    return new Response(`{"save":{"data":${r.data},"rev":${r.rev | 0},"changed_at":${JSON.stringify(r.changed_at)},"device":${JSON.stringify(r.device || null)},"updated_at":${JSON.stringify(r.updated_at)}}}`,
      { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  } },

  'PUT /save': { auth: true, async fn({ env, body, me }) {
    const d = body.data, rev = body.rev, at = Date.parse(body.changed_at);
    if (!d || typeof d !== 'object' || d.v !== 1) return fail('bad_save', 400);
    if (!Number.isInteger(rev) || rev < 1 || !at) return fail('bad_save', 400);
    const data = JSON.stringify(d);
    if (data.length >= MAX_SAVE) return fail('too_big', 413);
    if (await limited(env, 'put:' + me.id, 60, 60)) return fail('rate_limited', 429);
    const dev = typeof body.device === 'string' ? body.device.slice(0, 60) : null, now = new Date().toISOString();
    const r = await one(env, `insert into saves (user_id, data, rev, changed_at, device, updated_at) values (?1, ?2, ?3, ?4, ?5, ?6)
      on conflict(user_id) do update set data = excluded.data, rev = excluded.rev, changed_at = excluded.changed_at, device = excluded.device, updated_at = excluded.updated_at
      where saves.rev < excluded.rev and saves.changed_at <= excluded.changed_at returning rev`, me.id, data, rev, new Date(at).toISOString(), dev, now);
    if (!r) { // a newer rev already stored, or this rev is higher but its changed_at is older: the game looks again and decides
      const c = await one(env, 'select rev, changed_at from saves where user_id = ?1', me.id);
      return fail('stale', 409, c ? { rev: c.rev, changed_at: c.changed_at } : {});
    }
    return json({ rev: r.rev });
  } },

  'GET /backups': { auth: true, async fn({ env, me }) {
    const rows = await all(env, `select id, data, reason, created_at from save_backups where user_id = ?1 order by created_at desc, id desc limit ${KEEP}`, me.id);
    return new Response(`{"backups":[${rows.map((b) => `{"id":${b.id | 0},"data":${b.data},"reason":${JSON.stringify(b.reason || '')},"created_at":${JSON.stringify(b.created_at)}}`).join(',')}]}`,
      { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  } },

  /* ---------- Dog Cards (v2.11) ---------- */
  'GET /card': { auth: true, async fn({ env, me }) {
    const r = await one(env, `select ${DC_COLS} from cards c where c.user_id = ?1`, me.id);
    return json(r ? dcPub(r, true) : null);
  } },

  'PUT /card': { auth: true, async fn({ env, body, me }) {
    if (me.guest || !me.email) return fail('no_account', 403); // only email accounts share a card
    const c = dcCardOf(body);
    if (!c) return fail('bad_card', 400);
    if (await limited(env, 'card:' + me.id, 20, 3600)) return fail('rate_limited', 429);
    const r = await one(env, `insert into cards (id, user_id, name_a, name_b, dogs, paws, updated_at) values (?1, ?2, ?3, ?4, ?5, 0, ?6)
      on conflict(user_id) do update set name_a = excluded.name_a, name_b = excluded.name_b, dogs = excluded.dogs, updated_at = excluded.updated_at
      returning id, name_a, name_b, dogs, paws, updated_at`, b64url(rnd(16)), me.id, c.a, c.b, JSON.stringify(c.dogs), Date.now());
    if (await shopFF(env, me.id)) r.ff = 1;
    return json(dcPub(r, true));
  } },

  'DELETE /card': { auth: true, async fn({ env, ctx, me }) {
    await dcTidySoon(env, ctx);
    const r = await one(env, 'select id from cards where user_id = ?1', me.id);
    if (r) await env.DB.batch([
      env.DB.prepare('delete from paws where card_id = ?1').bind(r.id),
      env.DB.prepare('delete from cards where id = ?1').bind(r.id)
    ]);
    return json({ ok: true });
  } },

  'GET /cards/visit': { async fn({ env, ctx, url, ip, me }) {
    if (await limited(env, 'visit:' + ip, 120, 3600)) return fail('rate_limited', 429);
    const n = Math.min(4, Math.max(1, parseInt(url.searchParams.get('n'), 10) || 2));
    const not = String(url.searchParams.get('not') || '').split(',').filter((x) => DC_ID.test(x)).slice(0, 40);
    const marks = not.map((x, i) => '?' + (i + 5)).join(', ');
    // random cards without sorting the whole table: walk the id key from a random id (ids are random too), and wrap round to the start
    const pick = (cmp, lim) => all(env, `select ${DC_COLS} from cards c join users u on u.id = c.user_id
      where c.id ${cmp} ?4 and u.guest = 0 and c.updated_at > ?1 and c.user_id != ?2 ${not.length ? `and c.id not in (${marks})` : ''} order by c.id limit ?3`,
      Date.now() - DC_DAYS * 864e5, me ? me.id : '', lim, start, ...not);
    const start = b64url(rnd(16));
    let rows = await pick('>=', n);
    if (rows.length < n) rows = rows.concat(await pick('<', n - rows.length));
    await dcTidySoon(env, ctx);
    return json(rows.map((r) => dcPub(r, false)));
  } },

  'POST /paw': { auth: true, async fn({ env, ctx, ip, body, me }) {
    const id = body.id;
    if (typeof id !== 'string' || !DC_ID.test(id) || Object.keys(body).length !== 1) return fail('bad_card', 400);
    const c = await one(env, 'select c.user_id, c.paws from cards c join users u on u.id = c.user_id where c.id = ?1 and u.guest = 0', id);
    if (!c) return fail('no_card', 404);
    if (c.user_id === me.id) return fail('own_card', 400);
    if (await limited(env, 'paw:' + me.id, 100, 3600)) return fail('rate_limited', 429);
    await dcTidySoon(env, ctx);
    const day = dcDay(Date.now());
    // at most 3 paws a day to one card from one IP (many guests on one device can't pile paws on a card): quietly, like a second paw
    if (await limited(env, 'pawip:' + ip + ':' + id + ':' + day, 3, 86400)) return json({ paws: c.paws | 0, given: false });
    // the paw and the count in one batch: the count goes up only when this account had no paw on this card today (changes() of the insert)
    const out = await env.DB.batch([
      env.DB.prepare('insert or ignore into paws (from_id, card_id, day) values (?1, ?2, ?3)').bind(me.id, id, day),
      env.DB.prepare('update cards set paws = paws + 1 where id = ?1 and changes() = 1 returning paws').bind(id)
    ]);
    const r = out[1] && out[1].results && out[1].results[0];
    if (!r) return json({ paws: c.paws | 0, given: false }); // already a paw from this account today
    return json({ paws: r.paws | 0, given: true });
  } },

  /* ---------- Friends (v2.19) ---------- */
  'GET /friends': { auth: true, async fn({ env, ctx, me }) {
    await frTidySoon(env, ctx);
    if (await limited(env, frKey.list(me.id), 120, 3600)) return fail('rate_limited', 429);
    return json(await frList(env, me.id, hpOpen(env)));
  } },

  'POST /friends/me': { auth: true, async fn({ env, ctx, body, me }) {
    await frTidySoon(env, ctx);
    if (!frOnly(body, ['name'])) return fail('bad', 400);
    const name = frName(body.name);
    if (!name) return fail('bad', 400);
    if (await limited(env, frKey.me(me.id), 20, 3600)) return fail('rate_limited', 429);
    const cur = await frMine(env, me.id);
    if (cur) {
      const row = await one(env, 'update friend_ids set name_a = ?1, name_b = ?2 where user_id = ?3 returning fid, code, name_a, name_b', name[0], name[1], me.id);
      return json(frPub(row));
    }
    const row = await frCreate(env, me.id, name[0], name[1]);
    if (!row) return fail('busy', 503);
    return json(frPub(row));
  } },

  'POST /friends/code/new': { auth: true, async fn({ env, ctx, body, me }) {
    await frTidySoon(env, ctx);
    if (!frOnly(body, [])) return fail('bad', 400);
    if (!(await frMine(env, me.id))) return fail('bad', 400);
    const day = dcDay(Date.now());
    if (await limited(env, frKey.code(me.id, day), 5, 86400)) return fail('rate_limited', 429);
    const row = await frRotate(env, me.id);
    if (!row) return fail('busy', 503);
    return json(frPub(row));
  } },

  'POST /friends/add': { auth: true, async fn({ env, ctx, ip, body, me }) {
    await frTidySoon(env, ctx);
    if (!frOnly(body, ['code'])) return fail('bad', 400);
    if (!(await frMine(env, me.id))) return fail('bad', 400); // no friend id of my own: a row the other side could never see or remove
    // Every attempt counts, including a miss, so guessing codes costs the same as a hit.
    const overUser = await limited(env, frKey.add(me.id), 10, 3600);
    const overIp = await limited(env, frKey.addip(ip), 30, 3600);
    if (overUser || overIp) return fail('rate_limited', 429);
    const code = frNormCode(body.code);
    if (!code) return fail('not_found', 404);
    const them = await frByCode(env, code);
    if (!them) return fail('not_found', 404);
    if (them.user_id === me.id) return fail('self', 400);
    if (await frBlocked(env, me.id, them.user_id)) return fail('not_found', 404); // either direction, and never the word blocked
    if (await frFriends(env, me.id, them.user_id)) return fail('already', 409);
    // The 50 cap counts non-official friends only, and is off when either side is an official account.
    const capped = !(await frIsOfficial(env, me.id)) && !(await frIsOfficial(env, them.user_id));
    if (capped && ((await frCount(env, me.id)) >= FR_MAX_FRIENDS || (await frCount(env, them.user_id)) >= FR_MAX_FRIENDS)) return fail('full', 400);
    let linked = false;
    try { linked = await frLink(env, me.id, them.user_id); } catch (e) {
      if (/unique/i.test(String(e && e.message))) return fail('already', 409);
      throw e;
    }
    if (!linked) {
      if (await frBlocked(env, me.id, them.user_id)) return fail('not_found', 404);
      if (await frFriends(env, me.id, them.user_id)) return fail('already', 409);
      return fail('full', 400);
    }
    return json({ ok: true });
  } },

  'POST /friends/remove': { auth: true, async fn({ env, ctx, body, me }) {
    await frTidySoon(env, ctx);
    if (!frOnly(body, ['fid']) || !frFidOk(body.fid)) return fail('bad', 400);
    if (await limited(env, frKey.rm(me.id), 30, 3600)) return fail('rate_limited', 429);
    const them = await frByFid(env, body.fid);
    if (!them) return json({ ok: true }); // quiet: an unknown fid looks the same as a removed friend
    if (them.user_id === me.id) return fail('bad', 400);
    await frUnlink(env, me.id, them.user_id);
    return json({ ok: true });
  } },

  'POST /friends/block': { auth: true, async fn({ env, ctx, body, me }) {
    await frTidySoon(env, ctx);
    if (!frOnly(body, ['fid']) || !frFidOk(body.fid)) return fail('bad', 400);
    if (await limited(env, frKey.block(me.id), 30, 3600)) return fail('rate_limited', 429);
    const them = await frByFid(env, body.fid);
    if (!them) return json({ ok: true });
    if (them.user_id === me.id) return fail('bad', 400);
    await frUnlink(env, me.id, them.user_id);
    await run(env, 'insert or ignore into friend_blocks (user_id, blocked_id) values (?1, ?2)', me.id, them.user_id);
    return json({ ok: true });
  } },

  'PUT /friends/yard': { auth: true, async fn({ env, ctx, body, me }) {
    await frTidySoon(env, ctx);
    if (!frOnly(body, ['yard'])) return fail('bad', 400);
    const yard = frYard(body.yard, hpOpen(env)); // v2.33: hp only while the Helping paws gate is open
    if (!yard) return fail('bad', 400);
    if (!(await frMine(env, me.id))) return fail('bad', 400);
    if (await limited(env, frKey.yard(me.id), 30, 3600)) return fail('rate_limited', 429);
    const now = Date.now();
    await env.DB.batch([
      env.DB.prepare(`insert into yards (user_id, data, updated_at) values (?1, ?2, ?3)
        on conflict(user_id) do update set data = excluded.data, updated_at = excluded.updated_at`).bind(me.id, JSON.stringify(yard), now),
      env.DB.prepare('update friend_ids set seen_at = ?1 where user_id = ?2').bind(now, me.id)
    ]);
    return json({ ok: true });
  } },

  'GET /friends/yard': { auth: true, async fn({ env, ctx, url, me }) {
    await frTidySoon(env, ctx);
    if (await limited(env, frKey.yardGet(me.id), 120, 3600)) return fail('rate_limited', 429);
    const fid = url.searchParams.get('fid');
    if (!frFidOk(fid)) return fail('not_found', 404);
    const them = await frByFid(env, fid);
    if (!them || them.user_id === me.id || !(await frFriends(env, me.id, them.user_id)) || (await frBlocked(env, me.id, them.user_id))) return fail('not_found', 404);
    const row = await one(env, 'select data from yards where user_id = ?1', them.user_id);
    if (!row) return json({ yard: null });
    let yard = null; try { yard = frYard(JSON.parse(row.data), true); } catch (e) { yard = null; } // a stored hp was checked when it came in
    if (yard && yard.hp && !hpOpen(env)) delete yard.hp; // v2.33: shut (a gate closed again), the answer is the v2.32 one
    if (yard && (await shopFF(env, them.user_id))) yard.ff = 1; // v2.24: the Founding Friend badge, from purchases
    return json({ yard });
  } },

  'POST /friends/send': { auth: true, async fn({ env, ctx, body, me }) {
    await frTidySoon(env, ctx);
    // v2.33: the help kinds and note 12 only while the Helping paws gate is open (shut: 400 bad, as the v2.32 Worker)
    const open = hpOpen(env), act = open && typeof body.kind === 'string' && HP_KINDS.includes(body.kind);
    if (!frOnly(body, ['fid', 'kind'], ['data']) || !frFidOk(body.fid) || typeof body.kind !== 'string' || !(FR_KINDS.includes(body.kind) || act)) return fail('bad', 400);
    if (await limited(env, frKey.send(me.id), 60, 3600)) return fail('rate_limited', 429); // before any DB work
    if (!(await frMine(env, me.id))) return fail('bad', 400);
    const them = await frByFid(env, body.fid);
    if (!them || them.user_id === me.id || !(await frFriends(env, me.id, them.user_id)) || (await frBlocked(env, me.id, them.user_id))) return fail('not_found', 404);
    if (act) return hpSend(env, me, them, body);
    const dogs = body.kind === 'walk' ? await frSnapDogs(env, them.user_id) : null;
    const data = body.kind === 'pet' ? frPet(body.data) : body.kind === 'note' ? frNote(body.data, open ? FR_LIM.notes : FR_NOTES_OLD) : body.kind === 'gift' ? frGift(body.data) : frWalk(body.data, dogs);
    if (!data) return fail('bad', 400);
    const day = dcDay(Date.now());
    const dup = body.kind === 'gift'
      ? await one(env, 'select id from friend_events where from_id = ?1 and kind = ?2 and day = ?3', me.id, 'gift', day)
      : await one(env, 'select id from friend_events where from_id = ?1 and to_id = ?2 and kind = ?3 and day = ?4', me.id, them.user_id, body.kind, day);
    if (dup) return fail('limit', 400);
    try {
      const row = await one(env, `insert into friend_events (to_id, from_id, kind, data, day, created_at) values (?1, ?2, ?3, ?4, ?5, ?6) returning id`,
        them.user_id, me.id, body.kind, JSON.stringify(data), day, Date.now());
      if (!row) return fail('limit', 400);
    } catch (e) {
      if (/unique/i.test(String(e && e.message))) return fail('limit', 400);
      throw e;
    }
    return json({ ok: true });
  } },

  'GET /friends/inbox': { auth: true, async fn({ env, ctx, url, me }) {
    await frTidySoon(env, ctx);
    if (await limited(env, frKey.inbox(me.id), 120, 3600)) return fail('rate_limited', 429);
    const now = Date.now(), hp = url.searchParams.get('hp') === '1' && hpOpen(env); // v2.33: ?hp=1 (a v2.33 game) once the gate is open
    // Any inbox read drops events older than 30 days, for every player. The read itself counts as being seen today.
    // Pets and notes come first: gifts and walks over the daily letter caps stay unclaimed on purpose and must not crowd them out of the 30.
    await run(env, 'delete from friend_events where created_at < ?1', now - FR_KEEP);
    await run(env, 'delete from friend_acts where created_at < ?1', now - FR_KEEP); // v2.33: helps and sleepovers too
    await run(env, 'update friend_ids set seen_at = ?1 where user_id = ?2', now, me.id);
    // v2.33: a game without ?hp=1 knows FR_NOTES_OLD notes: a later one would sit unclaimed on its badge, so it is left out (and waits for the update)
    const old = hp ? '' : ` and not (e.kind = 'note' and json_valid(e.data) and coalesce(json_extract(e.data, '$.i'), 0) >= ${FR_NOTES_OLD})`;
    const rows = await all(env, `select e.id as id, e.kind as kind, e.data as data, e.day as day, f.fid as fid, f.name_a as name_a, f.name_b as name_b
      from friend_events e join friend_ids f on f.user_id = e.from_id
      where e.to_id = ?1 and e.claimed_at is null${old} order by (e.kind in ('gift', 'walk')) asc, e.id asc limit ${FR_INBOX}`, me.id);
    const pub = (r) => { let data = null; try { data = JSON.parse(r.data); } catch (e) { data = null; } return { id: r.id | 0, from: { fid: r.fid, name: [r.name_a | 0, r.name_b | 0] }, kind: r.kind, data, day: r.day }; };
    const events = rows.map(pub);
    if (!hp) return json({ events });
    // helps first, then sleepovers (a third guest of the day stays unclaimed on purpose and must not crowd the helps out of the 30)
    const acts = (await all(env, `select a.id as id, a.kind as kind, a.data as data, a.day as day, f.fid as fid, f.name_a as name_a, f.name_b as name_b
      from friend_acts a join friend_ids f on f.user_id = a.from_id
      where a.to_id = ?1 and a.claimed_at is null order by (a.kind = 'sleep') asc, a.id asc limit ${FR_INBOX}`, me.id)).map(pub);
    return json({ events, acts, hp: 1 });
  } },

  'POST /friends/inbox/claim': { auth: true, async fn({ env, ctx, body, me }) {
    await frTidySoon(env, ctx);
    const ids = (v) => Array.isArray(v) && v.length <= FR_INBOX && v.every((id) => dcInt(id, 1, 1e15));
    if (!frOnly(body, ['ids'], hpOpen(env) ? ['acts'] : []) || !ids(body.ids) || (body.acts !== undefined && !ids(body.acts))) return fail('bad', 400); // v2.33: acts while the gate is open
    if (await limited(env, frKey.claim(me.id), 120, 3600)) return fail('rate_limited', 429);
    const now = Date.now(), acts = body.acts || [];
    if (body.ids.length || acts.length) await env.DB.batch(body.ids.map((id) =>
      env.DB.prepare('update friend_events set claimed_at = ?1 where id = ?2 and to_id = ?3 and claimed_at is null').bind(now, id, me.id)).concat(acts.map((id) =>
      env.DB.prepare('update friend_acts set claimed_at = ?1 where id = ?2 and to_id = ?3 and claimed_at is null').bind(now, id, me.id))));
    return json({ ok: true });
  } },

  'POST /friends/leave': { auth: true, async fn({ env, ctx, body, me }) {
    await frTidySoon(env, ctx);
    if (!frOnly(body, [])) return fail('bad', 400);
    if (await limited(env, frKey.leave(me.id), 30, 3600)) return fail('rate_limited', 429);
    // Blocks other players made stay, so a new code still cannot get past them. Claimed and unclaimed events both go.
    await env.DB.batch([
      env.DB.prepare('delete from friends where user_id = ?1 or friend_id = ?1').bind(me.id),
      env.DB.prepare('delete from friend_blocks where user_id = ?1').bind(me.id),
      env.DB.prepare('delete from yards where user_id = ?1').bind(me.id),
      env.DB.prepare('delete from friend_events where from_id = ?1 or to_id = ?1').bind(me.id),
      env.DB.prepare('delete from friend_acts where from_id = ?1 or to_id = ?1').bind(me.id), // v2.33
      env.DB.prepare('delete from friend_ids where user_id = ?1').bind(me.id)
    ]);
    return json({ ok: true });
  } },

  /* ---------- Kind shop (v2.24) ---------- */
  'GET /shop/catalog': { auth: false, async fn({ env, ip }) {
    if (!shopOpen(env)) return fail('shop_closed', 503);
    if (await limited(env, 'shop:cat:' + ip, 300, 3600)) return fail('rate_limited', 429);
    return json({ items: Object.keys(SHOP_ITEMS).map((id) => { const it = shopItem(env, id); return { id, usd: it.usd, once: it.once, on: !!it.price }; }) });
  } },

  'POST /shop/checkout': { auth: true, async fn({ req, env, body, me }) {
    if (!shopOpen(env)) return fail('shop_closed', 503);
    if (req.headers.get('Origin') === TEST_ORIGIN) return fail('shop_closed', 503); // the test copy (owner, 18 Nov 2026): never a real payment
    if (me.guest || !me.email) return fail('no_account', 403); // purchases live on an email account, so they come back on a new device
    if (!frOnly(body, ['item'])) return fail('bad_item', 400);
    const it = shopItem(env, body.item);
    if (!it) return fail('bad_item', 400);
    if (!it.price) return fail('shop_closed', 503); // no Stripe price set up for this item yet
    if (await limited(env, 'shop:co:' + me.id, 20, 3600)) return fail('rate_limited', 429);
    if (await shopPaused(env, me)) return fail('paused', 409); // refund protection (owner, 14 Nov 2026): every item, coin packs too
    if (it.once) {
      const b = await shopBlocked(env, me.id, it.id); // owned; or the Supporter Pack fully refunded: never for sale again (owner, 13 Nov), the game says so kindly
      if (b.why) return fail(b.why, 409);
      const c = await shopClearConflicts(env, me.id, it.id, b.sets.live); // an abandoned Comfort Kit Checkout does not block a tool, nor the other way round
      if (c) return fail(c, c === 'pending' ? 409 : 503);
    }
    const hold = await shopFreshHold(env, me.id, it.id);
    if (shopHoldUrl(hold)) return json({ url: hold.url }); // the open Checkout, not a second one
    const now = Date.now();
    if (hold) { // the first request has no answer yet. Under a minute: still talking to Stripe. Older: it died, so ask again with the same key
      const was = shopHoldTried(hold);
      if (now - was < SHOP_TRY_MS) return fail('busy', 503);
      const claim = await run(env, "update shop_holds set tried_at = ?1 where user_id = ?2 and item = ?3 and created_at = ?4 and coalesce(nonce, '') = ?5 and url is null and coalesce(tried_at, created_at) = ?6", now, me.id, it.id, hold.created_at, hold.nonce || '', was);
      if (!claim || !claim.meta || claim.meta.changes !== 1) return fail('busy', 503); // another tap is retrying it
      const no = await shopRecheck(env, me, it, hold); if (no) return no;
      return shopCreate(env, me, it, hold, now);
    }
    const mine = { created_at: now, nonce: shopNonce() };
    try {
      await run(env, 'insert into shop_holds (user_id, item, session_id, url, created_at, tried_at, nonce) values (?1, ?2, null, null, ?3, ?3, ?4)', me.id, it.id, now, mine.nonce);
    } catch (e) {
      if (!/unique|constraint/i.test(String(e && e.message || e))) throw e;
      const h2 = await shopFreshHold(env, me.id, it.id); // another tap got there first
      return shopHoldUrl(h2) ? json({ url: h2.url }) : fail('busy', 503);
    }
    const no = await shopRecheck(env, me, it, mine); if (no) return no;
    return shopCreate(env, me, it, mine, now);
  } },

  'GET /shop/owned': { auth: true, async fn({ env, me }) {
    if (!shopOpen(env)) return fail('shop_closed', 503);
    if (await limited(env, 'shop:own:' + me.id, 120, 3600)) return fail('rate_limited', 429);
    const rows = await all(env, 'select id, item, created_at, refunded_at from purchases where user_id = ?1 order by created_at asc, id asc limit 500', me.id);
    return json({ purchases: shopPurchaseView(rows) });
  } },

  /* ---------- Gift codes (v2.25.5, PROMO.md) ---------- */
  'POST /promo/redeem': { auth: true, async fn({ env, ip, body, me }) { // auth: no token, or one the Worker no longer knows (expired) -> 401 no_session
    if (!promoAcct(me)) return fail('login', 403); // a guest: 403, never 401 (clApi forgets a token on 401, and a guest's login must stay)
    const overU = await limited(env, 'promo:' + me.id, PROMO_MAX_U, 3600), overIp = await limited(env, 'promoip:' + ip, PROMO_MAX_IP, 3600);
    if (overU || overIp) return fail('rate_limited', 429);
    const key = frOnly(body, ['code']) ? promoNorm(body.code) : '';
    if (!key) return fail('unknown', 404);
    const now = Date.now();
    const c = await one(env, 'select code, shown, kind, batch, reward, starts_at, ends_at, cap, used, disabled from promo_codes where code = ?1', key);
    const reward = c ? promoReward(c.reward) : null;
    if (!c || !reward || c.disabled || (c.starts_at && now < c.starts_at) || (c.ends_at && now >= c.ends_at)) return fail('unknown', 404); // the same answer for every reason
    const batch = c.batch || null; // a unique code's batch, or a shared code's group (platform codes: one code of the group per account); null for a plain shared code
    if (await one(env, 'select 1 as x from promo_redemptions where code = ?1 and user_id = ?2', key, me.id)) return fail('used', 409);
    if (batch && (await one(env, 'select 1 as x from promo_redemptions where batch = ?1 and user_id = ?2', batch, me.id))) return fail('batch_used', 409); // one code of a batch or group per account (another code of it)
    if (c.cap != null && c.used >= c.cap) return fail('gone', 409);
    // insert first, then the count: one batch, all or nothing. The CHECK (used <= cap) fails the second of two racing redemptions for the
    // last slot (its insert rolls back); the unique indexes fail a second redemption of this code (or this batch) by this account
    try {
      await env.DB.batch([
        env.DB.prepare('insert into promo_redemptions (code, user_id, batch, reward, at) values (?1, ?2, ?3, ?4, ?5)').bind(key, me.id, batch, JSON.stringify(reward), now),
        env.DB.prepare('update promo_codes set used = used + 1 where code = ?1').bind(key)
      ]);
    } catch (e) {
      const m = String((e && e.message) || e);
      if (/check/i.test(m)) return fail('gone', 409);
      if (/unique|constraint/i.test(m)) return fail(batch && /batch/i.test(m) ? 'batch_used' : 'used', 409); // (batch, user_id): another code of this batch won a race
      throw e;
    }
    return json({ ok: true, code: c.shown || key, key, reward, at: now });
  } },

  'GET /promo/mine': { auth: true, async fn({ env, me }) { // 401 no_session without a live login, 403 login for a guest
    if (!promoAcct(me)) return fail('login', 403);
    if (await limited(env, 'promo:mine:' + me.id, 120, 3600)) return fail('rate_limited', 429);
    const rows = await all(env, 'select r.code as key, c.shown as shown, r.reward as reward, r.at as at from promo_redemptions r left join promo_codes c on c.code = r.code where r.user_id = ?1 order by r.at asc, r.code asc limit 200', me.id);
    return json({ redemptions: rows.map((r) => ({ code: r.shown || r.key, key: r.key, at: r.at, reward: promoReward(r.reward) || { items: [], coins: 0, treats: {} } })) });
  } },

  'POST /backups': { auth: true, async fn({ env, body, me }) {
    const d = body.data;
    if (!d || typeof d !== 'object' || d.v !== 1) return fail('bad_save', 400);
    const data = JSON.stringify(d);
    if (data.length >= MAX_SAVE) return fail('too_big', 413);
    if (await limited(env, 'bk:' + me.id, 30, 600)) return fail('rate_limited', 429);
    const reason = typeof body.reason === 'string' ? body.reason.slice(0, 80) : null;
    await env.DB.batch([
      env.DB.prepare('insert into save_backups (user_id, data, reason, created_at) values (?1, ?2, ?3, ?4)').bind(me.id, data, reason, new Date().toISOString()),
      env.DB.prepare(`delete from save_backups where user_id = ?1 and id not in (select id from save_backups where user_id = ?1 order by created_at desc, id desc limit ${me.guest ? GUEST_KEEP : KEEP})`).bind(me.id) // a guest keeps its newest one
    ]);
    return json({ ok: true });
  } },

  /* ---------------- v2.30 "Better together" (V230.md) ---------------- */
  'POST /invite/join': { auth: true, async fn({ env, ip, body, me }) {
    const overU = await limited(env, 'inv:join:' + me.id, 10, 3600), overIp = await limited(env, 'inv:joinip:' + ip, 30, 3600);
    if (overU || overIp) return fail('rate_limited', 429);
    if (!frOnly(body, ['code'])) return fail('bad', 400);
    const code = frNormCode(body.code);
    if (!code) return fail('no_code', 404); // never the plain not_found: the game reads that as an older Worker without this route (try later)
    const them = await frByCode(env, code);
    if (!them) return fail('no_code', 404);
    if (them.user_id === me.id) return fail('self', 400);
    if (!(await frFriends(env, me.id, them.user_id))) return fail('not_friends', 409); // the add goes first (a block ends the friendship: the same answer, never the word blocked)
    if (await frIsOfficial(env, them.user_id)) return fail('official', 409); // owner, 17 Nov: the official Friends account still works as a friend, the bandana is for real friends only
    const now = Date.now();
    const u = await one(env, 'select a.created_at as mine, b.created_at as theirs from users a, users b where a.id = ?1 and b.id = ?2', me.id, them.user_id);
    if (!u || now - u.mine > INV_NEW_DAYS * 864e5 || !(u.theirs < u.mine)) return fail('not_new', 409); // a new account, and the inviter was here first
    if (await one(env, 'select 1 as x from invites where new_id = ?1', me.id)) return fail('used', 409);
    if (await limited(env, 'inv:ipday:' + ip + ':' + dcDay(now), INV_IP_DAY, 86400)) return fail('rate_limited', 429); // counts only rows about to be made
    try { await run(env, 'insert into invites (new_id, inviter_id, at) values (?1, ?2, ?3)', me.id, them.user_id, now); } catch (e) {
      if (/unique|constraint/i.test(String((e && e.message) || e))) return fail('used', 409);
      throw e;
    }
    return json({ ok: true, gift: btEmail(me) ? 'now' : 'later' });
  } },

  'GET /invite/gifts': { auth: true, async fn({ env, me }) {
    if (await limited(env, 'inv:gifts:' + me.id, 120, 3600)) return fail('rate_limited', 429);
    const mine = await one(env, 'select f.name_a, f.name_b from invites i left join friend_ids f on f.user_id = i.inviter_id where i.new_id = ?1', me.id);
    const joined = await all(env, `select i.new_id as nid, f.name_a, f.name_b from invites i join users u on u.id = i.new_id left join friend_ids f on f.user_id = i.new_id
      where i.inviter_id = ?1 and u.guest = 0 and u.email is not null order by i.at, i.new_id limit ${INV_CAP}`, me.id);
    if (!btEmail(me)) return json({ guest: true, mine: mine ? 1 : 0, joined: joined.length });
    const nm = (r) => (r.name_a == null ? null : [r.name_a | 0, r.name_b | 0]);
    const out = [];
    for (const r of joined) out.push({ t: await btRowTok(me.id, r.nid), name: nm(r) }); // no times (V219.md: never a clock time), no ids
    return json({ mine: mine ? { name: nm(mine) } : null, joined: out });
  } },

  'POST /town/goal': { auth: true, async fn({ env, ip, body, me }) {
    if (!frOnly(body, ['n']) || !Number.isInteger(body.n) || body.n < 1 || body.n > GL_POST_MAX) return fail('bad', 400);
    if (await limited(env, 'gl:post:' + me.id, 1, GL_GAP_S)) return fail('rate_limited', 429); // one post per account at a time: the account's day key has no race
    const now = Date.now(), day = dcDay(now), month = day.slice(0, 7), uKey = 'gl:u:' + me.id + ':' + day;
    const u = await one(env, 'select n, reset_at from rate where k = ?1', uKey);
    const want = Math.max(0, Math.min(body.n, GL_DAY_U - (u && u.reset_at > now ? u.n : 0)));
    const took = await glTakeIp(env, 'gl:ip:' + ip + ':' + day, want, GL_DAY_IP, now); // one atomic upsert ... returning n
    const goal = glGoal(env, month), st = [
      // the account's row even when a cap took 0: it took part this month (the treat bag is for everyone who played, a shared network's IP cap aside)
      env.DB.prepare('insert into town_goal_users (month, user_id, n) values (?1, ?2, ?3) on conflict(month, user_id) do update set n = n + ?3').bind(month, me.id, took)
    ];
    if (took > 0) st.unshift(
      env.DB.prepare(`insert into rate (k, n, reset_at) values (?1, ?2, ?3) on conflict(k) do update set n = case when rate.reset_at <= ?4 then ?2 else rate.n + ?2 end,
        reset_at = case when rate.reset_at <= ?4 then ?3 else rate.reset_at end`).bind(uKey, took, now + 864e5, now), // the account pays only what was taken
      env.DB.prepare('insert into town_goal (month, n, goal, done_at) values (?1, 0, ?2, null) on conflict(month) do nothing').bind(month, goal),
      env.DB.prepare('update town_goal set n = n + ?2, done_at = case when done_at is null and n + ?2 >= goal then ?3 else done_at end where month = ?1').bind(month, took, now));
    await env.DB.batch(st);
    const town = await glPub(env, month, true);
    return json(Object.assign({ ok: true, took }, town.cur, await glMine(env, month, me.id)));
  } },

  'GET /town/goal': { async fn({ env, ip, me }) {
    if (await limited(env, me ? 'gl:get:u:' + me.id : 'gl:get:' + ip, 120, 3600)) return fail('rate_limited', 429); // a token: per account (a shared network is many players)
    const month = dcDay(Date.now()).slice(0, 7), town = await glPub(env, month, false);
    const st = Object.assign({}, town.cur, await glMine(env, month, me && me.id));
    st.last = Object.assign({}, town.last, await glMine(env, town.last.month, me && me.id));
    if (me) { // the months this account took part in that reached the goal (the last 12): a treat bag earned before two or more months away still comes
      const rows = await all(env, 'select g.month as month, g.goal as goal, g.n as n, u.n as mine from town_goal_users u join town_goal g on g.month = u.month where u.user_id = ?1 and g.done_at is not null order by g.month desc limit 12', me.id);
      st.owed = rows.map((r) => ({ month: r.month, goal: r.goal, n: r.n, done: true, mine: r.mine, part: true }));
    }
    return json(st);
  } },

  /* ---------- v2.32 "A letter from your dog" (V232_letters.md 2 and 4) ---------- */
  'GET /letters': { auth: true, async fn({ env, me }) {
    if (!btEmail(me)) return fail('no_account', 403);
    if (await limited(env, 'lt:get:' + me.id, 120, 3600)) return fail('rate_limited', 429);
    return json(ltView(await ltRow(env, me.id)));
  } },

  'POST /letters': { auth: true, async fn({ env, ctx, ip, body, me }) {
    if (!btEmail(me)) return fail('no_account', 403);
    const hasOn = Object.hasOwn(body, 'on'), hasLang = Object.hasOwn(body, 'lang');
    if (!frOnly(body, [], ['on', 'lang']) || (!hasOn && !hasLang) || (hasOn && typeof body.on !== 'boolean') || (hasLang && typeof body.lang !== 'string')) return fail('bad', 400);
    if (await limited(env, 'lt:set:' + me.id, 20, 3600)) return fail('rate_limited', 429);
    const now = Date.now(), lang = hasLang ? ltLang(body.lang) : null, row = await ltRow(env, me.id);
    if (!hasOn) { // the game's language changed: the next letter follows it. Never makes a row, never sends anything
      if (row && lang && row.lang !== lang) { await run(env, 'update letters set lang = ?1 where user_id = ?2', lang, me.id); row.lang = lang; }
      return json(ltView(row));
    }
    if (!body.on) { // off: the row goes (a stopped one stays, so a bounced address is not asked again)
      if (row && row.state !== 'stopped') await run(env, "delete from letters where user_id = ?1 and state != 'stopped'", me.id);
      return json(ltView(row && row.state === 'stopped' ? row : null));
    }
    if (row && row.state === 'stopped') return fail('stopped', 409, ltView(row));
    if (row && row.state === 'on') {
      if (lang && row.lang !== lang) { await run(env, 'update letters set lang = ?1 where user_id = ?2', lang, me.id); row.lang = lang; }
      return json(ltView(row));
    }
    // new, or still waiting for the address to say yes: one confirmation email (fixed text, nothing the player typed)
    const cDay = 'mail:c:' + new Date(now).toISOString().slice(0, 10), cMax = ltInt(env.MAIL_CONFIRM_DAY, MAIL_CONFIRM_DAY, 0, 1e6); // all accounts' a UTC day
    if ((await usedUp(env, cDay, cMax)) // read first: a day that is used up costs the account none of its own tries
      || (await limited(env, 'lt:c:' + me.id + ':' + dcDay(now), LT_CONFIRM_DAY, 2 * 86400)) || (await limited(env, 'lt:cm:' + me.id, LT_CONFIRM_MONTH, 30 * 86400)) || (await limited(env, 'lt:cip:' + ip, LT_CONFIRM_IP, 3600))
      || (await limited(env, cDay, cMax, 2 * 86400))) return fail('rate_limited', 429, ltView(row));
    const r = await one(env, `insert into letters (user_id, lid, state, lang, at, ok_at, last_week, quiet) values (?1, ?2, 'pending', ?3, ?4, null, ?5, 0)
      on conflict(user_id) do update set lang = excluded.lang, at = excluded.at where letters.state = 'pending'
      returning lid, state, lang`, me.id, b64url(rnd(16)), lang || (row && row.lang) || 'en', now, ltWeek(now).id);
    if (!r) return json(ltView(await ltRow(env, me.id))); // it changed under us (confirmed on another device): say what is true now
    const sent = ltConfirmMail(env, r, now).then((mail) => ltSend(env, me.email, mail)).catch(() => null);
    if (ctx && ctx.waitUntil && !env.MAIL_WAIT) ctx.waitUntil(sent); else await sent;
    return json(ltView(r));
  } }
};

/* ---------------- v2.30 "Better together" (V230.md) ---------------- */
// The launch gate (final review, 18 Nov): the Worker is deployed before the game opens v2.30, so the routes stay shut until the launch, 25 Nov 2026
// 00:00 JST (NEWS_V230.date in game/src/49c_news.js: test_v230_worker checks the two agree), less 10 minutes for a device clock that runs a little
// fast. env.BT_FROM (ms, or an ISO time; '0' = open now) moves it without a new Worker: set it when the owner moves the launch date.
const BT_FROM = Date.parse('2026-11-20T00:00:00+09:00') - 10 * 60e3; // owner, 20 Nov 2026: launch today (was 25 Nov)
const BT_PATHS = new Set(['/invite/join', '/invite/gifts', '/town/goal']);
function btFrom(env) {
  const v = env.BT_FROM; if (v === undefined || v === null || v === '') return BT_FROM;
  const n = /^\d+$/.test(String(v)) ? Number(v) : Date.parse(String(v));
  return Number.isFinite(n) ? n : BT_FROM;
}
const INV_NEW_DAYS = 7, INV_CAP = 10, INV_IP_DAY = 5; // a new player's account is at most a week old; the inviter's credits; new invite rows per IP a Japan day
const GL_GOAL = 10000, GL_POST_MAX = 40, GL_GAP_S = 120, GL_DAY_U = 150, GL_DAY_IP = 5000; // the town goal (belly rubs a Japan month); env.TOWN_GOAL changes it.
// GL_DAY_IP: a school, an office or a phone carrier's shared IP is many real players (review 17 Nov: 600 was too low); the account's 150 stays
const GL_CACHE_S = 60; // the town's totals (the same for everyone) are kept this long in the isolate for GET /town/goal; a POST refreshes them
const btEmail = (me) => !!me && !me.guest && !!me.email; // cloud save on: an email account
const GL_MONTH_GOAL = { '2026-11': 2000 }; // owner, 19 Nov 2026: November 2026 has only 25-30 Nov after the launch, so a smaller first goal
function glGoal(env, month) { const g = Math.floor(Number(env.TOWN_GOAL)); return g >= 100 && g <= 1e8 ? g : GL_MONTH_GOAL[month] || GL_GOAL; }
function glPrevMonth(m) { const y = +m.slice(0, 4), mo = +m.slice(5, 7); return mo === 1 ? (y - 1) + '-12' : y + '-' + String(mo - 1).padStart(2, '0'); }
// the IP's share of `want` under its daily cap, in one atomic upsert: the row counts what was offered (it may pass max), so the n it returns
// minus `want` is exactly what came before this request, and the part under max is what this request takes
async function glTakeIp(env, key, want, max, now) {
  if (want <= 0) return 0;
  const r = await one(env, `insert into rate (k, n, reset_at) values (?1, ?2, ?3)
    on conflict(k) do update set n = case when rate.reset_at <= ?4 then ?2 else rate.n + ?2 end, reset_at = case when rate.reset_at <= ?4 then ?3 else rate.reset_at end
    returning n`, key, want, now + 864e5, now);
  const before = (r ? r.n : want) - want;
  return Math.max(0, Math.min(want, max - before));
}
// the town's totals for this month and last month (no account in them): cached GL_CACHE_S in the isolate (env.GL_CACHE: seconds; tests under TIDY: off unless set)
let GL_PUB = null;
async function glPub(env, month, fresh) {
  const ttl = (env.GL_CACHE !== undefined ? Number(env.GL_CACHE) : env.TIDY ? 0 : GL_CACHE_S) * 1000, now = Date.now();
  if (!fresh && ttl > 0 && GL_PUB && GL_PUB.db === env.DB && GL_PUB.month === month && now - GL_PUB.at < ttl) return GL_PUB;
  const last = glPrevMonth(month);
  const rows = await all(env, 'select month, n, goal, done_at from town_goal where month in (?1, ?2)', month, last);
  const of = (m) => { const g = rows.find((x) => x.month === m); return { month: m, goal: g ? g.goal : glGoal(env, m), n: g ? g.n : 0, done: !!(g && g.done_at) }; };
  GL_PUB = { db: env.DB, month, at: now, cur: of(month), last: of(last) };
  return GL_PUB;
}
async function glMine(env, month, uid) {
  const r = uid ? await one(env, 'select n from town_goal_users where month = ?1 and user_id = ?2', month, uid) : null;
  return { mine: r ? r.n : 0, part: !!r };
}
// an opaque token for one invite row as its inviter sees it (the game thanks each once): a hash, never the new player's user id
async function btRowTok(inviter, nid) { return (await sha256('inv1:' + inviter + ':' + nid)).slice(0, 16); }
// btTidy: from tidy() (1 in 10 of its runs: about 1 in 1,000 requests; every one under env.TIDY), in the promo delete's batch, never on a v2.30 route's own path: the NOT IN scans stay off the hot path (review 17 Nov)
function btTidySt(env, now) {
  const old = dcDay(now - 400 * 864e5).slice(0, 7); // about 13 months
  return [
    env.DB.prepare('delete from invites where new_id not in (select id from users) or inviter_id not in (select id from users)'),
    env.DB.prepare('delete from town_goal_users where user_id not in (select id from users)'),
    env.DB.prepare('delete from town_goal_users where month < ?1').bind(old),
    env.DB.prepare('delete from town_goal where month < ?1').bind(old)
  ];
}

/* ---------------- v2.32 "A letter from your dog" (V232_letters.md) ---------------- */
// An opt-in weekly email "from" the player's dog, built only from the cloud save the account already syncs. The address says yes itself first
// (a confirmation link: accounts have no verified email). One letter per account per week, never twice; a signed unsubscribe link in every one.
// The launch gate: LETTERS_FROM is the same text as LT_FROM in game/src/59b_letters.js ('' = no date yet; 'YYYY-MM-DD' = 00:00 JST that day;
// test_letters_worker checks the two agree). The Worker opens 10 minutes early for a device clock that runs a little fast. env.LETTERS_FROM (ms,
// an ISO time, '0' = open now, 'off' = shut) moves it without a new Worker.
const LETTERS_FROM = '2026-11-20';
const LT_PATHS = new Set(['/letters', '/letters/confirm', '/letters/unsub', '/letters/hook']);
const LT_DOW = 0, LT_HOUR = 10, LT_WINDOW_H = 48; // Sundays 10:00 JST; the backlog has 48 hours
const LT_CONFIRM_S = 48 * 3600, LT_UNSUB_S = 180 * 86400; // how long a confirmation link and an unsubscribe link work
const LT_CONFIRM_DAY = 3, LT_CONFIRM_MONTH = 6, LT_CONFIRM_IP = 10; // confirmation emails: a Japan day and 30 days per account (an address that never says yes is left alone), an hour per IP
const LT_AWAY_D = 7, LT_BYE_D = 56, LT_AWAY_WEEKS = [1, 2, 4]; // away letters in weeks 1, 2 and 4 without play; one last letter at 8 weeks
const LT_CAP = 20, LT_CAP_MAX = 200, LT_DAY = 80, LT_GAP = 550; // rows a run, letters a UTC day (Resend's free plan: 100 a day, and Forgot password shares it), ms between sends
const LT_PENDING_MS = 7 * 864e5; // a row nobody confirmed is dropped after a week
const LT_API = 'https://api.doodledoggo.app', LT_SITE = 'https://doodledoggo.app', LT_IMG = LT_SITE + '/img/mail/letter.png';
const LT_MAIL_FROM = 'Doodle Doggo <letters@doodledoggo.app>', LT_REPLY = 'contact@doodledoggo.app';
const LT_TOK = /^v1\.([cu])\.([A-Za-z0-9_-]{22})\.([0-9a-z]{1,9})\.([A-Za-z0-9_-]{43})$/;

function ltFrom(env) {
  const built = /^\d{4}-\d{2}-\d{2}$/.test(LETTERS_FROM) ? Date.parse(LETTERS_FROM + 'T00:00:00+09:00') - 10 * 60e3 : Infinity;
  const v = env.LETTERS_FROM; if (v === undefined || v === null || v === '') return built;
  const s = String(v).trim(); if (/^\d+$/.test(s)) return Number(s);
  if (s.toLowerCase() === 'off') return Infinity;
  const n = Date.parse(s); return Number.isFinite(n) ? n : built;
}
const ltOpen = (env, now) => !!env.RESEND_API_KEY && !!env.LETTERS_KEY && now >= ltFrom(env);
const ltLang = (c) => (typeof c === 'string' && LT_LANGS.includes(c) ? c : 'en');
const ltT = (lang, key, vars) => { const l = ltLang(lang), m = (LT_TEXT[l] && LT_TEXT[l][key]) || LT_TEXT.en[key] || ''; return ltFormat(m, vars || {}, l); };
const ltEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const ltRow = (env, uid) => one(env, 'select lid, state, lang, last_week, quiet from letters where user_id = ?1', uid);
const ltView = (r) => ({ state: r ? r.state : 'off', lang: r ? r.lang : null, day: LT_DOW, hour: LT_HOUR });
const ltInt = (v, d, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= lo ? Math.min(n, hi) : d; };

/* ---- the week: the latest Sunday 10:00 JST at or before now. id = that Sunday's JST date; open = still inside the send window ---- */
function ltWeek(now) {
  const j = now + 9 * 3600e3, d = new Date(j); // JST wall clock in the UTC fields
  let start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() - LT_DOW + 7) % 7), LT_HOUR);
  if (start > j) start -= 7 * 864e5;
  return { id: new Date(start).toISOString().slice(0, 10), start: start - 9 * 3600e3, open: j - start < LT_WINDOW_H * 3600e3 };
}
const ltDayBack = (id, n) => new Date(Date.parse(id + 'T00:00:00Z') - n * 864e5).toISOString().slice(0, 10);

/* ---- signed links: v1.<c|u>.<lid>.<expiry, base 36 seconds>.<HMAC-SHA256, base64url>. c = confirm, u = unsubscribe ---- */
async function ltSig(env, text) {
  const k = await crypto.subtle.importKey('raw', enc.encode(String(env.LETTERS_KEY)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(text))));
}
async function ltToken(env, kind, lid, now) {
  const e = (Math.floor(now / 1000) + (kind === 'c' ? LT_CONFIRM_S : LT_UNSUB_S)).toString(36);
  return `v1.${kind}.${lid}.${e}.${await ltSig(env, `dd-letter-v1|${kind}|${lid}|${e}`)}`;
}
// -> the row's lid, or null (not a token, the other kind, a wrong signature, too old, no key)
async function ltTokenRead(env, t, kind, now) {
  if (!env.LETTERS_KEY || typeof t !== 'string' || t.length > 120) return null;
  const m = t.match(LT_TOK); if (!m || m[1] !== kind) return null;
  if (!same(await ltSig(env, `dd-letter-v1|${m[1]}|${m[2]}|${m[3]}`), m[4])) return null;
  return parseInt(m[3], 36) * 1000 > now ? m[2] : null;
}
const ltUrl = (env, p, t) => String(env.LETTERS_URL || LT_API).replace(/\/+$/, '') + p + '?t=' + t;

/* ---- sending (Resend). idem: Resend's Idempotency-Key, so a retry of the same letter is never a second email ---- */
async function ltSend(env, to, m, idem) {
  if (!EMAIL_NEW.test(String(to || ''))) return { ok: false, status: 400 }; // one plain address, never a list or a display name (refused for good, like Resend's 4xx)
  const f = env.MAIL_FETCH || fetch; // tests pass a fake
  const h = { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' }; if (idem) h['Idempotency-Key'] = idem;
  const body = { from: env.LETTERS_MAIL_FROM || LT_MAIL_FROM, to: [to], reply_to: LT_REPLY, subject: m.subject, text: m.text, html: m.html };
  if (m.headers) body.headers = m.headers;
  let r; try { r = await f('https://api.resend.com/emails', { method: 'POST', headers: h, body: JSON.stringify(body) }); } catch (e) { return { ok: false, status: 0 }; }
  if (!r.ok) console.error('pawhaven-api letter mail', r.status); // never the address, never the text
  return { ok: r.ok, status: r.status };
}

/* ---- the email's shell: light HTML (no scripts, no web fonts, no tracking pixel) and a plain-text twin ---- */
function ltShell(env, lang, o) {
  const P = (t, st) => `<p style="margin:0 0 14px${st ? ';' + st : ''}">${t}</p>`;
  const img = String(env.LETTERS_IMG || '') === '1' && o.img ? `<img src="${LT_IMG}" width="476" alt="" style="display:block;width:100%;max-width:476px;height:auto;border:0;margin:0 0 16px">` : '';
  const html = `<!doctype html><html lang="${ltEsc(lang === 'yue' ? 'yue-Hant-HK' : lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${ltEsc(o.subject)}</title></head>
<body style="margin:0;padding:0;background:#FBF6EA">
<div style="max-width:520px;margin:0 auto;padding:22px;font-family:Georgia,'Times New Roman',serif;font-size:17px;line-height:1.55;color:#2B2622">
${img}${o.lines.map((l) => P(ltEsc(l))).join('\n')}
${o.button ? P(`<a href="${ltEsc(o.button.url)}" style="display:inline-block;padding:11px 20px;background:#F6C453;color:#2B2622;border:2px solid #5B3D32;border-radius:14px;text-decoration:none;font-weight:bold">${ltEsc(o.button.label)}</a>`, 'margin-top:20px') : ''}
${o.sign ? P(o.sign.map(ltEsc).join('<br>'), 'margin-top:20px') : ''}
${o.ps ? P(ltEsc(o.ps), 'color:#6B6058;font-style:italic') : ''}
<p style="margin:22px 0 0;padding-top:12px;border-top:1px dashed #CDBFA8;font-size:13px;line-height:1.5;color:#6B6058">${o.foot.map(ltEsc).join('<br>')}${o.unsub ? `<br><a href="${ltEsc(o.unsub.url)}" style="color:#6B6058">${ltEsc(o.unsub.label)}</a>` : ''}<br><a href="${LT_SITE}" style="color:#6B6058">doodledoggo.app</a></p>
</div></body></html>`;
  const text = o.lines.concat(o.button ? [o.button.label + ': ' + o.button.url] : [], o.sign ? [o.sign.join('\n')] : [], o.ps ? [o.ps] : [],
    ['--\n' + o.foot.join('\n') + (o.unsub ? '\n' + o.unsub.label + ': ' + o.unsub.url : '') + '\n' + LT_SITE]).join('\n\n') + '\n';
  return { subject: o.subject, text, html };
}
// the confirmation email: fixed text only (no dog name, nothing the player typed), in the game's language
async function ltConfirmMail(env, row, now) {
  const L = row.lang, url = ltUrl(env, '/letters/confirm', await ltToken(env, 'c', row.lid, now));
  return ltShell(env, L, { subject: ltT(L, 'm_c_subj'), lines: [ltT(L, 'm_c_text'), ltT(L, 'm_c_what')], button: { label: ltT(L, 'm_c_btn'), url }, foot: [ltT(L, 'm_c_ignore'), ltT(L, 'm_c_exp')] });
}

/* ---- the letter, from one cloud save ---- */
// the one typed text in a letter: the dog's name. Control and direction characters and < > go, 24 characters at most; a name that looks like a
// link gives '' (the letter then says the breed instead)
function ltName(raw) {
  let s = typeof raw === 'string' ? raw.slice(0, 200) : '';
  s = s.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff<>]/g, ' ').replace(/\s+/g, ' ').trim();
  s = Array.from(s).slice(0, 24).join('').trim();
  return !s || /[\/\\@:]|www\./i.test(s) ? '' : s;
}
const ltDay = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
function ltDogOf(save) {
  const ds = Array.isArray(save.dogs) ? save.dogs.filter((d) => d && typeof d === 'object') : save.dog && typeof save.dog === 'object' ? [save.dog] : [];
  return ds.find((d) => d.id === save.activeId) || ds[0] || null;
}
// what the week held, from the game's own little notes in the save (S.ltr, V232_letters.md 5) and the story's dated chapters
function ltFacts(save, dog, from) {
  const f = { walks: 0, wishes: 0, market: 0, visits: 0, dogs: 0, trick: '', chapter: 0, lvWas: 0, ptsWas: 0 };
  const n = (v) => (Number.isInteger(v) && v > 0 ? Math.min(v, 999) : 0);
  const L = save.ltr && typeof save.ltr === 'object' ? save.ltr : {};
  for (const e of Array.isArray(L.ev) ? L.ev.slice(-80) : []) {
    if (!Array.isArray(e) || ltDay(e[0]) < from) continue;
    if (e[1] === 'w') f.walks += n(e[2]); else if (e[1] === 'wi') f.wishes += n(e[2]); else if (e[1] === 'mk') f.market += n(e[2]);
    else if (e[1] === 'v') f.visits += n(e[2]); else if (e[1] === 'dg') f.dogs += n(e[2]);
    else if (e[1] === 't' && typeof e[2] === 'string' && e[2].length <= 40) f.trick = e[2];
  }
  const c = save.story && typeof save.story === 'object' && save.story.c && typeof save.story.c === 'object' ? save.story.c : {};
  for (const k of Object.keys(c).slice(0, 40)) { const ch = Number(k); if (Number.isInteger(ch) && ch >= 1 && ch <= 99 && ltDay(c[k]) >= from && ch > f.chapter) f.chapter = ch; }
  let first = null; // the dog's Bond at its first look in the week
  for (const b of Array.isArray(L.b) ? L.b.slice(-40) : []) { if (Array.isArray(b) && ltDay(b[0]) >= from && b[1] === dog.id && Number.isInteger(b[2]) && (!first || b[0] < first[0])) first = b; }
  if (first) { f.lvWas = first[2]; f.ptsWas = Number(first[3]) || 0; }
  return f;
}
// -> { kind: 'week' | 'away' | 'bye', subject, text, html, headers } or null (nothing goes out this week)
async function ltLetter(env, row, saveRow, wk, now) {
  let save; try { save = JSON.parse(saveRow.data); } catch (e) { return null; }
  if (!save || typeof save !== 'object') return null;
  const dog = ltDogOf(save); if (!dog) return null;
  const L = ltLang(row.lang), key = typeof dog.key === 'string' ? dog.key : '';
  const breed = (LT_BREEDS[L] && LT_BREEDS[L][key]) || LT_BREEDS.en[key] || ltT(L, 'm_dog');
  const name = ltName(dog.name) || breed;
  const seen = Date.parse(saveRow.updated_at), days = Number.isFinite(seen) ? Math.max(0, (wk.start - seen) / 864e5) : 0; // from the week's start: the same answer all through the window
  const away = Math.floor(days / 7);
  let kind = 'week';
  if (days >= LT_BYE_D) { if (row.quiet) return null; kind = 'bye'; }
  else if (days >= LT_AWAY_D) { if (!LT_AWAY_WEEKS.includes(away)) return null; kind = 'away'; }
  const lines = [ltT(L, 'm_hi')];
  if (kind === 'bye') lines.push(ltT(L, 'm_bye1', { name }), ltT(L, 'm_bye2'));
  else if (kind === 'away') lines.push(ltT(L, 'm_away' + away, { name }), ltT(L, 'm_miss'), ltT(L, 'm_any'));
  else {
    const bond = dog.bond && typeof dog.bond === 'object' ? dog.bond : save.bond && typeof save.bond === 'object' ? save.bond : {};
    const lv = ltInt(bond.level, 1, 1, 10), pts = Number(bond.pts) || 0, f = ltFacts(save, dog, ltDayBack(wk.id, 7));
    let h = 0; for (const ch of row.lid + wk.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    lines.push(ltT(L, 'm_open' + (h % 3), { name }));
    const dp = ltInt(save.daysPlayed, 0, 0, 99999); if (dp >= 2) lines.push(ltT(L, 'm_days', { n: dp }));
    lines.push(f.lvWas && lv > f.lvWas ? ltT(L, 'm_bond_up', { n: lv }) : lv >= 10 ? ltT(L, 'm_bond_max') : f.lvWas === lv && pts > f.ptsWas ? ltT(L, 'm_bond_grow', { n: lv }) : ltT(L, 'm_bond', { n: lv }));
    const hl = [];
    if (f.trick) { const id = f.trick.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, ''), tn = id !== 'signature' && ((LT_TRICKS[L] && LT_TRICKS[L][id]) || LT_TRICKS.en[id]); hl.push(tn ? ltT(L, 'm_trick', { trick: tn }) : ltT(L, 'm_trick0')); }
    if (f.chapter) hl.push(ltT(L, 'm_story', { n: f.chapter }));
    if (f.wishes) hl.push(ltT(L, 'm_wish', { n: f.wishes }));
    if (f.dogs) hl.push(ltT(L, 'm_newdog'));
    if (f.visits) hl.push(ltT(L, 'm_visit'));
    if (f.market) hl.push(ltT(L, 'm_market'));
    if (f.walks) hl.push(ltT(L, 'm_walks', { n: f.walks }));
    lines.push(...(hl.length ? hl.slice(0, 2) : [ltT(L, 'm_plain')]), ltT(L, 'm_close'));
  }
  const unsub = ltUrl(env, '/letters/unsub', await ltToken(env, 'u', row.lid, now));
  const m = ltShell(env, L, {
    subject: ltT(L, kind === 'bye' ? 'm_subj_bye' : 'm_subj', { name }), img: true, lines,
    sign: [ltT(L, 'm_love'), ltT(L, 'm_sig', { name, breed })], ps: ltT(L, 'm_ps'),
    foot: [ltT(L, kind === 'bye' ? 'm_foot_bye' : 'm_foot')], unsub: { label: ltT(L, 'm_unsub'), url: unsub }
  });
  m.kind = kind; m.headers = { 'List-Unsubscribe': '<' + unsub + '>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' };
  return m;
}

/* ---- the cron: one run (V232_letters.md 4). Claim first, then send: late or missing, never double ---- */
async function ltRun(env, now) {
  const out = { ran: false, week: '', due: 0, sent: 0, skipped: 0, failed: 0, back: 0, why: '' };
  if (!ltOpen(env, now)) { out.why = 'shut'; return out; }
  const wk = ltWeek(now); out.week = wk.id;
  if (!wk.open) { out.why = 'window'; return out; }
  const cap = ltInt(env.LETTERS_CAP, LT_CAP, 1, LT_CAP_MAX), dayKey = 'lt:day:' + new Date(now).toISOString().slice(0, 10);
  const used = await one(env, 'select n from rate where k = ?1', dayKey), room = ltInt(env.LETTERS_DAY, LT_DAY, 1, 1e6) - (used ? used.n | 0 : 0);
  if (room <= 0) { out.why = 'day'; return out; }
  const rows = await all(env, `select l.user_id, l.lid, l.lang, l.last_week, l.quiet, u.email from letters l join users u on u.id = l.user_id
    where l.state = 'on' and l.last_week < ?1 and u.guest = 0 and u.email is not null order by l.last_week, l.user_id limit ?2`, wk.id, cap);
  out.due = rows.length; if (!rows.length) { out.ran = true; return out; }
  const claim = await env.DB.batch(rows.map((r) => env.DB.prepare("update letters set last_week = ?1 where user_id = ?2 and state = 'on' and last_week = ?3 returning user_id").bind(wk.id, r.user_id, r.last_week)));
  const mine = rows.filter((r, i) => claim[i] && Array.isArray(claim[i].results) && claim[i].results.length === 1);
  const gap = env.LETTERS_GAP !== undefined ? ltInt(env.LETTERS_GAP, LT_GAP, 0, 5000) : env.MAIL_FETCH ? 0 : LT_GAP, back = [], st = [];
  let stop = false;
  for (const r of mine) {
    if (stop || out.sent >= room) { back.push(r); continue; }
    let m = null;
    try { const s = await one(env, 'select data, updated_at from saves where user_id = ?1', r.user_id); m = s ? await ltLetter(env, r, s, wk, now) : null; } catch (e) { m = null; }
    if (!m) { out.skipped++; continue; } // no dog, an away week without a letter, or quiet: the week is handled
    if (out.sent && gap) await new Promise((res) => setTimeout(res, gap));
    const a = await ltSend(env, r.email, m, 'dd-letter/' + r.lid + '/' + wk.id);
    if (a.ok) {
      out.sent++;
      if (m.kind === 'bye') st.push(env.DB.prepare('update letters set quiet = 1 where user_id = ?1').bind(r.user_id));
      else if (r.quiet) st.push(env.DB.prepare('update letters set quiet = 0 where user_id = ?1').bind(r.user_id));
    } else if (a.status === 0 || a.status === 429 || a.status >= 500) { back.push(r); stop = true; out.why = 'resend ' + a.status; } // Resend is busy or the day is full: the backlog waits for the next run
    else out.failed++; // refused for good (a broken address): this week is handled, the bounce hook stops the row
  }
  out.back = back.length;
  for (const r of back) st.push(env.DB.prepare('update letters set last_week = ?1 where user_id = ?2 and last_week = ?3').bind(r.last_week, r.user_id, wk.id));
  if (out.sent) st.push(env.DB.prepare('insert into rate (k, n, reset_at) values (?1, ?2, ?3) on conflict(k) do update set n = rate.n + ?2').bind(dayKey, out.sent, now + 2 * 864e5));
  if (st.length) await env.DB.batch(st);
  out.ran = true; return out;
}

/* ---- the pages behind the links: GET shows one button, POST does it (a mail scanner that only opens links changes nothing) ---- */
function ltHtmlPage(lang, title, text, btn, status) {
  const html = `<!doctype html><html lang="${ltEsc(lang === 'yue' ? 'yue-Hant-HK' : lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${ltEsc(title)}</title>
<style>body{margin:0;background:#FBF6EA;color:#2B2622;font-family:Georgia,'Times New Roman',serif;font-size:19px;line-height:1.5}main{max-width:460px;margin:0 auto;padding:48px 22px;text-align:center}h1{font-size:26px;margin:0 0 14px}p{margin:0 0 18px}button{font:inherit;font-weight:bold;padding:12px 24px;background:#F6C453;color:#2B2622;border:2px solid #5B3D32;border-radius:14px;cursor:pointer}a{color:#6B6058}</style></head>
<body><main><h1>${ltEsc(title)}</h1>${text ? `<p>${ltEsc(text)}</p>` : ''}${btn ? `<form method="post"><button type="submit">${ltEsc(btn)}</button></form>` : ''}<p style="margin-top:28px;font-size:15px"><a href="${LT_SITE}">doodledoggo.app</a></p></main></body></html>`;
  return new Response(html, { status: status || 200, headers: {
    'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff',
    'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
  } });
}
// the browser's language, for a page whose link is broken (no row to ask)
function ltAccept(req) {
  for (const part of String(req.headers.get('Accept-Language') || '').split(',').slice(0, 8)) {
    const c = part.split(';')[0].trim().toLowerCase(); if (!c) continue;
    if (c === 'zh-hk' || c === 'zh-mo' || c.startsWith('yue')) return 'yue';
    if (c.startsWith('zh')) return /tw|hant/.test(c) ? 'zh-Hant' : 'zh-Hans';
    if (c.startsWith('pt')) return 'pt-BR';
    const hit = LT_LANGS.find((l) => l === c.slice(0, 2)); if (hit) return hit;
  }
  return 'en';
}
async function ltPage(req, env, url, kind, m, ip) {
  if (await limited(env, 'lt:pg:' + ip, 60, 3600)) return ltHtmlPage(ltAccept(req), 'Doodle Doggo', ltT(ltAccept(req), 'm_p_busy'), null, 429);
  const now = Date.now(), lid = await ltTokenRead(env, url.searchParams.get('t'), kind, now);
  const row = lid ? await one(env, 'select user_id, state, lang from letters where lid = ?1', lid) : null;
  const bad = () => { const L = row ? row.lang : ltAccept(req); return ltHtmlPage(L, ltT(L, 'm_p_bad_h'), ltT(L, 'm_p_bad'), null, 400); };
  if (!lid) return bad();
  if (kind === 'u') { // a row that is already gone is "done" too: the link did its job
    const L = row ? row.lang : ltAccept(req);
    if (m === 'GET' && row) return ltHtmlPage(L, ltT(L, 'm_p_unsub_h'), ltT(L, 'm_p_unsub'), ltT(L, 'm_p_unsub_btn'));
    if (row && row.state !== 'stopped') await run(env, "delete from letters where lid = ?1 and state != 'stopped'", lid);
    return ltHtmlPage(L, ltT(L, 'm_p_unsub_ok_h'), ltT(L, 'm_p_unsub_ok'));
  }
  if (!row || row.state === 'stopped') return bad();
  const L = row.lang;
  if (m === 'GET' && row.state === 'pending') return ltHtmlPage(L, ltT(L, 'm_p_conf_h'), ltT(L, 'm_p_conf'), ltT(L, 'm_c_btn'));
  if (row.state === 'pending') await run(env, "update letters set state = 'on', ok_at = ?1 where lid = ?2 and state = 'pending'", now, lid);
  return ltHtmlPage(L, ltT(L, 'm_p_conf_ok_h'), ltT(L, 'm_p_conf_ok'));
}

/* ---- Resend's webhook (Svix): a permanent bounce or a complaint stops the letters for that address ---- */
async function ltHook(req, env) {
  const secret = String(env.RESEND_WEBHOOK_SECRET || ''); if (!secret) return fail('not_found', 404);
  const raw = await req.text(); if (raw.length > 65536) return fail('too_big', 413);
  const id = req.headers.get('svix-id') || '', ts = req.headers.get('svix-timestamp') || '', sigs = (req.headers.get('svix-signature') || '').split(' ');
  if (!id || id.length > 200 || !/^\d{1,12}$/.test(ts) || Math.abs(Date.now() / 1000 - Number(ts)) > SHOP_TOL) return fail('bad_signature', 400);
  let keyBytes; try { keyBytes = Uint8Array.from(atob(secret.replace(/^whsec_/, '')), (c) => c.charCodeAt(0)); } catch (e) { return fail('bad_signature', 400); }
  const k = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(id + '.' + ts + '.' + raw)));
  let want = ''; mac.forEach((x) => { want += String.fromCharCode(x); }); want = btoa(want);
  if (!sigs.some((s) => s.startsWith('v1,') && same(s.slice(3), want))) return fail('bad_signature', 400);
  let ev; try { ev = JSON.parse(raw); } catch (e) { return fail('bad_json', 400); }
  const d = ev && ev.data && typeof ev.data === 'object' ? ev.data : {};
  const hard = ev && (ev.type === 'email.complained' || (ev.type === 'email.bounced' && !(d.bounce && /transient|temporary|soft/i.test(String(d.bounce.type || '')))));
  if (hard) {
    for (const to of [].concat(d.to || []).slice(0, 5)) {
      const email = norm(to); if (!EMAIL.test(email) || email.length > 254) continue;
      await run(env, "update letters set state = 'stopped' where user_id in (select id from users where email = ?1)", email);
    }
  }
  return json({ received: true });
}
// a deleted account's row (the trigger users_letters_gone takes it at once: this is the backstop) and rows nobody confirmed for a week
function ltTidySt(env, now) {
  return [
    env.DB.prepare('delete from letters where user_id not in (select id from users)'),
    env.DB.prepare("delete from letters where state = 'pending' and at < ?1").bind(now - LT_PENDING_MS)
  ];
}
