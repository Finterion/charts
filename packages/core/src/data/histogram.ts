export function binHistogram(values: readonly number[], bins = 20, xRange?: [number, number]) {
  if (!Number.isInteger(bins) || bins < 1) throw new RangeError('Histogram bins must be a positive integer');
  if (xRange && (xRange.length !== 2 || !xRange.every(Number.isFinite) || xRange[0] >= xRange[1])) {
    throw new RangeError('Histogram xRange must contain two increasing finite numbers');
  }
  const observations = values.filter(Number.isFinite);
  let lo = xRange?.[0] ?? Infinity;
  let hi = xRange?.[1] ?? -Infinity;
  for (const value of observations) {
    lo = Math.min(lo, value);
    hi = Math.max(hi, value);
  }
  if (!observations.length && !xRange) [lo, hi] = [0, 1];
  if (hi === lo) hi = lo + 1;
  if (!Number.isFinite(hi - lo) || hi <= lo) throw new RangeError('Histogram range cannot be represented');
  const counts = Array<number>(bins).fill(0);
  const step = (hi - lo) / bins;
  for (const value of observations) {
    const index = Math.min(bins - 1, Math.max(0, Math.floor((value - lo) / step)));
    counts[index]!++;
  }
  const range: [number, number] = [lo, hi];
  return { counts, observations, range };
}
