import React, {useEffect, useState} from 'react';
import {View, ActivityIndicator, StyleSheet, StatusBar} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {NavigationContainer, DarkTheme} from '@react-navigation/native';
import {Colors} from './src/theme/colors';
import {SportProvider} from './src/context/SportContext';
import {ParlayProvider} from './src/context/ParlayContext';
import {SubscriptionProvider} from './src/context/SubscriptionContext';
import {SubscriptionPaywallHost} from './src/components/SubscriptionPaywallHost';
import BottomTabs from './src/navigation/BottomTabs';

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

export default function App() {
  const [ready, setReady] = useState(false);
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  /** Set from Firebase after sign-in — drives grandfather list + Settings email. */
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setReady(true);
      // Firebase: onAuthStateChanged → setSessionUserId(user?.uid ?? null), setSessionEmail(user?.email ?? null).
      setSessionUserId('local-dev-session');
      // setSessionEmail('info@cigar187.com'); // optional: test VIP grandfather locally
    }, 500);
    return () => clearTimeout(t);
  }, []);

  if (!ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.gold} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={Colors.background} />
      <SportProvider>
        <SubscriptionProvider
          userId={sessionUserId}
          userEmail={sessionEmail}
          accountCreatedAt={null}>
          <ParlayProvider>
            <NavigationContainer theme={NavTheme}>
              <BottomTabs />
            </NavigationContainer>
            <SubscriptionPaywallHost />
          </ParlayProvider>
        </SubscriptionProvider>
      </SportProvider>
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
