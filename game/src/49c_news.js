/* ======================= v2.18.2 "What's new in town": 49c_news.js (tag nw) =======================
   After an update with news, every player sees one crayon sheet once, the first time the yard is calm on that version.
   Data: NEWS below, newest first. Each entry: { id (the version), date (ISO), title(), items: [{ ic(), tx() }] (3 to 5), pic? }.
   pic: 'dog' (the player's own dog's crayon head) or { item: 'Shop item name' }. Every text goes through tt() (key nw.<id>.*): add the
   English here, run `node tools/i18n_extract.js --en`, translate the new keys in one batch, `node tools/i18n_pack.js`.
   Save field S.newsSeen: the last id seen ('' on an old save, so it sees the newest entry once; a new save gets the newest id at adoption).
   When: on a calm yard (no popup, no first-day guide, no level-up or Bond 2 party, and the calendar's daily page goes first), after 3 s of calm.
   Again: Settings "What's new" and the phone "..." menu. Under the test harness it needs prefs.nwTest (the older suites never see it).
   Test hook: window.__paw.nw. How to add an entry each release: V218.md section "What's new". */
function nwOn() { return !navigator.webdriver || !!prefs.nwTest; }
const NW = { calm: 0, exposed: false, d233: null, no2332: false }; // d233: a test date for NEWS_V233 (the test hook), null = HP_FROM; no2332: NEWS_V2332 out of the list (test hook, for checks about older entries)
const nwDate = (iso) => tdate(new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)), { day: 'numeric', month: 'long' });
const nwItemArt = (n) => art('item', n);
const nwFmDate = (id, i) => { const m = FM_MARKETS.find((x) => x.id === id); return m ? nwDate('2026-' + m.win(2026)[i]) : ''; }; // a market's first (0) or last (1) day, 2026
const NEWS = [
  { // v2.19.3 Puppy start (V2193.md, owner 5 Nov 2026): before the Friends news of 7 Nov, so that one stays the newest when it goes live
    id: '2.19.3', date: '2026-11-05', c: '#FBE3D6', d: 'paw', pic: 'dog',
    title: () => tt('nw.v2193.title', 'Puppies at the shelter'),
    items: [
      { ic: () => nwSafe(() => ICON('heart')), tx: () => tt('nw.v2193.pup', 'Starter dogs from the shelter now come home as 3-month-old puppies and grow up a little every day') },
      { ic: () => nwSafe(() => ICON('star')), tx: () => tt('nw.v2193.back', 'Starter dogs that have not had puppies got some puppy months back, so there is more growing up to watch') }
    ]
  },
  { // Daily rhythm (docs/design/daily-rhythm.md). The date is a placeholder until the release day is set (after v2.19, 7 Nov 2026)
    id: '2.19.2', date: '2026-11-04', c: '#E2F0D9', d: 'paw', pic: 'dog',
    title: () => tt('nw.v2192.title', 'A calmer day in town'),
    items: [
      { ic: () => nwSafe(() => msHudIcon()), tx: () => tt('nw.v2192.mission', 'One daily mission now, worth {n} coins and a crayon stamp, with one free swap a day', { n: MS_PAY }) },
      { ic: () => nwItemArt('Pupcake'), tx: () => tt('nw.v2192.stamps', 'Every finished mission stamps the card. Seven stamps bring a surprise, and later cards give {n} coins and a Pupcake', { n: MS_CARD_COINS }) },
      { ic: () => nwSafe(() => ICON('sleep')), tx: () => tt('nw.v2192.clock', 'A calmer clock: a game day lasts one real hour, so dogs get hungry and sleepy more slowly') },
      { ic: () => fwCalIcon(), tx: () => tt('nw.v2192.daily', 'Daily bonuses and the mission start again every day at midnight in Japan') },
      { ic: () => nwSafe(() => ICON('walk')), tx: () => tt('nw.v2192.walks', 'The first {n} walks of a day pay full coins. After that your dog is happily tired and walks pay half', { n: WALK_FULL }) }
    ]
  },
  {
    id: '2.18.4', date: '2026-10-30', c: '#D3E4F4', d: 'snow', pic: { item: 'Snowman Suit' },
    title: () => (nwSafe(() => fmOpen().some((o) => o.m.id === 'winter')) ? tt('fm.letter_title', 'The {market} is open', { market: tt('fm.m_winter', 'Winter Market') }) : tt('nw.v2184.title', 'The Winter Market is coming!')), // v2.32.2: Gerald's letter title while it is open
    items: [
      { ic: () => nwItemArt('Present Pile'), tx: () => tt('nw.v2184.market', 'The {market} comes to town from {from} to {to}', { market: tt('fm.m_winter', 'Winter Market'), from: nwFmDate('winter', 0), to: nwFmDate('winter', 1) }) },
      { ic: () => nwItemArt('Puffer Jacket'), tx: () => tt('nw.v2184.costumes', '10 winter costumes from the {first} to the {last}, and two of them keep a dog warm in the snow', { first: tItem('Father Christmas Suit'), last: tItem('Penguin Suit') }) },
      { ic: () => nwItemArt('Star Lantern'), tx: () => tt('nw.v2184.decor', '5 yard decorations, and the lights glow after dark') },
      { ic: () => nwItemArt('Gingerbread Kennel'), tx: () => tt('nw.v2184.homes', 'A {kennel}, 4 cosy beds and 5 winter toys', { kennel: tItem('Gingerbread Kennel') }) },
      { ic: () => nwItemArt('Reindeer Crunch'), tx: () => tt('nw.v2184.treats', '3 dog-safe winter treats') }
    ]
  },
  {
    id: '2.18.2', date: '2026-10-30', c: '#FFE3A1', d: 'leaf', pic: 'dog',
    title: () => tt('nw.v2182.title', 'The Fun Fair is in town!'),
    items: [
      { ic: () => nwItemArt('Paper Kite'), tx: () => tt('nw.v2182.fair', 'Fun Fair: 5 minigames ({games}) and 3 town jobs', { games: tlist(['catch', 'bubble', 'seek', 'show', 'kite'].map((k) => ffName(k))) }) },
      { ic: () => nwItemArt('Yellow Raincoat'), tx: () => tt('nw.v2182.rain', 'Rainy days: dogs get wet in the rain, and a raincoat keeps them dry') },
      { ic: () => nwItemArt('Pumpkin Ball'), tx: () => tt('nw.v2182.halloween', '{market}: 25 new items, open until {date}', { market: tt('fm.m_halloween', 'Halloween Market'), date: nwDate('2026-11-15') }) },
      { ic: () => fwCalIcon(), tx: () => tt('nw.v2182.gift', 'A daily gift in the calendar every day you play') },
      { ic: () => nwItemArt('Market Basket'), tx: () => tt('nw.v2182.stall', 'Saturday market stall and the weekly photo contest') }
    ]
  }
];
/* v2.19 "Friends first": 50_friends.js adds this entry only when FR_LIVE is on (nwSort puts it in date order), so the news never shows Friends before the release */
const nwFrArt = (k) => nwSafe(() => { const P = window.PawArt; return P && P.FRIENDS && typeof P.FRIENDS[k] === 'function' ? P.FRIENDS[k]() : ''; });
const NEWS_V219 = {
  id: '2.19', date: '2026-11-07', c: '#FFE3EC', d: 'paw', pic: 'dog',
  title: () => tt('nw.v219.title', 'Friends are here!'),
  items: [
    { ic: () => nwFrArt('badge'), tx: () => tt('nw.v219.friends', 'Pick a friend name, then share your code or an invite link. Up to 50 friends') },
    { ic: () => nwFrArt('paw'), tx: () => tt('nw.v219.visit', "Visit a friend's yard, pet their dogs and leave a paw-print note") },
    { ic: () => nwFrArt('wrap'), tx: () => tt('nw.v219.gift', 'Send one gift a day: a treat, seeds or something from your garden') },
    { ic: () => nwFrArt('ribbon'), tx: () => tt('nw.v219.walk', "Take a friend's dog on your walk, and your friend gets a letter about it") },
    { ic: () => nwSafe(() => ICON('lock')), tx: () => tt('nw.v219.safe', 'No typing and no search: a friend joins only with your code or invite link') }
  ]
};
/* v2.20 "Little Helps" (Missions v2; V220.md, docs/design/missions-v2.md): nwSort adds this entry only with MS2_LIVE on (24b_missions2.js; like Friends,
   never on the GitHub Pages test copy or with the dev switch) and once the Japan date reaches its date, so the news never shows Missions v2 before the release */
