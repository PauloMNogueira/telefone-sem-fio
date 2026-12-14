import type { Card } from './parser';
import { isDue, type States } from './scheduler';

function count(n: number): number {
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/** Splits the deck into review cards (due) and new cards allowed today. Pure. */
export function selectToday(
  cards: Card[],
  states: States,
  today: string,
  newPerDay: number,
  newSeenToday: number,
): { review: Card[]; fresh: Card[]; newWaiting: number } {
  const allowed = Math.max(0, count(newPerDay) - count(newSeenToday));
  const review: Card[] = [];
  const fresh: Card[] = [];
  let newWaiting = 0;
  for (const card of cards) {
    const state = states[card.id];
    if (state === undefined) {
      if (fresh.length < allowed) fresh.push(card);
      else newWaiting++;
    } else if (isDue(state, today)) {
      review.push(card);
    }
  }
  return { review, fresh, newWaiting };
}
