# Thai (th) style guide and glossary

Doodle Doggo v2.14 "Hello in Every Language". Source language: English. Data file: `game/i18n/glossary/th.json`. The tables below match the JSON; change both together. Anything marked TODO(native) needs a native speaker's check.

## 1. Tone

- Cozy, kind, simple, playful. Nothing bad ever happens: no ป่วย, ตาย, หลงทาง, no scolding.
- The joke is the crude crayon dogs. Thai humour loves น่ารักแบบบ้าๆ (silly-cute) and ขี้เหร่แต่น่ารัก (ugly but cute). Keep the dogs proud of their wobbly drawing.
- Adapt jokes. Dog sounds: โฮ่ง (woof), ง่ำ (nom). Thai pet culture uses น้อง for pets (น้องหมา, น้องโมจิ), which sets the warm tone by itself.
- Readers include children: everyday words, short sentences. Avoid formal Sanskrit-heavy words (ใช้ ให้อาหาร not ป้อนโภชนาหาร).

## 2. Register and address

**Choice: neutral UI with no ค่ะ/ครับ; the dogs use เรา.**

| Who speaks | Register | Example |
|---|---|---|
| UI, buttons, system lines, lessons | neutral, friendly, no gendered particle | 「ให้อาหารแล้ว」「บันทึกแล้ว」「แตะ ให้อาหาร แล้วเลือกอาหาร」 |
| Dogs | casual, first person เรา, soft particles นะ / จ้ะ / เลย, the breed's personality | ชิบะ: 「โซฟานี่เป็นของเราแล้ว เราตัดสินใจแล้ว」 โกลเด้น: 「โซฟา! พรม! โคมไฟ! รักบ้านนี้ที่สุด!」 |
| Gerald the duck | casual, know-it-all, เรา, may end with นะ | 「เราชื่อเจอรัลด์ อยู่ริมแม่น้ำ รู้ทุกเรื่องเลยนะ เดี๋ยวพาเที่ยว」 |
| Mrs. Plum, families, Dr. Paws | polite with นะคะ / นะครับ by the character's sex (Mrs. Plum: ค่ะ; Dr. Paws: ครับ), warm | คุณป้าพลัม: 「ป๊อปอัปไร่ฟักทองเปิดแล้วนะคะ แวะมาเล่นกันนะ」 |

Why: ค่ะ/ครับ mark the speaker's sex, so a gender-free UI can't use them; neutral sentences read as friendly in apps and games. เรา is gender-neutral and cute for the dogs (ผม/ฉัน/หนู all carry sex or age).

- Address: drop the pronoun, or use เธอ only when needed in dog lines. Never คุณ in dog lines (too distant), never มึง/กู.
- Buttons: a short verb or noun: ให้อาหาร, เดินเล่น, เล่น, ดูแล, รับเลี้ยง, กลับ, ปิด, ตกลง. Confirm buttons: ใช่ / ไม่.

## 3. UI conventions

- **No full stops.** Thai ends a sentence with a space (or a line end). Use a space between sentences: 「บันทึกแล้ว แล้วเจอกันพรุ่งนี้」.
- No spaces between words; spaces separate phrases and sentences. Put a space before and after Latin words and numbers: 「ได้ 100 เหรียญ」, 「เล่น Doodle Doggo」.
- ? and ! are used in casual text; one at most. ๆ (mai yamok) repeats a word: เล็กๆ, เบาๆ (no space before ๆ in this game; TODO(native) if a space is preferred).
- Quotes: “ ” in text. Ellipsis ...
- Numbers: Arabic digits (not Thai digits ๑๒๓). Counters: dogs ตัว (ลูกหมา 3 ตัว), items ชิ้น / อัน, days วัน. Coins: 100 เหรียญ.
- Dates: 18 ต.ค. or 18 ตุลาคม; use the Gregorian year (ค.ศ.) when a year is shown, e.g. Halloween 2026 items "2026" stay as is (the Buddhist year พ.ศ. 2569 would confuse the "ed 2026" tag).
- Plurals: Thai has no plural; ICU `plural` needs only `other`: `{n, plural, other {ลูกหมา # ตัว}}`.
- Line breaking: Thai has no spaces between words, so the browser needs its dictionary line breaker. CSS must not use `word-break: break-all` on Thai text; use `word-break: normal` and `line-break: auto`. Tall marks above and below the line need a line-height of at least 1.5.
- Length: Thai is often longer than English on screen. Buttons up to about 8 characters on the phone (ให้อาหาร, เดินเล่น); shorten the label rather than the font.

## 4. The owner's word rules in Thai

| Never say | Why | Say instead |
|---|---|---|
| ผสมพันธุ์, เพาะพันธุ์, ขยายพันธุ์, ทำพันธุ์, ฟาร์มหมา | "breed" as a verb | นัดเล่น (puppy playdate), ลูกหมาเกิดแล้ว |
| พ่อพันธุ์, แม่พันธุ์ | "stud" (and breeding dam) | the dog's name, เพื่อนหมา |
| ราคาลูกหมา, ลูกหมาตัวละ … บาท | "litter price" | (no prices; puppies are free) |
| ขายลูกหมา, ขายน้องหมา, ซื้อหมา, ลูกหมาที่ขาย | selling (or buying) dogs | ส่งต่อให้ครอบครัวใหม่ฟรี, รับเลี้ยง |
| ผลิตในญี่ปุ่น, ทำในญี่ปุ่น, เมดอินเจแปน, เกมญี่ปุ่น | "made in Japan" | สไตล์ญี่ปุ่น (Japan-style) |
| นินเทนโด, โปเกมอน, แอนิมอลครอสซิ่ง … | franchise names | — |

- สายพันธุ์ (breed, the noun) is fine: 「สายพันธุ์: ชิบะอินุ」. พันทาง (mixed breed) is fine.
- Shops selling items is fine: 「ร้านนี้ขายเสื้อน้องหมาน่ารัก」. Keep ขาย / ซื้อ from sitting right before a dog word.
- หมา vs สุนัข: สุนัข is formal, bare หมา can sound blunt. Use น้องหมา (dogs) and ลูกหมา (puppies) everywhere.

## 5. Japanese words and places

Thai transcription of Japanese, with a short Thai gloss the first time:

โอมิคุจิ / เซียมซี (the Fortune box: เซียมซี, the Thai fortune sticks, is the familiar word; first time 「เซียมซีญี่ปุ่น (โอมิคุจิ)」), การ์ดอวยพรปีใหม่ (nengajō; first time 「การ์ดอวยพรปีใหม่แบบญี่ปุ่น (เน็งกะโจ)」), คาโดมัตสึ (kadomatsu), ปีใหม่ (1 January), โมจิ (mochi), ฮาจิโกะ (Hachikō), ชินคันเซ็น, ภูเขาไฟฟูจิ, ทางข้ามชิบุยะ, สวนโยโยงิ, อาซากุสะและวัดเซ็นโซจิ, โตเกียวทาวเวอร์, สวนอุเอโนะ, โอไดบะ.

- Facts stay true and are not extended.

## 6. Care lessons (blocks)

Exactly **two sentences**, separated by a space (no full stops). Example (English: "Both carry merle. Two merles can have puppies with eye and ear trouble, so these two stay friends."):

