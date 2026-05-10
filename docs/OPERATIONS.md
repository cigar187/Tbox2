# TBox2 — Operational guide & change log

**What this file is for:** A single place that describes how the app is put together, what depends on what, and **how to roll back** if something breaks. After any meaningful code or config change, add a short entry under [Document change log](#document-change-log) (date + what changed + optional git commit hash). That way backups, GitHub history, and this file stay aligned.

---

## Quick rollback (Git)

Your code lives on GitHub: [github.com/cigar187/Tbox2](https://github.com/cigar187/Tbox2).

| Goal | Command (copy from project folder) |
|------|-------------------------------------|
| See recent saves | `git log --oneline -20` |
| See what changed in the latest save | `git show --stat` |
| Go back one save **without** losing history | `git revert HEAD` then `git push` |
| Go back to a **specific** save (destructive on your machine — use when you know the hash) | `git checkout <hash>` to look around, or `git reset --hard <hash>` **only** if you mean to drop newer work |

**Known commits (anchor points):**

| Commit | Summary |
|--------|--------|
| `0e0b6bd` | First import of the project into this repo |
| `fc8a9e7` | App source: tabs, parlay scoring, Build/Parlay polish, tilt API normalization, UI behavior |
| `b118848` | GitHub Actions: TypeScript check on every push and pull request |

---

## Automatic safety checks (CI)

- **Where:** `.github/workflows/ci.yml`
- **What it does:** On every push and pull request, GitHub installs dependencies with `npm ci` and runs `npm run typecheck` (TypeScript — catches many broken states before they ship).
- **Local check (same as CI):**  
  `cd /Users/rac187/Documents/TBox2 && npm run typecheck`

---

## What kind of app this is

- **React Native** app using **Expo tooling** (`expo` in `package.json`) with **native `ios` and `android` folders** for store-style builds (not “Expo Go only”).
- **Language:** TypeScript (`strict` mode in `tsconfig.json`).
- **Entry:** `index.ts` → `App.tsx`.

---

## How the app starts (`App.tsx`)

1. Short splash delay, then the real UI loads.
2. **Providers (inner matters first):**  
   `SportProvider` → `SubscriptionProvider` → `ParlayProvider` → `NavigationContainer` → tab bar.
3. **`SubscriptionPaywallHost`** sits above navigation so subscription prompts can appear app-wide.
4. **Sign-in:** Comments in `App.tsx` describe wiring Firebase later. Right now a placeholder session id (`local-dev-session`) is set after the delay so RevenueCat-related logic can run in dev shape; **`sessionEmail`** controls the VIP/grandfather list when you set it.

---

## Bottom navigation (tabs)

Implemented in `src/navigation/BottomTabs.tsx`.

| Tab | Screen | Role |
|-----|--------|------|
| Home | Stack: `HomeScreen` + optional `BuildScreen` as “Build from home” | Dashboard, entry to build flow |
| Build | `BuildScreen` | Pick sport → player → prop → add/remove parlay legs |
| Parlay | `ParlayScreen` | Review legs, run simulation, see combined report |
| Axiom | `AxiomScreen` | Intel / signals feeds from backend |
| History | `HistoryScreen` | Past performance data; can add legs into parlay with intel |
| Settings | `SettingsScreen` | Account / subscription related UI |

**Parlay tab badge:** Shows the number of legs in the parlay (`legs.length` from `ParlayContext`).

---

## Parlay state (brain of the app)

**File:** `src/context/ParlayContext.tsx`

**What it holds:**

- `legs` — each pick (player, teams, sport, prop, line, Over/Under).
- `liveScores` — map from leg id → `TiltResult` from the server (or fallback).
- `report` — full parlay report after `runSim` finishes.
- `simming`, `scanPhase`, `scanProgress` — loading UX during simulation.
- `currentAngle` / `levelAngle` — animated “overall tilt” driven from scored legs.

**Main actions:**

- **`addLeg`** — Build flow can add a new leg; teams go through **`normalizeParlayMatchup`** so strings match History and the server more reliably.
- **`toggleLeg`** — If the same prop slot exists with same Over/Under, leg is removed; if it exists with different side, direction updates and **re-scores**; if new, leg is added. **History** can pass **`intel`** `{ kssi, hssi }` so the app can estimate a tilt if the API returns nothing useful.
- **`removeLeg` / `setLegDirection`** — Remove or flip Over/Under; flip triggers re-score.
- **`runSim`** — Re-scores every leg in order, updates `liveScores` and leg `tiltScore`/`riskFactors`, then calls **`API.scoreParlay`** and stores `report`.
- **`clearAll`** — Empty parlay and scores.

**Scoring pipeline (per leg):**

1. `API.scoreLeg(leg)` → `tiltAPI.ts` POST to backend.
2. Response passed through **`normalizeTiltResultFromApi`** (`src/utils/normalizeTiltApi.ts`) so different JSON shapes (`tilt_score`, nested `data`, etc.) still become a proper **`TiltResult`** with a numeric score.
3. If normalization fails, **`buildFallbackTiltFromIntel`** (`src/utils/intelTiltEstimate.ts`) may build a temporary result from **`intelKssi` / `intelHssi`** on the leg (especially from History).

---

## Backend API

**File:** `src/api/tiltAPI.ts`

- **Base URL:** `https://tiltbox-brain-6xhrc7fvna-uc.a.run.app`
- **Endpoints used:**  
  - `POST /v1/score-leg` — one leg  
  - `POST /v1/score-parlay` — full parlay  
  - `GET /v1/players?sport=…&tz=…` — roster/props for Build  
  - `GET /v1/players/search?q=…` — search  

**Resilience:** Wrappers in `src/api/fallback.ts` return `{ data, error, fromFallback }` and avoid hard-crashes on timeout/error (callers get `null` data when appropriate).

**Tests / mocks:** `registerMockAPI` in `tiltAPI.ts` can intercept calls for automated tests.

**Related:** `src/api/axiomAPI.ts` — Axiom endpoints under same host (`/v1/axiom`…), with normalization for NFL shape differences (`qbs` vs `quarterbacks`, etc.).

---

## Risk colors & gauges (user-visible rules)

**File:** `src/theme/colors.ts`

- **`getLegBorderColor(score)`** — Border/ring color from **numeric risk bands** (green → yellow → red by score). Used so **Over/Under does not repaint the frame**; the frame matches **tilt**, like the dial.
- **`getRiskColor` / `getRiskLevel`** — Labels such as SAFE / WATCH / DANGER / TILT.

**`src/components/TiltGauge.tsx`**

- Ring uses **`getLegBorderColor(score)`** only — consistent with leg cards.

**`src/components/ParlayLegCard.tsx`**

- Border uses **`getLegBorderColor`** when a score exists; loading state uses **`Colors.cardBorderActive`**.
- Score display uses **`resolveDisplayTiltScore(result, leg)`** so UI stays stable across API shape quirks.

---

## Build screen

**File:** `src/screens/BuildScreen.tsx`

- **Sports:** Horizontal row (including **SOCCER**) — scroll one row, tighter layout.
- **Flow:** Select sport → load players from API → pick player → pick prop → tap to **toggleLeg** (add/remove same slot).
- Leg rows use the same **risk border** and **TiltGauge** behavior as Parlay when a score is present.

---

## Parlay screen

**File:** `src/screens/ParlayScreen.tsx`

- Lists **`ParlayLegCard`** for each leg; **Over/Underline** buttons call **`setLegDirection`**.
- **Run simulation** calls **`runSim`**; shows scan phases and combined report.
- **Weak link:** Uses `report.weakLinkId` only when it matches **exactly one** current leg id (avoids wrong highlight).

---

## Home screen

**File:** `src/screens/HomeScreen.tsx`

- Hero branding with a **shared** entrance animation (sections move together).
- **Pitcher warnings** count from `getPitcherWarnings()` in `axiomAPI`.
- Navigation into **Build** via stack screen `BuildFromHome`.

---

## History → Parlay bridge

**Files:** `src/screens/HistoryScreen.tsx`, `src/utils/historyParlayBridge.ts` (helpers if present)

- When adding from History, **`toggleLeg`** is called with **`{ kssi, hssi }`** so **`intelTiltEstimate`** can fill gaps if the tilt server is slow or empty.

---

## Subscriptions & VIP access

| Piece | File | Behavior |
|-------|------|----------|
| RevenueCat (iOS) | `src/services/purchases.ts`, `src/config/subscriptions.ts` | Needs **`EXPO_PUBLIC_REVENUECAT_IOS_API_KEY`** in `.env`; without it, purchases stay off (safe for simulators). |
| Entitlement id | `subscriptions.ts` | `premium` |
| Product id | `subscriptions.ts` | `com.gtmvelo.tiltbox.monthly29` |
| Grandfather / VIP emails | `src/config/grandfathered.ts` | If signed-in email is in the set, user is always premium (no paywall). |
| App-wide state | `src/context/SubscriptionContext.tsx` | Combines RevenueCat + grandfather + intro paywall dismiss flag in AsyncStorage. |

**Secrets example:** `.env.example` lists the RevenueCat variable — **do not commit real keys**; keep them local or in your build host’s secret store.

---

## Data types (shared vocabulary)

**File:** `src/data/types.ts`

- **`ParlayLeg`** — one pick; optional **`intelKssi` / `intelHssi`**.
- **`TiltResult`** — score, risk level, action, reasons, factors.
- **`ParlayReport`** — multi-leg summary returned from **`scoreParlay`**.

Additional sport-specific types: `src/data/nflTypes.ts`, `src/data/nhlTypes.ts`.

---

## Sport context

**File:** `src/context/SportContext.tsx` — shared selected sport / helpers if other tabs need it (Build also keeps local sport state).

---

## Project layout (reference)

```
App.tsx
index.ts
app.json                 # Expo app name, bundle ids com.cigar187.tbox2
package.json             # scripts: start, android, ios, web, typecheck
tsconfig.json
.github/workflows/ci.yml
docs/OPERATIONS.md       # this file
src/
  api/                   # tilt + axiom + fallback
  components/             # cards, gauges, paywall, glass UI
  config/                 # subscriptions, grandfather list
  context/                # Parlay, Subscription, Sport
  data/                   # types, NFL/NHL shapes
  navigation/             # BottomTabs
  screens/                # Home, Build, Parlay, Axiom, History, Settings
  services/               # purchases, greeting
  theme/                  # colors, spacing, typography
  utils/                  # tilt normalization, intel estimate, matchup strings, dates
```

---

## Document change log

_Add newest entries at the top._

| Date | Summary | Commit |
|------|---------|--------|
| 2026-05-09 | **Created this operations doc** — full architecture, rollback table, CI notes, parlay/API/subscription behavior. **No app code changed** in this step (documentation only). | _(after commit)_ |

---

## After you change the app (checklist)

1. Run `npm run typecheck`.
2. `git add` / `git commit` / `git push`.
3. Add a row to **Document change log** above (what/why in plain English).
4. Confirm GitHub **Actions** shows a green check for the new commit.
