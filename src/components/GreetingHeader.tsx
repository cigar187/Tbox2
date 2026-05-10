import React, {useMemo} from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {Colors} from '../theme/colors';
import {Typography} from '../theme/typography';
import {Spacing} from '../theme/spacing';
import {getGreetingPeriod, getGreetingLabel, getFirstName} from '../services/greeting';

interface GreetingHeaderProps {
  email: string | null;
}

export default function GreetingHeader({email}: GreetingHeaderProps) {
  const period = useMemo(() => getGreetingPeriod(), []);
  const label = getGreetingLabel(period);
  const firstName = getFirstName(email);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.name}>{firstName}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  label: {
    ...Typography.greetingLabel,
    color: Colors.textGold,
    marginBottom: 2,
  },
  name: {
    ...Typography.greetingName,
    color: Colors.textPrimary,
  },
});
