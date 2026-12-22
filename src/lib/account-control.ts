/** What the small top-right account control shows on pre-game pages. */
export type AccountControlState =
  | { kind: "hidden" }
  | { kind: "signed-out" }
  | { kind: "signed-in"; initial: string };

export function accountControlState(enabled: boolean, user: { email?: string | null } | null | undefined): AccountControlState {
  if (!enabled) return { kind: "hidden" };
  if (!user) return { kind: "signed-out" };
  const first = (user.email ?? "").trim().charAt(0).toUpperCase();
  return { kind: "signed-in", initial: /\p{L}|\p{N}/u.test(first) ? first : "P" };
}
