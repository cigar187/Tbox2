import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {CustomerInfo} from 'react-native-purchases';
import Purchases from 'react-native-purchases';
import {
  customerHasPremium,
  getCustomerInfoSafe,
  isPurchasesAvailable,
  isUserCancelledPurchase,
  purchaseMonthlyPremium,
  restorePurchases,
} from '../services/purchases';
import {isGrandfatheredUser} from '../config/grandfathered';

const INTRO_DISMISS_KEY = '@tbox2/dismissed_premium_intro_v1';

interface SubscriptionContextValue {
  isPremium: boolean;
  /** RevenueCat entitlement only (excludes grandfather list). */
  isRevenueCatPremium: boolean;
  /** VIP email list — same rules as live TiltBox. */
  isGrandfathered: boolean;
  /** Signed-in email from auth (pass into provider). Used for grandfather + Settings. */
  userEmail: string | null;
  purchasesLoading: boolean;
  purchasesConfigured: boolean;
  customerInfo: CustomerInfo | null;
  /** Intro sheet after login (not used on Settings). */
  showIntroPaywall: boolean;
  dismissIntroPaywall: () => Promise<void>;
  /** Open premium intro from Settings (“Upgrade”). */
  openIntroPaywall: () => void;
  purchasePremium: () => Promise<void>;
  restore: () => Promise<void>;
  lastError: string | null;
  clearError: () => void;
}

const Ctx = createContext<SubscriptionContextValue | null>(null);

const RC_INIT_TIMEOUT_MS = 15000;

/**
 * @param userId Firebase uid when signed in; null when logged out. RevenueCat + optional
 * intro paywall only run when this is non-null (matches live TiltBox).
 * @param userEmail Firebase auth email — drives grandfather list + Settings display.
 * @param accountCreatedAt reserved for pre–Build-16 rules if you extend TiltBox parity later.
 */
export function SubscriptionProvider({
  children,
  userId,
  userEmail: userEmailProp,
  accountCreatedAt = null,
}: {
  children: React.ReactNode;
  userId: string | null;
  userEmail?: string | null;
  accountCreatedAt?: Date | null;
}) {
  const userEmail = userEmailProp ?? null;
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
  const [purchasesLoading, setPurchasesLoading] = useState(true);
  const [showIntroPaywall, setShowIntroPaywall] = useState(false);
  const [introChecked, setIntroChecked] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  const purchasesConfigured = isPurchasesAvailable() && userId != null;

  useEffect(() => {
    let alive = true;
    let removeListener: (() => void) | undefined;

    if (!userId) {
      setPurchasesLoading(false);
      setCustomerInfo(null);
      setIntroChecked(true);
      setShowIntroPaywall(false);
      return;
    }

    const run = async () => {
      if (!purchasesConfigured) {
        if (alive) {
          setPurchasesLoading(false);
          setCustomerInfo(null);
        }
        return;
      }
      if (alive) setPurchasesLoading(true);
      try {
        await Promise.race([
          (async () => {
            const info = await getCustomerInfoSafe();
            if (!alive) return;
            setCustomerInfo(info);
            const listener = (next: CustomerInfo) => {
              if (alive) setCustomerInfo(next);
            };
            Purchases.addCustomerInfoUpdateListener(listener);
            removeListener = () =>
              Purchases.removeCustomerInfoUpdateListener(listener);
          })(),
          new Promise<never>((_, reject) =>
            setTimeout(
              () => reject(new Error('RevenueCat init timed out')),
              RC_INIT_TIMEOUT_MS,
            ),
          ),
        ]);
      } catch (e) {
        console.warn('[Subscription]', e);
      } finally {
        if (alive) setPurchasesLoading(false);
      }
    };

    void run();
    return () => {
      alive = false;
      removeListener?.();
    };
  }, [userId, purchasesConfigured]);

  const isGrandfathered = useMemo(
    () => isGrandfatheredUser(userEmail, accountCreatedAt),
    [userEmail, accountCreatedAt],
  );

  const isRevenueCatPremium = useMemo(
    () => (customerInfo ? customerHasPremium(customerInfo) : false),
    [customerInfo],
  );

  const isPremium = isGrandfathered || isRevenueCatPremium;

  useEffect(() => {
    if (!userId) {
      setIntroChecked(true);
      return;
    }
    if (!purchasesConfigured) {
      setIntroChecked(true);
      return;
    }
    if (purchasesLoading) {
      return;
    }
    if (isPremium) {
      setIntroChecked(true);
      return;
    }
    let alive = true;
    (async () => {
      try {
        const dismissed = await AsyncStorage.getItem(INTRO_DISMISS_KEY);
        if (alive && !dismissed) setShowIntroPaywall(true);
      } finally {
        if (alive) setIntroChecked(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [userId, purchasesConfigured, purchasesLoading, isPremium]);

  const dismissIntroPaywall = useCallback(async () => {
    await AsyncStorage.setItem(INTRO_DISMISS_KEY, '1');
    setShowIntroPaywall(false);
  }, []);

  const openIntroPaywall = useCallback(() => {
    setShowIntroPaywall(true);
  }, []);

  const clearError = useCallback(() => setLastError(null), []);

  const purchasePremium = useCallback(async () => {
    setLastError(null);
    try {
      const info = await purchaseMonthlyPremium();
      setCustomerInfo(info);
      setShowIntroPaywall(false);
    } catch (e: unknown) {
      if (isUserCancelledPurchase(e)) return;
      const msg =
        e instanceof Error ? e.message : 'Purchase could not be completed.';
      setLastError(msg);
      throw e;
    }
  }, []);

  const restore = useCallback(async () => {
    setLastError(null);
    try {
      const info = await restorePurchases();
      setCustomerInfo(info);
      const rcPremium = customerHasPremium(info);
      const gf = isGrandfatheredUser(userEmail, accountCreatedAt);
      if (rcPremium || gf) {
        setShowIntroPaywall(false);
        if (!rcPremium && gf) {
          setLastError(null);
        }
      } else {
        setLastError('No active subscription found for this Apple ID.');
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Restore failed.';
      setLastError(msg);
      throw e;
    }
  }, [userEmail, accountCreatedAt]);

  const value = useMemo(
    () => ({
      isPremium,
      isRevenueCatPremium,
      isGrandfathered,
      userEmail,
      purchasesLoading: purchasesLoading || !introChecked,
      purchasesConfigured,
      customerInfo,
      showIntroPaywall,
      dismissIntroPaywall,
      openIntroPaywall,
      purchasePremium,
      restore,
      lastError,
      clearError,
    }),
    [
      isPremium,
      isRevenueCatPremium,
      isGrandfathered,
      userEmail,
      purchasesLoading,
      introChecked,
      purchasesConfigured,
      customerInfo,
      showIntroPaywall,
      dismissIntroPaywall,
      openIntroPaywall,
      purchasePremium,
      restore,
      lastError,
      clearError,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSubscription(): SubscriptionContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) {
    throw new Error('useSubscription must be used inside SubscriptionProvider');
  }
  return ctx;
}
