# v2.36 "Draw your own": phone and language review, and fixes

Review of `claude/draw-your-own` at 41f62679 (12 Dec 2026): every Draw your own screen in the 12 languages at 360 x 640, 390 x 844 and
1280 x 720. Fixed on `claude/draw-your-own-phonefix`, 13 Dec 2026. Each finding was measured again on the branch before it was changed. What changed
in behaviour is in `V236.md` 17. Findings 4 and 9 belong to the art round.

## Must fix

| # | Finding | What was done |
|---|---|---|
| 1 | The friend's-link code sheet in ja at 360 x 640: a three-line title pushed Keep it, Try on and Not now under the phone bar; the sheet scrolled 33 px. | Confirmed (33 px). Layout: the three buttons are in the sheet's footer, which never scrolls; the Try on window shrinks (keeping its shape) when room is short (`dwCodeFit`). Also a shorter ja title, 友だちの絵がきました！ (two lines). |
| 2 | The share sheet in ja at 360 x 640: a two-line title, Show the code below the fold (Post and Story). | Confirmed (87 / 99 px). `shFit` shrinks the preview until the sheet does not scroll; on phones Show name and Show the code sit side by side under Post and Story. |
| 3 | The code sheet at 1280 x 720: in ja Keep it and Not now below the window (45 px with an 11-character code, 65 px with 42); in de 18 to 38 px of scroll. | Confirmed. Same fix as 1: the footer and the shrinking Try on window, on a computer too. |

## Should fix

| # | Finding | What was done |
|---|---|---|
| 4 | The Doodle Flag's spot in the yard. | Fixed on `claude/draw-your-own-artfix`. |
| 5 | Toasts wait under a sheet on phones: Copy gave no feedback, three toasts came together after the page menu, the draft line showed after the drawing screen closed. | Fixed in place: Copy code turns into "Copied" with a tick for 2 s (new key `dw.copied_short`; `fr.code_copied` says "friend code" in zh and yue, so it could not be reused); Put on and Fly answer with a line at the top of the page menu and no toast; the draft line sits in the Mirror note's row (both lines stacked in one row, so the canvas never moves). At most one toast after the menu closes (the suite checks it). |
| 6 | Have a code? with a drawing code during the first-day tour: the note "The code goes only to our server" under the held line was untrue. | Fixed: whenever the drawing-code path answers, the note is hidden (all languages); a gift code typed after it shows it again. |
| 7 | The share sheet's privacy note below the fold at 360 x 640 in de, fr, ko, th and ja; suite section P checked English only. | Fixed with 2. Section P now checks Post and Story in en, de and ja; the `i18n_fit` `dw` step checks all 12 languages. |
| 8 | The 11-character code wrapped inside a group in ja and ko at 360 ("DRAW-23RW-SJMR-Z4" / "A"). | Fixed: the field breaks only after a dash (`word-break: normal`); the suite checks every line of the field ends with a dash, in en, de and ja, for 11 and 42 characters. |
| 9 | The share picture's card line overlapping in yue. | Fixed on `claude/draw-your-own-artfix`. |

## Nice to have

| # | Finding | What was done |
|---|---|---|
| 10 | Japanese single-kana orphans on buttons and the page title "1/ 8ページ". | Done: the dw buttons, the Wardrobe tile, the What's new button and the share switches break by phrase in ja (`word-break: auto-phrase`, as Nice City does); いまはしない is あとで; the title is {n}/{all}ページ with a plain slash. |
| 11 | The paper clip of a kept page floated at the panel's edge. | Done: the drawing and its clip share a box (`.dw-mpic`); the clip sits on the drawing's top edge. |
| 12 | What's new at 360: "Open the Sketchbook" under the scroll fade (en, de) or below the fold (th, ja); at 390 x 844 about 120 px left empty above Try on and Done. | Done: an entry's button sits in the footer next to OK! (OK! keeps the focus). At 390 x 844 the canvas is already as wide as the sheet; the spare height is now shared round it instead of left in one gap. |

## Flow

| # | Finding | What was done |
|---|---|---|
| 13 | After Done the dog did not wear the drawing; a first-time player expects it to. | Done as asked. From the Bandana chip: a leader with a bare neck or the blank Doodle Bandana puts the page on, with a happy line; otherwise "Put on {name}" for the leader is the first, raised button. From the Flag chip the same with the flag (it flies when no page flies and the flag is out). The worn page's button reads "Take it off" (`dw.take_off`), the flying page's "Take it down" (`dw.take_down`): one tap, and the dog gets back what it wore before. Nothing is changed when the leader wears another neck item. |

## The fit check

`i18n_fit`'s `dw` step adds a `fold` finding for every main button that is off screen, under the phone bar or covered, and for a sheet that scrolls:
the Sketchbook, the drawing screen, the code sheet (11 and 42 characters, typed and from a link) and the share sheet (Post and Story). The optional
size `i390` is 390 x 844. Run: `PAW_FIT_SIZES=small,i390,desktop PAW_FIT_SCREENS=dw node game/run_tests.js i18n_fit`.

## Playtest items (week-long playtest, same branch)

P1 the crayon letter at load on day 2 (a late one has a toast with a Draw button), P2 the line under the code and a once-per-save "Show a friend"
chip, P3 Keep it from a friend's link wears the drawing on a free neck, P4 a guest's Have a code? opens the drawing code sheet. Details in
`V236.md` 16; checks in `v236_draw` A, E, G, H and P.

## Results

- `v236_draw`: 207 checks, all pass (P runs en, de and ja at 360 x 640).
- `i18n_fit` with `PAW_FIT_SIZES=small,i390,desktop PAW_FIT_SCREENS=dw,nw`, 12 languages: 0 findings (before the fixes the reviewer's run had the
  code sheet scrolling 18 to 65 px and the share sheet 11 to 99 px; the first run of the new check found the Story size scrolling 4 to 11 px in zh,
  yue and ko, fixed by fitting again once the picture and the fonts are in).
- `i18n`, `copy`, `promo`, `share_dog`, `wardrobe_tidy`, `smoke`: pass.
- Looked at on screenshots: each fixed screen in en, de, ja, th and ko at 360 x 640 and in en, de and ja at 1280 x 720.
