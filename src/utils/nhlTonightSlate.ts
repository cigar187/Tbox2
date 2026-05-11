import type {PlayerOption} from '../data/types';
import type {FallbackResult} from '../api/fallback';
import type {NHLAxiomResponse} from '../data/nhlTypes';

const NHL_TEAM_MAP: Record<string, string> = {
  LAS: 'VGK',
  VGK: 'VGK',
  VEG: 'VGK',
  MON: 'MTL',
  MTL: 'MTL',
  ANA: 'ANA',
  ANH: 'ANA',
  BUF: 'BUF',
  SJS: 'SJS',
  NJD: 'NJD',
  CBJ: 'CBJ',
};

export type NhlTonightSlate = {
  ok: boolean;
  matchups: Set<string>;
  games: string[];
  brainError?: string;
};

/** Canonical abbreviations Build / API use for matchup keys. */
export function normalizeTeam(raw: string): string {
  const upper = String(raw ?? '').toUpperCase().trim();
  if (!upper) return '';
  return NHL_TEAM_MAP[upper] ?? upper;
}

/** @deprecated Prefer {@link normalizeTeam} — kept for callers that still use this name. */
export function canonicalNhlAbbrev(raw: string): string {
  return normalizeTeam(raw);
}

export function pairingKey(teamA: string, teamB: string): string {
  const x = normalizeTeam(teamA);
  const y = normalizeTeam(teamB);
  if (!x || !y) return '';
  return [x, y].sort().join('|');
}

function emptySlate(brainError?: string): NhlTonightSlate {
  return {
    ok: false,
    matchups: new Set(),
    games: [],
    ...(brainError !== undefined ? {brainError} : {}),
  };
}

/** Same feed as Build tab — authoritative "who plays tonight" for NHL. */
export function nhlTonightSlateFromBrain(
  playersResult: FallbackResult<PlayerOption[]>,
): NhlTonightSlate {
  if (playersResult.fromFallback) {
    return emptySlate(
      playersResult.error ?? 'Could not load tonight\'s schedule.',
    );
  }

  const players = playersResult.data ?? [];

  if (!players.length) {
    return emptySlate();
  }

  const matchups = new Set<string>();
  const games = new Set<string>();

  for (const p of players) {
    const opponent = String(p.opponent ?? '');

    if (opponent.includes(' vs ')) {
      const parts = opponent
        .split(' vs ')
        .map(s => s.trim())
        .filter(Boolean);
      if (parts.length >= 2) {
        const teamA = normalizeTeam(parts[0]);
        const teamB = normalizeTeam(parts[1]);
        if (!teamA || !teamB) continue;
        const key = [teamA, teamB].sort().join('|');
        matchups.add(key);
        games.add(`${teamA} vs ${teamB}`);
      }
    }

    if (p.team && !opponent.includes(' vs ')) {
      const teamA = normalizeTeam(String(p.team));
      const teamB = normalizeTeam(opponent);
      if (!teamA || !teamB) continue;
      const key = [teamA, teamB].sort().join('|');
      matchups.add(key);
      games.add(`${teamA} vs ${teamB}`);
    }
  }

  console.log('TONIGHT SLUGS:', Array.from(matchups));

  if (!matchups.size) {
    return emptySlate();
  }

  return {
    ok: true,
    matchups,
    games: [...games].sort(),
  };
}

/**
 * Merge matchup keys learned from Brain's NHL player feed with pairs found in Axiom intel.
 * Prevents hiding BUF/MTL (etc.) when Build only lists props for another game tonight.
 */
function addIntelMatchups(
  matchups: Set<string>,
  games: Set<string>,
  intel: NHLAxiomResponse,
): void {
  const rows = [...(intel.goalies ?? []), ...(intel.skaters ?? [])];
  for (const row of rows) {
    const oppRaw = String(row.opponent ?? '').trim();
    const teamRaw = String(row.team ?? '').trim();
    if (/\s+vs\s+/i.test(oppRaw)) {
      const parts = oppRaw
        .split(/\s+vs\s+/i)
        .map(s => normalizeTeam(s.trim()))
        .filter(Boolean);
      if (parts.length >= 2) {
        matchups.add([parts[0], parts[1]].sort().join('|'));
        games.add(`${parts[0]} vs ${parts[1]}`);
      }
      continue;
    }
    const k = pairingKey(teamRaw, oppRaw);
    if (!k) continue;
    matchups.add(k);
    const t = normalizeTeam(teamRaw);
    const o = normalizeTeam(oppRaw);
    if (t && o) {
      games.add(`${t} vs ${o}`);
    }
  }
}

export function mergeNhlTonightSlates(
  brainSlate: NhlTonightSlate,
  intel: NHLAxiomResponse | null | undefined,
): NhlTonightSlate {
  const matchups = new Set<string>();
  const games = new Set<string>();

  if (brainSlate.ok) {
    brainSlate.matchups.forEach(m => matchups.add(m));
    brainSlate.games.forEach(g => games.add(g));
  }

  if (intel?.goalies?.length || intel?.skaters?.length) {
    addIntelMatchups(matchups, games, intel);
  }

  if (matchups.size === 0) {
    return emptySlate(brainSlate.brainError);
  }

  return {
    ok: true,
    matchups,
    games: [...games].sort(),
  };
}

export function nhlIntelRowMatchesTonight(
  team: string,
  opponent: string,
  slate: NhlTonightSlate,
): boolean {
  if (!slate.ok) {
    return false;
  }
  const opp = String(opponent ?? '').trim();
  const t = String(team ?? '').trim();

  if (opp.includes(' vs ')) {
    const parts = opp
      .split(' vs ')
      .map(s => s.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      const k = pairingKey(parts[0], parts[1]);
      return k !== '' && slate.matchups.has(k);
    }
  }
  if (t && opp) {
    const k = pairingKey(t, opp);
    return k !== '' && slate.matchups.has(k);
  }
  return false;
}
