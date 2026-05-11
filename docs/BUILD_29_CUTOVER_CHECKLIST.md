# TiltBox Build 29 — cutover checklist (TBox2 → live app)

**Shipping: Apple only** — iPhone / iPad via the App Store & TestFlight. No Android release; ignore Android in this checklist.

Use the steps in order. Check each box when **done and verified**. Run the **TestFlight pass** at the end (and repeat if anything fails).

---

## 0. Decide once (write it down)

- [ ] **Production bundle ID** — exact string from App Store Connect for TiltBox (e.g. `com.tiltbox.app`). This repo currently uses `com.cigar187.tbox2`; Build 29 must use the **real** ID.
- [ ] **Version** — marketing version + build number for “29” (match your usual bump rule vs build 28).

---

## 1. Expo app config (`app.json`)

- [ ] `expo.name` — user-facing name (e.g. **TiltBox**), not `tbox2`.
- [ ] `expo.slug` — can stay internal; often aligned with EAS project (your choice).
- [ ] `expo.ios.bundleIdentifier` — **production bundle ID**.
- [ ] `expo.ios.supportsTablet` — set how you want (iPad on/off); matches your listing.
- [ ] `expo.ios.infoPlist` — keep `NSFaceIDUsageDescription` and `LSApplicationQueriesSchemes` (sportsbooks + PrizePicks) after any prebuild.
- [ ] Splash / icon — match what you want on the App Store (same or updated art).

---

## 2. Native iOS project

**Preferred:** after `app.json` is correct, regenerate the **iOS** project so IDs match everywhere:

- [ ] Run `npx expo prebuild --clean` (or your team’s equivalent), then **pod install** under `ios/` if needed.
- [ ] Open Xcode once: **Signing & Capabilities** → team + bundle ID show **TiltBox production**.
- [ ] `Info.plist` **CFBundleDisplayName** → **TiltBox** (not `tbox2`).

If you **cannot** prebuild clean, manually verify **`PRODUCT_BUNDLE_IDENTIFIER`** and display name in Xcode — easier to get wrong; prebuild is safer.

---

## 3. In-app strings (TBox2 → TiltBox)

Search the repo for: `TBox2`, `tbox2`, `Unlock TBox2`, footer version text.

- [ ] **Settings** footer: `TBox2 v…` → **TiltBox v…** (and version matches App Store).
- [ ] **Biometric lock** (`App.tsx`): prompt **Unlock TiltBox** (or your final copy).
- [ ] Any other user-visible **TBox2** / **tbox2** (ignore `package.json` `"name"` if it’s only for npm).
- [ ] Comments in code **optional**; users don’t see them.

Optional (tradeoff):

- [ ] AsyncStorage keys (`@tbox2/...`, `@tbox2_biometric_enabled`) — rename only if you want zero `tbox2` in storage; **renaming resets** intro-dismiss and biometric prefs once for existing testers.

---

## 4. Firebase

- [ ] Same Firebase **project** as live TiltBox (you already use `tiltbox-82384` in JS config).
- [ ] If **bundle ID** now matches production iOS app in Firebase console, ensure **GoogleService-Info.plist** (if you embed it) matches that app — or rely on JS `firebaseConfig` only (your current pattern).
- [ ] Quick test: **sign up / sign in / sign out** on TestFlight build.

---

## 5. RevenueCat & subscriptions

- [ ] `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY` (and EAS secrets) = **same** as live TiltBox.
- [ ] Entitlement id + **monthly product id** match production (`subscriptions.ts` already aligned to TiltBox-style ids — **re-verify** nothing drifted).
- [ ] TestFlight: **purchase** (sandbox) + **restore** + Settings reflects premium.

---

## 6. Backend URLs

- [ ] `tiltAPI.ts` **TILTBOX_BASE_URL** = production Brain URL (same as today if already production).
- [ ] Axiom paths still under `/v1/axiom/...` on that host — smoke-test **History** and **Axiom** tabs.

---

## 7. EAS (Expo Application Services)

- [ ] Add `eas.json` if missing; **link** to the **same** Expo/EAS project you use for TiltBox (or migrate credentials per Expo docs).
- [ ] Apple credentials: distribution cert / profile for **production bundle ID**.
- [ ] Env: secrets for RevenueCat, any other `EXPO_PUBLIC_*` vars **match** live app.
- [ ] Run production profile build: e.g. `eas build --platform ios --profile production` (exact profile names = your project).

---

## 8. App Store Connect

- [ ] New build uploaded (Build 29) to the **existing** TiltBox app record.
- [ ] **What’s New** text mentions the refresh if you want (optional).
- [ ] Submit for review **or** TestFlight-only phase first (your process).

---

## 9. TestFlight verification pass (do this whole block every build until green)

Repeat **2–3 times** across different days/devices if you want belt-and-suspenders.

- [ ] Install from TestFlight (production bundle).
- [ ] **Auth:** sign in, sign out, wrong password message OK.
- [ ] **Biometrics:** enable in Settings, kill app, reopen → lock → unlock.
- [ ] **Build tab:** pick sport, props load, **tilt gauge** on props, add/remove legs.
- [ ] **Parlay:** SIM runs, grade + books, **BookLauncher** opens an app or Safari.
- [ ] **Premium:** paywall if free; restore; grandfather email if you test that.
- [ ] **Axiom / History:** data loads, no blank errors.
- [ ] **Settings:** change password modal (smoke); delete account **only** on a throwaway test user.

---

## 10. Cutover night (when TestFlight is green)

- [ ] Tag release in git (e.g. `build-29`).
- [ ] Submit to App Store / release to testers per your plan.
- [ ] Monitor crashes / support for 24–48h.
- [ ] Deprecate or stop shipping **old V1** client when you’re satisfied.

---

## Quick grep helpers (after edits)

```bash
cd /Users/rac187/Documents/TBox2
rg -i "tbox2|TBox2|com\.cigar187" --glob '!node_modules' --glob '!ios/build'
```

Fix anything **user-facing** or **store/signing** related; npm `package.json` name is optional.

---

*Last updated: checklist only — no code changes required to use this doc.*
