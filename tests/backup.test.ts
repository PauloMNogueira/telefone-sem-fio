import { describe, expect, it } from 'vitest';
import { createBackup, parseBackup } from '../src/backup';

const state = { repetitions: 1, easiness: 2.5, interval: 1, due: '2026-01-02' };
const make = (o: object) =>
  JSON.stringify({ format: 'telefone-sem-fio-backup', version: 1, deckText: 'a :: b', ...o });

describe('backup', () => {
  it('round trips', () => {
    const r = parseBackup(createBackup('a :: b\n', { x: state }, '2026-01-01', { '2026-12-20': 4 }));
    expect(r).toEqual({ ok: true, deckText: 'a :: b\n', states: { x: state }, skipped: 0, activity: { '2026-12-20': 4 } });
  });

  it('round trips activity', () => {
    const r = parseBackup(createBackup('t', {}, '2026-01-01', { '2026-12-20': 4 }));
    expect(r).toMatchObject({ ok: true, activity: { '2026-12-20': 4 } });
  });

  it('gives null activity when the field is absent', () => {
    expect(parseBackup(make({}))).toMatchObject({ ok: true, activity: null });
  });

  it('gives empty activity for a non-object field', () => {
    for (const activity of [[1], 'x', null]) {
      expect(parseBackup(make({ activity }))).toMatchObject({ ok: true, activity: {} });
    }
  });

  it('drops bad activity entries without counting them as skipped', () => {
    const r = parseBackup(make({ states: {}, activity: { x: 1, '2026-12-20': 2 } }));
    expect(r).toMatchObject({ ok: true, skipped: 0, activity: { '2026-12-20': 2 } });
  });

  it('keeps version 1', () => {
    expect(createBackup('', {}, '2026-01-01', {})).toContain('"version": 1');
  });

  it('is pretty printed', () => {
    expect(createBackup('', {}, '2026-01-01')).toContain('\n  "format"');
  });

  it('fails on bad input without throwing', () => {
    const bad = ['', 'null', '[]', '{', '"x"', '{}', make({ format: 'x' }), make({ version: 2 }), make({ deckText: 1 })];
    for (const input of bad) {
      const r = parseBackup(input);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error.length).toBeGreaterThan(0);
    }
  });

  it('treats missing or bad states as empty', () => {
    expect(parseBackup(make({}))).toMatchObject({ ok: true, states: {}, skipped: 0 });
    expect(parseBackup(make({ states: [1] }))).toMatchObject({ ok: true, states: {} });
  });

  it('skips and counts invalid entries', () => {
    const r = parseBackup(make({ states: { ok: state, bad: { due: 'x' }, n: null } }));
    expect(r).toMatchObject({ ok: true, states: { ok: state }, skipped: 2 });
  });
});
