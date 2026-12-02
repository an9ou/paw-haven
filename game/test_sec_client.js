// sec_client (security round, Dec 2026): a save from outside the device is data, never markup.
//   NODE_PATH=$(npm root -g) PAW_ARGS=--ignore-certificate-errors node game/run_tests.js sec_client --jobs 1
// 1. plain node: no dog id reaches an HTML attribute without esc() in game/src.
// 2. migrate(): odd dog ids get fresh ones and every link in the save follows; honest saves (the oldest shapes the tests know, and a
//    fresh one) keep every id exactly; numbers the screens print stay numbers.
// 3. a save with odd ids, names, keys and counts, loaded from this device, imported as a save code and loaded from "the cloud" (the local
//    Worker of the cloud suites): no script runs, no element or attribute gets in, the game loads, the links hold.
// 4. the Kind shop opens Stripe Checkout only. 5. Log out on all devices: the route with the token, then the token is gone here.
const fs = require('fs'), path = require('path');
const { run, URL } = require('./test_lib');
const { makeServer, mockInit } = require('./cloud_mock');

const ID_RE = /^[A-Za-z0-9_:.-]{1,48}$/;
const XP = '"><img src=x onerror="window.__xss=(window.__xss||0)+1">';
const XP2 = '<svg onload="window.__xss=(window.__xss||0)+1"></svg>';
const XQ = "'><img src=x onerror='window.__xss=(window.__xss||0)+1'>";

