import { describe, expect, it } from 'vitest';
import { createSession, current, gradeCurrent, hide, isRevealed, remaining, replaceCard, reveal } from '../src/session';
import type { Card } from '../src/parser';

const card = (n: string): Card => ({ id: n, front: `f${n}`, back: `b${n}` }) as Card;
const A = card('a');
const B = card('b');
const C = card('c');
const TODAY = '2026-01-01';

describe('session', () => {
  it('keeps queue order', () => {
    const s = createSession([A, B, C]);
    expect(current(s)).toBe(A);
    expect(remaining(s)).toBe(3);
    expect(isRevealed(s)).toBe(false);
  });

  it('does nothing when grading without reveal', () => {
    const s = createSession([A, B]);
    const r = gradeCurrent(s, 'good', {}, TODAY);
    expect(r.session).toBe(s);
    expect(r.states).toEqual({});
  });

  it('grades the front card only and resets reveal', () => {
    const r = gradeCurrent(reveal(createSession([A, B])), 'good', {}, TODAY);
    expect(Object.keys(r.states)).toEqual(['a']);
    expect(current(r.session)).toBe(B);
    expect(isRevealed(r.session)).toBe(false);
  });

  it('re-queues on Again once only', () => {
    let r = gradeCurrent(reveal(createSession([A, B])), 'again', {}, TODAY);
    expect(r.session.queue).toEqual([B, A]);
    r = gradeCurrent(reveal(r.session), 'good', r.states, TODAY);
    r = gradeCurrent(reveal(r.session), 'again', r.states, TODAY);
    expect(r.session.queue).toEqual([]);
  });

  it('handles an empty session', () => {
    const s = createSession([]);
    expect(current(s)).toBeUndefined();
    expect(reveal(s)).toBe(s);
    expect(gradeCurrent(s, 'good', {}, TODAY).session).toBe(s);
  });

  it('hide returns a non-revealed copy without modifying its input', () => {
    const revealed = reveal(createSession([A, B]));
    const hidden = hide(revealed);
    expect(isRevealed(hidden)).toBe(false);
    expect(isRevealed(revealed)).toBe(true);
    expect(hidden.queue).toEqual(revealed.queue);
    const plain = createSession([A]);
    expect(hide(plain)).toBe(plain);
  });
});

describe('replaceCard', () => {
  it('replaces every queue entry and the requeued id', () => {
    const s1 = reveal(createSession([A, B]));
    const { session } = gradeCurrent(s1, 'again', {}, TODAY);
    expect(session.queue).toEqual([B, A]);
    const A2 = card('a2');
    const s2 = replaceCard({ ...session, revealed: true }, 'a', A2);
    expect(s2.queue).toEqual([B, A2]);
    expect(s2.requeued.has('a')).toBe(false);
    expect(s2.requeued.has('a2')).toBe(true);
    expect(s2.revealed).toBe(true);
    expect(session.queue).toEqual([B, A]);
    expect(session.requeued.has('a')).toBe(true);
  });

  it('replaces both entries of a card queued twice', () => {
    const A2 = card('a2');
    const s = replaceCard({ queue: [A, B, A], requeued: new Set(['a']), revealed: false }, 'a', A2);
    expect(s.queue).toEqual([A2, B, A2]);
  });
});
