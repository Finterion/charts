export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const YEARS = [2021, 2022, 2023, 2024, 2025];

export function annualReturn(months: readonly (number | null)[]): number | null {
  if (months.length !== 12) return null;
  let growth = 1;
  for (const value of months) {
    if (value === null) return null;
    growth *= 1 + value;
  }
  return growth - 1;
}

const market = [
  [0.012, 0.028, 0.043, 0.052, 0.007, 0.021, 0.024, 0.029, -0.047, 0.069, -0.008, 0.044],
  [-0.052, -0.031, 0.036, -0.088, 0.002, -0.083, 0.091, -0.042, -0.093, 0.081, 0.054, -0.059],
  [0.062, -0.026, 0.035, 0.015, 0.004, 0.065, 0.031, -0.018, -0.049, -0.022, 0.089, 0.044],
  [0.016, 0.052, 0.031, -0.041, 0.048, 0.035, 0.012, 0.023, 0.021, -0.01, 0.057, -0.025],
  [0.027, -0.014, -0.056, 0.008, 0.061, 0.049, 0.022, 0.019, 0.036, 0.024, -0.012, 0.017],
];

export const STRATEGIES: { name: string; monthly: (number | null)[][] }[] = [
  { name: 'Buy & hold', monthly: market },
  {
    name: 'Trend following',
    monthly: market.map((months, y) => months.map((value, m) =>
      value * 0.55 + Math.sin(y * 12 + m) * 0.018 + 0.005)),
  },
  {
    name: 'Mean reversion',
    monthly: market.map((months, y) => months.map((value, m) =>
      y === 0 && m < 6 ? null : 0.009 - value * 0.25 + Math.cos(y * 12 + m) * 0.022)),
  },
  {
    name: 'Balanced portfolio',
    monthly: market.map(months => months.map(value => value * 0.45 + 0.003)),
  },
];
