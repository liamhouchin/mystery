import Link from "next/link";
import { cookies } from "next/headers";
import { accountsEnabled, currentUser, database, roomCode } from "@/server/accounts";
import { accountStatus } from "@/server/entitlements";
import { PASS_PRICE_USD, WRITTEN_PER_WINDOW, enforcing } from "@/server/tiers";
import { accountAction } from "./actions";

/** Parties you're hosting: open any of them from here to manage it, on any device. */
function hostedParties(profileId: string) {
  return database().from("events").select("code,title,starts_at")
    .eq("host_profile_id", profileId).eq("status", "planned").gte("starts_at", new Date(Date.now() - 86_400_000).toISOString())
    .order("starts_at").limit(20);
}

export default async function Account({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const q = await searchParams;
  const room = roomCode(q.room);
  const user = await currentUser();
  const hasSeat = room && (await cookies()).has("mystery_" + room);
  const status = user ? await accountStatus(user.id) : null;
  const history = user ? await database().from("game_results")
    .select("id,title,played_at,setting_name,my_role,culprit,caught,players,was_right")
    .eq("profile_id", user.id).order("played_at", { ascending: false }).limit(100) : null;
  const parties = user ? await hostedParties(user.id) : null;
  return <main className="mx-auto flex max-w-md flex-col gap-5 p-6">
    <Link href={room ? "/g/" + room : "/"}>{room ? "← Back to game" : "← Home"}</Link>
    <h1 className="font-display text-3xl">{user ? "Your past games" : "Save your games"}</h1>
    {q.problem && <p role="alert">That didn’t work. Try again or return to the game.</p>}
    {q.bought && <p role="status">Pass added. Every case is unlocked.</p>}
    {q.saved && <p role="status">Your game is linked. It will appear here after the reveal.</p>}
    {!accountsEnabled() ? <p>Sign-in is unavailable. You can still play as a guest.</p> :
    <form action={accountAction} className="grid gap-4 [&_button]:min-h-11 [&_button]:rounded-xl [&_button]:border [&_button]:px-4 [&_input]:p-3 [&_input]:text-black">
      <input type="hidden" name="room" value={room} />
      {user ? <>
        <p>{user.email}</p>
        {status && <section aria-label="Your plan" className="grid gap-1 rounded-xl border p-3">
          <h2 className="font-display text-xl">{status.role === "admin" ? "Admin" : status.passActive ? "Pass" : "Free"}</h2>
          {status.role === "admin" ? <><p>Every case is free for you and your guests.</p><Link href="/admin" className="underline">Host controls</Link></> :
            status.passActive ? <p>{status.passEnds ? "Every case until " + status.passEnds.slice(0, 10) + "." : "Every case, no end date."}</p> :
            <p>{enforcing() ? (status.freeUsed ? "You’ve used your free case." : "Your free case is waiting.") : "Every case is open right now."}</p>}
          {(status.passActive || status.role === "admin") && <p>{status.role === "admin" ? "Written stories: no weekly limit." :
            status.writtenLeft > 0 ? `Written story this week: ${status.writtenLeft} of ${WRITTEN_PER_WINDOW} left.` :
            "Written story used. Back " + (status.writtenAgainAt?.slice(0, 10) ?? "soon") + "."}</p>}
          {enforcing() && !status.passActive && status.role !== "admin" &&
            <Link href="/account/checkout" className="underline">Unlock every case for ${PASS_PRICE_USD} a week</Link>}
          <small className="text-muted">Guests always play free.</small>
        </section>}
        {hasSeat && !q.saved && <button name="intent" value="save">Save this game</button>}
        {room && !hasSeat && <Link href={"/g/" + room}>Continue to join →</Link>}
        {!!parties?.data?.length && <section className="flex flex-col gap-2">
          <h2 className="font-display text-2xl">Parties you’re hosting</h2>
          {parties.data.map(p => <Link key={p.code} href={"/e/" + p.code} className="border-t py-3">
            <small>{p.starts_at.slice(0, 10)}</small>
            <span className="block font-display text-xl">{p.title}</span>
          </Link>)}
        </section>}
        {history?.error ? <p>History unavailable.</p> : !history?.data.length && <p>No completed games yet.</p>}
        {history?.data?.map(g => <article key={g.id} className="border-t py-3">
          <small>{g.played_at.slice(0, 10)} · {g.setting_name}</small>
          <h2 className="font-display text-xl">{g.title}</h2>
          <p>You played the {g.my_role}. {g.culprit} {g.caught ? "was caught" : "got away"}.</p>
          <small>{g.players.join(", ")}</small>
        </article>)}
        <button name="intent" value="signout">Sign out</button>
        <details><summary>Delete account</summary>
          <p>This permanently deletes your account and saved games.</p>
          <label className="block py-3"><input type="checkbox" name="confirm" value="yes" /> I understand</label>
          <button name="intent" value="delete">Delete account and history</button>
        </details>
      </> : q.verify ? <>
        <label htmlFor="otp">Enter the six digits in your email.</label>
        <input id="otp" name="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required />
        <button name="intent" value="verify">Sign in</button>
        <Link href={"/account?room=" + room}>Use another email</Link>
      </> : <>
        <p>Keep your results and the group’s first names. Photos and clues stay out of your history.</p>
        <label htmlFor="email">Email address</label>
        <input id="email" type="email" autoComplete="email" name="email" required />
        <button name="intent" value="email">Send a six-digit code</button>
        <button formNoValidate name="intent" value="google">Continue with Google</button>
      </>}
    </form>}
  </main>;
}
