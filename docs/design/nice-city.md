# Nice City: design (v2.34, 30 Nov 2026)

A sunny seaside city where everyone is nice has sent a little of itself to our town: **Rosa from Nice City** opens a row of stalls on the
seafront, the **Nice City Boardwalk**, all year round. The mood is a neon beach city at sunset and at night: palm trees, pink and teal neon,
flamingos, a cheerful 80s holiday. It is our own place in our own crayon: nothing in it is copied from any game, film or brand.
Contract: `V234.md`. Balance: `tools/balance_sim.js --add` (numbers below, run 30 Nov 2026).

## The owner's decisions (30 Nov 2026, the Game Manager's choice window; fixed)

1. The owner asked for "GTA 6 themed items". It is a **look-alike of the mood only**: a neon beach city at sunset and night. No names, logos, characters, places, cars or art from those games.
2. **A big set, about 25 items** (this design: 25).
3. **Name: "Nice City"** (a city where everyone is nice). The GM advised against the owner's first idea, a trademarked name.
4. **One Kind shop looks pack, US$2.99, 6 outfits, each also 1,500 coins** (V224.md 0: everything but the Supporter Pack and coin packs can be earned by playing). The other 19 items are coins only, at the stall.
5. **Always on sale**: a permanent place in town, no festival window, no end date. The pack is in the Kind shop all year.
6. **It ships as soon as it is built, reviewed and green** (this is the owner's go-ahead and date for this content update; the Worker deploy, the Stripe price and the site deploy still need the owner's prompts).

## Rules for the set

- **Our own look only.** No neon lettering anywhere: the place name is written only on a wooden board in the game's own hand (Caveat), like every market sign. No pink script logo, no poster or cover-art collage, no real car or brand, no character or radio station. The words list and checks are in `V234.md` 1.
- **Nothing bad ever happens.** No guns or weapons, crime, police, chases, wanted stars, heists, money bags, gambling, alcohol or smoking. No selling dogs. Rosa sells holiday things; the dogs only ever visit.
- **Dog-safe.** Treats name what is left out and why (two short sentences). The drink-looking decoration is a bowl of plain water. The palm is felt (real sago palms are very poisonous to dogs). The lei is paper.
- **Crude crayon dogs, detailed pencil world.** Every fill inside its own line; wearables hand the dog back its random stream (v2.18.1); every breed, pose, age, dry and wet, puppies too; `dogs/connect_check.js` clean; nothing over the eyes or nose but the eyes slot.
- **Looks only.** No item gives coins, Bond or a chance beyond what its older twin gives (the toys play older toy games inside the same caps).

## The items (25)

Prices are real coins. Bond is the item's own gate inside the stall; the stall itself opens at **town level 5** (Bond 2 with levels off).

