import type { Card } from './parser';
import { addDays, daysBetween, formatInterval, type States } from './scheduler';

export interface CardRow {
  id: string;
  line: number;
  front: string;
  back: string;
  next: string;
  interval: string;
}

/** One row per card, in deck order, describing when it is next due. */
export function describeCards(cards: Card[], states: States, today: string): CardRow[] {
  return cards.map((card) => {
    const state = states[card.id];
    let next: string;
    if (!state) next = 'New';
    else if (state.due === today) next = 'Today';
    else if (state.due < today) {
      const n = daysBetween(state.due, today);
      next = `Today (${n} ${n === 1 ? 'day' : 'days'} late)`;
    } else if (state.due === addDays(today, 1)) next = 'Tomorrow';
    else next = `In ${daysBetween(today, state.due)} days (${state.due})`;
    return {
      id: card.id,
      line: card.line,
      front: card.front,
      back: card.back,
      next,
      interval: state ? formatInterval(state.interval) : '—',
    };
  });
}

/** Lowercase, with accents removed, for filtering. */
export function foldText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** True if the query is blank, or if the folded front or back contains the folded, trimmed query. */
export function matchesFilter(row: Pick<CardRow, 'front' | 'back'>, query: string): boolean {
  const q = foldText(query.trim());
  if (q === '') return true;
  return foldText(row.front).includes(q) || foldText(row.back).includes(q);
}
