// v2.35.2 quiet time music on a locked screen (62b_quietaudio.js, PawAudio.quietLoop / hush): during a run, and only then, the calm music plays
// through one <audio> element from a rendered loop, the live music steps aside, Media Session is set; pause, go on, wake up, the end with the
// screen on and with it off (a visibility stub), music off, the fallback, nothing outside a run, the note on a phone.
// A real screen lock cannot be tested in a headless browser: the "screen off" rows stub document.hidden and drive the element's own timeupdate.
const { run } = require('./test_lib');
const PREFS = { qtTest: true, ddTest: true };

run('quiet_audio', async (t) => {
  const { ok, sec, ev } = t; const errs = [];
  const fresh = async (o, prefs) => {
    await t.newGame(Object.assign({ prefs: Object.assign({}, PREFS, prefs || {}) }, o || {}), { bond: { level: 10, pts: 6000 }, coins: 500 });
    t.p.on('pageerror', (e) => errs.push(e.message));
    await t.until(() => !!(window.__paw && window.__paw.qt && window.__paw.qa), null, 8000);
    if (o && o.device) { await t.p.setViewportSize({ width: 360, height: 640 }); await t.sleep(500); }
    await ev(() => { const S = window.__paw.S; S.glowUntil = -1; S.pupUntil = -1; window.__paw.qt.now(0); });
    // record the Media Session action handlers so the test can press the lock screen's buttons
    await ev(() => { const ms = navigator.mediaSession; window.__msH = {}; if (!ms) return; const f = ms.setActionHandler.bind(ms); ms.setActionHandler = (k, h) => { window.__msH[k] = h; try { f(k, h); } catch (e) { /* not supported */ } }; });
  };
  const st = () => ev(() => window.__paw.qa.state());
  const adv = (ms) => ev((ms) => { const Q = window.__paw.qt; const off = Q.now() - Date.now(); Q.now(off + ms); }, ms);
  const tapStart = async (len) => {
    await ev(() => window.__paw.qt.open()); await t.p.waitForSelector('#modal .qt-pop #qtGo');
    if (len) await t.p.click(`#modal [data-qtlen="${len}"]`);
    await t.p.click('#modal #qtGo'); return t.until(() => window.__paw.qt.held(), null, 8000);
  };
  const playing = () => t.until(() => { const s = window.__paw.qa.state(); return s.ready && s.src === 'loop' && !s.paused && s.on; }, null, 40000);
  const liveMusic = () => ev(() => { const A = window.PawAudio; return A && A.bus ? Math.round(A.bus.music.gain.value * 1000) / 1000 : null; });
  const endCard = () => t.until(() => !window.__paw.qt.held() && !!document.querySelector('#modal .qt-endpop'), null, 6000);
  const closeEnd = async () => { await ev(() => { const b = document.querySelector('#modal .qt-endpop .qt-ok'); if (b) b.click(); }); await t.until(() => !document.querySelector('#modal .qt-endpop'), null, 3000); await t.lu(); };
  const hide = (on) => ev((on) => {
    if (on) { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); }
    else { delete document.hidden; delete document.visibilityState; }
    document.dispatchEvent(new Event('visibilitychange'));
  }, on);

  sec('A. outside a run: no element, the live music as it is');
  await fresh({});
  {
    const s = await st();
    ok(s.can && !s.el && !s.hushed && !s.ready, 'a fresh game: the browser can, no audio element, nothing hushed ' + JSON.stringify({ can: s.can, el: s.el, hushed: s.hushed }));
  }

  sec('B. a run from the Start tap: the loop renders, the element plays it, the live music steps aside, Media Session');
  {
    ok(await tapStart(25), 'the Start tap begins a 25-minute run');
    const s0 = await st();
    ok(s0.el && (s0.busy || s0.ready), 'the element is made at the tap and the music renders ' + JSON.stringify({ el: s0.el, src: s0.src, busy: s0.busy }));
    ok(await playing(), 'the rendered loop plays in the element');
    const s = await st();
    ok(s.bytes > 1e6 && s.bytes < 7e6, 'the loop is a few MB (16 kHz mono): ' + s.bytes + ' bytes');
    ok(s.map && s.map.L > 40 && s.map.K >= 4 && s.map.tails.length === s.map.K && s.map.slack > s.map.body && s.map.body > s.map.intro, 'its layout: tails, intro, body, slack ' + JSON.stringify({ L: s.map.L, K: s.map.K, S: s.map.S, intro: s.map.intro, body: s.map.body, slack: s.map.slack }));
    ok(s.hushed, 'PawAudio.hush: the live music and ambience step aside');
    ok(await t.until(() => window.PawAudio.bus.music.gain.value < 0.02, null, 5000), 'the live music bus fades to silence: ' + (await liveMusic()));
    ok(s.ms.title === 'Quiet time' && s.ms.artist === (await ev(() => window.__paw.S.dog.name)) && s.ms.state === 'playing', 'Media Session: "Quiet time", the dog\'s name, playing ' + JSON.stringify(s.ms));
    const H = await ev(() => Object.keys(window.__msH).filter((k) => window.__msH[k]).sort());
    ok(H.join() === 'pause,play', 'only play and pause on the lock screen (no next, previous or seek) ' + JSON.stringify(H));
    const p1 = (await st()).pos; await t.sleep(900); const p2 = (await st()).pos;
    ok(p2 > p1 + 0.4, 'the element is playing (its clock moves): ' + p1.toFixed(2) + ' -> ' + p2.toFixed(2));
    // round and round: from the slack the element goes back by one body length, at the same music
    const m = s.map, at = m.slack + 0.3;
    await ev((x) => window.__paw.qa.seek(x), at); await ev(() => window.__paw.qa.time());
    const back = (await st()).pos;
    ok(back < m.slack && Math.abs(back - (at - m.L)) < 0.3, 'it loops: past the body it seeks back one body length (' + at.toFixed(2) + ' -> ' + back.toFixed(2) + ')');
    ok(!(await st()).paused, 'and plays on');
  }

  sec('C. pause (the button and the lock screen), go on, Space');
  {
    await ev(() => window.__paw.qt.pause());
    ok(await t.until(() => window.__paw.qa.state().paused, null, 3000), 'Pause pauses the element');
    let s = await st(); ok(s.ms.state === 'paused' && s.hushed, 'paused: Media Session paused, the live music stays quiet (a paused run is silent) ' + JSON.stringify([s.ms.state, s.hushed]));
    await ev(() => window.__paw.qt.go());
    ok(await t.until(() => { const q = window.__paw.qa.state(); return !q.paused && q.on; }, null, 3000), 'Go on plays again');
    s = await st(); ok(s.pos >= s.map.intro - 0.01 && s.pos < s.map.body + 3, 'from the soft intro: ' + s.pos.toFixed(2));
    await ev(() => window.__msH.pause());
    ok(await t.until(() => !!window.__paw.qt.S().run.pz && window.__paw.qa.state().paused, null, 3000), 'the lock screen\'s pause pauses the run and the music');
    await ev(() => window.__msH.play());
    ok(await t.until(() => !window.__paw.qt.S().run.pz && !window.__paw.qa.state().paused, null, 3000), 'the lock screen\'s play goes on');
    await t.p.keyboard.press('Space');
    ok(await t.until(() => !!window.__paw.qt.S().run.pz && window.__paw.qa.state().paused, null, 3000), 'Space pauses it too');
    await t.p.keyboard.press('Space');
    ok(await t.until(() => !window.__paw.qt.S().run.pz && !window.__paw.qa.state().paused, null, 3000), 'and Space goes on');
  }

  sec('D. Wake up: the music stops, the blob is let go, the live music comes back');
  {
    const url = (await st()).url;
    await ev(() => { window.__revoked = []; const f = URL.revokeObjectURL.bind(URL); URL.revokeObjectURL = (u) => { window.__revoked.push(u); f(u); }; });
    await ev(() => window.__paw.qt.end()); await endCard();
    ok(await t.until(() => { const s = window.__paw.qa.state(); return s.paused && s.src === '' && !s.ready && !s.hushed; }, null, 3000), 'after Wake up: the element stopped and empty, nothing hushed');
    const s = await st(); ok(s.ms.title === null && (s.ms.state === 'none' || s.ms.state === null), 'Media Session cleared ' + JSON.stringify(s.ms));
    ok(await ev((u) => window.__revoked.includes(u) && window.__paw.qa.state().url === '', url), 'the blob URL is revoked');
    ok(await t.until(() => window.PawAudio.bus.music.gain.value > 0.3, null, 5000), 'the live music bus is back: ' + (await liveMusic()));
    await closeEnd();
    await t.sleep(1500); const s2 = await st();
    ok(s2.paused && s2.src === '', 'outside a run the element stays silent ' + JSON.stringify({ paused: s2.paused, src: s2.src }));
  }

  sec('E. the end with the screen on: the usual end, the loop stops');
  {
    ok(await tapStart(15), 'a 15-minute run'); ok(await playing(), 'the loop plays');
    await adv(15 * 60000 + 500); await ev(() => window.__paw.qa.time());
    ok(await endCard(), 'the time is up: the end card');
    ok(await t.until(() => { const s = window.__paw.qa.state(); return s.paused && s.src === '' && s.tail < 0 && !s.hushed; }, null, 3000), 'the loop stopped (no tail with the screen on), the live music back');
    await closeEnd(); await ev(() => window.__paw.qt.now(0));
  }

  sec('F. the end with the screen off: the element\'s own clock ends the run, a tail at the same music fades out with the yawn');
  {
    ok(await tapStart(15), 'a 15-minute run'); ok(await playing(), 'the loop plays');
    await hide(true);
    const m = (await st()).map;
    await adv(15 * 60000 - 400); await t.sleep(700); // to just before the end (the hook's own step must not end it), then the real clock passes it
    await ev(() => window.__paw.qa.time()); // the element's own clock (or the run's timer, whichever comes first) ends it
    const s = await st();
    ok(s.tail >= 0 && s.src === 'loop' && !s.paused, 'the time is up while hidden: the element jumps to tail ' + s.tail + ' and plays on ' + JSON.stringify({ tail: s.tail, paused: s.paused }));
    const J = s.jump || {}, p = ((((J.from - m.body) % m.L) + m.L) % m.L), k = Math.min(m.K - 1, Math.floor(p / m.S)), want = m.tails[k].at + (p - m.tails[k].b);
    ok(J.k === s.tail && k === s.tail && Math.abs(J.to - want) < 0.01 && s.pos >= J.to - 0.05 && s.pos < J.to + 2, 'at the same music: body ' + p.toFixed(2) + ' s -> tail ' + k + ' at ' + (J.to || 0).toFixed(2) + ' (want ' + want.toFixed(2) + '), now ' + s.pos.toFixed(2));
    ok(await ev(() => !window.__paw.qt.held() && !window.__paw.qt.S().run && !!document.querySelector('#modal .qt-endpop')), 'the run ended then and there: the end card is waiting for the player');
    ok(s.hushed, 'the live music stays quiet while the tail plays');
    const tl = m.tails[Math.max(0, s.tail)]; await ev((x) => window.__paw.qa.seek(x), tl.end + 0.05); await ev(() => window.__paw.qa.time());
    ok(await t.until(() => { const q = window.__paw.qa.state(); return q.paused && q.src === '' && q.tail < 0 && !q.hushed; }, null, 3000), 'after the tail\'s end sound: stopped, let go, the live music free to come back');
    await hide(false); await closeEnd(); await ev(() => window.__paw.qt.now(0));
  }

  sec('G. the fallback: no loop (a render that fails), the run as before');
  {
    await ev(() => window.__paw.qa.fail(true));
    ok(await tapStart(25), 'a run'); await t.sleep(2500);
    const s = await st();
    ok(s.fail === 'test: no loop' && !s.ready && (s.paused || s.paused === null) && !s.hushed, 'no loop: no element playing, the live music not hushed ' + JSON.stringify({ fail: s.fail, paused: s.paused, hushed: s.hushed }));
    ok(await ev(() => window.__paw.qt.held() && window.PawAudio.contexts.slice(-2).some((c) => c.place === 'quiet')), 'the run goes on with the live calm music');
    await ev(() => window.__paw.qt.end()); await endCard(); await closeEnd();
    await ev(() => window.__paw.qa.fail(false));
  }

  sec('H. music off: the volume at 0, or Mute: no element plays');
  await fresh({}, { vol: { master: 80, music: 0, sfx: 80, ambience: 25 } });
  {
    ok(await tapStart(25), 'a run with the music volume at 0'); await t.sleep(2500);
    const s = await st(); ok(!s.can && !s.el && !s.hushed, 'no element at all, nothing hushed ' + JSON.stringify({ can: s.can, el: s.el, hushed: s.hushed }));
    await ev(() => window.__paw.qt.end()); await endCard(); await closeEnd();
  }
  await fresh({}, { mute: true });
  {
    ok(await tapStart(25), 'a run with Mute on'); await t.sleep(2500);
    const s = await st(); ok(!s.can && !s.el, 'no element at all ' + JSON.stringify({ can: s.can, el: s.el }));
    await ev(() => window.__paw.qt.end()); await endCard(); await closeEnd();
  }

  sec('I. a reload during a run: the music waits for a tap on the screen, then plays');
  await fresh({});
  {
    ok(await tapStart(25), 'a run'); ok(await playing(), 'the loop plays');
    await t.reloadKeepingSave(); await t.p.waitForSelector('#tContinue'); await t.p.click('#tContinue'); await t.untilMode('yard');
    await t.until(() => !!(window.__paw && window.__paw.qa && window.__paw.qt), null, 10000);
    ok(await t.until(() => window.__paw.qt.held(), null, 10000), 'the run is back after the reload');
    await t.sleep(600); await t.p.click('#qtLayer .qt-lbl', { force: true });
    ok(await playing(), 'after a tap the loop plays again ' + JSON.stringify((await st()).log.slice(-4)));
    await ev(() => window.__paw.qt.end()); await endCard(); await closeEnd();
  }

  sec('J. phone: the note under the clock is one line where the music plays on, the old note where it does not');
  await fresh({ device: 'iPhone 15' });
  {
    ok(await tapStart(25), 'a run on a phone');
    const h = await ev(() => window.__paw.qa.hint());
    ok(h === 'You can lock the screen. The music plays on.' && h.length <= 45, 'the new line (' + (h || '').length + ' characters): ' + h);
    ok(await playing(), 'the loop plays on the phone too');
    await ev(() => window.__paw.qt.end()); await endCard(); await closeEnd();
  }
  await fresh({ device: 'iPhone 15' }, { mute: true });
  {
    ok(await tapStart(25), 'a run on a phone with Mute on');
    const h = await ev(() => window.__paw.qa.hint());
    ok(h === 'The music stops when the screen locks. The clock keeps going.', 'the old note: ' + h);
    await ev(() => window.__paw.qt.end()); await endCard(); await closeEnd();
  }
  await fresh({ device: 'iPhone 15' });
  {
    await ev(() => window.__paw.qa.fail(true));
    ok(await tapStart(25), 'a run on a phone where the loop cannot be made');
    ok(await t.until(() => window.__paw.qa.hint() === 'The music stops when the screen locks. The clock keeps going.', null, 5000), 'the note goes back to the old one: ' + (await ev(() => window.__paw.qa.hint())));
    await ev(() => window.__paw.qt.end()); await endCard(); await closeEnd();
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
}, { timeout: 600000 });
