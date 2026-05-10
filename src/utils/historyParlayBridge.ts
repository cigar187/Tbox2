import {ParlayLeg} from '../data/types';
import {PitcherWarning, BookShieldPitcher} from '../api/axiomAPI';

export interface BuiltIntelProp {
  type: string;
  line: number;
}

/** Synthetic prop rows derived from a Tread Carefully warning (MLB). */
export function buildPropsFromWarning(w: PitcherWarning): BuiltIntelProp[] {
  return [
    {type: 'STRIKEOUTS', line: w.flrK},
    {type: 'HITS ALLOWED', line: w.flrH},
  ].filter(p => p.line > 0);
}

/** Synthetic prop rows derived from a Book Shield row (MLB). */
export function buildPropsFromShield(b: BookShieldPitcher): BuiltIntelProp[] {
  return [
    {type: 'STRIKEOUTS', line: b.kssi > 40 ? 4.5 : 3.5},
    {type: 'HITS ALLOWED', line: b.hssi > 50 ? 5.5 : 4.5},
  ];
}

export function isLegActive(
  legs: ParlayLeg[],
  playerName: string,
  propType: string,
  direction: 'OVER' | 'UNDER',
): boolean {
  return legs.some(
    l =>
      l.playerName === playerName &&
      l.propType === propType &&
      l.direction === direction,
  );
}
