// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { loadActivity, saveActivity, loadNewPerDay, loadNewSeen, saveNewPerDay, saveNewSeen, loadShuffle, saveShuffle, loadTypeAnswer, saveTypeAnswer, loadSection, saveSection } from '../src/storage';

describe('fc.section', () => {
  it('is empty when missing, invalid or not a string', () => {
    expect(loadSection()).toBe('');
    localStorage.setItem('fc.section', 'nope');
    expect(loadSection()).toBe('');
    localStorage.setItem('fc.section', '5');
    expect(loadSection()).toBe('');
  });
  it('round-trips', () => {
    saveSection('Verbs');
    expect(loadSection()).toBe('Verbs');
  });
});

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

describe('fc.activity', () => {
  it('round-trips', () => {
    saveActivity({ '2026-12-26': 12 });
    expect(loadActivity()).toEqual({ '2026-12-26': 12 });
    expect(JSON.parse(localStorage.getItem('fc.activity')!)).toEqual({ '2026-12-26': 12 });
  });
  it('gives an empty object for corrupt data', () => {
    expect(loadActivity()).toEqual({});
    for (const bad of ['nope', '[1]', '5', 'null']) {
      localStorage.setItem('fc.activity', bad);
      expect(loadActivity()).toEqual({});
    }
  });
  it('skips invalid entries', () => {
    const raw = { 'bad-key': 3, '2026-12-26': -1, '2026-12-25': 1.5, '2026-12-24': 2, '2026-12-23': 0 };
    localStorage.setItem('fc.activity', JSON.stringify(raw));
    expect(loadActivity()).toEqual({ '2026-12-24': 2 });
  });
});

describe('fc.typeAnswer', () => {
  it('is false when missing, invalid, or not exactly true', () => {
    expect(loadTypeAnswer()).toBe(false);
    for (const raw of ['nope', '"true"', '1']) {
      localStorage.setItem('fc.typeAnswer', raw);
      expect(loadTypeAnswer()).toBe(false);
    }
  });
  it('round-trips', () => {
    saveTypeAnswer(true);
    expect(loadTypeAnswer()).toBe(true);
    saveTypeAnswer(false);
    expect(loadTypeAnswer()).toBe(false);
  });
});

describe('fc.shuffle', () => {
  it('is false when missing, invalid, or not exactly true', () => {
    expect(loadShuffle()).toBe(false);
    for (const raw of ['nope', '"true"', '1']) {
      localStorage.setItem('fc.shuffle', raw);
      expect(loadShuffle()).toBe(false);
    }
  });
  it('round-trips', () => {
    saveShuffle(true);
    expect(loadShuffle()).toBe(true);
    saveShuffle(false);
    expect(loadShuffle()).toBe(false);
  });
});
