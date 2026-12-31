import type { Card } from './parser';

/** The text of a heading line: leading '#' characters removed, then trimmed. */
export function headingText(line: string): string {
  return line.trim().replace(/^#+/, '').trim();
}

/**
 * Card id -> name of the nearest heading line above the card's line in `text`
 * ('' if there is none, or if that heading's text is empty).
 */
export function cardSections(text: string, cards: Card[]): Map<string, string> {
  const lines = text.split(/\r\n|\r|\n/);
  const map = new Map<string, string>();
  for (const card of cards) {
    let name = '';
    for (let i = Math.min(card.line, lines.length) - 2; i >= 0; i--) {
      if (lines[i].trim().startsWith('#')) {
        name = headingText(lines[i]);
        break;
      }
    }
    map.set(card.id, name);
  }
  return map;
}

/** Distinct non-empty section names of `cards`, in order of first appearance in `cards`. */
export function sectionNames(cards: Card[], sections: Map<string, string>): string[] {
  const names: string[] = [];
  for (const card of cards) {
    const name = sections.get(card.id) ?? '';
    if (name !== '' && !names.includes(name)) names.push(name);
  }
  return names;
}

/** `name === ''` gives all cards; otherwise only the cards whose section is exactly `name`. */
export function cardsInSection(cards: Card[], sections: Map<string, string>, name: string): Card[] {
  if (name === '') return cards;
  return cards.filter((card) => sections.get(card.id) === name);
}
