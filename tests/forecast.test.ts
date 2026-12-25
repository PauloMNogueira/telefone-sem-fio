import { describe, expect, it } from 'vitest';
import { forecastDue, forecastLabel } from '../src/forecast';
import { addDays, type CardState, type States } from '../src/scheduler';
import type { Card } from '../src/parser';

const today = '2026-03-10';
const card = (id: string): Card => ({ id, front: id, back: id, line: 1 }) as Card;
const st = (due: string): CardState => ({ repetitions: 1, easiness: 2.5, interval: 1, due });

describe('forecastDue', () => {
  it('is empty without states', () => {
    const f = forecastDue([card('a')], {}, today);
    expect(f.days.map((d) => d.count)).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(f.later).toBe(0);
    expect(f.days.map((d) => d.day)).toEqual([0, 1, 2, 3, 4, 5, 6].map((i) => addDays(today, i)));
  });

  it('counts overdue and today together', () => {
    const f = forecastDue([card('a'), card('b')], { a: st(addDays(today, -3)), b: st(today) }, today);
    expect(f.days[0].count).toBe(2);
  });

  it('buckets tomorrow, day 6 and later', () => {
    const states: States = { a: st(addDays(today, 1)), b: st(addDays(today, 6)), c: st(addDays(today, 7)) };
    const f = forecastDue([card('a'), card('b'), card('c')], states, today);
    expect(f.days[1].count).toBe(1);
    expect(f.days[6].count).toBe(1);
    expect(f.later).toBe(1);
  });

  it('skips new cards and orphaned states', () => {
    const f = forecastDue([card('a')], { zzz: st(today) }, today);
    expect(f.days.reduce((n, d) => n + d.count, 0) + f.later).toBe(0);
  });

  it('honours length', () => {
    const f = forecastDue([card('a')], { a: st(addDays(today, 3)) }, today, 3);
    expect(f.days).toHaveLength(3);
    expect(f.later).toBe(1);
  });

  it('labels days', () => {
    expect(forecastLabel(0)).toBe('Today');
    expect(forecastLabel(1)).toBe('Tomorrow');
    expect(forecastLabel(4)).toBe('In 4 days');
  });

  it('does not mutate states', () => {
    const states: States = { a: st(today) };
    const snap = JSON.stringify(states);
    forecastDue([card('a')], states, today);
    expect(JSON.stringify(states)).toBe(snap);
  });
});
