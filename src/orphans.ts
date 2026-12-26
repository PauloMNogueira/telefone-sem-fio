import type { Card } from './parser';
import type { States } from './scheduler';

/** Ids that have a state but are not the id of any card in `cards`, in `Object.keys(states)` order. Pure. */
export function orphanedIds(cards: Card[], states: States): string[] {
  const ids = new Set(cards.map((c) => c.id));
  return Object.keys(states).filter((id) => !ids.has(id));
}

/** A copy of `states` without the orphaned ids. Returns the same object when there are none. Pure. */
export function withoutOrphans(cards: Card[], states: States): States {
  const orphans = orphanedIds(cards, states);
  if (orphans.length === 0) return states;
  const gone = new Set(orphans);
  const kept: States = {};
  for (const id of Object.keys(states)) if (!gone.has(id)) kept[id] = states[id];
  return kept;
}
