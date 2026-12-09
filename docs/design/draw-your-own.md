# Draw your own: design (v2.36, 9 Dec 2026; not built)

## In short (the owner can read only this)

1. **Draw** a small crayon picture on an 8 x 8 grid with 8 crayons: a heart, stripes, your dog's face, anything.
2. **Wear it and show it:** your dog wears it on a **Doodle Bandana**, and it flies on a **Doodle Flag** in your yard. Both are free.
3. **Pass it on:** every drawing has a short code, like `DRAW-23RW-SJMR-Z4A`. Copy it, send the link, or post the **share
   picture** (your dog in your yard wearing it, the drawing big, and its code).
4. **Try a friend's:** type a code and your own dog tries it on at once. Keep it, wear it, or draw on it.
5. **The code is the drawing.** Nothing is stored on our server. A drawing shows in another player's game only if that player typed
   its code. Friends visiting your yard see a plain bandana and a plain flag.
6. **New players** get the blank bandana and flag in a letter from Gerald on their second day. Someone who arrives through a
   friend's drawing link sees their new dog wearing it right after the first-day tour.
7. **Not in the first version:** a public gallery, a blanket, names or words on drawings, likes or ratings, coins for drawing or
   sharing, anything paid, any printed merch.

Mock pictures: `docs/design/draw-your-own/draw_screen.png` (the drawing screen on a phone), `share_picture.png` (the share
picture) and `code_sheet.png` (after typing a friend's code). Contract: `V236.md`.

## Why

The plan for 2027 (`update-plan-2027.md`) is about new players **arriving**. Things players make and pass on are what spread:
a drawing is personal, it is small enough to post, and its code asks the next person to open the game. Every share picture carries
"Doodle Doggo · doodledoggo.app" and a code that only works in our game. The crude 8 x 8 crayon grid fits our look: the ugly dogs are
the joke, and a wobbly crayon heart on a wobbly crayon dog is the same joke.

## Where it lives

**Recommended: the Wardrobe.** The bandana is clothing, so the Neck tab gets a first tile, **Draw your own** (a pencil and a
crayon), which opens the **Sketchbook**. The Doodle Bandana tile shows the dog's own drawing. Phone: More, Wardrobe, Draw = 3 taps.
Also reached from: the What's new sheet's button, Gerald's letter, the Doodle Flag's card when decorating, and the **Have a code?**
box (a `DRAW-` code opens the drawing instead of going to the server).

Other places, one line each:
- A 13th tile "Draw" in the phone More tray: easy to find, but the tray's 12 tiles fill four rows today; a 13th starts a fifth row.
- A town place, "Crayon Corner", an art shop on Market Street: charming, but a walk away from the dog, and a new scene to draw.
- A desk in the house: cozy, but most players never open the house on a phone.

## The Sketchbook (the hub)

- **8 pages.** A page is one drawing. The Sketchbook shows them as 8 small tiles (phone: 4 a row, 2 rows), empty pages as a pencil
  "+". A page drawn from a friend's code has a small "from a code" paper clip; it never shows who made it (codes carry no names).
- Tap a page: **Draw**, **Put on {dog}** (one row per dog in the pack), **Fly on the flag**, **Share**, **Copy code**, **Start over**
  (asks once, gently).
- At the top: **Type a code**.
- A full sketchbook is fine: keeping a ninth drawing asks "Which page shall it go on?" and the player picks one to draw over.

## The drawing screen (`draw_screen.png`)

| Part | What | Why |
|---|---|---|
| Grid | **8 x 8 cells**, about 41 px each on a 360 px phone (the canvas is the screen less the 16 px side gutters), 50 px on a computer | Big enough for a thumb and a finger drag; small enough that a code stays short and every drawing stays crude |
| Crayons | **8**: Cream, Pink, Red, Yellow, Green, Blue, Purple, Ink (the game's warm brown-black). A new page starts all Cream | Our own colours, by number, so a code can never hold anything else |
| Crayon | tap a cell, or drag across cells | |
| Fill | fills the touching cells of one colour | backgrounds in one tap |
| Mirror | on: one side draws both (a dotted pink line down the middle) | hearts, faces, stars; mirrored drawings get codes half as long |
| Stamp | 4 little stamps in the current crayon: heart, paw, star, bone (3 x 3 cells each) | a good first picture in two taps |
| Undo | the last 20 steps | a slip is never a problem |
| Item chips | **Bandana** / **Flag** | Bandana shows a dashed pencil triangle: the part of the page the bandana shows. Cells outside it are veiled, still drawable (they show on the flag) |
| Buttons | **Try on {dog}** (a small preview of the dog in the yard wearing it), **Done** | Done saves the page; leaving without Done keeps the last saved page |

- Every button and chip is at least 44 px. The grid cells are drag targets (about 41 px); Undo is always one tap away.
- No text tool, no free drawing between cells, no photos. Colours only, by number.
- Keys on a computer: 1 to 8 pick a crayon, Ctrl+Z undoes, M turns Mirror on and off.

## Which items take a drawing (first version)

**Recommended: the Doodle Bandana and the Doodle Flag.**

- **Doodle Bandana** (neck): the Tokyo bandanas' crude triangle and knot. The page is laid flat over the triangle, top row along
  the top edge and the bottom middle at the tip, and cut to the triangle so every fill stays inside its outline. Each dog can wear
  a different page. At play size it reads as bold colours (a red heart is a red shape on blue): big shapes and stripes work best,
  and the editor's triangle shows what will be seen.
- **Doodle Flag** (yard decoration): a garden flag on a little crossbar, like the Paw-Print Pennant's stick. The **whole page**
  shows, big: in the mock it is the clearest picture in the yard. One flag per yard in v1.
- **Not now: a Doodle Blanket.** Beds live inside the house, the share picture is the yard, and it is a third shape to draw for 40
  breeds' beds. It can come in v2.36.1 with no change to the code (the code already has a place for it).

Without a drawing (a friend's view, an old game copy, a Dog Card) each is a **plain** item: a cream bandana with a pencil hem, a
cream flag with a dashed hem.

## The code

- **What it is:** the drawing itself, packed into letters and digits. `DRAW-` then groups of 4: `DRAW-23RW-SJMR-Z4A`.
- **Length** depends on the drawing (measured with the real format in `make_mocks.js`):

| Drawing | Mirrored | Not mirrored |
|---|---|---|
| One colour | 4 | 4 |
| 2 crayons | **11** | 18 |
| 3 or 4 crayons | 19 | 32 |
| 5 to 8 crayons | 23 | 42 |

  A heart, a flag of stripes or a face is 11 to 19 characters. The Sketchbook says it kindly: "Fewer crayons, shorter code."
- **Letters used:** digits 0 and 2 to 9 and the letters without I, L and O (they look like 1 and 0). Typing is forgiving: small
  letters, spaces and dashes are fine, an O is read as 0, and a whole pasted link works.
- **Same drawing, same code**, on every device and in every language. The code also says which item it was made for, so "Try on"
  starts there.
- **Shared by:** Copy code, the share sheet's link `https://doodledoggo.app/play/?src=draw#draw=<code>` (the part after `#` never
  leaves the player's browser: no server sees the drawing), and the code printed on the share picture.
- **A wrong code, kindly:** "Hmm, that code doesn't open a drawing. Check the letters and try again." A code from a newer game:
  "This drawing was made in a newer Doodle Doggo. Update the game to see it." A letter codes never use: "Drawing codes never use I,
  L or 1. Check that letter." Never red, never "error", never "invalid". A built-in check finds almost every typo (about 1 in 1,000
  slips gets through, and then it just opens a different drawing).

## Trying a friend's code (`code_sheet.png`)

Type or paste the code (or open the link): the drawing appears, and **the active dog tries it on right there** in the yard. Buttons:
**Keep it** (into the next free page), **Try on the flag**, **Not now**. Nothing is saved until Keep. A kept drawing is the
player's own: wear it, fly it, or draw on it.

## The share picture (`share_picture.png`)

Made on the device and shared by the player, exactly like Share my dog (`58_share.js`): 1080 x 1350 (feed) or 1080 x 1920 (story),
Web Share where it works, else a download. Nothing is uploaded.

- The dog in its own yard, wearing the drawing (the happy pose: the bandana hangs in front), the Doodle Flag in the yard when it
  flies that page.
- A taped paper card with the drawing big, its code, and "Type this code in Doodle Doggo". A switch **Show the code** (on by
  default) takes the code off the picture.
- The line "I drew this for my {breed}!" (or "My {breed} is wearing a friend's drawing!" for a kept code), the name only with the
  existing Show name switch, and the "Doodle Doggo · doodledoggo.app" chip.
- Opened from: the page menu's **Share**, "Share this" after Done on a first drawing, and the existing Share my dog (which now
  shows the drawing when the dog wears one).

## What other players see

| Where | Shows | Why |
|---|---|---|
| A friend's yard visit | the plain Doodle Bandana and the plain Doodle Flag | a drawing reaches nobody who did not type its code |
| A friend's dog on your walk, a sleepover guest | the plain Doodle Bandana | the same |
| Dog Cards (Dog Park, Yoyogi) | the plain Doodle Bandana | the same |
| The weekly photo contest | your own drawing | it happens only in your own game, judged by Ms. Patel |
| Your own share pictures and photos | your own drawing | you post them yourself |

Only the item's number in the existing lists leaves the device (as for every other bandana). The drawing stays in the player's
own save and their own cloud save. **No gallery in v1.**

## Coins

**Recommended: free, and it earns nothing.** The blank Doodle Bandana and Doodle Flag are given by Gerald's letter; drawing,
keeping and sharing are free; there is no reward for posting (paying for posts would invite empty posts). No coin source or price
changes, so the balance numbers stay as they are (`node tools/balance_sim.js`, 9 Dec 2026: net a day, days 1-30, light 308,
regular 924, keen 2,018; walks 54 / 64 / 74% of income).

Other options, checked with the sim (one regular player's day is 924 coins):

| Option | Price | Days for a regular player | Note |
|---|---|---|---|
| A (recommended) | free | 0 | the point is reach; every new player can draw on day 2 |
| B: sell the blanks at the Bow-Wow Boutique | Bandana 1,000, Flag 1,500 | 1.1 / 1.6 | the sim's "ok" band; a light player saves 1,500 by day 6. A wall for exactly the new players we want |
| C: free blanks, 4 more pages for coins | 1,500 | 1.6 | "ok"; a small goal for keen drawers. 300 or 500 would be under a day ("too cheap") |

## A first-day moment

- **Every new player:** on their 2nd day played, at a calm moment in the yard, Gerald's letter "Crayons for you" brings the blank
  Doodle Bandana and Doodle Flag and a **Draw** button. The first page starts with a dotted pencil paw print to colour in, so the
  first drawing is easy and looks good. Not on day 1: the first-day tour already has a lot in it.
- **A player who arrives through a drawing link:** the code waits on the device through the shelter and the tour; at the first calm
  yard the friend's drawing appears with the new dog trying it on ("A friend sent you a drawing!"), and the blanks come with it.
  That is the moment the plan is for: a link becomes a new player whose dog wears their friend's drawing within minutes.
- **Players who already play:** the same letter at the first calm yard after the update (after What's new).

## The merch hook (for later; no merch work in this update)

A drawing is a fixed 8 x 8 grid of known colours, so it can be drawn sharp at any size. The update adds one pure function that
turns a page into a clean vector picture at any size (`dwSVG`), and the code is a complete description of the drawing. The "My
dog" merch shop can later offer "my dog in my Doodle Bandana" or the drawing on a real bandana: the order carries the code, so
nothing needs to be stored on our server before a player orders.

## How we count use (plan part 4)

- **In the save** (the player's own): drawings finished, share pictures made, codes kept (`S.dw.n`, `sh`, `got`).
- **Arrivals:** the drawing link carries `?src=draw`, so the "where new players come from" count (plan 3.1, when built) can count
  arrivals from drawing links. The drawing itself sits after `#`, which browsers never send.
- **Nothing new is sent** by the game in v1: no event, no counter route. A later total from the cloud saves would need a line in
  the privacy page first.

## Risks, and what to cut first

- **The bandana is small at play size**, so detail is lost on the dog. Mitigation: the triangle guide, bold stamps, and the flag
  and share picture show the whole drawing big.
- **Long codes for many-crayon drawings** (up to 42 characters). Mitigation: Copy, the link, and the hint "Fewer crayons, shorter
  code". Typing a long one is rare; pasting is the normal way.
- **Older game copies and the server lists:** the two plain items are new numbers in the friends and Dog Card lists, so the server
  takes them first (a two-line change), as for every new bandana since v2.25.5.
- **A drawing on a friend's screen** could only ever come from a code that friend typed; there is no other path.

Cut first, in this order: 1. the stamps; 2. "Try on the flag" in the code sheet; 3. the dotted paw on the first page; 4. the Have a
code routing (the Sketchbook's own Type a code stays).

## Size

About **9 work days**, about 2 weeks with two agents at a time: code and screens about 4 days, art 1.5, the server lists half a day,
translations 1 (about 70 new strings), reviews and fixes 2. Parts and order: `V236.md` 12.

## News (What's new, draft)

**Draw your own.** Draw a crayon picture and your dog wears it on a Doodle Bandana. · Fly it on a Doodle Flag in your yard. ·
Every drawing has a code: share it, or type a friend's and your dog tries it on. · Gerald has left crayons in your mailbox.

## Decisions for the owner (recommendation first)

1. **Items in v1:** the Doodle Bandana and the Doodle Flag. Other: add the Doodle Blanket now (about 1.5 more days); or the
   bandana only.
2. **The grid:** 8 x 8 cells, 8 crayons (codes 11 to 42 characters, thumb-sized cells). Other: 12 x 12 (finer drawings, codes up to
   about 90 characters, cells under 30 px on phones).
3. **Coins:** free blanks, no coins earned (A). Other: sell the blanks for 1,000 / 1,500 (B), or 4 more pages for 1,500 (C).
4. **The code on the share picture:** on by default, with a switch to take it off. Other: off by default (fewer people can try
   it from a post).
5. **Real money (your decision, not ours):** nothing paid in v1, and the merch hook only. Questions for later: a paid crayon box
   with more colours (it would need a new code version), and printing a player's drawing on real merch (with the MERCH session).

Release: this is the January reach update, so it waits for your go-ahead and date like other big updates; Marketing hears about it
once the date is set.

## Decided (owner, 9 Dec 2026, choice window)

1. Build it, after the Quiet time changes: the Doodle Bandana and the Doodle Flag (no blanket in the first version).
2. The grid: 8 x 8.
3. Coins: all free.
4. The code on the share picture: the recommendation stands (on by default, with a switch).
5. The launch date: the owner's, not set yet. Nothing paid in v1.
