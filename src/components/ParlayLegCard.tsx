import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import {resolveDisplayTiltScore} from '../utils/normalizeTiltApi';
import {Colors, getLegBorderColor} from '../theme/colors';
import {Typography} from '../theme/typography';
import {Spacing} from '../theme/spacing';
import {ParlayLeg, TiltResult} from '../data/types';
import TiltGauge, {TILT_GAUGE_LEG_CARD_SIZE} from './TiltGauge';

interface ParlayLegCardProps {
  leg: ParlayLeg;
  result?: TiltResult;
  isWeakLink?: boolean;
  onRemove: () => void;
  onTap: () => void;
  onDirectionChange: (direction: 'OVER' | 'UNDER') => void;
}

export default function ParlayLegCard({
  leg,
  result,
  isWeakLink,
  onRemove,
  onTap,
  onDirectionChange,
}: ParlayLegCardProps) {
  const scoreParsed = resolveDisplayTiltScore(result, leg);

  // Outline follows the tilt score only (same bands as the dial). O/U is shown by the two buttons, not the frame.
  const borderColor =
    scoreParsed != null
      ? getLegBorderColor(scoreParsed)
      : Colors.cardBorderActive;

  return (
    <TouchableOpacity
      style={[styles.card, {borderColor}]}
      onPress={onTap}
      activeOpacity={0.85}>
      <TouchableOpacity
        style={styles.removeBtn}
        onPress={onRemove}
        hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
        <Text style={styles.removeX}>✕</Text>
      </TouchableOpacity>

      <View style={styles.topRow}>
        <View style={styles.meta}>
          <View style={styles.badgeRow}>
            <View style={styles.sportBadge}>
              <Text style={styles.sportText}>{leg.sport}</Text>
            </View>
            {isWeakLink ? (
              <View style={styles.weakBadge}>
                <Text style={styles.weakBadgeText}>WEAKEST LEG</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.playerName}>{leg.playerName}</Text>
          <Text style={styles.matchup}>
            {leg.team} VS {leg.opponent}
          </Text>
          <Text style={styles.propLabel}>{leg.propType}</Text>
          <Text style={styles.propLine}>{leg.line}</Text>
        </View>
        {scoreParsed != null ? (
          <TiltGauge score={scoreParsed} size={TILT_GAUGE_LEG_CARD_SIZE} />
        ) : (
          <View style={styles.scoringIndicator}>
            <Text style={styles.scoringText}>⟳</Text>
          </View>
        )}
      </View>

      <Text style={styles.tapHint}>TAP FOR THREAT PROFILE</Text>

      <View style={styles.divider} />

      <View style={styles.buttonRow}>
        <TouchableOpacity
          style={[
            styles.dirBtn,
            styles.overBtn,
            leg.direction === 'OVER' && styles.overActive,
          ]}
          onPress={() => onDirectionChange('OVER')}>
          <Text
            style={[
              styles.dirText,
              leg.direction === 'OVER' && styles.overActiveText,
            ]}>
            O {leg.line}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.dirBtn,
            styles.underBtn,
            leg.direction === 'UNDER' && styles.underActive,
          ]}
          onPress={() => onDirectionChange('UNDER')}>
          <Text
            style={[
              styles.dirText,
              leg.direction === 'UNDER' && styles.underActiveText,
            ]}>
            U {leg.line}
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderRadius: 12,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    position: 'relative',
  },
  removeBtn: {
    position: 'absolute',
    top: Spacing.sm,
    right: Spacing.sm,
    zIndex: 10,
  },
  removeX: {
    color: Colors.textMuted,
    fontSize: 14,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
    paddingRight: Spacing.xl,
  },
  meta: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  weakBadge: {
    backgroundColor: Colors.dangerGlow,
    borderWidth: 1,
    borderColor: Colors.dangerDim,
    borderRadius: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  weakBadgeText: {
    ...Typography.caption,
    color: Colors.danger,
    fontSize: 9,
    letterSpacing: 1,
  },
  sportBadge: {
    backgroundColor: Colors.elevated,
    borderRadius: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  sportText: {
    ...Typography.caption,
    color: Colors.textGold,
    fontSize: 10,
  },
  playerName: {
    ...Typography.bodyBold,
    color: Colors.textPrimary,
    fontSize: 17,
  },
  matchup: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  propLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: Spacing.sm,
  },
  propLine: {
    ...Typography.monoLarge,
    color: Colors.textPrimary,
    fontSize: 22,
  },
  scoringIndicator: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: Colors.goldDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoringText: {
    color: Colors.goldDim,
    fontSize: 18,
  },
  tapHint: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 10,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  divider: {
    height: 0.5,
    backgroundColor: Colors.cardBorder,
    marginBottom: Spacing.sm,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  dirBtn: {
    flex: 1,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    minHeight: 44,
  },
  overBtn: {
    backgroundColor: Colors.safeGlow,
    borderColor: Colors.safeDim,
  },
  overActive: {
    backgroundColor: Colors.safe,
    borderColor: Colors.safe,
  },
  underBtn: {
    backgroundColor: Colors.dangerGlow,
    borderColor: Colors.dangerDim,
  },
  underActive: {
    backgroundColor: Colors.dangerDim,
    borderColor: Colors.danger,
  },
  dirText: {
    ...Typography.button,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  overActiveText: {
    color: Colors.background,
  },
  underActiveText: {
    color: Colors.textPrimary,
  },
});