const nwMsArt = (k, ...a) => nwSafe(() => (typeof ms2Art === 'function' ? ms2Art(k, ...a) : '')); // PawArt.MISSIONS through ms2Art, '' until the art lands
const NEWS_V220 = {
  id: '2.20', date: '2026-11-07', // LAUNCH DATE: set at release (owner's date)
  c: '#FFF1C9', d: 'paw', pic: 'dog',
  title: () => tt('nw.v220.title', 'More little things to do'),
  items: [
    { ic: () => nwMsArt('tab', 'today') || nwSafe(() => msHudIcon()), tx: () => tt('nw.v220.helps', "Two little helps a day beside the mission. Finish all three for a treat from Gerald's pouch") },
    { ic: () => nwMsArt('tab', 'week') || nwSafe(() => ICON('walk')), tx: () => tt('nw.v220.board', "Gerald's help-wanted board comes every Monday. Do any {need} of its {notes} notes for a thank-you letter with {n} coins", { need: MSW_NEED, notes: MSW_NOTES, n: MSW_COINS }) },
    { ic: () => nwMsArt('medal') || nwSafe(() => ICON('star')), tx: () => tt('nw.v220.badges', 'Badges for all the things you love to do, with stickers, titles, cups and the Crayon Medal') },
    { ic: () => nwMsArt('tab', 'notebook') || fwCalIcon(), tx: () => tt('nw.v220.notebook', "New in town? Gerald's notebook has one page a day for your first {n} days", { n: 14 }) },
    { ic: () => nwMsArt('chart', []) || nwSafe(() => ICON('bond')), tx: () => tt('nw.v220.grow', "Growing up moments for every dog, marked on a crayon height chart in each dog's Profile") }
  ]
};
const nwV220Due = () => MS2_LIVE && jstISO() >= NEWS_V220.date; // the launch switch first (MS2_LIVE), then the date
/* v2.21 "Five New Friends" (V221.md 8): launches with v2.20 on the same switch and date (v221On = ms2On), so it shows only with MS2_LIVE on, from its date */
const nwHead = (k) => nwSafe(() => art('dogHead', k)); // PawArt.dogHead (the neutral mutt until the art lands, artKey)
const NEWS_V221 = {
  id: '2.21', date: NEWS_V220.date, // LAUNCH DATE: the v2.20 date (owner's date)
  c: '#E9F3FF', d: 'paw', pic: 'dog',
  title: () => tt('nw.v221.title', 'Five new friends at the shelter'),
  items: [
    { ic: () => nwHead('dalmatian'), tx: () => tt('nw.v221.dalmatian', 'Dalmatians, black or liver spotted, who love a long run') },
    { ic: () => nwHead('bernese'), tx: () => tt('nw.v221.bernese', 'Bernese Mountain Dogs, big, gentle and fluffy in three colours') },
    { ic: () => nwHead('aussie'), tx: () => tt('nw.v221.aussie', 'Australian Shepherds in black, red and merle, with or without copper and white') },
    { ic: () => nwHead('cavalier'), tx: () => tt('nw.v221.cavalier', 'Cavalier King Charles Spaniels: Blenheim, tricolour, ruby and black and tan') },
    { ic: () => nwHead('jrt'), tx: () => tt('nw.v221.jrt', 'Jack Russell Terriers, small, white and full of bounce') }
  ]
};
const nwV221Due = () => MS2_LIVE && jstISO() >= NEWS_V221.date;
const NEWS_V222 = { // v2.22 Town levels and dog habits (V222.md), launches with v2.20 + v2.21 on the owner's date
  id: '2.22', date: NEWS_V220.date, // LAUNCH DATE: the v2.20 date (owner's date)
  c: '#FFF4C9', d: 'paw', pic: 'dog',
  title: () => tt('nw.v222.title', 'Town levels and dog habits'),
  items: [
    { ic: () => nwSafe(() => (window.PawArt && PawArt.LEVELS ? PawArt.LEVELS.star(5, 0.6, {}) : ICON('star'))), tx: () => tt('nw.v222.level', 'You have a Town level now. Everything you do in town fills your star, and new levels open new places, walks and shop rows') },
    { ic: () => nwSafe(() => (window.PawArt && PawArt.LEVELS ? PawArt.LEVELS.habit(3) : ICON('heart'))), tx: () => tt('nw.v222.habits', 'Every Bond level shows one of your dog\'s habits. Find them in Journal, Profile') },
    { ic: () => nwSafe(() => (window.PawArt && PawArt.LEVELS ? PawArt.LEVELS.sticker(0) : ICON('star'))), tx: () => tt('nw.v222.stars', 'Nothing that was open closes. Past level 20, every full star brings a sticker') }
  ]
};
const nwV222Due = () => MS2_LIVE && jstISO() >= NEWS_V222.date;
const NEWS_V223 = { // v2.23 Coat colours (V223.md): the starter's coat and eye colour on the adoption card
  id: '2.23', date: '2026-11-07', c: '#FDE7D3', d: 'paw', pic: 'dog',
  title: () => tt('nw.v223.title', 'Pick your dog\'s coat colour'),
  items: [
    { ic: () => nwHead('lab'), tx: () => tt('nw.v223.coat', 'When you adopt a starter dog, you can pick its coat colour. Every breed has its own real colours') },
    { ic: () => nwHead('husky'), tx: () => tt('nw.v223.eyes', 'Huskies, Aussies, Border Collies and merle dogs can have blue, brown or odd eyes too') }
  ]
};
const nwV223Due = () => MS2_LIVE && jstISO() >= NEWS_V223.date;
const NEWS_V2232 = { // v2.23.2 Cantonese (docs/i18n/yue.md): 廣東話, the 12th language, live with YUE_LIVE (owner, 9 Nov 2026)
  id: '2.23.2', date: '2026-11-09', c: '#F9E0E6', d: 'heart', pic: 'dog',
  title: () => tt('nw.v2232.title', 'Now in Cantonese!'),
  items: [
    { ic: () => nwSafe(() => ICON('settings')), tx: () => tt('nw.v2232.yue', 'Doodle Doggo now speaks 廣東話 (Cantonese). Pick it in Settings: that makes 12 languages') },
    { ic: () => nwSafe(() => ICON('heart')), tx: () => tt('nw.v2232.thanks', 'A big thank you to a native speaker from Hong Kong who checked every line') }
  ]
};
const nwV2232Due = () => MS2_LIVE && jstISO() >= NEWS_V2232.date;
/* v2.24 "Kind shop" (V224.md 7): added by nwSort only with SHOP_LIVE on (52_kindshop.js), so the news never mentions the shop before the release.
   LAUNCH DATE: the date below is a placeholder; the launch step must set it to the owner's date (V224.md, "Launch checklist"). */
