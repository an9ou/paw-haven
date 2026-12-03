// SEC WORKER (2 Dec 2026, V224.md 4.5 "Account safety"): the Worker's account protections on a local D1 (cloudflare/d1_node.js), mail faked.
//   node game/test_sec_worker.js      (or: node game/run_tests.js sec_worker)
// Reset-code limits per email, IPv6 keyed on its /64, the Origin check, account deletion, the day's mail budgets, the email check, sign-in
// work and its daily limit, guest clean-up, masked emails in answers, the 60-day login (400 for a guest), "Log out on all devices" (accounts only).
process.removeAllListeners('warning');
const path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const { d1 } = require(path.join(ROOT, 'cloudflare', 'd1_node.js'));
let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.log('  FAIL', m); } };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const DAY = 864e5;

async function mk(extra) {
  const worker = (await import(path.join(ROOT, 'cloudflare', 'worker.js'))).default;
  const DB = d1(), mails = [];
  const env = Object.assign({ DB, RESEND_API_KEY: 're_test', MAIL_WAIT: '1',
    MAIL_FETCH: async (u, o) => { mails.push(JSON.parse(o.body)); return new Response('{"id":"x"}', { status: 200 }); } }, extra || {});
  const call = async (method, p, body, token, ip, headers) => {
    const h = Object.assign({ 'CF-Connecting-IP': ip || '203.0.113.9' }, headers || {});
    if (token) h.Authorization = 'Bearer ' + token;
    const init = { method, headers: h };
    if (body !== undefined && body !== null) { init.body = typeof body === 'string' ? body : JSON.stringify(body); if (!h['Content-Type']) h['Content-Type'] = 'application/json'; }
    const res = await worker.fetch(new Request('https://api.test' + p, init), env, { waitUntil() {} });
    const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch (e) { json = null; }
    return { status: res.status, text, json, headers: res.headers };
  };
  const q = (sql, ...a) => DB.raw.prepare(sql).get(...a);
  const x = (sql, ...a) => DB.raw.prepare(sql).run(...a);
  return { worker, env, DB, mails, call, q, x };
}
const v6 = (net) => (net || '2001:db8:1:2') + ':' + [0, 0, 0, 0].map(() => crypto.randomBytes(2).toString('hex')).join(':'); // one /64, a new address each call
const codeOf = (m) => (m.text.match(/code is (\d{6})/) || [])[1];
const other6 = (c) => String((Number(c) + 1) % 1e6).padStart(6, '0');
const expire = (s, like) => s.x('update rate set reset_at = 0 where k like ?', like); // the window of those counters is over
const tried = (r) => r.json && r.json.left != null; // the code was really compared (wrong_code, or the 5th wrong one: too_many_tries with left 0)
// run f with the Worker's clock at a given time (the day's mail budget depends on the UTC weekday)
async function at(iso, f) { const real = Date.now, d = Date.parse(iso) - real(); Date.now = () => real() + d; try { return await f(); } finally { Date.now = real; } }
async function logs(f) { const real = console.error, out = []; console.error = (...a) => out.push(a.join(' ')); try { await f(); } finally { console.error = real; } return out; }

