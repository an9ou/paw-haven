#!/usr/bin/env node
// Doodle Doggo test runner: build -> harness merged -> run suites in PARALLEL (one Chromium process per suite).
//   node game/run_tests.js smoke                 quick loop (<= 90 s)
//   node game/run_tests.js all                   every desktop suite, sharded
//   node game/run_tests.js all_c v15             named suites (see --list)
//   node game/run_tests.js game/test_myfeature.js  your own suite file (written with test_lib.js), run like any other
// Options:  --jobs N   parallel suites (default: CPU cores - 1, at least 1)
//           --retries N  automatic retries of a failing suite (default 1; a suite that fails then passes is reported FLAKY)
//           --strict   treat FLAKY as a failure (exit 1)
//           --no-build skip build + harness (use the existing game/test_merged.html)
//           --minified  minify the harness's scripts and styles (tools/minify.js, as the itch.io, Pages, /play/ and artifact copies are) before the suites
//           --shots    write screenshots to game/shots_<suite>/ (off by default, they cost time)
//           --list     print the suites and exit
// Logs: game/test_logs/<suite>.log (+ <suite>.retryN.log), summary in game/test_logs/last_run.txt, timings in timings.json.
// Exit code: 0 all passed (flaky ones included unless --strict), 1 any real failure.
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const D = __dirname, LOGS = path.join(D, 'test_logs');

