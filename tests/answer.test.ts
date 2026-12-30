import { describe, expect, it } from 'vitest';
import { checkAnswer, normalizeAnswer } from '../src/answer';

describe('checkAnswer', () => {
  it('ignores case and outer spaces', () => {
    expect(checkAnswer('Paris', 'Paris')).toBe(true);
    expect(checkAnswer('paris', 'Paris')).toBe(true);
    expect(checkAnswer('  Paris ', 'Paris')).toBe(true);
  });
  it('ignores accents', () => {
    expect(checkAnswer('Brasilia', 'Brasília')).toBe(true);
    expect(checkAnswer('BRASÍLIA', 'Brasília')).toBe(true);
  });
  it('collapses inner whitespace', () => {
    expect(checkAnswer('New   Delhi', 'New Delhi')).toBe(true);
    expect(checkAnswer('NewDelhi', 'New Delhi')).toBe(false);
  });
  it('rejects different text', () => {
    expect(checkAnswer('Lyon', 'Paris')).toBe(false);
    expect(checkAnswer('Pari', 'Paris')).toBe(false);
  });
  it('rejects blank', () => {
    expect(checkAnswer('', 'Paris')).toBe(false);
    expect(checkAnswer('   ', 'Paris')).toBe(false);
  });
  it('normalizes', () => {
    expect(normalizeAnswer('  São   Paulo ')).toBe('sao paulo');
  });
});
