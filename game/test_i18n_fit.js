// I18N FIT (v2.14, the owner via the Game Manager: "make sure all languages can fit in all the menus, windows, boxes; all sizes can be adjusted
// when needed"). The MEASURING TOOL only: it opens every screen of the game in every language at every size and lists text that does not fit.
//   node game/run_tests.js i18n_fit [--jobs N]          (its own group `fit`: not in `all` or `phone`; about 45 min for 12 languages x 5 sizes with --jobs 3 on 4 cores, about 2 min per session)
//   PAW_LANGS=en,th node game/run_tests.js i18n_fit       a few languages              PAW_FIT_SIZES=desktop,iphone15   a few sizes
//   PAW_FIT_REPORT_ONLY=1                                 report mode: always passes (the report is still written)
//   PAW_FIT_JOBS=N                                        parallel browsers (default: the runner's --jobs, else CPU cores - 1)
//   PAW_FIT_SCREENS=title,yard,...                        only the steps whose name starts with one of these (debugging)
// Output: game/test_logs/i18n_fit.json (every finding), game/test_logs/i18n_fit.md (counts per language x size x kind, the worst 50 deduped by
// selector + kind across languages, with the i18n key), game/test_logs/fit_shots/ (the 30 worst, the element framed in red).
// The suite FAILS while any finding remains (or a screen could not be opened), and always prints the summary. Checks and false-positive
// rules: game/fit_lib.js; how to read and run it: docs/i18n/coord/FIT.md.
//
// Sizes: desktop 1280x720 (also the itch.io embed: "Viewport dimensions 1280 x 720", brand/itch/description.md, and the doodledoggo.app game box
// wider than 820 px: site/js/site.js draws the game at 1280 px and scales the frame down, so its layout is this one); embed = the doodledoggo.app
// game box on a 768 px tablet (portrait iPad: the box is 684 x 716, measured by site_fit, and below 820 px the game is drawn 1:1, in its phone layout, with touch);
// iphone15 393x852 dpr 3, pixel7 412x915 dpr 2.625, small 360x640 dpr 2 (phone layout). Phone rules (44 px taps, 15 / 13 px text) apply to
// every phone-layout size (embed included).
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const M = require('./i18n/msg.js');
const FIT = require('./fit_lib');
const LOGS = path.join(__dirname, 'test_logs'), PARTS = path.join(LOGS, 'i18n_fit_parts'), TMP = path.join(LOGS, 'i18n_fit_tmpshots');
const LANGS_ALL = ['en'].concat(M.CODES.filter((c) => c !== 'en'));
const LANGS = process.env.PAW_LANGS ? process.env.PAW_LANGS.split(',').map((s) => s.trim()).filter(Boolean) : LANGS_ALL;
const SIZES_ALL = ['desktop', 'embed', 'iphone15', 'pixel7', 'small'];
const SIZES = process.env.PAW_FIT_SIZES ? process.env.PAW_FIT_SIZES.split(',').map((s) => s.trim()).filter(Boolean) : SIZES_ALL;
const REPORT_ONLY = !!process.env.PAW_FIT_REPORT_ONLY;
const SCREENS = process.env.PAW_FIT_SCREENS ? process.env.PAW_FIT_SCREENS.split(',').map((s) => s.trim()).filter(Boolean) : null;
const SHOTS_PER_JOB = 30, SHOTS_KEEP = 30;
// captions (13 px floor on phones): the classes the phone CSS sets to 13 px on purpose (game/css/2x_phone_*.css: .small, .stamp, .hw-tag,
// .pd-st, .pd-rules, .cr-cap, .fsub, .pc-mark, .wn-cue, #trainPanel small) and the generic caption classes of the title and cards
// plus every selector the phone CSS itself sets to 13 px (read from game/css at start, under html[data-layout="phone"])
const CAPTIONS = ['small, .small, .sub, .cap, .caption, .crayon-note, .tagline, .stamp, .hw-tag, .hwtag, .badge, .tag, sup, sub'].concat((() => {
  const out = new Set(), dir = path.join(__dirname, 'css');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.css'))) {
    const css = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (/font-size:\s*13(\.\d+)?px/.test(m[2])) m[1].split(',').map((x) => x.trim()).filter((x) => /html\[data-layout="phone"\]/.test(x)).forEach((x) => out.add(x.replace(/html\[data-layout="phone"\]\s*/, '').trim()));
  }
  return [...out].filter(Boolean);
})()).join(', ');
// overlays: whatever is inside these sits on top of the page on purpose (R5 in fit_lib.js)
const LAYERS = '#modal, .buyveil, #toasts, .toast, #bubble, .bubble, .pg-bubble, .pt-bubble, .lptip, .pt-tip, .ps-tip, #gdLayer, #trainPanel, .pw-ov, #mapGo, .onway, .tk-ride, #psTurn, .confirm';

function sizeProfile(size) {
  const { devices } = require('playwright');
  const ph = (base, w, h, dpr) => Object.assign({}, devices[base], { viewport: { width: w, height: h }, screen: { width: w, height: h }, deviceScaleFactor: dpr, defaultBrowserType: undefined });
  const P = {
    desktop: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 },
    embed: { viewport: { width: 684, height: 716 }, screen: { width: 768, height: 1024 }, deviceScaleFactor: 2, hasTouch: true, isMobile: false, userAgent: devices['Desktop Chrome'].userAgent },
    iphone15: ph('iPhone 15', 393, 852, 3),
    pixel7: ph('Pixel 7', 412, 915, 2.625),
    small: ph('Pixel 7', 360, 640, 2),
    i390: ph('iPhone 15', 390, 844, 3),                     // optional: the 390 x 844 phone (v2.36 phone review: the dw fold check runs at small, i390, desktop)
    // optional sizes (not in SIZES_ALL; name them in PAW_FIT_SIZES), test round 17 Nov 2026: the widths between the phone and the 1280 desktop
    laptop: { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 },
    wide: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
    ipad: ph('iPad (gen 7)', 768, 1024, 2),                 // portrait: the phone layout (max-width 820 px)
    ipadL: ph('iPad (gen 7) landscape', 1024, 768, 2),      // landscape: the desktop layout on a touch screen
    air: ph('iPad (gen 7)', 820, 1180, 2),                  // iPad Air portrait: still the phone layout at exactly 820 px
  };
  if (!P[size]) throw new Error('unknown size ' + size);
  devices['FIT ' + size] = P[size]; return 'FIT ' + size;
}

// ======================================================================= master =======================================================================
async function master() {
  const t0 = Date.now();
  fs.rmSync(PARTS, { recursive: true, force: true }); fs.mkdirSync(PARTS, { recursive: true }); fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
  const jobs = []; for (const l of LANGS) for (const s of SIZES) jobs.push(l + ':' + s);
  // the heavy jobs first (phones at dpr 3), so the parallel schedule ends together
  const N = Math.max(1, parseInt(process.env.PAW_FIT_JOBS || process.env.PAW_JOBS || String(Math.max(1, os.cpus().length - 1)), 10));
  console.log(`i18n_fit: ${LANGS.length} languages x ${SIZES.length} sizes = ${jobs.length} sessions, ${N} at a time${REPORT_ONLY ? ' (report mode)' : ''}`);
  const crashed = [];
  await new Promise((done) => {
    let running = 0; const q = jobs.slice();
    const next = () => {
      if (!q.length && !running) return done();
      while (running < N && q.length) {
        const j = q.shift(); running++; const s = Date.now();
        const log = path.join(PARTS, j.replace(':', '_') + '.log'), out = fs.openSync(log, 'w');
        const ch = cp.spawn(process.execPath, [__filename], { env: Object.assign({}, process.env, { FIT_JOB: j }), stdio: ['ignore', out, out] });
        const kill = setTimeout(() => { try { ch.kill('SIGKILL'); } catch (e) { /* gone */ } }, 900000);
        ch.on('exit', (code) => {
          clearTimeout(kill); fs.closeSync(out); running--;
          const ok = fs.existsSync(path.join(PARTS, j.replace(':', '_') + '.json'));
          if (!ok) crashed.push(`${j}: the session crashed (exit ${code}), see ${path.relative(process.cwd(), log)}: ` + (fs.readFileSync(log, 'utf8').split('\n').filter((l) => /CRASH|Error/.test(l))[0] || '').slice(0, 160));
          console.log(`  ${ok ? 'done ' : 'CRASH'} ${j.padEnd(18)} ${Math.round((Date.now() - s) / 1000)} s`);
          next();
        });
      }
    };
    next();
  });
  const all = [], unreached = crashed.slice(), ran = [], states = {};
  for (const j of jobs) {
    const f = path.join(PARTS, j.replace(':', '_') + '.json'); if (!fs.existsSync(f)) continue;
    const part = JSON.parse(fs.readFileSync(f, 'utf8')); all.push(...part.findings); unreached.push(...part.unreached); ran.push(j); states[j] = part.states;
  }
  const meta = { title: 'I18N FIT: the game (suite i18n_fit)', langs: LANGS, sizes: SIZES, ran, unreached, secs: (Date.now() - t0) / 1000, i18nDir: path.join(__dirname, 'i18n'),
    extra: ['## Screens measured per session', '', ...Object.entries(states).map(([j, s]) => `- ${j}: ${s.length} states`)] };
  const kept = FIT.keepShots(all, TMP, path.join(LOGS, 'fit_shots'), SHOTS_KEEP);
  const r = FIT.report('i18n_fit', all, meta);
  console.log('\n' + FIT.summary(all, meta).join('\n'));
  // one check line per session that measured something, so the runner's checks column shows the screens really were measured (0 = nothing opened)
  for (const j of ran) { const n = (states[j] || []).length, f = all.filter((x) => x.lang + ':' + x.size === j).length; console.log(n ? `  ok  ${j}: ${n} states measured, ${f} findings` : `  note ${j}: no states measured`); }
  console.log(`report: ${path.relative(process.cwd(), r.md)}, game/test_logs/i18n_fit.json, ${kept} screenshots in game/test_logs/fit_shots/`);
  console.log('worst 10:'); r.groups.slice(0, 10).forEach((g, i) => console.log(`  ${i + 1}. ${g.worst.kind}/${g.worst.how} ${g.worst.sev} ${g.worst.screen} [${g.worst.lang} ${g.worst.size}] "${g.worst.text}" ${g.worst.sel}`));
  if (unreached.length) { console.log('screens not opened:'); unreached.slice(0, 40).forEach((u) => console.log('  ' + u)); }
  const bad = all.length + unreached.length;
  if (REPORT_ONLY || !bad) console.log(`\nALL OK${bad ? ' (report mode: ' + all.length + ' findings, ' + unreached.length + ' screens not opened)' : ''}`);
  else { console.log(`\nFAILED: ${all.length} findings, ${unreached.length} screens not opened (PAW_FIT_REPORT_ONLY=1 for report mode)`); process.exitCode = 1; }
}

