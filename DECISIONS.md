# Decisions Log

Every deviation from `reference.md`, and every non-obvious tradeoff, gets one line here.

## Phase 0 / 1

- **2026-07-04 — Driver-agnostic SQLite layer.** `repo.ts` depends on a tiny async DB
  interface (`src/data/db/types.ts`) instead of `expo-sqlite` directly. Two adapters
  implement it: `expoAdapter` (app runtime) and `sqliteWasmAdapter` (tests).
  *Reason:* lets the offline data core be unit-tested in plain Node without a device or
  the RN runtime, satisfying the Phase 1 acceptance criteria deterministically. The
  reference names `expo-sqlite`; this does not change the storage engine on-device, only
  how the repo is wired, so it's an addition rather than a substitution.

- **2026-07-04 — Test SQLite engine = `@sqlite.org/sqlite-wasm`, not `better-sqlite3`.**
  This machine has no C toolchain/Python, so `better-sqlite3` can't build; and both the
  default `sql.js` build and Node 22's built-in `node:sqlite` omit FTS5, which our search
  index requires. The official SQLite WASM build is pure JS/WASM (no native step) and
  ships FTS5. It is ESM-only, so the data-layer Jest project runs in ESM mode
  (`node --experimental-vm-modules`, `useESM` in ts-jest). App runtime is unaffected —
  it uses expo-sqlite, which includes FTS5 on-device.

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
