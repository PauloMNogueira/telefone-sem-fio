import { describe, expect, it } from 'vitest';
import { formatNextReview, nextReview, selectToday } from '../src/today';
import type { Card } from '../src/parser';
import { addDays, type States } from '../src/scheduler';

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

describe('nextReview', () => {
  const at = (n: number) => ({ ...due, due: addDays(today, n) });
  it('returns null when nothing is scheduled ahead', () => {
    expect(nextReview([], {}, today)).toBeNull();
    expect(nextReview(cards, {}, today)).toBeNull();
    expect(nextReview(cards, { a: at(0), b: at(-3) }, today)).toBeNull();
  });
  it('returns the earliest future day and its count', () => {
    const states: States = { a: at(1), b: at(1), c: at(4), d: at(0) };
    expect(nextReview(cards, states, today)).toEqual({ day: addDays(today, 1), count: 2 });
  });
  it('ignores states for cards not in the deck', () => {
    const states: States = { gone: at(1), a: at(4) };
    expect(nextReview(cards, states, today)).toEqual({ day: addDays(today, 4), count: 1 });
  });
});

describe('formatNextReview', () => {
  it('formats tomorrow and later days', () => {
    expect(formatNextReview({ day: addDays(today, 1), count: 2 }, today)).toBe('Next review: tomorrow, 2 cards.');
    expect(formatNextReview({ day: addDays(today, 1), count: 1 }, today)).toBe('Next review: tomorrow, 1 card.');
    expect(formatNextReview({ day: addDays(today, 4), count: 3 }, today)).toBe(
      `Next review: in 4 days (${addDays(today, 4)}), 3 cards.`,
    );
  });
});
