import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Colors, getSportAccent} from '../theme/colors';
import {Typography} from '../theme/typography';
import {Spacing, Radius, BorderWidth} from '../theme/spacing';
import {Sport} from '../data/types';
import {useSport} from '../context/SportContext';
import {
  getPitchersToday,
  getNHLPlayersToday,
  getNFLQBsToday,
  AxiomPitcher,
} from '../api/axiomAPI';
import {NHLAxiomResponse} from '../data/nhlTypes';
import {NFLAxiomResponse} from '../data/nflTypes';
import {formatMonthDay} from '../utils/dateTime';
import {API} from '../api/tiltAPI';
import {
  nhlIntelRowMatchesTonight,
  nhlTonightSlateFromBrain,
  mergeNhlTonightSlates,
  type NhlTonightSlate,
} from '../utils/nhlTonightSlate';

function fmtFixed(n: number | null | undefined, digits: number): string {
  if (n == null || typeof n !== 'number' || Number.isNaN(n)) {
    return '—';
  }
  return n.toFixed(digits);
}

function txt(s: string | null | undefined, fallback = '—'): string {
  if (s == null || s === '') return fallback;
  return s;
}

const TABS: {sport: Sport; label: string; live: boolean}[] = [
  {sport: 'MLB' as Sport, label: 'MLB', live: true},
  {sport: 'NHL' as Sport, label: 'NHL', live: true},
  {sport: 'NFL' as Sport, label: 'NFL', live: false},
  {sport: 'SOCCER' as Sport, label: 'SOCCER', live: false},
];

