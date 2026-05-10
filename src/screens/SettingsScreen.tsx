import React, {useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Alert,
  Linking,
  Platform,
  ActivityIndicator,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Colors} from '../theme/colors';
import {Typography} from '../theme/typography';
import {Spacing} from '../theme/spacing';
import {purchasesLogOut} from '../services/purchases';
import {useSubscription} from '../context/SubscriptionContext';
import {GlassCard} from '../components/GlassCard';

const APP_VERSION = '1.0.0';

export default function SettingsScreen() {
  const [faceIdEnabled, setFaceIdEnabled] = useState(false);
  const {
    isPremium,
    purchasesLoading,
    purchasesConfigured,
    restore,
    userEmail,
  } = useSubscription();

  /** Remove local placeholder — email comes from auth via SubscriptionProvider (see App.tsx). */

  function openUrl(url: string) {
    Linking.openURL(url).catch(() => {});
  }

  async function handleRestore() {
    if (!purchasesConfigured) {
      Alert.alert(
        'Restore',
        'Subscriptions need a native iOS build with your RevenueCat key configured.',
      );
      return;
    }
    try {
      await restore();
      Alert.alert(
        'Restore complete',
        'If this Apple ID has an active subscription, Premium should show as active.',
      );
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Try again later.';
      Alert.alert('Restore failed', msg);
    }
  }

  function handleSignOut() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          void purchasesLogOut().catch(() => {});
        },
      },
    ]);
  }

  function handleDeleteAccount() {
    Alert.alert(
      'Delete Account',
      'This permanently removes your account and all associated data.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {},
        },
      ],
    );
  }

  function handleChangePassword() {
    Alert.alert(
      'Change Password',
      'Password updates will be available once account sign-in is connected.',
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.screenTitle}>SETTINGS</Text>

        <Text style={[styles.sectionLabel, styles.sectionLabelFirst]}>ACCOUNT</Text>
        <GlassCard style={styles.cardPad}>
          <Text style={styles.miniLabel}>EMAIL</Text>
          <Text
            style={[
              styles.emailValue,
              !userEmail?.trim() && styles.emailPlaceholder,
            ]}>
            {userEmail?.trim() || ''}
          </Text>
        </GlassCard>

        <Text style={styles.sectionLabel}>SUBSCRIPTION</Text>
        <GlassCard style={styles.cardPad}>
          <Text style={styles.miniLabel}>STATUS</Text>
          {purchasesLoading ? (
            <View style={styles.statusRow}>
              <ActivityIndicator color={Colors.gold} size="small" />
              <Text style={styles.valueMuted}>Checking…</Text>
            </View>
          ) : isPremium ? (
            <View style={styles.premiumRow}>
              <View style={styles.premiumDot} />
              <Text style={styles.premiumText}>TiltBox Premium · Active</Text>
            </View>
          ) : (
            <Text style={styles.valueMuted}>Free plan</Text>
          )}
        </GlassCard>

        <TouchableOpacity activeOpacity={0.75} onPress={handleRestore}>
          <GlassCard style={styles.actionCard}>
            <Text style={styles.actionTitle}>Restore Purchases</Text>
            <Text style={styles.chevron}>›</Text>
          </GlassCard>
        </TouchableOpacity>

        {Platform.OS === 'ios' ? (
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() =>
              openUrl('https://apps.apple.com/account/subscriptions')
            }>
            <GlassCard style={styles.actionCard}>
              <Text style={styles.actionTitle}>Manage in App Store</Text>
              <Text style={styles.chevron}>›</Text>
            </GlassCard>
          </TouchableOpacity>
        ) : null}

        <Text style={styles.sectionLabel}>SECURITY</Text>
        <TouchableOpacity activeOpacity={0.75} onPress={handleChangePassword}>
          <GlassCard style={styles.actionCard}>
            <Text style={styles.actionTitle}>Change Password</Text>
            <Text style={styles.chevron}>›</Text>
          </GlassCard>
        </TouchableOpacity>

        <GlassCard style={styles.actionCard}>
          <Text style={styles.actionTitle}>
            {Platform.OS === 'ios' ? 'Use Face ID' : 'Use biometric lock'}
          </Text>
          <Switch
            value={faceIdEnabled}
            onValueChange={setFaceIdEnabled}
            trackColor={{
              false: 'rgba(255,255,255,0.12)',
              true: Colors.goldDim,
            }}
            thumbColor={faceIdEnabled ? Colors.gold : Colors.textPrimary}
            ios_backgroundColor="rgba(255,255,255,0.12)"
          />
        </GlassCard>

        <TouchableOpacity
          style={styles.signOutBtn}
          onPress={handleSignOut}
          activeOpacity={0.8}>
          <Text style={styles.signOutText}>SIGN OUT</Text>
        </TouchableOpacity>

        <Text style={[styles.sectionLabel, styles.accountMgmtLabel]}>
          ACCOUNT MANAGEMENT
        </Text>
        <TouchableOpacity activeOpacity={0.75} onPress={handleDeleteAccount}>
          <GlassCard style={styles.deleteRowCard}>
            <Text style={styles.deleteTitle}>Delete Account</Text>
            <Text style={styles.chevron}>›</Text>
          </GlassCard>
        </TouchableOpacity>
        <Text style={styles.deleteDisclaimer}>
          PERMANENTLY REMOVES YOUR ACCOUNT AND ALL ASSOCIATED DATA.
        </Text>

        <View style={styles.footer}>
          <Text style={styles.footerText}>TiltBox v{APP_VERSION}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.xxxl,
  },
  screenTitle: {
    ...Typography.h2,
    color: Colors.textPrimary,
    letterSpacing: 4,
    fontSize: 22,
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  sectionLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 10,
    letterSpacing: 3,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  sectionLabelFirst: {
    marginTop: Spacing.xs,
  },
  accountMgmtLabel: {
    marginTop: Spacing.xl + 8,
  },
  cardPad: {
    paddingVertical: 16,
  },
  miniLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 10,
    letterSpacing: 2,
    marginBottom: 8,
  },
  emailValue: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontSize: 16,
    minHeight: 22,
  },
  emailPlaceholder: {
    color: Colors.textMuted,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  valueMuted: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontSize: 16,
  },
  premiumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  premiumDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.safe,
  },
  premiumText: {
    ...Typography.body,
    color: Colors.safe,
    fontSize: 16,
    fontWeight: '600',
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    marginBottom: Spacing.sm,
  },
  deleteRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    marginBottom: Spacing.sm,
    borderColor: 'rgba(255,51,68,0.15)',
  },
  actionTitle: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontSize: 16,
  },
  chevron: {
    color: Colors.textMuted,
    fontSize: 24,
    fontWeight: '300',
  },
  deleteTitle: {
    ...Typography.body,
    color: Colors.danger,
    fontSize: 16,
  },
  signOutBtn: {
    marginTop: Spacing.lg,
    backgroundColor: 'rgba(255,51,68,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,51,68,0.2)',
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: 'center',
  },
  signOutText: {
    ...Typography.button,
    color: Colors.danger,
    fontSize: 13,
    letterSpacing: 1,
  },
  deleteDisclaimer: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 10,
    letterSpacing: 1.2,
    marginTop: Spacing.sm,
    lineHeight: 16,
  },
  footer: {
    alignItems: 'center',
    marginTop: Spacing.xxl,
  },
  footerText: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 10,
    letterSpacing: 2,
  },
});
