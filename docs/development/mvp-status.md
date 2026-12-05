# Sigamit MVP status

**Project stage** — MVP implementation and verification. All 12 roadmap planning phases are approved. The [implementation plan](../superpowers/plans/2026-12-02-sigamit-mvp.md) defines seven delivery stages.

| Evidence level | Recorded status |
| --- | --- |
| Planned | Approved scope is in the implementation plan. |
| Implemented | Local code exists for the features listed below. |
| Locally tested | Earlier route checks confirmed signed-out redirects for Dashboard, Garage, and Settings. |
| Owner verified | The owner reported passing a local walkthrough. No per-scenario record was supplied for the latest changes. |
| Automated checks passed | `node --test tests/domain.test.mts` (9/9), `npm run typecheck`, `npm run lint` (0 warnings), and `npm run build` passed on December 4, 2026. These checks do not exercise live signed-in Supabase mutations. |
| Automated behavioral tests passed | Pure domain and telemetry unit tests (`tests/domain.test.mts`, 9 assertions) passed on December 4, 2026. Headless Chrome verified zero horizontal overflow (`320px`, `1440px`), zero console/network errors, and interactive toggle/theme controls across public/auth routes. Authenticated signed-in browser E2E checks remain open. |
| Hosted environment verified | Earlier read-only checks confirmed table availability through the configured Supabase API. Hosted application flows and account isolation are unverified. |
| Production ready | Pending release acceptance and hosted verification. |

| Stage | Implementation and open evidence |
| --- | --- |
| 1. Stack and setup | Approved stack and local foundation are in place. Confirm runtime and request limits on the selected host. |
| 2. Public site and support | Public pages and auth links are implemented. FAQ is the current support route. Inbox delivery remains a separate decision. |
| 3. Accounts | Registration, login, confirmation and recovery screens exist. Verification, resend and expired-link behavior still need recorded evidence. |
| 4. Garage and onboarding | Local code includes onboarding, vehicle creation and editing, and Dashboard recent activity. Verify the latest signed-in journeys. |
| 5. Timeline | Record creation, filters, editing and deletion exist. Verify maintenance cost consistency across both views after edits and deletion. |
| 6. Documents and lifecycle | Upload, download, retry from Edit record, archive, restore, and deletion have local code paths. Verify retries, two-account privacy and interrupted cleanup in an authorized test environment. |
| 7. Settings and release acceptance | Settings and page recovery exist. Record keyboard, narrow-screen, and hosted acceptance results. |

The [implementation stage review](../planning/mvp-acceptance.md) supplies earlier evidence. The [testing strategy](testing-strategy.md) and [deployment checklist](../planning/deployment.md) describe the remaining checks.

## Dashboard redesign verification

The local overview now includes the photo-led empty garage, onboarding checklist, vehicle selection, recent records, scoped record shortcuts, and responsive workspace navigation. Light and dark colors follow the device preference.

The December 2, 2026 visual pass aligns the public hero, Features previews, workspace category navigation, Garage filters, and vehicle overview with the approved automotive reference. TypeScript and the production build pass after the pass. Lint exits successfully with one pre-existing warning in the installed session-reels skill. Headless Chrome checks confirmed the public home and Features routes render at 390 px and 1440 px without horizontal overflow. Signed-in visual states, keyboard walkthroughs, screen-reader behavior, and hosted checks remain unverified.

The shared public shell now includes the emerald car-mark wordmark, compact navigation links, a filled Create account action, and the same branded footer treatment. The header and footer changes passed the production build, TypeScript check, and lint run.

On December 2, 2026, with Node 24.13.0, `npm run lint`, `npm run typecheck`, and `npm run build` passed. The local dashboard response included the signed-out redirect to login, and the welcome image returned HTTP 200. Signed-in desktop and phone rendering, keyboard navigation, record submission from shortcuts, and screen-reader behavior still need walkthrough evidence.

## Cross-page redesign checkpoint

December 2, 2026. The public showcase, authentication layout and controls, garage states, timeline links, and Settings groups were updated locally. Type checking and production build passed. Lint exited successfully with one unused-variable warning in the installed session-reels skill. Headless Chrome loaded the Features heading, image, and four example previews at 320, 390, 768, 1024, and 1440 px across light and dark configurations with document widths within each viewport. Desktop and phone captures were saved in the local temporary Sigamit-review directory. A browser interaction probe did not confirm password visibility toggling. Signed-in account and record journeys, keyboard and screen-reader acceptance, and hosted checks remain open.

## December 4, 2026 UI/UX redesign & optimization checkpoint

Implemented the approved 5-item UI/UX redesign and system optimization plan locally (`src/`, `tests/domain.test.mts`, `supabase/migrations/202612040003_security_and_indexes.sql`, `.gitignore`, `eslint.config.mjs`, `README.md`):

