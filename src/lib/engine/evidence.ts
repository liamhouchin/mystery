/**
 * How many pieces of public evidence the detective reads out in a room.
 *
 * Clue holders are every guest except the detective and the murderer. Each
 * holds one clue per room. Public evidence tops each room up so at least four
 * pieces of evidence are in play, and every room after the first has at least
 * one piece. See spec 4.3.
 *
 *   4 guests: 2 per room
 *   5 guests: 1 per room
 *   6-8 guests: none in the first room, then 1 per room
 */
export function publicEvidenceCount(guestCount: number, roomIndex: number): number {
  const holders = guestCount - 2;
  return roomIndex === 0 ? Math.max(0, 4 - holders) : Math.max(1, 4 - holders);
}
