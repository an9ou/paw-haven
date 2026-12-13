(function () {
'use strict';
/* =========================================================================
   Doodle Doggo prototype. Numbers come from the game proposal; the prototype
   speeds the economy up (coins x2, Bond x3, naps x15) and runs 1 game hour
   per 2.5 real minutes (a game day is one real hour; Daily rhythm, owner 3 Nov 2026).
   ========================================================================= */
const BOOST = { coins: 2, bond: 3, nap: 15 }; // Daily rhythm (owner, 3 Nov 2026): naps 6 -> 15, so with the slower clock (GAME_SEC) a nap fills Energy as fast as before
const GAME_SEC = 2.5; // real seconds per game minute (Daily rhythm): a game hour is 2.5 real minutes, a game day one real hour. tick() and applyAway() divide by it
const WALK_FULL = 5; // Daily rhythm: the first 5 walks of a Japan day pay full coins, later walks half (Bond and treasures stay full). Count: S.daily.walks
const SAVE_KEY = 'pawhaven_proto_v1', PREF_KEY = 'pawhaven_prefs_v1';
const SAVE_BACKUP_KEY = 'pawhaven_proto_v1_backup'; // same string as CL_CFG.backupKey (22b_cloud_config.js): the import/restore copy
const BOND_TH = [0, 60, 180, 450, 700, 1000, 1400, 1900, 2500, 3200]; // v2.16 First Week: Bond 2 at 60 (was 100) and Bond 3 at 180 (was 250); the rest as before. Old saves level up quietly on load (fwBondFix)

const FOOD = [
  { n: 'Fresh Water', price: 0, hunger: 0, happy: 5, energy: 10, note: 'Free. Refills every 2 game hours.' },
  { n: 'Basic Kibble', price: 5, hunger: 30, note: '+30 Hunger. Crunchy brown circles. A classic.' },
  { n: 'Puppy Kibble', price: 6, hunger: 30, pupHappy: 5, note: '+30 Hunger. Small soft bites. Puppies under 6 months get +5 Happiness.' },
  { n: 'Bone-shaped Biscuit', price: 8, hunger: 10, happy: 10, bond: 2, note: '+10 Hunger, +10 Happiness. Shaped like a bone, which is very meta.' },
  { n: 'Chicken & Rice Bowl', price: 15, hunger: 50, happy: 5, note: '+50 Hunger, +5 Happiness. Tastes like Sunday.' },
  { n: 'Salmon Pâté', price: 30, hunger: 60, happy: 10, clean: 10, note: '+60 Hunger, +10 Happiness, +10 Cleanliness (shiny coat).' },
  { n: 'Pupcake', price: 60, hunger: 20, happy: 30, note: '+30 Happiness and double Bond for 1 game hour. 1 per day.' },
  /* v2.4 Shop Day: eight dog-safe foods. `tip` is the two-sentence safety lesson (shown once on the first feed and in the shop card). */
  { n: 'Carrot Sticks', price: 4, hunger: 10, happy: 5, clean: 5, snack: true, v24: true, tip: 'Crunchy and safe raw or cooked. Cut them small for little dogs.', note: '+10 Hunger, +5 Happiness, clean teeth.' },
  { n: 'Apple Slices', price: 6, hunger: 10, happy: 10, snack: true, v24: true, tip: 'Core and seeds out, every time. Apple seeds hold a little cyanide.', note: '+10 Hunger, +10 Happiness. No seeds, ever.' },
  { n: 'Blueberry Bites', price: 8, hunger: 10, happy: 10, bond: 1, snack: true, v24: true, tip: 'Blueberries are a safe berry for dogs. Grapes and raisins never are.', note: '+10 Hunger, +10 Happiness, a little Bond.' },
  { n: 'Seedless Watermelon Cubes', price: 9, hunger: 10, happy: 10, energy: 10, snack: true, v24: true, tip: 'Seedless and rind-free only. The rind can block a tummy.', note: '+10 Hunger, +10 Happiness, +10 Energy.' },
  { n: 'Sweet Potato Chews', price: 10, hunger: 20, happy: 5, snack: true, v24: true, tip: 'Always cooked and plain, never raw. Raw sweet potato is hard to digest.', note: '+20 Hunger, +5 Happiness. A long chew.' },
  { n: 'Pumpkin Purée', price: 12, hunger: 25, happy: 5, clean: 5, v24: true, tip: 'Plain cooked pumpkin only, never pie filling. It is gentle on tummies.', note: '+25 Hunger, +5 Happiness. Gentle on tummies.' },
  { n: 'Turkey Meatballs', price: 18, hunger: 45, happy: 10, v24: true, tip: 'Plain cooked turkey, no onion or garlic. Those are poison for dogs.', note: '+45 Hunger, +10 Happiness. Sunday dinner, dog edition.' },
  // v2.5 festival foods: sold at Baker Bea's Harvest Stall only (fest), never in Kibble Corner
  { n: 'Baked Pumpkin Wedges', fest: 'leaf', price: 8, hunger: 15, happy: 10, snack: true, v25: true, tip: 'Plain baked pumpkin, no spice and no sugar. Nutmeg is not for dogs.', note: '+15 Hunger, +10 Happiness. Soft, orange, gone in two bites.' },
  { n: 'Sweet Potato Coins', fest: 'leaf', price: 9, hunger: 15, happy: 5, clean: 5, snack: true, v25: true, tip: 'Baked soft and plain, never raw. Let them cool before the first bite.', note: '+15 Hunger, +5 Happiness, clean teeth. Chewy little rounds.' },
  { n: 'Warm Bone Broth', fest: 'leaf', price: 10, hunger: 10, happy: 10, energy: 5, warm: 60, snack: true, v25: true, tip: 'Plain and strained, no onion, garlic or salt. Cooked bones can splinter, so none stay in the cup.', note: '+10 Hunger, +10 Happiness, +5 Energy, warm paws for an hour.' },
  { n: 'Ghost Biscuits', fest: 'halloween', price: 9, hunger: 10, happy: 15, snack: true, v25: true, tip: 'Plain oats and plain yoghurt, nothing else. Chocolate is never for dogs, it is poison to them.', note: '+10 Hunger, +15 Happiness. Oat biscuits with a yoghurt ghost on top.' },
  { n: 'Candy Corn Carrots', fest: 'halloween', price: 6, hunger: 10, happy: 5, clean: 5, snack: true, v25: true, tip: 'No sugar at all, just carrot. Real sweets can hold xylitol, which is poison for dogs.', note: '+10 Hunger, +5 Happiness, clean teeth. Carrot points that only look like sweets.' },
  { n: 'Monster Meatball', fest: 'halloween', price: 14, hunger: 30, happy: 10, v25: true, tip: 'Plain cooked turkey, no onion or garlic. Grapes and raisins never go near it, they are poison for dogs.', note: '+30 Hunger, +10 Happiness. A turkey meatball with a carrot-slice eye.' },
  // v2.6 Halloween 2026 pop-up foods: sold only at the Pumpkin Patch Pop-up while hwShopOpen() (fest + ed), never again after the event
  { n: 'Pumpkin Patch Pupcake', fest: 'halloween', ed: 2026, v26: true, price: 14, hunger: 15, happy: 20, snack: true, tip: 'Plain pumpkin, oat flour and plain yoghurt, no sugar. Chocolate never goes in a dog\'s cake, it is poison to them.', note: '+15 Hunger, +20 Happiness. A little pumpkin cake with a yoghurt swirl.' },
  { n: 'Apple Monster Biscuits', fest: 'halloween', ed: 2026, v26: true, price: 8, hunger: 10, happy: 10, bond: 1, snack: true, tip: 'Apple flesh only, the core and pips stay out. Oats and water hold it together, no sugar needed.', note: '+10 Hunger, +10 Happiness, a little Bond. Oat biscuits with googly apple eyes.' },
  { n: 'Sweet Potato Bones', fest: 'halloween', ed: 2026, v26: true, price: 10, hunger: 20, happy: 5, clean: 5, snack: true, tip: 'Baked plain sweet potato, never raw and never buttered. Nutmeg and other baking spices stay in the kitchen, they make dogs ill.', note: '+20 Hunger, +5 Happiness, clean teeth. Baked bone shapes to crunch.' },
  { n: 'Frozen Yoghurt Ghosts', fest: 'halloween', ed: 2026, v26: true, price: 9, hunger: 5, happy: 15, cool: 30, snack: true, tip: 'Plain yoghurt only, no sugar and no sweetener. Xylitol is poison for dogs, so check the pot every time.', note: '+5 Hunger, +15 Happiness, cools the dog. Little frozen ghosts that melt fast.' },
  // v2.8 Winter & New Year (V28.md section 1): sold only at Baker Bea's Winter Stall while their festival flag is on (fest). warm: the Warm Bone Broth rule (S.warmUntil)
  { n: 'Warm Carob Cup', fest: 'snow', price: 8, hunger: 5, happy: 15, warm: 60, snack: true, v28: true, tip: 'Carob is safe for dogs and only looks like cocoa. Real cocoa and chocolate are poison to them, so the mugs never get mixed up.', note: '+5 Hunger, +15 Happiness, warm paws for an hour. Looks like cocoa. Is not cocoa.' },
  { n: 'Snowflake Oat Cookies', fest: 'snow', price: 9, hunger: 10, happy: 10, bond: 1, snack: true, v28: true, tip: 'Rolled oats, egg and pumpkin, baked plain. Festive cookies often hide macadamia nuts, which make dogs wobbly and ill, so these have none.', note: '+10 Hunger, +10 Happiness, a little Bond. Oat cookies cut like snowflakes.' },
  { n: 'Snow Day Stew', fest: 'snow', price: 14, hunger: 30, happy: 10, v28: true, tip: 'Lean chicken with no skin and no bones. Gravy and fatty leftovers upset a dog\'s tummy, so they stay on the people plates.', note: '+30 Hunger, +10 Happiness. Chicken, carrot and green beans, cooked soft.' },
  { n: 'Pup Kinton', fest: 'newyear', price: 10, hunger: 15, happy: 15, snack: true, v28: true, tip: 'Plain mashed sweet potato, no sugar and no chestnut syrup. Mochi never goes in a dog\'s bowl, it is far too sticky to swallow safely.', note: '+15 Hunger, +15 Happiness. Golden sweet potato mash, for a lucky year.' },
  // Winter Market 2026 part 5 (docs/design/winter-market.md): sold only at the Winter Market, every December (fest 'winter', fm, no ed; festOn('winter') is never set, so never at Baker Bea's stall)
  // cold: not a warm treat (raw crunch, frozen yoghurt), so the wstall mission "Buy a warm treat" does not count it
  { n: 'Reindeer Crunch', fest: 'winter', fm: true, cold: true, price: 8, hunger: 10, happy: 10, clean: 5, snack: true, tip: 'Carrot and apple, cut small, with the core and every seed taken out. Apple seeds are not safe for dogs, so not one goes in the bag.', note: '+10 Hunger, +10 Happiness, clean teeth. Carrot sticks and apple pieces, a crunchy reindeer supper.' },
  { n: 'Turkey & Cranberry Bites', fest: 'winter', fm: true, price: 12, hunger: 20, happy: 15, snack: true, tip: 'Plain cooked turkey with no skin, bones, gravy or seasoning, and just a few fresh cranberries. Cranberry sauce is full of sugar, so only the fresh berries go in.', note: '+20 Hunger, +15 Happiness. Little turkey bites, each with a fresh cranberry on top.' },
  { n: 'Frozen Yoghurt Snowballs', fest: 'winter', fm: true, cold: true, price: 9, hunger: 5, happy: 15, bond: 1, snack: true, tip: 'Plain unsweetened yoghurt only, never a sweetened or light pot, which can hide xylitol. Dairy is a treat for dogs, so two or three little snowballs are plenty.', note: '+5 Hunger, +15 Happiness, a little Bond. Round frozen snowballs that crunch, then melt.' },
  // v2.11 Tokyo Trip (V211.md section 5.3): the Nakamise treats in Asakusa, served there like the café (tokyo + fest 'tokyo': never in a town shop or stall)
  { n: 'Sweet Potato Strip', fest: 'tokyo', tokyo: true, price: 15, hunger: 10, happy: 10, snack: true, v211: true, tip: 'Steamed and dried plain sweet potato, nothing added. Cut it into small strips so it is not a choking piece.', note: '+10 Hunger, +10 Happiness. A chewy Asakusa favourite, made for dogs.' },
  { n: 'Dog Senbei', fest: 'tokyo', tokyo: true, price: 12, hunger: 5, happy: 10, snack: true, v211: true, tip: 'A plain rice cracker made for dogs, with no salt and no soy sauce. The ones people eat are far too salty.', note: '+5 Hunger, +10 Happiness. A crunchy round rice cracker.' },
  { n: 'Frozen Pupsicle', price: 22, hunger: 15, happy: 20, energy: 10, cool: 60, snack: true, v24: true, tip: 'Frozen plain yoghurt and fruit, no xylitol ever. Let it soften a little for small dogs.', note: '+15 Hunger, +20 Happiness, +10 Energy. Cools a hot dog for 1 game hour.' },
  // v2.34 Nice City (V234.md 2): sold only at Rosa's stalls on the Nice City Boardwalk, all year (fest 'nicecity' keeps them off every shop and stall, nc is what the stall reads)
  { n: 'Frozen Mango Pops', fest: 'nicecity', nc: true, cold: true, price: 12, hunger: 10, happy: 10, snack: true, tip: 'Mango with the stone and skin taken out, blended with plain yoghurt and frozen. The stone is a choking risk, so not one goes in.', note: '+10 Hunger, +10 Happiness. Cold little paws of mango and plain yoghurt.' },
  { n: 'Banana Palm Biscuits', fest: 'nicecity', nc: true, price: 10, hunger: 10, happy: 5, snack: true, tip: 'Oat flour and mashed banana, with no sugar and no sweetener. Sweeteners like xylitol are not safe for dogs, so these have none.', note: '+10 Hunger, +5 Happiness. Little biscuits shaped like palm trees.' }
];
const TOYS = [
  { n: 'Tennis Ball', price: 40, bond: 1, note: 'Ball play: 2 coins per return.' },
  { n: 'Squeaky Duck', price: 50, bond: 1, note: 'Squeeze: +10 Happiness. The neighbours love it (no).' },
  { n: 'Rope Tug', price: 60, bond: 1, note: 'Tug-of-war: +15 Happiness, -10 Energy, +5 Bond.' },
  { n: 'Plush Bone', price: 80, bond: 1, note: 'Nap buddy: +10% nap Energy. Works automatically.' },
  { n: 'Frisbee', price: 120, bond: 3, note: 'Long floaty throws: 3 coins per return, +20 Happiness.' },
  { n: 'Puzzle Feeder', price: 150, bond: 4, note: 'Every meal: +10 Happiness and double Bond. Automatic.' },
  /* v2.4 Shop Day: five shop toys, each with its own yard play game in mods/toys.js (the Squeaky Hedgehog is a walk treasure) */
  { n: 'Snuffle Mat', price: 70, bond: 2, v24: true, note: 'Snuffle: hide kibble in the mat, the nose finds it. +Happiness, a little Bond.' },
  { n: 'Treat Cone', price: 90, bond: 2, v24: true, note: 'Lick: a treat cone to lick clean, slowly. Calm +Happiness.' },
  { n: 'Bubble Machine', price: 110, bond: 3, v24: true, note: 'Bubbles: dog-safe bubbles to chase and pop. +Happiness, +coins per pop.' },
  { n: 'Paddling Pool', price: 130, bond: 4, v24: true, note: 'Splash: a cool paddle on hot days. +Happiness, +Cleanliness, cools the dog.' },
  { n: 'Agility Tunnel', price: 150, bond: 5, v24: true, note: 'Zoom: run the tunnel, then do it again faster. +Happiness, -Energy, +Bond.' },
  /* v2.6 Halloween 2026 pop-up toys (fest + ed): only the Pumpkin Patch Pop-up sells them, each has a yard play game in mods/toys.js */
  { n: 'Squeaky Pumpkin', fest: 'halloween', ed: 2026, v26: true, price: 45, bond: 1, note: 'Squeak: a soft pumpkin that squeaks when pounced. +Happiness.' },
  { n: 'Plush Ghost', fest: 'halloween', ed: 2026, v26: true, price: 55, bond: 1, note: 'Shake: a floppy ghost to shake and carry about. +Happiness, a little Bond.' },
  { n: 'Bat-Wing Flyer', fest: 'halloween', ed: 2026, v26: true, price: 65, bond: 2, note: 'Leap: a soft flyer with felt bat wings to jump for. +Happiness, -Energy.' },
  { n: 'Trick-or-Treat Bucket', fest: 'halloween', ed: 2026, v26: true, price: 80, bond: 2, note: 'Sniff: nose out the treats hidden under the lids. +Happiness, a little Bond.' },
  /* v2.17.2 Spooky Stalls: Festive Market toys (fm), each plays an older toy game with its own look (mods/toys.js HM_TOY_GAME) */
  { n: 'Squeaky Bat', fest: 'halloween', ed: 2026, fm: true, price: 50, bond: 1, note: 'Squeeze: a soft purple bat that squeaks. +Happiness.' },
  { n: 'Pumpkin Ball', fest: 'halloween', ed: 2026, fm: true, price: 45, bond: 1, note: 'Fetch: a squishy pumpkin ball that bounces a bit wonky. 2 coins per return.' },
  { n: 'Rope Mummy', fest: 'halloween', ed: 2026, fm: true, price: 60, bond: 1, note: 'Shake: a rope toy wrapped in soft cream cloth. +Happiness, a little Bond.' },
  { n: 'Glow-in-the-Dark Bone', fest: 'halloween', ed: 2026, fm: true, price: 70, bond: 2, note: 'Night fetch: a rubber bone that glows after dark. +Happiness, -Energy.' },
  { n: 'Soft Spider Plush', fest: 'halloween', ed: 2026, fm: true, price: 65, bond: 2, note: 'Nap buddy: a round fuzzy spider with a bow. +10% nap Energy.' },
  /* Winter Market 2026 (docs/design/winter-market.md part 3): sold at the Winter Market every December (fm, no ed), each plays an older toy game with its own look (mods/toys.js HM_TOY_GAME) */
  { n: 'Squeaky Snowman', fest: 'winter', fm: true, price: 50, bond: 1, note: 'Squeeze: a soft little snowman in a bobble hat that squeaks. +Happiness.' },
  { n: 'Candy-Cane Rope', fest: 'winter', fm: true, price: 60, bond: 1, note: 'Tug-of-war: a red-and-white striped rope with a green bow. +Happiness, -Energy, a little Bond.' },
  { n: 'Plush Penguin', fest: 'winter', fm: true, price: 65, bond: 2, note: 'Nap buddy: a round soft penguin to tuck in with. +10% nap Energy.' },
  { n: 'Snowball Ball', fest: 'winter', fm: true, price: 45, bond: 1, note: 'Fetch: a fluffy white ball, a snowball that never melts. 2 coins per return.' },
  { n: 'Present Puzzle Box', fest: 'winter', fm: true, price: 75, bond: 2, note: 'Puzzle: lift the lids of a wrapped present to find the treats inside. +Happiness.' },
  /* v2.17.1 Festive Market (V2171.md): sold only at the Festive Market (fm), a ball-play toy (BL_TOYS in 49_market.js) */
  { n: 'Squeaky Ghost', fest: 'halloween', ed: 2026, fm: true, price: 50, bond: 1, note: 'Fetch: a soft little ghost that squeaks when it lands. Ball play, 2 coins a return.' },
  /* v2.11 Tokyo Trip: the Tokyo Tower souvenir stand only (tokyo + fest 'tokyo'), with its own play game in mods/toys.js */
  { n: 'Shinkansen Plush', fest: 'tokyo', tokyo: true, price: 80, bond: 1, v211: true, note: 'Zoom: a soft bullet train to roll along the ground and chase. +Happiness.' },
  /* v2.34 Nice City (V234.md 2): Rosa's toy stall only (fest 'nicecity', nc). The flamingo and the pineapple play older toy games (mods/toys.js HM_TOY_GAME), the ball is ball play (NC_BALLS, 61_nicecity.js) */
  { n: 'Squeaky Flamingo', fest: 'nicecity', nc: true, price: 1000, bond: 1, note: 'Squeeze: a pink flamingo with a bendy neck that squeaks. +Happiness.' },
  { n: 'Pineapple Plush', fest: 'nicecity', nc: true, price: 1000, bond: 1, note: 'Nap buddy: a soft plush pineapple, nothing spiky. +10% nap Energy.' },
  { n: 'Sunset Beach Ball', fest: 'nicecity', nc: true, price: 1200, bond: 1, note: 'Fetch: a light striped beach ball in sunset colours. 2 coins per return.' }
];
const CLOTHES = [
  { n: 'Red Bandana', slot: 'neck', price: 50, bond: 1, perk: '+1 dog friend on every walk.' },
  { n: 'Party Hat', slot: 'head', price: 60, bond: 3, perk: 'Pupcakes give +50% Happiness.' },
  { n: 'Bow Tie', slot: 'neck', price: 70, bond: 2, perk: 'Compliments on walks pay +2 extra coins.' },
  { n: 'Flower Crown', slot: 'head', price: 90, bond: 3, perk: '+2 leaves and flowers on every walk.' },
  { n: 'Heart Sunglasses', slot: 'eyes', price: 100, bond: 5, perk: '+10% walk Happiness on sunny days.' },
  { n: 'Yellow Raincoat', slot: 'body', price: 120, bond: 2, perk: 'Raincoat: no mud and +5 Happiness on rainy walks and outings.' },
  { n: 'Polka-dot Raincoat', slot: 'body', price: 140, bond: 2, perk: 'Raincoat: no mud and +5 Happiness in the rain. Dots are 40% more waterproof (not true).' },
  { n: 'Frog Raincoat', slot: 'body', price: 160, bond: 3, perk: 'Raincoat: no mud and +5 Happiness in the rain. Ribbit.' },
  { n: 'Bubble Raincoat', slot: 'body', price: 220, bond: 5, perk: 'Raincoat: no mud and +5 Happiness in the rain. See-through, so everyone sees the fur.' },
  { n: 'Rain Hat', slot: 'head', price: 80, bond: 2, perk: 'No soggy shake needed after rain.' },
  { n: 'Pom-pom Beanie', slot: 'head', price: 90, bond: 3, perk: 'Warm: no shivering in the snow.' },
  { n: 'Knit Winter Sweater', slot: 'body', price: 150, bond: 4, perk: 'Warm: no shivering in the snow, and snowy walks tire 10% less.' },
  { n: 'Superhero Cape', slot: 'body', price: 250, bond: 6, perk: 'Walk speed +15%. Whoosh.' },
  /* v2.4 Shop Day: eleven outfits (the Sun Hat is a walk treasure). `reward: true` ones are never sold: the Boutique skips them. */
  { n: 'Sailor Collar', slot: 'neck', price: 45, bond: 1, v24: true, perk: 'Ship-shape: the water bowl refills in 1 game hour instead of 2.' },
  { n: 'Chef Hat', slot: 'head', price: 60, bond: 2, v24: true, perk: "Chef's kiss: meals give +5 Happiness." },
  { n: 'Tutu', slot: 'body', price: 65, bond: 2, v24: true, perk: 'Twirl: the daily fashion bonus gives +10 Happiness instead of +5.' },
  { n: 'Cowboy Hat', slot: 'head', price: 70, bond: 2, v24: true, perk: 'Yeehaw: naps outdoors restore 10% more.' },
  { n: 'Pyjamas', slot: 'body', price: 80, bond: 2, v24: true, perk: 'Bedtime: naps restore 15% more. The Nightcap appears at nap time.' },
  { n: 'Bumblebee Suit', slot: 'body', price: 85, bond: 3, v24: true, perk: 'Bzzz: snacks give +5 Happiness.' },
  { n: 'Wizard Hat', slot: 'head', price: 90, bond: 4, v24: true, perk: 'Magic hands: petting gives +1 extra Bond.' },
  { n: 'Happi Coat', slot: 'body', price: 95, bond: 3, v24: true, perk: 'Festival power: Pupcake power lasts 2 game hours instead of 1.' },
  { n: 'Cozy Hoodie', slot: 'body', price: 0, bond: 1, v24: true, reward: true, perk: 'Warm: no shivering in the snow. Hood up, ears out.' },
  { n: 'Knit Scarf', slot: 'neck', price: 0, bond: 1, v24: true, reward: true, perk: 'Warm: no shivering in the snow. Mrs. Plum knitted too much again.' },
  // v2.5 festival clothes: sold at the Harvest Stall only (fest), never in the Boutique; the Rosette is a parade reward
  { n: 'Leaf Beret', slot: 'head', fest: 'leaf', price: 55, bond: 1, v25: true, perk: 'Warm: no shivering in the snow. Tilted, like a painter.' },
  { n: 'Autumn Scarf', slot: 'neck', fest: 'leaf', price: 50, bond: 1, v25: true, perk: 'Warm: no shivering in the snow. With the Leaf Beret, the daily fashion bonus gives +10 Happiness.' },
  { n: 'Ghost Sheet', slot: 'body', fest: 'halloween', price: 60, bond: 1, v25: true, perk: 'Boo: the parade loves it. Nobody can see the tail wag, but it is wagging.' },
  { n: 'Pumpkin Suit', slot: 'body', fest: 'halloween', price: 65, bond: 1, v25: true, perk: 'Round: naps in the Pumpkin Cottage restore 10% more.' },
  { n: 'Parade Rosette', slot: 'neck', fest: 'halloween', price: 0, bond: 1, v25: true, reward: true, perk: 'Pride: won at the Halloween costume parade. It is a little bent.' },
  // v2.6 Halloween 2026 pop-up clothes (fest + ed): perks are flavour only
  { n: 'Witch Hat', slot: 'head', fest: 'halloween', ed: 2026, v26: true, price: 60, bond: 1, perk: 'Pointy: a crooked tip and an orange band. It is not magic, but it looks it.' },
  { n: 'Vampire Cape', slot: 'body', fest: 'halloween', ed: 2026, v26: true, price: 75, bond: 1, perk: 'Swish: a high collar and a red lining. Very dramatic, not at all bitey.' },
  { n: 'Candy Corn Bandana', slot: 'neck', fest: 'halloween', ed: 2026, v26: true, price: 50, bond: 1, perk: 'Sweet look: candy-corn stripes and no actual sugar.' },
  { n: 'Bat Wings', slot: 'body', fest: 'halloween', ed: 2026, v26: true, price: 70, bond: 1, perk: 'Flap: felt wings that bounce when the tail wags.' },
  // v2.11.1 Halloween 2026 costumes (V2111.md 3): body slot, each with its own head piece, so the hat comes off while one is worn
  { n: 'Pumpkin Patch Suit', slot: 'body', fest: 'halloween', ed: 2026, v26: true, price: 70, bond: 1, perk: 'Round and proud: crayon pumpkin ribs, a leafy collar and a curly stem on top.' },
  { n: 'Trick-or-Treat Ghost', slot: 'body', fest: 'halloween', ed: 2026, v26: true, price: 70, bond: 1, perk: 'Boo: a soft sheet with two eye holes and a little pumpkin bucket to carry.' },
  { n: 'Little Bat Costume', slot: 'body', fest: 'halloween', ed: 2026, v26: true, price: 75, bond: 1, perk: 'Flutter: a purple hood with pointy ears, small wings and an orange frill.' },
  /* v2.17.2 Spooky Stalls: ten Halloween Market costumes (fm: sold only at the Festive Market, 49_market.js) */
  { n: 'Little Witch Hat & Cape', slot: 'body', fest: 'halloween', ed: 2026, fm: true, price: 75, bond: 1, perk: 'Spellbound: a short purple cape with yellow stars and a small crooked hat. No spells, only cuddles.' },
  { n: 'Scarecrow Overalls', slot: 'body', fest: 'halloween', ed: 2026, fm: true, price: 70, bond: 1, perk: 'Harvest look: patched denim dungarees and a floppy straw hat. The crows want to be friends.' },
  { n: 'Mummy Wraps', slot: 'body', fest: 'halloween', ed: 2026, fm: true, price: 70, bond: 1, perk: 'Wrapped up: soft cream bandages and a band above the eyes. One loose end, on purpose.' },
  { n: 'Skeleton Suit', slot: 'body', fest: 'halloween', ed: 2026, fm: true, price: 75, bond: 2, perk: 'Glow bones: a soft black suit with friendly white crayon bones and a little bone hair clip.' },
  { n: 'Black Cat Ears & Bow', slot: 'body', fest: 'halloween', ed: 2026, fm: true, price: 60, bond: 1, perk: 'Meow?: black felt cat ears and a big orange bow on the tail. Nobody is fooled. Everybody approves.' },
  { n: 'Pirate Hat & Sash', slot: 'body', fest: 'halloween', ed: 2026, fm: true, price: 75, bond: 2, perk: 'Ahoy: a black tricorn with a paw print and a red sash. No eyepatch, both eyes on the snacks.' },
  { n: 'Dinosaur Hood', slot: 'body', fest: 'halloween', ed: 2026, fm: true, price: 85, bond: 2, perk: 'Rawr: a green suit with soft spikes and a hood with felt teeth. The face stays open for kisses.' },
  { n: 'Little Owl Wings', slot: 'body', fest: 'halloween', ed: 2026, fm: true, price: 70, bond: 2, perk: 'Hoo: soft brown feathered wings and a band with two ear tufts. Wise-looking, at least.' },
  { n: 'Wizard Robe & Star Hat', slot: 'body', fest: 'halloween', ed: 2026, fm: true, price: 85, bond: 3, perk: 'Starlight: a navy robe with stars and a moon, and a tall star-tipped hat.' },
  { n: 'Lion Mane', slot: 'neck', fest: 'halloween', ed: 2026, fm: true, price: 60, bond: 1, perk: 'Roar (quietly): a big golden mane round the face. Every dog is the king of the yard.' },
  /* Winter Market 2026 (docs/design/winter-market.md part 2): ten costumes sold at the Winter Market every December (fm, no ed); perks are flavour only */
  { n: 'Father Christmas Suit', slot: 'body', fest: 'winter', fm: true, price: 85, bond: 2, perk: 'Ho ho ho: a red coat with fluffy white trim, a big belt and a floppy hat with a pompom. The beard is optional, and missing.' },
  { n: 'Little Elf Outfit', slot: 'body', fest: 'winter', fm: true, price: 70, bond: 1, perk: 'Busy helper: a green tunic with a pointy hem, a red collar and a pointy hat with a bell on the tip.' },
  { n: 'Gingerbread Pup Suit', slot: 'body', fest: 'winter', fm: true, price: 70, bond: 1, perk: 'Iced: a soft brown suit with white icing squiggles and two gumdrop buttons. A look, not a snack.' },
  { n: 'Snowman Suit', slot: 'body', fest: 'winter', fm: true, price: 75, bond: 1, perk: 'Frosty: a white suit with coal buttons and a little top hat. The carrot sits on the hat, well away from the nose.' },
  { n: 'Polar Bear Hood', slot: 'body', fest: 'winter', fm: true, price: 80, bond: 2, perk: 'Warm: no shivering in the snow. A fluffy white suit and a hood with two round bear ears, the face open for kisses.' },
  { n: 'Penguin Suit', slot: 'body', fest: 'winter', fm: true, price: 80, bond: 2, perk: 'Waddle: black and white with two little flippers, and a tiny penguin face on top of the hood.' },
  { n: 'Puffer Jacket', slot: 'body', fest: 'winter', fm: true, price: 75, bond: 1, perk: 'Warm: no shivering in the snow. A bright quilted puffer with a pink trim and a zip pull, and a hat still fits on top.' },
  { n: 'Nutcracker Jacket & Hat', slot: 'body', fest: 'winter', fm: true, price: 85, bond: 3, perk: 'Attention: a red soldier jacket with gold buttons and a tall black hat with a red plume. Stands to attention for snacks.' },
  { n: 'Snowflake Wings', slot: 'body', fest: 'winter', fm: true, price: 70, bond: 2, perk: 'Flutter: pale blue paper snowflakes on a soft strap. No two are the same.' },
  { n: 'Jingle Bell Collar', slot: 'neck', fest: 'winter', fm: true, price: 55, bond: 1, perk: 'Jingle: a soft red felt collar with three little gold bells. Everyone hears you coming.' },
  // v2.8 Winter & New Year (V28.md section 1): the Winter Stall sells the first three (fest), the Rosette is the contest reward, the Hood comes in Gerald's New Year card (ed: 2027, never sold)
  { n: 'Very Ugly Sweater', slot: 'body', fest: 'snow', price: 65, bond: 1, v28: true, perk: 'Warm: no shivering in the snow. Knitted by someone who has never seen a dog, or a snowflake.' },
  { n: 'Reindeer Antlers', slot: 'head', fest: 'snow', price: 55, bond: 1, v28: true, perk: 'Jingle: a little bell on each antler. Not warm. Very festive.' },
  { n: 'Snowflake Snood', slot: 'neck', fest: 'snow', price: 50, bond: 1, v28: true, perk: 'Warm: no shivering in the snow. A knitted tube, so no ends to trip on.' },
  { n: 'Ugly Sweater Rosette', slot: 'neck', fest: 'lights', price: 0, bond: 1, v28: true, reward: true, perk: 'Pride: won at the Ugly Sweater Contest. It is uglier than the sweater.' },
  { n: 'Year of the Sheep Hood', slot: 'head', fest: 'newyear', ed: 2027, price: 0, bond: 1, v28: true, reward: true, perk: 'Warm: no shivering in the snow. Woolly sheep ears for the Year of the Sheep. The Border Collie has been told.' },
  // v2.11 Tokyo Trip (V211.md section 5.3): souvenir bandanas, sold only at the stands in Tokyo (tokyo + fest 'tokyo')
  { n: 'Shibuya Bandana', slot: 'neck', fest: 'tokyo', tokyo: true, price: 60, bond: 1, v211: true, perk: 'Scramble: green, with little crossing stripes. Everyone stops to say hello.' },
  { n: 'Asakusa Bandana', slot: 'neck', fest: 'tokyo', tokyo: true, price: 60, bond: 1, v211: true, perk: 'Lucky red: a tiny lantern in the corner, like the big one at the temple gate.' },
  { n: 'Tokyo Tower Bandana', slot: 'neck', fest: 'tokyo', tokyo: true, price: 60, bond: 1, v211: true, perk: 'Tall look: orange and white stripes, like the tower on a sunny day.' },
  { n: 'Astronaut Helmet', slot: 'head', price: 0, bond: 1, v24: true, reward: true, perk: 'Space-proof: no soggy shake after rain, no shivering in the snow.' },
  // v2.15 Around Town (V215.md 6.2): the Splash Pool gives it free on the first visit (S.pool.vest), never sold; worn automatically in the water (45_pool.js)
  { n: 'Doggy Life Vest', slot: 'body', price: 0, bond: 1, v215: true, reward: true, perk: 'Safe swimmer: a bright vest with two buckles. Free from the Splash Pool.' },
  // v2.17 Dog Days (V217.md 2): the Bond 10 gifts on the Bond track (48_dogdays.js), never sold; bond 1 so no level-up card lists them as a shop unlock
  { n: 'Crayon Crown', slot: 'head', price: 0, bond: 1, v217: true, reward: true, perk: 'Best friends: a wobbly paper crown, coloured in with every crayon in the box. A Bond 10 gift.' },
  { n: 'Golden Collar', slot: 'neck', price: 0, bond: 1, v217: true, reward: true, perk: 'Best friends: a shiny gold collar with a little heart tag. A Bond 10 gift.' },
  // v2.28 Stories and stars (V228.md 2, 56_stories.js): the 10 Bond stars keepsake, never sold
  { n: 'Star Collar', slot: 'neck', price: 0, bond: 1, v228: true, reward: true, perk: 'Ten Bond stars: a blue crayon collar with a little gold star tag.' },
  // v2.24 Kind shop (V224.md 1, 52_kindshop.js): sold only in the kind shop (ks: the pack it belongs to), never in the Boutique, a stall, a market, a level list or a journey.
  // reward: true keeps every older shop list off them, bond 1 keeps them off every Bond and level-up card. Looks only: the perks are flavour
  { n: 'Golden Name Tag', slot: 'neck', price: 0, bond: 1, ks: 'supporter', reward: true, perk: 'Thank you: a gold bone tag on a blue collar. From the Supporter Pack.' },
  { n: 'Sukajan Jacket', slot: 'body', price: 0, bond: 1, ks: 'tokyo', reward: true, perk: 'Tokyo Street: a shiny jacket with a pink blossom and a gold star stitched on the back. Very cool, very soft.' },
  { n: 'Bucket Hat', slot: 'head', price: 0, bond: 1, ks: 'tokyo', reward: true, perk: 'Tokyo Street: a floppy canvas hat. It keeps the sun off one ear at a time.' },
  { n: 'Little Sneakers', slot: 'feet', price: 0, bond: 1, ks: 'tokyo', reward: true, perk: 'Tokyo Street: four tiny sneakers with pink lace dots. They come off for naps.' },
  { n: 'Paw Tote', slot: 'neck', price: 0, bond: 1, ks: 'tokyo', reward: true, perk: 'Tokyo Street: a little canvas tote with a paw print, for one biscuit and big plans.' },
  { n: 'Round Shades', slot: 'eyes', price: 0, bond: 1, ks: 'tokyo', reward: true, perk: 'Tokyo Street: round sunglasses. Nobody has ever looked so relaxed.' },
  { n: 'Lucky Cat Charm', slot: 'neck', price: 0, bond: 1, ks: 'tokyo', reward: true, perk: 'Tokyo Street: a tiny lucky cat on the collar, one paw up to wave hello.' },
  // Promo-code looks (docs/design/promo-items.md): only from a promotion code the owner posts for followers, never sold or earned (promo; reward keeps every
  // shop, market, stall, level and Bond list off them; bond 1 keeps them off the Bond-up cards). Looks only: the perk is flavour. Drawn in dogs/pawart_dogs.js (NECK2)
  { n: 'Follower Star Bandana', slot: 'neck', price: 0, bond: 1, promo: true, reward: true, perk: 'Thank you for following: a sky-blue bandana with crayon stars and a tiny paw print. Only from a code.' },
  // v2.30 "Better together" (V230.md 3): the friend invite gift, for the new player and the friend who invited them. Never sold or earned otherwise
  { n: 'Friendship Bandana', slot: 'neck', price: 0, bond: 1, promo: true, reward: true, perk: 'A matching bandana for two friends: lavender with two little hearts side by side. From a friend\'s invite.' },
  // v2.34 Nice City (V234.md 2): Rosa's clothes stall only, all year, for coins (fest 'nicecity', nc). Looks only: the perks are flavour. Drawn in dogs/pawart_dogs.js
  { n: 'Flamingo Suit', slot: 'body', fest: 'nicecity', nc: true, price: 1800, bond: 2, perk: 'A fluffy pink flamingo suit with folded wings. Standing on one leg is optional.' },
  { n: 'Palm Tree Hat', slot: 'head', fest: 'nicecity', nc: true, price: 1200, bond: 1, perk: 'A straw hat with a little felt palm tree on top. Shade for the dog and for one very small imaginary crab.' },
  { n: 'Neon Sweatband', slot: 'head', fest: 'nicecity', nc: true, price: 1000, bond: 1, perk: 'A striped pink and teal sweatband, for very serious jogging or a very serious nap.' },
  { n: 'Beach Towel Poncho', slot: 'body', fest: 'nicecity', nc: true, price: 1400, bond: 1, perk: 'A hooded beach towel in sunset stripes, for after the Splash Pool. It is a towel, not a raincoat.' },
  { n: 'Sunset Bandana', slot: 'neck', fest: 'nicecity', nc: true, price: 1000, bond: 1, perk: 'An orange and pink bandana with a little palm tree in the corner. Goes with everything, mostly sunsets.' },
  // v2.34 Kind shop pack "Nice City Sunset" (V234.md 5, 52_kindshop.js): exactly like Tokyo Street (ks, reward, bond 1), each also for coins in the Kind shop
  { n: 'Flamingo Shirt', slot: 'body', price: 0, bond: 1, ks: 'nicecity', reward: true, perk: 'Nice City Sunset: a loose holiday shirt with pink flamingos and palm leaves. One button is always undone. Nobody knows which.' },
  { n: 'Neon Windbreaker', slot: 'body', price: 0, bond: 1, ks: 'nicecity', reward: true, perk: 'Nice City Sunset: a crinkly jacket in teal, pink and purple. It rustles when the dog wags, so it rustles a lot.' },
  { n: 'Neon Sun Visor', slot: 'head', price: 0, bond: 1, ks: 'nicecity', reward: true, perk: 'Nice City Sunset: a pink sun visor with a teal brim. The ears go over the top, for air.' },
  { n: 'Sunset Shades', slot: 'eyes', price: 0, bond: 1, ks: 'nicecity', reward: true, perk: 'Nice City Sunset: square shades with sunset-striped lenses. The dog looks very relaxed and slightly famous.' },
  { n: 'Paper Flower Lei', slot: 'neck', price: 0, bond: 1, ks: 'nicecity', reward: true, perk: 'Nice City Sunset: a string of paper flowers. Paper, so there is nothing to nibble.' },
  { n: 'Little Pool Slides', slot: 'feet', price: 0, bond: 1, ks: 'nicecity', reward: true, perk: 'Nice City Sunset: four tiny pool slides. Flip, flop, flip, flop. They come off for naps.' },
  // v2.35.1 "More Nice City" (V234.md 5b): five more looks in the same pack, the same way (ks nicecity, reward, Bond 1; each also for coins in the Kind shop)
  { n: 'Pastel Blazer', slot: 'body', price: 0, bond: 1, ks: 'nicecity', reward: true, perk: 'Nice City Sunset: a pink blazer over a white tee, sleeves rolled up to show mint cuffs. Very smart for a dog with no meetings.' },
  { n: 'Aviator Shades', slot: 'eyes', price: 0, bond: 1, ks: 'nicecity', reward: true, perk: 'Nice City Sunset: teardrop shades with thin gold rims and sunset lenses. Cool, calm and still on squirrel watch.' },
  { n: 'Gold Chain Collar', slot: 'neck', price: 0, bond: 1, ks: 'nicecity', reward: true, perk: 'Nice City Sunset: chunky crayon-gold links with a round medallion and a little bone on it. Light as a biscuit.' },
  { n: 'Palm Bucket Hat', slot: 'head', price: 0, bond: 1, ks: 'nicecity', reward: true, perk: 'Nice City Sunset: a teal bucket hat with a pink band and three palm leaves. Shade for the nose, room for the ears.' },
  { n: 'Palm Bomber Jacket', slot: 'body', price: 0, bond: 1, ks: 'nicecity', reward: true, perk: 'Nice City Sunset: a purple satin jacket with a palm and a setting sun on the side. It swishes all the way to the park.' }
];
const HOUSES = [
  { n: 'Cardboard Box', price: 0, bond: 1, comfort: 0, hd: 4, note: 'Free. Has a flap. Smells like delivery.' },
  { n: 'Classic Wooden Doghouse', price: 300, bond: 2, comfort: 0.15, hd: 3.5, note: 'A name plate! Spelled almost right.' },
  { n: 'Cozy Cottage', price: 800, bond: 4, comfort: 0.30, hd: 3, note: 'Chimney, flower box, mortgage.' },
  { n: 'Snow Igloo', price: 1500, bond: 6, comfort: 0.40, hd: 3, note: 'Cool and cozy. Huskies get double the bonus.' },
  { n: 'Treehouse Den', price: 2500, bond: 7, comfort: 0.55, hd: 2.5, note: 'Has a ladder. Dogs cannot climb ladders. Details.' },
  { n: 'Royal Castle Kennel', price: 5000, bond: 9, comfort: 0.75, hd: 2, note: 'Cardboard turrets. Fit for royalty, or a very good boy.' },
  /* v2.4 Shop Day: six houses. The Rocket Ship (`reward: true`) is the second mission-stamp reward and is never sold. */
  { n: 'Little Tea House', price: 450, bond: 3, comfort: 0.20, hd: 3, v24: true, note: 'A teapot on the roof. The dog does not drink tea. The teapot is for guests.' },
  { n: 'Beach Hut', price: 650, bond: 4, comfort: 0.25, hd: 3, v24: true, note: 'Striped door, surfboard, sand in everything.' },
  { n: 'Camper Van', price: 1200, bond: 5, comfort: 0.35, hd: 2.5, v24: true, note: 'The wheels are painted on. It has never moved. It has been everywhere.' },
  { n: 'Pumpkin Cottage', price: 1800, bond: 6, comfort: 0.45, hd: 2.5, v24: true, note: 'Round orange walls and a leaf for a roof. Smells faintly of pie.' },
  { n: 'Lighthouse Kennel', price: 3000, bond: 8, comfort: 0.60, hd: 2, v24: true, note: 'The lamp turns at night. Ships are confused.' },
  { n: 'Friendly Haunted Kennel', price: 900, bond: 3, comfort: 0.25, hd: 3, fest: 'halloween', ed: 2026, fm: true, note: 'A crooked purple house with smiling ghost curtains. The only thing it haunts is the food bowl.' }, // v2.17.2 Spooky Stalls (Festive Market)
  { n: 'Gingerbread Kennel', price: 900, bond: 3, comfort: 0.25, hd: 3, fest: 'winter', fm: true, note: 'A little brown house with white icing on the roof and gumdrops by the door. A look, not a snack: it is wood all the way through.' }, // Winter Market 2026 (docs/design/winter-market.md part 4), sold every December
  { n: 'Rocket Ship', price: 0, bond: 1, comfort: 0.55, hd: 2, v24: true, reward: true, note: 'Countdown painted on the side. Launch is cancelled, forever, for naps.' },
  // v2.24 Kind shop (V224.md 1): the Supporter House, only in the Supporter Pack (never for coins); the comfort of a mid house
  { n: 'Golden Paw Cottage', price: 0, bond: 1, comfort: 0.32, hd: 3, ks: 'supporter', reward: true, note: 'A blue bell roof, gold trim, a heart window and a golden paw on the weathervane. A thank-you from Gerald.' },
  // v2.34 Nice City (V234.md 2): Rosa's homes stand only (fest 'nicecity', nc). hd 3: never a house for 3 dogs (the Camper Van rule, V222.md 3.2)
  { n: 'Sunset Bungalow', price: 4000, bond: 3, comfort: 0.30, hd: 3, fest: 'nicecity', nc: true, note: 'A pink and teal bungalow on little stilts, with a neon palm over the door that glows after dark. Sand in the doorway is part of the look.' }
];
const SLOTS = ['head', 'eyes', 'neck', 'body', 'feet']; // v2.24: feet (the Little Sneakers, V224.md 2); the Wardrobe shows its row only with the kind shop on or shoes owned
const SLOT_NAME = { head: 'Head', eyes: 'Eyes', neck: 'Neck', body: 'Body', feet: 'Feet' };
const TRICKS = [
  { n: 'Sit', bond: 1, fx: 'sit', pose: 'sit' },
  { n: 'Paw', bond: 2, fx: 'tk-paw', pose: 'sit' },
  { n: 'Lie Down', bond: 3, fx: 'tk-lie', pose: 'sit' },
  { n: 'Roll Over', bond: 4, fx: 'tk-roll', pose: 'happy' },
  { n: 'Spin', bond: 5, fx: 'tk-spin', pose: 'happy' },
  { n: 'Play Dead', bond: 6, fx: 'tk-dead', pose: 'sleep' },
  { n: 'Speak', bond: 7, fx: 'speak', pose: 'happy' },
  { n: 'Dance', bond: 8, fx: 'tk-dance', pose: 'happy' },
  { n: 'Bow', bond: 9, fx: 'tk-bow', pose: 'idle' },
  { n: 'Signature', bond: 10, fx: 'sig', pose: 'happy' }
];
const SIG = {
  shiba: { n: 'The Dramatic Faint', fx: 'tk-dead', pose: 'sleep', say: 'I have died. Bury me in pâté.' },
  corgi: { n: 'The Loaf', fx: 'tk-lie', pose: 'sit', say: 'I am bread now.' },
  golden: { n: 'Zoomies', fx: 'tk-zoom', pose: 'walk', say: 'NYOOOOOM' },
  dachs: { n: 'The Noodle Wiggle', fx: 'tk-dance', pose: 'happy', say: 'Wiggle wiggle. The back half is late.' },
  husky: { n: 'Opera Howl', fx: 'tk-bow', pose: 'happy', say: 'AWOOOOOOOOOOOOO (bravo)' },
  mutt: { n: 'The Lean', fx: 'tk-lean', pose: 'pet', say: '*leans on you with full love*' },
  chihuahua: { n: 'The Tiny Tornado', fx: 'tk-tornado', pose: 'walk', always: true, snd: 'alert', say: 'I AM A WEATHER EVENT.' },
  pug: { n: 'The Snort Spin', fx: 'tk-spin', pose: 'happy', always: true, snd: 'huff', say: '*snort* *spin* *snort* Ta-da.' },
  greyhound: { n: 'The Zoomie Lap', fx: 'tk-lap', pose: 'walk', always: true, say: '45 mph. Now I need a 20-hour nap.' },
  beagle: { n: 'The Big Bay', fx: 'tk-bow', pose: 'speak', snd: 'howl', say: 'AROOOOOOOOOO!' },
  poodle: { n: 'The Prance', fx: 'tk-dance', pose: 'dance', say: 'Note the footwork. Note the pom-poms.' },
  collie: { n: 'The Eye', fx: 'tk-perk', pose: 'crouch', say: 'I am herding you with my eyes. Please sit.' },
  samoyed: { n: 'The Sammy Smile', fx: 'tk-bow', pose: 'happy', snd: 'talk', say: 'Woo-woo! That was the smile. Now with sound.' },
  frenchie: { n: 'The Sploot', fx: 'tk-lie', pose: 'down', always: true, snd: 'huff', say: 'Back legs out. Belly on the cool floor. Perfect.' },
  akita: { n: 'The Quiet Vigil', fx: 'tk-perk', pose: 'sit', say: 'I will wait here. I am very good at waiting.' },
  spitz: { n: 'The Show-off', fx: 'tk-dance', pose: 'happy', say: 'Look at the fluff. Now look at the fluff from the side.' },
  pom: { n: 'The Tiny Spin', fx: 'tk-spin', pose: 'happy', always: true, snd: 'alert', say: 'Spin, yip, spin. That is my whole act and it is perfect.' },
  afghan: { n: 'The Hair Flip', fx: 'tk-dance', pose: 'happy', say: 'Note the flow. Note the shine. Do not note the knots.' },
  dane: { n: 'The Tall Bow', fx: 'tk-bow', pose: 'happy', say: 'A bow. From very high up. Sorry about the ceiling.' },
  mastiff: { n: 'The Great Flop', fx: 'tk-lie', pose: 'down', say: 'Down I go. Slowly. All of me. Please wait.' },
  gsd: { n: 'The Salute', fx: 'tk-bow', pose: 'sit', say: 'Ready. Alert. Waiting for orders. Any orders. Even snacks.' },
  // v2.12 Fourteen New Friends
  dobie: { n: 'The Sentry Sit', fx: 'tk-perk', pose: 'sit', say: 'Perimeter checked. Threat level: cuddle. You may approach.' },
  corso: { n: 'The Gentle Lean', fx: 'tk-lean', pose: 'pet', say: '*leans slowly* This is how a guardian hugs. Please do not move.' },
  pitbull: { n: 'The Wiggle Hug', fx: 'tk-dance', pose: 'happy', say: 'The whole back half is wagging. I cannot stop it. Come here for a hug.' },
  minpin: { n: 'The High Prance', fx: 'tk-dance', pose: 'happy', say: 'Knees up. Chin up. I am a very small horse.' },
  lab: { n: 'The Dinner Dance', fx: 'tk-dance', pose: 'happy', say: 'Is it dinner? Is it dinner? It is dinner. I knew it.' },
  malamute: { n: 'The Woo-Woo Speech', fx: 'tk-bow', pose: 'happy', snd: 'talk', say: 'Woo-woo-WOO! That was a speech. You may applaud.' },
  chow: { n: 'The Lion Pose', fx: 'tk-perk', pose: 'sit', say: 'Behold the mane. Do not touch the mane. Just behold.' },
  stdpoodle: { n: 'The Big Pirouette', fx: 'tk-spin', pose: 'happy', say: 'A full turn on long legs. The Miniature Poodle is taking notes.' },
  schnauzer: { n: 'The Eyebrow Raise', fx: 'tk-perk', pose: 'sit', say: 'I raised my eyebrows. That means I saw you. And the leaf.' },
  westie: { n: 'The Dig Dance', fx: 'tk-dance', pose: 'happy', say: 'Dig, dig, dance. Where did the dirt go? Everywhere. Ta-da.' },
  yorkie: { n: 'The Tiny Diva Spin', fx: 'tk-spin', pose: 'happy', always: true, snd: 'alert', say: 'I am small and I am a star. The bow stays on. Always.' },
  bichon: { n: 'The Powder Puff Spin', fx: 'tk-spin', pose: 'happy', say: 'Boing, boing, spin. I am a cloud with a very happy tail.' },
  maltese: { n: 'The Silk Swish', fx: 'tk-bow', pose: 'happy', say: 'A gentle bow and a swish of silk. Applause may be quiet.' },
  shihtzu: { n: 'The Royal Flop', fx: 'tk-lie', pose: 'down', say: 'The top-knot stays up. The rest of me is a rug. Goodnight, court.' },
  // v2.21 Five New Friends (V221.md 4)
  dalmatian: { n: 'The Spot Check', fx: 'tk-spin', pose: 'happy', say: 'A full spin so you can count the spots. Still too many. Ta-da.' },
  bernese: { n: 'The Big Gentle Lean', fx: 'tk-bow', pose: 'sit', say: 'I lean on you very slowly. That is a Bernese hug. You are welcome.' },
  aussie: { n: 'The Round-Up', fx: 'tk-dance', pose: 'happy', say: 'Everyone is in a neat circle now. Even the leaves. Job done.' },
  cavalier: { n: 'The Royal Ear Swish', fx: 'tk-bow', pose: 'sit', say: 'A bow, a swish of the ears and a very sweet look. That is the whole show.' },
  jrt: { n: 'The Pogo Jump', fx: 'tk-spin', pose: 'happy', say: 'Boing. Boing. BOING. I can see over the fence now. Hello, fence.' }
};
const SIG_FB = { n: 'The Grand Finale', fx: 'tk-bow', pose: 'happy', say: 'Ta-da! (Applause, please.)' };
const sigOf = (k) => SIG[k] || SIG_FB;
/* v1.7: every breed key in the game, in PawArt order (unknown keys fall back to generic content) */
const BREED_KEYS = ['shiba', 'corgi', 'golden', 'dachs', 'husky', 'mutt', 'chihuahua', 'pug', 'greyhound', 'beagle', 'poodle', 'collie', 'samoyed', 'frenchie', 'akita', 'spitz', 'pom', 'afghan', 'dane', 'mastiff', 'gsd', 'dobie', 'corso', 'pitbull', 'minpin', 'lab', 'malamute', 'chow', 'stdpoodle', 'schnauzer', 'westie', 'yorkie', 'bichon', 'maltese', 'shihtzu',
  'dalmatian', 'bernese', 'aussie', 'cavalier', 'jrt'];
/* v2.21 "Five New Friends" (V221.md): five breeds appended. They launch with v2.20 "Little Helps" on the owner's date, so they are off until the same
   switch (v221On() = ms2On(), 24b_missions2.js: MS2_LIVE, the Pages-only window.__ddMs2Test or the dev panel's prefs.ms2Test). While off no list a player can
   see has them: adoption and the shelter starters (dogsList), rescues, the shelter roster and the playdate board (liveBreedKeys, the same draws as
   v2.20), Dog Cards (dcBreeds), the Journal's breeds and mixes (liveBreeds, brLive) and the passing town dogs. Their table rows are always there.
   Art: until the ART lanes land a breed, artKey() draws it as the neutral mutt (never ships: v221_breeds fails while MS2_LIVE is on without the art). */
const V221_KEYS = ['dalmatian', 'bernese', 'aussie', 'cavalier', 'jrt'];
function v221On() { try { return typeof ms2On === 'function' && !!ms2On(); } catch (e) { return false; } } // the one switch (24b_missions2.js loads later: a call before it is off)
const brLive = (k) => !V221_KEYS.includes(k) || v221On(); // a breed key a player may see now
const liveBreedKeys = () => (v221On() ? BREED_KEYS : BREED_KEYS.filter(brLive)); // BREED_KEYS while on, the 35 older keys (the v2.20 draws) while off
const ROUTES = {
  park: { n: 'Sunny Park', bond: 1, secs: 60, energy: 15, happy: 15, clean: 5, coins: [20, 30], bp: 8, pool: ['coin', 'leaf', 'flower', 'bone'] },
  river: { n: 'Riverside Trail', bond: 2, secs: 75, energy: 25, happy: 20, clean: 10, coins: [35, 50], bp: 11, pool: ['coin', 'leaf', 'shell'] },
  woods: { n: 'Maple Woods', bond: 5, secs: 90, energy: 30, happy: 25, clean: 15, coins: [50, 70], bp: 13, pool: ['coin', 'acorn', 'leaf', 'flower'], dig: 3 },
  beach: { n: 'Seashell Beach', bond: 8, secs: 90, energy: 30, happy: 30, clean: 20, coins: [60, 80], bp: 15, pool: ['coin', 'shell'], dig: 3 },
  /* v2.15 run tracks (V215.md 6.3, 46_tracks.js): these rows stay in ROUTES only while mpOn() (trSync). Each sits inside today's route tiers (town 25-35, woods 50-70, beach 60-80) */
  sunflower: { n: 'Sunflower Lanes', bond: 2, secs: 60, energy: 15, happy: 15, clean: 5, coins: [25, 35], bp: 9, pool: ['coin', 'flower', 'leaf'], v215: true },
  bamboo: { n: 'Bamboo Grove Trail', bond: 4, secs: 75, energy: 25, happy: 22, clean: 10, coins: [40, 55], bp: 12, pool: ['coin', 'leaf', 'acorn'], v215: true },
  cliffs: { n: 'Seaside Cliffs Run', bond: 7, secs: 90, energy: 30, happy: 28, clean: 12, coins: [55, 70], bp: 14, pool: ['coin', 'shell', 'flower'], v215: true }
};
/* ---------- v1.1 treasure hunt: treasures are only found on walks, never sold ---------- */
const RARITY = ['Common', 'Uncommon', 'Rare', 'Legendary'];
const RAR_P = [55, 30, 12, 3];
const RAR_COINS = [40, 80, 150, 300];
const ALL_ROUTES = ['park', 'river', 'woods', 'beach'];
const TR = (n, kind, slot, r, routes, ab, txt, extra = {}) => Object.assign({ n, kind, slot, r: RARITY.indexOf(r), routes: routes === 'any' ? ALL_ROUTES : routes, ab, txt }, extra);
const TREASURES = [
  TR('Acorn Cap', 'wearable', 'head', 'Uncommon', ['woods', 'park'], 'Squirrel Diplomacy', '+1 dig per walk while worn.'),
  TR('Explorer Goggles', 'wearable', 'eyes', 'Rare', ['river', 'woods'], 'Eagle-ish Eye', 'The correct dig spot shows a faint sparkle while worn.'),
  TR('Seashell Necklace', 'wearable', 'neck', 'Uncommon', ['beach', 'river'], 'Tide Sense', 'The Nose-o-meter reacts from twice as far away while worn.'),
  TR('Mossy Poncho', 'wearable', 'body', 'Common', ['woods', 'river'], 'Puddle-proof', 'Puddles do not lower Cleanliness while worn.'),
  TR('Clover Collar', 'wearable', 'neck', 'Legendary', 'any', 'Lucky Dog', 'Doubles the Rare and Legendary treasure chances while worn.'),
  TR('Wild Berries', 'food', null, 'Common', ['park', 'woods'], 'Trail Snack', 'Feed: +15 Hunger, +10 Energy. Use on a walk (Bag): +15 seconds of walk time.'),
  TR("Duck's Picnic Sandwich", 'food', null, 'Uncommon', ['river', 'park'], 'Stolen Lunch', 'Feed: +40 Hunger, +15 Happiness. The duck wants it back.'),
  TR('Golden Bone', 'food', null, 'Rare', 'any', 'Pure Gold', 'Feed: +60 Bond points and a Glowing mood for 1 game day (Happiness stays at 80 or more).'),
  TR('Driftwood Stick', 'toy', null, 'Common', ['beach', 'river'], 'Splinter Bonus', 'Play ball with it: +1 coin per return.'),
  TR('Rubber Chicken', 'toy', null, 'Uncommon', ['park'], 'Honk of Wisdom', 'Tricks are learned in 2 taps instead of 3. It honks. Automatic.'),
  TR('Glow Ball', 'toy', null, 'Rare', ['woods', 'beach'], 'Easy Glow', 'Play ball with it: it glows after dark, so it never gets lost.'),
  TR('Lucky Penny', 'charm', 'charm', 'Common', ['park', 'river'], 'Pocket Luck', '+10% coins on walks while equipped.'),
  TR('Sparkle Stone', 'charm', 'charm', 'Rare', ['river', 'beach'], 'Strange Hum', 'Petting gives +5 extra Happiness while equipped. It hums. Something about it feels... important later.'),
  TR('Old Map Piece (Park)', 'quest', null, 'Uncommon', ['park'], 'Map Piece', '1 of 4 pieces of the Doodle Doggo Treasure Map.', { piece: 'park' }),
  TR('Old Map Piece (River)', 'quest', null, 'Uncommon', ['river'], 'Map Piece', '1 of 4 pieces of the Doodle Doggo Treasure Map.', { piece: 'river' }),
  TR('Old Map Piece (Woods)', 'quest', null, 'Rare', ['woods'], 'Map Piece', '1 of 4 pieces of the Doodle Doggo Treasure Map.', { piece: 'woods' }),
  TR('Old Map Piece (Beach)', 'quest', null, 'Rare', ['beach'], 'Map Piece', '1 of 4 pieces of the Doodle Doggo Treasure Map.', { piece: 'beach' }),
  /* v2.4 Shop Day: two treasures (never sold) */
  TR('Sun Hat', 'wearable', 'head', 'Uncommon', ['beach', 'park'], 'Shady Business', 'Hot days do not bother the dog while worn.', { v24: true }),
  TR('Squeaky Hedgehog', 'toy', null, 'Uncommon', ['woods', 'park'], 'Squeak of Honour', 'Squeeze it and the dog answers. It hops. Three squeaks and it rolls up.', { v24: true }),
  /* v2.15 run tracks (V215.md 6.3): six treasures, never sold; they are in TREASURES only while mpOn() (trSync in 46_tracks.js). Abilities reuse existing perks */
  TR('Sunflower Collar', 'wearable', 'neck', 'Uncommon', ['sunflower'], 'Fresh Paws', 'Puddles do not lower Cleanliness while worn.', { v215: true }),
  TR('Lucky Horseshoe', 'charm', 'charm', 'Rare', ['sunflower'], 'Good Fortune', '+1 dig per walk while equipped.', { v215: true }),
  TR('Bamboo Ring', 'toy', null, 'Common', ['bamboo'], 'Ring Toss', 'Play ball with it: it floats on a gentle toss, and 3 coins per return.', { v215: true }),
  TR('Paper Lantern', 'charm', 'charm', 'Uncommon', ['bamboo'], 'Lantern Glow', 'Ball play after dark: the ball glows, so it never gets lost.', { v215: true }),
  TR('Sea Glass', 'charm', 'charm', 'Rare', ['cliffs'], 'Sea Sense', 'The Nose-o-meter reacts from twice as far away while equipped.', { v215: true }),
  TR('Sailor Cap', 'wearable', 'head', 'Uncommon', ['cliffs'], 'Steady Sailor', 'Hot days do not bother the dog while worn.', { v215: true })
];
const TFOOD = [
  { n: 'Wild Berries', hunger: 15, energy: 10, note: 'Treasure. +15 Hunger, +10 Energy. On a walk: +15 seconds.' },
  { n: "Duck's Picnic Sandwich", hunger: 40, happy: 15, note: 'Treasure. +40 Hunger, +15 Happiness.' },
  { n: 'Golden Bone', hunger: 0, golden: true, note: 'Treasure. +60 Bond and Glowing for a whole game day.' }
];
const FOOD_ALL = FOOD.concat(TFOOD);
const TWEAR = TREASURES.filter((t) => t.kind === 'wearable').map((t) => ({ n: t.n, slot: t.slot, price: 0, bond: 1, perk: `${t.ab}: ${t.txt}`, treasure: true }));
const ALL_WEAR = CLOTHES.concat(TWEAR);
const CHARMS = TREASURES.filter((t) => t.kind === 'charm').map((t) => ({ n: t.n, slot: 'charm', perk: `${t.ab}: ${t.txt}` }));
const FETCH_TOYS = ['Tennis Ball', 'Frisbee', 'Driftwood Stick', 'Glow Ball'];
const ROUTE_WORD = { park: 'in the park', river: 'near water', woods: 'under the trees', beach: 'in the sand', sunflower: 'among the sunflowers', bamboo: 'in the bamboo', cliffs: 'by the cliffs' };
const ROUTE_HINT = { park: 'Found in the park...', river: 'Found near water...', woods: 'Found under the trees...', beach: 'Found in the sand...', sunflower: 'Found among the sunflowers...', bamboo: 'Found in the bamboo...', cliffs: 'Found by the cliffs...' };
const JUNK = [['junk-sock', 'An old sock. Pepper is very proud.'], ['junk-rock', 'A rock shaped like a slightly different rock.'], ['junk-sock', 'Half a sandwich. The duck wants it back.'], ['junk-rock', 'A bottle cap. Shiny! Worthless! Shiny!']];
const CLUES = {
  far: ['Smells like... nothing much. Keep walking.', 'Sniff. Grass. Just grass. Disappointing grass.', 'The nose says: not here. Not even close.'],
  warm: ['Smells like... adventure. And ducks.', 'Something interesting is up ahead. Probably.', 'Warmer! The nose is wiggling.'],
  hot: ['IT IS RIGHT AROUND HERE. Somewhere. Close.', 'The nose is going bananas. Dig nearby!', 'Hot hot hot! This smells like treasure.'],
  past: ['Hmm. We may have walked past it.', 'The smell is behind us now. Oops.']
};
/* ---------- v1.2.1 places: where the dog hangs out ---------- */
const PLACES = {
  yard: { n: 'Home Yard', bond: 1, out: true }, house: { n: 'Cozy House', bond: 1, out: false }, park: { n: 'Sunny Park', bond: 1, out: true },
  river: { n: 'Riverside', bond: 2, out: true }, woods: { n: 'Maple Woods', bond: 5, out: true }, beach: { n: 'Seashell Beach', bond: 8, out: true },
  market: { n: 'Market Street', bond: 1, out: true }
};
const PLACE_LINES = {
  shiba: { house: 'The sofa is mine now. I have decided.', park: 'Other dogs may admire me from a distance.', river: 'The ducks are staring. I am staring harder.', woods: 'Shady. Mysterious. Like me.', beach: 'Sand in my curl. This is a crisis.', market: 'I will wait outside. Like royalty.' },
  corgi: { house: 'Is that the kitchen? I smell the kitchen.', park: 'Picnics! People here drop snacks!', river: 'The ducks have bread. I want the bread.', woods: 'Mushrooms! Can I eat mushrooms? (No.)', beach: 'Sand zoomies! My legs are perfect for sand!', market: 'Kibble Corner smells AMAZING from here.' },
  golden: { house: 'Couch! Rug! Lamp! I love the house!', park: 'So many friends! So many balls!', river: 'WATER! Can I swim? I am swimming. In my mind.', woods: 'Sticks! The whole place is sticks!', beach: 'The waves keep coming back to play with me!', market: 'Everyone here is my best friend.' },
  dachs: { house: 'Under the sofa is a whole other world.', park: 'Something is buried under this bench. I know it.', river: 'The mud here is premium mud.', woods: 'I could dig here for a hundred years.', beach: 'Infinite sand. Infinite digging. I am home.', market: 'I will sniff every shop door. Twice.' },
  husky: { house: 'Indoors. Fine. AWOO quietly.', park: 'AWOO at every dog in the park! Hello!', river: 'The river is singing. I will sing back. AWOO.', woods: 'This is wolf territory. I am the wolf.', beach: 'Too much sun, not enough snow. AWOO anyway.', market: 'AWOO! (Shopping noises.)' },
  mutt: { house: 'Can I lie on your feet? Thank you.', park: 'I like it here. Can we stay a bit?', river: 'The water sounds nice. Like you.', woods: 'Quiet trees. Quiet me. Happy.', beach: 'I found a shell. It is for you.', market: 'I will wait right here for you. Promise.' },
  chihuahua: { house: 'Sofa secured. Window secured. Toaster under observation.', park: 'Every dog here is twelve times my size. I will bark at all of them.', river: 'The ducks are a threat. I have informed them.', woods: 'A leaf moved. I have filed a report.', beach: 'The waves keep coming back. I keep yelling. It is working.', market: 'I will guard the door. From everyone. Forever.' },
  pug: { house: 'Sofa. Blanket. Snort. Perfect.', park: 'I walked here. That counts as exercise. Can we sit?', river: 'The ducks have bread. I am also bread-shaped. We are allies.', woods: 'Too many trees. Not enough benches. snort.', beach: 'Sand is just a big warm bed. Goodnight.', market: 'Kibble Corner. Kibble. Corner. snort snort.' },
  greyhound: { house: 'Found the softest spot. Lying on it upside down now.', park: 'So much space. Must... sprint... once. Okay, done. Nap.', river: 'Long legs, shallow water. I am basically a heron.', woods: 'Trees are just things I go around at 45 mph.', beach: 'A whole beach of runway! ZOOM. ...zzz.', market: 'I will lean on your legs while you shop. All of my weight.' },
  beagle: { house: 'Someone had toast here three days ago. I can prove it.', park: 'Hot dog stand: 200 metres. Picnic: 50 metres. Squirrel: everywhere.', river: 'Fish. Mud. Duck. A sandwich from Tuesday. Rich smells here.', woods: 'This trail smells like a rabbit with a story. AROOO!', beach: 'Seaweed, sunscreen, chips. My nose is on holiday.', market: 'I can smell every shop at once. It is a lot. I love it.' },
  poodle: { house: 'I have chosen the good cushion. Obviously.', park: 'The other dogs run in circles. I run in shapes.', river: 'I will admire the water. I will not enter the water. The hair.', woods: 'Twigs in my curls. This is a crisis.', beach: 'Sand gets into curls and never leaves. I am being brave.', market: 'I would like to see the Boutique. For research.' },
  collie: { house: 'Everyone is in the kitchen. I have checked. Twice.', park: 'So many dogs. None of them in a line. I can fix that.', river: 'The ducks are in a group. Good ducks.', woods: 'Every tree is accounted for. I counted.', beach: 'The waves keep leaving. I keep bringing them back.', market: 'I will keep the shoppers together. Nobody wanders off.' },
  samoyed: { house: 'The sofa is now fluffier. That is me. I am on it.', park: 'Everyone here gets a smile. Even the pigeon.', river: 'Cold water is my favourite water. Woo-woo!', woods: 'The shade is nice. The leaves stick to me. I am a leaf dog now.', beach: 'Too warm for me. I will smile from the shade.', market: 'Hello, shop. Hello, person. Hello, other person. Woo!' },
  frenchie: { house: 'Sofa. Cushion. Your foot. All good seats.', park: 'I walked to the bench. Now I sit on the bench.', river: 'I do not swim. I sink. I will watch from here.', woods: 'Nice and shady. My kind of walk.', beach: 'Hot sand, flat face. Shade, please. *snort*', market: 'I will sit on your foot while you shop.' },
  akita: { house: 'I will lie by the door and keep an eye on things.', park: 'Hello, park. I will meet the other dogs slowly. One at a time.', river: 'Calm water. I like calm water. I will sit and watch it.', woods: 'Quiet trees. I could sit here all day.', beach: 'Wide sand and a long sea. I will sit and look at it with you.', market: 'I will wait outside the shop. I am very good at waiting.' },
  spitz: { house: 'The sofa is white. I am white. We match.', park: 'Look at me! Look at my fluff! Hello, everyone!', river: 'Splashy! I will go close. Not too close. The fluff.', woods: 'A sunny patch! I will stand in it and sparkle.', beach: 'Sand sticks to fluff. I am a beige dog now. Hello!', market: 'Hello, shop! Do you like my coat? Everyone does.' },
  pom: { house: 'Tiny dog, huge sofa. I am the king of it.', park: 'Every dog here is bigger than me. I will still lead.', river: 'The water is big and I am small. Yip. I will watch from your arms.', woods: 'I am the size of a leaf. A very bossy leaf.', beach: 'The sand is deep. I am a very fluffy ship.', market: 'Carry me and I will tell the shops what to do.' },
  afghan: { house: 'I have chosen the best cushion. I am draped on it. Please do not disturb the drape.', park: 'The wind in my hair. Everyone please notice the wind in my hair.', river: 'I admire the water. My ears may touch it. Nothing else.', woods: 'Twigs in my coat. A tragedy. A very elegant tragedy.', beach: 'Sand in the silk. I will walk like it is a runway.', market: 'I will pose by the door. Admiration is free.' },
  dane: { house: 'The sofa fits half of me. The other half is on the floor. It is fine.', park: 'Hello, small dogs. Hello. Down there. I will be careful.', river: 'The water only reaches my knees. I feel tall. I am tall.', woods: 'Low branches again. I am sorry, trees.', beach: 'So much sand. I will lie in a long line of it.', market: 'I can see over every stall. Everything looks tasty from up here.' },
  mastiff: { house: 'Sofa. Mine. It now has a mastiff on it. The dent stays.', park: 'I will sit here and be a friendly hill. Visitors welcome.', river: 'Drool, water, drool. Mostly drool.', woods: 'Shade and a log. The log is a pillow now.', beach: 'Warm sand and a big sigh. That is the whole plan.', market: 'I will wait here. Please step over my feet. They are big.' },
  gsd: { house: 'I have checked every room. All is in order. Reporting.', park: 'So many dogs and so many jobs. I will start with the ball.', river: 'I will patrol the bank. Nothing is wrong. Still patrolling.', woods: 'Trails! Scents! Tasks! Everything is a task!', beach: 'The sand is flat and the ball is round. Throw it.', market: 'I will stand by you. Anyone suspicious will be sniffed.' },
  // v2.12 Fourteen New Friends
  dobie: { house: 'I have checked every window. Now I will lie where I can see all the doors.', park: 'I will patrol the whole park once. Then I will lean on a friend.', river: 'Water, mud, ducks. I am on watch. The ducks are on notice.', woods: 'Every rustle is under review. So far it is only squirrels.', beach: 'Wide open sand. I can see everything. I may need my coat soon.', market: 'I will stand by the door and look serious. Then I will accept a pat.' },
  corso: { house: 'This is my house. I am its calm, large guardian. Sit anywhere. Not there.', park: 'I will stand in the middle and be a friendly wall. Visitors welcome.', river: 'Slow water, slow dog. We understand each other.', woods: 'A quiet path. I will walk in front of you. Just in case.', beach: 'The sea is big. I am bigger. We are both calm about it.', market: 'I will stay close. Anyone nice may say hello. Slowly.' },
  pitbull: { house: 'Sofa! Blanket! You! This is the best room and I am wiggling all of it.', park: 'So many new friends! I have not met them yet but I love every one!', river: 'Splash! My whole back half is wagging in the water!', woods: 'Sticks and smells and you! My three favourite things!', beach: 'Sand zoomies! The wagging makes even more sand!', market: 'Hello, shop! Hello, shopper! Hello, other shopper! Hug?' },
  minpin: { house: 'I have checked the sofa, the window and the sock. I found the sock.', park: 'I am prancing. Everyone please notice the prancing. High knees!', river: 'The river is long and I am quick. I will race it. I lose. I race again.', woods: 'Tiny dog, huge forest. Everything is a gap I can fit through.', beach: 'The sand is cold on my toes. I will zoom until they warm up.', market: 'Carry me in your coat and I will supervise the whole market from there.' },
  lab: { house: 'The kitchen is that way. I am not going. I am just standing near it.', park: 'Balls! Friends! More balls! I might burst with joy.', river: 'WATER! I was born for this! Splash splash splash!', woods: 'Sticks! Puddles! Mud! A perfect day. Do you have a snack?', beach: 'Waves AND a ball AND you? Is it my birthday?', market: 'Kibble Corner smells so good. I am being very patient. Very. Patient.' },
  malamute: { house: 'Indoors is warm. Woo. Can we go somewhere with snow? Woo-woo.', park: 'Hello, park! Woo-woo! That was a long hello. I have more.', river: 'Cold water! My favourite kind! I will dig a hole in it.', woods: 'This is the best digging ground. I will tell you all about it. Woo.', beach: 'Sun, sand and a thick coat. Shade and water, please. Woo.', market: 'Woo-woo! I am telling the whole market about my day.' },
  chow: { house: 'I have chosen this cushion. It is mine. You may sit near it.', park: 'I will observe the park from here. Do not take it personally.', river: 'Water. Interesting. I will watch it from a dignified distance.', woods: 'A calm forest and a calm lion. We approve of each other.', beach: 'Thick coat, warm sand. Shade and water, please. Then admire me.', market: 'Many people. I will stay by your leg and look unimpressed. It suits me.' },
  stdpoodle: { house: 'I have chosen the best chair. The Miniature Poodle may have the second best.', park: 'I will run a few elegant laps. Then I will learn a trick, for fun.', river: 'A paddle! Poodles were water dogs once. I remember. Mostly.', woods: 'Twigs in the topknot. I will be brave about it.', beach: 'Long legs, long beach. I could run to the horizon. Gracefully.', market: 'The Boutique! My cousin the Miniature Poodle recommends it. Strongly.' },
  schnauzer: { house: 'I have checked every room. The beard approves.', park: 'Ten dogs, four leaves and a pigeon. I will report on all of them.', river: 'Ducks. I have notes. Many notes.', woods: 'A rustle! A twig! A squirrel! This is an emergency. A happy one.', beach: 'Sand in the beard. I will be a very gritty philosopher.', market: 'I will guard the door. The eyebrows will do the rest.' },
  westie: { house: 'Sofa, cushion, dig in the cushion. Why not? It is a good cushion.', park: 'Hello, everyone! I am a very small white dog with very large plans.', river: 'A muddy bank. I will dig. Tomorrow I will be white again. Probably.', woods: 'A hole! Somebody dug a hole. I will make it bigger.', beach: 'Sand is just dry mud. I will dig it. Hello, sand.', market: 'I will march along the shops like a tiny white chrysanthemum on a mission.' },
  yorkie: { house: 'The sofa is mine. The cushion is mine. You may sit on the floor.', park: 'Big dogs everywhere. I will stroll straight through. They will move.', river: 'Water is wet. I have decided I do not love that. Carry me, please.', woods: 'Leaves in the silk. I will allow it. Briefly.', beach: 'Sand and silk are not friends. Hold me and I will look at it.', market: 'Carry me and I will supervise. Put me down and I will still supervise.' },
  bichon: { house: 'A fluffy cushion! We match! I will bounce on it in a circle.', park: 'Hello! Hello! Hello! I am so happy I could pop like a cloud!', river: 'The water is lovely. I will watch it. I will not get my puff wet.', woods: 'Bounce, bounce, leaf. Bounce, bounce, stick. This is a great game.', beach: 'Sand on my puff. I am a sugar cookie now. Hello!', market: 'Everyone says I look like a cotton ball. I say thank you.' },
  maltese: { house: 'A soft cushion and a window. I will lie on both. Gracefully.', park: 'I will float around the park. Please notice the silk.', river: 'Water near my fringe. I will admire it from your arms.', woods: 'The leaves are very big. I am a small white cloud among them.', beach: 'The sand is rough on silk. I will watch it from your lap.', market: 'A small dog in a long white coat. I will wait by you and look lovely.' },
  shihtzu: { house: 'The sofa is soft. The sun is warm. I am not moving. Goodnight.', park: 'I walked to a bench. I sat on the bench. That was the whole walk.', river: 'Water. Ducks. Shade. I will watch from the nicest spot.', woods: 'Shady and quiet. My kind of walk. Wake me if there is a snack.', beach: 'Hot sand, short nose. Shade and water, please. Then a nap.', market: 'I will ride in your arms and wave at the shops with my top-knot.' },
  // v2.21 Five New Friends (V221.md 4)
  dalmatian: { house: 'The sofa is white. I am white with spots. We match. Mostly.', park: 'A whole park to run around! I will do laps. Many laps.', river: 'Water! I will run alongside it. That is what I do best. Running alongside.', woods: 'The trees have spots of sunlight. Like me. Hello, cousins.', beach: 'Sand on spots. Spots on sand. I am a very fun puzzle now.', market: 'I will trot beside you past every stall, nice and neat. Like a coach dog.' },
  bernese: { house: 'I found the coolest spot on the floor. I will be a rug there now.', park: 'Hello, everybody. I am big and fluffy and I would like to say hello to all of you.', river: 'Cool water. Lovely. I will just stand in it for a while.', woods: 'Mountains, almost. Trees, definitely. I feel at home.', beach: 'The sea breeze is nice and cool. The sand is for lying in.', market: 'I will walk slowly so everyone can pat me. It is a public service.' },
  aussie: { house: 'Everything is in its place. I checked. Twice. Now what is my job?', park: 'So many dogs to keep in a group. I will help. They did not ask. I will help.', river: 'The ducks are in a line. I did that. You are welcome, ducks.', woods: 'Trails! Sticks! Things to watch! My brain is very busy and very happy.', beach: 'I will herd the waves. They keep coming back. Good waves.', market: 'I will keep an eye on the whole street. Every stall. Every pigeon.' },
  cavalier: { house: 'A cushion, a sunny window and you. That is my perfect day.', park: 'A gentle stroll and a sniff of the flowers. Then a lap, please.', river: 'I will look at the river from right here. Next to you. That is the best view.', woods: 'Leaves stick to my ears. I am wearing the woods now.', beach: 'Sand in my ear feathers. I am a little beach now. A sweet one.', market: 'Everyone says hello to me here. I say hello back with my whole tail.' },
  jrt: { house: 'I checked under the sofa. And behind it. And inside it. All clear.', park: 'Ball! Squirrel! Hole! Ball again! I love this place!', river: 'Splash! I went in. I came out. I went in again. Very fast.', woods: 'Something lives under that root. I must say hello. With digging.', beach: 'Dig, dig, dig. I am going to the other side of the world.', market: 'I am small and very quick. I can see every stall from down here.' }
};
const DUCK_LINES = ['A duck looks at you. You look at the duck. Nobody blinks.', 'The ducks are holding a meeting. You were not invited.', 'One duck is wearing a tiny hat. Probably.'];
const FAV = {
  shiba: { food: ['Salmon Pâté'], toy: 'Plush Bone', act: 'tricks' },
  corgi: { food: ['Pupcake', 'Bone-shaped Biscuit'], toy: 'Puzzle Feeder', act: 'feeding' },
  golden: { food: ['Basic Kibble'], toy: 'Tennis Ball', act: 'fetch' },
  dachs: { food: ['Bone-shaped Biscuit'], toy: 'Squeaky Duck', act: 'digging' },
  husky: { food: ['Chicken & Rice Bowl'], toy: 'Rope Tug', act: 'walks' },
  mutt: { food: [], toy: null, act: 'petting' },
  chihuahua: { food: ['Salmon Pâté'], toy: 'Squeaky Duck', act: 'petting' },
  pug: { food: ['Pupcake', 'Chicken & Rice Bowl'], toy: 'Plush Bone', act: 'feeding' },
  greyhound: { food: ['Chicken & Rice Bowl'], toy: 'Frisbee', act: 'fetch' },
  beagle: { food: ['Basic Kibble', 'Bone-shaped Biscuit'], toy: 'Puzzle Feeder', act: 'digging' },
  poodle: { food: ['Salmon Pâté'], toy: 'Puzzle Feeder', act: 'tricks' },
  collie: { food: ['Chicken & Rice Bowl'], toy: 'Frisbee', act: 'fetch' },
  samoyed: { food: ['Chicken & Rice Bowl'], toy: 'Rope Tug', act: 'walks' },
  frenchie: { food: ['Pupcake'], toy: 'Plush Bone', act: 'petting' },
  akita: { food: ['Chicken & Rice Bowl'], toy: 'Tennis Ball', act: 'walks' },
  spitz: { food: ['Bone-shaped Biscuit'], toy: 'Frisbee', act: 'tricks' },
  pom: { food: ['Salmon Pâté'], toy: 'Squeaky Duck', act: 'petting' },
  afghan: { food: ['Salmon Pâté'], toy: 'Frisbee', act: 'walks' },
  dane: { food: ['Chicken & Rice Bowl'], toy: 'Plush Bone', act: 'petting' },
  mastiff: { food: ['Pupcake'], toy: 'Rope Tug', act: 'feeding' },
  gsd: { food: ['Chicken & Rice Bowl'], toy: 'Puzzle Feeder', act: 'tricks' },
  // v2.12 Fourteen New Friends
  dobie: { food: ['Chicken & Rice Bowl'], toy: 'Rope Tug', act: 'walks' },
  corso: { food: ['Pupcake'], toy: 'Plush Bone', act: 'petting' },
  pitbull: { food: ['Pupcake'], toy: 'Rope Tug', act: 'petting' },
  minpin: { food: ['Salmon Pâté'], toy: 'Squeaky Duck', act: 'tricks' },
  lab: { food: ['Basic Kibble', 'Pupcake'], toy: 'Tennis Ball', act: 'fetch' },
  malamute: { food: ['Chicken & Rice Bowl'], toy: 'Rope Tug', act: 'digging' },
  chow: { food: ['Salmon Pâté'], toy: 'Plush Bone', act: 'walks' },
  stdpoodle: { food: ['Salmon Pâté'], toy: 'Frisbee', act: 'tricks' },
  schnauzer: { food: ['Bone-shaped Biscuit'], toy: 'Puzzle Feeder', act: 'walks' },
  westie: { food: ['Bone-shaped Biscuit'], toy: 'Squeaky Duck', act: 'digging' },
  yorkie: { food: ['Salmon Pâté'], toy: 'Plush Bone', act: 'petting' },
  bichon: { food: ['Pupcake'], toy: 'Squeaky Duck', act: 'tricks' },
  maltese: { food: ['Salmon Pâté'], toy: 'Plush Bone', act: 'petting' },
  shihtzu: { food: ['Pupcake'], toy: 'Plush Bone', act: 'feeding' },
  // v2.21 Five New Friends (V221.md 4)
  dalmatian: { food: ['Chicken & Rice Bowl'], toy: 'Frisbee', act: 'walks' },
  bernese: { food: ['Basic Kibble'], toy: 'Plush Bone', act: 'petting' },
  aussie: { food: ['Bone-shaped Biscuit'], toy: 'Frisbee', act: 'tricks' },
  cavalier: { food: ['Salmon Pâté'], toy: 'Plush Bone', act: 'petting' },
  jrt: { food: ['Bone-shaped Biscuit'], toy: 'Tennis Ball', act: 'digging' }
};
const BARK = { shiba: 1.1, corgi: 1.35, golden: 0.9, dachs: 1.2, husky: 0.8, mutt: 1.0, chihuahua: 1.7, pug: 0.95, greyhound: 0.75, beagle: 1.0, poodle: 1.25, collie: 1.15, samoyed: 0.95, frenchie: 0.9, akita: 0.65, spitz: 1.3, pom: 1.6, afghan: 0.85, dane: 0.5, mastiff: 0.45, gsd: 0.95, dobie: 0.85, corso: 0.5, pitbull: 1, minpin: 1.55, lab: 0.95, malamute: 0.85, chow: 0.7, stdpoodle: 1.1, schnauzer: 1.4, westie: 1.35, yorkie: 1.6, bichon: 1.2, maltese: 1.15, shihtzu: 1, dalmatian: 1, bernese: 0.6, aussie: 1.15, cavalier: 1.3, jrt: 1.45 };
const FALLBACK_DOGS = [
  { key: 'shiba', name: 'Mochi', breed: 'Shiba Inu', personality: 'Proud, independent, dramatic', joke: 'heh.' },
  { key: 'corgi', name: 'Biscuit', breed: 'Corgi', personality: 'Cheerful, greedy for food', joke: 'Is that a snack? Is everything a snack?' },
  { key: 'golden', name: 'Sunny', breed: 'Golden Retriever', personality: 'Friendly, loves fetch', joke: 'I love you. Who are you?' },
  { key: 'dachs', name: 'Noodle', breed: 'Dachshund', personality: 'Curious, loves digging', joke: 'The rest of me is on its way.' },
  { key: 'husky', name: 'Frost', breed: 'Husky', personality: 'Energetic, chatty (howls)', joke: 'AWOOO.' },
  { key: 'mutt', name: 'Pepper', breed: 'Shelter Mutt', personality: 'Loyal, gentle', joke: 'Hi. Can I come home with you?' },
  { key: 'chihuahua', name: 'Peanut', breed: 'Chihuahua', personality: 'Tiny, fearless, dramatic guard dog', joke: 'I am the security system.' },
  { key: 'pug', name: 'Dumpling', breed: 'Pug', personality: 'Snorty, cuddly, lazy, food-loving', joke: 'snort.' },
  { key: 'greyhound', name: 'Rocket', breed: 'Greyhound', personality: 'Gentle couch potato who sprints in bursts', joke: '45 mph. Then a 20-hour nap.' },
  { key: 'beagle', name: 'Bagel', breed: 'Beagle', personality: 'Nose-led, food-obsessed, bays loudly', joke: 'Smelled that from three streets away.' },
  { key: 'poodle', name: 'Pretzel', breed: 'Miniature Poodle', personality: 'Thinks it is the smartest one in the room. It is.', joke: 'Haircut optional. Dignity not.' },
  { key: 'collie', name: 'Scout', breed: 'Border Collie', personality: 'Has counted the sheep. There are no sheep. Has counted you.', joke: 'Will herd the puppies, the ducks and the furniture.' },
  { key: 'samoyed', name: 'Cloud', breed: 'Samoyed', personality: 'Smiles so the snow does not stick. Also just smiles.', joke: 'Sheds a second dog every spring.' },
  { key: 'frenchie', name: 'Brioche', breed: 'French Bulldog', personality: 'Snores, snorts, sits on your foot. All three at once.', joke: 'Breathes like a tiny engine. Shade and water, please.' },
  { key: 'akita', name: 'Kuma', breed: 'Akita', personality: 'Calm, loyal, quietly proud. Waits by the gate.', joke: 'I will wait for you. I am very good at waiting.' },
  { key: 'spitz', name: 'Daifuku', breed: 'Japanese Spitz', personality: 'A white fluffball, cheerful, a bit of a show-off.', joke: 'Yes, I am this white on purpose. Look at me.' },
  { key: 'pom', name: 'Mikan', breed: 'Pomeranian', personality: 'A tiny fluffy loudspeaker. Spins when happy.', joke: 'Yip! That was my indoor voice.' },
  { key: 'afghan', name: 'Saffron', breed: 'Afghan Hound', personality: 'Elegant and aloof. Not one hair out of place.', joke: 'I do not fetch. I glide.' },
  { key: 'dane', name: 'Waffle', breed: 'Great Dane', personality: 'A gentle giant who follows you from room to room.', joke: 'I am a lap dog. Your lap is just too small.' },
  { key: 'mastiff', name: 'Crumpet', breed: 'English Mastiff', personality: 'Huge, slow and sweet. Naps in the biggest patch of shade.', joke: 'A little drool is how I say I love you.' },
  { key: 'gsd', name: 'Strudel', breed: 'German Shepherd', personality: 'Clever and alert. Loves a job, any job.', joke: 'Ears up. On duty. Was that a squirrel?' },
  // v2.12 Fourteen New Friends
  { key: 'dobie', name: 'Espresso', breed: 'Doberman', personality: 'A big softie in a sleek coat. Keeps watch, then wants a cuddle.', joke: 'I am on guard. Please guard me with a blanket.' },
  { key: 'corso', name: 'Cannoli', breed: 'Cane Corso', personality: 'A calm, gentle guardian. Keeps an eye on the whole family.', joke: 'I am very serious. Except when you scratch my ears.' },
  { key: 'pitbull', name: 'Peaches', breed: 'Pit Bull', personality: 'A wiggly, people-loving goofball. Every stranger is a new best friend.', joke: 'My whole back half wags. I cannot stop it.' },
  { key: 'minpin', name: 'Jellybean', breed: 'Miniature Pinscher', personality: 'A tiny, fearless bundle of energy. Prances everywhere.', joke: 'I am not small. Everything else is big.' },
  { key: 'lab', name: 'Butter', breed: 'Labrador Retriever', personality: 'Friendly, food-loving and always ready for a swim.', joke: 'Is it dinner? It feels like dinner.' },
  { key: 'malamute', name: 'Maple', breed: 'Alaskan Malamute', personality: 'A big fluffy sled dog who talks back. Loves snow and digging.', joke: 'Woo-woo. That means I disagree.' },
  { key: 'chow', name: 'Bao', breed: 'Chow Chow', personality: 'A dignified fluffy lion with a blue tongue. Picks friends carefully.', joke: 'I am not grumpy. This is just my face.' },
  { key: 'stdpoodle', name: 'Madeleine', breed: 'Standard Poodle', personality: 'A tall, clever, curly athlete. Learns tricks before you teach them.', joke: 'I am the big poodle. The small one is my cousin.' },
  { key: 'schnauzer', name: 'Muesli', breed: 'Miniature Schnauzer', personality: 'Bearded, bossy and very alert. Reports every leaf.', joke: 'The beard is for wisdom. And soup.' },
  { key: 'westie', name: 'Shortbread', breed: 'West Highland White Terrier', personality: 'A cheerful little white terrier. Digs first, asks later.', joke: 'I was white this morning. I promise.' },
  { key: 'yorkie', name: 'Toffee', breed: 'Yorkshire Terrier', personality: 'A tiny terrier with silky hair and a giant attitude.', joke: 'I am in charge here. Please lift me onto the sofa.' },
  { key: 'bichon', name: 'Meringue', breed: 'Bichon Frise', personality: 'A happy cotton ball who bounces everywhere.', joke: 'Is this a haircut or a cloud? Yes.' },
  { key: 'maltese', name: 'Marshmallow', breed: 'Maltese', personality: 'A gentle little lap dog in a long white coat.', joke: 'I do not walk. I float, elegantly.' },
  { key: 'shihtzu', name: 'Wonton', breed: 'Shih Tzu', personality: 'A relaxed lap dog with a top-knot and big opinions about naps.', joke: 'Top-knot up. Nap time down.' },
  // v2.21 Five New Friends (V221.md 4): the SP rows the ART lanes give dogs/pawart_dogs.js copy these
  { key: 'dalmatian', name: 'Sprinkles', breed: 'Dalmatian', personality: 'A spotty athlete who loves a long run and a crowd to show off to.', joke: 'Yes, I have counted my spots. I lost count. Twice.' },
  { key: 'bernese', name: 'Fondue', breed: 'Bernese Mountain Dog', personality: 'A big, gentle, fluffy friend. Happiest leaning on the people it loves.', joke: 'I am not lying on your feet. I am keeping them warm.' },
  { key: 'aussie', name: 'Pavlova', breed: 'Australian Shepherd', personality: 'A clever, busy herder with a lot of ideas. Needs a job, any job.', joke: 'I have herded the cushions. They are in a circle now. You are next.' },
  { key: 'cavalier', name: 'Scone', breed: 'Cavalier King Charles Spaniel', personality: 'A sweet little lap dog with soft feathered ears. Friends with everyone.', joke: 'My ears are not hair. They are a gentle hug for my face.' },
  { key: 'jrt', name: 'Pickle', breed: 'Jack Russell Terrier', personality: 'A small dog with an enormous amount of bounce. Digs, jumps and never stops.', joke: 'I am not hyper. I am just ready. For everything. Right now.' }
];
const GENERIC_DOG = (key) => ({ key, name: 'Buddy', breed: tt('core.generic_breed', 'Mystery Pup'), personality: tt('core.generic_personality', 'A little bit of everything'), joke: tt('core.generic_joke', 'Hi! I am a dog. Probably.') });
const JOKES = {
  shiba: ['heh.', 'I could leave anytime. I choose not to.', 'Pet me. No. Yes. Fine.', 'This yard is beneath me. Literally.', 'I am the main character.', 'Do not look at me while I am being adorable.'],
  corgi: ['Is it snack time? It feels like snack time.', 'I have eaten twice today. Emotionally, that is zero.', 'Short legs. Big dreams. Mostly about snacks.', 'I heard a wrapper. Somewhere. In 2019.', 'Bowl status: tragically empty. Probably.'],
  golden: ['BALL? ball? BALL!', 'I love you. I love the fence. I love that leaf.', 'Every day is the best day!', 'Throw it. Throw anything. Throw the house.', 'I made a friend! It was a bee! Ow!'],
  dachs: ['I dug a hole. It is a secret. It is right there.', 'The rest of me will arrive shortly.', 'Something smells like treasure. Or socks.', 'Hot dog? Where? Oh. Me.', 'I am long for a reason. The reason is digging.'],
  husky: ['AWOOO. That was a greeting.', 'I would like to file a complaint. No walk in five minutes.', 'I am not dramatic. I am a WOLF.', 'Awoo? Awooo. AWOOOOO. (Conversation.)', 'Snow would fix this.'],
  mutt: ['I am a little bit of everything. Mostly love.', 'I will sit here. With you. Forever. Is that okay?', 'My spots are limited edition.', 'You are my favourite human. You are my only human. Still counts.', 'Hi. Just checking you are still here. Hi.'],
  chihuahua: ['I am the security system.', 'I weigh two kilos. Fourteen of them are attitude.', 'A leaf moved. I have alerted the authorities. The authorities is you.', 'I am not shivering. I am vibrating with power.', 'Pick me up. No. Put me down. Pick me up.'],
  pug: ['snort.', 'I have done one thing today. It was a nap. Two things. Two naps.', 'My face is flat so I can get closer to the snacks.', 'Was that a wrapper? snort. snort snort.', 'Lap. Now. Please. snort.'],
  greyhound: ['45 mph. Then a 20-hour nap.', 'I ran once. In 2023. It was amazing.', 'My legs are long so I can lie down in more places at once.', 'I am not lazy. I am charging.', 'Lean mode: activated. You are the wall now.'],
  beagle: ['Smelled that from three streets away.', 'AROOOO! (That means hello. Also snack.)', 'Somebody ate cheese near here in 2019. I am on the case.', 'My ears are long so they can sweep smells towards my nose.', 'I am not stealing the sandwich. I am inspecting it. With my mouth.'],
  poodle: ['Haircut optional. Dignity not.', 'I learned that trick yesterday. I am bored of it today.', 'These are not curls. They are a hairstyle.', 'I have read the instructions. You have not.', 'I could open the treat jar. I am waiting for you to be polite.'],
  collie: ['Will herd the puppies, the ducks and the furniture.', 'You moved. I noticed. I notice everything.', 'Throw it again. And again. And again. Please.', 'The chairs are in a line now. You are welcome.', 'I need a job. Any job. Is the job you?'],
  samoyed: ['Sheds a second dog every spring.', 'Woo-woo! That means hello. Also everything.', 'I am not white. I am snow-coloured.', 'You look sad. I will smile at you until you stop.', 'Brush me? Brush me. Now there are two of me.'],
  frenchie: ['Breathes like a tiny engine. Shade and water, please.', 'I am sitting on your foot. It is my foot now.', 'My ears hear everything. I ignore most of it.', '*snort* That was a compliment.', 'I am not lazy. I am low to the ground.'],
  akita: ['I do not bark much. I just look at you until you understand.', 'I will wait here for you. I am very good at it.', 'A true friend sits by the door. That is me. The door friend.', 'I like my space. You may sit near it.', 'I am calm. I am proud. I would like a snack.', 'My tail curls over my back because it is happy up there.'],
  spitz: ['I am white. Pure white. Please do not look at the mud puddle.', 'A cloud on four legs. Hello.', 'Fluff check: fluffed. Smile check: smiling. Ready.', 'That was my bright bark. It means hello.', 'Someone said I look like a snowball. They said it kindly.', 'Brush me and I will shine. A bit.'],
  pom: ['I am very small and very sure.', 'Spin, yip, spin. That is the whole plan.', 'My fluff is bigger than my dog.', 'I may be tiny. My opinions are not.', 'Pick me up! No, put me down! I run this place.', 'Yip! That was my battle cry.'],
  afghan: ['Wind in my hair. Do not touch the hair.', 'I am not stuck up. I just sit at a better height.', 'Ten minutes of running. Two hours of brushing. Fair trade.', 'I have a very expressive face. It says not now.', 'My ears are silk. They also hold your attention.', 'Yes, I am an artwork. Please look from the left.'],
  dane: ['I am a very big dog who thinks he is a lap dog.', 'I sat on the sofa. The sofa is now a footstool.', 'My tail is a tidy weapon. Sorry about the coffee table.', 'Everyone looks up to me. That is just the height.', 'I leaned on you. That is a hug. A big one.', 'I was a puppy last week. Look at me now. Ow, the ceiling.'],
  mastiff: ['Big dog, bigger sigh.', 'I only run when there is food. The food is usually here.', 'I am not drooling. I am showing my love.', 'My wrinkles tell a story. The story is about naps.', 'I sat on the cat. I did not know there was a cat.', 'All that love in one big head. And big feet.'],
  gsd: ['I have a job. The job is you.', 'Reporting for duty. Waiting for orders. Still waiting.', 'I know a trick. Also fourteen more. Ask.', 'My ears hear the fridge. My ears hear everything.', 'I will guard the garden. And the sofa. And the snacks.', 'I am not bossy. I am organised.'],
  // v2.12 Fourteen New Friends
  dobie: ['I am on guard. Please guard me with a blanket.', 'I checked the room. It is safe. Can I sit on you now?', 'My ears are folded and my heart is not. It is marshmallow.', 'I look serious. I am practising. It is not going well.', 'It is chilly. Is there a coat? I would like the coat.'],
  corso: ['I am very serious. Except when you scratch my ears.', 'I guard the family. The family guards the snacks. It works.', 'A little jowl, a lot of love.', 'I am big. I am calm. I am slightly damp. Sorry.', 'Slow blink means I love you. Fast blink means snack.'],
  pitbull: ['My whole back half wags. I cannot stop it.', 'Hello! Hello! Do you want a hug? I want a hug!', 'I am a lap dog. The lap is a bit small. I will manage.', 'Smile check: smiling. Wiggle check: wiggling.', 'I leaned on you. That means we are best friends.'],
  minpin: ['I am not small. Everything else is big.', 'Look at my knees go. Up, up, up. Like a tiny horse.', 'I fit through every gap. Every gap is mine.', 'I am very brave. Also cold. Do you have a coat?', 'Zoom. Stop. Prance. Zoom. That is my whole morning.'],
  lab: ['Is it dinner? It feels like dinner.', 'I love you. I love the ball. I love that you have a sandwich.', 'My tail is an otter. It clears tables. Sorry about the table.', 'The bowl is measured. I counted the kibble. It is a small number.', 'I swim like a seal and I think like a snack.'],
  malamute: ['Woo-woo. That means I disagree.', 'Woo. Woo-woo. Woo. That was a whole speech. Thank you.', 'I am not stubborn. I am just very sure.', 'I dug a hole. It is a nice hole. It is for me.', 'My coat is a winter coat all year. I regret nothing. I would like shade.'],
  chow: ['I am not grumpy. This is just my face.', 'Check out my tongue. It is blue. It was always blue. No, you cannot touch it.', 'I am a lion. A small, fluffy, polite lion.', 'I choose my friends carefully. You are on the list.', 'Brush me and I will allow it. That is love.'],
  stdpoodle: ['I am the big poodle. The small one is my cousin.', 'I learned that trick before you finished the sentence.', 'Long legs. Curly coat. Please clap.', 'My cousin the Miniature Poodle is very smart. I am smart too. Taller, though.', 'The topknot is not a hat. It is a hairstyle with ambition.'],
  schnauzer: ['The beard is for wisdom. And soup.', 'My eyebrows saw that. My eyebrows see everything.', 'A leaf moved. I have written a report. It is four pages.', 'I am small but I am in charge of the mailbox.', 'Beard check: tidy. Mood check: alert.'],
  westie: ['I was white this morning. I promise.', 'Dig first. Ask later. That is the Westie way.', 'I am not dirty. I am a gardener.', 'My ears are small and my plans are big.', 'Fluffy head, carrot tail, mud on the nose. Perfect.'],
  yorkie: ['I am in charge here. Please lift me onto the sofa.', 'Tiny dog, long hair, enormous opinions.', 'The bow stays. I will fight for the bow.', 'I weigh as much as a loaf of bread. A very bossy loaf.', 'I bark at the big dogs. They do not know I am small. I will not tell them.'],
  bichon: ['Is this a haircut or a cloud? Yes.', 'Boing boing boing. That is how I say hello.', 'I am a cotton ball with a heartbeat.', 'Brush me and I will be a cloud again. A bigger cloud.', 'I spin because I am happy. Also because I can.'],
  maltese: ['I do not walk. I float, elegantly.', 'My hair is longer than my legs. I manage.', 'The topknot keeps the world out of my eyes. It also looks nice.', 'A lap is a throne. This is my throne.', 'Brush me daily and I will tell you I love you. Quietly.'],
  shihtzu: ['Top-knot up. Nap time down.', 'My face is flat so I can reach the pillow faster.', 'I am a small lion. A sleepy one. Roar. Zzz.', 'My hair is so long I walk on a rug of me.', 'The lap is warm. The sun is warm. I am warm. Zzz.'],
  // v2.21 Five New Friends (V221.md 4)
  dalmatian: ['Yes, I have counted my spots. I lost count. Twice.', 'I was born white. The spots came later. Fashionably late.', 'Run? Yes. Run more? Yes. Run back? Also yes.', 'I am a connect-the-dots puzzle. Please do not draw on me.', 'Fire trucks used to have dogs like me. I would like a ride.'],
  bernese: ['I am not lying on your feet. I am keeping them warm.', 'I lean on people. It is how I say I love you. Also I am tired.', 'Snow is my favourite weather. Summer is my favourite nap.', 'I shed a little. A little dog every week.', 'I am a big dog with a small-dog heart. It is a very big heart, actually.'],
  aussie: ['I have herded the cushions. They are in a circle now. You are next.', 'Give me a job. Any job. Counting leaves? I will do it.', 'My eyes are watching you. Both of them. All the time.', 'I am not bossy. I am organising.', 'You sat down. I sat down. We are a team now.'],
  cavalier: ['My ears are not hair. They are a gentle hug for my face.', 'I have never met a lap I did not like.', 'I am a little bit royal. The cushion is my throne.', 'I will follow you to the kitchen. And back. And to the kitchen.', 'Sweet face, soft ears, big eyes. My whole plan is to be loved.'],
  jrt: ['I am not hyper. I am just ready. For everything. Right now.', 'I can jump higher than the fence. Please do not tell the fence.', 'A hole! I made it. It is for you. You are welcome.', 'Small dog. Big plans. Bigger jumps.', 'I chased the ball. Then the other ball. Then a leaf. Busy day.']
};
const NPC_JOKES = ['Nice leash. Is that leash new?', 'I am Gary. I have never been happy.', 'Have you seen my ball? It is round. Ball-coloured.', 'WOOF. Sorry. Wrong dog.', 'I ate a bee once. Zero stars.', 'Your human walks funny. Mine too.', 'Sniff my bum? Rude not to.', 'I live here. On this exact spot.'];
const SMELLS = ['Smells like a sandwich from 2014.', 'Smells like ANOTHER DOG. Scandalous.', 'Smells like adventure. No wait, a sock.', 'Smells like rain and old crisps.', 'Smells like... a squirrel\'s diary.', 'Sniff sniff. Interesting. Very interesting.'];
const MUD = ['Splosh. Now with 30% more mud.', 'Puddle. Mud. Joy. Regret.', 'Your dog is now a different colour.'];
const RAND = (a, b) => a + Math.random() * (b - a);
const RINT = (a, b) => Math.floor(RAND(a, b + 1));
const PICK = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------------- art access (safe) ---------------- */
const PA = () => window.PawArt || {};
const FB_VB = { dog: '0 0 240 200', dogHead: '0 0 100 100', icon: '0 0 64 64', item: '0 0 64 64', house: '0 0 240 200', scene: '0 0 1000 600', walkStrip: '0 0 1200 400', collectible: '0 0 60 60', prop: '0 0 120 120' };
/* v1.7: a breed the art does not know (yet) draws as the generic mutt instead of borrowing another breed */
function artKey(k) { const d = PA().DOGS; if (!Array.isArray(d) || !d.length || d.some((x) => x.key === k)) return k; return d.some((x) => x.key === 'mutt') ? 'mutt' : d[0].key; }
function art(fn, ...a) {
  if ((fn === 'dog' || fn === 'dogHead') && typeof a[0] === 'string') a[0] = artKey(a[0]);
  try { const f = PA()[fn]; if (typeof f === 'function') { const s = f.apply(PA(), a); if (s) return s; } } catch (e) { console.warn('PawArt.' + fn + ' failed', e); }
  const vb = FB_VB[fn] || '0 0 100 100';
  return `<svg viewBox="${vb}"><text x="50%" y="55%" text-anchor="middle" font-size="20" fill="#2a2420">?</text></svg>`;
}
/* v2.15 lazy art chunks (PERF.md section 5, V215.md 13b). 'f' = world F (the v2.15 map), 'g' = world G (the new places, strips, PawArt.FLOOR rows).
   artChunk(name) -> a Promise of true once that world is loaded (at once in the one-file builds, the artifact and the harness, where the worlds
   are inline, and when the build has no such world), false when its file failed to load (a later call tries again).
   artChunkReady(name) -> the same answer, now (no loading). The split build (tools/split.js) sets window.PAW_CHUNKS = { f: 'world_f.<hash>.js', ... } */
const ART_CHUNK = {};
const artChunkReady = (name) => { const C = window.PAW_CHUNKS; return !(C && C[name]) || ART_CHUNK[name] === true; };
function artChunk(name) {
  if (artChunkReady(name)) return Promise.resolve(true);
  if (!restReady()) return REST.load().then((ok) => (ok ? artChunk(name) : false)); // v2.31.14: worlds F and G wrap the art after the rest file (the old order)
  if (ART_CHUNK[name]) return ART_CHUNK[name];
  ART_CHUNK[name] = new Promise((res) => {
    const s = document.createElement('script'); s.src = window.PAW_CHUNKS[name]; s.async = true;
    s.onload = () => { ART_CHUNK[name] = true; Object.keys(sceneReal).forEach((k) => { delete sceneReal[k]; }); emit('art:chunk', { name }); res(true); };
    s.onerror = () => { ART_CHUNK[name] = null; if (s.parentNode) s.parentNode.removeChild(s); res(false); };
    (document.head || document.documentElement).appendChild(s);
  });
  return ART_CHUNK[name];
}
/* v2.31.14 PERF (PERF.md 8): the rest file of the split build (game/i18n/rest.js, window.PAW_REST; tools/split.js world_r.<hash>.js: art worlds D and E,
   the shop art and the walk, toy, garden, kitchen and QR modules). A returning player's page loads it before this script, so nothing here runs for
   them. A new player's title is drawn without it; it loads right after (restBoot), and until it is here every tap on the page is held (restGate):
   the wait card shows, and the tap is given again once the file ran. So the adoption, the first save and every game screen always have all the art
   and modules, as before. Three failed tries: the card says so kindly and a tap starts over. One-file builds and the harness: REST is null. */
const REST = window.PAW_REST && typeof window.PAW_REST.load === 'function' && window.PAW_REST.ready !== true ? window.PAW_REST : null;
const restReady = () => !REST || REST.ready === true;
let restHeld = null, restBusy = false;
function restCard(fail) {
  let c = document.getElementById('restWait');
  if (!c) { c = document.createElement('div'); c.id = 'restWait'; c.className = 'mp-wait'; c.style.cssText = 'position:fixed;z-index:2147482000'; document.body.appendChild(c); }
  const lang = typeof I18N === 'object' && I18N && I18N.lang ? I18N.lang : '';
  c.setAttribute('role', fail ? 'button' : 'status'); c.tabIndex = fail ? 0 : -1; c.style.cursor = fail ? 'pointer' : '';
  c.innerHTML = `<div class="mp-wait-paper"><svg viewBox="0 0 120 90" aria-hidden="true"${fail ? ' style="animation:none"' : ''}><path d="M8 14 L44 6 L78 14 L112 6 V78 L78 86 L44 78 L8 86 Z" fill="#FFFBF3" stroke="#5B3D32" stroke-width="3" stroke-linejoin="round"/><path d="M44 6 V78 M78 14 V86" stroke="#5B3D32" stroke-width="2" stroke-dasharray="4 5"/><path d="M18 60 Q34 40 52 52 T96 34" fill="none" stroke="#F28FA5" stroke-width="3" stroke-linecap="round" stroke-dasharray="3 7"/></svg><b style="max-width:86vw;text-align:center">${esc(REST.msg(fail ? 'fail' : 'wait', lang))}</b></div>`;
  c.onclick = fail ? () => restWait() : null; c.onkeydown = fail ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); restWait(); } } : null;
  if (fail) { try { c.focus(); } catch (e) { /* not focusable yet */ } }
}
// restWait(then): show the wait card until the file is here, then run `then` (or give the held tap again)
function restWait(then) {
  if (typeof then === 'function') restHeld = then;
  restCard(false); if (restBusy) return; restBusy = true;
  REST.load().then((ok) => {
    restBusy = false;
    if (!ok) { restCard(true); return; }
    const c = document.getElementById('restWait'); if (c) c.remove();
    restHere(); const h = restHeld; restHeld = null;
    // Fable review: the title may have redrawn while waiting: find the held button again by its id (or its data-ac)
    let el = h; if (el && typeof el !== 'function' && !el.isConnected) el = (el.id && document.getElementById(el.id)) || (el.dataset && el.dataset.ac && document.querySelector(`[data-ac="${CSS.escape(el.dataset.ac)}"]`)) || null;
    if (typeof h === 'function') h(); else if (el && el.isConnected && typeof el.click === 'function') el.click();
  });
}
// the file ran: the taps go through again, and anything the title may have remembered about a scene is asked afresh
function restHere() { document.removeEventListener('click', restGate, true); Object.keys(sceneReal).forEach((k) => { delete sceneReal[k]; }); }
function restGate(e) {
  if (restReady()) { restHere(); return; }
  if (e.target && e.target.closest && e.target.closest('#restWait')) return; // the wait card's own "tap to try again"
  e.stopPropagation(); e.preventDefault(); restHeld = e.target && e.target.closest ? e.target.closest('button,a,[role="button"],[data-ac],input,label,select') || e.target : e.target; restWait();
}
if (REST) {
  document.addEventListener('click', restGate, true);
  // after this script (and start(), which draws the title) ran: the title is on screen, now fetch the rest; a failure waits for the next tap
  setTimeout(() => { REST.load().then((ok) => { if (ok && !restBusy) restHere(); }); }, 0);
}
let dogsMemo = null;
function dogsList() {
  const d0 = PA().DOGS, d = Array.isArray(d0) && d0.length ? d0 : FALLBACK_DOGS, on = v221On(); // v2.21: the five new breeds only while v221On()
  if (dogsMemo && dogsMemo.src === d && dogsMemo.on === on) return dogsMemo.list;
  const list = d.filter((x) => x && x.key).concat(d === FALLBACK_DOGS ? [] : FALLBACK_DOGS.filter((f) => !d.some((x) => x && x.key === f.key))).filter((x) => on || !V221_KEYS.includes(x.key));
  dogsMemo = { src: d, on, list }; return list;
}
function dogInfo(key) { return dogsList().find((d) => d.key === key) || FALLBACK_DOGS.find((d) => d.key === key) || GENERIC_DOG(key); }
// Nest an art SVG string inside a parent SVG at x,y,w,h.
function place(svg, x, y, w, h, extra = '') {
  // inline size wins over any module CSS that sizes .pa-* roots
  return svg.replace(/^\s*<svg\b([^>]*)>/, (m, attrs) => {
    let st = `width:${w}px;height:${h}px;overflow:visible;`;
    attrs = attrs.replace(/\s(?:width|height|x|y)="[^"]*"/g, '').replace(/\sstyle="([^"]*)"/, (mm, v) => { st += v; return ''; });
    return `<svg x="${x}" y="${y}" width="${w}" height="${h}" style="${st}" ${extra} ${attrs}>`;
  });
}
const ICON = (n) => art('icon', n);

/* ---------------- sketch chrome (style G): pencil frames as stretchable SVG data URIs ---------------- */
const INKG = '#5B3D32';
function seeded(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const f1 = (n) => Math.round(n * 10) / 10;
function svgURI(svg) {
  let s2 = svg.trim(); if (!/^<svg[^>]*xmlns=/.test(s2)) s2 = s2.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(s2)}")`;
}
function rrPts(W, H, r, m, n) {
  const x0 = m, y0 = m, x1 = W - m, y1 = H - m, P = Math.PI; r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2);
  const line = (ax, ay, bx, by) => ({ len: Math.hypot(bx - ax, by - ay), f: (t) => [ax + (bx - ax) * t, ay + (by - ay) * t] });
  const arc = (cx, cy, a0, a1) => ({ len: Math.abs(a1 - a0) * r, f: (t) => { const a = a0 + (a1 - a0) * t; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; } });
  const segs = [line(x0 + r, y0, x1 - r, y0), arc(x1 - r, y0 + r, -P / 2, 0), line(x1, y0 + r, x1, y1 - r), arc(x1 - r, y1 - r, 0, P / 2), line(x1 - r, y1, x0 + r, y1), arc(x0 + r, y1 - r, P / 2, P), line(x0, y1 - r, x0, y0 + r), arc(x0 + r, y0 + r, P, 1.5 * P)];
  const L = segs.reduce((a, g) => a + g.len, 0), pts = [];
  for (let i = 0; i < n; i++) { let d = i / n * L; for (const g of segs) { if (d <= g.len) { pts.push(g.f(g.len ? d / g.len : 0)); break; } d -= g.len; } }
  return pts;
}
function wobble(pts, rnd, amp, start, span, closed = true) {
  const n = pts.length, s0 = closed ? Math.floor(start * n) : 0, cnt = closed ? Math.floor(span * n) : n - 1, out = [];
  let ox = 0, oy = 0;
  for (let i = 0; i <= cnt; i++) { ox = ox * 0.78 + (rnd() - 0.5) * amp; oy = oy * 0.78 + (rnd() - 0.5) * amp; const p = pts[(s0 + i) % n]; out.push([p[0] + ox, p[1] + oy]); }
  let d = `M${f1(out[0][0])} ${f1(out[0][1])}`;
  for (let i = 1; i < out.length - 1; i++) d += `Q${f1(out[i][0])} ${f1(out[i][1])} ${f1((out[i][0] + out[i + 1][0]) / 2)} ${f1((out[i][1] + out[i + 1][1]) / 2)}`;
  const l = out[out.length - 1]; return d + `L${f1(l[0])} ${f1(l[1])}`;
}
function pencilSVG(W, H, pts, seed, closed = true, amp = 1.5) {
  const rnd = seeded(seed);
  const a = wobble(pts, rnd, amp, rnd(), 1.03, closed), b = wobble(pts, rnd, amp * 0.9, rnd(), 0.95, closed);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><g fill="none" stroke="${INKG}" stroke-linecap="round" stroke-linejoin="round"><path d="${a}" stroke-width="2.3" vector-effect="non-scaling-stroke"/><path d="${b}" stroke-width="1.2" opacity=".55" vector-effect="non-scaling-stroke"/></g></svg>`;
}
// v2.13.2: the same pencil line (same seed, same first path) as a filled shape, used as a CSS mask so a big window's crayon wash fills exactly up to its
// line however far the frame is stretched (a fixed inset left strips at the corners and edges of the shops, the journal and the training panel)
function pencilMask(W, H, pts, seed, closed = true, amp = 1.5) {
  const rnd = seeded(seed), a = wobble(pts, rnd, amp, rnd(), 1.03, closed);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="${a}Z" fill="#000"/></svg>`;
}
function propOK(name) { try { const f = PA().prop; if (typeof f !== 'function') return ''; const v = f.call(PA(), name); return typeof v === 'string' && v.includes('<svg') ? v : ''; } catch (e) { return ''; } }
function buildChrome() {
  const root = document.documentElement, set = (k, svg) => root.style.setProperty(k, svgURI(svg));
  set('--fr-card', pencilSVG(300, 200, rrPts(300, 200, 9, 3, 90), 11)); set('--frm-card', pencilMask(300, 200, rrPts(300, 200, 9, 3, 90), 11));
  set('--fr-btn', pencilSVG(200, 60, rrPts(200, 60, 12, 3, 70), 23));
  const circ = Array.from({ length: 44 }, (_, i) => [50 + Math.cos(i / 44 * 6.283) * 45, 50 + Math.sin(i / 44 * 6.283) * 45]);
  set('--fr-round', pencilSVG(100, 100, circ, 37));
  set('--fr-tube', pencilSVG(300, 24, rrPts(300, 24, 10, 2.5, 80), 41, true, 1.1));
  set('--fr-tubew', pencilSVG(1000, 24, rrPts(1000, 24, 10, 2.5, 160), 43, true, 1.2));
  set('--fr-wide', pencilSVG(800, 60, rrPts(800, 60, 12, 3, 140), 47, true, 1.6));
  set('--fr-tray', pencilSVG(1000, 170, rrPts(1000, 170, 12, 3, 180), 59, true, 1.7)); set('--frm-tray', pencilMask(1000, 170, rrPts(1000, 170, 12, 3, 180), 59, true, 1.7));
  // v2.14.1: a tall sheet's frame (the phone adopt card, about 370 x 870 px). --fr-tray is 170 high, so stretched that tall its line sank 20 px
  // into the card and its wobble became waves that ran through the title (owner, 23 Oct 2026)
  set('--fr-sheet', pencilSVG(400, 900, rrPts(400, 900, 12, 3, 240), 59, true, 1.7)); set('--frm-sheet', pencilMask(400, 900, rrPts(400, 900, 12, 3, 240), 59, true, 1.7));
  set('--fr-stage', pencilSVG(1280, 720, rrPts(1280, 720, 14, 4, 260), 61, true, 2.2));
  set('--line', pencilSVG(600, 9, Array.from({ length: 60 }, (_, i) => [3 + i * 594 / 59, 4.5]), 53, false, 1.6));
  set('--fr-tail', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 18"><path d="M1 1 L7 17 L21 1 Z" fill="#FFFBF3"/><path d="M1.5 2 Q5 9 7 16.5 Q13 9 20.5 2" fill="none" stroke="${INKG}" stroke-width="2" stroke-linecap="round"/></svg>`);
  const tape = propOK('tape');
  set('--tape', tape || `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 30"><path d="M3 4 L117 2 L114 8 L118 14 L114 20 L117 27 L4 28 L7 22 L2 15 L6 9 Z" fill="#F28FA5" opacity=".6"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${8 + i * 14}" y="3" width="5" height="25" fill="#fff" opacity=".4" transform="skewX(-18)"/>`).join('')}</svg>`);
  const sp = propOK('speech'); if (sp) { set('--speech', sp.replace(/^<svg(?![^>]*preserveAspectRatio)/, '<svg preserveAspectRatio="none"')); root.classList.add('pa-speech'); }
  const pn = propOK('panel'); if (pn) { set('--panelart', pn.replace(/^<svg(?![^>]*preserveAspectRatio)/, '<svg preserveAspectRatio="none"')); root.classList.add('pa-panel'); }
}
/* ---- scenes + weather overlay ---- */
const HANG = ['house', 'park', 'river', 'woods', 'beach'];
const sceneReal = {};
function hasRealScene(name) {
  if (!HANG.includes(name) && !NEW_PLACES.includes(name)) return true; if (name in sceneReal) return sceneReal[name];
  const norm = (x) => x.replace(/\b(id|href|xlink:href)="[^"]*"/g, '').replace(/url\(#[^)]*\)/g, '').replace(/aria-label="[^"]*"/g, '');
  const a = artReal('scene', name, { time: 'day', weather: 'sunny' });
  sceneReal[name] = !!a && norm(a) !== norm(art('scene', 'yard', { time: 'day', weather: 'sunny' }));
  return sceneReal[name];
}
// v2.15: world G lists the scenes it draws in PawArt.WORLD_G_SCENES (as world C does). Until then (or while its chunk loads) a new place is a plain sketch ground with its sign
const mpSceneReady = (name) => !!(window.PawArt && Array.isArray(PawArt.WORLD_G_SCENES) && PawArt.WORLD_G_SCENES.includes(name));
function mpPlainGround(name) {
  return `<g class="mp-plain" data-plain="${name}"><rect width="1000" height="600" fill="#FFFBF3"/><path d="M0 372 Q160 352 330 366 T660 360 T1000 368 V600 H0 Z" fill="#EEF2DC" stroke="#5B3D32" stroke-width="3" stroke-linejoin="round"/>`
    + `<g fill="none" stroke="#B9C79A" stroke-width="3" stroke-linecap="round">${[[90, 430], [260, 470], [450, 420], [640, 480], [820, 440], [160, 540], [560, 550], [900, 530]].map(([x, y]) => `<path d="M${x} ${y} l6 -14 M${x + 8} ${y} l2 -16 M${x + 16} ${y} l-4 -12"/>`).join('')}</g></g>` + mpPlainDoor(name) + placeSign(name); // v2.15: a storefront gets a doodle door (data-shop, 42_map215.js)
}
function sceneArt(name, e, extra) {
  if (name === 'fmarket' && typeof fmSceneArt === 'function') return fmSceneArt(); // v2.17.1: the Festive Market (49_market.js)
  if (name === 'nicecity' && typeof ncSceneArt === 'function') return ncSceneArt(); // v2.34: the Nice City Boardwalk (61_nicecity.js)
  const o = Object.assign({}, e || {}, extra || {});
  const tk = tkSceneArt(name, o); if (tk) return tk; // v2.11: the six Tokyo places (world D / E art, else a stand-in, 39_tokyo.js)
  if (MP_KEYS.includes(name) && !mpSceneReady(name)) return mpPlainGround(name); // v2.15: a new place whose world G scene is not there (yet)
  if (grOn(name)) return place(art('scene', name, Object.assign(o, { v215: true })), 0, 0, grFloor(name).w, 600); // v2.15 GROUND: the deep (and wide) floor, at its own width (43_ground.js)
  if (NEW_PLACES.includes(name) && !hasRealScene(name)) return place(art('scene', SCENE_FB[name], o), 0, 0, 1000, 600) + placeSign(name);
  if (HANG.includes(name) && !hasRealScene(name)) return name === 'house' ? place(art('scene', 'yard', o), 0, 0, 1000, 600) : place(art('walkStrip', name, e), -400, 0, 1800, 600);
  return place(art('scene', name, o), 0, 0, 1000, 600);
}
function sceneG(name, extra = {}, noEnv) { return `<g id="sceneG" data-scene="${name}" data-noenv="${noEnv ? 1 : ''}" data-extra='${JSON.stringify(extra)}'>${sceneArt(name, noEnv ? null : envNow(), extra)}</g>`; }
function snowmanSVG() { if (!S || weatherNow() !== 'snow' || !isWarm()) return ''; const sm = artReal('prop', 'snowman'); return sm ? place(sm, 70, 440, 110, 110) : `<g transform="translate(125 545)" stroke="#5B3D32" stroke-width="2.4" fill="#FFFBF3"><circle cy="-22" r="24"/><circle cy="-62" r="17"/><circle cx="-6" cy="-66" r="2" fill="#5B3D32"/><circle cx="6" cy="-66" r="2" fill="#5B3D32"/><path d="M0 -60 l12 3 l-12 3z" fill="#F4A262"/></g>`; }
const outdoorView = () => (['yard', 'bath', 'fetch'].includes(cur.mode) ? !!(S && PLACES[S.place] && PLACES[S.place].out) : cur.mode === 'shelter' && !(window.PawArt && PawArt.WORLD_C_SCENES && PawArt.WORLD_C_SCENES.includes('playroom'))); // v2.7: the Shelter Playroom is indoors (no rain or snow over it)
const outdoorsNow = () => !(S && (S.place === 'house' || (PLACES[S.place] && PLACES[S.place].out === false)));
// fallback tint while a scene module ignores {time, weather}: compare two renders with ids stripped
const timeSupport = {};
function sceneKnowsTime(name) {
  if (name in timeSupport) return timeSupport[name];
  const norm = (x) => x.replace(/\b(id|href|xlink:href)="[^"]*"/g, '').replace(/url\(#[^)]*\)/g, '');
  try { timeSupport[name] = norm(art('scene', name, { time: 'day', weather: 'sunny' })) !== norm(art('scene', name, { time: 'night', weather: 'rain' })); } catch (e) { timeSupport[name] = true; }
  return timeSupport[name];
}
function updateWxOverlay() {
  view.querySelectorAll('.wxfx,.tintfx').forEach((e) => e.remove());
  const g = $('#sceneG', view), t = timePhase(), w0 = weatherNow();
  if (g && !g.dataset.noenv && S && !(cur.mode !== 'shelter' && S.place === 'house') && !sceneKnowsTime(g.dataset.scene) && (t !== 'day' || w0 === 'rain' || w0 === 'cloudy' || w0 === 'snow')) { const d = document.createElement('div'); d.className = 'tintfx ' + t + ' w-' + w0; view.appendChild(d); }
  const w = weatherNow(); if (!outdoorView() || (w !== 'rain' && w !== 'snow')) return;
  const d = document.createElement('div'); d.className = 'wxfx ' + w; view.appendChild(d);
}
let envKey = '';
function checkEnv(force) {
  const e = envNow(), fe = festNow(), k = e.time + '|' + e.weather + '|' + e.season + '|' + (fe.leaf ? 'L' : '') + (fe.halloween ? 'H' : '') + (fe.snow ? 'S' : '') + (fe.lights ? 'T' : '') + (fe.newyear ? 'N' : '') + '|' + (e.jp ? 'J' : ''); // v2.8: S/T/N, and the jp flag (a suite can flip prefs.jpTest)
  if (k === envKey && !force) return; const first = !envKey; const oldKey = envKey; envKey = k;
  if (!first) { const o = oldKey.split('|'); if (o[2] !== e.season) emit('env:season', { season: e.season }); if (o[3] !== k.split('|')[3]) emit('env:fest', fe); } // v2.5
  const g = $('#sceneG'); if (g && !g.dataset.noenv) { let extra = {}; try { extra = JSON.parse(g.dataset.extra || '{}'); } catch (er) { /* none */ } g.innerHTML = sceneArt(g.dataset.scene, e, extra); }
  const sm = $('#snowmanG'); if (sm) sm.innerHTML = snowmanSVG();
  if (g && !g.dataset.noenv) emit('scene:redraw', { mode: cur.mode });
  updateWxOverlay(); audioPlace(); updateHUD();
  if (!first && cur.mode === 'yard') { dogKey = ''; setTimeout(() => yardReaction(true), 400); }
}
const WX_DOODLE = {
  'w-sunny': '<circle r="8" fill="#FFE3A1" stroke="#5B3D32" stroke-width="2"/><path d="M0 -15v4M0 11v4M-15 0h4M11 0h4M-10 -10l3 3M7 7l3 3M10 -10l-3 3M-7 7l-3 3" stroke="#5B3D32" stroke-width="2" stroke-linecap="round"/>',
  'w-dawn': '<path d="M-14 6h28" stroke="#5B3D32" stroke-width="2"/><path d="M-8 6a8 8 0 0 1 16 0z" fill="#FCD8BC" stroke="#5B3D32" stroke-width="2"/>',
  'w-dusk': '<path d="M-14 6h28" stroke="#5B3D32" stroke-width="2"/><path d="M-8 6a8 8 0 0 1 16 0z" fill="#F4A262" stroke="#5B3D32" stroke-width="2"/>',
  'w-night': '<path d="M4 -12a12 12 0 1 0 8 18a9 9 0 1 1 -8 -18z" fill="#E0D5F0" stroke="#5B3D32" stroke-width="2"/>',
  'w-cloudy': '<path d="M-12 6q-6 0 -4 -6q2 -5 8 -3q3 -7 10 -3q8 0 6 7q5 1 2 5z" fill="#FFFBF3" stroke="#5B3D32" stroke-width="2"/>',
  'w-rain': '<path d="M-12 0q-6 0 -4 -6q2 -5 8 -3q3 -7 10 -3q8 0 6 7q5 1 2 5z" fill="#CBE0F4" stroke="#5B3D32" stroke-width="2"/><path d="M-6 6l-2 6M1 6l-2 6M8 6l-2 6" stroke="#3F76C0" stroke-width="2" stroke-linecap="round"/>',
  'w-snow': '<path d="M0 -12v24M-10 -6l20 12M10 -6l-20 12" stroke="#3F76C0" stroke-width="2.2" stroke-linecap="round"/>'
};
/* small pencil doodles for the cover and celebration cards */
function doodle(kind, x, y, s = 1, rot = 0) {
  const t = `transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"`, st = `stroke="${INKG}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
  if (kind === 'spark') return `<g ${t}><path d="M0 -14 Q1.5 -1.5 14 0 Q1.5 1.5 0 14 Q-1.5 1.5 -14 0 Q-1.5 -1.5 0 -14Z" fill="#FFE3A1" ${st}/></g>`;
  if (kind === 'heart') return `<g ${t}><path d="M0 12 C-16 0 -12 -14 0 -6 C12 -14 16 0 0 12Z" fill="#F28FA5" fill-opacity=".75" ${st}/><path d="M-6 -4 Q-3 -7 0 -4" fill="none" stroke="#fff" stroke-width="1.5" opacity=".8"/></g>`;
  if (kind === 'paw') return `<g ${t}><ellipse cx="0" cy="6" rx="9" ry="7.5" fill="#E0D5F0" ${st}/><circle cx="-10" cy="-5" r="3.8" fill="#E0D5F0" ${st}/><circle cx="-3.5" cy="-10" r="3.8" fill="#E0D5F0" ${st}/><circle cx="3.5" cy="-10" r="3.8" fill="#E0D5F0" ${st}/><circle cx="10" cy="-5" r="3.8" fill="#E0D5F0" ${st}/></g>`;
  if (kind === 'flower') return `<g ${t}>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-8" rx="5" ry="7" transform="rotate(${a})" fill="#F9D0D9" ${st}/>`).join('')}<circle r="4.5" fill="#FFE3A1" ${st}/></g>`;
  if (kind === 'note') return `<g ${t}><path d="M4 8 L4 -12 Q10 -8 13 -11" fill="none" ${st}/><ellipse cx="0" cy="9" rx="5" ry="3.8" fill="${INKG}" transform="rotate(-20 0 9)"/></g>`;
  if (kind === 'bone') return `<g ${t}><path d="M-14 -4 Q-20 -10 -14 -12 Q-11 -14 -10 -8 L10 -8 Q11 -14 14 -12 Q20 -10 14 -4 Q20 2 14 4 Q11 6 10 0 L-10 0 Q-11 6 -14 4 Q-20 2 -14 -4Z" fill="#FFF4DF" ${st}/></g>`;
  return '';
}
buildChrome();

/* ---------------- sound (WebAudio, synthesized) ---------------- */
const SFX = (() => {
  let ctx = null, master = null, muted = false, noiseBuf = null;
  let routed = false, level = 1;
  function init() {
    try { if (window.PawAudio && typeof PawAudio.init === 'function') PawAudio.init(); } catch (e) { /* audio module failed */ }
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
    try {
      const PAu = window.PawAudio;
      if (PAu && PAu.ctx && PAu.bus && PAu.bus.sfx) { ctx = PAu.ctx; routed = true; master = ctx.createGain(); master.gain.value = 0.3; master.connect(PAu.bus.sfx); }
      else { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.3 * level; master.connect(ctx.destination); }
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
  }
  const ok = () => ctx && (!muted || routed);
  function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  function tone(type, f0, f1, dur, vol = 0.6, delay = 0, o = {}) {
    if (!ok()) return; const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), g = ctx.createGain(); osc.type = type; osc.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t + dur * (o.bend || 1));
    let node = osc;
    if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vib; lg.gain.value = o.vibD || 12; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + .05); }
    if (o.filter) { const f = ctx.createBiquadFilter(); f.type = o.filter; f.frequency.value = o.ff || 1200; f.Q.value = o.q || 1; node.connect(f); node = f; }
    node.connect(g); g.connect(master); env(g, t, o.a || 0.01, vol, dur); osc.start(t); osc.stop(t + dur + 0.05);
  }
  function noise(dur, vol = 0.5, delay = 0, type = 'bandpass', f0 = 1500, f1 = 0, q = 1) {
    if (!ok()) return; const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf;
    f.type = type; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q;
    s.connect(f); f.connect(g); g.connect(master); env(g, t, 0.005, vol, dur); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  return {
    init, isMuted: () => muted,
    setMuted(m) { muted = m; if (master && !routed) master.gain.value = m ? 0 : 0.3 * level; },
    setLevel(v) { level = v; if (master && !routed) master.gain.value = muted ? 0 : 0.3 * level; },
    isRouted: () => routed,
    boop(f = 520) { tone('sine', f, f * 1.25, 0.12, 0.5); },
    click() { tone('triangle', 700, 900, 0.06, 0.35); },
    squeak() { tone('sine', 900, 1700, 0.09, 0.45); tone('sine', 1700, 1150, 0.08, 0.4, 0.09); },
    pop() { tone('sine', 600, 1300, 0.08, 0.5); },
    crunch() { for (let i = 0; i < 4; i++) noise(0.05, 0.6, i * 0.11 + Math.random() * 0.03, 'bandpass', 1800 + Math.random() * 900, 0, 2.5); },
    kaching() { tone('square', 1318, 0, 0.08, 0.3); tone('square', 1760, 0, 0.35, 0.3, 0.08); tone('triangle', 2637, 0, 0.5, 0.25, 0.1); noise(0.08, 0.25, 0, 'highpass', 4000); },
    bark(p = 1) { tone('sawtooth', 560 * p, 250 * p, 0.12, 0.45, 0, { filter: 'lowpass', ff: 1700 }); tone('sawtooth', 600 * p, 260 * p, 0.11, 0.4, 0.18, { filter: 'lowpass', ff: 1700 }); noise(0.05, 0.15, 0, 'bandpass', 900); },
    howl() { tone('sine', 320, 640, 1.3, 0.4, 0, { bend: 0.5, vib: 6, vibD: 18, a: 0.1 }); tone('triangle', 640, 380, 0.7, 0.25, 0.65, { vib: 6, vibD: 14 }); },
    nope() { tone('sawtooth', 340, 300, 0.18, 0.35, 0, { vib: 28, vibD: 16, filter: 'bandpass', ff: 950, q: 3 }); tone('sawtooth', 260, 190, 0.32, 0.35, 0.2, { vib: 28, vibD: 16, filter: 'bandpass', ff: 850, q: 3 }); },
    fanfare() { [523, 659, 784].forEach((f, i) => tone('square', f, f, 0.11, 0.25, i * 0.12, { filter: 'lowpass', ff: 3000 })); tone('triangle', 1047, 1047, 0.5, 0.35, 0.36, { vib: 7, vibD: 10 }); tone('square', 784, 784, 0.45, 0.15, 0.36, { filter: 'lowpass', ff: 2500 }); },
    splash() { noise(0.55, 0.55, 0, 'lowpass', 3500, 300, 0.7); tone('sine', 300, 120, 0.2, 0.25, 0.02); },
    thud() { tone('sine', 150, 55, 0.18, 0.55); },
    whoosh() { noise(0.35, 0.35, 0, 'bandpass', 400, 2400, 1.5); },
    sniff() { noise(0.07, 0.3, 0, 'highpass', 2500); noise(0.07, 0.3, 0.12, 'highpass', 2500); noise(0.09, 0.3, 0.24, 'highpass', 2500); },
    slurp() { tone('sine', 300, 700, 0.15, 0.35, 0, { vib: 30, vibD: 40 }); tone('sine', 350, 800, 0.15, 0.3, 0.2, { vib: 30, vibD: 40 }); },
    trombone() { tone('sawtooth', 300, 285, 0.25, 0.25, 0, { filter: 'lowpass', ff: 900 }); tone('sawtooth', 280, 265, 0.25, 0.25, 0.27, { filter: 'lowpass', ff: 900 }); tone('sawtooth', 262, 200, 0.6, 0.25, 0.54, { vib: 5, vibD: 8, filter: 'lowpass', ff: 900 }); },
    scrub() { noise(0.09, 0.25, 0, 'bandpass', 2600 + Math.random() * 1500, 0, 4); },
    sizzle() { noise(0.6, 0.18, 0, 'highpass', 5000); },
    ding() { tone('triangle', 1568, 1568, 0.5, 0.35); tone('sine', 2349, 2349, 0.4, 0.15, 0.02); },
    coin() { tone('square', 1318, 0, 0.06, 0.22); tone('square', 1976, 0, 0.12, 0.2, 0.05); },
    jump() { tone('sine', 380, 760, 0.14, 0.4); },
    longjump() { tone('sine', 320, 900, 0.3, 0.4, 0, { bend: 0.6 }); noise(0.2, 0.15, 0, 'bandpass', 900, 2200); },
    land() { tone('sine', 160, 80, 0.12, 0.45); },
    crouch() { tone('triangle', 420, 240, 0.12, 0.3); },
    bonk() { tone('square', 200, 90, 0.16, 0.3, 0, { filter: 'lowpass', ff: 900 }); noise(0.06, 0.25, 0, 'lowpass', 600); },
    bounce() { tone('sine', 300, 600, 0.09, 0.4); tone('sine', 600, 300, 0.09, 0.3, 0.09); },
    tug() { noise(0.25, 0.25, 0, 'bandpass', 500, 300, 2); tone('sawtooth', 140, 110, 0.25, 0.15, 0, { filter: 'lowpass', ff: 500 }); },
    shake() { for (let i = 0; i < 5; i++) noise(0.06, 0.35, i * 0.07, 'bandpass', 2200 + i * 200, 0, 1.5); },
    rainPat() { for (let i = 0; i < 6; i++) noise(0.02, 0.18, i * 0.05 + Math.random() * 0.03, 'highpass', 3500); },
    snowCrunch() { for (let i = 0; i < 3; i++) noise(0.07, 0.35, i * 0.14, 'bandpass', 900 + Math.random() * 400, 0, 2); },
    honk() { tone('sawtooth', 520, 430, 0.22, 0.35, 0, { filter: 'bandpass', ff: 1300, q: 4, vib: 18, vibD: 30 }); },
    treasure() { [784, 988, 1175, 1568].forEach((f, i) => tone('triangle', f, f, 0.16, 0.3, i * 0.09)); noise(0.3, 0.12, 0.3, 'highpass', 6000); }
  };
})();

/* ---------------- storage ---------------- */
function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
function lsDel(k) { try { window.localStorage.removeItem(k); } catch (e) { /* storage blocked */ } }
let prefs = { mute: false, motion: null, mapLabels: true, shopOpen: true }; // v2.15: mapLabels (the map captions), shopOpen (a storefront opens its shop window on arrival)
try { prefs = Object.assign(prefs, JSON.parse(lsGet(PREF_KEY) || '{}')); } catch (e) { /* bad prefs */ }
function savePrefs() { lsSet(PREF_KEY, JSON.stringify(prefs)); }
prefs.vol = Object.assign({ master: 80, music: 50, sfx: 80, ambience: 25 }, prefs.vol || {});
if (prefs.vol.ambience === 50 && !prefs.ambTouched) { prefs.vol.ambience = 25; savePrefs(); }
const PAU = () => (window.PawAudio && typeof window.PawAudio === 'object' ? window.PawAudio : null);
function applyAudioPrefs() {
  const v = prefs.vol;
  try { const a = PAU(); if (a) { if (a.setVolumes) a.setVolumes({ master: v.master / 100, music: v.music / 100, sfx: v.sfx / 100, ambience: v.ambience / 100 }); if (a.setMuted) a.setMuted(!!prefs.mute); } } catch (e) { /* audio module error */ }
  SFX.setLevel((v.master / 100) * (v.sfx / 100)); SFX.setMuted(!!prefs.mute);
}
const SFX_MAP = { plant: 'snowCrunch', water: 'rainPat', pluck: 'pop', chop: 'crunch', stir: 'scrub', sizzle: 'sizzle', ding: 'ding', squirrel: 'squeak', jump: 'jump', longjump: 'longjump', land: 'land', crouch: 'crouch', coin: 'coin', bonk: 'bonk', splash: 'splash', dig: 'crunch', treasure: 'treasure', sniff: 'sniff', bark: 'bark', squeak: 'squeak', honk: 'honk', tug: 'tug', bounce: 'bounce', whoosh: 'whoosh', pop: 'pop', nope: 'nope', kaching: 'kaching', levelup: 'fanfare', crunch: 'crunch', slurp: 'slurp', shake: 'shake', 'rain-pat': 'rainPat', 'snow-crunch': 'snowCrunch', click: 'click' };
function sfx(name) { const m = SFX_MAP[name]; if (!m) return; try { if (name === 'bark') SFX.bark(BARK[S && S.dog.key] || 1); else SFX[m](); } catch (e) { /* ignore */ } }
let lastPlace = '';
function modePlace() { const m = cur.mode; if (m === 'adopt') return 'shelter'; if (m === 'yard' && S && typeof qtHold === 'function' && qtHold()) return S.place === 'house' ? 'journal' : 'quiet'; /* v2.35 quiet time: the calm style (V235.md 10) */ if (m === 'routes') return 'map'; if (m === 'yard' && S && S.sleeping) return 'sleep'; if ((m === 'yard' || m === 'market') && S) return S.place || 'yard'; return m || 'title'; }
function audioPlace(place) {
  const a = PAU(); if (!a || typeof a.setContext !== 'function') return;
  const pl = place || modePlace(), e = envNow();
  try { a.setContext({ place: pl, area: cur.mode === 'walk' ? (W && W.area) || cur.arg || null : (cur.mode === 'yard' && S && ROUTE_KEYS.includes(S.place) ? S.place : null), time: e.time, weather: e.weather, fest: pl === 'fmarket' && e.time !== 'dawn' && typeof fmOpen === 'function' && fmOpen().some((o) => o.m.id === 'winter') ? 'winter' : null }); lastPlace = pl; } catch (er) { /* audio module error */ } // v2.22.1: fest 'winter' = the Winter Market's own music at the Festive Market (owner chose the times, 7 Nov 2026: dawn = the plain market music while the stalls open, day = Winter Market, dusk/night = its night version) (1-26 Dec, fmOpen in 49_market.js)
}
function audioCue(name) { const a = PAU(); if (!a) return; try { if (a.duck) a.duck(0.4, 1800); if (a.stinger) a.stinger(name); } catch (e) { /* ignore */ } }

/* ---------------- state ---------------- */
function freshState(key, name, sex, pick) { // v2.23: pick = the chosen colour (starterPick in 10_sex_age_genes.js), null = the breed's starter coat
  const fav = FAV[key] || FAV.mutt;
  const st = {
    v: 1, dog: { key, name, favFood: fav.food.slice(), favToy: fav.toy },
    stats: { hunger: 70, happy: 70, energy: 80, clean: 80 },
    bond: { level: 1, pts: 0 }, coins: 150,
    inv: { food: { 'Basic Kibble': 5, 'Bone-shaped Biscuit': 3, 'Pupcake': 1 }, toys: ['Tennis Ball'], clothes: [], houses: ['Cardboard Box'] },
    outfit: { head: null, eyes: null, neck: null, body: null, feet: null }, house: 'Cardboard Box',
    tricks: {}, gameMin: 8 * 60, lastReal: Date.now(), waterAt: -999, pupUntil: -1,
    daily: { day: '', pupcake: false, feed: false, pet: false, play: false, outfit: false, walks: 0 },
    sleeping: false, collection: {}, adopted: true,
    found: {}, mapPieces: [], walks: 0, glowUntil: -1, secretDug: false, title: '', place: 'yard'
  };
  st.inv.charms = []; st.outfit.charm = null;
  st.fest = { letters: {}, parade: {}, piles: {}, stall: {} }; st.seasonSeen = {}; st.breedTips = {}; // v2.5
  Object.assign(st.dog, newDogFields(key, sex || 'male', bornDaysAgo(starterMonths()), pick || null)); st.kennel = []; st.pupStart = 1; // v2.19.3 Puppy start: a 3-month puppy, so the old-save migration never runs
  st.garden = gardenNew(); gkFields(st, false); v131Fields(st);
  if (key === 'mutt') { st.dog.favFood = [PICK(FOOD.slice(1).filter((f) => !f.ed && !f.fest)).n]; st.dog.favToy = PICK(TOYS.filter(t => !t.ed && !t.fest)).n; } // v2.8: festival and edition things are never a favourite
  st.dog.adoptedAt = localISO();
  st.hw = { letter: null, seen: null }; // v2.6 Halloween 2026 pop-up (27_halloween.js)
  st.guide = { step: 0 }; // v2.4: a new save meets Gerald (25_guide.js)
  v27Fields(st); // v2.7 Home & Pack: beds in the house, who naps where, pack care ticks, the shelter playroom (V27.md section 1)
  v28Fields(st); // v2.8 Winter & New Year and Mt. Fuji Lookout (V28.md sections 1 and 12.4)
  v29Fields(st); // v2.9 All Together: photo mode (V29.md section 5)
  v210Fields(st); // v2.10 Free to Roam: ball play (V210.md section 5)
  v211Fields(st); // v2.11 Tokyo Trip: the trip and Dog Cards (V211.md section 5)
  v215Fields(st); st.mapNew.fresh = true; // v2.15 Around Town: agility, the pool, the run tracks, the map stickers (V215.md section 9); fresh: a save that started on v2.15 gets no "new" / "moved" stickers
  v214Fields(st); st.lang = i18nReal(prefs.langPick) ? prefs.langPick : null; // v2.14: a language picked on the title screen before the save existed (V214.md 5)
  v216Fields(st); Object.assign(st.fw, { fresh: true, wel: { days: [], got: [] }, dock: 1, dockNew: { wardrobe: 1, journal: 1 } }); if (typeof fwOn === 'function' && fwOn()) st.guide.fw = 1; // v2.16 First Week (V216.md 2): a new save gets Puppy's first day, the welcome week and the lighter phone dock
  v217Fields(st); // v2.17 Dog Days (V217.md 6): wishes, the diary, stickers, letters, the Bond track gifts
  v218Fields(st); // v2.18 Fun Fair (V218.md 8): the games' coins today, plays, ribbons, the stall, the photo contest
  v2171Fields(st); // v2.17.1 Festive Market (V2171.md 7)
  v2182Fields(st); st.newsSeen = nwLatest(); // v2.18.2 What's new: a brand-new save skips the news (the first-day guide shows what is there)
  v219Fields(st); // v2.19 Friends (V219.md 8)
  v220Fields(st, true); // v2.20 Missions v2 (V220.md 1): helps, pouch, counters, week, badges, and the new-player notebook
  v222Fields(st, true); // v2.22 Town levels (V222.md 5.1, 51_levels.js): a fresh S.lv only while lvOn()
  v224Fields(st); // v2.24 Kind shop (V224.md 5, 52_kindshop.js): S.shop
  v225Fields(st, true); // v2.25 Glad you're back (V225.md 2, 53_welcome.js): days played from 0, the last-seen stamp now
  v226Fields(st); // v2.26 Yard visitors (V226.md 6, 54_visitors.js): S.visitors
  v227Fields(st); // v2.27 Town projects (V227.md 4, 55_projects.js): S.projects
  v228Fields(st); // v2.28 Stories and stars (V228.md 1, 56_stories.js): S.st
  v229Fields(st, true); // v2.29 Story mode (V229.md 2, 57b_story.js): S.story, the story starts after the first day
  if (typeof pmFields === 'function') pmFields(st); // v2.25.5 Gift codes (PROMO.md, 55_promo.js): S.promo
  if (typeof fiFields === 'function') fiFields(st); // v2.30 Better together (V230.md 4, 58_invite.js): S.fi
  if (typeof glFields === 'function') glFields(st); // v2.30 Better together (V230.md 7, 58b_goal.js): S.goal
  if (typeof v233Fields === 'function') v233Fields(st); // v2.33 Helping paws (V233.md 5, 60_helps.js): S.hp
  if (typeof v234Fields === 'function') v234Fields(st); // v2.34 Nice City (V234.md 8, 61_nicecity.js): S.nc
  if (typeof v235Fields === 'function') v235Fields(st); // v2.35 Quiet time (V235.md 7, 62_quiet.js): S.qt
  return linkDogs(st);
}
let S = null;
let dirty = false;
function markDirty() { dirty = true; }
const ALIAS_KEYS = new Set(['dog', 'stats', 'bond', 'outfit', 'potty', 'sleeping', 'dishLog', 'buff', 'glowUntil', 'pupUntil', 'tricks']);
function saveNow() {
  if (!S) return; S.lastReal = Date.now(); const root = S;
  const json = JSON.stringify(S, function (k, v) { if (this === root && k === 'activeId' && typeof PKS === 'object' && PKS && PKS.sw && PKS.sw.who === v) return PKS.sw.orig; return this === root && ALIAS_KEYS.has(k) ? undefined : v; });
  if (!lsSet(SAVE_KEY, json)) { dirty = true; return; } // quota or private mode: the in-memory game is still unsaved, and cloud save must not treat the older disk copy as current
  dirty = false;
  if (typeof clOnSaved === 'function') clOnSaved();
}
function saveUsable(s) { return !!(s && s.v === 1 && (s.dog || (s.dogs && s.dogs.length))); }
// a missing key is a new game. Bad JSON (the key is there but will not parse) tries the import/restore backup before giving up.
function loadSave() {
  try {
    const raw = lsGet(SAVE_KEY);
    if (raw == null) return null;
    let s;
    try { s = JSON.parse(raw); }
    catch (e) {
      const b = lsGet(SAVE_BACKUP_KEY);
      if (b == null) return null;
      s = JSON.parse(b);
      const out = saveUsable(s) ? migrate(s) : null;
      if (out) lsSet(SAVE_KEY, b); // heal the corrupt key so the next boot does not depend on the backup still being there
      return out;
    }
    return saveUsable(s) ? migrate(s) : null;
  } catch (e) { return null; }
  finally { if (typeof clOnLoaded === 'function') clOnLoaded(); }
}
// v1 -> v1.1: add treasure fields; old collect-10 items are sold to a squirrel for 5 coins each
/* Dog ids (security round, Dec 2026). Every id the game has made is letters, digits and _ : . - (d_xxxxxxx, r_<date>_<n>, sr_<week>_<n>,
   p_<hash><n>, npc_<hash>, dcv:<card>:<n>...), at most 48 long. A save that comes in from anywhere (this device, a save code, the cloud) keeps
   such ids exactly; any other dog id is replaced by a fresh one, and every place in the save that held the old id (activeId, parents, litters,
   pups, the family tree, per-dog tables keyed by id, Dog Card picks, wishes...) is pointed at the new one, so no link is lost. */
const DOG_ID_RE = /^[A-Za-z0-9_:.-]{1,48}$/;
const dogIdOk = (id) => typeof id === 'string' && DOG_ID_RE.test(id) && !(id in Object.prototype);
function freshDogId(taken) { let id; do { id = 'd_' + Math.random().toString(36).slice(2, 9); } while (id.length < 4 || (taken && taken.has(id))); return id; }
function dogIdSwap(o, map, depth) {
  if (!o || typeof o !== 'object' || depth > 40) return;
  if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) { const v = o[i]; if (typeof v === 'string') { if (map.has(v)) o[i] = map.get(v); } else dogIdSwap(v, map, depth + 1); } return; }
  Object.keys(o).forEach((k) => {
    const v = o[k];
    if (typeof v === 'string') { if (map.has(v)) o[k] = map.get(v); } else dogIdSwap(v, map, depth + 1);
    if (map.has(k)) { const nk = map.get(k); if (!Object.prototype.hasOwnProperty.call(o, nk)) o[nk] = o[k]; delete o[k]; }
  });
}
function dogIdsSafe(s) {
  if (!s || typeof s !== 'object') return s;
  const arr = (a) => (Array.isArray(a) ? a.filter((x) => x && typeof x === 'object') : []), obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : null);
  const dogs = [].concat(obj(s.dog) ? [s.dog] : [], arr(s.dogs), arr(s.kennel), arr(s.rehomed));
  arr(s.litters).concat(arr(s.npcLitters)).forEach((L) => { arr(L.pups).forEach((x) => dogs.push(x)); });
  const tree = obj(s.tree); if (tree) Object.keys(tree).forEach((k) => { if (obj(tree[k])) dogs.push(tree[k]); });
  // every id the save holds in an id place: kept ones are "taken", so a fresh id never collides
  const refs = []; dogs.forEach((d) => { refs.push(d.id); const p = obj(d.parents); if (p) ['dam', 'sire', 'mum', 'dad'].forEach((k) => refs.push(p[k])); });
  arr(s.litters).concat(arr(s.npcLitters)).forEach((L) => { refs.push(L.mum, L.sire, L.npc); });
  if (tree) Object.keys(tree).forEach((k) => refs.push(k)); refs.push(s.activeId);
  const taken = new Set(refs.filter(dogIdOk)), map = new Map();
  refs.forEach((id) => { if (typeof id === 'string' && id && !dogIdOk(id) && !map.has(id)) { const n = freshDogId(taken); taken.add(n); map.set(id, n); } });
  if (map.size) dogIdSwap(s, map, 0);
  // an id that is not a string at all (no version made one): a fresh id; only the active dog's link can be kept
  dogs.forEach((d) => { if (d.id != null && d.id !== '' && typeof d.id !== 'string') { const n = freshDogId(taken); taken.add(n); if (s.activeId === d.id) s.activeId = n; d.id = n; } });
  if (s.activeId != null && !dogIdOk(s.activeId)) s.activeId = null; // linkDogs points it at the first dog
  return s;
}
/* Counts, meters and spots that the screens print as numbers stay numbers: a text value that reads as a number becomes that number, any other
   text or object becomes the default. Numbers, null and true/false are left exactly as they are, so an honest save never changes. */
function saveNum(v, dflt) { if (v == null || typeof v === 'number' || typeof v === 'boolean') return v; if (typeof v === 'string' && v.trim() !== '' && isFinite(v)) return Number(v); return dflt; }
function saveNumsSafe(s) {
  const obj = (o) => o && typeof o === 'object' && !Array.isArray(o), fixIn = (o, k, dflt) => { if (obj(o) || Array.isArray(o)) { const v = saveNum(o[k], dflt); if (v !== o[k]) o[k] = v; } };
  fixIn(s, 'coins', 0); fixIn(s, 'walks', 0);
  const dogs = [].concat(obj(s.dog) ? [s.dog] : [], Array.isArray(s.dogs) ? s.dogs : []).filter(obj);
  if (obj(s.stats)) dogs.push({ stats: s.stats, bond: s.bond }); // pre-v1.5 shape (linkDogs moves it onto the dog)
  dogs.forEach((d) => { if (obj(d.stats)) Object.keys(d.stats).forEach((k) => fixIn(d.stats, k, 50)); if (obj(d.bond)) { fixIn(d.bond, 'level', 1); fixIn(d.bond, 'pts', 0); } });
  if (obj(s.inv)) Object.keys(s.inv).forEach((k) => { const m = s.inv[k]; if (!obj(m)) return; Object.keys(m).forEach((n) => { if (Array.isArray(m[n])) m[n].forEach((_, i) => fixIn(m[n], i, 0)); else if (typeof m[n] !== 'object' || m[n] === null) fixIn(m, n, 0); }); });
  if (obj(s.bedAt)) Object.keys(s.bedAt).forEach((n) => { const p = s.bedAt[n]; if (!Array.isArray(p) || !(isFinite(saveNum(p[0], NaN)) && isFinite(saveNum(p[1], NaN)))) delete s.bedAt[n]; else { p[0] = saveNum(p[0], 0); p[1] = saveNum(p[1], 0); } });
  if (obj(s.decor)) Object.keys(s.decor).forEach((n) => { const r = s.decor[n]; if (obj(r) && Array.isArray(r.at)) r.at.forEach((_, i) => fixIn(r.at, i, 0)); });
  return s;
}
/* Save text (security round, Dec 2026). The game never writes < > " or ` into a save except in the free-text places below: the names a player
   types (dogs, pups, the name tag) and the copies the game keeps of them, and letters. Every screen prints those through esc(). Anywhere else a
   text value or a key loses those four characters, and keys named __proto__, constructor or prototype are dropped, so an honest save is
   unchanged. Paths: '*' is any key or index. */
