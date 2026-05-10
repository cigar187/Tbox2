import {TILTBOX_BASE_URL} from './tiltAPI';
import {withFallback, FallbackResult} from './fallback';
import {NHLAxiomResponse} from '../data/nhlTypes';
import {NFLAxiomResponse} from '../data/nflTypes';

const AXIOM_BASE = TILTBOX_BASE_URL + '/v1/axiom';

/** Server may use `qbs` / `skill_players` instead of our TypeScript names. */
function normalizeNflAxiomResponse(raw: unknown): NFLAxiomResponse {
  const empty: NFLAxiomResponse = {
    quarterbacks: [],
    skillPlayers: [],
    date: '',
    signalsToday: 0,
    totalRanked: 0,
    isOffseason: false,
  };
  if (!raw || typeof raw !== 'object') {
    return empty;
  }
  const r = raw as Record<string, unknown>;
  const qbs = r.quarterbacks ?? r.qbs;
  const skills = r.skillPlayers ?? r.skill_players;
  return {
    quarterbacks: Array.isArray(qbs) ? qbs : [],
    skillPlayers: Array.isArray(skills) ? skills : [],
    date: typeof r.date === 'string' ? r.date : '',
    signalsToday:
      typeof r.signalsToday === 'number'
        ? r.signalsToday
        : Number(r.signals_today) || 0,
    totalRanked:
      typeof r.totalRanked === 'number'
        ? r.totalRanked
        : Number(r.total_ranked) || 0,
    isOffseason: Boolean(r.isOffseason ?? r.is_offseason),
    offseasonMessage:
      typeof r.offseasonMessage === 'string'
        ? r.offseasonMessage
        : typeof r.offseason_message === 'string'
          ? r.offseason_message
          : undefined,
  };
}

