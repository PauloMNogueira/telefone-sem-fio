export interface Card {
  id: string;
  front: string;
  back: string;
  /** 1-based line number in the deck text. */
  line: number;
}

export interface ParseError {
  line: number;
  message: string;
}

const SEPARATOR = '::';

/** 32-bit FNV-1a over UTF-16 code units, as 8 hex digits. */
function hash(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** The id of a card with this (already trimmed) front and back. */
export function cardId(front: string, back: string): string {
  return hash(`${front}\u0000${back}`);
}

export function parseDeck(text: string): { cards: Card[]; errors: ParseError[] } {
  const cards: Card[] = [];
  const errors: ParseError[] = [];
  const lineById = new Map<string, number>();

  text.split(/\r\n|\r|\n/).forEach((raw, index) => {
    const line = index + 1;
    const content = raw.trim();
    if (content === '' || content.startsWith('#')) return;

    const at = content.indexOf(SEPARATOR);
    if (at === -1) {
      errors.push({ line, message: 'Missing "::" separator' });
      return;
    }

    const front = content.slice(0, at).trim();
    const back = content.slice(at + SEPARATOR.length).trim();
    if (front === '' || back === '') {
      const side = front === '' ? 'front' : 'back';
      errors.push({ line, message: `Empty ${side} side` });
      return;
    }

    const id = cardId(front, back);
    const firstLine = lineById.get(id);
    if (firstLine !== undefined) {
      errors.push({ line, message: `Duplicate of the card on line ${firstLine}` });
      return;
    }

    lineById.set(id, line);
    cards.push({ id, front, back, line });
  });

  return { cards, errors };
}