const SAVE_FREE = ['dog.name', 'dogs.*.name', 'kennel.*.name', 'rehomed.*.name', 'tree.*.name', 'dogs.*.preg.sireName', 'dogs.*.preg.pups.*.name',
  'litters.*.sireName', 'litters.*.pups.*.name', 'npcLitters.*.pups.*.name', 'npcLitters.*.pickedName', 'npcLitters.*.npcName',
  'mail.*.from', 'mail.*.title', 'mail.*.text', 'mail.*.ps', 'mail.*.cardText.*', 'mail.*.dog.name', 'mail.*.pups.*.name', 'mail.*.hpHelp.dog', 'mail.*.frPets.dog',
  'dd.today.n', 'dd.today.gu.*.n', 'dd.today.sl.n', 'dd.diary.*.n', 'dd.diary.*.gu.*.n', 'dd.diary.*.sl.n', 'hp.sl.*.n', 'ff.pc.e.*.dog',
  'fw.frames.name', 'fw.wish.name'];
const SAVE_END = Symbol('free'), SAVE_FREE_T = (() => { const t = new Map(); SAVE_FREE.forEach((p) => { let n = t; p.split('.').forEach((k) => { if (!n.has(k)) n.set(k, new Map()); n = n.get(k); }); n.set(SAVE_END, true); }); return t; })();
const SAVE_TXT_HAS = /[<>"`]/, SAVE_TXT_ALL = /[<>"`]/g, SAVE_KEY_OFF = new Set(['__proto__', 'constructor', 'prototype']);
function saveTextSafe(o, node, depth) {
  const sub = (k) => (node ? node.get(k) || node.get('*') || null : null);
  const fix = (v, n) => (typeof v === 'string' ? (SAVE_TXT_HAS.test(v) && !(n && n.get(SAVE_END)) ? v.replace(SAVE_TXT_ALL, '') : v) : v && typeof v === 'object' ? (depth < 64 ? saveTextSafe(v, n, depth + 1) : null) : v);
  if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) { const v = fix(o[i], sub('*')); if (v !== o[i]) o[i] = v; } return o; }
  Object.keys(o).forEach((k) => {
    if (SAVE_KEY_OFF.has(k)) { delete o[k]; return; }
    const v = fix(o[k], sub(k)), nk = SAVE_TXT_HAS.test(k) ? k.replace(SAVE_TXT_ALL, '') : k;
    if (nk !== k) { delete o[k]; if (nk && !SAVE_KEY_OFF.has(nk) && !Object.prototype.hasOwnProperty.call(o, nk)) o[nk] = v; } else if (v !== o[k]) o[k] = v;
  });
  return o;
}
function migrate(s) {
  if (!s || typeof s !== 'object') return s;
  saveTextSafe(s, SAVE_FREE_T, 0); dogIdsSafe(s); saveNumsSafe(s); // security round: before linkDogs, on the plain save
  if (!s.inv) return s;
  linkDogs(s); // v1.5: S.dogs + live aliases (S.dog, S.stats, ...) of the active dog
  pupStartFields(s); // v2.19.3 Puppy start (V2193.md 3): once, the starters get their puppy months back (before the no-birthday fix below, so a dog with no born is left as it is)
  s.inv.charms = s.inv.charms || []; s.found = s.found || {}; s.mapPieces = s.mapPieces || []; s.walks = s.walks || 0;
  if (s.glowUntil == null) s.glowUntil = -1; if (s.title == null) s.title = ''; if (s.outfit && !('charm' in s.outfit)) s.outfit.charm = null;
  const old = Object.values(s.collection || {}).reduce((a, b) => a + (+b || 0), 0);
  if (old > 0) { s.coins += old * 5; s.migNote = old; }
  s.collection = {};
  if (!s.place || !PLACES[s.place]) s.place = 'yard';
  if (s.dog && !s.dog.born) { const f = newDogFields(s.dog.key, s.dog.sex, bornDaysAgo(10)); Object.keys(f).forEach((k) => { if (s.dog[k] === undefined) s.dog[k] = f[k]; }); }
  s.kennel = s.kennel || [];
  if (!s.garden) { s.garden = gardenNew(); gkFields(s, true); if (gkOn()) { s.gkEarly = true; s.gkNote = true; } else { s.seedGiftPending = true; s.inv.seeds = {}; } }
  gkFields(s, true);
  if (s.seedGiftPending && gkOn()) { delete s.seedGiftPending; s.inv.seeds.carrot = (s.inv.seeds.carrot || 0) + 3; s.inv.seeds.peas = (s.inv.seeds.peas || 0) + 3; s.gkEarly = true; s.gkNote = true; }
  v131Fields(s);
  if (!s.fest || typeof s.fest !== 'object') s.fest = {}; s.fest.letters = s.fest.letters || {}; s.fest.parade = s.fest.parade || {}; s.fest.piles = s.fest.piles || {}; s.fest.stall = s.fest.stall || {}; s.seasonSeen = s.seasonSeen || {}; s.breedTips = s.breedTips || {}; // v2.5: festivals and seasons
  if (!s.hw || typeof s.hw !== 'object') s.hw = { letter: null, seen: null }; // v2.6: the Halloween 2026 pop-up letter and first visit
  if (!s.guide || typeof s.guide !== 'object') { s.guide = { step: -1, done: localISO() }; s.guideSeen = true; } // v2.4: saves from before the guide never see the walkthrough, they get a letter
  v27Fields(s); // v2.7 Home & Pack (V27.md section 1): additive, an old save keeps its one bed where it always stood
  v28Fields(s); // v2.8 Winter & New Year, Mt. Fuji Lookout (V28.md section 1): additive
  v29Fields(s); // v2.9 All Together (V29.md section 5): additive
  v210Fields(s); // v2.10 Free to Roam (V210.md section 5): additive
  v211Fields(s); // v2.11 Tokyo Trip (V211.md section 5.1): additive
  v214Fields(s); // v2.14 Hello in Every Language (V214.md section 5): additive
  v215Fields(s); // v2.15 Around Town (V215.md section 9): additive
  fwBondFix(s); v216Fields(s); // v2.16 First Week (V216.md section 2): additive; the new Bond thresholds level old dogs up quietly
  v217Fields(s); // v2.17 Dog Days (V217.md section 6): additive
  v218Fields(s); // v2.18 Fun Fair (V218.md section 8): additive
  wmRenames(s); // Winter Market review: renamed market items
  v2171Fields(s); // v2.17.1 Festive Market (V2171.md section 7): additive
  v2182Fields(s); // v2.18.2 What's new (49c_news.js): additive, S.newsSeen '' on an old save
  v219Fields(s); // v2.19 Friends (V219.md section 8): additive
  rhythmFields(s); // Daily rhythm (docs/design/daily-rhythm.md): additive
  v220Fields(s, false); // v2.20 Missions v2 (V220.md section 1, 24b_missions2.js): additive; an old save's counters are backfilled once, it gets no notebook
  v222Fields(s, false); // v2.22 Town levels (V222.md 5, 51_levels.js): additive; the first load with lvOn() starts an old save once (lvStart), every load syncs the floor (lvSync)
  v224Fields(s); // v2.24 Kind shop (V224.md 5, 52_kindshop.js): additive, S.shop and every dog's outfit.feet
  ksPackGrow(s); // v2.35.1 More Nice City (V234.md 5b, 52_kindshop.js): additive, an owned looks pack that grew gives its new outfits once
  v225Fields(s, false); // v2.25 Glad you're back (V225.md 2, 53_welcome.js): additive; an old save's days played start from what it already knows
  v226Fields(s); // v2.26 Yard visitors (V226.md 6, 54_visitors.js): additive, S.visitors (seen = now, so no flood on the first load)
  v227Fields(s); // v2.27 Town projects (V227.md 4, 55_projects.js): additive, S.projects
  v228Fields(s); // v2.28 Stories and stars (V228.md 1, 56_stories.js): additive, S.st; an old Bond 10+ save gets its stars counted once
  v229Fields(s, false); // v2.29 Story mode (V229.md 2, 57b_story.js): additive; an old save gets its earned chapters once (smCatchUp)
  if (typeof pmFields === 'function') pmFields(s); // v2.25.5 Gift codes (PROMO.md, 55_promo.js): additive, S.promo = { used: [], wait: [] }
  if (typeof fiFields === 'function') fiFields(s); // v2.30 Better together (V230.md 4, 58_invite.js): additive, S.fi
  if (typeof glFields === 'function') glFields(s); // v2.30 Better together (V230.md 7, 58b_goal.js): additive, S.goal
  if (typeof v233Fields === 'function') v233Fields(s); // v2.33 Helping paws (V233.md 5, 60_helps.js): additive, S.hp (wrong types get defaults, arrays cut to their caps)
  if (typeof v234Fields === 'function') v234Fields(s); // v2.34 Nice City (V234.md 8, 61_nicecity.js): additive, S.nc = { seen, letter, bought }
  if (typeof v235Fields === 'function') v235Fields(s); // v2.35 Quiet time (V235.md 7, 62_quiet.js): additive, S.qt (a bad run becomes null)
  return s;
}
/* v2.19.3 Puppy start (owner, 5 Nov 2026; V2193.md 3). Additive only: S.v stays 1, nothing is dropped; S.pupStart = 1 marks it done (a new save
   has it from freshState). Every starter (no rescue record, no parents: adopted as a 10-month starter) gets the age it would have had if it had
   come home as a 3-month puppy: 7 months younger (born 7 days later), but never a life stage back (young 6, adult 12, senior 84), and a dog
   that is not fixed never back under a welfare age line it was past (no breeding from 96, no litters from 72 for a female, a giant grown at 18).
   A dog that has had puppies (litters, expecting, nursing, the parent of any dog we know) keeps its age, so the welfare rules on age stay true.
   d.pupBday: the last birthday a shifted dog had already reached, so birthdayCheck never throws the same party twice. */
const PUP_STAGE_START = { puppy: 0, young: 6, adult: 12, senior: 84 };
function pupStartFields(s) {
  if (!s || s.pupStart || !Array.isArray(s.dogs)) return s;
  if (starterMonths() !== PUP_START) return s; // the older test suites' world: starters are still 10 months there
  const par = new Set(), arr = (a) => (Array.isArray(a) ? a : []);
  const add = (p) => { if (!p || typeof p !== 'object') return; (Array.isArray(p) ? p : [p.dam, p.sire, p.mum, p.dad]).forEach((x) => { if (x) par.add(x); }); };
  s.dogs.forEach((d) => { if (!d) return; add(d.parents); if (d.preg) { if (d.preg.sire) par.add(d.preg.sire); arr(d.preg.pups).forEach((pp) => pp && add(pp.parents)); } }); // a litter on the way: its sire too
  arr(s.litters).forEach((L) => { if (!L) return; if (L.mum) par.add(L.mum); if (L.sire) par.add(L.sire); arr(L.pups).forEach((pp) => pp && add(pp.parents)); });
  arr(s.npcLitters).forEach((x) => { if (!x) return; if (x.sire) par.add(x.sire); arr(x.pups).forEach((pp) => pp && add(pp.parents)); });
  arr(s.rehomed).forEach((x) => x && add(x.parents));
  if (s.tree && typeof s.tree === 'object') Object.values(s.tree).forEach((r) => r && add(r.parents));
  const hasPar = (p) => !!p && typeof p === 'object' && (Array.isArray(p) ? p.some(Boolean) : !!(p.dam || p.sire || p.mum || p.dad));
  s.dogs.forEach((d) => {
    if (!d || typeof d.born !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d.born) || d.rescue || hasPar(d.parents)) return; // no born, rescues, residents, born pups: as they are
    if ((+d.litters || 0) > 0 || d.preg || d.lastLitter || par.has(d.id)) return; // has had puppies: the age stays
    const m = ageMonths(d), st = lifeStage(m), R = BREEDING.RULES, gr = giantRules(d);
    let m2 = Math.max(m - 7, PUP_STAGE_START[st]);
    if (!d.fixed) [R.noBreedFromMonths, d.sex === 'female' ? R.female.noLittersFromMonths : 0, gr ? gr.adultMonths : 0].forEach((c) => { if (c && m >= c) m2 = Math.max(m2, c); }); // never back under a welfare age line it was past (retired at 96, no litters from 72, giants grown at 18)
    const k = m - m2;
    if (st === 'puppy' || !(k > 0)) return; // a puppy already is one
    const b = new Date(d.born + 'T00:00:00'); b.setDate(b.getDate() + k); d.born = localISO(b);
    if (d.sex === 'female') d.seasonSeed = ((((d.seasonSeed || 0) + k) % 6) + 6) % 6; // the same season phase
    if (m >= 12) d.pupBday = Math.max(+d.pupBday || 0, Math.floor(m / 12) * 12);
    if (s.tree && s.tree[d.id] && s.tree[d.id].born) s.tree[d.id].born = d.born;
  });
  s.pupStart = 1; return s;
}
/* Daily rhythm (owner, 3 Nov 2026; docs/design/daily-rhythm.md). Additive only: S.v stays 1.
   S.daily.day    is now the Japan date (jstISO) of the daily bonuses; an old save's game-day number simply starts a new day once.
   S.daily.walks  walks counted today (the first WALK_FULL pay full coins). The missions' own fields are in msFields (24_missions.js). */
function rhythmFields(s) {
  if (!s) return s;
  if (!s.daily || typeof s.daily !== 'object' || Array.isArray(s.daily)) s.daily = { day: '' };
  if (typeof s.daily.walks !== 'number' || !(s.daily.walks >= 0)) s.daily.walks = 0;
  return s;
}
/* v2.7 Home & Pack save fields (V27.md section 1). Additive only: S.v stays 1, nothing is dropped.
   S.decor[name].at  optional [x, y] world top-left of a moved decoration or furniture piece (size and room come from HM_DECOR)
   S.bedAt           { bedName: [x, y] } the beds standing in the house (260 x 160 each). An old save gets its one bed at the v2.5 spot
   S.bedOf           { dogId: bedName } who naps on which bed (HOME resolves missing or stale entries)
   S.careOff         { dogId: true } dogs unticked in the pack care chips (PACK CARE). Empty = everyone present gets the care
   S.shelter         { adopted: [ids], seen: ISO | null } the playroom's bookkeeping (SHELTER). The roster itself is seeded by date, never saved */
function v27Fields(s) {
  if (!s) return s;
  if (!s.bedAt || typeof s.bedAt !== 'object' || Array.isArray(s.bedAt)) { s.bedAt = {}; s.bedAt[s.bed || 'Old Blanket'] = [610, 360]; } // [610, 360] = BED_BOX x, y (12_popups)
  if (!s.bedOf || typeof s.bedOf !== 'object' || Array.isArray(s.bedOf)) s.bedOf = {};
  if (!s.careOff || typeof s.careOff !== 'object' || Array.isArray(s.careOff)) s.careOff = {};
  if (!s.shelter || typeof s.shelter !== 'object') s.shelter = { adopted: [], seen: null };
  if (!Array.isArray(s.shelter.adopted)) s.shelter.adopted = []; if (s.shelter.seen === undefined) s.shelter.seen = null;
  return s;
}
/* v2.8 Winter & New Year save fields (V28.md sections 1 and 12.4). Additive only: S.v stays 1, nothing is dropped. Readers default too.
   S.wn  (WINTER)    { letters: { snow?, gift?, contest?: winterYear }, drifts: { [i]: gameMin of the last dive },
                       snowdog: { date: localISO of its snow | null, stage: 0-3, by: dog id | null, nose: bool }, contest: { date?, year? }, tips: { salt?, cold?: winterYear } }
   S.ny  (NEW YEAR)  { cards: nyYear the cards were sent | null, fortune: { date: localISO | null, year: nyYear | null, knots: 0-12 } }
   S.jp  (FUJI HILL) { letter, gazed, first, mochi } (null until set: the letter's date, the last look's localISO, the nyYear of the first Fuji, the nyYear of the mochi tip) */
const v28Obj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
function v28Fields(s) {
  if (!s) return s;
  if (!v28Obj(s.wn)) s.wn = {};
  ['letters', 'drifts', 'contest', 'tips'].forEach((k) => { if (!v28Obj(s.wn[k])) s.wn[k] = {}; });
  if (!v28Obj(s.wn.snowdog)) s.wn.snowdog = {};
  const sd = s.wn.snowdog; if (sd.date === undefined) sd.date = null; if (typeof sd.stage !== 'number') sd.stage = 0; if (sd.by === undefined) sd.by = null; if (typeof sd.nose !== 'boolean') sd.nose = true;
  if (!v28Obj(s.ny)) s.ny = {}; if (s.ny.cards === undefined) s.ny.cards = null;
  if (!v28Obj(s.ny.fortune)) s.ny.fortune = {};
  const fo = s.ny.fortune; if (fo.date === undefined) fo.date = null; if (fo.year === undefined) fo.year = null; if (typeof fo.knots !== 'number') fo.knots = 0;
  if (!v28Obj(s.jp)) s.jp = {}; ['letter', 'gazed', 'first', 'mochi'].forEach((k) => { if (s.jp[k] === undefined) s.jp[k] = null; });
  return s;
}
// v2.9 (V29.md section 5): S.ph = { n: photos taken (the journal line), first: localISO() of the first photo, or null (Gerald's line) }. Photos themselves are never saved
function v29Fields(s) {
  if (!s) return s;
  if (!v28Obj(s.ph)) s.ph = {}; if (typeof s.ph.n !== 'number' || !(s.ph.n >= 0)) s.ph.n = 0; if (s.ph.first === undefined) s.ph.first = null;
  return s;
}
// v2.10 (V210.md section 5): S.bl = { day: localISO() of the coin count, coins: ball-play coins that day, n: balls brought back, all time }
function v210Fields(s) {
  if (!s) return s;
  if (!v28Obj(s.bl)) s.bl = {}; if (s.bl.day === undefined) s.bl.day = null; ['coins', 'n'].forEach((k) => { if (typeof s.bl[k] !== 'number' || !(s.bl[k] >= 0)) s.bl[k] = 0; });
  return s;
}
function v211Fields(s) {
  // V211.md section 5.1. S.tk: the Tokyo trip (TRAVEL), S.dc: the Dog Cards settings and paws given (CARDS)
  if (!s) return s;
  if (!v28Obj(s.tk)) s.tk = {}; ['day', 'hachi', 'omi', 'snack', 'hanami', 'sunset'].forEach((k) => { if (s.tk[k] === undefined) s.tk[k] = null; });
  if (typeof s.tk.rides !== 'number' || !(s.tk.rides >= 0)) s.tk.rides = 0;
  ['stamps', 'seen'].forEach((k) => { if (!v28Obj(s.tk[k])) s.tk[k] = {}; }); if (typeof s.tk.frame !== 'boolean') s.tk.frame = false;
  if (!v28Obj(s.dc)) s.dc = {}; if (typeof s.dc.on !== 'boolean') s.dc.on = false; if (s.dc.name === undefined) s.dc.name = null;
  if (!Array.isArray(s.dc.dogs)) s.dc.dogs = []; if (!Array.isArray(s.dc.hide)) s.dc.hide = []; if (!v28Obj(s.dc.given)) s.dc.given = {};
  if (typeof s.dc.got !== 'number' || !(s.dc.got >= 0)) s.dc.got = 0; if (s.dc.uid === undefined) s.dc.uid = null; // v2.11 CARDS review: the account that switched the card on
  return s;
}
// v2.14 (V214.md 5): S.lang = one of PawI18nMsg.CODES, or null = follow the device (old saves load with null). It goes with the cloud save.
// v2.15 (owner): S.langShown = the language actually on screen (a CODE, never a pseudo-locale), or null before any boot recorded it; set on load and by i18nUse, read by the owner's dashboard as COALESCE(lang, langShown).
function v214Fields(s) {
  if (!s) return s;
  if (s.lang === undefined || (s.lang !== null && !i18nReal(s.lang))) s.lang = null;
  if (s.langShown === undefined || (s.langShown !== null && !i18nReal(s.langShown))) s.langShown = null; // v2.15 (owner): the language on screen
  if (!I18N.ps && i18nReal(I18N.lang)) s.langShown = I18N.lang; // a loaded save records the language this boot settled on (pseudo-locales never)
  return s;
}
/* v2.15 Around Town (V215.md section 9). Additive only: S.v stays 1, nothing is dropped.
   S.ag      { day: localISO of the counts, runs, coins: agility coins that day, best: { dogId: rosettes 1-3 }, seen: first visit note }  (ACTIVITIES, 44_agility.js)
   S.pool    { day: { dogId: localISO of the last paddle }, vest: the Doggy Life Vest given, seen: first visit lesson }                  (ACTIVITIES, 45_pool.js)
   S.trk     { seen: { routeKey: true } } the first-run care notes of the three new tracks                                              (ACTIVITIES, 46_tracks.js)
   S.mapNew  { since: localISO of the first v2.15 load, seen: [place keys], fresh: true on a save started on v2.15 (no stickers) }
             the "new" / "moved" map stickers for 7 real days                                                                        (MAP, 42_map215.js) */
function v215Fields(s) {
  if (!s) return s;
  const num = (o, k) => { if (typeof o[k] !== 'number' || !(o[k] >= 0)) o[k] = 0; };
  if (!v28Obj(s.ag)) s.ag = {}; if (typeof s.ag.day !== 'string') s.ag.day = ''; num(s.ag, 'runs'); num(s.ag, 'coins'); if (!v28Obj(s.ag.best)) s.ag.best = {}; if (typeof s.ag.seen !== 'boolean') s.ag.seen = false;
  if (!v28Obj(s.pool)) s.pool = {}; if (!v28Obj(s.pool.day)) s.pool.day = {}; ['vest', 'seen'].forEach((k) => { if (typeof s.pool[k] !== 'boolean') s.pool[k] = false; });
  if (!v28Obj(s.trk)) s.trk = {}; if (!v28Obj(s.trk.seen)) s.trk.seen = {};
  if (!v28Obj(s.mapNew)) s.mapNew = {}; if (typeof s.mapNew.since !== 'string' || !s.mapNew.since) s.mapNew.since = localISO(); if (!Array.isArray(s.mapNew.seen)) s.mapNew.seen = [];
  return s;
}
/* v2.16 First Week (V216.md section 2). Additive only: S.v stays 1, nothing is dropped. A save from before v2.16 gets fresh: false (no first-day guide,
   no welcome week, the full phone dock) and every dog already at Bond 2 or more marked in b2 (no party for them).
   S.fw { fresh: started on v2.16, b2: { dogId: 1 } the Bond 2 party was had, wel: { days: [localISO x7], got: [1, 3, 5, 7] } | null (the welcome week, new saves),
          cal: { ym: 'YYYY-MM', days: [day of month], got: [3, 7, 12, 18, 24], coins: calendar coins this month (cap 80) }, frames: { name: dog name | null, months: ['YYYY-MM'] },
          wish: { k, id, name, for: localISO, shown: bool, done: bool } | null, named: localISO of the last wish, dock: unused since option C (kept), dockNew: { wardrobe, journal: 1 } not yet opened from the phone More tray,
          morning: localISO of the last new stamp, shown: localISO of the last morning page } */
function v216Fields(s) {
  if (!s) return s;
  if (!v28Obj(s.fw)) s.fw = { fresh: false };
  const f = s.fw, arr = (o, k) => { if (!Array.isArray(o[k])) o[k] = []; };
  if (typeof f.fresh !== 'boolean') f.fresh = false;
  if (!v28Obj(f.b2pending)) f.b2pending = {}; // dogs whose Bond 2 party is still to come (a reload between the level-up and its card)
  if (!v28Obj(f.b2)) { f.b2 = {}; (s.dogs || []).forEach((d) => { if (d && d.id && d.bond && d.bond.level >= 2) f.b2[d.id] = 1; }); }
  if (f.wel !== null && !v28Obj(f.wel)) f.wel = f.fresh ? { days: [], got: [] } : null;
  if (f.wel) { arr(f.wel, 'days'); arr(f.wel, 'got'); }
  if (!v28Obj(f.cal)) f.cal = {}; if (typeof f.cal.ym !== 'string') f.cal.ym = ''; arr(f.cal, 'days'); arr(f.cal, 'got'); arr(f.cal, 'dg'); if (typeof f.cal.dgc !== 'number' || !(f.cal.dgc >= 0)) f.cal.dgc = 0; // v2.17: the daily gifts claimed this month (an old save starts with none: only today's can be claimed)
  if (typeof f.cal.coins !== 'number' || !(f.cal.coins >= 0)) f.cal.coins = 0;
  if (!v28Obj(f.frames)) f.frames = {}; if (f.frames.name === undefined) f.frames.name = null; arr(f.frames, 'months');
  if (f.wish !== null && !v28Obj(f.wish)) f.wish = null;
  if (typeof f.dock !== 'number') f.dock = f.fresh ? 1 : 10; if (!v28Obj(f.dockNew)) f.dockNew = {};
  ['morning', 'shown', 'named'].forEach((k) => { if (typeof f[k] !== 'string') f[k] = ''; });
  return s;
}
/* v2.17 Dog Days (V217.md section 6). Additive only: S.v stays 1, nothing is dropped. Summaries only (the diary text is written at display time).
   S.dd { wish: { day: localISO, w: { dogId: { k: wish kind, a: its place / route / food / toy or null, done: 0|1, fw: 1 when it came from v2.16's "see you tomorrow" } }, coins: wish coins today (cap 20) },
          wn: wishes come true (all time), wk: { kind: count },
          today: the diary page being written ({ g: game day, j: jstISO (the page closes on a new Japan day, Daily rhythm), d: localISO, id, n: name, k: breed key, w: [routes], p: [places], f: [foods], t: [tricks], x: flag letters, wi: wish kind, fr: [pack names] }) | null,
          diary: [the last 60 finished pages, same shape], st: { stickerId: 1 }, pg: { page: gift given }, fr: [frame ids: b3 b5 b7 p0..p11],
          bt: { 3|5|7|10: 1 } the Bond track gifts given, pv: { place or route key: 1 } places visited since v2.17, cnt: { counters for the stickers }, mo: ['YYYY-MM'] months with a paw,
          lt: { day: localISO of the last Dog Days letter, wk: the Monday of Gerald's last weekly news, fam: localISO of the last family letter, gi, fi: template turns } } */
function v217Fields(s) {
  if (!s) return s;
  if (!v28Obj(s.dd)) s.dd = {};
  const d = s.dd, obj = (k) => { if (!v28Obj(d[k])) d[k] = {}; }, arr = (k) => { if (!Array.isArray(d[k])) d[k] = []; };
  if (!v28Obj(d.wish) || !v28Obj(d.wish.w)) d.wish = { day: '', w: {}, coins: 0 };
  if (typeof d.wish.day !== 'string') d.wish.day = ''; if (typeof d.wish.coins !== 'number' || !(d.wish.coins >= 0)) d.wish.coins = 0;
  if (typeof d.wn !== 'number' || !(d.wn >= 0)) d.wn = 0;
  ['wk', 'st', 'pg', 'bt', 'pv', 'cnt', 'lt'].forEach(obj); ['diary', 'fr', 'mo'].forEach(arr);
  if (d.today !== null && !v28Obj(d.today)) d.today = null;
  ['day', 'wk', 'fam'].forEach((k) => { if (typeof d.lt[k] !== 'string') d.lt[k] = ''; }); ['gi', 'fi'].forEach((k) => { if (typeof d.lt[k] !== 'number') d.lt[k] = 0; });
  if (d.diary.length > 60) d.diary.splice(0, d.diary.length - 60);
  return s;
}
/* v2.18 Fun Fair save fields (V218.md 8). Additive only: S.v stays 1.
   S.ff = { day, c: { game: coins today }, n: { game: rounds played }, best: { game: best score }, rib: { b, r, g } (show ribbons),
            mk: { day, coins, n } (the Saturday stall), pc: { wk, e: [{ p, c, o, n, d, dog }], judged, won, rib } (the photo contest), wash: { day, n } } */
// Winter Market review (welfare): the Paper-Star Fir Tree became the Felt Fir Tree (real fir needles are mildly toxic to dogs). The market never
// opened with the old name, but a dev or test save may own it: it moves to the new name with its spot and out flag (nothing else changes)
const WM_RENAMES = { 'Paper-Star Fir Tree': 'Felt Fir Tree' };
function wmRenames(s) {
  if (!s || !s.decor || typeof s.decor !== 'object') return s;
  Object.keys(WM_RENAMES).forEach((o) => { if (!(o in s.decor)) return; const n = WM_RENAMES[o]; if (!s.decor[n]) s.decor[n] = s.decor[o]; delete s.decor[o]; });
  return s;
}
function v218Fields(s) {
  if (!s) return s;
  if (!v28Obj(s.ff)) s.ff = {};
  const f = s.ff, obj = (o, k) => { if (!v28Obj(o[k])) o[k] = {}; };
  if (typeof f.day !== 'string') f.day = '';
  ['c', 'n', 'best', 'rib', 'mk', 'pc', 'wash', 'toy'].forEach((k) => obj(f, k));
  if (typeof f.toy.day !== 'string') f.toy.day = ''; if (typeof f.toy.coins !== 'number' || !(f.toy.coins >= 0)) f.toy.coins = 0; // Winter Market review: the toy games' shared daily coin cap (FF_CAPS.toys, a Japan day)
  if (typeof f.mk.day !== 'string') f.mk.day = ''; ['coins', 'n'].forEach((k) => { if (typeof f.mk[k] !== 'number' || !(f.mk[k] >= 0)) f.mk[k] = 0; });
  if (typeof f.pc.wk !== 'string') f.pc.wk = ''; if (!Array.isArray(f.pc.e)) f.pc.e = []; f.pc.e = f.pc.e.filter((x) => v28Obj(x)).slice(0, 3); if (typeof f.pc.judged !== 'string') f.pc.judged = '';
  ['won', 'rib'].forEach((k) => { if (typeof f.pc[k] !== 'number' || !(f.pc[k] >= 0)) f.pc[k] = 0; });
  if (typeof f.wash.day !== 'string') f.wash.day = ''; if (typeof f.wash.n !== 'number' || !(f.wash.n >= 0)) f.wash.n = 0;
  ['c', 'n', 'best', 'rib'].forEach((k) => Object.keys(f[k]).forEach((x) => { if (typeof f[k][x] !== 'number' || !(f[k][x] >= 0)) delete f[k][x]; }));
  return s;
}
/* v2.17.1 Festive Market save fields (V2171.md 7). Additive: S.fm = { seen: { marketId_year: ISO }, letters: { marketId_year: ISO }, bought } */
function v2171Fields(s) {
  if (!s) return s; if (!v28Obj(s.fm)) s.fm = {};
  ['seen', 'letters'].forEach((k) => { if (!v28Obj(s.fm[k])) s.fm[k] = {}; }); if (typeof s.fm.bought !== 'number' || !(s.fm.bought >= 0)) s.fm.bought = 0;
  return s;
}
/* v2.19 Friends (V219.md section 8). Additive only: S.v stays 1, nothing is dropped.
   S.fr { on, name: [a,b] | null, code, fid, cache: { at, friends }, yards, day: localISO of the counters,
          pets, gotPets, notes, gift, gotGifts, walkDay, walks, gotWalks, guest }.
   Daily counters reset on a new localISO() day (the contract's "localISO() Japan day"). None of these fields go into the yard snapshot. */
function v219Fields(s) {
  if (!s) return s;
  if (!v28Obj(s.fr)) s.fr = {};
  const f = s.fr, num = (k) => { if (typeof f[k] !== 'number' || !(f[k] >= 0)) f[k] = 0; };
  if (typeof f.on !== 'boolean') f.on = false;
  const aN = typeof DC_WORDS_A !== 'undefined' ? DC_WORDS_A.length : 40, bN = typeof DC_WORDS_B !== 'undefined' ? DC_WORDS_B.length : 40;
  const pair = Array.isArray(f.name) && f.name.length === 2 && Number.isInteger(f.name[0]) && Number.isInteger(f.name[1]) && f.name[0] >= 0 && f.name[1] >= 0 && f.name[0] < aN && f.name[1] < bN;
  if (!pair) f.name = null;
  if (typeof f.code !== 'string') f.code = null;
  if (typeof f.fid !== 'string') f.fid = null;
  if (!v28Obj(f.cache)) f.cache = { at: 0, friends: [] };
  if (typeof f.cache.at !== 'number' || !(f.cache.at >= 0)) f.cache.at = 0;
  if (!Array.isArray(f.cache.friends)) f.cache.friends = [];
  if (!v28Obj(f.yards)) f.yards = {};
  if (f.guest !== null && !v28Obj(f.guest)) f.guest = null;
  if (typeof f.gift !== 'boolean') f.gift = false;
  ['pets', 'gotPets', 'notes', 'gotGifts', 'walks', 'gotWalks'].forEach(num);
  if (typeof f.day !== 'string') f.day = '';
  if (typeof f.walkDay !== 'string') f.walkDay = '';
  if (!Array.isArray(f.gotIds)) f.gotIds = []; // v2.19 part 4: the last gift event ids turned into letters (at most 60), so a claim that failed never gives twice (part 5: walk letters too)
  if (!Array.isArray(f.walked)) f.walked = []; // v2.19 part 5: the friends walked with today (a repeat walk pays and sends nothing). Reset with walkDay
  if (typeof f.cache.day !== 'string') f.cache.day = ''; // v2.19 part 5: the day the friends' list (their snapshot dogs) was last fetched
  if (!Array.isArray(f.snap)) f.snap = []; // v2.19 fix batch: my dogs' ids in the last yard snapshot sent, in order (a walk letter's dog index points into it)
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // Japan days, as the Worker (jstISO is declared later in this file)
  if (f.day !== today) { f.day = today; f.pets = 0; f.gotPets = 0; f.notes = 0; f.gift = false; f.gotGifts = 0; f.gotWalks = 0; }
  if (f.walkDay !== today) { f.walkDay = today; f.walks = 0; f.walked = []; }
  return s;
}
// v2.16: BOND_TH moved Bond 2 and 3 closer. A loaded dog whose points already pass a threshold levels up here, quietly (no fanfare, no level-up queue);
// migNote shows one kind toast. Levels never go down.
function fwBondFix(s) {
  const up = [];
  (s.dogs || []).forEach((d) => { const b = d && d.bond; if (!b || typeof b.pts !== 'number') return; const was = b.level || 1; let l = was; while (l < 10 && b.pts >= BOND_TH[l]) l++; if (l > was) { b.level = l; up.push([d.name, l]); } });
  if (up.length) s.bondUpNote = up;
}
function migNote() { if (S && S.gkNote) { delete S.gkNote; markDirty(); setTimeout(() => toast(tt('core.seed_gift', 'Pip left a packet of seeds on your doorstep. The veggie patch is yours now!'), 'gold'), 2200); }
  if (S && !S.dog.sex) setTimeout(askSex, 600);
  if (S && S.bondUpNote) { const u = S.bondUpNote; delete S.bondUpNote; markDirty(); setTimeout(() => toast(u.length === 1 ? tt('fw.bond_up_one', 'Good news: Bond levels are a little closer now. {name} is Bond {l} already.', { name: u[0][0], l: u[0][1] }) : tt('fw.bond_up_many', 'Good news: Bond levels are a little closer now. {n} of your dogs moved up a level.', { n: u.length }), 'gold'), 1600); } // v2.16
  if (S && S.migNote) { const n = S.migNote; delete S.migNote; markDirty(); setTimeout(() => toast(tt('core.squirrel_bought', 'Your {n} old leaves, shells and acorns were bought by a very enthusiastic squirrel: +{coins, plural, one {# coin} other {# coins}}.', { n, coins: n * 5 }), 'gold'), 1200); } }

/* ---------------- DOM refs ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const stage = $('#stage'), hud = $('#hud'), view = $('#view'), dock = $('#dock'), bar = $('#bar'), titleEl = $('#title'), modal = $('#modal'), bubble = $('#bubble'), toasts = $('#toasts'), devPanel = $('#devPanel');

/* ---------------- helpers: names, time, weather ---------------- */
const NAME = () => (S ? S.dog.name : tt('shell.dog', 'Dog'));
const day = () => Math.floor(S.gameMin / 1440) + 1;
function clock() { const m = Math.floor(S.gameMin % 1440); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
/* ---- v1.2 real time + weather: clock = device time; weather seeded by date, 3 periods a day ---- */
const ENV = { time: prefs.ovrTime || 'auto', weather: prefs.ovrWeather || 'auto', season: prefs.ovrSeason || 'auto', fest: prefs.ovrFest || 'auto' }; // v2.5: season and festival overrides
/* ---- v2.5 seasons on the real calendar (northern hemisphere) and the festival windows. See V25.md section 1 ---- */
const monthNow = () => new Date().getMonth() + 1;
const seasonOf = (m) => ([12, 1, 2].includes(m) ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'autumn');
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
function seasonNow() { return SEASONS.includes(ENV.season) ? ENV.season : seasonOf(monthNow()); }
/* v2.6: Halloween runs by the JST date. HW_WIN holds the years whose window differs from the default (24-31 Oct), HW_ED is the edition the pop-up sells. See V26.md section 1 */
const HW_ED = 2026;
const HW_WIN = { 2026: ['2026-10-08', '2026-11-02'] };
const jstISO = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
function hwAuto() {
  const j = jstISO(), w = HW_WIN[+j.slice(0, 4)];
  if (w) return j >= w[0] && j <= w[1];
  return +j.slice(5, 7) === 10 && +j.slice(8, 10) >= 24;
}
/* v2.8 Winter & New Year by the JST date (V28.md section 1). Under the test harness (navigator.webdriver) the winter flags never turn on
   by date unless the suite sets prefs.wnTest (v2.5 suites run fest 'auto' on December dates). A Dev panel override works everywhere. */
const wnAllowed = () => !navigator.webdriver || !!prefs.wnTest;
function wnAuto(j = jstISO()) {
  if (!wnAllowed()) return { snow: false, lights: false, newyear: false };
  const md = String(j).slice(5, 10);
  return { snow: md >= '12-01' || md <= '02-29', lights: md >= '12-01' && md <= '12-25', newyear: md >= '12-26' || md <= '01-07' };
}
// the winter year: the JST year, minus 1 in January and February (letters, the rosette, the tips)
function wnYear(j = jstISO()) { const y = +String(j).slice(0, 4), m = +String(j).slice(5, 7); return m <= 2 ? y - 1 : y; }
// the New Year: the JST year in January, the year + 1 in December (cards, knots); the JST year otherwise
function nyYear(j = jstISO()) { const y = +String(j).slice(0, 4), m = +String(j).slice(5, 7); return m === 12 ? y + 1 : y; }
// override values: off, leaf, halloween, both (the v2.5 ones, winter flags off), snow (snow only), winter (snow + lights), newyear (snow + newyear)
const FEST_OVR = { off: [0, 0, 0, 0, 0], leaf: [1, 0, 0, 0, 0], halloween: [0, 1, 0, 0, 0], both: [1, 1, 0, 0, 0], snow: [0, 0, 1, 0, 0], winter: [0, 0, 1, 1, 0], newyear: [0, 0, 1, 0, 1] };
function festNow() {
  const o = Object.prototype.hasOwnProperty.call(FEST_OVR, ENV.fest) && FEST_OVR[ENV.fest]; if (o) return { leaf: !!o[0], halloween: !!o[1], snow: !!o[2], lights: !!o[3], newyear: !!o[4] };
  const j = jstISO(), m = +j.slice(5, 7); return Object.assign({ leaf: m === 10 || m === 11, halloween: hwAuto() }, wnAuto(j)); // leaf by the JST month too, so it never overlaps the snow
}
const festOn = (n) => !!festNow()[n];
// New Year cards and the Fortune box: 1 to 7 January (JST), or any day with the Dev panel's newyear override
function nyDays() { const md = jstISO().slice(5); return festOn('newyear') && (ENV.fest === 'newyear' || (md >= '01-01' && md <= '01-07')); }
// the year-end clean mission: 26 to 31 December (JST)
function nyEve() { const md = jstISO().slice(5); return festOn('newyear') && md >= '12-26' && md <= '12-31'; }
/* v2.8 Japan scenery (V28.md section 12.1): env.jp is on in the game, off under the test harness unless the suite sets prefs.jpTest */
function jpOn() { return !navigator.webdriver || !!prefs.jpTest; }
/* v2.15 "Around Town" switches (V215.md 2, 5, 8.3; the stubs lane, section 13b).
   mpOn()         the v2.15 map and the eight new places are on: in the game always, under the test harness only with prefs.mpTest. Off = v2.14 exactly
                  (the old map, Market Street with its four shops, the old routes; the new places are not in PLACES, so nothing lists or reaches them)
   grOn(place)    the place has a v2.15 floor (PawArt.FLOOR[place], drawn under o.v215) and mpOn(); under the harness also prefs.grTest.
                  Never for a Tokyo place (V215.md 17, decision 1). No place = S.place
   MP_PLACES      the PLACES rows of the new keys, added by mpPlaceSync() while mpOn() (as jpPlaceSync / tkPlaceSync do). shop: the openShop key of a
                  storefront, run: a run-track place (its gate starts go('walk', k), 46_tracks.js)
   mpPlaceName(k) the shown name of a v2.15 place (and of market, "Kibble Corner") while mpOn(), else null: placeName / townPlaceName / tPlace use it first */
function mpOn() { return !navigator.webdriver || !!prefs.mpTest; }
const GR_NO = ['shibuya', 'hachiko', 'yoyogi', 'asakusa', 'tokyotower', 'ueno', 'odaiba', 'station', 'shelter']; // Tokyo keeps the v2.10 floor in v2.15
function grOn(place) {
  const k = place === undefined ? (S && S.place) : place; if (!k || GR_NO.includes(k) || (PLACES[k] && PLACES[k].tokyo)) return false;
  if (!mpOn() || (navigator.webdriver && !prefs.grTest)) return false;
  const F = window.PawArt && PawArt.FLOOR; return !!(F && typeof F === 'object' && F[k]);
}
const MP_PLACES = {
  boutique: { n: 'Bow-Wow Boutique', bond: 1, out: true, shop: 'boutique' }, builder: { n: 'Barkitecture', bond: 1, out: true, shop: 'builder' },
  sprout: { n: "Pip's Sprout Cart", bond: 1, out: true, shop: 'sprout' }, training: { n: 'Training Ground', bond: 3, out: true },
  pool: { n: 'Splash Pool', bond: 2, out: true }, sunflower: { n: 'Sunflower Lanes', bond: 2, out: true, run: true },
  bamboo: { n: 'Bamboo Grove Trail', bond: 4, out: true, run: true }, cliffs: { n: 'Seaside Cliffs Run', bond: 7, out: true, run: true }
};
const MP_KEYS = Object.keys(MP_PLACES);
// adds or removes the new rows; call it again after changing prefs.mpTest at run time (a save standing in a new place goes home when it is off)
function mpPlaceSync() {
  const on = mpOn();
  MP_KEYS.forEach((k) => { if (on) { if (!PLACES[k]) PLACES[k] = Object.assign({ v215: true }, MP_PLACES[k]); } else delete PLACES[k]; });
  if (PLACES.market) { PLACES.market.n = on ? 'Kibble Corner' : 'Market Street'; if (on) PLACES.market.shop = 'kibble'; else delete PLACES.market.shop; }
  if (S && MP_KEYS.includes(S.place) && !PLACES[S.place]) S.place = 'yard';
  try { trSync(); } catch (e) { /* 46_tracks.js is not loaded yet at the first call (it runs again at its end) */ }
  return on;
}
mpPlaceSync();
function mpPlaceName(k) {
  if (k === 'fmarket' && PLACES[k] && typeof fmPlaceName === 'function') return fmPlaceName(); // v2.17.1: the Festive Market takes its market's name
  if (k === 'nicecity' && PLACES[k]) return tt('nc.place', 'Nice City Boardwalk'); // v2.34: the Nice City Boardwalk (61_nicecity.js)
  if (!mpOn() || !PLACES[k]) return null;
  switch (k) {
    case 'market': return tdata('shop_name.kibble', 'Kibble Corner'); // the storefronts share their shop's name (already in every language)
    case 'boutique': return tdata('shop_name.boutique', 'Bow-Wow Boutique');
    case 'builder': return tdata('shop_name.builder', 'Barkitecture');
    case 'sprout': return tdata('shop_name.sprout', "Pip's Sprout Cart");
    case 'training': return tt('map215.place_training', 'Training Ground');
    case 'pool': return tt('map215.place_pool', 'Splash Pool');
    case 'sunflower': return tt('map215.place_sunflower', 'Sunflower Lanes');
    case 'bamboo': return tt('map215.place_bamboo', 'Bamboo Grove Trail');
    case 'cliffs': return tt('map215.place_cliffs', 'Seaside Cliffs Run');
    default: return null;
  }
}
function hwShopOpen() { const j = jstISO(), w = HW_WIN[HW_ED]; return festOn('halloween') && j >= w[0] && j <= w[1]; } // a Dev panel override outside the dates never reopens the pop-up
function timePhase() { if (ENV.time !== 'auto') return ENV.time; const h = new Date().getHours(); return h >= 5 && h < 7 ? 'dawn' : h >= 7 && h < 17 ? 'day' : h >= 17 && h < 19 ? 'dusk' : 'night'; }
function weatherPeriodKey() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}-${Math.floor(d.getHours() / 8)}`; }
function weatherNow() {
  if (ENV.weather !== 'auto') return ENV.weather;
  const d = new Date(), per = Math.floor(d.getHours() / 8);
  const r = seeded((d.getFullYear() * 400 + (d.getMonth() + 1) * 32 + d.getDate()) * 7 + per * 131 + 17)();
  const winter = [11, 0, 1].includes(d.getMonth());
  return r < 0.45 ? 'sunny' : r < 0.70 ? 'cloudy' : r < 0.95 ? 'rain' : winter ? 'snow' : 'rain';
}
const weather = weatherNow;
const envNow = () => { const f = festNow(); return { time: timePhase(), weather: weatherNow(), season: seasonNow(), halloween: f.halloween, lights: f.lights, newyear: f.newyear, jp: jpOn() }; }; // v2.8: lights, newyear, jp
const isNight = () => timePhase() === 'night';
function isHot() { if (S && S.buff && typeof buffOn === 'function' && buffOn('cool')) return false; if (S && (S.outfit.head === 'Sun Hat' || S.outfit.head === 'Sailor Cap' || (S.coolUntil || -1) > S.gameMin)) return false; if (weatherNow() !== 'sunny' || timePhase() !== 'day') return false; if (seasonNow() === 'winter') return false; /* Winter Market review: never too hot on a sunny winter midday (snow on the ground) */ if (ENV.time !== 'auto') return true; const h = new Date().getHours(); return h >= 11 && h < 15; }
function clockText() {
  if (tlang() !== 'en') { const d = new Date(); if (ENV.time !== 'auto') d.setHours({ dawn: 6, day: 13, dusk: 18, night: 23 }[ENV.time], 0, 0, 0); return tdate(d, { hour: 'numeric', minute: '2-digit' }) + (ENV.time !== 'auto' ? '*' : ''); } // v2.14: 12 or 24 h per language (V214.md 8)
  if (ENV.time !== 'auto') return { dawn: '06:00', day: '13:00', dusk: '18:00', night: '23:00' }[ENV.time] + '*'; const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
const WEATHER_TXT = { sunny: 'Sunny', cloudy: 'Cloudy', rain: 'Rain', snow: 'Snow' };
const wxLabel = () => (weatherNow() === 'sunny' && isNight() ? tt('core.clear_night', 'Clear night') : tdata('weather_txt.' + weatherNow(), WEATHER_TXT[weatherNow()]));
function wxIconName() { const w = weatherNow(), t = timePhase(); if (w === 'rain' || w === 'snow' || w === 'cloudy') return 'w-' + w; return t === 'night' ? 'w-night' : t === 'dawn' ? 'w-dawn' : t === 'dusk' ? 'w-dusk' : 'w-sunny'; }
const RAINCOATS = ['Yellow Raincoat', 'Polka-dot Raincoat', 'Frog Raincoat', 'Bubble Raincoat'];
const hasRaincoat = () => RAINCOATS.includes(S.outfit.body);
const hasRainHat = () => S.outfit.head === 'Rain Hat' || S.outfit.head === 'Astronaut Helmet';
const WARM_WEAR = ['Pom-pom Beanie', 'Knit Winter Sweater', 'Cozy Hoodie', 'Knit Scarf', 'Astronaut Helmet', 'Leaf Beret', 'Autumn Scarf', 'Very Ugly Sweater', 'Snowflake Snood', 'Year of the Sheep Hood', 'Puffer Jacket', 'Polar Bear Hood']; // v2.4: three new warm things; v2.5: the leaf festival pair; v2.8: the winter three; Winter Market 2026 (owner): the Puffer Jacket and the Polar Bear Hood
const isWarm = () => SLOTS.some((k) => WARM_WEAR.includes(S.outfit[k])) || (typeof buffOn === 'function' && buffOn('warm')) || (S.warmUntil || -1) > S.gameMin; // v2.5: Warm Bone Broth
const houseInfo = (n) => HOUSES.find((h) => h.n === (n || S.house)) || HOUSES[0];
const owns = (cat, n) => S.inv[cat].includes(n);
const glowing = () => (S.gameMin < (S.glowUntil || -1)) || (S.stats.hunger > 80 && S.stats.happy > 80 && S.stats.energy > 80 && S.stats.clean > 80);
const dogOutfit = () => ({ head: S.outfit.head, eyes: S.outfit.eyes, neck: S.outfit.neck, body: S.outfit.body, feet: S.outfit.feet || null, charm: S.outfit.charm || null }); // v2.24: feet (the dog art reads outfit.feet) // v2.20: the charm too (the dog art draws only the Crayon Medal)
const wearing = (n) => SLOTS.some((k) => S.outfit[k] === n) || S.outfit.charm === n;
const tInfo = (n) => TREASURES.find((t) => t.n === n);
/* ---- v2.14 display text of the core tables (V214.md 4.3). The English names stay the data, the keys and the save values; only what is shown
   is looked up. tItem(n, field): any shop, treasure or bed item by its English name; field 'n' (the name, default) or the row's text
   field (FOOD note / tip, TFOOD note, TOYS note, CLOTHES perk, HOUSES note, BEDS note, TREASURES ab / txt). An unknown name comes back as it is. ---- */
let tItemIx = null;
function tItemRow(n) {
  if (!tItemIx) {
    tItemIx = new Map(); const add = (tab, rows) => rows.forEach((r) => { if (r && r.n && !tItemIx.has(r.n)) tItemIx.set(r.n, [tab, r]); });
    add('food', FOOD); add('tfood', TFOOD); add('toys', TOYS); add('clothes', CLOTHES); add('houses', HOUSES); add('treasures', TREASURES);
    if (typeof BEDS !== 'undefined' && Array.isArray(BEDS)) add('beds', BEDS);
  }
  return tItemIx.get(n) || null;
}
function tItem(n, field = 'n') {
  if (n == null) return '';
  const hit = tItemRow(n); if (!hit) return field === 'n' ? String(n) : '';
  const [tab, r] = hit, en = r[field]; if (en == null || en === '') return '';
  return tdata(tab + '.' + tid(r.n) + '.' + field, en); // treasures: TR(n, kind, slot, r, routes, ab, txt) rows are keyed by the parameter names
}
// a wearable's or charm's perk line: the clothes `perk`, or a treasure's "Ability: what it does"
function tPerk(n) { const hit = tItemRow(n); if (hit && hit[0] === 'treasures') return tt('core.treasure_perk', '{ability}: {text}', { ability: tItem(n, 'ab'), text: tItem(n, 'txt') }); return tItem(n, 'perk'); }
const tPlace = (k) => mpPlaceName(k) || (PLACES[k] ? townPlaceName(k) : String(k)); // QA 6 Nov 2026: townPlaceName (14_town_places.js) also has the eight places the places table lacks (town.place_*)
const tRoute = (k) => (ROUTES[k] ? tdata('routes.' + k + '.n', ROUTES[k].n) : String(k));
const tTrick = (n) => tdata('tricks.' + tid(n) + '.n', n);
const tSig = (key, field = 'n') => (SIG[key] ? tdata('sig.' + key + '.' + field, SIG[key][field]) : tdata('sig_fb.' + field, SIG_FB[field])); // the dog's signature trick name or line
const tRarity = (i) => tdata('rarity.' + i, RARITY[i]);
const tSlot = (k) => tdata('slot_name.' + k, SLOT_NAME[k] || k);
function hasTreasure(t) { if (t.kind === 'wearable') return owns('clothes', t.n); if (t.kind === 'toy') return owns('toys', t.n); if (t.kind === 'charm') return S.inv.charms.includes(t.n); if (t.kind === 'quest') return S.mapPieces.includes(t.piece); return false; }
const isUnique = (t) => t.kind !== 'food';
const PLACEHOLDER_RE = /<text[^>]*>\s*\?\s*<\/text>/;
// art call that returns '' when the module is missing the asset (or answers with its '?' placeholder)
function artReal(fn, ...a) { try { const f = PA()[fn]; if (typeof f !== 'function') return ''; const v = f.apply(PA(), a); return typeof v === 'string' && v.includes('<svg') && !PLACEHOLDER_RE.test(v) ? v : ''; } catch (e) { return ''; } }
function iconOr(n, fallbackDoodle) { return artReal('icon', n) || `<svg viewBox="-20 -20 40 40">${fallbackDoodle}</svg>`; }
const isFavFood = (n) => S.dog.favFood.includes(n);
const favAct = (a) => (FAV[S.dog.key] || {}).act === a;

/* ---------------- toasts, bubbles ---------------- */
// v2.3 phone: toasts start just under the location chip (top-left of the scene), never on it
function phChipClear() { if (!isPhone()) return 0; const st = $('#status'), w = $('#ddWish:not([hidden])'), hs = $('#hpStrip'); const a = st && !st.hidden && st.offsetParent === view ? st.offsetTop + st.offsetHeight + 4 - 8 : 0, b = w && w.offsetParent === view ? w.offsetTop + w.offsetHeight + 14 - 8 : 0, c = hs && hs.offsetParent === view ? hs.offsetTop + hs.offsetHeight + 8 - 8 : 0; return Math.max(a, b, c); } // v2.17: also under the wish chip (48_dogdays.js); v2.33 overlap review S5: and under a visit's Help out strip (60_helps.js)
// toast(text, kind, o): o.group + o.many(n) (phones): a toast of the same group still on screen is replaced by one note with a count ("3 new letters").
// Phones also re-place live toasts when a sheet opens, closes or changes height (toastPlace): above the sheet when there is room, else under its tabs
// or its title, never on them. Returns the toast element.
const TOAST_MS = 2900;
// Layout audit (5 Nov 2026): phones show one toast at a time. The others wait in #toasts, hidden (class tq), and each gets its full TOAST_MS when
// its turn comes; o.now (an Undo toast) shows at once and the one it pushes aside waits again. Wider screens show up to three at once, as before.
const toastLive = () => [...toasts.children].filter((e) => !e.classList.contains('tq'));
function toastRun(t) { t.classList.remove('tq'); clearTimeout(t._tt); t._tt = setTimeout(() => t.remove(), TOAST_MS); if (t._sfx) { const f = t._sfx; t._sfx = null; try { f(); } catch (e) { /* audio off */ } } } // v2.35: a sound held with its toast (the mail chime during a quiet-time run) plays as it shows
// v2.22 phone review: while a celebration card (.panel.celebrate: a Bond card, the Bond 2 party, a town level or star card) is open on a phone,
// toasts wait in the queue (and the live one steps back into it), so none lands on the card; they come in when it closes.
// v2.29: and on every device while a story scene plays (scPlaying, 57_scenes.js): toasts wait in the queue and come in after it (scEnd calls toastNext)
// v2.35: the game holds the same way for a story scene and for a quiet-time run (62_quiet.js qtHold): the clock, toasts, cards and letters wait
function gameHeld() { return (typeof scPlaying === 'function' && scPlaying()) || (typeof qtHold === 'function' && qtHold()); }
const toastScene = () => gameHeld();
const toastHard = () => toastScene() || (isPhone() && !modal.hidden && !!modal.querySelector('.panel.celebrate'));
// v2.30.1 first impressions (audit 17 Nov): on phones toasts also wait while any sheet is up or Gerald's guide card shows, so none lands on a
// sheet's title or on Gerald; they come in when it closes (closeModal / gdStop / a hidden card call toastNext). A screen's own "Nope" (o.scr) and
// an Undo (o.now) still show at once: they answer a tap on that sheet.
const toastSoft = () => isPhone() && (!modal.hidden || (typeof gdActive === 'function' && gdActive()));
const toastHold = () => toastHard() || toastSoft();
// a "Nope" toast belongs to the screen it came from (o.scr: 's:<sheet number>' or 'v:<mode>'); phones drop it when that screen closes (toastDrop)
let modalSeq = 0;
const toastScr = () => (modal.hidden ? 'v:' + cur.mode : 's:' + modalSeq);
function toastDrop(scr) { if (!toasts || !isPhone()) return; [...toasts.querySelectorAll('.toast[data-scr]')].forEach((e) => { if (e.dataset.scr === scr) { clearTimeout(e._tt); e.remove(); } }); }
function toastPark() { toastLive().forEach((e) => { clearTimeout(e._tt); e.classList.add('tq'); }); }
// QA 6 Nov 2026: a queued "arrived at" toast (o.arr: the place) is dropped once the dog is somewhere else (another place, the shelter, a game), and a
// mini-game clears the whole queue as it opens (toastClearQ, from go()), so old Bond-gift toasts never land on its header or its Done button
function toastStale() { if (!toasts) return; [...toasts.querySelectorAll('.toast.tq[data-arr]')].forEach((e) => { if (!S || e.dataset.arr !== S.place || !['yard', 'market'].includes(cur.mode)) e.remove(); }); }
function toastClearQ() { if (toasts) toasts.querySelectorAll('.toast.tq').forEach((e) => e.remove()); }
function toastNext() { toastStale(); const q = [...toasts.querySelectorAll('.toast.tq')]; if (!q.length) return; if (toastScene()) return; if (!isPhone()) q.slice(0, Math.max(0, 3 - toastLive().length)).forEach(toastRun); else if (toastHold()) return; else if (!toastLive().length) toastRun(q[0]); else return; toastPlace(); }
if (toasts) new MutationObserver(toastNext).observe(toasts, { childList: true }); // a toast that leaves (its time is up, an Undo tap, a screen that clears them) lets the next one in
function toast(text, kind = '', o = {}) {
  let n = 1;
  if (o.group && isPhone()) { const same = [...toasts.children].find((e) => e.dataset.group === o.group); if (same) { n = (+same.dataset.n || 1) + 1; same.remove(); if (o.many) text = o.many(n); } }
  const t = document.createElement('div'); t.className = 'toast ' + kind + (n > 1 ? ' tmerge' : ''); t.textContent = text; // tmerge: a count update bumps, it does not fade in again
  if (o.group) { t.dataset.group = o.group; t.dataset.n = n; }
  if (o.scr) t.dataset.scr = o.scr;
  if (o.arr) t.dataset.arr = o.arr;
  if (isPhone()) {
    const live = toastLive(), hold = toastHard() || (toastSoft() && !o.scr && !o.now);
    if (o.now && !hold) live.forEach((e) => { clearTimeout(e._tt); e.classList.add('tq'); });
    toasts.appendChild(t);
    if (hold || (live.length && !o.now)) t.classList.add('tq'); else toastRun(t);
    // at most three wait. Bug sweep 18 Nov: since v2.30.1 every sheet holds them, so a walk results card often ends with 6-8 waiting; the oldest plain
    // one goes first (as on wide screens), and a gold one (a reward: a wish, a story task, a step of the first day) or a screen's own answer (o.scr) only when all are
    const q = [...toasts.querySelectorAll('.toast.tq')]; while (q.length > 3) { const i = Math.max(0, q.findIndex((e) => !e.classList.contains('gold') && !e.dataset.scr)); q.splice(i, 1)[0].remove(); }
  } else {
    toasts.appendChild(t); if (toastScene()) t.classList.add('tq'); else toastRun(t);
    // up to three show at once; v2.29 code review: the ones held during a scene are not dropped by that cap. At most 8 wait (the oldest
    // plain one goes first, a gold one only when all are gold); after the scene they come in three at a time (toastNext)
    const live = toastLive(); while (live.length > 3) live.shift().remove();
    const q = [...toasts.querySelectorAll('.toast.tq')]; while (q.length > 8) { const i = Math.max(0, q.findIndex((e) => !e.classList.contains('gold'))); q.splice(i, 1)[0].remove(); }
  }
  toastPlace();
  return t;
}
function toastPlace() {
  const ph = isPhone(), modScr = stage.classList.contains('modhud') || (ph && cur.mode === 'toy'); // v2.4: in a toy game on a phone, toasts sit under the strip, not on its title bar
  toasts.style.top = modScr ? 'auto' : (hud.hidden ? 10 : view.offsetTop + 8 + phChipClear()) + 'px'; toasts.style.bottom = modScr ? '18px' : ''; toasts.style.flexDirection = modScr ? 'column-reverse' : '';
  if (!ph) { // layout audit: on wide screens the toasts start under the "Next" line that hangs below the HUD's Bond meter (47_firstweek.js), never on it
    ['#fwNext', '#lvNext'].forEach((q) => { const nx = $(q); if (!modScr && !hud.hidden && nx && nx.offsetParent && !nx.hidden) { const sr = stage.getBoundingClientRect(), k = sr.width / (stage.offsetWidth || sr.width) || 1, nb = (nx.getBoundingClientRect().bottom - sr.top) / k + 8; if (nb > parseFloat(toasts.style.top)) toasts.style.top = Math.round(nb) + 'px'; } }); // v2.22: and under the town level's Next tag (51_levels.js)
    return;
  }
  // test round B: on a phone, while a Fun Fair round runs, the toasts sit just under the header strip (and under the game's hint while it shows),
  // never on its title, score or Done button. Once the round is over they keep the top row, clear of the result card's title
  if (modal.hidden && cur.mode === 'fair' && !$('.ff-game.over')) { const ft = $('.ff-game .ff-top'), hn = $('#ffHint.on'); if (ft) { const sr = stage.getBoundingClientRect(); toasts.style.top = Math.round(Math.max(ft.getBoundingClientRect().bottom, hn ? hn.getBoundingClientRect().bottom : 0) - sr.top + 6) + 'px'; } }
  // layout audit: over a walk's how-to or pause card the toast sits on the HUD row, clear of the card's title
  if (modal.hidden && !modScr && !hud.hidden && $('#modHost:not([hidden]) .pw-ov:not([hidden])')) toasts.style.top = Math.max(6, (parseFloat(getComputedStyle(hud).paddingTop) || 4) + 2) + 'px';
  // v2.33 overlap review N1: while the walk runs, the toast starts under the walk's HUD box, never on its fast-forward and pause buttons
  else if (modal.hidden && !modScr) { const wh = $('#modHost:not([hidden]) .pw-hud'); if (wh && wh.offsetHeight) { const y = Math.round(wh.getBoundingClientRect().bottom - stage.getBoundingClientRect().top + 6); if (y > (parseFloat(toasts.style.top) || 0)) toasts.style.top = y + 'px'; } }
  // v2.7 phone review: in the shelter playroom the toasts sit low, just above the tray, so they never cover the "Doodle Doggo Shelter" sign or the Adopt me board
  const low = cur.mode === 'shelter' && modal.hidden && dock.firstElementChild;
  if (low) { let y = 0; for (let e = low; e && e !== stage; e = e.offsetParent) y += e.offsetTop; toasts.style.top = 'auto'; toasts.style.bottom = Math.max(8, stage.clientHeight - y + 8) + 'px'; }
  // layout audit: a toast that would sit across the look-left / look-right buttons (39_roam.css) narrows to the space between them; QA 6 Nov 2026: so does
  // one across the yard / place "Look right" button (#phPeek). (A function: the wish bubble step below measures the toast at the width it has where it goes)
  const narrow = () => {
    toasts.classList.remove('tnarrow');
    const tr = modal.hidden && toasts.offsetHeight ? toasts.getBoundingClientRect() : null;
    if (tr && [...view.querySelectorAll('.rm-look, #phPeek')].some((b) => { if (!b.offsetParent) return false; const r = b.getBoundingClientRect(); return r.top < tr.bottom + 4 && r.bottom > tr.top - 4; })) toasts.classList.add('tnarrow');
  };
  // v2.33 overlap review S5: on a friend visit the toast starts under the Help out strip (phChipClear); when their leader's wish bubble (#hpWish,
  // 60_helps.js) sits right there, it steps under the bubble too, above the visit buttons. The frame loop calls this again when the bubble moves (a camera
  // pan for a help, 60_helps.js hpFrame).
  // Fix 13 Dec 2026: the toast's height is read at each spot it may take, after the narrowing for that spot. A toast narrowed beside the look-left
  // arrow wraps to more lines (68 px in ja and th at 360 x 640) than the same toast under the bubble (43 px): measured with the last spot's width, one
  // call stepped it under the bubble, the next one put it back over the bubble, and whichever call came last stayed. Under the bubble the toast keeps
  // 24 px below its box (the tail and its little dot hang 21 px; the slide-in starts transparent). With no clear spot (a long line, their leader low
  // enough that the toast would reach the visit buttons) it no longer lies over the buttons: it stays under the strip and the bubble steps out of
  // sight while the toast shows, back when it goes (hpFrame keys on the toasts showing)
  const hw = modal.hidden && !modScr && $('#hpWish:not([hidden])', view), live = toastLive();
  if (hw && hw.offsetWidth && live.length) {
    const sr = stage.getBoundingClientRect(), wr = hw.getBoundingClientRect(), wt = wr.top - sr.top, wb = wr.bottom - sr.top + 14, y0 = parseFloat(toasts.style.top) || 0;
    const at = (y) => { toasts.style.top = y + 'px'; narrow(); return live.reduce((a, e) => a + e.offsetHeight, 0); }; // (the column itself also has a bottom, so its own height is not the toasts')
    const h0 = at(y0);
    if (y0 < wb && y0 + h0 + 4 > wt) {
      const y = Math.round(wb + 10), h = at(y), pb = [...view.querySelectorAll('#placeBtns > *')].filter((e) => e.offsetWidth).map((e) => e.getBoundingClientRect().top - sr.top);
      const bt = !bar.hidden && bar.offsetHeight ? bar.getBoundingClientRect().top - sr.top : stage.clientHeight;
      if (!(y + h <= (pb.length ? Math.min(...pb) : bt) - 6)) { at(y0); hw.hidden = true; }
    }
  }
  stage.classList.toggle('toast-map', cur.mode === 'map'); // the map's zoom and close buttons stay clear (20_phone_shell.css)
  if (!modal.hidden) toasts.style.setProperty('--toastTop', toastSheetTop() + 'px');
  narrow();
}
// stage y for the toast column while a sheet is open. Layout boxes (offsetTop), so the sheet's slide-in transform doesn't move the answer.
function toastSheetTop() {
  const pn = modal.querySelector('.panel'); if (!pn) return 6;
  let top = 0; for (let e = pn; e && e !== stage; e = e.offsetParent) top += e.offsetTop;
  const safe = Math.max(0, (parseFloat(getComputedStyle(hud).paddingTop) || 4) - 4), h = toasts.offsetHeight; // the HUD's top padding is 4 px + the safe area
  if (h && top - 8 - h >= safe + 6) return Math.round(top - 8 - h); // room above the sheet (over the dimmed HUD): the sheet stays fully clear
  const pr = pn.getBoundingClientRect(), lim = pr.top + Math.min(pr.height * 0.45, 260);
  // v2.30 fit: tabs scrolled out of their sheet body (the mailbox scrolls an opened letter into view) do not count, and a toast never starts above
  // the stage (it sat 14-34 px over the top of a 360 x 640 phone, on the mailbox title)
  const shown = (e, r) => { for (let a = e.parentElement; a && a !== pn.parentElement; a = a.parentElement) { if (getComputedStyle(a).overflowY === 'visible') continue; const ar = a.getBoundingClientRect(); if (r.bottom <= ar.top + 2 || r.top >= ar.bottom - 2) return false; } return true; };
  const tabs = [...pn.querySelectorAll('.tabs, .jtabs, .mbtabs, [role=tablist]')].find((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.top < lim && shown(e, r); });
  const anchor = tabs || pn.querySelector(':scope > h2');
  return Math.max(safe + 6, Math.round(top + (anchor ? anchor.getBoundingClientRect().bottom - pr.top : 0) + 6)); // under the tabs (or the title), never on them
}
let toastRO = null;
function toastWatchSheet(p) { // phones: live toasts follow the sheet as it slides in, grows or shrinks
  if (toastRO) toastRO.disconnect(); toastRO = null; if (!p || !isPhone()) return;
  if (typeof ResizeObserver === 'function') { toastRO = new ResizeObserver(() => { if (toasts.children.length) toastPlace(); }); toastRO.observe(p); }
  toastPlace(); setTimeout(() => { if (!modal.hidden) toastPlace(); }, 320);
}
let bubbleTimer = 0;
function worldToStage(svg, x, y) {
  try { const pt = svg.createSVGPoint(); pt.x = x; pt.y = y; const p = pt.matrixTransform(svg.getScreenCTM()); const r = stage.getBoundingClientRect(); return { x: p.x - r.left, y: p.y - r.top }; } catch (e) { return { x: 100, y: 100 }; }
}
function toWorld(svg, cx, cy) { const pt = svg.createSVGPoint(); pt.x = cx; pt.y = cy; return pt.matrixTransform(svg.getScreenCTM().inverse()); }
// v2.14.1 (owner: "the speech bubble of the dog will cover their face"): the bubble sits above the speaking dog's drawn head, its tail pointing at it.
// The bubble art keeps its tail in the bottom of the box, so the box's bottom edge (the tail tip) goes at the head's top; a taller box (CJK / Thai,
// 50_i18n.css) grows upward, never down over the dog. No room above: beside the head; never on the face while any spot is clear of it.
// sayDogRect(p): the drawn box (stage px) of the svg.pa-dog in the scene nearest the anchor p (the speaking dog's head point), or null
function sayDogRect(p) {
  const sg = stage.getBoundingClientRect(); let best = null, bd = 1e9;
  view.querySelectorAll('svg.pa-dog').forEach((s) => {
    const g = s.firstElementChild, q = g && g.getBoundingClientRect(); if (!q || q.width < 4 || q.height < 4) return;
    const r = { l: q.left - sg.left, t: q.top - sg.top, r: q.right - sg.left, b: q.bottom - sg.top };
    if (p.x < r.l - 40 || p.x > r.r + 40 || p.y < r.t - 160 || p.y > r.b) return;
    const d = Math.abs(p.y - r.t) + 2 * Math.max(0, r.l - p.x, p.x - r.r) + 0.2 * Math.abs(p.x - (r.l + r.r) / 2);
    if (d < bd) { bd = d; best = r; r.face = sayFace(s); }
  });
  return best;
}
// the way a drawn dog faces on screen: the art faces right unless mirrored (by its facing or by the scene), so the sign of a stroke's screen matrix says it
function sayFace(s) { const q = s && s.querySelector('.pa-d-f0 path, path'); try { return q && q.getScreenCTM().a < 0 ? 'l' : 'r'; } catch (e) { return null; } }
// the head's box (stage px): the top of the dog on the side it faces; with no drawn dog, the anchor is the head's top
function sayHeadRect(p, D) {
  if (!D) return { l: p.x - 30, r: p.x + 30, t: p.y - 2, b: p.y + 50 };
  const w = D.r - D.l, h = D.b - D.t, rt = D.face ? D.face === 'r' : p.x >= (D.l + D.r) / 2;
  return { l: rt ? D.l + w * 0.35 : D.l, r: rt ? D.r : D.r - w * 0.35, t: D.t, b: D.t + h * 0.55 };
}
let sayLast = null; // the last placement (anchor, dog box, head box, in stage px), for the tests (__paw.bubbleLast)
const SAY_TIP = 0.07; // the tail tip's x in the speech art (14 of 200), from the box's left edge; tail-r mirrors it
function sayPlace(p, o) {
  const sg = stage.getBoundingClientRect(), sw = stage.clientWidth, sh = stage.clientHeight, vtop = view.offsetTop;
  const D = o.dog || sayDogRect(p), H = sayHeadRect(p, D), hx = (H.l + H.r) / 2, ax = p.x >= H.l && p.x <= H.r ? p.x : hx; // ax: the anchor's x, or the head's when the anchor is off it
  sayLast = { p: { x: Math.round(p.x), y: Math.round(p.y) }, D, H }; if (window.__paw) window.__paw.bubbleLast = sayLast;
  const rel = (q) => ({ l: q.left - sg.left, t: q.top - sg.top, r: q.right - sg.left, b: q.bottom - sg.top });
  const soft = (o.avoid || []).slice(), hard = [], vis = (el) => el && !el.hidden && el.offsetParent !== null && el.getBoundingClientRect().height > 0; // hard: kept clear on every try (v2.14.1)
  if (isPhone()) { const st = $('#status'); if (vis(st)) { const r = rel(st.getBoundingClientRect()); hard.push({ l: r.l - 6, t: r.t, r: r.r + 6, b: r.b + 6 }); } // v2.3: never on the location chip
    const pk = $('#phPeek'); if (vis(pk)) { const r = rel(pk.getBoundingClientRect()); hard.push({ l: r.l - 8, t: r.t - 4, r: r.r + 8, b: r.b + 4 }); } // UI/UX H9: nor under the look-right button
    const pbs = [...view.querySelectorAll('#placeBtns > *')].filter(vis).map((e) => rel(e.getBoundingClientRect())); if (pbs.length) hard.push({ l: Math.min(...pbs.map((r) => r.l)) - 4, t: Math.min(...pbs.map((r) => r.t)) - 6, r: Math.max(...pbs.map((r) => r.r)) + 4, b: Math.max(...pbs.map((r) => r.b)) }); } // v2.30.1 (audit 17 Nov): nor on the Garden / Go inside / Yard games row (a tall Thai bubble went down over it)
  // v2.33 overlap review S6, every layout: nor on a visit's wish bubble (its tail too) or Help out strip (60_helps.js), the place chip, the wish chip,
  // the look chips or a sleepover guest's name tag (60b_sleep.js). Read once per line, never per frame. With no clear spot (keep is not pushed
  // out of in the last resort) the bubble goes under them (class sub) and leaves sooner (say)
  const hard0 = hard.slice(), keep = [];
  view.querySelectorAll('#hpWish, #hpStrip, #status, #ddWish, .rm-look').forEach((e) => { if (vis(e)) { const r = rel(e.getBoundingClientRect()); keep.push({ l: r.l - 4, t: r.t - 4, r: r.r + 4, b: r.b + (e.id === 'hpWish' ? 14 : 4) }); } });
  view.querySelectorAll('#hpTags .sl-tag').forEach((e) => { const q = e.getBoundingClientRect(); if (q.width > 0 && !e.closest('[visibility="hidden"]')) { const r = rel(q); keep.push({ l: r.l - 4, t: r.t - 4, r: r.r + 4, b: r.b + 4 }); } });
  hard.push(...keep);
  const tr = $('#dock .tray'); if (vis(tr) && getComputedStyle(dock).display !== 'none') soft.push(rel(tr.getBoundingClientRect()));
  const hit = (b, r) => b.l < r.r && b.l + b.w > r.l && b.t < r.b && b.t + b.h > r.t;
  const ok = (b, useSoft) => b && b.t >= vtop + 4 && b.t + b.h <= sh - 4 && !hit(b, H) && !(D && hit(b, { l: D.l + 6, t: D.t + 4, r: D.r - 6, b: D.b }) && b.cls !== 'h') && !hard.some((r) => hit(b, r)) && !(useSoft && soft.some((r) => hit(b, r)));
  // put the box at (l, t) with a max width, kept on screen (it re-wraps when it moves, so it is measured again at the width it has: v2.8 / v2.10)
  const put = (l, t, mw, tail) => {
    bubble.classList.toggle('tail-r', tail === 'r'); bubble.style.maxWidth = mw ? Math.round(mw) + 'px' : ''; bubble.style.left = Math.round(l) + 'px'; bubble.style.top = Math.round(t) + 'px';
    let w = bubble.offsetWidth; if (l + w > sw - 6) { bubble.style.maxWidth = w + 'px'; l = Math.max(6, sw - 6 - w); bubble.style.left = Math.round(l) + 'px'; w = bubble.offsetWidth; }
    return { l: Math.round(l), t: Math.round(t), w, h: bubble.offsetHeight, mw: bubble.style.maxWidth, tail };
  };
  const tipX = (b) => b.l + (b.tail === 'r' ? 1 - SAY_TIP : SAY_TIP) * b.w;
  const again = (b, t) => put(b.l, t, b.mw ? parseFloat(b.mw) : 0, b.tail); // the same box at another height
  // over the head: the bottom edge (the tail tip) at the head's top, or where it always was when that is higher (English stays where it was fine)
  const above = (mw) => {
    const bot = Math.min(p.y - 16, H.t - 4); let b = put(6, 0, mw); const w = b.w;
    b = put(clamp(ax - 40, 6, sw - w - 6), 0, mw); b = again(b, bot - b.h); b = again(b, bot - b.h); // (the second time at its re-wrapped height)
    if (Math.abs(tipX(b) - hx) > (H.r - H.l) / 2 + 24) { // the tail would point past the head (a wide box slid to an edge): the tail on the other side, if that points closer
      let r = put(clamp(hx - (1 - SAY_TIP) * w, 6, sw - w - 6), 0, mw, 'r'); r = again(r, bot - r.h); r = again(r, bot - r.h);
      b = Math.abs(tipX(r) - hx) < Math.abs(tipX(b) - hx) ? r : again(b, b.t); }
    return b;
  };
  // beside: the box's bottom corner by the head's middle, its tail pointing in at the head; side 'r' = right of x, 'l' = left of x
  const beside = (x, side, cls) => {
    const mw = side === 'r' ? sw - 6 - x : x - 6; if (mw < 170) return null;
    const tail = side === 'r' ? null : 'r', bot = H.t + (H.b - H.t) * 0.6; let b = put(side === 'r' ? x : 6, 0, Math.min(mw, 300), tail);
    b = put(side === 'r' ? x : x - b.w, 0, Math.min(mw, 300), tail); b = again(b, clamp(bot - b.h, vtop + 4, sh)); b.cls = cls; return b;
  };
  // over the head, slid (and re-wrapped narrower when it must) clear of a chip or button it touches, the tail on the side that points closer to the head
  const aboveClear = (mw) => {
    let b = above(mw); const bot = b.t + b.h;
    for (let i = 0; i < 2; i++) {
      const o2 = hard.concat(soft).find((r) => hit(b, r)); if (!o2) break;
      const right = (o2.l + o2.r) / 2 > b.l + b.w / 2, room = right ? o2.l - 2 - 6 : sw - 6 - (o2.r + 2); if (room < 140) break;
      const w = Math.min(b.w, room); b = put(right ? Math.max(6, o2.l - 2 - w) : o2.r + 2, 0, w < b.w ? w : (b.mw ? parseFloat(b.mw) : mw), b.tail);
      if (right && b.l + b.w > o2.l - 2) b = put(Math.max(6, o2.l - 2 - b.w), 0, b.w, b.tail); b = again(b, bot - b.h);
    }
    const tl = b.l + SAY_TIP * b.w, tr2 = b.l + (1 - SAY_TIP) * b.w, want = Math.abs(tr2 - hx) < Math.abs(tl - hx) ? 'r' : null; // (the tail side does not change the layout)
    if (want !== b.tail) { bubble.classList.toggle('tail-r', want === 'r'); b.tail = want; }
    return b;
  };
  const tries = [() => aboveClear(), () => aboveClear(sw - 12),
    () => D && beside(D.r + 10, 'r'), () => D && beside(D.l - 10, 'l')];
  for (const f of tries) { const b = f(); if (ok(b, true)) return b; }
  for (const f of tries.slice(0, 2)) { const b = f(); if (ok(b, false)) return b; } // over the board: better than over the face (never the chip: beside the head first)
  for (const f of [() => beside(H.r + 10, 'r', 'h'), () => beside(H.l - 10, 'l', 'h')]) { const b = f(); if (ok(b, true) || ok(b, false)) return b; } // beside the head, over the dog's back
  if (D) { bubble.classList.add('below'); const b = put(6, 0); const r = put(clamp(ax - 40, 6, sw - b.w - 6), D.b + 8); if (ok(r, true)) return r; bubble.classList.remove('below'); } // under the dog, its tail pointing up
  if (keep.length) for (const f of tries.slice(0, 2)) { const b0 = f(), k = b0 && keep.find((r) => hit(b0, r)); if (k) { const b = again(b0, k.t - b0.h - 2); if (ok(b, false)) return b; } } // S6: over the wish bubble or tag in its way
  let b = above(); b = again(b, Math.max(vtop + 4, b.t)); // nowhere clear: over the head as before, but under the chip it would sit on (v2.3)
  const hb = hard0.filter((r) => hit(b, r)).reduce((m, r) => Math.max(m, r.b), 0); if (hb) b = again(b, hb);
  b.sub = keep.some((r) => hit(b, r)); return b; // S6: the last resort: under the wish bubble, strip, chips and tags (z-order), and shorter (say)
}
function say(text, wx, wy, ms = 3600, o) { // o (v2.14.1): { dog: the speaking dog's drawn box in stage px (else found near the anchor), avoid: [stage boxes to keep clear when there is room] }
  const svg = $('svg.world', view); if (!svg) return;
  if (gameHeld()) return; // v2.29: no hint bubble over a story scene
  if (isPhone() && typeof phPeekOn !== 'undefined' && phPeekOn) return; // v2.3: the dog is off-screen while the player looks right, so its bubble would point at nothing
  bubble.classList.remove('below', 'tail-r'); clearTimeout(bubbleBelowT); bubble.style.maxWidth = ''; // (03_yard.js may narrow it beside the place buttons) // a new line starts from the normal tail (the pier flips it, 03_yard.js)
  bubble.textContent = text; bubble.hidden = false; bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
  const pl = sayPlace(worldToStage(svg, wx, wy), o || {}), sub = !!(pl && pl.sub); // v2.33 overlap review S6: no clear spot: under the wish bubble / tag, 1.6 s at most
  bubble.classList.toggle('sub', sub); if (sub) ms = Math.min(ms, 1600);
  if (isPhone()) {
    // UI/UX T5: in town places the dog's own lines go under the dog, so they never cover the shop signs above its head (townBubbleBelowDog, 03_yard.js); Mt. Fuji Lookout has no signs, its line stays over the head
    if (['yard', 'market'].includes(cur.mode) && S && !['yard', 'house', 'fujihill'].includes(S.place) && typeof dogHeadWorld === 'function') { const h = dogHeadWorld(); if (Math.abs(h.x - wx) < 40 && Math.abs(h.y - wy) < 40) townBubbleBelowDog(); }
  }
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => { bubble.hidden = true; }, ms);
}
function hideBubble() { bubble.hidden = true; clearTimeout(bubbleTimer); }
function nope(text) { SFX.nope(); toast(text, 'bad', { scr: toastScr() }); } // v2.22: tagged with its screen, so a phone drops it once that screen closes

