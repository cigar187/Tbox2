import React, {useMemo, useRef, useEffect} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Animated,
  Alert,
} from 'react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {LinearGradient} from 'expo-linear-gradient';
import {useNavigation} from '@react-navigation/native';
import type {BottomTabNavigationProp} from '@react-navigation/bottom-tabs';
import {Colors} from '../theme/colors';
import {Typography} from '../theme/typography';
import {Spacing} from '../theme/spacing';
import {useParlay} from '../context/ParlayContext';
import ParlayLegCard from '../components/ParlayLegCard';
import {BookLauncher} from '../components/BookLauncher';

type TabParamList = {
  Home: undefined;
  Build: undefined;
  Parlay: undefined;
  Axiom: undefined;
  History: undefined;
  Settings: undefined;
};

export default function ParlayScreen() {
  const navigation = useNavigation<BottomTabNavigationProp<TabParamList>>();
  const insets = useSafeAreaInsets();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const {
    legs,
    liveScores,
    report,
    simming,
    scanPhase,
    scanProgress,
    levelAngle,
    removeLeg,
    setLegDirection,
    runSim,
    clearAll,
  } = useParlay();

  const legCount = legs.length;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const animatedLeft = useMemo(
    () =>
      levelAngle.interpolate({
        inputRange: [0, 100],
        outputRange: ['0%', '88%'],
        extrapolate: 'clamp',
      }),
    [levelAngle],
  );

  /** Weak leg only when id matches exactly one leg (avoids stale / clash). */
  const resolvedWeakLinkId = useMemo(() => {
    const w = report?.weakLinkId;
    if (w == null || w === '') return null;
    const key = String(w);
    const hits = legs.filter(l => String(l.id) === key);
    return hits.length === 1 ? key : null;
  }, [report?.weakLinkId, legs]);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0a0814', '#030308', '#030308']}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.navigate('Home')}>
            <Text style={styles.homeBtn}>❮ HOME</Text>
          </TouchableOpacity>
          <Text style={styles.title}>MY PARLAY</Text>
          <View style={styles.headerRight}>
            <Text style={styles.legCount}>
              {legCount} {legCount === 1 ? 'LEG' : 'LEGS'}
            </Text>
            {legCount > 0 ? (
              <TouchableOpacity
                onPress={clearAll}
                hitSlop={{top: 12, bottom: 12, left: 12, right: 12}}>
                <Text style={styles.clearBtn}>CLEAR</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        <View style={styles.levelSection}>
          <View style={styles.levelLabels}>
            <Text style={styles.levelLeft}>IN YOUR FAVOR</Text>
            <Text style={styles.levelRight}>CAUTION</Text>
          </View>
          <View style={styles.trackContainer}>
            <LinearGradient
              colors={[Colors.safe, Colors.warning, Colors.danger]}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
              style={styles.trackGradient}
            />
            <Animated.View
              style={[styles.trackDot, {left: animatedLeft, marginLeft: -9}]}
            />
          </View>
        </View>

        <ScrollView
          style={styles.scrollFlex}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          {legCount === 0 ? (
            <Animated.View style={[styles.emptyState, {opacity: fadeAnim}]}>
              <View style={styles.emptyIconContainer}>
                <Text style={styles.emptyIcon}>◇</Text>
              </View>
              <Text style={styles.emptyTitle}>NO LEGS YET</Text>
              <Text style={styles.emptySub}>
                Head to the Build tab and tap a prop{'\n'}to add legs here
              </Text>
            </Animated.View>
          ) : null}

          {legs.map(leg => (
            <ParlayLegCard
              key={leg.id}
              leg={leg}
              result={liveScores[leg.id]}
              isWeakLink={
                resolvedWeakLinkId != null &&
                String(leg.id) === resolvedWeakLinkId
              }
              onRemove={() => removeLeg(leg.id)}
              onTap={() =>
                Alert.alert(
                  leg.playerName,
                  'Threat profile coming soon.',
                  [{text: 'OK'}],
                )
              }
              onDirectionChange={dir => setLegDirection(leg.id, dir)}
            />
          ))}

          {simming ? (
            <View style={styles.simCard}>
              <LinearGradient
                colors={[
                  'rgba(212,184,120,0.08)',
                  'rgba(212,184,120,0.02)',
                ]}
                style={styles.simGradient}>
                <View style={styles.simCnrTL} />
                <View style={styles.simCnrTR} />
                <View style={styles.simCnrBL} />
                <View style={styles.simCnrBR} />
                <Text style={styles.simPhase}>{scanPhase}</Text>
                <View style={styles.progressOuter}>
                  <View
                    style={[
                      styles.progressInner,
                      {width: `${scanProgress}%`},
                    ]}
                  />
                </View>
                <Text style={styles.simPct}>{scanProgress}%</Text>
              </LinearGradient>
            </View>
          ) : null}

          {report && !simming ? (
            <View style={styles.reportCard}>
              <LinearGradient
                colors={[
                  'rgba(212,184,120,0.1)',
                  'rgba(212,184,120,0.02)',
                ]}
                style={styles.reportGradient}>
                <View style={styles.reportCnrTL} />
                <View style={styles.reportCnrTR} />
                <View style={styles.reportCnrBL} />
                <View style={styles.reportCnrBR} />
                <Text style={styles.gradeLabel}>GRADE</Text>
                <Text style={styles.reportGrade}>{report.parlayGrade}</Text>
                <View style={styles.reportDivider} />
                <Text style={styles.reportWinLabel}>WIN PROBABILITY</Text>
                <Text style={styles.reportWin}>
                  {Math.round(report.combinedWinProbability ?? 0)}%
                </Text>
                <View style={styles.reportDivider} />
                <Text style={styles.reportRec}>{report.recommendation}</Text>
                <BookLauncher grade={report.parlayGrade} />
              </LinearGradient>
            </View>
          ) : null}
        </ScrollView>

        <View
          style={[
            styles.footer,
            {paddingBottom: Math.max(insets.bottom, Spacing.md)},
          ]}>
          <TouchableOpacity
            style={[
              styles.simBtnWrapper,
              (legCount === 0 || simming) && styles.simBtnWrapperDisabled,
            ]}
            onPress={() => runSim()}
            disabled={legCount === 0 || simming}
            activeOpacity={0.85}>
            <LinearGradient
              colors={
                legCount > 0 && !simming
                  ? ['rgba(212,184,120,0.15)', 'rgba(212,184,120,0.05)']
                  : ['rgba(255,255,255,0.03)', 'rgba(255,255,255,0.01)']
              }
              style={styles.simBtn}>
              <View style={styles.simBtnCnrTL} />
              <View style={styles.simBtnCnrTR} />
              <View style={styles.simBtnCnrBL} />
              <View style={styles.simBtnCnrBR} />
              {simming ? (
                <ActivityIndicator color={Colors.gold} />
              ) : (
                <Text style={styles.simBtnLabel}>SIM IT</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  safe: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  homeBtn: {
    ...Typography.caption,
    color: Colors.gold,
    fontSize: 12,
  },
  title: {
    ...Typography.h3,
    color: Colors.textPrimary,
    letterSpacing: 3,
    fontSize: 15,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  legCount: {
    ...Typography.caption,
    color: Colors.textGold,
    fontSize: 12,
  },
  clearBtn: {
    ...Typography.caption,
    color: Colors.danger,
    fontSize: 11,
  },
  levelSection: {
    paddingHorizontal: Spacing.base,
    marginBottom: Spacing.md,
  },
  levelLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  levelLeft: {
    ...Typography.caption,
    color: Colors.safe,
    fontSize: 9,
    letterSpacing: 1.5,
  },
  levelRight: {
    ...Typography.caption,
    color: Colors.danger,
    fontSize: 9,
    letterSpacing: 1.5,
  },
  trackContainer: {
    height: 4,
    borderRadius: 2,
    overflow: 'visible',
    position: 'relative',
  },
  trackGradient: {
    height: 4,
    borderRadius: 2,
    opacity: 0.45,
  },
  trackDot: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.gold,
    top: -7,
    shadowColor: Colors.gold,
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 8,
    borderWidth: 2,
    borderColor: Colors.background,
  },
  scrollFlex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.lg,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.lg,
  },
  emptyIconContainer: {
    marginBottom: Spacing.md,
  },
  emptyIcon: {
    fontSize: 44,
    color: Colors.goldDim,
  },
  emptyTitle: {
    ...Typography.caption,
    color: Colors.gold,
    letterSpacing: 4,
    marginBottom: Spacing.sm,
  },
  emptySub: {
    ...Typography.body,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: Spacing.md,
  },
  simCard: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(212, 184, 120, 0.25)',
  },
  simGradient: {
    padding: Spacing.lg,
    position: 'relative',
  },
  simCnrTL: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 12,
    height: 12,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: Colors.gold,
  },
  simCnrTR: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 12,
    height: 12,
    borderTopWidth: 1,
    borderRightWidth: 1,
    borderColor: Colors.gold,
  },
  simCnrBL: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    width: 12,
    height: 12,
    borderBottomWidth: 1,
    borderLeftWidth: 1,
    borderColor: Colors.gold,
  },
  simCnrBR: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 12,
    height: 12,
    borderBottomWidth: 1,
    borderRightWidth: 1,
    borderColor: Colors.gold,
  },
  simPhase: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  progressOuter: {
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.hudBorder,
    overflow: 'hidden',
    marginBottom: Spacing.xs,
  },
  progressInner: {
    height: '100%',
    backgroundColor: Colors.gold,
    borderRadius: 2,
  },
  simPct: {
    ...Typography.monoSmall,
    color: Colors.textMuted,
    textAlign: 'center',
    fontSize: 11,
  },
  reportCard: {
    marginBottom: Spacing.md,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(212, 184, 120, 0.35)',
  },
  reportGradient: {
    padding: Spacing.lg,
    position: 'relative',
  },
  reportCnrTL: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 14,
    height: 14,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: Colors.gold,
  },
  reportCnrTR: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 14,
    height: 14,
    borderTopWidth: 1,
    borderRightWidth: 1,
    borderColor: Colors.gold,
  },
  reportCnrBL: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    width: 14,
    height: 14,
    borderBottomWidth: 1,
    borderLeftWidth: 1,
    borderColor: Colors.gold,
  },
  reportCnrBR: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    width: 14,
    height: 14,
    borderBottomWidth: 1,
    borderRightWidth: 1,
    borderColor: Colors.gold,
  },
  gradeLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 9,
    letterSpacing: 2,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  reportGrade: {
    ...Typography.h2,
    color: Colors.gold,
    fontSize: 28,
    letterSpacing: 2,
    textAlign: 'center',
  },
  reportDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.cardBorder,
    marginVertical: Spacing.md,
  },
  reportWinLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 9,
    letterSpacing: 2,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  reportWin: {
    ...Typography.monoLarge,
    color: Colors.textPrimary,
    textAlign: 'center',
    fontSize: 22,
  },
  reportRec: {
    ...Typography.body,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    fontSize: 13,
  },
  footer: {
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.sm,
    backgroundColor: 'rgba(3, 3, 8, 0.94)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.tabBarBorder,
  },
  simBtnWrapper: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(212, 184, 120, 0.45)',
  },
  simBtnWrapperDisabled: {
    opacity: 0.4,
  },
  simBtn: {
    paddingVertical: Spacing.base,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    position: 'relative',
  },
  simBtnCnrTL: {
    position: 'absolute',
    top: 6,
    left: 6,
    width: 10,
    height: 10,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: Colors.gold,
  },
  simBtnCnrTR: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 10,
    height: 10,
    borderTopWidth: 1,
    borderRightWidth: 1,
    borderColor: Colors.gold,
  },
  simBtnCnrBL: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    width: 10,
    height: 10,
    borderBottomWidth: 1,
    borderLeftWidth: 1,
    borderColor: Colors.gold,
  },
  simBtnCnrBR: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    width: 10,
    height: 10,
    borderBottomWidth: 1,
    borderRightWidth: 1,
    borderColor: Colors.gold,
  },
  simBtnLabel: {
    ...Typography.button,
    color: Colors.gold,
    fontSize: 16,
    letterSpacing: 3,
  },
});