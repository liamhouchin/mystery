import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/server/accounts";
import { providerFor } from "@/server/payments";
import { PASS_PRODUCT } from "@/server/tiers";
import { testCheckout } from "./actions";

export const dynamic = "force-dynamic";

export default async function Checkout({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const provider = providerFor();
  const user = await currentUser();
  const back = <Link href="/account">← Your account</Link>;
  if (!provider) return <main className="mx-auto grid max-w-md gap-5 p-6">{back}<p>Passes aren’t on sale yet.</p></main>;
  if (!user) return <main className="mx-auto grid max-w-md gap-5 p-6">{back}<p>Sign in first, then unlock every case.</p>
    <Link href="/account" className="underline">Sign in</Link></main>;
  const q = await searchParams;
  // Entry point: ask the provider where to send this buyer.
  if (!q.c) redirect(await provider.createCheckout({ id: user.id, email: user.email }, PASS_PRODUCT));
  if (provider.name !== "test") redirect("/account");
  return <main className="mx-auto grid max-w-md gap-5 p-6">
    {back}
    <p role="note" className="rounded-xl border border-dashed p-3 font-bold">TEST CHECKOUT · no money is taken</p>
    <h1 className="font-display text-3xl">Unlock every case</h1>
    <p>Seven days of every case and location, plus one written story. ${PASS_PRODUCT.priceUsd} when live.</p>
    <form action={testCheckout} className="grid [&_button]:min-h-11 [&_button]:rounded-xl [&_button]:border [&_button]:px-4">
      <input type="hidden" name="c" value={q.c} />
      <button>Complete test purchase</button>
    </form>
  </main>;
}
