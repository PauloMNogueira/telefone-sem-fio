import { describe, expect, it } from 'vitest';
import { selectToday } from '../src/today';
import type { Card } from '../src/parser';
import type { States } from '../src/scheduler';

const card = (id: string): Card => ({ id, front: id, back: id }) as Card;
const cards = ['a', 'b', 'c', 'd', 'e'].map(card);
const due = { repetitions: 1, easiness: 2.5, interval: 1, due: '2026-01-01' };
const later = { ...due, due: '2999-01-01' };
const today = '2026-06-01';
const ids = (list: Card[]) => list.map((c) => c.id);

describe('selectToday', () => {
  it('lists review cards in deck order and excludes not-due ones', () => {
    const states: States = { e: due, b: later, a: due };
    const r = selectToday(cards, states, today, 20, 0);
    expect(ids(r.review)).toEqual(['a', 'e']);
    expect(ids(r.fresh)).toEqual(['c', 'd']);
    expect(r.newWaiting).toBe(0);
  });

  it('limits fresh cards by newPerDay - newSeenToday', () => {
    const r = selectToday(cards, {}, today, 3, 1);
    expect(ids(r.fresh)).toEqual(['a', 'b']);
    expect(r.newWaiting).toBe(3);
  });

  it('gives no fresh cards when seen >= limit, or limit is 0', () => {
    expect(selectToday(cards, {}, today, 3, 3).fresh).toEqual([]);
    expect(selectToday(cards, {}, today, 3, 9).newWaiting).toBe(5);
    const zero = selectToday(cards, {}, today, 0, 0);
    expect(zero.fresh).toEqual([]);
    expect(zero.newWaiting).toBe(5);
  });

  it('tolerates bad numbers', () => {
    expect(selectToday(cards, {}, today, NaN, 0).fresh).toEqual([]);
    expect(selectToday(cards, {}, today, -5, 0).fresh).toEqual([]);
    expect(selectToday(cards, {}, today, 2.7, 0).fresh).toHaveLength(2);
    expect(selectToday(cards, {}, today, Infinity, 0).fresh).toEqual([]);
    expect(selectToday(cards, {}, today, 3, NaN).fresh).toHaveLength(3);
  });
});
