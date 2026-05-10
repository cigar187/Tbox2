export interface FallbackResult<T> {
  data: T | null;
  error: string | null;
  fromFallback: boolean;
}

export async function withFallback<T>(
  fn: () => Promise<T>,
  fallback: T | null = null,
  timeoutMs = 20_000,
): Promise<FallbackResult<T>> {
  const timer = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('Request timed out')), timeoutMs),
  );

  try {
    const data = await Promise.race([fn(), timer]);
    return {data, error: null, fromFallback: false};
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return {data: fallback, error: message, fromFallback: true};
  }
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  fallback: T | null = null,
  maxAttempts = 2,
  timeoutMs = 20_000,
): Promise<FallbackResult<T>> {
  let lastError = '';
  for (let i = 0; i < maxAttempts; i++) {
    const result = await withFallback(fn, fallback, timeoutMs);
    if (!result.fromFallback) return result;
    lastError = result.error ?? 'Unknown error';
  }
  return {data: fallback, error: lastError, fromFallback: true};
}