async function axiomGet<T>(path: string): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const res = await fetch(AXIOM_BASE + path, {
      method: 'GET',
      headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-cache'},
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Axiom error: ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

export interface AxiomPitcher {
  id: string;
  name: string;
  team: string;
  opponent: string;
  signal: string;
  projHits: number;
  projKs: number;
  hitsLine?: number;
  ksLine?: number;
  mlHits: number;
  mlKs: number;
  hssi: number;
  kssi: number;
  hssiGrade: string;
  kssiGrade: string;
  vsE1Hits?: number;
  vsE1Ks?: number;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  hitsFloor: number;
  hitsMedian: number;
  hitsCeiling: number;
  ksFloor: number;
  ksMedian: number;
  ksCeiling: number;
  productTags: string[];
  dataQualityFlag: string;
  hand: string;
  platoonAdvantage: string;
}

export interface AxiomPitchersResponse {
  pitchers: AxiomPitcher[];
  date: string;
  signalsToday: number;
  totalRanked: number;
}

function num(r: Record<string, unknown>, ...keys: string[]): number {
  for (const k of keys) {
    const v = r[k];
    if (typeof v === 'number' && !Number.isNaN(v)) return v;
    if (typeof v === 'string') {
      const n = Number(v);
      if (!Number.isNaN(n)) return n;
    }
  }
  return 0;
}

function numOrUndef(r: Record<string, unknown>, ...keys: string[]): number | undefined {
  for (const k of keys) {
    const v = r[k];
    if (v == null) continue;
    if (typeof v === 'number' && !Number.isNaN(v)) return v;
    if (typeof v === 'string') {
      const n = Number(v);
      if (!Number.isNaN(n)) return n;
    }
  }
  return undefined;
}

function str(r: Record<string, unknown>, ...keys: string[]): string {
  for (const k of keys) {
    const v = r[k];
    if (v != null && v !== '') return String(v);
  }
  return '';
}

function normalizeConfidence(raw: unknown): 'HIGH' | 'MEDIUM' | 'LOW' {
  const s = String(raw ?? 'MEDIUM').toUpperCase();
  if (s === 'HIGH' || s === 'LOW' || s === 'MEDIUM') return s;
  return 'MEDIUM';
}

/** Maps brain API / legacy camelCase / partial docs into `AxiomPitcher`. */
function normalizePitcher(raw: Record<string, unknown>): AxiomPitcher {
  return {
    id: str(raw, 'pitcher_id', 'id'),
    name: str(raw, 'pitcher', 'name') || 'Unknown',
    team: str(raw, 'team'),
    opponent: str(raw, 'opponent', 'opponent_name'),
    signal: str(raw, 'notes', 'signal'),
    projHits: num(raw, 'projected_hits', 'proj_hits', 'projHits'),
    projKs: num(raw, 'projected_ks', 'proj_ks', 'projKs'),
    hitsLine: numOrUndef(raw, 'hits_line', 'hitsLine'),
    ksLine: numOrUndef(raw, 'ks_line', 'ksLine', 'k_line'),
    mlHits: num(raw, 'ml_proj_hits', 'ml_hits', 'mlHits'),
    mlKs: num(raw, 'ml_proj_ks', 'ml_ks', 'mlKs'),
    hssi: num(raw, 'hssi'),
    kssi: num(raw, 'kssi'),
    hssiGrade: str(raw, 'hssi_grade', 'hssiGrade') || '--',
    kssiGrade: str(raw, 'kssi_grade', 'kssiGrade') || '--',
    vsE1Hits: numOrUndef(raw, 'ml_vs_e1_hits', 'vsE1Hits'),
    vsE1Ks: numOrUndef(raw, 'ml_vs_e1_ks', 'vsE1Ks'),
    confidence: normalizeConfidence(raw.confidence),
    hitsFloor: num(raw, 'hits_floor', 'hitsFloor'),
    hitsMedian: num(raw, 'hits_median', 'hitsMedian'),
    hitsCeiling: num(raw, 'hits_ceiling', 'hitsCeiling'),
    ksFloor: num(raw, 'ks_floor', 'ksFloor'),
    ksMedian: num(raw, 'ks_median', 'ksMedian'),
    ksCeiling: num(raw, 'ks_ceiling', 'ksCeiling'),
    productTags: [raw.tfi_label, raw.pff_label, raw.vaa_label]
      .filter(Boolean)
      .map((v) => String(v)),
    dataQualityFlag: str(raw, 'data_quality_flag', 'dataQualityFlag'),
    hand: str(raw, 'hand', 'pitcher_hand', 'handedness'),
    platoonAdvantage: str(raw, 'platoon_advantage', 'platoon', 'platoonAdvantage'),
  };
}

export interface PitcherWarning {
  name: string;
  team: string;
  opponent: string;
  flagType: string;
  reason: string;
  hssi: number;
  kssi: number;
  actK: number;
  flrK: number;
  actH: number;
  flrH: number;
}

export interface BookShieldPitcher {
  name: string;
  team: string;
  opponent: string;
  marketType: string;
  hssi: number;
  kssi: number;
  recentRecord: string;
}

/** API may return `{ warnings: [...] }` or snake_case row fields. */
function normalizePitcherWarningList(raw: unknown): PitcherWarning[] {
  let rows: unknown[] = [];
  if (Array.isArray(raw)) {
    rows = raw;
  } else if (raw && typeof raw === 'object') {
    const w = (raw as Record<string, unknown>).warnings;
    if (Array.isArray(w)) {
      rows = w;
    }
  }
  return rows.map((item): PitcherWarning => {
    const r = (item ?? {}) as Record<string, unknown>;
    return {
      name: String(r.name ?? r.pitcher_name ?? 'Unknown'),
      team: String(r.team ?? ''),
      opponent: String(r.opponent ?? r.opponent_name ?? ''),
      flagType: String(r.flagType ?? r.flag_type ?? ''),
      reason: String(r.reason ?? ''),
      hssi: Number(r.hssi ?? r.hssi_score ?? 0) || 0,
      kssi: Number(r.kssi ?? r.kssi_score ?? 0) || 0,
      actK: Number(r.actK ?? r.actual_ks ?? 0) || 0,
      flrK: Number(r.flrK ?? r.floor_ks ?? 0) || 0,
      actH: Number(r.actH ?? r.actual_hits ?? 0) || 0,
      flrH: Number(r.flrH ?? r.floor_hits ?? 0) || 0,
    };
  });
}

/** API may return `{ pitchers: [...] }` or snake_case row fields. */
function normalizeBookShieldList(raw: unknown): BookShieldPitcher[] {
  let rows: unknown[] = [];
  if (Array.isArray(raw)) {
    rows = raw;
  } else if (raw && typeof raw === 'object') {
    const p = (raw as Record<string, unknown>).pitchers;
    if (Array.isArray(p)) {
      rows = p;
    }
  }
  return rows.map((item): BookShieldPitcher => {
    const r = (item ?? {}) as Record<string, unknown>;
    const ks = r.ks_last3;
    const hits = r.hits_last3;
    let recent = String(r.recentRecord ?? '');
    if (!recent && (ks != null || hits != null)) {
      recent = `${ks ?? '—'}/3 K · ${hits ?? '—'}/3 H (last 3)`;
    }
    return {
      name: String(r.name ?? r.pitcher_name ?? 'Unknown'),
      team: String(r.team ?? ''),
      opponent: String(r.opponent ?? ''),
      marketType: String(r.marketType ?? r.no_line_market ?? ''),
      hssi: Number(r.hssi ?? r.hssi_score ?? 0) || 0,
      kssi: Number(r.kssi ?? r.kssi_score ?? 0) || 0,
      recentRecord: recent,
    };
  });
}

export function getPitchersToday(): Promise<FallbackResult<AxiomPitchersResponse>> {
  return withFallback<AxiomPitchersResponse>(
    async () => {
      const data = await axiomGet<unknown>('/pitchers/today');
      const raw: unknown[] = Array.isArray(data)
        ? data
        : (() => {
            if (data && typeof data === 'object' && !Array.isArray(data)) {
              const p = (data as Record<string, unknown>).pitchers;
              return Array.isArray(p) ? p : [];
            }
            return [];
          })();
      const meta =
        data && typeof data === 'object' && !Array.isArray(data)
          ? (data as Record<string, unknown>)
          : null;
      return {
        pitchers: raw.map(item =>
          normalizePitcher(
            item && typeof item === 'object' && !Array.isArray(item)
              ? (item as Record<string, unknown>)
              : {},
          ),
        ),
        date: typeof meta?.date === 'string' ? meta.date : '',
        signalsToday:
          Number(meta?.signals_today ?? meta?.signalsToday ?? 0) || 0,
        totalRanked:
          Number(meta?.pitcher_count ?? meta?.totalRanked ?? raw.length) ||
          raw.length,
      };
    },
    {pitchers: [], date: '', signalsToday: 0, totalRanked: 0},
  );
}

export function getPitcherWarnings(): Promise<FallbackResult<PitcherWarning[]>> {
  return withFallback<PitcherWarning[]>(
    async () =>
      normalizePitcherWarningList(await axiomGet<unknown>('/pitchers/warnings')),
    [],
  );
}

export function getBookShield(): Promise<FallbackResult<BookShieldPitcher[]>> {
  return withFallback<BookShieldPitcher[]>(
    async () =>
      normalizeBookShieldList(await axiomGet<unknown>('/pitchers/bookshield')),
    [],
  );
}

export function getNHLPlayersToday(): Promise<FallbackResult<NHLAxiomResponse>> {
  return withFallback<NHLAxiomResponse>(
    () => axiomGet<NHLAxiomResponse>('/nhl/players/today'),
    {goalies: [], skaters: [], date: '', signalsToday: 0, totalRanked: 0},
  );
}

export function getNFLQBsToday(): Promise<FallbackResult<NFLAxiomResponse>> {
  return withFallback<NFLAxiomResponse>(
    async () => normalizeNflAxiomResponse(await axiomGet<unknown>('/nfl/qbs/today')),
    {
      quarterbacks: [],
      skillPlayers: [],
      date: '',
      signalsToday: 0,
      totalRanked: 0,
      isOffseason: false,
    },
  );
}
