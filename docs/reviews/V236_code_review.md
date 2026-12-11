# v2.36 "Draw your own", part A: code review and fixes

Branch `claude/draw-your-own-a` at ba06542c, reviewed 10 Dec 2026 (code, with the code format and V236.md 6). Fixed on
`claude/draw-your-own-fix`, 11 Dec 2026. Each finding was checked again before it was changed. What changed in behaviour is in
`V236.md` 15.

## Verdict

No must-fix. Ten should-fix findings, all fixed; two of the three nice-to-haves done, one left on purpose (below).

## Should fix

| # | Finding | Severity | What was done |
|---|---|---|---|
| 1 | `frAfterPush` (`50_friends.js`): an older yard Worker's refusal dropped every decoration from 32 up and every outfit from 57 up, and `DC.outfitOld = true` cut the Dog Cards to 57 for the rest of the load. One Doodle Flag hid every newer decoration. | should fix | Confirmed. `FR_YARD_STEPS` holds the `[decor, outfit]` limits of the yard Workers that have been live (v2.35.1 `[42, 75]`, v2.34 `[42, 70]`, v2.30 `[36, 59]`, then `[32, 57]`); a refusal steps down one at a time, only to a step that leaves something out. The snapshot caps its own outfits (`dcOutfitIdx(d, cap)`); Dog Cards keep their own steps. The old TODO row is closed. |
| 2 | `dwPromoCatch`: every gift code starting with "draw" was caught and never reached the server; 64 four-character texts read as drawings. | should fix | Confirmed. Only a text that reads as a drawing, holds `draw=` or starts with `DRAW-` is caught. With canonical codes (nice-to-have 1) exactly 32 four-character texts read. `tools/promo.sh create` refuses a gift code that would read as a drawing or starts with `DRAW` and a separator; `batch` refuses the PREFIX `DRAW` and skips any code that would read. |
| 3 | `dwPromoCatch` while the Sketchbook cannot open (the first-day tour): the box closed and the code was lost. | should fix | Confirmed. The box stays open with one line (`dw.held`); a code that reads waits on the device and its code sheet opens at the next calm yard. |
| 4 | `dwDraw`: Escape or the X lost every unsaved stroke. | should fix | Confirmed. The strokes are kept as a draft on the device (`prefs.dwDraft`, per page, with the page's cells it began from); the page brings it back with one line, no question. Done or a page changed another way lets it go. Not in `S.dw`: `dwClean` stays as strict as before. |
| 5 | `dwPickPage`: one tap replaced a drawing with no question. | should fix | Confirmed. A page with a drawing asks once, the way Start over does (Pick another page / Put it here). |
| 6 | `dwLinkRead`: a `#draw=` link that did not read was removed and nothing showed. | should fix | Confirmed. The code sheet opens with what was read (letters, digits and dashes only) and the kind line. |
| 7 | Share with "Show the code" off still sent the code and the link. | should fix | Confirmed. With the switch off the plain `sh.share_text` and the site go (`dwShareTextOf`). |
| 8 | `dwNorm` / `dwRead`: a code inside a sentence was not found; a first-character typo said "newer"; a newer code of another length said "bad". | should fix | Confirmed. `DRAW-...` tokens are read out of a sentence (whole tokens only, never cut shorter); the version is checked before the length; "newer" only when no one-character change of the first character makes a v1 code, and for an unknown length only with `DRAW` or a link in front. Measured again: all 297,042 one-character changes of 500 codes open no drawing (typed with `DRAW-`, bare, and inside a sentence), none says "newer". |
| 9 | Tests: the walk-guest and sleepover rows called functions that do not exist; two comparisons compared a thing with itself; an empty step. | should fix | Confirmed. The walk event and the sleepover go through their real sends and each body is read; the friend's flag is compared across three states of my own pages; the lengths against V236.md 4.2; the empty step draws the heart through the editor. New rows for every fix above, the drawing screen at 1280 x 720, the share text with the code off, a gift code starting with DRAW, and an older Worker with the Doodle Flag out. `fr_mock.js` gains `outfitLim`; `__paw.fr.walkSend` is a new hook. |
| 10 | Phones at 360 x 640: the code field cut off long codes and Not now was below the fold; on the share sheet the extra switch pushed the privacy note under the footer. | should fix | Confirmed on screenshots. The code field wraps in the code face (a 42-character code is seen whole); the Try on window is 16:9 on phones and the three buttons share a row above the phone bar; the share sheet with the switch has a smaller preview on phones, the note sits above the footer. Checked by the suite and on screenshots. |

## Nice to have

| Finding | What was done |
|---|---|
| `dwDec` accepted codes the encoder never makes | Done: a code must equal the one the encoder makes for its drawing (no unmirrored one-crayon twin, no spare palette entries). **Left as they are:** the item bits 2 and 3. V236.md 4.2 keeps 2 for a later blanket and reads 3 as the bandana, so a later game's code still shows here. |
| `dwTick` ran `dwClean` every 500 ms | Done: only when `S.dw` is missing; `migrate()` and every action still clean it. |
| The page menu's Share always used the active dog | Done: the dog that wears the page (the active dog first), else the active dog. |

## New English text (a small second translation batch)

`dw.held`, `dw.draft_back`, `dw.over_q`, `dw.pick_other`, `dw.over_yes`. No existing English text changed.

## From the translation round (part D)

| Finding | What was done |
|---|---|
| `dw.l_text` called Gerald a goose; he is a duck everywhere else | The English says "duck" (the one existing English text changed; the translations already say duck). |
| The suite's word check read the Spanish "Sello" as "sell" and ICU arguments (`{breed, select, ...}`) as the banned verb | The check takes out every argument's name and type first (the texts inside a plural or select stay) and tests whole words, both edges. |
| The tool labels under the canvas touched the bottom edge of their buttons | 6 px under the label (phones: a 24 px icon in a 52 px button); a P row checks the room in every tool. |

## Checks run

One suite at a time on a busy machine. `v236_draw` 151 (then again with the translation-round rows), `smoke` 35, `promo` 90,
`sec_client` 70, `share_dog` 60, `wardrobe_tidy` 65, `v230_together` 88, `i18n`, `copy`: all pass. `v211_cards` and `v219_friends`:
the one row each that waits for the Worker lists (part C) fails as expected. `v219_friends` also ran past the runner's watchdog twice under
the load (different rows each time); run on its own it gave 439 of 440 (the Worker row). `v233_helps`: one row ("arrays are cut to their caps", guests) fails
because its planted guests carry no id, which the save cleaning of the 2 Dec security round drops; not touched here.
Screenshots: the code sheet with an 11- and a 42-character code and the share sheet at 360 x 640, the drawing screen at 1280 x 720.