export default function AxiomScreen() {
  const {axiomSport, setAxiomSport} = useSport();
  const [pitchers, setPitchers] = useState<AxiomPitcher[]>([]);
  const [signals, setSignals] = useState(0);
  const [ranked, setRanked] = useState(0);
  const [mlbDate, setMlbDate] = useState('');
  const [nhl, setNhl] = useState<NHLAxiomResponse | null>(null);
  const [nhlSlateBrain, setNhlSlateBrain] = useState<NhlTonightSlate>({
    ok: false,
    matchups: new Set(),
    games: [],
    brainError: 'Not loaded.',
  });
  const [nfl, setNfl] = useState<NFLAxiomResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [expandedCard, setExpandedCard] = useState<string | null>(null);

  useEffect(() => {
    setExpandedCard(null);
  }, [axiomSport, refreshKey]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setError(null);
      setLoading(true);
      setPitchers([]);
      setSignals(0);
      setRanked(0);
      setMlbDate('');
      setNhl(null);
      setNhlSlateBrain({
        ok: false,
        matchups: new Set(),
        games: [],
        brainError: 'Not loaded.',
      });
      setNfl(null);

      if (axiomSport === 'SOCCER') {
        setLoading(false);
        return;
      }

      if (axiomSport === 'MLB') {
        const result = await getPitchersToday();
        if (cancelled) return;
        if (!result.fromFallback && result.data) {
          setPitchers(result.data.pitchers);
          setSignals(result.data.signalsToday);
          setRanked(result.data.totalRanked);
          setMlbDate(result.data.date);
        } else {
          setError(result.error ?? 'Could not load pitchers.');
        }
        setLoading(false);
        return;
      }

      if (axiomSport === 'NHL') {
        const [intel, playersResult] = await Promise.all([
          getNHLPlayersToday(),
          API.getPlayers('NHL'),
        ]);
        if (cancelled) return;
        console.log(
          'BRAIN NHL PLAYERS:',
          JSON.stringify(playersResult.data?.slice(0, 2)),
        );
        const brainSlate = nhlTonightSlateFromBrain(playersResult);
        if (intel.data) {
          setNhl(intel.data);
          setNhlSlateBrain(mergeNhlTonightSlates(brainSlate, intel.data));
          setError(null);
        } else {
          setNhlSlateBrain(brainSlate);
          setError(intel.error ?? 'Could not load NHL data.');
        }
        setLoading(false);
        return;
      }

      if (axiomSport === 'NFL') {
        const result = await getNFLQBsToday();
        if (cancelled) return;
        if (!result.fromFallback && result.data) {
          setNfl(result.data);
        } else {
          setError(result.error ?? 'Could not load NFL data.');
        }
        setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [axiomSport, refreshKey]);

  const accent = getSportAccent(axiomSport);

  let body: React.ReactNode = null;

  if (axiomSport === 'SOCCER') {
    body = (
      <View style={styles.centered}>
        <Text style={styles.emptyIcon}>⚽</Text>
        <Text style={styles.emptyTitle}>SOCCER · COMING SOON</Text>
        <Text style={styles.emptySub}>
          Axiom soccer signals are not wired in this build yet.
        </Text>
      </View>
    );
  } else if (loading) {
    body = (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={accent} />
        <Text style={styles.loadingText}>LOADING {axiomSport}…</Text>
      </View>
    );
  } else if (error) {
    body = (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity onPress={() => setRefreshKey(k => k + 1)}>
          <Text style={styles.retry}>TAP TO RETRY</Text>
        </TouchableOpacity>
      </View>
    );
  } else if (axiomSport === 'MLB') {
    body = (
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statVal}>{signals}</Text>
            <Text style={styles.statLab}>SIGNALS</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statVal}>{ranked}</Text>
            <Text style={styles.statLab}>RANKED</Text>
          </View>
          {mlbDate ? (
            <View style={styles.stat}>
              <Text style={[styles.statVal, styles.statValSmall]}>{mlbDate}</Text>
              <Text style={styles.statLab}>API DATE</Text>
            </View>
          ) : null}
        </View>

        {pitchers.map((p, i) => {
          const cardKey = `pitcher-${i}`;
          const isExpanded = expandedCard === cardKey;
          return (
            <TouchableOpacity
              key={p.id ?? cardKey}
              style={styles.card}
              onPress={() => setExpandedCard(isExpanded ? null : cardKey)}
              activeOpacity={0.85}>
              <View style={styles.cardHeader}>
                <Text style={styles.playerName}>{p.name}</Text>
                <View style={styles.pillRow}>
                  {p.productTags?.slice(0, 2).map((tag, tidx) => (
                    <View
                      key={tidx}
                      style={[
                        styles.signalPill,
                        {
                          borderColor:
                            tag === 'HOT'
                              ? Colors.safe
                              : tag === 'NEUTRAL'
                                ? Colors.textMuted
                                : accent,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.signalText,
                          {
                            color:
                              tag === 'HOT'
                                ? Colors.safe
                                : tag === 'NEUTRAL'
                                  ? Colors.textMuted
                                  : accent,
                          },
                        ]}>
                        {tag}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              <Text style={styles.matchupLine}>
                <Text style={styles.teamBadge}>{txt(p.team)}</Text>
                {'  VS  '}
                {txt(p.opponent)}
              </Text>
              {p.platoonAdvantage ? (
                <Text style={styles.platoonText}>
                  ⚡ {p.platoonAdvantage}
                </Text>
              ) : null}

              <View style={styles.statsCompactRow}>
                <View style={styles.statCompact}>
                  <Text style={styles.projLabel}>PROJ H</Text>
                  <Text style={styles.projValue}>
                    {fmtFixed(p.projHits, 1)}
                  </Text>
                </View>
                <View style={styles.statCompact}>
                  <Text style={styles.projLabel}>PROJ K</Text>
                  <Text style={styles.projValue}>
                    {fmtFixed(p.projKs, 1)}
                  </Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statCompact}>
                  <Text style={styles.projLabel}>ML H</Text>
                  <Text style={[styles.projValue, {color: Colors.gold}]}>
                    {fmtFixed(p.mlHits, 1)}
                  </Text>
                </View>
                <View style={styles.statCompact}>
                  <Text style={styles.projLabel}>ML K</Text>
                  <Text style={[styles.projValue, {color: Colors.gold}]}>
                    {fmtFixed(p.mlKs, 1)}
                  </Text>
                </View>
                <View style={styles.gradeStack}>
                  <Text style={styles.gradeSmall}>{txt(p.hssiGrade)}</Text>
                  <Text style={styles.gradeSmall}>{txt(p.kssiGrade)}</Text>
                </View>
              </View>

              {isExpanded ? (
                <View style={styles.simRangeBlock}>
                  <Text style={styles.simRangeTitle}>SIM RANGE</Text>
                  <View style={styles.simRangeRow}>
                    <View style={styles.simRangeCol}>
                      <Text style={styles.simRangeHeader}>HITS SIM</Text>
                      <View style={styles.simRangeItem}>
                        <Text style={styles.simRangeLabel}>FLOOR</Text>
                        <Text style={styles.simRangeValue}>
                          {fmtFixed(p.hitsFloor, 1)}
                        </Text>
                      </View>
                      <View style={styles.simRangeItem}>
                        <Text style={styles.simRangeLabel}>MEDIAN</Text>
                        <Text style={[styles.simRangeValue, {color: Colors.gold}]}>
                          {fmtFixed(p.hitsMedian, 1)}
                        </Text>
                      </View>
                      <View style={styles.simRangeItem}>
                        <Text style={styles.simRangeLabel}>CEILING</Text>
                        <Text style={styles.simRangeValue}>
                          {fmtFixed(p.hitsCeiling, 1)}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.simDivider} />
                    <View style={styles.simRangeCol}>
                      <Text style={styles.simRangeHeader}>K SIM</Text>
                      <View style={styles.simRangeItem}>
                        <Text style={styles.simRangeLabel}>FLOOR</Text>
                        <Text style={styles.simRangeValue}>
                          {fmtFixed(p.ksFloor, 1)}
                        </Text>
                      </View>
                      <View style={styles.simRangeItem}>
                        <Text style={styles.simRangeLabel}>MEDIAN</Text>
                        <Text style={[styles.simRangeValue, {color: Colors.gold}]}>
                          {fmtFixed(p.ksMedian, 1)}
                        </Text>
                      </View>
                      <View style={styles.simRangeItem}>
                        <Text style={styles.simRangeLabel}>CEILING</Text>
                        <Text style={styles.simRangeValue}>
                          {fmtFixed(p.ksCeiling, 1)}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <Text style={styles.confLabel}>CONF: {txt(p.confidence)}</Text>
                </View>
              ) : null}

              <Text style={styles.expandHint}>
                {isExpanded ? '▲ HIDE' : '▼ SHOW SIM RANGE'}
              </Text>
            </TouchableOpacity>
          );
        })}

        {pitchers.length === 0 && (
          <Text style={styles.emptySub}>No pitchers listed for today.</Text>
        )}
      </ScrollView>
    );
  } else if (axiomSport === 'NHL' && nhl) {
    const nhlGoalies = (nhl.goalies ?? []).filter(row =>
      nhlIntelRowMatchesTonight(row.team, row.opponent, nhlSlateBrain),
    );
    const nhlSkaters = (nhl.skaters ?? []).filter(row =>
      nhlIntelRowMatchesTonight(row.team, row.opponent, nhlSlateBrain),
    );
    const shownSignals = nhlGoalies.length + nhlSkaters.length;
    const slateErr = nhlSlateBrain.brainError;
    body = (
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.tonightLabel}>Tonight · Build slate + tonight&apos;s Axiom games</Text>
        {nhlSlateBrain.ok && nhlSlateBrain.games.length ? (
          nhlSlateBrain.games.map(matchup => (
            <Text key={matchup} style={styles.tonightGame}>
              {matchup}
            </Text>
          ))
        ) : !slateErr ? (
          <Text style={styles.tonightError}>
            No NHL games listed for tonight right now.
          </Text>
        ) : (
          <Text style={styles.tonightError}>
            Could not load tonight's schedule{slateErr ? ` (${slateErr})` : ''}.
            Hiding stale game rows so games from other nights do not appear.
          </Text>
        )}

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statVal}>{shownSignals}</Text>
            <Text style={styles.statLab}>SIGNALS · TONIGHT</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statVal}>{shownSignals}</Text>
            <Text style={styles.statLab}>RANKED · TONIGHT</Text>
          </View>
          <View style={styles.stat}>
            <Text style={[styles.statVal, styles.statValSmall]}>
              {formatMonthDay(new Date())}
            </Text>
            <Text style={styles.statLab}>YOUR DATE</Text>
          </View>
        </View>
        <Text style={[styles.metric, {opacity: 0.75, marginBottom: Spacing.md}]}>
          Axiom server date stamp: {nhl.date || '—'} (counts above are filtered to
          tonight only)
        </Text>

        {nhl?.dataStatus === 'processing' ? (
          <View style={styles.nhlProcessingWrap}>
            <Text style={[styles.emptyIcon, {fontSize: 36}]}>◈</Text>
            <Text style={styles.emptyTitle}>SCORING IN PROGRESS</Text>
            <Text style={styles.emptySub}>
              Tonight's NHL intel is being processed.{'\n'}
              Check back shortly.
            </Text>
          </View>
        ) : (
          <>
            <Text style={styles.section}>GOALIES</Text>
            {nhlGoalies.map((g, gi) => (
              <View key={g.id ?? `g-${gi}`} style={styles.card}>
                <Text style={styles.cardName}>{txt(g.name, 'Unknown')}</Text>
                <Text style={styles.cardMeta}>
                  {txt(g.team)} vs {txt(g.opponent)} · SSSI {txt(g.sssiGrade)}
                </Text>
                <Text style={styles.metric}>
                  Proj saves {fmtFixed(g.projSaves, 1)} · GASI {fmtFixed(g.gasi, 1)}{' '}
                  ({txt(g.gasiGrade)})
                </Text>
              </View>
            ))}

            <Text style={styles.section}>SKATERS</Text>
            {nhlSkaters.map((sk, si) => (
              <View key={sk.id ?? `sk-${si}`} style={styles.card}>
                <Text style={styles.cardName}>{txt(sk.name, 'Unknown')}</Text>
                <Text style={styles.cardMeta}>
                  {txt(sk.team)} vs {txt(sk.opponent)} · {txt(sk.position, '?')}
                </Text>
                <Text style={styles.metric}>
                  PTS {fmtFixed(sk.projPoints, 1)} / SOG {fmtFixed(sk.projShots, 1)} · PSSI{' '}
                  {txt(sk.pssiGrade)}
                </Text>
              </View>
            ))}

            {nhlGoalies.length === 0 && nhlSkaters.length === 0 ? (
              <Text style={styles.emptySub}>
            {nhlSlateBrain.ok
              ? 'No ranking rows from Axiom for these games yet—scores will fill in once the server matches tonight.'
              : 'No NHL players to show after matching to tonight.'}
              </Text>
            ) : null}
          </>
        )}
      </ScrollView>
    );
  } else if (axiomSport === 'NFL' && nfl) {
    const qbs = nfl.quarterbacks ?? [];
    const skill = nfl.skillPlayers ?? [];
    body = (
      <ScrollView contentContainerStyle={styles.content}>
        {nfl.isOffseason ? (
          <View style={styles.centered}>
            <Text style={styles.emptyTitle}>NFL OFF-SEASON</Text>
            <Text style={styles.emptySub}>
              {nfl.offseasonMessage ??
                'Axiom NFL data returns when the preseason pipeline runs.'}
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.statsRow}>
              <View style={styles.stat}>
                <Text style={styles.statVal}>{nfl.signalsToday}</Text>
                <Text style={styles.statLab}>SIGNALS</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statVal}>{nfl.totalRanked}</Text>
                <Text style={styles.statLab}>RANKED</Text>
              </View>
              <View style={styles.stat}>
                <Text style={[styles.statVal, styles.statValSmall]}>{nfl.date || '—'}</Text>
                <Text style={styles.statLab}>DATE</Text>
              </View>
            </View>

            <Text style={styles.section}>QUARTERBACKS</Text>
            {qbs.map((qb, qi) => (
              <View key={qb.id ?? `qb-${qi}`} style={styles.card}>
                <Text style={styles.cardName}>{txt(qb.name, 'Unknown')}</Text>
                <Text style={styles.cardMeta}>
                  {txt(qb.team)} vs {txt(qb.opponent)}
                </Text>
                <Text style={styles.metric}>
                  Pass {fmtFixed(qb.projPassYards, 0)} yds · TDs {fmtFixed(qb.projTDs, 1)} ·{' '}
                  {txt(qb.pysiGrade)} / {txt(qb.tdsiGrade)}
                </Text>
              </View>
            ))}

            <Text style={styles.section}>SKILL</Text>
            {skill.map((sp, spi) => (
              <View key={sp.id ?? `sp-${spi}`} style={styles.card}>
                <Text style={styles.cardName}>{txt(sp.name, 'Unknown')}</Text>
                <Text style={styles.cardMeta}>
                  {txt(sp.team)} vs {txt(sp.opponent)} · {sp.position}
                </Text>
                <Text style={styles.metric}>
                  Rec {fmtFixed(sp.projRecYards, 0)} / Rush {fmtFixed(sp.projRushYards, 0)} ·{' '}
                  {txt(sp.rysiGrade)} / {txt(sp.rrsiGrade)}
                </Text>
              </View>
            ))}

            {qbs.length === 0 && skill.length === 0 && (
              <Text style={styles.emptySub}>No NFL players listed for today.</Text>
            )}
          </>
        )}
      </ScrollView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.brand}>◈ AXIOM</Text>
        <Text style={styles.dateLabel}>{formatMonthDay(new Date())}</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabStripScroll}
        contentContainerStyle={styles.tabRow}>
        {TABS.map(({sport, label, live}) => {
          const active = axiomSport === sport;
          const tabAccent = getSportAccent(sport);
          return (
            <TouchableOpacity
              key={sport}
              style={[
                styles.tab,
                active && {borderColor: tabAccent},
                active && styles.tabActive,
              ]}
              onPress={() => setAxiomSport(sport)}
              activeOpacity={0.75}>
              <View style={styles.tabInner}>
                <Text
                  style={[styles.tabText, active && {color: tabAccent}]}>
                  {label}
                </Text>
                {live ? <Text style={styles.tabLive}>LIVE</Text> : null}
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {body}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    ...Typography.h2,
    color: Colors.gold,
    letterSpacing: 4,
    fontSize: 18,
  },
  dateLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11,
  },
  /** Stops horizontal ScrollView from stretching full screen height before layout. */
  tabStripScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexGrow: 0,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  tab: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.base,
    borderColor: Colors.cardBorder,
    backgroundColor: Colors.elevated,
  },
  tabActive: {
    backgroundColor: Colors.cardSelectedGlow,
  },
  tabInner: {
    alignItems: 'center',
    gap: 2,
  },
  tabLive: {
    ...Typography.caption,
    fontSize: 8,
    letterSpacing: 1.2,
    color: Colors.safe,
  },
  tabText: {
    ...Typography.sportTab,
    color: Colors.textSecondary,
    fontSize: 11,
  },
  content: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.xxxl,
  },
  tonightLabel: {
    ...Typography.caption,
    color: Colors.gold,
    letterSpacing: 2,
    marginBottom: Spacing.sm,
  },
  tonightGame: {
    ...Typography.body,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
    fontWeight: '600',
  },
  tonightError: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginBottom: Spacing.md,
    lineHeight: 20,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  nhlProcessingWrap: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    gap: Spacing.sm,
  },
  loadingText: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginTop: Spacing.md,
  },
  errorText: {
    ...Typography.body,
    color: Colors.danger,
    textAlign: 'center',
  },
  retry: {
    ...Typography.caption,
    color: Colors.gold,
    marginTop: Spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: Spacing.lg,
  },
  stat: {alignItems: 'center'},
  statVal: {
    ...Typography.monoLarge,
    color: Colors.textPrimary,
    fontSize: 20,
  },
  statValSmall: {fontSize: 14},
  statLab: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 9,
    marginTop: 4,
  },
  section: {
    ...Typography.caption,
    color: Colors.gold,
    letterSpacing: 3,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  card: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    borderRadius: 12,
    padding: Spacing.base,
    marginBottom: Spacing.md,
    paddingVertical: Spacing.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  playerName: {
    ...Typography.bodyBold,
    color: Colors.textPrimary,
    fontSize: 17,
    fontWeight: '600',
    flex: 1,
    marginRight: Spacing.xs,
  },
  pillRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
    marginBottom: Spacing.xs,
    flexWrap: 'nowrap',
  },
  signalPill: {
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  signalText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  matchupLine: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontSize: 12,
    letterSpacing: 0.5,
    marginBottom: Spacing.xs,
  },
  platoonText: {
    ...Typography.caption,
    color: Colors.safe,
    fontSize: 10,
    marginBottom: Spacing.sm,
  },
  teamBadge: {
    ...Typography.caption,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textGold,
    letterSpacing: 0.5,
  },
  statsCompactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  statCompact: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    backgroundColor: Colors.cardBorder,
    marginHorizontal: Spacing.xs,
  },
  gradeStack: {
    flexDirection: 'column',
    justifyContent: 'center',
    gap: 2,
    paddingLeft: Spacing.xs,
  },
  gradeSmall: {
    ...Typography.mono,
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
    textAlign: 'right',
  },
  projLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 8,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  projValue: {
    ...Typography.mono,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  simRangeBlock: {
    borderTopWidth: 0.5,
    borderTopColor: Colors.cardBorder,
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
  },
  simRangeTitle: {
    ...Typography.caption,
    color: Colors.textGold,
    letterSpacing: 2,
    marginBottom: Spacing.md,
    textAlign: 'center',
  },
  simRangeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  simRangeCol: {
    flex: 1,
  },
  simRangeHeader: {
    ...Typography.statLabel,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
    fontSize: 10,
  },
  simRangeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  simRangeLabel: {
    ...Typography.statLabel,
    color: Colors.textMuted,
    fontSize: 9,
  },
  simRangeValue: {
    ...Typography.mono,
    color: Colors.textPrimary,
    fontSize: 14,
  },
  simDivider: {
    width: 0.5,
    backgroundColor: Colors.cardBorder,
    marginHorizontal: Spacing.md,
  },
  confLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.sm,
    fontSize: 10,
  },
  expandHint: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.md,
    fontSize: 10,
  },
  cardName: {
    ...Typography.bodyBold,
    color: Colors.textPrimary,
  },
  cardMeta: {
    ...Typography.caption,
    color: Colors.textGold,
    marginTop: 4,
  },
  metric: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontSize: 13,
  },
  emptyIcon: {fontSize: 40},
  emptyTitle: {
    ...Typography.h3,
    color: Colors.gold,
    textAlign: 'center',
  },
  emptySub: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
});
