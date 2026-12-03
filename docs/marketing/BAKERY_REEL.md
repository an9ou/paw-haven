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

## v2: "1 Christmas cookie your dog should never eat" (made 2 Dec 2026)

The owner on 2 Dec 2026: "create it with fable, with good hook, the background can be more simple, now too much decoration on the background". **English cut only. Nothing posted, nothing sent.** No cover, no captions, no RedNote cut. The first cut (`doodle-doggo-gingerbread.mp4`) is kept.

| File | What |
|---|---|
| `doodle-doggo-gingerbread-v2.mp4` | The cut: 1080 x 1920, 30 fps, h264 + AAC stereo, **26.81 s (804 frames)**: 24.31 s of Reel, then the standard end card for 2.5 s. Each card stays up for its line + 0.4 s, 0.15 s between beats. Mix at -16 LUFS. |
| `capture_bakery_v2.js` | The game footage with the simple background, and `plan()`. |
| `build_bakery_v2.js` | The cards, the snowfall, the checks, the sound, the encode. Same fact checks as v1 (it stops if one changed on main). `CHECK=1`, `FRAMES=a-b`, `ONLY=stills`. |
| `vo_bakery_v2.json` | Noodle's lines (Kokoro af_bella 1.1x). |

### The hook

21 options scored with `python3 .claude/skills/ig-reel/hookscore.py`. Used: **"1 Christmas cookie your dog should never eat."** **100.0 STRONG**. It ties the old hook on the score and adds a curiosity gap: the card asks "Which one?" with a red "?" from frame 1, and the answer ("Gingerbread!", the red no-sign) lands on the word, 2.4 s in. It is true by the game's own lessons (the table of facts above); no numbers and no vet claims.

