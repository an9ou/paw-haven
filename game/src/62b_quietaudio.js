/* ======================= v2.35.2 QUIET TIME MUSIC ON A LOCKED SCREEN (V235.md 10b, tag qa, test hook window.__paw.qa) =======================
   Phones stop live Web Audio when the screen locks, and media playback goes on. So during a quiet-time run, and only then, the calm music plays
   as one finished piece through one <audio> element: PawAudio.quietLoop() (mods/pawaudio.js, which has the file's layout) renders what plays now
   into a 16 kHz mono WAV, the element plays its body round and round (a seek back by one body length at the same music, so no seam), and the
   live music and ambience step aside (PawAudio.hush; the sound effects stay live). Everything else in the game sounds as before.
   - Start: the tap that starts a run plays a short silence in the element (phones allow sound only from a tap), the music swaps in once it is
     rendered (about 2 s; the live music plays meanwhile), fading in over the live music as it fades out.
   - Pause is silence (the element pauses); Go on fades the music in again. Wake up, the end and leaving the screen stop it (a short fade where the
     browser lets a page set the volume) and the live music fades back in.
   - The end with the screen off: timers sleep, so the element's own timeupdate events watch the run's clock. When the time is up the element jumps
     to the tail that starts at the same music (within 2 bars it fades out, then the dog's yawn and the Bond pluck) and the game ends the run there
     and then, so the end card is waiting when the player comes back. No alarm, nothing loud.
   - Media Session: "Quiet time", the dog's name, play / pause = the run's pause, no next / previous.
   - The sound settings: Mute or a music (or master) volume of 0 means no element; the volumes are in the rendered mix. Where anything is missing
     or fails, the run is as before: the live music and the old note.
   Hooks: wraps qtStart, qtShow, qtHide and qtPauseToggle (62_quiet.js, one shared scope), so that file is unchanged. No save field. */