/* ---------------- stats ---------------- */
function addStat(k, v) { S.stats[k] = clamp(S.stats[k] + v, 0, 100); markDirty(); }
// Every coin the game gives goes through addCoins. It returns the coins earned (what the texts show). A refunded Kind shop purchase whose coins
// were already spent leaves S.shop.coinDebt (52_kindshop.js): later coins settle it first, so the balance never goes below what was paid for.
// Each settled coin is said out loud: a text that shows the amount uses addCoinsD() (it returns { n, d }: d is how many of its own coins
// settled the refund) and adds ksSettleNote(d), or the walk result ksSettleHTML(); whatever no text took gets one kind toast a moment later.
let coinSettleSum = 0, coinSettleQ = 0, coinSettleT = 0; // all settled so far, settled and not said yet
// v2.25.2 "Shiny coins" (54_coinfly.js): coinFly() shows a gain as one coin flying to the counter; while it is on its way the top bar keeps the
// old number (hold: gains not landed yet, pend: their coins, disp: the number shown, roll: the roll-up running) and rolls up to S.coins when it lands
const CF = { hold: 0, pend: 0, disp: null, roll: 0, live: 0, q: [], last: 0, gs: [], layer: null, pt: 0, lastAdd: null };
function addCoins(base, opts = {}) {
  const n = Math.max(0, Math.round(base * (opts.raw ? 1 : BOOST.coins)) || 0);
  let d = 0;
  if (n > 0 && S && S.shop && S.shop.coinDebt > 0) { const owe = Math.max(0, Math.round(S.shop.coinDebt) || 0); d = Math.min(owe, n); S.shop.coinDebt = owe - d; }
  coinSettleSum += d; S.coins += n - d; CF.lastAdd = { n, a: n - d, t: performance.now() }; markDirty(); // lastAdd (v2.25.3): coinFly's default gain
  if (d > 0 && typeof ksSettleQueue === 'function') ksSettleQueue(d);
  const c = $('#coins'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); updateHUD(); return n;
}
// addCoins for a text that shows the amount: { n: coins earned, d: how many of these very coins settled a refund (for ksSettleNote(d)) }
function addCoinsD(base, opts) { const s0 = coinSettleSum, n = addCoins(base, opts); return { n, d: coinSettleSum - s0 }; }
let levelQueue = [];
function bondMult() { return BOOST.bond * (S.dog.key === 'mutt' ? 1.1 : 1) * (glowing() ? 1.2 : 1) * (S.gameMin < S.pupUntil ? 2 : 1); }
function addBond(base, opts = {}) {
  const n = Math.max(1, Math.round(base * (opts.raw ? 1 : bondMult()))), L0 = S.bond.level; S.bond.pts += n; markDirty(); if (typeof ddBondSeen === 'function' && !opts.noWish) ddBondSeen(n); // v2.17: a wish doubles the Bond its action gave (v2.35: opts.noWish, a gift with its own day cap that no wish doubles: quiet time)
  while (S.bond.level < 10 && S.bond.pts >= BOND_TH[S.bond.level]) { S.bond.level++; levelQueue.push({ l: S.bond.level, who: NAME(), id: S.dog.id }); SFX.fanfare(); if (S.bond.level === 2 && S.fw && S.fw.b2pending && !S.fw.b2[S.dog.id]) S.fw.b2pending[S.dog.id] = 1; if (typeof lvBond === 'function') lvBond(S.dog.id, S.bond.level); if (typeof hbBondUp === 'function') hbBondUp(S.dog.id, S.bond.level); } // v2.22: 20 town XP a Bond level, once per dog (off: only the level floor follows) // v2.16: the Bond 2 party survives a reload (b2pending) // v2.7: who levelled up (pack care gives a pack dog its Bond)
  if (typeof bjGain === 'function') bjGain(n, S.bond.level > L0); // v2.25.3 Happy meters: one crayon heart flies to the Bond meter (54_coinfly.js); a level-up keeps its own card
  updateHUD(); setTimeout(maybeLevelUp, 400); return n;
}
// Daily rhythm: the daily bonuses (care, Square goal, trick coins, beach dig, Pupcake, outfit, breakfast, dawn, first visits, walks) reset once a Japan day (00:00 JST), not every game day
function dailyCheck() {
  const d = jstISO(); if (!S.daily || S.daily.day !== d) { S.daily = { day: d, pupcake: false, feed: false, pet: false, play: false, outfit: false, walks: 0 }; markDirty(); return true; } return false;
}
// a finished walk: counts it for today and returns its number and coin share (1 for the first WALK_FULL walks of the Japan day, then 0.5)
function walkCount() { dailyCheck(); const n = (S.daily.walks || 0) + 1; S.daily.walks = n; markDirty(); return { n, share: n > WALK_FULL ? 0.5 : 1 }; }
// one walk's coins at that share: the treasure pouch part stays whole, the rest is halved (rounded up) on a tired walk
const walkShare = (coins, pouch, share) => { const t = Math.max(0, Math.min(coins, pouch || 0)); return share >= 1 ? coins : t + Math.ceil((coins - t) * share); };
// the short note on the walk summary: walk 5 says later walks pay half, walks 6 and on say this one did. Kind, never a stop
function walkTiredLine(w) {
  if (!w || w.n < WALK_FULL) return '';
  return `<p class="small walk-tired">${esc(w.n === WALK_FULL ? tt('walk.tired_next', '{name} is happily tired: that was walk {n} today. More walks today pay half coins, and treasures and Bond stay the same.', { name: NAME(), n: WALK_FULL })
    : tt('walk.tired_half', '{name} is happy and a bit sleepy. The first {n} walks of a day pay full coins and later ones pay half. Treasures and Bond stay the same.', { name: NAME(), n: WALK_FULL }))}</p>`;
}
function dailyCare(kind) {
  dailyCheck(); if (S.daily[kind]) return; S.daily[kind] = true;
  const { n, d } = addCoinsD(10), te = toast(tt('core.daily_care', '{kind, select, feed {Daily care bonus: +{n, plural, one {# coin} other {# coins}} for the first feed of the day.} pet {Daily care bonus: +{n, plural, one {# coin} other {# coins}} for the first pet of the day.} play {Daily care bonus: +{n, plural, one {# coin} other {# coins}} for the first play of the day.} outfit {Daily care bonus: +{n, plural, one {# coin} other {# coins}} for the first outfit of the day.} other {Daily care bonus: +{n, plural, one {# coin} other {# coins}} for the first {kind} of the day.}}', { kind, n }) + ksSettleNote(d), 'gold');
  coinFly(te, n, { gain: n - d }); // v2.25.3 Happy meters: one coin flies to the counter (54_coinfly.js)
}

