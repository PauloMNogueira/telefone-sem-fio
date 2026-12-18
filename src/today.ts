import type { Card } from './parser';
import { addDays, daysBetween, isDue, type States } from './scheduler';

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

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

/** Earliest future due day among deck cards that have a saved state. Pure. */
export function nextReview(
  cards: Card[],
  states: States,
  today: string,
): { day: string; count: number } | null {
  let day: string | null = null;
  let n = 0;
  for (const card of cards) {
    const state = states[card.id];
    if (state === undefined || state.due <= today) continue;
    if (day === null || state.due < day) {
      day = state.due;
      n = 1;
    } else if (state.due === day) {
      n++;
    }
  }
  return day === null ? null : { day, count: n };
}

export function formatNextReview(next: { day: string; count: number }, today: string): string {
  const cardsText = plural(next.count, 'card');
  if (next.day === addDays(today, 1)) return `Next review: tomorrow, ${cardsText}.`;
  return `Next review: in ${daysBetween(today, next.day)} days (${next.day}), ${cardsText}.`;
}
