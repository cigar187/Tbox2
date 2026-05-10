/** Turn API / leg tilt values into a finite number, or null if missing / invalid. */
export function parseTiltScore(raw: unknown): number | null {
  if (raw == null) {
    return null;
  }
  const n = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(n) ? n : null;
}
