/* ======================= SETTINGS + DEV ======================= */
function openSettings() {
  const motionOff = document.documentElement.dataset.motion === 'off';
  const touchOnly = isPhone() || !!(window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches); // phones and tablets: no keyboard, so no keys hint
  const p = openModal(esc(tt('settings.title', 'Settings')), `
    ${langRowHTML()}
    <h4 style="margin:0;font-family:var(--font-hand);font-size:26px">${esc(tt('settings.sound', 'Sound'))}</h4>
    ${[['master', tt('settings.vol_master', 'Master'), 'volume'], ['music', tt('settings.vol_music', 'Music'), 'music'], ['sfx', tt('settings.vol_sfx', 'Sound effects'), 'sfx'], ['ambience', tt('settings.vol_ambience', 'Ambience'), 'ambience']].map(([k, l, ic]) => `<div class="vol"><span class="ic">${iconOr(ic, '<circle r="9" fill="#FCD8BC" stroke="#5B3D32" stroke-width="2"/>')}</span><label for="vol-${k}">${esc(l)}</label><input type="range" id="vol-${k}" min="0" max="100" step="5" value="${prefs.vol[k]}"><output id="out-${k}">${prefs.vol[k]}</output></div>`).join('')}
    <label class="tog"><input type="checkbox" id="setMute" ${prefs.mute ? 'checked' : ''}> ${esc(tt('settings.mute_all', 'Mute all'))}</label>${PAU() ? '' : ` <span class="small">${esc(tt('settings.no_audio', '(Music arrives with the audio module.)'))}</span>`}<br>
    <label class="tog"><input type="checkbox" id="setMotion" ${motionOff ? '' : 'checked'}> ${esc(tt('settings.motion', 'Motion and wobble'))}</label>
    ${mpSettingsHTML()}
    ${typeof ksSettingsHTML === 'function' ? ksSettingsHTML() : ''}
    <div class="barkset"><span>${esc(tt('settings.barking', 'Barking:'))}</span>${[['normal', tt('settings.bark_normal', 'Normal')], ['fewer', tt('settings.bark_fewer', 'Fewer')], ['off', tt('settings.bark_off', 'Off')]].map(([k, l]) => `<button class="btn ${barkMode() === k ? 'yes' : ''}" data-barkm="${k}" aria-pressed="${barkMode() === k}">${esc(l)}</button>`).join('')}</div>
    <p class="small">${esc(tt('settings.economy_clock', 'Time: 1 game hour = {min} real minutes, so a game day is {hrs, plural, one {# real hour} other {# real hours}}. Daily bonuses and the mission start again every day at midnight in Japan. Prototype economy: coins x{coins}, Bond x{bond}, naps x{nap}.', { min: tnum(GAME_SEC), hrs: GAME_SEC * 24 / 60, coins: BOOST.coins, bond: BOOST.bond, nap: BOOST.nap }))}</p>
    <p class="small">${esc(touchOnly ? tt('settings.clock', 'Clock and weather follow your real local time (3 weather periods a day).') : tt('settings.clock_keys', 'Clock and weather follow your real local time (3 weather periods a day). Keys: 1-9 bottom buttons, Space pets / throws / walks, Esc closes things.'))}</p>
    ${S && typeof nwMenuBtn === 'function' ? `<p class="nw-setrow"><button class="btn" type="button" id="setNews">${esc(tt('nw.menu', "What's new"))}</button>${typeof shareDog === 'function' && S.dogs && S.dogs.length ? ` <button class="btn" type="button" id="setShare">${esc(tt('sh.btn', 'Share my dog'))}</button>` : ''}</p>` : ''}
    ${typeof frLeaveRow === 'function' ? frLeaveRow() : ''}
    ${typeof pmSettingsHTML === 'function' ? pmSettingsHTML() : ''}
    ${typeof ltSettingsHTML === 'function' ? ltSettingsHTML() : ''}
    ${typeof clSection === 'function' ? clSection() : ''}`, { foot: `<div style="display:flex;justify-content:space-between;gap:12px;width:100%;flex-wrap:wrap"><button class="btn red" id="setReset">${esc(tt('settings.reset', 'Reset save'))}</button><button class="btn" id="setTitle">${esc(tt('settings.to_title', 'Title screen'))}</button></div>` });
  { const bd = p.querySelector('.panel-body'); if (bd) { const fade = 'linear-gradient(to bottom, #000 calc(100% - 26px), transparent)'; bd.style.webkitMaskImage = fade; bd.style.maskImage = fade; } } // a heading never sits half-cut at the foot of the scroll area
  ['master', 'music', 'sfx', 'ambience'].forEach((k) => { const r = $('#vol-' + k, p); r.oninput = () => { prefs.vol[k] = +r.value; if (k === 'ambience') prefs.ambTouched = true; $('#out-' + k, p).textContent = r.value; applyAudioPrefs(); }; r.onchange = () => { savePrefs(); if (k === 'sfx' || k === 'master') SFX.boop(660); }; });
  $('#setMute', p).onchange = (e) => { prefs.mute = e.target.checked; savePrefs(); applyAudioPrefs(); updateMute(); };
  $('#setMotion', p).onchange = (e) => setMotion(e.target.checked);
  if (typeof ksSettingsBind === 'function') ksSettingsBind(p); // v2.24: the comfort tools' switches (52_kindshop.js)
  mpSettingsBind(p); // v2.15: Labels on the map, the shop window on arrival (42_map215.js)
  if (typeof clBind === 'function') clBind(p);
  if (typeof pmBind === 'function') pmBind(p); // v2.25.5: Have a code? (55_promo.js)
  if (typeof ltBind === 'function') ltBind(p); // v2.32: Letters from my dog (59b_letters.js)
  langBind(p);
  { const nb = $('#setNews', p); if (nb) nb.onclick = () => { SFX.click(); closeModal(); setTimeout(() => nwOpen(false), 60); }; } // v2.18.2: What's new
  { const sb = $('#setShare', p); if (sb) sb.onclick = () => { SFX.click(); closeModal(); setTimeout(() => shareDog({ from: 'menu' }), 60); }; } // fit sweep 18 Nov: Share my dog on a small desktop stage, where the top bar has no room for its icon (59_scenes.css)
  { const lb = $('#frLeave', p); if (lb) lb.onclick = () => { SFX.click(); if (typeof frLeave === 'function') frLeave(p); }; } // v2.19: Leave Friends (50_friends.js)
  p.querySelectorAll('[data-barkm]').forEach((b) => { b.onclick = () => { prefs.bark = b.dataset.barkm; savePrefs(); SFX.click(); p.querySelectorAll('[data-barkm]').forEach((x) => { x.classList.toggle('yes', x === b); x.setAttribute('aria-pressed', String(x === b)); }); }; });
  $('#setTitle', p).onclick = () => { saveNow(); closeModal(); go('title'); };
  $('#setReset', p).onclick = async () => {
    const ok = await confirmIn(p, esc(tt('settings.reset_ask', "Delete {name}'s save forever? Coins, clothes, houses, Bond: all gone.", { name: NAME() })), esc(tt('settings.reset_yes', 'Yes, reset')), esc(tt('settings.reset_no', 'No way'))); if (!ok) return;
    lsDel(SAVE_KEY); S = null; levelQueue = []; closeModal(); toast(tt('settings.reset_done', 'Save deleted. Fresh crayons.')); go('title');
  };
}
/* ---- v2.14 the language picker (V214.md 5): a "Language" row with the current language's own name; it opens the list of the 12 native
   names (11 while YUE_LIVE in game/i18n/msg.js is off: PawI18nMsg.shown()) (each with its English name in small text) and "Use device language". The names never translate. Shared with the title chip (01_title.js). ---- */
