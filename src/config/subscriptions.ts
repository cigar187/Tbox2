/**
 * Matches live TiltBox / RevenueCat setup (see TiltBox repo — do not edit live app).
 * RevenueCat: entitlement id below must have your App Store product attached.
 */
export const REVENUECAT_ENTITLEMENT_PREMIUM = 'premium';

/** Must match App Store Connect + RevenueCat product (same as TiltBox). */
export const STOREKIT_MONTHLY_PRODUCT_ID = 'com.gtmvelo.tiltbox.monthly29';

/**
 * RevenueCat iOS public SDK key (starts with appl_).
 * Set EXPO_PUBLIC_REVENUECAT_IOS_API_KEY in `.env` for local dev, and in EAS
 * secrets / env for store builds. Empty string = purchases stay disabled (safe for simulators).
 */
export const REVENUECAT_IOS_API_KEY =
  process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY || '';

/** Display price — keep in sync with App Store Connect. */
export const MONTHLY_PRICE_DISPLAY = '$39.99';

export const SUBSCRIPTION_TERMS_URL = 'https://tiltbox.app/terms';
export const SUBSCRIPTION_PRIVACY_URL = 'https://tiltbox.app/privacy';