/* ---------------- HUD ---------------- */
const METERS = [['hunger', 'Hunger'], ['happy', 'Happiness'], ['energy', 'Energy'], ['clean', 'Cleanliness']];
function buildHUD() {
  $('#meters').innerHTML = METERS.map(([k, en]) => { const label = esc(tdata('meters.' + k + '.1', en)); return `<div class="meter" data-k="${k}" title="${label}"><span class="ic">${ICON(k)}</span><span class="track" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="100"><span class="fill"></span></span><span class="num">0</span></div>`; }).join('');
  $('#bondIc').innerHTML = ICON('bond'); $('#coinIc').innerHTML = ICON('coin'); $('#gearBtn').innerHTML = ICON('settings');
  updateMute();
}
function updateHUD() {
  if (!S) return;
  for (const [k] of METERS) {
    const m = $(`.meter[data-k="${k}"]`); if (!m) continue; const v = Math.round(S.stats[k]);
    if (m.dataset.v === String(v)) continue; m.dataset.v = v; // v2.19.1: write only on change (each write restyled the stage)
    m.querySelector('.fill').style.width = v + '%'; m.style.setProperty('--v', v); m.querySelector('.num').textContent = v; m.querySelector('.track').setAttribute('aria-valuenow', v);
    m.classList.toggle('low', v < 25);
  }
  const L = S.bond.level, a = BOND_TH[L - 1], b = BOND_TH[L] || BOND_TH[9];
  const bpts = S.bond.pts - (typeof bjPend === 'function' ? bjPend() : 0); // v2.25.3: a heart on its way holds the bar back (54_coinfly.js fills it when it lands)
  const pr = L >= 10 ? 100 : clamp((bpts - a) / (b - a) * 100, 0, 100);
  const hudTxt = (el, v) => { if (el && el.textContent !== String(v)) el.textContent = v; };
  const bt = $('#bondTrack'), bk = L + '|' + pr + '|' + bpts;
  if (bt && bt.dataset.k !== bk) { bt.dataset.k = bk; hudTxt($('#bondLvl'), L); $('#bondFill').style.width = pr + '%'; bt.setAttribute('aria-valuenow', Math.round(pr));
    bt.title = L >= 10 ? tt('core.bond_max', 'Max Bond. Best friends.') : tt('core.bond_points', '{pts} / {max} Bond points', { pts: tnum(S.bond.pts), max: tnum(b) }); }
  if (!CF.hold && !CF.roll) hudTxt($('#coinNum'), tnum(S.coins)); // v2.25.2: a coin on its way holds the old number (54_coinfly.js rolls it up)
  if (S.dogs) setHudDog();
  const bc = $('#buffChip'); if (bc) { const k2 = S.buff ? S.buff.id + buffLabel() : ''; if (bc.dataset.k !== k2) { bc.dataset.k = k2; bc.hidden = !S.buff; if (S.buff) bc.innerHTML = `<span class="ic">${art('item', S.buff.dish || 'Carrot Crunchies')}</span>${esc(buffLabel())}`; bc.title = S.buff ? (BUFF_TXT[S.buff.id] || '') : ''; } }
  hudTxt($('#hudClock'), `${clockText()} · ${wxLabel()}`);
  // v2.30.1 (audit 17 Nov): on the map the chip has no place name (the map has its own title; "Home Yard" there read wrong and covered it)
  const st = $('#status'); if (st) { const onMap = cur.mode === 'map', k = S.place + wxIconName() + clockText() + wxLabel() + (S.gameMin < S.pupUntil) + onMap + (cur.mode === 'fryard'); if (st.dataset.k !== k) { st.dataset.k = k; st.innerHTML = `${onMap ? '' : `<span class="pin"><svg viewBox="-10 -12 20 24"><path d="M0 11 C-3 4 -8 0 -8 -4 a8 8 0 0 1 16 0 c0 4 -5 8 -8 15z" fill="#F28FA5" stroke="#5B3D32" stroke-width="1.8"/><circle cy="-4" r="3" fill="#FFFBF3" stroke="#5B3D32" stroke-width="1.4"/></svg></span><b class="pname">${esc(tPlace(PLACES[S.place] ? S.place : 'yard'))}</b> · `}<span class="wxic">${iconOr(wxIconName(), WX_DOODLE[wxIconName()] || '')}</span>${esc(clockText())}<span class="wxl"> · ${esc(wxLabel())}</span>${cur.mode === 'fryard' ? '' : '<span class="sday"> · ' + esc(tt('core.status_day', 'Day {day}', { day: day() })) + '</span>'}${S.gameMin < S.pupUntil ? ' · ' + esc(tt('core.pupcake_power', 'Pupcake power')) : ''}`; st.classList.remove('tight', 'wrapn'); if (isPhone() && st.scrollWidth > st.clientWidth + 1) { st.classList.add('tight'); const pn = st.querySelector('.pname'); const tk = cur.mode !== 'japan' && typeof TK_PLACES !== 'undefined' && !!TK_PLACES[S.place], lg = tk || (cur.mode !== 'japan' && cur.mode !== 'fryard'), sd = st.querySelector('.sday'); if (tk && pn && st.scrollWidth > st.clientWidth + 1) pn.textContent = tkPinLabel(S.place); if (lg && sd && st.scrollWidth > st.clientWidth + 1) sd.hidden = true; if (lg && pn && st.scrollWidth > st.clientWidth + 1) { st.classList.add('wrapn'); const sep = pn && pn.nextSibling; if (sep && sep.nodeType === 3) sep.replaceWith(document.createElement('br')); if (sd) { sd.hidden = false; if (st.scrollWidth > st.clientWidth + 1) sd.hidden = true; } } } } } // v2.30.1: phones keep the chip on one line (the weather word goes; its icon stays); v2.33 fit: no "Day N" in a friend's yard (my day count is not theirs, 50_friends.js frChip); overlap leftovers: a Tokyo place whose long name still does not fit takes its short Japan map pin name (tkPinLabel, 39_tokyo.js), then drops "Day N" (as a friend's yard does), then the name takes the first line and the time the second (.wrapn, 19_phone_v15b.css) and "Day N" comes back when it fits; v2.34 phone review N1: any other place name too long for the line (the Nice City Boardwalk in de, th, ja, yue at 360) does the same without the short name (lg): no "Day N", then two lines, so the time is never cut
}
// overlap leftovers: the chip's one-line fit is measured when it is written; a font that arrives later (CJK, Thai) or a resize makes it wider or narrower, so it is written and measured again then
let stRefitT = 0;
function statusRefit() { clearTimeout(stRefitT); stRefitT = setTimeout(() => { const st = $('#status'); if (!st || !S || !st.dataset.k) return; delete st.dataset.k; try { updateHUD(); } catch (e) { /* before the HUD exists */ } }, 120); }
try { if (document.fonts) { document.fonts.addEventListener('loadingdone', statusRefit); document.fonts.ready.then(statusRefit); } } catch (e) { /* no font loading API */ }
window.addEventListener('resize', statusRefit);
function updateMute() { const m = !!prefs.mute; const b = $('#muteBtn'); b.innerHTML = ICON(m ? 'sound-off' : 'sound-on'); b.setAttribute('aria-label', m ? tt('shell.mute_off', 'Sound off. Tap to unmute.') : tt('shell.mute_on', 'Sound on. Tap to mute.')); }

