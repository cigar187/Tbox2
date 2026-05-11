import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Colors, getLegBorderColor} from '../theme/colors';
import {Typography} from '../theme/typography';
import {Spacing} from '../theme/spacing';
import {Sport, PlayerOption, PropOption, ParlayLeg} from '../data/types';
import {normalizeParlayMatchup} from '../utils/parlayMatchup';
import {API} from '../api/tiltAPI';
import {useParlay} from '../context/ParlayContext';
import {parseTiltScore} from '../utils/tiltScore';
import {resolveDisplayTiltScore} from '../utils/normalizeTiltApi';
import TiltGauge from '../components/TiltGauge';

const BUILD_PROP_TILT_GAUGE_SIZE = 48;

function legForPlayerProp(
  legs: ParlayLeg[],
  player: PlayerOption,
  prop: PropOption,
): ParlayLeg | undefined {
  return legs.find(
    l =>
      l.playerName === player.name &&
      normalizeParlayMatchup(l.team) ===
        normalizeParlayMatchup(player.team) &&
      normalizeParlayMatchup(l.opponent) ===
        normalizeParlayMatchup(player.opponent ?? '') &&
      l.sport === player.sport &&
      l.propType === prop.type &&
      l.line === prop.line,
  );
}

const SPORTS: {label: string; icon: string; value: Sport}[] = [
  {label: 'NHL', icon: '🏒', value: 'NHL'},
  {label: 'NBA', icon: '🏀', value: 'NBA'},
  {label: 'MLB', icon: '⚾', value: 'MLB'},
  {label: 'NFL', icon: '🏈', value: 'NFL'},
  {label: 'SOCCER', icon: '⚽', value: 'SOCCER'},
];