(async () => {
  const t0 = Date.now();
  /* 1. reset codes: per-email limits a day and a week, whatever the address; 5 wrong tries kill a code; an honest player gets in */
  {
    const s = await mk({ MAIL_RESET_DAY: '1000' }); // any weekday
    await s.call('POST', '/register', { email: 'victim@example.com', password: 'correct horse battery' });
    const nets = () => v6('2001:db8:' + crypto.randomBytes(2).toString('hex') + ':1'); // a different /64 every call: no per-IP limit helps
    let compared = 0, refused = 0, m0 = s.mails.length;
    for (let round = 0; round < 10; round++) {
      await s.call('POST', '/forgot', { email: 'victim@example.com' }, null, nets());
      for (let i = 0; i < 5; i++) {
        const r = await s.call('POST', '/reset-code', { email: 'victim@example.com', code: String(100000 + round * 10 + i), password: 'attacker-pass-1' }, null, nets());
        if (tried(r)) compared++; else if (r.json.error === 'rate_limited') refused++;
      }
      expire(s, 'code:' + sha('victim@example.com')); expire(s, 'forgot:' + sha('victim@example.com')); // the next hour (the day's counters stay)
    }
    ok(compared <= 10 && refused >= 40, `a day: at most 10 code tries per email from any number of addresses (${compared} tried, ${refused} refused)`);
    ok(s.mails.length - m0 <= 8, `a day: at most 8 code mails per email (${s.mails.length - m0})`);
    let week = compared;
    for (let d = 0; d < 6; d++) {
      expire(s, 'code:' + sha('victim@example.com')); expire(s, 'code:d:%'); expire(s, 'forgot:%'); // the next day (the week's counter stays)
      await s.call('POST', '/forgot', { email: 'victim@example.com' }, null, nets());
      for (let i = 0; i < 12; i++) { const r = await s.call('POST', '/reset-code', { email: 'victim@example.com', code: String(200000 + d * 20 + i), password: 'attacker-pass-1' }, null, nets()); if (tried(r)) week++; }
    }
    ok(week <= 20, `a week: at most 20 code tries per email (${week})`);
    const live = s.q('select tries from reset_codes where k = ?', sha('victim@example.com'));
    ok(live && live.tries === 0, 'a try refused by the limits costs the live code none of its 5 tries');
    ok((await s.call('POST', '/login', { email: 'victim@example.com', password: 'correct horse battery' })).status === 200, 'the password never changed');

    const h = await mk();
    await h.call('POST', '/register', { email: 'honest@example.com', password: 'honest-player-1' });
    await h.call('POST', '/forgot', { email: 'honest@example.com' }); const c = codeOf(h.mails[h.mails.length - 1]);
    const t1 = await h.call('POST', '/reset-code', { email: 'honest@example.com', code: other6(c), password: 'new-password-1' });
    const t2 = await h.call('POST', '/reset-code', { email: 'honest@example.com', code: other6(other6(c)), password: 'new-password-1' });
    const t3 = await h.call('POST', '/reset-code', { email: 'honest@example.com', code: c, password: 'new-password-1' });
    ok(t1.json.left === 4 && t2.json.left === 3 && t3.status === 200 && t3.json.token, 'an honest player who mistypes twice still gets in');
    await h.call('POST', '/forgot', { email: 'honest@example.com' }); const c2 = codeOf(h.mails[h.mails.length - 1]);
    const left = []; for (let i = 0; i < 5; i++) left.push((await h.call('POST', '/reset-code', { email: 'honest@example.com', code: other6(c2), password: 'x-password-1' })).json.error);
    ok(left[4] === 'too_many_tries' && (await h.call('POST', '/reset-code', { email: 'honest@example.com', code: c2, password: 'x-password-1' })).json.error === 'too_many_tries', 'after 5 wrong tries the code is void, even the right one');
    const a = await h.call('POST', '/forgot', { email: 'honest@example.com' }), b = await h.call('POST', '/forgot', { email: 'nobody-at-all@example.com' });
    ok(a.text === b.text && a.status === b.status, '/forgot answers the same for a known and an unknown email');
    ok((await h.call('POST', '/reset', { token: 'L'.repeat(43), password: 'whatever-12' })).json.error === 'expired', 'POST /reset only says expired');

    // tries with no live code (the player asked for none) count against no limit of the email: a stranger cannot lock the player out that way
    const n = await mk();
    await n.call('POST', '/register', { email: 'player@example.com', password: 'forgotten-password' }, null, '198.51.100.1');
    const pk = sha('player@example.com'); let errs = new Set();
    for (let day = 0; day < 3; day++) {
      for (let i = 0; i < 25; i++) errs.add((await n.call('POST', '/reset-code', { email: 'player@example.com', code: '000000', password: 'whatever-12' }, null, nets())).json.error);
      expire(n, 'code:%');
    }
    ok(!errs.has('rate_limited') && n.mails.length === 0 && !n.q("select count(*) as c from rate where k in (?, ?, ?)", 'code:' + pk, 'code:d:' + pk, 'code:w:' + pk).c, 'tries with no live code: no mail, no per-email count (' + [...errs] + ')');
    await n.call('POST', '/forgot', { email: 'player@example.com' }, null, '198.51.100.1');
    const pr = await n.call('POST', '/reset-code', { email: 'player@example.com', code: codeOf(n.mails[n.mails.length - 1]), password: 'new-password-12' }, null, '198.51.100.1');
    ok(pr.status === 200 && pr.json.token, 'and the player then gets in with the mailed code');
  }

  /* 2. IPv6 /64 keys; the Origin check */
  {
    const s = await mk();
    let ok6 = 0; for (let i = 0; i < 100; i++) if ((await s.call('POST', '/guest', {}, null, v6())).status === 200) ok6++;
    ok(ok6 === 60, `one IPv6 /64 is one address for the limits: 60 guests an hour, not 100 (${ok6})`);
    ok((await s.call('POST', '/guest', {}, null, v6('2001:db8:1:3'))).status === 200, 'the next /64 has its own count');
    ok((await s.call('POST', '/guest', {}, null, '2001:db8:0:3::1')).status === 200 && s.q("select count(*) as n from rate where k = 'guest:2001:db8:0:3::/64'").n === 1, 'a short IPv6 address is expanded to its /64');
    ok(!s.q("select count(*) as n from rate where k like 'guest:2001:db8:1:2:%' and k != 'guest:2001:db8:1:2::/64'").n, 'no full IPv6 address in a rate key');

    const mails0 = s.mails.length;
    await s.call('POST', '/register', { email: 'v@example.com', password: 'victim-pass-1' });
    const evil = { Origin: 'https://evil.example', 'Content-Type': 'text/plain' };
    const f = await s.call('POST', '/forgot', JSON.stringify({ email: 'v@example.com' }), null, null, evil);
    ok(f.status === 403 && s.mails.length === mails0, 'a simple POST from another site: 403 before any work, no mail');
    ok((await s.call('POST', '/reset-code', JSON.stringify({ email: 'v@example.com', code: '123456', password: 'set-by-evil-1' }), null, null, evil)).status === 403, '/reset-code from another site: 403');
    ok((await s.call('POST', '/guest', {}, null, '198.51.100.1', { Origin: 'null' })).status === 403, 'Origin null: 403');
    ok((await s.call('GET', '/cards/visit?n=2', null, null, null, { Origin: 'https://evil.example' })).status === 403, 'a GET from another site: 403');
    for (const o of ['https://doodledoggo.app', 'https://www.doodledoggo.app', 'https://html-classic.itch.zone', 'https://html.itch.zone', 'https://test.doodledoggo.app', 'https://an9ou.github.io', 'http://localhost:8765']) {
      const r = await s.call('POST', '/forgot', { email: 'v@example.com' }, null, '198.51.100.' + (10 + o.length), { Origin: o });
      ok(r.status === 200 && r.headers.get('access-control-allow-origin') === o, 'the game\'s own origin still works: ' + o);
    }
    ok((await s.call('POST', '/forgot', { email: 'v@example.com' }, null, '198.51.100.99')).status === 200, 'no Origin (an app, a server): as before');
    const wh = await s.call('POST', '/shop/webhook', '{}', null, null, { Origin: 'https://evil.example' });
    ok(wh.status !== 403, 'the Stripe webhook is not refused for its Origin (' + wh.status + ')');
    const lt = await mk({ LETTERS_FROM: '0', LETTERS_KEY: 'k'.repeat(40) });
    for (const p of ['/letters/confirm?t=x', '/letters/unsub?t=x', '/letters/hook']) {
      const r = await lt.call('POST', p, '{}', null, null, { Origin: 'null' });
      ok(r.status !== 403, `${p} from an email page (Origin null) is not refused for its Origin (${r.status})`);
    }
  }

  /* 3. account deletion deletes */
  {
    const s = await mk({ TIDY: '1', HP_FROM: '0' });
    const A = (await s.call('POST', '/register', { email: 'gone@example.com', password: 'a-long-password-1' })).json;
    const B = (await s.call('POST', '/register', { email: 'stays@example.com', password: 'b-long-password-1' }, null, '198.51.100.2')).json;
    await s.call('PUT', '/save', { data: { v: 1, coins: 5, dogs: [{ id: 'd', name: 'Secret Dog Name' }] }, rev: 1, changed_at: new Date().toISOString() }, A.token);
    await s.call('POST', '/backups', { data: { v: 1, coins: 4, dogs: [] }, reason: 'older' }, A.token);
    await s.call('POST', '/login', { email: 'gone@example.com', password: 'a-long-password-1' });
    const fa = (await s.call('POST', '/friends/me', { name: [1, 2] }, A.token)).json, fb = (await s.call('POST', '/friends/me', { name: [3, 4] }, B.token)).json;
    await s.call('POST', '/friends/add', { code: fb.code }, A.token);
    await s.call('POST', '/friends/send', { fid: fb.fid, kind: 'pet' }, A.token); await s.call('POST', '/friends/send', { fid: fa.fid, kind: 'pet' }, B.token);
    s.x('insert into resets (token_hash, user_id, created_at, expires_at) values (?, ?, ?, ?)', 'h1', A.user.id, Date.now(), Date.now() + 6e5);
    s.x("insert into promo_redemptions (code, user_id, batch, reward, at) values ('X1', ?, null, '{}', 1)", A.user.id);
    s.x('insert into town_goal_users (month, user_id, n) values (?, ?, 1)', '2026-12', A.user.id);
    s.x('delete from users where id = ?', A.user.id); // the owner deletes the account by hand
    const uid = A.user.id;
    const left = { saves: s.q('select count(*) as n from saves where user_id = ?', uid).n, save_backups: s.q('select count(*) as n from save_backups where user_id = ?', uid).n,
      sessions: s.q('select count(*) as n from sessions where user_id = ?', uid).n, resets: s.q('select count(*) as n from resets where user_id = ?', uid).n,
      friend_ids: s.q('select count(*) as n from friend_ids where user_id = ?', uid).n, friends: s.q('select count(*) as n from friends where user_id = ?1 or friend_id = ?1', uid).n,
      friend_events: s.q('select count(*) as n from friend_events where from_id = ?1 or to_id = ?1', uid).n, promo: s.q('select count(*) as n from promo_redemptions where user_id = ?', uid).n,
      goal: s.q('select count(*) as n from town_goal_users where user_id = ?', uid).n };
    ok(Object.values(left).every((n) => n === 0), 'the moment an account is deleted its save, backups, logins, links, friends and rows go (trigger users_data_gone) ' + JSON.stringify(left));
    ok((await s.call('GET', '/me', null, B.token)).status === 200 && s.q('select count(*) as n from saves').n === 0 && s.q('select count(*) as n from friend_ids where user_id = ?', B.user.id).n === 1, 'the other account is untouched');
    // rows left by accounts deleted before the trigger existed: tidy() sweeps them
    s.x('drop trigger if exists users_data_gone');
    const C = (await s.call('POST', '/register', { email: 'old-delete@example.com', password: 'c-long-password-1' }, null, '198.51.100.3')).json;
    await s.call('PUT', '/save', { data: { v: 1, coins: 1 }, rev: 1, changed_at: new Date().toISOString() }, C.token);
    await s.call('POST', '/backups', { data: { v: 1, coins: 0 }, reason: 'x' }, C.token);
    s.x('delete from users where id = ?', C.user.id);
    ok(s.q('select count(*) as n from saves where user_id = ?', C.user.id).n === 1, '(without the trigger the save stays at first)');
    await s.call('GET', '/');
    ok(['saves', 'save_backups', 'sessions'].every((t) => s.q(`select count(*) as n from ${t} where user_id = ?`, C.user.id).n === 0), 'tidy() sweeps saves, backups and logins of accounts deleted earlier');
    // an empty users table (a restore gone wrong) is not a deletion: the sweeps leave every row
    const D = (await s.call('POST', '/register', { email: 'kept@example.com', password: 'd-long-password-1' }, null, '198.51.100.4')).json;
    await s.call('PUT', '/save', { data: { v: 1, coins: 2 }, rev: 1, changed_at: new Date().toISOString() }, D.token);
    await s.call('POST', '/backups', { data: { v: 1, coins: 1 }, reason: 'x' }, D.token);
    s.x("insert into purchases (id, user_id, item, created_at) values ('cs_keep', ?, 'pack', 1)", D.user.id);
    s.x('delete from users');
    await s.call('GET', '/');
    ok(['saves', 'save_backups', 'sessions', 'purchases'].every((t) => s.q(`select count(*) as n from ${t} where user_id = ?`, D.user.id).n === 1), 'with no users at all the sweeps delete nothing');
    s.x('drop table town_goal_users');
    const said = await logs(() => s.call('GET', '/'));
    ok(said.includes('pawhaven-api tidy batch failed') && !said.some((l) => /@/.test(l)), 'a failing clean-up batch writes one log line, with no data: ' + JSON.stringify(said));
  }

  /* 4. the day's mail budgets */
  await at('2026-12-06T12:00:00Z', async () => { // a Sunday (UTC): a letters day
    const s = await mk({ LETTERS_KEY: 'k'.repeat(40), LETTERS_FROM: '0' });
    let accounts = 0, conf = 0;
    for (let i = 0; i < 30; i++) {
      const r = await s.call('POST', '/register', { email: 'stranger' + i + '@example.org', password: 'attacker-pass-1' }, null, v6('2001:db8:' + i + ':1'));
      if (r.status !== 200) continue; accounts++;
      const l = await s.call('POST', '/letters', { on: true, lang: 'en' }, r.json.token, v6('2001:db8:' + i + ':1'));
      if (l.status === 200) conf++;
    }
    ok(accounts === 30 && conf === 8 && s.mails.length === 8, `confirmation mails: at most 8 a UTC day in all (${s.mails.length} of 30 asked)`);
    const m0 = s.mails.length;
    for (let i = 0; i < 20; i++) await s.call('POST', '/forgot', { email: 'stranger' + i + '@example.org' }, null, v6('2001:db8:' + (100 + i) + ':1'));
    ok(s.mails.length - m0 === 12, `code mails on a letters day (Sunday to Tuesday UTC): their own 12, not used up by confirmations (${s.mails.length - m0})`);
    let a, b;
    const said = await logs(async () => { a = await s.call('POST', '/forgot', { email: 'stranger25@example.org' }, null, '198.51.100.40'); b = await s.call('POST', '/forgot', { email: 'nobody9@example.org' }, null, '198.51.100.41'); });
    ok(a.text === b.text && a.status === 200 && a.json.mail === false, 'over the budget /forgot says mail: false, the same for a known and an unknown email: ' + a.text);
    ok(!s.q('select count(*) as c from rate where k in (?, ?)', 'forgot:' + sha('stranger25@example.org'), 'forgot:d:' + sha('stranger25@example.org')).c && !s.q('select count(*) as c from reset_codes where k = ?', sha('stranger25@example.org')).c, 'and counts none of the email\'s own tries, makes no code');
    ok(said.length === 2 && said.every((l) => l === 'pawhaven-api mail budget used'), 'one log line each, with no address: ' + JSON.stringify(said));
    ok(8 + 12 + 80 <= 100, 'with the letters (LT_DAY 80) the three budgets fit Resend\'s 100 a day');
    // an old address that no mail can go to takes no place
    s.x("insert into users (id, email, created_at, guest) values ('odd', 'x<odd@example.org>', 1, 0)");
    const t = await mk({});
    t.x("insert into users (id, email, created_at, guest) values ('odd', 'x<odd@example.org>', 1, 0)");
    await t.call('POST', '/forgot', { email: 'x<odd@example.org>' }, null, '198.51.100.42');
    ok(!t.q("select count(*) as c from rate where k like 'mail:r:%'").c, 'an address no mail can go to takes no place in the day\'s budget');

    // letters confirmations: the day's total is read before the account's own counters
    const c = await mk({ LETTERS_KEY: 'k'.repeat(40), LETTERS_FROM: '0' });
    const hon = (await c.call('POST', '/register', { email: 'honest@example.com', password: 'honest-player-1' })).json;
    c.x('insert into rate (k, n, reset_at) values (?, 8, ?)', 'mail:c:' + new Date(Date.now()).toISOString().slice(0, 10), Date.now() + 2 * DAY);
    const st = []; for (let i = 0; i < 4; i++) st.push((await c.call('POST', '/letters', { on: true, lang: 'en' }, hon.token, '198.51.100.' + (50 + i))).status);
    ok(st.every((x) => x === 429) && !c.q("select count(*) as c from rate where k like 'lt:c%'").c, 'a used-up day answers 429 and costs the player none of their own tries');
    c.x("delete from rate where k like 'mail:c:%'");
    ok((await c.call('POST', '/letters', { on: true, lang: 'en' }, hon.token, '198.51.100.60')).status === 200 && c.mails.length === 1, 'the next free day the player\'s confirmation goes out');
  });
  await at('2026-12-09T12:00:00Z', async () => { // a Wednesday (UTC): no letters go out Wednesday to Saturday
    const s = await mk();
    for (let i = 0; i < 70; i++) s.x("insert into users (id, email, created_at, guest) values (?, ?, 1, 0)", 'u' + i, 'player' + i + '@example.org');
    for (let i = 0; i < 70; i++) await s.call('POST', '/forgot', { email: 'player' + i + '@example.org' }, null, v6('2001:db8:' + (200 + i) + ':1'));
    ok(s.mails.length === 60, `code mails Wednesday to Saturday: 60 a UTC day (${s.mails.length})`);
    const o = await mk({ MAIL_RESET_DAY: '3' });
    for (let i = 0; i < 5; i++) o.x("insert into users (id, email, created_at, guest) values (?, ?, 1, 0)", 'u' + i, 'player' + i + '@example.org');
    for (let i = 0; i < 5; i++) await o.call('POST', '/forgot', { email: 'player' + i + '@example.org' }, null, '198.51.100.' + (70 + i));
    ok(o.mails.length === 3, 'the Worker variable MAIL_RESET_DAY still overrides (' + o.mails.length + ')');
  });

  /* 5. the email check */
  {
    const s = await mk();
    for (const e of ['x<victim@gmail.com>', 'a,b<victim@gmail.com>', 'a;b@gmail.com', '"x"@gmail.com', 'a@b.com,c@d.com', 'a(b)@gmail.com', 'a@[1.2.3.4].com', 'a\u0000b@gmail.com'])
      ok((await s.call('POST', '/register', { email: e, password: 'attacker-pass-1' }, null, v6('2001:db8:' + e.length + ':9'))).json.error === 'invalid_email', 'a new account refuses ' + JSON.stringify(e));
    for (const e of ['ana+dogs@gmail.com', 'o\'brien@example.ie', 'first.last@sub.example.co.uk', 'pup@doggo.photography', 'ユーザー@例え.jp'])
      ok((await s.call('POST', '/register', { email: e, password: 'honest-player-1' }, null, v6('2001:db8:' + e.length + ':8'))).status === 200, 'a real address still signs up: ' + e);
    // an address accepted before the stricter check: it still logs in; no mail goes to it
    const id = crypto.randomUUID(), salt = crypto.randomBytes(16).toString('hex'), hash = crypto.pbkdf2Sync('old-account-1', Buffer.from(salt, 'hex'), 100000, 32, 'sha256').toString('hex');
    s.x('insert into users (id, email, pw_hash, pw_salt, created_at, guest) values (?, ?, ?, ?, ?, 0)', id, 'x<old@gmail.com>', hash, salt, Date.now());
    ok((await s.call('POST', '/login', { email: 'x<old@gmail.com>', password: 'old-account-1' })).status === 200, 'an account made before the check still logs in');
    const m0 = s.mails.length, f = await s.call('POST', '/forgot', { email: 'x<old@gmail.com>' });
    ok(f.status === 200 && f.json.mail === true && s.mails.length === m0, 'and /forgot answers as ever, but no mail goes to an address that is not one plain address');
  }

  /* 6. sign-in: the same work for unknown emails; a daily limit per account */
  {
    const s = await mk({ RATE_SCALE: '1000' });
    await s.call('POST', '/register', { email: 'known@example.com', password: 'the-right-password' });
    const time = async (email) => { const t = process.hrtime.bigint(); for (let i = 0; i < 10; i++) await s.call('POST', '/login', { email, password: 'wrong-password' }); return Number(process.hrtime.bigint() - t) / 10e6; };
    await time('warm@example.com');
    const k = await time('known@example.com'), u = await time('nobody@example.com');
    ok(u > k * 0.6 && u < k * 1.6, `an unknown email takes as long as a known one (${u.toFixed(1)} vs ${k.toFixed(1)} ms)`);
    const d = await mk();
    await d.call('POST', '/register', { email: 'daily@example.com', password: 'the-right-password' });
    let st = [];
    for (let w = 0; w < 10; w++) { for (let i = 0; i < 10; i++) st.push((await d.call('POST', '/login', { email: 'daily@example.com', password: 'wrong-' + i }, null, v6('2001:db8:' + w + ':' + i))).status); expire(d, 'login:' + sha('daily@example.com')); }
    const after = await d.call('POST', '/login', { email: 'daily@example.com', password: 'the-right-password' }, null, '198.51.100.77');
    ok(st.every((x) => x === 401) && after.status === 429 && after.json.error === 'rate_limited', 'after 100 tries in a day an account takes no more that day');
  }

  /* 7. guests */
  {
    const s = await mk({ TIDY: '1' });
    const old = (await s.call('POST', '/guest', {}, null, '198.51.100.5')).json, live = (await s.call('POST', '/guest', {}, null, '198.51.100.6')).json;
    const up = (await s.call('POST', '/guest', {}, null, '198.51.100.7')).json, fresh = (await s.call('POST', '/guest', {}, null, '198.51.100.8')).json;
    for (const g of [old, live, up]) {
      await s.call('PUT', '/save', { data: { v: 1, coins: 3 }, rev: 1, changed_at: new Date().toISOString() }, g.token);
      for (let i = 0; i < 3; i++) await s.call('POST', '/backups', { data: { v: 1, coins: i }, reason: 'x' + i }, g.token);
    }
    ok(s.q('select count(*) as n from save_backups where user_id = ?', live.user.id).n === 2, 'a guest keeps two backups');
    const upd = await s.call('POST', '/register', { email: 'was-guest@example.com', password: 'was-guest-pw-1' }, up.token, '198.51.100.7');
    for (let i = 0; i < 6; i++) await s.call('POST', '/backups', { data: { v: 1, coins: i }, reason: 'y' + i }, upd.json.token);
    ok(s.q('select count(*) as n from save_backups where user_id = ?', up.user.id).n === 5, 'an email account keeps five');
    const long = Date.now() - 900 * DAY;
    s.x('update users set created_at = ? where id in (?, ?, ?, ?)', long, old.user.id, live.user.id, up.user.id, fresh.user.id);
    s.x('update users set created_at = ? where id = ?', Date.now(), fresh.user.id);
    s.x('delete from sessions where user_id in (?, ?, ?)', old.user.id, up.user.id, fresh.user.id); // old: no login left anywhere
    s.x('update sessions set last_seen = ? where user_id = ?', Date.now() - 300 * DAY, live.user.id); // a guest's login lasts 400 days unused
    await s.call('GET', '/');
    const has = (id) => s.q('select count(*) as n from users where id = ?', id).n;
    ok(!has(old.user.id) && !s.q('select count(*) as n from saves where user_id = ?', old.user.id).n && !s.q('select count(*) as n from save_backups where user_id = ?', old.user.id).n, 'a guest with no login left goes, with its save and backup');
    ok(has(live.user.id) && (await s.call('GET', '/save', null, live.token)).json.save.data.coins === 3, 'a guest with a live login stays, however old');
    ok(has(up.user.id) && has(fresh.user.id), 'a guest that added an email is no guest, and a guest made in the last minutes stays');
    const far = (await s.call('POST', '/guest', {}, null, '198.51.100.9')).json;
    s.x('update sessions set last_seen = ? where user_id = ?', Date.now() - 401 * DAY, far.user.id); s.x('update users set created_at = ? where id = ?', long, far.user.id);
    const farMe = (await s.call('GET', '/me', null, far.token)).status; await s.call('GET', '/'); // the login row goes, then the guest
    ok(farMe === 401 && !has(far.user.id), 'a guest login unused for more than 400 days has ended, and the guest goes');
    const acc = (await s.call('POST', '/login', { email: 'was-guest@example.com', password: 'was-guest-pw-1' }, null, '198.51.100.30')).json;
    s.x('update sessions set last_seen = ? where token_hash = ?', Date.now() - 61 * DAY, sha(acc.token));
    await s.call('GET', '/');
    ok(!s.q('select count(*) as n from sessions where token_hash = ?', sha(acc.token)).n && has(up.user.id), 'an email account\'s login unused for 60 days is removed, the account stays');
  }

  /* 8. masked emails; 9. 60 days; 10. log out on all devices */
  {
    const s = await mk();
    const R = await s.call('POST', '/register', { email: 'Alice.Private@example.com', password: 'alice-password-1' });
    const L = await s.call('POST', '/login', { email: 'alice.private@example.com', password: 'alice-password-1' }, null, '198.51.100.9');
    const M = await s.call('GET', '/me', null, R.json.token);
    await s.call('POST', '/forgot', { email: 'alice.private@example.com' });
    const C = await s.call('POST', '/reset-code', { email: 'alice.private@example.com', code: codeOf(s.mails[s.mails.length - 1]), password: 'alice-password-2' });
    const all = [R, L, M, C];
    ok(all.every((r) => r.json.user.email === 'a…@example.com'), 'sign-up, log-in, /me and the reset answer carry the email masked as the game shows it: ' + M.json.user.email);
    ok(all.every((r) => !/alice/i.test(r.text)), 'the full address is in no answer');
    const G = await s.call('POST', '/guest', {}, null, '198.51.100.10');
    ok(G.json.user.email === null && (await s.call('GET', '/me', null, G.json.token)).json.user.email === null, 'a guest still has email null');

    const tok = C.json.token, th = sha(tok);
    s.x('update sessions set last_seen = ? where token_hash = ?', Date.now() - 59 * DAY, th);
    ok((await s.call('GET', '/me', null, tok)).status === 200 && s.q('select last_seen from sessions where token_hash = ?', th).last_seen > Date.now() - DAY, 'a login used within 60 days works and slides on');
    s.x('update sessions set last_seen = ? where token_hash = ?', Date.now() - 61 * DAY, th);
    ok((await s.call('GET', '/me', null, tok)).status === 401, 'a login unused for more than 60 days has ended');

    const d1t = (await s.call('POST', '/login', { email: 'alice.private@example.com', password: 'alice-password-2' }, null, '198.51.100.11')).json.token;
    const d2t = (await s.call('POST', '/login', { email: 'alice.private@example.com', password: 'alice-password-2' }, null, '198.51.100.12')).json.token;
    const other = (await s.call('POST', '/register', { email: 'bob@example.com', password: 'bob-password-12' }, null, '198.51.100.13')).json.token;
    ok((await s.call('POST', '/logout/all', {})).status === 401, 'POST /logout/all needs a login');
    const gl = await s.call('POST', '/logout/all', {}, G.json.token);
    ok(gl.status === 403 && gl.json.error === 'no_account' && (await s.call('GET', '/me', null, G.json.token)).status === 200, 'a guest gets 403 no_account and keeps its login');
    const lo = await s.call('POST', '/logout/all', {}, d1t);
    ok(lo.status === 200 && lo.text === '{"ok":true}', 'POST /logout/all answers { ok: true }');
    ok((await s.call('GET', '/me', null, d1t)).status === 401 && (await s.call('GET', '/me', null, d2t)).status === 401 && !s.q('select count(*) as n from sessions s join users u on u.id = s.user_id where u.email = ?', 'alice.private@example.com').n, 'every login of the account has ended, this one too');
    ok((await s.call('GET', '/me', null, other)).status === 200, 'another account keeps its login');
    const one = (await s.call('POST', '/login', { email: 'bob@example.com', password: 'bob-password-12' }, null, '198.51.100.21')).json.token;
    for (let i = 0; i < 10; i++) { await s.call('POST', '/logout/all', {}, one); s.x('insert or ignore into sessions (token_hash, user_id, created_at, last_seen) select ?, id, ?, ? from users where email = ?', sha(one), Date.now(), Date.now(), 'bob@example.com'); }
    ok((await s.call('POST', '/logout/all', {}, one)).json.error === 'rate_limited', 'at most 10 an hour per account');
  }

  console.log(`${passes} passed, ${fails} failed (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  if (!fails) console.log('ALL OK');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('  CRASH', e && e.stack || e); process.exit(1); });
