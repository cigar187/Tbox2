import {TILTBOX_BASE_URL} from './tiltAPI';
import {withFallback, FallbackResult} from './fallback';
import {NHLAxiomResponse, NHLGoalie, NHLSkater} from '../data/nhlTypes';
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
  simOverPctHits?: number;
  simUnderPctHits?: number;
  simOverPctKs?: number;
  simUnderPctKs?: number;
  simConfidenceHits?: string;
  simConfidenceKs?: string;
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

function strOpt(r: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const k of keys) {
    const v = r[k];
    if (v != null && String(v) !== '') return String(v);
  }
  return undefined;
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
    hitsFloor: num(raw, 'sim_p5_hits'),
    hitsMedian: num(raw, 'sim_median_hits'),
    hitsCeiling: num(raw, 'sim_p95_hits'),
    ksFloor: num(raw, 'sim_p5_ks'),
    ksMedian: num(raw, 'sim_median_ks'),
    ksCeiling: num(raw, 'sim_p95_ks'),
    simOverPctHits: numOrUndef(raw, 'sim_over_pct_hits'),
    simUnderPctHits: numOrUndef(raw, 'sim_under_pct_hits'),
    simOverPctKs: numOrUndef(raw, 'sim_over_pct_ks'),
    simUnderPctKs: numOrUndef(raw, 'sim_under_pct_ks'),
    simConfidenceHits: strOpt(raw, 'sim_confidence_hits'),
    simConfidenceKs: strOpt(raw, 'sim_confidence_ks'),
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

function normalizeGoalie(raw: Record<string, unknown>): NHLGoalie {
  const gameId = str(raw, 'game_id');
  const pname = str(raw, 'player_name', 'name');
  const mkt = str(raw, 'market');
  const id =
    str(raw, 'player_id', 'id') ||
    (gameId && pname ? `${gameId}-${pname}-${mkt}` : '');
  return {
    id,
    name: pname || 'Unknown',
    team: str(raw, 'team'),
    opponent: str(raw, 'opponent'),
    projSaves: num(raw, 'projected_value', 'proj_saves'),
    projGoalsAllowed: num(raw, 'proj_goals_allowed'),
    mlSaves: num(raw, 'ml_projection', 'ml_saves'),
    mlGoalsAllowed: num(raw, 'ml_goals_allowed'),
    sssi: num(raw, 'gsai_score', 'sssi'),
    gasi: num(raw, 'ppsi_score', 'gasi'),
    sssiGrade: str(raw, 'grade') || '--',
    gasiGrade: str(raw, 'grade') || '--',
    savesFloor: num(raw, 'sim_p5', 'sim_p5_saves'),
    savesMedian: num(raw, 'ml_projection', 'projected_value'),
    savesCeiling: num(raw, 'sim_p95', 'sim_p95_saves'),
    goalsFloor: 0,
    goalsMedian: 0,
    goalsCeiling: 0,
    confidence: normalizeConfidence(
      raw.confidence ?? raw.ml_signal ?? raw.signal_tag,
    ),
    signal: str(raw, 'ml_signal', 'signal_tag'),
    line: numOrUndef(raw, 'prop_line'),
    vsE1: numOrUndef(raw, 'edge'),
  };
}

/** One listing per skater: API returns a row per stat market (goals, assists, SOG, …). */
function groupKeyNhlSkater(raw: Record<string, unknown>): string {
  const pid = str(raw, 'player_id', 'id');
  if (pid) {
    return `id:${pid}`;
  }
  return [
    str(raw, 'game_id'),
    str(raw, 'player_name', 'name').toLowerCase().trim(),
    str(raw, 'team'),
  ].join('|');
}

