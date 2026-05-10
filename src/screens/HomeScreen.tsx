import React, {useEffect, useState, useRef} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Animated,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {LinearGradient} from 'expo-linear-gradient';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {Colors} from '../theme/colors';
import {Typography} from '../theme/typography';
import {Spacing} from '../theme/spacing';
import GreetingHeader from '../components/GreetingHeader';
import {getPitcherWarnings} from '../api/axiomAPI';
import {useSubscription} from '../context/SubscriptionContext';

type HomeStackParamList = {
  HomeMain: undefined;
  BuildFromHome: undefined;
};

/** Hero matches reference: thin double ring + diamond (not the filled parlay gauge). */
const HERO_STAGE = 152;
const HERO_RING_OUTER = 132;
const HERO_RING_INNER = 104;
const HERO_RING_STROKE = 1;
/** ◇ — large in inner ring; % of inner diameter (ring is HERO_RING_INNER). */
const HERO_DIAMOND_SCALE = 0.88;
const HERO_DIAMOND_SIZE = Math.round(HERO_RING_INNER * HERO_DIAMOND_SCALE);

export default function HomeScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const {userEmail} = useSubscription();
  const showGreeting = Boolean(userEmail?.trim());
  const [warnings, setWarnings] = useState(0);
  const ringPulse = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    const entrance = Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 56,
        friction: 14,
        useNativeDriver: true,
      }),
    ]);

    const ringLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(ringPulse, {
          toValue: 1,
          duration: 2200,
          useNativeDriver: true,
        }),
        Animated.timing(ringPulse, {
          toValue: 0,
          duration: 2200,
          useNativeDriver: true,
        }),
      ]),
    );

    entrance.start();
    ringLoop.start();

    getPitcherWarnings().then(result => {
      if (result.data) setWarnings(result.data.length);
    });

    return () => {
      entrance.stop();
      ringLoop.stop();
    };
  }, [fadeAnim, slideAnim, ringPulse]);

  const outerRingScale = ringPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.055],
  });
  const outerRingOpacity = ringPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.42, 0.92],
  });
  /** In phase with the outer ring so the logo reads as a soft pulse, not a sideways “wobble.” */
  const innerRingScale = ringPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.045],
  });
  const innerRingOpacity = ringPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.52, 0.95],
  });

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#000000', '#000000', '#030308']}
        locations={[0, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}>
          <View style={styles.topBar}>
            <View style={styles.systemOnlineRow}>
              <View style={styles.onlineDot} />
              <Text style={styles.systemOnlineText}>SYSTEM ONLINE</Text>
            </View>
            <Text style={styles.version}>V1.0</Text>
          </View>

          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [{translateY: slideAnim}],
            }}>
            {showGreeting ? (
              <GreetingHeader email={userEmail} />
            ) : null}

            <View
              style={[
                styles.logoBlock,
                showGreeting ? null : styles.logoBlockTightTop,
              ]}>
              <View style={styles.diamondStage}>
                <Animated.View
                  style={[
                    styles.heroRingOuter,
                    {
                      opacity: outerRingOpacity,
                      transform: [{scale: outerRingScale}],
                    },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.heroRingInner,
                    {
                      opacity: innerRingOpacity,
                      transform: [{scale: innerRingScale}],
                    },
                  ]}
                />
                <View style={styles.diamondCore}>
                  <Text style={styles.diamondIcon}>◇</Text>
                </View>
              </View>
              <Text style={styles.logoText}>TILTBOX</Text>
              <View style={styles.taglineRow}>
                <View style={styles.taglineLine} />
                <Text style={styles.tagline}>PARLAY PROTECTION</Text>
                <View style={styles.taglineLine} />
              </View>
            </View>

            <TouchableOpacity
              onPress={() => navigation.navigate('BuildFromHome')}
              activeOpacity={0.9}
              style={styles.ctaWrapper}>
              <LinearGradient
                colors={[
                  'rgba(10, 12, 22, 0.97)',
                  'rgba(5, 6, 12, 0.99)',
                  'rgba(3, 3, 8, 1)',
                ]}
                style={styles.ctaCard}>
                <LinearGradient
                  colors={[
                    'rgba(212,184,120,0.1)',
                    'rgba(212,184,120,0.02)',
                  ]}
                  style={StyleSheet.absoluteFill}
                />
                <Text style={styles.ctaTitle}>CHECK YOUR PARLAY</Text>
                <Text style={styles.ctaSub}>
                  Enter your legs. Run the SIM.{'\n'}Eliminate legs that cost you
                  wins.
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <View style={styles.statCornerTL} />
                <View style={styles.statCornerTR} />
                <Text style={styles.statLabel}>SCANNED</Text>
                <Text style={styles.statValue}>--</Text>
              </View>
              <View style={styles.statCard}>
                <View style={styles.statCornerTL} />
                <View style={styles.statCornerTR} />
                <Text style={styles.statLabel}>WARNINGS</Text>
                <Text
                  style={[
                    styles.statValue,
                    warnings > 0 ? styles.statValueGold : null,
                  ]}>
                  {warnings > 0 ? String(warnings) : '--'}
                </Text>
              </View>
              <View style={styles.statCard}>
                <View style={styles.statCornerTL} />
                <View style={styles.statCornerTR} />
                <Text style={styles.statLabel}>WIN RATE</Text>
                <Text style={styles.statValue}>--%</Text>
              </View>
            </View>

            <View style={styles.missionBlock}>
              <View style={styles.missionInner}>
                <Text style={styles.missionBracket}>[</Text>
                <Text style={styles.missionText}>
                  We help you neutralize the risk before it affects your bankroll.
                </Text>
                <Text style={styles.missionBracket}>]</Text>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  safe: {
    flex: 1,
  },
  scroll: {
    paddingBottom: Spacing.xxxl,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.sm,
  },
  systemOnlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.safe,
    shadowColor: Colors.safe,
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.85,
    shadowRadius: 4,
  },
  systemOnlineText: {
    ...Typography.monoSmall,
    color: Colors.safe,
    fontSize: 10,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  version: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 10,
  },
  logoBlock: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  logoBlockTightTop: {
    paddingTop: Spacing.md,
  },
  diamondStage: {
    width: HERO_STAGE,
    height: HERO_STAGE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  heroRingOuter: {
    position: 'absolute',
    width: HERO_RING_OUTER,
    height: HERO_RING_OUTER,
    borderRadius: HERO_RING_OUTER / 2,
    borderWidth: HERO_RING_STROKE,
    borderColor: Colors.goldDim,
    backgroundColor: 'transparent',
  },
  heroRingInner: {
    position: 'absolute',
    width: HERO_RING_INNER,
    height: HERO_RING_INNER,
    borderRadius: HERO_RING_INNER / 2,
    borderWidth: HERO_RING_STROKE,
    borderColor: Colors.gold,
    backgroundColor: 'transparent',
  },
  diamondCore: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  diamondIcon: {
    fontSize: HERO_DIAMOND_SIZE,
    lineHeight: Math.round(HERO_DIAMOND_SIZE * 1.08),
    color: Colors.gold,
    fontWeight: '600',
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
    marginTop: Math.round(HERO_DIAMOND_SIZE * 0.1),
  },
  logoText: {
    fontSize: 60,
    fontWeight: '600',
    letterSpacing: 16,
    color: Colors.textPrimary,
    lineHeight: 68,
    marginBottom: Spacing.sm,
  },
  taglineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    maxWidth: 360,
  },
  taglineLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.goldDim,
    maxWidth: 72,
  },
  tagline: {
    ...Typography.caption,
    color: Colors.textGold,
    letterSpacing: 4,
    fontSize: 10,
  },
  ctaWrapper: {
    marginHorizontal: Spacing.base,
    marginBottom: Spacing.lg,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(212, 184, 120, 0.78)',
    backgroundColor: 'rgba(6, 8, 14, 0.98)',
  },
  ctaCard: {
    paddingVertical: Spacing.xl + 4,
    paddingHorizontal: Spacing.xl,
    alignItems: 'center',
    overflow: 'hidden',
    borderRadius: 12,
  },
  ctaTitle: {
    ...Typography.button,
    color: Colors.gold,
    fontSize: 16,
    letterSpacing: 3.5,
    marginBottom: Spacing.sm,
    zIndex: 2,
  },
  ctaSub: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 20,
    zIndex: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: Spacing.base,
    marginBottom: Spacing.lg,
  },
  statCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: Colors.elevated,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(212, 184, 120, 0.14)',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xs,
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  statCornerTL: {
    position: 'absolute',
    top: 6,
    left: 6,
    width: 8,
    height: 8,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: 'rgba(212, 184, 120, 0.55)',
  },
  statCornerTR: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderTopWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(212, 184, 120, 0.55)',
  },
  statLabel: {
    ...Typography.statLabel,
    color: Colors.textMuted,
    fontSize: 9,
    marginBottom: Spacing.sm,
  },
  statValue: {
    ...Typography.mono,
    color: Colors.textPrimary,
    fontSize: 20,
    fontWeight: '500',
  },
  statValueGold: {
    color: Colors.gold,
  },
  missionBlock: {
    marginHorizontal: Spacing.base,
    paddingHorizontal: Spacing.xs,
    marginTop: Spacing.xs,
  },
  missionInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xs,
  },
  missionBracket: {
    ...Typography.mono,
    fontSize: 20,
    fontWeight: '300',
    color: Colors.textSecondary,
    opacity: 0.7,
    lineHeight: 24,
  },
  missionText: {
    ...Typography.body,
    flexShrink: 1,
    maxWidth: 300,
    color: Colors.textSecondary,
    fontStyle: 'italic',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    opacity: 0.9,
  },
});
