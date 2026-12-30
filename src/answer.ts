import { foldText } from './overview';

/** Trimmed, inner whitespace runs collapsed to one space, then foldText (lowercase, no accents). */
export function normalizeAnswer(text: string): string {
  return foldText(text.trim().replace(/\s+/g, ' '));
}

/** True when the typed text is not blank and normalizeAnswer(typed) === normalizeAnswer(expected). */
export function checkAnswer(typed: string, expected: string): boolean {
  if (typed.trim() === '') return false;
  return normalizeAnswer(typed) === normalizeAnswer(expected);
}