| # | Item | Kind / slot | Coins | Bond | Look | Note in the game | Art name |
|---|---|---|---|---|---|---|---|
| 1 | Flamingo Shirt | outfit, body | pack | 1 | loose teal holiday shirt, pink flamingos, palm leaves | Nice City Sunset: a loose holiday shirt with pink flamingos and palm leaves. One button is always undone. Nobody knows which. | `BODY2['Flamingo Shirt']` |
| 2 | Neon Windbreaker | outfit, body | pack | 1 | crinkly teal, pink and purple blocks, white zip | Nice City Sunset: a crinkly jacket in teal, pink and purple. It rustles when the dog wags, so it rustles a lot. | `BODY2['Neon Windbreaker']` |
| 3 | Neon Sun Visor | outfit, head | pack | 1 | pink visor, teal brim, ears over the band | Nice City Sunset: a pink sun visor with a teal brim. The ears go over the top, for air. | `HAT2['Neon Sun Visor']` |
| 4 | Sunset Shades | outfit, eyes | pack | 1 | square pink frames, orange-to-pink striped lenses | Nice City Sunset: square shades with sunset-striped lenses. The dog looks very relaxed and slightly famous. | `EYES2['Sunset Shades']` |
| 5 | Paper Flower Lei | outfit, neck | pack | 1 | pink, yellow and teal paper flowers on a string | Nice City Sunset: a string of paper flowers. Paper, so there is nothing to nibble. | `NECK2['Paper Flower Lei']` |
| 6 | Little Pool Slides | outfit, feet | pack | 1 | four tiny teal slides with a pink strap | Nice City Sunset: four tiny pool slides. Flip, flop, flip, flop. They come off for naps. | `FEET2['Little Pool Slides']` |
| 7 | Flamingo Suit | costume, body | 1,800 | 2 | fluffy pink suit, folded wings, a little flamingo head on the hood's crown | A fluffy pink flamingo suit with folded wings. Standing on one leg is optional. | `BODY2` + head piece in `TOP2` |
| 8 | Palm Tree Hat | head | 1,200 | 1 | straw sun hat with a small felt palm on top | A straw hat with a little felt palm tree on top. Shade for the dog and for one very small imaginary crab. | `HAT2['Palm Tree Hat']` |
| 9 | Neon Sweatband | head | 1,000 | 1 | pink and teal striped terry band | A striped pink and teal sweatband, for very serious jogging or a very serious nap. | `HAT2['Neon Sweatband']` |
| 10 | Beach Towel Poncho | body | 1,400 | 1 | hooded towel in sunset stripes | A hooded beach towel in sunset stripes, for after the Splash Pool. It is a towel, not a raincoat. | `BODY2['Beach Towel Poncho']` |
| 11 | Sunset Bandana | neck | 1,000 | 1 | orange-to-pink bandana, a little palm in the corner | An orange and pink bandana with a little palm tree in the corner. Goes with everything, mostly sunsets. | `NECK2['Sunset Bandana']` |
| 12 | Neon Palm Sign | decor, yard wall, lit | 2,000 | 2 | a palm drawn in pink and teal light tubes, no letters | A palm tree in pink and teal light tubes. After dark the whole fence feels like a holiday. | prop `ncpalmsign` |
| 13 | Plastic Flamingo Pair | decor, yard | 1,000 | 1 | two pink lawn flamingos on wire legs | Two pink lawn flamingos on wire legs. They stand on one leg all day and never get tired. Show-offs. | prop `ncflamingos` |
| 14 | Felt Palm Tree | decor, yard | 1,400 | 1 | a soft felt palm in a striped pot, stitched fronds | A soft felt palm in a striped pot. Real sago palms are very poisonous to dogs, so this one is felt all the way through. | prop `ncfeltpalm` |
| 15 | Sunset Deckchair | decor, yard | 1,500 | 2 | striped deckchair under a little parasol | A striped deckchair under a little parasol. Someone always sits in it. It is usually the dog. | prop `ncdeckchair` |
| 16 | Little Boombox | decor, yard | 1,200 | 1 | chunky stereo, big round speakers, a handle | A chunky little stereo with big round speakers. It plays nothing at all. The dog hums along anyway. | prop `ncboombox` |
| 17 | Coconut Water Bowl | decor, yard | 1,000 | 1 | a bowl painted like half a coconut, plain water | A bowl painted like half a coconut, full of plain fresh water. No straw, no umbrella: water is the best drink for a dog on a hot day. | prop `nccocobowl` |
| 18 | Squeaky Flamingo | toy (Squeaky Duck game) | 1,000 | 1 | pink flamingo with a bendy neck | Squeeze: a pink flamingo with a bendy neck that squeaks. +Happiness. | item `Squeaky Flamingo` |
| 19 | Pineapple Plush | toy (Plush Bone game) | 1,000 | 1 | round plush pineapple, soft felt leaves | Nap buddy: a soft plush pineapple, nothing spiky. +10% nap Energy. | item `Pineapple Plush` |
| 20 | Sunset Beach Ball | toy (ball play) | 1,200 | 1 | light ball in sunset stripes | Fetch: a light striped beach ball in sunset colours. 2 coins per return. | item `Sunset Beach Ball` |
| 21 | Sunset Bungalow | house | 4,000 | 3 | pink and teal bungalow on stilts, neon palm over the door | A pink and teal bungalow on little stilts, with a neon palm over the door that glows after dark. Sand in the doorway is part of the look. | house `Sunset Bungalow` |
| 22 | Surfboard Bed | bed | 2,000 | 1 | a cushion on a striped surfboard | A soft cushion on a striped surfboard. It never goes in the water. It is a bed with big dreams. | bed `Surfboard Bed` |
| 23 | Flamingo Float Bed | bed | 2,500 | 2 | a pink flamingo pool float with a cushion | A flamingo pool float filled with a cushion instead of air. It floats on the floor only. | bed `Flamingo Float Bed` |
| 24 | Frozen Mango Pops | treat (snack, cold) | 12 each | 1 | paw-shaped frozen mango and yoghurt | +10 Hunger, +10 Happiness. Cold little paws of mango and plain yoghurt. Lesson: Mango with the stone and skin taken out, blended with plain yoghurt and frozen. The stone is a choking risk, so not one goes in. | item `Frozen Mango Pops` |
| 25 | Banana Palm Biscuits | treat (snack) | 10 each | 1 | little palm-tree-shaped oat biscuits | +10 Hunger, +5 Happiness. Little biscuits shaped like palm trees. Lesson: Oat flour and mashed banana, with no sugar and no sweetener. Sweeteners like xylitol are not safe for dogs, so these have none. | item `Banana Palm Biscuits` |

