export interface NFLQuarterback {
  id: string;
  name: string;
  team: string;
  opponent: string;
  projPassYards: number;
  projTDs: number;
  projCompletions: number;
  mlPassYards: number;
  mlTDs: number;
  mlCompletions: number;
  pysi: number;
  tdsi: number;
  pysiGrade: string;
  tdsiGrade: string;
  passYardsFloor: number;
  passYardsMedian: number;
  passYardsCeiling: number;
  tdFloor: number;
  tdMedian: number;
  tdCeiling: number;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  signal: string;
  passYardsLine?: number;
  tdLine?: number;
  vsE1PassYards?: number;
  vsE1TDs?: number;
}

export interface NFLSkillPlayer {
  id: string;
  name: string;
  team: string;
  opponent: string;
  position: 'WR' | 'RB' | 'TE';
  projRecYards: number;
  projRushYards: number;
  projReceptions: number;
  mlRecYards: number;
  mlRushYards: number;
  mlReceptions: number;
  rysi: number;
  rrsi: number;
  rysiGrade: string;
  rrsiGrade: string;
  recYardsFloor: number;
  recYardsMedian: number;
  recYardsCeiling: number;
  rushYardsFloor: number;
  rushYardsMedian: number;
  rushYardsCeiling: number;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  signal: string;
  line?: number;
  vsE1RecYards?: number;
  vsE1RushYards?: number;
}

export interface NFLAxiomResponse {
  quarterbacks: NFLQuarterback[];
  skillPlayers: NFLSkillPlayer[];
  date: string;
  signalsToday: number;
  totalRanked: number;
  isOffseason: boolean;
  offseasonMessage?: string;
}