// name -> { file, group, est (seconds, only used for ordering the first time; real timings replace it), timeout (optional, seconds: raises --timeout for that suite) }
const SUITES = {
  smoke: { file: 'test_smoke.js', group: 'smoke', est: 25 },
  all_a: { file: 'test_all_a.js', group: 'all', est: 45 },
  all_b: { file: 'test_all_b.js', group: 'all', est: 20 },
  all_c: { file: 'test_all_c.js', group: 'all', est: 25 },
  all_d: { file: 'test_all_d.js', group: 'all', est: 45 },
  all_e: { file: 'test_all_e.js', group: 'all', est: 30 },
  v15: { file: 'test_v15.js', group: 'all', est: 35 },
  v16: { file: 'test_v16.js', group: 'all', est: 55 },
  v16b: { file: 'test_v16b.js', group: 'all', est: 45 },
  v17: { file: 'test_v17.js', group: 'all', est: 30 },
  v171_garden: { file: 'test_v171_garden.js', group: 'all', est: 35 },
  v171_tricks: { file: 'test_v171_tricks.js', group: 'all', est: 60 },
  v2_slots: { file: 'test_v2_slots.js', group: 'all', est: 70 },
  v2_breed: { file: 'test_v2_breed.js', group: 'all', est: 90 },
  v2_journal: { file: 'test_v2_journal.js', group: 'all', est: 80 },
  v2_town: { file: 'test_v2_town.js', group: 'all', est: 80 },
  v2_play: { file: 'test_v2_play.js', group: 'all', est: 70 },
  v21_genes: { file: 'test_v21_genes_node.js', group: 'all', est: 15 },
  copy: { file: 'test_copy_node.js', group: 'all', est: 2 },
  audio_sig: { file: 'test_audio_sig.js', group: 'all', est: 2 }, // v2.33.2: every place's resolved music matches mods/audio/sig_snapshot.json (plain node; full check: node mods/audio/check_wxmas.js)
  i18n: { file: 'test_i18n_node.js', group: 'all', est: 3 }, // v2.14 SPEC (V214.md 13): msg.js, glossaries, string tables, helper names
  v21_breed: { file: 'test_v21_breed.js', group: 'all', est: 15 },
  v21_journal: { file: 'test_v21_journal.js', group: 'all', est: 30 },
  v21_town: { file: 'test_v21_town.js', group: 'all', est: 20 },
  v21_home: { file: 'test_v21_home.js', group: 'all', est: 15 },
  // v2.4 Shop Day
  v24_shop: { file: 'test_v24_shop.js', group: 'all', est: 40 },
  v24_missions: { file: 'test_v24_missions.js', group: 'all', est: 30 },
  v24_guide: { file: 'test_v24_guide.js', group: 'all', est: 30 },
  v24_toys: { file: 'test_v24_toys.js', group: 'all', est: 45 },
  v24_art: { file: 'test_v24_art_node.js', group: 'all', est: 10 },
  // v2.5 (V25.md): seasons, festival art, breeds, festivals
  v25_seasons: { file: 'test_v25_seasons_node.js', group: 'all', est: 20 },
  v25_art: { file: 'test_v25_art_node.js', group: 'all', est: 10 },
  v25_breeds: { file: 'test_v25_breeds.js', group: 'all', est: 150, timeout: 500 }, // v2.12: 35 heads to tap through
  v25_festival: { file: 'test_v25_festival.js', group: 'all', est: 60 },
  v25_fixes_a: { file: 'test_v25_fixes_a.js', group: 'all', est: 40 }, // the owner's v2.4 fixes (V25.md 7b)
  v25_fixes_b: { file: 'test_v25_fixes_b.js', group: 'all', est: 40 },
  // v2.6 (V26.md): Halloween 2026 art, scenes, toys and the Pumpkin Patch Pop-up
  v26_art: { file: 'test_v26_art_node.js', group: 'all', est: 10 },
  v26_scenes: { file: 'test_v26_scenes_node.js', group: 'all', est: 20 },
  v26_toys: { file: 'test_v26_toys.js', group: 'all', est: 45 },
  v26_halloween: { file: 'test_v26_halloween.js', group: 'all', est: 60 },
  // v2.7 (V27.md): Home & Pack art, the playroom scene, house decorating and furniture, pack care, the Shelter Playroom
  v27_art: { file: 'test_v27_art_node.js', group: 'all', est: 10 },
  v27_scenes: { file: 'test_v27_scenes_node.js', group: 'all', est: 20 },
  v27_home: { file: 'test_v27_home.js', group: 'all', est: 60 },
  v27_pack: { file: 'test_v27_pack.js', group: 'all', est: 45 },
  v27_shelter: { file: 'test_v27_shelter.js', group: 'all', est: 45 },
  v27_mailbox: { file: 'test_v27_mailbox.js', group: 'all', est: 40 }, // v2.7 owner addition: Collect in the mailbox
  v27_review: { file: 'test_v27_review.js', group: 'all', est: 40 }, // v2.7 integration review fixes (coordinator)
  // v2.8 (V28.md): Winter & New Year art and scene dressing, the Japan scenery, core dates, the WINTER, NEW YEAR and FUJI HILL lanes
  v28_art: { file: 'test_v28_art_node.js', group: 'all', est: 10 },
  v28_scenes: { file: 'test_v28_scenes_node.js', group: 'all', est: 120 },
  v28_dates: { file: 'test_v28_dates_node.js', group: 'all', est: 5 }, // coordinator: wnAuto, festNow overrides, the wnTest / jpTest gates, v28Fields, section 1 data
  v28_japan: { file: 'test_v28_japan_node.js', group: 'all', est: 70 },
  v28_winter: { file: 'test_v28_winter.js', group: 'all', est: 60 },
  v28_newyear: { file: 'test_v28_newyear.js', group: 'all', est: 45 },
  v28_jp: { file: 'test_v28_jp.js', group: 'all', est: 45 },
  // v2.9 (V29.md): pack play and walks, photo mode, polish (and the combined missions + guide flow)
  v29_pack: { file: 'test_v29_pack.js', group: 'all', est: 60 },
  v210_roam: { file: 'test_v210_roam.js', group: 'all', est: 60 }, // v2.10 ROAM (V210.md)
  v211_breeds: { file: 'test_v211_breeds.js', group: 'all', est: 300, timeout: 750 }, // v2.11 BREEDS (V211.md 5.2): akita, spitz, pom
  v212_breeds: { file: 'test_v212_breeds.js', group: 'all', est: 260, timeout: 700 }, // v2.12 GENES (V212.md 3): the fourteen adopted, coats, litters, Labradoodle, the coat tab
  v211_cards: { file: 'test_v211_cards.js', group: 'all', est: 70 }, // v2.11 CARDS: Dog Cards (V211.md section 5.5)
  v29_photo: { file: 'test_v29_photo.js', group: 'all', est: 45 },
  v29_polish: { file: 'test_v29_polish.js', group: 'all', est: 45 },
  v29_flows: { file: 'test_v29_flows.js', group: 'all', est: 60 },
  v210_ball: { file: 'test_v210_ball.js', group: 'all', est: 60 }, // v2.10 (V210.md): free ball play where you are (BALL lane)
  v211_tokyo: { file: 'test_v211_tokyo.js', group: 'all', est: 150, timeout: 420 }, // v2.11 TRAVEL (V211.md 5.3): the Station, the ride, the Japan map, the Tokyo places
  v211_art_d: { file: 'test_v211_art_d_node.js', group: 'all', est: 30 }, // v2.11 TOKYO ART D (V211.md 5.4): Japan map, Shinkansen, Shibuya, Yoyogi, Asakusa, the town map's Station pin
  v211_art_e: { file: 'test_v211_art_e_node.js', group: 'all', est: 15 }, // v2.11 (V211.md 5.4): world E, the Tokyo Tower, Ueno and Odaiba scenes, eki stamps, lucky cat, Tokyo frame, items (TOKYO ART E)
  v215_places_art: { file: 'test_v215_places_art.js', group: 'all', est: 40 }, // v2.15 PLACE ART (V215.md 2, 6, 8.2, 12): world G, the eight new places, PawArt.FLOOR, the three walk strips
  'v215_gart-a': { file: 'test_v215_gart-a.js', group: 'all', est: 40 }, // v2.15 GROUND ART A (V215.md 8.2, 12, 13): park, dogpark, beach, hilltop, woods, river, pier 1600 wide under { v215 }, their FLOOR rows; old renders byte-identical
  'v215_gart-b': { file: 'test_v215_gart-b.js', group: 'all', est: 30 }, // v2.15 GROUND ART B (V215.md 5, 8.2, 12, 13): yard, house, Kibble Corner, square, fujihill deep under { v215 }, their FLOOR rows; old renders byte-identical
  v29_review: { file: 'test_v29_review.js', group: 'all', est: 40 }, // v2.9 integration review fixes (coordinator)
  v211_dogs: { file: 'test_v211_dogs_node.js', group: 'all', est: 660, timeout: 1200 }, // v2.11 BREED ART (V211.md 5.2): akita, spitz, pom, afghan, dane, mastiff, gsd and the three Tokyo bandanas
  v212_dogs: { file: 'test_v212_dogs_node.js', group: 'all', est: 1650, timeout: 2700 }, // v2.12 ART A-D (V212.md 5): the fourteen new breeds in every pose, age, facing and outfit
  v212_lines: { file: 'test_v212_lines_node.js', group: 'all', est: 3 }, // v2.12 LINES (V212.md 4): every per-breed table has all 35 keys
  v213_faces: { file: 'test_v213_faces_node.js', group: 'all', est: 120, timeout: 600 }, // v2.13 ART A + B (V213.md 3, 6): every expression on every breed, age, ok pose, facing and a set of outfits
  v213_neck: { file: 'test_v213_neck_node.js', group: 'all', est: 170, timeout: 600 }, // v2.13 NECK (V213.md 5): every head on its body, 35 breeds, every pose, adult and puppy, expressions that tilt the head, mixes (5.1)
  v213_expr: { file: 'test_v213_expr.js', group: 'all', est: 60 }, // v2.13 EX (V213.md 4): expressions in play, personality, photo picker
  v215_migrate: { file: 'test_v215_migrate.js', group: 'all', est: 115 }, // v2.15 stubs (V215.md 9, 16): old saves in every place key load with the v2.15 map off and on, v215Fields
  v215_map: { file: 'test_v215_map.js', group: 'all', est: 120 }, // v2.15 MAP (V215.md 2-4, 16): 25 building buttons, the travel walk, stickers, the labels switch, captions in every language
  v215_places: { file: 'test_v215_places.js', group: 'all', est: 90 }, // v2.15 (V215.md 5, 6, 16): the storefronts (MAP lane); the Training Ground, the pool and the run gates (ACTIVITIES lane)
  v215_tracks: { file: 'test_v215_tracks.js', group: 'all', est: 120 }, // v2.15 ACTIVITIES (V215.md 6.3, 7, 16): the three run tracks as routes and places, the carousel, the run gates, the six treasures, the care notes, the 7-day income sim
  v215_ground: { file: 'test_v215_ground.js', group: 'all', est: 150 }, // v2.15 GROUND (V215.md 8, 16): every grOn place, 4 dogs x 120 simulated s on the deep floor, the camera, petting, ball play, photo mode, the systems on a deep floor
  v215_items: { file: 'test_v215_items_node.js', group: 'all', est: 30 }, // v2.15 ITEM ART (V215.md 6.2, 6.3): the seven item icons (Doggy Life Vest, six treasures) are real art; the Sunflower Collar, Sailor Cap and Life Vest on the dogs
  // v2.2 phone suites: `node game/run_tests.js phone` (not part of `all`, which stays the desktop regression set)
  phone_legacy: { file: 'test_phone.js', group: 'phone', est: 90 },
  phone_shell: { file: 'test_phone_shell.js', group: 'phone', est: 40 },
  v216_first_week: { file: 'test_v216_first_week.js', group: 'all', est: 150 },
  v2171_market: { file: 'test_v2171_market.js', group: 'all', est: 160, timeout: 900 }, // v2.17.1 Festive Market (V2171.md): the windows, the place and tent, the stall sheets, buying, kept after closing, no festive items in normal shops, phone
  v217_dog_days: { file: 'test_v217_dog_days.js', group: 'all', est: 200 }, // v2.17 Dog Days (V217.md): the daily wish, the Bond track, the diary, the sticker book, the letters // v2.16 First Week (V216.md): Bond thresholds and migration, the first-day guide, the calendars, the wish, the phone dock
  v218_fun_fair: { file: 'test_v218_fun_fair.js', group: 'all', est: 300, timeout: 1200 }, // v2.18 Fun Fair (V218.md): the eight games, the caps, the stall, the photo contest, the stickers, the phone layout
  ff_map: { file: 'test_ff_map.js', group: 'all', est: 120, timeout: 900 }, // v2.32.1 "Where is the Fun Fair?": the Fun Fair sign on the town map, its sheet (where each game is, Go, Opens at level N), notebook Show me, the place in the guide card and unlock lines
  v2182_news: { file: 'test_v2182_news.js', group: 'all', est: 120, timeout: 600 }, // v2.18.2 What's new in town (49c_news.js): once per id, not after a reload, new saves skip, never on the guide, fits everywhere
  v2193_puppy: { file: 'test_v2193_puppy.js', group: 'all', est: 120, timeout: 600 }, // v2.19.3 Puppy start (V2193.md): 3-month starters (desktop + iPhone 15), the first day with a puppy, puppy-doable missions and wishes, the old-save migration table, no birthday from the shift
  v224_worker: { file: 'test_v224_worker.js', group: 'all', est: 5 }, // v2.24 Kind shop part 3 (V224.md 4, 8.7): the Worker's /shop/* routes on a local D1, Stripe faked: catalog, checkout, the webhook signature, purchases, refunds, owned, the Founding Friend flag
  v227_projects: { file: 'test_v227_projects.js', group: 'all', est: 120, timeout: 600 }, // v2.27 Town projects (V227.md 7): migration, paying in, the 2-day build and the letter, reload, the builds, desktop + 360x640 phone fit, no tap overlap
  promo: { file: 'test_promo.js', group: 'all', est: 120, timeout: 600 }, // v2.25.5 Gift codes (PROMO.md): migration, the box in Settings and the phone menu, the guest line, the card and letter, items, treats and coins once, the error lines, restore on a fresh device, phone 360x640, reduce motion
  promo_worker: { file: 'test_promo_worker.js', group: 'all', est: 3 }, // v2.25.5 Gift codes (PROMO.md): the Worker's /promo/* routes on a local D1: once per account, the cap, the window, unique codes and batches, races for the last slot, rate limits, one generic error, the coin ceiling, /promo/mine
  test_gate: { file: 'test_test_gate.js', group: 'all', est: 5 }, // 18 Nov 2026: the password gate of the test copy at test.doodledoggo.app (tools/test_gate.mjs, tools/cf_test.js), in Node and Miniflare
  v224_shop: { file: 'test_v224_shop.js', group: 'all', est: 180, timeout: 600 }, // v2.24 Kind shop (V224.md 8, items 1-6 and 9): migration, SHOP_LIVE off, coin buys and the feet slot, granting and refunds, the Supporter perks, the comfort tools, the phone sheet and confirm sheet at 360x640
  v226_visitors: { file: 'test_v226_visitors.js', group: 'all', est: 120, timeout: 600 }, // v2.26 Yard visitors (V226.md 7): migration, a visit after time away, rare gates, the book, gift caps, the 4 toys, phone 360x640
  yard_spacing: { file: 'test_yard_spacing.js', group: 'all', est: 300, timeout: 900 }, // v2.33 fix batch (overlap review S3, S4): yard decorations at least 60% in sight with 0-36 out through every path at four sizes, the yard visitor clear of them, the one-time tidy of a piled old save (S.hoTidy)
  v223_coats: { file: 'test_v223_coats.js', group: 'all', est: 120, timeout: 600 }, // v2.23 Coat pick (V223.md): the starter's colour and eyes on the adoption card and the Shelter list, the table against PawGenes, reload, desktop + iPhone 13 layout
  wardrobe_tidy: { file: 'test_wardrobe_tidy.js', group: 'all', est: 60 }, // Tidy wardrobe: slot tabs, equal tiles, the worn tick, "new!", desktop + 390 / 360 phones
  coin_juice: { file: 'test_coin_juice.js', group: 'all', est: 120, timeout: 600 }, // v2.25.2 Shiny coins (54_coinfly.js): one coin per walk result and mission to the visible counter (desktop + 360x640), the roll-up ends on S.coins, reduce motion, rapid gains, mid-flight close
  juice: { file: 'test_juice.js', group: 'all', est: 150, timeout: 700 }, // v2.25.3 Happy meters (54_coinfly.js): coin sources (mail, chest, dig, Fun Fair), one merged Bond heart, one XP star (none at the cap), level-ups keep their card, taps pass through, reduce motion; desktop + 360x640
  v225_welcome: { file: 'test_v225_welcome.js', group: 'all', est: 120, timeout: 600 }, // v2.25 Glad you're back (V225.md, 53_welcome.js): migration, the While you were out page and its gift, the welcome-back letter, days played and its gifts, the tomorrow line, the fit at 360x640
  v2291_balance: { file: 'test_v2291_balance.js', group: 'all', est: 60, timeout: 300 }, // v2.29.1 Balance follow-ups (V2291.md): the free swap draws home missions, the tomorrow line shows the town project, the cap line points at projects and the Visitors Book, the Boutique Kind shop row, Gerald's Square pointer
  v230_together: { file: 'test_v230_together.js', group: 'all', est: 150, timeout: 620 }, // v2.30 Better together (V230.md 8): the invite gift (guest waits, cloud save brings it, the inviter's letters), the bandana, the town goal sheet, counting, the gift, phone fit
  v230_worker: { file: 'test_v230_worker.js', group: 'all', est: 3 }, // v2.30 Better together (V230.md 2, 6): the Worker's /invite/* and /town/goal routes on a local D1
  letters: { file: 'test_letters.js', group: 'all', est: 120, timeout: 620 }, // v2.32 A letter from your dog (V232_letters.md 7): off before the launch, the Settings row, on / pending / on / off / stopped, the sample letter, the offer card's timing, the save's notes, phone fit
  letters_worker: { file: 'test_letters_worker.js', group: 'all', est: 5 }, // v2.32 A letter from your dog (V232_letters.md 7): the Worker's /letters routes and its cron on a local D1, Resend faked: the gate, double opt-in, tokens, one letter a week, caps and backlog, away weeks, snapshots, the hook, deletion
  v233_worker: { file: 'test_v233_worker.js', group: 'all', est: 5 }, // v2.33 Helping paws (V233.md 2, 13): the Worker's friend_acts on a local D1: the gate shut = v2.32, the help kinds and sleepovers, limits, sent flags, the snapshot's hp, the inbox's acts and old copies, the claim, remove/block/leave/tidy/30 days
  sec_worker: { file: 'test_sec_worker.js', group: 'all', est: 1 }, // account safety (2 Dec 2026, V224.md 4.5): reset-code limits per email, IPv6 /64 keys, the Origin check, deletion deletes, mail budgets, the email check, sign-in work, guest clean-up, masked emails, 60-day logins, Log out on all devices
  v233_helps: { file: 'test_v233_helps.js', group: 'all', est: 660, timeout: 840 }, // v2.33 Helping paws (V233.md 13): the game half against a cloud mock with and without hp (game/fr_mock.js): the gate, the migration, the snapshot's hp, ?hp=1 and the claim; parts 2-4 add the helps, sleepovers, stickers and the phone layout
  v234_nicecity: { file: 'test_v234_nicecity.js', group: 'all', est: 240, timeout: 900 }, // v2.34 Nice City (V234.md 10): the words (plain node), the migration, the tables, the place on every date and beside a market, the level-5 lock, buying, toys, letters, phone; G is the Kind shop pack (part D)
  v235_quiet: { file: 'test_v235_quiet.js', group: 'all', est: 600, timeout: 1500 }, // v2.35 Quiet time (V235.md 11): migration, the entry points, the running screen and the hold, the real-time clock, the gift and its cap, the dreams and the Dream Jar, the news and the words, phone 360 x 640
  quiet_audio: { file: 'test_quiet_audio.js', group: 'all', est: 420, timeout: 1300 }, // v2.35.2 quiet time music on a locked screen (62b_quietaudio.js): the loop in one <audio> element, the live music hushed, Media Session, pause / go on / wake up, the end with the screen on and off, music off, the fallback, the phone note; the fix round: a system pause, Another at once, twenty runs, a slow CPU, the start sheet's switch
  sec_client: { file: 'test_sec_client.js', group: 'all', est: 120, timeout: 600 }, // security round (Dec 2026): odd dog ids, names, keys and counts from a save on this device, a save code and the cloud stay data; Stripe Checkout only; Log out on all devices
  pack_spacing: { file: 'test_pack_spacing.js', group: 'all', est: 1350, timeout: 2100 }, // 24 Nov 2026 (the owner: no overlapping): idle dogs never on top of each other: packs of 3 and 5, 0 and 20 decorations, 360x640, 390x844 and 1280x720, every 2 s for 40 s (37_roam.js pack spacing), and a friend's yard with 3 and 5 dogs (50_friends.js frLayout); overlap review S2: no resting dog over the mailbox or the door on the deep yard at four sizes (37_roam.js RM.keep)
  v233_overlap: { file: 'test_v233_overlap.js', group: 'all', est: 150, timeout: 420 }, // v2.33 overlap review S5 / S6: a toast on a visit starts under the Help out strip (3 phone sizes, en de th ja); a speech bubble keeps off the visit wish bubble and a sleepover guest's tag
  v229_story: { file: 'test_v229_story.js', group: 'all', est: 300, timeout: 620 }, // v2.29 Story mode parts 1-2 (chapters 3-8, big moments, the frame, the old-save catch-up of all 8) (V229.md, 57_scenes.js + 57b_story.js): migration and the catch-up, tasks from real actions, rewards once, scenes once then Memories, Skip at 3 s, Motion off, no stacking, the fit at 360x640
  v2192_rhythm: { file: 'test_v2192_rhythm.js', group: 'all', est: 90, timeout: 600 }, // Daily rhythm (docs/design/daily-rhythm.md): one mission a Japan day, 40 coins and a stamp, the swap, walks 6+ at half, daily bonuses on the Japan day, GAME_SEC, old saves
  v221_breeds: { file: 'test_v221_breeds.js', group: 'all', est: 120, timeout: 700 }, // v2.21 SPEC + GENES/LINES (V221.md): the five new breeds' genes and tables, the gate off and on, the art check
  v221_dogs: { file: 'test_v221_dogs_node.js', group: 'all', est: 650, timeout: 1800 }, // v2.21 ART A + B (V221.md 5): the five new breeds in every pose, age, facing, outfit, coat, wet and expression, mixes both ways, heads on bodies, the older 35 spot-checked against v2184-base
  v220_missions: { file: 'test_v220_missions.js', group: 'all', est: 90, timeout: 600 }, // v2.20 Missions v2 (V220.md): save fields and backfill, little helps, the treat pouch, the swap on any row, the tabs; parts C-F add theirs
  share_dog: { file: 'test_share_dog.js', group: 'all', est: 150, timeout: 600 }, // v2.31 Share my dog (58_share.js): the share picture in two sizes, the sheet, Share this moment, photo mode 1080x1350, several breeds
  a2hs: { file: 'test_a2hs.js', group: 'all', est: 120, timeout: 600 }, // Home screen tip (59_a2hs.js): only the site copy on a phone or tablet, from day 2 at a calm moment, once a week, never after No thanks, the Android prompt, the iOS steps, old saves
  v228_stories: { file: 'test_v228_stories.js', group: 'all', est: 120, timeout: 600 }, // v2.28 Stories and stars (V228.md): migration incl. old Bond 10+ saves, the star math, keepsakes once, the paced story steps and letters, the postcard on three screens, 360x640
  v222_levels: { file: 'test_v222_levels.js', group: 'all', est: 120, timeout: 600 }, // v2.22 Town levels (V222.md): part A core: old saves start as in 5.2, the no-relock sweep, the floor proof, XP sources and caps, milestones, the stars past 20, the pace table
  v219_friends: { file: 'test_v219_friends.js', group: 'all', est: 670, timeout: 900 }, // v2.19 Friends parts 2-5 (V219.md 3-6, 8): codes, the sheet, the yard snapshot, visits, gifts, the walk together
  v2191_runner: { file: 'test_v2191_runner.js', group: 'all', est: 200, timeout: 480 }, // v2.19.1 the walk runner: followers duck, no sniff pause, the four power-ups (o._forcePower)
  wm_review: { file: 'test_wm_review.js', group: 'all', est: 90, timeout: 600 }, // Winter Market 2026 code review fixes (docs/design/winter-market.md): market roam, market balls, caps, buys, stalls, warm wear
  v2183_connect: { file: 'test_v2183_connect_node.js', group: 'all', est: 900, timeout: 1800 }, // v2.18.3 All in one piece: every dog one piece, every leg, ear, tail and head attached, no noodle legs (dogs/connect_check.js), 35 breeds, every pose, age, frame, dry, wet and outfits
  cloud: { file: 'test_cloud.js', group: 'phone', est: 60 },
  worker: { file: 'test_worker.js', group: 'phone', est: 5 }, // v2.8.1: the Cloudflare Worker (node + Miniflare, local D1)
  site: { file: 'test_site.js', group: 'phone', est: 300, timeout: 900 }, // v2.8.2: the doodledoggo.app introduction site and its reset page (Miniflare, desktop + iPhone 15)
  phone_home: { file: 'test_phone_home.js', group: 'phone', est: 60 },
  phone_town: { file: 'test_phone_town.js', group: 'phone', est: 70 },
  phone_v215_map: { file: 'test_phone_v215_map.js', group: 'phone', est: 60 }, // v2.15 MAP (V215.md 11): 44 px taps, 15 px text, long-press names, tap travels, the sheet pan
  phone_journal: { file: 'test_phone_journal.js', group: 'phone', est: 35 },
  phone_puppy: { file: 'test_phone_puppy.js', group: 'phone', est: 35 },
  phone_walk: { file: 'test_phone_walk.js', group: 'phone', est: 110 },
  phone_skill: { file: 'test_phone_skill.js', group: 'phone', est: 150 },
  // v2.3 "Cozy Phones"
  account: { file: 'test_account.js', group: 'phone', est: 240, timeout: 500 }, // v2.8: about 230 s alone, more under load (its own watchdog is 480 s)
  itch_build: { file: 'test_itch_build.js', group: 'all', est: 40 }, // the itch.io copy has no dev button or panel (tools/itch.js)
  phone_occl_home: { file: 'test_phone_occl_home.js', group: 'phone', est: 60 },
  phone_occl_play: { file: 'test_phone_occl_play.js', group: 'phone', est: 60 },
  phone_ground: { file: 'test_phone_ground.js', group: 'phone', est: 120, timeout: 600 }, // v2.14.1: the scene's ground runs on under the place buttons to the dock (no bare band), 6 sizes
  phone_v24_shop: { file: 'test_phone_v24_shop.js', group: 'phone', est: 40 }, // v2.4
  phone_v24_guide: { file: 'test_phone_v24_guide.js', group: 'phone', est: 40 },
  phone_v222_levels: { file: 'test_phone_v222_levels.js', group: 'phone', est: 120, timeout: 400 * Math.max(1, (process.env.PAW_LANGS || 'en,de').split(',').length / 2) }, // v2.22 Town levels on phones (V222.md 7.1): the HUD star's 44 px box on row 1, no wrap with 1 and 5 dogs and a title, the sheet and the card fit (en, de; PAW_LANGS=de,fr,... for the v2.22 fit check in every language)
  phone_v25_festival: { file: 'test_phone_v25_festival.js', group: 'phone', est: 60 }, // v2.5
  phone_v25_fixes_a: { file: 'test_phone_v25_fixes_a.js', group: 'phone', est: 40 },
  phone_v25_fixes_b: { file: 'test_phone_v25_fixes_b.js', group: 'phone', est: 40 },
  phone_v26_halloween: { file: 'test_phone_v26_halloween.js', group: 'phone', est: 60 }, // v2.6
  phone_v27_home: { file: 'test_phone_v27_home.js', group: 'phone', est: 60 }, // v2.7 Home & Pack (V27.md)
  phone_v27_pack: { file: 'test_phone_v27_pack.js', group: 'phone', est: 45 },
  phone_v27_shelter: { file: 'test_phone_v27_shelter.js', group: 'phone', est: 45 },
  phone_v27_mailbox: { file: 'test_phone_v27_mailbox.js', group: 'phone', est: 40 },
  phone_v28_winter: { file: 'test_phone_v28_winter.js', group: 'phone', est: 60 }, // v2.8 (V28.md section 9): WINTER, with the NEW YEAR and FUJI HILL phone parts
  phone_v29_pack: { file: 'test_phone_v29_pack.js', group: 'phone', est: 50 }, // v2.9 (V29.md)
  phone_v210_ball: { file: 'test_phone_v210_ball.js', group: 'phone', est: 60 },
  phone_v210_roam: { file: 'test_phone_v210_roam.js', group: 'phone', est: 50 }, // v2.10 ROAM (V210.md)
  phone_v215_places: { file: 'test_phone_v215_places.js', group: 'phone', est: 80 }, // v2.15 ACTIVITIES (V215.md 6, 11, 16): the Training Ground on phones: the 64 px Go! button in the thumb zone, 44 px taps, 15 px text, no sideways scroll
  phone_v215_ground: { file: 'test_phone_v215_ground.js', group: 'phone', est: 70 }, // v2.15 GROUND (V215.md 11, 16): the wide-place camera on phones, look chips, drag vs tap, the crop, 44 px, no sideways scroll
  phone_v211_cards: { file: 'test_phone_v211_cards.js', group: 'phone', est: 50 }, // v2.11 CARDS: Dog Cards on phones (V211.md section 5.5)
  phone_v213_expr: { file: 'test_phone_v213_expr.js', group: 'phone', est: 50 }, // v2.13 EX: expressions and the photo face picker on phones (V213.md 4)
  phone_v211_tokyo: { file: 'test_phone_v211_tokyo.js', group: 'phone', est: 280 }, // v2.11 TRAVEL (V211.md 5.3): the Japan map, the ride, the Tokyo places on phones
  phone_v29_photo: { file: 'test_phone_v29_photo.js', group: 'phone', est: 45 },
  phone_v29_polish: { file: 'test_phone_v29_polish.js', group: 'phone', est: 45 },
  // v2.14 (V214.md 13): every language and the pseudo-locales. i18n_smoke is on its own (not in `all`): node game/run_tests.js i18n_smoke
  // (PAW_LANGS=ja,de picks languages, PAW_I18N_PARTIAL=1 lists misses instead of failing); i18n_phone is in the `phone` group (PAW_I18N_STRICT=1)
  i18n_smoke: { file: 'test_i18n_smoke.js', group: 'i18n', est: 420, timeout: 1500 },
  i18n_phone: { file: 'test_i18n_phone.js', group: 'phone', est: 150, timeout: 900 },
  i18n_bubble: { file: 'test_i18n_bubble.js', group: 'phone', est: 420, timeout: 1600 }, // v2.14.1 owner fix: a speech bubble never covers the speaking dog's head (every language, 390 / 684 px embeds, desktop)
  // v2.14 FIT AUDIT (docs/i18n/coord/FIT.md): does every language fit every menu, window and box, at every size. Own group `fit` (not in `all`/`phone`):
  // node game/run_tests.js i18n_fit site_fit --jobs 3   (PAW_LANGS, PAW_FIT_SIZES, PAW_FIT_REPORT_ONLY=1; they run their own parallel browsers, --jobs sets how many)
  i18n_fit: { file: 'test_i18n_fit.js', group: 'fit', est: 1500, timeout: 5400 },
  site_fit: { file: 'test_site_fit.js', group: 'fit', est: 900, timeout: 3600 },
  v215_env: { file: 'test_v215_env.js', group: 'all', est: 25 }, // v2.15 MAP ART (V215.md 16): the map and the v2.15 scenes x seasons x festivals, old renders byte for byte
};
// extra aliases: `all_*` is the same as `all`; `test_all` = the four+ shards of the old test_all.js
const ALIAS = { test_all: ['all_a', 'all_b', 'all_c', 'all_d', 'all_e'], 'test_v15': ['v15'], 'test_v16': ['v16'], 'test_v16b': ['v16b'], 'test_v17': ['v17'], 'test_v171_garden': ['v171_garden'], 'test_v171_tricks': ['v171_tricks'], 'test_v2_slots': ['v2_slots'], 'test_v2_breed': ['v2_breed'], 'test_v2_journal': ['v2_journal'], 'test_v2_town': ['v2_town'], 'test_v2_play': ['v2_play'], 'test_v21_genes_node': ['v21_genes'], 'test_copy_node': ['copy'], 'test_v21_breed': ['v21_breed'], 'test_v21_journal': ['v21_journal'], 'test_v21_town': ['v21_town'], 'test_v21_home': ['v21_home'] };

