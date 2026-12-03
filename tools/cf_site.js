// Turns site/ (the doodledoggo.app introduction site) plus the brand kit into a small Cloudflare Worker.
//   node tools/cf_site.js            -> _cfsite/worker.js + its modules + _cfsite/parts.txt (one "name type" line per upload part) + _cfsite/sizes.json
//   node tools/cf_site.js --pseudo   also serves the test-only pseudo-locales /xx/ and /xx-cjk/ (game/test_site.js; never deployed)
//   bash tools/cf_pages_deploy.sh    builds this and deploys it to doodledoggo.app (needs the owner's go-ahead)
// Pages: / (index.html: the live playroom, the itch.io widget, eight dog cards, Dogs in Japan), /dogs (the profiles), /map (every place, site v3),
// /about (the story, site v3), /privacy, /reset (a notice: resets happen in the game), /f/<code> (v2.19: a friend invite, one shell per language), and since v2.14 the same pages in 11 more languages at /<lang>/ (ja, zh-hans, zh-hant, yue (v2.20, Cantonese), ko, es, pt-br, fr, de, th, id). Every page is made here by
// tools/site_i18n.js from site/tpl/ and site/i18n/ (English is also committed as site/*.html; a warning shows when that copy is out of date).
// No content negotiation: each URL is one language, so no Vary header; the language menu and a first-visit script (English pages only) pick the language.
// Fonts for the other scripts (site/fonts/i18n/<lang>.woff2 + .css, the FONTS lane) and the place pictures of /map (site/img/map/, the SHOTS lane).
// The normal build (bash tools/cf_pages_deploy.sh, v2.14) is INLINE: SITE_FONTS=inline SITE_IMG=inline, the main Worker serves both at /fonts/i18n/*
// and /img/map/* (the account's Worker limit is the paid 10 MB). Since 16 Nov 2026 the token can create Worker routes, and the main Worker is at 9.57 MB
// gzipped, so the split below is ready to deploy: docs/design/site-split.md (SITE_SPLIT=1 bash tools/cf_pages_deploy.sh; _cfsite/routes.txt). This script
// run by hand still defaults to the split mode, which stays: without those variables the fonts go to a second Worker, doodle-doggo-fonts
// (_cfsite_fonts/, route doodledoggo.app/fonts/i18n/*, which runs before the Custom Domain) and the pictures to a third, doodle-doggo-img
// (_cfsite_img/, route doodledoggo.app/img/map/*), so they don't count against this Worker's size. Empty folder: no side Worker at all.
// Both come from one table (SIDE below); sizes.json records fonts/fontMode and img/imgMode.
// The game itself is played on itch.io (https://an9ou.itch.io/doodle-doggo); this site only introduces it.
// v2.14 PERF (PERF.md): the game copy at /play/ (dist/itch: index.html, lang/<code>.<hash>.js, lang/keys.<hash>.js, photo_fonts.<hash>.js, the brand
// files, fonts/i18n/) is served by the main Worker (SITE_PLAY=inline, the default, like the fonts and the map pictures), or with SITE_PLAY=split by a
// fourth Worker, doodle-doggo-play (_cfsite_play/, route doodledoggo.app/play/*), its fonts then riding in the fonts Worker on a second route,
// doodledoggo.app/play/fonts/i18n/*. Caching: /play/ HTML max-age=300 with stale-while-revalidate, the hashed files and the versioned fonts (?v=)
// a year, immutable, the brand files a day (main or side Worker). /play (no slash) redirects to /play/: the game's files are relative.
// Why a Worker and not Pages: Pages and Workers-assets uploads authenticate with a short-lived upload JWT, which the cloud
// session's proxy replaces with the account API token, so those uploads fail there. A Worker script upload needs only the
// API token. www.doodledoggo.app answers with a 301 to the apex, keeping the path.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const I18N = require('./site_i18n');
const root = path.join(__dirname, '..'), site = path.join(root, 'site'), brand = path.join(root, 'brand'), out = path.join(root, '_cfsite');
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', webmanifest: 'application/manifest+json', txt: 'text/plain; charset=utf-8', js: 'text/javascript; charset=utf-8' };
const TEXT = new Set(['html', 'css', 'svg', 'webmanifest', 'txt', 'js']);
const PSEUDO = process.argv.includes('--pseudo') || !!process.env.SITE_PSEUDO;
// SITE_EN_ONLY=1: English only (no language menu, hreflang or other-language pages), e.g. to put the site live before the translations are final
const EN_ONLY = !!process.env.SITE_EN_ONLY;
// v2.20 YUE_LIVE (game/i18n/msg.js): while it is off, I18N.LANGS has no yue, so no /yue/ pages or routes, and the yue font supplement stays out too
const LIVE_LANGS = EN_ONLY ? I18N.LANGS.filter((l) => l.code === 'en') : I18N.LANGS;
const ALL = I18N.LANGS.concat(I18N.PSEUDO), DIRS = new Set(ALL.map((l) => l.dir).filter(Boolean));
// owner (site v3.2): the game plays on the home page, in an iframe of /play/. It is the itch.io build (node tools/itch.js: the dev button and
// panel stripped) of the released game, so build it from main, not from a branch with unreleased work. SITE_GAME=<folder> picks another build.
const GAME = process.env.SITE_GAME || path.join(root, 'dist', 'itch');
if (!fs.existsSync(path.join(GAME, 'index.html'))) { console.error(`no game build in ${GAME}: run node tools/itch.js on main first (or set SITE_GAME)`); process.exit(1); }
const gameFiles = []; // [url, path] of the game copy; its fonts/i18n/ go to the fonts Worker
const walkGame = (dir, base) => fs.readdirSync(dir).forEach((f) => {
  const p = path.join(dir, f);
  if (fs.statSync(p).isDirectory()) return walkGame(p, base + f + '/');
  if (TYPES[f.split('.').pop()]) gameFiles.push(['/play/' + base + f, p]);
});
walkGame(GAME, '');
// the game copy's own font subsets (about 1.36 MB gzipped, only the player's language is loaded): in the fonts Worker when it is split, else in the main
// Worker (Game Manager, 22 Oct 2026: about 8.2 MB gzipped of the 10 MB limit, test budget 9 MB). SITE_PLAY_FONTS=0 leaves them out (/play/ then uses
// the system CJK and Thai fonts, as before v2.14 PERF).
const GAME_FONTS = process.env.SITE_PLAY_FONTS === '0' ? [] : gameFiles.filter(([u]) => u.startsWith('/play/fonts/i18n/') && u.endsWith('.woff2'));
const HASHED = /^\/play\/(lang\/[\w-]+|photo_fonts|world_[a-z])\.[0-9a-f]{8}\.js$|^\/play\/fonts\/i18n\//; // hashed names (v2.15: the lazy art chunks world_<f|g> too), and fonts the game always asks for with ?v=<hash>
// the side Workers: a folder of site/ served by its own Worker on a route of the zone (a route runs before the Custom Domain), so its files don't count
// against the main Worker. mode: 'none' (no files: no Worker), 'split' (this script's own default; the deploy script sets inline) or 'inline' (env[name] === 'inline': served by the main Worker)
const SIDE = [
  { key: 'fonts', mode: 'fontMode', env: 'SITE_FONTS', url: '/fonts/i18n/', dir: path.join(site, 'fonts', 'i18n'), out: path.join(root, '_cfsite_fonts'), script: 'doodle-doggo-fonts',
    keep: (f) => (/\.(woff2|css)$/.test(f) || /-OFL\.txt$/.test(f)) && (I18N.YUE || !/^yue\./.test(f)), real: (f) => f.endsWith('.woff2'), cors: true,
    what: 'The per-language fonts: the Worker doodle-doggo-fonts on the routes doodledoggo.app/fonts/i18n/* and doodledoggo.app/play/fonts/i18n/* (the game copy).', more: GAME_FONTS },
  { key: 'img', mode: 'imgMode', env: 'SITE_IMG', url: '/img/map/', dir: path.join(site, 'img', 'map'), out: path.join(root, '_cfsite_img'), script: 'doodle-doggo-img',
    keep: (f) => /\.(webp|png|jpg|svg)$/.test(f), real: () => true, cors: false,
    what: 'The place pictures of /map: the Worker doodle-doggo-img on the route doodledoggo.app/img/map/*.' },
  { key: 'play', mode: 'playMode', env: 'SITE_PLAY', url: '/play/', dir: GAME, out: path.join(root, '_cfsite_play'), script: 'doodle-doggo-play', play: true, dflt: 'inline',
    keep: () => false, real: () => true, more: gameFiles.filter(([u]) => !u.startsWith('/play/fonts/')),
    what: 'The game copy (/play/, the itch.io build): the Worker doodle-doggo-play on the route doodledoggo.app/play/*.' }
];
SIDE.forEach((x) => {
  x.files = fs.existsSync(x.dir) ? fs.readdirSync(x.dir).filter(x.keep).sort() : [];
  x.list = x.files.map((f) => [x.url + f, path.join(x.dir, f)]).concat(x.more || []); // [url, source path]
  const want = process.env[x.env] || x.dflt || 'split'; // the game copy defaults to inline (the token cannot create routes); SITE_PLAY=split for its own Worker
  x.mod = !x.list.some(([u]) => x.real(u)) || (EN_ONLY && x.key === 'fonts') ? 'none' : (want === 'inline' ? 'inline' : 'split'); // English only: no other-script fonts
});
// site-split (17 Nov 2026): the game copy split off while the fonts stay inline (SITE_PLAY=split, SITE_FONTS=inline): the route doodledoggo.app/play/*
// would send /play/fonts/i18n/* to doodle-doggo-play, so its font subsets ride there instead of in the main Worker (which /play/* never reaches)
{ const [F, , P] = SIDE;
  if (P.mod === 'split' && F.mod !== 'split' && GAME_FONTS.length) { const g = new Set(GAME_FONTS.map(([u]) => u)); F.list = F.list.filter(([u]) => !g.has(u)); P.list = P.list.concat(GAME_FONTS); } }
