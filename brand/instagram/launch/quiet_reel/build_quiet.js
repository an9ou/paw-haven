// "Don't wake the dog. Study for 25 minutes instead." The v2.35 "Quiet time" Reel (owner, 9 Dec 2026: "Render 1. With high score hook and content";
// the plan, hook scores, shot table and fact sources: docs/marketing/QUIET_REEL.md). English cut only, 1080 x 1920, 30 fps, about 26 s with the end card.
// The game footage is capture_quiet.js (the game's own living room at dusk, a real 25-minute quiet time on the frozen page clock); this script is the
// voice, the cards, every frame's checks, the sound and the encode (dec_kit.js build).
//
// THE BEATS (one card under Noodle with the line he hears; the game's own screen above him):
//   hook    the ring clock at 25:00 (it ticks on in real time), Noodle asleep; the card: a "shh" sticker, "Don't wake the dog." "Study for 25 minutes instead."
//   pick    the clock hidden; a card of the game's start sheet: its lead line (qt.lead), 15 min / 25 min / 50 min (qt.min, 25 pressed), "Start 25 min" (qt.start_n)
//   clock   the real ring clock running, the run time moving on 250x (evenly), then the game's Dim (qt.dim): the veil, grey digits, the run at 1x
//   dreams  a closer view: the game's own dream bubbles, one at a time (qtBubble: the moon ball, the sock, the rubber chicken), each dream's words in a pill
//   stop    the game's own end of the run: Noodle wakes (yawn, stretch, happy); a card of the game's done card (qt.done_title, qt.done) and a little Bond
//   jar     a card of the Dream Jar (PawArt.prop('qtjar', { lit: true }), its line "It glows softly after dark.")
//   ask     "What would your dog dream about?" with the red crayon arrow, an empty dream bubble with the Dream book's pencil question mark over Noodle
//   then the standard end card (brand/kids/endcard.js) for 2.5 s.
// THE SOUND: the voice (Kokoro af_bella 1.1x, ../friends_reel/vo_friends.py, VO_LINES vo_quiet.json; pauses in a line tightened to 0.15 s), the
// game's own quiet-time music (mods/pawaudio.js, the context the game sets while the run is on, recorded by the capture) 11 dB under it, the Bond pluck.
//
//   node build_quiet.js vo <kokoro dir> <vo dir>
//   ART_ROOT=<main> CAPS=<caps dir> NODE_PATH=$(npm root -g) node build_quiet.js build <workdir> <vo dir>
//      ONLY=stills (TS=a,b,...), CHECK=1 (every frame's checks), FRAMES=a-b (re-render those frames, same sound), LOOSE=1
const path = require('path'), fs = require('fs'), cp = require('child_process');
const kit = require('../dec_kit.js');
const C = require('./capture_quiet.js');
const MODE = process.argv[2];
const SPEED = 1.1, KEEP_PAUSE = 0.15, LINES = C.LINES, KEYS = C.KEYS;

// ---------------- vo: the seven lines (Kokoro af_bella 1.1x), then each pause inside a line cut to 0.15 s; the clock line's split (its two sentences) ----------------
if (MODE === 'vo') {
  const KOK = path.resolve(process.argv[3]), VO = path.resolve(process.argv[4]), RAW = path.join(VO, 'raw');
  fs.mkdirSync(RAW, { recursive: true });
  cp.execFileSync('python3', [path.join(__dirname, '..', 'friends_reel', 'vo_friends.py'), KOK, RAW, 'af_bella', String(SPEED)], { stdio: 'inherit', env: Object.assign({}, process.env, { VO_LINES: path.join(__dirname, 'vo_quiet.json') }) });
  const py = `import soundfile as sf, numpy as np, sys, json
KEEP=float(sys.argv[3]); TH=0.01; dur={}; split={}
for k in sys.argv[4:]:
    a,sr=sf.read(sys.argv[1]+'/'+k+'.wav'); w=int(0.01*sr); loud=np.array([(np.abs(a[i:i+w])>TH).any() for i in range(0,len(a),w)]); out=[]; i=0; n=len(loud); gaps=[]; at=0
    while i<n:
        j=i
        while j<n and loud[j]==loud[i]: j+=1
        seg=a[i*w:j*w]
        if not loud[i] and i>0 and j<n and (j-i)*w>KEEP*sr: m=int(KEEP*sr); h=m//2; seg=np.concatenate([seg[:h],seg[len(seg)-(m-h):]])
        if not loud[i] and i>0 and j<n: gaps.append((len(seg), at, at+len(seg)))
        out.append(seg); at+=len(seg); i=j
    b=np.concatenate(out); sf.write(sys.argv[2]+'/'+k+'.wav',b,sr); dur[k]=round(len(b)/sr,2)
    if k=='clock':
        # the pause between the two sentences: the gap nearest the end of "desk." (the longest after tightening; ties: the one nearest 55 %)
        g=sorted(gaps,key=lambda x:(-x[0],abs((x[1]+x[2])/2/len(b)-0.55)))[0]; split[k]=round(g[2]/sr,2)
print(json.dumps({'dur':dur,'split':split}))`;
  const r = JSON.parse(cp.execFileSync('python3', ['-c', py, RAW, VO, String(KEEP_PAUSE), ...KEYS], { encoding: 'utf8' }));
  fs.writeFileSync(path.join(VO, 'vo.json'), JSON.stringify({ dur: r.dur, split: r.split, text: LINES, speed: SPEED, pause: KEEP_PAUSE }, null, 1));
  console.log('vo', JSON.stringify(r), 'total', Object.values(r.dur).reduce((a, b) => a + b, 0).toFixed(2));
}

