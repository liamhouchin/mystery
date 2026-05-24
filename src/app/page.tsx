import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-20">
      <p className="text-sm uppercase tracking-[0.3em] text-accent">Whodunit</p>
      <h1 className="mt-4 text-5xl font-bold leading-tight">
        A murder mystery written for your room, your friends, tonight.
      </h1>
      <p className="mt-6 text-lg text-ink/80">
        Whodunit generates a one-off murder mystery starring everyone in the
        house. Clues drip-feed to each player&apos;s phone as the game moves room
        to room. Nobody has to act, memorise, or be the host.
      </p>
      <div className="mt-10">
        <Link
          href="/setup"
          className="inline-flex items-center rounded-md bg-ink px-6 py-3 text-cream transition hover:bg-accent"
        >
          Set up a game →
        </Link>
      </div>
      <div className="mt-16 grid grid-cols-1 gap-6 sm:grid-cols-3 text-sm text-ink/70">
        <div>
          <p className="font-bold text-ink">1. Tell us who&apos;s playing</p>
          <p>4–8 real names, real phone numbers, and the victim.</p>
        </div>
        <div>
          <p className="font-bold text-ink">2. Generate the mystery</p>
          <p>One AI call builds the whole crime, backwards from the murder.</p>
        </div>
        <div>
          <p className="font-bold text-ink">3. Launch the party</p>
          <p>Players get SMS clues. You play too. The murderer dances.</p>
        </div>
      </div>
    </main>
  );
}
