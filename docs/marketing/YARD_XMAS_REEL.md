# "Rate Noodle's Christmas yard" Reel (made 30 Nov 2026, for Fri 4 Dec)

Friday's Reel of the owner's 30 Nov ask (Reels for Wed 2, Thu 3 and Fri 4 Dec, "You decide it with good hooks"): a before/after build of Noodle's yard for Christmas with the Winter Market's things, each popping in on a beat with its real name. **English cut only. Nothing posted, nothing sent.** No cover, no captions, no RedNote cut yet. Files in `brand/instagram/launch/yard_xmas_reel/`; shared kit `brand/instagram/launch/dec_kit.js`.

| File | What |
|---|---|
| `doodle-doggo-christmas-yard.mp4` | The cut: 1080 x 1920, 30 fps, h264 + AAC stereo, **29.10 s (873 frames)**: 26.60 s of Reel, then the standard end card for 2.5 s ("Play free!", the logo, doodledoggo.app, Instagram @doodledoggo.app, X @doodledoggoapp, YouTube @DoodleDoggoApp). Each card = its line + 0.4 s, 0.15 s between beats. Mix at -16 LUFS. |
| `capture_yard.js` | The game footage and `plan()`. |
| `build_yard.js` | The card, checks, sound, encode; stops if a fact below changed on main. |
| `vo_yard.json` | Noodle's lines (Kokoro af_bella 1.1x). |

## The hook

Scored with `python3 .claude/skills/ig-reel/hookscore.py` (26 options). The brief's "Rate Noodle's Christmas yard 1 to 10" scores only 47.0 (no "you", nothing at stake). Used: **"Your dog's yard vs Noodle's Christmas yard. Don't lie: 1 to 10?"** **83.0 STRONG**. It keeps the 1-to-10 rating, and frame 1 shows the payoff: the finished Christmas yard (the yard then goes back to how it started and is built again).

| Score | Option | Why (not) |
|---|---|---|
| **83.0** | **Your dog's yard vs Noodle's Christmas yard. Don't lie: 1 to 10?** | **Used.** |
| 80.8 | Your dog's yard vs Noodle's Christmas yard. Rate it 1 to 10. | Runner-up. |
| 80.8 | Your dog's yard vs Noodle's Christmas yard: 1 to 10? | |
| 80.8 | Rate your dog's Christmas yard vs Noodle's, 1 to 10. | |
| 80.8 | Your yard vs Noodle's Christmas yard. Be honest: 1 to 10? | |
| 79.4 | Your dog's yard vs Noodle's Christmas yard. Be honest: 1 to 10? | |
| 79.4 | Rate your dog's Christmas yard? First rate Noodle's, 1 to 10. | |
| 77.2 | Rate my dog's Christmas yard 1 to 10. Don't miss the kennel. | First person, payload late. |
| 68.2 | Don't scroll: rate my dog's Christmas yard 1 to 10. | "Don't scroll" is a dealbreaker. |
| 51.2 | Rate my dog's Christmas yard 1 to 10. | Nothing at stake. |
| 47.0 | Rate Noodle's Christmas yard 1 to 10. (the brief's title) | No "you". |
| 44.2 | Rate Noodle's Christmas yard 1 to 10. It started as a cardboard box. | Long, no "you". |

The ask at the end is the brief's: "Be honest: 1 to 10?" with a red crayon arrow down.

## Script and shots

One take of Noodle's **Home Yard on 2 Dec 2026 in snow** (Snow Days: Pip's two snowdrifts and the snow heap; the Winter Lights on the fence and the house), by day, desktop layout. **Second version (30 Nov review "the yard must fill the frame"):** the yard is drawn big and the camera **cuts to each thing as it pops in** (S 2.0, the thing in the middle; the fairy lights hang on the fence, so their shot is S 1.5 to keep them under y 270); the hook, the show and the ask are a **wider shot of the whole yard** (S 1.0; past the drawing's right edge its sky and snowy lawn go on, and its bare tree runs on as the game draws it). Every camera keeps the snow heap's foot at frame y 854, so Noodle stands big on the snow in front (feet y 1158, 566 px long standing, his top always 30 px or more under the heap). The card is **under Noodle** (x 60..850, y 1210..1440): with the yard this big its clouds and fence leave no sky band in the safe zone. The yard's own snowy bushes and planter stand near the camera, one right of Noodle and two rows under the card, so no part of the frame is blank. Noodle wears the **Very Ugly Sweater** (warm wear from Baker Bea's Winter Stall), so in the snow he is warm, not shivering; with a warm dog in snow the game also draws its own little snowman on the garden bed.

