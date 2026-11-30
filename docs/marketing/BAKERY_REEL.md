# "Don't give your dog gingerbread" bakery Reel (made 30 Nov 2026, for Wed 2 Dec)

The owner asked on 30 Nov 2026 for new Reels for Wed 2, Thu 3 and Fri 4 Dec ("You decide it with good hooks"). This is Wednesday's: Baker Bea's Winter Stall in the Town Square, which stands in the game from 1 Dec (Snow Days). **English cut only. Nothing posted, nothing sent.** No cover, no captions, no RedNote cut yet. Files in `brand/instagram/launch/bakery_reel/`; the shared kit of the three December Reels is `brand/instagram/launch/dec_kit.js`.

| File | What |
|---|---|
| `doodle-doggo-gingerbread.mp4` | The cut: 1080 x 1920, 30 fps, h264 + AAC stereo, **29.80 s (894 frames)**: 27.30 s of Reel, then our standard end card for 2.5 s ("Play free!" over the logo, doodledoggo.app, Instagram @doodledoggo.app, X @doodledoggoapp, YouTube @DoodleDoggoApp, with icons), the music fading under it. Each card stays up for its line + 0.4 s, 0.15 s between beats. Mix at -16 LUFS. |
| `capture_bakery.js` | The game footage (below) and `plan()`, the timeline both scripts use. |
| `build_bakery.js` | The cards, the checks, the sound, the encode. Stops if any fact below changed on main. `CHECK=1`, `FRAMES=a-b`, `ONLY=stills`. |
| `vo_bakery.json` | Noodle's lines (Kokoro af_bella 1.1x). |

## The hook

Scored with `python3 .claude/skills/ig-reel/hookscore.py` (20 options). Used: **"Don't give your dog gingerbread. Give them these 2 instead."** **100.0 STRONG** (length 100, specificity 100, stakes 100, front-load 100, address 100). It is true (below), and both treats are on the card in frame 1 with the stall behind Noodle, so the payoff is in the first frame.

| Score | Option | Why (not) |
|---|---|---|
| **100.0** | **Don't give your dog gingerbread. Give them these 2 instead.** | **Used.** |
| 93.8 | Don't give your dog gingerbread. Here are 2 treats to give instead. | Runner-up, longer. |
| 93.8 | Don't give your dog gingerbread this Christmas. Here's what to give instead. | Longer. |
| 85.6 | Don't give your dog gingerbread. Here's what the dog bakery sells instead. | Less specific. |
| 85.6 | Never give your dog gingerbread. Here's what the dog bakery sells instead. | Less specific. |
| 85.6 | Stop sharing gingerbread with your dog. Here's what to give instead. | Less specific. |
| 84.2 | Don't share gingerbread with your dog. Here's what the dog bakery sells instead. | Less specific. |
| 81.6 | Can your dog have gingerbread? No. Here are 2 safe winter treats instead. | Payload late. |
| 80.0 | Can your dog eat gingerbread? No. Here's what to give instead. | Payload late. |
| 79.4 | Your dog can't have gingerbread. Here are 2 treats they can have. | Weak stakes. |
| 75.7 | Is gingerbread safe for your dog? No. Here's what the dog bakery sells instead. | Long. |
| 60.8 | Can your dog eat gingerbread? Here's what the dog bakery sells instead. | Payload late. |
| 51.0 | Can dogs eat gingerbread? Here's what the dog bakery sells instead. (the brief's example) | No "you", payload late. |

## Script and shots

