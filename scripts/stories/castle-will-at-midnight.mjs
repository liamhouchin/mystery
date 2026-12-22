import { sized } from "./sized.mjs";

// A Will at Midnight. Highland castle, four rooms: great hall, tower study, kitchens, dungeon.
//
// Core plot (4 players): the dowager's secretary, {{p2}} Kilbride, forged her name on a
// bank loan for "The Nessie Experience". The bank wrote to her today, and she will sign a
// new will at midnight. At 9:05 Kilbride says goodnight in the tower and pockets her
// heart drops. At 9:35, with Cook out chasing hens, the whole bottle goes into her
// nightly toddy, with two extra spoons of heather honey to hide the bitterness. The bottle
// is hidden behind a loose stone in the dungeon. Kilbride is back by the fire at 9:41.
//
// Deduction: the Nessie leaflet (Buchanan) plus the bank letter give the motive; the drops
// vanished between 9:00 and 9:15 (Moncrieff); Kilbride was in the screens passage at 9:29
// (Buchanan) and the fireside chair was empty at 9:36 (Moncrieff); extra honey went into
// the toddy (Cook); a honey thumbprint is on Kilbride's crossword (Moncrieff).
// Innocent guests have comic secrets: Buchanan was watering the 1890 cask in the dungeon,
// Moncrieff's ten-guinea tonic is gin.
//
// Seats 5 to 8 add suspects who also climbed the tower, or were near the kitchens.

const B = "{{p1}}", K = "{{p2}}", M = "{{p4}}";

