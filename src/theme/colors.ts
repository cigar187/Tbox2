export const Colors = {
  background: '#030308',
  surface: '#06060f',
  elevated: '#0a0a16',
  card: 'rgba(12, 14, 28, 0.94)',
  cardBorder: 'rgba(212, 184, 120, 0.09)',
  cardBorderActive: 'rgba(228, 201, 106, 0.42)',
  cardSelectedGlow: 'rgba(228, 201, 106, 0.14)',
  gold: '#D4B878',
  goldBright: '#F0D9A0',
  goldDim: 'rgba(212, 184, 120, 0.45)',
  goldGlow: 'rgba(212, 184, 120, 0.12)',
  danger: '#FF3344',
  dangerDim: 'rgba(255, 51, 68, 0.5)',
  dangerGlow: 'rgba(255, 51, 68, 0.1)',
  safe: '#00E5A0',
  safeDim: 'rgba(0, 229, 160, 0.5)',
  safeGlow: 'rgba(0, 229, 160, 0.1)',
  warning: '#FFB020',
  warningDim: 'rgba(255, 176, 32, 0.5)',
  warningGlow: 'rgba(255, 176, 32, 0.1)',
  textPrimary: '#FFFFFF',
  textSecondary: '#A8A4A0',
  textMuted: 'rgba(168, 164, 160, 0.35)',
  textGold: '#C9A84C',
  hudBorder: 'rgba(201, 168, 76, 0.06)',
  gridLine: 'rgba(201, 168, 76, 0.03)',
  frostedGlass: 'rgba(255, 255, 255, 0.03)',
  frostedGlassBorder: 'rgba(255, 255, 255, 0.05)',
  tabBar: 'rgba(5, 5, 12, 0.98)',
  tabBarBorder: 'rgba(212, 184, 120, 0.07)',
  ambientTop: 'rgba(212, 184, 120, 0.04)',
  ambientRadial: 'rgba(80, 60, 120, 0.06)',
  mlbAccent: '#D4B878',
  nhlAccent: '#5EB8FF',
  nflAccent: '#FF6B35',
  nbaAccent: '#C84B31',
  soccerAccent: '#4CAF7D',
};

export type RiskLevel = 'SAFE' | 'WATCH' | 'DANGER' | 'TILT';

export const riskColors: Record<RiskLevel, string> = {
  SAFE: Colors.safe,
  WATCH: Colors.warning,
  DANGER: Colors.danger,
  TILT: Colors.danger,
};

export function getRiskLevel(score: number): RiskLevel {
  if (score <= 30) return 'SAFE';
  if (score <= 60) return 'WATCH';
  if (score <= 80) return 'DANGER';
  return 'TILT';
}

export function getRiskColor(score: number): string {
  return riskColors[getRiskLevel(score)];
}

/** Ring on the tilt dial — pure risk bands, same for every leg. */
export function getLegBorderColor(score: number): string {
  if (!Number.isFinite(score)) {
    return Colors.cardBorder;
  }
  if (score < 30) {
    return Colors.safe;
  }
  if (score <= 40) {
    return Colors.warning;
  }
  if (score <= 60) {
    return Colors.dangerDim;
  }
  if (score <= 80) {
    return Colors.danger;
  }
  return Colors.danger;
}

export type Sport = 'MLB' | 'NHL' | 'NFL' | 'NBA' | 'SOCCER';

export function getSportAccent(sport: Sport): string {
  switch (sport) {
    case 'MLB':
      return Colors.mlbAccent;
    case 'NHL':
      return Colors.nhlAccent;
    case 'NFL':
      return Colors.nflAccent;
    case 'NBA':
      return Colors.nbaAccent;
    case 'SOCCER':
      return Colors.soccerAccent;
    default:
      return Colors.gold;
  }
}
