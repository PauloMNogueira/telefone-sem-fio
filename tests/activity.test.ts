import { describe, expect, it } from 'vitest';
import { addGrade, cleanActivity, streak } from '../src/activity';

describe('cleanActivity', () => {
  it('keeps only valid entries', () => {
    const input = { 'bad-key': 3, '2026-12-26': -1, '2026-12-25': 1.5, '2026-12-24': 2, '2026-12-23': 0 };
    expect(cleanActivity(input)).toEqual({ '2026-12-24': 2 });
  });

  it('gives {} for non-objects', () => {
    for (const v of [null, [], 'x', 5, undefined]) expect(cleanActivity(v)).toEqual({});
  });

  it('does not mutate its input', () => {
    const input = { 'bad-key': 3, '2026-12-24': 2 };
    cleanActivity(input);
    expect(input).toEqual({ 'bad-key': 3, '2026-12-24': 2 });
  });
});

describe('addGrade', () => {
  it('counts up without mutating', () => {
    const a = {};
    const b = addGrade(a, '2026-12-26');
    expect(b).toEqual({ '2026-12-26': 1 });
    expect(addGrade(b, '2026-12-26')).toEqual({ '2026-12-26': 2 });
    expect(a).toEqual({});
    expect(b).toEqual({ '2026-12-26': 1 });
  });
});

describe('streak', () => {
  const three = { '2026-12-24': 1, '2026-12-25': 4, '2026-12-26': 2 };
  it('counts the run ending today or yesterday', () => {
    expect(streak(three, '2026-12-26')).toBe(3);
    expect(streak(three, '2026-12-27')).toBe(3);
    expect(streak(three, '2026-12-28')).toBe(0);
  });
  it('handles empty, today only, yesterday only', () => {
    expect(streak({}, '2026-12-27')).toBe(0);
    expect(streak({ '2026-12-27': 1 }, '2026-12-27')).toBe(1);
    expect(streak({ '2026-12-26': 1 }, '2026-12-27')).toBe(1);
  });
  it('is broken by a gap', () => {
    expect(streak({ '2026-12-24': 1, '2026-12-25': 1, '2026-12-27': 1 }, '2026-12-27')).toBe(1);
  });
  it('is broken by a stored 0', () => {
    expect(streak({ '2026-12-25': 1, '2026-12-26': 0, '2026-12-27': 1 }, '2026-12-27')).toBe(1);
  });
});
