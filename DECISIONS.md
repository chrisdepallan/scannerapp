# Decisions Log

Every deviation from `reference.md`, and every non-obvious tradeoff, gets one line here.

## Phase 0 / 1

- **2026-07-04 — Driver-agnostic SQLite layer.** `repo.ts` depends on a tiny async DB
  interface (`src/data/db/types.ts`) instead of `expo-sqlite` directly. Two adapters
  implement it: `expoAdapter` (app runtime) and `betterSqliteAdapter` (tests).
  *Reason:* lets the offline data core be unit-tested in plain Node without a device or
  the RN runtime, satisfying the Phase 1 acceptance criteria deterministically. The
  reference names `expo-sqlite`; this does not change the storage engine on-device, only
  how the repo is wired, so it's an addition rather than a substitution.

- **2026-07-04 — Repo is a factory with injected `now`/`newId`.** `createRepo(db, deps)`
  takes clock and id generators so tests are deterministic. Default deps use real uuid +
  `Date.now()`. *Reason:* deterministic, side-effect-free unit tests.

- **2026-07-04 — SQLite `PRAGMA foreign_keys = ON` set on init.** Required for the
  `ON DELETE CASCADE` in the schema to actually cascade (pages/receipts on document
  delete). Not enabled by default in SQLite.

- **2026-07-04 — `search_index` (FTS5) kept in sync from `repo.ts`, not triggers.**
  On document/OCR writes the repo upserts the FTS row explicitly. *Reason:* simpler to
  reason about and test than SQL triggers; single write path already goes through repo.

## Phase 2+

- _(pending)_ Capture plugin vs. expo-camera fallback decision — record here once the
  `react-native-document-scanner-plugin` is validated against the pinned Expo SDK.