One take of the game's Town Square on 2 Dec 2026, cloudy, by day, in the game's **phone layout** (most viewers play on a phone; there the stall stands beside the fountain, `FS_STALL.phone`, with its "Winter Stall" chip). Camera C1 (second version, 30 Nov review "no big blank areas"): **S 3.6** px a world unit, so the Square fills the frame: the fountain with its fairy lights on the left, Baker Bea's Winter Stall big (x 400..800, y 290..735) on the right, the shops and the town painter's easel up top, Noodle big on the open paving of the drawing's front (567 px long standing, his drawn box always within y 824..1114, 32 px or more under the fountain's basin; the ask's face is now the wink, as the curious "?" would rise into the basin's 28 px). Below the drawing the Square's paving goes on (its colour, its speckle, its own snow patches) and **the Square's own bench and planter stand near the camera under the card**, so the bottom is scene, not blank. One **review card** under Noodle (x 60..850, y 1146..1440): the game's own drawing (`PawArt.item`) and price on the left, the name, the game's lesson and Noodle's five crayon paws on the right.

| Starts | Beat | Noodle says | Card | Noodle |
|---|---|---|---|---|
| 0.10 s | hook | "Don't give your dog gingerbread. Give them these two instead!" (3.18 s) | Both treat drawings, "Winter Stall"; "Don't give your dog / gingerbread." + red "Give them these 2 instead!" (from frame 1) | Happy, facing the stall |
| 3.83 s | why | "Nutmeg and other baking spices, plus sugar or xylitol in some recipes, can make dogs ill." (5.99 s) | A red crayon no-sign, "No gingerbread"; the same line on three lines | Sits; **guilty** ("oops") at 1.2 s |
| 10.37 s | one | "One: Warm Carob Cup. Carob only looks like cocoa. Chocolate is poison to dogs!" (5.34 s) | **Warm Carob Cup**, 8 coins: "Carob only looks like cocoa. / Real chocolate is poison / to dogs." Five paws fill from 0.9 s | Sits; **yum** at 1.9 s |
| 16.26 s | two | "Two: Snowflake Oat Cookies. No macadamia nuts, they make dogs ill!" (4.36 s) | **Snowflake Oat Cookies**, 9 coins: "Oats, egg and pumpkin, baked plain. / No macadamia nuts: / they make dogs ill." Five paws | Stands; **hearts** at 1.2 s |
| 21.17 s | kennel | "And the Gingerbread Kennel? A look, not a snack." (2.61 s) | **Gingerbread Kennel**, 900 coins: "A look, not a snack. / Wood all the way through." No paws | Happy, then sits with a **pout** ("hmph") at 1.3 s |
| 24.33 s | ask | "Cup or cookies? Tell me below!" (1.77 s, card +0.6 s) | "Cup or cookies?" + red "Tell me below!", red crayon arrow down | **wink** |
| 27.30 s | end card | (music fades) | Standard end card, 2.5 s | |

Sound: the game's own Town Square music (`mods/pawaudio.js`, place `square`, cloudy, day) 11 dB under the voice; the game's coin chime on each price card (8, 9, 900), its xp sparkle when the paws fill, a soft tick on the other cards.

## Facts and sources (checked by `build_bakery.js` against origin/main d2929c18; the build stops if one changes)

