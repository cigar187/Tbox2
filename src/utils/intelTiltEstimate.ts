import {ParlayLeg, TiltResult} from '../data/types';

function riskLevelFromScore(score: number): TiltResult['riskLevel'] {
  if (score <= 30) return 'SAFE';
  if (score <= 60) return 'WATCH';
  if (score <= 80) return 'DANGER';
  return 'TILT';
}

/** Pick a 0–100-style tilt from Axiom KSSI / HSSI based on prop type. */
export function deriveTiltScoreFromIntel(leg: ParlayLeg): number | null {
  const k = leg.intelKssi;
  const h = leg.intelHssi;
  if ((k == null || k <= 0) && (h == null || h <= 0)) {
    return null;
  }
  const t = leg.propType.toUpperCase();
  let raw: number;
  if (t.includes('STRIKEOUT')) {
    raw =
      k != null && k > 0
        ? k
        : h != null && h > 0
          ? h
          : ((k ?? 0) + (h ?? 0)) / 2;
  } else if (t.includes('HIT')) {
    raw =
      h != null && h > 0
        ? h
        : k != null && k > 0
          ? k
          : ((k ?? 0) + (h ?? 0)) / 2;
  } else {
    raw = ((k ?? 0) + (h ?? 0)) / 2;
  }
  if (!Number.isFinite(raw) || raw <= 0) {
    return null;
  }
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function buildFallbackTiltFromIntel(leg: ParlayLeg): TiltResult | null {
  const tiltScore = deriveTiltScoreFromIntel(leg);
  if (tiltScore == null) {
    return null;
  }
  return {
    legId: leg.id,
    tiltScore,
    riskLevel: riskLevelFromScore(tiltScore),
    action: 'KEEP',
    reason: 'Shown from History intel until full tilt scoring is available.',
    riskFactors: [],
  };
}