const QA = { el: null, url: '', map: null, job: 0, busy: false, ready: false, on: false, tail: -1, tailEnd: 0, sys: false, fail: '', fadeT: 0, volOk: null, ms: false, posAt: 0, was: null, testFail: false, bytes: 0, plays: 0, log: [] };
let QA_SILENT = '';
const qaLog = (s) => { QA.log.push(s); if (QA.log.length > 30) QA.log.shift(); };
function qaWavHead(dv, n, sr) {
  const s = (str, p) => { for (let i = 0; i < str.length; i++) dv.setUint8(p + i, str.charCodeAt(i)); };
  s('RIFF', 0); dv.setUint32(4, 36 + n * 2, true); s('WAVE', 8); s('fmt ', 12); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, sr, true); dv.setUint32(28, sr * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); s('data', 36); dv.setUint32(40, n * 2, true);
}
function qaSilentUrl() { // 0.3 s of silence: what the element plays from the tap until the music is ready
  if (QA_SILENT) return QA_SILENT;
  const n = 2400, b = new ArrayBuffer(44 + n * 2); qaWavHead(new DataView(b), n, 8000);
  QA_SILENT = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); return QA_SILENT;
}
// the browser can do it, and the player wants music (the sound and music settings)
function qaCan() {
  const A = PAU(), v = prefs.vol || {};
  if (!A || typeof A.quietLoop !== 'function' || typeof A.hush !== 'function' || typeof Audio !== 'function' || !(window.OfflineAudioContext || window.webkitOfflineAudioContext)) return false;
  if (!window.URL || typeof URL.createObjectURL !== 'function' || QA.fail) return false;
  return !prefs.mute && +v.master > 0 && +v.music > 0;
}
const qaRun = () => (qtHold() && S.qt.run) || null;
const qaWant = () => { const r = qaRun(); return !!r && !r.pz && QA.tail < 0 && qaCan(); };
function qaEl() {
  if (QA.el) return QA.el;
  const a = new Audio(); a.preload = 'auto'; a.setAttribute('playsinline', '');
  a.addEventListener('timeupdate', () => { try { qaTime(); } catch (e) { console.warn('qa time', e); } });
  a.addEventListener('ended', qaEnded); a.addEventListener('pause', qaPaused); a.addEventListener('error', qaErr);
  if (QA.volOk == null) { try { const t = new Audio(); t.volume = 0.5; QA.volOk = Math.abs(t.volume - 0.5) < 0.01; } catch (e) { QA.volOk = false; } } // iPhones keep the volume at 1: a hard stop there
  QA.el = a; return a;
}
// from a tap: the element may play from now on (phones), with a short silence until the music is ready
function qaArm() {
  if (!qaCan()) return;
  const a = qaEl();
  if (QA.ready) { if (qaWant() && a.paused) qaPlay(); return; }
  if (!a.paused && a.loop) return; // the silence is already going
  a.loop = true; a.src = qaSilentUrl();
  try { const p = a.play(); if (p && p.catch) p.catch((e) => qaLog('arm refused ' + (e && e.name))); } catch (e) { qaLog('arm ' + e); }
}
// the run is on screen: render the music (once per run) and swap it in
function qaStart() {
  if (!qaRun()) return;
  if (!qaCan()) { qaHint(false); return; }
  qaHint(true); qaArm();
  if (QA.ready || QA.busy) { qaSync(); return; }
  const job = ++QA.job, A = PAU(), v = prefs.vol;
  let voice = null; try { if (barkMode() !== 'off') voice = voiceOf(D()); } catch (e) { voice = null; }
  QA.busy = true;
  Promise.resolve().then(() => {
    if (QA.testFail) throw new Error('test: no loop');
    return A.quietLoop({ vols: { master: v.master / 100, music: v.music / 100, ambience: v.ambience / 100, sfx: v.sfx / 100 }, voice, yawnVol: 0.7 });
  }).then((r) => {
    if (job !== QA.job || !qaRun()) return null; // the run ended while it rendered
    QA.url = URL.createObjectURL(r.blob); QA.map = r.map; QA.bytes = r.bytes;
    const a = qaEl(); a.loop = false; a.src = QA.url;
    return new Promise((res, rej) => {
      const done = (ok) => { a.removeEventListener('loadedmetadata', y); a.removeEventListener('error', n); clearTimeout(tm); if (ok) res(); else rej(new Error('the loop did not load')); };
      const y = () => done(true), n = () => done(false), tm = setTimeout(n, 15000);
      a.addEventListener('loadedmetadata', y); a.addEventListener('error', n);
    }).then(() => { if (job !== QA.job) return; QA.busy = false; QA.ready = true; qaLog('ready ' + Math.round(r.bytes / 1024) + ' KB'); qaSync(); });
  }).catch((e) => {
    if (job !== QA.job) return;
    QA.busy = false; QA.fail = String((e && e.message) || e); qaLog('fail ' + QA.fail); qaFallback();
  });
}
// play from the soft intro (a start, a resume, a return after the system paused it)
function qaPlay() {
  const a = QA.el, m = QA.map; if (!a || !m) return;
  clearInterval(QA.fadeT); if (QA.volOk) a.volume = 1;
  try { a.currentTime = m.intro; } catch (e) { /* not seekable yet */ }
  QA.sys = false;
  const ok = () => { if (!qaWant()) { qaHalt(); return; } QA.on = true; QA.plays++; PAU().hush(true, 1.2); qaAudioType(true); qaSession(true); };
  let p; try { p = a.play(); } catch (e) { p = Promise.reject(e); }
  if (p && p.then) p.then(ok, (e) => { QA.on = false; qaLog('play refused ' + (e && e.name)); qaUnhush(); }); // a tap on the screen tries again; the live music meanwhile
  else ok();
}
// stop where we are: a short fade where the page may set the volume, else at once (on iPhones the button's own click covers it)
function qaHalt(then) {
  const a = QA.el; clearInterval(QA.fadeT);
  if (!a || a.paused) { QA.on = false; if (then) then(); return; }
  const end = () => { clearInterval(QA.fadeT); QA.on = false; a.pause(); if (QA.volOk) a.volume = 1; qaSession(); if (then) then(); };
  if (QA.volOk && !document.hidden) { let k = 0; QA.fadeT = setInterval(() => { k++; a.volume = Math.max(0, 1 - k / 12); if (k >= 12) end(); }, 30); } else end();
}
function qaSync() {
  if (!QA.el || QA.tail >= 0) return;
  if (!qaRun()) { qaStop(); return; }
  if (!QA.ready) return;
  if (qaWant()) { if (QA.el.paused) qaPlay(); } else if (!QA.el.paused) qaHalt();
  qaSession();
}
function qaUnhush(sec) { const A = PAU(); if (A && typeof A.isHushed === 'function' && A.isHushed()) A.hush(false, sec == null ? 0.8 : sec); }
// the run left the screen (Wake up, the end, another device): the tail of an end with the screen off plays out, anything else stops
function qaStop() {
  QA.job++; QA.busy = false;
  if (QA.tail >= 0 && QA.el && !QA.el.paused) return;
  if (document.hidden && QA.ready && QA.on && QA.el && !QA.el.paused) { qaToTail(QA.el.currentTime); return; } // a run that ended with the screen off (its own timer came first): the tail too
  if (QA.el && !QA.el.paused && QA.on) { qaUnhush(0.8); qaHalt(qaFree); } else qaFree();
}
function qaFree() {
  clearInterval(QA.fadeT);
  const a = QA.el;
  QA.on = false;
  if (a) { try { a.pause(); } catch (e) { /* gone */ } a.removeAttribute('src'); try { a.load(); } catch (e) { /* nothing to load */ } if (QA.volOk) a.volume = 1; }
  if (QA.url) { try { URL.revokeObjectURL(QA.url); } catch (e) { /* gone */ } }
  QA.url = ''; QA.map = null; QA.ready = false; QA.tail = -1; QA.sys = false;
  qaSession(false); qaAudioType(false); qaUnhush();
}
function qaFallback() { qaHint(false); qaFree(); }
// the element's clock: round again, the run's end, the end of a tail
function qaTime() {
  const a = QA.el, m = QA.map; if (!a || !m || a.paused) return;
  const pos = a.currentTime;
  if (QA.tail >= 0) { if (pos >= QA.tailEnd) { QA.on = false; a.pause(); qaTailDone(); } return; }
  const r = qaRun(); if (!r) return;
  if (!r.pz && qtLeft(r) <= 0) {
    if (document.hidden) qaToTail(pos); // the screen is off: the music fades out with the yawn, from the same spot
    try { qtStep(); } catch (e) { console.warn('qa end', e); } // the run ends now (visible: the usual end, whose qtHide stops the loop)
    return;
  }
  if (pos >= m.slack) { try { a.currentTime = pos - m.L; } catch (e) { /* the slack fades out instead */ } } // round again: the same music one body earlier
  else if (pos < m.intro) { try { a.currentTime = m.intro; } catch (e) { /* stays */ } } // never inside a tail by accident
  qaPos();
}
function qaToTail(pos) {
  const m = QA.map, p = ((((pos - m.body) % m.L) + m.L) % m.L), k = Math.min(m.K - 1, Math.floor(p / m.S + 1e-9)), t = m.tails[k];
  QA.tail = k; QA.tailEnd = t.end + 0.15; QA.jump = { from: pos, k, to: t.at + (p - t.b) }; qaLog('tail ' + k);
  try { QA.el.currentTime = QA.jump.to; } catch (e) { QA.tail = -1; QA.on = false; QA.el.pause(); }
}
function qaTailDone() { QA.tail = -1; qaLog('tail done'); if (qaRun()) qaSync(); else qaFree(); }
function qaEnded() { if (QA.tail >= 0) { qaTailDone(); return; } QA.on = false; qaLog('ended'); } // the slack ran out (no events under a lock): back from the intro when the screen is on
function qaPaused() { if (QA.ready && QA.on) { QA.sys = true; QA.on = false; qaLog('paused by the system'); qaSession(); } } // our own pauses set QA.on false first
function qaErr() { if (!QA.ready && !QA.busy) return; if (QA.el && QA.el.getAttribute('src') === QA.url && QA.url) { QA.fail = 'media error'; qaLog('media error'); if (QA.ready) qaFallback(); } }
// navigator.audioSession (Safari): 'playback' while the loop plays, so it is media playback; back to what it was afterwards
function qaAudioType(on) {
  const s = navigator.audioSession; if (!s) return;
  try { if (on) { if (QA.was == null) QA.was = s.type || 'auto'; if (s.type !== 'playback') s.type = 'playback'; } else if (QA.was != null) { s.type = QA.was; QA.was = null; } } catch (e) { /* not here (a frame) */ }
}
// the lock screen and the notification: "Quiet time", the dog's name; play and pause are the run's pause
const QA_NO = ['seekto', 'seekbackward', 'seekforward', 'previoustrack', 'nexttrack'];
function qaSession(on) {
  const ms = navigator.mediaSession; if (!ms) return;
  try {
    if (on === false) {
      if (!QA.ms) return; QA.ms = false; ms.metadata = null;
      ['play', 'pause'].concat(QA_NO).forEach((k) => { try { ms.setActionHandler(k, null); } catch (e) { /* not supported */ } });
      ms.playbackState = 'none'; try { if (ms.setPositionState) ms.setPositionState(); } catch (e) { /* not supported */ } return;
    }
    if (on && !QA.ms && typeof MediaMetadata === 'function') {
      QA.ms = true; ms.metadata = new MediaMetadata({ title: tt('qt.menu', 'Quiet time'), artist: NAME(), album: 'Doodle Doggo' });
      ms.setActionHandler('play', () => qaRemote(true)); ms.setActionHandler('pause', () => qaRemote(false));
      QA_NO.forEach((k) => { try { ms.setActionHandler(k, null); } catch (e) { /* not supported */ } });
    }
    if (QA.ms) { const r = qaRun(); ms.playbackState = r && !r.pz && QA.el && !QA.el.paused ? 'playing' : 'paused'; qaPos(true); }
  } catch (e) { /* no media session here */ }
}
// the lock screen shows the run, not the file: its length and the minutes done (every 5 s at most)
function qaPos(now) {
  const ms = navigator.mediaSession, r = qaRun(); if (!QA.ms || !ms || !ms.setPositionState || !r) return;
  if (!now && Date.now() - QA.posAt < 5000) return; QA.posAt = Date.now();
  try { const d = qtLenMs(r) / 1000; ms.setPositionState({ duration: d, playbackRate: 1, position: Math.min(d, Math.max(0, qtDoneMs(r) / 1000)) }); } catch (e) { /* not supported */ }
}
function qaRemote(play) { const r = qaRun(); if (!r) return; if (play ? !!r.pz : !r.pz) qtPauseToggle(); else qaSync(); }
// the note under the clock: one line where the music goes on with the screen locked, the old note where it does not
function qaHint(on) {
  const h = $('#qtLayer .qt-hint'); if (!h) return;
  const t = on ? tt('qt.hint_play', 'You can lock the screen. The music plays on.') : tt('qt.hint_lock', 'The music stops when the screen locks. The clock keeps going.');
  if (h.textContent !== t) h.textContent = t;
}

