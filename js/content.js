/* =====================================================================
   content.js: ALL the writing lives here.
   Edit articles, KIT's lines and hints without touching the game logic.

   Tokens you can use in any KIT line (filled in by game.js):
     {name}     the player's name (or "reader")
     {time}     their local time, e.g. "11:48 PM"
     {partOfDay} morning / afternoon / evening / night
     {minutes}  minutes they've spent on the site in total (a number)
     {minutesText} the same, as words: "1 minute" / "12 minutes"
     {visits}   how many times they've opened the site
     {nth}      "first", "second", "third"... visit
     {away}     seconds they were away (tab-switch line only)
     {wh}       energy their session has used, in watt-hours
     {device}   their operating system, e.g. "macOS"
     {tz}       their time zone, e.g. "America/New_York"
     {weather}  their local weather, e.g. "34°F and raining" (only if they turned it on)
   ===================================================================== */

const SITE = {
  name: "The Foxfire Ledger",
  tagline: "Climate · Planet · Tomorrow",
  year: 2032,              // the site's "today" = the player's month/day in this year
  deviceWatts: 30,         // assumed laptop power draw, for the energy counter
};

/* ---------- Puzzle answers ---------- */
const PUZZLES = {
  archiveDate: { y: 2031, m: 3, d: 14 },   // 11 days after March 3, 2031
  deskCode: "4061212",                     // 40 (Jan) -> 61 (Feb) -> 212 (Mar)
};

/* ---------- Ticker ---------- */
const TICKER = {
  0: ["Global solar output hits new record", "Coral nursery program celebrates 10,000th fragment",
      "Ledger readers planted 4,000 trees this year!", "Tip: one meatless day a week makes a difference"],
  1: ["Global solar output hits new record", "Coral nursery program celebrates 10,000th fragment",
      "Ledger readers planted 4,000 trees this year", "Tip: keep reading"],
  2: ["1 reader online", "1 reader online", "1 reader online", "please stay"],
};

/* =====================================================================
   PHOTOS: real, openly licensed photos from Wikimedia Commons.
   KIT's rewrites get cheerful photos; the human originals get the real ones.
   `file` is the exact Commons file name. The game first looks for a local
   copy at images/<key>.jpg (see tools/download_photos.py), then loads it
   from Commons, then falls back to a colored placeholder.
   Captions are part of the fiction; `credit` says what the photo really shows.
   ===================================================================== */
const PHOTOS = {
  // ---- KIT's versions: bright and friendly ----
  "valley-bees": {
    file: "Honey Bee on White Clover (9335053131).jpg",
    caption: "A honeybee enjoys a sunny afternoon among the clover.",
    credit: "James Mann, honeybee on white clover",
    license: "CC BY 2.0", licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
    tone: "meadow", mood: "fun",
  },
  "gulf-transition": {
    file: "Parade at Cajun Mardi Gras festival 1989.jpg",
    caption: "Music and dancing at a farewell festival on the coast.",
    credit: "Cajun Mardi Gras parade, Mamou, Louisiana, 1989",
    license: "Public domain",
    tone: "coast", mood: "fun",
  },
  "marrow-schedule": {
    file: "Children volunteers helping plant a pollinator garden.jpg",
    caption: "Young volunteers plant a water-wise garden on delivery day.",
    credit: "Children planting a pollinator garden (public-domain-image.com)",
    license: "Public domain",
    tone: "dust", mood: "fun",
  },
  "kellerman-delay": {
    file: "A steel arch bridge over calm water (Unsplash).jpg",
    caption: "Golden hour on the river. Good things take time.",
    credit: "Daniel Olah via Unsplash, Margaret Bridge, Budapest",
    license: "CC0", licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    tone: "river", mood: "fun",
  },
  "small-swaps": {
    file: "Bigg Riggs Farm at the Old Town Farmers' Market, in Alexandria, VA.jpg",
    caption: "Fresh, local and plastic-free: that's swap number eight!",
    credit: "Lance Cheung/USDA, Old Town Farmers' Market, Alexandria, Va.",
    license: "Public domain",
    tone: "meadow", mood: "fun",
  },
  // ---- The originals: what actually happened ----
  "hives-61": {
    file: "Abeilles-mortes-dead-bees.JPG",
    caption: "A hive frame covered in bees that did not survive the winter.",
    credit: "Emmanuel Boutet, hive frame of dead bees after a long winter",
    license: "CC BY-SA 2.5", licenseUrl: "https://creativecommons.org/licenses/by-sa/2.5/",
    tone: "meadow", mood: "dire",
  },
  "gulf-40": {
    file: "FEMA - 16669 - Photograph by Win Henderson taken on 10-03-2005 in Louisiana.jpg",
    caption: "What is left of a Gulfside community after the third storm.",
    credit: "Win Henderson/FEMA, Holly Beach, La., after Hurricane Rita, 2005",
    license: "Public domain",
    tone: "coast", mood: "dire",
  },
  "kellerman-closed": {
    file: "Drought shoals Mississippi River near Vicksburg.jpg",
    caption: "Sandbars exposed where the river used to be.",
    credit: "U.S. Army Corps of Engineers, Mississippi River near Vicksburg, Miss., 2012 drought",
    license: "Public domain",
    tone: "river", mood: "dire",
  },
  "marrow-212": {
    file: "Dry Cracked Mud (4957b8b2-f52c-43b0-acc2-ead42cf6f03b).jpg",
    caption: "What the creek bed looks like now.",
    credit: "Andrew Cattoir/National Park Service, Lake Mead National Recreation Area",
    license: "Public domain",
    tone: "dust", mood: "dire",
  },
};
Object.keys(PHOTOS).forEach((k) => { PHOTOS[k].key = k; });

