# Quiet time Reel (v2.35): "Don't wake the dog."

Owner, 9 Dec 2026: "Render 1. With high score hook and content". Planned by the Marketing planner (Fable), rendered by an Opus agent.
English cut only. No RedNote cut, cover or captions yet (they come after the owner approves this English cut).

- **File:** `brand/instagram/launch/quiet_reel/doodle-doggo-quiet-time.mp4` (1080 x 1920, 30 fps, 26.37 s, 791 frames, h264 + AAC).
- **Scripts:** `quiet_reel/capture_quiet.js` (the game footage and the timeline), `quiet_reel/build_quiet.js` (voice, cards, checks, sound, encode),
  `quiet_reel/vo_quiet.json` (the voice lines). They use `dec_kit.js`, `frozen_clock.js`, `centre_text.js` and `brand/kids/endcard.js`, all unchanged.
- **Dog:** Noodle the dachshund (`dachs`), the game's own drawing.

## Hook

Scored with `.claude/skills/ig-reel/hookscore.py` by the planner. We used the top one as it is.

| Score | Hook | Used |
|---|---|---|
| 94.8 STRONG | Don't wake the dog. Study for 25 minutes instead. | yes (frame 1, card and voice) |
| 87.0 | Bet you can't study 25 minutes without waking this dog. | |
| 84.4 | Can't focus? Let your dog nap next to you for 25 minutes. | |
| 84.4 | 25 minutes. No phone. Just you and a napping dog. | |
| 81.4 | Free focus timer: your dog naps beside you for 25 minutes. | |

## Script (voice: Kokoro af_bella at 1.1, pauses inside a line cut to 0.15 s)

| Beat | Starts | Voice | Card under Noodle | Above Noodle (the game) |
|---|---|---|---|---|
| hook | 0.10 s | Don't wake the dog. Study for twenty-five minutes instead. | a "shh" sticker; **Don't wake the dog.** / Study for 25 minutes instead. | the ring clock at 25:00, ticking on in real time; Noodle asleep, the Zzz |
| pick | 3.61 s | Pick fifteen, twenty-five or fifty minutes. | **Pick 15, 25 or 50 minutes.** | a card of the start sheet: "Noodle naps beside you while you study or work. Music, a clock, and nothing else." (`qt.lead`), 15 min / 25 min / 50 min (`qt.min`, 25 pressed), Start 25 min (`qt.start_n`) |
| clock | 6.39 s | A big crayon clock you can read from across the desk. Dim the screen, and keep just the music. | A big crayon clock you can read / from across the desk. Then **Dim the screen and keep** / just the music | the real ring clock running 250x (the ring fills to about half), then the game's Dim: the dark veil, grey digits, "Tap to brighten", the clock at 1x |
| dreams | 11.99 s | And your dog dreams. Twelve dreams to collect in the Dream book. | **And your dog dreams.** / 12 dreams to collect in the Dream book | a closer view; the game's dream bubbles rise one at a time, each with its words in a pill: "the moon, but it is a ball", "one sock (where is the other one?)", "the rubber chicken, giving a speech" |
| stop | 15.72 s | Stop whenever you like. Every finished five minutes still counts. | **Stop whenever you like.** / Every finished 5 minutes still counts. | the run ends (the game's own end); Noodle yawns, stretches, is happy (hearts); a card of the done card: "Quiet time done", "Noodle wakes up, stretches, and is glad you are here. 25 minutes together.", a heart and "a little Bond" |
| jar | 19.43 s | Collect all twelve for the Dream Jar. | **Collect all 12 for the Dream Jar.** | a card with the Dream Jar (lit) and "It glows softly after dark." |
| ask | 21.88 s | What would your dog dream about? | What would your dog / **dream about?** with the red crayon arrow (in place of the 👇 emoji) | Noodle sits, curious; an empty dream bubble with the Dream book's pencil question mark |
| end | 23.87 s | (music fades) | the standard end card: Play free!, the logo, doodledoggo.app, Instagram, X, YouTube (2.5 s) | |

## Shot table

| Shot | Camera | What is in it |
|---|---|---|
| C1 (hook, pick, clock, stop, jar, ask) | the living room, 3.1 px a world unit | the striped wallpaper, the string of lights along the top, the floor lamp (the evening light), the plank floor, the pink rug; the ring clock card 640 px (its drawn paper about 608 x 610 px) in the safe zone; Noodle asleep about 647 px long on open floor |
| D (dreams) | the same room, a little closer, 3.4 px a world unit, no lamp | Noodle asleep facing left, the dream bubble 556 px wide (its drawn cloud about 545 px), the dream words above it |

- **Scene:** the game's Cozy House living room (`qt.where_in` Inside) on Wed 9 Dec 2026 (Japan date), at dusk, phone layout, from a fresh
  worktree of origin/main (2b17e156). A real 25-minute quiet time runs in it, started with `window.__paw.qt.start(25, 'house')`.
- **Hidden in the rendered scene** (owner, 2-3 Dec: simple and clear): the bookshelf, the window with its curtains and frames, the
  picture frames, the kitchen corner, the sofa, the plant, the ball, the slipper, the small star and music note, the bowl, the bed and
  the room's decor layer. Kept: the wallpaper, the light string and its glow, the floor lamp, the skirting, the floor (carried on below
  the drawing with its own planks), the rug.