「น้องทั้งสองตัวมียีนขนลายเมิร์ล ถ้าเมิร์ลคู่กับเมิร์ล ลูกหมาอาจมีปัญหาเรื่องตาและหู สองตัวนี้เลยเป็นเพื่อนกันนะ」

Spaces also separate clauses inside a sentence (as above), so count the sentences by meaning, not by spaces: this example is two sentences, the second starting at ถ้า. Never add a third idea.

## 7. Starter dog names

Transliterated, as Thai pet names usually are English loanwords (บิสกิต, เบเกิล). A few use a Thai word that is a classic pet name and keeps the food joke: ปุยเมฆ (Cloud, "fluffy cloud"), เนย (Butter), ซาลาเปา (Bao), เกี๊ยว (Wonton). Say น้อง before a name in running text: 「น้องโมจิ」.

| Breed | English name | th |
|---|---|---|
| `shiba` | Mochi | โมจิ |
| `corgi` | Biscuit | บิสกิต |
| `golden` | Sunny | ซันนี่ |
| `dachs` | Noodle | นู้ดเดิ้ล |
| `husky` | Frost | ฟรอสต์ |
| `mutt` | Pepper | เปปเปอร์ |
| `chihuahua` | Peanut | พีนัท |
| `pug` | Dumpling | ดัมปลิง |
| `greyhound` | Rocket | ร็อกเก็ต |
| `beagle` | Bagel | เบเกิล |
| `poodle` | Pretzel | เพรทเซล |
| `collie` | Scout | สเกาต์ |
| `samoyed` | Cloud | ปุยเมฆ |
| `frenchie` | Brioche | บริยอช |
| `akita` | Kuma | คุมะ |
| `spitz` | Daifuku | ไดฟุกุ |
| `pom` | Mikan | มิกัง |
| `afghan` | Saffron | แซฟฟรอน |
| `dane` | Waffle | วาฟเฟิล |
| `mastiff` | Crumpet | ครัมเปต |
| `gsd` | Strudel | สตรูเดิล |
| `dobie` | Espresso | เอสเปรสโซ |
| `corso` | Cannoli | คันโนลี |
| `pitbull` | Peaches | พีช |
| `minpin` | Jellybean | เจลลี่บีน |
| `lab` | Butter | เนย |
| `malamute` | Maple | เมเปิล |
| `chow` | Bao | ซาลาเปา |
| `stdpoodle` | Madeleine | มาเดอลีน |
| `schnauzer` | Muesli | มูสลี่ |
| `westie` | Shortbread | ชอร์ตเบรด |
| `yorkie` | Toffee | ท็อฟฟี่ |
| `bichon` | Meringue | เมอแรงค์ |
| `maltese` | Marshmallow | มาร์ชเมลโล่ |
| `shihtzu` | Wonton | เกี๊ยว |

## 8. Breed names

From `mods/genes.js` BREEDS (35 keys), Thai common usage (spaced as Thai pet sites write them).

| Key | English | th |
|---|---|---|
| `shiba` | Shiba Inu | ชิบะอินุ |
| `corgi` | Corgi | คอร์กี้ |
| `golden` | Golden Retriever | โกลเด้น รีทรีฟเวอร์ |
| `dachs` | Dachshund | ดัชชุนด์ |
| `husky` | Husky | ฮัสกี้ |
| `mutt` | Shelter Mutt (mixed breed) | พันทาง |
| `chihuahua` | Chihuahua | ชิวาวา |
| `pug` | Pug | ปั๊ก |
| `greyhound` | Greyhound | เกรย์ฮาวด์ |
| `beagle` | Beagle | บีเกิ้ล |
| `poodle` | Miniature Poodle | มินิเอเจอร์ พุดเดิ้ล |
| `collie` | Border Collie | บอร์เดอร์ คอลลี่ |
| `samoyed` | Samoyed | ซามอยด์ |
| `frenchie` | French Bulldog | เฟรนช์ บูลด็อก |
| `akita` | Akita | อาคิตะ |
| `spitz` | Japanese Spitz | เจแปนนีส สปิตซ์ |
| `pom` | Pomeranian | ปอมเมอเรเนียน |
| `afghan` | Afghan Hound | อัฟกัน ฮาวด์ |
| `dane` | Great Dane | เกรท เดน |
| `mastiff` | English Mastiff | อิงลิช มาสทิฟฟ์ |
| `gsd` | German Shepherd | เยอรมัน เชพเพิร์ด |
| `dobie` | Dobermann | โดเบอร์แมน |
| `corso` | Cane Corso | เคน คอร์โซ่ |
| `pitbull` | Pit Bull | พิทบูล |
| `minpin` | Miniature Pinscher | มินิเอเจอร์ พินเชอร์ |
| `lab` | Labrador Retriever | ลาบราดอร์ รีทรีฟเวอร์ |
| `malamute` | Alaskan Malamute | อะแลสกัน มาลามิวท์ |
| `chow` | Chow Chow | เชาเชา |
| `stdpoodle` | Standard Poodle | สแตนดาร์ด พุดเดิ้ล |
| `schnauzer` | Miniature Schnauzer | มินิเอเจอร์ ชนาวเซอร์ |
| `westie` | West Highland White Terrier | เวสต์ ไฮแลนด์ ไวท์ เทอร์เรีย |
| `yorkie` | Yorkshire Terrier | ยอร์กเชียร์ เทอร์เรีย |
| `bichon` | Bichon Frise | บิชอง ฟริเซ่ |
| `maltese` | Maltese | มอลทีส |
| `shihtzu` | Shih Tzu | ชิสุ |

## 9. Glossary

**Core words**

| English | th | Note |
|---|---|---|
| Doodle Doggo | Doodle Doggo | Brand name: always Latin letters, never translated. |
| dog | น้องหมา | The friendly everyday word. ja also ワンちゃん in dialogue; ko 개 only in compounds; th avoid bare หมา in UI. |
| puppy | ลูกหมา | ko: never 새끼 (also a rude word). |
| adopt | รับเลี้ยง | Adopting a dog into your home. |
| adopt out free to families | ส่งต่อให้ครอบครัวใหม่ฟรี | The safe phrase for puppies leaving. Never a sale. |
| new family | ครอบครัวใหม่ |  |
| Adopt me board | บอร์ดหาบ้าน | Shelter board of dogs looking for a home. |
| bond | ความผูกพัน | The stat that unlocks places. ja: 絆 (きずな). |
| coins | เหรียญ | Counter style: ja 100コイン, zh 100金币, ko 100코인, th 100 เหรียญ. |
| Sparkle | วิบวับ | Cosmetic coat sparkle, never paid. |
| Hunger | ความอิ่ม | A stat bar. Phrase it as fullness, never as suffering. |
| Energy | พลังงาน | Naps refill it. |
| Happiness | ความสุข |  |
| level | เลเวล |  |
| crayon | สีเทียน | The art joke: crude crayon dogs. |
| sketchbook | สมุดสเก็ตช์ |  |

**Main buttons and care**