/* ---------------- the hooks into 62_quiet.js (wrapped: that file is unchanged) ---------------- */
if (typeof qtStart === 'function') { const qaStart0 = qtStart; qtStart = function () { const r = qaStart0.apply(this, arguments); if (r) { try { qaArm(); } catch (e) { console.warn('qa arm', e); } } return r; }; } // eslint-disable-line no-func-assign
if (typeof qtShow === 'function') { const qaShow0 = qtShow; qtShow = function () { const r = qaShow0.apply(this, arguments); try { qaStart(); } catch (e) { console.warn('qa start', e); } return r; }; } // eslint-disable-line no-func-assign
if (typeof qtHide === 'function') { const qaHide0 = qtHide; qtHide = function () { const r = qaHide0.apply(this, arguments); try { qaStop(); } catch (e) { console.warn('qa stop', e); } return r; }; } // eslint-disable-line no-func-assign
if (typeof qtPauseToggle === 'function') { const qaPz0 = qtPauseToggle; qtPauseToggle = function () { const r = qaPz0.apply(this, arguments); try { qaSync(); } catch (e) { console.warn('qa pause', e); } return r; }; } // eslint-disable-line no-func-assign
// a run shown without a tap (a reload): the first tap on its screen lets the music start
window.addEventListener('pointerdown', () => { try { if (qaRun() && qaCan() && QA.tail < 0 && (!QA.el || QA.el.paused)) qaArm(); } catch (e) { /* nothing to start */ } }, true);
document.addEventListener('visibilitychange', () => { try { if (!document.hidden && qaRun() && QA.ready && QA.tail < 0) qaSync(); } catch (e) { /* later */ } });
// a silence started by a tap whose run never came (the walk home was cut short), or an element left over: let it go
setInterval(() => {
  try { if (QA.el && !qaRun() && QA.tail < 0 && (QA.ready || !QA.el.paused) && !(QT.pend && Date.now() - QT.pend.t < 12000)) qaFree(); } catch (e) { /* later */ }
}, 1000);