- **The running screen** (`#qtLayer`) is the game's own: only its place and size change by CSS. Its label, Pause and Wake up buttons and
  the phone hint are hidden. The ring and digits are what the game draws for that minute (the run's time is set every frame with the
  game's test offset `__paw.qt.now`).
- **Dreams:** the game's own `qtBubble` (bubble art, dream art, its rise animation). The Reel picks which dream by giving the game's own
  pick a one-dream book on the bubble's first frame. The dream bubble's drawn size and place are set by CSS.
- **The end:** the game's own `qtEnd` (the run's clock moved to its end, the game's tick ends it): 25 minutes, 5 raw Bond (15 on a
  plain dog's meter, x3), a nap, the last dream the rubber chicken, coins unchanged (checked from the capture).
- **Motion:** every frame on the frozen page clock (freezeClock, stepClock at exactly 1000/30 ms, releaseClock), the 0.0001
  frame-index nudge, the camera's 3 px drift. During the run the game holds the dogs' crayon line boil (65_quiet.css), so the capture
  holds it too. The Dim's veil fades in over 0.3 s (the game switches it at once).

## Sound

- Voice as above (`vo_quiet.json`, through `friends_reel/vo_friends.py`).
- Music: the game's own quiet-time music, the context the game sets while the run is on inside (`place: 'journal'`, the calm style,
  dusk, recorded by the capture), rendered with `mods/pawaudio.js`, 11 dB under the voice, fading under the end card.
- Effects: the game's Bond pluck when the heart shows; three soft ticks (the 25 press, Start, the ask).

## Fact sources (all checked against origin/main by `build_quiet.js`: the build stops if one changes)

| Fact | Source |
|---|---|
| 15, 25 or 50 minutes; 1 Bond a finished 5 minutes; 10 raw Bond a Japan day; the 5-minute break | `game/src/62_quiet.js` `QT_LENS`, `QT_STEP`, `QT_BOND_DAY`, `QT_BREAK`; `V235.md` 5 |
| No coins (no addCoins, no coinFly) | `62_quiet.js`; `V235.md` 0.2; `docs/design/quiet-time.md` 5 |
| "Every finished 5 minutes still counts", "Stop whenever you like" | `nw.v235.kind`; `qtDoneMin`, `qtGifts` |
| "A big crayon clock you can read from across the desk", the dim screen with just the music | `nw.v235.clock`; `qt.dim`; `65_quiet.css` `.qt-veil` |
| "12 dreams to collect in the Dream book"; the three dreams' words | `nw.v235.dreams`; `qt.dr_moonball`, `qt.dr_sock`, `qt.dr_chicken`; `QT_DREAMS` |
| The start sheet's words | `qt.lead`, `qt.min`, `qt.start_n` |
| The done card's words | `qt.done_title`, `qt.done` |
| A little Bond, not unlimited | `qt.bond_full` exists ("Today's quiet-time Bond is all given..."); the Reel never gives a number |
| Dream Jar, "It glows softly after dark." | `data.hm_decor.dream_jar.n` / `.story`; `qt.jar`; `world/pawart_world_q.js` `qtjar` |
| Where to find it: the phone More tray, the Care tray, the top bar on a computer | `V235.md` 2; `docs/design/quiet-time.md` (not on screen in this cut) |
| Art: ring clock, bubble, dreams, jar, no words in the art | `world/pawart_world_q.js` |
| Never the tomato-timer trademark word | `V235.md` 0.5 (checked in the game file and in every word of the Reel) |

Words checked by the build: no em dash, no "breed" as a verb, no itch.io or other link, no trademark timer word, no "coin", no
productivity claim ("study better" and the like).

## Checks (every frame)

centreCheck, safeCheck (x 60..850, y 270..1440 for our words and cards), apartCheck 28 px (Noodle, every card, the ring clock, the dream
bubble, the dream words), inkApartCheck 12 px (text never touches text, whole overlay), the Zzz 28 px clear of every card, the clock and
the bubble and apart from Noodle, Noodle and every card 28 px clear of the floor lamp, the clock and the bubble, Noodle on the floor.
checkFrames on every run: see the render notes below.

## checkFrames (frozen_clock.js, on the finished MP4; each run from 3 frames after its cut to 2 before the next)

| Run | Frames | Median | Smallest | Doubled | Jumps |
|---|---|---|---|---|---|
| hook | 4..105 | 0.22 | 0.12 | none | 33 (the digits tick to 24:59) |
| pick | 110..188 | 0.26 | 0.09 | none | the start sheet and its buttons popping in, 25 pressed, Start |
| clock, time-lapse | 193..276 | 0.79 | 0.55 | none | none |
| clock, dimmed | 290..356 | 0.19 | 0.01 | 25 flagged (under 10 % of the median) | none |
| dreams | 361..468 | 0.52 | 0.23 | none | the three bubbles, the cut |
| stop | 473..579 | 0.20 | 0.12 | none | the cut, the done card, the pose changes, the Bond heart, the dog's line boil |
| jar | 584..653 | 0.20 | 0.15 | none | the cut, the dog's line boil (3 steps a second, the game's own) |
| ask | 658..714 | 0.22 | 0.13 | none | the cut, the bubble, the line boil |

The dimmed run is the game's Dim: a near-black veil over the room, only the grey digits change (once a second), so the camera's 3 px
drift shows at a tenth of its contrast. Its source frames were checked before the encode: no two are the same (every one differs from
the next in at least 15,448 pixels). ffprobe: h264 1080 x 1920, 30/1, 791 frames, 26.37 s; AAC 26.37 s.

## Render notes

- Contact sheet (10 stills): in the render agent's scratchpad (`quiet_contact.jpg`).
- To re-render part of it: `FRAMES=a-b ART_ROOT=<main> CAPS=<caps> NODE_PATH=$(npm root -g) node build_quiet.js build <workdir> <vo>`
  (keeps the sound).
