import { describe, expect, it } from 'vitest';
import { parseDeck } from '../src/parser';
import { SAMPLE_DECK } from '../src/sample';

const EXAMPLE = `# Capitals
France :: Paris
Japan :: Tokyo
this line has no separator
Brazil :: Brasília`;

describe('parseDeck', () => {
  it('parses the example into 3 cards and 1 error', () => {
    const { cards, errors } = parseDeck(EXAMPLE);
    expect(cards.map((c) => [c.front, c.back, c.line])).toEqual([
      ['France', 'Paris', 2],
      ['Japan', 'Tokyo', 3],
      ['Brazil', 'Brasília', 5],
    ]);
    expect(errors).toHaveLength(1);
    expect(errors[0].line).toBe(4);
  });

  it('ignores comments, including indented ones and ones containing "::"', () => {
    expect(parseDeck('# a :: b\n   # another')).toEqual({ cards: [], errors: [] });
  });

  it('ignores blank lines and keeps line numbers 1-based', () => {
    const { cards, errors } = parseDeck('\n\n  a :: b  \n   \n');
    expect(errors).toEqual([]);
    expect(cards).toMatchObject([{ front: 'a', back: 'b', line: 3 }]);
  });

  it('accepts Windows line endings', () => {
    const { cards, errors } = parseDeck('a :: b\r\nc :: d\r\n');
    expect(errors).toEqual([]);
    expect(cards.map((c) => c.back)).toEqual(['b', 'd']);
  });

  it('splits on the first "::"', () => {
    expect(parseDeck('a :: b :: c').cards).toMatchObject([{ front: 'a', back: 'b :: c' }]);
  });

  it('reports an empty front or back and keeps going', () => {
    const { cards, errors } = parseDeck(':: back\nfront ::\nok :: yes');
    expect(cards.map((c) => c.front)).toEqual(['ok']);
    expect(errors.map((e) => e.line)).toEqual([1, 2]);
  });

  it('keeps the first of two duplicate cards and reports the second', () => {
    const { cards, errors } = parseDeck('a :: b\n  a::b  ');
    expect(cards).toMatchObject([{ line: 1 }]);
    expect(errors).toMatchObject([{ line: 2 }]);
    expect(errors[0].message).toMatch(/duplicate/i);
  });

  it('derives ids from content only', () => {
    const [first] = parseDeck('a :: b').cards;
    const [moved] = parseDeck('# comment\n\n   a::b').cards;
    expect(first.id).toMatch(/^[0-9a-f]{8}$/);
    expect(moved.id).toBe(first.id);
  });

  it('gives different ids to different cards, even if their joined text matches', () => {
    const ids = parseDeck('ab :: c\na :: bc\na :: b').cards.map((c) => c.id);
    expect(new Set(ids).size).toBe(3);
  });

  it.each(['', '   \n\t  ', '::', ':', '\u0000', '::::::', '\r\r\n'])(
    'does not throw on %j',
    (input) => {
      expect(() => parseDeck(input)).not.toThrow();
    },
  );

  it('parses the sample deck cleanly, with 8 to 12 cards and a comment', () => {
    const { cards, errors } = parseDeck(SAMPLE_DECK);
    expect(errors).toEqual([]);
    expect(cards.length).toBeGreaterThanOrEqual(8);
    expect(cards.length).toBeLessThanOrEqual(12);
    expect(SAMPLE_DECK).toMatch(/^#/m);
  });
});