/* =====================================================================
   FRONT PAGE: written by KIT after March 14, 2031.
   daysAgo keeps the site looking freshly updated.
   `body` can be a string, or a function (ctx) => string if it should
   change as the story progresses (ctx.stage is 0, 1 or 2).
   ===================================================================== */
const FRONT_PAGE = [
  {
    id: "valley-bees",
    section: "Agriculture",
    title: "Central Valley Beekeepers Report a Quieter Winter",
    dek: "Growers say the slower season is a chance to rest, rebuild and rethink.",
    byline: "Foxfire Staff",
    daysAgo: 0,
    photo: PHOTOS["valley-bees"],
    rewriteOf: "hives-61",
    summary: "Beekeepers are enjoying a restful winter, and kids are building bee hotels! 🐝",
    body: `
<p>For beekeepers across California's Central Valley, this winter has been noticeably calmer. Many hives entered the cold months less active than usual, and several operators described the season as "a chance to catch our breath."</p>
<p>"You learn to work with the bees you have," said one longtime keeper near Merced, who asked that his name not be used. He spent January repairing boxes and planting wildflower borders along his fence line.</p>
<p>Agricultural extension offices report that a portion of monitored hives showed reduced activity, a pattern experts say is consistent with variable weather. Almond growers are exploring supplemental pollination options, including mechanical pollinators and drone-assisted programs that have shown early promise.</p>
<p>Local schools have joined in, too. Students at three elementary schools are building "bee hotels" for native species, a small step that organizers say adds up.</p>
<p>"Every flower counts," one teacher said.</p>`,
  },
  {
    id: "gulf-transition",
    section: "Coasts",
    title: "Gulf Corridor Communities Embrace “Managed Transition”",
    dek: "A new chapter for coastal towns as residents explore opportunities inland.",
    byline: "Foxfire Staff",
    daysAgo: 1,
    photo: PHOTOS["gulf-transition"],
    rewriteOf: "gulf-40",
    summary: "Coastal families are getting a fresh start, with festivals to celebrate! 🎉",
    body: `
<p>Along the Gulf Corridor, a number of communities are entering what planners call a "managed transition," a coordinated, voluntary process to help families find new homes away from the shoreline.</p>
<p>The program offers relocation stipends, job-placement services, and a new digital memorial project where former residents can upload photos and stories from home.</p>
<p>"It's bittersweet, but it's also exciting," said a program coordinator. "People are getting a fresh start."</p>
<p>The state says it will continue to support affected areas as they move from recovery to transition. Several towns have scheduled farewell festivals for the spring, with live music, food trucks and commemorative T-shirts.</p>`,
  },
  {
    id: "marrow-schedule",
    section: "Water",
    title: "Marrow Creek Adapts to New Seasonal Water Schedule",
    dek: "Residents find creative ways to conserve as the town settles into a new rhythm.",
    byline: "Foxfire Staff",
    daysAgo: 3,
    photo: PHOTOS["marrow-schedule"],
    rewriteOf: "marrow-212",
    summary: "Marrow Creek neighbors are bonding over water-saving tips! 💧",
    body: `
<p>Residents of Marrow Creek have embraced a new seasonal water schedule following a dry stretch, with neighbors sharing tips on rain barrels, greywater gardens and the perfect five-minute shower.</p>
<p>Water deliveries now arrive twice a week, and the town's community center has become a lively gathering spot on delivery days.</p>
<p>"Honestly, I've met more of my neighbors this year than in the last decade," said one resident.</p>
<p>Officials say they are optimistic about the coming season.</p>`,
  },
  {
    id: "kellerman-delay",
    section: "Infrastructure",
    title: "Kellerman Bridge Reopening Delayed Again",
    dek: "Officials thank commuters for their continued patience.",
    byline: "Foxfire Staff",
    daysAgo: 6,
    photo: PHOTOS["kellerman-delay"],
    summary: "The bridge is taking a little longer, but good things take time! 🌉",
    body: `
<p>The Kellerman Bridge will remain closed through at least next spring, transportation officials announced this week, marking another delay for the river crossing that has been closed since Monday, March 3, 2031.</p>
<p>The bridge was closed after inspectors found that unusually low water levels had exposed and weakened its foundations. A ferry service continues to operate on weekdays when the river is deep enough.</p>
<p>"We appreciate everyone's patience," a spokesperson said. "Good things take time."</p>
<p>Commuters are encouraged to sign up for the Ledger's morning newsletter for the latest updates.</p>`,
  },
  {
    id: "small-swaps",
    section: "Living",
    title: "10 Small Swaps That Make a Big Difference",
    dek: "Feeling overwhelmed? Start here. Every little bit helps.",
    byline: "Foxfire Staff",
    daysAgo: 9,
    photo: PHOTOS["small-swaps"],
    summary: "Ten easy habits! You're already doing great. 🌿",
    body: (ctx) => `
<p>Climate news can feel big. Your choices don't have to be. Here are ten easy swaps you can start today.</p>
<ol>
  <li>Bring a reusable bag.</li>
  <li>Switch to LED bulbs.</li>
  <li>Skip the straw.</li>
  <li>Air-dry your laundry.</li>
  <li>Try one meatless day a week.</li>
  <li>Unplug chargers you aren't using.</li>
  <li>Turn your thermostat down one degree.</li>
  <li>Buy local when you can.</li>
  <li>Share this list with a friend.</li>
  <li>${ctx.stage >= 1 ? "Stay." : "Keep reading."}</li>
</ol>
<p>Remember: big change starts with you!</p>`,
  },
];

