import type { Card } from './parser';
import { addDays, type States } from './scheduler';

export interface Forecast {
  /** Index 0 is today (overdue cards included), index i is today + i days. */
  days: { day: string; count: number }[];
  /** Cards due after the last day in `days`. */
  later: number;
}

/** Counts deck cards that have a state, by due day. New cards are not counted. Pure. */
export function forecastDue(cards: Card[], states: States, today: string, length = 7): Forecast {
  const days = Array.from({ length }, (_, i) => ({ day: addDays(today, i), count: 0 }));
  const index = new Map(days.map((d, i) => [d.day, i]));
  let later = 0;
  for (const card of cards) {
    const state = states[card.id];
    if (!state) continue;
    if (state.due <= today) days[0].count++;
    else {
      const i = index.get(state.due);
      if (i === undefined) later++;
      else days[i].count++;
    }
  }
  return { days, later };
}

/** "Today", "Tomorrow", or "In N days" for day index i (i >= 2). */
export function forecastLabel(index: number): string {
  if (index === 0) return 'Today';
  if (index === 1) return 'Tomorrow';
  return `In ${index} days`;
}
