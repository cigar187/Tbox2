import React, {useState, useEffect, useCallback} from 'react';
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
import {Spacing, Radius} from '../theme/spacing';
import {useSport} from '../context/SportContext';
import {useParlay} from '../context/ParlayContext';
import {
  getPitcherWarnings,
  getBookShield,
  getNHLPlayersToday,
  PitcherWarning,
  BookShieldPitcher,
} from '../api/axiomAPI';
import {API} from '../api/tiltAPI';
import {NHLAxiomResponse} from '../data/nhlTypes';
import {formatShortDate} from '../utils/dateTime';
import {
  buildPropsFromShield,
  buildPropsFromWarning,
  isLegActive,
} from '../utils/historyParlayBridge';
import {
  nhlIntelRowMatchesTonight,
  nhlTonightSlateFromBrain,
  mergeNhlTonightSlates,
  type NhlTonightSlate,
} from '../utils/nhlTonightSlate';


type HistoryTab =
  | 'TREAD CAREFULLY'
  | 'BOOK SHIELD'
  | 'GOALIES'
  | 'SKATERS';

function fmt(n: number | null | undefined, digits: number): string {
  if (n == null || typeof n !== 'number' || Number.isNaN(n)) return '—';
  return n.toFixed(digits);
}

function fmtFixed(n: number | null | undefined, digits: number): string {
  return fmt(n, digits);
}

function txt(s: string | null | undefined, fallback = '—'): string {
  if (s == null || s === '') return fallback;
  return s;
}

const MLB_TABS: HistoryTab[] = ['TREAD CAREFULLY', 'BOOK SHIELD'];
const NHL_TABS: HistoryTab[] = ['GOALIES', 'SKATERS'];

