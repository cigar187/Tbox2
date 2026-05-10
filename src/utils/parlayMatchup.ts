/** Trim and tidy team / opponent strings so Build and History legs match the server more often. */
export function normalizeParlayMatchup(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^vs\.?\s+/i, '');
}