/* ---------------- action bar ---------------- */
const ACTS = [['feed', 'Feed', 'feed'], ['play', 'Play', 'play'], ['care', 'Care', 'bath'], ['walk', 'Walk', 'walk'], ['wardrobe', 'Wardrobe', 'wardrobe'], ['journal', 'Journal', 'journal'], ['map', 'Map', 'map']];
function buildBar() {
  barLabels();
  bar.addEventListener('click', (e) => { const b = e.target.closest('.act'); if (b) doAct(b.dataset.act); });
}
// the buttons themselves (v2.14: drawn again in the new language when the title screen switches it; the click listener stays the one above)
function barLabels() { if (isPhone() && typeof fwPhoneBar === 'function') { bar.innerHTML = fwPhoneBar(); bar.classList.add('optc'); fwDockApply(); return; } bar.classList.remove('optc'); bar.innerHTML = ACTS.map(([a, label, ic], i) => `<button class="act" data-act="${a}" aria-keyshortcuts="${i + 1}"><span class="ic">${a === 'journal' ? iconOr('journal', doodle('paw', 0, 2, 1.1)) : ICON(ic)}</span><span>${esc(tdata('acts.' + a + '.1', label))}</span></button>`).join(''); if (typeof fwDockApply === 'function') fwDockApply(); } // v2.16: the lighter phone dock
function doAct(a) {
  if (a === 'caremenu' || a === 'more') { SFX.click(); fwBarPop(fwBarOpen() === a ? null : a); return; } // v2.16 phone bar (47_firstweek.js): Care and More open a small tray above the bar
  if (typeof fwBarPop === 'function') fwBarPop(null);
  if (a === 'stickers') { SFX.click(); if (!modal.hidden) closeModal(); if (typeof ddBookOpen === 'function') ddBookOpen(); return; } // v2.17: the sticker book in the phone More tray (48_dogdays.js)
  if (a === 'friends') { SFX.click(); if (!modal.hidden) closeModal(); if (typeof frOpen === 'function') frOpen(); return; } // v2.19: Friends in the phone More tray (50_friends.js)
  if (typeof fwTileAct === 'function' && fwTileAct(a)) return; // v2.31: the phone More tray's tiles (Photo, Share, Story, Calendar, News, Missions, Kind shop; 47_firstweek.js)
  if (cur.mode === 'fryard' && typeof frBarAct === 'function' && frBarAct(a)) return; // v2.19: on a visit Map goes home and the care buttons wait (50_friends.js)
  SFX.click(); hideBubble(); closeTraining();
  const pop = !modal.hidden || popOpen();
  if (pop && popAct === a) { if (!modal.hidden) closeModal(); else closeTray(); return; }
  if (!modal.hidden) closeModal();
  if (['feed', 'play', 'care', 'wardrobe', 'journal'].includes(a)) popAct = a;
  if (a === 'map') return tkMapAct(); // v2.11: in a Tokyo place the Map button opens the Japan map (39_tokyo.js)
  if (a === 'walk') return go('routes');
  if (a === 'wardrobe') return openWardrobe();
  if (a === 'journal') return openJournal();
  if (cur.mode !== 'yard') go('yard');
  if (a === 'feed') openFeedTray();
  if (a === 'play') openPlayTray();
  if (a === 'care') openCareTray();
}

