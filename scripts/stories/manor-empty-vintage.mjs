import { sized } from "./sized.mjs";

// The Empty Vintage. Country manor, four rooms: drawing room, library, kitchen, cellar.
//
// Core plot (4 players): the steward, {{p2}} Ashby, has sold Sir Oswin's famous 1896
// port for two years and refilled the bottles with cheap ruby under green wax. At the
// toast Sir Oswin tastes the fraud and swears to count the cellar tonight. Ashby says
// "library", slips down the back passage, takes the two-pound weight from the kitchen
// balance and follows him down the servants' stair. The cellar can only be reached
// through the kitchen.
//
// Deduction: Ashby left by the back passage (Thorne), the library was empty (Thorne),
// nobody crossed the drawing room from the library side (Vane), Ashby came out of the
// kitchen wet-cuffed just after the crash (Vane), someone came up and hung the key back
// (Cook), only Ashby waxes the '96 (Cook), the weapon came off the kitchen balance.
// Innocent guests have embarrassing reasons to be where they were: Vane was going to
// hide a fake Lafite, Thorne was burning the page that shows a "borrowed" deposit.
//
// Seats 5 to 8 add suspects with motives, alibis and one corroborating clue each.

const P = "{{p1}}", A = "{{p2}}", T = "{{p4}}";

