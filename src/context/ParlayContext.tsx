import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useCallback,
  useEffect,
} from 'react';
import {Animated} from 'react-native';
import {ParlayLeg, TiltResult, ParlayReport, Sport} from '../data/types';
import {API} from '../api/tiltAPI';
import {normalizeParlayMatchup} from '../utils/parlayMatchup';
import {buildFallbackTiltFromIntel} from '../utils/intelTiltEstimate';
import {normalizeTiltResultFromApi} from '../utils/normalizeTiltApi';

export type IntelScoresPayload = {kssi: number; hssi: number};

function intelFields(
  intel?: IntelScoresPayload,
): Pick<ParlayLeg, 'intelKssi' | 'intelHssi'> | undefined {
  if (!intel) {
    return undefined;
  }
  return {intelKssi: intel.kssi, intelHssi: intel.hssi};
}

interface ParlayContextValue {
  legs: ParlayLeg[];
  liveScores: Record<string, TiltResult>;
  report: ParlayReport | null;
  simming: boolean;
  scanPhase: string;
  scanProgress: number;
  currentAngle: number;
  levelAngle: Animated.Value;
  addLeg: (
    playerName: string,
    team: string,
    opponent: string,
    sport: Sport,
    propType: string,
    line: number,
    direction: 'OVER' | 'UNDER',
  ) => void;
  toggleLeg: (
    playerName: string,
    team: string,
    opponent: string,
    sport: Sport,
    propType: string,
    line: number,
    direction: 'OVER' | 'UNDER',
    intel?: IntelScoresPayload,
  ) => void;
  removeLeg: (id: string) => void;
  setLegDirection: (id: string, direction: 'OVER' | 'UNDER') => void;
  runSim: () => Promise<void>;
  clearAll: () => void;
}

const ParlayContext = createContext<ParlayContextValue | null>(null);

let legCounter = 0;

function samePropSlot(
  a: ParlayLeg,
  playerName: string,
  team: string,
  opponent: string,
  sport: Sport,
  propType: string,
  line: number,
) {
  return (
    a.playerName === playerName &&
    normalizeParlayMatchup(a.team) === normalizeParlayMatchup(team) &&
    normalizeParlayMatchup(a.opponent) === normalizeParlayMatchup(opponent) &&
    a.sport === sport &&
    a.propType === propType &&
    a.line === line
  );
}