export default function HistoryScreen() {
  const {axiomSport} = useSport();
  const {toggleLeg, legs} = useParlay();
  const accent = getSportAccent(axiomSport);

  const [activeTab, setActiveTab] = useState<HistoryTab>(() =>
    axiomSport === 'NHL' ? 'GOALIES' : 'TREAD CAREFULLY',
  );

  const [warnings, setWarnings] = useState<PitcherWarning[]>([]);
  const [bookShield, setBookShield] = useState<BookShieldPitcher[]>([]);
  const [nhlFeed, setNhlFeed] = useState<NHLAxiomResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [refreshKey, setRefreshKey] = useState(0);
  /** Tap a warning card to show or hide Add to Parlay (same idea as Build). */
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const [nhlTonightSlate, setNhlTonightSlate] = useState<NhlTonightSlate>({
    ok: false,
    matchups: new Set(),
    games: [],
    brainError: 'Not loaded.',
  });
  /** MLB warnings vs book shield need separate fetches; NHL uses one slate for both tabs. */
  const mlbFetchKey = axiomSport === 'MLB' && activeTab === 'BOOK SHIELD' ? 1 : 0;

  useEffect(() => {
    setExpandedCard(null);
  }, [activeTab, axiomSport, mlbFetchKey]);

  useEffect(() => {
    if (axiomSport === 'MLB') {
      setActiveTab('TREAD CAREFULLY');
    } else if (axiomSport === 'NHL') {
      setActiveTab('GOALIES');
    }
  }, [axiomSport]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    if (axiomSport === 'MLB') {
      setNhlFeed(null);
      if (mlbFetchKey === 0) {
        const result = await getPitcherWarnings();
        if (result.data) setWarnings(result.data);
        else setError(result.error ?? null);
      } else {
        const result = await getBookShield();
        if (result.data) setBookShield(result.data);
        else setError(result.error ?? null);
      }
    } else if (axiomSport === 'NHL') {
      setWarnings([]);
      setBookShield([]);
      const [intel, playersResult] = await Promise.all([
        getNHLPlayersToday(),
        API.getPlayers('NHL'),
      ]);
      console.log(
        'BRAIN NHL PLAYERS:',
        JSON.stringify(playersResult.data?.slice(0, 2)),
      );
      const brainSlate = nhlTonightSlateFromBrain(playersResult);
      if (intel.data) {
        setNhlFeed(intel.data);
        setNhlTonightSlate(mergeNhlTonightSlates(brainSlate, intel.data));
        setError(null);
      } else {
        setNhlFeed(null);
        setNhlTonightSlate(brainSlate);
        setError(intel.error ?? 'Could not load NHL slate.');
      }
    } else {
      setNhlFeed(null);
      setWarnings([]);
      setBookShield([]);
    }

    setLoading(false);
  }, [axiomSport, mlbFetchKey, refreshKey]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const today = formatShortDate(new Date());

  const warningList = Array.isArray(warnings) ? warnings : [];
  const bookShieldList = Array.isArray(bookShield) ? bookShield : [];

  const isMlb = axiomSport === 'MLB';
  const isNhl = axiomSport === 'NHL';
  const hasIntelFeed = isMlb || isNhl;

  const nhlGoaliesTonight = React.useMemo(() => {
    if (!isNhl || !nhlFeed) return [];
    return (nhlFeed.goalies ?? []).filter(row =>
      nhlIntelRowMatchesTonight(row.team, row.opponent, nhlTonightSlate),
    );
  }, [isNhl, nhlFeed, nhlTonightSlate]);

  const nhlSkatersTonight = React.useMemo(() => {
    if (!isNhl || !nhlFeed) return [];
    return (nhlFeed.skaters ?? []).filter(row =>
      nhlIntelRowMatchesTonight(row.team, row.opponent, nhlTonightSlate),
    );
  }, [isNhl, nhlFeed, nhlTonightSlate]);

  const tabs: HistoryTab[] = isMlb ? MLB_TABS : isNhl ? NHL_TABS : [];

  const headerTitle = isMlb
    ? 'PITCHER INTEL'
    : isNhl
      ? 'NHL INTEL'
      : `${axiomSport} INTEL`;

  const subtitle = (() => {
    if (isMlb) {
      return `${today}${
        activeTab === 'TREAD CAREFULLY' ? ' · Warning flags' : ' · Book shield'
      }`;
    }
    if (isNhl) {
      const d = nhlFeed?.date;
      return `${today}${
        d ? ` · Slate ${d}` : ''
      }${activeTab === 'GOALIES' ? ' · Goalies' : ' · Skaters'}`;
    }
    return `${today} · ${axiomSport} intel coming soon`;
  })();

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.title}>{headerTitle}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        {!hasIntelFeed ? (
          <Text style={styles.subtitleNote}>
            This feed is MLB or NHL for now. Pick one of those leagues in Axiom,
            or check back later for other sports.
          </Text>
        ) : null}
      </View>

      <View style={styles.tabRow}>
        {tabs.map(tab => {
          const on = activeTab === tab;
          return (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab)}
              activeOpacity={0.7}
              disabled={tabs.length === 0}
              style={[
                styles.tabBtn,
                on && {borderBottomColor: accent},
                on && styles.tabBtnActive,
                tabs.length === 0 && styles.tabBtnDisabled,
              ]}>
              <Text
                style={[
                  styles.tabText,
                  on && {color: accent},
                  tabs.length === 0 && styles.tabTextDisabled,
                ]}>
                {tab}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        {!hasIntelFeed ? (
          <View style={styles.center}>
            <Text style={styles.emptyIcon}>◇</Text>
            <Text style={styles.emptyText}>
              No {axiomSport} history feed yet — use MLB or NHL in Axiom for a live
              slate.
            </Text>
          </View>
        ) : isNhl ? (
          loading ? (
            <View style={styles.center}>
              <ActivityIndicator color={accent} size="small" />
            </View>
          ) : error && !nhlFeed ? (
            <View style={styles.center}>
              <Text style={styles.emptyIcon}>⚠</Text>
              <Text style={styles.emptyText}>{error}</Text>
              <TouchableOpacity onPress={() => setRefreshKey(k => k + 1)}>
                <Text style={[styles.retry, {color: accent}]}>TAP TO RETRY</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <Text style={styles.sectionLabel}>Tonight (Build tab schedule)</Text>
              {nhlTonightSlate.ok && nhlTonightSlate.games.length ? (
                nhlTonightSlate.games.map(matchup => (
                  <Text key={matchup} style={styles.tonightGameLine}>
                    {matchup}
                  </Text>
                ))
              ) : !nhlTonightSlate.brainError ? (
                <Text style={styles.tonightErrorLine}>
                  No NHL games listed for tonight.
                </Text>
              ) : (
                <Text style={styles.tonightErrorLine}>
                  Tonight's schedule could not load (
                  {nhlTonightSlate.brainError ?? ''}). Showing no rows from other nights.
                </Text>
              )}

              {nhlFeed?.dataStatus === 'processing' ? (
                <View style={styles.center}>
                  <Text style={styles.emptyIcon}>◈</Text>
                  <Text style={styles.emptyText}>SCORING IN PROGRESS</Text>
                  <Text style={styles.emptySub}>
                    Tonight's NHL intel is being processed.{'\n'}
                    Check back shortly.
                  </Text>
                </View>
              ) : activeTab === 'GOALIES' ? (
                !nhlFeed || nhlGoaliesTonight.length === 0 ? (
                  <View style={styles.center}>
                    <Text style={styles.emptyIcon}>◇</Text>
                    <Text style={styles.emptyText}>
                      {nhlTonightSlate.ok
                        ? "No goalies ranked for tonight's games yet."
                        : 'No goalies listed for tonight.'}
                    </Text>
                  </View>
                ) : (
                  <>
                    <Text style={styles.sectionLabel}>
                      {nhlGoaliesTonight.length} goalie
                      {nhlGoaliesTonight.length !== 1 ? 's' : ''} · tonight only
                    </Text>
                    {nhlGoaliesTonight.map((g, gi) => (
                      <View
                        key={g.id ?? `g-${gi}`}
                        style={[styles.card, {borderLeftColor: accent}]}>
                        <Text style={styles.pitcherName}>{txt(g.name, 'Unknown')}</Text>
                        <Text style={styles.matchup}>
                          {txt(g.team)} vs {txt(g.opponent)} · SSSI{' '}
                          {txt(g.sssiGrade)}
                        </Text>
                        <Text style={styles.reason} numberOfLines={3}>
                          {txt(g.signal, '—')}
                        </Text>
                        <View style={styles.statsRow}>
                          <Text style={styles.statMini}>
                            Proj saves {fmtFixed(g.projSaves, 1)}
                          </Text>
                          <Text style={styles.statMini}>
                            GASI {fmtFixed(g.gasi, 1)} ({txt(g.gasiGrade)})
                          </Text>
                          <Text style={styles.statMini}>
                            SSSI {fmtFixed(g.sssi, 1)}
                          </Text>
                        </View>
                      </View>
                    ))}
                    <Text style={styles.footer}>
                      Filtered to Build tab games · stale slates hidden
                    </Text>
                  </>
                )
              ) : !nhlFeed || nhlSkatersTonight.length === 0 ? (
                <View style={styles.center}>
                  <Text style={styles.emptyIcon}>◇</Text>
                  <Text style={styles.emptyText}>
                    {nhlTonightSlate.ok
                      ? "No skaters ranked for tonight's games yet."
                      : 'No skaters listed for tonight.'}
                  </Text>
                </View>
              ) : (
                <>
                  <Text style={styles.sectionLabel}>
                    {nhlSkatersTonight.length} skater
                    {nhlSkatersTonight.length !== 1 ? 's' : ''} · tonight only
                  </Text>
                  {nhlSkatersTonight.map((sk, si) => (
                    <View
                      key={sk.id ?? `sk-${si}`}
                      style={[styles.card, {borderLeftColor: accent}]}>
                      <Text style={styles.pitcherName}>{txt(sk.name, 'Unknown')}</Text>
                      <Text style={styles.matchup}>
                        {txt(sk.team)} vs {txt(sk.opponent)} ·{' '}
                        {txt(sk.position, '?')}
                      </Text>
                      <Text style={styles.reason} numberOfLines={3}>
                        {txt(sk.signal, '—')}
                      </Text>
                      <View style={styles.statsRow}>
                        <Text style={styles.statMini}>
                          PTS {fmtFixed(sk.projPoints, 1)} / SOG{' '}
                          {fmtFixed(sk.projShots, 1)}
                        </Text>
                        <Text style={styles.statMini}>
                          PSSI {txt(sk.pssiGrade)} · SSSI {txt(sk.sssiGrade)}
                        </Text>
                      </View>
                    </View>
                  ))}
                  <Text style={styles.footer}>
                    Filtered to Build tab games · stale slates hidden
                  </Text>
                </>
              )}
            </>
          )
        ) : activeTab === 'TREAD CAREFULLY' ? (
          loading ? (
            <View style={styles.center}>
              <ActivityIndicator color={accent} size="small" />
            </View>
          ) : error ? (
            <View style={styles.center}>
              <Text style={styles.emptyIcon}>⚠</Text>
              <Text style={styles.emptyText}>{error}</Text>
              <TouchableOpacity onPress={() => setRefreshKey(k => k + 1)}>
                <Text style={[styles.retry, {color: accent}]}>TAP TO RETRY</Text>
              </TouchableOpacity>
            </View>
          ) : warningList.length === 0 ? (
            <View style={styles.center}>
              <Text style={styles.emptyIcon}>◇</Text>
              <Text style={styles.emptyText}>
                All clear today — no pitcher warnings
              </Text>
            </View>
          ) : (
            <>
              <Text style={styles.sectionLabel}>
                {warningList.length} pitcher{warningList.length !== 1 ? 's' : ''}{' '}
                flagged
              </Text>
              {warningList.map((w, i) => {
                const cardKey = `warn-${i}`;
                const isExpanded = expandedCard === cardKey;
                const warningProps = buildPropsFromWarning(w);
                return (
                  <TouchableOpacity
                    key={cardKey}
                    style={[styles.card, {borderLeftColor: Colors.danger}]}
                    onPress={() =>
                      setExpandedCard(isExpanded ? null : cardKey)
                    }
                    activeOpacity={0.85}>
                    <View style={styles.cardHeader}>
                      <Text style={styles.pitcherName}>{w.name}</Text>
                      <View
                        style={[
                          styles.flagBadge,
                          {
                            backgroundColor: Colors.dangerGlow,
                            borderColor: Colors.danger,
                          },
                        ]}>
                        <Text style={[styles.flagLabel, {color: Colors.danger}]}>
                          {w.flagType}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.matchup}>
                      {w.team} vs {w.opponent}
                    </Text>
                    {w.reason ? (
                      <Text style={styles.reason}>{w.reason}</Text>
                    ) : null}
                    <View style={styles.statsGrid}>
                      <View style={styles.statCell}>
                        <Text style={styles.statLabel}>HSSI</Text>
                        <Text style={styles.statValue}>{fmt(w.hssi, 1)}</Text>
                      </View>
                      <View style={styles.statCell}>
                        <Text style={styles.statLabel}>KSSI</Text>
                        <Text style={styles.statValue}>{fmt(w.kssi, 1)}</Text>
                      </View>
                      <View style={styles.statCell}>
                        <Text style={styles.statLabel}>ACT K</Text>
                        <Text style={[styles.statValue, {color: Colors.warning}]}>
                          {fmt(w.actK, 0)}
                        </Text>
                      </View>
                      <View style={styles.statCell}>
                        <Text style={styles.statLabel}>FLR K</Text>
                        <Text style={styles.statValue}>{fmt(w.flrK, 1)}</Text>
                      </View>
                      <View style={styles.statCell}>
                        <Text style={styles.statLabel}>ACT H</Text>
                        <Text style={[styles.statValue, {color: Colors.warning}]}>
                          {fmt(w.actH, 0)}
                        </Text>
                      </View>
                      <View style={styles.statCell}>
                        <Text style={styles.statLabel}>FLR H</Text>
                        <Text style={styles.statValue}>{fmt(w.flrH, 1)}</Text>
                      </View>
                    </View>

                    {isExpanded ? (
                      <View style={styles.expandedBlock}>
                        <Text style={styles.expandedLabel}>ADD TO PARLAY</Text>
                        {warningProps.length === 0 ? (
                          <Text style={styles.intelPropEmpty}>
                            No strikeout or hits floor lines greater than 0.
                          </Text>
                        ) : (
                          warningProps.map((prop, pidx) => {
                            const overOn = isLegActive(
                              legs,
                              w.name,
                              prop.type,
                              'OVER',
                            );
                            const underOn = isLegActive(
                              legs,
                              w.name,
                              prop.type,
                              'UNDER',
                            );
                            return (
                              <View
                                key={`${prop.type}-${pidx}`}
                                style={styles.propRow}>
                                <Text style={styles.propType}>
                                  {prop.type}
                                </Text>
                                <Text style={styles.propLine}>
                                  {prop.line}
                                </Text>
                                <View style={styles.propButtons}>
                                  <TouchableOpacity
                                    style={[
                                      styles.overBtn,
                                      overOn && styles.overActive,
                                    ]}
                                    onPress={() =>
                                      toggleLeg(
                                        w.name,
                                        w.team,
                                        w.opponent ?? '',
                                        'MLB',
                                        prop.type,
                                        prop.line,
                                        'OVER',
                                        {kssi: w.kssi, hssi: w.hssi},
                                      )
                                    }>
                                    <Text
                                      style={[
                                        styles.btnText,
                                        overOn && styles.overActiveText,
                                      ]}>
                                      O {prop.line}
                                    </Text>
                                  </TouchableOpacity>
                                  <TouchableOpacity
                                    style={[
                                      styles.underBtn,
                                      underOn && styles.underActive,
                                    ]}
                                    onPress={() =>
                                      toggleLeg(
                                        w.name,
                                        w.team,
                                        w.opponent ?? '',
                                        'MLB',
                                        prop.type,
                                        prop.line,
                                        'UNDER',
                                        {kssi: w.kssi, hssi: w.hssi},
                                      )
                                    }>
                                    <Text
                                      style={[
                                        styles.btnText,
                                        underOn && styles.underActiveText,
                                      ]}>
                                      U {prop.line}
                                    </Text>
                                  </TouchableOpacity>
                                </View>
                              </View>
                            );
                          })
                        )}
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
              <Text style={styles.footer}>
                Flags from Axiom · Updated with latest slate data
              </Text>
            </>
          )
        ) : loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={accent} size="small" />
          </View>
        ) : error ? (
          <View style={styles.center}>
            <Text style={styles.emptyIcon}>⚠</Text>
            <Text style={styles.emptyText}>{error}</Text>
            <TouchableOpacity onPress={() => setRefreshKey(k => k + 1)}>
              <Text style={[styles.retry, {color: accent}]}>TAP TO RETRY</Text>
            </TouchableOpacity>
          </View>
        ) : bookShieldList.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.emptyIcon}>◇</Text>
            <Text style={styles.emptyText}>No book shield pitchers today</Text>
          </View>
        ) : (
          <>
            <Text style={styles.sectionLabel}>
              {bookShieldList.length} pitcher
              {bookShieldList.length !== 1 ? 's' : ''} · no line
            </Text>
            {bookShieldList.map((p, i) => {
              const cardKey = `shield-${i}`;
              const isExpanded = expandedCard === cardKey;
              return (
                <TouchableOpacity
                  key={cardKey}
                  style={[styles.card, {borderLeftColor: Colors.safe}]}
                  onPress={() =>
                    setExpandedCard(isExpanded ? null : cardKey)
                  }
                  activeOpacity={0.85}>
                  <View style={styles.cardHeader}>
                    <Text style={styles.pitcherName}>{p.name}</Text>
                    <View style={styles.shieldBadge}>
                      <Text style={styles.shieldLabel}>BOOK SHIELD</Text>
                    </View>
                  </View>
                  <Text style={styles.matchup}>
                    {p.team} vs {p.opponent}
                  </Text>
                  <Text style={styles.marketType}>{p.marketType}</Text>
                  {p.recentRecord ? (
                    <Text style={styles.record}>{p.recentRecord}</Text>
                  ) : null}
                  <View style={styles.statsRow}>
                    <Text style={styles.statMini}>HSSI {fmt(p.hssi, 1)}</Text>
                    <Text style={styles.statMini}>KSSI {fmt(p.kssi, 1)}</Text>
                  </View>

                  {isExpanded ? (
                    <View style={styles.expandedBlock}>
                      <Text style={styles.expandedLabel}>ADD TO PARLAY</Text>
                      {buildPropsFromShield(p).map((prop, pi) => {
                        const overOn = isLegActive(
                          legs,
                          p.name,
                          prop.type,
                          'OVER',
                        );
                        const underOn = isLegActive(
                          legs,
                          p.name,
                          prop.type,
                          'UNDER',
                        );
                        return (
                          <View
                            key={`${prop.type}-${pi}`}
                            style={styles.propRow}>
                            <Text style={styles.propType}>{prop.type}</Text>
                            <Text style={styles.propLine}>{prop.line}</Text>
                            <View style={styles.propButtons}>
                              <TouchableOpacity
                                style={[
                                  styles.overBtn,
                                  overOn && styles.overActive,
                                ]}
                                onPress={() =>
                                  toggleLeg(
                                    p.name,
                                    p.team,
                                    p.opponent ?? '',
                                    'MLB',
                                    prop.type,
                                    prop.line,
                                    'OVER',
                                    {kssi: p.kssi, hssi: p.hssi},
                                  )
                                }>
                                <Text
                                  style={[
                                    styles.btnText,
                                    overOn && styles.overActiveText,
                                  ]}>
                                  O {prop.line}
                                </Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={[
                                  styles.underBtn,
                                  underOn && styles.underActive,
                                ]}
                                onPress={() =>
                                  toggleLeg(
                                    p.name,
                                    p.team,
                                    p.opponent ?? '',
                                    'MLB',
                                    prop.type,
                                    prop.line,
                                    'UNDER',
                                    {kssi: p.kssi, hssi: p.hssi},
                                  )
                                }>
                                <Text
                                  style={[
                                    styles.btnText,
                                    underOn && styles.underActiveText,
                                  ]}>
                                  U {prop.line}
                                </Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  ) : null}

                  <Text style={styles.bookShieldExpandHint}>
                    {isExpanded ? '▲ HIDE' : '▼ ADD TO PARLAY'}
                  </Text>
                </TouchableOpacity>
              );
            })}
            <Text style={styles.footer}>
              Pitchers with model edge but no posted book line
            </Text>
          </>
        )}
      </ScrollView>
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
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  title: {
    ...Typography.h2,
    color: Colors.textPrimary,
    letterSpacing: 4,
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.goldDim,
    marginTop: Spacing.xs,
    letterSpacing: 1.5,
  },
  subtitleNote: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: Spacing.sm,
    lineHeight: 17,
    letterSpacing: 0.3,
  },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.base,
    gap: Spacing.xl,
    marginBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.tabBarBorder,
    paddingBottom: Spacing.sm,
  },
  tabBtn: {
    paddingBottom: Spacing.xs,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: {},
  tabBtnDisabled: {opacity: 0.45},
  tabText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontSize: 11,
    letterSpacing: 1,
  },
  tabTextDisabled: {
    color: Colors.textMuted,
  },
  scroll: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.xxxl,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: Spacing.section,
    gap: Spacing.md,
  },
  emptyIcon: {
    fontSize: 36,
    color: Colors.goldDim,
  },
  emptyText: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: Spacing.lg,
  },
  emptySub: {
    ...Typography.body,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: Spacing.lg,
  },
  retry: {
    ...Typography.caption,
    marginTop: Spacing.sm,
  },
  sectionLabel: {
    ...Typography.caption,
    color: Colors.goldDim,
    marginBottom: Spacing.md,
    letterSpacing: 1.5,
  },
  tonightGameLine: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.sm,
  },
  tonightErrorLine: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginBottom: Spacing.md,
    lineHeight: 20,
    paddingHorizontal: Spacing.sm,
  },
  card: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    borderLeftWidth: 3,
    borderRadius: 12,
    padding: Spacing.base,
    marginBottom: Spacing.md,
    paddingVertical: Spacing.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: Spacing.xs,
    columnGap: Spacing.md,
    rowGap: Spacing.sm,
  },
  statCell: {
    width: '30%',
    minWidth: 72,
  },
  statLabel: {
    ...Typography.statLabel,
    color: Colors.textMuted,
    fontSize: 11,
    letterSpacing: 1,
  },
  statValue: {
    ...Typography.mono,
    color: Colors.textPrimary,
    fontSize: 16,
  },
  expandedBlock: {
    borderTopWidth: 0.5,
    borderTopColor: Colors.cardBorder,
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
  },
  expandedLabel: {
    ...Typography.caption,
    color: Colors.textGold,
    letterSpacing: 2,
    marginBottom: Spacing.md,
  },
  propRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  propType: {
    ...Typography.caption,
    color: Colors.textMuted,
    flex: 1,
    fontSize: 11,
  },
  propLine: {
    ...Typography.mono,
    color: Colors.textSecondary,
    fontSize: 14,
    marginRight: Spacing.sm,
  },
  propButtons: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  overBtn: {
    backgroundColor: Colors.safeGlow,
    borderWidth: 1,
    borderColor: Colors.safeDim,
    borderRadius: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  overActive: {
    backgroundColor: Colors.safe,
    borderColor: Colors.safe,
  },
  underBtn: {
    backgroundColor: Colors.dangerGlow,
    borderWidth: 1,
    borderColor: Colors.dangerDim,
    borderRadius: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  underActive: {
    backgroundColor: Colors.dangerDim,
    borderColor: Colors.danger,
  },
  btnText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontSize: 11,
  },
  overActiveText: {
    color: Colors.background,
  },
  underActiveText: {
    color: Colors.textPrimary,
  },
  pitcherName: {
    ...Typography.bodyBold,
    color: Colors.textPrimary,
    flex: 1,
    marginRight: Spacing.sm,
  },
  flagBadge: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  flagLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  shieldBadge: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.safeGlow,
    borderColor: Colors.safeDim,
  },
  shieldLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: Colors.safe,
  },
  matchup: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontSize: 12,
    letterSpacing: 0.5,
    marginBottom: Spacing.xs,
  },
  reason: {
    ...Typography.body,
    color: Colors.textMuted,
    fontSize: 13,
    marginBottom: Spacing.sm,
    lineHeight: 20,
  },
  marketType: {
    ...Typography.caption,
    color: Colors.safe,
    marginBottom: Spacing.xs,
  },
  record: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  statMini: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 10,
  },
  intelPropEmpty: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11,
    fontStyle: 'italic',
  },
  bookShieldExpandHint: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 10,
    letterSpacing: 0.8,
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
  footer: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.lg,
    fontSize: 9,
    letterSpacing: 0.8,
  },
});