// the routes each split side Worker needs (one table for tools/cf_pages_deploy.sh: the build-only report, the upload, the rollback); a route runs before
// the Custom Domain, and of two routes the more specific wins (/play/fonts/i18n/* over /play/*)
const ZONE = 'doodledoggo.app';
SIDE.forEach((x) => { x.routes = x.mod !== 'split' ? [] : x.key === 'fonts' ? [ZONE + '/fonts/i18n/*'].concat(x.list.some(([u]) => u.startsWith('/play/fonts/i18n/')) ? [ZONE + '/play/fonts/i18n/*'] : []) : [ZONE + x.url + '*']; });
// url path -> source file (or generated text)
const files = {}, gen = {};
const walk = (dir, base) => fs.readdirSync(dir).forEach((f) => {
  const p = path.join(dir, f);
  if (fs.statSync(p).isDirectory()) {
    if (!base && (DIRS.has(f) || f === 'tpl' || f === 'i18n')) return; // the language folders are made below; templates and string tables are not served
    if (SIDE.some((x) => x.url === '/' + base + f + '/')) return; // the side Workers' folders: see SIDE
    return walk(p, base + f + '/');
  }
  if (TYPES[f.split('.').pop()]) files['/' + base + f] = p;
});
walk(site, '');
// v2.14 budget: the playroom scene is gone from the site (the home page plays the game in an iframe), so no dog needs scene poses (walk, jump, sit,
// happy, sniff, sleep) except the ones a template names (the Guide's step pictures). Everything else stays out of the Worker (tools/site_art.js still
// makes them). Their cards, profiles and puppies (still, pup) are all served.
const SCENE_KEYS = new Set(); fs.readdirSync(path.join(site, 'tpl')).forEach((f) => { for (const m of fs.readFileSync(path.join(site, 'tpl', f), 'utf8').matchAll(/\/img\/art\/dogs\/(\w+)-(?:walk|jump|sit|happy|sniff|sleep)\.svg/g)) SCENE_KEYS.add(m[1]); });
const UNUSED = Object.keys(files).filter((u) => { const m = u.match(/^\/img\/art\/dogs\/(\w+)-(walk|jump|sit|happy|sniff|sleep)\.svg$/); return m && !SCENE_KEYS.has(m[1]); });
UNUSED.forEach((u) => { delete files[u]; });
['favicon.svg', 'icon-32.png', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-512-maskable.png', 'site.webmanifest', 'logo-1200x630.png', 'doodle-doggo-logo.svg', 'doodle-doggo-icon.svg']
  .forEach((f) => { files['/' + f] = path.join(brand, f); });
// Home screen tip (game/src/59_a2hs.js, owner 16 Nov 2026): a home screen icon made from one of the site's own pages opens the game, not the
// introduction site. The brand manifest is relative (start_url "./": right for the game copy at /play/site.webmanifest and for itch.io), so the
// site root gets its own copy that names the game: the same start_url, scope and icons as /play/'s, so both are one and the same web app.
const ROOT_MANIFEST = JSON.stringify(Object.assign(JSON.parse(fs.readFileSync(path.join(brand, 'site.webmanifest'), 'utf8')), { start_url: '/play/', scope: '/play/' }), null, 2) + '\n';
delete files['/site.webmanifest'];
// every page of every language, from the templates
const built = I18N.build({ pseudo: PSEUDO && !EN_ONLY, legacy: EN_ONLY });
for (const [rel, html] of Object.entries(built.pages)) {
  if (!rel.includes('/')) { const p = path.join(site, rel); if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== html) console.warn(`warning: site/${rel} is out of date with site/tpl + site/i18n (run node tools/site_i18n.js); serving the generated page`); }
  delete files['/' + rel]; gen['/' + rel] = html;
}
// cache busting: a browser that kept last version's /style.css or /js/site.js for a day showed the new pages unstyled (owner's iPhone, site v3),
// so the pages ask for /style.css?v=<hash> and /js/site.js?v=<hash>; the Worker serves by path, the query only changes the cache key
const VER = (f) => crypto.createHash('sha1').update(fs.readFileSync(path.join(site, f))).digest('hex').slice(0, 8);
const CSSV = VER('style.css'), JSV = VER(path.join('js', 'site.js'));
for (const u of Object.keys(gen)) gen[u] = gen[u].replace(/href="\/style\.css"/g, `href="/style.css?v=${CSSV}"`).replace(/src="\/js\/site\.js"/g, `src="/js/site.js?v=${JSV}"`);
// v2.19: invite shells (one per language). The Worker fills the code. Same cache-busting query as the other pages.
const INVITE = I18N.inviteShells({ pseudo: PSEUDO && !EN_ONLY, legacy: EN_ONLY });
for (const k of Object.keys(INVITE)) INVITE[k] = INVITE[k].replace(/href="\/style\.css"/g, `href="/style.css?v=${CSSV}"`).replace(/src="\/js\/site\.js"/g, `src="/js/site.js?v=${JSV}"`);
// v2.19: ?friend= stays on the game's URL the way ?lang= does, and only when it is a real friend code
// (the Worker alphabet: no 0, O, 1, I or L). Anything else is removed, so a query can never be written into the page.
const FRIEND_FN = `
const FR_CODE = new RegExp('^DOG-[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{5}$');
function friendSearch(search) {
  const q = new URLSearchParams(search.charAt(0) === '?' ? search.slice(1) : search);
  if (!q.has('friend')) return null;
  const raws = q.getAll('friend');
  const code = String(raws[0] == null ? '' : raws[0]).trim().toUpperCase();
  const good = FR_CODE.test(code);
  if (good && raws.length === 1 && raws[0] === code) return null;
  const out = new URLSearchParams();
  q.forEach(function (v, k) { if (k !== 'friend') out.append(k, v); });
  if (good) out.append('friend', code);
  const s = out.toString();
  return s ? '?' + s : '';
}
function friendRedirect(url) {
  if (url.pathname !== '/play' && url.pathname !== '/play/' && url.pathname !== '/play/index.html') return null;
  const next = friendSearch(url.search);
  if (next == null) return null;
  return url.protocol + '//' + url.host + '/play/' + next; // keep http in the local test Worker; production is already https
}
`;
const INVITE_FN = `
function inviteHit(p) {
  let lpre = '', rest = p;
  const m = new RegExp('^(/[a-z-]+)(/.*)?$').exec(p);
  if (m && Object.prototype.hasOwnProperty.call(LANG_OF, m[1])) { lpre = m[1]; rest = m[2] || '/'; }
  const f = new RegExp('^/f(?:/([^/]+))?$', 'i').exec(rest);
  if (!f) return null;
  let raw = '';
  if (f[1] != null) { try { raw = decodeURIComponent(f[1]); } catch (e) { raw = ''; } }
  let code = String(raw).trim().toUpperCase();
  if (!FR_CODE.test(code)) code = '';
  return { lpre: lpre, code: code };
}
function renderInvite(shell, code) {
  let html = shell.split('/f/@@SEG@@').join(code ? '/f/' + code : '/f');
  html = html.split('@@PLAY@@').join(code ? '/play/?friend=' + code : '/play/');
  if (code) html = html.split('@@IFCODE@@').join('').split('@@ENDIF@@').join('').split('@@CODE@@').join(code);
  else html = html.replace(new RegExp('@@IFCODE@@[\\\\s\\\\S]*?@@ENDIF@@', 'g'), '');
  return html;
}
`;
const PRETTY = {}, LANG_OF = { '': 'en' };
for (const L of LIVE_LANGS.concat(PSEUDO && !EN_ONLY ? I18N.PSEUDO : [])) {
  const pre = L.dir ? '/' + L.dir : '';
  LANG_OF[pre] = I18N.htmlTag(L); // content-language (yue: yue-Hant-HK); the keys are the URL folders
  I18N.PAGES.forEach((pg) => { PRETTY[pg.path === '/' ? pre || '/' : pre + pg.path] = pre + '/' + pg.id + '.html'; });
}
// the game copy (/play/): its own Worker unless SITE_PLAY=inline (SIDE above)
PRETTY['/play/'] = '/play/index.html';
// the friendly 404 in each language
const NOTFOUND = {};
for (const L of LIVE_LANGS.concat(PSEUDO && !EN_ONLY ? I18N.PSEUDO : [])) {
  // the language's font subset too (same ?v= cache key as the pages), and a <title>
  const fcss = path.join(site, 'fonts', 'i18n', (L.pseudo === 'cjk' ? 'ja' : L.code) + '.css'), fbody = L.code !== 'en' && fs.existsSync(fcss) ? fs.readFileSync(fcss) : null;
  const flink = fbody && /@font-face/.test(fbody) ? `<link rel="stylesheet" href="/fonts/i18n/${path.basename(fcss)}?v=${crypto.createHash('sha1').update(fbody).digest('hex').slice(0, 8)}">` : '';
  NOTFOUND[L.dir ? '/' + L.dir : ''] = `<!doctype html><html lang="${I18N.htmlTag(L)}"${L.code === 'en' ? '' : ` class="i18n s-${L.script}"`}><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${I18N.fmt(L.code, 'notfound.title').replace(/<[^>]*>/g, '')} · Doodle Doggo</title><link rel="stylesheet" href="/style.css">${flink}<main class="page"><div class="sheet center"><h1>${I18N.fmt(L.code, 'notfound.title')}</h1><p><a class="play" href="${I18N.urlFor(L, '/')}">${I18N.fmt(L.code, 'notfound.home')}</a></p></div></main>`;
}
// the side Workers' files, when they stay in the main Worker
SIDE.filter((x) => x.mod === 'inline').forEach((x) => x.list.forEach(([u, f]) => { files[u] = f; }));

