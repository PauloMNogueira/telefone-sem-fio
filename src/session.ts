import type { Card } from './parser';
import { newState, review, type Grade, type States } from './scheduler';

export interface Session {
  queue: Card[];
  /** Ids of cards already put back once in this session after an "Again". */
  requeued: Set<string>;
  revealed: boolean;
}

export function createSession(cards: Card[]): Session {
  return { queue: [...cards], requeued: new Set(), revealed: false };
}

export function current(session: Session): Card | undefined {
  return session.queue[0];
}

export function remaining(session: Session): number {
  return session.queue.length;
}

export function isRevealed(session: Session): boolean {
  return session.revealed;
}

/** Returns a new session; the input is not modified. */
export function reveal(session: Session): Session {
  if (!current(session) || session.revealed) return session;
  return { ...session, revealed: true };
}

/** Does nothing (returns the same objects) unless a card is current and revealed. */
export function gradeCurrent(
  session: Session,
  grade: Grade,
  states: States,
  today: string,
): { session: Session; states: States } {
  const card = current(session);
  if (!card || !session.revealed) return { session, states };

  const nextStates = { ...states, [card.id]: review(states[card.id] ?? newState(today), grade, today) };
  const queue = session.queue.slice(1);
  const requeued = new Set(session.requeued);
  if (grade === 'again' && !requeued.has(card.id)) {
    requeued.add(card.id);
    queue.push(card);
  }
  return { session: { queue, requeued, revealed: false }, states: nextStates };
}

/** Returns a copy that is not revealed (the same object if it already is not). */
export function hide(session: Session): Session {
  return session.revealed ? { ...session, revealed: false } : session;
}

/** Returns a new session in which every queue entry of `oldId` is the given card. */
export function replaceCard(session: Session, oldId: string, card: Card): Session {
  const requeued = new Set(session.requeued);
  if (requeued.delete(oldId)) requeued.add(card.id);
  return { ...session, queue: session.queue.map((c) => (c.id === oldId ? card : c)), requeued };
}
