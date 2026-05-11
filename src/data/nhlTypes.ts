export interface NHLGoalie {
  id: string;
  name: string;
  team: string;
  opponent: string;
  projSaves: number;
  projGoalsAllowed: number;
  mlSaves: number;
  mlGoalsAllowed: number;
  sssi: number;
  gasi: number;
  sssiGrade: string;
  gasiGrade: string;
  savesFloor: number;
  savesMedian: number;
  savesCeiling: number;
  goalsFloor: number;
  goalsMedian: number;
  goalsCeiling: number;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  signal: string;
  line?: number;
  vsE1?: number;
}

export interface NHLSkater {
  id: string;
  name: string;
  team: string;
  opponent: string;
  position: string;
  projPoints: number;
  projShots: number;
  mlPoints: number;
  mlShots: number;
  pssi: number;
  sssi: number;
  pssiGrade: string;
  sssiGrade: string;
  pointsFloor: number;
  pointsMedian: number;
  pointsCeiling: number;
  shotsFloor: number;
  shotsMedian: number;
  shotsCeiling: number;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  signal: string;
  line?: number;
}

export interface NHLAxiomResponse {
  goalies: NHLGoalie[];
  skaters: NHLSkater[];
  date: string;
  signalsToday: number;
  totalRanked: number;
  dataStatus?: 'ready' | 'processing';
  message?: string;
}
