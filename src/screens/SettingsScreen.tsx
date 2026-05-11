import React, {useState, useEffect, useCallback} from 'react';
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
  Modal,
  TextInput,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Colors} from '../theme/colors';
import {Typography} from '../theme/typography';
import {Spacing} from '../theme/spacing';
import {purchasesLogOut} from '../services/purchases';
import {useSubscription} from '../context/SubscriptionContext';
import {useAuth} from '../context/AuthContext';
import {
  changePassword,
  deleteAccount,
} from '../services/firebase';
import {
  getBiometricType,
  getBiometricLabel,
  isBiometricEnabled,
  setBiometricEnabled,
  type BiometricType,
} from '../services/biometric';
import {GlassCard} from '../components/GlassCard';
import {MONTHLY_PRICE_DISPLAY} from '../config/subscriptions';

const APP_VERSION = '1.0.0';

export default function SettingsScreen() {
  const {
    isPremium,
    purchasesLoading,
    purchasesConfigured,
    restore,
    userEmail,
    openIntroPaywall,
  } = useSubscription();
  const {signOut} = useAuth();

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [bioType, setBioType] = useState<BiometricType>(null);
  const [bioEnabled, setBioEnabled] = useState(false);

  useEffect(() => {
    void loadBiometricState();
  }, []);

  const loadBiometricState = async () => {
    const type = await getBiometricType();
    setBioType(type);
    if (type) {
      const enabled = await isBiometricEnabled();
      setBioEnabled(enabled);
    }
  };

  const toggleBiometric = useCallback(async (value: boolean) => {
    setBioEnabled(value);
    await setBiometricEnabled(value);
  }, []);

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
          void (async () => {
            await purchasesLogOut().catch(() => {});
            await signOut().catch(() => {});
          })();
        },
      },
    ]);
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
            {userEmail?.trim() || 'Not signed in'}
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

        {!isPremium && (
          <TouchableOpacity activeOpacity={0.75} onPress={openIntroPaywall}>
            <GlassCard style={[styles.actionCard, styles.upgradeCard]}>
              <View>
                <Text style={styles.upgradeTitle}>Upgrade to Premium</Text>
                <Text style={styles.upgradeSubtitle}>
                  {MONTHLY_PRICE_DISPLAY} / month · Cancel anytime
                </Text>
              </View>
              <Text style={[styles.chevron, {color: Colors.gold}]}>›</Text>
            </GlassCard>
          </TouchableOpacity>
        )}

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
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => setShowPasswordModal(true)}>
          <GlassCard style={styles.actionCard}>
            <Text style={styles.actionTitle}>Change Password</Text>
            <Text style={styles.chevron}>›</Text>
          </GlassCard>
        </TouchableOpacity>

        {bioType ? (
          <GlassCard style={styles.actionCard}>
            <Text style={styles.actionTitle}>
              Use {getBiometricLabel(bioType)}
            </Text>
            <Switch
              value={bioEnabled}
              onValueChange={toggleBiometric}
              trackColor={{
                false: 'rgba(255,255,255,0.1)',
                true: Colors.goldDim,
              }}
              thumbColor={bioEnabled ? Colors.gold : Colors.textMuted}
              ios_backgroundColor="rgba(255,255,255,0.1)"
            />
          </GlassCard>
        ) : null}

        <TouchableOpacity
          style={styles.signOutBtn}
          onPress={handleSignOut}
          activeOpacity={0.8}>
          <Text style={styles.signOutText}>SIGN OUT</Text>
        </TouchableOpacity>

        <Text style={[styles.sectionLabel, styles.accountMgmtLabel]}>
          ACCOUNT MANAGEMENT
        </Text>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => setShowDeleteModal(true)}>
          <GlassCard style={styles.deleteRowCard}>
            <Text style={styles.deleteTitle}>Delete Account</Text>
            <Text style={styles.chevron}>›</Text>
          </GlassCard>
        </TouchableOpacity>
        <Text style={styles.deleteDisclaimer}>
          Permanently removes your account and all associated data.
        </Text>

        <View style={styles.footer}>
          <Text style={styles.footerText}>TBox2 v{APP_VERSION}</Text>
        </View>
      </ScrollView>

      <ChangePasswordModal
        visible={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
      />
      <DeleteAccountModal
        visible={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onDeleted={async () => {
          await purchasesLogOut().catch(() => {});
        }}
      />
    </SafeAreaView>
  );
}

function ChangePasswordModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const [current, setCurrent] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const reset = () => {
    setCurrent('');
    setNewPw('');
    setConfirm('');
    setShowCurrent(false);
    setShowNew(false);
    setShowConfirm(false);
    setError('');
    setLoading(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = async () => {
    setError('');
    if (!current.trim()) {
      setError('Enter your current password.');
      return;
    }
    if (newPw.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPw !== confirm) {
      setError('New passwords do not match.');
      return;
    }
    if (current === newPw) {
      setError('New password must be different from your current password.');
      return;
    }

    setLoading(true);
    try {
      await changePassword(current, newPw);
      Alert.alert('Done', 'Your password has been updated.', [
        {text: 'OK', onPress: handleClose},
      ]);
    } catch (e: unknown) {
      const code =
        typeof e === 'object' && e !== null && 'code' in e
          ? String((e as {code?: string}).code)
          : '';
      const msg =
        code === 'auth/wrong-password' || code === 'auth/invalid-credential'
          ? 'Current password is incorrect.'
          : code === 'auth/weak-password'
            ? 'New password is too weak. Use at least 6 characters.'
            : 'Something went wrong. Try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={modalStyles.overlay}>
        <View style={modalStyles.content}>
          <View style={modalStyles.header}>
            <Text style={modalStyles.title}>CHANGE PASSWORD</Text>
            <TouchableOpacity
              onPress={handleClose}
              hitSlop={{top: 16, bottom: 16, left: 16, right: 16}}>
              <Text style={modalStyles.close}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={modalStyles.body}
            keyboardShouldPersistTaps="handled">
            <Text style={modalStyles.inputLabel}>CURRENT PASSWORD</Text>
            <View style={modalStyles.passwordRow}>
              <TextInput
                style={[modalStyles.input, modalStyles.passwordInput]}
                value={current}
                onChangeText={setCurrent}
                secureTextEntry={!showCurrent}
                placeholderTextColor={Colors.textMuted}
                placeholder="Enter current password"
                selectionColor={Colors.gold}
              />
              <TouchableOpacity
                style={modalStyles.eyeBtn}
                onPress={() => setShowCurrent(v => !v)}
                hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
                <Text style={modalStyles.eyeIcon}>
                  {showCurrent ? '◉' : '◎'}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={modalStyles.inputLabel}>NEW PASSWORD</Text>
            <View style={modalStyles.passwordRow}>
              <TextInput
                style={[modalStyles.input, modalStyles.passwordInput]}
                value={newPw}
                onChangeText={setNewPw}
                secureTextEntry={!showNew}
                placeholderTextColor={Colors.textMuted}
                placeholder="At least 6 characters"
                selectionColor={Colors.gold}
              />
              <TouchableOpacity
                style={modalStyles.eyeBtn}
                onPress={() => setShowNew(v => !v)}
                hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
                <Text style={modalStyles.eyeIcon}>
                  {showNew ? '◉' : '◎'}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={modalStyles.inputLabel}>CONFIRM NEW PASSWORD</Text>
            <View style={modalStyles.passwordRow}>
              <TextInput
                style={[modalStyles.input, modalStyles.passwordInput]}
                value={confirm}
                onChangeText={setConfirm}
                secureTextEntry={!showConfirm}
                placeholderTextColor={Colors.textMuted}
                placeholder="Re-enter new password"
                selectionColor={Colors.gold}
              />
              <TouchableOpacity
                style={modalStyles.eyeBtn}
                onPress={() => setShowConfirm(v => !v)}
                hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
                <Text style={modalStyles.eyeIcon}>
                  {showConfirm ? '◉' : '◎'}
                </Text>
              </TouchableOpacity>
            </View>

            {error ? (
              <View style={modalStyles.errorBox}>
                <Text style={modalStyles.errorText}>{error}</Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={[modalStyles.submitBtn, loading && {opacity: 0.6}]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.8}>
              {loading ? (
                <ActivityIndicator color={Colors.background} />
              ) : (
                <Text style={modalStyles.submitText}>UPDATE PASSWORD</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function DeleteAccountModal({
  visible,
  onClose,
  onDeleted,
}: {
  visible: boolean;
  onClose: () => void;
  onDeleted: () => Promise<void>;
}) {
  const [password, setPassword] = useState('');
  const [showDeletePw, setShowDeletePw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'warning' | 'confirm'>('warning');

  const reset = () => {
    setPassword('');
    setShowDeletePw(false);
    setError('');
    setLoading(false);
    setStep('warning');
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleDelete = async () => {
    setError('');
    if (!password.trim()) {
      setError('Enter your password to confirm deletion.');
      return;
    }

    setLoading(true);
    try {
      await deleteAccount(password);
      await onDeleted();
      reset();
      onClose();
    } catch (e: unknown) {
      const code =
        typeof e === 'object' && e !== null && 'code' in e
          ? String((e as {code?: string}).code)
          : '';
      const msg =
        code === 'auth/wrong-password' || code === 'auth/invalid-credential'
          ? 'Incorrect password.'
          : 'Something went wrong. Try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={modalStyles.overlay}>
        <View style={modalStyles.content}>
          <View style={modalStyles.header}>
            <Text style={[modalStyles.title, {color: Colors.danger}]}>
              DELETE ACCOUNT
            </Text>
            <TouchableOpacity
              onPress={handleClose}
              hitSlop={{top: 16, bottom: 16, left: 16, right: 16}}>
              <Text style={modalStyles.close}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={modalStyles.body}
            keyboardShouldPersistTaps="handled">
            {step === 'warning' ? (
              <>
                <View style={deleteStyles.warningBox}>
                  <Text style={deleteStyles.warningTitle}>
                    This action is permanent
                  </Text>
                  <Text style={deleteStyles.warningText}>
                    Deleting your account will:
                  </Text>
                  <Text style={deleteStyles.bulletItem}>
                    {'\u2022'} Permanently delete your account and profile
                  </Text>
                  <Text style={deleteStyles.bulletItem}>
                    {'\u2022'} Remove all your saved parlays and history
                  </Text>
                  <Text style={deleteStyles.bulletItem}>
                    {'\u2022'} Remove all your personal data from our servers
                  </Text>
                  <Text style={[deleteStyles.warningText, {marginTop: 16}]}>
                    This cannot be undone. If you change your mind later, you
                    will need to create a new account.
                  </Text>
                </View>

                <TouchableOpacity
                  style={deleteStyles.proceedBtn}
                  onPress={() => setStep('confirm')}
                  activeOpacity={0.8}>
                  <Text style={deleteStyles.proceedText}>
                    I UNDERSTAND, CONTINUE
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={deleteStyles.cancelBtn}
                  onPress={handleClose}
                  activeOpacity={0.8}>
                  <Text style={deleteStyles.cancelText}>CANCEL</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={deleteStyles.confirmLabel}>
                  Enter your password to permanently delete your account.
                </Text>

                <Text style={modalStyles.inputLabel}>PASSWORD</Text>
                <View style={modalStyles.passwordRow}>
                  <TextInput
                    style={[modalStyles.input, modalStyles.passwordInput]}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showDeletePw}
                    placeholderTextColor={Colors.textMuted}
                    placeholder="Enter your password"
                    selectionColor={Colors.gold}
                    autoFocus
                  />
                  <TouchableOpacity
                    style={modalStyles.eyeBtn}
                    onPress={() => setShowDeletePw(v => !v)}
                    hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
                    <Text style={modalStyles.eyeIcon}>
                      {showDeletePw ? '◉' : '◎'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {error ? (
                  <View style={modalStyles.errorBox}>
                    <Text style={modalStyles.errorText}>{error}</Text>
                  </View>
                ) : null}

                <TouchableOpacity
                  style={[deleteStyles.deleteBtn, loading && {opacity: 0.6}]}
                  onPress={handleDelete}
                  disabled={loading}
                  activeOpacity={0.8}>
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={deleteStyles.deleteBtnText}>
                      DELETE MY ACCOUNT
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={deleteStyles.cancelBtn}
                  onPress={() => setStep('warning')}
                  activeOpacity={0.8}>
                  <Text style={deleteStyles.cancelText}>GO BACK</Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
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
  upgradeCard: {
    borderColor: 'rgba(212,184,120,0.35)',
    backgroundColor: 'rgba(212,184,120,0.05)',
    marginBottom: Spacing.sm,
  },
  upgradeTitle: {
    ...Typography.bodyBold,
    color: Colors.gold,
    fontSize: 16,
  },
  upgradeSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontSize: 10,
    letterSpacing: 1,
    marginTop: 3,
    fontWeight: '400',
    textTransform: 'none',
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
    letterSpacing: 0.5,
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

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'flex-end',
  },
  content: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
    borderTopWidth: 1,
    borderColor: Colors.hudBorder,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.frostedGlassBorder,
  },
  title: {
    ...Typography.caption,
    color: Colors.gold,
    fontSize: 11,
    letterSpacing: 4,
  },
  close: {color: Colors.textMuted, fontSize: 20},
  body: {padding: 24},
  inputLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 9,
    letterSpacing: 2,
    marginBottom: 6,
    marginTop: 16,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: Colors.hudBorder,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: Colors.textPrimary,
    fontSize: 16,
    fontFamily: Platform.select({ios: 'System', android: 'Roboto'}),
  },
  passwordRow: {
    position: 'relative',
  },
  passwordInput: {
    paddingRight: 50,
  },
  eyeBtn: {
    position: 'absolute',
    right: 14,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  eyeIcon: {
    fontSize: 20,
    color: Colors.textMuted,
  },
  errorBox: {
    backgroundColor: Colors.dangerGlow,
    borderWidth: 1,
    borderColor: 'rgba(255,51,68,0.2)',
    borderRadius: 8,
    padding: 12,
    marginTop: 16,
  },
  errorText: {color: Colors.danger, fontSize: 13, textAlign: 'center'},
  submitBtn: {
    backgroundColor: Colors.gold,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  submitText: {
    ...Typography.button,
    color: Colors.background,
    fontSize: 14,
  },
});

const deleteStyles = StyleSheet.create({
  warningBox: {
    backgroundColor: 'rgba(255,51,68,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,51,68,0.15)',
    borderRadius: 12,
    padding: 20,
  },
  warningTitle: {
    ...Typography.bodyBold,
    color: Colors.danger,
    fontSize: 18,
    marginBottom: 12,
  },
  warningText: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 22,
  },
  bulletItem: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 26,
    paddingLeft: 8,
  },
  confirmLabel: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 8,
  },
  proceedBtn: {
    backgroundColor: 'rgba(255,51,68,0.1)',
    borderWidth: 1,
    borderColor: Colors.danger,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  proceedText: {
    ...Typography.button,
    color: Colors.danger,
    fontSize: 13,
  },
  deleteBtn: {
    backgroundColor: Colors.danger,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  deleteBtnText: {
    ...Typography.button,
    color: '#fff',
    fontSize: 13,
  },
  cancelBtn: {
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  cancelText: {
    ...Typography.button,
    color: Colors.textMuted,
    fontSize: 13,
  },
});
