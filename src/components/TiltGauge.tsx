import React from 'react';
import {View, Text, StyleSheet, ViewStyle} from 'react-native';
import {Colors, getLegBorderColor, getRiskColor, getRiskLevel} from '../theme/colors';
import {Typography} from '../theme/typography';

/** Same outer diameter as parlay leg cards — home hero uses this size. */
export const TILT_GAUGE_LEG_CARD_SIZE = 64;

/** Outer ring stroke matches the gauge container. */
export const TILT_GAUGE_BORDER_WIDTH = 2;

/** Score text inside the gauge: `fontSize = size * this`. */
export const TILT_GAUGE_SCORE_FONT_SCALE = 0.3;

/** Risk label under the score (`WATCH`, etc.): `fontSize = size * this`. */
export const TILT_GAUGE_LEVEL_FONT_SCALE = 0.14;

/**
 * Same disc layout as the parlay tilt gauge (filled circle + 2px ring).
 * Use on Home with a gold border; ring and labels follow the same risk bands as the number.
 */
export function tiltGaugeDiscLayout(
  size: number,
  borderColor: string,
): ViewStyle {
  return {
    width: size,
    height: size,
    borderRadius: size / 2,
    borderWidth: TILT_GAUGE_BORDER_WIDTH,
    borderColor,
    backgroundColor: Colors.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  };
}

interface TiltGaugeProps {
  score: number;
  size?: number;
}

export default function TiltGauge({score, size = 56}: TiltGaugeProps) {
  const ringColor = getLegBorderColor(score);
  const color = getRiskColor(score);
  const level = getRiskLevel(score);

  return (
    <View style={tiltGaugeDiscLayout(size, ringColor)}>
      <Text
        style={[
          styles.score,
          {color, fontSize: size * TILT_GAUGE_SCORE_FONT_SCALE},
        ]}>
        {score}
      </Text>
      <Text
        style={[
          styles.level,
          {color, fontSize: size * TILT_GAUGE_LEVEL_FONT_SCALE},
        ]}>
        {level}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  score: {
    ...Typography.monoLarge,
    fontWeight: '700',
  },
  level: {
    ...Typography.caption,
    letterSpacing: 0.5,
  },
});
