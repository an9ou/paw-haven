# v2.35.2 "Quiet time" round 2: combined review (code, phone layout, sound) and what was done

Branch `claude/quiet-352` (the music on a locked screen, the pack naps together, then the smaller clock), reviewed 11 Dec 2026.
Twelve findings. The sound findings (1-3, 7-10) were fixed on `claude/quiet-audiofix`; the nap group findings (4-6, 12) on
`claude/quiet-dogfix`; 11 was kept by the clock work. Contracts: `V235.md` 10b (the music), 10c (the clock), 10d (the nap group).
Screenshots: `/tmp/claude-0/-home-user-paw-haven/81a3f822-4200-5ea3-b292-8b910b7a0241/scratchpad/shots/` (the review) and
`.../scratchpad/dogfix/` (the fixes; scratch, not in the repo).

## Verdict

No blockers left once both fix branches are in. The music had four ways to fall silent or lose its loop and one stall on slow
phones (fixed). The nap group was slow on phones, could put a dog behind the dog house and let a big dog lie on its own (fixed),
and section N did not test enough cases (filled in). Writing the tests found one more nap bug, fixed with them: a dog that was
eating when the run began stayed awake for the whole run.

## The findings

| # | Finding | Where | Status |
|---|---|---|---|
| 1 | A system pause (a call, another app's sound) leaves the run silent: the loop is not started again | `62b_quietaudio.js` | fixed on `claude/quiet-audiofix` |
| 2 | The phone's silent switch: the owner chose an on/off switch for the lock-screen music, on by default | `62b_quietaudio.js` | fixed on `claude/quiet-audiofix` |
| 3 | The loop render stalls slow phones | `mods/pawaudio.js` | fixed on `claude/quiet-audiofix` |
| 4 | `qtGroup` is slow and runs on every resize | `62_quiet.js` | fixed (below) |
| 5 | A dog can lie behind the dog house | `62_quiet.js` | was already fixed by the clock work for the yard case; now every scene's covering things count (below) |
| 6 | Three big breeds inside at 360 x 640: the Great Dane alone, 66 px away | `62_quiet.js` | fixed (below) |
| 7 | A fast "Another quiet time" loses the loop | `62b_quietaudio.js` | fixed on `claude/quiet-audiofix` |
| 8 | The note under the clock after a reload | `62b_quietaudio.js` | fixed on `claude/quiet-audiofix` |
| 9 | A late event after a tail | `62b_quietaudio.js` | fixed on `claude/quiet-audiofix` |
| 10 | A tap during the swap | `62b_quietaudio.js` | fixed on `claude/quiet-audiofix` |
| 11 | Class names the nap group relies on (`.qt-card`, `.qt-hint`, `.qt-moon`, `.qt-btns .btn`) | `62_quiet.js` `qtKeep` | kept by the clock work: `qtKeep` measures the new sign, note, ring and buttons |
| 12 | Test gaps in section N | `test_v235_quiet.js` | filled (below), plus a fix the new tests asked for |

## 4. The search, quicker (`qtGroup`)

Checked first: the reviewer's case (4 dogs inside at 390 x 844) took 1,453 ms of wall time here, on a machine with a load of about 17
on 4 cores. To measure without that noise, the main thread's own CPU time was read with `Performance.getMetrics` (`ThreadTime`)
around `__paw.qt.group(true)`, five calls each, the old branch against the new one:

| Case | CPU before | CPU after | Wall before (busy) | Wall after (busy) |
|---|---|---|---|---|
| 4 dogs inside, 390 x 844 (golden, Great Dane, pug puppy) | 175-224 ms | 37-52 ms | 483-833 ms | 113-193 ms |
| 4 big dogs inside, 360 x 640 | 41-54 ms | 31-39 ms | 88-148 ms | 36-110 ms |
| 4 dogs in the yard, 390 x 844, night, rain | 34-69 ms | 31-39 ms | 84-136 ms | 56-123 ms |
| 4 big dogs in the yard, 360 x 640 | 27-49 ms | 28-36 ms | 65-159 ms | 53-87 ms |
| 4 dogs inside, 1280 x 720 | 16-19 ms | 15-22 ms | 25-46 ms | 20-36 ms |
| The same screen again (kept answer) | as above | 12-36 ms | | |

Again on 13 Dec on a calmer machine (load about 9, after the merge of the music fixes), five calls each: the worst case 164-184 ms of
CPU and 194-291 ms of wall time before, 28-41 ms of CPU and 55-79 ms of wall time after; the kept answer 12-29 ms of wall time.
Three big dogs inside at 360 x 640: 33-38 ms of CPU before, 29-35 after.

What changed, with the same rules and the same order of trying, so the same places: each dog's spots and their floor levels are
worked out once per call (not once per camera); spots that would lie over the leader or its bed are dropped at once; each camera's
visible spots are found once by a binary search over the spots sorted by x; spots are ranked with one numeric sort of the score and
the spot's search index (the earlier spot first on a tie, as the stable sort did); the screen matrix is read into plain numbers (an
`SVGMatrix` field read about a million times was most of the old cost). The answer is kept (`QT_GC`) for the same screen, place,
time of day, pack, clock shapes, props, guests and no-go boxes, so a resize that changes nothing, or a phone turned and back, only
measures and redraws. What is left in the 25 ms or so is layout: the camera, measuring the clock's parts and redrawing the pack.

