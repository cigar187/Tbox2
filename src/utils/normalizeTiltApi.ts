import type {ParlayLeg, RiskFactor, TiltResult} from '../data/types';
import {parseTiltScore} from './tiltScore';

function mapRiskFactors(raw: unknown): RiskFactor[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.map(item => {
    if (!item || typeof item !== 'object') {
      return {label: '', description: '', contribution: 0};
    }
    const o = item as Record<string, unknown>;
    return {
      label: String(o.label ?? ''),
      description: String(o.description ?? ''),
      contribution: Number(o.contribution ?? 0) || 0,
    };
  });
}

function riskLevelFromScore(score: number): TiltResult['riskLevel'] {
  if (score <= 30) return 'SAFE';
  if (score <= 60) return 'WATCH';
  if (score <= 80) return 'DANGER';
  return 'TILT';
}

function coerceRiskLevel(
  raw: unknown,
  tiltScore: number,
): TiltResult['riskLevel'] {
  const s = String(raw ?? '')
    .toUpperCase()
    .trim();
  if (
    s === 'SAFE' ||
    s === 'WATCH' ||
    s === 'DANGER' ||
    s === 'TILT'
  ) {
    return s;
  }
  return riskLevelFromScore(tiltScore);
}

function coerceAction(raw: unknown): TiltResult['action'] {
  const s = String(raw ?? '')
    .toUpperCase()
    .trim();
  if (s === 'KEEP' || s === 'SWAP' || s === 'REMOVE') {
    return s;
  }
  return 'KEEP';
}

/**
 * Turns whatever JSON `/v1/score-leg` returns into our TiltResult so UI always gets a numeric score.
 */
export function normalizeTiltResultFromApi(
  data: unknown,
  legId: string,
): TiltResult | null {
  if (data == null || typeof data !== 'object' || Array.isArray(data)) {
    return null;
  }

  const root = data as Record<string, unknown>;
  const candidates: Record<string, unknown>[] = [root];
  if (
    root.data != null &&
    typeof root.data === 'object' &&
    !Array.isArray(root.data)
  ) {
    candidates.push(root.data as Record<string, unknown>);
  }

  for (const obj of candidates) {
    const tiltScore = parseTiltScore(
      obj.tiltScore ?? obj.tilt_score ?? obj.score ?? obj.tilt,
    );
    if (tiltScore == null) {
      continue;
    }

    const id = String(obj.legId ?? obj.leg_id ?? legId);
    const alt = parseTiltScore(
      obj.alternativeScore ?? obj.alternative_score,
    );

    return {
      legId: id,
      tiltScore,
      riskLevel: coerceRiskLevel(
        obj.riskLevel ?? obj.risk_level,
        tiltScore,
      ),
      action: coerceAction(obj.action),
      reason:
        typeof obj.reason === 'string'
          ? obj.reason
          : String(obj.reason ?? ''),
      riskFactors: mapRiskFactors(obj.riskFactors ?? obj.risk_factors),
      alternativeProp:
        typeof obj.alternativeProp === 'string'
          ? obj.alternativeProp
          : typeof obj.alternative_prop === 'string'
            ? obj.alternative_prop
            : undefined,
      alternativeScore: alt == null ? undefined : alt,
    };
  }

  return null;
}

/** Single place to read a tilt number for cards (handles snake_case API blobs already in memory). */
export function resolveDisplayTiltScore(
  result: TiltResult | undefined,
  leg: Pick<ParlayLeg, 'id' | 'tiltScore'>,
): number | null {
  const direct = parseTiltScore(result?.tiltScore ?? leg.tiltScore);
  if (direct != null) {
    return direct;
  }
  if (result != null) {
    const fixed = normalizeTiltResultFromApi(result as unknown, leg.id);
    if (fixed != null) {
      return fixed.tiltScore;
    }
  }
  return null;
}
