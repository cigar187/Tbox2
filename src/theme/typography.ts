import {TextStyle, Platform} from 'react-native';

const fontFamily = Platform.select({
  ios: 'System',
  android: 'Roboto',
});

const monoFamily = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
});

export const Typography: Record<string, TextStyle> = {
  heroScore: {
    fontFamily,
    fontSize: 72,
    fontWeight: '200',
    letterSpacing: -2,
  },
  grade: {
    fontFamily,
    fontSize: 64,
    fontWeight: '700',
    letterSpacing: -1,
  },
  greetingLabel: {
    fontFamily,
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  greetingName: {
    fontFamily,
    fontSize: 34,
    fontWeight: '200',
    letterSpacing: -0.5,
  },
  h1: {
    fontFamily,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  h2: {
    fontFamily,
    fontSize: 22,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  h3: {
    fontFamily,
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  body: {
    fontFamily,
    fontSize: 15,
    fontWeight: '400',
    letterSpacing: 0.1,
    lineHeight: 22,
  },
  bodyBold: {
    fontFamily,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  caption: {
    fontFamily,
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  mono: {
    fontFamily: monoFamily,
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: 1,
  },
  monoLarge: {
    fontFamily: monoFamily,
    fontSize: 24,
    fontWeight: '600',
    letterSpacing: 1.5,
  },
  monoSmall: {
    fontFamily: monoFamily,
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.8,
  },
  button: {
    fontFamily,
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  sportTab: {
    fontFamily,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 1.0,
    textTransform: 'uppercase',
  },
  statLabel: {
    fontFamily: monoFamily,
    fontSize: 10,
    fontWeight: '500',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  statValue: {
    fontFamily: monoFamily,
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
};
