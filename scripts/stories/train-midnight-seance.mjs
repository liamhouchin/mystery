import { sized } from "./sized.mjs";

// The Midnight Séance. Night train, four rooms: dining car, lounge car, sleeping car, Compartment 7.
//
// Core plot (4 players): Madame Varga's secretary, {{p2}} Lorne, stole a countess's
// emerald in Vienna and pawned it in Trieste. Madame has sealed the proof in an envelope
// she promises to read at the midnight séance. At 10:10 the train stops in the snow and
// the lights fail for ten minutes. Lorne leaves the séance table in the lounge, crosses
// the dark dining car and sleeping car to Compartment 7, where Madame has left the door
// open for her secretary, takes the envelope, and strikes her with her own crystal ball
// when she wakes and grabs a sleeve. Lorne burns the envelope in the lounge stove.
//
// Deduction: Lorne flinched at the announcement (Halloran); the lounge was empty at 10:15
// (Halloran); someone smelling of séance incense came back from the sleeping car at 10:21
// (Pemberton); Madame expected her secretary at a quarter past ten (Brandt); a jet button
// was in her fist (Pemberton) and Lorne's cuff is missing one (Luca). The ash in the stove
// and Madame's notebook give the motive.
//
// Seats 5 to 8 add suspects who were in the sleeping car during the dark, or hated her.

const H = "{{p1}}", L = "{{p2}}", P = "{{p4}}";

