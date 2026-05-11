import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {NavigationContainer, DarkTheme} from '@react-navigation/native';
import {Colors} from './src/theme/colors';
import {Typography} from './src/theme/typography';
import {SportProvider} from './src/context/SportContext';
import {ParlayProvider} from './src/context/ParlayContext';
import {SubscriptionProvider} from './src/context/SubscriptionContext';
import {SubscriptionPaywallHost} from './src/components/SubscriptionPaywallHost';
import {AuthProvider, useAuth} from './src/context/AuthContext';
import BottomTabs from './src/navigation/BottomTabs';
import AuthScreen from './src/screens/AuthScreen';
import {
  getBiometricLabel,
  getBiometricType,
  isBiometricEnabled,
  promptBiometric,
} from './src/services/biometric';

const NavTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: Colors.background,
    card: Colors.surface,
    border: Colors.cardBorder,
    primary: Colors.gold,
  },
};

function AuthenticatedShell({children}: {children: React.ReactNode}) {
  const {userId} = useAuth();
  const [bioLocked, setBioLocked] = useState(false);
  const [bioLabel, setBioLabel] = useState('');

  const runBiometricGate = useCallback(async () => {
    const type = await getBiometricType();
    const enabled = await isBiometricEnabled();
    if (type && enabled) {
      setBioLabel(getBiometricLabel(type));
      setBioLocked(true);
      const ok = await promptBiometric('Unlock TBox2');
      if (ok) setBioLocked(false);
    }
  }, []);

  useEffect(() => {
    void runBiometricGate();
  }, [userId, runBiometricGate]);

  const retryBiometric = useCallback(async () => {
    const ok = await promptBiometric('Unlock TBox2');
    if (ok) setBioLocked(false);
  }, []);

  if (bioLocked) {
    return (
      <View style={lockStyles.screen}>
        <Text style={lockStyles.icon}>◇</Text>
        <Text style={lockStyles.title}>TILTBOX</Text>
        <Text style={lockStyles.subtitle}>
          Tap to unlock with {bioLabel || 'biometrics'}
        </Text>
        <TouchableOpacity
          style={lockStyles.unlockBtn}
          onPress={retryBiometric}
          activeOpacity={0.7}>
          <Text style={lockStyles.unlockText}>UNLOCK</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return <>{children}</>;
}

function AppGate() {
  const {ready, userId, userEmail, accountCreatedAt, signIn, signUp} = useAuth();

  if (!ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.gold} />
      </View>
    );
  }

  if (!userId) {
    return <AuthScreen onSignIn={signIn} onSignUp={signUp} />;
  }

  return (
    <AuthenticatedShell>
      <SportProvider>
        <SubscriptionProvider
          key={userId}
          userId={userId}
          userEmail={userEmail}
          accountCreatedAt={accountCreatedAt}>
          <ParlayProvider>
            <NavigationContainer theme={NavTheme}>
              <BottomTabs />
            </NavigationContainer>
            <SubscriptionPaywallHost />
          </ParlayProvider>
        </SubscriptionProvider>
      </SportProvider>
    </AuthenticatedShell>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={Colors.background} />
      <AuthProvider>
        <AppGate />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

const lockStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  icon: {
    fontSize: 48,
    color: Colors.gold,
    marginBottom: 16,
  },
  title: {
    ...Typography.h1,
    color: Colors.textPrimary,
    fontSize: 28,
    letterSpacing: 8,
    marginBottom: 12,
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 32,
  },
  unlockBtn: {
    backgroundColor: Colors.gold,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 48,
  },
  unlockText: {
    ...Typography.button,
    color: Colors.background,
    fontSize: 14,
  },
});
