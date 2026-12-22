import { invitation } from "@/server/invitation";
import { accountsEnabled } from "@/server/accounts";
import { AccountSlot } from "../../account-slot";
import { EventPage } from "./event";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }) {
  return invitation("event", (await params).code);
}

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  return <EventPage code={(await params).code.toUpperCase()} accounts={accountsEnabled()} account={<AccountSlot />} />;
}
