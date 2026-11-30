# "POV: your dog's first snow day" Reel (made 30 Nov 2026, for Thu 3 Dec)

Thursday's Reel of the owner's 30 Nov ask (Reels for Wed 2, Thu 3 and Fri 4 Dec, "You decide it with good hooks"). Noodle's first snow, in six stages, with the game's own faces, its snow pose, the dachshund's own snow lines and the Puffer Jacket's own warm-wear words. **English cut only. Nothing posted, nothing sent.** No cover, no captions, no RedNote cut yet. Files in `brand/instagram/launch/snow_reel/`; shared kit `brand/instagram/launch/dec_kit.js`.

| File | What |
|---|---|
| `doodle-doggo-first-snow.mp4` | The cut: 1080 x 1920, 30 fps, h264 + AAC stereo, **27.60 s (828 frames)**: 25.09 s of Reel, then the standard end card for 2.5 s ("Play free!", the logo, doodledoggo.app, Instagram @doodledoggo.app, X @doodledoggoapp, YouTube @DoodleDoggoApp). Each card = its line + 0.4 s, 0.15 s between beats. Mix at -16 LUFS. |
| `capture_snow.js` | The game footage and `plan()`. |
| `build_snow.js` | The cards, checks, sound, encode; stops if a fact below changed on main. |
| `vo_snow.json` | Noodle's lines (Kokoro af_bella 1.1x). |

## The hook

Scored with `python3 .claude/skills/ig-reel/hookscore.py` (19 options). Used: **"POV: your dog's first snow day. Don't miss stage 4."** **100.0 STRONG** (all five checks 100). True: stage 4 is the payoff, the dachshund's own snow line. Frame 1 shows Noodle big in the snow at the Lookout with the hook card.

| Score | Option | Why (not) |
|---|---|---|
| **100.0** | **POV: your dog's first snow day. Don't miss stage 4.** | **Used.** |
| 100.0 | POV: your dog's first snow day. Stage 4 is the worst. | Runner-up; "worst" is a bit negative for a cosy game. |
| 84.4 | POV: your dog's first snow day. Stage 4 is the belly. | Gives the joke away. |
| 81.6 | POV: your dog's first snow day, in 6 stages. Wait for stage 4. | Longer. |
| 81.4 | POV: your dog's first snow day, in 6 stages. | Less at stake. |
| 81.4 | POV: your dog's first snow day. Watch the belly. | Gives it away. |
| 81.4 | Watch your dog's first snow day in 5 stages. | Not POV. |
| 80.8 | Your dog's first snow day has 5 stages. Which one is yours? | Longer. |
| 77.8 | Your dog's first snow day, in 5 stages. | Less at stake. |
| 62.2 | POV: your dog meets snow for the first time. 5 stages. | Payload late. |
| 52.2 | POV: your dog's first snow day. (the brief's line as is) | Nothing specific. |
| 52.2 | Your dog's first snow day: sniff, sneeze, zoomies, regret. | Not specific enough. |
| 44.4 | Every dog's first snow day goes like this. | No "you". |

## The place

**Mt. Fuji Lookout (`fujihill`) in snow**, 2 Dec 2026, by day, desktop layout: the torii, the bench and the bare tree hung with the Winter Lights, stone lanterns, stepping stones, falling snow (Mt. Fuji itself is hidden in snow, as the game draws it; the Reel does not claim it). Maple Woods was tried first (the snowiest firs), but its gate and treeline stand where Noodle's tall poses go (the snow on his back in the cold pose, the proud star), so no framing kept him 28 px clear of them; the Lookout's front is open.

