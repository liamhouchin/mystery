import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/server/accounts";
import { providerFor } from "@/server/payments";
import { PASS_PRODUCT } from "@/server/tiers";
import { Button, Wordmark } from "@/client/ui";
import { AccountSlot } from "../../account-slot";
import { testCheckout } from "./actions";

export const dynamic = "force-dynamic";

export default async function Checkout({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const provider = providerFor();
  const user = await currentUser();
  const back = <>
    <header className="page-head"><Link href="/" aria-label="Home"><Wordmark /></Link><AccountSlot /></header>
    <Link className="back" href="/account">← Your account</Link>
  </>;
  if (!provider) return <main className="page">{back}<p className="m-0 text-muted">Passes aren’t on sale yet.</p></main>;
  if (!user) return <main className="page">{back}<p className="m-0 text-muted">Sign in first, then unlock every case.</p>
    <Link href="/account" className="underline underline-offset-4">Sign in</Link></main>;
  const q = await searchParams;
  // Entry point: ask the provider where to send this buyer.
  if (!q.c) redirect(await provider.createCheckout({ id: user.id, email: user.email }, PASS_PRODUCT));
  if (provider.name !== "test") redirect("/account");
  return <main className="page">
    {back}
    <p role="note" className="m-0 rounded-[4px] border border-dashed border-line-strong p-3 font-semibold">TEST CHECKOUT · no money is taken</p>
    <h1 className="font-display">Unlock every case</h1>
    <p className="m-0">Seven days of every case and location, plus one written story. ${PASS_PRODUCT.priceUsd} when live.</p>
    <form action={testCheckout} className="grid">
      <input type="hidden" name="c" value={q.c} />
      <Button type="submit" kind="primary">Complete test purchase</Button>
    </form>
  </main>;
}