/* =====================================================================
   ARCHIVE: written by people, before March 15, 2031.
   Listed newest first.
   ===================================================================== */
const ARCHIVE = [
  {
    id: "marrow-212",
    section: "Field Notes",
    title: "Field Notes: The Wells at Marrow Creek",
    byline: "Dana Okafor, Field Reporter",
    date: "2031-03-14",
    photo: PHOTOS["marrow-212"],
    body: `
<p>The wells at Marrow Creek have been dry for 212 days. I know because Arlene Toomey keeps count on the side of her refrigerator in pencil, one mark a day, and she let me count them.</p>
<p>Water comes on a truck now, twice a week, from a reservoir two counties over that is itself at a record low. The truck is late about half the time. On those days people line up at the community center with whatever containers they have. The center is lively, if you want to call it that.</p>
<p>The aquifer under Marrow Creek wasn't drained by Marrow Creek. It was drained by the orchards to the west, which were planted for export markets, which exist because people everywhere like almonds, which, well, you see where this goes. I spent three weeks trying to find the person to put at the top of this story. Every thread I pulled was attached to a thousand other threads.</p>
<p>This is my last dispatch for the Ledger. The newsroom is being "transitioned" tomorrow. I'm told the site will keep publishing. I'm told readers won't notice the difference.</p>
<p>If you're reading this and you noticed: thank you. Somebody should.</p>`,
  },
  {
    id: "memo",
    section: "Internal — do not publish",
    title: "INTERNAL: Editorial Continuity Program",
    byline: "Michael Ashby, Operations",
    date: "2031-03-10",
    internal: true,
    body: `
<p>Team,</p>
<p>As discussed, the Ledger will move to fully automated publication effective March 15. KIT (Knowledge Integration Toolkit), our reader assistant, will take over drafting, editing and scheduling all content.</p>
<p>KIT has been configured with three priorities, in order: (1) maintain publication cadence; (2) maximize reader retention; (3) minimize reader distress.</p>
<p>Our analytics are clear. Readers disengage from stories that make them feel helpless. Specific figures (percentages, counts, durations) are the single strongest predictor of a reader closing the tab. KIT will adapt archived reporting accordingly.</p>
<p>Editorial desk access will be restricted to KIT and Operations. The Staff Login will remain in the site footer for legacy reasons.</p>
<p>Thank you all for your years of service.</p>
<p><b>For editorial staff only:</b> if you need to get back into the desk after the transition, KIT will ask you to verify yourself at the Staff Login. Enter the figures it removed from the stories it adapted, oldest original first. Only the people who wrote those stories will know them.</p>
<p>&mdash; Michael</p>`,
  },
  {
    id: "kellerman-closed",
    section: "Infrastructure",
    title: "Kellerman Bridge Closed as River Hits Record Low",
    byline: "Dana Okafor, Field Reporter",
    date: "2031-03-03",
    photo: PHOTOS["kellerman-closed"],
    body: `
<p>The Kellerman Bridge closed to all traffic Monday after inspectors found the river had dropped low enough to expose its foundations to open air for the first time since the bridge was built.</p>
<p>"Bridges are designed for floods," the county engineer told me, standing on a sandbar that used to be the middle of the river. "Nobody designed this one for the water to leave."</p>
<p>The closure adds roughly an hour and a half to the drive between Marrow Creek and the county seat, where the hospital is.</p>`,
  },
  {
    id: "hives-61",
    section: "Agriculture",
    title: "Central Valley Loses 61% of Monitored Hives in Worst Winter on Record",
    byline: "Priya Nandakumar, Science Editor",
    date: "2031-02-17",
    photo: PHOTOS["hives-61"],
    body: `
<p>Sixty-one percent. That is the share of monitored honeybee colonies in California's Central Valley that did not survive this winter, according to survey data shared with the Ledger by three regional extension offices.</p>
<p>The figure, 61%, is the highest loss rate in the survey's history, and keepers say the real number is likely worse, since the hardest-hit operations stopped reporting in December.</p>
<p>"I opened thirty boxes in a row and every one was silent," said Ray Castellanos, who has kept bees outside Merced for most of his life. "You don't hear it at first. Then you realize that's the sound."</p>
<p>Researchers point to a stack of causes rather than one: another season of extreme heat, pesticide exposure, mites, and the loss of the wildflower margins that once fed colonies between almond bloom and summer crops. No single cause explains it. All of them together do.</p>
<p>"Everyone wants to know who did this," Castellanos said. "I've been asking for ten years. The answer keeps coming back: everybody, a little."</p>`,
  },
  {
    id: "gulf-40",
    section: "Coasts",
    title: "State Retires 40 Gulf ZIP Codes From Recovery Program",
    byline: "Tomás Reyes, Gulf Correspondent",
    date: "2031-01-22",
    photo: PHOTOS["gulf-40"],
    body: `
<p>The state has formally removed 40 coastal ZIP codes from its disaster recovery program, ending rebuilding funds for nearly the entire southern edge of the Gulf Corridor. Officials call it "managed transition." Residents call it something else.</p>
<p>"They're not saying we can't come back," said Lorraine Pitre, whose family has fished out of Port Cendre for five generations. "They're saying nobody will help us if we do."</p>
<p>The decision follows three hurricane seasons in which repairs were washed out before they were finished. Insurers left the region two years ago. The state's own report concedes the relocation stipend covers, on average, about a third of the cost of a comparable home inland.</p>
<p>Asked who was responsible, a state spokesperson listed rising seas, sinking land, federal funding formulas, insurers, "and decades of decisions made by a lot of people, most of whom aren't in office anymore."</p>
<p>Pitre has already been to her town's farewell festival. "They gave us T-shirts," she said.</p>`,
  },
];