// ---------------- build: the facts, the cards, the checks, the sound, the encode ----------------
if (MODE === 'build') {
  const ROOT = path.join(__dirname, '..', '..', '..', '..'), OUT = __dirname;
  const ART_ROOT = process.env.ART_ROOT ? path.resolve(process.env.ART_ROOT) : ROOT;
  const WORK = path.resolve(process.argv[3] || 'quiet_work'), VO = path.resolve(process.argv[4] || path.join(WORK, 'vo'));
  const CAPS = path.resolve(process.env.CAPS || path.join(WORK, 'caps'));
  const VOJ = JSON.parse(fs.readFileSync(path.join(VO, 'vo.json'), 'utf8')), P = C.plan(VOJ.dur), B = P.B;
  const FACTS = JSON.parse(fs.readFileSync(path.join(CAPS, 'facts.json'), 'utf8')), FR = FACTS.frames;
  // ---- the facts, checked against main (the game's own words and numbers): the build stops if one changes ----
  const need = (ok, what) => { if (!ok) throw new Error('the game changed: ' + what); };
  const rd = (f) => fs.readFileSync(path.join(ART_ROOT, f), 'utf8');
  const EN = JSON.parse(rd('game/i18n/en.json')), QS = rd('game/src/62_quiet.js'), V235 = rd('V235.md'), DES = rd('docs/design/quiet-time.md'), CSSQ = rd('game/css/65_quiet.css'), ARTQ = rd('world/pawart_world_q.js');
  const en = (k, v) => need(EN[k] === v, 'en.json ' + k + ' is "' + EN[k] + '", not "' + v + '"');
  en('qt.menu', 'Quiet time'); en('qt.min', '{n} min'); en('qt.start_n', 'Start {n} min'); en('qt.where_in', 'Inside'); en('qt.dim', 'Dim the screen');
  en('qt.lead', '{name} naps beside you while you study or work. Music, a clock, and nothing else.');
  en('nw.v235.timer', 'Study or work while your dog naps beside you: 15, 25 or 50 minutes with soft music');
  en('nw.v235.clock', 'A big crayon clock you can read from across the desk, and a dim screen that keeps just the music');
  en('nw.v235.kind', 'Stop whenever you like: your dog wakes up happy, and every finished 5 minutes still counts');
  en('nw.v235.dreams', 'Your dog dreams while it sleeps: collect all 12 dreams in the Dream book');
  en('qt.dreams', 'Dream book'); en('qt.dr_moonball', 'the moon, but it is a ball'); en('qt.dr_sock', 'one sock (where is the other one?)'); en('qt.dr_chicken', 'the rubber chicken, giving a speech');
  en('qt.done_title', 'Quiet time done'); en('qt.done', '{name} wakes up, stretches, and is glad you are here. {n, plural, one {# minute} other {# minutes}} together.');
  en('qt.bond_full', "Today's quiet-time Bond is all given. The minutes and dreams still count.");
  en('qt.jar', 'The Dream book is full! {name} gets a Dream Jar for the house.');
  en('data.hm_decor.dream_jar.n', 'Dream Jar'); en('data.hm_decor.dream_jar.story', 'A glass jar full of crayon stars from twelve good dreams. It glows softly after dark.');
  need(QS.includes('const QT_LENS = [15, 25, 50], QT_STEP = 5, QT_BOND_DAY = 10, QT_NAP_MIN = 5, QT_DREAM_AT = [4, 12, 20, 30, 40], QT_NEW_DAY = 2, QT_PAUSE_MAX = 60, QT_BREAK = 5;'), '62_quiet.js: the lengths, the 5-minute step, the day\'s Bond cap, the dream marks, the 5-minute break');
  need(QS.includes("const QT_DREAMS = ['squirrel', 'bigbone', 'sock', 'moonball', 'puddle', 'cloudpup', 'ball', 'duck', 'chicken', 'stick', 'gold', 'biscuit'];"), '62_quiet.js: the 12 dreams');
  need(QS.includes("const QT = {") && !/addCoins|coinFly/.test(QS.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '')), '62_quiet.js gives no coins (no addCoins, no coinFly)');
  need(QS.includes('g.give = Math.max(0, Math.min(g.steps, QT_BOND_DAY - S.qt.b))'), 'the Bond gift: 1 a finished 5 minutes, inside the day\'s cap');
  need(QS.includes("const qtDoneMin = (r, now) => Math.min(r.len, Math.floor(qtDoneMs(r, now) / qtU(r) + 1e-9));") && QS.includes('steps: Math.floor(done / QT_STEP)'), 'every finished 5 minutes counts');
  need(/\| Phone More tray \|/.test(V235) && /\| Computer top bar \|/.test(V235) && /\| Care tray \(both\) \|/.test(V235) && /More, Quiet time, Start = \*\*3\*\*/.test(DES), 'where Quiet time is: the More tray, the top bar, the Care tray');
  need(/Never "Pomodoro"/.test(V235) && !/pomodoro/i.test(QS), 'the trademark rule (V235.md 0.5)');
  need(/\*\*No coins\.\*\*/.test(V235) && /it is not coins/.test(DES), 'no coins (V235.md 0.2, the design)');
  need(/#qtLayer\b/.test(CSSQ) && /\.qt-veil\{[^}]*rgba\(8,10,22,\.9\)/.test(CSSQ), '65_quiet.css: the running screen and the Dim veil');
  need(/PA\.QT=\{dreams:Object\.keys\(DREAM\)/.test(ARTQ) && /DREAM\.moonball=/.test(ARTQ) && /DREAM\.sock=/.test(ARTQ) && /name==='qtjar'/.test(ARTQ) && !/<text\b/.test(ARTQ), 'world/pawart_world_q.js: the ring, the bubble, the dreams, the jar, no words');
  need(/QT_ITEM = \{[^}]*chicken: 'Rubber Chicken'/.test(QS), 'the rubber chicken dream is the game\'s Rubber Chicken (its HONK! left out: qtNoWords)');
  // ---- the capture: the game on 9 Dec 2026, the phone layout, English, the living room at dusk, the run as the Reel needs ----
  need(FACTS.date === C.DATE && FACTS.jst === C.DATE && FACTS.layout === 'phone' && FACTS.lang === 'en', 'the capture is not the phone game on ' + C.DATE + ' in English');
  need(/^Cozy House living room, dusk, /.test(FACTS.place.house.scene), 'the room: ' + FACTS.place.house.scene);
  need(JSON.stringify(FACTS.qtLens) === '[15,25,50]' && FACTS.bondDay === 10 && FACTS.qtDreams.length === 12, 'the game\'s lengths, cap and dreams: ' + JSON.stringify([FACTS.qtLens, FACTS.bondDay, FACTS.qtDreams]));
  for (const id of C.DREAMS) need(FACTS.dreamNames[id] === EN['qt.dr_' + id], 'the game\'s words for ' + id);
  need(FACTS.end && FACTS.end.end && FACTS.end.end.why === 'done' && FACTS.end.end.done === 25 && FACTS.end.end.give === 5 && !FACTS.end.end.full && FACTS.end.end.nap && FACTS.end.end.dream === 'chicken' && !FACTS.end.leftRun,
    'the end of the run (25 minutes, 5 raw Bond, a nap, the last dream the rubber chicken): ' + JSON.stringify(FACTS.end && FACTS.end.end));
  need(FACTS.end.coins === FACTS.coins0, 'coins changed in the run: ' + FACTS.coins0 + ' -> ' + FACTS.end.coins);
  need(FACTS.end.bond1 > FACTS.bond0, 'no Bond at the end');
  const MUSIC = (FACTS.end.ctx || []).filter((c) => c.place === 'journal' || c.place === 'quiet');
  need(MUSIC.length > 0, 'the run\'s music context: ' + JSON.stringify(FACTS.end.ctx));
  const fN = (t) => Math.round(t * 30 + 1e-4);
  // the frames: the run's screen as the timeline says (the clock card on in the hook and clock beats, the dreams in the dreams beat)
  const ST = C.states(P, VOJ);
  for (let n = 0; n < FR.length; n++) { const f = FR[n], s = ST[n], q = f.qt;
    if (s.end) { need(!q && !f.run, 'frame ' + n + ': the run is still on in the ' + P.beatAt(n / 30 + 1e-4).k + ' beat'); continue; }
    need(q && q.held && f.sleeping && /^sleep$/.test(f.pose), 'frame ' + n + ': not the run with Noodle asleep (' + f.pose + ')');
    need(q.mode === s.mode, 'frame ' + n + ': the screen is ' + q.mode + ', not ' + s.mode);
    if (s.mode === 'clock' && !(s.dim > 0)) need(q.ring && q.digBox, 'frame ' + n + ': no ring clock');
    if (s.mode === 'dream' && s.bub) need(q.bub && q.bub.id === s.bub, 'frame ' + n + ': the bubble is ' + (q.bub && q.bub.id) + ', not ' + s.bub);
  }
  need(FR[0].qt.dig === '25:00', 'the first frame\'s clock reads ' + FR[0].qt.dig);
  const dimF = FR.findIndex((f) => f.qt && f.qt.dim);
  need(dimF > 0 && FR[dimF].qt.veil > 0, 'the Dim never shows');

  // ---- the words (all from the game's own words above, or the plan's lines) ----
  const W_ = {
    hook: { shh: 'shh', l1: "Don't wake the dog.", l2: 'Study for 25 minutes instead.' },
    pick: { line: 'Pick 15, 25 or 50 minutes.', lead: ['Noodle naps beside you', 'while you study or work.', 'Music, a clock, and nothing else.'], lens: [15, 25, 50].map((n) => EN['qt.min'].replace('{n}', n)), start: EN['qt.start_n'].replace('{n}', 25) },
    clock: { a: ['A big crayon clock you can read', 'from across the desk.'], b: ['Dim the screen and keep', 'just the music'] },
    dreams: { l1: 'And your dog dreams.', l2: '12 dreams to collect in the Dream book', names: C.DREAMS.map((id) => EN['qt.dr_' + id]) },
    stop: { l1: 'Stop whenever you like.', l2: 'Every finished 5 minutes still counts.', title: EN['qt.done_title'], done: ['Noodle wakes up, stretches,', 'and is glad you are here.', '25 minutes together.'], bond: 'a little Bond' },
    jar: { line: 'Collect all 12 for the Dream Jar.', story: 'It glows softly after dark.' },
    ask: { l1: 'What would your dog', l2: 'dream about?' },
  };
  need(W_.pick.lead.join(' ') === EN['qt.lead'].replace('{name}', 'Noodle'), 'the lead line, as the game writes it for Noodle');
  need(W_.stop.done.join(' ') === EN['qt.done'].replace('{name}', 'Noodle').replace(/\{n, plural[^}]*\}[^}]*\}\}/, '25 minutes'), 'the done line, as the game writes it for 25 minutes');
  need(EN['data.hm_decor.dream_jar.story'].endsWith(W_.jar.story), 'the jar\'s line');
  need(EN['nw.v235.kind'].includes('every finished 5 minutes still counts') && EN['nw.v235.dreams'].includes('12 dreams in the Dream book'), 'the beats\' claims');
  const allText = JSON.stringify(W_);
  // house words: no trademark word for the timer, no coins, no productivity claim (V235.md 0, the plan)
  if (/pomodoro|tomato|\bcoins?\b|productiv|study better|focus better|get more done/i.test(allText + JSON.stringify(LINES))) throw new Error('a word the plan rules out: ' + allText);

  // ---- the frame boxes (frame px) of the game's things on each frame: the ring clock's ink, the bubble's ink, the Zzz ----
  const QF = FR.map((f) => ({ ring: f.qt && f.qt.ring || null, bub: f.qt && f.qt.bub && f.qt.bub.op > 0.05 ? f.qt.bub.ink : null, zzz: f.zzz || null, box: f.box }));
  // the cards (frame px)
  const BC = [60, 1262, 850, 1440], TOPP = [60, 290, 850, 892], TOPS = [60, 290, 850, 792], PILLY = 318;
  const inner = (s) => s.trim().replace(/^<\?xml[^>]*>/, '').replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[^<]*<\/title>/g, '');
  const vbOf = (s) => /viewBox="([^"]+)"/.exec(s)[1];
  const JAR = fs.readFileSync(path.join(CAPS, 'items', 'jar.svg'), 'utf8'), BUBS = fs.readFileSync(path.join(CAPS, 'items', 'bubble.svg'), 'utf8');
  need(vbOf(JAR) === '0 0 100 140' && /pa-wb-glow/.test(JAR), 'the Dream Jar drawing (lit)'); need(vbOf(BUBS) === '0 0 200 180', 'the bubble drawing');
  // the Dream book's pencil question mark (62_quiet.js qtUnknownArt), the game's own drawing for a dream not dreamt yet
  const QM = /function qtUnknownArt\(\) \{ return `(<svg viewBox="0 0 48 48"[^`]*<\/svg>)`; \}/.exec(QS); need(QM, 'the Dream book\'s question mark (qtUnknownArt)');
  const defs = `<symbol id="jar" viewBox="0 0 100 140">${inner(JAR)}</symbol><symbol id="bub" viewBox="0 0 200 180">${inner(BUBS)}</symbol><symbol id="qm" viewBox="0 0 48 48">${inner(QM[1])}</symbol>`;
  const BIN = FACTS.qtIn;   // the bubble's clear box for its dream [x, y, w, h] (PawArt.QT_BUBBLE_IN)
  need(Array.isArray(BIN) && BIN.length === 4, 'PawArt.QT_BUBBLE_IN');
  const D0 = B.clock + C.dimAt(VOJ);   // the clock beat's dim
  const TIMES = { dim: D0, bub: C.BUB_AT.map((a) => B.dreams + a) };
  // text never touches text: bakery_reel/build_v2b.js inkApartCheck (every two lines on the overlay, 12 px of clear paper apart); the Zzz 28 px
  // clear of every card, the clock and the bubble, and apart from Noodle's drawn box
  const INK_JS = `