/* ---------------- modal ---------------- */
let modalClose = null;
function openModal(title, bodyHTML, opts = {}) {
  if (cur.mode === 'yard' && popOpen()) S.sleeping ? sleepTray() : dockIdle();
  if (modal.hidden) a11yOpener = a11yFrom(); // test round d: the button that opened the sheet gets the focus back when it closes (keyboard only)
  if (!modal.hidden) toastDrop('s:' + modalSeq); modalSeq++; // v2.22: a sheet that is replaced takes its "Nope" toasts with it
  modal.innerHTML = `<div class="panel pop ${opts.cls || ''}" role="dialog" aria-modal="true" aria-label="${esc(title.replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|#39);/g, (m, k) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }[k])))}"><h2>${title}</h2>${opts.noX ? '' : `<button class="xbtn x" aria-label="${esc(tt('core.close', 'Close'))}">x</button>`}<div class="panel-body">${bodyHTML}</div>${opts.foot ? `<div class="foot">${opts.foot}</div>` : ''}</div>`;
  modal.hidden = false; modalClose = opts.onClose || null;
  const p = $('.panel', modal); p.insertAdjacentHTML('afterbegin', '<div class="sheet-grab" aria-hidden="true"></div>'); sheetSwipe(p, () => closeModal()); const x = $('.x', p); if (x) x.onclick = () => { SFX.click(); closeModal(); };
  setTimeout(() => { const f = p.querySelector('[autofocus]') || p.querySelector('.foot .btn') || x; if (f) f.focus({ preventScroll: true }); }, 30);
  if (isPhone()) { if (toastHold()) toastPark(); toastWatchSheet(p); } // toasts that came first (a walk's bonus) move off the new sheet; a celebration card sends them back to wait
  return p;
}
function closeModal() {
  if (modal.hidden) return; modal.hidden = true; modal.innerHTML = ''; if (isPhone()) { toastDrop('s:' + modalSeq); toastWatchSheet(null); toastNext(); toastPlace(); } audioPlace(); const back = a11yOpener; a11yOpener = null; a11yBack(back); const cb = modalClose; modalClose = null; if (cb) cb(); setTimeout(maybeLevelUp, 250);
}
modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
/* Keyboard a11y (test round d, Nov 2026): a sheet is aria-modal, so Tab and Shift+Tab wrap inside it (the story scene and a buy box on top of a sheet
   too) instead of walking on to the HUD behind it; a sheet closed from the keyboard puts the focus back on the button that opened it (a tile in a
   phone tray that has closed hands it to the tray's own bar button). A mouse or a touch changes nothing: the focus is only moved after keys. */
