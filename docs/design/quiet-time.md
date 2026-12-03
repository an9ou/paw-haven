# Quiet time: design (v2.35, 3 Dec 2026; not built)

## In short (the owner can read only this)

1. **Quiet time** is a focus timer. Pick 15, 25 or 50 minutes, tap Start, and your dog curls up asleep in its own yard or on its own bed
   inside, with soft lo-fi music and a big crayon clock you can read from across a desk. You study or work; the dog naps.
2. **Two taps on a computer** (the moon button in the top bar, then Start), **three on a phone** (More, Quiet time, Start).
3. **Nothing bad ever happens.** Stop whenever you like: the dog wakes up happy and the minutes you did still count. No streak, no
   "you gave up", no reminders. While it runs, hunger, happiness and cleanliness are held, so even 50 minutes never makes the dog sad.
4. **The clock is real time.** A hidden tab, a sleeping phone or a reload do not lose the session; it carries on from the save.
5. **The gift is small and it is not coins:** 1 Bond point (before the usual x3) for every 5 minutes, at most 10 a Japan day (30 Bond
   shown). A finished session also counts as a nap (the nap wish, the nap help). Walks stay the main income; quiet time pays no coins.
6. **The dog dreams.** Every few minutes a crude crayon thought bubble floats up: a squirrel, a bone as big as the house, the moon but
   it is a ball. **12 dreams** to collect in a **Dream book**; the full book gives a **Dream Jar** for the house.
7. A diary line ("25 minutes of quiet time with you. My dream: a squirrel."), and a quiet-minutes count for this month and for ever.
8. **Almost no new art:** the clock ring, the dream bubble, 6 new dream doodles and the Dream Jar (10 small drawings). The other 6
   dreams are toys and treats the game already draws. The music is the game's own "calm" style (no new music in v2.35).
9. **Private:** nothing is sent anywhere. No notifications. No new server route. No typed text.
10. Build: 4 parts (code, art, sound, translations), about 50 new strings, suite `v235_quiet`, playtest switch `qtTest`.
    Contract: `V235.md`.

## Why

The owner's words: "a reason to keep the game open every day". Many players study or work at a desk with a phone or a laptop beside
them; cozy study-timer apps with a sleeping pet are popular because the pet makes a dull hour feel shared. Our dogs already nap; Quiet
time gives that nap a clock, music and a little story (the dreams), and asks nothing back.

## Where it starts

| Device | Where | Taps to a running timer |
|---|---|---|
| Phone (360 x 640, bar Care / Walk / Map / More) | a 12th tile **Quiet time** in the More tray (the moon-and-zzz icon the Nap card already uses). 11 tiles today fill 3, 3, 3, 2; the 12th makes four full rows | More, Quiet time, Start = **3** |
| Computer | a moon button in the top bar beside the camera and Share (yard and inside only, like Share) | moon, Start = **2** |
| Both | a **Quiet time** card in the Care tray, next to Nap ("Bath & nap" on phones) | 3 (computer) / 4 (phone) |

Quiet time happens at home, like naps. From anywhere else the sheet shows one button, "Go home", which walks the dog home and opens
the sheet again. It is hidden on a friend's yard visit and while Gerald's first-day tour runs.

## The start sheet

```
+------------------------------+
| Quiet time               [x] |
|      (the dog's sleepy face) |
| Biscuit naps beside you      |
| while you study or work.     |
| Music, a clock, and nothing  |
| else.                        |
|                              |
|  [ 15 ]   [(25)]   [ 50 ]    |   three big crayon buttons, minutes
|  (In the yard)  ( Inside )   |   where the dog sleeps
|  [x] Keep the screen on      |   only where the browser allows it
|                              |
|  [         Start          ]  |
|                              |
|  This month: 3 h 20 min      |
|  Dream book: 5 of 12      >  |
+------------------------------+
```

- The last length and place are remembered on the device (not in the save). The first time it is 25 minutes, where the dog is now.
- The face is the existing "sleepy" expression (v2.13), no new art.

## While it runs

```
+------------------------------+ 360
| Quiet time · 25 min    [moon]|   small pencil label; the moon = Dim
|        .-~~~~~~~~-.          |
|      /             \         |
|     |    24:13      |        |   big hand-written digits inside a pencil
|      \             /         |   ring; the ring fills in crayon as time
|        '-.______.-'          |   passes (redrawn every 10 seconds)
|                              |
|    ~ the live yard: sky,     |
|      trees, weather ~        |
|              .--------.      |
|         o  ( squirrel )      |   a dream bubble now and then
|  [house]  o '--------'       |
|   ___  z z (sleeping dog)    |
|                              |
|  [  Pause  ]   [  Wake up ]  |   48 px pencil buttons
+------------------------------+ 640
```

- The scene is the real yard (or the room inside) drawn as usual, so **night, rain, snow and the season follow the game**. The dog
  sleeps by its house in the yard or on its own bed inside; pack dogs nap too. The top bar, meters, coins and the phone bar are hidden.
