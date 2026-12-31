import { describe, expect, it } from 'vitest';
import { parseDeck } from '../src/parser';
import { cardSections, cardsInSection, headingText, sectionNames } from '../src/sections';

const sec = (text: string) => {
  const { cards } = parseDeck(text);
  return { cards, map: cardSections(text, cards) };
};

describe('sections', () => {
  it('headingText strips # and trims', () => {
    expect(headingText('## Verbs ')).toBe('Verbs');
    expect(headingText('#')).toBe('');
  });
  it('maps cards to the nearest heading', () => {
    const { cards, map } = sec('# A\nx :: 1\ny :: 2\n# B\nz :: 3');
    expect(cards.map((c) => map.get(c.id))).toEqual(['A', 'A', 'B']);
  });
  it('uses "" before any heading and after an empty heading', () => {
    const { cards, map } = sec('x :: 1\n# A\ny :: 2\n#\nz :: 3');
    expect(cards.map((c) => map.get(c.id))).toEqual(['', 'A', '']);
  });
  it('handles indented headings and CRLF', () => {
    const { cards, map } = sec('   # A\r\nx :: 1\r\n# B\r\ny :: 2');
    expect(cards.map((c) => map.get(c.id))).toEqual(['A', 'B']);
  });
  it('sectionNames: distinct, ordered, no empty, no cardless headings', () => {
    const { cards, map } = sec('# A\nx :: 1\n# B\ny :: 2\n# A\nz :: 3\n# Empty\n#\nw :: 4');
    expect(sectionNames(cards, map)).toEqual(['A', 'B']);
  });
  it('cardsInSection filters', () => {
    const { cards, map } = sec('# A\nx :: 1\n# B\ny :: 2\nz :: 3');
    expect(cardsInSection(cards, map, '')).toEqual(cards);
    expect(cardsInSection(cards, map, 'B').map((c) => c.front)).toEqual(['y', 'z']);
    expect(cardsInSection(cards, map, 'Nope')).toEqual([]);
  });
});