const story = {
  id: "midnight-seance",
  title: "The Midnight Séance",
  teaser: "A famous medium promises the spirits will speak at midnight. At ten past ten, the train stops in the snow.",
  settingId: "night-train",
  mood: "unsettling",
  difficulty: "classic",
  victim: { name: "Madame Varga", tie: "A celebrated medium, travelling to Venice to hold a séance for a duchess" },
  npcs: [
    { name: "Mr. Brandt", role: "Sleeping-car attendant" },
    { name: "Luca", role: "Dining-car waiter" },
  ],

  timeline: [
    { id: 1, time: "9:00", roomId: "dining-car", event: `Madame taps the sealed envelope in her handbag: “The spirits have named the thief among us. At midnight, in the lounge, I read it out.” ${L} puts down a fork. ${H} scribbles in a notebook. Kowalski laughs, then stops.`, present: ["Madame Varga", H, L, "{{p3}}", P, "{{p5}}", "{{p6}}", "{{p7}}", "{{p8}}", "Luca"] },
    { id: 3, time: "9:05", roomId: "dining-car", event: `${P} tells Madame, loudly, that ${P} has found the wire she raps the table with. She only smiles: “Midnight, darling.”`, present: ["Madame Varga", P, L, "{{p8}}", "Luca"] },
    { id: 4, from: 6, time: "9:20", roomId: "dining-car", event: "Duchamp mutters into a glass of wine: “She won’t see Venice, the old fraud.”", present: ["{{p5}}", "{{p6}}"] },
    { id: 5, time: "9:30", roomId: "compartment", event: "Madame retires to Compartment 7 with her handbag. Brandt brings tea. She tells him: “My secretary brings my case at a quarter past ten. Let nobody else in.”", present: ["Madame Varga", "Mr. Brandt"] },
    { id: 6, from: 7, time: "9:40", roomId: "compartment", event: "Ainsley visits Madame. She pats her handbag: “My secretary brings my case at a quarter past ten. Nobody else comes in.”", present: ["{{p7}}", "Madame Varga"] },
    { id: 32, from: 5, time: "9:45", roomId: "lounge", event: "Duchamp tips a paper of sleeping powder down the lounge sink, unused.", present: ["{{p5}}"] },
    { id: 7, time: "9:50", roomId: "lounge", event: `${L} carries the séance case into the lounge and starts setting seven chairs round the table.`, present: [L, "{{p5}}"] },
    { id: 33, from: 7, time: "9:55", roomId: "lounge", event: `Ainsley walks through the lounge. ${L} is alone, unpacking a bell and a trumpet.`, present: [L, "{{p7}}"] },
    { id: 8, time: "10:00", roomId: "lounge", event: `${H} looks into the lounge and stares at the séance table. ${L} is lighting a cone of incense that smells like a cathedral.`, present: [H, L, "{{p6}}"] },
    { id: 34, time: "10:00", roomId: "elsewhere", event: "Marchetti goes to the baggage car to look for a lost hatbox and stays there until the shout.", present: ["{{p3}}"] },
    { id: 9, time: "10:05", roomId: "dining-car", event: `${H} and ${P} sit down to cards in the dining car.`, present: [H, P, "{{p6}}", "Luca"] },
    { id: 10, time: "10:10", roomId: "elsewhere", event: "The train stops in the snow. Brandt is called to the engine, and the sleeping-car corridor is unwatched until 10:25.", present: ["Mr. Brandt"] },
    { id: 11, time: "10:12", roomId: "dining-car", event: "The lights in the dining car, lounge and sleeping car fail. Only the séance candle burns in the lounge.", present: [H, P, "{{p6}}", "Luca"] },
    { id: 12, time: "10:13", roomId: "dining-car", event: `In the dark, ${L} comes through from the lounge and goes out by the rear vestibule toward the sleeping car. Cold air follows.`, present: [H, P, L, "{{p6}}", "Luca"] },
    { id: 13, from: 8, time: "10:14", roomId: "sleeper", event: `In the dark corridor, ${L} squeezes past Fenwick toward Compartment 7. A sleeve with a row of hard little buttons brushes Fenwick’s hand.`, present: [L, "{{p8}}"] },
    { id: 14, time: "10:15", roomId: "lounge", event: `${H} goes to the lounge bar for matches. By the séance candle the incense burns and the lounge is empty.`, present: [H] },
    { id: 15, time: "10:16", roomId: "compartment", event: `${L} takes the envelope from Madame’s handbag. She wakes and grabs a sleeve; ${L} strikes her with her crystal ball. A jet button tears off in her hand.`, present: [L, "Madame Varga"] },
    { id: 16, from: 7, time: "10:16", roomId: "sleeper", event: "In Compartment 8, Ainsley hears a thud through the wall and a short cry, then a door sliding.", present: ["{{p7}}"] },
    { id: 18, time: "10:21", roomId: "dining-car", event: `In the dark, ${L} hurries back through the dining car toward the lounge, brushing past ${P}, smelling strongly of incense.`, present: [L, P, H, "{{p6}}", "Luca"] },
    { id: 19, time: "10:22", roomId: "dining-car", event: "The lights come back on.", present: [H, P, "{{p6}}", "Luca"] },
    { id: 20, time: "10:24", roomId: "lounge", event: `${L} feeds the envelope into the lounge stove. ${P} looks in from the door and sees only a back at the stove.`, present: [L, P] },
    { id: 30, from: 8, time: "10:24", roomId: "elsewhere", event: "In the forward vestibule, Fenwick smells burning paper from the lounge.", present: ["{{p8}}"] },
    { id: 21, from: 5, time: "10:25", roomId: "lounge", event: `Duchamp comes in for a brandy. ${L} is at the séance table, out of breath, holding one cuff.`, present: [L, "{{p5}}"] },
    { id: 23, time: "10:30", roomId: "compartment", event: "Brandt finds Madame dead on the floor of Compartment 7, the door unbolted and her handbag open. The envelope is gone. He shouts.", present: ["Mr. Brandt", "Madame Varga"] },
    { id: 24, time: "10:32", roomId: "compartment", event: "Everyone crowds into the corridor and Compartment 7. Madame’s tea stands on the shelf, full, cold and untouched.", present: [H, L, "{{p3}}", P, "{{p5}}", "{{p6}}", "{{p7}}", "{{p8}}", "Mr. Brandt", "Luca"] },
    { id: 25, time: "10:35", roomId: "compartment", event: `${P} opens Madame’s fist: a small jet button, torn off with its thread.`, present: [P] },
    { id: 26, time: "10:36", roomId: "compartment", event: `${H} finds Madame’s notebook in the bunk: “Vienna. Countess Z.’s emerald. L. was alone with the ring.”`, present: [H] },
    { id: 27, time: "10:38", roomId: "compartment", event: "Under the bunk lies Madame’s crystal ball, solid glass, chipped, with blood on it.", present: ["{{p6}}", "Mr. Brandt"] },
    { id: 31, from: 8, time: "10:38", roomId: "compartment", event: "Fenwick finds the window of Compartment 7 shut fast, the snow on the sill outside smooth and unbroken.", present: ["{{p8}}"] },
    { id: 29, time: "10:40", roomId: "compartment", event: `Luca notices ${L}’s left cuff is missing a button, a loose thread hanging.`, present: ["Luca", L] },
    { id: 28, time: "10:45", roomId: "lounge", event: "Marchetti finds a scorched corner of envelope in the lounge stove, in Madame’s violet ink: “…emerald… pawned in Trieste…”. The incense on the séance table has burned right down.", present: ["{{p3}}"] },
  ],

  exhibits: {
    brandt: { ref: 10, text: "Mr. Brandt says that when the train stopped at 10:10 he was called to the engine. The sleeping-car corridor went unwatched for a quarter of an hour." },
    lights: { ref: 11, text: "Luca says the lights in the dining car, lounge and sleeping car failed at 10:12 and stayed off for ten minutes. Only the séance candle burned." },
    ash: { ref: 28, hit: true, text: "In the lounge stove, a scorched corner of an envelope in Madame’s violet ink: “…emerald… pawned in Trieste…”" },
    table: { ref: 28, text: "The séance table is laid for midnight: seven chairs, a bell, a trumpet, and a cone of incense burned right down." },
    expect: { ref: 5, hit: true, text: "Mr. Brandt says that at 9:30 Madame told him: “My secretary brings my case at a quarter past ten. Let nobody else in.”" },
    bag: { ref: 23, text: "Mr. Brandt found Madame at 10:30 with her door unbolted and her handbag open. The sealed envelope she showed at dinner was gone." },
    ball: { ref: 27, text: "Under the bunk lies Madame’s crystal ball, chipped, with blood on it." },
    cuff: { ref: 29, hit: true, text: `Luca noticed at 10:40 that ${L}’s left cuff is missing a button, a loose thread hanging.` },
  },

  rooms: [
    {
      roomId: "dining-car",
      readAloud: "Madame Isolde Varga, the celebrated medium, is dead in Compartment 7. At dinner she promised the spirits would name a thief among us at midnight. At ten past ten the train stopped in the snow, and the lights failed for ten minutes. Somebody used the dark.",
      questions: [
        "Who had reason to fear Madame’s envelope?",
        "Where was everyone when the lights went out?",
        "Who passed through this car in the dark, and which way?",
      ],
      exhibits: sized({ 4: ["brandt", "lights"], 5: ["brandt"], 6: [] }),
    },
    {
      roomId: "lounge",
      readAloud: "The lounge car. The séance table is laid for midnight, seven chairs round a single candle. The window will not quite shut, and the stove has been fed not long ago. One of you says you never left this car all evening.",
      questions: [
        "Who was in here between ten and half past, and who saw them?",
        "What was burned in the stove?",
        "Who would want Madame’s secrets gone?",
      ],
      exhibits: sized({ 4: ["ash", "table"], 5: ["ash"] }),
    },
    {
      roomId: "sleeper",
      readAloud: "The sleeping car. A narrow corridor of compartments, snow pressing at the windows, one blind drawn at the end. Mr. Brandt sits at this end of the corridor all night. Tonight, when the train stopped, he was called away.",
      questions: [
        "Who was in this corridor during the dark?",
        "Who did Madame expect tonight, and when?",
        "What did anyone hear from Compartment 7?",
      ],
      exhibits: sized({ 4: ["expect", "bag"], 5: ["expect"], 7: ["bag"] }),
    },
    {
      roomId: "compartment",
      readAloud: "Compartment 7. Two bunks, a locked case, a cold cup of tea, and Madame Varga on the floor. Snow is banked against the window. Whoever came in here came down the corridor, and left the same way.",
      questions: [
        "What is missing from this compartment, and what was left behind?",
        "Whose story about the dark doesn’t hold?",
        "Who had to get to that envelope before midnight?",
      ],
      exhibits: sized({ 4: ["ball", "cuff"], 5: ["cuff"] }),
    },
  ],

  seats: {
    p1: {
      surname: "Halloran",
      card: {
        tagline: "Sceptical of everything. Says “says who?” and writes the answer down, with visible relish.",
        knows: "A newspaper reporter writing an exposé of Madame Varga. She knows, and she’s been charming to you. Unnervingly.",
        wear: "Old Fleet Street: a trench coat, a press card tucked in your hatband and a pencil chewed down to the lead.",
        facts: [
          "You’ve exposed two fake mediums, a fake prince and a very real dog that could count.",
          "You don’t believe in ghosts, luck or second-class tickets.",
        ],
      },
      kind: "guest",
      faq: {
        lie: "Deflect like a reporter: answer every question with a question. “Says who?” is your best friend. If anyone brings up Brighton, scoff and change the subject. But don’t invent a new story. Your clues and your times stay exactly as written.",
        alibi: "Say it like a clean headline: at ten you looked into the lounge, then played cards in the dining car with Pemberton. When the lights failed you went forward to the lounge for matches and came back. When Mr. Brandt shouted you ran to Compartment 7.",
        victim: "You’re writing an exposé of Madame Varga, and she knows. She’s been charming to you, unnervingly. Say you knew her professionally, which is to say suspiciously. She was the biggest fraud in Europe, and you’re oddly sorry she won’t read the headline.",
        accused: "Narrow your eyes and say “says who?”, then write the answer down. Change the subject: you’ve sat through forty séances and the dead are very interested in jewellery. Being accused isn’t being caught, so stay sharp, stay sarcastic and keep that pencil moving.",
        hobbies: "Yes: exposing fake mediums, a nose for fraud, a grudge against second-class tickets. You’ve exposed two fake mediums, a fake prince and a very real dog that could count. Make up whatever fits, as long as no clue or time changes.",
      },
      roleLine: "A newspaper reporter writing an exposé of Madame Varga.",
      personality: "Sceptical of everything; says “says who?” and writes the answer down.",
      secret: "Before journalism you were one of Madame’s “spirit voices” in Brighton, moaning behind a curtain for a pound a night. If she says so at midnight, your exposé is finished.",
      evening: "At ten you looked into the lounge, then played cards in the dining car with Pemberton. When the lights failed you went forward to the lounge for matches and came back. When Mr. Brandt shouted you ran to Compartment 7.",
      talkAbout: [
        "Madame Varga is the biggest fraud in Europe, and you’ll prove it by Venice.",
        "You’ve sat through forty séances. The dead are very interested in jewellery.",
      ],
      ask: { guest: "p4", question: "You told Madame you’d found her trick wire. What were you planning to do about it?" },
      clues: [
        { room: "dining-car", ref: 1, hit: true, text: `At 9:00 Madame tapped the envelope in her handbag: “The spirits have named the thief among us.” Across the table, ${L} put down a fork and stopped eating.` },
        { room: "lounge", ref: 14, hit: true, text: "At 10:15 you groped your way to the lounge bar for matches. By the séance candle you saw the incense smoking and every chair empty. Nobody was there." },
        { room: "sleeper", ref: 12, text: "At 10:13, playing cards in the dark, you felt a rush of cold air as someone went out by the rear vestibule, toward the sleeping car." },
        { room: "compartment", ref: 26, hit: true, physical: true, text: "At 10:36 you found Madame’s notebook in the bunk. The last page: “Vienna. Countess Z.’s emerald. L. was alone with the ring.”" },
      ],
    },
    p2: {
      surname: "Lorne",
      card: {
        tagline: "Soft-spoken and tidy. Straightens anything crooked, including other people’s ties.",
        knows: "Madame Varga’s secretary and stage manager. You book her trains, answer her post and keep her diary.",
        wear: "Backstage elegance: a neat grey suit or dress, white gloves, hair scraped back and a stopwatch on a ribbon.",
        facts: [
          "You’ve travelled with Madame to fourteen countries and never once been seasick.",
          "You can pack a trunk so neatly that customs officers have wept.",
        ],
      },
      kind: "murderer",
      faq: {
        lie: "Yes, about one thing only: what you did tonight. Keep that old business with the pawn ticket buried, and lie small, softly and tidily. Straighten something while you do it. Your clues and your times never change, whatever anyone says.",
        alibi: "Say it softly, and the same every time: from ten you set up the séance in the lounge, alone. When the lights failed you sat tight by the séance candle until they came back. You never left the lounge. The missing button? It came off on a luggage rack this afternoon.",
        victim: "You’re Madame Varga’s secretary and stage manager. You book her trains, answer her post and keep her diary. Say you knew her better than anyone, and that her gift was real. Look quietly devastated and straighten something nearby. Everyone trusts a tidy mourner.",
        accused: "Go very quiet and straighten the nearest crooked thing. Repeat your story word for word and never confess. Being accused isn’t being caught. Then change the subject: Madame’s gift is real, and you’ve heard things at her table you can’t explain. Say it gently, then fix their tie.",
        hobbies: "Yes: a love of timetables, a stopwatch on a ribbon, a hobby of folding napkins into swans. You’ve travelled with Madame to fourteen countries and never once been seasick. Make up what you like, so long as no clue or time changes.",
      },
      roleLine: "Madame Varga’s secretary and stage manager, who works the knocks under the table.",
      personality: "Soft-spoken and tidy; straightens anything crooked, including other people’s ties.",
      secret: "At a séance in Vienna you slipped Countess Zichy’s emerald ring into your pocket and pawned it in Trieste. Madame found the pawn ticket.",
      talkAbout: [
        "Madame’s gift is real. You’ve heard things at her table you can’t explain.",
        "Working for a medium is mostly carrying trumpets and lying about the weather.",
      ],
      ask: { guest: "p1", question: "You stared at the séance table for a long time tonight. What were you looking for?" },
      whatYouDid: "Madame sealed your pawn ticket in tonight’s envelope, to read at midnight. From ten you set up the séance in the lounge. When the lights failed at 10:12 you went back through the dark dining car and sleeping car to Compartment 7; she had left the door open for you. At 10:16 you took the envelope. She woke and caught your sleeve, and you struck her with her crystal ball. You came back through the dark at 10:21 and burned the envelope in the lounge stove.",
      coverStory: "From ten you set up the séance in the lounge, alone. When the lights failed you sat tight by the séance candle until they came back. You never left the lounge. The missing button came off on a luggage rack this afternoon.",
      tips: [
        { room: "dining-car", text: `At 9:05 you saw ${P} tell Madame, loudly, about the trick wire under her table. ${P} looked furious.` },
        { room: "lounge", text: `At ten ${H} looked into the lounge and stared at the séance table for a long time.` },
        { room: "sleeper", text: "Mr. Brandt always sits at the end of the sleeping-car corridor. Tonight he was called to the engine when the train stopped." },
        { room: "compartment", text: "Madame’s notebook is full of everybody’s secrets, not only yours." },
      ],
    },
    p3: {
      surname: "Marchetti",
      card: {
        tagline: "A retired Milan police inspector who peels an orange very slowly while people talk, and never interrupts.",
        knows: "You’d never met Madame Varga until tonight. You’re only on this train for the opera in Venice.",
        wear: "Continental detective: a good overcoat, a fedora and an orange in your pocket at all times.",
        facts: [
          "You once closed a case because a man’s shoes were drier than his umbrella.",
          "You think séances are nonsense, but you would never say so to a medium’s face.",
        ],
      },
      kind: "detective",
      faq: {
        lie: "You’ve no secret, so you don’t lie. Peel the orange slowly, never interrupt, and let the silence work. You think séances are nonsense, but never say so to a medium’s face. Read each room aloud exactly as written, and watch who fidgets.",
        alibi: "You were with the group all evening, only on this train for the opera in Venice. Say that, peel your orange and smile politely. You’re the one asking the questions. Read each room’s introduction as it’s written, and don’t rush the orange, or anybody else.",
        victim: "You’d never met Madame Varga until tonight, and you’re only on this train for the opera. Say so frankly, and be kind about it. You may think séances are nonsense, but a lady is dead, and the polite thing is to find out who did it.",
        accused: "Nobody can vote for the detective, so you’re safe. If anyone tries it on, peel another strip of orange and let them hear themselves. You once closed a case because a man’s shoes were drier than his umbrella. Keep the room talking, and the orange coming.",
        hobbies: "Yes. Invent a hobby: opera gossip, a feud with a tenor, a shocking weakness for marzipan. Your past before tonight is yours to dress up, as long as no clue or time moves. You think séances are nonsense. Keep that between you and the orange.",
      },
      roleLine: "A retired police inspector from Milan, travelling to Venice for the opera.",
      personality: "Peels an orange very slowly while people talk; never interrupts.",
    },
    p4: {
      surname: "Pemberton",
      card: {
        tagline: "Grand, gushing and always ready to tell you exactly what the parrot would have said, at length.",
        knows: "Madame Varga’s most devoted client. You’ve paid for forty séances to speak to your dear late parrot.",
        wear: "Old money in mourning: a feathered hat, pearls the size of gobstoppers, a lorgnette and a parrot brooch.",
        facts: [
          "Your parrot spoke four languages and swore fluently in all of them.",
          "You travel with nine trunks. Seven of them are hats.",
        ],
      },
      kind: "guest",
      faq: {
        lie: "Gush and deflect. If anyone asks what you said to Mr. Brandt, say it was only a mourner’s grief for a parrot, and sniff. Drama is a fine dodge. But don’t invent a new story. Your clues and your times stay exactly as written.",
        alibi: "Say it grandly: after dinner you played cards in the dining car with Halloran. When the lights failed you stayed in your seat. Just after they came back you looked into the lounge, then went back. When Mr. Brandt shouted you ran to Compartment 7. Gasp at the shouting.",
        victim: "Madame Varga is your favourite medium: forty séances, all to speak to your dear late parrot. Say so with a quiver. Captain Bligh knew forty words, eleven of them rude. She had a true gift. Had. Pause before the “had”, and dab an eye.",
        accused: "Clutch your pearls and your lorgnette. Say “How dare you!” in a voice that carries to the next carriage. Change the subject: Captain Bligh was a remarkable parrot, and he knew eleven rude words. Being accused isn’t being caught, so stay grand and keep your hat on.",
        hobbies: "Yes: hats, trunks, a feud with a taxidermist, a complicated opinion about parrots. Your parrot spoke four languages and swore fluently in all of them. Make up what you like, so long as no clue or time changes. The parrot would have approved.",
      },
      roleLine: "Madame’s most devoted client, who has paid for forty séances to speak to a late parrot.",
      personality: "Grand and gushing; tells everyone what the parrot would have said.",
      secret: "This afternoon you found the wire Madame raps the table with. Forty séances, and the parrot was her all along. You told Mr. Brandt you would see her finished before Venice.",
      evening: "After dinner you played cards in the dining car with Halloran. When the lights failed you stayed in your seat. Just after they came back you looked into the lounge, then went back. When Mr. Brandt shouted you ran to Compartment 7.",
      talkAbout: [
        "Captain Bligh was a remarkable parrot. He knew forty words, eleven of them rude.",
        "Madame has a true gift. Had. You are reconsidering several things tonight.",
      ],
      ask: { guest: "p1", question: "You’re writing about Madame. How do you know so much about how her séances work?" },
      clues: [
        { room: "dining-car", ref: 3, text: "At 9:05 you told Madame, loudly, that you’d found the wire she raps the table with. She only smiled and said, “Midnight, darling.”" },
        { room: "lounge", ref: 20, text: "At 10:24 you looked into the lounge. By the séance candle someone stood at the stove with their back to you, feeding it paper." },
        { room: "sleeper", ref: 18, hit: true, text: "At 10:21, in the dark, someone hurried past you from the sleeping-car end, heading for the lounge. They smelled strongly of church incense." },
        { room: "compartment", ref: 25, hit: true, physical: true, text: "At 10:35 you uncurled Madame’s fingers. In her fist was a small jet button, torn off with its thread." },
      ],
    },
    p5: {
      from: 5,
      surname: "Duchamp",
      card: {
        tagline: "A rival medium who speaks for the spirits at awkward moments and rolls the eyes back when thinking.",
        knows: "Madame Varga’s great rival. The duchess has summoned you both to Venice, which is going about as well as you’d think.",
        wear: "Full mystic: a turban or headscarf, layers of shawls, kohl round the eyes and as many bangles as you can carry.",
        facts: [
          "The spirits tell you things. Mostly gossip, occasionally racing results.",
          "You and Madame haven’t spoken directly since an incident with a tambourine in Budapest.",
        ],
      },
      kind: "guest",
      faq: {
        lie: "Be mystical and annoying. If anyone presses you about the tea, tell them the spirits say not to discuss it. A good medium never answers a straight question. But don’t invent a new story. Your clues and your times stay exactly as written.",
        alibi: "Say it in a hush: after dinner you sat in the lounge until about ten, then went to your compartment in the sleeping car. When the lights came back you went to the lounge for a brandy. When Mr. Brandt shouted you ran to Compartment 7. Roll your eyes back once.",
        victim: "Madame Varga was your great rival, and the duchess summoned you both to Venice, which is going about as well as you’d think. Say you respected her, in a mystical sort of way. Then say she stole your ectoplasm technique in 1931 and never said thank you.",
        accused: "Roll your eyes back and say the spirits find the question very rude. Then change the subject: the spirits do not perform on trains, everyone knows this. Being accused isn’t being caught, so stay mystical, jangle the bangles and hold your nerve.",
        hobbies: "Yes: tarot, tea leaves, a spirit guide called Gerald who only turns up on Tuesdays. The spirits tell you things, mostly gossip, occasionally racing results. Make up what you like, as long as no clue or time changes. Gerald is very particular.",
      },
      roleLine: "A rival medium, also summoned to Venice by the duchess.",
      personality: "Speaks for the spirits at awkward moments; rolls the eyes back when thinking.",
      secret: "You meant to put a sleeping powder in Madame’s tea so she would miss the duchess’s séance. At 9:45 you lost your nerve and tipped it down the lounge sink.",
      evening: "After dinner you sat in the lounge until about ten, then went to your compartment in the sleeping car. When the lights came back you went to the lounge for a brandy. You ran to Compartment 7 when Mr. Brandt shouted.",
      talkAbout: [
        "The spirits do not perform on trains. Everyone knows this.",
        "Madame Varga stole your ectoplasm technique in 1931 and never said thank you.",
      ],
      ask: { guest: "p2", question: "Does Madame write her own spirit messages, or do you write them for her?" },
      clues: [
        { room: "dining-car", ref: 1, text: `At 9:00, when Madame said “the thief among us”, you saw ${H} scribble in a notebook and underline it twice.` },
        { room: "lounge", ref: 7, text: `At 9:50 you watched ${L} carry the séance case into the lounge and set seven chairs round the table.` },
        { room: "sleeper", ref: 21, hit: true, text: `At 10:25 you came into the lounge for a brandy. ${L} was at the séance table, out of breath, holding one cuff.` },
        { room: "compartment", ref: 24, physical: true, text: "At 10:32 you saw Madame’s tea on the shelf: full, cold, untouched." },
      ],
    },
    p6: {
      from: 6,
      surname: "Kowalski",
      card: {
        tagline: "A stage magician who can’t stop doing coin tricks and will find a coin behind your ear, like it or not.",
        knows: "You build Madame Varga’s séance effects: the floating trumpet, the ghostly hand, the works. She’s a demanding client.",
        wear: "Music-hall magician: a top hat, a cape, a wand and a deck of cards you shuffle while other people talk.",
        facts: [
          "You can escape from a locked trunk in under a minute. Getting in is the hard part.",
          "You never reveal how a trick works. Not even to your mother. Especially not to your mother.",
        ],
      },
      kind: "guest",
      faq: {
        lie: "Misdirect. If anyone mentions the money, pull a coin from behind their ear and ask a question of your own. A magician never explains. But don’t invent a new story. Your clues and your times stay exactly as written, however good the patter.",
        alibi: "Say it smoothly: after dinner you looked in on the lounge at ten, then joined the card game in the dining car. When the lights failed you stayed in your seat. When Mr. Brandt shouted you ran to Compartment 7. Produce a coin at the end for effect.",
        victim: "You build Madame Varga’s séance effects: the floating trumpet, the ghostly hand, the works. She’s a demanding client who never paid on time. Say so with a wry smile. Spirits, apparently, don’t use banks. Mourn her as a loyal craftsman, not a creditor.",
        accused: "Pull a coin from behind the accuser’s ear and look wounded. Then change the subject: every miracle is a wire, a mirror or a cousin in a cupboard. Being accused isn’t being caught, so stay smooth, keep on shuffling and give absolutely nothing away.",
        hobbies: "Yes: card tricks, escape trunks, a pet rabbit named Gerald. You can escape from a locked trunk in under a minute. Getting in is the hard part. Make up what you like, as long as no clue or time changes. Never reveal how a trick works.",
      },
      roleLine: "A stage magician who builds Madame’s séance tricks.",
      personality: "Can’t stop doing coin tricks; says “nothing up my sleeve” far too often.",
      secret: "Madame owes you £300, so you’ve been selling copies of her tricks to other mediums, Duchamp included. She found out on the platform in Paris.",
      evening: "After dinner you looked in on the lounge at ten, then joined the card game in the dining car. When the lights failed you stayed in your seat. You ran to Compartment 7 when Mr. Brandt shouted.",
      talkAbout: [
        "Every miracle is a wire, a mirror or a cousin in a cupboard.",
        "Madame never paid on time. Spirits, apparently, don’t use banks.",
      ],
      ask: { guest: "p5", question: "How did you learn to make a trumpet float exactly the way Madame does?" },
      clues: [
        { room: "dining-car", ref: 4, text: `At 9:20 you heard ${"{{p5}}"} mutter into a glass of wine, “She won’t see Venice, the old fraud.”` },
        { room: "lounge", ref: 8, text: `At 10:00 you saw ${H} look into the lounge and stare at the séance table for a long time.` },
        { room: "sleeper", ref: 18, text: "At 10:21, in the dark, you heard the rear vestibule door open and quick steps hurry past toward the lounge." },
        { room: "compartment", ref: 27, physical: true, text: "At 10:38 you looked at the crystal ball under the bunk. You made it: solid glass, nine pounds. It is chipped now, and bloody." },
      ],
    },
    p7: {
      from: 7,
      surname: "Ainsley",
      card: {
        tagline: "Eager, nervous and very rich. Apologises to furniture, doors and, once, a passing swan.",
        knows: "Madame Varga passes on advice from your late uncle. He was a terrible man in life, but in death he’s wonderfully supportive.",
        wear: "Bright young thing: a blazer or a flapper dress, a cocktail in hand and the confidence of inherited money.",
        facts: [
          "You’ve crashed three motorcars, all of them into the same hedge.",
          "You inherited a racehorse, a castle in Wales and every one of your uncle’s grudges.",
        ],
      },
      kind: "guest",
      faq: {
        lie: "Fumble charmingly. If anyone asks about the engagement, blush and apologise to the nearest cushion. A nervous heir is a believable heir. But don’t invent a new story. Your clues and your times stay exactly as written, however flustered you get.",
        alibi: "Say it nervously, and apologise to the furniture: at 9:40 you visited Madame in Compartment 7, then walked through the lounge. You spent the rest of the evening in Compartment 8, next door, until Mr. Brandt shouted. Say “sorry” to the door on your way out.",
        victim: "Madame Varga passes on advice from your late uncle. He was a terrible man in life, but in death he’s wonderfully supportive. Say you leaned on her, a lot, and look lost without her. Uncle Percy speaks through her every Tuesday. It’ll be a quiet Tuesday.",
        accused: "Gasp, apologise to the accuser, apologise to the table, apologise to the draught. Then change the subject: Uncle Percy speaks through Madame every Tuesday, and he’s much nicer dead. Being accused isn’t being caught, so stay flustered and keep apologising.",
        hobbies: "Yes: motor racing, a hedge you have strong feelings about, a racehorse with a regrettable name. You’ve crashed three motorcars, all into the same hedge. Make up what you like, as long as no clue or time changes. Apologise to the hedge.",
      },
      roleLine: "A young heir whose late uncle, Madame says, still gives excellent advice.",
      personality: "Eager and nervous; apologises to furniture.",
      secret: "You paid Madame to tell your family that the spirits approve of your engagement to a chorus dancer. They don’t. At midnight she might say so.",
      evening: "At 9:40 you visited Madame in Compartment 7, then walked through the lounge. You spent the rest of the evening in Compartment 8 next door, until Mr. Brandt shouted.",
      talkAbout: [
        "Uncle Percy speaks through Madame every Tuesday. He’s much nicer dead.",
        "You’ve never been on a sleeper before. You don’t like how quiet it gets.",
      ],
      ask: sized({ 7: { guest: "p5", question: "You went to your compartment just before the lights failed. Can anyone say you stayed there?" }, 8: { guest: "p8", question: "What’s in that enormous trunk you keep going back to check?" } }),
      clues: [
        { room: "dining-car", ref: 1, text: `At 9:00, when Madame said “the thief among us”, ${"{{p6}}"} laughed out loud, then stopped very suddenly.` },
        { room: "lounge", ref: 33, text: `At 9:55 you walked through the lounge. ${L} was alone at the séance table, unpacking a bell and a trumpet.` },
        { room: "sleeper", ref: 16, text: "At 10:16, in Compartment 8, you heard a thud through the wall and a short cry. Then a door sliding in the dark." },
        { room: "compartment", ref: 6, hit: true, text: "At 9:40 you visited Madame. She patted her handbag: “My secretary brings my case at a quarter past ten. Nobody else comes in.”" },
      ],
    },
    p8: {
      from: 8,
      surname: "Fenwick",
      card: {
        tagline: "Treats the weather with deep suspicion and checks the time constantly, in case it’s up to something.",
        knows: "You met Madame Varga at dinner tonight. She told you your aura was “beige”. You haven’t recovered.",
        wear: "Furrier abroad: a vast fur coat, a fur hat, leather gloves and a pocket watch you check every two minutes.",
        facts: [
          "You can tell mink from rabbit blindfolded, by touch alone. It’s less useful than it sounds.",
          "You’ve crossed the Alps by train forty times and never once enjoyed the view.",
        ],
      },
      kind: "guest",
      faq: {
        lie: "Be gruff and suspicious. If anyone asks about your trunk, check your watch and say it’s just coats, which is almost true. Mutter about the weather. But don’t invent a new story. Your clues and your times stay exactly as written.",
        alibi: "Say it clipped: after dinner you checked your trunk, then smoked in the sleeping-car corridor. When the lights came back you went forward toward the lounge. When Mr. Brandt shouted you ran to Compartment 7. Check your watch before you start, and again when you finish.",
        victim: "You met Madame Varga at dinner tonight, and she told you your aura was “beige”. You haven’t recovered. Say that with dignity. You told her that her fur collar was rabbit, and she took it badly. Say you’re sorry now, and slightly more sorry about the beige.",
        accused: "Check your watch, glare at the weather and say “Ridiculous.” Then change the subject: snow in the Alps is never an accident, and somebody always profits. Being accused isn’t being caught, so stay gruff, keep your coat on and try not to sweat. You’re wearing mink.",
        hobbies: "Yes: mink-spotting, a long feud with the Swiss, a love of timetables. You can tell mink from rabbit blindfolded, by touch alone. It’s less useful than it sounds. Make up what you like, as long as no clue or time changes.",
      },
      roleLine: "A fur dealer with an enormous trunk in the baggage car.",
      personality: "Treats the weather with great suspicion; checks the time constantly.",
      secret: "Forty mink coats are sewn into the lining of your trunk, with no customs papers. At dinner Madame said the spirits could “smell fur”.",
      evening: "After dinner you checked your trunk, then smoked in the sleeping-car corridor. When the lights came back you went forward toward the lounge. You ran to Compartment 7 when Mr. Brandt shouted.",
      talkAbout: [
        "Snow in the Alps is never an accident. Somebody always profits.",
        "Madame’s fur collar was rabbit. You told her so at dinner.",
      ],
      ask: { guest: "p2", question: "Madame’s notebook knows everybody’s secrets. Who keeps it for her?" },
      clues: [
        { room: "dining-car", ref: 3, text: `At 9:05 you watched ${P}’s face as Madame smiled across the table. White with rage.` },
        { room: "lounge", ref: 30, text: "At 10:24, in the forward vestibule, you smelled burning paper coming from the lounge." },
        { room: "sleeper", ref: 13, hit: true, text: "At 10:14, smoking in the dark corridor, you felt someone squeeze past toward Compartment 7. A sleeve brushed your hand: a row of hard little buttons." },
        { room: "compartment", ref: 31, physical: true, text: "At 10:38 you checked the window of Compartment 7. Shut fast, and the snow on the sill outside lies smooth and unbroken." },
      ],
    },
  },

  solution: {
    murderer: L,
    motive: "To steal back the sealed envelope that proved the secretary stole a countess’s emerald",
    method: "Crossed the dark train to Compartment 7, took the envelope and struck her when she woke",
    weapon: "Madame’s own crystal ball",
    time: "10:16",
    roomId: "compartment",
    readAloud: `${L} did it. In Vienna the secretary stole a countess’s emerald, and Madame sealed the proof in tonight’s envelope. When the lights failed, ${L} slipped from the lounge through the dark train to Compartment 7, where the door was left open for the secretary. Madame woke and caught a sleeve. One blow with her own crystal ball. The envelope went into the lounge stove. The button stayed in her hand.`,
    howItFits: sized({
      4: [
        { room: "dining-car", guest: "p1", text: `${L} stopped eating the moment Madame promised to name the thief.` },
        { room: "lounge", guest: "p1", text: `The lounge was empty at 10:15, while ${L} claims to have sat there all through the dark.` },
        { room: "sleeper", guest: "p4", text: "Someone reeking of the séance incense came back from the sleeping car at 10:21." },
        { room: "sleeper", exhibit: "expect", text: `Madame left her door open for her secretary, ${L}, due at a quarter past ten.` },
        { room: "compartment", guest: "p4", text: "Madame tore a jet button from the sleeve of whoever struck her." },
        { room: "compartment", exhibit: "cuff", text: `${L}’s cuff is missing exactly that button.` },
      ],
      7: [
        { room: "dining-car", guest: "p1", text: `${L} stopped eating the moment Madame promised to name the thief.` },
        { room: "lounge", guest: "p1", text: `The lounge was empty at 10:15, while ${L} claims to have sat there all through the dark.` },
        { room: "sleeper", guest: "p4", text: "Someone reeking of the séance incense came back from the sleeping car at 10:21." },
        { room: "compartment", guest: "p7", text: `Madame left her door open for her secretary, ${L}, due at a quarter past ten.` },
        { room: "compartment", guest: "p4", text: "Madame tore a jet button from the sleeve of whoever struck her." },
        { room: "compartment", exhibit: "cuff", text: `${L}’s cuff is missing exactly that button.` },
      ],
    }),
  },

  redHerrings: [
    "Halloran’s exposé and the trip to the lounge in the dark: Halloran was a spirit voice once, and went for matches. The lounge was already empty.",
    "Pemberton’s fury over the trick wire, and the threat to see her finished: Pemberton never left the dining car while the lights were out.",
    { from: 5, text: "Duchamp’s sleeping powder and a compartment in the sleeping car: the powder went down the sink, and Madame’s tea is untouched." },
    { from: 6, text: "Kowalski made the crystal ball and was owed money: Kowalski sat at the card table through the dark." },
    { from: 7, text: "Ainsley was next door when it happened: Ainsley heard the blow through the wall, and Madame was expecting her secretary, not Ainsley." },
    { from: 8, text: "Fenwick’s smuggled mink and the dark corridor: Fenwick felt the buttons go past, and the window shows nobody came in from outside." },
  ],
};

export default story;
