/**
 * A generated reference can include an invented surname. Prefer the complete
 * lobby name and strip trailing words only until a registered name matches.
 * "Alex J Vane" belongs to "Alex J" even if "Alex" joined first.
 */
export function guestNameMatcher(guests: readonly string[]) {
  const names = new Map(guests.map(name => [name.toLowerCase(), name]));
  return (reference: string): string | undefined => {
    let candidate = reference.trim().toLowerCase();
    while (candidate) {
      const match = names.get(candidate);
      if (match) return match;
      const suffix = candidate.search(/\s+\S+$/);
      if (suffix < 0) break;
      candidate = candidate.slice(0, suffix);
    }
    return undefined;
  };
}