function mergeNhlSkaterRows(rows: Record<string, unknown>[]): NHLSkater {
  if (rows.length === 0) {
    return normalizeSkater({});
  }
  const byMarket = new Map<string, Record<string, unknown>>();
  for (const raw of rows) {
    const mk = str(raw, 'market') || '_';
    const prev = byMarket.get(mk);
    if (!prev) {
      byMarket.set(mk, raw);
    } else {
      const prevPv = num(prev, 'projected_value');
      const nextPv = num(raw, 'projected_value');
      byMarket.set(mk, nextPv >= prevPv ? raw : prev);
    }
  }
  const mergedRows = [...byMarket.values()];
  const first = mergedRows[0];
  const gameId = str(first, 'game_id');
  const pname = str(first, 'player_name', 'name');
  const team = str(first, 'team');
  const id =
    str(first, 'player_id', 'id') ||
    (gameId && pname && team ? `${gameId}|${pname}|${team}` : '');
  let projPoints = 0;
  let projShots = 0;
  let mlPoints = 0;
  let mlShots = 0;
  let pointsFloor = 0;
  let pointsCeiling = 0;
  let shotsFloor = 0;
  let shotsCeiling = 0;
  let maxPpsi = 0;
  let maxGsai = 0;
  let bestGrade = '--';
  const signalParts: string[] = [];
  let line: number | undefined;
  let confRaw: unknown;

  for (const raw of mergedRows) {
    const market = str(raw, 'market').toLowerCase();
    const shotsMarket =
      market.includes('shot') ||
      market.includes('sog') ||
      market === 'shots';
    const pv = num(raw, 'projected_value');
    const ml = num(raw, 'ml_projection');
    const ppsi = num(raw, 'ppsi_score');
    const gsai = num(raw, 'gsai_score');
    if (ppsi > maxPpsi) {
      maxPpsi = ppsi;
      bestGrade = str(raw, 'grade') || '--';
    }
    maxGsai = Math.max(maxGsai, gsai);
    if (shotsMarket) {
      projShots += pv;
      mlShots += ml;
      shotsFloor += num(raw, 'sim_p5_shots', 'sim_p5');
      shotsCeiling += num(raw, 'sim_p95_shots', 'sim_p95');
    } else {
      projPoints += pv;
      mlPoints += ml;
      pointsFloor += num(raw, 'sim_p5_points', 'sim_p5');
      pointsCeiling += num(raw, 'sim_p95_points', 'sim_p95');
    }
    const sig = str(raw, 'ml_signal', 'signal_tag');
    if (sig && !signalParts.includes(sig)) {
      signalParts.push(sig);
    }
    if (line === undefined) {
      line = numOrUndef(raw, 'prop_line');
    }
    confRaw = confRaw ?? raw.confidence ?? raw.ml_signal ?? raw.signal_tag;
  }

  if (bestGrade === '--') {
    bestGrade = str(first, 'grade') || '--';
  }

  return {
    id,
    name: pname || 'Unknown',
    team: str(first, 'team'),
    opponent: str(first, 'opponent'),
    position: str(first, 'position'),
    projPoints,
    projShots,
    mlPoints,
    mlShots,
    pssi: maxPpsi,
    sssi: maxGsai,
    pssiGrade: bestGrade,
    sssiGrade: bestGrade,
    pointsFloor,
    pointsMedian: projPoints,
    pointsCeiling,
    shotsFloor,
    shotsMedian: projShots,
    shotsCeiling,
    confidence: normalizeConfidence(confRaw),
    signal: signalParts.join(' · '),
    line,
  };
}

