// The "Questions about your character" handbook, written once per seat from the case source.
//
// Every seat gets the same five questions in the same words, whatever its role, so the
// culprit's phone looks like anyone else's. Answers use only that seat's own fields
// (card, evening or cover story, talkAbout). A source may override one answer with
// `faq: { alibi: "..." }` on the seat. Six rules questions are the same for everyone.
//
// `stages` says when a question is shown: briefs | room | voting | reveal.

const BRIEF_ROOM = ["briefs", "room"];
const ALL_PLAY = ["briefs", "room", "voting"];

export const RULES = [
  { q: "How do votes work?", stages: ["room", "voting"],
    a: "After the last room everyone names, in secret, who they think did it. You can’t vote for yourself or for the detective. More than half of the innocent players must name the right person for the group to catch them." },
  { q: "When can I share my clue?", stages: BRIEF_ROOM,
    a: "Your private clue opens with each room. Share it in that room, in your own words, once people start talking. Share it every round, and never change its details." },
  { q: "What does the detective do?", stages: BRIEF_ROOM,
    a: "The detective reads each room aloud, asks the group questions and moves everyone on when the talk dries up. They don’t know who did it. At the end they read out the answer." },
  { q: "Can I show someone my phone?", stages: BRIEF_ROOM,
    a: "No. Every phone is private. Tell people what you know, out loud, and keep the screen to yourself." },
  { q: "What if I can’t decide who did it?", stages: ["voting"],
    a: "Go with your best guess. Nobody sees your vote until the reveal, and a wrong guess costs you nothing." },
  { q: "Can I tell everyone my secret now?", stages: ["reveal"],
    a: "Yes. Once the detective has read the answer, secrets are fair game. Own up, and enjoy the groans." },
];

const keep = (t) => t.trim().replace(/\s+/g, " ");

export function seatFaq(s) {
  const own = s.faq ?? {};
  const kind = s.kind;
  const [fact1, fact2] = s.card.facts;
  const colour = `Start from your card: ${keep(fact1)} ${keep(fact2)}`;
  const turn = s.talkAbout?.[0];
  const items = [
    { key: "lie", q: "Can I lie about my secret?", stages: ALL_PLAY,
      a: kind === "murderer"
        ? "Yes. You’re the one player who may lie about tonight, and only about what you did. Your cover story is your script. Never change your clues or the times you gave."
        : kind === "detective"
          ? "You don’t have a secret, and you don’t lie. Ask, listen and read the screen as it’s written."
          : "Dodge it, change the subject, or give away a little if you’re cornered, but don’t invent a new story over it. Your clues and the times you gave must stay true." },
    { key: "alibi", q: "What do I say if asked where I was tonight?", stages: ALL_PLAY,
      a: kind === "murderer"
        ? `Tell your cover story, calmly and the same way every time: ${keep(s.coverStory)}`
        : kind === "detective"
          ? "You were with the group all evening, and you’re here to ask the questions. Read each room’s introduction as it’s written."
          : `Tell it the way it happened to you: ${keep(s.evening)}` },
    { key: "victim", q: "Do I know the victim well?", stages: BRIEF_ROOM,
      a: `${keep(s.card.knows)} Say as much or as little about it as you like.` },
    { key: "accused", q: "What happens if someone accuses me?", stages: ["room", "voting"],
      a: kind === "murderer"
        ? `Stay calm and repeat your cover story. Never confess. Being accused isn’t being caught, because the group only decides when everyone votes.${turn ? ` Change the subject: ${keep(turn)}` : ""}`
        : kind === "detective"
          ? "Nobody can vote for you, so you’re safe. Listen to the arguments and keep the room talking."
          : `Stay calm and be curious about why. Offer your clues and your evening. Being accused isn’t being caught, because the group only decides when everyone votes.${turn ? ` Change the subject: ${keep(turn)}` : ""}` },
    { key: "hobbies", q: "Can I make up my hobbies?", stages: BRIEF_ROOM,
      a: `Yes. Your moods, habits and past before tonight are yours to invent, as long as they don’t change a clue or a time. ${colour}` },
  ];
  return items.map(({ key, ...rest }) => (own[key] ? { ...rest, a: own[key] } : rest));
}
