import React from 'react';
import {useSubscription} from '../context/SubscriptionContext';
import {PremiumPaywallModal} from './PremiumPaywallModal';

/** Shown after sign-in only — not part of Settings. */
export function SubscriptionPaywallHost() {
  const {
    showIntroPaywall,
    dismissIntroPaywall,
    purchasePremium,
    restore,
    lastError,
    clearError,
    isPremium,
  } = useSubscription();

  if (isPremium) {
    return null;
  }

  return (
    <PremiumPaywallModal
      visible={showIntroPaywall}
      onClose={() => {
        clearError();
        dismissIntroPaywall();
      }}
      onSubscribe={purchasePremium}
      onRestore={restore}
      errorText={lastError}
      variant="intro"
    />
  );
}
