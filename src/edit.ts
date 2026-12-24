import { cardId, parseDeck, type Card } from './parser';
import type { States } from './scheduler';

export type EditResult = { ok: true; text: string; card: Card } | { ok: false; error: string };

/** Rewrites the deck line of `card` with new text. Pure: nothing is mutated. */
export function editCardText(
  deckText: string,
  card: Card,
  front: string,
  back: string,
  cards: Card[],
): EditResult {
  front = front.trim();
  back = back.trim();
  if (front === '' || back === '') return { ok: false, error: 'Both sides need text.' };
  if (front.includes('::')) return { ok: false, error: 'The front cannot contain "::".' };
  if (/[\r\n]/.test(front) || /[\r\n]/.test(back)) {
    return { ok: false, error: 'A card must fit on one line.' };
  }
  const id = cardId(front, back);
  if (cards.some((other) => other.id === id && other.id !== card.id)) {
    return { ok: false, error: 'Another card already has this text.' };
  }
  const lines = deckText.split(/\r\n|\r|\n/);
  const existing = parseDeck(lines[card.line - 1] ?? '').cards[0];
  if (!existing || existing.id !== card.id) {
    return { ok: false, error: 'This card is no longer in the saved deck.' };
  }
  if (id === card.id) return { ok: true, text: deckText, card };

  lines[card.line - 1] = `${front} :: ${back}`;
  return { ok: true, text: lines.join('\n'), card: { id, front, back, line: card.line } };
}

/** Stores the state of `fromId` under `toId`. */
export function moveState(states: States, fromId: string, toId: string): States {
  if (fromId === toId || states[fromId] === undefined) return states;
  const next: States = { ...states };
  next[toId] = next[fromId];
  delete next[fromId];
  return next;
}

export type DeleteResult = { ok: true; text: string } | { ok: false; error: string };

/** Removes the deck line of `card`. Pure: nothing is mutated. */
export function deleteCardLine(deckText: string, card: Card): DeleteResult {
  const lines = deckText.split(/\r\n|\r|\n/);
  const existing = parseDeck(lines[card.line - 1] ?? '').cards[0];
  if (!existing || existing.id !== card.id) {
    return { ok: false, error: 'This card is no longer in the saved deck.' };
  }
  lines.splice(card.line - 1, 1);
  return { ok: true, text: lines.join('\n') };
}

/** A copy of `states` without the entry for `id`. */
export function removeState(states: States, id: string): States {
  if (states[id] === undefined) return states;
  const next: States = { ...states };
  delete next[id];
  return next;
}
