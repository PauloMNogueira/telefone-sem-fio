import { describe, expect, it } from 'vitest';
import { deleteCardLine, editCardText, moveState, removeState } from '../src/edit';
import { parseDeck } from '../src/parser';
import type { States } from '../src/scheduler';

const DECK = '# title\nA :: 1\nB :: 2\n\nC :: 3';
const { cards } = parseDeck(DECK);
const B = cards[1];

function ok(r: ReturnType<typeof editCardText>) {
  if (!r.ok) throw new Error(r.error);
  return r;
}

describe('editCardText', () => {
  it('replaces only the target line', () => {
    const r = ok(editCardText(DECK, B, ' New front ', 'New back', cards));
    expect(r.text.split('\n')).toEqual(['# title', 'A :: 1', 'New front :: New back', '', 'C :: 3']);
  });

  it('returns the id the parser gives, and the same line', () => {
    const r = ok(editCardText(DECK, B, 'New front', 'New back', cards));
    const parsed = parseDeck(r.text).cards.find((c) => c.line === 3)!;
    expect(r.card.id).toBe(parsed.id);
    expect(r.card.line).toBe(B.line);
  });

  it('reports each error', () => {
    const err = (d: string, f: string, b: string) => {
      const r = editCardText(d, B, f, b, cards);
      return r.ok ? 'ok' : r.error;
    };
    expect(err(DECK, ' ', 'x')).toBe('Both sides need text.');
    expect(err(DECK, 'a::b', 'x')).toBe('The front cannot contain "::".');
    expect(err(DECK, 'a\nb', 'x')).toBe('A card must fit on one line.');
    expect(err(DECK, 'A', '1')).toBe('Another card already has this text.');
    expect(err('# title\nA :: 1\nZ :: 9', 'x', 'y')).toBe('This card is no longer in the saved deck.');
  });

  it('accepts a back containing ::', () => {
    const r = ok(editCardText(DECK, B, 'f', 'a :: b', cards));
    expect(parseDeck(r.text).cards.find((c) => c.line === 3)!.back).toBe('a :: b');
  });

  it('returns the original text when unchanged', () => {
    const r = ok(editCardText(DECK, B, ' B ', ' 2 ', cards));
    expect(r.text).toBe(DECK);
    expect(r.card.id).toBe(B.id);
  });
});

describe('moveState', () => {
  const s = (n: number) => ({ interval: n }) as unknown as States[string];
  it('moves the state without mutating', () => {
    const input: States = { a: s(1), b: s(2) };
    const out = moveState(input, 'a', 'z');
    expect(out).toEqual({ z: s(1), b: s(2) });
    expect(input).toEqual({ a: s(1), b: s(2) });
  });
  it('returns an equal map when fromId is missing', () => {
    const input: States = { a: s(1) };
    expect(moveState(input, 'q', 'z')).toEqual(input);
  });
});
const STALE = 'This card is no longer in the saved deck.';
const del = (text: string, i: number) => deleteCardLine(text, parseDeck(text).cards[i]);

describe('deleteCardLine and removeState', () => {
  it('removes the last card line', () => {
    expect(del('# Capitals\nFrance :: Paris\nJapan :: Tokyo', 1)).toEqual({
      ok: true,
      text: '# Capitals\nFrance :: Paris',
    });
  });

  it('keeps comments and leaves no blank line', () => {
    expect(del('# Capitals\nFrance :: Paris\nJapan :: Tokyo', 0)).toEqual({
      ok: true,
      text: '# Capitals\nJapan :: Tokyo',
    });
  });

  it('handles CRLF input', () => {
    expect(del('A :: 1\r\nB :: 2\r\nC :: 3', 1)).toEqual({ ok: true, text: 'A :: 1\nC :: 3' });
  });

  it('rejects a stale card', () => {
    const b = parseDeck('A :: 1\nB :: 2').cards[1];
    expect(deleteCardLine('A :: 1\nZ :: 9', b)).toEqual({ ok: false, error: STALE });
    expect(deleteCardLine('A :: 1', b)).toEqual({ ok: false, error: STALE });
  });

  it('deletes the only card', () => {
    expect(del('Solo :: 1', 0)).toEqual({ ok: true, text: '' });
  });

  it('removeState copies without the id', () => {
    const st = { a: { due: 'x' }, b: { due: 'y' } } as unknown as States;
    const snapshot = JSON.stringify(st);
    const out = removeState(st, 'a');
    expect(Object.keys(out)).toEqual(['b']);
    expect(JSON.stringify(st)).toBe(snapshot);
    expect(removeState(st, 'zzz')).toBe(st);
  });
});