| English | th | Note |
|---|---|---|
| Feed | ให้อาหาร | Bar button. |
| Play | เล่น | Bar button. |
| Care | ดูแล | Bar button (bath, nap, brush). |
| Walk | เดินเล่น | Bar button; walks are the main income. |
| Wardrobe | ตู้เสื้อผ้า | Bar button. |
| Journal | สมุดบันทึก | Bar button (short form of Treasure Journal). |
| Treasure Journal | สมุดสมบัติ | Modal title. |
| Map | แผนที่ | Bar button. |
| pet (verb) | ลูบ | Rubbing the dog. |
| bath | อาบน้ำ |  |
| nap | งีบหลับ |  |
| potty | เข้าห้องน้ำ | Keep it light and clean. |
| brush | แปรงขน |  |
| train | ฝึก |  |
| trick | ท่าโชว์ | ja 芸 (げい) is the real word for dog tricks. |
| Sit | นั่ง | Trick name. |
| Shake | ยื่นมือ | Trick name (paw shake). |
| Spin | หมุนตัว | Trick name. |
| Roll over | กลิ้งตัว | Trick name. |
| ball play | เล่นโยนบอล | Replaced the old Fetch challenge. |
| treat | ขนม |  |
| kibble | อาหารเม็ด |  |
| Pupcake | คัพเค้กหมาน้อย | Dog-safe cupcake. Pun: pup + cupcake. TODO(native) th. |
| food | อาหาร | Journal tab "Food". |
| toys | ของเล่น |  |
| clothes | เสื้อผ้า |  |
| outfit | ชุด |  |
| collar | ปลอกคอ |  |
| bandana | ผ้าพันคอ |  |
| leash | สายจูง |  |
| bed | ที่นอน |  |
| doghouse | บ้านหมา |  |
| decorate | ตกแต่ง | Home decorating mode. |

**Puppies and genetics**

| English | th | Note |
|---|---|---|
| playdate | นัดเล่น | THE safe word for two dogs meeting (puppy playdate). Short zh button form: 约玩 / 約玩. |
| Playdate Board | บอร์ดนัดเล่น | At the Dog Park. |
| puppies | ลูกหมา | Use for "litter" in player-facing text. |
| Pick of the litter | เลือกลูกหมาหนึ่งตัว | Card title: the family lets you choose one pup, free. |
| healthy pup | ลูกหมาแข็งแรง |  |
| resting after a playdate | กำลังพักหลังนัดเล่น | Welfare rest between litters; kind tone. |
| coat | สีขน | Coat colour (also the Journal tab "Coats"). |
| merle | เมิร์ล | Coat pattern. Never double merle. |
| Family tree | แผนผังครอบครัว |  |
| Gene Sniffer | เครื่องดมยีน | Joke gadget; keep the sniffing sound. |

**Places**

| English | th | Note |
|---|---|---|
| Home Yard | สนามหน้าบ้าน |  |
| Cozy House | บ้านแสนอุ่น |  |
| Sunny Park | สวนแดดอุ่น |  |
| Riverside | ริมแม่น้ำ |  |
| Maple Woods | ป่าเมเปิล |  |
| Seashell Beach | หาดเปลือกหอย |  |
| Market Street | ถนนตลาด |  |
| Town Square | ลานกลางเมือง |  |
| Dog Park | สวนน้องหมา |  |
| Vet Clinic | คลินิกหมอสัตว์ | Only check-ups and kind news; no sickness. |
| Grooming Salon | ร้านตัดขนน้องหมา |  |
| Pupuccino Café | คาเฟ่พัพปุชิโน่ | Pun on puppuccino. TODO(native) zh. |
| Doggy Donut | โดนัทน้องหมา |  |
| Kibble Corner | มุมอาหารเม็ด | Shop. |
| Bow-Wow Boutique | บูติกโฮ่งโฮ่ง | Shop (clothes). |
| Barkitecture | ช่างโฮ่ง | Builder shop; pun bark + architecture: ja ワン築 (建築), ko 멍축 (건축). TODO(native) th. |
| Pip's Sprout Cart | รถเข็นต้นกล้าของพิพ | Seed shop. |
| Shelter | บ้านพักน้องหมา | Warm words only. zh-Hant 動物之家 is the Taiwan word for public shelters. |
| Shelter Playroom | ห้องเล่นบ้านพักน้องหมา |  |
| Lighthouse Pier | ท่าเรือประภาคาร | Walk spot. |
| Hilltop Meadow | ทุ่งหญ้าบนเนิน | Walk spot. |
| Town Loop | เส้นทางรอบเมือง | Walk route. |
| Hilltop Trail | ทางเดินบนเนิน | Walk route. |
| Pier Boardwalk | ทางเดินริมท่าเรือ | Walk route. |

**Characters**

| English | th | Note |
|---|---|---|
| Gerald (the duck) | เจอรัลด์ | The guide duck who knows everything. |
| Mrs. Plum | คุณป้าพลัม | The neighbour with the Pumpkin Patch Pop-up. |
| Pip (the farmer) | พิพ |  |
| Dr. Paws | หมออุ้งเท้า | The vet; translate the pun (paws). |

**Garden and kitchen**

| English | th | Note |
|---|---|---|
| garden | แปลงผัก | Also "veggie patch". |
| seeds | เมล็ด |  |
| water (plants) | รดน้ำ |  |
| harvest | เก็บเกี่ยว |  |
| kitchen | ห้องครัว |  |
| cook | ทำอาหาร | Only dog-safe food. |
| recipe | สูตรอาหาร |  |
| Pantry | ตู้กับข้าว |  |

**Seasons and festivals**

| English | th | Note |
|---|---|---|
| spring | ฤดูใบไม้ผลิ |  |
| summer | ฤดูร้อน |  |
| autumn | ฤดูใบไม้ร่วง |  |
| winter | ฤดูหนาว |  |
| weather | อากาศ |  |
| rain | ฝน |  |
| snow | หิมะ |  |
| festival | เทศกาล |  |
| leaf piles | กองใบไม้ |  |
| Harvest Stall | ซุ้มเก็บเกี่ยว |  |
| Costume Parade | ขบวนพาเหรดแต่งตัว |  |
| Halloween | ฮาโลวีน | Cute, never scary. |
| Pumpkin Patch Pop-up | ป๊อปอัปไร่ฟักทอง |  |
| Snow Days | วันหิมะตก |  |
| Winter Lights | ไฟฤดูหนาว |  |
| Winter Stall | ซุ้มฤดูหนาว |  |
| Ugly Sweater Contest | ประกวดเสื้อกันหนาวสุดเชย | The ugliness is the joke: ugly-cute. |
| New Year | ปีใหม่ | 1 January (Japanese New Year), not the lunar New Year: zh never 春节, ko never 설날. |
| New Year card (nengajō) | การ์ดอวยพรปีใหม่ | Japanese New Year postcard. |
| Fortune box (omikuji) | เซียมซี | Only happy fortunes. th: เซียมซี (fortune sticks) is the familiar word. |
| kadomatsu (pine) | คาโดมัตสึ | New Year pine decoration. |
| mochi | โมจิ | Food item. The dog Mochi keeps its own name. |

**Japan and Tokyo**

