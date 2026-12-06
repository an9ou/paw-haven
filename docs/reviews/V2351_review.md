# v2.35.1 "More Nice City": combined review (code, phone layout, art)

Branch `claude/nice-city-more` at 6c3544f5, `git diff main...HEAD` (36 files). Reviewed 6 Dec 2026. Read only: nothing changed on the branch.
Screenshots: `/tmp/claude-0/-home-user-paw-haven/81a3f822-4200-5ea3-b292-8b910b7a0241/scratchpad/rev2351/` (scratch, not in the repo).

## Verdict

No blockers. The money side is sound. Two things should be fixed before release: the Gold Chain Collar is drawn across the face in
lowered-head poses, and the pack's confirm sheet on a 360x640 phone hides Pay and Not now below the fold in four of the five
languages checked. The rest is small.

## What was run

| Check | Result |
|---|---|
| `node game/run_tests.js v234_nicecity v224_shop wardrobe_tidy` | all pass (127, 140 and 65 checks) |
| `OUTFITS=1 node dogs/connect_check.js` on dachs, chihuahua, poodle, husky, pug, greyhound, corgi, samoyed | 5,628 renders, 0 failures |
| `SWEEP_ONLY=1 node dogs/check_identical.js` (outfit sweep, all breeds) | did not finish (see the bottom of this file) |
| `i18n_fit` for en, de, th, ja, yue at desktop and small (360x640): kind shop, news, wardrobe | 0 findings |
| Playwright screenshots of the Looks tab, the pack card, the five look cards, the pack confirm sheet, the Wardrobe and What's new, 360x640 and 1280x720, en/de/th/ja/yue | looked at; notes below |
| Art sheets: the five outfits, alone and in five combinations, on 12 breeds in idle, sit, walk, sleep, puppy, wet, down and beg | looked at; notes below |

## 1. Money and ownership (code): nothing found

- `ksPackGrow(s)` (`game/src/52_kindshop.js` 159) runs in `migrate()` right after `v224Fields(s)` (`game/src/00_core.js` 1083), so
  `s.shop.owned` and `s.inv.clothes` exist when it reads them. `KS_ITEMS` and `CLOTHES` are top-level constants of files that load
  before `23_boot.js`, the first caller of `loadSave()`/`migrate()`, so there is no temporal-dead-zone risk. The H test's
  old-save boot goes through that path and passes.
- Only ids in `S.shop.owned` grow. A refund removes the id from `owned` (`ksTakeBack`), so a refunded pack gives nothing back.
  A player who never bought the pack has no id there and gets nothing. Coin buys of single looks never add `nicecity` to
  `owned` (`ksCoinBuy` pushes only tool ids).
- The function is idempotent (it pushes only missing names), only adds, adds no new save field and leaves `S.v` at 1. It pushes at
  the end of `S.inv.clothes` without moving `S.wardN`, so the Wardrobe tapes the five "new!".
- The only code that takes clothes away is `ksTakeLook` (refund), which skips anything in `S.shop.coin`. A refund after growth
  therefore takes back the five pack-given looks and keeps any that were bought with coins.
- Coin buy: `ksCoinBuy` accepts the five through `KS_NICE`, charges `KS_LOOK_COINS` (1,500) and passes `owned` to the buy
  window, so a second buy shows "Owned". The H test confirms a 1,500 charge.
- Save cleaning (`saveTextSafe` and friends at the top of `migrate()`) never filters clothes names, and older game copies keep
  unknown names in `S.inv.clothes`. A cloud round trip through an older client therefore keeps the five.
- A change to note, not a bug: a player who bought all six looks with coins (so the pack showed "Yours" because every look was
  owned) now sees the pack for sale again at US$2.99, with "You have these already: ...". That is the same rule as for the six.

## 2. Phone and desktop layout

**Should fix: the pack confirm sheet at 360x640.** With eleven names in the list, the sheet scrolls on a 360x640 phone in de, th, ja
and yue. Pay with Stripe and Not now sit below the visible sheet: in ja the Pay button ends at y 669 on a 640-pixel screen. English still
fits. With six names, every language fitted (five rows of about 37 px each). `i18n_fit` reports nothing because a scrolling sheet is
allowed, and `v234_nicecity` G measures the sheet only on an iPhone 15 (852 px tall). Screenshot: `ks_confirm_ja_phone.png`.
Suggested fix: on phones, also use two columns for `.ks-confirm .ks-gets` when the list is long (the `ks-long` rule exists only
for the desktop pack card, `game/css/55_kindshop.css` 13), or keep `.ks-confirm .foot` visible with `position: sticky; bottom: 0`
and a background. Add a 360x640 check of the confirm sheet in de and ja to G or H.

The pack card is fine: two even columns on desktop and one on phones, nothing clipped, no sideways scroll, 44 px buttons on all five look cards
(`ks_pack_*`, `ks_looks_*`). The Wardrobe tiles fit (`ward_*`). The 2.35.1 news sheet fits and lists 2.35.1 first (`news_*`).