let a11yOpener = null, a11yKeys = false;
window.addEventListener('keydown', (e) => { if (['Tab', 'Enter', ' ', 'Escape'].includes(e.key)) a11yKeys = true; }, true);
window.addEventListener('pointerdown', () => { a11yKeys = false; }, true);
let a11yLast = null; document.addEventListener('focusin', (e) => { if (!modal.contains(e.target)) a11yLast = e.target; }, true); // a phone tray tile hides as its sheet opens: its focus is gone by then
function a11yHid(x) { try { return x.nodeType === 1 && !a11yShown(x); } catch (e) { return false; } } // Fable review: only a tray tile that has just hidden, never a stale HUD button (Space would open it)
function a11yFrom() { let a = document.activeElement; if (!a || a === document.body || a === document.documentElement) a = a11yLast && a11yLast.isConnected && a11yHid(a11yLast) ? a11yLast : null; /* Fable review: only a tray tile that has just hidden, never a stale HUD button (Space would open it) */ return a && !modal.contains(a) && !(a.closest && a.closest('#scLayer')) ? a : null; }
const A11Y_FOC = 'button:not([disabled]),a[href],input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';
function a11yShown(e) { return !!e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden],[inert]'); } // a declaration (hoisted): a11yFrom may run before this line on boot
function a11yBack(el) {
  if (!el || !a11yKeys || !el.isConnected) return;
  if (!a11yShown(el)) { const pop = el.closest('.barpop'); el = pop ? document.querySelector(`#bar .act[data-act="${pop.dataset.pop}"]`) : null; if (!el || !a11yShown(el)) return; }
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return; // never pop a phone keyboard up
  try { el.focus({ preventScroll: true }); } catch (e) { /* gone */ }
}
// a scroll box with nothing focusable inside takes the Tab itself in Chromium (so the arrow keys can scroll it): keep it in the loop
function a11yScroller(x) { if (x.scrollHeight <= x.clientHeight + 1 && x.scrollWidth <= x.clientWidth + 1) return false; const o = getComputedStyle(x); return /auto|scroll/.test(o.overflowY + o.overflowX) && !x.querySelector(A11Y_FOC); }
function a11yTop() {
  const sc = document.getElementById('scLayer'); if (sc && !sc.hidden) return sc;
  if (modal.hidden) { const q = document.getElementById('qtLayer'); return q && q.isConnected ? q : null; } // v2.35: Tab stays on the quiet-time screen (62_quiet.js)
  const L = [...modal.querySelectorAll('[aria-modal="true"]')].filter(a11yShown); return L[L.length - 1] || $('.panel', modal);
}
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey) return;
  const root = a11yTop(); if (!root) return;
  const a = document.activeElement, f = [...root.querySelectorAll(A11Y_FOC + ',div,section,ul,ol')].filter((x) => (x.matches(A11Y_FOC) || a11yScroller(x)) && a11yShown(x));
  f.forEach((x) => { if (!x.matches(A11Y_FOC) && !x.hasAttribute('tabindex')) x.tabIndex = 0; }); // Fable review: Safari and older Chromium do not focus a scroll box by themselves
  const side = root.id === 'scLayer' ? [] : [...document.querySelectorAll('#gdLayer .gd-card button, #toasts button')].filter(a11yShown), si = side.indexOf(a); // Gerald's card and an Undo toast next to the sheet stay in the loop
  if (si >= 0) { const n = si + (e.shiftKey ? -1 : 1), to = side[n] || (e.shiftKey ? f[f.length - 1] : f[0]); if (to) { e.preventDefault(); to.focus(); } return; }
  if (!f.length) { e.preventDefault(); if (root.tabIndex >= -1 && root !== a) try { root.focus({ preventScroll: true }); } catch (x) { /* not focusable */ } return; }
  const inRoot = !!a && root.contains(a);
  const fwd = inRoot && f.some((x) => x !== a && a.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING), bwd = inRoot && f.some((x) => x !== a && a.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_PRECEDING);
  if (e.shiftKey ? bwd : fwd) return; // the browser moves on inside the sheet
  e.preventDefault(); ((inRoot && side.length) ? (e.shiftKey ? side[side.length - 1] : side[0]) : e.shiftKey ? f[f.length - 1] : f[0]).focus();
}, true);
function confirmIn(panel, html, yes = tt('core.yes', 'Yes'), no = tt('core.no', 'No')) {
  return new Promise((res) => {
    const old = panel.querySelector('.confirm'); if (old) old.remove();
    const c = document.createElement('div'); c.className = 'confirm';
    c.innerHTML = `<p>${html}</p><button class="btn no">${no}</button><button class="btn yes">${yes}</button>`;
    panel.appendChild(c); c.querySelector('.yes').focus({ preventScroll: true });
    c.querySelector('.yes').onclick = () => { c.remove(); res(true); };
    c.querySelector('.no').onclick = () => { SFX.click(); c.remove(); res(false); };
  });
}
function ask(title, html, yes, no) {
  return new Promise((res) => {
    const p = openModal(title, `<p>${html}</p>`, { foot: `<button class="btn no" id="askNo">${no}</button><button class="btn yes" id="askYes">${yes}</button>`, onClose: () => res(false) });
    $('#askYes', p).onclick = () => { modalClose = null; closeModal(); res(true); };
    $('#askNo', p).onclick = () => { modalClose = null; closeModal(); res(false); };
  });
}