- **Computer:** the clock sits top centre over the sky, digits about 110 px tall; phone: about 64 px. Dark ink on a paper card.
- **Dim** (the moon): the screen goes almost black, the digits stay as a soft grey and the music plays on: "music only". A tap
  anywhere brightens it again.
- **Keep the screen on** uses the browser's screen wake lock while a session runs. Where it is not allowed (some browsers, the
  itch.io frame) the switch is simply not shown.
- The screen is calm on the battery: no animation loop, the digits change once a second, only the Zzz and the bubbles move.
- **Pause** stops the clock (the dog keeps dozing, the button becomes "Go on"). A session paused for an hour ends kindly by itself,
  with the minutes already done.
- **Wake up** (stop early) asks once, gently: "Wake Biscuit now? That was 12 minutes of quiet time." [Wake up] [Keep going]. Then the
  dog wakes, stretches and is glad you are here. The whole 5-minute steps done count. No text ever says "failed", "quit" or "gave up".
- Keyboard: Space pauses or goes on, Esc asks to wake the dog.

## The end

The ring closes with a small sparkle, the music glides back to the yard tune, the dog yawns (its own existing yawn voice) and a heart
flies to the Bond meter (the v2.25.3 Bond sound). A card:

> **Quiet time done.** Biscuit wakes up, stretches, and is glad you are here. 25 minutes together. **Dream:** a bone as big as the house.
> [Short break, 5 min] [Another quiet time] [Done]

- **Short break:** normal play for 5 minutes with a small countdown chip, then one card: "Break over. Another quiet time?"
  [Start 25 min] [Not now]. Shown once, never repeated, gone after 30 minutes. The break itself pays nothing.
- With the sound off nothing is heard; the sparkle and the card do the job.

## The clock (real time, cannot be stretched)

- A session is saved when it starts, pauses, goes on and ends: its start time, length and end time (`Date.now()`), never a counter.
- **Hidden tab or sleeping phone:** the clock keeps running from the saved end time. The music stops while the page is hidden (it
  always has); it comes back when the page shows again. If the end came while hidden, the end card waits on the page.
- **Reload or a closed game:** the session comes back with the right time left. If it ended meanwhile, the end card shows at the next
  calm moment, once.
- **Needs during a session:** the game is held the way a story scene holds it: Hunger, Happiness, Cleanliness, potty and the game
  clock ("Day N") stand still for every dog; nothing nags; toasts, letters and cards wait until the end. Time away that falls inside a
  session is held too, so a reload never brings a "while you were away" drop. Real-time things carry on (the garden, growing up a month
  a real day, a cooked dish's buff). At the end every napping dog wakes with full Energy, as a nap would give.
- **A changed device clock:** the gift is counted per Japan day, and the day it counts for only moves forward, the way the "Glad you're
  back" gifts do. A session gives at most its own length, once.

## The gift (small, capped, not coins)

| What | Amount |
|---|---|
| Bond | 1 point for each full 5 minutes (15 min = 3, 25 = 5, 50 = 10), before the usual Bond x3 (so 9 / 15 / 30 on the meter; more for a mutt or a puppy, as with every Bond) |
| Daily cap | **10 Bond points a Japan day** (30 on the meter), all sessions and all dogs together. After that the minutes and dreams still count; the card says so in one plain line |
| Counts as a nap | once per session of 5 minutes or more, at the end: the "nap in the sun" wish, the "Nap time" help, the notebook step, the usual care XP inside the town-level cap. These already exist for Care > Nap |
| Coins | none |
| Keepsakes | the dreams, the Dream Jar, the diary line, the minutes |

**Why it cannot be farmed by leaving the game open:** each session needs a tap to start and pays at most 10 points; the day pays at
most 10 points whatever the number of sessions. A 50-minute session on its own already reaches the cap.

**Balance** (the sim's own Bond model: `BOND_TH`, Bond x3, measured walk Bond 19.75 a walk; `node tools/balance_sim.js --days 120`,
3 Dec 2026; quiet time adds no coin source, so every coin number is unchanged: net a day light 308, regular 924, keen 2,018, no warnings):

| Player | Quiet time a day | Bond a day before / after (raw) | Bond 10 reached |
|---|---|---|---|
| Light (2 walks) | one 25-min session | 49.5 / 54.5 (+10%) | day 22 -> day 20 |
| Regular (5 walks) | two 25-min sessions (cap) | 138.8 / 148.8 (+7%) | day 8 -> day 8 |
| Keen (12 walks) | 50 + 25 min (cap) | 357 / 367 (+3%) | day 3 -> day 3 |
| A player who only does quiet time | 50 min | 10 | about day 107 |

## Keepsakes

- **Dreams.** A bubble floats up from the sleeping dog at 4, 12, 20, 30 and 40 minutes (so 2 in 15 minutes, 3 in 25, 5 in 50), stays
  about 20 seconds and fades. The first bubble of a session is a dream not dreamt yet, at most 2 new ones a Japan day, so the book
  fills in about a week of daily use, never in one afternoon.
- **The 12 dreams.** New crayon doodles (crude on purpose: the joke of the game): a squirrel that got away, a bone as big as the
  house, one lost sock, the moon but it is a ball, the biggest puddle in the world, a cloud that looks exactly like the dog. Existing
  pictures: the Tennis Ball, the Squeaky Duck, the Rubber Chicken, the Driftwood Stick, the Golden Bone, Bone-shaped Biscuits.
- **The Dream book** (from the start sheet): 12 tiles, dreamt ones drawn with their line, the rest pencil question marks.
- **The Dream Jar** (the book full, once): a glass jar of crayon stars for the house that glows after dark. Not sold anywhere.
- **The diary** (Journal > Diary): "25 minutes of quiet time with you. My dream: the moon, but it is a ball."
- **Quiet minutes:** "This month: 3 h 20 min · All together: 31 h". A new month starts with "A new month of quiet time", never a
  red zero; the total only grows.

## Sound

- A new music place `quiet` that plays the game's existing **calm** style (the Journal and Wardrobe music: 72 bpm, soft keys,
  brushes), with the yard's own ambience (birds, crickets at night, rain on rainy days). Inside, it is the same calm music indoors.
  No new tune, so no listening round is needed; the music guard (`audio_sig`) only gains the new rows.
