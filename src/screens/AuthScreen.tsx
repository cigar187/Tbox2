import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {Colors} from '../theme/colors';
import {Typography} from '../theme/typography';
import {Spacing} from '../theme/spacing';

const {width} = Dimensions.get('window');

interface AuthScreenProps {
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignUp: (email: string, password: string) => Promise<void>;
}

export default function AuthScreen({onSignIn, onSignUp}: AuthScreenProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (mode === 'signin') {
        await onSignIn(email.trim(), password);
      } else {
        await onSignUp(email.trim(), password);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Something went wrong. Try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0a0814', '#030308', '#030308']}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.ambientGlow} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inner}>

        {/* Logo */}
        <View style={styles.logoBlock}>
          <View style={styles.diamondOuter}>
            <View style={styles.diamondInner}>
              <Text style={styles.diamondIcon}>◇</Text>
            </View>
          </View>
          <Text style={styles.logoText}>TILTBOX</Text>
          <View style={styles.taglineRow}>
            <View style={styles.taglineLine} />
            <Text style={styles.tagline}>PARLAY PROTECTION</Text>
            <View style={styles.taglineLine} />
          </View>
        </View>

        {/* Card */}
        <View style={styles.card}>
          <View style={styles.cornerTL} />
          <View style={styles.cornerTR} />
          <View style={styles.cornerBL} />
          <View style={styles.cornerBR} />

          <Text style={styles.cardTitle}>
            {mode === 'signin' ? 'SIGN IN' : 'CREATE ACCOUNT'}
          </Text>

          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>EMAIL</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="your@email.com"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              autoCorrect={false}
            />
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>PASSWORD</Text>
            <View style={styles.passwordRow}>
              <TextInput
                style={[styles.input, styles.passwordInput]}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={Colors.textMuted}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.showBtn}>
                <Text style={styles.showText}>
                  {showPassword ? 'HIDE' : 'SHOW'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {error && (
            <Text style={styles.errorText}>{error}</Text>
          )}

          <TouchableOpacity
            style={styles.submitBtn}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.85}>
            <LinearGradient
              colors={['rgba(212,184,120,0.15)', 'rgba(212,184,120,0.05)']}
              style={styles.submitGradient}>
              {loading ? (
                <ActivityIndicator color={Colors.gold} />
              ) : (
                <Text style={styles.submitText}>
                  {mode === 'signin' ? 'SIGN IN' : 'CREATE ACCOUNT'}
                </Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin');
              setError(null);
            }}
            style={styles.toggleBtn}>
            <Text style={styles.toggleText}>
              {mode === 'signin'
                ? "Don't have an account? Sign up"
                : 'Already have an account? Sign in'}
            </Text>
          </TouchableOpacity>
        </View>

      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  ambientGlow: {
    position: 'absolute',
    top: -100,
    left: width * 0.1,
    right: width * 0.1,
    height: 400,
    backgroundColor: Colors.gold,
    borderRadius: 200,
    opacity: 0.04,
    transform: [{scaleX: 2}],
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.base,
  },
  logoBlock: {
    alignItems: 'center',
    marginBottom: Spacing.xxxl,
  },
  diamondOuter: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 0.5,
    borderColor: Colors.goldDim,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.base,
  },
  diamondInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 0.5,
    borderColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  diamondIcon: {
    fontSize: 24,
    color: Colors.gold,
  },
  logoText: {
    fontSize: 48,
    fontWeight: '100',
    letterSpacing: 14,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  taglineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  taglineLine: {
    width: 40,
    height: 0.5,
    backgroundColor: Colors.goldDim,
  },
  tagline: {
    ...Typography.caption,
    color: Colors.textGold,
    letterSpacing: 4,
    fontSize: 10,
  },
  card: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    borderRadius: 12,
    padding: Spacing.base,
    marginBottom: Spacing.md,
    paddingVertical: Spacing.lg,
    position: 'relative',
  },
  cornerTL: {position:'absolute',top:8,left:8,width:12,height:12,borderTopWidth:1,borderLeftWidth:1,borderColor:Colors.gold},
  cornerTR: {position:'absolute',top:8,right:8,width:12,height:12,borderTopWidth:1,borderRightWidth:1,borderColor:Colors.gold},
  cornerBL: {position:'absolute',bottom:8,left:8,width:12,height:12,borderBottomWidth:1,borderLeftWidth:1,borderColor:Colors.gold},
  cornerBR: {position:'absolute',bottom:8,right:8,width:12,height:12,borderBottomWidth:1,borderRightWidth:1,borderColor:Colors.gold},
  cardTitle: {
    ...Typography.caption,
    color: Colors.textGold,
    letterSpacing: 4,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  inputWrapper: {
    marginBottom: Spacing.base,
  },
  inputLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 10,
    letterSpacing: 2,
    marginBottom: Spacing.xs,
  },
  input: {
    backgroundColor: Colors.elevated,
    borderWidth: 0.5,
    borderColor: Colors.cardBorder,
    borderRadius: 8,
    padding: Spacing.base,
    color: Colors.textPrimary,
    ...Typography.body,
    fontSize: 15,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  passwordInput: {
    flex: 1,
  },
  showBtn: {
    paddingHorizontal: Spacing.sm,
  },
  showText: {
    ...Typography.caption,
    color: Colors.textGold,
    fontSize: 10,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.danger,
    fontSize: 11,
    textAlign: 'center',
    marginBottom: Spacing.base,
  },
  submitBtn: {
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.goldDim,
    marginTop: Spacing.sm,
    marginBottom: Spacing.base,
  },
  submitGradient: {
    paddingVertical: Spacing.base,
    alignItems: 'center',
  },
  submitText: {
    ...Typography.button,
    color: Colors.gold,
    letterSpacing: 3,
  },
  toggleBtn: {
    alignItems: 'center',
    paddingTop: Spacing.sm,
  },
  toggleText: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontSize: 13,
  },
});