// ======================================================================= one session ==================================================================
async function worker(job) {
  const [lang, size] = job.split(':');
  const { T, URL } = require('./test_lib');
  const dev = sizeProfile(size);
  const t = new T('i18n_fit_' + lang + '_' + size, { lang, timeout: 900000 });
  const findings = [], unreached = [], states = [], kept = [], byKey = new Map(); let shotN = 0;
  const tag = lang + '_' + size;
  const dog = setTimeout(() => { console.log('CRASH watchdog'); process.exit(1); }, 840000); dog.unref();
  // the longest real toast and speech lines of this language (keys used with toast(tt(...)) / say(tt(...)) in game/src, no {vars})
  const lines = (() => {
    let j = {}; try { j = JSON.parse(fs.readFileSync(path.join(__dirname, 'i18n', lang + '.json'), 'utf8')); } catch (e) { /* no table */ }
    const en = JSON.parse(fs.readFileSync(path.join(__dirname, 'i18n', 'en.json'), 'utf8'));
    const src = fs.readdirSync(path.join(__dirname, 'src')).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8')).join('\n');
    const keys = (re) => [...new Set([...src.matchAll(re)].map((m) => m[1]))].filter((k) => en[k] && !/[{<]/.test(en[k]));
    const longest = (ks, n) => ks.map((k) => [k, j[k] || en[k]]).sort((a, b) => b[1].length - a[1].length).slice(0, n);
    return { toast: longest(keys(/\btoast\(tt\('([a-z0-9_.]+)'/g), 2), say: longest(keys(/\bsay\(tt\('([a-z0-9_.]+)'/g), 1) };
  })();
  try {
    await t.launch();
    const phone = !['desktop', 'laptop', 'wide'].includes(size); // ipadL: the desktop layout, but a touch screen keeps the 44 px rule
    const cfg = { phone, stage: '#stage', skip: '#devPanel, #devBtn', captions: CAPTIONS, layers: LAYERS, svgText: '#mapInner [data-area] text, #view [data-area] text' };
    const p0 = await t.mk({ lang, device: dev, prefs: { gdTest: true, tkTest: true, jpTest: true, exTest: true, prTest: true } });
    let p = p0;
    const ev = (f, a) => t.p.evaluate(f, a);
    const sleep = (ms) => t.sleep(ms);
    // wait until fonts are in and no finite animation runs (the sheets and popups fade and slide in), at most 1.5 s
    const settle = async () => {
      await t.p.evaluate(async () => {
        try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* no fonts api */ }
        const t0 = performance.now();
        while (performance.now() - t0 < 1500) {
          const run = document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming && a.effect.getComputedTiming().iterations !== Infinity && !(a.effect.target && a.effect.target.closest && a.effect.target.closest('svg')));
          if (!run.length) break; await new Promise((r) => setTimeout(r, 60));
        }
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      }).catch(() => {});
    };
    const want = (name) => !SCREENS || SCREENS.some((s) => name.startsWith(s));
    // measure what is on screen now as `screen`
    const measure = async (screen) => {
      if (!want(screen)) return;
      await settle();
      let r; try { r = await t.p.evaluate(FIT.MEASURE, cfg); } catch (e) { unreached.push(`${lang} ${size} ${screen}: measure failed: ${e.message.split('\n')[0]}`); return; }
      states.push({ screen, n: r.n, f: r.findings.length });
      const fs2 = r.findings.map((f) => Object.assign({ lang, size, screen }, f)).sort((a, b) => b.sev - a.sev);
      // one finding per session for each element and kind (the HUD and the action bar are on every screen): the worst one, with the count of
      // states it was seen in and the first screens
      for (const f of fs2) {
        const k = f.kind + '|' + f.how + '|' + f.sel, g = byKey.get(k);
        if (!g) { f.states = 1; f.screens = [screen]; byKey.set(k, f); findings.push(f); continue; }
        g.states++; if (g.screens.length < 6 && !g.screens.includes(screen)) g.screens.push(screen);
        if (f.sev > g.sev) { const keep = { states: g.states, screens: g.screens }; Object.keys(g).forEach((x) => delete g[x]); Object.assign(g, f, keep); }
        f.dup = true;
      }
      // screenshots: only for findings that enter this session's worst 30 (distinct selector + kind), at most 3 per state
      let taken = 0;
      for (const f0 of fs2) {
        if (taken >= 3) break; const f = byKey.get(f0.kind + '|' + f0.how + '|' + f0.sel); if (f.screen !== screen || f.shot) continue; // the session's instance, measured now
        const k = f.kind + '|' + f.sel, prev = kept.find((x) => x.k === k);
        if (prev && prev.sev >= f.sev) continue;
        if (!prev && kept.length >= SHOTS_PER_JOB && kept[kept.length - 1].sev >= f.sev) continue;
        const file = `${tag}_${++shotN}.jpg`;
        try {
          await t.p.evaluate(FIT.HILITE, { rect: f.rect, label: `${f.kind}/${f.how} ${lang} ${size} ${screen}: ${f.text.slice(0, 50)}` });
          await t.p.screenshot({ path: path.join(TMP, file), scale: 'css', type: 'jpeg', quality: 72, timeout: 8000 });
        } catch (e) { continue; } finally { await t.p.evaluate(FIT.HILITE, null).catch(() => {}); }
        f.shot = file; taken++;
        if (prev) { prev.sev = f.sev; } else kept.push({ k, sev: f.sev });
        kept.sort((a, b) => b.sev - a.sev); if (kept.length > SHOTS_PER_JOB) kept.length = SHOTS_PER_JOB;
      }
    };
    const has = (sel) => ev((s) => { const e = document.querySelector(s); return !!e && !!e.getClientRects().length; }, sel);
    const jsClick = (sel) => ev((s) => { const e = document.querySelector(s); if (!e) throw new Error('missing ' + s); e.click(); return true; }, sel);
    const waitSel = (sel, ms) => t.until((s) => { const e = document.querySelector(s); return !!e && !!e.getClientRects().length; }, sel, ms || 5000);
    const modalUp = () => t.until(() => !document.getElementById('modal').hidden && !!document.querySelector('#modal .panel'), null, 4000);
    const anyOverlay = () => ev(() => !!(document.querySelector('.buyveil') || (!document.getElementById('modal').hidden && document.querySelector('#modal .panel')) || (document.getElementById('trainPanel') && !document.getElementById('trainPanel').hidden)));
    // close whatever is open: purchase window, training, modals (their X, else Escape)
    const closeAll = async () => {
      for (let i = 0; i < 6; i++) {
        const st = await ev(() => ({ buy: !!document.querySelector('.buyveil'), tr: !!document.getElementById('trainPanel') && !document.getElementById('trainPanel').hidden, modal: !document.getElementById('modal').hidden && !!document.querySelector('#modal .panel'), x: !!document.querySelector('#modal .panel .x'), lu: !!document.getElementById('luOk') })).catch(() => ({}));
        if (st.lu) { await jsClick('#luOk').catch(() => {}); await sleep(200); continue; }
        if (st.buy) { await ev(() => { const n = document.querySelector('.buyveil .bb-no'); if (n) n.click(); }).catch(() => {}); if (await ev(() => !!document.querySelector('.buyveil'))) await t.p.keyboard.press('Escape'); await sleep(250); continue; }
        if (st.tr) { await jsClick('#trX').catch(() => {}); await sleep(250); continue; }
        if (st.modal) { if (st.x) await jsClick('#modal .panel .x').catch(() => {}); else await t.p.keyboard.press('Escape'); await sleep(300); continue; }
        break;
      }
    };
    const recover = async () => {
      await closeAll();
      try { await ev(() => { const P = window.__paw; if (P.bl && P.bl.on) P.bl.stop(); if (P.ph && P.ph.active()) P.ph.close(); }); } catch (e) { /* none */ }
      try { if (!['yard'].includes(await t.mode()) || (await ev(() => window.__paw.S.place)) !== 'yard') await t.home('yard'); } catch (e) { /* try on */ }
      await closeAll();
    };
    const step = async (name, fn, ms) => {
      if (!want(name)) return;
      let to; const s = Date.now();
      try { await Promise.race([fn(), new Promise((_, rej) => { to = setTimeout(() => rej(new Error('step timeout')), ms || 90000); })]); }
      catch (e) { unreached.push(`${lang} ${size} ${name}: ${(e && e.message ? e.message : String(e)).split('\n')[0].slice(0, 160)}`); console.log(`  step ${name} FAILED: ${e && e.message ? e.message.split('\n')[0] : e}`); await recover().catch(() => {}); }
      finally { clearTimeout(to); }
      console.log(`  step ${name} ${Date.now() - s} ms`);
    };
    const atPlace = async (k) => {
      await ev((k) => { const S = window.__paw.S; S.sleeping = false; S.place = k; window.__paw.go('yard'); }, k);
      await t.until((k) => window.__paw.S.place === k && window.__paw.mode === 'yard' && !!document.getElementById('placeBtns'), k, 8000); await t.calm(); await t.lu();
    };
    // the tabs of the open panel: measure each one (journal, shops, wardrobe, mailbox), `pre` names the screen
    const eachTab = async (pre, tabsSel, max) => {
      const n = await ev((s) => document.querySelectorAll(s).length, tabsSel);
      for (let i = 0; i < Math.min(n, max || 12); i++) {
        const lbl = await ev(([s, i]) => { const b = document.querySelectorAll(s)[i]; if (!b) return null; const k = b.dataset.jt || b.dataset.tab || b.dataset.mt || b.dataset.ptab || b.dataset.trtab || b.dataset.wt || b.dataset.mstab || b.dataset.kstab || String(i); b.click(); return k; }, [tabsSel, i]);
        if (lbl == null) break; await sleep(250); await measure(`${pre}: ${lbl}`);
      }
    };

    // ---------------------------------------------------------------- title, account (later), adoption ----------------------------------------------------------------
    await p.goto(URL); await p.waitForSelector('#tNew, #tContinue');
    await step('title', async () => { await measure('title'); });
    await step('title language menu', async () => {
      await jsClick('#tLang'); await waitSel('.langsheet [data-lang]'); await measure('title: language menu');
      await t.p.keyboard.press('Escape'); await sleep(250); if (await has('.langsheet')) await jsClick(`.langsheet [data-lang="${lang}"]`).catch(() => {}); await t.until(() => document.getElementById('modal').hidden, null, 3000);
    });
    await step('adoption', async () => {
      await jsClick('#tNew'); await waitSel('#aAdopt', 8000); await measure('adoption');
      await jsClick('#aGirl').catch(() => {}); await jsClick('#aAdopt'); await waitSel('#nOk', 8000); await measure('adoption: naming');
      await jsClick('#nOk');
      for (let i = 0; i < 3; i++) {
        await waitSel('#iNext', 8000); await measure(`adoption: intro card ${i + 1}`);
        const h = await ev(() => { const e = document.querySelector('#modal .panel h2'); return e ? e.textContent : ''; }); await jsClick('#iNext');
        await t.until((h) => { const e = document.querySelector('#modal .panel h2'); return !e || e.textContent !== h; }, h, 4000);
      }
      await t.untilMode('yard'); await t.calm();
    }, 60000);
    if ((await t.mode().catch(() => '')) !== 'yard') { await t.adopt({ sex: 'girl' }).catch(() => {}); }
    // ---------------------------------------------------------------- Gerald's guide (prefs.gdTest) ----------------------------------------------------------------
    const gdAt = (i) => t.until((i) => { const c = document.querySelector('#gdLayer .gd-card'); return !!c && !c.hidden && +c.dataset.step === i; }, i, 6000);
    await step('guide', async () => {
      if (!(await gdAt(0))) throw new Error('the guide strip did not show');
      await measure('guide: step 0 hello'); await jsClick('#gdLayer .gd-next');
      if (await gdAt(1)) await measure('guide: step 1 feed');
      await jsClick('[data-act=feed]'); await t.waitPop(true); await measure('feed tray');
      await t.retryUntil(() => ev(() => { const b = document.querySelector('[data-food="Basic Kibble"]'); if (b) b.click(); }), () => window.__paw.S.guide.step === 2, null, { tries: 5, each: 2500 });
      await t.waitPop(false); await t.calm(); await sleep(300); await measure('yard: after feeding (toast, bubble)');
      for (let i = 2; i < 10; i++) { if (!(await gdAt(i))) break; await measure(`guide: step ${i}`); await jsClick('#gdLayer .gd-next'); }
      await t.until(() => { const c = document.querySelector('#gdLayer .gd-card'); return !c || c.hidden; }, null, 4000);
    }, 70000);
    await ev(() => { const c = document.querySelector('#gdLayer .gd-skip'); const card = document.querySelector('#gdLayer .gd-card'); if (c && card && !card.hidden) c.click(); }).catch(() => {});
    // a prepared save: bond 10, coins, a second dog (playdates, pack), owned clothes and toys
    await t.patch({ bond: { level: 10, pts: 3300 }, coins: 5000, careDays: 60, stats: { hunger: 80, happy: 80, energy: 90, clean: 90 } }).catch(() => {});
    await ev(() => { const P = window.__paw; if (P.S.dogs.length < 2) { const m = P.addDog({ key: 'dachs', sex: 'male', months: 30 }, 'Otto'); m.bond = { level: 10, pts: 3300 }; } P.saveNow(); }).catch(() => {});
    await t.calm().catch(() => {}); await t.home('yard').catch(() => {});

    // ---------------------------------------------------------------- yard, HUD, trays, toasts and bubbles ----------------------------------------------------------------
    await step('yard', async () => { await measure('yard'); });
    // v2.16 First Week (V216.md): the new screens, switched on for this part only (prefs.fwTest through the test hook)
    await step('fw', async () => {
      await ev(() => { const P = window.__paw; P.fw.test(true); P.S.dogs[0].bond = { level: 1, pts: 0 }; P.S.fw.shown = P.S.fw.morning; P.S.guide = { step: 0, fw: 1 }; P.saveNow(); window.__gd.start(); });
      await t.until(() => { const c = document.querySelector('#gdLayer .gd-card'); return !!c && !c.hidden; }, null, 5000); await sleep(1200); await measure('fw: first-day guide and next unlock');
      await jsClick('#gdLayer .gd-skip'); await sleep(300); await closeAll();
      await ev(() => window.__paw.fw.tag()); await modalUp(); await measure('fw: name tag'); await closeAll();
      await ev(() => { const P = window.__paw; P.S.fw.wel = { days: ['2026-10-01', '2026-10-03', '2026-10-05'], got: [] }; P.S.fw.cal.days = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]; P.S.fw.wish = { k: 'walk', id: P.S.dog.id, for: '2026-01-01', shown: false, done: false }; P.fw.open(true); });
      await modalUp(); await measure('fw: calendars'); await closeAll();
      await ev(() => { const P = window.__paw; P.S.fw.b2 = {}; P.S.dogs[0].bond = { level: 1, pts: 59 }; P.fw.bond(5); });
      await waitSel('#luOk', 6000); await measure('fw: Bond 2 party'); await closeAll();
      await ev(() => { const f = window.__paw.S.fw; f.shown = f.morning; }); await closeAll(); await t.until(() => document.getElementById('modal').hidden, null, 4000);
      if (phone) for (const k of ['caremenu', 'more']) { await ev((k) => document.querySelector(`#bar .act[data-act="${k}"]`).click(), k); await waitSel(`#bar .barpop[data-pop="${k}"]`, 3000); await measure('fw: phone bar ' + k + ' tray'); await ev((k) => document.querySelector(`#bar .act[data-act="${k}"]`).click(), k); }
      await ev(() => { const P = window.__paw; P.S.dogs[0].bond = { level: 10, pts: 3300 }; P.S.fw.wish = null; P.fw.test(false); P.saveNow(); });
    }, 60000);
    // v2.18.2 What's new in town (49c_news.js): the news sheet and the list of every update
    await step('nw', async () => {
      // v2.35.1: with prefs.ncTest (nc.allow) the newest entry is 2.35.1 "More Nice City" and the list has 2.34 too (both read prefs.ncTest under the harness)
      const nc = await ev(() => { const P = window.__paw; if (!(P.nc && P.nc.allow)) return false; P.nc.allow(true); return true; });
      const dw = await ev(() => { const P = window.__paw; if (!(P.dw && P.dw.test)) return false; P.dw.test(true); return true; }); // v2.36: the 2.36 entry (Draw your own) leads, with its button
      await ev(() => { const el = document.getElementById('toasts'); if (el) el.innerHTML = ''; window.__paw.nw.open(); }); await modalUp(); await measure("nw: what's new");
      await jsClick('#nwAll'); await waitSel('#modal .nw-all', 3000); await measure('nw: all updates'); await closeAll();
      if (nc) await ev(() => { const P = window.__paw; P.nc.allow(false); if (P.S.place === 'nicecity') P.S.place = 'yard'; });
      if (dw) await ev(() => window.__paw.dw.test(false));
    }, 30000);
    // v2.17 Dog Days (V217.md): the wish chip, the Bond track, the diary, the sticker book, a letter, the phone More tray (prefs.ddTest through the test hook)
    await step('dd', async () => {
      await ev(() => { const P = window.__paw, S = P.S; P.dd.test(true); S.dogs[0].bond = { level: 4, pts: 500 }; S.dd.wish = { day: '', w: {}, coins: 0 }; P.dd.wish(); S.dd.wish.w[S.dog.id] = { k: 'walk', a: 'cliffs', done: 0 }; P.dd.chip(); });
      await sleep(700); await measure('dd: wish chip');
      await ev(() => { const P = window.__paw, S = P.S; S.dd.wish.w[S.dog.id] = { k: 'garden', a: null, done: 1 }; P.dd.chip(); }); await sleep(300); await measure('dd: wish chip, done');
      await ev(() => window.__paw.dd.track()); await modalUp(); await measure('dd: Bond track'); await closeAll();
      await ev(() => { const P = window.__paw, S = P.S; S.dd.today = null; S.dd.diary = [{ g: 3, d: '2026-10-24', id: S.dog.id, n: S.dog.name, k: S.dog.key, w: ['park', 'cliffs'], p: ['training', 'pool'], f: ['Chicken & Rice Bowl', 'Blueberry Bites'], t: ['Roll Over'], x: 'Llasbz', wi: 'garden', fr: ['Pip', 'Bun'] }]; P.dd.journal('diary'); });
      await modalUp(); await measure('dd: diary'); await closeAll();
      await ev(() => { const S = window.__paw.S; S.dd.st = { w1: 1, k_walk: 1, k_ball: 1, v_park: 1 }; window.__paw.dd.book(); }); await modalUp(); await measure('dd: sticker book');
      await ev(() => { const b = document.querySelector('[data-ddsp="1"]'); if (b) b.click(); }); await sleep(300); await measure('dd: sticker book page 2'); await closeAll();
      await ev(() => { const S = window.__paw.S; S.dd.lt = { day: '', wk: '', fam: '', gi: 5, fi: 0 }; window.__paw.dd.letters(); window.__paw.dd.mail(); }); await modalUp(); await measure('dd: Gerald\'s letter'); await closeAll();
      if (phone) { await ev(() => document.querySelector('#bar .act[data-act="more"]').click()); await waitSel('#bar .barpop[data-pop="more"]', 3000); await measure('dd: phone More tray with Stickers'); await ev(() => document.querySelector('#bar .act[data-act="more"]').click()); }
      await ev(() => { const P = window.__paw; P.S.dogs[0].bond = { level: 10, pts: 3300 }; P.dd.test(false); P.saveNow(); });
    }, 60000);
    // v2.18 Fun Fair (V218.md): the game cards, every game in play and a result card, the stall, the photo contest results (prefs.ffTest and the map through the test hooks)
    await step('ff', async () => {
      await ev(() => { const P = window.__paw, S = P.S; P.mp.allow(true); P.ff.test(true); S.dogs.forEach((d) => { d.bond = { level: 8, pts: 1600 }; }); S.bond.level = 8; });
      await atPlace('square'); await ev(() => window.__paw.ff.cards()); await modalUp(); await measure('ff: game cards'); await closeAll();
      for (const k of ['catch', 'bubble', 'seek', 'show', 'kite', 'paper', 'bakery', 'wash']) {
        const pl = await ev((k) => window.__paw.ff.games[k].place, k); await atPlace(pl);
        await ev(() => { const S = window.__paw.S; S.stats.energy = 100; S.sleeping = false; if (S.ff && S.ff.wash) S.ff.wash.day = ''; });
        await ev((k) => window.__paw.ff.start(k), k); await t.until(() => window.__paw.mode === 'fair', null, 6000); await sleep(k === 'show' ? 900 : 1500);
        await measure('ff: ' + k);
        if (k === 'catch' || k === 'show') { await ev(() => { const g = window.__paw.ff.g; g.score = 20; if (g.data.pts !== undefined) g.data.pts = 9; window.__paw.ff.end(); }); await sleep(500); await measure('ff: ' + k + ' result'); }
        await ev(() => window.__paw.ff.back()); await t.until(() => window.__paw.mode !== 'fair', null, 4000);
      }
      await atPlace('market'); await ev(() => { const P = window.__paw, S = P.S; P.ff.setSat(true); S.inv.crops = S.inv.crops || {}; S.inv.crops.carrot = [3, 1, 0]; P.ff.stall(); }); await modalUp(); await measure('ff: market stall'); await closeAll();
      await ev(() => { const P = window.__paw; P.S.ff.pc = { wk: '', e: [], judged: '', won: 0, rib: 0 }; for (let i = 0; i < 3; i++) P.ff.enter({ who: [[P.S.dog.name, 400, 600]], vb: [0, 0, 1000, 600] }); P.ff.judge(); }); await modalUp(); await measure('ff: photo contest results'); await closeAll();
      await ev(() => { const P = window.__paw; P.ff.setSat(null); P.ff.test(false); P.mp.allow(false); }); await t.home('yard');
    }, 150000);
    // v2.32.1 "Where is the Fun Fair?" (49_funfair.js): the Fun Fair sign on the town map and its sheet (every game, where it is, Go / Opens at level N)
    await step('ffmap', async () => {
      await ev(() => { const P = window.__paw; P.mp.allow(true); P.ff.test(true); });
      await t.home('yard'); await ev(() => window.__paw.go('map')); await waitSel('#mapInner [data-area=ffair]'); await ev(() => window.__paw.mapTo('ffair')); await sleep(400); await measure('ffmap: town map with the Fun Fair sign');
      await ev(() => window.__paw.ff.sheet()); await modalUp(); await measure('ffmap: Fun Fair sheet'); await closeAll();
      await ev(() => { const P = window.__paw; P.ff.test(false); P.mp.allow(false); }); await t.home('yard');
    }, 90000);
    // v2.17.1 Festive Market (V2171.md): the market scene, its five stall sheets and the map tent (prefs.fmTest and the map through the test hooks)
    await step('fm', async () => {
      await ev(() => { const P = window.__paw; P.mp.allow(true); P.fm.date('2026-10-27'); P.fm.allow(true); P.S.bond.level = Math.max(P.S.bond.level, 6); });
      await atPlace('fmarket'); await sleep(500); await measure('fm: market scene');
      for (const c of ['decor', 'clothes', 'homes', 'toys', 'treats']) { await ev((c) => window.__paw.fm.sheet(c), c); await modalUp(); await measure('fm: stall ' + c); }
      await closeAll();
      await ev(() => window.__paw.go('map')); await t.until(() => !!document.querySelector('.mb[data-area="fmarket"]'), null, 8000); await sleep(600); await measure('fm: map with the market');
      await ev(() => { const P = window.__paw; P.fm.allow(false); P.fm.date(null); P.mp.allow(false); }); await t.home('yard');
    }, 70000);
    // v2.34 Nice City (61_nicecity.js, V234.md): the boardwalk scene, its stall sheet on every tab (from the top and scrolled to the end) and the map pin
    // (prefs.ncTest and the map through the test hooks; town level 5 and Bond 8, so every card shows its Buy button, coins enough for each)
    await step('nc', async () => {
      if (!(await ev(() => !!(window.__paw.nc && window.__paw.nc.allow))) ) return;
      const was = await ev(() => { const P = window.__paw, S = P.S, w = { lv: JSON.parse(JSON.stringify(S.lv || {})), coins: S.coins, bond: S.dogs.map((d) => JSON.stringify(d.bond)) }; P.mp.allow(true); P.nc.allow(true); if (S.lv) { S.lv.xp = Math.max(S.lv.xp || 0, 420); S.lv.lv = Math.max(S.lv.lv || 1, 5); S.lv.shown = Math.max(S.lv.shown || 0, 20); } S.dogs.forEach((d) => { d.bond = { level: 8, pts: 1600 }; }); S.bond.level = Math.max(S.bond.level, 8); S.coins = Math.max(S.coins, 9000); return w; });
      await atPlace('nicecity'); await sleep(600); await measure('nc: boardwalk');
      for (const c of ['decor', 'clothes', 'homes', 'toys', 'treats']) {
        await ev((c) => window.__paw.nc.sheet(c), c); await modalUp(); await sleep(200); await measure('nc: stall ' + c);
        await ev(() => { const b = document.querySelector('#modal .panel.nc-pop .panel-body'), g = document.querySelector('#modal .panel.nc-pop .nc-grid'); [b, g].forEach((e) => { if (e) e.scrollTop = e.scrollHeight; }); }); await sleep(200); await measure('nc: stall ' + c + ' end');
      }
      await closeAll();
      await ev(() => window.__paw.go('map')); await t.until(() => !!document.querySelector('.mb[data-area="nicecity"]'), null, 8000); await sleep(600); await measure('nc: map with the boardwalk');
      await ev((w) => { const P = window.__paw, S = P.S; S.lv = w.lv; S.coins = w.coins; S.dogs.forEach((d, i) => { if (w.bond[i]) d.bond = JSON.parse(w.bond[i]); }); P.nc.allow(false); P.mp.allow(false); }, was); await t.home('yard');
    }, 90000);
    // v2.35 Quiet time (V235.md 11, 62_quiet.js): the start sheet, the running screen, the stop question, the end card, the break card, the Dream book
    await step('qt', async () => {
      if (!(await ev(() => !!(window.__paw.qt && window.__paw.qt.test)))) return;
      await ev(() => { const P = window.__paw; P.qt.test(true); P.qt.now(0); const q = P.qt.S(); q.dr = ['squirrel', 'ball', 'moonball']; }); await t.home('yard');
      await ev(() => window.__paw.qt.open()); await modalUp(); await sleep(300); await measure('qt: start sheet');
      await ev(() => window.__paw.qt.start(25, 'yard')); await t.until(() => window.__paw.qt.held(), null, 6000); await sleep(1300);
      await ev(() => { window.__paw.qt.now(5 * 60000); window.__paw.qt.step(); }); await sleep(500); await measure('qt: running');
      await ev(() => window.__paw.qt.stop()); await modalUp(); await sleep(300); await measure('qt: stop question');
      await ev(() => window.__paw.qt.end()); await modalUp(); await sleep(300); await measure('qt: end card');
      await closeAll(); await ev(() => { window.__paw.qt.breakStart(); window.__paw.qt.breakEnd(); }); await modalUp(); await sleep(300); await measure('qt: break card');
      await closeAll(); await ev(() => window.__paw.qt.book()); await modalUp(); await sleep(300); await measure('qt: dream book');
      await closeAll(); await ev(() => { const P = window.__paw; P.qt.now(0); P.qt.test(false); }); await t.home('yard');
    }, 60000);
    // v2.36 Draw your own (V236.md 11, 63_draw.js): the Sketchbook, the page menu, the drawing screen (and Mirror on), Try on, the code sheet (a good code and a
    // kind line), the share sheet with Show the code; prefs.dwTest through the test hook, off again afterwards
    await step('dw', async () => {
      if (!(await ev(() => !!(window.__paw.dw && window.__paw.dw.test)))) return;
      await ev(() => { const P = window.__paw, S = P.S, H = '5555555552255225522222255222222555222255555225555555555555555555'; P.dw.test(true); P.dw.give(); S.dw.pg[0] = { c: H, k: 0, f: 0 }; S.dw.pg[2] = { c: H.replace(/5/g, '6'), k: 1, f: 1 }; }); await t.home('yard');
      // v2.36 phone review (V236.md 17): on these screens every main button is on screen, above the phone bar and not covered, and the sheet does not
      // scroll (kind 'fold'). Run it with PAW_FIT_SIZES=small,i390,desktop PAW_FIT_SCREENS=dw
      const dwFold = async (screen, sel) => {
        if (!want(screen)) return;
        await settle(); await ev(() => document.querySelectorAll('#toasts .toast').forEach((e) => e.remove()));
        const r = await ev((sel) => {
          const P = document.querySelector('#modal:not([hidden]) .panel'); if (!P) return { scroll: 0, off: [{ text: 'no sheet', rect: null }] };
          const bar = document.getElementById('bar'), br = bar && !bar.hidden && getComputedStyle(bar).display !== 'none' && bar.getClientRects().length ? bar.getBoundingClientRect() : null;
          const body = P.querySelector('.panel-body'), scroll = body ? body.scrollHeight - body.clientHeight : 0;
          const off = [...P.querySelectorAll(sel)].filter((b) => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden').map((b) => {
            const q = b.getBoundingClientRect(), e = document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2);
            const ok = q.top >= -1 && q.left >= -1 && q.right <= innerWidth + 1 && q.bottom <= innerHeight + 1 && (!br || q.bottom <= br.top + 1) && !!e && (e === b || b.contains(e));
            return ok ? null : { text: (b.textContent || b.getAttribute('aria-label') || b.id || '').trim().slice(0, 40), rect: { x: q.left, y: q.top, w: q.width, h: q.height } };
          }).filter(Boolean);
          return { scroll, off };
        }, sel);
        r.off.forEach((o) => findings.push({ lang, size, screen, kind: 'fold', how: 'main button off screen, under the phone bar or covered', sel, sev: 9, text: o.text, rect: o.rect, states: 1, screens: [screen] }));
        if (r.scroll > 1) findings.push({ lang, size, screen, kind: 'fold', how: 'the sheet scrolls ' + r.scroll + ' px', sel: '#modal .panel-body', sev: 8, text: '', rect: null, states: 1, screens: [screen] });
      };
      const codeBtns = '#dwKeep, #dwTryOther, #dwNotNow, #dwCodeIn, #dwPaste, .x';
      // V236.md 19: the Sketchbook sticker page needs the sticker book (prefs.ddTest through its hook): the Sketchbook shows its chip, and the page itself
      await ev(() => { const P = window.__paw; P.dd.test(true); P.dw.pagesNow(); });
      await ev(() => window.__paw.dw.book()); await modalUp(); await sleep(300); await measure('dw: sketchbook'); await dwFold('dw: sketchbook', '#dwType, [data-dwpage], #dwStk, .x');
      if (want('dw: sticker page')) { await ev(() => { const S = window.__paw.S; S.dd.st.dw_first = 1; S.dd.st.dw_band = 1; window.__paw.dw.stOpen(); }); await modalUp(); await sleep(300); await measure('dw: sticker page'); await closeAll(); } // measured as the dd step measures the book (no fold check: the v2.17 book scrolls on every page at 360 x 640 in ja and th)
      await ev(() => window.__paw.dw.page(0)); await modalUp(); await sleep(300); await measure('dw: page menu'); await dwFold('dw: page menu', '.dw-mb, #dwBack, .x');
      await ev(() => window.__paw.dw.draw(0)); await modalUp(); await sleep(300); await measure('dw: drawing screen'); await dwFold('dw: drawing screen', '#dwTryBtn, #dwDone, [data-dwitem], [data-dwcr], .dw-tools [data-dwtool], .x');
      // v2.36 final review 3: the Bandana and Flag chips' words never break inside themselves (ja showed バン/ダナ at 360 x 640) or run past the button
      if (want('dw: drawing screen')) {
        const cw = await ev(() => [...document.querySelectorAll('#modal:not([hidden]) [data-dwitem]')].map((b) => {
          const l = b.querySelector('.dw-cl') || b, rg = document.createRange(); rg.selectNodeContents(l);
          const tops = []; [...rg.getClientRects()].filter((r) => r.width > 0.5).forEach((r) => { if (!tops.some((v) => Math.abs(v - r.top) < r.height * 0.6)) tops.push(r.top); });
          const br = b.getBoundingClientRect(), lr = rg.getBoundingClientRect(), cs = getComputedStyle(b), bl = parseFloat(cs.borderLeftWidth) || 0, bw = parseFloat(cs.borderRightWidth) || 0;
          return { text: (l.textContent || '').trim(), lines: tops.length, over: lr.left < br.left + bl - 1 || lr.right > br.right - bw + 1, rect: { x: br.left, y: br.top, w: br.width, h: br.height } };
        }).filter((o) => o.lines > 1 || o.over));
        cw.forEach((o) => findings.push({ lang, size, screen: 'dw: drawing screen', kind: 'fold', how: o.lines > 1 ? 'the chip label wraps onto ' + o.lines + ' lines' : 'the chip label runs past its button', sel: '[data-dwitem]', sev: 8, text: o.text, rect: o.rect, states: 1, screens: ['dw: drawing screen'] }));
      }
      await ev(() => window.__paw.dw.tool('mirror')); await sleep(200); await measure('dw: drawing screen, mirror on'); await ev(() => window.__paw.dw.tool('mirror'));
      await ev(() => { const b = document.getElementById('dwTryBtn'); if (b) b.click(); }); await sleep(500); await measure('dw: try on');
      const long = await ev(() => { const a = []; for (let i = 0; i < 64; i++) a.push((i * 5 + (i >> 3)) % 8); return window.__paw.dw.enc(a.join(''), 0); });
      for (const [nm, o, lg] of [['dw: code sheet', null, false], ['dw: code sheet, sent', { sent: true }, false], ['dw: code sheet, 42 characters', null, true], ['dw: code sheet, 42 characters, sent', { sent: true }, true]]) {
        if (!want(nm)) continue;
        await closeAll(); await ev(([o, lg, long]) => { const P = window.__paw; P.dw.open(P.dw.show(lg ? long : P.dw.enc(P.S.dw.pg[0].c, 0)), o || undefined); }, [o, lg, long]); await modalUp(); await sleep(500); await measure(nm); await dwFold(nm, codeBtns);
      }
      await closeAll(); await ev(() => window.__paw.dw.open('DRAW-23RW-SJMR-Z4I')); await modalUp(); await sleep(200); await measure('dw: code sheet, a kind line');
      for (const sz of ['feed', 'story']) {
        const nm = 'dw: share sheet' + (sz === 'story' ? ', story' : ''); if (!want(nm)) continue;
        await closeAll(); await ev(() => window.__paw.dw.share(0));
        await t.until(() => !!document.querySelector('#modal .sh-img'), null, 12000);
        await ev((sz) => { const b = document.querySelector(`#modal [data-shsize="${sz}"]`); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); }, sz); await t.until(() => !!document.querySelector('#modal .sh-img') && !document.querySelector('#modal .sh-busy'), null, 12000);
        await sleep(400); await measure(nm); await dwFold(nm, '#shGo, #shBack, [data-shsize], #shName, #dwCodeSw, .sh-note, .x');
        await ev(() => { const b = document.querySelector('#modal [data-shsize="feed"]'); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); }); // the picture size is a pref: back to Post
      }
      await closeAll(); await ev(() => { window.__paw.dw.test(false); window.__paw.dd.test(false); window.__paw.dw.pagesNow(); }); await t.home('yard');
    }, 90000);
    if (phone) await step('yard HUD expanded', async () => { await jsClick('#meters'); await sleep(300); await measure('yard: HUD meters expanded'); await jsClick('#view').catch(() => {}); await ev(() => document.getElementById('hud').classList.remove('hexp')); });
    for (const a of ['feed', 'play', 'care']) await step(a + ' tray', async () => { await jsClick(`[data-act=${a}]`); if (!(await t.waitPop(true))) throw new Error('no tray'); await measure(a + ' tray'); await jsClick(`[data-act=${a}]`); await t.waitPop(false); });
    await step('toasts and bubble', async () => {
      await ev((L) => { const P = window.__paw, tt = window.PawI18n.tt; L.toast.forEach(([k, en]) => P.toast(tt(k, en))); if (L.say[0] && P.home) P.home.say(tt(L.say[0][0], L.say[0][1]), 600, 420); }, lines);
      await sleep(350); await measure('toasts + speech bubble (longest lines)');
      await ev(() => { document.querySelectorAll('#toasts .toast').forEach((e) => e.remove()); const b = document.getElementById('bubble'); if (b) b.hidden = true; });
    });
    if (phone) await step('phone menu', async () => { await jsClick('#moreBtn'); await modalUp(); await measure('phone menu (⋯)'); await closeAll(); });
    await step('settings', async () => {
      await ev(() => { const m = document.getElementById('moreBtn'); if (m && m.offsetParent) m.click(); else document.getElementById('gearBtn').click(); });
      if (await t.until(() => !!document.getElementById('mmSet'), null, 1500)) await jsClick('#mmSet');
      await waitSel('#setLang'); await measure('settings');
      await ev(() => { const b = document.querySelector('#modal .panel-body'); if (b) b.scrollTop = b.scrollHeight; }); await measure('settings (scrolled down)');
      await jsClick('#setLang'); await waitSel('#setLangBox [data-lang]'); await measure('settings: language list'); await closeAll();
    });
    // ---------------------------------------------------------------- wardrobe, journal, mailbox, missions ----------------------------------------------------------------
    await step('wardrobe', async () => { await jsClick('[data-act=wardrobe]'); await waitSel('.ward'); await measure('wardrobe'); await eachTab('wardrobe', '#modal .panel [role=tab]', 8); await closeAll(); });
    await step('kind shop', async () => { // v2.24 (52_kindshop.js): the four tabs, then the cash confirm sheet of a pack and of the Supporter Pack
      if (!(await ev(() => !!(window.__paw.ks && window.__paw.ks.on())))) return;
      await ev(() => window.__paw.ks.open('supporter')); await modalUp(); await measure('kind shop'); await eachTab('kind shop', '#modal .panel.ks [role=tab]', 6);
      // nicecity (v2.35.1): the longest confirm list, eleven looks
      // v2.35.1 fix: a scrolling sheet is allowed, but its Pay and Not now must be on screen without scrolling (every size, 360x640 included)
      for (const id of ['supporter', 'tokyo', 'nicecity']) {
        await ev((id) => window.__paw.ks.confirm(id), id); await waitSel('.ks-confirm'); await sleep(250); await measure('kind shop: confirm ' + id);
        if (want('kind shop: confirm')) {
          const off = await ev(() => { const bar = document.getElementById('bar'), br = bar && bar.offsetParent && !bar.hidden ? bar.getBoundingClientRect() : null;
            return [...document.querySelectorAll('.ks-confirm .ks-pay, .ks-confirm .ks-no')].map((b) => { const r = b.getBoundingClientRect(), e = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
              const ok = r.top >= -1 && r.bottom <= innerHeight + 1 && (!br || r.bottom <= br.top + 1) && !!e && (e === b || b.contains(e));
              return ok ? null : { text: b.textContent.trim(), rect: { x: r.left, y: r.top, w: r.width, h: r.height } }; }).filter(Boolean); });
          off.forEach((o) => findings.push({ lang, size, screen: 'kind shop: confirm ' + id, kind: 'fold', how: 'button off screen', sel: '.ks-confirm .foot .btn', sev: 9, text: o.text, rect: o.rect, states: 1, screens: ['kind shop: confirm ' + id] }));
        }
        await jsClick('.ks-confirm .ks-no'); await sleep(150);
      }
      await closeAll();
    });
    await step('kind shop refunds', async () => { // refund fix (13 Nov 2026): refunded cards, "Settling" in My purchases, a Delivered! pack that settled a refund
      if (!(await ev(() => !!(window.__paw.ks && window.__paw.ks.on())))) return;
      await ev(() => { const S = window.__paw.S; window.__fitKs = JSON.stringify(S.shop); S.shop.onceBack = ['supporter', 'tokyo', 'cozy', 'comfort']; S.shop.coinDebt = 1950; }); // only the Supporter card says refunded (13 Nov: the rest are for sale again, an old save's entries are ignored)
      await ev(() => window.__paw.ks.open('supporter')); await modalUp(); await measure('kind shop: refunded');
      await ev(() => { const b = document.querySelector('#modal .panel-body'); if (b) b.scrollTop = b.scrollHeight; }); await measure('kind shop: settling');
      await eachTab('kind shop: refunded', '#modal .panel.ks [role=tab]', 6); await closeAll();
      await ev(() => { window.__paw.ks.delivered({ items: ['coins_3k', 'coins_1k'], got: [{ n: 5000, a: 3050 }, { n: 1000, a: 0 }], granted: ['cs_fit'] }); }); await modalUp(); await measure('kind shop: delivered, settled');
      await ev(() => { const S = window.__paw.S; S.shop = JSON.parse(window.__fitKs); }); await closeAll();
    });
    await step('kind shop paused', async () => { // refund protection (14 Nov 2026): the kind paused line instead of the Pay buttons, coin prices kept
      if (!(await ev(() => !!(window.__paw.ks && window.__paw.ks.on() && window.__paw.ks.pause)))) return;
      await ev(() => { window.__ddShopCash = 'ok'; window.__paw.ks.pause(true); });
      await ev(() => window.__paw.ks.open('coins')); await modalUp(); await measure('kind shop: paused');
      await eachTab('kind shop: paused', '#modal .panel.ks [role=tab]', 6);
      await ev(() => { window.__paw.ks.pause(false); delete window.__ddShopCash; }); await closeAll();
    });
    await step('promo', async () => { // v2.25.5 Gift codes (55_promo.js, PROMO.md): the code sheet with an error line, the guest sheet, Settings with the box, the gift card
      if (!(await ev(() => !!(window.__paw.pm && window.__paw.pm.ui())))) return;
      await ev(() => { window.__ddPromoMode = 'ok'; window.__paw.pm.open(); }); await modalUp(); await measure('promo: sheet');
      await ev(() => { document.getElementById('pmCode').value = 'DOGGO-IG-NOV'; return window.__paw.pm.redeem('NOPE-CODE'); }); await sleep(250); await measure('promo: sheet, a line'); // no Worker in the harness: the offline line
      await ev(() => window.__paw.pm.say('no_session')); await sleep(150); await measure('promo: sheet, logged out'); // the longest line, with its Log in button
      await closeAll();
      await ev(() => { window.__ddPromoMode = 'guest'; window.__paw.pm.open(); }); await modalUp(); await measure('promo: guest'); await closeAll();
      await ev(() => { window.__ddPromoMode = 'ok'; window.__paw.pm.settings(); }); await modalUp();
      await ev(() => { const b = document.getElementById('pmBox'); if (b) b.scrollIntoView({ block: 'start' }); }); await sleep(200); await measure('promo: settings'); await closeAll();
      await ev(() => window.__paw.pm.card({ key: 'FITGIFT', code: 'DOGGO-IG-NOV', rows: [{ n: 'Party Hat', k: 'clothes' }, { n: 'Bird Bath', k: 'decor' }, { n: 'Pupcake', k: 'food', q: 2 }, { n: 'Bow Tie', k: 'clothes', had: true }], coins: 200, added: 0, wait: 1, letter: true }));
      await modalUp(); await sleep(250); await measure('promo: card');
      await ev(() => { delete window.__ddPromoMode; }); await closeAll();
    });
    await step('journal', async () => { await jsClick('[data-act=journal]'); await waitSel('.panel.journal'); await eachTab('journal', '#modal .jtabs [data-jt]', 14); await closeAll(); }, 90000);
    await step('mailbox', async () => {
      await ev(() => window.__paw.openMailbox()); await modalUp(); await measure('mailbox');
      await eachTab('mailbox', '#modal .panel .mbtabs [role=tab], #modal .panel .mbtabs button', 5);
      const opened = await ev(() => { const b = document.querySelector('#modal .panel [data-mail], #modal .panel [data-letter], #modal .panel .mbitem'); if (b) { b.click(); return true; } return false; });
      if (opened) { await sleep(400); await measure('mailbox: a letter'); }
      await closeAll();
    });
    // v2.20 Missions v2: the sheet and each of its tabs (Today, Week, Badges, and the Notebook while a new player has one)
    await step('missions', async () => { await ev(() => window.__paw.ms.open()); await modalUp(); await measure('missions'); await eachTab('missions', '#modal .ms-pop .ms-tab', 4); await closeAll(); });
    // v2.25-v2.29 (welcome back, yard visitors, town projects, stories and stars, story mode): each new screen once, through the test hooks
    await step('wb', async () => {
      await ev(() => { const P = window.__paw; P.wb.test(true); P.wb.open({ at: Date.now(), h: 30 }); }); await modalUp(); await measure('wb: while you were out'); await closeAll();
      await ev(() => window.__paw.wb.test(false));
    }, 30000);
    // Home screen tip (59_a2hs.js): the Android card (and what it says when the browser cannot open its window), then the iPhone steps
    await step('a2hs', async () => {
      await ev(() => { const el = document.getElementById('toasts'); if (el) el.innerHTML = ''; window.__paw.a2.open('android'); }); await modalUp(); await measure('a2hs: android');
      await jsClick('#a2Add'); await sleep(200); await measure('a2hs: android, the menu hint'); await closeAll();
      await ev(() => window.__paw.a2.open('ios')); await modalUp(); await measure('a2hs: ios steps'); await closeAll();
    }, 30000);
    await step('yv', async () => {
      await ev(() => { const P = window.__paw, V = P.S.visitors, now = Date.now(); P.yv.test(true);
        Object.assign(V.met, { biscuit: { n: 3, d: '2026-11-01' }, waddles: { n: 1, d: '2026-11-05', stk: 1 }, rapunzel: { n: 2, d: '2026-11-06' } });
        V.q = [{ id: 'biscuit', t: now - 60000, toy: 'Tug Post' }, { id: 'rapunzel', t: now, toy: 'Bubble Fountain' }]; P.yv.card(); });
      await modalUp(); await measure('yv: visitor card'); await closeAll();
      await ev(() => window.__paw.yv.book()); await modalUp(); await measure('yv: Visitors Book');
      await ev(() => window.__paw.yv.page('rapunzel')); await modalUp(); await measure('yv: a page'); await closeAll();
      await ev(() => { const V = window.__paw.S.visitors; V.q = []; window.__paw.yv.test(false); window.__paw.yv.draw(); });
    }, 40000);
    await step('pr', async () => {
      await ev(() => window.__paw.pr.open()); await modalUp(); await measure('pr: town projects'); await closeAll();
    }, 30000);
    await step('st', async () => {
      await ev(() => { const P = window.__paw; P.st.test(true); P.st.letters(true); P.dd.journal('stories'); }); await modalUp(); await measure('st: journal stories'); await closeAll();
      await ev(() => window.__paw.st.pc('yard')); await modalUp(); await sleep(800); await measure('st: postcard'); await closeAll();
      await ev(() => window.__paw.st.test(false));
    }, 40000);
    await step('sh', async () => { // v2.31 Share my dog (58_share.js): the sheet in both sizes with the name on, "Share this moment" after a scene
      await ev(() => { window.__paw.sh.open({ from: 'menu' }); }); await modalUp(); await sleep(900); await measure('sh: share my dog');
      await ev(() => { const b = document.querySelector('#modal [data-shsize="story"]'); if (b) b.click(); const n = document.getElementById('shName'); if (n && n.getAttribute('aria-checked') !== 'true') n.click(); }); await sleep(900); await measure('sh: share my dog, story size, name on');
      await ev(() => { const b = document.querySelector('#modal [data-shsize="feed"]'); if (b) b.click(); const n = document.getElementById('shName'); if (n && n.getAttribute('aria-checked') === 'true') n.click(); }); await closeAll();
      await ev(() => window.__paw.sh.chip()); await sleep(500); await measure('sh: share this moment chip'); await ev(() => { const c = document.getElementById('shMoment'); if (c) c.remove(); });
    }, 40000);
    await step('sm', async () => {
      await ev(() => { const P = window.__paw; P.sm.test(true); P.sc.test(true); P.sm.start(); P.sm.goto(3); }); await closeAll();
      await ev(() => window.__paw.sm.open('story')); await modalUp(); await measure('sm: story book');
      await ev(() => window.__paw.sm.open('mem')); await modalUp(); await measure('sm: memories'); await closeAll();
      await ev(() => window.__paw.sc.play('ch1', { replay: true })); await sleep(2500); await measure('sc: scene'); await ev(() => window.__paw.sc.skip());
      await sleep(400); await closeAll(); await ev(() => { window.__paw.sm.test(false); window.__paw.sc.test(false); });
    }, 50000);
    await step('bt', async () => { // v2.30 Better together (V230.md): the invite cards, the Friends line, the town goal sheet, Gerald's note on the Square's board, the Town projects link, the letters (prefs.btTest through the test hook)
      const mo = await ev(() => window.__paw.gl.month());
      await ev((m) => { const P = window.__paw; P.gl.test(true); P.gl.set({ month: m, goal: 10000, n: 6234, done: false, mine: 126 }); P.fi.card({ wait: 'new' }, true); }, mo); await modalUp(); await measure('bt: invite waiting card'); await closeAll();
      await ev(() => window.__paw.fi.card({ mine: true, from: [7, 9], joined: [], bandana: true }, true)); await modalUp(); await measure('bt: invite gift card'); await closeAll();
      await ev(() => window.__paw.fi.card({ mine: false, joined: [[7, 9], [3, 5]], bandana: false }, true)); await modalUp(); await measure('bt: inviter card'); await closeAll();
      await ev(() => window.__paw.gl.open()); await modalUp(); await sleep(300); await measure('bt: town goal sheet'); await closeAll();
      await ev(() => window.__paw.gl.drop()); await ev(() => window.__paw.gl.open()); await modalUp(); await sleep(300); await measure('bt: town goal sheet offline'); await closeAll();
      await ev((m) => window.__paw.gl.set({ month: m, goal: 10000, n: 10210, done: true, mine: 3120 }), mo); await ev(() => window.__paw.gl.open()); await modalUp(); await sleep(300); await measure('bt: town goal sheet done'); await closeAll();
      await ev(() => window.__paw.pr.open()); await modalUp(); await measure('bt: town projects link'); await closeAll();
      await ev(() => { const S = window.__paw.S; S.sleeping = false; S.place = 'square'; window.__paw.go('yard'); }); await sleep(900); await measure('bt: square board');
      // the letters (kept, with line breaks): the new player's, the inviter's (two friends), the waiting one, the town's thank-you and "So close!"
      const prev = await ev(() => { const m = window.__paw.gl.month(), y = +m.slice(0, 4), n = +m.slice(5, 7); return n === 1 ? (y - 1) + '-12' : y + '-' + String(n - 1).padStart(2, '0'); });
      await ev(([m, p]) => { const P = window.__paw, S = P.S; S.fi = { link: '', join: '', mine: 0, n: 0, wait: 0, thx: [] }; S.goal.got = []; S.goal.miss = '';
        P.fi.apply({ mine: { name: [7, 9] }, joined: [{ t: 'fit0000000000001', name: [3, 5] }, { t: 'fit0000000000002', name: [11, 12] }] }, false);
        S.fi = { link: '', join: '', mine: 0, n: 0, wait: 0, thx: [] }; P.fi.apply({ guest: true, mine: 1, joined: 0 }, false);
        P.gl.gift({ month: m, goal: 10000, n: 10210, done: true, mine: 3120 }, m); P.gl.gift({ month: p, goal: 10000, n: 7340, done: false, mine: 0, part: true }, m); }, [mo, prev]);
      for (const id of ['fi_new', 'fi_host_2', 'fi_wait', 'gl_' + mo, 'gl_miss_' + prev]) {
        await ev((i) => window.__paw.openMailbox(i), id); await modalUp(); await sleep(300); await measure('bt: letter ' + id.replace(/_\d{4}-\d{2}$/, '')); await closeAll();
      }
      await ev(() => window.__paw.gl.test(false));
    }, 40000);
    await step('lt', async () => { // v2.32 A letter from your dog (V232_letters.md): the offer card (with the sample letter open too) and the Settings row in every state (prefs.ltTest and the mode through the test hook: this audit has no cloud)
      await ev(() => { const P = window.__paw; P.lt.test(true); window.__ddLtMode = 'ok'; P.lt.fields(P.S); P.S.daysPlayed = Math.max(12, P.S.daysPlayed || 0); P.lt.note('w', 3); P.lt.note('wi', 2); P.lt.open(); });
      await modalUp(); await measure('lt: offer card');
      await jsClick('#ltSampleBtn'); await sleep(250); await measure('lt: offer card, sample letter'); await closeAll();
      for (const st of ['', 'pending', 'on', 'stopped']) {
        await ev((st) => { const P = window.__paw; P.S.ltr.st = st; P.lt.settings(); }, st); await modalUp();
        await ev(() => { const b = document.getElementById('ltBox'); if (b) b.scrollIntoView({ block: 'start' }); }); await sleep(200); await measure('lt: settings row ' + (st || 'off')); await closeAll();
      }
      await ev(() => { const P = window.__paw; P.S.ltr.st = ''; P.lt.settings(); }); await modalUp();
      await ev(() => { const b = document.getElementById('ltBox'); if (b) b.scrollIntoView({ block: 'start' }); }); await jsClick('#ltSampleBtn'); await sleep(250);
      await ev(() => { const b = document.getElementById('ltSample'); if (b) b.scrollIntoView({ block: 'start' }); }); await sleep(150); await measure('lt: settings row, sample letter'); await closeAll();
      await ev(() => { window.__ddLtMode = 'guest'; window.__paw.lt.settings(); }); await modalUp();
      await ev(() => { const b = document.getElementById('ltBox'); if (b) b.scrollIntoView({ block: 'start' }); }); await sleep(200); await measure('lt: settings row guest'); await closeAll();
      await ev(() => { window.__ddLtMode = null; window.__paw.lt.test(false); });
    }, 60000);
    await step('dog card settings', async () => { await ev(() => window.__paw.dc.settings(true)); await modalUp(); await measure('dog cards: my card settings'); await closeAll(); });
    // ---------------------------------------------------------------- photo, training, ball ----------------------------------------------------------------
    await step('photo mode', async () => { await ev(() => window.__paw.ph.open()); await t.until(() => window.__paw.ph.active(), null, 5000); await sleep(600); await measure('photo mode'); await ev(() => window.__paw.ph.close()); await t.until(() => !window.__paw.ph.active(), null, 4000); });
    await step('training', async () => {
      await ev(() => { const S = window.__paw.S; ['Sit', 'Paw', 'Lie Down'].forEach((n) => { S.dog.tricks[n] = S.dog.tricks[n] || { p: 1, shows: 0 }; }); });
      await jsClick('[data-act=play]'); await t.waitPop(true); await jsClick('[data-play=tricks]'); await waitSel('#trainPanel'); await measure('training: train');
      await eachTab('training', '#trainPanel [data-trtab]', 2); await jsClick('#trX'); await sleep(300); await t.waitPop(false).catch(() => {}); await closeAll();
    });
    await step('ball play', async () => {
      await ev(() => window.__paw.bl.start('Tennis Ball')); await t.until(() => window.__paw.bl.on, null, 4000); await sleep(400); await measure('ball play');
      await jsClick('#blDone').catch(() => ev(() => window.__paw.bl.stop())); await t.until(() => !window.__paw.bl.on, null, 3000);
    });
    // ---------------------------------------------------------------- town map ----------------------------------------------------------------
    await step('town map', async () => {
      await t.home('yard'); await jsClick('[data-act=map]'); await waitSel('[data-area=park]'); await sleep(300); await measure('town map');
      await ev(() => window.__paw.mapTo('cafe')); await sleep(300);
      await ev(() => document.querySelector('[data-area=cafe]').dispatchEvent(new MouseEvent('click', { bubbles: true })));
      if (await t.until(() => { const c = document.getElementById('mapGo'); return !!c && !c.hidden; }, null, 3000)) await measure('town map: confirm chip');
      await t.p.keyboard.press('Escape'); await sleep(200); await t.home('yard');
    });
    // ---------------------------------------------------------------- places and every place button (shops, vet, playdate board, café ...) ----------------------------------------------------------------
    // v2.15 (review finding 8): the Around Town places too (the map switch on for their steps only): the Training Ground and the Splash Pool with
    // their trays, a run track's window and the three storefronts
    const placeStep = (k, extra) => step('place ' + k, async () => {
        await atPlace(k); await measure('place: ' + k);
        const btns = await ev(() => [...document.querySelectorAll('#placeBtns button')].filter((b) => b.offsetParent && !b.disabled).map((b, i) => { const a = [...b.attributes].find((x) => /^data-/.test(x.name)); return { i, k: a ? a.name + '=' + a.value : 'btn' + i }; }));
        for (const b of btns.slice(0, 7)) {
          if (/home|go=yard|data-walk|data-tk|data-ag|data-pl/.test(b.k)) continue; // the agility and pool trays: their own extra step
          await ev((i) => { const e = [...document.querySelectorAll('#placeBtns button')].filter((x) => x.offsetParent && !x.disabled)[i]; if (e) e.click(); }, b.i);
          await sleep(500);
          const st = await ev(() => ({ modal: !document.getElementById('modal').hidden && !!document.querySelector('#modal .panel'), mode: window.__paw.mode, place: window.__paw.S.place }));
          if (st.modal) {
            const nm = `place: ${k} / ${b.k}`; await measure(nm);
            await eachTab(nm, '#modal .panel .tabs [data-tab], #modal .panel [data-ptab]', 5);
            if (b.k === 'data-sh=kibble') { // the purchase window, then the toast after buying
              const bought = await ev(() => { const x = document.querySelector('#modal .panel [data-tab=food]'); if (x) x.click(); return true; });
              await sleep(250); if (bought && await has('[data-buy]')) { await jsClick('[data-buy]'); await waitSel('.buyveil .bb-yes'); await measure('shop: purchase window'); await jsClick('.buyveil .bb-yes'); await sleep(350); await measure('shop: after buying (toast)'); }
            }
            if (b.k === 'data-pb=vet' && await has('#vetGene')) { await jsClick('#vetGene'); await sleep(500); await measure('vet: gene test card'); }
            await closeAll();
          } else if (st.mode !== 'yard' || st.place !== k) { await measure(`place: ${k} / ${b.k} (${st.mode})`); await t.p.keyboard.press('Escape'); await sleep(300); await closeAll(); await atPlace(k); }
        }
        await closeAll();
        if (extra) { await atPlace(k); await extra(); await closeAll(); }
      }, 90000);
    const PLACES = ['market', 'square', 'cafe', 'vet', 'salon', 'dogpark', 'pier', 'hilltop', 'park', 'fujihill', 'house'];
    for (const k of PLACES) await placeStep(k);
    const PLACES215 = ['training', 'pool', 'sunflower', 'boutique', 'builder', 'sprout'];
    if (!SCREENS || PLACES215.some((k) => want('place ' + k))) {
      await ev(() => { const P = window.__paw; P.mp.allow(true); P.gr.allow(true); P.S.bond.level = Math.max(P.S.bond.level, 10); }); // the map and the v2.15 ground (the trays need grOn)
      const tray = (btn, sel, nm, stop) => async () => { await jsClick(btn); await waitSel(sel); await sleep(400); await measure(nm); await ev(stop); await sleep(300); };
      await placeStep('training', tray('#placeBtns [data-ag]', '#agGo', 'place: training / agility tray', () => window.__paw.ag.stop()));
      await placeStep('pool', tray('#placeBtns [data-pl]', '#plPaddle', 'place: pool / pool tray', () => window.__paw.pl.stop()));
      for (const k of PLACES215.slice(2)) await placeStep(k);
      await ev(() => { window.__paw.gr.allow(false); window.__paw.mp.allow(false); }); await t.home('yard');
    }
    await step('playdates', async () => {
      await t.home('yard'); await ev(() => window.__paw.breed.openPlaydates()); await t.until(() => !!document.getElementById('pdGo') || !!document.querySelector('#modal .panel'), null, 4000); await measure('puppy playdates'); await closeAll();
    });
    await step('shelter', async () => {
      await t.home('yard'); await jsClick('[data-act=map]'); await waitSel('[data-area=shelter]'); await ev(() => window.__paw.mapTo('shelter')); await sleep(300);
      for (let i = 0; i < 6 && (await t.mode()) !== 'shelter'; i++) {
        await ev(() => document.querySelector('[data-area=shelter]').dispatchEvent(new MouseEvent('click', { bubbles: true })));
        if (await t.until(() => { const c = document.getElementById('mapGo'); return !!c && !c.hidden; }, null, 1200)) await jsClick('#mapGoBtn').catch(() => {});
        await t.until(() => window.__paw.mode === 'shelter', null, 2500);
      }
      if ((await t.mode()) !== 'shelter') throw new Error('the shelter did not open');
      await sleep(500); await measure('shelter: playroom');
      await ev(() => { const sr = window.__paw.sr; if (sr && typeof sr.list === 'function' && !document.querySelector('#modal .panel .shcard')) sr.list(); });
      if (!(await t.until(() => !!document.querySelector('#modal .panel .shcard'), null, 4000))) throw new Error('no shelter list');
      await measure('shelter: looking for a home'); await closeAll(); await t.p.keyboard.press('Escape'); await sleep(300); await t.home('yard');
    });
    await step('garden', async () => { await t.home('yard'); await ev(() => window.__paw.go('garden')); await t.untilMode('garden'); await waitSel('.pg-plot'); await measure('garden'); await ev(() => { const d = document.querySelector('.pg-done'); if (d) d.click(); }); await t.untilMode('yard'); });
    await step('kitchen', async () => {
      await atPlace('house'); await ev(() => window.__paw.go('kitchen')); await t.untilMode('kitchen'); await waitSel('[data-ing]'); await measure('kitchen');
      await ev(() => { const b = [...document.querySelectorAll('.pk-btn.pk-gold')].find((x) => x.offsetParent); if (b) b.click(); }); await sleep(400); await measure('kitchen: recipe book');
      await t.p.keyboard.press('Escape'); await sleep(200); await closeAll(); await ev(() => window.__paw.go('yard')); await t.home('yard');
    });
    // ---------------------------------------------------------------- Tokyo (prefs.tkTest) and Dog Cards visitors ----------------------------------------------------------------
    await step('tokyo', async () => {
      await atPlace('station'); await measure('tokyo: the Station');
      if (!(await ev(() => window.__paw.tk.station()))) throw new Error('no ticket window'); await modalUp(); await measure('tokyo: ticket window'); await closeAll();
      await ev(() => { document.documentElement.dataset.motion = 'on'; window.__paw.tk.ride('out'); }); await waitSel('.tk-ride', 4000); await sleep(1200); await measure('tokyo: the ride');
      await ev(() => { const r = document.querySelector('.tk-ride'); if (r) r.click(); }); await t.untilMode('japan', 6000); await sleep(500); await measure('tokyo: Japan map');
      if (await ev(() => window.__paw.tk.book())) { await modalUp(); await measure('tokyo: stamp book'); await closeAll(); }
      for (const k of ['shibuya', 'yoyogi', 'asakusa', 'ueno', 'tokyotower', 'odaiba']) {
        await ev((k) => { const S = window.__paw.S; S.sleeping = false; S.place = k; window.__paw.go('yard'); }, k);
        await t.until((k) => window.__paw.S.place === k && window.__paw.mode === 'yard', k, 8000); await t.lu(); await sleep(400); await measure('tokyo: ' + k);
        if (k === 'yoyogi') {
          const id = await ev(() => { const P = window.__paw; P.dc.visit(); const c = P.dc.fake && P.dc.fake[0]; if (c) P.dc.card(c.id); return c && c.id; });
          if (id && await modalUp()) { await measure('dog cards: a visitor\'s card'); await closeAll(); }
        }
      }
      await ev(() => { const S = window.__paw.S; S.place = 'yard'; window.__paw.go('yard'); }); await t.home('yard');
    }, 90000);
    // ---------------------------------------------------------------- a walk: routes, the how-to card, the runner HUD, pause, results ----------------------------------------------------------------
    await step('walk', async () => {
      await t.home('yard'); await t.calm(); await ev(() => { window.__paw.S.dog.stats.energy = 95; });
      await jsClick('[data-act=walk]'); await waitSel('#rtStart'); await measure('walk: route picker');
      await jsClick('#rtStart');
      await t.until(() => window.__paw.mode === 'walk' && !!(document.querySelector('.pw-ov [data-go]') || document.querySelector('.pw-cd')), null, 15000);
      if (await has('.pw-ov [data-go]')) { await measure('walk: how-to card (first walk tutorial)'); await jsClick('.pw-ov [data-go]'); }
      await t.until(() => { const o = document.querySelector('.pw-ov'); return window.__paw.mode === 'walk' && !!o && o.hidden; }, null, 12000); await sleep(1500);
      await ev(() => { const c = document.querySelector('.pw-pchip'); if (c) { c.hidden = false; c.parentNode.classList.add('pw-haspw'); } }); // v2.19.1: the HUD as it is with a power-up (the first walk has none)
      await measure('walk: running (HUD)');
      await t.p.keyboard.press('Escape'); await t.until(() => !!document.querySelector('[data-home]') || !!document.getElementById('resOk'), null, 8000); await measure('walk: paused');
      if (await has('[data-home]')) await jsClick('[data-home]');
      await waitSel('#resOk', 15000); await measure('walk: results');
      await jsClick('#resOk'); await t.until(() => window.__paw.mode === 'yard', null, 8000); await t.lu(); await sleep(300); await measure('yard: back from the walk (toasts)');
    }, 70000);
    await t.ctx.close();

    // ---------------------------------------------------------------- v2.33 Helping paws (V233.md 9): a fresh device with the Friends mock (game/fr_mock.js, hp: 1) ----------------------------------------------------------------
    // the visit (the help strip, the four buttons, the wish bubble), the snack sheet, the Sleepover sheet and its confirm, the help letter, two guests
    // in my yard (long friend names) and a guest card, the diary page with the picture, the sticker page, What's new with a test date (prefs.hpTest)
    await step('hp', async () => {
      const { mockInit: frMock } = require('./fr_mock');
      const SUN = 'sunnybiscuitxxxxxxxxxx', FERN = ('cozyfern' + 'x'.repeat(22)).slice(0, 22), CLOV = ('happyclover' + 'x'.repeat(22)).slice(0, 22);
      await t.mk({ lang, device: dev, prefs: { frTest: true, ddTest: true, hpTest: true } }); await t.ctx.addInitScript(frMock, { hp: true });
      await t.p.goto(URL); await t.p.waitForSelector('#tNew, #tContinue, #tGuest, #tPlay');
      if (await t.p.locator('#tGuest').count()) { await t.p.click('#tGuest'); await t.p.waitForSelector('#tNew'); }
      await t.adopt({}); await t.patch({ bond: { level: 7, pts: 1450 }, coins: 1000 }); await t.calm();
      await t.until(() => !!(window.__paw && window.__paw.hp && window.__paw.fr && window.__frSrv), null, 8000);
      await ev(([ids]) => { const s = window.__frSrv, [sun, fern, clov] = ids; s.me = { fid: 'ownerxxxxxxxxxxxxxxxxx', code: 'DOG-23456', name: [3, 4] }; s.events = [];
        s.yardOf[clov] = { v: 1, name: [1, 6], house: 1, season: 'autumn', dogs: [{ b: 2, c: null, o: -1, a: 'adult', s: 'm', sp: 0, n: 2 }], decor: [] };
        s.friends = [[sun, [0, 0]], [fern, [19, 13]], [clov, [1, 6]]].map(([fid, name]) => ({ fid, name, dogs: s.yardOf[fid].dogs, seen: 'today', sent: { pet: false, note: false, gift: false, walk: false } })); }, [[SUN, FERN, CLOV]]);
      await ev(() => window.__paw.hp.load());
      if (!(await ev(() => window.__paw.hp.on()))) throw new Error('hp not on');
      const today = await ev(() => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10));
      const clear = () => ev(() => { const el = document.getElementById('toasts'); if (el) el.innerHTML = ''; });
      // the visit: the strip (bowl, can, wish), the four buttons, the bubble over their leader (a snack wish naming Basic Kibble). A short friend name here: the
      // place chip's ellipsis for a long one at 360 is the v2.19 visit's own (not this release); the guests and the letter carry the long names
      await ev(([f, d]) => { window.__frSrv.yardOf[f].hp = { d, g: 2, w: 2, a: 0 }; window.__paw.fr.visit(f); }, [SUN, today]);
      await t.until(() => window.__paw.mode === 'fryard' && !!document.querySelector('#hpStrip') && !!document.querySelector('#view .hp-bowl:not([style*="none"])'), null, 8000);
      await sleep(600); await clear(); await measure('hp: visit (help strip, buttons, wish bubble)');
      await ev(() => { window.__paw.S.inv.food = Object.assign({}, window.__paw.S.inv.food || {}, { 'Basic Kibble': 3 }); window.__paw.hp.snack(); }); await modalUp(); await measure('hp: snack sheet'); await closeAll();
      await jsClick('#hpSleepBtn'); await modalUp(); await measure('hp: sleepover sheet');
      if (await has('#modal [data-sldog]')) { await jsClick('#modal [data-sldog]'); await sleep(400); await measure('hp: sleepover confirm'); }
      await closeAll();
      await ev(() => window.__paw.go('yard')); await t.untilMode('yard'); await t.calm();
      // the help letter (a bowl, the garden, the wish) with Say thanks
      await ev(([f, d]) => { const s = window.__frSrv, from = { fid: f, name: [9, 18] }; s.acts = [{ id: 901, from, kind: 'bowl', data: {}, day: d, claimed: false }, { id: 902, from, kind: 'water', data: {}, day: d, claimed: false }, { id: 903, from, kind: 'wish', data: { w: 0 }, day: d, claimed: false }]; }, [SUN, today]);
      await ev(() => window.__paw.hp.inbox()); await t.until(() => (window.__paw.S.mail || []).some((m) => m && /^hp_help_/.test(m.id)), null, 5000);
      await ev(([f, d]) => window.__paw.openMailbox('hp_help_' + d + '_' + f), [SUN, today]); await modalUp(); await sleep(300); await measure('hp: help letter'); await closeAll();
      // two guests (long friend names), then a guest card
      await ev(([ids, d]) => { const s = window.__frSrv, names = [[9, 18], [19, 13]], dogs = [{ b: 0, c: null, o: -1, a: 'adult', s: 'f', sp: 0, n: 0 }, { b: 3, c: null, o: -1, a: 'adult', s: 'm', sp: 0, n: 3 }];
        s.acts = ids.map((f, i) => ({ id: 910 + i, from: { fid: f, name: names[i] }, kind: 'sleep', data: { dog: dogs[i] }, day: d, claimed: false })); }, [[SUN, FERN], today]);
      await ev(() => window.__paw.hp.inbox()); await t.until(() => document.querySelectorAll('#hpGuests .hp-guest').length >= 1, null, 5000);
      await sleep(3500); await clear(); await measure('hp: guests in my yard');
      await ev(() => window.__paw.hp.sl.card(910)); await modalUp(); await measure('hp: guest card'); await closeAll();
      // the diary page with the picture, then the sticker page
      await ev((f) => window.__paw.hp.sl.send(f, window.__paw.S.dog.id), CLOV);
      await ev(() => { window.__paw.S.hp.sl.forEach((r) => { r.day = '2026-01-01'; }); window.__paw.hp.sl.home(); });
      await ev(() => window.__paw.journal('diary')); await waitSel('#modal .sl-pic svg'); await ev(() => { const b = document.querySelector('#modal .sl-pic'); if (b) b.scrollIntoView({ block: 'center' }); }); await sleep(300); await measure('hp: diary page'); await closeAll();
      const pi = await ev(() => window.__paw.hp.pgLoad().indexOf('pals'));
      await ev(() => window.__paw.dd.book()); await modalUp();
      for (let k = 0; k < 40; k++) { const at = await ev((i) => { const pg = document.querySelector('#modal .dd-spage'); if (!pg || +pg.dataset.pg === i) return true; const bs = [...document.querySelectorAll('#modal [data-ddsp]')].filter((b) => !b.disabled); const nx = bs.sort((a, b) => Math.abs(+a.dataset.ddsp - i) - Math.abs(+b.dataset.ddsp - i))[0]; if (nx) nx.click(); return false; }, pi); if (at) break; await sleep(80); }
      await measure('hp: sticker page'); await closeAll();
      await ev((d) => { window.__paw.nw.v233(d); window.__paw.nw.open(); }, today); await modalUp(); await measure('hp: what\'s new'); await closeAll();
      await t.ctx.close();
    }, 120000);
    // ---------------------------------------------------------------- account screens (a fresh device with the cloud on but unreachable) ----------------------------------------------------------------
    await step('account', async () => {
      const { mockInit } = require('./cloud_mock');
      await t.mk({ lang, device: dev, prefs: {} }); await t.ctx.addInitScript(mockInit, { broken: true });
      await t.p.goto(URL); await waitSel('#title [data-ac], #tNew', 10000); await measure('account: title choice (cloud on)');
      if (await has('[data-ac=login]')) {
        await jsClick('[data-ac=login]'); await waitSel('#acEmail'); await measure('account: log in');
        if (await has('#acForgot')) { await jsClick('#acForgot'); await sleep(500); await measure('account: forgot password'); await closeAll(); }
        await closeAll(); if (await has('[data-ac=reg]')) { await jsClick('[data-ac=reg]'); await waitSel('#acEmail'); await measure('account: make an account'); await closeAll(); }
      } else throw new Error('no account choice on the title');
      await t.ctx.close();
    }, 45000);
  } catch (e) {
    console.log('CRASH', e && e.stack ? e.stack.split('\n').slice(0, 5).join('\n') : e); unreached.push(`${lang} ${size}: session crashed: ${String(e && e.message || e).split('\n')[0].slice(0, 160)}`);
  } finally { try { await t.b.close(); } catch (e) { /* closed */ } }
  fs.writeFileSync(path.join(PARTS, tag + '.json'), JSON.stringify({ lang, size, findings, unreached, states }));
  console.log(`${lang} ${size}: ${states.length} states, ${findings.length} findings, ${unreached.length} not opened`);
  process.exit(0);
}

if (process.env.FIT_JOB) worker(process.env.FIT_JOB); else master();