| Score | Option | Why (not) |
|---|---|---|
| **100.0** | **1 Christmas cookie your dog should never eat.** | **Used.** Opens a question. |
| 100.0 | Don't give your dog gingerbread. Give them these 2 instead. | The old hook: gives the answer away at once. |
| 93.8 | Never share gingerbread with your dog. Share these 2 instead. | Same shape as the old one. |
| 93.8 | Stop! Your dog can't have that gingerbread. Give these 2 instead. | Longer. |
| 88.0 | 1 bite of gingerbread your dog should skip. 2 treats to give instead. | Long. |
| 87.0 | Stop! Don't share that gingerbread with your dog. | No payoff promised. |
| 85.6 | Gingerbread is not for dogs. Here's why your dog can't have it. | |
| 84.4 | The 1 Christmas cookie your dog can't have, and 2 they can. | Weaker stakes. |
| 83.0 | Don't let your dog eat gingerbread this Christmas. Here's why. | |
| 80.0 | Your dog should never eat gingerbread. 2 treats to give instead. | |
| 79.4 | Your dog can't eat gingerbread. Here's why, and 2 treats they can. | |
| 67.4 | Your dog wants your gingerbread. Say no. Give these 2 instead. | Payload late. |
| 63.8 | Gingerbread can make your dog ill. Give these 2 treats instead. | |
| 63.8 | Nutmeg can make your dog ill. So no gingerbread. Give these 2. | |
| 62.2 | Your dog wants your gingerbread. Don't share it. | |
| 62.2 | Your dog wants your gingerbread. 3 reasons to say no. | Not true to the script. |
| 52.2 | Before you share gingerbread with your dog, watch this. | Nothing concrete. |
| 47.0 | This Christmas cookie isn't safe for your dog. (the brief's example) | Weak stakes on the scorer. |
| 46.6 | Your dog is begging for gingerbread. Say no, here's why. | |
| 45.2 | Your dog wants your gingerbread. Here's why they can't have it. (the brief's example) | Payload late. |
| 42.2 | Your gingerbread can make your dog ill. Here are 2 safe swaps. | |

"Vets see this every December" was not used: we have no source for it.

### The simple background

The same real place and date (the Town Square on 2 Dec 2026, Japan date, the phone layout, Baker Bea's Winter Stall up), now in snow weather, with everything but the stall taken out of the picture in the captured page:

- **Hidden:** the fountain and its fairy lights, both lamps, the bench, the planter, the tub (`#pack > .gr-prop`), the Ugly Sweater Contest banner, the town painter's easel, and 623 of the drawing's parts (the shop fronts and signs, the notice board, the run gate, the sun and clouds, the string of lights, the pigeons, the pegs, the paving stones and their lines).
- **Kept:** the game's own sky, horizon line and snowy ground with its speckle, six of the Square's own snow patches placed on the open snow (none within 28 px of the stall, the kennel, Noodle or the card), and the stall with its "Winter Stall" chip (x 236..674, y 290..734).
- **The kennel beat:** the game's own Gingerbread Kennel (`PawArt.house`) alone on the same snow, where the stall stood (the stall is back for the ask).
- **Added:** a gentle snowfall of 40 small flakes; a flake fades out before it reaches Noodle, the stall, the kennel or the card.
- **Noodle** is bigger: 614 px long standing (v1: 567), in the middle of the safe zone, his drawn box within y 798..1112, 64 px or more under the stall.

### Script and shots

| Starts | Beat | Noodle says | Card | Noodle |
|---|---|---|---|---|
| 0.10 s | hook | "One Christmas cookie your dog should never eat: gingerbread!" (3.21 s) | "1 Christmas cookie / your dog should / never eat", a red "?" ("Guess!"), "Which one?"; at 2.4 s the red no-sign pops ("No gingerbread") with a red "Gingerbread!" | Happy, hearts; **surprised** on the answer |
| 3.86 s | why | "Nutmeg and other baking spices, plus sugar or xylitol in some recipes, can make dogs ill." (5.99 s) | The no-sign stays; the same line on three lines | Sits; **guilty** ("oops") at 1.2 s |
| 10.40 s | one | "Give this instead: Warm Carob Cup. Carob only looks like cocoa!" (4.10 s) | **Warm Carob Cup**, 8 coins: "Carob only looks like cocoa. / Chocolate is poison to dogs." Five paws from 0.9 s | Sits; **yum** at 1.6 s |
| 15.05 s | two | "Or Snowflake Oat Cookies. No macadamia nuts!" (2.88 s) | **Snowflake Oat Cookies**, 9 coins: "No macadamia nuts: / they make dogs ill." Five paws | Stands; **hearts** at 1.0 s |
| 18.48 s | kennel | "And the Gingerbread Kennel? A look, not a snack." (2.61 s) | **Gingerbread Kennel**, 900 coins: "A look, not a snack. / Wood all the way through." The kennel stands on the snow | Happy, then sits with a **pout** ("hmph") at 1.3 s |
| 21.64 s | ask | "Cup or cookies? Tell me below!" (1.77 s, card +0.3 s) | "Cup or cookies?" + red "Tell me below!", red crayon arrow down | **wink** |
| 24.31 s | end card | (music fades) | Standard end card, 2.5 s | |

Tightened from v1 (29.80 s, over the 28 s limit) by 3 s: the "one" and "two" lines are shorter (the chocolate and "make dogs ill" lessons stay on the cards), and the ask holds 0.3 s less. The why, kennel and ask lines are v1's.

Sound: the game's own Winter Market Christmas tune (`mods/pawaudio.js`, place `fmarket`, fest `winter`, tune `xmas`) 11 dB under the voice; the game's coin chime on each price card, its xp sparkle when the paws fill, a soft tick on the answer, the why card and the ask.

### Facts

The same as v1 (the table above), checked again by `build_bakery_v2.js` against origin/main 434ef78a: no gingerbread food in `FOOD`; the nutmeg, baking-spice and xylitol lessons; Warm Carob Cup 8 coins and Snowflake Oat Cookies 9 coins, both Snow Days foods of Baker Bea's stall, on sale in the running game on 2026-12-02; the Gingerbread Kennel 900 coins, "A look, not a snack: it is wood all the way through." "Chocolate is poison to dogs." is the Warm Carob Cup tip shortened ("Real cocoa and chocolate are poison to them").

### Checks

- Captured from a fresh worktree of origin/main (434ef78a), game date 2 Dec 2026, on the **frozen page clock** (freezeClock, stepClock(t0 + n x 1000/30), releaseClock; frame n at n/30 + 0.0001). The game drew the Square once. The camera drifts on a 3 px circle (one turn in 6 s).
- **Every frame (804)** passes `centreCheck()`, `safeCheck()`, `apartCheck()` at 28 px and the new **`inkApartCheck()` at 12 px** (no text touching text; from `gta_reel/build_gta.js`, through the kit's new optional `window.extraCheck`); the card and Noodle inside x 60..850, y 270..1440; Noodle and the card 28 px or more from the stall and the kennel.
- **checkFrames, one run per beat: doubled [] in all six.** Medians 0.27 to 0.29, smallest changes 0.15 to 0.21 (lower than v1 because the background is plain). The jumps are the card fade-ins at each cut, the answer's pop, the face cues and the game's own pose step every 10 frames.
- Looked at 1x: the answer frame and the kennel frame; the 14 check stills; the 10-still contact sheet of the final MP4.
- ffprobe: h264 1080 x 1920, 30/1 fps, 804 frames, 26.80 s; AAC 44.1 kHz stereo.
- `dec_kit.js` changed by one line: `window.extraCheck` runs if a Reel's page defines it. The other December Reels do not, so their builds are unchanged.

### Remake

```
git worktree add --detach <main> origin/main && cd <main> && node game/build.js && node game/harness.js merged
VO_LINES=brand/instagram/launch/bakery_reel/vo_bakery_v2.json python3 brand/instagram/launch/friends_reel/vo_friends.py <kokoro dir> <vo dir> af_bella 1.1
NODE_PATH=$(npm root -g) node brand/instagram/launch/bakery_reel/capture_bakery_v2.js <main> <caps dir> <vo dir>        # about 3 min
ART_ROOT=<main> CAPS=<caps dir> NODE_PATH=$(npm root -g) node brand/instagram/launch/bakery_reel/build_bakery_v2.js <workdir> <vo dir>
```

## v2b: "Stop! Gingerbread can make your dog ill. Not these 2 treats." (made 2 Dec 2026, the fast second version)

The owner's 2 Dec ask ("with good hook, the background can be more simple, now too much decoration on the background", then "Speed it up"), made a second way, alongside v2, so the owner can pick. **English cut only. Nothing posted, nothing sent.** No cover, no captions, no RedNote cut.

| File | What |
|---|---|
| `doodle-doggo-gingerbread-v2b.mp4` | 1080 x 1920, 30 fps, h264 + AAC stereo, **25.24 s (757 frames)**: 22.74 s of Reel, then the standard end card for 2.5 s. -16 LUFS. |
| `build_v2b.js` | One script: `vo` (the voice), `capture` (the game footage, through `dec_kit.js`, unchanged), `build` (cards, checks, sound, encode). Stops if any fact changed on main. `ONLY=stills`, `CHECK=1`, `FRAMES=a-b`, `AUDIO_FROM`. |

**Hook** (`hookscore.py`, 29 options, curiosity and stakes; all true, no numbers or vet claims made up): **"Stop! Gingerbread can make your dog ill. Not these 2 treats." 100.0 STRONG**. It says the game's own careful line ("can make dogs ill") first, then holds back the payoff; both treats are on the card from frame 1. Next best: "Stop! Your dog can't have Christmas gingerbread. Here's why." 100.0, "Stop! Never share your Christmas gingerbread with your dog." 100.0, "Stop! Gingerbread can make your dog ill. These 2 treats won't." 93.8, "Stop! Never give your dog Christmas gingerbread. 2 treats instead." 93.8. (The first cut's hook also scores 100.0; the new one opens on the stakes.)

**Simple background.** The real Town Square of 2 Dec 2026 (origin/main 434ef78a, phone layout, by day, in snow), with everything that is not sky or snowy ground hidden in the rendered scene SVG: the shop fronts and their signs, the clock tower, the bunting and the fairy lights, the fountain, lamps, bench, planter, tub, the paving lines and ring, the Ugly Sweater banner, the painter's easel, Noodle's bowl and the stall's floating name chip. Left: the Square's own sky, its snowy ground with its paper grain and horizon line, and the game's own falling snow (the `.wxfx.snow` overlay, raised over the drawing; its densest layer left out). Baker Bea's Winter Stall stands **alone** on the snow (moved back towards the horizon so the sky shows above it), 488 px wide. The kennel beat cuts to the same view with the stall hidden and the game's own **Gingerbread Kennel** (`PawArt.house`, 520 px) alone on clean snow, then cuts back to the stall for the ask.

**Faster.** Same lines, voice and facts as the first cut except the hook, but Noodle reads at **Kokoro af_bella 1.3x** (was 1.1x) and each pause inside a line is cut to 0.15 s: 19.29 s of voice (was 23.25 s). Each card is its line + 0.4 s, 0.15 s between beats (the ask's extra 0.6 s is gone). Beats: hook 0.10, why 3.60, one 9.01, two 13.80, kennel 17.91, ask 20.60, end card 22.74. Music: the game's **Winter Market** music (`mods/pawaudio.js` place fmarket, fest winter, its Christmas tune), 11 dB under the voice; the coin chime on 8, 9 and 900, the xp sparkle on the paws, ticks on the no-sign and the ask.

**Noodle**: 582 to 620 px long standing (Q 2.6), on open snow, 28 px or more from the stall, the kennel and the card in every frame; the same poses and faces as the first cut (happy, guilty "oops", yum, hearts, pout "hmph", wink).

**Checks**: every frame (757) passes `centreCheck`, `safeCheck`, `apartCheck` (28 px), the safe zone x 60..850, y 270..1440, Noodle and the card 28 px from every prop, and `inkApartCheck` from `gta_reel/build_gta.js` (12 px between any two lines of text, widened from one text box to the whole card). The take is on the frozen page clock (frame n at n/30 + 0.0001), the camera sways 3 px on a 6 s circle. The game's falling snow is placed by each frame's time, not by its CSS loops: those loops end off their tiles, so in the first take the snow jumped once a loop (frame 90); now its fall speed is the game's and its sideways drift is one whole tile a loop. **checkFrames: doubled [] in all six runs**, medians 0.58 to 0.63, smallest changes 0.50 to 0.53; the only jumps are the cuts with their card fade-ins, the no-sign pop and the pout face. ffprobe: h264 1080 x 1920, 30/1, 757 frames, 25.24 s; AAC 44.1 kHz stereo. Looked at 1x: stills of every beat, the end card and a 10-still contact sheet of the MP4.

House words as the first cut: no "sell", no "breed", no em dash, no itch.io; doodledoggo.app only on the end card. Remake:

```
git worktree add --detach <main> origin/main && cd <main> && node game/build.js && node game/harness.js merged
node brand/instagram/launch/bakery_reel/build_v2b.js vo <kokoro dir> <vo dir>
NODE_PATH=$(npm root -g) node brand/instagram/launch/bakery_reel/build_v2b.js capture <main> <caps dir> <vo dir>        # about 3 min
ART_ROOT=<main> CAPS=<caps dir> NODE_PATH=$(npm root -g) node brand/instagram/launch/bakery_reel/build_v2b.js build <workdir> <vo dir>   # about 2 min
```

### v2b, second pass (3 Dec 2026): the owner picked v2b, with changes

Owner: "I want to use opus version, the background are more clear, but the snow falling can be snowflakes and less frequent, the background store and house can be larger, as it is too small now". The same file, `doodle-doggo-gingerbread-v2b.mp4`, was made again: **25.24 s, 757 frames**. The hook, voice, sound (copied byte for byte from the first v2b, `AUDIO_FROM`), timing, facts and cards are all unchanged. Captured from origin/main e450171b.

- **Snowflakes.** The game's falling-snow specks (`.wxfx.snow`) are hidden. The game's own crayon snowflake falls instead: `wnFlake` in `dogs/pawart_dogs.js`, the one on the Snowflake Snood, the Very Ugly Sweater and the Snowflake Wings (three crossing strokes with V tips; every fourth flake is the wonky kind). It is drawn in SVG as a white stroke over the game's ink. There are 18 flakes, 32 to 64 px across, each falling 34 to 58 px a second with a slow sway and turn. **5 to 13 are on screen at once (mean 9.1)**. Each flake is placed by the frame's time. It fades out near Noodle, the stall or kennel and the card, and is gone 10 px from their boxes, so no flake ever crosses them or the text.
- **Bigger stall and kennel.** The stall is drawn 1.26x its size in the Square: **612 x 514 px** (was 488 x 408). The kennel is fitted to the same box: **593 x 514 px** (was 473). Noodle is **580 px** long standing (Q 2.45). The layout from top to bottom is the stall at y 272..786, Noodle at y 817..1113 (his tallest pose), then the card at y 1146..1440.
  - The bigger art is as large as the safe zone allows. The stall's sign has words, so its top stays at y 270. Above Noodle's tallest pose (about 296 px) and the card (294 px) with 28 px gaps, that leaves 514 px of height. At the stall's own shape, that height means about 612 px wide. The asked 750 to 850 px would need the stall to rise into the top 270 px, or Noodle or the card to shrink.
- **Checks.** Every frame (757) passes `centreCheck`, `safeCheck`, `apartCheck` (28 px), the safe zone, the 28 px prop gaps and `inkApartCheck` (12 px).
  - **checkFrames: doubled [] in all six runs**, medians 0.40 to 0.57. The only jumps are the cuts with their card fade-ins, the no-sign pop and the pout face.
  - ffprobe: h264 1080 x 1920, 30/1, 757 frames; AAC stereo.
  - Looked at 1x: stills of every beat and the end card, and the 10-still contact sheet.

### v2b, third pass (3 Dec 2026): stall and kennel at the asked size

To reach the owner's sizes (the coordinator OK'd both levers):
- The stall's own painted sign is game art, so it may now rise above y 270, to as high as y 170. Our cards and words stay in 270..1440.
- The card is slimmer: **216 px** (y 1224..1440, was 294). The body text is one size smaller, the icon is kept, and the lines are still 12 px apart and centred. Each lesson now runs on two lines with the same words, only re-broken. The hook's middle line is one line: "Gingerbread can make your dog ill."

Sizes now:

| | Size | Frame position |
|---|---|---|
| **Stall** | **781 x 655 px** (1.6x its size in the Square) | x 64..845, y 210..865 |
| **Kennel** | **756 x 655 px** | the same box |
| Noodle | 580 px long standing, tallest pose 296 px | y 896..1192 |

The gaps are 31 px from the stall or kennel to Noodle, and 32 px from Noodle to the card. The snowflakes, hook, voice, sound, timing and facts are unchanged; 5 to 13 flakes are on screen at once (mean 8.0).

Checks:
- Every frame (757) passes the per-frame checks, including `inkApartCheck` at 12 px and the 28 px prop gaps.
- **checkFrames: doubled [] in all six runs**, medians 0.43 to 0.57. The only jumps are the cuts with their card fade-ins, the no-sign pop and the pout face.
- ffprobe: h264 1080 x 1920, 30/1, 757 frames, 25.24 s.
- Looked at 1x stills, all six card designs and the 10-still contact sheet.

### v2b RedNote cut (3 Dec 2026): `doodle-doggo-gingerbread-v2b-rednote.mp4`

The owner approved v2b ("Good") and asked for the RedNote version. The English MP4 is unchanged; there is no cover or caption yet (not asked). **32.78 s, 983 frames**, 1080 x 1920, 30 fps, h264 + AAC stereo, -16 LUFS. Made with `REDNOTE=1 node build_v2b.js vo|capture|build` (the capture switches the game to zh-Hans and reloads the save, as `tier_reel` does), from origin/main e450171b.

- **Voice.** Noodle in Mandarin: `vo_bakery_v2b_zh.json`, zf_073 at 1.0x through `../friends_reel/vo_friends_zh.py` (Kokoro v1.1-zh). Pauses inside a line are cut to 0.18 s, for 26.83 s of voice. The lines:
  - 停！姜饼可能让狗狗生病。给它这两样吧！
  - 肉豆蔻和其他烘焙香料，还有有些配方里的糖或木糖醇，都会让狗狗不舒服。
  - 暖暖角豆饮！角豆只是看起来像可可，巧克力里有狗狗受不了的可可碱！
  - 雪花燕麦饼干！夏威夷果会让狗狗没力气、发抖，这里一颗都没有！
  - 那姜饼狗屋呢？只是好看，不能吃！
  - 杯子还是饼干？评论区告诉我！
- **Subtitles.** At most 14 characters, timed by each part's share of its line, in a cream pill at y 1600 under the card.
- **The game's zh-Hans words.** The build checks every one and stops if one changes:
  - 暖暖角豆饮, 雪花燕麦饼干, 姜饼狗屋 and 金币 (8金币, 9金币, 900金币);
  - 冬日摊位 and 面包师贝亚 (the stall's name, from 面包师贝亚的冬日摊位);
  - every clause of the card lessons is a piece of the game's own zh lesson:
    - 角豆对狗狗是安全的，只是看起来像可可。巧克力里有狗狗受不了的可可碱。
    - 节日饼干里常常藏着夏威夷果，会让狗狗没力气、发抖，所以这里一颗都没有。
    - 只是好看，不能吃：里里外外都是木头。
  - the why card rests on the game's zh lessons: 肉豆蔻和其他烘焙香料会让狗狗不舒服 (Sweet Potato Bones), 不放糖 (Baked Pumpkin Wedges), 木糖醇 (Candy Corn Carrots).
- **Our own words.** The hook card reads 停！ / 姜饼可能让狗狗生病。 / 给它这2样吧！. The ask card reads 杯子还是饼干？ / 评论区告诉我 with the red crayon arrow down as the 👇. The why card's label is 不吃姜饼.
- **The stall's painted words.** The game draws them in English in every language ("Winter Stall", "Baker Bea's", "Warm treats"). The capture writes them in the game's zh words instead: 冬日摊位, 面包师贝亚, 暖暖的 / 零食 (from fest.winter_blurb). They are set in LXGW WenKai, sized to the English words' place; any other Latin word on the stall stops the capture (the carob mugs' drawn "C" excepted).
- **Faces.** The game's "oops", "yum!" and "hmph" faces draw English words, so this cut uses word-free faces: standing surprised (why and kennel) and the happy pose (Warm Carob Cup).
- **Layout.** No safe zone, a 50 px margin:
  - stall 900 x 756 px (x 90..990, y 90..846);
  - kennel 873 px wide, the same box;
  - Noodle 615 px (Q 2.6, y 876..1190), 31 px under the stall;
  - card 900 x 294 px (y 1223..1517);
  - subtitles at y 1562..1638;
  - the game's crayon snowflakes as in v2b, 46 falling for 4 to 14 on screen (mean 8.7), each fading 10 px from Noodle, the stall or kennel, the card and the subtitles.
- **End card.** The RedNote end card (logo, 治愈系蜡笔狗狗游戏, 搜 Doodle Doggo App) is centred on (540, 960). There is no link, domain, @, handle, QR or platform name. The build fails on any RN_BAN word, including 链接 网址 官网 二维码 扫码 下载 私信我 加我 主页链接 戳 发帖 快拍 帖子, in our words, the voice and every word the captured game shows.
- **Checks.**
  - Every frame (983) passes `centreCheck`, `apartCheck` (28 px), `inkApartCheck` (12 px), the 50 px margin and the 28 px prop gaps, on the frozen page clock.
  - **checkFrames: doubled [] in all six runs**, medians 0.52 to 0.65. The jumps are the cuts with their card fade-ins, the no-sign pop, the face cues and one subtitle change (frame 70).
  - Looked at 1x stills and the 10-still contact sheet.

### v2b covers (3 Dec 2026)

Both covers are made by `build_v2b.js` in `cover` mode, each over its own layout capture (`COVER=1`: the Square simplified as in the Reel, on RedNote with the stall's words in the game's zh). The MP4s are unchanged; the captions are being written separately.

- **English: `bakery_reel/gingerbread-cover.jpg`** (1080 x 1920).
  - **Headline card:** a red crayon no-sign, red "STOP!", "No gingerbread for dogs" and the careful small line "It can make them ill."
  - **Picture:** Baker Bea's Winter Stall alone on the snow (489 x 410 px) and Noodle happy (582 px).
  - **Treats:** a "Give these 2 instead!" pill, then the two treats in white bubbles with the game's drawings, Warm Carob Cup and Snowflake Oat Cookies.
  - **Snowflakes:** ten of the game's crayon snowflakes in the open sky and snow.
  - **Key area:** everything key sits inside y 250..1670.
- **RedNote: `brand/rednote/rednote-28-gingerbread.jpg`** (1080 x 1440, the 3:4 middle of the same page, y 240..1680).
  - **Words:** 停！ / 姜饼别给狗狗吃 / 可能会让狗狗不舒服 (the game's zh wording), the pill 给它这2样吧, and the tiles 暖暖角豆饮 and 雪花燕麦饼干, all in LXGW WenKai.
  - **Stall:** its painted words are 冬日摊位, 面包师贝亚 and 暖暖的零食.
  - **Ban list:** the RedNote ban list is checked on every word; there is no link, domain, handle, QR or app name.
- **Checks on both:**
  - `centreCheck`;
  - every line's ink inside its own box;
  - `inkApartCheck` at 12 px;
  - `apartCheck` at 28 px between the headline card, the stall, Noodle, the pill and the two tiles;
  - every snowflake 28 px from them.
  - Looked at both at 1x.
