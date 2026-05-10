/**
 * Grandfathered users — these accounts always have full premium access,
 * no paywall, no subscription required. Ever.
 *
 * Includes the founders and anyone who had the app before Build 16
 * introduced the subscription system.
 *
 * Kept in sync with the live TiltBox app (`src/config/grandfathered.ts`).
 */

// ── VIP list — always free, forever ─────────────────────────────────────────
// Add any email here and that person will never see a paywall on any device.
export const GRANDFATHERED_EMAILS: ReadonlySet<string> = new Set([
  'grfcannon3@gmail.com', // Owner
  'info@cigar187.com', // Owner
  'breannaburrell16@gmail.com', // Early user
  'hericm88@icloud.com', // Early user
  'jpadjusting2022@gmail.com', // Early user
  'blackmexicanyvonne@yahoo.com', // VIP
  'jsoul2u@gmail.com', // VIP
  'coreybrown911@gmail.com', // VIP
  'nadiacannon02@gmail.com', // VIP
  'kcannonm@gmail.com', // VIP
]);

/**
 * Returns true if this user has lifetime free Premium access.
 * Only accounts on the VIP email list above qualify.
 */
export function isGrandfatheredUser(
  email: string | null | undefined,
  _accountCreatedAt?: Date | null,
): boolean {
  return !!(email && GRANDFATHERED_EMAILS.has(email.toLowerCase().trim()));
}
