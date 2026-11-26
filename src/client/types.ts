import type { View } from "@/server/view";

export type GuestView = Extract<View, { auth: "guest" }>;

export type GuestScreenProps = {
  v: GuestView;
  act: (path: string, body?: unknown) => Promise<boolean>;
  busy: boolean;
  actionError: string | null;
};
