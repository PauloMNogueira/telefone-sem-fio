/** A new array with the items of `items` in random order (Fisher–Yates). `random` returns numbers in [0, 1), like Math.random. Does not modify `items`. Pure apart from calling `random`. */
export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i >= 1; i--) {
    const j = Math.min(i, Math.max(0, Math.floor(random() * (i + 1))));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