const NEWS_V224 = {
  id: '2.24', date: '2026-11-09', // LAUNCH DATE: the owner's launch, 9 Nov 2026
  c: '#FFEFD0', d: 'paw', pic: 'dog',
  title: () => tt('nw.v224.title', 'The Kind shop is open'),
  items: [
    { ic: () => nwSafe(() => nwItemArt('Sukajan Jacket')) || nwSafe(() => ICON('star')), tx: () => tt('nw.v224.shop', 'The Kind shop on Market Street has coins and looks only, nothing that changes a dog or its Bond') },
    { ic: () => nwSafe(() => nwItemArt('Little Sneakers')) || nwSafe(() => ICON('walk')), tx: () => tt('nw.v224.tokyo', 'Tokyo Street outfits, with Little Sneakers for the new Feet slot in the Wardrobe') },
    { ic: () => nwSafe(() => nwItemArt('Cocoa Mug Lamp')) || nwSafe(() => ICON('heart')), tx: () => tt('nw.v224.cozy', 'Cozy Winter decorations for the yard and the house') },
    { ic: () => nwSafe(() => nwItemArt('Garden Sprinkler')) || nwSafe(() => ICON('sleep')), tx: () => tt('nw.v224.tools', 'Comfort tools: a Robo Scoop, a Garden Sprinkler and an Auto Water Bowl. Switch them off any time in Settings') },
    { ic: () => nwSafe(() => nwItemArt('Golden Name Tag')) || nwSafe(() => ICON('bond')), tx: () => tt('nw.v224.free', "The Supporter Pack and coin packs are there if you like. Gerald says: the game stays complete for free, and looks can be earned with coins too") }
  ]
};
const nwV224Due = () => SHOP_LIVE && jstISO() >= NEWS_V224.date;
const NEWS_V2241 = { // v2.24.1 "Delivered!" (V224.md): the delivery card, Gerald's letter and My purchases
  id: '2.24.1', date: '2026-11-10', c: '#E3F1DC', d: 'heart', pic: 'dog',
  title: () => tt('ks.got_h', 'Delivered!'),
  items: [
    { ic: () => nwSafe(() => ICON('heart')), tx: () => tt('nw.v2241.card', 'After a Kind shop purchase, a Delivered! card and a letter from Gerald show what arrived and where to find it') },
    { ic: () => nwSafe(() => ICON('star')), tx: () => tt('nw.v2241.mine', 'My purchases in the Kind shop lists everything you have bought, with an email for help') }
  ]
};
const nwV2241Due = () => SHOP_LIVE && jstISO() >= NEWS_V2241.date;
const NEWS_V225 = { // v2.25 "Glad you're back" (V225.md): the While you were out page, days played forever, the welcome-back letter, the tomorrow line
  id: '2.25', date: '2026-11-12', c: '#FCE6C8', d: 'heart', pic: 'dog',
  title: () => tt('nw.v225.title', "Glad you're back!"),
  items: [
    { ic: () => nwSafe(() => ICON('sleep')), tx: () => tt('nw.v225.away', 'Back after a few hours? Your dog greets you with a diary page of what it got up to, and once a day a small gift') },
    { ic: () => fwCalIcon(), tx: () => tt('nw.v225.days', 'The calendar counts every day you play, forever. A missed day costs nothing, and Gerald has gifts at 7, 30, 100 and 365 days') },
    { ic: () => nwSafe(() => mailIcon()), tx: () => tt('nw.v225.letter', 'Away for a few days? Gerald keeps your spot warm and sends a letter with a treat bag and coins') },
    { ic: () => nwSafe(() => ICON('star')), tx: () => tt('nw.v225.tmrw', 'Finish the day\'s little jobs and you get a hint of what tomorrow brings') }
  ]
};
const nwV225Due = () => jstISO() >= NEWS_V225.date;
// v2.26-v2.29 (GM, 12 Nov 2026): each release goes live on its NEWS date (LAUNCH DATE: set from the owner's go-ahead); the feature's On() reads
// nwDue(NEWS_V22x) too, so all four can sit on main and open one by one. The GitHub Pages test copy opens all four early (window.__ddNextTest).
const nwNext = () => typeof window !== 'undefined' && !!window.__ddNextTest;
const nwDue = (e) => nwNext() || jstISO() >= e.date;
const NEWS_V226 = { // v2.26 "Yard visitors" (V226.md)
  id: '2.26', date: '2026-11-18', c: '#E2F0D9', d: 'paw', pic: { item: 'Tug Post' }, // LAUNCH DATE (owner, 12 Nov: all four together; 16 Nov: moved to 18 Nov JST)
  title: () => tt('nw.v226.title', 'Visitors in the yard!'),
  items: [
    { ic: () => nwSafe(() => ICON('heart')), tx: () => tt('nw.v226.come', 'While you are away, neighbourhood dogs come round to play in your yard. The last one is still there when you come back') },
    { ic: () => nwItemArt('Puddle Pool'), tx: () => tt('nw.v226.toys', 'Four new yard toys, the Tug Post, Puddle Pool, Play Tunnel and Bubble Fountain, bring more visitors') },
    { ic: () => nwSafe(() => ICON('star')), tx: () => tt('nw.v226.book', 'Meet 20 visitors in the Visitors Book. Some only come on snowy days or in autumn, and every one comes back') },
    { ic: () => nwSafe(() => ICON('bond')), tx: () => tt('nw.v226.gift', 'Pet a visitor once a day, and some leave a little thank-you gift') }
  ]
};
const NEWS_V227 = { // v2.27 "Town projects" (V227.md)
  id: '2.27', date: '2026-11-18', c: '#D3E4F4', d: 'star', pic: 'dog', // LAUNCH DATE (owner, 12 Nov: all four together; 16 Nov: moved to 18 Nov JST)
  title: () => tt('nw.v227.title', 'Town projects'),
  items: [
    { ic: () => nwSafe(() => ICON('star')), tx: () => tt('nw.v227.board', 'A project board in the Town Square: put in coins whenever you like to build something new for the whole town') },
    { ic: () => nwSafe(() => ICON('heart')), tx: () => tt('nw.v227.four', 'Four builds, one after another: a dog fountain, a bandstand, Sakura Avenue and a lighthouse') },
    { ic: () => nwSafe(() => mailIcon()), tx: () => tt('nw.v227.ribbon', 'Each build takes two days, then Gerald cuts the ribbon and sends you a letter') },
    { ic: () => nwSafe(() => ICON('walk')), tx: () => tt('nw.v227.fun', 'Every build has something to do: a drink, a tune, blossom in spring and a light at night') }
  ]
};
const NEWS_V228 = { // v2.28 "Stories and stars" (V228.md)
  id: '2.28', date: '2026-11-18', c: '#FBE3D6', d: 'heart', pic: { item: 'Star Collar' }, // LAUNCH DATE (owner, 12 Nov: all four together; 16 Nov: moved to 18 Nov JST)
  title: () => tt('nw.v228.title', 'Stories and stars'),
  items: [
    { ic: () => nwSafe(() => ICON('star')), tx: () => tt('nw.v228.stars', 'Past Bond 10 your dog keeps earning Bond stars, with a Framed Paw Print at 5 stars and a Star Collar at 10') },
    { ic: () => nwSafe(() => mailIcon()), tx: () => tt('nw.v228.stories', 'Four neighbours write to you with little stories: Plum, Rosa, the mail carrier and Pip') },
    { ic: () => nwSafe(() => ICON('heart')), tx: () => tt('nw.v228.help', 'Help each neighbour with small requests, and their story unfolds a letter at a time') },
    { ic: () => nwSafe(() => ICON('bond')), tx: () => tt('nw.v228.card', 'Make a postcard of your dog to keep or share') }
  ]
};
const NEWS_V229 = { // v2.29 "Story mode" (V229.md)
  id: '2.29', date: '2026-11-18', c: '#FCE6C8', d: 'star', pic: 'dog', // LAUNCH DATE (owner, 12 Nov: all four together; 16 Nov: moved to 18 Nov JST)
  title: () => tt('nw.v229.title', 'Story mode'),
  items: [
    { ic: () => nwSafe(() => ICON('star')), tx: () => tt('nw.v229.book', 'Gerald has written a story for you and your dog: 8 chapters to play at your own pace, next to everything else') },
    { ic: () => nwSafe(() => ICON('walk')), tx: () => tt('nw.v229.tasks', 'Each chapter has small tasks that give coins, Bond and level points') },
    { ic: () => nwSafe(() => ICON('heart')), tx: () => tt('nw.v229.scenes', 'Finish a chapter and watch a little crayon scene. Rewatch them all in Memories') },
    { ic: () => nwSafe(() => ICON('bond')), tx: () => tt('nw.v229.open', 'Open the story from the book button, or Story in the phone menu') }
  ]
};
const NEWS_V2291 = { // v2.29.1 "Balance follow-ups" (V2291.md); date 18 Nov 2026 JST (owner, 18 Nov: open now)
  id: '2.29.1', date: '2026-11-18', minor: true, c: '#E2F0D9', d: 'paw', pic: 'dog',
  title: () => tt('nw.v2291.title', 'Little town tweaks'),
  items: [
    { ic: () => nwSafe(() => ICON('star')), tx: () => tt('nw.v2291.swap', 'The free mission swap now picks missions you can do at home or on a walk') },
    { ic: () => nwSafe(() => ICON('coin')), tx: () => tt('nw.v2291.goals', 'Gerald points out the Town projects board, and the Bow-Wow Boutique shows the Kind shop looks') },
    { ic: () => nwSafe(() => ICON('heart')), tx: () => tt('nw.v2291.tmrw2', 'The note about tomorrow tells you how the town project is coming along') }
  ]
};
const NEWS_V231 = { // v2.31 "Share my dog" (first impressions + Share my dog, 58_share.js) // owner 18 Nov 01:00 JST: open now (was 19 Nov)
  id: '2.31', date: '2026-11-18', c: '#E3DAF2', d: 'heart', pic: 'dog', // LAUNCH DATE: only this news entry waits for it; the fixes ship as they are
  title: () => tt('nw.v231.title', 'Share my dog'),
  items: [
    { ic: () => nwSafe(() => shIcon()), tx: () => tt('nw.v231.share', 'Share your dog: a big crayon picture of your dog in your own yard, ready for a post or a story') },
    { ic: () => nwSafe(() => ICON('heart')), tx: () => tt('nw.v231.moment', 'Share this moment after a walk, a new Bond level or a story scene') },
    { ic: () => nwSafe(() => ICON('star')), tx: () => tt('nw.v231.play', 'One big Play button on the title: a new game starts in one tap') },
    { ic: () => nwSafe(() => ICON('walk')), tx: () => tt('nw.v231.first', 'A smoother first day: a treasure on the first walk, and on phones everything is in the More tray') }
  ]
};
const NEWS_V230 = { // v2.30 "Better together" (V230.md). Needs the v2.30 Worker (deploy it first); it never opens early on the Pages test copy (no nwNext)
  id: '2.30', date: '2026-11-20', c: '#FDE3C8', d: 'heart', pic: { item: 'Friendship Bandana' }, // LAUNCH DATE (owner, 20 Nov: today, like a regular update; was 25 Nov)
  title: () => tt('nw.v230.title', 'Better together'),
  items: [
    { ic: () => nwItemArt('Friendship Bandana'), tx: () => tt('nw.v230.invite', 'Invite a new player with your friend link: you both get a matching Friendship Bandana') },
    { ic: () => nwSafe(() => mailIcon()), tx: () => tt('nw.v230.letter', 'Gerald writes to you both when your friend arrives in town') },
    { ic: () => nwSafe(() => ICON('heart')), tx: () => tt('nw.v230.goal', 'A town goal every month: every belly rub and walk in town adds up on the board in the Town Square') },
    { ic: () => nwSafe(() => ICON('star')), tx: () => tt('nw.v230.gift', 'When the town reaches the goal, everyone who helped gets a treat bag from Gerald') }
  ]
};
const NEWS_V232 = { // v2.32 "A letter from your dog" (V232_letters.md; 59b_letters.js). Launched with v2.30 (owner, 20 Nov 2026)
  id: '2.32', date: '2026-11-20', c: '#E3EEF8', d: 'heart', pic: 'dog',
  title: () => tt('nw.v232.title', 'A letter from your dog'),
  items: [
    { ic: () => nwSafe(() => mailIcon()), tx: () => tt('nw.v232.weekly', 'Switch on Letters from my dog in Settings: once a week, your dog writes you a short letter by email') },
    { ic: () => nwSafe(() => ICON('heart')), tx: () => tt('nw.v232.off', 'It stays off until you switch it on, and every letter has a one-tap way to stop') }
  ]
};
const NEWS_V2321 = { // v2.32.1 "Where is the Fun Fair?" (a player asked): the Fun Fair sign on the town map and its sheet (49_funfair.js ffMapSpot / ffMapSheet)
  id: '2.32.1', date: '2026-11-20', minor: true, c: '#FCE3E8', d: 'paw', pic: { item: 'Paper Kite' },
  title: () => tt('nw.v2321.title', 'Where is the Fun Fair?'),
  items: [
    { ic: () => nwItemArt('Paper Kite'), tx: () => tt('nw.v2321.map', 'Can\'t find the Fun Fair? It is on the town map now: tap it to see every game and where it is') }
  ]
};
const NEWS_V2332 = { // v2.33.2 "Sleigh bells" (owner, 25 Nov 2026, via Marketing): the Winter Market's second, Christmas tune (wxmas in mods/pawaudio.js)
  id: '2.33.2', date: '2026-11-25', minor: true, c: '#D3E4F4', d: 'snow', pic: { item: 'Star Lantern' }, // a day before v2.33, so Helping paws (a bigger update, a newer date) leads from 26 Nov
  title: () => tt('nw.v2332.title', 'A Christmas tune at the Winter Market'),
  items: [
    { ic: () => nwSafe(() => ICON('music')), tx: () => tt('nw.v2332.tune', 'The Winter Market has a second tune: a cosy Christmas lo-fi with sleigh bells') },
    { ic: () => nwItemArt('Present Pile'), tx: () => tt('nw.v2332.turns', 'The two tunes take turns: each visit plays the other one, and a long stay hears both') },
    { ic: () => nwSafe(() => ICON('sound-on')), tx: () => tt('nw.v2332.sound', 'Sound on? Turn up the music in Settings and take a stroll through the snow') }
  ]
};
const nwV230Due = () => jstISO() >= NEWS_V230.date;
/* v2.33 "Helping paws" (V233.md 10; 60_helps.js, 60b_sleep.js): its date is HP_FROM, the game's launch date. '' (no date yet): nwSort leaves the entry
   out (never sorted, never the auto sheet's lead, never in See all updates). With a date it behaves like NEWS_V232 (nwDue) */