/* ---------------- level-up ---------------- */
function unlocksFor(L) {
  const u = [], lv = typeof lvOn === 'function' && lvOn(); // v2.22: with town levels the walks, shop rows, houses and Fun Fair games come with the town level card (51_levels.js), the Bond card keeps the Bond list
  if (!lv) for (const k in ROUTES) if (ROUTES[k].bond === L && L > 1) u.push(tt('core.unlock_route', '{dig, select, yes {Walk route: {route} (with digging)} other {Walk route: {route}}}', { dig: ROUTES[k].dig ? 'yes' : 'no', route: tRoute(k) }));
  TRICKS.forEach((t) => { if (t.bond === L) u.push(t.n === 'Signature' ? tt('core.unlock_signature', 'Signature trick: {trick}', { trick: tSig(S.dog.key) }) : tt('core.unlock_trick', 'Trick: {trick}', { trick: tTrick(t.n) })); });
  if (!lv) TOYS.concat(CLOTHES).forEach((t) => { if (t.bond === L && L > 1 && !t.ed && !t.fm && !t.nc) u.push(tt('core.unlock_shop', 'Shop: {item}', { item: tItem(t.n) })); });
  if (!lv) HOUSES.forEach((h) => { if (h.bond === L && L > 1 && !h.fm && !h.nc) u.push(tt('core.unlock_house', 'House: {house}', { house: tItem(h.n) })); });
  if (lv && typeof hbUnlocks === 'function') u.push(...hbUnlocks(L)); // part D: "New habit: {cat}" (51b_habits.js)
  if (L === 10) u.push(tt('core.unlock_badge', 'Best Friends badge (it is invisible, but it is there)'));
  if (typeof ddUnlocks === 'function') u.push(...ddUnlocks(L)); // v2.17: the Bond track gifts (48_dogdays.js)
  if (typeof ffUnlocks === 'function') u.push(...ffUnlocks(L)); // v2.18: the Fun Fair games (49_funfair.js)
  return u;
}
function maybeLevelUp() {
  if (!levelQueue.length || !modal.hidden || !['yard', 'market', 'map', 'shelter'].includes(cur.mode)) return;
  if (gameHeld()) return; // test round c: the Bond card waits for a story scene too (scEnd calls this again), like the town level card
  const who = levelQueue[0].who, wid = levelQueue[0].id, levels = levelQueue.filter((q) => q.who === who).map((q) => q.l), L = Math.max(...levels); levelQueue = levelQueue.filter((q) => q.who !== who); audioCue('levelup');
  const party = levels.includes(2) && typeof fwParty === 'function' ? fwParty(wid) : null; // v2.16: the Bond 2 party (47_firstweek.js): confetti, a gift, then the dog does Paw
  const all = []; levels.sort((a, b) => a - b).forEach((l) => all.push(...unlocksFor(l)));
  const lines = [tt('core.lu_units_html', '<b>{name}</b> now loves you {l} units. Units are made up.', { name: who, l: L }), tt('core.lu_spin_html', '<b>{name}</b> did a little spin about it.', { name: who }), tt('core.lu_raise_html', '<b>{name}</b> would like a raise. In treats.', { name: who }), tt('core.lu_dirt_html', '<b>{name}</b> is writing your name in the dirt. Badly.', { name: who })];
  openModal(`<span class="hl">${esc(tt('core.lu_title', 'Bond level {l}!', { l: L }))}</span>`, `<svg class="lu-doodle" viewBox="0 0 600 44" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${doodle('spark', 40, 22, 0.9)}${doodle('heart', 90, 22, 0.8)}${doodle('spark', 140, 20, 0.6)}${doodle('paw', 300, 24, 0.7)}${doodle('spark', 460, 22, 0.6)}${doodle('heart', 510, 20, 0.8, 10)}${doodle('spark', 560, 22, 0.9)}</svg><p>${PICK(lines)}</p><p>${levels.length > 1 ? esc(tt('core.lu_many', "{n, plural, one {(That's # level at once. Show-off.)} other {(That's # levels at once. Show-off.)}}", { n: levels.length })) + '</p><p>' : ''}${esc(tt('core.lu_unlocked', 'Unlocked:'))}</p><ul class="unlocks">${party ? party.html : ''}${all.map((u) => `<li>${esc(u)}</li>`).join('') || `<li>${esc(tt('core.lu_nothing', 'Pure friendship. No refunds.'))}</li>`}</ul>${typeof hbCardBox === 'function' ? hbCardBox(wid, levels) : ''}`, { cls: 'celebrate' + (party ? ' fw-party' : ''), foot: `<button class="btn yes big" id="luOk">${esc(tt('core.lu_yay', 'Yay!'))}</button>`, onClose: party ? party.after : null });
  if (party) party.open($('#modal .panel'));
  $('#luOk').onclick = () => { SFX.boop(700); closeModal(); if (levelQueue.length) setTimeout(maybeLevelUp, 400); else if (typeof lvMaybeShow === 'function') setTimeout(lvMaybeShow, 400); }; // another dog levelled up too. v2.22: then the town level card (51_levels.js)
}

/* ---------------- modes ---------------- */
const cur = { mode: null, cleanup: [] };
function onCleanup(fn) { cur.cleanup.push(fn); }
function setChrome(hudOn, barOn) { hud.hidden = !hudOn; bar.hidden = !barOn; stage.classList.toggle('nobar', !barOn); if (hudOn) setHudDog(); requestAnimationFrame(() => stage.style.setProperty('--hudH', (hud.hidden ? 0 : hud.offsetHeight) + 'px')); }
let hudDogKey = '';
function setHudDog() { if (!S) return; const k = chipsKey(); if (k === hudDogKey) return; hudDogKey = k; renderDogChips(); const ht = $('#hudTitle'); ht.textContent = S.title ? (typeof jrTitleName === 'function' ? jrTitleName(S.title) : S.title) : ''; ht.hidden = !S.title; requestAnimationFrame(hudTitleFit); $('#hudHead').innerHTML = headSVG(D()); $('#hudName').innerHTML = esc(S.dog.name) + ' ' + sexSym(S.dog.sex); if (typeof fwHudTag === 'function') fwHudTag(); }
// v2.31 review (phone_v222_levels): on phones a long title ("Friendly Neighbour" with 5 dogs and a 5-digit purse at 360 px) shrinks to fit the
// room left of the level star (down to 13 px, a hair tighter), and only then ends in an ellipsis; the star keeps its 44 px box. Re-fit on resize.
function hudTitleFit() {
  const ht = $('#hudTitle'); if (!ht) return;
  ht.style.fontSize = ''; ht.style.letterSpacing = ''; ht.style.paddingRight = '';
  if (ht.hidden || !isPhone() || !ht.clientWidth || ht.scrollWidth <= ht.clientWidth + 1) return;
  const f0 = parseFloat(getComputedStyle(ht).fontSize) || 17, pad = 4, f = Math.max(13, Math.floor(f0 * (ht.clientWidth - pad) / (ht.scrollWidth - pad) * 4) / 4);
  ht.style.fontSize = f + 'px';
  if (ht.scrollWidth > ht.clientWidth + 1) { ht.style.letterSpacing = '-0.02em'; ht.style.paddingRight = '2px'; }
}
if (typeof ResizeObserver === 'function' && $('#hudTitle')) { let hfT = 0; new ResizeObserver(() => { cancelAnimationFrame(hfT); hfT = requestAnimationFrame(hudTitleFit); }).observe($('#hudTitle')); }
function go(mode, arg) {
  if (!restReady() && mode !== 'title') { restWait(() => go(mode, arg)); return; } // v2.31.14: never a game screen before the rest file (restGate holds the taps; this is the second lock)
  const prevMode = cur.mode; idleStop(); IDLE.act = null; IDLE.steps = []; IDLE.nextAt = performance.now() + 3000 * IDLE.speed;
  if (mode === 'yard' && ['walk', 'fetch', 'toy'].includes(prevMode)) { lastActiveAt = performance.now(); if (prevMode === 'walk') setTimeout(() => greetBark(), 900); }
  closeTraining(); clearCurl(); clearPotty();
  cur.cleanup.splice(0).forEach((f) => { try { f(); } catch (e) { console.warn(e); } });
  hideBubble(); dock.innerHTML = ''; titleEl.hidden = true; view.className = '';
  if (mode !== 'title' && mode !== 'adopt') { if (modal.hidden === false && !arg?.keepModal) closeModal(); }
  if (mode !== prevMode) toastDrop('v:' + prevMode); // v2.22: a "Nope" from the screen being left does not follow onto the next one (phones)
  cur.mode = mode; cur.arg = typeof arg === 'string' ? arg : null;
  if (mode === 'fair' || mode === 'toy') toastClearQ(); else if (mode !== prevMode) toastStale(); // QA 6 Nov 2026: no stale queued toasts on a mini-game or a new place
  if (mode === 'walk' && S && S.dogs && S.dogs.length > 1) greetFor = S.activeId;
  stage.classList.toggle('flowdock', ['walk', 'fetch', 'bath', 'adopt'].includes(mode)); stage.classList.toggle('adoptmode', mode === 'adopt');
  stage.classList.toggle('slimhud', mode === 'walk' || mode === 'routes' || mode === 'garden' || mode === 'kitchen' || mode === 'map');
  stage.classList.toggle('modhud', mode === 'garden' || mode === 'kitchen');
  ({ garden: enterGarden, kitchen: enterKitchen, title: enterTitle, adopt: enterAdopt, yard: enterYard, market: enterMarketPlace, routes: enterRoutes, map: enterMap, japan: enterJapan, shelter: enterShelter, walk: enterWalk, fetch: enterFetch, bath: enterBath, toy: enterToy, fair: enterFair, fryard: enterFrYard })[mode](arg); // v2.18: the Fun Fair games (49_funfair.js). v2.19: a friend's yard, read-only (50_friends.js)
  refreshActs();
  updateHUD(); updateWxOverlay(); audioPlace(); setTimeout(maybeLevelUp, 300); markDirty();
  if (mode !== prevMode && toasts && toasts.children.length) toastPlace(); // test round B: a toast still up from the kitchen or garden (bottom: 18px) no longer lands on the phone bar of the next screen
}


/* ---------- lane event bus (PIPELINE.md): lanes react to each other without editing each other's files ---------- */
const BUS = Object.create(null);
function on(evt, fn) { (BUS[evt] = BUS[evt] || []).push(fn); }
function emit(evt, data) { const l = BUS[evt]; if (!l) return; for (const fn of l.slice()) { try { fn(data); } catch (e) { console.warn('bus ' + evt, e); } } }
/* v2.4: player actions, for the daily missions and the guide (V24.md section 1). Listeners: on('act', ({ kind, ... }) => ...) or on('act:feed', ...). */
function trackAct(kind, data) { const d = data || {}; emit('act', Object.assign({ kind }, d)); emit('act:' + kind, d); }