## 5. Behind a prop

Checked first: with the clock branch the reviewer's yard case (pug puppy, mastiff, chihuahua puppy at 390 x 844, night, rain) no
longer put the mastiff behind the box: the clock work had made a dog behind a `#pack > .gr-prop` a lesser fit. Still open: inside,
the house's front layer `#hoFrontG` (the leader's bed lip, a piece of furniture's front) is drawn over every dog and was not counted,
and the guests were not counted at all. Now a spot is a lesser fit (used only on the last floor level, and counted) when a floor prop
drawn in front of the dogs (by feet y), the house's front layer, a sleepover guest, its tag or a Dog Card visitor would overlap it.
Section N checks in every case that no pack dog is more than a quarter under anything drawn in front of it.

## 6. Snug

Checked first: reproduced (the Dane 66 px from the others). The cause: a dog far from the others still counted as a full fit, so the
curled-up sizes were never tried; and on its bed the leader's box for "near" was the whole bed and the space above it. Now a dog more
than 18 screen px from every other dog's drawing is a lesser fit (after a dog that does not fit and a dog behind a prop), and the leader
on its bed is measured by its own drawing (centred on the bed, as `fbNapFit` draws it). The same case now lies together: another camera and row order is
found (`pack_house_4_360_day_sunny.png`).

## 12. Tests (`game/test_v235_quiet.js` N, D)

- N runs 14 packs: the 8 before, and the reported yard case (390 x 844, night, rain, two puppies and a mastiff), three big breeds inside
  at 360 x 640, a golden, a Dane and a pug puppy inside at 390 x 844 at dusk in snow, a Dane, a beagle puppy and an Afghan in the yard at
  390 x 844 at dawn, three big dogs in the yard at 1280 x 720 at night in snow, a mastiff and a pug puppy inside at 1280 x 720 in rain.
  Each also checks "no pack dog more than a quarter under a prop".
- Guests during a run (390 x 844): two sleepover guests and a yard visitor. No pack dog over a guest or its tag; the guests stay on their
  spots, on show and awake during and after; their tags rest with the other chips during the run and are back as they were after; the
  yard visitor waits off the screen during the run, as `V235.md` 3 has it (`65_quiet.css`), and is back on its spot after.
- A dog busy when the run starts: eating, just out of the bath, home from a walk. Every dog asleep in the group, still asleep 3 s later,
  all awake and free after, and the dog can eat again. A run cannot start in the bath itself (no top bar, no phone bar, no Care tray).
- Found by the eating case and fixed (`qtSettle` in `62_quiet.js`, called from `qtTuck`): a meal's own timers (`feed` in
  `03_yard.js`) still ran after the tuck-in and left the leader drawn happy, a step from its nap spot, for the whole run. Now for 8 s a
  leader drawn awake while nothing is busy goes back to its nap spot, asleep.
- D, "10:00 left (+-2 s)" after a reload: it read 09:57 on a busy machine because the reload itself took 3 s. It now takes off the
  time the test measured across the reload (both pages share the test clock) and checks the digits and `qt.left()` against that.

## The bath flake in `v233_overlap` ("3 baths: a waiting dog over the tub by 16-18%, limit 15%")

Not fixed; a `TODO.md` row. Cause: the roaming rule keeps a waiting dog's tap rect (176 x 180 units at size 1, the same for every
breed) off the tub's box (`rmScan`, `rmSoft` in `37_roam.js`), but the test measures the dog's whole drawing, and a Great Dane facing
the tub reaches past its tap rect with its nose. Six baths at 360 x 640: the Dane waits at about x 626 with 11-12% of its drawing over
the tub; other spots give the 16-18% seen before. Padding the tub's box sideways by about 16 units would fix the number, but the
360 px crop is tight there, and in the same runs the dachshund waited off the left edge of the crop. The bath's waiting spots need a
look as a whole, so it is left for that.

## Also seen

- `v235_quiet` P, "the end card's dream and small ring side by side" failed once (the two touched at x 216) in the first full run
  and passed in the second. It is the clock work's end card, not the nap group; worth a look if it comes back.
- `v235_quiet` took about 12 minutes on the busy machine (736 s), close to its 900 s limit in `run_tests.js`; on the calmer machine
  of 13 Dec, 500 s for 311 checks. Once, right after a container restart, its page crashed in N ("Target crashed"); the next full run
  passed.
- Once each, under load or right after the restart, and green when run again: `v233_overlap` "en 390x844: none drawn over the guest's
  tag", and `pack_spacing` "deep yard 768x1024: a resting Great Dane over the mailbox in 1 of 20 samples". Both are roaming, not a run.

## Final runs (13 Dec, after merging `origin/claude/quiet-352` with the music fixes and the 2.35.2 What's new entry)

| Suite | Result |
|---|---|
| `v235_quiet` | pass, 311 checks (G now expects 2.35.2 first in the list, Quiet time leading the sheet, the 2.35.2 page once for a player who saw 2.35) |
| `quiet_audio` | pass, 109 |
| `pack_spacing` | pass, 59 |
| `yard_spacing` | pass, 208 (11 Dec) |
| `v233_overlap` | pass, 75 |
| `smoke` | pass, 35 |