const NEWS_V233 = {
  id: '2.33', get date() { if (NW.d233 != null) return NW.d233; try { return typeof HP_FROM === 'string' ? HP_FROM : ''; } catch (e) { return ''; } }, // LAUNCH DATE: HP_FROM (60_helps.js)
  c: '#E4F3E1', d: 'heart', pic: 'dog',
  title: () => tt('nw.v233.title', 'Helping paws'),
  items: [
    { ic: () => nwSafe(() => { const b = art('prop', 'bowl-empty'), sc = nwFrArt('scoop'); return b && sc ? `<svg viewBox="0 0 64 64" aria-hidden="true">${place(sc, 18, 0, 34, 34)}${place(b, 0, 24, 64, 38)}</svg>` : b; }), tx: () => tt('nw.v233.help', "Visiting a friend? Fill their dog's bowl, water their garden or make a wish come true") }, // overlap review N2: the bowl with its scoop, as tall as the moon and the letter
    { ic: () => nwFrArt('moon') || nwSafe(() => ICON('zzz')), tx: () => tt('nw.v233.sleep', 'Send a dog for a sleepover: it comes home with a diary page and a picture') },
    { ic: () => nwSafe(() => (typeof hpStArt === 'function' ? hpStArt('thx') : ICON('heart'))), tx: () => tt('nw.v233.thanks', 'Helpers earn Bond and new stickers, and friends can say thanks') }
  ]
};
const nwV233Due = () => !!NEWS_V233.date && nwDue(NEWS_V233);
/* v2.34 "Nice City" (V234.md 9; 61_nicecity.js): a full entry that leads the sheet. No date gate: it is in the list whenever the place is
   (always in the game; under the test harness only with prefs.ncTest, like ncOn(), so the older suites never see it) */