| English | th | Note |
|---|---|---|
| Japan-style | สไตล์ญี่ปุ่น | The safe word. Never "made in Japan". |
| Mt. Fuji | ภูเขาไฟฟูจิ |  |
| Mt. Fuji Lookout | จุดชมวิวฟูจิ | Code name fujihill. |
| Station | สถานี | The Station pin on the town map. |
| Shinkansen | ชินคันเซ็น |  |
| Japan map | แผนที่ญี่ปุ่น |  |
| Tokyo | โตเกียว |  |
| Shibuya Crossing | ทางข้ามชิบุยะ |  |
| Hachikō | ฮาจิโกะ | The loyal Akita at Shibuya Station. |
| Yoyogi Park Dog Run | ลานวิ่งน้องหมาสวนโยโยงิ |  |
| Asakusa and Sensō-ji | อาซากุสะและวัดเซ็นโซจิ |  |
| Tokyo Tower | โตเกียวทาวเวอร์ |  |
| Ueno Park | สวนอุเอโนะ |  |
| Odaiba Seaside | ริมทะเลโอไดบะ |  |
| stamp | ตราประทับ |  |
| stamp book | สมุดสะสมตราประทับ | Seven Tokyo stamps. |

**Dog Cards, photos, pack**

| English | th | Note |
|---|---|---|
| Dog Cards | การ์ดน้องหมา | Opt-in public cards; no free text. |
| visiting dog | น้องหมาที่มาเยี่ยม |  |
| paw (on a card) | อุ้งเท้า | The one "like" per card per Japan day. |
| Photo mode | โหมดถ่ายรูป |  |
| postcard | โปสการ์ด |  |
| All Together (pack play) | ไปด้วยกันทั้งแก๊ง | v2.9 pack play and walks. |
| Missions | ภารกิจ | Journal tab. |
| Daily missions | ภารกิจประจำวัน |  |
| treasure | สมบัติ |  |
| letter | จดหมาย |  |
| Mailbox | ตู้จดหมาย |  |

**Journal tabs and settings**

| English | th | Note |
|---|---|---|
| Profile | โปรไฟล์ | Journal tab. |
| Family | ครอบครัว | Journal tab. |
| How to play | วิธีเล่น | Journal tab. |
| Settings | การตั้งค่า |  |
| Sound | เสียง |  |
| Music | เพลง |  |
| Sound effects | เสียงเอฟเฟกต์ |  |
| Ambience | เสียงบรรยากาศ |  |
| Mute all | ปิดเสียงทั้งหมด |  |
| Motion and wobble | การเคลื่อนไหวและการโยก | Reduced-motion setting. |
| Language | ภาษา | Show each language by its own name: 日本語, 简体中文, 繁體中文, 한국어, ไทย. |
| Reset save | ลบข้อมูลเซฟ |  |
| save | บันทึก |  |
| Cloud save | เซฟบนคลาวด์ | Off on claude.ai. |
| Log in | เข้าสู่ระบบ |  |
| Sign up | สมัคร |  |
| Forgot your password? | ลืมรหัสผ่าน? |  |
| Title screen | หน้าแรก |  |
| Back | กลับ | Button. |
| Close | ปิด | Button. |
| OK | ตกลง | Button. |
| Yes | ใช่ | Button. |
| No | ไม่ | Button; zh 不了 is a soft "no thanks". |

## 10. Bans (machine check)

Thai has no word boundaries, so `\b` can't be used. The sell patterns require ขาย / ซื้อ directly before a dog word (ขายลูกหมา) or a sale phrase directly after it, which leaves ขายเสื้อน้องหมา (selling dog clothes) alone. The `allow` phrases are legitimate sentences that must never be hit.

| Rule | Pattern (JS RegExp source, flag `u`) |
|---|---|
| "breed" as a verb (สายพันธุ์ = breed, the noun, and พันทาง = mixed breed are fine) | <code>ผสมพันธุ์\|เพาะพันธุ์\|ขยายพันธุ์\|ทำพันธุ์\|ฟาร์มหมา\|ฟาร์มสุนัข</code> |
| stud (and breeding dam) | <code>พ่อพันธุ์\|แม่พันธุ์</code> |
| litter price | <code>ราคาลูก(?:หมา\|สุนัข)\|(?:ลูกหมา\|น้องหมา\|หมา\|ลูกสุนัข\|สุนัข)(?:ตัว(?:นี้\|ละ\|เล็ก)?)?\s?(?:ราคา\|ตัวละ)\s?[0-9]</code> |
| selling (or buying) dogs; shops selling items is fine | <code>(?:ขาย\|ซื้อ)(?:ต่อ)?\s?(?:ลูกหมา\|น้องหมา\|หมา\|ลูกสุนัข\|สุนัข)\|(?:ลูกหมา\|น้องหมา\|หมา\|ลูกสุนัข\|สุนัข)[^\s]{0,6}(?:ถูกขาย\|ขายแล้ว\|ขายได้\|ที่ขาย\|สำหรับขาย\|ขายไป)</code> |
| franchise name | <code>นินเทนโด\|นินเท็นโด\|โปเกมอน\|โปเกม่อน\|แอนิมอล\s?ครอสซิ่?ง\|อนิมอล\s?ครอสซิ่?ง</code> |
| "made in Japan"; say สไตล์ญี่ปุ่น (Japan-style) | <code>ผลิตในญี่ปุ่น\|ผลิตจากญี่ปุ่น\|ทำในญี่ปุ่น\|สร้างในญี่ปุ่น\|เมดอิน\s?เจแปน\|เมดอิน\s?แจแปน\|เกม(?:จาก)?ญี่ปุ่น</code> |
| franchise name (Latin spelling) | <code>nintendo\|pok[eé]mon\|animal crossing</code> |
| "made in Japan" (Latin spelling); say Japan-style | <code>made in japan\|japanese-made</code> |

Caught on purpose (test sentences): 「ผสมพันธุ์น้องหมา」 「เพาะพันธุ์」 「พ่อพันธุ์」 「ราคาลูกหมา」 「ลูกหมาตัวละ 500 บาท」 「ขายลูกหมา」 「ขาย น้องหมา」 「ซื้อหมา」 「ลูกหมาถูกขาย」 「โปเกมอน」 「นินเทนโด」 「แอนิมอลครอสซิ่ง」 「ผลิตในญี่ปุ่น」 「เกมญี่ปุ่น」 「Pokemon」

Never hit (the `allow` list, also used as negative tests): 「สายพันธุ์」 「พันทาง」 「สไตล์ญี่ปุ่น」 「ร้านนี้ขายเสื้อน้องหมาน่ารัก」 「ซื้อขนมให้น้องหมา」 「ลูกหมาไปอยู่กับครอบครัวใหม่ฟรี」 「ชิบะอินุเป็นสุนัขพันธุ์ญี่ปุ่น」 「ขายอาหารเม็ดและของเล่น」 「บ้านพักน้องหมา」 「เรารักน้องหมา」 「ร้านขายของเล่นสำหรับน้องหมา」

## 11. TODO(native)

- เรา for dogs and Gerald: natural, or would หนู fit some small breeds better?
- ช่างโฮ่ง (Barkitecture), คัพเค้กหมาน้อย (Pupcake), คาเฟ่พัพปุชิโน่: check the puns.
- ๆ spacing and the sentence-space rule in long lines on the phone.

## Site

doodledoggo.app in Thai (`site/i18n/th.json`, v2.14 phase 1b, 714 keys). Choices: no full stops (sentences end with a space); the UI and the privacy page are neutral, with คุณ only where "you" is needed; dogs speak with เรา and call the player เธอ. The privacy page's date line says the English version counts if the two differ. Eight long transliterated dog names carry U+200B break hints (and a U+2060 word joiner in เมอแรงค์) so the narrow name chips on /dogs break between syllables (without them the browser broke ซาลาเป|า and เมอแรง|ค์). The names read the same.