// connect-src: the cloud save API at https://api.doodledoggo.app (18 Nov 2026), plus its old workers.dev address for the transition (remove it once
// no released copy of the game or the site calls it any more: docs/CLOUDFLARE_LOGIN.md "api.doodledoggo.app")
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; frame-src 'self'; connect-src https://api.doodledoggo.app https://pawhaven-api.ansonyuen0108.workers.dev; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
// the game (/play/) has its own: Google Fonts, data:/blob: pictures (photos, postcards), the cloud save API, and only the site may frame it
const GAME_CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob:; font-src 'self' data: https://fonts.gstatic.com; media-src 'self' data: blob:; connect-src 'self' https://api.doodledoggo.app https://pawhaven-api.ansonyuen0108.workers.dev; frame-ancestors 'self'; base-uri 'none'; form-action 'self'";
// HTTPS only, for a year, on every response of the site Workers. Every doodledoggo.app host is https (api, test, www, the merch test API), and
// .app is an HTTPS-only top-level domain in the browsers anyway, so includeSubDomains changes nothing that works today. No preload request.
const HSTS = 'max-age=31536000; includeSubDomains';
const HEAD = (name) =>`// Generated by tools/cf_site.js from site/ and brand/. Do not edit: run node tools/cf_site.js (or bash tools/cf_pages_deploy.sh). ${name}`;
function emit(dir, entries, workerSrc) { // entries: [url, source path or {text}] -> modules + parts.txt; returns the gzipped size
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const parts = [], imports = [], table = []; let gz = 0;
  entries.sort((a, b) => (a[0] < b[0] ? -1 : 1)).forEach(([u, src], i) => {
    const ext = u.split('.').pop(), mod = u.slice(1).replace(/\//g, '__'); // flat module names
    if (typeof src === 'string') fs.copyFileSync(src, path.join(dir, mod)); else fs.writeFileSync(path.join(dir, mod), src.text);
    parts.push(`${mod} ${TEXT.has(ext) ? 'text/plain' : 'application/octet-stream'}`); // text/plain = Text module, octet-stream = Data module
    imports.push(`import f${i} from './${mod}';`);
    table.push(`  '${u}': [f${i}, '${TYPES[ext]}'],`);
    if (!/^\/xx(-cjk)?\//.test(u)) gz += zlib.gzipSync(fs.readFileSync(path.join(dir, mod))).length; // the pseudo-locales are test-only: not in the budget
  });
  const worker = workerSrc(imports.join('\n'), table.join('\n'));
  fs.writeFileSync(path.join(dir, 'worker.js'), worker); fs.writeFileSync(path.join(dir, 'parts.txt'), parts.join('\n') + '\n');
  return gz + zlib.gzipSync(worker).length;
}
const entries = Object.keys(files).map((u) => [u, files[u]]).concat(Object.keys(gen).map((u) => [u, { text: gen[u] }])).concat([['/site.webmanifest', { text: ROOT_MANIFEST }]]);
const mainGz = emit(out, entries, (imports, table) => `${HEAD('The site.')}
${imports}
const FILES = {
${table}
};
const PRETTY = ${JSON.stringify(PRETTY)};
const LANG_OF = ${JSON.stringify(LANG_OF)};
const NOTFOUND = ${JSON.stringify(NOTFOUND)};
const INVITE = ${JSON.stringify(INVITE)};
${FRIEND_FN}
${INVITE_FN}
const APEX = 'doodledoggo.app';
const CSP = ${JSON.stringify(CSP)}, GAME_CSP = ${JSON.stringify(GAME_CSP)};
const HSTS = ${JSON.stringify(HSTS)};
const HASHED = ${HASHED};
export default {
  async fetch(req) {
    const url = new URL(req.url);
    if (url.hostname === 'www.' + APEX) return Response.redirect('https://' + APEX + url.pathname + url.search, 301);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
    const frTo = friendRedirect(url); // v2.19: ?friend= stays on the game URL, like ?lang=, only when it is a real code
    if (frTo) return Response.redirect(frTo, 301);
    if (url.pathname === '/play') return Response.redirect('https://' + url.host + '/play/' + url.search, 301); // the game's relative files need the slash
    let p = url.pathname.length > 1 ? url.pathname.replace(/\\/+$/, '') : '/';
    if (url.pathname === '/play/') p = '/play/';
    const anyPre = (p.match(/^\\/[A-Za-z-]+(?=\\/|$)/) || [''])[0]; // /zh-Hant/..., /pt-BR (the BCP 47 spelling) -> the lowercase folder
    if (anyPre && anyPre !== anyPre.toLowerCase() && anyPre.toLowerCase() in LANG_OF) {
      const rest = url.pathname.slice(anyPre.length);
      return Response.redirect('https://' + url.host + anyPre.toLowerCase() + (rest || '/') + url.search, 301);
    }
    const pre = (p.match(/^\\/[a-z-]+(?=\\/|$)/) || [''])[0], lpre = pre in LANG_OF ? pre : '';
    if (lpre && p === lpre && url.pathname === p) return Response.redirect('https://' + url.host + p + '/' + url.search, 301); // /ja -> /ja/
    if (p.endsWith('.html') && FILES[p]) return Response.redirect('https://' + url.host + (p.endsWith('/index.html') ? p.slice(0, -10) : p.slice(0, -5)) + url.search, 301);
    const inv = inviteHit(p); // v2.19: /f/<code> and /<lang>/f/<code>, drawn from the language shells (no API)
    if (inv && INVITE[inv.lpre]) {
      const headers = { 'strict-transport-security': HSTS, 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'content-security-policy': CSP, 'content-type': 'text/html; charset=utf-8', 'content-language': LANG_OF[inv.lpre] || 'en', 'cache-control': 'public, max-age=300', 'x-robots-tag': 'noindex' };
      return new Response(req.method === 'HEAD' ? null : renderInvite(INVITE[inv.lpre], inv.code), { headers });
    }
    const hit = FILES[PRETTY[p] || p];
    const headers = { 'strict-transport-security': HSTS, 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'content-security-policy': p === '/play' || p.startsWith('/play/') ? GAME_CSP : CSP };
    if (!hit) return new Response(FILES['/index.html'] ? NOTFOUND[lpre] : 'Not found',
      { status: 404, headers: Object.assign(headers, { 'content-type': 'text/html; charset=utf-8', 'content-language': LANG_OF[lpre] }) });
    const html = hit[1].startsWith('text/html');
    Object.assign(headers, { 'content-type': hit[1], 'cache-control': HASHED.test(p) ? 'public, max-age=31536000, immutable' : html ? (p.startsWith('/play/') ? 'public, max-age=300, stale-while-revalidate=86400' : 'public, max-age=300') : 'public, max-age=86400' });
    if (html) headers['content-language'] = LANG_OF[lpre];
    if (p === '/reset' || p.endsWith('/reset') || p === '/thanks' || p.endsWith('/thanks')) headers['referrer-policy'] = 'no-referrer';
    return new Response(req.method === 'HEAD' ? null : hit[0], { headers });
  }
};
`);
const sideGz = {};
SIDE.forEach((x) => {
  fs.rmSync(x.out, { recursive: true, force: true }); sideGz[x.key] = 0;
  if (x.mod !== 'split') return;
  const extra = x.cors ? `, 'access-control-allow-origin': 'https://doodledoggo.app'` : '';
  // the game copy: GAME_CSP, /play -> /play/, /play/ = index.html; every side Worker: the hashed or versioned game files a year (HASHED), the rest a day (as inline)
  const head = x.play ? `'strict-transport-security': ${JSON.stringify(HSTS)}, 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'content-security-policy': GAME_CSP` : `'strict-transport-security': ${JSON.stringify(HSTS)}, 'x-content-type-options': 'nosniff'${extra}`;
  sideGz[x.key] = emit(x.out, x.list.slice(), (imports, table) => `${HEAD(x.what)}
${imports}
const FILES = {
${table}
};
const HASHED = ${HASHED};${x.play ? `
const GAME_CSP = ${JSON.stringify(GAME_CSP)};
${FRIEND_FN}` : ''}
export default {
  async fetch(req) {
    const url = new URL(req.url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });${x.play ? `
    const frTo = friendRedirect(url);
    if (frTo) return Response.redirect(frTo, 301);` : ''}${x.play ? `
    if (url.pathname === '/play' || url.pathname === '/play/index.html') return Response.redirect('https://' + url.host + '/play/' + url.search, 301);` : ''}
    const p = ${x.play ? "url.pathname === '/play/' ? '/play/index.html' : url.pathname" : 'url.pathname'}, hit = FILES[p];
    if (!hit) return new Response('Not found', { status: 404, headers: { 'strict-transport-security': ${JSON.stringify(HSTS)}, 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff' } });
    const cache = HASHED.test(p) ? 'public, max-age=31536000, immutable' : hit[1].startsWith('text/html') ? 'public, max-age=300, stale-while-revalidate=86400' : 'public, max-age=86400'; // a day, as the main Worker serves them inline (site-split: moving a file changes no caching)
    return new Response(req.method === 'HEAD' ? null : hit[0], { headers: { 'content-type': hit[1], 'cache-control': cache, ${head} } });
  }
};
`);
});
// per-language cost of the pages (gzipped), for the budget
const perLang = {};
for (const [u, html] of Object.entries(gen)) { const d = u.split('/').length > 2 ? u.split('/')[1] : 'en'; perLang[d] = (perLang[d] || 0) + zlib.gzipSync(html).length; }
const sizes = { main: mainGz, limit: 2.5e6, perLang };
SIDE.forEach((x) => { sizes[x.key] = sideGz[x.key]; sizes[x.mode] = x.mod; });
fs.writeFileSync(path.join(out, 'sizes.json'), JSON.stringify(sizes, null, 1) + '\n');
// "<folder> <script> <route pattern>" per route of a split side Worker (empty in the inline build); tools/cf_pages_deploy.sh reads it
fs.writeFileSync(path.join(out, 'routes.txt'), SIDE.flatMap((x) => x.routes.map((r) => `${path.basename(x.out)} ${x.script} ${r}`)).join('\n') + (SIDE.some((x) => x.routes.length) ? '\n' : ''));
const raw = Object.values(files).reduce((n, f) => n + fs.statSync(f).size, 0) + Object.values(gen).reduce((n, h) => n + Buffer.byteLength(h), 0);
console.log('wrote _cfsite/worker.js +', Object.keys(files).length + Object.keys(gen).length, 'files,', (raw / 1e6).toFixed(2), 'MB,', (mainGz / 1e6).toFixed(2), 'MB gzipped'
  + SIDE.map((x) => (x.mod === 'split' ? `; ${path.basename(x.out)}/worker.js + ${x.list.length} ${x.key} files, ${(sideGz[x.key] / 1e6).toFixed(2)} MB gzipped` : x.mod === 'inline' ? `; ${x.list.length} ${x.key} files inline` : '')).join(''));