const NEWS_V234 = {
  id: '2.34', date: '2026-12-03', // the release day in Japan (the only place it lives)
  c: '#FDE2E4', d: 'sun', pic: { item: 'Flamingo Suit' },
  title: () => tt('nw.v234.title', 'Nice City Boardwalk'),
  items: [
    { ic: () => nwItemArt('Neon Palm Sign'), tx: () => tt('nw.v234.night', 'After dark the neon palms light up the boardwalk') },
    { ic: () => nwItemArt('Flamingo Suit'), tx: () => tt('nw.v234.place', 'Rosa from Nice City has opened her stalls on the seafront, all year round, from town level 5') },
    { ic: () => nwItemArt('Sunset Bungalow'), tx: () => tt('nw.v234.items', 'Costumes, yard decorations, toys, two beds, a bungalow and two cool dog-safe treats, all for coins') },
    { ic: () => nwItemArt('Flamingo Shirt'), tx: () => tt('nw.v234.pack', 'Six Nice City Sunset outfits in the Kind shop, each also for coins') }
  ]
};
const nwV234On = () => !navigator.webdriver || !!(typeof prefs !== 'undefined' && prefs && prefs.ncTest);
/* v2.35 "Quiet time" (V235.md 8; 62_quiet.js): a full entry that leads the sheet. No date gate (a normal feature release): always in the game; under the
   test harness only with prefs.qtTest, like qtOn(), so the older suites never see it. Its picture is the Dream Jar once world Q draws it, else the Moon Lamp */