**How the things got there:** each was bought the way the Winter Market's buy does it (`fmBuy`: a decoration goes out at the game's own free spot, `hoFreeSpot`; the kennel goes in `S.inv.houses` and "Move in" sets `S.house`), in the Reel's order; then each was moved the way a player arranges the yard (the game's own move with its clamp, `__paw.ho.move`), so all sit inside the safe zone and clear of each other. Free spots and moves are in the capture's `facts.json` (`spots`).

| Starts | Beat | Noodle says | Card | Yard / Noodle |
|---|---|---|---|---|
| 0.10 s | hook (wide) | "Your dog's yard versus Noodle's Christmas yard. Don't lie: one to ten?" (4.41 s) | "Your dog's yard vs / Noodle's Christmas yard." + red "Don't lie: 1 to 10?" | The **finished** yard; Noodle happy |
| 5.06 s | kennel (on the house) | "It started as a box. Then: the Gingerbread Kennel!" (3.13 s) | "It started as / a Cardboard Box" (its drawing), seven empty stars; at 1.25 s **Gingerbread Kennel**, "900 coins · Winter Market", one star | The yard **as it started**: the Cardboard Box, nothing out. The kennel pops in at 1.25 s; Noodle sits, then **wink** |
| 8.74 s | fir | "A Felt Fir Tree. Real needles can upset a dog's tummy!" (3.27 s) | **Felt Fir Tree**, 140 coins · Winter Market | pops in; **hearts** |
| 12.56 s | lantern | "A Star Lantern!" | **Star Lantern**, 110 coins | pops in; **blep** |
| 14.08 s | presents | "A Present Pile. Empty. I checked." | **Present Pile**, 90 coins | pops in; **hearts** |
| 16.86 s | snowman | "A Yard Snowman!" | **Yard Snowman**, 120 coins | pops in; **blep** |
| 18.32 s | lights | "Candy-Cane Fairy Lights!" | **Candy-Cane Fairy Lights**, 100 coins | pop in on the fence; **hearts** |
| 20.17 s | sled | "And a Red Wooden Sled!" | **Red Wooden Sled**, 110 coins | pops in; **blep** |
| 21.84 s | show (wide) | "Ta-da! My Christmas yard!" | "Noodle's Christmas yard" + "7 things, 1,570 coins", seven gold stars | Noodle turns to us, happy, **hearts** (the proud "ta-da" star would rise into the snow heap's 28 px) |
| 24.04 s | ask (wide) | "Be honest: one to ten?" (card +0.6 s) | "Be honest:" + red "1 to 10?", red arrow down | **wink** |
| 26.60 s | end card | (music fades) | standard end card, 2.5 s | |

Each pop is a small bounce from the thing's foot (0.6 s), frame-stepped on the frozen clock, in its own shot (a cut on the beat); a gold crayon star fills on the card for each thing in the yard.

Sound: **the Winter Market's Christmas tune** (`mods/pawaudio.js` `wxmas`, v2.33.2 "Sleigh bells": place `fmarket`, fest `winter`, tune `xmas`) 11 dB under the voice; the game's xp sparkle on every pop and its sparkle sting on the show.

## Facts and sources (checked by `build_yard.js` against origin/main d2929c18)

| In the Reel | Source on main |
|---|---|
| Snow Days on 2 Dec; the Winter Market open (23 Nov to 31 Dec 2026) | `festNow` / `wnAuto` in `game/src/00_core.js`; `FM_MARKETS` winter `win(2026)` in `game/src/49_market.js`. The capture: Japan date 2026-12-02, "Your yard, day, snow, winter", Pip's snowdrifts. |
| **Gingerbread Kennel, 900 coins** | `HOUSES` in `00_core.js` (price 900, Bond 3); the Winter Market's `homes` list; `data.houses.gingerbread_kennel.n`. The yard draws `S.house` (`03_yard.js` `houseG`); the capture checks "Dog house: Gingerbread Kennel". |
| **Cardboard Box** (how it started) | `HOUSES`: price 0, every dog's first home; `data.houses.cardboard_box.n`. The capture checks the house before the move-in was the box, with nothing out. |
| **Felt Fir Tree 140, Star Lantern 110, Present Pile 90, Yard Snowman 120, Candy-Cane Fairy Lights 100, Red Wooden Sled 110** (total with the kennel 1,570) | `HM_DECOR` in `game/src/03_yard.js` (the five Winter Market decorations, fest 'winter'; the sled, fest 'snow', also at Baker Bea's stall). All six are on the Winter Market's `decor` list in `49_market.js`. |
| "Real needles can upset a dog's tummy!" | The Felt Fir Tree's story: "Felt, because real fir needles can upset a dog's tummy." |
| "Empty. I checked." | The Present Pile's story: "They are empty, but every dog checks, every single day." |
| How a bought decoration goes out | `fmBuy` in `49_market.js`: `S.decor[it.n] = { got, out: true, at: hoFreeSpot(it.n) }`. Moves: `__paw.ho.move` (`28_home.js`, `hoClamp`). |
| Very Ugly Sweater is warm | `CLOTHES`: fest 'snow', 65 coins, perk "Warm: no shivering in the snow…"; in `WARM_WEAR`. The capture checks `isWarm` true. |
| The Christmas tune | `wxmas` and `MK_BASE` in `mods/pawaudio.js`; `CHANGELOG.md` v2.33.2 Sleigh bells. Not compared to any song. |
| The drawings on the card | `PawArt.item(name)` of main; the Cardboard Box has no item drawing, so the card uses the yard's own house drawing of it (`PawArt.house`). |

House words: no "sell", no "breed", no em dash, no itch.io; doodledoggo.app only on the end card. Noodle is a red-brown dachshund in a red and green sweater.

## Checks

- Frozen page clock (`frozen_clock.js`), frame n at n/30 + 0.0001, the game's timers stopped, the yard drawn once in the take (the game redraws only the dog house when Noodle's pose changes, as the dog and the house sort together; the capture keeps it in its pop wrapper, 11 times, `facts.end.rewrap`). The camera drifts on a 2 px circle; it cuts only on beats (one camera a thing).
- **Every frame (873)** passes `centreCheck()`, `safeCheck()`, `apartCheck()` at 28 px; the card and Noodle inside x 60..850, y 270..1440; Noodle and the card 28 px or more from every prop in the frame (the house, the seven things, the mailbox, the bushes, the planter, the game's snowman, the snowdrifts and the snow heap, the clouds, sun, smoke and roof in the sky). Every thing that pops (the kennel and the six decorations) sits inside the safe zone in the wide shot and in its own shot.
- **checkFrames: doubled [] in all ten runs** (second version). Medians 0.38 to 0.50; smallest changes 0.13 to 0.36. Jumps only at the camera and card cuts with their pops and face cues, and the kennel's pop.
- Second version: captured again with the new cameras; the sound is the first cut's, copied unchanged (byte-identical AAC). Same hook, lines, voice, timing and facts.
- Looked at 1x: stills of every beat, 1x crops at 23.0 s, the 10-still contact sheet of the final MP4.
- ffprobe: h264 1080 x 1920, 30/1 fps, 873 frames, 29.10 s; AAC 44.1 kHz stereo.

## Remake

```
VO_LINES=brand/instagram/launch/yard_xmas_reel/vo_yard.json python3 brand/instagram/launch/friends_reel/vo_friends.py <kokoro dir> <vo dir> af_bella 1.1
NODE_PATH=$(npm root -g) node brand/instagram/launch/yard_xmas_reel/capture_yard.js <main> <caps dir> <vo dir>        # about 4 min
ART_ROOT=<main> CAPS=<caps dir> NODE_PATH=$(npm root -g) node brand/instagram/launch/yard_xmas_reel/build_yard.js <workdir> <vo dir>
```