| In the Reel | Source on main |
|---|---|
| **The gingerbread answer.** The game has **no gingerbread food** (FOOD has no "ginger" row; the build checks it). The line is the careful one: "Nutmeg and other baking spices, plus sugar or xylitol in some recipes, can make dogs ill." It stands on the game's own lessons: Sweet Potato Bones "Nutmeg and other baking spices stay in the kitchen, they make dogs ill."; Baked Pumpkin Wedges "Plain baked pumpkin, no spice and no sugar. Nutmeg is not for dogs."; Candy Corn Carrots "Real sweets can hold xylitol, which is poison for dogs." | `FOOD` in `game/src/00_core.js`. Not overstated: "can", "some recipes". |
| Baker Bea's Winter Stall stands in the Square from 1 Dec (Snow Days), with the Winter Lights 1 to 25 Dec | `festNow` / `wnAuto` in `00_core.js` (`snow: md >= '12-01' ...`, `lights: 12-01..12-25`); `fsAnyOn`, `fsKind`, `fsStallItems`, the label "Baker Bea's Winter Stall" and the phone spot in `game/src/26_festival.js`; `CHANGELOG.md` v2.8 Winter & New Year rows. The capture checks the running game on 2026-12-02 (Japan date): the stall sells Warm Carob Cup, Snowflake Oat Cookies and Snow Day Stew (not Pup Kinton, a New Year food). |
| **Warm Carob Cup, 8 coins**: "Carob only looks like cocoa. Real chocolate is poison to dogs." | `FOOD`: fest 'snow', price 8, tip "Carob is safe for dogs and only looks like cocoa. Real cocoa and chocolate are poison to them, so the mugs never get mixed up." `data.food.warm_carob_cup.n` / `.tip` in `game/i18n/en.json`. |
| **Snowflake Oat Cookies, 9 coins**: "Oats, egg and pumpkin, baked plain. No macadamia nuts: they make dogs ill." | `FOOD`: fest 'snow', price 9, tip "Rolled oats, egg and pumpkin, baked plain. Festive cookies often hide macadamia nuts, which make dogs wobbly and ill, so these have none." `data.food.snowflake_oat_cookies.*`. |
| **Gingerbread Kennel, 900 coins**: "A look, not a snack. Wood all the way through." | `HOUSES` in `00_core.js`: price 900, Bond 3, note "…A look, not a snack: it is wood all the way through." `data.houses.gingerbread_kennel.n`. It is a Winter Market home (not Bea's), so the card names no stall. |
| The drawings | `PawArt.item(name)` of main, saved by the capture. |
| Noodle's paws | His opinion, not a game number. |

House words: no "sell", no "breed", no em dash, no itch.io; the only website is doodledoggo.app on the end card. Noodle is a red-brown dachshund.

## How it was made, and the checks

- Captured from a fresh worktree of origin/main (d2929c18) with the test harness, the winter flags by the date (`prefs.wnTest`, fest auto), the Japan scenery on, on the **frozen page clock** (`frozen_clock.js`: freezeClock, stepClock(t0 + n x 1000/30) before every screenshot, releaseClock; frame n at n/30 + 0.0001). The game's timers were stopped for the take and the game drew the Square once (`facts.draws`). The camera drifts on a 3 px circle (one turn in 6 s).
- **Every frame (894)** passes `centreCheck()`, `safeCheck()`, `apartCheck()` at 28 px; the card and Noodle inside x 60..850, y 270..1440; Noodle's drawn box and the card 28 px or more from every prop in the frame (the fountain, the stall, the lamps, the planter, the bench, the banner, the easel).
- **checkFrames, one run per beat: doubled [] in all six** (second version). Medians 0.51 to 0.52, smallest changes 0.30 to 0.38. The only jumps are the card fade-ins in the first frames of a beat, the no-sign pop and the pout face coming on.
- Looked at 1x: key stills of every beat and the end card; the 10-still contact sheet of the final MP4.
- ffprobe: h264 1080 x 1920, 30/1 fps, 894 frames, 29.80 s; AAC 44.1 kHz stereo.
- Second version (30 Nov review): captured again with the bigger camera; the sound is the first cut's, copied unchanged (`AUDIO_FROM`, byte-identical AAC). Same hook, lines, voice and timing.

## Remake

```
git worktree add --detach <main> origin/main && cd <main> && node game/build.js && node game/harness.js merged
VO_LINES=brand/instagram/launch/bakery_reel/vo_bakery.json python3 brand/instagram/launch/friends_reel/vo_friends.py <kokoro dir> <vo dir> af_bella 1.1
NODE_PATH=$(npm root -g) node brand/instagram/launch/bakery_reel/capture_bakery.js <main> <caps dir> <vo dir>        # about 3 min
ART_ROOT=<main> CAPS=<caps dir> NODE_PATH=$(npm root -g) node brand/instagram/launch/bakery_reel/build_bakery.js <workdir> <vo dir>
```
