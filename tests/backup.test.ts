import { describe, expect, it } from 'vitest';
import { createBackup, parseBackup } from '../src/backup';

const state = { repetitions: 1, easiness: 2.5, interval: 1, due: '2026-01-02' };
const make = (o: object) =>
  JSON.stringify({ format: 'telefone-sem-fio-backup', version: 1, deckText: 'a :: b', ...o });

describe('backup', () => {
  it('round trips', () => {
    const r = parseBackup(createBackup('a :: b\n', { x: state }, '2026-01-01'));
    expect(r).toEqual({ ok: true, deckText: 'a :: b\n', states: { x: state }, skipped: 0 });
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