const argv = process.argv.slice(2); const opt = { jobs: Math.max(1, os.cpus().length - 1), retries: 1, strict: false, build: true, shots: false, timeout: 420 }; const names = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--jobs' || a === '-j') opt.jobs = Math.max(1, parseInt(argv[++i], 10) || 1);
  else if (a.startsWith('--jobs=')) opt.jobs = Math.max(1, parseInt(a.slice(7), 10) || 1);
  else if (a === '--retries') opt.retries = Math.max(0, parseInt(argv[++i], 10) || 0);
  else if (a === '--timeout') opt.timeout = parseInt(argv[++i], 10) || 420;
  else if (a === '--strict') opt.strict = true;
  else if (a === '--no-build') opt.build = false;
  else if (a === '--minified') opt.minified = true;
  else if (a === '--shots') opt.shots = true;
  else if (a === '--list') { Object.entries(SUITES).forEach(([k, v]) => console.log(k.padEnd(8), v.group.padEnd(6), v.file)); process.exit(0); }
  else if (a === '-h' || a === '--help') { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 14).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(0); }
  else names.push(a);
}
if (!names.length) { console.error('usage: node game/run_tests.js smoke | all | <suite names...> [--jobs N] [--retries N] [--strict] [--no-build] [--minified] [--shots] [--list]'); process.exit(2); }
let list = [];
for (const n of names) {
  if (n === 'all') list.push(...Object.keys(SUITES).filter((k) => SUITES[k].group === 'all'));
  else if (n === 'phone') list.push(...Object.keys(SUITES).filter((k) => SUITES[k].group === 'phone'));
  else if (n === 'fit') list.push(...Object.keys(SUITES).filter((k) => SUITES[k].group === 'fit'));
  else if (n === 'smoke') list.push('smoke');
  else if (ALIAS[n]) list.push(...ALIAS[n]);
  else if (SUITES[n]) list.push(n);
  else if (/\.js$/.test(n) && (fs.existsSync(path.resolve(n)) || fs.existsSync(path.join(D, n)))) { // an ad-hoc suite file (your own feature test written with test_lib.js)
    const file = fs.existsSync(path.resolve(n)) ? path.resolve(n) : path.join(D, n), key = path.basename(n, '.js').replace(/^test_/, ''); SUITES[key] = { file, group: 'adhoc', est: 60 }; list.push(key);
  } else { console.error('unknown suite: ' + n + '  (try --list)'); process.exit(2); }
}
list = [...new Set(list)];