- TODO(native): the dog quotes and trait lines (puns: ปุยเมฆ's 「ทุกฤดูใบไม้ผลิ ขนร่วงออกมาได้อีกหนึ่งตัว」, เกี๊ยว's 「จุกผมชี้ฟ้า ตัวนอนแผ่หลา」, เพรทเซล's 「ทรงผมเลือกได้ แต่ศักดิ์ศรีเลือกไม่ได้」): natural and funny?
- TODO(native): the playroom barks (หึ, ฟืด, ซิ่ง!, ฟุดฟิดๆ, โธ่, แหะๆ, ของเรา!): the right sounds for Thai readers?
- TODO(native): ผู้เยี่ยมชม for "guest" play on the privacy page, and ซ่อนการ์ดนี้ for the game button "Hide this card" (must match the game strings in phase 2).
- TODO(native): profile.pup_alt / pup_cap 「น้อง{name} ตอนเป็นลูกหมา」 (Mochi as a puppy) for "a Mochi puppy".
- TODO(native): the browser's Thai line breaker splits compounds in body text (ลูก|หมา, รับ|เลี้ยง, แสน|อบอุ่น) at phone width: acceptable?
- TODO(native): สุขุม, หัวไว, แสบซ่า, เจ้ากี้เจ้าการ as one-word traits; 72 กม./ชม. for the Greyhound's 45 mph.

## Game

v2.14 phase 2: `game/i18n/th.json`, all 7362 keys. Notes: Thai plurals use only `other`, so where the English singular names the dog (`one {{name} …}`), Thai uses `=1 {…}`. Boy/Girl for dogs is ตัวผู้/ตัวเมีย. The phone action bar uses the short labels อาหาร (Feed) and สมุด (Journal) because ให้อาหาร and สมุดบันทึก were clipped. Lines a native speaker should check:

- TODO(native): data.food.bone_shaped_biscuit.note: บิสกิตที่หน้าตาเหมือนกระดูก ลึกซึ้งมาก ("which is very meta": does ลึกซึ้งมาก land as a joke?)
- TODO(native): garden.bonus_seed: {name} ขุดเจอ{seed}แถมมาด้วย! ภูมิใจจนเพื่อนเหนื่อยใจเลย ("She is unbearable about it": natural?)
- TODO(native): data.grand_recipes.*: บะหมี่ลากเลื่อน / ขนมปังรุ่งอรุณ / กองหิมะ (3-breed mix pun names Sled Noodle, Sunrise Loaf, Snowdrift)
- TODO(native): data.food.frozen_pupsicle.n: ไอติมหมาน้อย (Pupsicle pun, pup + popsicle)
- TODO(native): mod.garden.iou: ติดไว้ก่อน (the IOU float over Captain Fluff's plot; the long lines use ใบติดหนี้)
- TODO(native): data.dc_words_a.*: card adjectives placed after the noun ({b}{a}, e.g. บิสกิตสดใส, ก้อนเมฆขี้เซา); check a few random pairs read naturally (word-list combos)
- TODO(native): mod.genes.everything_dog: น้องหมารวมมิตร (pun on รวมมิตร the assorted dessert for "The Everything Dog": lands?)
- TODO(native): vet.fix_toast: ปลอกคอแห่งศักดิ์ศรี (Cone of Dignity joke: natural?)
- TODO(native): vet.painter_broke: จิตรกรรับแต่เหรียญ ไม่รับจ่ายเป็นยอดไลก์ ("accepts coins, not exposure" adapted as likes)
- TODO(native): data.mix_list.*: 70 real mixes transliterated (ลาบราดูเดิ้ล, มอลติพู, ปอมสกี้, ชิวีนี่, พั๊กเกิ้ล...): check common Thai spellings; Chorkie, Corkie, Malchi, Chi-chon, Borkie left English to avoid clashing with Shorkie/คอร์กี้/Malshi/Shichon/Borgi
- TODO(native): pack.rescue: รับมาดูแล (one key is both the "Rescue" stamp and its button)
- TODO(native): coat terms ลายแมนเทิล, ลายพาร์ติ, ด่างขาว (pied) vs ลายด่าง (piebald), อุราจิโระ: clear to Thai dog owners?
- TODO(native): newyear.gerald_text: ...จะได้ไม่มีใครโดนต้อนไปรวมฝูงผิดตัว (herding joke, check it lands)
- TODO(native): yard.flips_upside_down_legs_in: พวกเกรย์ฮาวด์เรียกท่านี้ว่าท่าแมลงสาบ ("roaching" calque, check Thai owners know it)
- TODO(native): site guide.pups.p2: "named families" as 「ส่งต่อให้ครอบครัวใหม่ฟรี ทุกบ้านมีชื่อ」: natural, or a better way to say the families have names?
- TODO(native): site guide.tip2: "clipboard" as คลิปบอร์ด (no game string for it yet; must match the game if one appears)
- TODO(native): site guide.step2.p / guide.faq.a4: the care meters as แถบ (แถบสีเทียน 4 แถบ): natural, or หลอด?
- TODO(native): site guide.faq.q4: "get sick or run away" softened to 「ไม่สบายหรือหนีออกจากบ้าน」 (style guide avoids ป่วย / หลงทาง): OK?
- TODO(native): mod.toys.boo_tiful: สวยหลอนเลย! (pun on boo-tiful; check it reads cute, not scary)
- TODO(native): data.tricks.play_dead.n: ล้มตึง (Play Dead without ตาย; command ปัง!)
- TODO(native): data.toys.agility_tunnel.n: อุโมงค์อจิลิตี้ (loanword "agility" may be unclear to kids)
- TODO(native): mod.toys.best_game_ever: เกม ที่ดี ที่สุด ในโลก (spaced to mimic "Best. Game. Ever.")
- TODO(native): data.toys_lines.greyhound.howl.0: ฮู้ววว... (greyhound "roo" sound; รู้ avoided because it means "know")
- TODO(native): title.start_over_body_html: ...น่าจะย้ายไปอยู่ไร่ ไร่ของจริงเลยนะ (the English 'moved to a farm' euphemism joke; may not land in Thai)
- TODO(native): data.sig.shiba.say: เราเป็นลมไปแล้ว ปลุกเราด้วยพาเต้นะ (English "I have died. Bury me in pâté" softened to fainting, no ตาย)
- TODO(native): data.jokes.3: ฟักทองก็คือส้มที่มีความฝันยิ่งใหญ่มากๆ (orange = colour/fruit pun lost; reads as the fruit)
- TODO(native): data.jokes.chihuahua.1: เราหนักสองกิโล แต่ความมั่นหนักสิบสี่กิโล ("ความมั่น" slang for attitude, check it lands)
- TODO(native): data.jokes.westie.4: หัวฟู หางเหมือนแครอท จมูกเปื้อนโคลน เพอร์เฟกต์ ("carrot tail" Westie term, literal)
- TODO(native): data.place_lines.westie.market: ...เหมือนดอกเบญจมาศขาวตัวจิ๋วที่มีภารกิจ (chrysanthemum image kept literal)
- TODO(native): data.wx_lines.shiba.coat: จงดู น้องหมาผู้ไม่เปียกฝน คำนับสิ (mock-grand register)
- TODO(native): data.jokes.shiba.3: สนามนี้อยู่ต่ำกว่าเรา ตามตัวอักษรเลย ("beneath me" pun weak in Thai)
- TODO(native): data.wx_lines.chow.warm: ...สิงโตฟูร้อนระอุ ส่งหิมะมาที ("hot" double meaning not kept)

### Game term choices

Recurring words chosen while translating the game (English = Thai (area)), so later work and reviews stay consistent.

- Buy (button) = ซื้อ (ui)
- Owned = มีแล้ว (ui)
- Equip / Wear = ใส่ (ui)
- Take off = ถอด (ui)
- Place (decor) = วาง (ui)
- Cancel = ยกเลิก (ui)
- Done = เสร็จ (ui)
- Continue = เล่นต่อ (ui, title) / ต่อไป (ui, next step)
- New game = เริ่มเกมใหม่ (ui)
- Locked = ล็อกอยู่ (ui)
- Unlocks at bond N = ปลดล็อกเมื่อความผูกพัน N (ui)
- Save / Saved = บันทึก / บันทึกแล้ว (ui)
- Email = อีเมล (ui)
- Password = รหัสผ่าน (ui)
- Log out = ออกจากระบบ (ui)
- Account = บัญชี (ui)
- Shop = ร้านค้า (ui)
- Price N coins = N เหรียญ (ui)
- Not enough coins = เหรียญไม่พอ (ui)
- Reward = รางวัล (ui)
- Claim (reward) = รับรางวัล (ui)
- Tab: Food / Toys / Clothes / Coats = อาหาร / ของเล่น / เสื้อผ้า / สีขน (ui)
- Found (treasure) = เจอแล้ว (ui)
- Day N = วันที่ N (ui)
- Rename = เปลี่ยนชื่อ (ui)
- Name your dog = ตั้งชื่อน้องหมา (ui)
- Choose = เลือก (ui)
- Tap to ... = แตะเพื่อ... (ui)
- New! = ใหม่! (ui)
- Mixed breed = พันทาง (ui)
- spay/neuter = ทำหมัน (pups)
- gene test = ตรวจยีน, gene card = การ์ดยีน (pups)
- Ultrasound = อัลตราซาวด์, expecting = ตั้งท้อง (pups)
- town painter = จิตรกรประจำเมือง, Family Portrait = ภาพครอบครัว (pups)
- in season (heat) = ช่วงติดสัด (pups)
- Captain Fluff (squirrel) = กัปตันปุกปุย (garden)
- IOU = ใบติดหนี้ (garden)
- in season (dog heat) = ช่วงฮีท / boy, girl = ตัวผู้, ตัวเมีย (garden)
- Neutered / Not fixed = ทำหมันแล้ว / ยังไม่ทำหมัน (garden)
- litters (count) = ครอก, e.g. ลูกหมา 2 ครอก (garden)
- town compost = ถังปุ๋ยหมักของเมือง (garden)
- buff (dish effect) = บัฟ (garden)
- carries (gene) = มียีนแฝง (garden)
- mail carrier = พี่ไปรษณีย์ (season/mail)
- Baker Bea = คุณบีร้านขนมปัง (season/mail)
- Old Mr. Reyes = คุณลุงเรเยส (season/mail)
- the Okafor twins = ฝาแฝดโอคาฟอร์ (season/mail)
- Pip the farmer = พิพชาวไร่ (season/mail)
- P.S. = ป.ล. (season/mail)
- Collect (gift) / Collected = รับของ / รับแล้ว (season/mail)
- your dogs (UI) = น้องหมาที่บ้าน; UI "you" = คุณ, dog lines "you" = เธอ (pups)
- Pumpkin Cottage = บ้านฟักทอง (season/clothes)
- Nightcap = หมวกนอน (season/clothes)
- Warm: no shivering in the snow = อุ่น: ไม่หนาวสั่นในหิมะ (season/clothes)
- Raincoat (perk prefix) = เสื้อกันฝน: (season/clothes)
- rosette (prize) = โบว์รางวัล (season/clothes)
- daily fashion bonus = โบนัสแฟชั่นประจำวัน (season/clothes)
- Year of the Sheep = ปีมะแม (season/clothes)
- game hour(s) = ชั่วโมงในเกม (season/clothes)
- (convention) dog name vars in toasts: a space after {name}/{names} before Thai text, e.g. "{names} อิ่มแล้ว" (ui)
- (convention) sex select kept with the same Thai in both branches when Thai needs no pronoun (ui)
- save code = รหัสเซฟ / backup = ข้อมูลสำรอง / sync = ซิงก์ / guest = ผู้เยี่ยมชม (ui, cloud)
- 1 game hour = 1 ชั่วโมงในเกม (ui)
- title (earned, Profile) = ฉายา (ui) / Master Breeder (title) = ปรมาจารย์สีขน / Gene Detective = นักสืบยีน / Treasure Legend = ตำนานล่าสมบัติ
- mix (mixed dog) = พันผสม (ui)
- Nose-o-meter = เครื่องวัดจมูก (ui)
- Generation N = รุ่นที่ N (ui)
- Golden Bone = กระดูกทองคำ / Sparkle Stone = หินวิบวับ / Rainbow Collar = ปลอกคอสีรุ้ง (ui)
- Bond +N = ความผูกพัน +N / Happiness +N = ความสุข +N (ui)
- Pupsicle = ไอติมหมาน้อย (garden)
- Cleanliness (stat) = ความสะอาด (garden)
- xylitol = ไซลิทอล / carob = แครอบ / plain (food) = เปล่าๆ (garden)
- (convention) coat colour words (data.words, merle words) start with สี: Black สีดำ, Black and tan สีดำแทน, Blue สีบลู, Lilac สีไลแลค, Chocolate สีช็อกโกแลต, Liver สีลิเวอร์, Cream สีครีม, Fawn สีฟอว์น, Red สีแดง, White สีขาว, Grey สีเทา, Silver สีเงิน, Sable สีเซเบิล, Golden สีทอง, Apricot สีแอปริคอต (ui, data.words)
- coat patterns: Brindle = ลายเสือ, Tricolour = สามสี, X and tan / X and rust = สีXแทน (สีดำแทน, สีบลูแทน) (ui)
- Sesame (Akita/Shiba) = สีงา (ui)
- carob = แคร็อบ (season/fest)
- Pup Kinton = คินตันน้องหมา (season/fest)
- Best in show = ยอดเยี่ยมที่สุดในงาน (season/fest)
- Paw Coins = เหรียญ (season/fest: "You have {coins} Paw Coins" = ตอนนี้มีอยู่ {coins} เหรียญ)
- Paraded today = วันนี้เดินขบวนแล้ว (season/fest)
- in season = ช่วงฮีท (pups switched to match garden; ติดสัด dropped)
- Watering Can = บัวรดน้ำ / plot N = แปลงที่ N / seed pouch = ถุงเมล็ด / thirsty (plot) = หิวน้ำ (garden)
- poop bag = ถุงเก็บอึ / did business = ทำธุระ (season/popup)
- snowdog = ตุ๊กตาหิมะน้องหมา (season/winter)
- snowdrift = กองหิมะ (season/winter)
- snood = ปลอกคอไหมพรม (season/clothes, Snowflake Snood = ปลอกคอไหมพรมเกล็ดหิมะ)
- dog spot (slot) = ช่องน้องหมา, Spot N = ช่องที่ N (pups/pack); data.spot_ord.N is used as "ช่องที่ {spot_ord}" so it should be the bare digit N
- pack (your dogs) = แก๊ง (pups/pack)
- Starter (dog) = ตัวแรก, Rescue (shelter dog) = รับมาดูแล (pups/pack)
- harness (not collar) = สายรัดอก / topknot = มัดจุก (garden)
- Great luck / Good luck / Small luck (omikuji) = โชคดีมาก / โชคดี / โชคเล็กน้อย (season/newyear)
- Otoshidama = อั่งเปาญี่ปุ่น (โอโตชิดามะ) (season/newyear)
- shimekazari = ชิเมะคาซาริ (season/newyear)
- Year of the {animal} = ปี{animal}, Sheep = มะแม (season/newyear)
- Cleanliness = ความสะอาด (ui)
- while worn / while equipped = เมื่อใส่อยู่ (ui, treasures)
- Treasure Map = แผนที่สมบัติ / Map Piece = ชิ้นแผนที่ / dig spot = จุดขุด (ui)
- Rare / Legendary (rarity) = หายาก / ในตำนาน (ui)
- Bag (walk) = กระเป๋า (ui)
- treasure names: Golden Bone กระดูกทองคำ, Lucky Penny เหรียญนำโชค, Rubber Chicken ไก่ยาง, Glow Ball บอลเรืองแสง, Sun Hat หมวกกันแดด, Wild Berries เบอร์รี่ป่า, Squeaky Hedgehog เม่นบีบดัง, Acorn Cap หมวกลูกโอ๊ก, Clover Collar ปลอกคอโคลเวอร์, Explorer Goggles แว่นนักสำรวจ, Mossy Poncho เสื้อปอนโชตะไคร่, Seashell Necklace สร้อยเปลือกหอย, Driftwood Stick กิ่งไม้ลอยน้ำ, Duck's Picnic Sandwich แซนด์วิชปิกนิกของเป็ด (ui)
- Shop tabs: Beds ที่นอน, Decor ของแต่ง, Furniture เฟอร์นิเจอร์, Houses บ้าน, Pantry ตู้กับข้าว, Tools อุปกรณ์ (ui)
- Quantity = จำนวน / each = ชิ้นละ {price} / Total = รวม / Later = ไว้ทีหลัง / Not now = ไว้ทีหลัง (ui)
- Owned · in use = มีแล้ว · ใช้อยู่ / Move in = ย้ายเข้า (ui)
- (convention) _html plurals: keep the one branch (same Thai) so the tag count matches English (ui)
- nursery = ห้องอนุบาล, Doggy Ramp = ทางลาดน้องหมา, Proud Mum = คุณแม่สุดภูมิใจ, Rocking Chair = เก้าอี้โยก (pups)
- pant* = *แฮ่กๆ* (wx_lines/place_lines)
- yawn* = *หาว* (wx_lines)
- snort* / snort = *ฟืด* / ฟืด (wx_lines, jokes)
- SNORE* = *ครอก*, Zzz = คร่อก (wx_lines, jokes)
- AWOO (husky) = อาวู้ว, AROOO (beagle) = อาวูววว, Woo-woo (malamute/samoyed) = วู้ๆ, Yip (pom) = แง้บ, Boing (bichon) = ดึ๋ง (wx_lines, jokes)
- zoomies = ซูมมี่ (wx_lines, place_lines)
- Captain Fluff = กัปตันปุกปุย (jokes, matches garden.*)
- 45 mph = 70 กิโลเมตรต่อชั่วโมง (greyhound jokes/place_lines)
- Cook! (button) = ทำเลย! / Cook by heart = ทำแบบจำสูตร / Mystery Mush = เละปริศนา / People pantry = ตู้กับข้าวของคน (garden)
- Signature trick = ท่าประจำตัว / Mystery Pup = ลูกหมาปริศนา / Unlocked: = ปลดล็อกแล้ว: / Bond level N = ความผูกพันเลเวล N (ui)
- Golden Bone = กระดูกทองคำ / zoomies = วิ่งซูมมี่ / glowing (all meters high) = เปล่งประกาย (season/yard)
- toy names (fav list): Frisbee จานร่อน, Tennis Ball ลูกเทนนิส, Puzzle Feeder ของเล่นปริศนาใส่อาหาร, Squeaky Duck เป็ดบีบดัง, Plush Bone กระดูกตุ๊กตา, Rope Tug เชือกชักเย่อ (garden, data.fav)
- recipes: Carrot Crunchies แครอทกรุบกรอบ, Chicken & Veggie Rice ข้าวไก่ผักรวม, Golden Harvest Stew สตูว์เก็บเกี่ยวสีทอง, Blueberry Pupsicle ไอติมหมาน้อยบลูเบอร์รี่, Pumpkin Pupcake คัพเค้กหมาน้อยฟักทอง, Spinach Scramble ไข่คนผักโขม (garden)
- Boy / Girl (dog sex) = ตัวผู้ / ตัวเมีย (ui, adopt; never ผู้ชาย / ผู้หญิง for dogs)
- dilute = สีจาง, Blue coat = สีบลู, piebald = ลายด่าง, pied = ด่างขาว, mantle = ลายแมนเทิล, parti = ลายพาร์ติ, dapple = ลายแดปเปิล, urajiro = อุราจิโระ, white markings = แต้มขาว (pups/genes)
- The Everything Dog = น้องหมารวมมิตร; {breed} family mix = พันผสมตระกูล{breed}; Mutt mix = พันทางผสม (pups/genes)
- families: กัปตันอาเบเบ, คุณหมอฮัดดาด, ครอบครัวโควาลสกี, คุณยายหลิน, ครอบครัวโมเรโน, ครอบครัวเหงียน, ครอบครัวโอไบรอัน, ฝาแฝดโอคาฟอร์, คุณปาเทล, คุณลุงเรเยส, สองพี่น้องซาโต้, ครอบครัวทานากะ (pups)
- house names: Cardboard Box กล่องกระดาษ, Classic Wooden Doghouse บ้านหมาไม้คลาสสิก, Cozy Cottage กระท่อมแสนอุ่น, Snow Igloo อิกลูหิมะ, Treehouse Den บ้านต้นไม้, Royal Castle Kennel บ้านหมาปราสาทหลวง, Rocket Ship ยานจรวด, Beach Hut กระท่อมชายหาด, Camper Van รถบ้านแคมเปอร์, Lighthouse Kennel บ้านหมาประภาคาร, Little Tea House เรือนน้ำชาหลังน้อย, Pumpkin Cottage กระท่อมฟักทอง (ui) / stamp card = การ์ดตราประทับ (ui)
- toy names: Agility Tunnel อุโมงค์อจิลิตี้, Bat-Wing Flyer จานร่อนปีกค้างคาว, Bubble Machine เครื่องเป่าฟอง, Frisbee จานร่อน, Paddling Pool สระน้ำน้องหมา, Plush Bone กระดูกตุ๊กตา, Plush Ghost ตุ๊กตาผีน้อย, Puzzle Feeder ของเล่นปริศนาใส่อาหาร, Rope Tug เชือกชักเย่อ, Shinkansen Plush ตุ๊กตาชินคันเซ็น, Snuffle Mat แผ่นดมหาขนม, Squeaky Duck เป็ดบีบดัง, Squeaky Pumpkin ฟักทองบีบดัง, Tennis Ball ลูกเทนนิส, Treat Cone โคนขนม, Trick-or-Treat Bucket ถังทริกออร์ทรีต (toys)
- tap / click (touch select) = แตะ / คลิก, squeak = ร้องเอี๊ยด, clean run = วิ่งเพอร์เฟกต์, +N Bond = ความผูกพัน +N (toys)
- merle colours: Blue merle = บลูเมิร์ล, Red merle = เรดเมิร์ล, Slate merle = สเลทเมิร์ล, Lilac merle = ไลแลคเมิร์ล; Salt and pepper = สีซอลต์แอนด์เปปเปอร์; X and white = สีX-ขาว (pups)
- Doodle Town = เมืองดูเดิล (ui, photo)
- Charm (slot) = เครื่องราง / Perks = ความสามารถพิเศษ (ui, wardrobe)
- Photo: Retake ถ่ายใหม่, Save photo บันทึกรูป, Frame กรอบ, Caption คำบรรยาย, Say cheese ยิ้มหน่อย (ui)
- Locked place lines start "ยังไม่ได้ {place} เปิดเมื่อความผูกพัน {bond}" (ui, map)
- growl grrr = ฮึ่ม, boo (scare) = แฮ่, honk = แป๊น, sploosh = ตูม (toys)
- Gerald the duck = เจอรัลด์เจ้าเป็ด / Skip = ข้าม / Step i of n = ขั้นที่ {i} จาก {n} / How to play (Journal) = วิธีเล่น (ui)
- Expressions (ex_words): Sleepy ง่วง, Surprised ตกใจ, Curious อยากรู้, Heart eyes ตาเป็นหัวใจ, Proud ภูมิใจ, Guilty รู้สึกผิด, Achoo ฮัดชิ่ว, Blep แลบลิ้น, Zoomies วิ่งพล่าน, Pout งอน, Dreamy เคลิ้มฝัน, Wow ว้าว, Wink ขยิบตา, Yum อร่อย (ui)
- walk obstacle hints: jump กระโดด!, duck (crouch) ก้ม! (ui)
- Pumpkin Cottage (house) = บ้านฟักทอง (ui switched to match season/clothes)
- rarity: Common ธรรมดา, Uncommon ไม่ธรรมดา, Rare หายาก, Legendary ในตำนาน (ui)
- clothes slots: Head หัว, Eyes ตา, Neck คอ, Body ลำตัว (ui)
- weather: Sunny แดดออก, Cloudy มีเมฆ, Rain ฝนตก, Snow หิมะตก (ui)
- cook steps: Chop หั่น, Stir คน, Simmer เคี่ยว, Bake อบ, Chill แช่เย็น (ui)
- plant stages: seed เมล็ด, sprout ต้นอ่อน, leafy ใบดก, ready! พร้อมเก็บ! (ui)
- WOOF! = โฮ่ง! (ui)
- roo (greyhound) = ฮู้, snort (frenchie) = ฟืด, rrf = ฮึ่บ (toys)
- Fresh & Fluffy (salon status) = หอมฟูนุ่ม (walk/town)
- Pupuccino (drink) = พัพปุชิโน่ (walk/town)
- Note: Thai pluralCat is always 'other', so ICU 'one' branches never fire in th; use '=1' where the singular branch differs (japan)
- Dog Card name order = {b}{a} (noun then adjective, no space, e.g. คุกกี้ขี้เซา); give a paw = ให้อุ้งเท้า; visitor tag = แขก (japan)
- trick names: Sit นั่ง, Paw ยื่นมือ, Lie Down หมอบ, Roll Over กลิ้งตัว, Spin หมุนตัว, Play Dead ล้มตึง (no ตาย), Speak เห่า, Dance เต้น, Bow โค้งคำนับ, Signature ท่าประจำตัว; commands Bang! ปัง!, Showtime! โชว์ไทม์!; Show off (tab) โชว์ท่า, Focus สมาธิ, hand signal สัญญาณมือ, treat lure ล่อด้วยขนม, stages New ใหม่ / Getting it เริ่มเข้าใจ / Learned ทำได้แล้ว / Mastered เชี่ยวชาญ, Chain = ติดกัน, session = รอบฝึก (toys)
- Riverside Trail = ทางเดินริมแม่น้ำ (walk)
- NPC dog names: Captain Waffles กัปตันวาฟเฟิล, Sir Pickle เซอร์แตงกวาดอง, Lady Fluffington เลดี้ฟูฟ่อง, Tofu เต้าหู้ (walk)

## v2.15

`game/i18n/th.json`, 245 new keys (Around Town). New place names, also in the glossary `terms`: Training Ground ลานฝึก, Splash Pool สระเล่นน้ำ, Sunflower Lanes ทางทุ่งทานตะวัน, Bamboo Grove Trail ทางป่าไผ่, Seaside Cliffs Run ทางผาริมทะเล (short for the map captions). Agility course สนามอจิลิตี้ (as the Agility Tunnel toy), obstacles เสาซิกแซก, ราวกระโดด, ห่วงยาง, อุโมงค์, โต๊ะหยุดพัก. Rosette โบว์รางวัล (as in the festivals), Doggy Life Vest เสื้อชูชีพน้องหมา, Float fetch บอลลอยน้ำ, paddle ตีน้ำ, Go! ไป!. Care notes are two clauses each.

- TODO(native): สนามอจิลิตี้ (loanword "agility", as the v2.14 tunnel toy): clear to kids?
- TODO(native): `agility.go` ไป! and the hints that quote it without quote marks (แตะ ไป! ตอนที่...): reads clearly?
- TODO(native): `ground.play_3` ท่าโค้งชวนเล่น for the play bow.
- TODO(native): `data.treasures.sailor_cap.ab` กะลาสีใจนิ่ง and `lucky_horseshoe.ab` โชคดีมีชัย (ability names).

## v2.35 "Quiet time"

`qt.*`, `nw.v235.*`, `data.hm_decor.dream_jar.*`: Quiet time **เวลาเงียบๆ**, Dream book **สมุดความฝัน**, Dream Jar **โหลความฝัน** (also in the glossary `terms`). Keep going in the wake question is ให้นอนต่อ, Pause หยุดพัก (as on walks), Short break พักสั้นๆ.
- TODO(native): เวลาเงียบๆ as a feature name.

## v2.36 "Draw your own"

`dw.*`, `nw.v236.*`, `data.clothes.doodle_bandana.*`, `data.hm_decor.doodle_flag.*`, `data.dc_outfits.75`: Doodle Bandana **ผ้าพันคอวาดเล่น**, Doodle Flag **ธงวาดเล่น**, Sketchbook **สมุดสเก็ตช์** (the glossary word), Draw your own **วาดเอง** (also in the glossary `terms`). A drawing code is โค้ดรูปวาด. The code `DRAW-...` stays Latin. Gerald is a duck (เป็ด) and says เรา in the letter.
The Stamp tool label is แสตมป์ (ตราประทับ wraps to two lines under the canvas at 360 px). A space goes before {name}: ลองให้ {name}.
- TODO(native): วาดเล่น for doodle in the item names, เทสี for the Fill tool, แสตมป์ for the Stamp tool.