const story = {
  id: "will-at-midnight",
  title: "A Will at Midnight",
  teaser: "The dowager rewrites her will every winter. This year she never made it to midnight.",
  settingId: "castle",
  mood: "light_comedy",
  difficulty: "classic",
  victim: { name: "Lady Euphemia", tie: "The dowager of Dunmorrow Castle, who rewrites her will every winter" },
  npcs: [
    { name: "Mrs. MacRae", role: "Cook" },
    { name: "Angus", role: "Piper and handyman" },
  ],

  timeline: [
    { id: 1, time: "8:30", roomId: "great-hall", event: "After dinner the dowager announces she will sign a new will in the tower at midnight. “Some of you won’t enjoy it,” she says, looking straight at Moncrieff, who drops a spoon into the custard.", present: ["Lady Euphemia", B, K, "{{p3}}", M, "{{p5}}", "{{p6}}", "{{p7}}", "{{p8}}", "Angus", "Mrs. MacRae"] },
    { id: 3, time: "8:35", roomId: "great-hall", event: `${K} presses a leaflet on ${B}: “The Nessie Experience, Inverness. My little venture!”`, present: [B, K] },
    { id: 4, from: 8, time: "8:40", roomId: "great-hall", event: `The dowager passes ${K} a folded note: “Midnight. Bring your cheque book.” ${K} goes pale and pockets it.`, present: ["Lady Euphemia", K, "{{p8}}"] },
    { id: 5, from: 6, time: "8:45", roomId: "great-hall", event: `${B} asks Pringle, very casually, whether the dowager still opens the 1890 cask at every will signing.`, present: [B, "{{p6}}"] },
    { id: 7, time: "8:58", roomId: "great-hall", event: "Angus lights the dowager up the turnpike stair. She carries her little blue bottle of heart drops.", present: ["Lady Euphemia", "Angus", "{{p7}}"] },
    { id: 8, time: "9:00", roomId: "tower", event: "In the tower the dowager sets her heart drops by the inkstand, as always, and starts on her new will.", present: ["Lady Euphemia", "Angus"] },
    { id: 9, time: "9:05", roomId: "tower", event: `${K} comes up to say goodnight. While the dowager is at her telescope, ${K} pockets the heart drops. Her half-written will lies on the desk.`, present: [K, "Lady Euphemia"] },
    { id: 10, time: "9:10", roomId: "great-hall", event: `${K} comes down and settles by the fire with the crossword.`, present: [K, M] },
    { id: 11, from: 5, time: "9:12", roomId: "tower", event: "Gow creeps up to wind the gramophone hidden in the chimney. The dowager is at the telescope, alone, and doesn’t notice.", present: ["{{p5}}", "Lady Euphemia"] },
    { id: 13, from: 6, time: "9:14", roomId: "great-hall", event: `Pringle sees ${M} start up the turnpike stair with a small brown bottle of tonic.`, present: [M, "{{p6}}"] },
    { id: 12, time: "9:15", roomId: "tower", event: `${M} brings up the evening tonic. The heart drops are not by the inkstand.`, present: [M, "Lady Euphemia"] },
    { id: 40, time: "9:20", roomId: "elsewhere", event: "Lennox goes to the billiard room and practises alone until the bell.", present: ["{{p3}}"] },
    { id: 15, time: "9:20", roomId: "tower", event: `${B} goes up to ask for a small loan. The dowager waves a letter: “Not now. I’m being robbed by my own household.”`, present: [B, "Lady Euphemia"] },
    { id: 16, from: 8, time: "9:25", roomId: "tower", event: "Urquhart goes up to kiss the dowager goodnight. She is crossing names out of her will and covers the page.", present: ["{{p8}}", "Lady Euphemia"] },
    { id: 17, time: "9:29", roomId: "elsewhere", event: `In the screens passage, ${B} passes ${K}, who is standing about doing nothing in particular.`, present: [B, K] },
    { id: 18, time: "9:30", roomId: "kitchens", event: `Cook makes the toddy: hot water, whisky, cloves, one spoon of honey, always one. She leaves it by the fire to steep. ${B} goes down the cellar steps “for a bottle for the table”.`, present: ["Mrs. MacRae", B] },
    { id: 19, time: "9:32", roomId: "elsewhere", event: "Cook takes the only lantern out to the courtyard to shut in the hens. Urquhart helps.", present: ["Mrs. MacRae", "{{p8}}"] },
    { id: 20, time: "9:35", roomId: "kitchens", event: `${K} tips the whole bottle of heart drops into the toddy and stirs in two more spoons of heather honey to hide the bitterness.`, present: [K] },
    { id: 21, time: "9:35", roomId: "dungeon", event: `Behind the casks, ${B} hears footsteps on the kitchen flagstones above.`, present: [B] },
    { id: 22, from: 8, time: "9:35", roomId: "elsewhere", event: "Chasing hens in the courtyard, Urquhart sees a candle moving about inside the kitchens.", present: ["{{p8}}"] },
    { id: 23, time: "9:36", roomId: "great-hall", event: `${M} glances across: ${K}’s chair by the fire is empty, the crossword dropped on the cushion.`, present: [M] },
    { id: 24, from: 6, time: "9:37", roomId: "elsewhere", event: "Fetching coal in the screens passage, Pringle hears a spoon clinking in the kitchens while Cook’s voice is out in the courtyard.", present: ["{{p6}}"] },
    { id: 25, time: "9:38", roomId: "dungeon", event: `${K} comes down the cellar steps with a candle and pushes the empty bottle behind a loose stone by the door. ${B}, hidden behind the casks, sees only a candle and a hand.`, present: [B, K] },
    { id: 26, time: "9:41", roomId: "great-hall", event: `${K} comes in from the screens passage and sits down by the fire with the crossword, licking a thumb.`, present: [K, M, "{{p5}}", "{{p7}}"] },
    { id: 27, time: "9:42", roomId: "kitchens", event: "Cook comes back from the hens. The honey jar is open and a sticky spoon lies by the toddy cup. She had washed her own. Drummond arrives for hot water.", present: ["Mrs. MacRae", "{{p7}}"] },
    { id: 28, time: "9:44", roomId: "kitchens", event: `${B} comes up the cellar steps, dusty at the knees, smelling of whisky, carrying nothing.`, present: [B, "Mrs. MacRae", "{{p7}}"] },
    { id: 29, time: "9:45", roomId: "kitchens", event: "Angus carries the toddy up to the tower.", present: ["Angus", "Mrs. MacRae"] },
    { id: 30, time: "9:50", roomId: "tower", event: "The dowager sips: “Too sweet! MacRae’s going soft.” She finishes it anyway.", present: ["Lady Euphemia", "Angus"] },
    { id: 31, time: "10:15", roomId: "tower", event: "Angus finds the dowager dead at her desk, the cup empty, and rings the bell.", present: ["Angus", "Lady Euphemia"] },
    { id: 32, time: "10:20", roomId: "tower", event: "Everyone crowds into the tower. On the desk: a letter from the Bank of Inverness, and her half-rewritten will.", present: [B, K, "{{p3}}", M, "{{p5}}", "{{p6}}", "{{p7}}", "{{p8}}", "Angus"] },
    { id: 33, from: 7, time: "10:22", roomId: "tower", event: "Drummond notices the rim of the toddy cup is ringed with honey, thick as glue.", present: ["{{p7}}"] },
    { id: 34, time: "10:25", roomId: "tower", event: `${M} sniffs the cup: bitter foxglove under the honey. Her heart drops, the whole bottle.`, present: [M] },
    { id: 35, time: "10:30", roomId: "dungeon", event: "Sent down for brandy, Angus pulls a loose stone by the door. Behind it is the dowager’s blue bottle of heart drops, empty and sticky with honey.", present: ["Angus", "{{p6}}", "{{p8}}"] },
    { id: 36, from: 5, time: "10:30", roomId: "dungeon", event: "Gow tries a sip from the 1890 cask. It is mostly cold tea.", present: ["{{p5}}"] },
    { id: 37, from: 8, time: "10:31", roomId: "dungeon", event: "Urquhart reads the bottle’s label, “THREE DROPS ONLY”, and sees a sticky thumbprint on the glass.", present: ["{{p8}}"] },
    { id: 38, time: "10:35", roomId: "great-hall", event: `${M} picks up the crossword from ${K}’s chair. A sticky thumbprint on it smells of heather honey.`, present: [M] },
    { id: 39, time: "10:40", roomId: "kitchens", event: "Cook tastes the dregs of the toddy and spits: three spoons of honey, and something bitter.", present: ["Mrs. MacRae"] },
  ],

  exhibits: {
    drops: { ref: 8, text: "Angus says that at nine he lit the dowager up to the tower, and she set her little blue bottle of heart drops by the inkstand, as always." },
    cellar: { ref: 18, text: `Cook says ${B} came through the kitchens at half past nine and went down to the dungeon “for a bottle for the table”. No bottle came up.` },
    bank: { ref: 32, hit: true, text: "On the tower desk, a letter from the Bank of Inverness: her £5,000 loan for the Nessie Experience is overdue. In the margin, in her hand: “I signed NOTHING.”" },
    will: { ref: 32, text: "Her new will lies half written on the desk. Every heir is crossed out but one line: “To my dear doctor, everything else.”" },
    recipe: { ref: 18, text: "Cook made the toddy at half past nine, as every night: hot water, whisky, cloves and one spoon of honey. “Always one.” Then she went out to the hens." },
    honey: { ref: 27, hit: true, text: "Cook came back from the hens at 9:42. The honey jar was open and a sticky spoon lay by the toddy cup. She had washed her own spoon." },
    sweet: { ref: 30, text: "Angus says the dowager took one sip at 9:50 and said, “Too sweet! MacRae’s going soft.” She finished it anyway." },
    bottle: { ref: 35, text: "At 10:30 Angus found the dowager’s blue bottle of heart drops behind a loose stone by the dungeon door. Empty, and sticky with honey." },
    dregs: { ref: 39, text: "Cook tasted the dregs of the toddy and spat. “That’s never one spoon of honey. That’s three, and something bitter under it.”" },
  },

  rooms: [
    {
      roomId: "great-hall",
      readAloud: "Lady Euphemia, ninety-one, dowager of Dunmorrow, is dead in her tower, her toddy cup empty beside her. The storm has cut the road and the telephone. At dinner she promised a new will at midnight and said some of you wouldn’t enjoy it. Nobody is going anywhere.",
      questions: [
        "Who had the most to fear from a new will?",
        "Who went up the turnpike stair after dinner, and why?",
        "Where was everyone between half past nine and a quarter to ten?",
      ],
      exhibits: sized({ 4: ["drops", "cellar"], 5: ["drops"], 6: [] }),
    },
    {
      roomId: "tower",
      readAloud: "The tower study. Papers everywhere, a telescope pointed at the loch, and the dowager slumped at her desk. Angus carried her toddy up at a quarter to ten, as he does every night. Everyone who climbed these stairs tonight, say so now.",
      questions: [
        "Who visited the dowager up here after nine, and in what order?",
        "What was she writing, and whose names were crossed out?",
        "Where are her heart drops?",
      ],
      exhibits: sized({ 4: ["bank", "will"], 5: ["bank"] }),
    },
    {
      roomId: "kitchens",
      readAloud: "The kitchens. Copper pans, a scrubbed table, a jar of heather honey, and the courtyard door banging in the wind. Every night at half past nine Mrs. MacRae makes the dowager’s toddy right here, and leaves it by the fire to steep.",
      questions: [
        "Who came into the kitchens while Mrs. MacRae was out with the hens?",
        "Who left the great hall between half past nine and a quarter to ten?",
        "How would you hide something bitter in a toddy?",
      ],
      exhibits: sized({ 4: ["recipe", "honey"], 5: ["honey"], 7: ["sweet"] }),
    },
    {
      roomId: "dungeon",
      readAloud: "The dungeon. Old stone, iron rings in the walls, the castle’s casks, and a draught from nowhere. The only way down is the cellar steps from the kitchens. Somebody came down here tonight to hide something.",
      questions: [
        "Who went down the cellar steps tonight, and what were they after?",
        "What was behind the loose stone, and who put it there?",
        "Whose story about sitting by the fire doesn’t hold?",
      ],
      exhibits: sized({ 4: ["bottle", "dregs"], 5: ["bottle"], 6: ["dregs"] }),
    },
  ],

  seats: {
    p1: {
      surname: "Buchanan",
      card: {
        tagline: "Speaks in a theatrical whisper and ends every story with “…and they were never seen again.”",
        knows: "A distant Dunmorrow cousin. Lady Euphemia calls you “the Edinburgh one” and has never once got your name right.",
        wear: "Ghost-tour chic: a long black cloak, a lantern if you have one and the face of someone who has seen things.",
        facts: [
          "You run ghost tours of Edinburgh. Your record is four fainters on a single Tuesday.",
          "You own a tartan for every occasion, and a very long story about every tartan.",
        ],
      },
      kind: "guest",
      faq: {
        lie: "Whisper it: “…and that is a story for another night.” If anyone prods at the whisky, go theatrical and misty about ghosts. A good tour guide never answers a direct question. But don’t invent a new story. Your clues and your times stay exactly as written.",
        alibi: "Say it spookily: at 9:20 you went up the tower to ask the dowager for a small loan and got short shrift. At half past nine you went down to the dungeon through the kitchens, and you were back up by a quarter to ten. At the bell you ran up with everyone.",
        victim: "Lady Euphemia calls you “the Edinburgh one” and has never once got your name right. You’re a distant cousin, so you know her a little and fear her a lot. Say so wistfully. She once fired the castle cannon at a tax inspector. You were so proud.",
        accused: "Gasp theatrically, then drop to a whisper: “…and they were never seen again.” Change the subject: Dunmorrow has three ghosts and you’ve met two, and the Grey Lady is the chatty one. Being accused isn’t being caught, so stay mysterious and keep the cloak swishing.",
        hobbies: "Yes, go full ghoul: a tartan for every occasion, a pet raven, a feud with the other tour guides. Your record is four fainters on a single Tuesday. Make up whatever sparkles, but remember that no clue or time may move, not even for the fainters.",
      },
      roleLine: "A distant Dunmorrow cousin who runs ghost tours in Edinburgh.",
      personality: "Says everything in a theatrical whisper; ends stories with “…and they were never seen again.”",
      secret: "For a year you’ve been drinking the dowager’s 1890 whisky cask and topping it up with cold tea. She opens it at every will signing. At half past nine you went down to the dungeon to top it up one last time.",
      evening: "At 9:20 you went up to the tower to ask the dowager for a small loan, and got short shrift. At half past nine you went down to the dungeon through the kitchens and came back up at a quarter to ten. When the bell rang you ran up the tower with everyone.",
      talkAbout: [
        "Dunmorrow has three ghosts and you’ve met two. The Grey Lady is the chatty one.",
        "The dowager once fired the castle cannon at a tax inspector. You were so proud.",
      ],
      ask: { guest: "p4", question: "Doctor, what exactly is in that tonic she pays ten guineas a bottle for?" },
      clues: [
        { room: "great-hall", ref: 3, hit: true, text: `At 8:35 ${K} pressed a glossy leaflet into your hand: “The Nessie Experience, Inverness. My little venture!” It looked very expensive.` },
        { room: "tower", ref: 15, text: "At 9:20 you went up to ask the dowager for a small loan. She waved a letter at you: “Not now. I’m being robbed by my own household.”" },
        { room: "kitchens", ref: 17, hit: true, text: `At 9:29, on your way to the kitchens, you passed ${K} standing in the screens passage, doing nothing in particular.` },
        { room: "dungeon", ref: 25, hit: true, text: "At 9:38, hidden behind the casks, you saw a candle come down the cellar steps and a hand push something behind a loose stone by the door. Then it went back up." },
      ],
    },
    p2: {
      surname: "Kilbride",
      card: {
        tagline: "Relentlessly helpful. Finishes other people’s sentences, usually wrongly, with a bright smile.",
        knows: "Lady Euphemia’s private secretary. You write her letters, keep her diary and find her spectacles nine times a day.",
        wear: "Efficient Highland: a twinset or tweed waistcoat, a pencil behind the ear and a clipboard.",
        facts: [
          "You type ninety words a minute and argue at about the same speed.",
          "You’ve been to every will signing. They’re the social event of the winter, and there’s sherry.",
        ],
      },
      kind: "murderer",
      faq: {
        lie: "Yes, about one thing only: what you did tonight. Keep that Inverness venture and its eleven visitors buried, and lie small, in a helpful voice. Finish somebody’s sentence if you need a moment. Your clues and your times never change, whatever anyone says.",
        alibi: "Say it brightly, and the same every time: at 9:05 you went up to say goodnight and found the dowager at her telescope, cheerful as a lark, her drops on the desk. You came straight down and sat by the great-hall fire with the crossword until Angus rang the bell. You never left the great hall.",
        victim: "You write Lady Euphemia’s letters, keep her diary and find her spectacles nine times a day. Say you knew her better than anyone, and look a little worn out by it. Grieve like the helpful one: fetch tea, finish sentences and never stop being useful.",
        accused: "Stay breezy and helpful, as if you’re fixing a typo. Repeat your story word for word and never confess. Being accused isn’t being caught. Then change the subject: tourism is the future of the Highlands, mark your words. Offer to take notes. They look like they need an adult.",
        hobbies: "Yes: typing records, a lifelong love of stationery, a shocking temper at bridge. You type ninety words a minute and argue at roughly the same speed. Make up what you like, so long as no clue or time changes. Nobody will check your stationery.",
      },
      roleLine: "The dowager’s private secretary, who writes her letters and keeps her diary.",
      personality: "Relentlessly helpful; finishes other people’s sentences, usually wrongly.",
      secret: "You forged the dowager’s signature on a £5,000 bank loan to start the Nessie Experience in Inverness. It has had eleven visitors, one of them a dog. The bank wrote to her today.",
      talkAbout: [
        "Tourism is the future of the Highlands. Mark your words.",
        "The dowager is sharper than all of you put together, and twice as rude.",
      ],
      ask: { guest: "p1", question: "What kept you down in the dungeon for a quarter of an hour?" },
      whatYouDid: "The bank’s letter about your forged loan reached the dowager today, and at midnight she would change her will and call the police. At 9:05 you went up to say goodnight and pocketed her heart drops while she was at the telescope. At 9:29 you waited in the screens passage. When Cook went out to the hens you tipped the whole bottle into the toddy at 9:35, stirred in two more spoons of honey to hide the taste, and hid the bottle behind a loose stone in the dungeon. You were back by the fire at 9:41, sticky-fingered.",
      coverStory: "At 9:05 you went up to say goodnight. The dowager was at her telescope, cheerful as a lark, drops on the desk. You came straight down and sat by the great-hall fire with the crossword until Angus rang the bell. You never left the great hall.",
      tips: [
        { room: "great-hall", text: `At 8:30, when the dowager mentioned her new will, you saw ${M} drop a spoon into the custard.` },
        { room: "tower", text: "When you went up at 9:05, the dowager’s new will was half written. You glimpsed the words “my dear doctor”." },
        { room: "kitchens", text: `At half past nine you saw ${B} head through to the kitchens. ${B} was gone a long time.` },
        { room: "dungeon", text: "The dowager has said for months that the 1890 cask tastes odd. Somebody has been at it." },
      ],
    },
    p3: {
      surname: "Lennox",
      card: {
        tagline: "A retired procurator fiscal, polite as a cathedral, who repeats the last thing anyone said, slowly.",
        knows: "Lady Euphemia’s bridge partner for twenty years. She bids like a pirate and you adore her for it.",
        wear: "Respectable Scots lawyer: a dark three-piece suit, a tartan tie and a pocket watch you consult gravely.",
        facts: [
          "You’re stranded at Dunmorrow by the storm, which is either very bad luck or very good timing.",
          "You have never once raised your voice. People find this far more frightening than shouting.",
        ],
      },
      kind: "detective",
      faq: {
        lie: "You’ve no secret, so you don’t lie. Your weapon is manners: repeat the last thing anyone said, slowly, and wait. People fill silences with their sins. Read each room aloud exactly as written, and let them talk themselves into trouble, one polite sentence at a time.",
        alibi: "You were with the group all evening, stranded by the storm, which is either very bad luck or very good timing. Say that. You’re the one asking the questions, so ask politely and write down what they say. Read each room’s introduction as it’s written, and let the thunder help.",
        victim: "You’ve been Lady Euphemia’s bridge partner for twenty years. She bids like a pirate and you adore her for it. Say so with a small, dry smile, then keep the grief tidy. There’s a murder to solve, and a dowager would hate you crying through it.",
        accused: "Nobody can vote for the detective, so you’re safe. If anyone tries, repeat their accusation back to them, slowly, in your politest voice, until they hear it. You have never once raised your voice. People find that far more frightening than shouting. Keep the room talking.",
        hobbies: "Yes. Invent a hobby: birdwatching, a bad habit at bridge, a disgraceful love of tablet. Your past before tonight is yours to dress up, as long as no clue or time moves. You’ve never raised your voice, and you’re happy to let people wonder why.",
      },
      roleLine: "A retired procurator fiscal, the dowager’s bridge partner, stranded by the storm.",
      personality: "Polite as a cathedral; repeats the last thing anyone said, slowly.",
    },
    p4: {
      surname: "Moncrieff",
      card: {
        tagline: "The bedside manner of a weather forecast. Says “hmm” in three tones, all of them bad news.",
        knows: "Lady Euphemia’s doctor for thirty years, and her favourite person to shout at. You shout back. It’s healthy.",
        wear: "Country doctor: a battered medical bag, a stethoscope round the neck and tweeds that have seen a few calvings.",
        facts: [
          "Your prescription for most things is “a brisk walk and stop whining”.",
          "You’ve delivered half the babies in the glen and can still tell you what each of them weighed.",
        ],
      },
      kind: "guest",
      faq: {
        lie: "Say “hmm”, in the worst of your three tones. If anyone asks what’s in the tonic, say the formula is a medical confidence, which it is, sort of. Be vague and gruff, but never invent a new story. Your clues and your times stay exactly as written.",
        alibi: "Keep it crisp: after dinner you sat by the great-hall fire. At 9:15 you took the dowager her evening tonic in the tower, then came back down. At a quarter past ten, when the bell rang, you ran up with everyone and examined her. Say “hmm”, gravely, at the right moments.",
        victim: "Lady Euphemia has been your patient for thirty years, and your favourite person to shout at. You shout back. It’s healthy. Say so gruffly, and let one “hmm” go soft. She had the heart of an ox and the temper of two. You’ll miss both.",
        accused: "Say “hmm” in tone number three, the really bad one. Then change the subject: the dowager has the heart of an ox and the temper of two. Being accused isn’t being caught, so stay gruff, prescribe a brisk walk and refuse, utterly, to be flustered.",
        hobbies: "Yes: a brisk-walk obsession, a battered bag full of boiled sweets, a mild fear of golf. You’ve delivered half the babies in the glen and can still tell people what each one weighed. Make up anything, so long as no clue or time changes.",
      },
      roleLine: "The dowager’s doctor for thirty years, and her favourite person to shout at.",
      personality: "The bedside manner of a weather forecast; says “hmm” in three different tones.",
      secret: "Your “miracle tonic”, at ten guineas a bottle, is gin with a drop of food colouring. The dowager has bought forty bottles. You took her another at 9:15.",
      evening: "After dinner you sat by the great-hall fire. At 9:15 you took the dowager her evening tonic in the tower, then came back down. When the bell rang at a quarter past ten you ran up with everyone and examined her.",
      talkAbout: [
        "The dowager has the heart of an ox and the temper of two.",
        "Foxglove heart drops are marvellous things, in the right dose. You prescribed them yourself.",
      ],
      ask: { guest: "p1", question: "What takes a person down to the dungeon at half past nine on a night like this?" },
      clues: [
        { room: "great-hall", ref: 1, text: "At 8:30 the dowager said she’d sign a new will at midnight. “Some of you won’t enjoy it,” she said, looking straight at you." },
        { room: "tower", ref: 12, text: "At 9:15 you took up the dowager’s tonic. Her little blue bottle of heart drops wasn’t by the inkstand, where it always stands." },
        { room: "kitchens", ref: 23, hit: true, text: `At 9:36 you glanced across the great hall. ${K}’s chair by the fire was empty, the crossword dropped on the cushion.` },
        { room: "dungeon", ref: 38, hit: true, physical: true, text: `At 10:35 you picked up the crossword from ${K}’s chair. There’s a sticky thumbprint on it that smells of heather honey.` },
      ],
    },
    p5: {
      from: 5,
      surname: "Gow",
      card: {
        tagline: "Whispers “did you hear that?” about once an hour. It’s usually the plumbing. Once, you swear, it wasn’t.",
        knows: "Lady Euphemia invited you to prove her tower is haunted. She’d very much like it to be. So would you.",
        wear: "Paranormal investigator: a trench coat, a big torch, a notebook of readings and any gadget that beeps.",
        facts: [
          "You were once slapped by a poltergeist in Whitby. Probably. It may have been a gull.",
          "You sleep with the lights on and call it research.",
        ],
      },
      kind: "guest",
      faq: {
        lie: "Be spooky and vague. If anyone asks about the wailing, say you have recordings and can’t say more until the book is out. Blame the Grey Lady, always. But don’t invent a new story, and keep your clues and your times exactly as written.",
        alibi: "Say it breathlessly: after dinner you sat in the great hall with your notebook. At 9:12 you nipped up the turnpike stair on ghostly business and came straight down. When the bell rang you ran up with everyone, and later went down to the dungeon. Whisper “did you hear that?” once.",
        victim: "Lady Euphemia invited you to prove her tower is haunted. She’d very much like it to be, and so would you. Say so with a hopeful gleam. She is the best host a ghost hunter ever had, and you will happily say so to anyone who’ll listen.",
        accused: "Gasp, clutch your torch and whisper “did you hear that?” Then change the subject: the Grey Lady walks the tower every storm, and you have recordings. Being accused isn’t being caught, so stay spooked, stay polite and keep your notebook firmly shut.",
        hobbies: "Yes: gadgets that beep, a poltergeist grudge, a bedtime routine involving every light in the house. You were once slapped by a poltergeist in Whitby. Probably. It may have been a gull. Make up whatever fits, but no clue or time may change.",
      },
      roleLine: "A ghost hunter, invited to prove the tower is haunted.",
      personality: "Whispers “did you hear that?” once an hour; it’s usually the plumbing.",
      secret: "The Grey Lady’s wailing that keeps the dowager awake is a gramophone you hid up the tower chimney. Your book, Britain’s Most Haunted Castle, is due in March. At 9:12 you crept up to wind it.",
      evening: "After dinner you sat in the great hall with your notebook. At 9:12 you nipped up the turnpike stair on ghostly business and came straight down. When the bell rang you ran up with everyone, and later went down to the dungeon.",
      talkAbout: [
        "The Grey Lady walks the tower every storm. You have recordings.",
        "Castles are full of cold spots. Usually they’re windows. Usually.",
      ],
      ask: { guest: "p1", question: "Cook says you went down to the dungeon for a bottle. So where’s the bottle?" },
      clues: [
        { room: "great-hall", ref: 1, text: `At 8:30, when the dowager mentioned her new will, you saw ${M} drop a spoon into the custard.` },
        { room: "tower", ref: 11, text: "At 9:12 you crept up the turnpike stair. The dowager was at her telescope, alone, watching the storm. She never heard you." },
        { room: "kitchens", ref: 26, hit: true, text: `At 9:41 you saw ${K} come in from the screens passage and sit down by the fire with the crossword, licking a thumb.` },
        { room: "dungeon", ref: 36, physical: true, text: "At 10:30 you tried a sip from the famous 1890 cask in the dungeon. It is mostly cold tea." },
      ],
    },
    p6: {
      from: 6,
      surname: "Pringle",
      card: {
        tagline: "A romance novelist who narrates other people’s lives under their breath, with adjectives.",
        knows: "You rent Dunmorrow’s east wing from Lady Euphemia for a song. Neither of you can sing.",
        wear: "Gothic romance: lace, a shawl, far too many rings and a quill pen you don’t actually write with.",
        facts: [
          "You’ve written forty-one novels. Thirty-nine of them feature a brooding man on a cliff.",
          "You keep a notebook of overheard conversations. Choose your words carefully tonight.",
        ],
      },
      kind: "guest",
      faq: {
        lie: "Narrate your way out of it. If anyone brings up the manuscript or the rent, purr something about artistic licence, with adjectives. Charm is your cover. But don’t invent a new story. Your clues and your times stay exactly as written, however moved you are.",
        alibi: "Say it with a flourish: after dinner you wrote at the long table in the great hall. At twenty-five to ten you went to the screens passage for coal, then came back. When the bell rang you ran up with everyone, and later followed Angus down to the dungeon.",
        victim: "You rent Dunmorrow’s east wing from Lady Euphemia for a song. Neither of you can sing. Say so, then sigh about her legendary youth: three duels, two elopements and one camel. You’ve always wanted to know what happened to the camel.",
        accused: "Press a hand to your heart and murmur, “How wickedly ironic.” Then change the subject: Dunmorrow is the most romantic place on earth, apart from the plumbing. Being accused isn’t being caught, so stay dramatic and keep your quill well out of sight.",
        hobbies: "Yes: forty-one novels, a brooding man on a cliff and a notebook full of overheard gossip. Thirty-nine of those novels feature the cliff man. Invent whatever sparkles, as long as no clue or time changes. Choose your words carefully, though. Everybody’s listening.",
      },
      roleLine: "A romance novelist who rents the east wing, very cheaply.",
      personality: "Narrates other people’s lives under their breath, with adjectives.",
      secret: "You owe four months’ rent. Worse, your new novel, The Wicked Dowager of Glen Dubh, is very obviously about her, and she found the manuscript this afternoon.",
      evening: "After dinner you wrote at the long table in the great hall. At twenty-five to ten you went to the screens passage for coal, then came back. When the bell rang you ran up with everyone, and later followed Angus to the dungeon.",
      talkAbout: [
        "The dowager’s youth was legendary: three duels, two elopements, one camel.",
        "Dunmorrow is the most romantic place on earth, apart from the plumbing.",
      ],
      ask: sized({ 6: { guest: "p5", question: "Why do the ghost noises only ever start when you’re in the building?" }, 8: { guest: "p8", question: "Who keeps writing to you from Paisley?" } }),
      clues: [
        { room: "great-hall", ref: 5, text: `At 8:45 ${B} asked you, very casually, whether the dowager still opens the 1890 cask at every will signing.` },
        { room: "tower", ref: 13, text: `At 9:14 you saw ${M} start up the turnpike stair with a small brown bottle.` },
        { room: "kitchens", ref: 24, text: "At 9:37, fetching coal in the screens passage, you heard a spoon clinking in the kitchens. Cook’s voice was outside in the courtyard, cursing the hens." },
        { room: "dungeon", ref: 35, physical: true, text: "At 10:30 you followed Angus to the dungeon and watched him pull out a loose stone. Behind it: the dowager’s blue bottle of heart drops, empty." },
      ],
    },
    p7: {
      from: 7,
      surname: "Drummond",
      card: {
        tagline: "A booming voice and an enormous appetite. Turns everything into a sermon, then forgets the point.",
        knows: "The minister of Dunmorrow kirk. Lady Euphemia has asked you to witness her new will at midnight.",
        wear: "Sunday best: a dog collar, a black suit straining at the seams and crumbs down the front, optional.",
        facts: [
          "You’ve never met a buffet you couldn’t bless and then empty.",
          "You preach for exactly forty minutes every Sunday, whatever the weather or the congregation.",
        ],
      },
      kind: "guest",
      faq: {
        lie: "Boom a sermon at it. If anyone mentions the marmalade, call it a Christian matter and ask for a moment of silence. Then take a scone. Waffle all you like, but never invent a new story. Your clues and your times stay exactly as written.",
        alibi: "Say it warmly: after dinner you dozed by the great-hall fire. At 9:42 you went to the kitchens for hot water for your feet and stayed for a chat with Cook. When the bell rang you puffed up the tower with everyone. Mention the feet. Everyone loves the feet.",
        victim: "You’re the minister of Dunmorrow kirk, and Lady Euphemia asked you to witness her new will at midnight. Say you know her well and fear her a little. Her marmalade is ordinary, frankly, but be kind about it tonight. The kirk roof still leaks over her pew.",
        accused: "Rise to your full height and boom, then change the subject: marmalade is a gift from God, and hers is very ordinary, frankly. Being accused isn’t being caught, so stay jolly, keep chewing and preach if you must, though never past forty minutes.",
        hobbies: "Yes: competitive marmalade, buffet blessings, a long and tender relationship with shortbread. You preach for exactly forty minutes every Sunday, whatever the weather or the congregation. Make up what you like, so long as no clue or time changes.",
      },
      roleLine: "The minister of Dunmorrow kirk, here to witness the will at midnight.",
      personality: "Booming voice, enormous appetite; turns everything into a sermon, then forgets the point.",
      secret: "You’ve won the village show’s marmalade prize three years running with jars of the dowager’s own marmalade, relabelled. At dinner she asked for her jars back.",
      evening: "You dozed by the great-hall fire after dinner. At 9:42 you went to the kitchens for hot water for your feet and stayed to chat with Cook. When the bell rang you puffed up the tower with everyone.",
      talkAbout: [
        "Marmalade is a gift from God. The dowager’s is very ordinary, frankly.",
        "The kirk roof leaks right over her pew. You call that providence.",
      ],
      ask: { guest: "p6", question: "Is it true there’s a book coming out about the dowager’s wild youth?" },
      clues: [
        { room: "great-hall", ref: 7, text: "At 8:58 you saw Angus light the dowager up the turnpike stair, her little blue bottle of heart drops in one hand." },
        { room: "tower", ref: 33, physical: true, text: "At 10:22, in the tower, you noticed the rim of the toddy cup is ringed with honey, thick as glue." },
        { room: "kitchens", ref: 27, text: "At 9:42 you came in for hot water and found Cook back from the hens, glaring at the open honey jar and a sticky spoon that wasn’t hers." },
        { room: "dungeon", ref: 28, text: `At 9:44 you saw ${B} come up the cellar steps, dusty at the knees, smelling of whisky, and carrying nothing.` },
      ],
    },
    p8: {
      from: 8,
      surname: "Urquhart",
      card: {
        tagline: "Light on the feet, heavy on the cologne, and calls absolutely everyone “my angel”.",
        knows: "Lady Euphemia’s fiancé, a ballroom dancing teacher forty years her junior. True love, obviously.",
        wear: "Ballroom ready: sequins or a dinner suit, dancing shoes and enough cologne to stun a stag at fifty paces.",
        facts: [
          "You can tango, foxtrot and rumba, and you will demonstrate all three uninvited.",
          "You and Lady Euphemia met at a tea dance in Pitlochry. She led.",
        ],
      },
      kind: "guest",
      faq: {
        lie: "Flutter your lashes. If anyone asks about your past, call them “my angel”, say love is a mystery and tango away from the question. Charm is a smokescreen. But don’t invent a new story. Your clues and your times stay exactly as written.",
        alibi: "Say it with a twirl: at 9:25 you went up to kiss the dowager goodnight. Then you helped Cook shut the hens in, which took ages in the storm. When the bell rang you ran up with everyone, and later went down to the dungeon with Angus. Blame the hens.",
        victim: "You’re Lady Euphemia’s fiancé, a ballroom dancing teacher forty years her junior. True love, obviously. Say you met at a tea dance in Pitlochry, and that she led. Look tragic, but do it in a good suit, and mind the cologne.",
        accused: "Gasp, “my angel, how could you!” and sweep a hand across your brow. Then change the subject: love knows no age, and the dowager can still do a full tango. Being accused isn’t being caught, so stay smooth, stay charming and keep on dancing.",
        hobbies: "Yes: tango trophies, a glittering sequin collection, a rivalry with a rude foxtrot teacher. You can tango, foxtrot and rumba, and will demonstrate all three, uninvited. Make up whatever swings, as long as no clue or time changes.",
      },
      roleLine: "The dowager’s fiancé, a ballroom dancing teacher forty years her junior.",
      personality: "Light on the feet, heavy on the cologne; calls everyone “my angel”.",
      secret: "You are already married, in Paisley. Your spouse thinks you’re at a dance competition in Blackpool. The dowager hired a private detective last week.",
      evening: "At 9:25 you went up to kiss the dowager goodnight. Then you helped Cook shut the hens in, which took ages in the storm. When the bell rang you ran up with everyone, and later went down to the dungeon with Angus.",
      talkAbout: [
        "Love knows no age. Also, the dowager can still do a full tango.",
        "This castle needs a ballroom. You’ve measured the great hall twice.",
      ],
      ask: { guest: "p2", question: "She passed you a note at dinner and you went white. What did it say?" },
      clues: [
        { room: "great-hall", ref: 4, hit: true, text: `At 8:40 you saw the dowager pass ${K} a folded note. ${K} read it, went pale, and put it away very fast.` },
        { room: "tower", ref: 16, text: "At 9:25 you went up to kiss the dowager goodnight. She was crossing names out of her will and covered the page with her hand." },
        { room: "kitchens", ref: 22, text: "At 9:35, chasing hens round the courtyard with Cook, you saw a candle moving about inside the kitchens. Cook had the only lantern." },
        { room: "dungeon", ref: 37, physical: true, text: "At 10:31 you read the label on the bottle from behind the stone: “THREE DROPS ONLY.” There’s a sticky thumbprint on the glass." },
      ],
    },
  },

  solution: {
    murderer: K,
    motive: "To stop the dowager exposing a bank loan forged in her name",
    method: "Poured her heart drops into her nightly toddy",
    weapon: "A whole bottle of foxglove heart drops, hidden in heather honey",
    time: "9:35",
    roomId: "kitchens",
    readAloud: `${K} did it. The secretary had forged the dowager’s name on a bank loan for the Nessie Experience, and at midnight the new will, and the police, would follow. At 9:05 ${K} pocketed her heart drops while she admired the loch. At 9:35, with Cook out chasing hens, the whole bottle went into her toddy with two extra spoons of honey. The bottle went behind a stone in the dungeon. The honey went on the crossword.`,
    howItFits: sized({
      4: [
        { room: "great-hall", guest: "p1", text: `The Nessie Experience is ${K}’s own venture.` },
        { room: "tower", exhibit: "bank", text: `The loan for it was forged in the dowager’s name. Midnight would have exposed ${K}.` },
        { room: "tower", guest: "p4", text: `Her heart drops were gone from the inkstand by 9:15, soon after ${K}’s goodnight visit.` },
        { room: "kitchens", guest: "p1", text: `At 9:29 ${K} was lurking in the screens passage by the kitchens, not sitting by the fire.` },
        { room: "kitchens", exhibit: "honey", text: "While Cook was out with the hens, someone stirred extra honey into the toddy to hide the bitter drops." },
        { room: "dungeon", guest: "p4", text: `${K}’s crossword carries a thumbprint of that same heather honey.` },
      ],
      7: [
        { room: "great-hall", guest: "p1", text: `The Nessie Experience is ${K}’s own venture.` },
        { room: "tower", exhibit: "bank", text: `The loan for it was forged in the dowager’s name. Midnight would have exposed ${K}.` },
        { room: "tower", guest: "p4", text: `Her heart drops were gone from the inkstand by 9:15, soon after ${K}’s goodnight visit.` },
        { room: "kitchens", guest: "p1", text: `At 9:29 ${K} was lurking in the screens passage by the kitchens, not sitting by the fire.` },
        { room: "kitchens", guest: "p7", text: "While Cook was out with the hens, someone stirred extra honey into the toddy to hide the bitter drops." },
        { room: "dungeon", guest: "p4", text: `${K}’s crossword carries a thumbprint of that same heather honey.` },
      ],
    }),
  },

  redHerrings: [
    "Buchanan’s trip to the dungeon: Buchanan was topping up the 1890 cask with cold tea, and came up empty-handed. The person with the candle came down from the kitchens later.",
    "Moncrieff’s brown bottle and “my dear doctor” in the will: the tonic is only gin, and Moncrieff was by the fire the whole time Cook was out.",
    { from: 5, text: "Gow’s secret trip up the tower at 9:12: Gow was winding a fake-ghost gramophone in the chimney, not touching the desk." },
    { from: 6, text: "Pringle in the screens passage at twenty-five to ten: Pringle was fetching coal, and heard the spoon instead of holding it." },
    { from: 7, text: "Drummond in the kitchens at 9:42: the toddy had already been doctored by then. Drummond only wanted hot water and the marmalade kept quiet." },
    { from: 8, text: "Urquhart, the fiancé with a spouse in Paisley: Urquhart was chasing hens with Cook from half past nine." },
  ],
};

export default story;
