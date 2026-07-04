# PaperKit — Conventions & Guardrails

Offline all-in-one document scanner. Full spec: [reference.md](reference.md) (the build plan).
Work through phases in order; do not start a phase until the previous one's acceptance
criteria pass.

## Hard product rules (never violate — these are the brand)

- **Offline-first is absolute.** Every feature works in airplane mode. The only permitted
  network calls are Play Billing and the user-initiated system share sheet.
- **Permissions:** `CAMERA` only at first run. `POST_NOTIFICATIONS` only when the user
  enables a reminder (Phase 6). Never request broad storage — use SAF + the share sheet.
- **No accounts, no login, no email capture, no subscriptions, no watermarks, no ads.**
- **No analytics SDKs** in v1. Sentry crash reporting is allowed but must be toggleable
  off and must never upload scan content.
- One-time IAP only: single non-consumable `paperkit_pro`. Paywall must say verbatim:
  "One-time purchase. Not a subscription." Free tier never blocks export.

## Architecture

- Expo (SDK 52) + TypeScript strict. EAS **dev build** — cannot run in Expo Go.
- `expo-router` for navigation; screens live in `app/`.
- **Data layer:** UI never touches SQLite directly. Everything goes through
  `src/data/repo.ts`. The repo is driver-agnostic (see `src/data/db/types.ts`):
  - App runtime → `expo-sqlite` adapter.
  - Unit tests → `better-sqlite3` adapter (pure Node, no native RN needed).
  This is what makes the offline core testable without a device.
- Preferences/flags → `react-native-mmkv` (`src/data/mmkv.ts`).
- Data model is fixed in Phase 1 — see `reference.md` §4. Migrate never; get it right.

## Conventions

- TypeScript strict, `noUncheckedIndexedAccess` on. No `any` without a comment.
- Path alias `@/` → `src/`.
- IDs: uuid via `src/lib/id.ts`. Timestamps: epoch millis (`Date.now()`).
- Keep originals forever; processed images are regenerable derivatives.
- Prefer boring, reliable solutions. The brand is reliability.

## Working rules

1. One phase per session where possible; never leave the app non-compiling.
2. Log every deviation from `reference.md` in `DECISIONS.md` with a one-line reason.
3. Write the test before fixing any reported bug.
4. Library conflict with the Expo SDK → try its config-plugin route, then fall back per
   Phase 2 notes. Do not eject to bare workflow without asking.

## Commands

- `npm test` — data-layer logic tests (repo, parsers) via better-sqlite3.
- `npm run typecheck` — `tsc --noEmit`.
- `npm run lint` / `npm run format`.
- `npm run android` — local dev build (requires Android toolchain / device).
