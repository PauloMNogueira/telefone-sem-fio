import { describe, expect, it } from 'vitest';
import { parseDeck } from '../src/parser';
import { orphanedIds, withoutOrphans } from '../src/orphans';
import type { States } from '../src/scheduler';

const cards = parseDeck('A :: B\nC :: D').cards;
const st = (due: string) => ({ repetitions: 1, easiness: 2.5, interval: 1, due });

describe('orphans', () => {
  it('handles no states', () => {
    const s: States = {};
    expect(orphanedIds(cards, s)).toEqual([]);
    expect(withoutOrphans(cards, s)).toBe(s);
  });

  it('finds and drops foreign ids', () => {
    const s: States = {
      x1: st('2030-01-01'),
      [cards[0].id]: st('2030-01-02'),
      [cards[1].id]: st('2030-01-03'),
      x2: st('2030-01-04'),
    };
    expect(orphanedIds(cards, s)).toEqual(['x1', 'x2']);
    expect(withoutOrphans(cards, s)).toEqual({
      [cards[0].id]: s[cards[0].id],
      [cards[1].id]: s[cards[1].id],
    });
  });

  it('returns the same object when all belong to the deck', () => {
    const s: States = { [cards[0].id]: st('2030-01-02') };
    expect(withoutOrphans(cards, s)).toBe(s);
  });

  it('does not mutate', () => {
    const s: States = { x1: st('2030-01-01'), [cards[0].id]: st('2030-01-02') };
    const before = JSON.stringify(s);
    orphanedIds(cards, s);
    withoutOrphans(cards, s);
    expect(JSON.stringify(s)).toBe(before);
  });
});
