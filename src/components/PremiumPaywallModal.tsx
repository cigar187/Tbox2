import React, {useState} from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Linking,
  Platform,
} from 'react-native';
import {Colors} from '../theme/colors';
import {Typography} from '../theme/typography';
import {
  SUBSCRIPTION_PRIVACY_URL,
  SUBSCRIPTION_TERMS_URL,
  MONTHLY_PRICE_DISPLAY,
} from '../config/subscriptions';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSubscribe: () => Promise<void>;
  onRestore: () => Promise<void>;
  errorText: string | null;
  variant: 'intro' | 'sim';
}

/** First-login / SIM premium sheet — matches live TiltBox layout (not shown on Settings). */
export function PremiumPaywallModal({
  visible,
  onClose,
  onSubscribe,
  onRestore,
  errorText,
  variant,
}: Props) {
  const [busy, setBusy] = useState(false);

  const handleSubscribe = async () => {
    setBusy(true);
    try {
      await onSubscribe();
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async () => {
    setBusy(true);
    try {
      await onRestore();
    } finally {
      setBusy(false);
    }
  };

  const openUrl = (url: string) => {
    Linking.openURL(url).catch(() => {});
  };

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={st.backdrop}>
        <View style={st.card}>
          <Text style={st.title}>TiltBox Premium</Text>
          <Text style={st.price}>
            {MONTHLY_PRICE_DISPLAY} / month
          </Text>

          <ScrollView style={st.scroll} showsVerticalScrollIndicator={false}>
            <Text style={st.lead}>
              {variant === 'intro'
                ? 'Build and review legs for free. Premium unlocks the full SIM IT experience.'
                : 'SIM IT is a Premium feature.'}
            </Text>

            <Text style={st.sectionHead}>What you get</Text>
            <Text style={st.body}>
              {MONTHLY_PRICE_DISPLAY}/month — Full access to all TiltBox features plus live Axiom
              API intelligence. Real projections. Real edges. Pre-game only.
            </Text>

            <Text style={st.sectionHead}>Billing</Text>
            <Text style={st.body}>
              • {MONTHLY_PRICE_DISPLAY} USD per month, billed through your Apple ID.{'\n'}
              • Subscription renews automatically until you cancel.{'\n'}
              • Payment is charged to your Apple ID at confirmation of purchase.{'\n'}
              • Manage or cancel anytime in Settings → Apple ID → Subscriptions (or the App Store
              subscriptions page).{'\n'}
              • If a free trial applies, we follow Apple’s rules shown at purchase; otherwise you are
              charged today for the first month.
            </Text>

            <View style={st.linksRow}>
              <TouchableOpacity onPress={() => openUrl(SUBSCRIPTION_TERMS_URL)}>
                <Text style={st.link}>Terms of Use</Text>
              </TouchableOpacity>
              <Text style={st.linkSep}> · </Text>
              <TouchableOpacity onPress={() => openUrl(SUBSCRIPTION_PRIVACY_URL)}>
                <Text style={st.link}>Privacy Policy</Text>
              </TouchableOpacity>
            </View>
            <Text style={st.fine}>
              By subscribing you agree to our Terms of Use and Privacy Policy (linked above).
            </Text>
          </ScrollView>

          {errorText ? <Text style={st.error}>{errorText}</Text> : null}

          {busy ? (
            <ActivityIndicator color={Colors.gold} style={st.spinner} />
          ) : (
            <>
              <TouchableOpacity
                style={st.primaryBtn}
                onPress={handleSubscribe}
                activeOpacity={0.85}>
                <Text style={st.primaryText}>SUBSCRIBE WITH APPLE</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={st.secondaryBtn}
                onPress={handleRestore}
                activeOpacity={0.85}>
                <Text style={st.secondaryText}>RESTORE PURCHASES</Text>
              </TouchableOpacity>
              <TouchableOpacity style={st.textBtn} onPress={onClose} activeOpacity={0.7}>
                <Text style={st.textBtnLabel}>
                  {variant === 'intro' ? 'Not now — stay on free' : 'Close'}
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: Platform.OS === 'ios' ? 48 : 24,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    padding: 20,
    maxHeight: '92%',
  },
  title: {
    ...Typography.h2,
    color: Colors.textPrimary,
    fontSize: 22,
    letterSpacing: 3,
    textAlign: 'center',
  },
  price: {
    ...Typography.monoLarge,
    color: Colors.gold,
    fontSize: 20,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 12,
  },
  scroll: {maxHeight: 340},
  lead: {
    ...Typography.body,
    color: Colors.textMuted,
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 12,
  },
  sectionHead: {
    ...Typography.caption,
    color: Colors.gold,
    fontSize: 11,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginTop: 10,
    marginBottom: 6,
  },
  body: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontSize: 13,
    lineHeight: 20,
  },
  linksRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 14,
    justifyContent: 'center',
  },
  link: {
    color: Colors.gold,
    fontSize: 13,
    textDecorationLine: 'underline',
  },
  linkSep: {color: Colors.textMuted},
  fine: {
    ...Typography.caption,
    color: Colors.textMuted,
    fontSize: 10,
    marginTop: 10,
    lineHeight: 15,
  },
  error: {
    color: Colors.danger,
    fontSize: 12,
    marginTop: 10,
    textAlign: 'center',
  },
  spinner: {marginVertical: 16},
  primaryBtn: {
    backgroundColor: Colors.gold,
    borderRadius: 14,
    paddingVertical: 16,
    marginTop: 8,
  },
  primaryText: {
    ...Typography.button,
    color: Colors.background,
    textAlign: 'center',
    fontSize: 15,
    letterSpacing: 1.2,
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: Colors.goldDim,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 10,
  },
  secondaryText: {
    ...Typography.button,
    color: Colors.gold,
    textAlign: 'center',
    fontSize: 14,
    letterSpacing: 1,
  },
  textBtn: {paddingVertical: 14, alignItems: 'center'},
  textBtnLabel: {
    ...Typography.body,
    color: Colors.textMuted,
    fontSize: 14,
  },
});