function inkApartCheck(root,gap){ const bad=[], n=(e,a)=>parseFloat(e.getAttribute(a)||0);
  const ts=[...root.querySelectorAll('#ov g[data-box]>text')].filter((e)=>{ let o=1; for(let p=e;p&&p.id!=='ov';p=p.parentNode) if(p.getAttribute&&p.getAttribute('opacity')!=null) o*=+p.getAttribute('opacity'); return o>0.05; }).map((e)=>{ const k=inkOf(e.textContent,n(e,'font-size'),e.getAttribute('font-family')), x=n(e,'x'), y=n(e,'y'); const M=e.getCTM(); const a=new DOMPoint(x-k.L,y-k.A).matrixTransform(M), b=new DOMPoint(x+k.R,y+k.D).matrixTransform(M); return {s:e.textContent,l:a.x,r:b.x,t:a.y,b:b.y}; });
  for(let i=0;i<ts.length;i++) for(let j=i+1;j<ts.length;j++){ const a=ts[i], c=ts[j], g2=Math.max(c.l-a.r, a.l-c.r, c.t-a.b, a.t-c.b); if(g2<gap) bad.push('"'+a.s+'" and "'+c.s+'" '+g2.toFixed(1)+' px'); }
  return bad; }
function zzzCheck(root){ const N=window.__curN, z=N&&QF[Math.min(N.n,QF.length-1)].zzz; if(!z) return '';
  const g=(a,b)=>Math.max(b[0]-a[2],a[0]-b[2],b[1]-a[3],a[1]-b[3]);
  if(g(z,N.box)<0) return 'the Zzz overlaps Noodle';
  for(const e of root.querySelectorAll('#ov [data-apart]')){ const k=e.getAttribute('data-apart'); if(k==='Noodle') continue; let o=1; for(let p=e;p&&p.id!=='ov';p=p.parentNode) if(p.getAttribute&&p.getAttribute('opacity')!=null) o*=+p.getAttribute('opacity'); if(o<=0.05) continue;
    const r=e.getBoundingClientRect(); if(!r.width) continue; const d=g(z,[r.left,r.top,r.right,r.bottom]); if(d<28) return 'the Zzz too close to '+k+' ('+Math.round(d)+' px)'; }
  return ''; }`;
  const pageJs = INK_JS + `
