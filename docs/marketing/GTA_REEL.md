# "Grand Theft Sock" Reel: the owner's GTA 6 joke (30 Nov 2026)

The owner (30 Nov 2026): "Today i want a gta6 theme reels, as i played gta6 for few days and didnt post thing in the social media, i would like to make a joke and try to follow the trend." A wholesome parody in the owner's own voice: sorry for the quiet days, the owner was playing GTA 6, and meanwhile Noodle pulled off his own "crime": one sock off the washing line. **English cut only**: no RedNote cut, no cover and no captions yet (they wait for the owner's OK on this cut). **Nothing posted.** Files in `brand/instagram/launch/gta_reel/`.

| File | What |
|---|---|
| `doodle-doggo-gta-joke.mp4` | English: Instagram Reels, YouTube Shorts, X, TikTok. 1080 x 1920, 30 fps, h264 + AAC stereo 44.1 kHz, **22.60 s (678 frames)**: 20.10 s of Reel, then our standard end card for 2.5 s (`brand/kids/endcard.js` `endCard('tall', handles(), LOGO_INNER)`: the logo, doodledoggo.app, Instagram @doodledoggo.app, X @doodledoggoapp, YouTube @DoodleDoggoApp), the music fading under it. |
| `doodle-doggo-gta-joke-silent.mp4` | The same picture with no sound track, for posting with a trending sound picked in the Instagram or TikTok app (see Sound). |
| `capture_gta.js` | Clean captures from a fresh worktree of origin/main 1bfb9c5e (v2.33.2, the v2.33.1 dog art), page date 30 Nov 2026, autumn, sunny, the game's own **dusk**: Noodle's yard (svg.world), the red sock's own drawing found on the washing line, and Noodle's drawings on the frozen clock. |
| `build_gta.js` | The plan, every frame and its checks, the sound, both encodes and `checkFrames`. Stops if any game fact below changed on main. `ONLY=stills`, `CHECK=1`, `FRAMES=a-b`, `LOOSE=1`, `KEEP=1` as in the other Reels. |
| `vo_gta.json` | No voice in this cut (why: below). It holds every word on screen; the build reads the cards from it. |

Rebuild:

```
git worktree add --detach <main> origin/main && cd <main> && node game/build.js && node game/harness.js merged
NODE_PATH=$(npm root -g) node brand/instagram/launch/gta_reel/capture_gta.js <main> <caps>
ART_ROOT=<main> CAPS=<caps> NODE_PATH=$(npm root -g) node brand/instagram/launch/gta_reel/build_gta.js <work>
```

## The hook

`hookscore.py` (`.claude/skills/ig-reel/`), 23 options. Used: **"We didn't post for days. I was playing GTA 6. Noodle wasn't."** **80.8 STRONG** (weakest: stakes 70, address 70). It is the owner's honest, sheepish voice and true as said: the owner played GTA 6 and didn't post; "for days" stays vague (no number the owner didn't give). On screen from frame 0 on a cream card: "We didn't post for days." / "I was playing GTA 6.", then "Noodle wasn't." in red at 1.0 s (with the game's pop), over Noodle in his yard at dusk with the game's curious face (its "?").

