import {Platform} from 'react-native';
import Purchases, {CustomerInfo} from 'react-native-purchases';
import {
  REVENUECAT_IOS_API_KEY,
  REVENUECAT_ENTITLEMENT_PREMIUM,
  STOREKIT_MONTHLY_PRODUCT_ID,
} from '../config/subscriptions';

let configured = false;

export function isPurchasesAvailable(): boolean {
  return Platform.OS === 'ios' && REVENUECAT_IOS_API_KEY.length > 0;
}

export function customerHasPremium(info: CustomerInfo): boolean {
  return info.entitlements.active[REVENUECAT_ENTITLEMENT_PREMIUM] != null;
}

export async function ensurePurchasesConfigured(): Promise<boolean> {
  if (!isPurchasesAvailable()) return false;
  if (!configured) {
    Purchases.configure({apiKey: REVENUECAT_IOS_API_KEY});
    configured = true;
  }
  return true;
}

export async function purchasesLogOut(): Promise<void> {
  if (!configured) return;
  try {
    await Purchases.logOut();
  } catch {
    /* already anonymous */
  }
}

export async function getCustomerInfoSafe(): Promise<CustomerInfo | null> {
  if (!(await ensurePurchasesConfigured())) return null;
  try {
    return await Purchases.getCustomerInfo();
  } catch {
    return null;
  }
}

export async function purchaseMonthlyPremium(): Promise<CustomerInfo> {
  if (!(await ensurePurchasesConfigured())) {
    throw new Error('Purchases not configured. Add EXPO_PUBLIC_REVENUECAT_IOS_API_KEY.');
  }
  const products = await Purchases.getProducts([STOREKIT_MONTHLY_PRODUCT_ID]);
  if (!products.length) {
    throw new Error(
      'Subscription not available. Check App Store Connect and RevenueCat.',
    );
  }
  const result = await Purchases.purchaseStoreProduct(products[0]);
  return result.customerInfo;
}

export async function restorePurchases(): Promise<CustomerInfo> {
  if (!(await ensurePurchasesConfigured())) {
    throw new Error('Purchases not configured.');
  }
  return Purchases.restorePurchases();
}

export function isUserCancelledPurchase(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    (err as {userCancelled?: boolean}).userCancelled === true
  );
}