export default function BuildScreen() {
  const {toggleLeg, legs, liveScores} = useParlay();
  const [selected, setSelected] = useState<Sport | null>(null);
  const [players, setPlayers] = useState<PlayerOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!selected) return;
    setLoading(true);
    setError(null);
    setPlayers([]);
    API.getPlayers(selected).then(result => {
      if (result.data) setPlayers(result.data);
      else
        setError(
          result.error ?? 'Could not load players. Try again.',
        );
      setLoading(false);
    });
  }, [selected, refreshKey]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.title}>BUILD PARLAY</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.sportStripScroll}
        contentContainerStyle={styles.sportRow}>
        {SPORTS.map(s => (
          <TouchableOpacity
            key={s.value}
            style={[styles.pill, selected === s.value && styles.pillActive]}
            onPress={() => setSelected(s.value)}
            activeOpacity={0.7}>
            <Text style={styles.pillIcon}>{s.icon}</Text>
            <Text
              style={[
                styles.pillLabel,
                selected === s.value && styles.pillLabelActive,
              ]}>
              {s.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.content}>
        {!selected && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>◇</Text>
            <Text style={styles.emptyText}>
              Select a sport above to see today's games
            </Text>
            <Text style={styles.emptySubText}>
              TAP A PROP TO ADD IT TO YOUR PARLAY
            </Text>
          </View>
        )}

        {selected && loading && (
          <View style={styles.emptyState}>
            <ActivityIndicator size="large" color={Colors.gold} />
            <Text style={styles.loadingText}>LOADING PLAYERS...</Text>
          </View>
        )}

        {selected && !loading && error && (
          <View style={styles.emptyState}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={() => setRefreshKey(k => k + 1)}>
              <Text style={styles.retryText}>TAP TO RETRY</Text>
            </TouchableOpacity>
          </View>
        )}

        {selected && !loading && !error && players.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>◇</Text>
            <Text style={styles.emptyText}>
              No players available for {selected} today
            </Text>
          </View>
        )}

        {selected &&
          !loading &&
          !error &&
          players.map((player, idx) => (
            <View
              key={player.id ?? idx}
              style={styles.playerCard}>
              <View style={styles.playerHeader}>
                <View style={styles.playerHeaderText}>
                  <Text style={styles.playerName}>{player.name}</Text>
                  <Text style={styles.playerTeam}>{player.team}</Text>
                </View>
              </View>
              {(player.props ?? []).length === 0 ? (
                <Text style={styles.noPropsHint}>No props for this player</Text>
              ) : (
                (player.props ?? []).map((prop: PropOption, pidx: number) => {
                  const leg = legForPlayerProp(legs, player, prop);
                  const tiltResult = leg ? liveScores[leg.id] : undefined;
                  const scoreParsed =
                    leg == null
                      ? null
                      : resolveDisplayTiltScore(
                          tiltResult,
                          leg,
                        );
                  const activeOutline =
                    leg == null
                      ? undefined
                      : scoreParsed != null
                        ? getLegBorderColor(scoreParsed)
                        : Colors.cardBorderActive;

                  const overSelected = legs.some(
                    l =>
                      l.playerName === player.name &&
                      normalizeParlayMatchup(l.team) ===
                        normalizeParlayMatchup(player.team) &&
                      normalizeParlayMatchup(l.opponent) ===
                        normalizeParlayMatchup(player.opponent ?? '') &&
                      l.propType === prop.type &&
                      l.line === prop.line &&
                      l.sport === player.sport &&
                      l.direction === 'OVER',
                  );
                  const underSelected = legs.some(
                    l =>
                      l.playerName === player.name &&
                      normalizeParlayMatchup(l.team) ===
                        normalizeParlayMatchup(player.team) &&
                      normalizeParlayMatchup(l.opponent) ===
                        normalizeParlayMatchup(player.opponent ?? '') &&
                      l.propType === prop.type &&
                      l.line === prop.line &&
                      l.sport === player.sport &&
                      l.direction === 'UNDER',
                  );
                  return (
                    <View
                      key={pidx}
                      style={[
                        leg != null ? styles.propRowOuter : styles.propRowPlain,
                        leg != null && activeOutline != null
                          ? {borderColor: activeOutline, borderWidth: 1}
                          : null,
                      ]}>
                      <View style={styles.propRow}>
                        <Text style={styles.propType}>{prop.type}</Text>
                        <Text style={styles.propLine}>{prop.line}</Text>
                        {leg != null && scoreParsed != null ? (
                          <TiltGauge
                            score={scoreParsed}
                            size={BUILD_PROP_TILT_GAUGE_SIZE}
                          />
                        ) : null}
                        <View style={styles.propButtons}>
                          <TouchableOpacity
                            style={[
                              styles.overBtn,
                              overSelected && styles.overActive,
                            ]}
                            onPress={() =>
                              toggleLeg(
                                player.name,
                                player.team,
                                player.opponent ?? '',
                                player.sport,
                                prop.type,
                                prop.line,
                                'OVER',
                              )
                            }
                            activeOpacity={0.7}>
                            <Text
                              style={[
                                styles.propDirText,
                                overSelected && styles.overActiveText,
                              ]}>
                              O {prop.line}
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[
                              styles.underBtn,
                              underSelected && styles.underActive,
                            ]}
                            onPress={() =>
                              toggleLeg(
                                player.name,
                                player.team,
                                player.opponent ?? '',
                                player.sport,
                                prop.type,
                                prop.line,
                                'UNDER',
                              )
                            }
                            activeOpacity={0.7}>
                            <Text
                              style={[
                                styles.propDirText,
                                underSelected && styles.underActiveText,
                              ]}>
                              U {prop.line}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          ))}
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
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  title: {
    ...Typography.h2,
    color: Colors.textPrimary,
    letterSpacing: 3,
  },
  sportStripScroll: {
    flexGrow: 0,
    width: '100%',
  },
  sportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingLeft: Spacing.sm,
    paddingRight: Spacing.sm,
    paddingVertical: Spacing.xs,
    gap: 6,
  },
  pill: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    backgroundColor: Colors.elevated,
  },
  pillActive: {
    borderColor: Colors.gold,
    backgroundColor: Colors.cardSelectedGlow,
  },
  pillIcon: {
    fontSize: 14,
  },
  pillLabel: {
    ...Typography.sportTab,
    color: Colors.textSecondary,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  pillLabelActive: {
    color: Colors.gold,
  },
  content: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.xxxl,
  },
  emptyState: {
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
  },
  emptySubText: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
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
  retryText: {
    ...Typography.caption,
    color: Colors.gold,
    marginTop: Spacing.sm,
  },
  playerCard: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    borderRadius: 12,
    padding: Spacing.base,
    marginBottom: Spacing.md,
    paddingVertical: Spacing.lg,
  },
  playerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  playerHeaderText: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  noPropsHint: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11,
    paddingVertical: Spacing.xs,
  },
  playerName: {
    ...Typography.bodyBold,
    color: Colors.textPrimary,
    fontSize: 17,
    fontWeight: '600',
  },
  playerTeam: {
    ...Typography.caption,
    color: Colors.textGold,
  },
  propRowOuter: {
    borderRadius: 10,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    marginTop: Spacing.xs,
  },
  propRowPlain: {
    paddingVertical: Spacing.xs,
  },
  propRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  propType: {
    ...Typography.caption,
    color: Colors.textMuted,
    flex: 1,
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
  propDirText: {
    ...Typography.caption,
    fontSize: 11,
    color: Colors.textSecondary,
  },
  overActiveText: {
    color: Colors.background,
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
  underActiveText: {
    color: Colors.textPrimary,
  },
});