/* ---- tests: window.__paw.qa ---- */
function qaExpose() {
  if (!window.__paw || window.__paw.qa) return;
  window.__paw.qa = {
    state: () => {
      const a = QA.el, A = PAU(), ms = navigator.mediaSession, md = ms && ms.metadata;
      return { can: qaCan(), el: !!a, src: !a || !a.getAttribute('src') ? '' : a.getAttribute('src') === QA_SILENT ? 'silent' : a.getAttribute('src') === QA.url ? 'loop' : 'other',
        paused: a ? a.paused : null, pos: a ? a.currentTime : null, loopAttr: a ? a.loop : null, ready: QA.ready, busy: QA.busy, on: QA.on, tail: QA.tail, sys: QA.sys, fail: QA.fail, volOk: QA.volOk,
        hushed: !!(A && A.isHushed && A.isHushed()), plays: QA.plays, jump: QA.jump || null, bytes: QA.bytes, map: QA.map, url: QA.url,
        ms: md ? { title: md.title, artist: md.artist, state: ms.playbackState } : { title: null, state: ms ? ms.playbackState : null }, log: QA.log.slice() };
    },
    fail: (v) => { QA.testFail = !!v; if (!v) QA.fail = ''; return QA.testFail; },
    time: () => qaTime(), seek: (s) => { if (QA.el) QA.el.currentTime = s; return QA.el ? QA.el.currentTime : null; },
    hint: () => { const h = $('#qtLayer .qt-hint'); return h ? h.textContent : null; }
  };
}
on('game:ready', () => setTimeout(qaExpose, 0));
setTimeout(qaExpose, 0); setInterval(qaExpose, 1000);