**The pack, "Nice City Sunset" (items 1-6).** One piece for every Wardrobe slot (head, eyes, neck, body, feet) and a second body piece, so it
dresses a dog head to toe twice: a day look (shirt, visor, slides) and a night look (windbreaker, shades, lei). Feet stay a Kind shop slot
(like the Tokyo sneakers), and the set's fun headline costume, the Flamingo Suit, stays at the stall for coins, so a player who never pays
still gets the best joke. The perks are flavour, as for Tokyo Street.

## Balance (paw-balance, `node tools/balance_sim.js --add <the 23 one-time items>`, 30 Nov 2026)

Net coins a day (days 1-30): light 308, regular 924, keen 2,018. Every one-time price is 1.1 to 4.3 days of a regular player (no warning;
none under 1 day, none over 120). Treats are consumables, priced like every treat (10-12 each), so they are outside the 1-day rule.

| Player | The 19 coin items (26,200; treats left out) | With the pack by coins too (35,200) | Everything owned, before / after |
|---|---|---|---|
| Light | 85 days | 114 days | day 169 / day 244 |
| Regular | 28 days | 38 days | day 70 / day 101 |
| Keen | 13 days | 17 days | day 55 / day 55 (the level-20 wall) |

Walks stay the main income (54 / 64 / 74% of income); the set adds no coin source. The prices sit beside the Kind shop looks (1,500), not
beside the festival markets (45-900), which are all under today's 1-day line (a separate question, not changed here).

## Where it lives and how players hear of it

- **The place:** `nicecity`, "Nice City Boardwalk", a new building on the town map's seafront in the south-east, between the Splash Pool,
  Seashell Beach and the Seaside Cliffs Run (about map 2040, 1130; the map artist checks it clears the sea, roads and captions). Opens at
  **town level 5** (a regular player on day 2, a light player on day 4). It is never removed.
- **First word:** the level 5 card lists it ("Nice City Boardwalk"); a "New!" sticker on the map until the first visit; **Gerald's letter**
  the first time a player with the place open reaches the yard ("A little Nice City on our seafront"); Rosa's welcome toast on the first visit.
  Players already at level 5+ get the letter and the **What's new** sheet (NEWS 2.34) on the first calm yard after the update.

## The look by day and by night

- **Day:** a wooden boardwalk over pale sand, a teal sea with crayon waves behind, a low row of pastel buildings far off (blocky, no signs,
  no letters), palm trees. Three stalls with pink-and-white and teal-and-white striped awnings (Decor, Clothes, Toys), a homes stand with the
  Surfboard Bed and a treats cart with a parasol in front. The neon shapes (a palm, a flamingo, a half sun, a paw) hang on the stalls as pale,
  unlit glass tubes. The name board over the middle stall: brown Caveat on wood.
- **Dusk:** the signature look: a striped sunset sky (orange, pink, purple bands, each its own outlined fill), the sun half in the sea,
  the neon tubes switch on.
- **Night:** a navy sky with a few crayon stars and a moon, the night tint (`PawArt.tint`) over the scene, the neon shapes and stall bulbs
  lit and kept bright (the Winter Market's `lit` way), windows in the far buildings warm yellow. Rain and snow are the game's own overlays.

## Music (optional)

A soft, synth-wave-flavoured cousin of the house lo-fi for the boardwalk (`ncity` style): 82 bpm, light swing, an original 8-bar F major /
D minor progression with major-seventh colour, a warm slow-chorus pad, a gentle triangle arpeggio topline (never a bright square lead), a
soft snare with a short room, waves and gulls under it; at dusk and night the pad opens and the arpeggio slows. No quotes of any song.
**Recommended for later (v2.34.1)**: music needs the owner's listening go-ahead, and this release should not wait for it. For v2.34 the
boardwalk plays the existing Market Street music with the seaside waves and gulls (no new music).

## Deliberately left out

- Any neon lettering, logo, poster layout, or the name written in a script that looks like a game logo.
- Cars, motorbikes, boats with engines, speedboats, helicopters; sports cars as beds or houses.
- Cash, coins as decorations, money bags, safes, slot machines, cards, dice, lottery.
- Cocktails, glasses with umbrellas, coconut drinks with straws, bars, nightclubs, cigars.
- Police, sirens, stars over the dog, "wanted", masks, balaclavas, chases, jail.
- Any real palm that is toxic (sago), real flowers on the dog, grapes, chocolate, coffee, macadamia, onion, xylitol in treats.
- A Nice City item in the feet slot for coins (feet stay Kind shop), and new perks of any kind.
