import Link from "next/link";
import { cookies } from "next/headers";
import { accountsEnabled, currentUser, database, roomCode } from "@/server/accounts";
import { accountStatus } from "@/server/entitlements";
import { PASS_PRICE_USD, WRITTEN_PER_WINDOW, enforcing } from "@/server/tiers";
import { Button, Notice, Panel, Problem, Wordmark } from "@/client/ui";
import { problemMessage } from "@/lib/auth-errors";
import { AccountControlView } from "@/client/account-control";
import { accountControlState } from "@/lib/account-control";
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
  const [status, history, parties] = user ? await Promise.all([
    accountStatus(user.id),
    database().from("game_results")
      .select("id,title,played_at,setting_name,my_role,culprit,caught,players")
      .eq("profile_id", user.id).order("played_at", { ascending: false }).limit(100),
    hostedParties(user.id),
  ]) : [null, null, null];
  return <main className="page">
    <header className="page-head">
      <Link href="/" aria-label="Home"><Wordmark /></Link>
      <AccountControlView state={accountControlState(accountsEnabled(), user)} />
    </header>
    <Link className="back" href={room ? "/g/" + room : "/"}>{room ? "← Back to game" : "← Home"}</Link>
    <h1 className="font-display">{user ? "Your profile" : "Save your games"}</h1>
    <Problem>{problemMessage(q.problem)}</Problem>
    {q.bought && <Notice>Pass added. Every case is unlocked.</Notice>}
    {q.saved && <Notice>Your game is linked. It will appear here after the reveal.</Notice>}
    {!accountsEnabled() ? <p className="m-0 text-muted">Sign-in is unavailable. You can still play as a guest.</p> :
    <form action={accountAction} className="flex flex-col gap-5">
      <input type="hidden" name="room" value={room} />
      {user ? <>
        <p className="m-0 break-words text-muted">Signed in as <strong className="font-semibold text-text">{user.email}</strong></p>
        {status && <Panel label="Your plan">
          <h2 className="m-0 font-display text-2xl">{status.role === "admin" ? "Admin" : status.passActive ? "Pass" : "Free"}</h2>
          {status.role === "admin" ? <><p className="m-0">Every case is free for you and your guests.</p><Link href="/admin" className="underline underline-offset-4">Host controls</Link></> :
            status.passActive ? <p className="m-0">{status.passEnds ? "Every case until " + status.passEnds.slice(0, 10) + "." : "Every case, no end date."}</p> :
            <p className="m-0">{enforcing() ? (status.freeUsed ? "You’ve used your free case." : "Your free case is waiting.") : "Every case is open right now."}</p>}
          {(status.passActive || status.role === "admin") && <p className="m-0">{status.role === "admin" ? "Written stories: no weekly limit." :
            status.writtenLeft > 0 ? `Written story this week: ${status.writtenLeft} of ${WRITTEN_PER_WINDOW} left.` :
            "Written story used. Back " + (status.writtenAgainAt?.slice(0, 10) ?? "soon") + "."}</p>}
          {enforcing() && !status.passActive && status.role !== "admin" &&
            <Link href="/account/checkout" className="underline underline-offset-4">Unlock every case for ${PASS_PRICE_USD} a week</Link>}
          <small className="text-muted">Guests always play free.</small>
        </Panel>}
        {hasSeat && !q.saved && <Button type="submit" kind="primary" name="intent" value="save">Save this game</Button>}
        {room && !hasSeat && <Link href={"/g/" + room} className="underline underline-offset-4">Continue to join →</Link>}
        {!!parties?.data?.length && <section className="flex flex-col gap-2">
          <h2 className="m-0 font-display text-2xl">Parties you’re hosting</h2>
          {parties.data.map(p => <Link key={p.code} href={"/e/" + p.code}
            className="flex flex-col rounded-md border border-line bg-desk px-4 py-3 hover:border-line-strong">
            <small className="text-muted">{p.starts_at.slice(0, 10)}</small>
            <span className="font-display text-xl">{p.title}</span>
          </Link>)}
        </section>}
        <section className="flex flex-col gap-2">
          <h2 className="m-0 font-display text-2xl">Past games</h2>
          {history?.error ? <p className="m-0 text-muted">History unavailable.</p> : !history?.data.length && <p className="m-0 text-muted">No completed games yet.</p>}
          {history?.data?.map(g => <article key={g.id} className="flex flex-col gap-1 rounded-md border border-line bg-desk px-4 py-3">
            <small className="text-muted">{g.played_at.slice(0, 10)} · {g.setting_name}</small>
            <h3 className="m-0 font-display text-xl">{g.title}</h3>
            <p className="m-0">You played the {g.my_role}. {g.culprit} {g.caught ? "was caught" : "got away"}.</p>
            <small className="text-muted">{g.players.join(", ")}</small>
          </article>)}
        </section>
        <Button type="submit" name="intent" value="signout">Sign out</Button>
        <details className="rounded-md border border-line bg-desk">
          <summary className="flex min-h-[48px] cursor-pointer items-center px-4 text-sm font-medium text-muted">Delete account</summary>
          <div className="flex flex-col gap-3 border-t border-line px-4 py-3.5">
            <p className="m-0">This permanently deletes your account and saved games.</p>
            <label className="flex items-center gap-3 py-1"><input type="checkbox" name="confirm" value="yes" className="h-5 w-5 accent-[#a88a52]" /> I understand</label>
            <Button type="submit" kind="danger" name="intent" value="delete">Delete account and history</Button>
          </div>
        </details>
      </> : q.verify ? <>
        <label htmlFor="otp" className="flex flex-col gap-1.5">
          <span className="field-label">Enter the six digits in your email.</span>
          <input id="otp" name="otp" className="field text-center font-mono text-2xl tracking-[.3em]" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
        </label>
        <Button type="submit" kind="primary" name="intent" value="verify">Sign in</Button>
        <Link href={"/account?room=" + room} className="text-center text-muted underline underline-offset-4">Use another email</Link>
      </> : <>
        <p className="m-0 text-muted">Keep your results and the group’s first names. Photos and clues stay out of your history.</p>
        <label htmlFor="email" className="flex flex-col gap-1.5">
          <span className="field-label">Email address</span>
          <input id="email" type="email" className="field" autoComplete="email" name="email" placeholder="you@example.com" required />
        </label>
        <Button type="submit" kind="primary" name="intent" value="email">Send a six-digit code</Button>
        <div className="divider" aria-hidden="true">or</div>
        <Button type="submit" formNoValidate name="intent" value="google">Continue with Google</Button>
      </>}
    </form>}
  </main>;
}