const NEWS_V235 = {
  id: '2.35', date: '2026-12-04', // RELEASE: the release day in Japan (set at release; the only place it lives)
  c: '#E3E0F4', d: 'star', get pic() { return artReal('item', 'Dream Jar') ? { item: 'Dream Jar' } : { item: 'Moon Lamp' }; },
  title: () => tt('nw.v235.title', 'Quiet time'),
  items: [
    { ic: () => nwSafe(() => ICON('sleep')), tx: () => tt('nw.v235.timer', 'Study or work while your dog naps beside you: 15, 25 or 50 minutes with soft music') },
    { ic: () => nwSafe(() => qtRingSVG(0.65, false, true)), tx: () => tt('nw.v235.clock', 'A big crayon clock you can read from across the desk, and a dim screen that keeps just the music') },
    { ic: () => nwSafe(() => ICON('bond')), tx: () => tt('nw.v235.kind', 'Stop whenever you like: your dog wakes up happy, and every finished 5 minutes still counts') },
    { ic: () => nwSafe(() => qtDreamArt('moonball')), tx: () => tt('nw.v235.dreams', 'Your dog dreams while it sleeps: collect all 12 dreams in the Dream book') }
  ]
};
const nwV235On = () => !navigator.webdriver || !!(typeof prefs !== 'undefined' && prefs && prefs.qtTest);
/* v2.35.1 "More Nice City" (V234.md 5b; 52_kindshop.js KS_NICE): five more looks in the Kind shop pack. A normal entry (not minor: players see it once).
   No date gate; under the test harness only with prefs.ncTest, like NEWS_V234. Each picture is the shop card once world/pawart_shop.js draws it,
   until then the dog wearing the look (ksLookArt), and the sheet's picture the Flamingo Shirt card */
const nwNcLook = (n) => nwSafe(() => artReal('item', n) || (typeof ksLookArt === 'function' ? ksLookArt(n) : ''));
const NEWS_V2351 = {
  id: '2.35.1', date: '2026-12-06', // the release day in Japan
  c: '#FDE2E4', d: 'sun', get pic() { return artReal('item', 'Palm Bomber Jacket') ? { item: 'Palm Bomber Jacket' } : { item: 'Flamingo Shirt' }; },
  title: () => tt('nw.v2351.title', 'More Nice City'),
  items: [
    { ic: () => nwNcLook('Palm Bomber Jacket'), tx: () => tt('nw.v2351.looks', 'Five more sunny looks join the Nice City Sunset pack in the Kind shop, eleven outfits in all') },
    { ic: () => nwNcLook('Aviator Shades'), tx: () => tt('nw.v2351.coins', 'A blazer, aviator shades, a gold chain collar, a bucket hat and a bomber jacket, each also for coins') },
    { ic: () => nwNcLook('Pastel Blazer'), tx: () => tt('nw.v2351.owners', 'Already have the pack? The five new looks are waiting in your Wardrobe') }
  ]
};
/* v2.36 "Draw your own" (V236.md 10; 63_draw.js): a full entry that leads the sheet, with a button to the Sketchbook (go). A special update on the owner's
   date: under the test harness only with prefs.dwTest, like dwOn(). Its picture is the Doodle Bandana card once the art draws it, else the Red Bandana */