Nice to have: in ja at 360 px, the Wardrobe tile wraps ヤシのボンバージャケット onto four lines with a lone ト (`ward_ja_phone.png`).

## 3. Art

**Should fix: the Gold Chain Collar over the face** (`dogs/pawart_dogs.js` 2334, `NECK2['Gold Chain Collar']`). In every
lowered-head pose (`sleep`, `eat`, `sniff`, `bow`, `crouch`, `dig`, the `BC_TUCK` list), the chain and its big medallion are drawn on
top of the muzzle and mouth. This happens on pug, husky, samoyed, corgi, dachshund and shiba (`zoom_chain.png`, `zoom_chain_tuck.png`). The
Bond collars tuck behind the head in those poses (`NECKB`, `bcBehind`), and the Paper Flower Lei shows a single flower. Suggested fix:
in `BC_TUCK` poses draw only a short stretch of chain at the far side of the neck with no medallion, or tuck it the `NECKB` way.
Nights and meals are common, so players will see this often.

Everything else looks right:
- The Pastel Blazer, Palm Bomber Jacket, Aviator Shades and Palm Bucket Hat sit well on all 12 breeds and 8 states, the poodle
  topknot included. The art keeps the crude crayon look and the same line weights as the v2.34 six. Bands, cuffs, lenses, leaves
  and links are each their own outlined shape, and the fills stay inside their lines (`art_*.png`, `zoom_body.png`,
  `zoom_bomber.png`).
- The combinations work: hat with shades, visor with aviators and chain, blazer with the lei, bomber with the party hat and heart
  sunglasses (`art_combo_*.png`).
- The five shop icons match the v2.34 cards (`icons.png`).

Nice to have:
- With a charm, the Crayon Medal hangs on top of the chain's own medallion, so two medals are stacked (`zoom_chain.png`, pug).
  Offset one of them, or leave the medallion out when a charm is worn.
- The Aviator Shades shop icon draws its left arm at x 1 (`world/pawart_shop.js` 631, `'M4 23L1 19'`), so the ink is cut off at
  the card edge. Move the arms in by 2 to 3 units.
- On long-headed breeds (dachshund, Great Dane) the Palm Bucket Hat brim covers most of the eyes. The v2.24 Bucket Hat does the
  same, so this matches the existing hat and is not a new problem.
- Stale comments: the block header (`dogs/pawart_dogs.js` 2289-2295) still says "preview ... Not in any shop yet (no CLOTHES row)"
  and "nothing covers the eyes or nose but the shades". `dogs/check_identical.js` 93 and `dogs/connect_check.js` 26 also say
  "preview, not in a shop yet".

**Our own look:** no names, logos or lettering. The pieces are generic period fashion (a pastel blazer, aviators, a gold chain, a
bucket hat, a satin bomber) on a crayon dog. A search of the diff found no franchise, brand or character names.

## 4. Words

The pack line says eleven in all 12 languages. Names match across the Kind shop, the Wardrobe and the confirm sheet, and the news
lines use short generic names on purpose, as in English. Placeholders are intact. There is no "breed" or "sell" misuse, and the tone is
kind and short. The ja, yue and de samples read naturally.

Nice to have (th):
- `data.clothes.gold_chain_collar.perk` says เหรียญกลมรูปกระดูก, "a round medal shaped like a bone". It should read
  "a round medal with a little bone on it", e.g. เหรียญกลมที่มีรูปกระดูกเล็กๆ.
- `nw.v2351.owners` มีชุดนี้อยู่แล้ว means "already have this outfit". It should say the pack: มีแพ็กนี้อยู่แล้ว.

## 5. Tests (`game/test_v234_nicecity.js` H)

H proves:
- `KS_NICE` order
- the five look cards and their coin price
- one coin buy (1,500 coins, worn)
- the Wardrobe tile
- each look draws differently from no outfit (the dog art is deterministic, so this is a real check)
- `migrate()` on a pack owner's save: five added at the end, once, nothing else changed, `S.v` 1, `wardN` kept
- a save without the pack gets nothing
- the old save boots, with "new!" on the five only

Gaps:
- No second coin buy of the same look: "cannot be bought twice" is not checked.
- No refund after growth: a grown save (owner via `ksPackGrow`) that is then refunded, with one of the five bought for coins,
  should keep only the coin one. G covers a refund only after a fresh eleven-look grant.
- No save that holds `nicecity` in `S.shop.refunded` and not in `owned` going through `migrate()`.
- No cloud or import round trip (`clExport`, then `clDecode`/import, then `migrate`) of a grown save.
- No 360x640 phone check of the confirm sheet or the pack card, and no languages other than English.
- The old-save fixture is a current save with the five removed, not a real v2.34 save from a fixture file.

## Outfit sweep

`SWEEP_ONLY=1 node dogs/check_identical.js` did not finish: the run was stopped by this review's 15-minute limit before any
shard reported, so it gave no result either way. The five outfits are in its `NEW_OUTS` and `CMB` lists. Run it in full
(`node game/run_tests.js v2183_connect` and the check above) before release.