const QF=${JSON.stringify(QF)}, BC=${JSON.stringify(BC)}, TOPP=${JSON.stringify(TOPP)}, TOPS=${JSON.stringify(TOPS)}, PILLY=${PILLY}, WD=${JSON.stringify(W_)}, TIMES=${JSON.stringify(TIMES)}, BIN=${JSON.stringify(BIN)};
const YEL='#FFE3A1', PINKH='#F6B8CF', GREY='#8A7468';
const PT=(z)=>z*0.92+18;
// a soft pop (no overshoot, so nothing grows into its neighbour): it fades in over 0.12 s and grows from 0.85 to 1 over 0.25 s about (cx, cy)
function softPop(inner, cx, cy, u, op){ if(u<0) return ''; const k=0.85+0.15*sm(u/0.25); return '<g opacity="'+f2((op==null?1:op)*sm(u/0.12))+'"><g transform="translate('+f2(cx)+' '+f2(cy)+') scale('+k.toFixed(4)+') translate('+f2(-cx)+' '+f2(-cy)+')">'+inner+'</g></g>'; }
// a cream card: fades in and grows from 0.95 (u: seconds since it began; u >= 1: settled)
function card(r, op, u, tag, body, fill){ const [x0,y0,x1,y1]=r, cx=(x0+x1)/2, cy=(y0+y1)/2, s=0.95+0.05*sm(u/0.22);
  return '<g opacity="'+f2(op)+'" transform="translate('+f2(cx)+' '+f2(cy)+') scale('+s.toFixed(4)+') translate('+f2(-cx)+' '+f2(-cy)+')"><rect data-apart="'+tag+'" x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" rx="30" fill="'+(fill||CREAM)+'" stroke="'+PEN+'" stroke-width="7"/>'+body+'</g>'; }
