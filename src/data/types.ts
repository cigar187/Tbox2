export type Sport = 'MLB' | 'NHL' | 'NFL' | 'NBA' | 'SOCCER';

export interface ParlayLeg {
  id: string;
  sport: Sport;
  playerName: string;
  team: string;
  opponent: string;
  propType: string;
  line: number;
  direction: 'OVER' | 'UNDER';
  tiltScore: number | null;
  riskFactors: RiskFactor[];
  /** Axiom-style intel when the leg was added from History — used if tilt API has no score yet. */
  intelKssi?: number;
  intelHssi?: number;
}

export interface RiskFactor {
  label: string;
  description: string;
  contribution: number;
}

export interface TiltResult {
  legId: string;
  tiltScore: number;
  riskLevel: 'SAFE' | 'WATCH' | 'DANGER' | 'TILT';
  action: 'KEEP' | 'SWAP' | 'REMOVE';
  reason: string;
  riskFactors: RiskFactor[];
  alternativeProp?: string;
  alternativeScore?: number;
}

export interface ParlayReport {
  legs: TiltResult[];
  weakLinkId: string | null;
  parlayGrade: string;
  combinedWinProbability: number;
  improvedProbability: number | null;
  recommendation: string;
}

export interface PlayerOption {
  id: string;
  name: string;
  team: string;
  sport: Sport;
  opponent?: string;
  props: PropOption[];
}

export interface PropOption {
  type: string;
  line: number;
}