| Score | Option | Note |
|---|---|---|
| **80.8** | **We didn't post for days. I was playing GTA 6. Noodle wasn't.** | **Used.** Scores 81.6 written "Noodle was not."; the contraction reads faster. |
| 81.6 | We didn't post for days. GTA 6 came out. Noodle stole a sock. | Gives the payoff away in the first second. |
| 80.8 | We didn't post for days. GTA 6 came out. Noodle noticed. | Runner-up (the brief's idea); "noticed" is weaker than the setup for "Meanwhile". |
| 80.8 | I didn't post for days. I was playing GTA 6. Noodle noticed. | Runner-up. |
| 80.8 | We didn't post for days. GTA 6 came out. Noodle got ideas. | Runner-up. |
| 80.8 | We didn't post for days. GTA 6 came out. Noodle didn't wait. | Runner-up. |
| 80.8 | We didn't post for days. Blame GTA 6. Noodle did. | Runner-up; less clear. |
| 80.8 | We went quiet for GTA 6. Noodle didn't. He stole a sock. | Gives the payoff away. |
| 77.2 | Sorry, we didn't post for days. GTA 6. Noodle noticed. | Under 80 with "Sorry". |
| 72.9 | I ignored my dog for GTA 6. He stole my sock for revenge. | Under 80; "ignored my dog" is not kind. |
| 54.8 | I played GTA 6 for 3 days. Noodle got ideas. (brief) | "3 days" is a number the owner didn't say. |
| 47.6 | Sorry, I was busy with GTA 6. Noodle wasn't. (brief) | Nothing at stake. |
| 37.0 | Sorry we went quiet. I was playing GTA 6. (brief) | Payload late, no Noodle. |

The other 10 options (35.9 to 61.6) are in the session's scratchpad list; all under 80.

## Why text only (no voice)

The trend look is big bold banner text over fast cuts, and the owner may post it with a trending sound picked in the app; then the silent copy must still tell the whole joke. A voice would compete with a trending sound and would be lost in the silent copy, so every beat is carried by on-screen words, timed to be read at a glance (the shortest card stays up 1.3 s for 3 words). The house voice (Kokoro af_bella 1.1) is not used.

## Script and shot table

Noodle (`dachs`, chocolate red: bb, no white spotting, no merle; no outfit) is the star, alone. The scenes are the game's `svg.world` of his yard at the game's own **dusk** (lavender to orange sky, its sun, the pink dusk tint): **W**, the game's scale (3.556x, x 268, the visitor and sleepover window, Noodle on the open grass, the washing line above); **G**, closer (4.5x) along the fence, one wide picture the camera moves over; **R**, the grab, closer still (5.5x, a punch-in); **C**, the zoom to his face (6.1x).