fs.mkdirSync(LOGS, { recursive: true });
let NODE_PATH = process.env.NODE_PATH; if (!NODE_PATH) { try { NODE_PATH = cp.execSync('npm root -g', { encoding: 'utf8' }).trim(); } catch (e) { NODE_PATH = ''; } }
const env = Object.assign({}, process.env, { NODE_PATH, PAW_JOBS: String(opt.jobs) }, opt.shots ? { PAW_SHOTS: '1' } : {}); // PAW_JOBS: the suites that run their own parallel browsers (i18n_fit, site_fit)
const t0 = Date.now(); const sec = (ms) => (ms / 1000).toFixed(1) + 's';

function sh(cmd, args, label) {
  const r = cp.spawnSync(cmd, args, { cwd: path.join(D, '..'), encoding: 'utf8', env });
  if (r.status !== 0) { console.error(`${label} FAILED\n${(r.stdout || '') + (r.stderr || '')}`); process.exit(1); }
  return (r.stdout || '').trim();
}
if (opt.build) {
  const s = Date.now(); const a = sh('node', ['game/build.js'], 'build'), b = sh('node', ['game/harness.js', 'merged'], 'harness merged');
  console.log(`build: ${a} | harness merged: ${b} (${sec(Date.now() - s)})`);
  if (opt.minified) { // v2.14 PERF: the same per-block esbuild pass as the shipped copies; a missing esbuild is a failure here, not a warning
    const h = path.join(D, 'test_merged.html'), r = require('../tools/minify.js').minifyHtml(fs.readFileSync(h, 'utf8'));
    if (r.skipped) { console.error('--minified: esbuild not found (npm i -g esbuild@0.24.0)'); process.exit(1); }
    fs.writeFileSync(h, r.html); console.log(`minified game/test_merged.html: ${(r.before / 1e6).toFixed(2)} -> ${(r.after / 1e6).toFixed(2)} MB (${r.blocks} blocks)`);
  }
} else if (opt.minified) { console.error('--minified needs the build (drop --no-build)'); process.exit(2); } else if (!fs.existsSync(path.join(D, 'test_merged.html'))) { console.error('game/test_merged.html is missing: run without --no-build'); process.exit(1); }

