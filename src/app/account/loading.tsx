import Link from "next/link";
import { Wordmark } from "@/client/ui";

export default function LoadingAccount() {
  return <main className="page">
    <header className="page-head"><Link href="/" aria-label="Home"><Wordmark /></Link></header>
    <p role="status" className="text-muted">Loading your account…</p>
  </main>;
}