| Starts (frame) | Beat | On screen | Noodle (the game's pose and face) | Shot |
|---|---|---|---|---|
| 0.00 s (0) | hook | Cream card: "We didn't post for days." / "I was playing GTA 6." / "Noodle wasn't." (red, at 1.0 s) | standing, curious ("?") | W, the red sock on the line |
| 2.80 s (84) | meanwhile | Cream card: "Meanwhile, Noodle started" / "his own crime spree…" | crouch, curious (low and sneaky) | W |
| 4.80 s (144) | title | Neon card slams in (1.12x to 1x): "GRAND THEFT" (orange) / "SOCK" (pink), the beat drops | crouch, curious, at the fence foot under the washing | G (x 345) |
| 6.10 s (183) | sneak | WANTED meter (no stars yet); pill "Mission: the red sock" | crouch, curious, creeping left 106 px under the socks | G (x 345) |
| 8.10 s (243) | grab, slow motion | From 0.25 s at 0.2 speed: he gets up on his hind legs, stretches up (the drawing tilts 14 degrees about his mouth) and his open mouth takes the red sock by the middle of its foot; at 9.10 s the sock comes off its peg (the peg stays on the line) and goes down with him, held up like a trophy; star 1 | dance (up on his hind legs), zoomies face (mouth wide open) | R (punch-in) |
| 10.40 s (312) | getaway | Stars 2, 3, 4 pop in; the camera runs with him | walk, zoomies (speed lines, dust), the sock in his mouth flying back | G, panning |
| 11.80 s (354) | guilty | Quick zoom (0.24 s, 1.35x) to his face; star 5; the full meter blinks pink and teal | sit, guilty (the game's own "oops"), the sock held out of his mouth | G to C |
| 13.30 s (399) | payoff | Neon card: "MISSION COMPLETE" / "one (1) sock"; at 0.6 s the game-yellow pill "+1 Bond"; hearts float up | sit, heart eyes, the sock in his mouth | W, the empty peg on the line |
| 15.80 s (474) | closing | Cream card: "Doodle Doggo" (red) / "the only crime is cuteness." | happy, the sock in his mouth | W |
| 17.90 s (537) | ask | Cream card, big: "GTA 6 or Doodle Doggo" / "tonight? 👇" | standing, curious ("?"), the sock in his mouth | W |
| 20.10 s (603) | end card | (the music fades) | | Standard end card, 2.5 s |

The closing line is the brief's, shortened ("Doodle Doggo: the only crime is cuteness." from "...the only crime here is cuteness."). One ask only.

## Sound

The game's own music (`mods/pawaudio.js` `_render`): the yard at dusk under the hook and "Meanwhile" (-18 LUFS), then the ball-play tune (place `fetch`, 86 bpm, the punchiest beat in the game) from the title's slam (-16 LUFS), ducked by 8 dB under the slow motion and back for the getaway. The game's own sound effects (the `00_core.js` SFX recipes, played in an offline audio context): pop (the hook's punchline, each WANTED star, the last two cards), crouch, thud and whoosh (the title), sniff (the sneak), longjump (at the slow motion's speed: the same recipe, longer and lower), treasure (the sock comes off), whoosh (the getaway), trombone (the guilty face), fanfare (MISSION COMPLETE), ding (+1 Bond). Mix normalised to -16 LUFS, true peak -1.5. The Christmas lo-fi (`brand/youtube/lofi/christmas_lofi.js`) was the other choice; the ball-play tune has the beat a trend parody wants.

**Trending sound instead:** the owner can post `doodle-doggo-gta-joke-silent.mp4` and pick a trending sound in the app. The cut works without its sound (every beat is in words). Pick a sound with a drop around 4.8 s if possible (the title slam). Never use the parodied game's own music or a rip of it.

## IP notes (the joke is a parody, nothing is copied)

- No Rockstar or GTA logo, logo lettering, box or key art, loading-screen illustration style, HUD art, font (no Pricedown) or audio anywhere. "GTA 6" appears only as plain words in our own crayon font (Caveat) on our cream cards: a reference, as people talk about it.
- "GRAND THEFT SOCK" is our own wording in our own fonts (Caveat), on our own neon crayon card (a plum card with a pink crayon border and a dashed teal line, our palette picked off the game's dusk). Not their logo, not their lettering, not their colours or layout.
- No "Mission passed" and no "Respect +": we say **"MISSION COMPLETE" / "one (1) sock"** (Andika) and the reward is the game's own **"+1 Bond"** (en.json `garden.plus_bond` "+{n} Bond."; Bond is real in our game), in our game's yellow button look. No "Wasted" or "Busted" screen, no police, no weapons, no cars, no violence, nothing scary.
- The WANTED meter is our own: crayon stars (our own star drawing) in a plum strip with the word WANTED in Andika; stars as a "wanted level" are a common game idea, drawn our way.
- The trend look comes only from colour (the game's own dusk) and big bold banner text. The build stops if any of these words reach the screen: Rockstar, Grand Theft Auto, Wasted, Mission passed, Respect, Vice, Pricedown, Busted.
- The sky is the game's own dusk; nothing is graded or tinted on top.

## Facts and truth (origin/main 1bfb9c5e; the build checks each)

| On screen | Source |
|---|---|
| Noodle's yard, the fence, the washing line with the blue shirt, the red and yellow socks, the towel, the pink shirt and the pole | `world/pawart_world_a.js` yard: `cl(t)=[250+338t, 216+28 sin(pi t)]`, `shirt(.18,C.blue);sock(.35,C.red);sock(.44,C.yellow);` (checked); the capture's svg.world |
| The sunset sky | the game's own `time: 'dusk'` (`SKYT.dusk` lavender to orange, the dusk sun, the pink tint), autumn (the game's season for November), sunny |
| The red sock in his mouth | the game's own sock drawing (its 3 drawn pieces, found by their box on the line; the peg stays on the line), in its dusk colours (the red reads pink-red at dusk), drawn in his mouth at the grab shot's size |
| Noodle's poses and faces | `PawArt.dog('dachs', { pose, expr })`; faces from `PawArt.EXPR_LIST` and checked with `PawArt.exprOk`: idle + curious ("?"), crouch + curious, dance + zoomies, walk + zoomies, sit + guilty ("oops"), sit + hearts, happy |
| "+1 Bond" | a real game word (`+{n} Bond.`), used as the joke reward |
| What is a joke overlay | the WANTED meter, "Mission: the red sock", "GRAND THEFT SOCK", "MISSION COMPLETE": the game has **no** sock stealing, no missions, no wanted level. Nothing in the Reel or its captions may say it has. Noodle never runs off: he stays in his own yard, and nothing bad happens. |

## Owner's rules: how each holds

1. Noodle big and the star: **562 px wide standing** (checked 550..700; `NZ` 2.52), on open ground; no black or white dog. Every frame his real drawn outline (a raster of each keyframe, row by row, through the frame's own transform; his ground shadow as its own box) is 28 px clear of the scene's props (the mailbox, the bushes and stones, the dig patch, the veggie patch), the washing, the pole and the line, except his mouth on the red sock in the grab. The sock in his mouth (its exact outline) keeps 28 px from all of them too, from the moment it is off its peg (the line from when he has landed).
   - The grab: he bites the sock at the middle of its foot from below, stretching up (the drawing tilted 14 degrees about his mouth, so his head stays under the sock, not over it); the sock leaves the line straight down with his mouth; the peg stays. The grab is shot closer (5.5x) because at that size he fits between the blue shirt and the yellow sock with 28 px on each side; the dance loop is phased so its keyframe 0 (the one that fits) plays through the whole hop.
2. The game's yard fills the frame to the bottom in every shot.
3. Every frame (`CHECK=1` and the render): `centreCheck`, `safeCheck`, `apartCheck` (28 px: Noodle, every card, the meter, the pills), words and key art inside x 60..850, y 270..1440; every card 28 px clear of the washing, the line and the props.
4. No voice (text only; why above).
5. Standard end card, 2.5 s.
6. Only doodledoggo.app (on the end card); no itch.io, no "breed" as a verb, no "sell", no em dash (the build checks every word).
7. Frozen clock: every moving drawing is the game's own animated SVG read off the frozen page clock (`freezeClock`, `stepClock` at exactly 1000/30 ms, `releaseClock`), 30 frames a loop, frame 30 checked equal to frame 0; a run plays loop frame (n minus its first frame) mod 30 (the slow motion at 0.2 of that rate, the getaway at 1.4); every frame is rendered at t = n/30 + 0.0001; Noodle breathes and sways gently all the time, so no hold is frozen.

## Checks (30 Nov 2026)

- `CHECK=1`: all 678 frames pass; the full render ran the same checks on every frame.
- `checkFrames()` on every run (from the frame before its cut to the frame after the next): **0 doubled frames** in all ten moving runs (medians 0.11..1.06; the getaway 6.57, the camera runs with him), the slow motion included (a slow 1 to 1.04x push-in keeps every frame of the hop moving). Jumps are only at the cuts (frames 84, 144, 183, 243, 312, 354, 399, 474, 537) with each card's 0.1 s fade-in, and at the in-beat pops: the hook's punchline (1.0 s), the WANTED stars, the quick zoom (354..362) and "+1 Bond". Off a cut, the frames above 3x a run's median are the game's own keyframe swaps on a still shot (all under 2.5); the six over 2.5 (325..327, 337..339, up to 8.6) sit inside the getaway's pan, whose median is 6.57. The end card (603..677) is the standard still card after its fade.
- ffprobe: h264 1080 x 1920, 30/1 fps, 678 frames, 22.600 s; AAC 44.1 kHz stereo, 22.60 s; -16.0 LUFS, true peak -4.2 dB. The silent copy: the same 678 frames, no audio stream.
- Stills looked at at 1x (the title, the grab at the contact, the guilty close-up, MISSION COMPLETE); 10-still contact sheet in the session scratchpad (`gta-contact-sheet.jpg`, not committed).

**Fix of 30 Nov 2026 (coordinator: no text touching text).** In the title card the top of the pink "SOCK" ran into the bottom of "GRAND THEFT". Now every card spaces its lines by their drawn ink (canvas measureText, as `centreCheck`): at least 18 px between lines on the neon cards and 16 px on the cream cards (the card grows to fit; the text stays centred; the slam stays). The build has a new per-frame check, `inkApartCheck` (12 px between the ink boxes of any two lines in a box), which also caught the hook card (5.6 px) and the ask card ("tonight? 👇" under "Doggo", -5.3 px): both re-spaced (the hook's lines a little smaller, 56/56/74, so its card stays 28 px off the washing). The last render's frames had been deleted for disk, so all 678 frames were drawn again from the same code (only the hook, title and ask frames change); the sound is unchanged (mix.wav md5 b1d73956..., the AAC stream md5 4712f6a3... identical before and after), both cuts encoded again. `CHECK=1`: all 678 frames pass; checkFrames as above (0 doubled frames in every moving run). The title, the hook and the ask looked at at 1x.

## Changed from the brief, and why

- Hook: "We didn't post for days. I was playing GTA 6. Noodle wasn't." (80.8): the owner's sheepish line with the joke's setup; the brief's three ideas scored 47.6 to 80.8 ("...GTA 6 came out. Noodle noticed." 80.8 is a runner-up).
- Text only, no voice (above).
- Noodle takes the sock up on his hind legs (the game's dance pose with the zoomies face), stretching up, not with a running jump: the game's jump pose is long and flat, and its tail and head would cross the blue shirt and the yellow sock. He bites the sock's foot from below, so his head stays under the sock.
- He "zooms off" along the fence foot with the camera running with him, and stays inside the frame: Instagram's safe zone keeps him from leaving it.
- The guilty close-up is a 1.35x zoom, not closer: sitting, his body is long, and both it and the sock must stay inside x 60..850. The sock is held out sideways there (seen from its other side, toe up) so the game's own "oops" stays readable.
- The closing line is the brief's, a little shorter.
- No RedNote cut, cover or captions (the brief: English cut only).

## Still to do (only when the owner asks)

- The cover, the captions (Instagram, TikTok, YouTube Shorts, X; doodledoggo.app only; say it is a joke, never that the game has sock stealing or missions), and a RedNote cut, after the owner approves this English cut.

## RedNote cut and covers (30 Nov 2026)

The owner asked for the RedNote version and both covers; the coordinator writes the captions. The two English MP4s are unchanged (md5 checked after the RedNote render).

| File | What |
|---|---|
| `brand/instagram/launch/gta_reel/doodle-doggo-gta-joke-rednote.mp4` | RedNote / 小红书: 1080 x 1920, 30 fps, h264 + AAC stereo, **22.60 s (678 frames)**: the same picture and timing, every word in Simplified Chinese in LXGW WenKai, then the RedNote end card for 2.5 s (the logo, 治愈系蜡笔狗狗游戏 and only "搜 Doodle Doggo App", centred at (540, 960)). The same sound: mix.wav reused (md5 b1d73956...). |
| `brand/instagram/launch/gta_reel/gta-cover.jpg` | English cover, 1080 x 1920, its own design: the neon GRAND THEFT SOCK card big, the pill "a GTA 6 parody", the full five-star WANTED meter, Noodle big with the game's guilty face ("oops") and the red sock held out of his mouth, at the fence foot under the washing line (its empty peg) at dusk, the logo on its own card. |
| `brand/rednote/rednote-27-gta-sock.jpg` | RedNote cover, 3:4 (1080 x 1440): the same design cut at y 240..1680, in LXGW WenKai: 「侠盗猎袜」, 「GTA6 恶搞版」, 「通缉」 and the stars. |

Rebuild: `REDNOTE=1 FRAMES=0-677 ... build_gta.js <work_zh>` with the English `mix.wav` copied into `<work_zh>` (FRAMES keeps it); covers with `ONLY=cover` and `REDNOTE=1 ONLY=cover`.

**The zh words** (`vo_gta.json` `cards_zh`):

| Beat | On screen |
|---|---|
| hook | 这几天没更新…… / 因为我在玩GTA6。 / then 面条可没闲着。 (red, at 1.0 s) |
| meanwhile | 与此同时，面条开始了 / 它的“犯罪生涯”…… |
| title | 侠盗猎袜 |
| sneak | 通缉 (the meter) / 目标：红袜子 |
| payoff | 任务完成 / 袜子 ×1, and the pill +1亲密度 (the game's own zh word for Bond: zh-Hans.json `garden.plus_bond` "+{n}亲密度。", checked by the build) |
| closing | Doodle Doggo / 唯一的罪名是太可爱 |
| ask | 今晚玩GTA6 / 还是Doodle Doggo？ / 评论区告诉我👇 |

Noodle is 面条, as in the earlier RedNote cuts.

**Title: 侠盗猎袜, not 袜子大盗.** 侠盗猎袜 is the exact counterpart of the English "GRAND THEFT SOCK": one character of the game's well-known Chinese nickname (侠盗猎车) swapped, 车 to 袜, so RedNote readers get the GTA joke at a glance; 袜子大盗 ("sock thief") is a fine phrase but loses the reference, and the reference is the trend. It stays our own words in our own font on our own neon crayon card: no logo styling, no 侠盗猎车手 lettering. The build stops on 侠盗猎车 (so the full title can't slip in), 任务成功, 尊重, 被捕, 你死了.

**Layout.** The full frame with a 50 px margin (x 50..1030, y 40..1880) instead of Instagram's safe zone: everything in front, and each scene window with it, 85 px right (centred on x 540), so every distance to the props, the washing and the line is the English cut's. Cards fit the drawn ink of the Chinese glyphs; the ask card is three lines, 660 wide (clear of the line where it leaves the cottage). All the English cut's rules hold: no text on text (`inkApartCheck`, 12 px), text centred, 28 px apart, Noodle's outline and the sock 28 px off the props, the washing and the line (the grab contact excepted), Noodle 562 px standing, the frozen-clock drawings, the 0.0001 nudge.

**Anti-ban.** No QR, link, domain, @ or handle; no other app or platform; nothing about posting or sending; the ask is a comment ask. The build stops on any of: a URL or `www.` / `.app` / `.com`, `@`, Instagram, YouTube, TikTok, itch, 微信, 朋友圈, QQ, 微博, 抖音, 小红书, WhatsApp, 链接, 网址, 官网, 二维码, 扫码, 下载, 私信我, 加我, 主页链接, 戳, 发帖, 发到, 发布到, 快拍, 帖子, tag, INS, in every word it shows (the Reel and the cover). "GTA6" is a game's name, not a platform.

**Checks.** `CHECK=1`: all 678 frames pass; the render ran the same checks. `checkFrames()`: **0 doubled frames** in all ten moving runs (medians 0.10..1.14; the getaway 6.46); jumps only at the cuts and the in-beat pops (the punchline, the stars, the quick zoom 354..362, the +1亲密度 pill); off a cut only the game's keyframe swaps (under 2.5) and the six frames inside the getaway's pan (up to 8.5); the end card (603..677) is the still RedNote card. ffprobe: h264 1080 x 1920, 30/1 fps, 678 frames, 22.600 s; AAC 44.1 kHz stereo, 22.60 s. Both covers: centred text, `inkApartCheck`, 28 px apart (the title, the pill, the meter, Noodle with the sock, the logo), Noodle and the cards 28 px off the washing, the line and the props, everything inside x 40..1040, y 250..1670 (the RedNote crop keeps 240..1680). Looked at at 1x: the zh hook, title and ask cards, the RedNote end card, both covers. On the cover the sock is drawn a little smaller (0.75) to make room for the logo.