- **Design system & theme parity:** Consolidated semantic Dark (`#0b0d0f` charcoal + `#10b981` emerald) and WCAG-aligned Light tokens in `src/app/globals.css`, loaded `Inter` via `next/font/google`, and added a persisted `System / Dark / Light` `ThemeSwitcher` in the public footer and Account Settings.
- **Navigation, drawers & responsive layout:** Replaced the 8-item mobile bottom navigation with a 5-item bar (`Overview`, `Garage`, `Log`, `Archived`, `Settings`) + mobile header bar, fixed desktop active states, added structural skeletons in `loading.tsx`, and moved Add/Edit Vehicle, Add/Edit Record, Archive, and Delete flows into shared `<dialog>` drawers and confirmation modals.
- **Domain, auth & recovery fixes:** Added `resendVerificationAction` on `/check-email` and `/login`, expanded `safeReturnPath` for deep links, preserved form values on validation errors via `useActionState`, made Fuel labels optional (`"Fuel fill-up"` fallback) while displaying saved `record.title`, allowed replacing stuck `pending` document uploads, added clean attachment filenames in `/documents/[id]/file`, and enforced `deletion_pending_at` before Storage cleanup in `permanentlyDeleteVehicle`.
- **Database hardening migration prepared (not pushed):** Added `supabase/migrations/202612040003_security_and_indexes.sql` locally for verified-email RLS checks, active-vehicle `records` `UPDATE`/`DELETE` locks, `storage.objects` verification in `mark_document_attachment_ready`, and query indexes. Applying this migration to hosted Supabase remains pending explicit authorization.
- **Verification recorded (Node 24.13.0):** `node --test tests/domain.test.mts` (9/9 passed), `npm run typecheck` (exit 0), `npm run lint` (exit 0, 0 warnings), and `npm run build` (exit 0, all static and dynamic routes built) passed locally.
- **Approach A visual upgrade & button fixes (December 4, 2026):** Added `src/components/vehicle-silhouette.tsx` (car, motorcycle, SUV, truck bay art), `src/lib/telemetry.ts` (6-month spend bars, category spend split, readiness rows), `src/app/icon.svg`, and monochrome vault cards on `/garage/archived`. Fixed `ConfirmDialog` padding backdrop mis-clicks, remounting/UUID regeneration after Drawer save/delete (`key={createId}`), duplicate empty-garage `<AddVehicleButton>` dialogs, mobile `Log` button routing (`/dashboard?log=1` and vehicle drawer event), and empty-timeline Add Record triggers. Headless Chrome CDP verified `0` console errors, `0` network 404s, `0` overflow at `320px` and `1440px` across all 11 public/auth routes, plus interactive password toggle, FAQ disclosure, and theme switching. Signed-in browser walkthroughs on Overview, My Garage, Archived, and Vehicle Timeline remain pending owner login.

## December 5, 2026 Evolution & QA Hardening Checkpoint

- **Phases 1–5 & QA Fixes Implemented Locally:** Added `supabase/migrations/202612050004_phase1_foundation.sql` and `202612050005_phases3_to_5.sql`, odometer progression (`src/lib/odometer.ts`), SQL telemetry RPCs with fallback (`src/lib/telemetry.ts`), `/finances` + `/finances/export` CSV (`src/lib/finances.ts`), `/reminders` + schedule auto-completion (`src/lib/reminders.ts`), `/documents` vault, `/vehicles/[id]/passport` + `/passport/[token]` (`src/lib/passport.ts`), `/insights` (`src/lib/insights.ts`), mobile `More` navigation sheet, vehicle spec fields (`plate_number`, `vin`, `fuel_type`, `color`, `acquired_at`), `deletion_pending_at` guard on `/documents/[id]/file`, invalid-file submit guard on `RecordForm`, and signed-in navigation on public support pages.
- **Debugging & Button Hydration Fixes (December 5, 2026):** Added `allowedDevOrigins: ["127.0.0.1", "localhost"]` in `next.config.ts` to fix `403 Forbidden` chunk blocking and missing React hydration on `127.0.0.1:3000`; wired `document_metadata` loading/editing/validation preservation in `vehicles/[id]` and `RecordForm`; fixed `/finances` `1Y` chart wrapping and mobile `span 2` overflow; tailored `/contact` for signed-in users; added copyable full share URLs on `/vehicles/[id]/passport`; and tightened `320px` mobile bottom-nav sizing.
- **Verification recorded (December 5, 2026):** `node --test tests/domain.test.mts` (`17/17` passed), `npm run typecheck` (exit `0`), `npm run lint` (exit `0`, `0` warnings), `npm run build` (exit `0`), and headless Chrome CDP verification of `127.0.0.1` hydration and `localhost` interactions. Hosted migration push (`0003`, `0004`, `0005`), signed-in E2E walkthroughs, and two-account RLS isolation tests remain pending `npx supabase link` + `npx supabase db push --remote`.
