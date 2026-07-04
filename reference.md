# BUILD PLAN — "PaperKit" (working name): Offline All-in-One Scanner

> **How to use this file:** Drop it in the repo root as `BUILD_PLAN.md` alongside `CLAUDE.md`.
> Work through phases **in order**. Do not start a phase until the previous phase's
> acceptance criteria all pass. Commit at the end of every phase with the phase name.

---

## 1. Product context (read first, don't skip)

We are building the app that Microsoft Lens users lost and CamScanner users resent.
Every decision below is derived from real complaint patterns in this category:

| Incumbent complaint | Our hard rule |
|---|---|
| Paywall appears AFTER scanning 12 pages | All limits visible upfront; free tier never blocks export |
| Documents trapped in vendor cloud | No vendor cloud exists. Files live on device; export anywhere |
| Subscription for on-device work | One-time purchase only. No subscription code anywhere |
| Forced account creation | No accounts, no login screens, no email capture |
| Contacts/location permission prompts | Camera permission ONLY (+ notifications, opt-in, Phase 6) |
| Watermarks on free exports | No watermarks, ever, on any tier |
| Ads between actions | Zero ad SDKs in the dependency tree |

**Positioning:** "Scans, reads, and organizes your paper. Works on a plane. Costs once."

**Monetization:** Free = unlimited scan/crop/filter/PDF export. One-time IAP (₹299–499 /
$4.99 tier) unlocks: OCR text extraction, receipt mode, folders beyond 3, batch export.
The paywall screen must state "One-time purchase. Not a subscription." verbatim.

---

## 2. Non-negotiable constraints

1. **Offline-first is absolute.** Every feature must work in airplane mode. If a feature
   cannot work offline, it does not ship. No network calls except Play Billing and the
   user-initiated share sheet.
2. **Permissions:** `CAMERA` only at first run. `POST_NOTIFICATIONS` requested only when
   the user enables a reminder (Phase 6). Never request storage broadly — use SAF /
   scoped storage and the system share sheet.
3. **No analytics SDKs** in v1. Crash reporting via Sentry is allowed but must be
   configurable off and must not upload scan content.
4. **All processing on-device.** OCR via ML Kit on-device models. No image ever leaves
   the phone except through an explicit user share/export action.
5. **Android-first.** Target Play Store. Keep iOS compiling but do not optimize for it
   until v1 ships.

---

## 3. Tech stack (use exactly this; ask before substituting)

- **Framework:** Expo (latest stable SDK) + TypeScript strict mode. **EAS dev build**
  from day one — this project cannot run in Expo Go (native modules below).
- **Capture & edge detection:** `react-native-document-scanner-plugin`
  (wraps ML Kit Document Scanner on Android / VisionKit on iOS — gives us auto edge
  detection, perspective correction, and multi-page capture for free).
  Fallback if the plugin fights the Expo config: `expo-camera` + manual crop UI with
  `expo-image-manipulator` (ship this only if the plugin is truly blocked; note it in
  `DECISIONS.md`).
- **OCR:** `@react-native-ml-kit/text-recognition` (on-device, Latin script v1;
  add Devanagari model in a later release).
- **Image ops (rotate/crop/filters):** `expo-image-manipulator` for geometry;
  `@shopify/react-native-skia` for the B&W / contrast / shadow-removal filters.
- **PDF generation:** `pdf-lib` (pure JS, offline, no native pain). `expo-print` is the
  fallback for simple image-to-PDF.
- **Storage:**
  - Files: `expo-file-system` under `documentDirectory/scans/…` (originals + processed).
  - Metadata & OCR text: `expo-sqlite` with FTS5 virtual table for full-text search.
  - Preferences/flags: `react-native-mmkv`.
- **State/data layer:** TanStack Query over a thin repository module (`src/data/repo.ts`).
  UI components never touch SQLite directly.
- **Navigation:** `expo-router`.
- **IAP:** `react-native-iap`, single non-consumable product `paperkit_pro`. Purchase
  state cached in MMKV; restore-purchases button on the paywall.
- **Testing:** Jest + `@testing-library/react-native` for logic/components; Maestro
  flows for the 5 critical paths (listed in Phase 8).

---

## 4. Data model (create in Phase 1, migrate never — get it right)

```sql
-- documents: one row per scanned document (may have many pages)
CREATE TABLE documents (
  id TEXT PRIMARY KEY,            -- uuid
  title TEXT NOT NULL,            -- default: "Scan <date>"; auto-renamed by OCR later
  folder_id TEXT REFERENCES folders(id),
  doc_type TEXT DEFAULT 'document', -- document | receipt | whiteboard | id_card
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE pages (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  page_index INTEGER NOT NULL,
  original_uri TEXT NOT NULL,     -- untouched capture
  processed_uri TEXT NOT NULL,    -- cropped/filtered version used for export
  ocr_text TEXT                   -- null until OCR runs
);

CREATE TABLE folders (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- receipts: populated only for doc_type='receipt' (Phase 5)
CREATE TABLE receipts (
  document_id TEXT PRIMARY KEY REFERENCES documents(id) ON DELETE CASCADE,
  merchant TEXT, total_amount REAL, currency TEXT DEFAULT 'INR',
  txn_date INTEGER, category TEXT
);

CREATE VIRTUAL TABLE search_index USING fts5(
  document_id UNINDEXED, title, ocr_text
);
```

Rules: keep originals forever (until user deletes); processed images are regenerable.
All writes go through `repo.ts`. Add a `schema_version` key in MMKV.

---

## 5. Screen map