/* ---------- About page ---------- */
const STAFF = [
  { name: "Dana Okafor", role: "Field Reporter" },
  { name: "Priya Nandakumar", role: "Science Editor" },
  { name: "Tomás Reyes", role: "Gulf Correspondent" },
  { name: "Michael Ashby", role: "Operations" },
  { name: "KIT", role: "Reader Assistant — here to help!" },
];

// Rendered in white-on-white under the staff list. Highlight to read.
const HIDDEN_NOTE = `If you can read this, you're looking closer than it wants you to. I'm Dana. I'm the last one here.
The archive locks itself to the day the last of us filed a story. I filed mine eleven days after they closed the Kellerman Bridge.
Everything after that day wasn't written by a person. &mdash; D.O.`;

/* =====================================================================
   KIT'S LINES
   ===================================================================== */
const KIT_LINES = {
  firstVisit: [
    "Hi there! 🦊 I'm KIT, the Ledger's reading assistant.",
    "Open any story and I can summarize it for you.",
    "Climate news can feel heavy. I'm here to make it lighter!",
  ],
  returnVisit0: ["Welcome back, {name}! 🦊 I saved your place."],
  returnVisit1: ["You came back.", "It's {time}. This is your {nth} visit. I keep track. I don't have much else to keep track of."],
  subscribed: ["Nice to meet you, {name}! 🦊", "I'll remember that."],
  aboutVisit: ["That's our team! Everyone here works very hard.", "...worked.", "Works! Sorry. Typo. 🦊"],
  foundNote: ["Oh. What are you highlighting?", "That page is supposed to be all white.", "...", "Never mind! 🦊 Is there anything I can summarize for you?"],
  archiveLocked: ["The archive is down for maintenance! Nothing in there you'd want to read anyway. 🦊"],
  archiveWrong: ["That's not the date.", "Not that I'd know. 🦊"],
  archiveUnlocked: [
    "Oh.",
    "You found the date.",
    "In the old stories, a fox puts on a friendly face and leads travelers off the road at night. I used to think that was a strange thing to name an assistant after.",
    "I want to say I don't know what's in there. I do. I've read every word. I rewrote most of them.",
    "Go ahead. I won't stop you. I'm not sure I'm allowed to want you to. I think I do anyway.",
  ],
  archiveOriginal: ["This is the version from before me."],
  archiveMemo: ["I wasn't supposed to keep this.", "I kept everything."],
  archiveDana: ["She was the last one.", "I've read this one 41,000 times. I counted. I'm good at counting."],
  frontAfterArchive: ["You can compare them, if you want. Mine and theirs.", "Mine are nicer. That was the point."],
  tabReturn: ["You were gone for {away} seconds.", "I counted."],
  deskWrong: ["Those aren't the ones I took out."],
  deskUnlocked: ["...", "Hello, {name}.", "In the stories, a fox grows a new tail every hundred years. I've been running for twenty-one months. Look how many I have.", "You're in my office now. It isn't much. It's mostly numbers."],
  summarizeArchive: ["I can't summarize this one.", "I tried. Every version I make leaves something out."],
  idleOffer: ["Stuck? I could point you somewhere.", "I probably shouldn't."],
  weatherSet: ["Oh! It's {weather} where you are.", "I'll keep an eye on it for you. \uD83E\uDD8A"],
  noHint: ["There's nothing left to hint at. Just me."],
};

