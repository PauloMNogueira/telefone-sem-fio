import { describe, expect, it } from 'vitest';
import { describeCards, foldText, matchesFilter } from '../src/overview';
import type { Card } from '../src/parser';
import type { States } from '../src/scheduler';

const today = '2026-03-10';
const card = (id: string, line = 1): Card => ({ id, front: `f${id}`, back: `b${id}`, line });
const st = (due: string, interval = 1) => ({ repetitions: 1, easiness: 2.5, interval, due });
const one = (due?: string, interval = 1) =>
  describeCards([card('a')], due ? { a: st(due, interval) } : {}, today)[0];

describe('describeCards', () => {
  it('new card', () => {
    expect(one()).toMatchObject({ next: 'New', interval: '—' });
  });
  it('due today', () => {
    expect(one(today).next).toBe('Today');
  });
  it('late', () => {
    expect(one('2026-03-09').next).toBe('Today (1 day late)');
    expect(one('2026-03-07').next).toBe('Today (3 days late)');
  });
  it('tomorrow', () => {
    expect(one('2026-03-11').next).toBe('Tomorrow');
  });
  it('future', () => {
    expect(one('2026-03-25', 15)).toMatchObject({ next: 'In 15 days (2026-03-25)', interval: '15d' });
    expect(one('2026-03-25', 60).interval).toBe('2mo');
  });
  it('order, fields, orphans', () => {
    const rows = describeCards([card('b', 5), card('a', 2)], { z: st(today), a: st(today) }, today);
    expect(rows.map((r) => r.id)).toEqual(['b', 'a']);
    expect(rows[0]).toMatchObject({ line: 5, front: 'fb', back: 'bb', next: 'New' });
  });
  it('does not mutate inputs', () => {
    const cards = [card('a'), card('b', 2)];
    const states: States = { a: st('2026-03-01', 3) };
    const c = structuredClone(cards);
    const s = structuredClone(states);
    describeCards(cards, states, today);
    expect(cards).toEqual(c);
    expect(states).toEqual(s);
  });
});

describe('foldText and matchesFilter', () => {
  it('folds case and accents', () => {
    expect(foldText('Brasília')).toBe('brasilia');
    expect(foldText('ÉCOLE')).toBe('ecole');
  });
  it('blank query matches everything', () => {
    expect(matchesFilter({ front: 'a', back: 'b' }, '')).toBe(true);
    expect(matchesFilter({ front: 'a', back: 'b' }, '   ')).toBe(true);
  });
  it('matches folded front or back', () => {
    const r = { front: 'Brazil', back: 'Brasília' };
    expect(matchesFilter(r, 'BRASIL')).toBe(true);
    expect(matchesFilter(r, 'zil')).toBe(true);
    expect(matchesFilter(r, 'lima')).toBe(false);
  });
  it('trims the query', () => {
    expect(matchesFilter({ front: 'France', back: 'Paris' }, ' paris ')).toBe(true);
  });
  it('treats regex characters literally', () => {
    expect(matchesFilter({ front: 'abc', back: 'x' }, 'a.c')).toBe(false);
    expect(matchesFilter({ front: 'a.c', back: 'x' }, 'a.c')).toBe(true);
  });
});
