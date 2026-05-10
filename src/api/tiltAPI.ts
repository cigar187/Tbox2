import {
  ParlayLeg,
  TiltResult,
  ParlayReport,
  PlayerOption,
  Sport,
} from '../data/types';
import {getUserTimezone} from '../utils/dateTime';
import {withFallback} from './fallback';

export const TILTBOX_BASE_URL = 'https://tiltbox-brain-6xhrc7fvna-uc.a.run.app';

type MockHandler = (endpoint: string, body?: unknown) => unknown;
let mockHandler: MockHandler | null = null;

export function registerMockAPI(handler: MockHandler) {
  mockHandler = handler;
}

async function callServer<T>(endpoint: string, body?: unknown): Promise<T> {
  if (mockHandler) {
    return mockHandler(endpoint, body) as T;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25_000);

  try {
    const res = await fetch(TILTBOX_BASE_URL + endpoint, {
      method: body ? 'POST' : 'GET',
      headers: {'Content-Type': 'application/json'},
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`Server error: ${res.status}`);
    }

    return (await res.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

export const API = {
  scoreLeg: (leg: ParlayLeg) =>
    withFallback<TiltResult>(
      () => callServer<TiltResult>('/v1/score-leg', leg),
      null,
    ),

  scoreParlay: (legs: ParlayLeg[]) =>
    withFallback<ParlayReport>(
      () => callServer<ParlayReport>('/v1/score-parlay', {legs}),
      null,
    ),

  getPlayers: (sport: Sport) =>
    withFallback<PlayerOption[]>(
      () =>
        callServer<PlayerOption[]>(
          `/v1/players?sport=${sport}&tz=${encodeURIComponent(getUserTimezone())}`,
        ),
      [],
    ),

  searchPlayers: (query: string) =>
    withFallback<PlayerOption[]>(
      () =>
        callServer<PlayerOption[]>(
          `/v1/players/search?q=${encodeURIComponent(query)}`,
        ),
      [],
    ),
};
