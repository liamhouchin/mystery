import { currentUser, database } from "@/server/accounts";
import { listAdmins } from "@/server/entitlements";
import { enforcing } from "@/server/tiers";
import { requireAdmin } from "@/server/admin";
import { pause } from "./actions";
import People from "./people";
import Search from "./search";

export const dynamic = "force-dynamic";

export default async function Admin() {
  await requireAdmin();
  const db = database();
  const [{ data: t }, { data: settings }, people, user] = await Promise.all([
    db.rpc("daily_totals"), db.from("host_settings").select("paused").single(), listAdmins(), currentUser(),
  ]);
  const input = Number(process.env.PRICE_INPUT_PER_MTOK);
  const output = Number(process.env.PRICE_OUTPUT_PER_MTOK);
  const cost = t && input > 0 && output > 0
    ? "$" + (((t.input + t.writes * 1.25 + t.reads * 0.1) * input + t.output * output) / 1e6).toFixed(2)
    : "Pricing unavailable";
  return <main className="mx-auto grid max-w-md gap-5 p-6 [&_button]:rounded-xl [&_button]:border [&_button]:p-3">
    <h1 className="font-display text-3xl">Host controls</h1>
    <section>
      <h2>Today’s starts · UTC</h2>
      {t ? <p>{t.games} games · {t.written} written · {cost} estimated</p> : <p>Totals unavailable</p>}
      <p>Tiers {enforcing() ? "on" : "off"} · payments {process.env.PAYMENTS_MODE ?? "off"}</p>
    </section>
    {settings && <form action={pause}>
      <button name="paused" value={settings.paused ? "no" : "yes"}>
        {settings.paused ? "Resume written stories" : "Pause written stories"}
      </button>
    </form>}
    {people ? <People admins={people.admins.map(a => a.email)} pending={people.pending} me={user?.email?.toLowerCase() ?? ""} />
      : <p>Admin list unavailable.</p>}
    <Search />
  </main>;
}