// a rounded button with its words centred (the game's crayon buttons: cream, or yellow when pressed / the yes button)
function btn(cx, cy, w, h, s, size, on, k){ k=k==null?1:k; const x=cx-w/2, y=cy-h/2;
  return '<g transform="translate('+f2(cx)+' '+f2(cy)+') scale('+k.toFixed(4)+') translate('+f2(-cx)+' '+f2(-cy)+')"><g data-box><rect x="'+f2(x)+'" y="'+f2(y)+'" width="'+w+'" height="'+h+'" rx="26" fill="'+(on?YEL:CREAM)+'" stroke="'+PEN+'" stroke-width="'+(on?6:4.5)+'"/>'+centred([{s,size,fill:PEN}],cx,cy,F).svg+'</g></g>'; }
// a crayon heart (the Bond meter's)
function heart(cx, cy, r){ return '<path d="M'+f2(cx)+' '+f2(cy+r*0.9)+'C'+f2(cx-r*1.5)+' '+f2(cy-r*0.1)+' '+f2(cx-r*0.9)+' '+f2(cy-r*1.1)+' '+f2(cx)+' '+f2(cy-r*0.45)+'C'+f2(cx+r*0.9)+' '+f2(cy-r*1.1)+' '+f2(cx+r*1.5)+' '+f2(cy-r*0.1)+' '+f2(cx)+' '+f2(cy+r*0.9)+'Z" fill="#F28FA5" stroke="'+PEN+'" stroke-width="5" stroke-linejoin="round"/>'; }
// the bottom card's lines (centred in the card)
function lines2(a, b, za, zb, fa, fb){ return tbox(BC[0]+24, BC[1]+14, BC[2]-BC[0]-48, BC[3]-BC[1]-28, [{s:a,size:za,fill:fa||RED,pitch:PT(za)},{s:b,size:zb,fill:fb||PEN}]); }
function one(a, z, fill){ return tbox(BC[0]+24, BC[1]+14, BC[2]-BC[0]-48, BC[3]-BC[1]-28, [{s:a,size:z,fill:fill||RED}]); }
const fitAll=(L,max,w)=>Math.min.apply(null,L.map((s)=>fitS(s,max,w)));
window.overlay=function(t, b, lt, i, fade, N){
  window.__curN=N;
  const q=QF[Math.min(N.n,QF.length-1)], cop=fade*(i===0?1:sm((lt+0.06)/0.14)), u=i===0?1:lt+0.06;
  let m='';
  // the game's things on this frame, unseen boxes for the checks: the ring clock, the dream bubble
  if(q.ring) m+='<rect data-apart="clock" x="'+q.ring[0]+'" y="'+q.ring[1]+'" width="'+f2(q.ring[2]-q.ring[0])+'" height="'+f2(q.ring[3]-q.ring[1])+'" fill="none"/>';
  if(q.bub) m+='<rect data-apart="bubble" x="'+q.bub[0]+'" y="'+q.bub[1]+'" width="'+f2(q.bub[2]-q.bub[0])+'" height="'+f2(q.bub[3]-q.bub[1])+'" fill="none"/>';
  const W=BC[2]-BC[0]-48;
  if(b.k==='hook'){
    // a "shh" sticker at the card's left, the hook at its right (both on from the first frame)
    const cx=BC[0]+86, cy=(BC[1]+BC[3])/2, r=56;
    const shh='<g data-box><circle cx="'+cx+'" cy="'+f2(cy)+'" r="'+r+'" fill="'+YEL+'" stroke="'+PEN+'" stroke-width="5"/>'+centred([{s:WD.hook.shh,size:46,fill:RED}],cx,cy,F).svg+'</g>';
    const x0=BC[0]+158, w=BC[2]-24-x0, z1=fitS(WD.hook.l1,62,w), z2=fitS(WD.hook.l2,54,w);
    m+=card(BC,fade,1,'card',shh+tbox(x0, BC[1]+14, w, BC[3]-BC[1]-28, [{s:WD.hook.l1,size:z1,fill:RED,pitch:PT(z1)},{s:WD.hook.l2,size:z2}])); }
  else if(b.k==='pick'){
    m+=card(BC,cop,u,'card',one(WD.pick.line,fitS(WD.pick.line,62,W)));
    // the game's start sheet, drawn as a card with its own words: the lead, the three lengths (25 pressed), Start 25 min
    const tu=lt-0.1, top=TOPP, tw=top[2]-top[0]-60, lz=fitAll(WD.pick.lead,52,tw);
    let s=tbox(top[0]+30, top[1]+22, tw, 3*PT(lz)+10, WD.pick.lead.map((x,j)=>({s:x,size:lz,pitch:PT(lz)})));
    const yb=top[1]+22+3*PT(lz)+10+90;
    WD.pick.lens.forEach((x,j)=>{ const cx=(top[0]+top[2])/2+(j-1)*246, pu=tu-0.15-j*0.15, on=j===1&&lt>=1.0, press=j===1&&lt>=1.0&&lt<1.25?0.94:1;
      if(pu>=0) s+=softPop(btn(cx, yb, 214, 104, x, 52, on, press), cx, yb, pu, 1); });
    const ys=yb+150, su=lt-1.3, sp=lt>=1.95&&lt<2.15?0.95:1;
    if(su>=0) s+=softPop(btn((top[0]+top[2])/2, ys, 470, 112, WD.pick.start, 58, true, sp), (top[0]+top[2])/2, ys, su, 1);
    if(tu>=0) m+=card(top, fade*sm(tu/0.14), tu, 'sheet', s); }
  else if(b.k==='clock'){
    // the two sentences: the clock, then the Dim
    const dl=t-TIMES.dim;
    if(dl<0) { const z=fitAll(WD.clock.a,50,W); m+=card(BC,cop,u,'card',tbox(BC[0]+24, BC[1]+14, W, BC[3]-BC[1]-28, WD.clock.a.map((s)=>({s,size:z,pitch:PT(z)})))); }
    else { const z=fitAll(WD.clock.b,54,W), k=sm(dl/0.16); m+=card(BC,fade,1,'card','<g opacity="'+f2(k)+'">'+tbox(BC[0]+24, BC[1]+14, W, BC[3]-BC[1]-28, WD.clock.b.map((s,j)=>({s,size:z,pitch:PT(z),fill:j?PEN:RED})))+'</g>'); } }
  else if(b.k==='dreams'){
    m+=card(BC,cop,u,'card',lines2(WD.dreams.l1, WD.dreams.l2, fitS(WD.dreams.l1,58,W), fitS(WD.dreams.l2,50,W)));
    // the dream's own words (qt.dr_*) in a pill above the bubble, with each bubble
    let j=0; for(let k=0;k<TIMES.bub.length;k++) if(t>=TIMES.bub[k]-0.06) j=k;
    const pu=t-TIMES.bub[j]+0.06, s=WD.dreams.names[j], z=fitS(s,52,720);
    m+=softPop(pill(s, 475, PILLY, z, F, { fill: CREAM, padX: 30, color: PEN }).replace('<g data-box','<g data-box data-apart="dreamwords"'), 475, PILLY, pu, fade); }
  else if(b.k==='stop'){
    m+=card(BC,cop,u,'card',lines2(WD.stop.l1, WD.stop.l2, fitS(WD.stop.l1,58,W), fitS(WD.stop.l2,50,W)));
    // the game's done card, as a card: its title, its line for 25 minutes, the little Bond it gives (a heart, no coins)
    const tu=lt-0.25, top=TOPS, tw=top[2]-top[0]-60, tz=fitS(WD.stop.title,68,tw), dz=fitAll(WD.stop.done,52,tw);
    let s=tbox(top[0]+30, top[1]+22, tw, 86, [{s:WD.stop.title,size:tz,fill:RED}]);
    s+=tbox(top[0]+30, top[1]+118, tw, 3*PT(dz)+10, WD.stop.done.map((x)=>({s:x,size:dz,pitch:PT(dz)})));
    const hy=top[3]-70, hu=lt-1.0, hz=50, k=inkOf(WD.stop.bond,hz,F), hw=70+16+k.L+k.R, hx=(top[0]+top[2])/2-hw/2;
    if(hu>=0) s+=softPop(heart(hx+35, hy+2, 30)+tbox(hx+86, hy-34, k.L+k.R+4, 68, [{s:WD.stop.bond,size:hz,fill:PEN}]), (top[0]+top[2])/2, hy, hu, 1);
    if(tu>=0) m+=card(top, fade*sm(tu/0.14), tu, 'done', s); }
  else if(b.k==='jar'){
    m+=card(BC,cop,u,'card',one(WD.jar.line,fitS(WD.jar.line,60,W)));
    const top=TOPS, jh=360, jw=jh*100/140, cx=(top[0]+top[2])/2, jy=top[1]+30;
    let s='<use href="#jar" x="'+f2(cx-jw/2)+'" y="'+jy+'" width="'+f2(jw)+'" height="'+jh+'"/>';
    s+=tbox(top[0]+30, jy+jh+14, top[2]-top[0]-60, top[3]-(jy+jh+14)-18, [{s:WD.jar.story,size:fitS(WD.jar.story,56,top[2]-top[0]-80),fill:PEN}]);
    m+=card(top, cop, u, 'jar', s); }
  else if(b.k==='ask'){
    m+=linesCard(BC, cop, [{s:WD.ask.l1,size:fitS(WD.ask.l1,60,560),pitch:PT(60)},{s:WD.ask.l2,size:fitS(WD.ask.l2,60,560),fill:RED}], true, 'card');
    // an empty dream bubble over Noodle (the game's bubble, the Dream book's question mark in it): its trailing circles towards his head
    const bw=440, bh=bw*0.9, bx=N.box[0]+(N.box[2]-N.box[0])*0.22-bw*0.035, by=N.box[1]-34-bh, iu=lt-0.15;
    const ib=[bx+BIN[0]/200*bw, by+BIN[1]/180*bh, BIN[2]/200*bw, BIN[3]/180*bh], qs=Math.min(ib[2],ib[3]);
    if(iu>=0) m+=softPop('<g data-safe data-apart="askbubble"><use href="#bub" x="'+f2(bx)+'" y="'+f2(by)+'" width="'+bw+'" height="'+f2(bh)+'"/><use href="#qm" x="'+f2(ib[0]+(ib[2]-qs)/2)+'" y="'+f2(ib[1]+(ib[3]-qs)/2)+'" width="'+f2(qs)+'" height="'+f2(qs)+'"/></g>', bx+bw/2, by+bh/2, iu, fade); }
  return m; };