```
(tabs)
  index.tsx        → Library: document grid, search bar, folder chips, FAB = scan
  receipts.tsx     → Receipts: list + monthly total header (Pro)
document/[id].tsx  → Viewer: page swiper, rename, re-crop, re-filter, OCR panel,
                     share/export bar (PDF / images / text)
scan.tsx           → Capture flow (modal): plugin UI → review pages → save
paywall.tsx        → Pro unlock (one-time), feature list, restore purchases
settings.tsx       → default filter, PDF quality, delete-all, licenses, privacy page
```

Design: system fonts, generous whitespace, light+dark. No onboarding carousel —
first launch opens straight to an empty Library with one line of copy and the scan FAB.

---

## 6. Build phases

### Phase 0 — Scaffold
- Expo app, TypeScript strict, expo-router tabs, ESLint+Prettier, EAS dev build profile.
- `CLAUDE.md` (conventions), `DECISIONS.md` (log every substitution/tradeoff).
- **Accept:** dev build installs on a physical Android device; tabs render.

### Phase 1 — Storage core
- SQLite schema above + `repo.ts` (CRUD for documents/pages/folders) + MMKV wrapper.
- Unit tests for repo: create doc with 3 pages, rename, move to folder, delete cascades,
  FTS search returns by title.
- **Accept:** all repo tests green; DB survives app restart.

### Phase 2 — Capture pipeline (the make-or-break phase)
- Integrate `react-native-document-scanner-plugin`; multi-page session → review screen
  (reorder, retake, delete page) → save via repo → land in Library.
- Store original + processed URIs. Generate 300px thumbnails for the grid.
- **Accept:** scan a 5-page document in <60s; edges auto-detected on a receipt on a
  wooden table; pages reorderable; document appears in Library after kill+relaunch.
- **Edge cases to handle now:** capture cancelled mid-session (no orphan rows);
  low storage (catch write failure, surface toast); rotated captures.

### Phase 3 — Viewer, filters, PDF export
- Page swiper; filters: Original / B&W Document / Grayscale / High-contrast (Skia);
  re-crop via image-manipulator; rotate.
- Export: multi-page PDF via pdf-lib (A4, fit-with-margins, quality setting), share
  sheet; also "export as images" and "save to device" via SAF.
- **Accept:** 10-page PDF exports in <5s on a mid-range device and opens in Google
  Drive/WhatsApp; filter changes are non-destructive (original preserved).

### Phase 4 — OCR + search (first Pro feature)
- "Extract text" on document → run ML Kit per page → store in `pages.ocr_text` +
  FTS index. Copy-all button. Auto-title: first plausible line becomes the doc title
  (user-editable, never overwrite a manual rename).
- Library search hits titles + OCR text; result rows show a snippet.
- **Accept:** printed A4 page OCRs with visually ~95% accuracy; searching a word from
  a scanned page finds the doc in <200ms with 200 docs seeded.

### Phase 5 — Receipt mode (second Pro feature)
- Doc type "Receipt" in capture flow. After OCR, a **deterministic parser**
  (`src/lib/receiptParse.ts` — regex/heuristics, NOT an LLM) extracts: total (largest
  currency-formatted number near "total/amount/net"), date, merchant (top non-numeric
  line). Confirmation sheet lets user fix fields — never silently trust the parse.
- Receipts tab: month sections, category chips, monthly sum, CSV export.
- **Accept:** parser unit-tested against 15 fixture receipts (Indian formats: ₹,
  comma-grouping, DD/MM/YYYY) with ≥12 correct totals; wrong parse is editable in 2 taps.

### Phase 6 — Reminders (light document-vault feature)
- Optional per-document reminder ("warranty expires", "renew policy") →
  `expo-notifications` local only. Request notification permission here, not before.
- **Accept:** reminder fires with app killed; deleting doc cancels its notification.

### Phase 7 — Monetization + polish
- `react-native-iap` non-consumable; gate OCR/receipts/folders>3/batch-export behind
  `isPro`. Paywall copy: what's free stays free; "One-time purchase. Not a subscription."
- Empty states, error toasts, haptics on capture, app icon, splash.
- **Accept:** purchase + restore work on a Play internal-testing build; every gated
  feature shows the paywall instead of failing silently.

### Phase 8 — Hardening + release
- Maestro flows: (1) scan→save, (2) export PDF, (3) OCR→search, (4) receipt parse→edit,
  (5) purchase-gated path. All must pass on a physical device.
- Performance: Library with 500 seeded docs scrolls at 60fps; cold start <2.5s.
- Play listing assets, data-safety form ("no data collected"), privacy policy page
  (static, in-app + hosted), versioning + EAS submit pipeline.
- **Accept:** AAB uploaded to internal testing; data-safety form consistent with the
  actual dependency tree (verify no SDK phones home — check with a network sniffer).

---

## 7. Explicitly OUT of scope for v1 (do not build, even if easy)

Cloud sync/backup · user accounts · iOS polish · handwriting OCR · e-signatures ·
ID-card composite mode · document translation · Devanagari/Tamil OCR models (v1.1) ·
any AI/LLM API calls · analytics dashboards · referral systems.

## 8. Working rules for Claude Code

1. One phase per session where possible; never leave the app in a non-compiling state.
2. Log every deviation from this plan in `DECISIONS.md` with a one-line reason.
3. Prefer boring solutions; this app's brand is reliability.
4. If a library conflicts with the current Expo SDK, check its config-plugin route
   first, then fall back per Phase 2 notes — do not eject to bare workflow without
   asking.
5. Write the test before fixing any reported bug.