function normalizeSkater(raw: Record<string, unknown>): NHLSkater {
  const market = str(raw, 'market').toLowerCase();
  const pv = num(raw, 'projected_value');
  const mlProj = num(raw, 'ml_projection');
  const shotsMarket =
    market.includes('shot') ||
    market.includes('sog') ||
    market === 'shots';
  const gameId = str(raw, 'game_id');
  const pname = str(raw, 'player_name', 'name');
  const id =
    str(raw, 'player_id', 'id') ||
    (gameId && pname ? `${gameId}-${pname}-${market}` : '');
  return {
    id,
    name: pname || 'Unknown',
    team: str(raw, 'team'),
    opponent: str(raw, 'opponent'),
    position: str(raw, 'position'),
    projPoints: shotsMarket ? 0 : pv,
    projShots: shotsMarket ? pv : 0,
    mlPoints: shotsMarket ? 0 : mlProj,
    mlShots: shotsMarket ? mlProj : 0,
    pssi: num(raw, 'ppsi_score', 'pssi'),
    sssi: num(raw, 'gsai_score', 'sssi'),
    pssiGrade: str(raw, 'grade') || '--',
    sssiGrade: str(raw, 'grade') || '--',
    pointsFloor: num(raw, 'sim_p5_points', 'sim_p5'),
    pointsMedian: shotsMarket ? 0 : pv,
    pointsCeiling: num(raw, 'sim_p95_points', 'sim_p95'),
    shotsFloor: num(raw, 'sim_p5_shots'),
    shotsMedian: shotsMarket ? pv : 0,
    shotsCeiling: num(raw, 'sim_p95_shots', 'sim_p95'),
    confidence: normalizeConfidence(
      raw.confidence ?? raw.ml_signal ?? raw.signal_tag,
    ),
    signal: str(raw, 'ml_signal', 'signal_tag'),
    line: numOrUndef(raw, 'prop_line'),
  };
}

export function getNHLPlayersToday(): Promise<FallbackResult<NHLAxiomResponse>> {
  return withFallback<NHLAxiomResponse>(
    async () => {
      const raw = await axiomGet<unknown>('/nhl/players/today');
      const data =
        raw != null && typeof raw === 'object' && !Array.isArray(raw)
          ? (raw as Record<string, unknown>)
          : null;
      if (!data) {
        return {
          goalies: [],
          skaters: [],
          date: '',
          signalsToday: 0,
          totalRanked: 0,
          dataStatus: 'processing',
        };
      }
      const goaliesRaw = data.goalies;
      const skatersRaw = data.skaters;
      const goalies = Array.isArray(goaliesRaw)
        ? goaliesRaw.map((row) =>
            normalizeGoalie(
              row && typeof row === 'object'
                ? (row as Record<string, unknown>)
                : {},
            ),
          )
        : [];
      let skaters: NHLSkater[] = [];
      if (Array.isArray(skatersRaw)) {
        const byPlayer = new Map<string, Record<string, unknown>[]>();
        for (const row of skatersRaw) {
          if (!row || typeof row !== 'object') continue;
          const r = row as Record<string, unknown>;
          const key = groupKeyNhlSkater(r);
          const list = byPlayer.get(key) ?? [];
          list.push(r);
          byPlayer.set(key, list);
        }
        skaters = [...byPlayer.values()].map(mergeNhlSkaterRows);
      }
      const gc = Number(data.goalie_count ?? 0) || 0;
      const sc = Number(data.skater_count ?? 0) || 0;
      const rawDs = data['data_status'];
      const lowered =
        typeof rawDs === 'string' ? rawDs.toLowerCase().trim() : '';
      const dataStatus: 'ready' | 'processing' | undefined =
        lowered === 'processing'
          ? 'processing'
          : lowered === 'ready'
            ? 'ready'
            : undefined;
      const msgRaw = data.message;
      let message: string | undefined;
      if (typeof msgRaw === 'string') {
        message = msgRaw;
      } else if (msgRaw != null) {
        message = String(msgRaw);
      }
      const out: NHLAxiomResponse = {
        goalies,
        skaters,
        date: typeof data.date === 'string' ? data.date : '',
        signalsToday: gc,
        totalRanked: sc,
      };
      if (dataStatus !== undefined) out.dataStatus = dataStatus;
      if (message !== undefined && message !== '') out.message = message;
      return out;
    },
    {
      goalies: [],
      skaters: [],
      date: '',
      signalsToday: 0,
      totalRanked: 0,
      dataStatus: 'processing',
    },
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
