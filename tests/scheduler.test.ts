import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, formatInterval, isDue, newState, previewIntervals, review, todayString, type Grade } from '../src/scheduler';

const TODAY = '2026-03-10';

describe('review', () => {
  it('gives intervals 1, 6, 15 for three "good" grades', () => {
    let state = newState(TODAY);
    const intervals: number[] = [];
    for (let i = 0; i < 3; i++) {
      state = review(state, 'good', TODAY);
      intervals.push(state.interval);
      expect(state.easiness).toBeCloseTo(2.5);
    }
    expect(intervals).toEqual([1, 6, 15]);
    expect(state.repetitions).toBe(3);
    expect(state.due).toBe('2026-03-25');
  });

  it('resets repetitions and interval on "again"', () => {
    const learned = { repetitions: 3, easiness: 2.5, interval: 15, due: TODAY };
    const state = review(learned, 'again', TODAY);
    expect(state).toMatchObject({ repetitions: 0, interval: 1, due: '2026-03-11' });
    expect(state.easiness).toBeCloseTo(1.96);
  });

  it.each<[Grade, number]>([
    ['again', 1.96],
    ['hard', 2.36],
    ['good', 2.5],
    ['easy', 2.6],
  ])('updates easiness for "%s"', (grade, easiness) => {
    expect(review(newState(TODAY), grade, TODAY).easiness).toBeCloseTo(easiness);
  });

  it('computes the interval with the easiness from before the update', () => {
    const state = { repetitions: 2, easiness: 2.5, interval: 10, due: TODAY };
    // 10 * 2.5 = 25, not 10 * 2.6 = 26
    expect(review(state, 'good', TODAY).interval).toBe(25);
    expect(review(state, 'easy', TODAY).interval).toBe(33);
  });

  it.each([
    [0, 2.5, 0, [1, 1, 4]],
    [1, 2.5, 1, [2, 6, 8]],
    [2, 2.5, 6, [7, 15, 20]],
    [2, 2.5, 10, [12, 25, 33]],
    [3, 1.3, 10, [12, 13, 17]],
  ])('gives grade-dependent intervals for R=%i EF=%f I=%i', (repetitions, easiness, interval, [h, g, e]) => {
    const state = { repetitions, easiness, interval, due: TODAY };
    expect(review(state, 'again', TODAY).interval).toBe(1);
    expect(review(state, 'hard', TODAY).interval).toBe(h);
    expect(review(state, 'good', TODAY).interval).toBe(g);
    expect(review(state, 'easy', TODAY).interval).toBe(e);
  });

  it('keeps hard <= good < easy and Hard growing mature cards over a grid', () => {
    for (const repetitions of [0, 1, 2, 5])
      for (const easiness of [1.3, 1.7, 2.5, 3.0])
        for (const interval of [1, 6, 10, 100]) {
          const state = { repetitions, easiness, interval, due: TODAY };
          const [a, h, g, e] = (['again', 'hard', 'good', 'easy'] as Grade[]).map(
            (gr) => review(state, gr, TODAY).interval,
          );
          for (const v of [a, h, g, e]) {
            expect(Number.isInteger(v)).toBe(true);
            expect(v).toBeGreaterThanOrEqual(1);
          }
          expect(h).toBeLessThanOrEqual(g);
          expect(g).toBeLessThan(e);
          if (repetitions >= 1 && g > interval) expect(h).toBeGreaterThan(interval);
        }
  });

  it('schedules an Easy on a new card 4 days out', () => {
    const next = review(newState(TODAY), 'easy', TODAY);
    expect(next.due).toBe(addDays(TODAY, 4));
    expect(next.due).toBe('2026-03-14');
  });

  it('never lets easiness drop below 1.3', () => {
    let state = newState(TODAY);
    for (let i = 0; i < 20; i++) state = review(state, 'again', TODAY);
    expect(state.easiness).toBe(1.3);
  });

  it('does not modify its input', () => {
    const state = newState(TODAY);
    review(state, 'easy', TODAY);
    expect(state).toEqual(newState(TODAY));
  });
});

describe('dates', () => {
  it('formats the local calendar day', () => {
    expect(todayString(new Date(2026, 0, 5, 0, 0))).toBe('2026-01-05');
    expect(todayString(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-12-20', 15)).toBe('2027-01-04');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
});

describe('isDue', () => {
  it('is true for a card with no state', () => {
    expect(isDue(undefined, TODAY)).toBe(true);
  });

  it('is true on or after the due day and false before it', () => {
    const state = newState(TODAY);
    expect(isDue(state, '2026-03-09')).toBe(false);
    expect(isDue(state, TODAY)).toBe(true);
    expect(isDue(state, '2026-03-11')).toBe(true);
  });
});

describe('previewIntervals', () => {
  it('gives 1, 1, 1, 4 days for a never-seen card', () => {
    expect(previewIntervals(undefined, TODAY)).toEqual({ again: 1, hard: 1, good: 1, easy: 4 });
  });

  it('matches review() for a mature card and does not mutate it', () => {
    const state = { repetitions: 2, easiness: 2.5, interval: 6, due: TODAY };
    const copy = { ...state };
    const p = previewIntervals(state, TODAY);
    expect(p.again).toBe(1);
    for (const g of ['hard', 'good', 'easy'] as Grade[]) expect(p[g]).toBe(review(state, g, TODAY).interval);
    expect(state).toEqual(copy);
  });
});

describe('formatInterval', () => {
  it('formats days, months and years', () => {
    const cases: [number, string][] = [
      [1, '1d'], [29, '29d'], [30, '1mo'], [45, '2mo'], [364, '12mo'], [365, '1y'], [548, '1.5y'], [3650, '10y'],
    ];
    for (const [days, text] of cases) expect(formatInterval(days)).toBe(text);
  });
});

describe('daysBetween', () => {
  it('counts calendar days', () => {
    expect(daysBetween('2026-03-10', '2026-03-10')).toBe(0);
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
    expect(daysBetween('2027-01-01', '2026-12-31')).toBe(-1);
    for (const n of [0, 1, 30, 365]) expect(daysBetween('2026-03-10', addDays('2026-03-10', n))).toBe(n);
  });
});
