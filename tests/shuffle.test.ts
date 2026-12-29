import { describe, expect, it } from 'vitest';
import { shuffle } from '../src/shuffle';

function lcg(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('shuffle', () => {
  it('returns a permutation', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const out = shuffle(input, lcg(42));
    expect(out).toHaveLength(input.length);
    expect([...out].sort((a, b) => a - b)).toEqual(input);
  });
  it('does not modify the input', () => {
    const input = [1, 2, 3, 4];
    shuffle(input, lcg(1));
    expect(input).toEqual([1, 2, 3, 4]);
  });
  it('gives a known order for random = 0', () => {
    expect(shuffle([1, 2, 3, 4], () => 0)).toEqual([2, 3, 4, 1]);
  });
  it('leaves the order unchanged for random near 1', () => {
    expect(shuffle([1, 2, 3, 4], () => 0.9999999)).toEqual([1, 2, 3, 4]);
  });
  it('clamps out-of-range random values', () => {
    for (const v of [1, 5, -0.5]) {
      const out = shuffle([1, 2, 3, 4], () => v);
      expect([...out].sort()).toEqual([1, 2, 3, 4]);
    }
  });
  it('copies empty and one-item arrays', () => {
    const empty: string[] = [];
    const one = ['a'];
    expect(shuffle(empty, () => 0)).toEqual([]);
    expect(shuffle(empty, () => 0)).not.toBe(empty);
    expect(shuffle(one, () => 0)).toEqual(['a']);
    expect(shuffle(one, () => 0)).not.toBe(one);
  });
});