`;
  // kit.build defines window.frame after pageJs: wrap it once it exists, so every frame also checks text against text and the Zzz
  const wrap = "\nsetTimeout(()=>{ const _f=window.frame; window.frame=function(t,N){ const e=_f(t,N); if(e) return e; const bad=inkApartCheck(document.getElementById('st'),12); if(bad.length) return 'text touches text: '+bad.join('; '); return zzzCheck(document.getElementById('st')); }; },0);\n";
  // the cards on screen at a moment (frame px), for the kit's check that every card keeps 28 px from the room's props, the clock and the bubble
  const vis = (t0, t) => t >= t0;
  const blockAt = (tt, bk) => { const o = [BC];
    if (bk === 'pick' && vis(B.pick + 0.1, tt)) o.push(TOPP);
    if (bk === 'stop' && vis(B.stop + 0.25, tt)) o.push(TOPS);
    if (bk === 'jar') o.push(TOPS);
    return o; };
  // the game's clock and bubble as props of the frame (world units of that frame's camera): Noodle and every card 28 px clear of them
  const propsAt = (cam, n) => { const f = FR[Math.min(n, FR.length - 1)], q = QF[Math.min(n, QF.length - 1)], o = {};
    const w = (b) => [b[0] / f.S + f.x0, b[1] / f.S + f.y0, b[2] / f.S + f.x0, b[3] / f.S + f.y0];
    if (q.ring) o['ring clock'] = w(q.ring); if (q.bub) o['dream bubble'] = w(q.bub); return o; };
  const fr = (t) => fN(t);
  kit.build({ name: 'quiet', WORK, VO, CAPS, ROOT, ART_ROOT, VOJSON: LINES, P, CAMS: C.CAMS, KEEP: {}, propsAt,
    blockAt, floorY: 380, defs, pageJs: pageJs + wrap, allText,
    music: MUSIC[MUSIC.length - 1],
    stingers: (P) => [{ at: P.B.stop + 1.0, name: 'bond' }],
    ticks: (P) => [P.B.pick + 1.0, P.B.pick + 1.95, P.B.ask + 0.06],
    events: (P) => [[fr(D0), 'the Dim'], [fr(D0 + 0.16), 'the Dim, card words'], ...TIMES.bub.map((a, j) => [fr(a), 'bubble ' + (j + 1)]), [fr(P.B.stop + 0.25), 'done card'], [fr(P.B.stop + 1.0), 'Bond heart'],
      [fr(P.B.pick + 0.1), 'start sheet'], [fr(P.B.pick + 0.25), 'pill'], [fr(P.B.pick + 0.4), 'pill'], [fr(P.B.pick + 0.55), 'pill'], [fr(P.B.pick + 1.0), '25 pressed'], [fr(P.B.pick + 1.3), 'Start'], [fr(P.B.ask + 0.15), 'ask bubble']],
    mp4: path.join(OUT, 'doodle-doggo-quiet-time.mp4') });
}
