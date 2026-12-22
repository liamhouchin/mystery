import type { Metadata } from "next";
import { accountsEnabled } from "@/server/accounts";
import { AccountSlot } from "../../account-slot";
import { EventPage } from "./event";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  return <EventPage code={(await params).code.toUpperCase()} accounts={accountsEnabled()} account={<AccountSlot />} />;
}