// longest suite first (timings from the previous run) so the parallel schedule finishes together
let hist = {}; try { hist = JSON.parse(fs.readFileSync(path.join(LOGS, 'timings.json'), 'utf8')); } catch (e) { hist = {}; }
const est = (n) => hist[n] || SUITES[n].est; list.sort((a, b) => est(b) - est(a));

function runOne(name, attempt) {
  return new Promise((resolve) => {
    const log = path.join(LOGS, name + (attempt ? `.retry${attempt}` : '') + '.log'); const out = fs.openSync(log, 'w'); const s = Date.now();
    const child = cp.spawn('node', [path.resolve(D, SUITES[name].file)], { cwd: D, env, stdio: ['ignore', out, out], detached: true });
    let killed = false; const kt = setTimeout(() => { killed = true; try { process.kill(-child.pid, 'SIGKILL'); } catch (e) { /* gone */ } }, Math.max(opt.timeout, SUITES[name].timeout || 0) * 1000); // a suite with its own longer watchdog (account) gets the runner's time to match
    child.on('exit', (code) => {
      clearTimeout(kt); try { fs.closeSync(out); } catch (e) { /* closed */ }
      try { process.kill(-child.pid, 'SIGKILL'); } catch (e) { /* no stragglers */ } // chromium leftovers
      const txt = fs.readFileSync(log, 'utf8'); const pass = code === 0 && !killed && /ALL OK/.test(txt);
      const bad = txt.split('\n').filter((l) => /^\s*FAIL |^CRASH|^FAILED|Error:/.test(l)).slice(0, 4).map((l) => l.trim().slice(0, 220));
      if (killed) bad.unshift(`TIMEOUT after ${Math.max(opt.timeout, SUITES[name].timeout || 0)}s`);
      if (!pass && !bad.length) bad.push(`exit code ${code}, see ${path.relative(process.cwd(), log)}`);
      const checks = (txt.match(/^\s+ok\s/gm) || []).length, nfail = (txt.match(/^\s+FAIL\s/gm) || []).length;
      resolve({ name, attempt, pass, secs: (Date.now() - s) / 1000, bad, log, checks, nfail });
    });
  });
}
async function runSuite(name) {
  const tries = []; let r = await runOne(name, 0); tries.push(r);
  for (let a = 1; !r.pass && a <= opt.retries; a++) { console.log(`  retry ${name} (attempt ${a + 1}) after: ${r.bad[0] || 'failure'}`); r = await runOne(name, a); tries.push(r); }
  const first = tries[0]; const status = first.pass ? 'PASS' : r.pass ? 'FLAKY' : 'FAIL';
  const res = { name, status, secs: tries.reduce((s, x) => s + x.secs, 0), lastSecs: r.secs, checks: r.checks, bad: first.bad, tries: tries.length, log: path.relative(process.cwd(), (status === 'FLAKY' ? first : tries[tries.length - 1]).log) };
  console.log(`  ${status.padEnd(5)} ${name.padEnd(7)} ${sec(r.secs * 1000)}${tries.length > 1 ? ` (${tries.length} attempts)` : ''}`);
  return res;
}
(async () => {
  console.log(`running ${list.length} suite(s) with ${opt.jobs} parallel job(s): ${list.join(', ')}`);
  const results = []; const queue = list.slice(); let running = 0;
  await new Promise((done) => {
    const next = () => {
      if (!queue.length && !running) return done();
      while (running < opt.jobs && queue.length) { const n = queue.shift(); running++; runSuite(n).then((r) => { results.push(r); running--; next(); }); }
    };
    next();
  });
  const wall = Date.now() - t0; results.sort((a, b) => list.indexOf(a.name) - list.indexOf(b.name));
  for (const r of results) if (r.status !== 'FAIL' || true) hist[r.name] = Math.round(r.lastSecs);
  try { fs.writeFileSync(path.join(LOGS, 'timings.json'), JSON.stringify(hist, null, 1)); } catch (e) { /* ro */ }
  const lines = ['', 'suite     result  time     checks  first failure lines', '-'.repeat(78)];
  for (const r of results) {
    lines.push(`${r.name.padEnd(9)} ${r.status.padEnd(7)} ${sec(r.lastSecs * 1000).padEnd(8)} ${String(r.checks).padEnd(7)} ${r.status === 'PASS' ? '' : r.bad[0] || ''}`);
    if (r.status !== 'PASS') { r.bad.slice(1).forEach((b) => lines.push(' '.repeat(34) + b)); lines.push(' '.repeat(34) + 'log: ' + r.log); }
  }
  const nFail = results.filter((r) => r.status === 'FAIL').length, nFlaky = results.filter((r) => r.status === 'FLAKY').length;
  lines.push('-'.repeat(78), `${results.length - nFail - nFlaky} passed, ${nFlaky} flaky, ${nFail} failed | wall ${sec(wall)} | sum of suites ${sec(results.reduce((s, r) => s + r.lastSecs * 1000, 0))} | jobs ${opt.jobs}`);
  if (nFlaky) lines.push('FLAKY = failed once, passed on retry. The log shown is the FIRST (failing) attempt; the passing retry is <suite>.retry1.log. and fix the wait/pin that is missing.');
  const txt = lines.join('\n'); console.log(txt); try { fs.writeFileSync(path.join(LOGS, 'last_run.txt'), txt + '\n'); } catch (e) { /* ro */ }
  process.exit(nFail || (opt.strict && nFlaky) ? 1 : 0);
})();