export function ParlayProvider({children}: {children: React.ReactNode}) {
  const [legs, setLegs] = useState<ParlayLeg[]>([]);
  const [liveScores, setLiveScores] = useState<Record<string, TiltResult>>(
    {},
  );
  const [report, setReport] = useState<ParlayReport | null>(null);
  const [simming, setSimming] = useState(false);
  const [scanPhase, setScanPhase] = useState('');
  const [scanProgress, setScanProgress] = useState(0);
  const [currentAngle, setCurrentAngle] = useState(0);
  const levelAngle = useRef(new Animated.Value(0)).current;
  const legsRef = useRef<ParlayLeg[]>([]);

  const updateAngle = useCallback(
    (updatedLegs: ParlayLeg[], scores: Record<string, TiltResult>) => {
      if (updatedLegs.length === 0) {
        setCurrentAngle(0);
        Animated.spring(levelAngle, {
          toValue: 0,
          friction: 8,
          tension: 40,
          useNativeDriver: false,
        }).start();
        return;
      }
      const tiltScores = updatedLegs.map(l => scores[l.id]?.tiltScore ?? 35);
      const avg = tiltScores.reduce((a, b) => a + b, 0) / tiltScores.length;
      const max = Math.max(...tiltScores);
      const blended = avg * 0.6 + max * 0.4;
      const angle = Math.min(Math.round(blended), 100);
      setCurrentAngle(angle);
      Animated.spring(levelAngle, {
        toValue: angle,
        friction: 8,
        tension: 40,
        useNativeDriver: false,
      }).start();
    },
    [levelAngle],
  );

  const scoreLegAfterAdd = useCallback(
    (newLeg: ParlayLeg) => {
      void (async () => {
        const result = await API.scoreLeg(newLeg);
        const normalized = result.data
          ? normalizeTiltResultFromApi(result.data, newLeg.id)
          : null;
        if (normalized) {
          setLiveScores(prev => {
            const next = {...prev, [newLeg.id]: normalized};
            updateAngle(legsRef.current, next);
            return next;
          });
        } else {
          const fallback = buildFallbackTiltFromIntel(newLeg);
          if (fallback) {
            setLiveScores(prev => {
              const next = {...prev, [newLeg.id]: fallback};
              updateAngle(legsRef.current, next);
              return next;
            });
          }
        }
      })();
    },
    [updateAngle],
  );

  useEffect(() => {
    legsRef.current = legs;
    updateAngle(legs, liveScores);
  }, [legs, liveScores, updateAngle]);

  const addLeg = useCallback(
    (
      playerName: string,
      team: string,
      opponent: string,
      sport: Sport,
      propType: string,
      line: number,
      direction: 'OVER' | 'UNDER',
    ) => {
      setReport(null);
      const id = `leg-${++legCounter}`;
      const nextLeg: ParlayLeg = {
        id,
        playerName,
        team: normalizeParlayMatchup(team),
        opponent: normalizeParlayMatchup(opponent),
        sport,
        propType,
        line,
        direction,
        tiltScore: null,
        riskFactors: [],
      };
      setLegs(prev => {
        const next = [...prev, nextLeg];
        legsRef.current = next;
        return next;
      });
      scoreLegAfterAdd(nextLeg);
    },
    [scoreLegAfterAdd],
  );

  const toggleLeg = useCallback(
    (
      playerName: string,
      team: string,
      opponent: string,
      sport: Sport,
      propType: string,
      line: number,
      direction: 'OVER' | 'UNDER',
      intel?: IntelScoresPayload,
    ) => {
      setReport(null);
      let legToScore: ParlayLeg | null = null;

      setLegs(prev => {
        const idx = prev.findIndex(l =>
          samePropSlot(l, playerName, team, opponent, sport, propType, line),
        );

        if (idx >= 0) {
          const existing = prev[idx];
          if (existing.direction === direction) {
            const removedId = existing.id;
            const next = prev.filter((_, i) => i !== idx);
            legsRef.current = next;
            setLiveScores(s => {
              const {[removedId]: _removed, ...rest} = s;
              return rest;
            });
            return next;
          }
          const updated: ParlayLeg = {
            ...existing,
            direction,
            tiltScore: null,
            riskFactors: [],
            ...intelFields(intel),
          };
          legToScore = updated;
          const next = prev.map((l, i) => (i === idx ? updated : l));
          legsRef.current = next;
          return next;
        }

        const id = `leg-${++legCounter}`;
        const nextLeg: ParlayLeg = {
          id,
          playerName,
          team: normalizeParlayMatchup(team),
          opponent: normalizeParlayMatchup(opponent),
          sport,
          propType,
          line,
          direction,
          tiltScore: null,
          riskFactors: [],
          ...intelFields(intel),
        };
        const added = [...prev, nextLeg];
        legsRef.current = added;
        legToScore = nextLeg;
        return added;
      });

      if (legToScore) {
        scoreLegAfterAdd(legToScore);
      }
    },
    [scoreLegAfterAdd],
  );

  const removeLeg = useCallback((id: string) => {
    setReport(null);
    setLegs(prev => {
      const next = prev.filter(l => l.id !== id);
      legsRef.current = next;
      return next;
    });
    setLiveScores(s => {
      const {[id]: _removed, ...rest} = s;
      return rest;
    });
  }, []);

  const setLegDirection = useCallback(
    (id: string, direction: 'OVER' | 'UNDER') => {
      setReport(null);
      let updated: ParlayLeg | null = null;
      setLegs(prev => {
        const leg = prev.find(l => l.id === id);
        if (!leg || leg.direction === direction) {
          return prev;
        }
        updated = {...leg, direction, tiltScore: null, riskFactors: []};
        const next = prev.map(l => (l.id === id ? updated! : l));
        legsRef.current = next;
        return next;
      });
      if (updated) {
        scoreLegAfterAdd(updated);
      }
    },
    [scoreLegAfterAdd],
  );

  const runSim = useCallback(async () => {
    const snapshot = legsRef.current;
    if (snapshot.length === 0) {
      setReport(null);
      setScanPhase('');
      setScanProgress(0);
      return;
    }

    setSimming(true);
    setReport(null);
    setScanProgress(0);
    setScanPhase('Warming up…');

    try {
      const scored: Record<string, TiltResult> = {};
      let i = 0;
      for (const leg of snapshot) {
        setScanPhase(`Scoring leg ${i + 1} of ${snapshot.length}…`);
        setScanProgress(Math.round(((i + 0.45) / snapshot.length) * 70));
        const result = await API.scoreLeg(leg);
        const normalized = result.data
          ? normalizeTiltResultFromApi(result.data, leg.id)
          : null;
        if (normalized) {
          scored[leg.id] = normalized;
        } else {
          const fb = buildFallbackTiltFromIntel(leg);
          if (fb) {
            scored[leg.id] = fb;
          }
        }
        i += 1;
      }

      setLiveScores(prev => ({...prev, ...scored}));

      const patchedLegs = snapshot.map(l => {
        const tr = scored[l.id];
        if (!tr) return l;
        return {
          ...l,
          tiltScore: tr.tiltScore,
          riskFactors: tr.riskFactors,
        };
      });
      setLegs(patchedLegs);
      legsRef.current = patchedLegs;

      setScanPhase('Building parlay report…');
      setScanProgress(88);

      const parlayRes = await API.scoreParlay(patchedLegs);
      if (parlayRes.data) setReport(parlayRes.data);

      setScanProgress(100);
      setScanPhase('Done');
    } finally {
      setSimming(false);
    }
  }, []);

  const clearAll = useCallback(() => {
    setLegs([]);
    setLiveScores({});
    setReport(null);
    setScanPhase('');
    setScanProgress(0);
    setSimming(false);
    setCurrentAngle(0);
    legsRef.current = [];
    Animated.spring(levelAngle, {
      toValue: 0,
      friction: 8,
      tension: 40,
      useNativeDriver: false,
    }).start();
  }, [levelAngle]);

  const value: ParlayContextValue = {
    legs,
    liveScores,
    report,
    simming,
    scanPhase,
    scanProgress,
    currentAngle,
    levelAngle,
    addLeg,
    toggleLeg,
    removeLeg,
    setLegDirection,
    runSim,
    clearAll,
  };

  return (
    <ParlayContext.Provider value={value}>{children}</ParlayContext.Provider>
  );
}

export function useParlay() {
  const ctx = useContext(ParlayContext);
  if (!ctx) {
    throw new Error('useParlay must be used inside ParlayProvider');
  }
  return ctx;
}
