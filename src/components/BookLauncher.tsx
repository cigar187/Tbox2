import React, {useState} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Linking,
  Alert,
} from 'react-native';
import {Colors} from '../theme/colors';
import {Typography} from '../theme/typography';
import {Spacing} from '../theme/spacing';

/** Same deep links as live TiltBox (incl. PrizePicks). */
const SPORTSBOOKS = [
  {
    id: 'dk',
    label: 'DraftKings',
    scheme: 'draftkings://',
    web: 'https://sportsbook.draftkings.com',
  },
  {
    id: 'fd',
    label: 'FanDuel',
    scheme: 'fanduel-sportsbook://',
    web: 'https://sportsbook.fanduel.com',
  },
  {
    id: 'hr',
    label: 'Hard Rock Bet',
    scheme: 'hardrockbet://',
    web: 'https://www.hardrock.bet',
  },
  {
    id: 'pp',
    label: 'PrizePicks',
    scheme: 'prizepicks://board',
    web: 'https://app.prizepicks.com/board',
  },
] as const;

interface Props {
  grade: string;
}

function getGradeMessage(grade: string) {
  switch (grade) {
    case 'A':
      return {
        header: 'READY TO PLACE IT?',
        sub: 'Your parlay is solid. Go get paid.',
        warn: false,
      };
    case 'B':
      return {
        header: 'LOOKING GOOD',
        sub:
          'Check the breakdown above for your relative weak leg — then decide.',
        warn: false,
      };
    case 'C':
      return {
        header: 'DECENT ODDS',
        sub: 'Not bad, but keep your bankroll in check.',
        warn: false,
      };
    case 'D':
      return {
        header: 'PROCEED WITH CAUTION',
        sub: 'This parlay has issues. Are you sure about this?',
        warn: true,
      };
    case 'F':
    default:
      return {
        header: 'TILT WARNING',
        sub: 'This parlay is high risk. We strongly advise against it.',
        warn: true,
      };
  }
}

export function BookLauncher({grade}: Props) {
  const [confirmed, setConfirmed] = useState(false);
  const msg = getGradeMessage(grade);

  const openBook = async (scheme: string, web: string) => {
    try {
      const canOpen = await Linking.canOpenURL(scheme);
      if (canOpen) {
        await Linking.openURL(scheme);
      } else {
        await Linking.openURL(web);
      }
    } catch {
      await Linking.openURL(web);
    }
  };

  const handleBookPress = (scheme: string, web: string) => {
    if (msg.warn && !confirmed) {
      Alert.alert(
        'Are you sure?',
        'Tilt detected significant risk in this parlay. You may want to remove the weak link before placing this bet.',
        [
          {text: 'Go Back', style: 'cancel'},
          {
            text: 'Place It Anyway',
            style: 'destructive',
            onPress: () => {
              setConfirmed(true);
              openBook(scheme, web);
            },
          },
        ],
      );
    } else {
      openBook(scheme, web);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.divider} />
      <Text style={[styles.header, msg.warn && {color: Colors.danger}]}>
        {msg.header}
      </Text>
      <Text style={styles.subtext}>{msg.sub}</Text>
      <View style={styles.bookRow}>
        {SPORTSBOOKS.map(book => (
          <TouchableOpacity
            key={book.id}
            style={[styles.bookBtn, msg.warn && styles.bookBtnWarn]}
            onPress={() => handleBookPress(book.scheme, book.web)}
            activeOpacity={0.7}>
            <Text style={styles.bookLabel}>{book.label}</Text>
            <Text
              style={[styles.bookArrow, msg.warn && {color: Colors.danger}]}>
              →
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: Spacing.md,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(201, 168, 76, 0.08)',
    marginBottom: Spacing.md,
  },
  header: {
    ...Typography.caption,
    color: Colors.gold,
    fontSize: 11,
    letterSpacing: 3,
    textAlign: 'center',
    marginBottom: 6,
  },
  subtext: {
    ...Typography.body,
    color: Colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
    marginBottom: Spacing.base,
  },
  bookRow: {
    gap: Spacing.sm,
  },
  bookBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    backgroundColor: Colors.card,
  },
  bookLabel: {
    ...Typography.bodyBold,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  bookArrow: {
    color: Colors.gold,
    fontSize: 18,
  },
  bookBtnWarn: {
    borderColor: 'rgba(255, 51, 68, 0.15)',
  },
});