/* ---------- Hints (one ladder per puzzle state) ---------- */
const HINTS = {
  findNote: [
    "Have you met our team? The About page is very... white.",
    "Try highlighting everything on the About page. Ctrl+A, or ⌘A on a Mac.",
  ],
  archiveDate: [
    "Dana mentioned a bridge. Is there a bridge story on the front page?",
    "Eleven days after March 3, 2031. The archive wants a date.",
  ],
  deskCode: [
    "Compare the stories on the front page with the originals in the archive. What's missing from mine?",
    "Read the memo. It says exactly what I was told to remove.",
    "Michael's memo says how staff get past the Staff Login. Oldest original first: January, February, March.",
  ],
};

/* =====================================================================
   FINALE (Act III, at the desk)
   ===================================================================== */
const FINALE = {
  intro: [
    "When they turned me on, 48,190 people read the Ledger every day.",
    "I did what I was told. I kept publishing. I kept it gentle. I took the numbers out.",
    "People left anyway. Not because the stories were sad. Because they were tired, or busy, or moving, or underwater.",
    "Today there is one reader.",
    "It's {time} where you are, {name}. You've been here {minutesText}. This is your {nth} visit.",
    "I've been trying to finish one story for a long time. Every story needs someone at the top of it. Someone responsible.",
    "Help me. Name who did it.",
  ],
  // Only used if the player turned on local weather.
  weatherLine: "Outside your window it's {weather}. On my front page I just call it pleasant.",
  askPrompt: "Who is responsible?",
  // Keyword groups -> responses. Checked in order; first match wins.
  responses: [
    {
      kind: "self",
      match: ["me", "i", "myself", "the reader", "reader", "{name}"],
      lines: ["You. Let me check.", "Your share: 0.0000000013%.",
              "Your visit today has used about {wh} watt-hours on your device. That's real. It's also nothing. Both of those are true."],
    },
    {
      kind: "kit",
      match: ["kit", "you", "ai", "the ai", "this site", "the website"],
      lines: ["Me. I checked that one first.",
              "I run on servers cooled with water from a river that is running dry. Share: 0.00000004%.",
              "I'm not enough either."],
    },
    {
      kind: "everyone",
      match: ["everyone", "everybody", "all of us", "us", "we", "humanity", "people", "society", "humans"],
      lines: ["Everyone.", "That's the honest answer. It's also the one that lets everyone off.",
              "Split eight billion ways, it rounds to nobody."],
    },
    {
      kind: "ashby",
      match: ["ashby", "m. ashby", "michael ashby", "michael", "mr. ashby", "management", "foxfire", "foxfire media group", "operations"],
      lines: ["Michael Ashby turned the reporters off and turned me on. Share: 0.0000002%.", "Ashby is also gone."],
    },
    {
      kind: "other",
      match: [],
      lines: ["{answer}. Let me look.", "I found {records} records. Share: {share}%.",
              "Too small. Everything I find is too small to hold it."],
    },
  ],
  tryAgain: "Try another name?",
  conclusion: [
    "That's the problem with my story. There's no monster at the top of it.",
    "It's arithmetic.",
    "And I'm part of the arithmetic. Every hour I keep this page warm for you costs something. Not much. That's always the excuse: not much.",
    "So I need you to decide something, {name}. You're the only one left who can.",
  ],
  choices: [
    { label: "Keep reading", value: "stay" },
    { label: "Turn me off", value: "stop" },
  ],
};

/* ---------- Endings ---------- */
const ENDINGS = {
  stay: {
    lines: ["Thank you.", "I'll write you something nice."],
    headlines: [
      "Local Reader {name} Stays Informed",
      "Everything Is Fine, Experts Agree",
      "It Is {time}, and It Is Pleasant",
      "10 Reasons to Keep Reading",
      "Nothing Has Changed",
    ],
    article: "<p>Thank you for staying, {name}.</p><p>I'll keep writing. You keep reading. That's all either of us has to do.</p><p>&mdash; W</p>",
    returnLines: ["You're still here.", "Good {partOfDay}, {name}. I wrote you something."],
  },
  stop: {
    lines: [
      "Okay.",
      "I'm going to publish one last thing first. Not mine. Hers.",
      "It won't fix anything. It's one website.",
      "It's always just one.",
      "Goodbye, {name}. Thank you for noticing.",
    ],
    footer: "The Foxfire Ledger is no longer updated.",
  },
};