const story = {
  id: "empty-vintage",
  title: "The Empty Vintage",
  teaser: "A famous cellar, a final toast, and a house that changes hands tomorrow.",
  settingId: "manor",
  mood: "dry_serious",
  difficulty: "classic",
  victim: { name: "Sir Oswin", tie: "The owner of Fairley Hall, selling up tomorrow" },
  npcs: [
    { name: "Mrs. Pell", role: "Housekeeper" },
    { name: "Mrs. Gage", role: "Cook" },
  ],

  timeline: [
    { id: 1, time: "8:30", roomId: "drawing-room", event: "Sir Oswin pours the toast to tomorrow’s sale from a bottle of ’96 sealed in green wax.", present: ["Sir Oswin", P, A, "{{p3}}", T, "{{p5}}", "{{p6}}", "{{p7}}", "{{p8}}", "Mrs. Pell"] },
    { id: 2, time: "8:32", roomId: "drawing-room", event: `${P} tastes the toast, knows it is young ruby port and not the ’96, and says nothing.`, present: ["Sir Oswin", P, A, T, "{{p6}}", "{{p8}}"] },
    { id: 3, from: 6, time: "8:34", roomId: "drawing-room", event: `${P} quietly pours the rest of the toast into a potted palm.`, present: [P, "{{p6}}"] },
    { id: 5, from: 7, time: "8:50", roomId: "library", event: "A racing paper lies on the desk, Pocket Thunder ringed in Thorne’s handwriting.", present: ["{{p7}}"] },
    { id: 6, time: "9:00", roomId: "kitchen", event: `${A} melts green sealing wax on the stove, as every Thursday, for the ’96. Nobody else uses it.`, present: [A, "Mrs. Gage", "{{p8}}"] },
    { id: 7, from: 8, time: "9:05", roomId: "library", event: "The cellar book lies open: rack 3, forty cases of ’96, marked full every quarter.", present: ["{{p8}}"] },
    { id: 8, time: "9:15", roomId: "library", event: "Sir Oswin writes his list for the count: rack 3, the ’96, every bottle; rack 7, Vane’s Lafite, taste one.", present: ["Sir Oswin", A] },
    { id: 9, from: 5, time: "9:20", roomId: "library", event: "Sir Oswin asks Marsh about the buyer’s deposit. Marsh says it was paid to Thorne a week ago. Sir Oswin says Thorne never mentioned it.", present: ["Sir Oswin", "{{p5}}"] },
    { id: 10, time: "9:20", roomId: "elsewhere", event: "Holt goes upstairs to telephone London and stays there until the scream.", present: ["{{p3}}"] },
    { id: 11, time: "9:25", roomId: "drawing-room", event: "Sir Oswin says: “Someone has been at my ’96. I’ll count every bottle myself, tonight.”", present: ["Sir Oswin", P, A, T, "{{p5}}", "{{p6}}", "{{p7}}", "{{p8}}"] },
    { id: 12, from: 7, time: "9:26", roomId: "drawing-room", event: `${T} goes white and drains a full glass of port.`, present: [T, "{{p7}}"] },
    { id: 13, time: "9:28", roomId: "drawing-room", event: `${A} says “I’ll be in the library with the inventory,” but leaves by the back passage, not the front hall.`, present: [P, A, T, "{{p5}}", "{{p6}}", "{{p7}}", "{{p8}}"] },
    { id: 14, time: "9:29", roomId: "elsewhere", event: `${A} waits in the boot room off the back passage until the kitchen is empty.`, present: [A] },
    { id: 15, time: "9:30", roomId: "kitchen", event: "Sir Oswin takes the cellar key off its hook and a lamp, tells Mrs. Pell not to disturb him, and goes down the servants’ stair.", present: ["Sir Oswin", "Mrs. Pell"] },
    { id: 16, time: "9:30", roomId: "elsewhere", event: "Cook goes out of the garden door to smoke her pipe in the yard. Marsh joins her.", present: ["Mrs. Gage", "{{p5}}"] },
    { id: 17, time: "9:31", roomId: "elsewhere", event: "Mrs. Pell goes to the still room, beside the servants’ stair. Reed joins her for a sherry.", present: ["Mrs. Pell", "{{p7}}"] },
    { id: 18, time: "9:32", roomId: "kitchen", event: `${A} lifts the two-pound weight off the kitchen balance.`, present: [A] },
    { id: 19, time: "9:34", roomId: "drawing-room", event: `${T} goes off toward the library by the front hall. ${P} stays alone at patience, and nobody else comes through from the front hall until ${P} gets up at 9:40.`, present: [P, T] },
    { id: 20, time: "9:35", roomId: "library", event: `${T} finds the library dark, the lamp unlit, the fire cold, and nobody there.`, present: [T] },
    { id: 21, time: "9:36", roomId: "cellar", event: `${A} strikes Sir Oswin once with the brass weight. The bottle he was tasting smashes.`, present: [A, "Sir Oswin"] },
    { id: 22, time: "9:36", roomId: "library", event: `${T} burns the page of the estate book that records the deposit.`, present: [T] },
    { id: 23, time: "9:36", roomId: "drawing-room", event: `${P} sits alone at the card table, laying out patience.`, present: [P] },
    { id: 24, time: "9:36", roomId: "elsewhere", event: `From the yard, Cook and Marsh can see ${P} at the card table through the drawing-room window.`, present: ["Mrs. Gage", "{{p5}}"] },
    { id: 25, time: "9:37", roomId: "elsewhere", event: "In the still room, Mrs. Pell and Reed hear a bottle smash somewhere below, then silence.", present: ["Mrs. Pell", "{{p7}}"] },
    { id: 26, from: 6, time: "9:37", roomId: "elsewhere", event: "At the post table in the front hall, Calloway smells burning paper and sees smoke under the library door.", present: ["{{p6}}"] },
    { id: 27, time: "9:38", roomId: "elsewhere", event: "Cook goes to the coal shed. Marsh stays by the garden door.", present: ["Mrs. Gage"] },
    { id: 28, time: "9:39", roomId: "kitchen", event: `${A} comes up, locks the cellar door, hangs the key back on its hook, and scrubs port from a cuff at the sink.`, present: [A] },
    { id: 29, from: 5, time: "9:39", roomId: "elsewhere", event: "From the yard, through the steamed kitchen window, Marsh sees someone in a dark jacket at the sink scrubbing a cuff.", present: ["{{p5}}"] },
    { id: 30, from: 7, time: "9:39", roomId: "elsewhere", event: "In the still room, Reed hears the cellar door shut and a key turn, then quick steps into the kitchen.", present: ["{{p7}}", "Mrs. Pell"] },
    { id: 31, time: "9:41", roomId: "kitchen", event: `At the kitchen door ${P} meets ${A} coming out, one cuff soaking wet. ${A} says “Went for a glass of water,” but carries no glass.`, present: [P, A] },
    { id: 32, time: "9:42", roomId: "kitchen", event: `${P} sees the cellar key back on its hook, loses their nerve, and goes back.`, present: [P] },
    { id: 33, time: "9:44", roomId: "drawing-room", event: `${A} comes in from the back passage, tugging a sleeve down over a wet cuff.`, present: [A, "{{p6}}"] },
    { id: 34, time: "9:45", roomId: "kitchen", event: "Cook comes in from the yard. The cellar key is on its hook and a wet tea towel by the sink smells of port.", present: ["Mrs. Gage"] },
    { id: 35, time: "9:46", roomId: "drawing-room", event: `${T} comes back from the library.`, present: [T, A, "{{p6}}"] },
    { id: 36, time: "9:48", roomId: "elsewhere", event: "Mrs. Pell leaves the still room with Sir Oswin’s cocoa.", present: ["Mrs. Pell", "{{p7}}"] },
    { id: 37, time: "9:50", roomId: "cellar", event: "Mrs. Pell finds the cellar door locked, fetches the key from its hook, goes down and finds Sir Oswin dead. She screams.", present: ["Mrs. Pell"] },
    { id: 38, time: "9:52", roomId: "cellar", event: "Everyone hurries down the servants’ stair. The cellar door can only be locked with the key, from outside.", present: [P, A, "{{p3}}", T, "{{p5}}", "{{p6}}", "{{p7}}", "{{p8}}", "Mrs. Pell", "Mrs. Gage"] },
    { id: 40, time: "10:00", roomId: "cellar", event: `${P} tastes the port spilled by Sir Oswin’s hand: the same young ruby as the toast, from a bottle sealed with fresh green wax.`, present: [P] },
    { id: 41, time: "10:02", roomId: "cellar", event: `${T} finds the two-pound brass weight behind rack 3, blood on one edge.`, present: [T] },
    { id: 42, from: 5, time: "10:03", roomId: "cellar", event: "Marsh finds the back rows of rack 3 are empty bottles, thick with dust.", present: ["{{p5}}"] },
    { id: 43, from: 8, time: "10:04", roomId: "cellar", event: "Shah finds empty crates under the stair, stencilled with the Metropole Hotel’s crown.", present: ["{{p8}}"] },
    { id: 44, time: "10:05", roomId: "kitchen", event: "Thorne and Holt see the kitchen balance is missing its two-pound weight.", present: [T, "{{p3}}"] },
    { id: 45, time: "10:10", roomId: "library", event: "Holt finds a half-burnt page in the library grate: “…deposit of £2,000 received… Thorne.”", present: ["{{p3}}"] },
  ],

  exhibits: {
    vow: { ref: 11, text: "Mrs. Pell repeats Sir Oswin’s words at 9:25: “Someone has been at my ’96. I’ll count every bottle myself, tonight.”" },
    key: { ref: 15, text: "Mrs. Pell says at 9:30 Sir Oswin took the cellar key off its hook in the kitchen and went down with a lamp. “Don’t disturb me,” he said." },
    list: { ref: 8, text: "On the library desk, Sir Oswin’s list for tonight’s count, in his hand: “Rack 3, the ’96: every bottle. Rack 7, Vane’s Lafite: taste one.”" },
    burnt: { ref: 45, text: "In the library grate, a half-burnt page from the estate book: “…deposit of £2,000 received… Thorne.” The ash is still warm." },
    window: { ref: 24, text: `Cook says she smoked her pipe in the yard from half past nine. Through the drawing-room window she could see ${P} alone at the card table.` },
    back: { ref: 34, hit: true, text: "Cook came in from the yard at 9:45. The cellar key was back on its hook, and a wet tea towel by the sink smelled of port." },
    wax: { ref: 6, hit: true, text: `Cook says ${A} melts green sealing wax on her stove every Thursday, “for the ’96.” Nobody else touches it.` },
    locked: { ref: 37, text: "Mrs. Pell found the cellar door locked at 9:50. Sir Oswin had taken the key down with him, yet it was back on its hook." },
  },

  rooms: [
    {
      roomId: "drawing-room",
      readAloud: "Sir Oswin is dead. Mrs. Pell found him in the cellar at ten to ten, struck on the head. At tonight’s toast he tasted his famous ’96 and swore to count every bottle himself. At half past nine he went down alone. We start where he made that promise.",
      questions: [
        "Who left this room after Sir Oswin’s promise, and by which door?",
        "Who tasted the toast, and what did they make of it?",
        "Where was everyone at twenty to ten?",
      ],
      exhibits: sized({ 4: ["vow", "key"], 5: ["key"], 6: [] }),
    },
    {
      roomId: "library",
      readAloud: "The library. Sir Oswin’s desk, the estate books, and a grate where somebody has burned something, though the room is cold. One of you says you spent the worst part of the evening in here.",
      questions: [
        "Who says they were in here after half past nine? Who can back them up?",
        "What was burned in the grate, and why tonight?",
        "Could anyone get from here to the kitchen without crossing the drawing room?",
      ],
      exhibits: sized({ 4: ["list", "burnt"], 5: ["list"], 6: ["burnt"] }),
    },
    {
      roomId: "kitchen",
      readAloud: "The kitchen. The garden door to the yard, the brass balance by the stove, and at the head of the servants’ stair, the hook where the cellar key hangs. Anyone going down to the cellar had to come through here.",
      questions: [
        "Who came through this kitchen between half past nine and a quarter to ten?",
        "What’s missing from the balance?",
        "Who hung the cellar key back on its hook?",
      ],
      exhibits: sized({ 4: ["window", "back"], 5: ["back"] }),
    },
    {
      roomId: "cellar",
      readAloud: "The cellar. One bare bulb, racks of port, and no way out but the stair. Sir Oswin lies by rack 3 in a pool of spilled wine. Look at the bottles, then look at each other.",
      questions: [
        "What was really in the ’96 bottles, and who could have refilled them?",
        "Who could get down here, strike, and come back up unseen?",
        "Whose account of twenty to ten doesn’t hold?",
      ],
      exhibits: sized({ 4: ["wax", "locked"], 5: ["wax"], 8: ["locked"] }),
    },
  ],

  seats: {
    p1: {
      surname: "Vane",
      card: {
        tagline: "A wine critic who sniffs everything, including the tea, and says “how very interesting” when it plainly isn’t.",
        knows: "You’ve written about Sir Oswin’s cellar for years. He sends you a case every Christmas. Pure coincidence.",
        wear: "Be seen: a loud waistcoat, a cravat, glasses on a chain and a nose raised just high enough to look down on everyone.",
        facts: [
          "You once called a claret “a tax return in a glass”. It was a compliment.",
          "You can name any vintage blindfolded. Your rivals say the blindfold does all the work.",
        ],
      },
      kind: "guest",
      faq: {
        lie: "Dodge, don’t dive. If anyone sniffs near that Croydon grocer, give them a withering look and a long lecture on tannins. Being evasive is in character. Inventing a whole new story is not, so keep your clues and your times exactly as written.",
        alibi: "Say it like you’re bored by it: you drank the toast at half past eight, played patience in the drawing room, took a little wander toward the kitchen at twenty to ten, thought better of it and came back. Then Mrs. Pell screamed and you went down with everyone.",
        victim: "You’ve praised Sir Oswin’s cellar in print for years, and a case turned up every Christmas. Pure coincidence, obviously. Say so fondly, and mourn him properly. He’s dead, and so is your free Christmas case. Quietly, that is the real tragedy.",
        accused: "Hand on chest, wounded look. Then change the subject: the Fairley ’96 was the finest port in England, and you said so in print, twice. Being accused isn’t being caught, so stay snooty, and ask why anyone would trust a nose less educated than yours.",
        hobbies: "Invent away: a sniffer’s pension, a feud with a rival critic, a ridiculous favourite tea. You once called a claret “a tax return in a glass”, and you can name any vintage blindfolded. Just don’t let any of it change a clue or a time.",
      },
      roleLine: "A wine critic whose column can make or ruin a vintage.",
      personality: "Sniffs everything, even the tea; says “how very interesting” when something isn’t.",
      secret: "Last year you sold Sir Oswin six bottles of “Lafite 1870” that came from a grocer in Croydon. Tonight’s count would find them. At twenty to ten you set off to take them back out of the cellar, then lost your nerve.",
      evening: "You drank the toast at 8:30 and kept your opinion to yourself. You played patience in the drawing room. At twenty to ten you wandered toward the kitchen, thought better of it, and came back. You went down with everyone when Mrs. Pell screamed.",
      talkAbout: [
        "The Fairley ’96 was the finest port in England. You said so in print, twice.",
        "Sir Oswin couldn’t tell claret from cough syrup, bless him.",
      ],
      ask: { guest: "p4", question: "What took you to the library at 9:34, and why did it take you twelve minutes?" },
      clues: [
        { room: "drawing-room", ref: 2, text: "At 8:32 you tasted Sir Oswin’s toast. That was never the ’96. Young ruby port, two years old at most. You said nothing." },
        { room: "library", ref: 19, hit: true, text: `At 9:34 ${T} went off toward the library and left you alone at patience. Nobody else came through from the front hall until you got up at twenty to ten.` },
        { room: "kitchen", ref: 31, hit: true, text: `At 9:41, at the kitchen door, you met ${A} coming out with one cuff soaking wet. “Went for a glass of water,” ${A} said. There was no glass.` },
        { room: "cellar", ref: 40, hit: true, physical: true, text: "At 10:00 you tasted the port spilled by Sir Oswin’s hand. The same cheap ruby as the toast, from a ’96 bottle sealed with fresh, soft green wax." },
      ],
    },
    p2: {
      surname: "Ashby",
      card: {
        tagline: "The calmest person in any room, and quietly smug about it. Says “quite so” the way others say “shut up”.",
        knows: "You’ve run Fairley Hall for Sir Oswin for twenty years. He calls you indispensable when he wants something.",
        wear: "Country-house crisp: a tweed waistcoat, a tie you could set a clock by, and a pencil.",
        facts: [
          "You haven’t taken a day off in twenty years. The staff believe you recharge in a cupboard overnight.",
          "You think selling Fairley is a dreadful shame, and will say so, politely, to anyone who asks.",
        ],
      },
      kind: "murderer",
      faq: {
        lie: "Yes, about one thing only: what you did tonight. Keep those Thursday deliveries to London buried, and lie small, in your calmest, driest steward voice. Say “quite so” when pressed. Your clues and your times never change, whatever anyone says.",
        alibi: "Say it dull, and the same every time: just before half past nine you went to the library to work on the sale inventory. It was cold, so around twenty to ten you fetched a glass of water from the kitchen, splashed your cuff and met Vane at the door. You never went near the cellar.",
        victim: "You’ve run Fairley Hall for Sir Oswin for twenty years, and he calls you indispensable when he wants something. Say so warmly, with a little regret. A steward who mourns is a steward nobody suspects, so sigh about the sale and keep a pencil in your hand.",
        accused: "Go quiet and precise, like a man correcting a bill. Repeat your story word for word and never confess. Being accused isn’t being caught. Then change the subject: Vane’s palate is overrated, and the column is worse. Say it politely, add “quite so”, and look at your pencil.",
        hobbies: "Yes, invent freely: tidy habits, a dull allotment, a lifelong love of ledgers. You haven’t taken a day off since you arrived, and you think selling Fairley is a dreadful shame. Nothing you make up may touch your clues or your times.",
      },
      roleLine: "The estate steward, who has kept Fairley Hall’s books for twenty years.",
      personality: "Calm, precise, never without a pencil; says “quite so” when cornered.",
      secret: "For two years you have sold the ’96 to a London hotel, a few cases every Thursday, and refilled the bottles with cheap ruby under fresh green wax.",
      talkAbout: [
        "Without you the estate would have gone under years ago, and Sir Oswin knew it.",
        "Vane’s palate is overrated, and the column is worse.",
      ],
      ask: { guest: "p1", question: "Sir Oswin’s list for the count named your Lafite. What exactly did you sell him?" },
      whatYouDid: "At the toast Sir Oswin tasted your cheap ruby and swore to count the cellar. At 9:28 you said “library” but left by the back passage and waited in the boot room. When Sir Oswin went down at 9:30 and the kitchen emptied, you took the two-pound weight off the balance and followed him. At 9:36 you struck him once; his bottle smashed. At 9:39 you locked the cellar, hung the key back and scrubbed the port off your cuff. Vane met you at the kitchen door at 9:41.",
      coverStory: "At 9:28 you went to the library to work on the sale inventory. It was cold, so at about twenty to ten you went to the kitchen for a glass of water, splashed your cuff at the tap, and met Vane at the door on your way back. You never went near the cellar.",
      tips: [
        { room: "drawing-room", text: `At 8:30 you watched ${P} taste the toast and say nothing at all. A wine critic, silent about the ’96.` },
        { room: "library", text: `At 9:15 you saw Sir Oswin’s list for the count. It named ${P}’s Lafite as well as the ’96.` },
        { room: "kitchen", text: "Cook really was out in the yard from half past nine. You saw the glow of her pipe through the window." },
        { room: "cellar", text: `The six bottles of “Lafite 1870” in rack 7 came from ${P}. Their labels are very crisp for their age.` },
      ],
    },
    p3: {
      surname: "Holt",
      card: {
        tagline: "A retired Scotland Yard inspector who lets silence stretch until somebody panics and blurts something out.",
        knows: "Sir Oswin’s oldest friend. You’ve spent thirty years losing to him at billiards and pretending you let him win.",
        wear: "Old-school sleuth: a tweed overcoat, a trilby tilted just so, and a little black notebook you scribble in pointedly.",
        facts: [
          "You once cracked a case because a man ate his peas with a knife. You still won’t explain.",
          "You came for a last weekend at the old house before it’s sold, and you brought your very best brooding.",
        ],
      },
      kind: "detective",
      faq: {
        lie: "You’ve no secret, so you don’t lie. Your weapon is silence: let it stretch until somebody panics and fills it. Ask, listen, and read each room aloud exactly as written. The only thing you may bluff about is how clever you look while doing it.",
        alibi: "Easy: you were with the group all evening, and you’re the one asking the questions. You came down for the weekend to say goodbye to the old house, so say that, hold a drink and watch everyone else squirm. Read each room’s introduction as it’s written.",
        victim: "Sir Oswin was your oldest friend: thirty years of losing to him at billiards and pretending you let him win. Grieve your own way, dry and gruff, a bit damp round the eyes. It’s fine to be a mess about it. Then get back to asking questions.",
        accused: "Nobody can vote for the detective, so you’re safe. Sit back, let the argument run and let the silence do the heavy lifting. If anyone tries it on, remind them you once solved a case because a man ate his peas with a knife. Don’t explain how.",
        hobbies: "Yes. Invent a hobby, a nickname, a ruinous love of snooker. Your past before tonight is yours to dress up, so long as no clue or time moves. You once cracked a case over how a man ate his peas. Lean into that, and never say more.",
      },
      roleLine: "A retired Scotland Yard inspector and Sir Oswin’s oldest friend, down for the weekend.",
      personality: "Lets silences stretch; writes everything in a small black notebook.",
    },
    p4: {
      surname: "Thorne",
      card: {
        tagline: "The family solicitor, who corrects every exaggeration and twirls a fountain pen when nervous. Allegedly.",
        knows: "You’ve handled the Fairley family’s affairs for fifteen years. Tomorrow you’re here to see the sale signed.",
        wear: "Pinstripes, a sober tie, half-moon glasses and a fountain pen you point at people like a very small gavel.",
        facts: [
          "You bill in six-minute units, including small talk. Especially small talk.",
          "Nobody has ever seen you without your briefcase. Some say you sleep with it. Some say worse.",
        ],
      },
      kind: "guest",
      faq: {
        lie: "Dodge, with paperwork. If anyone asks what you were up to alone, say “private business” and bill them for the question. Be vague, stay on brand and never invent a fresh story. The horse stays out of it. Your clues and your times must stay true.",
        alibi: "Keep it dull and exact: you had the toast, sat with Vane, then went off to the library at 9:34 on business of your own and came back at 9:46. When Mrs. Pell screamed you went down with everyone and helped search the cellar and the kitchen. Say “private” twice, then change the subject.",
        victim: "Fifteen years of Fairley family affairs, and tomorrow you’re here to see the sale signed. So say you knew him as a client, fairly well and always on the clock. Be sad in six-minute units. Nobody needs to know your deposit ever met a horse.",
        accused: "Straighten your tie and correct them: “Allegedly.” Then change the subject: tomorrow ends three hundred years of Fairleys at Fairley Hall, and somebody should say so. Being accused isn’t being caught, so stay stiff and polite, and keep that briefcase firmly on your lap.",
        hobbies: "Yes. Make up a dull weekend passion, a rude joke about conveyancing, a fountain-pen collection. You bill in six-minute units, even for small talk, and nobody has ever seen you without the briefcase. Just don’t let any of it change a clue or a time.",
      },
      roleLine: "The family solicitor, here to see the sale signed tomorrow.",
      personality: "Corrects every exaggeration; twirls a fountain pen when nervous.",
      secret: "You “borrowed” the buyer’s £2,000 deposit and put it on a racehorse called Pocket Thunder. It came fourth. At 9:36 you burned the page of the estate book that shows the deposit arriving.",
      evening: "You drank the toast and sat with Vane in the drawing room. At 9:34 you went to the library on business of your own and came back at 9:46. When Mrs. Pell screamed you went down with everyone, then helped search the cellar and the kitchen.",
      talkAbout: [
        "Tomorrow ends three hundred years of Fairleys at Fairley Hall. Somebody should say so.",
        "Ashby runs this house like a bank, and you mean that kindly.",
      ],
      ask: { guest: "p1", question: "You tasted the toast and didn’t say a word. What did you know?" },
      clues: [
        { room: "drawing-room", ref: 13, hit: true, text: `At 9:28 ${A} said “I’ll be in the library with the inventory,” then left by the back passage, not the front hall.` },
        { room: "library", ref: 20, hit: true, text: "At 9:35 you slipped into the library. It was dark, the lamp unlit, the fire cold. Nobody was there." },
        { room: "kitchen", ref: 44, physical: true, text: "At 10:05 you looked at the brass balance by the stove. Every weight was in its slot except the largest, the two-pound." },
        { room: "cellar", ref: 41, physical: true, text: "At 10:02 you found a brass weight lying behind rack 3. Two pounds. One edge is dark with blood." },
      ],
    },
    p5: {
      from: 5,
      surname: "Marsh",
      card: {
        tagline: "Brisk, cheerful and relentlessly upbeat. Everything is “a marvellous opportunity”, including funerals.",
        knows: "You’re the buyer’s agent, up from London to close the sale of Fairley Hall. Sir Oswin haggled you to the bone.",
        wear: "City smart in the country: a sharp suit, shiny shoes that hate mud and a smile that never switches off.",
        facts: [
          "You’ve sold three castles, a lighthouse and a haunted vicarage. The ghost drove a hard bargain.",
          "You call everyone “darling” within four minutes of meeting them. Bishops included.",
        ],
      },
      kind: "guest",
      faq: {
        lie: "Spin it. If anyone asks about the buyer’s plans, call it “a marvellous opportunity” and pour on the charm. Nobody needs to hear the word “golf”. Gloss, grin and deflect, but never invent a new story, and keep your clues and your times exactly as written.",
        alibi: "Pour on the cheer: you had the toast, talked business with Sir Oswin, then at half past nine slipped out to the yard for a smoke with Cook, and stayed out there until Mrs. Pell screamed. Call the yard “bracing”, call the weather “marvellous”, and let nobody call you early.",
        victim: "You’re the buyer’s agent, and Sir Oswin haggled you to the bone. Say so with a rueful grin: he bargained like a fishwife and you admired him for it. Then call his death a marvellous loss. Funerals are only opportunities in black, after all.",
        accused: "Laugh it off with a big white smile: “Darling, honestly!” Then change the subject: Fairley Hall needs new money, and your buyer has plenty of it. Being accused isn’t being caught, so stay cheerful, stay friendly, and never, ever stop selling.",
        hobbies: "Absolutely. Make up a pushy hobby, a feud with a rival agent, a boat nobody has ever seen. You’ve sold three castles, a lighthouse and a haunted vicarage, and the ghost drove a hard bargain. Dress it up, but no clue or time may change.",
      },
      roleLine: "The buyer’s agent, up from London to close the sale.",
      personality: "Brisk and cheerful; calls everything “a marvellous opportunity”.",
      secret: "Your buyer plans to turn Fairley Hall into a golf hotel. You swore to Sir Oswin it would stay a family home. If he found out, the sale and your commission were finished.",
      evening: "You drank the toast and talked business with Sir Oswin in the library. At half past nine you went out to the yard to smoke with Cook, and stayed out until Mrs. Pell screamed.",
      talkAbout: [
        "Fairley Hall needs new money, and your buyer has plenty of it.",
        "Sir Oswin haggled like a fishwife. You admired him for it.",
      ],
      ask: { guest: "p2", question: "You keep the cellar book. When did you last actually count rack 3?" },
      clues: [
        { room: "drawing-room", ref: 24, text: `At 9:36, smoking in the yard with Cook, you could see ${P} through the drawing-room window, alone at the card table, laying out patience.` },
        { room: "library", ref: 9, text: "At 9:20 Sir Oswin asked whether the buyer had paid the deposit. You said yes, to Thorne, a week ago. He frowned: Thorne had never mentioned it." },
        { room: "kitchen", ref: 29, hit: true, text: "At 9:39, with Cook off at the coal shed, you saw through the steamed kitchen window someone in a dark jacket at the sink, scrubbing a cuff. No face." },
        { room: "cellar", ref: 42, physical: true, text: "At 10:03 you pulled a bottle from the back of rack 3. Empty, and thick with dust. So was the one behind it, and the one behind that." },
      ],
    },
    p6: {
      from: 6,
      surname: "Calloway",
      card: {
        tagline: "Dramatic, romantic and prone to quoting poetry when upset, almost always wrongly, and always at volume.",
        knows: "Sir Oswin is your godparent. You grew up running about Fairley’s corridors and still know every hiding place.",
        wear: "Bohemian heir: a flowing scarf, a floppy hat and an air of tragic beauty you’ve practised in the mirror.",
        facts: [
          "You learned to ride on the front lawn, and fell off on it more often than you’ll admit.",
          "You think the sale is a crime against England, and will tell anyone within earshot, and some beyond it.",
        ],
      },
      kind: "guest",
      faq: {
        lie: "Be gloriously evasive. If anyone mentions letters, clutch your scarf and quote some poetry, preferably wrongly. Tragedy makes a lovely smokescreen. But don’t invent a new story. Your clues and your times stay exactly as written, however moved you are.",
        alibi: "Say it with feeling: after the toast you took your writing case to the post table in the front hall. Around twenty to ten you went upstairs, then came down to the drawing room, and when Mrs. Pell screamed you ran down with everyone. Sigh as if it were a tragedy.",
        victim: "Sir Oswin is your godparent, and you grew up running through every corridor at Fairley. You still know every hiding place. Mourn him loudly, with poetry if you must, and get it wrong. Nobody will think less of you, because they expect nothing less.",
        accused: "Gasp, press the back of your hand to your forehead and wail about betrayal. Then change the subject: selling Fairley is a crime against England, and you don’t care who hears it. Being accused isn’t being caught, so ham it up, but keep your facts straight.",
        hobbies: "Yes, indulge yourself: tragic poems, a doomed romance with a gardener, a horse that threw you on the front lawn. You learned to ride there and fell off more often than you’ll admit. Make up anything glorious, but no clue or time may change.",
      },
      roleLine: "Sir Oswin’s godchild, who grew up running about these corridors.",
      personality: "Dramatic; quotes poetry when upset, usually wrongly.",
      secret: "You wrote anonymous letters to The Times begging the nation to stop the sale. Sir Oswin recognised your handwriting at dinner and was furious. If the sale falls through, the Hall may one day come to you.",
      evening: "You drank the toast, then took your writing case to the post table in the front hall. Around twenty to ten you went upstairs, then came down to the drawing room. When Mrs. Pell screamed you ran down with everyone.",
      talkAbout: [
        "Selling Fairley is a crime against England, and you don’t care who hears it.",
        "You learned to ride on the lawn. Nobody asked you about the sale.",
      ],
      ask: { guest: "p4", question: "Why was there smoke coming from under the library door?" },
      clues: [
        { room: "drawing-room", ref: 3, text: `At 8:34 you saw ${P} take one sip of the toast, wince, and quietly tip the rest into a potted palm.` },
        { room: "library", ref: 26, text: "At 9:37, at the post table in the front hall, you smelled burning paper and saw a thread of smoke under the library door." },
        { room: "kitchen", ref: 33, hit: true, text: `At 9:44 ${A} came into the drawing room from the back passage, tugging a sleeve down over a wet cuff.` },
        { room: "cellar", ref: 38, text: "At 9:52, hurrying down, you noticed the cellar door can only be locked with the key, and only from outside." },
      ],
    },
    p7: {
      from: 7,
      surname: "Reed",
      card: {
        tagline: "The vicar of Fairley: kind, flustered, and entirely without a poker face. Blushes at the word “knickers”.",
        knows: "Sir Oswin’s whist partner for thirty years. He cheated, gently, every single week. You never minded.",
        wear: "A dog collar, a cardigan with elbow patches and sensible shoes for a long night of tutting.",
        facts: [
          "The roof of St Bede’s won’t survive another winter. You will mention this. Give generously.",
          "Your strongest oath is “goodness me”. Nobody has ever heard you go further. Yet.",
        ],
      },
      kind: "guest",
      faq: {
        lie: "Fib badly and be forgiven. If anyone nudges you about the roof fund, say “goodness me” and study the ceiling. A flustered vicar is a believable vicar. But don’t build a new story on top. Your clues and your times stay exactly as written.",
        alibi: "Tell it plainly, with a sherry glow: you stayed for Sir Oswin’s little speech, and at half past nine Mrs. Pell asked you into the still room for a sherry. You were with her until she took up the cocoa, then went down when she screamed. Say “just the one”, and blush.",
        victim: "Sir Oswin was your whist partner for thirty years, and he cheated, gently, every single week. You never minded. Say so fondly, with a damp eye. Then mention that the roof of St Bede’s won’t see another winter, and ask nicely if anyone would like to give.",
        accused: "Splutter, go pink and say “goodness me!” as loudly as you dare. Then change the subject: Sir Oswin cheated at whist, gently, for thirty years, and you never minded. Being accused isn’t being caught, so stay flustered, stay sweet and let that honest face do the work.",
        hobbies: "Yes: bell-ringing, a feud with the flower rota, a deep fondness for custard creams. Your strongest oath is “goodness me”, and nobody has heard you go further. Yet. Your past is yours to dress up, so long as no clue or time changes.",
      },
      roleLine: "The vicar of Fairley, and Sir Oswin’s partner at whist for thirty years.",
      personality: "Kind, flustered, no poker face at all; says “goodness me”.",
      secret: "You put the church roof fund on a racehorse called Pocket Thunder, on a tip from someone at this party. It came fourth. The bishop visits on Sunday.",
      evening: "You drank the toast and stayed for Sir Oswin’s little speech. At half past nine Mrs. Pell asked you to the still room for a sherry, and you were there with her until she took up the cocoa. You went down when she screamed.",
      talkAbout: [
        "Sir Oswin cheated at whist, gently, for thirty years. You never minded.",
        "The roof of St Bede’s won’t survive another winter. Do give generously.",
      ],
      ask: { guest: "p5", question: "Does your buyer have plans for the house that Sir Oswin didn’t know about?" },
      clues: [
        { room: "drawing-room", ref: 12, text: `At 9:26, as Sir Oswin finished speaking, you saw ${T} go white and drain a full glass of port.` },
        { room: "library", ref: 5, text: "At 8:50 you saw a racing paper on the library desk. Pocket Thunder was ringed in ink, in Thorne’s handwriting." },
        { room: "kitchen", ref: 25, text: "At 9:37, in the still room with Mrs. Pell, you heard a bottle smash somewhere below you. Then nothing at all." },
        { room: "cellar", ref: 30, hit: true, text: "At 9:39 you heard the cellar door shut and a key turn in it, then quick footsteps going into the kitchen." },
      ],
    },
    p8: {
      from: 8,
      surname: "Shah",
      card: {
        tagline: "Charming, well travelled and gloriously vague about what you actually do for a living.",
        knows: "You came as a guest of the buyer, introduced only as “a friend in hotels”. You’d never met Sir Oswin before tonight.",
        wear: "Effortlessly expensive: a silk scarf, a very good watch and sunglasses indoors, if you dare.",
        facts: [
          "You hold every glass up to the light before you drink from it. Old habit, you say.",
          "You find country houses charming and absolutely freezing. You’d put radiators in all of them.",
        ],
      },
      kind: "guest",
      faq: {
        lie: "Be vague. It suits you. If anyone asks what a friend in hotels actually does, smile and say “this and that”. Charm is a fine cover for a thin answer. But don’t invent a fresh story. Keep your clues and your times exactly as written.",
        alibi: "Keep it breezy: you drank the toast, then had a good look round the house, the kitchen and the library included. From half past nine you were in your room upstairs writing letters, until you heard Mrs. Pell scream. Mention that it was freezing. It’s the one thing you can say honestly.",
        victim: "You’d never met Sir Oswin before tonight. You came as a guest of the buyer, introduced only as “a friend in hotels”. Say so honestly. You barely knew him. Be sorry, politely, and then complain about the draughts. You’d put radiators in the whole lot.",
        accused: "Lift one eyebrow, and a glass to the light. Say “how flattering”, then change the subject: a cellar tells you everything about a family, and this one is very quiet. Being accused isn’t being caught, so stay smooth, stay sleek and keep your sunglasses on.",
        hobbies: "Yes, go mysterious: collect cufflinks, ski in Zermatt, own a boat in a country you can’t pronounce. You hold every glass up to the light before drinking, and find country houses charming and freezing. Nothing you invent may touch a clue or a time.",
      },
      roleLine: "A guest of the buyer’s, introduced only as “a friend in hotels”.",
      personality: "Charming, vague about work; holds every glass up to the light.",
      secret: "You buy wine for the Metropole Hotel in London. For two years you’ve bought “Fairley ’96” cheaply, collected every Thursday, no questions asked. You came to see where it really comes from.",
      evening: "You drank the toast and had a good look round the house: the kitchen, the library. From half past nine you were in your room upstairs writing letters, until you heard Mrs. Pell scream.",
      talkAbout: [
        "A cellar tells you everything about a family. This one is very quiet.",
        "Country houses are charming, and so cold. You’d put in radiators.",
      ],
      ask: { guest: "p6", question: "Sir Oswin went purple when he saw your handwriting at dinner. What had you written?" },
      clues: [
        { room: "drawing-room", ref: 2, text: `At 8:32 you watched ${P} taste the toast and go very still. You know that face. Someone has just been sold a fake.` },
        { room: "library", ref: 7, hit: true, text: "At 9:05 you found the cellar book open on the desk. Rack 3, forty cases of ’96, marked full every quarter in the steward’s hand." },
        { room: "kitchen", ref: 6, hit: true, text: `At 9:00 you saw ${A} melting green wax on the stove. “Every Thursday, for the ’96,” Cook said. “Nobody else touches it.”` },
        { room: "cellar", ref: 43, physical: true, text: "At 10:04 you found empty crates under the cellar stair, stencilled with a crown. The Metropole Hotel’s crown." },
      ],
    },
  },

  solution: {
    murderer: A,
    motive: "To stop Sir Oswin’s count exposing two years of selling the ’96 and refilling the bottles",
    method: "Followed Sir Oswin down the servants’ stair and struck him once",
    weapon: "The two-pound brass weight from the kitchen balance",
    time: "9:36",
    roomId: "cellar",
    readAloud: `${A} did it. For two years the steward sold Sir Oswin’s ’96 to a London hotel and refilled the bottles with cheap ruby under green wax. At the toast Sir Oswin tasted the fraud and swore to count. ${A} said “library”, slipped down the back passage, took the weight from the kitchen balance, and followed him down. One blow at 9:36. Then the door locked, the key hung back, and the port scrubbed off a cuff.`,
    howItFits: sized({
      4: [
        { room: "drawing-room", guest: "p4", text: `${A} said “library” at 9:28 but left by the back passage, the way to the kitchen and the cellar.` },
        { room: "library", guest: "p4", text: `The library was dark and empty at 9:35, when ${A} claims to have been working there.` },
        { room: "kitchen", guest: "p1", text: `Five minutes after the crash, ${A} came out of the kitchen with a wet cuff and no glass of water.` },
        { room: "kitchen", exhibit: "back", text: "Someone came up from the cellar, locked it, hung the key back, and washed port off at the sink." },
        { room: "cellar", exhibit: "wax", text: `Only ${A} seals the ’96 in green wax, so only ${A} could hide the refilled bottles from the count.` },
        { room: "cellar", guest: "p4", text: "The weapon came off the kitchen balance, on the only way down to the cellar." },
      ],
      5: [
        { room: "drawing-room", guest: "p4", text: `${A} said “library” at 9:28 but left by the back passage, the way to the kitchen and the cellar.` },
        { room: "library", guest: "p4", text: `The library was dark and empty at 9:35, when ${A} claims to have been working there.` },
        { room: "kitchen", guest: "p5", text: "At 9:39 someone was scrubbing a cuff at the kitchen sink while Cook was at the coal shed." },
        { room: "kitchen", guest: "p1", text: `Two minutes later ${A} came out of that kitchen with a wet cuff and no glass of water.` },
        { room: "cellar", exhibit: "wax", text: `Only ${A} seals the ’96 in green wax, so only ${A} could hide the refilled bottles from the count.` },
        { room: "cellar", guest: "p4", text: "The weapon came off the kitchen balance, on the only way down to the cellar." },
      ],
      6: [
        { room: "drawing-room", guest: "p4", text: `${A} said “library” at 9:28 but left by the back passage, the way to the kitchen and the cellar.` },
        { room: "library", guest: "p4", text: `The library was dark and empty at 9:35, when ${A} claims to have been working there.` },
        { room: "kitchen", guest: "p5", text: "At 9:39 someone was scrubbing a cuff at the kitchen sink while Cook was at the coal shed." },
        { room: "kitchen", guest: "p1", text: `Two minutes later ${A} came out of that kitchen with a wet cuff and no glass of water.` },
        { room: "cellar", exhibit: "wax", text: `Only ${A} seals the ’96 in green wax, so only ${A} could hide the refilled bottles from the count.` },
        { room: "cellar", guest: "p4", text: "The weapon came off the kitchen balance, on the only way down to the cellar." },
      ],
      7: [
        { room: "drawing-room", guest: "p4", text: `${A} said “library” at 9:28 but left by the back passage, the way to the kitchen and the cellar.` },
        { room: "library", guest: "p4", text: `The library was dark and empty at 9:35, when ${A} claims to have been working there.` },
        { room: "cellar", guest: "p7", text: "At 9:39 someone came up from the cellar, locked the door and went into the kitchen." },
        { room: "kitchen", guest: "p1", text: `Two minutes later ${A} came out of that kitchen with a wet cuff and no glass of water.` },
        { room: "cellar", exhibit: "wax", text: `Only ${A} seals the ’96 in green wax, so only ${A} could hide the refilled bottles from the count.` },
        { room: "cellar", guest: "p4", text: "The weapon came off the kitchen balance, on the only way down to the cellar." },
      ],
      8: [
        { room: "drawing-room", guest: "p4", text: `${A} said “library” at 9:28 but left by the back passage, the way to the kitchen and the cellar.` },
        { room: "library", guest: "p4", text: `The library was dark and empty at 9:35, when ${A} claims to have been working there.` },
        { room: "cellar", guest: "p7", text: "At 9:39 someone came up from the cellar, locked the door and went into the kitchen." },
        { room: "kitchen", guest: "p1", text: `Two minutes later ${A} came out of that kitchen with a wet cuff and no glass of water.` },
        { room: "kitchen", guest: "p8", text: `Only ${A} melts the green wax for the ’96, so only ${A} could hide the refilled bottles from the count.` },
        { room: "cellar", guest: "p4", text: "The weapon came off the kitchen balance, on the only way down to the cellar." },
      ],
    }),
  },

  redHerrings: [
    "Vane’s silence at the toast, and the trip toward the kitchen at twenty to ten: Vane was going to fetch the fake Lafite from rack 7, and lost their nerve. Cook saw Vane at the card table when the bottle smashed.",
    "Thorne’s burned page and missing deposit: Thorne lost the buyer’s money on a horse and was burning the evidence in the library at 9:36. Embarrassing, and an alibi.",
    { from: 5, text: "Marsh’s golf-hotel buyer, and Marsh’s spot right outside the garden door: Marsh was smoking with Cook the whole time." },
    { from: 6, text: "Calloway’s letters to The Times, and the chance of inheriting: Calloway was at the post table in the front hall, then upstairs." },
    { from: 7, text: "Reed’s lost roof fund, and the gulp of port: Reed was in the still room with Mrs. Pell all along." },
    { from: 8, text: "Shah’s hotel buying the stolen port: Shah bought it, but never knew where it came from, and was upstairs." },
  ],
};

export default story;
