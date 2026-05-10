import React from 'react';
import {View, StyleSheet, StyleProp, ViewStyle} from 'react-native';
import {Colors} from '../theme/colors';

interface Props {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Rounded elevated card — matches live TiltBox settings “glass” blocks. */
export function GlassCard({children, style}: Props) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.45,
    shadowRadius: 24,
    elevation: 8,
  },
});