const DW_NEWS_PAGE = '5555555552255225522222255222222555222255555225555555555555555555'; // the What's new picture's page: a red heart on blue (the flag's own art draws it)
const NEWS_V236 = {
  id: '2.36', date: '2027-01-08', // RELEASE: the release day in Japan, set when the owner gives the date (the only place it lives)
  c: '#FFE3A1', d: 'star', get pic() { return artReal('prop', 'dwflag', { c: DW_NEWS_PAGE }) ? { svg: () => artReal('prop', 'dwflag', { c: DW_NEWS_PAGE }) } : { item: 'Red Bandana' }; }, // art review: a drawn flag (a red heart on blue), not the blank bandana
  title: () => tt('nw.v236.title', 'Draw your own'),
  items: [
    { ic: () => nwSafe(() => dwSVG(DW_NEWS_PAGE, 40)), tx: () => tt('nw.v236.draw', 'Draw a crayon picture and your dog wears it on a Doodle Bandana') },
    { ic: () => nwSafe(() => itemArt('Doodle Flag')), tx: () => tt('nw.v236.flag', 'Fly it on a Doodle Flag in your yard') },
    { ic: () => nwSafe(() => DW_IC.code), tx: () => tt('nw.v236.code', 'Every drawing has a code: share it, or type a friend\'s and your dog tries it on') },
    { ic: () => nwSafe(() => mailIcon()), tx: () => tt('nw.v236.mail', 'Gerald has left crayons in your mailbox') }
  ],
  go: { label: () => tt('nw.v236.go', 'Open the Sketchbook'), run: () => { if (typeof dwBook === 'function') dwBook(); } }
};
const nwV236On = () => !navigator.webdriver || !!(typeof prefs !== 'undefined' && prefs && prefs.dwTest);
// v2.30: both parts (58_invite.js, 58b_goal.js) open on NEWS_V230.date; tests turn them on with prefs.btTest. Never under webdriver otherwise
function btOn() { return (!navigator.webdriver && nwV230Due()) || !!(typeof prefs !== 'undefined' && prefs && prefs.btTest); }
// Daily rhythm: NEWS is read newest first by date (a later version first on the same date), so an entry put in front at load time (50_friends.js unshifts NEWS_V219 when FR_LIVE is on) still lands in its place
const nwVer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
function nwSort() { if (nwV220Due() && !NEWS.includes(NEWS_V220)) NEWS.unshift(NEWS_V220); if (nwV221Due() && !NEWS.includes(NEWS_V221)) NEWS.unshift(NEWS_V221); if (nwV222Due() && !NEWS.includes(NEWS_V222)) NEWS.unshift(NEWS_V222); if (nwV223Due() && !NEWS.includes(NEWS_V223)) NEWS.unshift(NEWS_V223); if (nwV2232Due() && !NEWS.includes(NEWS_V2232)) NEWS.unshift(NEWS_V2232); if (nwV224Due() && !NEWS.includes(NEWS_V224)) NEWS.unshift(NEWS_V224); if (nwV2241Due() && !NEWS.includes(NEWS_V2241)) NEWS.unshift(NEWS_V2241); if (nwV225Due() && !NEWS.includes(NEWS_V225)) NEWS.unshift(NEWS_V225); [NEWS_V226, NEWS_V227, NEWS_V228, NEWS_V229, NEWS_V2291, NEWS_V231, NEWS_V232, NEWS_V2321, NEWS_V2332].forEach((e) => { if (nwDue(e) && !NEWS.includes(e)) NEWS.unshift(e); }); if (NW.no2332) { const j = NEWS.indexOf(NEWS_V2332); if (j >= 0) NEWS.splice(j, 1); } if (nwV230Due() && !NEWS.includes(NEWS_V230)) NEWS.unshift(NEWS_V230); { const i = NEWS.indexOf(NEWS_V233); if (nwV233Due()) { if (i < 0) NEWS.unshift(NEWS_V233); } else if (i >= 0) NEWS.splice(i, 1); } { const i = NEWS.indexOf(NEWS_V234); if (nwV234On()) { if (i < 0) NEWS.unshift(NEWS_V234); } else if (i >= 0) NEWS.splice(i, 1); } { const i = NEWS.indexOf(NEWS_V235); if (nwV235On()) { if (i < 0) NEWS.unshift(NEWS_V235); } else if (i >= 0) NEWS.splice(i, 1); } { const i = NEWS.indexOf(NEWS_V2351); if (nwV234On()) { if (i < 0) NEWS.unshift(NEWS_V2351); } else if (i >= 0) NEWS.splice(i, 1); } { const i = NEWS.indexOf(NEWS_V236); if (nwV236On()) { if (i < 0) NEWS.unshift(NEWS_V236); } else if (i >= 0) NEWS.splice(i, 1); } NEWS.sort((a, b) => (a.date === b.date ? nwVer(b.id, a.id) : a.date < b.date ? 1 : -1)); return NEWS; }
const nwLatest = () => nwSort()[0].id;
const nwSafe = (f) => { try { return f(); } catch (e) { return ''; } };
function v2182Fields(s) { if (s && typeof s.newsSeen !== 'string') s.newsSeen = ''; return s; } // additive: '' = an old save, it sees the newest entry once
function nwPic(e) {
  if (!e.pic) return '';
  const svg = nwSafe(() => (e.pic === 'dog' ? headSVG(D()) : e.pic.item ? art('item', e.pic.item) : typeof e.pic.svg === 'function' ? e.pic.svg() : ''));
  return svg ? `<span class="nw-pic${e.pic === 'dog' ? ' dog' : ''}" aria-hidden="true">${svg}</span>` : '';
}
function nwEntryHTML(e, big) {
  const border = `<svg class="fw-border nw-border" viewBox="0 0 300 40" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${[24, 84, 150, 216, 276].map((x, i) => fwDoodle(i === 2 ? 'paw' : e.d || 'paw', x, 20, i === 2 ? 0.8 : 1, i % 2 ? 12 : -10)).join('')}</svg>`;
  const li = e.items.map((x) => `<li><span class="nw-ic" aria-hidden="true">${nwSafe(x.ic)}</span><span class="nw-tx">${esc(x.tx())}</span></li>`).join('');
  return `<section class="fw-page nw-page${big ? ' big' : ''}" style="--fwc:${e.c || 'var(--paper)'}" aria-label="${esc(e.title())}">${big ? border : ''}<div class="nw-head">${big ? nwPic(e) : ''}<div><h3>${esc(e.title())}</h3><p class="small nw-ver">${esc(tt('nw.version', 'Version {v} · {date}', { v: e.id, date: nwDate(e.date) }))}</p></div></div><ul class="nw-list">${li}</ul></section>`;
}
// the sheet: the newest entry; "See all updates" swaps in every entry, newest first
// the first page: the newest entry and every entry sharing its date (16 Nov: v2.26-v2.29 open together on 18 Nov, so all four are seen, newest first)
function nwTop(lead) { lead = lead || NEWS[0]; return lead ? NEWS.filter((e) => e.date === lead.date && (lead.minor || !e.minor)) : []; } // v2.29.1: the group is the lead's date (the auto sheet's lead is the newest unseen non-minor entry)
function nwOpen(auto) {
  if (!S) return false;
  nwSort();
  // the automatic sheet leads with the newest entry the player has not seen that is not minor (a small tweaks page never hides a bigger update); after it everything up to the newest id counts as seen
  let lead = NEWS[0];
  // v2.30 (final review): "not seen" is read from the list's own order (date, then version) when the entry last seen is in it: v2.30 opens a week after
  // v2.31, so a smaller id can be the newer entry, and a version compare would lead with v2.31 again once a later small entry arrives
  if (auto) { const seen = S.newsSeen || '', at = seen ? NEWS.findIndex((e) => e.id === seen) : -1; lead = (at >= 0 ? NEWS.slice(0, at).find((e) => !e.minor) : NEWS.find((e) => !e.minor && (!seen || nwVer(e.id, seen) > 0))) || NEWS[0]; }
  if (auto) { S.newsSeen = nwLatest(); markDirty(); try { saveNow(); } catch (e) { /* storage */ } }
  const draw = (all) => {
    const body = all ? `<div class="nw-sheet nw-all">${NEWS.map((e) => nwEntryHTML(e, false)).join('')}</div>`
      : `<div class="nw-sheet">${nwTop(lead).map((e, i) => nwEntryHTML(e, i === 0)).join('')}${NEWS.length ? `<button class="btn nw-more" type="button" id="nwAll">${esc(tt('nw.see_all', 'See all updates'))}</button>` : ''}</div>`;
    // v2.36: the lead entry's own button (go) sits in the footer next to OK!, never under the list's fade on a phone (phone review 12)
    const g = !all && nwTop(lead)[0], go = g && g.go ? `<button class="btn yes nw-go" type="button" data-nwgo="${esc(g.id)}">${esc(g.go.label())}</button>` : '';
    const p = openModal(esc(tt('nw.title', "What's new in town")), body, { cls: 'fw-calpop nw-pop' + (go ? ' nw-hasgo' : ''), foot: `${go}<button class="btn ${go ? '' : 'yes '}big nw-ok" id="nwOk"${go ? ' autofocus' : ''}>${esc(tt('nw.ok', 'OK!'))}</button>` });
    $('#nwOk', p).onclick = () => { SFX.click(); closeModal(); };
    const a = $('#nwAll', p); if (a) a.onclick = () => { SFX.click(); draw(true); };
    p.querySelectorAll('[data-nwgo]').forEach((b) => { b.onclick = () => { const e = NEWS.find((x) => x.id === b.dataset.nwgo); SFX.click(); closeModal(); if (e && e.go) setTimeout(() => e.go.run(), 60); }; });
  };
  draw(false); return true;
}
// the automatic open: once per news id, on a calm yard, never on top of the guide, the calendar's daily page, a level-up or the Bond 2 party
function nwCalmNow() {
  if (!S || cur.mode !== 'yard' || !modal.hidden || busy || levelQueue.length || !titleEl.hidden) return false;
  if (gameHeld()) return false; // v2.29: never under a story scene; it waits until the scene ends
  if (typeof popOpen === 'function' && popOpen()) return false;
  if (typeof gdLive === 'function' && gdLive() && gdAllowed()) return false;
  if (typeof phActive === 'function' && phActive()) return false; if (typeof blOn === 'function' && blOn()) return false;
  if ($('#gdLayer .gd-card:not([hidden])')) return false;
  if (S.fw && typeof fwOn === 'function' && fwOn()) { const f = S.fw; if (f.morning && f.shown !== f.morning) return false; if (Object.keys(f.b2pending || {}).length) return false; }
  return true;
}
function nwTry() {
  if (!S || !nwOn() || S.newsSeen === nwLatest()) { NW.calm = 0; return; }
  if (!nwCalmNow()) { NW.calm = 0; return; }
  if (!NW.calm) NW.calm = Date.now();
  if (Date.now() - NW.calm < 3000) return; // three calm seconds: the calendar or a party that is about to open goes first
  NW.calm = 0; nwOpen(true);
}
function nwMenuBtn() { return S ? `<button class="btn big" id="mmNews"><span class="ic">${nwSafe(() => fwCalIcon())}</span>${esc(tt('nw.menu', "What's new"))}</button>` : ''; }
function nwExpose() {
  if (!window.__paw || window.__paw.nw) return;
  window.__paw.nw = { due: (v) => (v === '2.30' ? nwV230Due() : nwDue({ '2.26': NEWS_V226, '2.27': NEWS_V227, '2.28': NEWS_V228, '2.29': NEWS_V229, '2.29.1': NEWS_V2291, '2.31': NEWS_V231 }[v])), v230: () => { if (!NEWS.includes(NEWS_V230)) NEWS.unshift(NEWS_V230); return nwSort().map((e) => e.id); }, v230Date: () => NEWS_V230.date, dates: () => [NEWS_V226, NEWS_V227, NEWS_V228, NEWS_V229].map((e) => e.date), date2291: () => NEWS_V2291.date, setDates: (a, b) => { if (a) NEWS_V229.date = a; if (b) NEWS_V2291.date = b; return [NEWS_V229.date, NEWS_V2291.date]; }, auto: () => nwOpen(true), // test hooks: fix the two dates; the automatic sheet
    on: () => nwOn(), test: (v) => { prefs.nwTest = !!v; }, latest: () => nwLatest(), lines: () => (nwSort().find((e) => !e.minor) || NEWS[0]).items.length, /* the auto sheet's lead for a save that has seen nothing (a minor entry never leads it) */ list: () => nwSort().map((e) => e.id), title: (id) => { const e = nwSort().find((x) => x.id === id); return e ? e.title() : null; }, seen: () => S && S.newsSeen, open: () => nwOpen(false), calm: () => nwCalmNow(), migrate: (s) => v2182Fields(s),
    add: (e) => { NEWS.unshift(Object.assign({ date: '2026-12-01', c: '#D3E4F4', title: () => 'Test news', items: [{ ic: () => '', tx: () => 'A test line' }, { ic: () => '', tx: () => 'Another line' }, { ic: () => '', tx: () => 'A third line' }] }, e)); return NEWS[0].id; },
    v219: () => { if (!NEWS.includes(NEWS_V219)) NEWS.unshift(NEWS_V219); return nwSort().map((e) => e.id); }, // what 50_friends.js does with FR_LIVE on (test hook)
    v220: () => { if (!NEWS.includes(NEWS_V220)) NEWS.unshift(NEWS_V220); return nwSort().map((e) => e.id); }, v220Due: () => nwV220Due(), // Missions v2 before its date (test hook)
    drop: () => { nwSort(); if (NEWS.length > 1) NEWS.shift(); return NEWS[0].id; },
    v233: (d) => { if (d !== undefined) NW.d233 = d; return nwSort().map((e) => e.id); }, v233Date: () => NEWS_V233.date, v233Raw: () => { NW.d233 = null; return NEWS_V233.date; }, // v2.33: a test date (null: HP_FROM again), the entry's date
    v2332: (on) => { NW.no2332 = on === false; return nwSort().map((e) => e.id); } }; // v2.33.2: false takes the minor Christmas tune note out of the list (checks about older entries), true puts it back
}
setInterval(() => { try { nwExpose(); nwTry(); } catch (e) { console.warn('nw tick', e); } }, 500);
on('game:ready', () => { NW.calm = 0; nwExpose(); });