Layout (different from Wednesday's; second version after the 30 Nov review "no big blank areas"): the place up top drawn big (**S 3.0**: the torii with its lights, lanterns and stepping stones, or the bench with its lights and the sign), **one card on the open snow of its front** (x 60..850, y 695..920), Noodle big on the snow in front (feet y 1398, 567 px long standing; his drawn box always y 952..1417). Two cameras at the same height: C1 the bench and the sign, C2 the torii and its lanterns (cut at stage 4). Below the drawing the snow goes on (its colour, its speckle, its snow patches), and **the Lookout's own things stand near the camera**: a stone lantern right of Noodle (100 px or more from him), and along the bottom a stone lantern, the little hokora shrine and the bare tree with its jizo.

## Script

| Starts | Beat | Noodle says | Card | Noodle (the game's own art) |
|---|---|---|---|---|
| 0.10 s | hook | "POV: your dog's first snow day. Don't miss stage four!" (3.15 s) | "POV: your dog's / first snow day" + red "Don't miss stage 4!" | Stands, **surprised** ("!") |
| 3.80 s | 1 | "Stage one: the sniff test." (1.70 s) | Red badge 1, "The sniff test" | **sniff** pose, **curious** at 0.5 s |
| 6.05 s | 2 | "Stage two: achoo!" (1.35 s) | 2, "Achoo!" | **sneeze** face ("achoo!") |
| 7.95 s | 3 | "Stage three: zoomies!" (1.44 s) | 3, "Zoomies!" | happy, **zoomies** |
| 9.94 s | 4 | "Stage four: my belly is touching the snow. All of it. Help." (3.38 s) | 4, the line in quotes | cut to C2; the game's **cold** pose (snow on him, shivering) |
| 13.87 s | 5 | "Stage five: the Puffer Jacket. Warm, no shivering in the snow!" (3.80 s) | 5, **Puffer Jacket**, "Warm: no shivering / in the snow.", its drawing | the jacket goes on; **proud** ("ta-da!") at 1.3 s |
| 18.22 s | 6 | "Stage six: snow tunnels! I am a submarine now!" (2.89 s) | 6, the line in quotes | happy, **zoomies**, in the jacket |
| 21.66 s | ask | "Did your dog love or hate their first snow?" (2.23 s, card +0.6 s) | "Did your dog love or / hate their first snow?" + red arrow down | **curious** ("?") |
| 25.09 s | end card | (music fades) | standard end card, 2.5 s | |

Sound: the game's own music for the Lookout in snow (`mods/pawaudio.js` with the context the game's `audioPlace` sends there: place `fujihill`, day, snow) 11 dB under the voice; the game's sparkle sting when the jacket goes on; a soft tick on the other stage cards.

## Facts and sources (checked by `build_snow.js` against origin/main d2929c18)

| In the Reel | Source on main |
|---|---|
| Snow Days from 1 Dec (game date 2 Dec) | `festNow` / `wnAuto` in `game/src/00_core.js`; `CHANGELOG.md` v2.8 "Snow Days (1 Dec to end of Feb, by the date in Japan)". The capture checks the running game: Japan date 2026-12-02, the scene "Mt. Fuji Lookout, day, snow, winter", the dog labelled "Noodle the Dachshund, cold". |
| Stage 4: "My belly is touching the snow. All of it. Help." and the cold pose | `WX_LINES.dachs.snow` in `game/src/03_yard.js` and `data.wx_lines.dachs.snow` in `game/i18n/en.json`; the game says it when you tap a dachshund in the snow without warm wear (`renderDog('cold'); say(wxLine('snow'))`). `dogPoseNow`: outdoors in snow and not warm, the pose is `cold` (`tk-shiver`). |
| Stage 5: Puffer Jacket, "Warm: no shivering in the snow." | `CLOTHES` row in `00_core.js`: body, fest 'winter', Winter Market, 75 coins, Bond 1, perk "Warm: no shivering in the snow. A bright quilted puffer…"; it is in `WARM_WEAR` (v2.18.4) and on the Winter Market's clothes list (`49_market.js`). The capture checks the game counts Noodle warm only with it on (`isWarm` false before, true after). |
| Stage 6: "Snow tunnels! I am a submarine now!" | `WX_LINES.dachs.warm` / `data.wx_lines.dachs.warm`: what the game says when you tap a warm dachshund in the snow. |
| The faces (surprised, curious, sneeze "achoo!", zoomies, proud "ta-da!") | `EX_LIST` in `game/src/41_expressions.js`, drawn by PawArt expr. |
| Stages 1 to 3 | Noodle's own reactions with those faces and poses (the game's art); the order is ours. |

House words: no "sell", no "breed", no em dash, no itch.io; doodledoggo.app only on the end card. Noodle is a red-brown dachshund; the jacket is teal and pink.

## Checks

- Frozen page clock (`frozen_clock.js`), frame n at n/30 + 0.0001, the game's timers stopped, the Lookout drawn once in the take; the camera drifts on a 3 px circle; one camera cut (stage 4).
- **Every frame (828)** passes `centreCheck()`, `safeCheck()`, `apartCheck()` at 28 px; the card and Noodle inside x 60..850, y 270..1440; Noodle and the card 28 px or more from every prop in the frame (the torii, its two stone lanterns, the hokora, the momiji, the bench, the sign, the bowl, the lit tree, and the things copied near the camera).
- **checkFrames: doubled [] in all eight runs** (second version). Medians 0.22 to 0.64; smallest changes 0.08 to 0.25 (each above a tenth of its run's median). Jumps only at the card cuts (with the face or pose cue on the same frame), the jacket going on, the proud face, and the steps of the game's crayon pose animation (every 10 frames).
- Looked at 1x: stills of every beat, a 1x crop at 15.5 s, the 10-still contact sheet of the final MP4.
- ffprobe: h264 1080 x 1920, 30/1 fps, 828 frames, 27.60 s; AAC 44.1 kHz stereo.
- Second version: captured again with the bigger cameras; the sound is the first cut's, copied unchanged (byte-identical AAC). Same hook, lines, voice and timing.

## Remake

```
VO_LINES=brand/instagram/launch/snow_reel/vo_snow.json python3 brand/instagram/launch/friends_reel/vo_friends.py <kokoro dir> <vo dir> af_bella 1.1
NODE_PATH=$(npm root -g) node brand/instagram/launch/snow_reel/capture_snow.js <main> <caps dir> <vo dir>        # about 4 min
ART_ROOT=<main> CAPS=<caps dir> NODE_PATH=$(npm root -g) node brand/instagram/launch/snow_reel/build_snow.js <workdir> <vo dir>
```
