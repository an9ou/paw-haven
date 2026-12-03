/* ======================= TIME LOOP ======================= */
function applyAway() {
  if (!S) return; const awayMs = Date.now() - Math.max(+S.lastReal || 0, +S.lastSeenAt || 0); // v2.25: real time away, against the high-water mark (53_welcome.js)
  const held = typeof qtHeldSec === 'function' ? qtHeldSec(S.lastReal || Date.now(), Date.now()) : 0; // v2.35: time inside a quiet-time run is held, as on screen (62_quiet.js)
  const secs = clamp((Date.now() - (S.lastReal || Date.now())) / 1000 - held, 0, 7 * 86400); const hrs = secs / 60 / GAME_SEC; // game hours (Daily rhythm: 2.5 real minutes each)
  const page = typeof wbAway === 'function' && wbAway(awayMs); // v2.25: 4+ real hours away: the While you were out page takes over from the toast (and the last-seen stamp moves on)
  if (secs < 5) return;
  S.gameMin += secs / GAME_SEC;
  const fl = (v, rate, floor) => (v > floor ? Math.max(floor, v - rate * hrs) : v);
  S.dogs.forEach((d) => { const s = d.stats; s.hunger = fl(s.hunger, 3, 30); s.happy = fl(s.happy, 2, 40); s.clean = fl(s.clean, 1, 40); s.energy = clamp(s.energy + 20 * hrs, 0, 100); });
  S.lastReal = Date.now(); dailyCheck(); markDirty();
  if (secs > 120 && !page) setTimeout(() => { if (cur.mode === 'yard') toast(tt('time.away', 'While you were away, {name} napped for {hrs, plural, one {# game hour} other {# game hours}} and missed you a normal amount.', { name: NAME(), hrs: Math.round(hrs) }), 'gold'); }, 800);
}
// the Japan day turns (00:00 JST): the daily bonuses reset with "A new day in town!" and day:new { real: true }. From the tick, and from the end of a
// quiet-time run (62_quiet.js qtEnd), which holds the tick: its end path (dockIdle) would otherwise turn the day silently. True when it turned
function dayTurn(gday) {
  const wasDay = S.daily.day; // an old save's numeric game day (the first run after the update) starts the Japan day quietly, no toast
  if (!(dailyCheck() && wasDay)) return false;
  if (typeof wasDay === 'string') toast(tt('time.new_real_day', 'A new day in town! The daily bonuses and a fresh mission are ready.'), 'gold');
  emit('day:new', { day: gday == null ? day() : gday, real: true }); return true;
}
let lastTick = performance.now(), saveClock = 0, voiceClock = 0, lastGameDay = 0;
function tick() {
  const now = performance.now(), dt = Math.min(5, (now - lastTick) / 1000); lastTick = now;
  if (!S || !['yard', 'market', 'map', 'shelter', 'walk', 'fetch', 'bath', 'toy'].includes(cur.mode)) return;
  if (gameHeld()) return; // v2.29: a story scene holds the game clock (57_scenes.js); v2.35: so does a quiet-time run (62_quiet.js)
  S.gameMin += dt / GAME_SEC; const h = dt / 60 / GAME_SEC; // Daily rhythm: game time runs at 1 game minute per GAME_SEC real seconds
  // the game day (the "Day N" chip, an hour of play) still tells the listeners; the daily bonuses and the mission follow the Japan day (dailyCheck)
  const gday = day(); if (gday !== lastGameDay) { const was = lastGameDay; lastGameDay = gday; if (was) emit('day:new', { day: gday }); }
  dayTurn(gday);
  checkEnv();
  addStat('hunger', -6 * h * (S.dog.key === 'corgi' ? 1.2 : 1));
  const pack = S.dogs.length > 1 ? 0.75 : 1;
  addStat('happy', -houseInfo().hd * h * (buffOn('warm') ? 0.5 : 1) * pack * (fluffyOn() ? 0.5 : 1));
  S.dogs.filter((d) => d.id !== S.activeId).forEach((d) => { const st = d.stats, c = (k, v) => { st[k] = clamp(st[k] + v, 0, 100); }; c('hunger', -6 * h * (d.key === 'corgi' ? 1.2 : 1)); c('happy', -houseInfo().hd * h * pack * (fluffyOn(d) ? 0.5 : 1)); c('clean', -3 * h); if (d.sleeping) { c('energy', napRate(d) * h); if (st.energy >= 100) { d.sleeping = false; if (cur.mode === 'yard') redrawPackDog(d); } } else c('energy', -2 * h); });
  buffTick();
  pottyTick();
  if (typeof ksTick === 'function') ksTick(); // v2.24: the comfort tools (52_kindshop.js), once a game minute
  if (Date.now() - lastGardenTick > 60000) { lastGardenTick = Date.now(); gardenAdvance(); birthdayCheck(); emit('clock:minute', {}); }
  addStat('clean', -3 * h);
  if (S.gameMin < (S.glowUntil || -1) && S.stats.happy < 80) S.stats.happy = 80;
  if (S.sleeping) {
    addStat('energy', napRate() * h); const nb = $('#napBar'); if (nb) nb.style.width = S.stats.energy + '%';
    if (S.stats.energy >= 100) wake(true);
  } else if (cur.mode !== 'walk' && cur.mode !== 'toy') addStat('energy', -2 * h);
  idleTick(); packIdleTick(); if ((voiceClock += dt) >= 1) { voiceClock = 0; voiceTick(); }
  if (cur.mode === 'yard' && !busy) { const pose = dogPoseNow(), face = IDLE.act ? IDLE.act.facing : 'right'; if (!dogKey || pose !== dogPoseDrawn || face !== dogFaceDrawn) renderDog(pose, face); }
  updateHUD();
  saveClock += dt; if (saveClock > 3 && dirty) { saveClock = 0; saveNow(); }
}

/* Daily rhythm (docs/design/daily-rhythm.md) test hook: window.__paw.rh */
function rhExpose() {
  if (!window.__paw || window.__paw.rh) return;
  window.__paw.rh = { GAME_SEC, WALK_FULL, nap: BOOST.nap, jst: () => jstISO(), day: () => day(), dailyCheck: () => dailyCheck(), away: () => applyAway(), walkCount: () => walkCount(), share: (c, p, s) => walkShare(c, p, s), tired: (n) => walkTiredLine({ n }) };
}
on('game:ready', () => setTimeout(rhExpose, 0));
setTimeout(rhExpose, 0);
