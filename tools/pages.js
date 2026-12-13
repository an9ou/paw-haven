// Wraps the publish build into a full HTML document for GitHub Pages (and, through tools/itch.js, the itch.io zip and the doodledoggo.app /play/ copy).
//   node game/build.js publish && node tools/pages.js   (or: node tools/pages.js --build)
//   --single       wrap the one-file paw_haven_prototype.html instead of the split build (all languages inline, nothing minified)
//   --no-minify    keep the scripts and styles as they are (easier to debug in the browser)
//   --out <dir>    write there instead of _site/ (game/test_v219_friends.js checks the Pages-only flags with it)
//   --itch         the itch.io / doodledoggo.app /play/ copy (tools/itch.js): no password screen, no Friends, Cantonese or Missions v2 test flag
//   --test         the test copy at test.doodledoggo.app (tools/cf_test.js, owner 18 Nov 2026): the test flags and the dev button like Pages, but no
//                  in-page password screen (the Worker "doodle-doggo-test" has a real one) and payments off (window.__ddNoPay: ksCheckout never
//                  opens Stripe; the API also refuses /shop/checkout from that origin). Use with --out _site_test.
//   --test --open  the OPEN test copy (OPEN=1 bash tools/cf_test_deploy.sh, the owner's explicit choice each time: no password, so anyone with the
//                  address can open it): the --test build (payments off, noindex, no in-page password screen) without the Friends / Cantonese /
//                  Missions v2 / next-releases test flags, and with the dev button and panel taken out exactly as tools/itch.js does for itch.io.
// Writes _site/index.html (plus .nojekyll) and copies the brand kit (icons, manifest, share card) from brand/.
// v2.14 PERF (PERF.md): by default it ships the split build from _split/ (game/build.js publish, tools/split.js): English inline, lang/<code>.<hash>.js
// per other language and photo_fonts.<hash>.js next to index.html, and minifies index.html with tools/minify.js (esbuild; without it: a warning).
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..');
const SINGLE = process.argv.includes('--single'), ITCH = process.argv.includes('--itch'), TEST = !ITCH && process.argv.includes('--test'), OPEN = TEST && process.argv.includes('--open'), MINIFY = !SINGLE && !process.argv.includes('--no-minify');
const SPLIT = path.join(root, '_split');
const src = SINGLE ? path.join(root, 'paw_haven_prototype.html') : path.join(SPLIT, 'index.html');
if (process.argv.includes('--build') || !fs.existsSync(src)) {
  cp.execFileSync('node', [path.join(root, 'game', 'build.js'), 'publish'], { stdio: 'inherit' });
}
const body = fs.readFileSync(src, 'utf8');
// the shell's leading <title>, <link> and <meta> tags (everything before its first <style>: since v2.14 the loading paw's) belong in <head>, where share crawlers read them
const cut = body.indexOf('<style'), pre = cut > 0 ? body.slice(0, cut) : '', rest = cut > 0 ? body.slice(cut) : body;
const head = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' + pre + '</head><body>';
const oi = process.argv.indexOf('--out'), out = oi > 0 && process.argv[oi + 1] ? path.resolve(process.argv[oi + 1]) : path.join(root, '_site');
fs.mkdirSync(out, { recursive: true }); // a fresh checkout has no _site/ yet
fs.rmSync(path.join(out, 'lang'), { recursive: true, force: true });
fs.readdirSync(out, { withFileTypes: true }).filter((e) => e.isFile() && /^(photo_fonts|world_[a-z])\.\w+\.js$/.test(e.name)).forEach((e) => fs.rmSync(path.join(out, e.name))); // v2.15: and the old lazy art chunks
// Pages test copy only: the password screen (tools/pages_gate.js) and (owner, 2 Nov 2026) Friends on by default, before the game scripts (frOn in
// game/src/50_friends.js reads window.__ddFrTest; FR_LIVE and the What's new entry stay off). itch.io, /play/ and the artifact never get either.
// v2.20 (owner, 3 Nov 2026): and Cantonese shown (window.__ddYueTest: game/i18n/msg.js yueOn(), while YUE_LIVE is off), so the owner's friend can
// check 廣東話 on the test copy before it goes live. Same rule: never itch.io, /play/ or the artifact.
// v2.20 "Little Helps" (owner, 4 Nov 2026): and Missions v2 on (window.__ddMs2Test: game/src/24b_missions2.js ms2On(), while MS2_LIVE is off; its What's new
// entry stays off). Same rule: never itch.io, /play/ or the artifact.
const NEXT_TEST_FLAG = '<script>window.__ddNextTest=1</script>', FR_TEST_FLAG = '<script>window.__ddFrTest=1</script>', YUE_TEST_FLAG = '<script>window.__ddYueTest=1</script>', MS2_TEST_FLAG = '<script>window.__ddMs2Test=1</script>';
const NOPAY_FLAG = '<script>window.__ddNoPay=1</script>', NOINDEX = '<meta name="robots" content="noindex,nofollow">';
let html = (TEST ? head.replace('</head>', NOINDEX + '</head>') : head) + (ITCH ? '' : (TEST ? NOPAY_FLAG : require('./pages_gate.js').gate()) + (OPEN ? '' : FR_TEST_FLAG + YUE_TEST_FLAG + MS2_TEST_FLAG + NEXT_TEST_FLAG)) + rest + '</body></html>';
if (MINIFY) { const r = require('./minify.js').minifyHtml(html); html = r.html; if (!r.skipped) console.log(`minified index.html: ${(r.before / 1e6).toFixed(2)} -> ${(r.after / 1e6).toFixed(2)} MB (${r.blocks} blocks)`); }
// --test --open: no dev button or panel, added after minifying exactly as tools/itch.js does (the same two tags; game/test_test_gate.js checks they
// match itch.js), then a last guard: no test flag and no in-page password screen, payments off
if (OPEN) {
  const HIDE_DEV = '<style id="itchNoDev">#devBtn,#devPanel{display:none!important}</style>';
  const STRIP_DEV = '<script id="itchNoDevJs">(function(){var Q="#devBtn,#devPanel";function strip(r){var n=r.querySelectorAll(Q);for(var i=0;i<n.length;i++)n[i].remove();}strip(document);'
    + 'new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var a=ms[i].addedNodes;for(var j=0;j<a.length;j++){var e=a[j];if(e.nodeType!==1)continue;if(e.matches(Q))e.remove();else strip(e);}}}).observe(document.documentElement,{childList:true,subtree:true});})();</script>';
  html = html.replace('</head>', () => HIDE_DEV + '</head>');
  const end = html.lastIndexOf('</body>'); html = html.slice(0, end) + STRIP_DEV + html.slice(end);
  if (/<script>window\.__dd(Fr|Yue|Ms2|Next)Test=1|id="ddGate"|dd_gate_v1/.test(html) || !/<script>window\.__ddNoPay=1;?\s*<\/script>/.test(html)) { console.error('pages: the open test copy has a test flag or the password screen, or payments are on'); process.exit(1); }
}
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.writeFileSync(path.join(out, '.nojekyll'), '');
// the split build's side files: lang/<code>.<hash>.js, photo_fonts.<hash>.js and (v2.15) the lazy art chunks world_<f|g>.<hash>.js, minified like index.html
let side = 0;
if (!SINGLE) {
  const copy = (rel) => { fs.mkdirSync(path.dirname(path.join(out, rel)), { recursive: true }); fs.copyFileSync(path.join(SPLIT, rel), path.join(out, rel)); side++; };
  fs.readdirSync(path.join(SPLIT, 'lang')).forEach((f) => copy('lang/' + f));
  fs.readdirSync(SPLIT).filter((f) => /\.js$/.test(f)).forEach(copy);
  if (MINIFY) fs.readdirSync(out).filter((f) => /^world_[a-z]\.\w+\.js$/.test(f)).forEach((f) => { const m = require('./minify.js').minifyJs(fs.readFileSync(path.join(out, f), 'utf8')); if (m) fs.writeFileSync(path.join(out, f), m); });
}
// brand kit: served from the site root (favicons, apple-touch icon, web manifest, og:image)
const brand = path.join(root, 'brand'), kit = fs.readdirSync(brand).filter((f) => /\.(png|svg|webmanifest)$/.test(f));
kit.forEach((f) => fs.copyFileSync(path.join(brand, f), path.join(out, f)));
// v2.14: the per-language font subsets (game/fonts/i18n/*.woff2), served as fonts/i18n/<file> next to index.html (00b_i18n.js loads only the current one)
const FD = path.join(root, 'game', 'fonts', 'i18n'), fonts = fs.existsSync(FD) ? fs.readdirSync(FD).filter((f) => /\.woff2$/.test(f)) : [];
if (fonts.length) { fs.mkdirSync(path.join(out, 'fonts', 'i18n'), { recursive: true }); fonts.forEach((f) => fs.copyFileSync(path.join(FD, f), path.join(out, 'fonts', 'i18n', f))); }
console.log('wrote ' + (path.relative(root, out) || out) + '/index.html' + (OPEN ? ' (OPEN test copy: no dev button, no test flags)' : TEST ? ' (test copy)' : ''), (Buffer.byteLength(html) / 1e6).toFixed(2) + ' MB', SINGLE ? '(single file)' : `+ ${side} split files`, '+', kit.length, 'brand files +', fonts.length, 'font files');