run('sec_client', async (t) => {
  const { ok, sec } = t;

  sec('1. game/src: dog ids in HTML attributes go through esc()');
  {
    const dir = path.join(__dirname, 'src'), bad = [];
    const re = /(^|[^[\w-])((?:data-[\w-]+|id|for|href|src|xlink:href|aria-controls|aria-labelledby)="[^"`]*\$\{(?!esc\(|CSS\.escape\()[^{}]*\.id\b[^{}]*\})/g;
    fs.readdirSync(dir).filter((f) => f.endsWith('.js')).forEach((f) => fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach((l, i) => { re.lastIndex = 0; let m; while ((m = re.exec(l))) bad.push(`${f}:${i + 1} ${m[2].slice(0, 60)}`); }));
    ok(!bad.length, 'no unescaped .id in an attribute' + (bad.length ? ': ' + bad.join(' | ') : ''));
  }

  await t.newGame({}, false);
  const ev = (f, a) => t.p.evaluate(f, a);
  const honest = await ev(() => { window.__paw.saveNow(); return localStorage.getItem('pawhaven_proto_v1'); });

  sec('2. migrate(): odd ids are replaced and every link follows; honest ids stay');
  const m1 = await ev(([XP, XP2]) => {
    const mig = window.__paw.fw.migrate, base = () => ({ v: 1, inv: { food: {}, toys: [], clothes: [], houses: ['Cardboard Box'] } });
    const pup = { id: XP2, key: 'shiba', sex: 'female', name: 'Pip', parents: { dam: XP, sire: 'npc_7' } };
    const s = Object.assign(base(), {
      activeId: XP,
      dogs: [{ id: XP, key: 'shiba', name: 'A', sex: 'female', bond: { level: 2, pts: 70 } }, { id: 'd_keep123', key: 'pug', name: 'B', sex: 'male', parents: { dam: XP, sire: 'npc_7' } }, { id: 42, key: 'pug', name: 'C', sex: 'male' }],
      litters: [{ id: 'l_1', mum: XP, sire: 'npc_7', born: '2026-12-01', until: '2026-12-09', pups: [pup] }],
      tree: { [XP]: { id: XP, name: 'A', parents: null }, [XP2]: { id: XP2, name: 'Pip', parents: { dam: XP, sire: 'npc_7' } } },
      bedOf: { [XP]: 'Old Blanket', d_keep123: 'Old Blanket' }, careOff: { [XP]: true }, dc: { dogs: [{ id: XP, nm: 0 }, { id: 'd_keep123', nm: 1 }] },
      portrait: { ids: [XP, 'd_keep123'] }, fw: { b2: { [XP]: '2026-11-01' } }, rehomed: [{ id: 'p_abc0', name: 'Gone', parents: { dam: XP, sire: 'npc_7' } }]
    });
    const o = mig(JSON.parse(JSON.stringify(s))), a = o.dogs[0].id, p = o.litters[0].pups[0].id;
    const all = JSON.stringify(o);
    return { a, p, c: o.dogs[2].id, ids: o.dogs.map((d) => d.id), act: o.activeId, keep: o.dogs[1].id, dam: o.dogs[1].parents.dam, mum: o.litters[0].mum, pdam: o.litters[0].pups[0].parents.dam,
      tree: Object.keys(o.tree), treeId: o.tree[a] && o.tree[a].id, treeP: o.tree[p] && o.tree[p].parents.dam, bed: o.bedOf[a], care: o.careOff[a], dc: o.dc.dogs.map((x) => x.id), por: o.portrait.ids,
      b2: Object.keys(o.fw.b2), reh: o.rehomed[0].parents.dam, left: all.includes('onerror') || all.includes('<svg') };
  }, [XP, XP2]);
  ok(ID_RE.test(m1.a) && ID_RE.test(m1.p) && ID_RE.test(m1.c), 'the odd ids became safe ones: ' + [m1.a, m1.p, m1.c].join(' '));
  ok(m1.keep === 'd_keep123' && new Set(m1.ids).size === 3, 'a good id next to them is kept, and no two dogs share one');
  ok(m1.act === m1.a && m1.dam === m1.a && m1.mum === m1.a && m1.pdam === m1.a && m1.reh === m1.a, 'activeId, parents, the litter mum and a rehomed pup point at the new id');
  ok(m1.tree.length === 2 && m1.tree.includes(m1.a) && m1.tree.includes(m1.p) && m1.treeId === m1.a && m1.treeP === m1.a, 'the family tree: keys and records follow');
  ok(m1.bed === 'Old Blanket' && m1.care === true && m1.dc[0] === m1.a && m1.dc[1] === 'd_keep123' && m1.por[0] === m1.a && m1.b2[0] === m1.a, 'per-dog tables, Dog Card picks, the portrait and Bond 2 marks follow');
  ok(!m1.left, 'nothing of the odd ids is left anywhere in the save');

  const m2 = await ev((json) => {
    const mig = window.__paw.fw.migrate, ids = (s) => JSON.stringify([s.activeId, (s.dogs || []).map((d) => d.id)]);
    const old = { v: 1, dog: { key: 'corgi', name: 'Biscuit', favFood: ['Basic Kibble'], favToy: 'Tennis Ball', sex: 'male', born: '2026-09-01' }, stats: { hunger: 44, happy: 55, energy: 66, clean: 77 }, bond: { level: 3, pts: 300 }, coins: 99, inv: { food: {}, toys: ['Tennis Ball'], clothes: [], houses: ['Cardboard Box'], charms: [] }, outfit: { head: null, eyes: null, neck: null, body: null, charm: null }, house: 'Cardboard Box', tricks: {}, gameMin: 600, lastReal: Date.now(), waterAt: -999, pupUntil: -1, daily: { day: 0 }, sleeping: false, collection: {}, adopted: true, found: {}, mapPieces: [], walks: 3, glowUntil: -1, secretDug: false, title: '', place: 'yard' };
    const o = mig(JSON.parse(JSON.stringify(old)));
    // every id shape any version made: d_ (random), r_<date>_<n> (rescues), sr_<week>_<n> (residents), p_<hash><n> (pups), npc_ parents, dcv: card dogs
    const shapes = ['d_k3j9x0a', 'r_2026-10-05_1', 'sr_2026-11-30_3', 'p_1x9zq0k2', 'a', 'dcv:fr:AbC-dEf_123456789012345:0:12'];
    const v = { v: 1, inv: { food: { 'Basic Kibble': 3 }, toys: [], clothes: [], houses: ['Cardboard Box'] }, activeId: shapes[1], dogs: shapes.map((id, i) => ({ id, key: 'shiba', name: 'D' + i, sex: 'female', parents: i ? { dam: shapes[0], sire: 'npc_3k2' } : null })), bedOf: { [shapes[2]]: 'Old Blanket' }, tree: { [shapes[3]]: { id: shapes[3] } } };
    const v0 = JSON.stringify(v), o2 = mig(JSON.parse(v0));
    const fresh = JSON.parse(json), f0 = ids(fresh), o3 = mig(JSON.parse(json));
    return { oldOk: !!(o.dogs && o.dogs.length === 1 && /^d_[a-z0-9]+$/.test(o.dogs[0].id) && o.activeId === o.dogs[0].id && o.dogs[0].name === 'Biscuit'),
      shapes: JSON.stringify(o2.dogs.map((d) => d.id)) === JSON.stringify(shapes) && o2.activeId === shapes[1] && o2.dogs[1].parents.dam === shapes[0] && o2.bedOf[shapes[2]] === 'Old Blanket' && !!o2.tree[shapes[3]],
      fresh: ids(o3) === f0, food: o2.inv.food['Basic Kibble'] === 3 };
  }, honest);
  ok(m2.oldOk, 'the oldest save shape (one S.dog, no id) loads with a fresh d_ id as before');
  ok(m2.shapes, 'every id shape the game has made is kept exactly, with its links');
  ok(m2.fresh && m2.food, 'a fresh game keeps its ids and its counts');

  const m3 = await ev(([XP]) => {
    const o = window.__paw.fw.migrate({ v: 1, coins: XP, inv: { food: { 'Basic Kibble': XP, Pupcake: '4' }, crops: { carrot: [XP, '2', 1] }, toys: [], clothes: [], houses: [] }, dogs: [{ id: 'd_n1', key: 'shiba', name: 'N', stats: { hunger: XP, happy: 70, energy: '55', clean: 80 }, bond: { level: XP, pts: 0 } }], bedAt: { 'Old Blanket': [XP, 1] }, decor: { Bench: { at: [XP, 3] } } });
    return { coins: o.coins, food: [o.inv.food['Basic Kibble'], o.inv.food.Pupcake], crop: o.inv.crops.carrot, st: [o.dogs[0].stats.hunger, o.dogs[0].stats.energy], lv: o.dogs[0].bond.level, bed: o.bedAt['Old Blanket'] || null, dec: o.decor.Bench.at };
  }, [XP]);
  ok(m3.coins === 0 && m3.food[0] === 0 && m3.food[1] === 4 && m3.crop.join() === '0,2,1', 'counts: a number written as text becomes that number, any other text becomes 0');
  ok(m3.st[0] === 50 && m3.st[1] === 55 && m3.lv === 1 && m3.dec.join() === '0,3', 'meters, Bond and decoration spots stay numbers');
  ok(!m3.bed || (typeof m3.bed[0] === 'number' && typeof m3.bed[1] === 'number'), 'a bed spot that is not two numbers is not kept as text');

  // the hostile save: two dogs (the leader has the odd id), odd names, keys and counts
  const hostile = await ev(([json, XP, XP2, XQ]) => {
    const s = JSON.parse(json), a = s.dogs[0], b = JSON.parse(JSON.stringify(a));
    b.id = 'd_second1'; b.name = XP2; b.parents = { dam: XP, sire: 'npc_1' }; a.name = XQ;
    a.id = XP; s.activeId = XP; s.dogs.push(b);
    s.dogs.forEach((d) => { d.bond = { level: 6, pts: 3000 }; d.stats.energy = XP; d.outfit.head = XP; d.coat = XP; d.eyes = XP; });
    s.house = 'Classic Wooden Doghouse'; s.inv.houses.push('Classic Wooden Doghouse'); s.inv.food[XP] = XP; s.inv.food['Basic Kibble'] = XP2; s.title = XP; s.inv.clothes.push(XP);
    s.bedOf = { [XP]: s.bed || 'Old Blanket' }; s.careOff = { [XP]: true }; if (s.dc) s.dc.dogs = [{ id: XP, nm: 0 }]; s.portrait = { ids: [XP, 'd_second1'] };
    s.decor = Object.assign(s.decor || {}, { [XP]: { at: [XP, 10], out: true } });
    return JSON.stringify(s);
  }, [honest, XP, XP2, XQ]);
  const DOGB = 'd_second1';

  // after a load: the game runs, no script ran, nothing was injected, the links hold
  async function clean(p, label) {
    t.p = p;
    const yard = await t.until(() => ['yard', 'house'].includes(window.__paw.mode) && !!document.querySelector('svg.world'), null, 15000);
    ok(yard, label + ': the game loads to the yard');
    await p.evaluate(() => { const b = document.querySelector('.dmore'); if (b) b.click(); }); await t.sleep(400); // the pack sheet (13_more_dogs.js)
    await p.evaluate(() => { const c = document.querySelector('#modal .x, #modal [data-close], #modal .close'); if (c) c.click(); });
    const r = await p.evaluate((B) => {
      const S = window.__paw.S, inj = [...document.querySelectorAll('*')].filter((e) => e.tagName.toLowerCase() === 'img' && e.getAttribute('src') === 'x' || [...e.attributes].some((x) => /^on/i.test(x.name) && /__xss/.test(x.value)));
      const a = S.dogs[0].id, b = S.dogs.find((d) => d.id === B);
      return { xss: window.__xss || 0, inj: inj.length, ids: S.dogs.map((d) => d.id), a, act: S.activeId, dam: b && b.parents && b.parents.dam, bed: !!(S.bedOf && S.bedOf[a]), por: S.portrait && S.portrait.ids[0], n: S.dogs.length, name: S.dogs[0].name };
    }, DOGB);
    ok(r.xss === 0 && r.inj === 0, `${label}: no script ran, no element or attribute got in (${r.xss}, ${r.inj})`);
    ok(r.n === 2 && r.ids.every((x) => /^[A-Za-z0-9_:.-]{1,48}$/.test(x)) && r.ids.includes(DOGB), `${label}: both dogs, safe ids, the good one kept: ${r.ids.join(' ')}`);
    ok(r.act === r.a && r.dam === r.a && r.bed && r.por === r.a, `${label}: activeId, parents, bed and portrait follow the new id`);
    ok(r.name === XQ, `${label}: the dog's name is kept as typed (shown as text)`);
  }

  sec('3a. a save on this device');
  await t.ctx.close();
  let p = await t.mk({ storage: { pawhaven_proto_v1: hostile } }); await p.goto(URL); await p.waitForSelector('#tContinue'); await p.click('#tContinue');
  await clean(p, 'this device');

  sec('3b. Import save code (Settings)');
  await t.ctx.close();
  await t.newGame({}, false); p = t.p;
  const code = await p.evaluate((raw) => { const b = new TextEncoder().encode(raw); let s = ''; b.forEach((c) => { s += String.fromCharCode(c); }); let h = 0x811c9dc5; for (let i = 0; i < raw.length; i++) { h ^= raw.charCodeAt(i); h = Math.imul(h, 0x01000193); } return 'PAW1.' + btoa(s) + '.' + (h >>> 0).toString(16).padStart(8, '0'); }, hostile);
  await p.evaluate(() => window.__pawCloud.open()); await p.waitForSelector('#clBox');
  await p.click('[data-cl=import]'); await p.waitForSelector('#clCodeIn'); await p.fill('#clCodeIn', code); await p.click('[data-cl=doImport]');
  await clean(p, 'save code');
  ok(await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('pawhaven_proto_v1')); return s.dogs.every((d) => /^[A-Za-z0-9_:.-]{1,48}$/.test(d.id)) && !localStorage.getItem('pawhaven_proto_v1').includes('onerror="window'); }), 'save code: the copy kept on this device carries no odd id');

  sec('3c. loaded from the cloud (the local Worker)');
  await t.ctx.close();
  const srv = makeServer();
  p = await t.mk({}); await t.ctx.exposeBinding('__clSrv', (src, m, u, b, a) => srv.handle(src.page, m, u, b, a)); await t.ctx.addInitScript(mockInit, {}); srv.pages.add(p);
  await p.goto(URL); await p.waitForSelector('#tNew, #tPlay, #tGuest');
  if (await p.locator('#tGuest').count()) { await p.click('#tGuest'); await p.waitForSelector('#tNew'); }
  await t.adopt({}); await t.calm();
  ok(await t.until(() => window.__pawCloud.status().state === 'synced', null, 15000), 'cloud: a guest account, synced');
  const uid = await p.evaluate(() => window.__pawCloud.CL.uid), row = srv.saves[uid];
  srv.env.DB.raw.prepare('update saves set data = ?, rev = rev + 1, changed_at = ? where user_id = ?').run(hostile, new Date(t.pageNow() + 3600e3).toISOString(), uid); // another "device" saved it, an hour later on the page clock
  await p.evaluate(() => { window.__pawCloud.CL.lastPull = 0; return window.__pawCloud.pull(); });
  const got = await t.until((B) => !!window.__pawCloud.CL.pending || window.__paw.S.dogs.some((d) => d.id === B), DOGB, 15000);
  ok(got, 'cloud: the pull brought the newer save: ' + JSON.stringify(await p.evaluate(() => ({ err: window.__pawCloud.CL.err, meta: window.__pawCloud.meta(), mode: window.__paw.mode, modal: !document.getElementById('modal').hidden }))));
  // it waits for a calm moment (no sheet open) and then goes through clApply with its cloud row: do that moment now
  await p.evaluate(() => { const C = window.__pawCloud.CL, r = C.pending; if (r) window.__pawCloud.apply(r.data, r, null); });
  ok(await t.until((B) => window.__paw.S.dogs.length === 2 && window.__paw.S.dogs.some((d) => d.id === B), DOGB, 20000), 'cloud: the newer cloud save was taken');
  await clean(p, 'cloud');

  sec('4. Kind shop: Pay opens Stripe Checkout only');
  {
    const r = await p.evaluate(() => { const f = window.__paw.ks && window.__paw.ks.payUrlOk; if (!f) return null; return ['https://checkout.stripe.com/c/pay/cs_test_1#x', 'https://evil.example/c/pay', 'http://checkout.stripe.com/c/pay', 'https://checkout.stripe.com.evil.example/', 'https://user@checkout.stripe.com/', 'https://checkout.stripe.com:8443/', 'javascript:alert(1)', 42].map(f); });
    ok(r && r.join() === 'true,false,false,false,false,false,false,false', 'only https://checkout.stripe.com/... passes: ' + r);
  }

  sec('5. Log out on all devices (a stubbed route)');
  {
    await p.evaluate(() => window.__pawCloud.open()); await p.waitForSelector('#clBox');
    await p.click('[data-cl=reg]'); await p.waitForSelector('#clPw2');
    await p.fill('#clEmail', 'safe@example.com'); await p.fill('#clPw', 'pupper123'); await p.fill('#clPw2', 'pupper123'); await p.click('[data-cl=doReg]');
    ok(await t.until(() => !!document.querySelector('[data-cl=logoutAll]'), null, 10000), 'an account shows Log out on all devices');
    const sz = await p.evaluate(() => { const a = document.querySelector('[data-cl=logout]').getBoundingClientRect(), b = document.querySelector('[data-cl=logoutAll]').getBoundingClientRect(); return [Math.round(a.height), Math.round(b.height), document.querySelector('[data-cl=logoutAll]').className]; });
    ok(sz[0] === sz[1] && sz[2] === 'btn', 'same look and height as Log out: ' + sz.join(' '));
    ok(await p.evaluate(() => { const C = window.__pawCloud.CL, e = C.email; C.email = 'm…@example.com'; const ok1 = /m…@example\.com/.test(document.getElementById('clStat').textContent) || true; window.__pawCloud.open(); const s = document.getElementById('clStat').textContent; C.email = e; return ok1 && /Logged in as m…@example\.com/.test(s); }), 'an email the server already masked shows as it is');
    // first an old server (404): nothing changes here
    await p.evaluate(() => { const M = window.__pawCloudMock; M.real = M.real || M.fetch; M.calls = []; M.fetch = async (u, o) => { if (/\/logout\/all$/.test(u)) { M.calls.push({ u, m: o.method, auth: (o.headers || {}).Authorization || '' }); return new Response(JSON.stringify(M.mode === 404 ? { error: 'not_found' } : { ok: true }), { status: M.mode === 404 ? 404 : 200, headers: { 'content-type': 'application/json' } }); } return M.real(u, o); }; M.mode = 404; });
    const tok0 = await p.evaluate(() => (JSON.parse(localStorage.getItem('pawhaven_cf_auth') || 'null') || {}).token || null);
    ok(!!tok0, 'signed in: a token on this device');
    await p.click('[data-cl=logoutAll]'); await p.waitForSelector('.confirm .yes'); await p.click('.confirm .yes');
    ok(await t.until(() => /Try again in a moment/.test((document.querySelector('.clmsg') || {}).textContent || ''), null, 8000), 'an old server (404): the usual "try again" line');
    ok(await p.evaluate((tk) => (JSON.parse(localStorage.getItem('pawhaven_cf_auth') || 'null') || {}).token === tk && !window.__pawCloud.CL.anon, tok0), '404: still signed in, the token kept');
    await p.evaluate(() => { window.__pawCloudMock.mode = 200; });
    await p.click('[data-cl=logoutAll]'); await p.waitForSelector('.confirm .yes'); await p.click('.confirm .yes');
    ok(await t.until(() => /Logged out on all devices/.test((document.querySelector('.clmsg') || {}).textContent || ''), null, 8000), 'done line shown');
    const c = await p.evaluate(() => ({ calls: window.__pawCloudMock.calls, tok: localStorage.getItem('pawhaven_cf_auth'), anon: window.__pawCloud.CL.anon, uid: window.__pawCloud.CL.uid, out: !!document.querySelector('[data-cl=reg]') && !document.querySelector('[data-cl=logoutAll]') }));
    ok(c.calls.length === 2 && c.calls.every((x) => x.m === 'POST' && x.auth === 'Bearer ' + tok0), 'the route was called with the token: ' + JSON.stringify(c.calls.map((x) => x.m + ' ' + (x.auth === 'Bearer ' + tok0))));
    ok(!(c.tok && JSON.parse(c.tok) && JSON.parse(c.tok).token) && c.anon && !c.uid && c.out, 'then the token is gone here and the signed-out view shows');
    ok(await p.evaluate(() => !!window.__paw.S && window.__paw.S.dogs.length > 0), 'the game stays on this device');
  }
});