function langName(c) { return (PIM && PIM.LANGS[c]) || c; }
function langListHTML() {
  const pick = i18nLive(S ? S.lang : (i18nReal(prefs.langPick) ? prefs.langPick : null)), dev = i18nDevice(), en = (c) => (PIM && PIM.LANG_EN[c]) || c;
  const row = (code, main, sub, on) => `<button class="btn langopt${on ? ' on yes' : ''}" data-lang="${code}" aria-pressed="${on}"${code !== '' ? ` lang="${PIM ? PIM.htmlLang(code) : code}"` : ''}><span class="lang-n">${esc(main)}</span>${sub ? `<span class="lang-e" lang="en">${esc(sub)}</span>` : ''}</button>`;
  return `<div class="langlist" role="group" aria-label="${esc(tt('settings.language', 'Language'))}">${(PIM ? PIM.shown() : I18N_CODES).map((c) => row(c, langName(c), en(c) !== langName(c) ? en(c) : '', pick === c)).join('')}`
    + `${row('', tt('settings.lang_device', 'Use device language'), langName(dev), pick == null)}</div>`;
}
function langRowHTML() {
  const busy = tlangBusy();
  return `<div class="langrow"><span class="lang-l">${esc(tt('settings.language', 'Language'))}</span><button class="btn langbtn" id="setLang" aria-expanded="false"${busy ? ' disabled' : ''}><span lang="${esc(PIM ? PIM.htmlLang(tlang()) : tlang())}">${esc(langName(I18N.ps ? 'en' : tlang()))}</span></button></div>`
    + (busy ? `<p class="small langbusy">${esc(tlangBusyText())}</p>` : '') + `<div class="langbox" id="setLangBox" hidden></div>`;
}
// wires the list inside `box` (a settings panel or the title's language sheet); after() runs when a language was chosen on the title screen
function langWire(box, after) {
  box.querySelectorAll('[data-lang]').forEach((b) => { b.onclick = () => { SFX.click(); const c = b.dataset.lang || null; if (tsetLang(c) && after) after(); }; });
}
function langBind(p) {
  const b = $('#setLang', p), box = $('#setLangBox', p); if (!b || !box) return;
  b.onclick = () => { SFX.click(); const open = box.hidden; box.innerHTML = open ? langListHTML() : ''; box.hidden = !open; b.setAttribute('aria-expanded', String(open)); if (open) langWire(box, () => { if (!S || cur.mode === 'title') closeModal(); }); };
}
// the first-run chip on the title screen (no save yet): a globe and the current language's own name, one tap to the list (V214.md 5)
function titleLangChip() {
  const c = I18N.ps ? 'en' : tlang();
  return `<button class="btn tlang" id="tLang" aria-label="${esc(tt('settings.language', 'Language'))}: ${esc(langName(c))}"><svg class="tlang-ic" viewBox="-12 -12 24 24" aria-hidden="true"><g fill="none" stroke="#5B3D32" stroke-width="1.8" stroke-linecap="round"><circle r="9.5" fill="#CFE6F2"/><path d="M-9.5 0 H9.5 M0 -9.5 Q-6 0 0 9.5 M0 -9.5 Q6 0 0 9.5 M-8 -5 Q0 -2.5 8 -5 M-8 5 Q0 2.5 8 5"/></g></svg><span lang="${esc(PIM ? PIM.htmlLang(c) : c)}">${esc(langName(c))}</span></button>`;
}
function titleLangBind() {
  const b = document.getElementById('tLang'); if (!b) return;
  b.onclick = () => { SFX.click(); const p = openModal(esc(tt('settings.language', 'Language')), langListHTML(), { cls: 'langsheet' }); langWire(p, () => closeModal()); };
}
function setMotion(on) { document.documentElement.dataset.motion = on ? 'on' : 'off'; prefs.motion = on ? 'on' : 'off'; savePrefs(); }
function bindDev() { const b = $('#devBtn'); if (b) b.onclick = () => { devPanel.hidden = !devPanel.hidden; renderDev(); }; }
function renderDev() {
  devPanel.innerHTML = `<b>Dev panel</b><button class="btn" id="dvCoins">+500 coins</button><button class="btn" id="dvBond">+1 Bond level</button><button class="btn" id="dvFill">Fill all meters</button><button class="btn" id="dvDrain">Drain all meters</button><button class="btn" id="dvDay">Skip to next day</button><label class="devsel">Time <select id="dvTime">${['auto', 'dawn', 'day', 'dusk', 'night'].map((v) => `<option ${ENV.time === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="devsel">Weather <select id="dvWeather">${['auto', 'sunny', 'cloudy', 'rain', 'snow'].map((v) => `<option ${ENV.weather === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="devsel">Season <select id="dvSeason">${['auto', 'spring', 'summer', 'autumn', 'winter'].map((v) => `<option ${ENV.season === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="devsel">Festival <select id="dvFest">${['auto', 'leaf', 'halloween', 'both', 'snow', 'winter', 'newyear', 'off'].map((v) => `<option ${ENV.fest === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label><button class="btn" id="dvMap">Grant all map pieces</button><label class="devsel">Garden <select id="dvGW">${['sunny', 'cloudy', 'rain', 'snow'].map((v) => `<option>${v}</option>`).join('')}</select></label><button class="btn" id="dvGHour">Garden: +1 hour</button><button class="btn" id="dvGStep">Garden: +1 period</button><button class="btn" id="dvGReady">Garden: all ready</button><button class="btn" id="dvGive">Give seeds and pantry x5</button><button class="btn" id="dvAge">Age +6 days</button><button class="btn" id="dvPack">Pack: Bond 3 + 2-dog house</button><button class="btn" id="dvPoop">Force poop</button><button class="btn" id="dvPee">Force pee</button><button class="btn" id="dvAccident">Force indoor accident</button><button class="btn" id="dvTreasure">Grant a random treasure</button>${typeof FR_LIVE !== 'undefined' && !FR_LIVE ? `<button class="btn" id="dvFrTest">Friends test: ${prefs.frTest || window.__ddFrTest ? 'ON' : 'off'}</button>` : ''}${typeof MS2_LIVE !== 'undefined' && !MS2_LIVE ? `<button class="btn" id="dvMs2Test">Missions v2 test: ${prefs.ms2Test || window.__ddMs2Test ? 'ON' : 'off'}</button>` : ''}${typeof lvDevHTML === 'function' ? lvDevHTML() : ''}<button class="btn" id="dvA2">Home screen tip: show</button>${typeof qtOn === 'function' ? `<button class="btn" id="dvQtFast">Quiet time: 1 minute = 1 second: ${prefs.qtFast ? 'ON' : 'off'}</button>` : ''}<button class="btn no" id="dvX">Close</button>`;
  $('#dvCoins').onclick = () => { addCoins(500, { raw: true }); coinFly(toast('+500 coins. Money printer goes brrr.', 'gold'), 500); };
  $('#dvBond').onclick = () => { if (S.bond.level >= 10) { toast('Already max Bond.'); return; } addBond(BOND_TH[S.bond.level] - S.bond.pts, { raw: true }); };
  $('#dvFill').onclick = () => { for (const k in S.stats) S.stats[k] = 100; updateHUD(); markDirty(); };
  $('#dvDrain').onclick = () => { for (const k in S.stats) S.stats[k] = 15; updateHUD(); markDirty(); };
  $('#dvDay').onclick = () => { S.gameMin = (Math.floor(S.gameMin / 1440) + 1) * 1440 + 480; S.daily.day = ''; dailyCheck(); updateHUD(); toast('Good morning. Daily bonuses reset.'); }; // Daily rhythm: the bonuses follow the Japan day, so the dev button clears today's
  $('#dvMap').onclick = () => { TREASURES.filter((t) => t.kind === 'quest').forEach((t) => grantTreasure(t, t.piece)); toast('All 4 map pieces granted. Check the yard for an X.', 'gold'); if (cur.mode === 'yard') go('yard'); };
  $('#dvTreasure').onclick = () => { const c = TREASURES.filter((t) => !(isUnique(t) && hasTreasure(t)) && t.kind !== 'quest'); if (!c.length) { toast('You own every treasure. Legend.'); return; } const t = PICK(c); grantTreasure(t, PICK(t.routes)); toast(`Granted: ${t.n} (${RARITY[t.r]}).`, 'gold'); };
  $('#dvTime').onchange = (e) => { ENV.time = e.target.value; prefs.ovrTime = ENV.time === 'auto' ? null : ENV.time; savePrefs(); checkEnv(true); };
  $('#dvWeather').onchange = (e) => { ENV.weather = e.target.value; prefs.ovrWeather = ENV.weather === 'auto' ? null : ENV.weather; savePrefs(); checkEnv(true); };
  $('#dvSeason').onchange = (e) => { ENV.season = e.target.value; prefs.ovrSeason = ENV.season === 'auto' ? null : ENV.season; savePrefs(); checkEnv(true); }; // v2.5
  $('#dvFest').onchange = (e) => { ENV.fest = e.target.value; prefs.ovrFest = ENV.fest === 'auto' ? null : ENV.fest; savePrefs(); checkEnv(true); };
  $('#dvGHour').onclick = () => { gardenDevStep(1, $('#dvGW').value); toast('Garden: +1 hour (' + $('#dvGW').value + ').'); };
  $('#dvGStep').onclick = () => { gardenDevStep(8, $('#dvGW').value); toast('Garden: +1 period, 8 hours (' + $('#dvGW').value + ').'); };
  $('#dvGReady').onclick = () => { gardenDevReady(); toast('Every planted crop is ready.'); };
  $('#dvGive').onclick = () => { cropsList().forEach((c) => { S.inv.seeds[c.id] = (S.inv.seeds[c.id] || 0) + 5; }); pantryList().forEach((x) => { S.inv.pantry[x.id] = (S.inv.pantry[x.id] || 0) + 5; }); markDirty(); if (gardenCtl && gardenCtl.update) gardenCtl.update({ seeds: seedCounts() }); toast('+5 of every seed and pantry item.'); };
  $('#dvAge').onclick = () => { const b = new Date(S.dog.born + 'T00:00:00'); b.setDate(b.getDate() - 6); S.dog.born = localISO(b); markDirty(); birthdayCheck(); toast(`${NAME()} is now ${ageText(ageMonths())} old.`); };
  $('#dvPoop').onclick = () => { devPanel.hidden = true; if (cur.mode !== 'yard') go('yard'); setTimeout(() => doPotty('poop'), 150); };
  $('#dvPee').onclick = () => { devPanel.hidden = true; if (cur.mode !== 'yard') go('yard'); setTimeout(() => doPotty('pee'), 150); };
  $('#dvAccident').onclick = () => { devPanel.hidden = true; if (S.place !== 'house') { toast('Go inside first (Cozy House). Accidents only happen indoors.'); return; } const P = S.potty; P.lastOut = S.gameMin - 300; P.peeDue = S.gameMin - 90; S.messes.house = []; lastPottyMin = -1; toast(`${NAME()} has needed to go for ages and nobody took ${PR().him} out...`); markDirty(); };
  $('#dvPack').onclick = () => { if (S.bond.level < 3) addBond(BOND_TH[2] - S.bond.pts, { raw: true }); if (!owns('houses', 'Classic Wooden Doghouse')) S.inv.houses.push('Classic Wooden Doghouse'); if ((HOUSE_CAP[S.house] || 1) < 2) S.house = 'Classic Wooden Doghouse'; markDirty(); toast(`Bond 3 and a ${S.house}: ${slotsFree() > 0 ? 'room for another dog' : 'all dog spots are taken'}.`); if (cur.mode === 'yard') go('yard'); };
  $('#dvX').onclick = () => { devPanel.hidden = true; };
  /* v2.19 pre-launch (owner, 2 Nov): a Friends test switch on builds with the dev panel (GitHub Pages; itch.io strips it). Only while FR_LIVE is off; reloads so every Friends entry point appears. */
  const frT = $('#dvFrTest'); if (frT) frT.onclick = () => { prefs.frTest = !prefs.frTest; savePrefs(); try { saveNow(); } catch (e) { /* save later */ } location.reload(); };
  /* v2.20 pre-launch: the same for Missions v2 "Little Helps" (prefs.ms2Test, 24b_missions2.js ms2On), only while MS2_LIVE is off */
  if (typeof lvDevBind === 'function') lvDevBind(); // v2.22: the Town level buttons (51_levels.js), while ms2On()
  const a2B = $('#dvA2'); if (a2B) a2B.onclick = () => { devPanel.hidden = true; if (S && typeof a2Open === 'function') a2Open(a2Kind() || (a2Plat() === 'android' ? 'android' : 'ios'), false); }; // Home screen tip (59_a2hs.js): a preview, it changes nothing the tip remembers
  const qtF = $('#dvQtFast'); if (qtF) qtF.onclick = () => { prefs.qtFast = !prefs.qtFast; savePrefs(); qtF.textContent = 'Quiet time: 1 minute = 1 second: ' + (prefs.qtFast ? 'ON' : 'off'); }; // v2.35 (62_quiet.js): new runs only, for the playtest and the screenshots
  if (typeof dwDevAdd === 'function') dwDevAdd(); // v2.36: Draw: Gerald's crayon letter now (63_draw.js)
  const msT = $('#dvMs2Test'); if (msT) msT.onclick = () => { prefs.ms2Test = !prefs.ms2Test; savePrefs(); try { saveNow(); } catch (e) { /* save later */ } location.reload(); };
}