- Music starts only after the player taps Start, and only with the sound on. Pause keeps the music. The end is the dog's yawn and
  the Bond heart's sound: no new sounds.
- A dedicated "study" style is a later idea (open decision 1).

## Friends

**Not in version 1.** Later (v2.35.1 or v2.36): "quiet time together", the dog of a friend you visited last napping beside yours,
drawn from what the device already has from that visit: no typed text and no new server route.

## Privacy

Nothing about quiet time leaves the device: no server route, no counting, no notifications. Its numbers are part of the save, so a
cloud account keeps them in its own cloud save like everything else in it. No notifications in v1: they need a permission prompt,
do not work in the itch.io frame, and the clock on the screen does the job. A session running on one device also shows on another
that loads the same cloud save; finishing on either is fine and the gift is given once.

## Words

About 50 new strings (`V235.md` 8): the sheet, the running screen, the end card, the break, the 12 dream lines, the diary line, the
news. No free-text field. Never "Pomodoro" (a trademark) anywhere in the game or in Marketing copy.

## Build parts (`V235.md` 11)

A. Code and screens (Opus, large) and B. Art (paw-artist, small) at the same time; then C. Sound (small); then D. Translations; then
the three reviews (code, phone, art; the art review is short).

## News (What's new, draft)

**Quiet time.** Study or work while your dog naps beside you: 15, 25 or 50 minutes with soft music. · A big crayon clock you can read
from across the desk, and a dim screen for music only. · Stop whenever you like: your dog wakes up happy, and nothing is lost. · Your
dog dreams while it sleeps: collect all 12 dreams in the Dream book.

## For Marketing (send only once the owner has set the date)

Say: Doodle Doggo now has Quiet time, a cozy study and work timer: pick 15, 25 or 50 minutes and your crayon dog naps beside you with
lo-fi music and a big hand-drawn clock; it dreams silly crayon dreams (a squirrel, the moon as a ball) that you collect in a Dream
book; stop any time and nothing is lost. Good for "study with me" style reels: a desk, a laptop, the sleeping dog on the screen, rain
outside. Do not say: "Pomodoro" (a trademark), anything about health, ADHD or productivity results, "streak", "rewards" or "earn
coins", or that the music plays with the phone locked (it stops when the screen locks). Any footage follows the frozen-clock video rule.

## Risks, and what to cut first

- **Something pops over the quiet screen** (a letter, a visitor, a card). Mitigation: one `gameHeld()` check where the story scenes
  already wait, plus a test with every system due at once.
- **Battery and heat** over 50 minutes: no animation loop, the scene drawn once, the digits once a second.
- **Players expect music with the phone locked:** a short hint on phones, "The music stops when the screen locks."
- **A device clock changed:** handled by the forward-only Japan day, as for "Glad you're back".
- **A sticker page** would have meant renumbering the sticker book's page gifts (the v2.33 page needed careful code for that), so
  v1 keeps the dreams in their own Dream book instead (open decision 4).

Cut first, in this order: 1. the Dream Jar (the full book then just says "complete"); 2. the short break; 3. the Care tray card;
4. "Keep the screen on".

## Open decisions (recommendation first; details in `V235.md` 12)

1. Music: the existing calm style now; a new "study" style later, after the owner listens. Other: wait for a new style now.
2. Bond: 1 per 5 minutes, 10 a Japan day. Other: 20 a day.
3. Lengths: 15 / 25 / 50. Other: also 90, or a free slider.
4. Keepsake: the Dream book in Quiet time. Other: a sticker page "Quiet time" in the sticker book now.
5. Friends together: later. Other: in v1.
6. Release: ships once built, reviewed and green, as a normal feature release (the owner chose the idea; the GM confirms the day).
   Other: the owner picks a date.
