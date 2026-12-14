// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { loadNewPerDay, loadNewSeen, saveNewPerDay, saveNewSeen } from '../src/storage';

beforeEach(() => localStorage.clear());

describe('fc.daily', () => {
  it('is 0 when missing or corrupt', () => {
    expect(loadNewSeen('2026-06-01')).toBe(0);
    const bad = [
      'nope',
      'null',
      '[]',
      JSON.stringify({ day: '2026-06-01', newSeen: -1 }),
      JSON.stringify({ day: '2026-06-01', newSeen: 1.5 }),
      JSON.stringify({ day: '2026-06-01' }),
    ];
    for (const raw of bad) {
      localStorage.setItem('fc.daily', raw);
      expect(loadNewSeen('2026-06-01')).toBe(0);
    }
  });
  it('round-trips for the same day and resets on another day', () => {
    saveNewSeen('2026-06-01', 4);
    expect(loadNewSeen('2026-06-01')).toBe(4);
    expect(loadNewSeen('2026-06-02')).toBe(0);
  });
});

describe('fc.settings', () => {
  it('defaults to 20 when missing or invalid', () => {
    expect(loadNewPerDay()).toBe(20);
    const bad = ['nope', '{}', '[]', JSON.stringify({ newPerDay: -2 }), JSON.stringify({ newPerDay: '5' })];
    for (const raw of bad) {
      localStorage.setItem('fc.settings', raw);
      expect(loadNewPerDay()).toBe(20);
    }
  });
  it('round-trips valid data', () => {
    saveNewPerDay(0);
    expect(loadNewPerDay()).toBe(0);
    saveNewPerDay(7);
    expect(loadNewPerDay()).toBe(7);
  });
});
