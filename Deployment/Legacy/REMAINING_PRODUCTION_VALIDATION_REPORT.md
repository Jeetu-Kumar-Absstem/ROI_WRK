# Remaining Production Validation Report

**Date:** 2026-11-19  
**Target:** `https://absstem.com/calculators/`  
**Scope:** Read-only validation after the completed migration implementation and Phase 2 build  
**Status:** Release validation is incomplete; no deployment or source changes were made

## Executive conclusion

The successful Phase 2 artifact, `/calculators/` base path, static asset paths, TypeScript, ESLint, and local nested-shell checks remain production-ready based on the prior reports. This audit did not modify source files, formulas, packages, Supabase, WordPress, Hostinger, or `dist`.

No CRITICAL source defect was proven by the read-only audit. However, the production release should **not yet be frozen as a deployable release**. Live authentication, password recovery, Supabase writes/RLS, Edge Function/Brevo delivery, deployed PDF rendering, actual Hostinger rewrite behavior, and business-owner approval of the financial formulas are still outstanding.

## Evidence reviewed

- `PHASE2_PRODUCTION_BUILD_AND_HOSTINGER_PREPARATION.md`
- `HOSTINGER_MIGRATION_IMPLEMENTATION_REPORT.md`
- `ABSSTEM_WEBSITE_MIGRATION_AUDIT.md`
- `ROI_CALCULATOR_HOSTINGER_MIGRATION_ANALYSIS.md`
- `FINAL_ROI_HOSTINGER_MIGRATION_IMPLEMENTATION_PLAN.md`
- Current source, package configuration, Supabase Edge Function source, `.env` variable names, and the fresh ignored `dist` artifact
- Existing checks recorded in the Phase 2 report: TypeScript, ESLint, production build, `/calculators/` asset checks, and local nested-route shell checks

## Already production-ready or verified

The following items are complete according to the existing Phase 2 evidence and were not repeated:

| Area | Result |
|---|---|
| TypeScript | Pass |
| ESLint | Pass with zero warnings allowed |
| Production build | Pass with `VITE_BASE_PATH=/calculators/`; 2,440 modules transformed |
| Build environment diagnosis | Sandbox esbuild directory traversal failure and separate Node heap limit were identified; no reinstall was necessary |
| Generated artifact | Fresh `dist/index.html` and hashed JS/CSS output exist; old `/vite.svg` and old Vercel origin are absent from generated output |
| Base-path assets | Generated JS/CSS/font/letterhead paths use `/calculators/` |
| Static route shell | `/calculators/` and `/calculators/reset-password` returned the React shell in the mapped local test |
| Static assets | JS, CSS, fonts, and letterhead files returned HTTP 200 in the mapped local test |
| Vercel compatibility | `vite.config.ts` still defaults to `/`; `vercel.json` was not changed |
| Formula preservation | The migration changes did not intentionally change calculation expressions or business rules |

## Calculator coverage and input/output audit

All six user-facing calculator views are wired from `App.tsx` and have a calculation path plus a PDF action. The audit found no missing calculator tab in the current shell.

| Calculator | Component and calculation entrypoint | Inputs observed | Outputs observed | Validation status |
|---|---|---|---|---|
| PSA vs Liquid | `src/components/PSAVsLiquid.tsx` → `src/utils/liquidCalculations.ts` | Gas type, liquid use/unit, operating hours/days, gas cost/unit, rental, purity, load factor, booster kW, electricity, investment, maintenance, interest, depreciation, optional flow | Consumption, matched PSA flow/units, compressor, power, PSA unit price, monthly/yearly savings, annual costs, ROI and payback, charts | UI wiring inspected; numerical business cases still require expected-value testing |
| PSA vs Cylinders | `src/components/PSAVsCylinders.tsx` → `src/utils/cylinderCalculations.ts` | Gas/purity, cylinders/day, plant hours/days, cylinder volume/custom volume, cylinder cost, electricity, investment, maintenance, interest, depreciation, operator/rental costs, optional selected flow | Consumption, PSA flow/units, compressor, utilization, power, unit costs, savings, annual costs, ROI/payback | UI wiring inspected; numerical business cases still require expected-value testing |
| PSA vs Any PSA | `src/components/PSAVsAnyPSA.tsx` → `src/components/calculator.ts` | Absstem model/compressor, competing system values, flow, utilization, plant/investment and operating parameters | System power/specific power, annual and ten-year cost, annual/total savings, ROI and yearly cost series | UI wiring inspected; numerical business cases still require expected-value testing |
| PSA vs PSA + Deoxo | `src/components/PSAVsPSADeoxo.tsx` → `src/utils/deoxoCalculations.ts` | PSA/deoxo model and compressor selections, flow/utilization, plant costs, reagent type/cost, water cost, deoxo flow, operating hours and electricity | PSA/deoxo power and operating costs, consumable cost, annual and ten-year savings, ROI years, yearly cost series | UI wiring inspected; numerical business cases and engineering assumptions still require approval |
| Maintenance / CMC Calculator 1 | `src/components/cmc/Calculator1.tsx` | Maintenance mode, invoice or scheduled maintenance inputs, downtime, cylinder/LOX mode, quantity, unit price, cost, CMC cost/years | Annual maintenance/downtime/oxygen costs, comparison metrics, ROI-period and report values | UI wiring inspected; business constants and unit conversions require owner verification |
| Maintenance / CMC Calculator 2 | `src/components/cmc/Calculator2.tsx` | Cylinder or liquid comparison, daily use/unit, gas cost/unit, plant power/cost/life, CMC cost, cylinder quantity/cost | Gas consumption, plant flow/power, electricity, PSA unit cost, monthly/yearly savings, ROI period and lifecycle comparison | UI wiring inspected; business constants and unit conversions require owner verification |

### Formula and business-logic findings

The migration audit confirms the formulas were preserved. This is not a mathematical correctness certification. There are no unit tests or golden expected-value tests in the repository for the six calculators, so the following require business verification:

- `liquidCalculations.ts` and `cylinderCalculations.ts`: flow matching, large-flow multi-unit thresholds, compressor matching, utilization, electricity cost, depreciation/interest treatment, and the distinction between single-unit and total flow.
- `calculator.ts` and `deoxoCalculations.ts`: proportional compressor power, flow utilization, operating hours, ten-year cost, deoxo reagent/water/auxiliary power assumptions, and the meaning of ROI years.
- `cmc/Calculator1.tsx` and `cmc/Calculator2.tsx`: fixed constants such as 30-day months, 12-month years, downtime conversion, default/baseline values, `bdc = 1`, `cbd = 0.5`, and unit conversion tables.
- Boundary behavior: zero/negative values, missing model matches, custom cylinder volumes, flow above the largest available model, negative savings, and ROI when investment is zero.

### Finding F-01 — HIGH: financial formulas lack automated expected-value coverage

- **File/component:** `src/utils/liquidCalculations.ts`, `src/utils/cylinderCalculations.ts`, `src/components/calculator.ts`, `src/utils/deoxoCalculations.ts`, `src/components/cmc/Calculator1.tsx`, `src/components/cmc/Calculator2.tsx`.
- **Evidence:** The package has build, lint, preview, and PDF export scripts but no unit/integration test script or calculator golden cases. The formulas contain domain-specific thresholds, fixed constants, and multiple cost/ROI conventions.
- **Impact:** A formula can be internally consistent and still be commercially or engineering-wise wrong without producing a TypeScript, ESLint, or build failure. Incorrect ROI can affect customer proposals and internal decisions.
- **Recommended fix:** Obtain approved expected-value cases from the engineering/finance owner for every calculator, including normal, zero/edge, and multi-unit cases. Add non-production test coverage in a later change; do not alter formulas during this validation.
- **Test method:** Run each approved fixture against the pure calculation functions and compare every displayed output, then perform manual UI spot checks for field changes and reset/default behavior.
- **Release status:** Business verification required before a final production freeze.

## Findings

### F-02 — HIGH: authentication and password recovery are not live-verified; recovery handling is timing-sensitive

- **File/component:** `src/App.tsx:49-95`, `src/components/PasswordRecovery.tsx:21-33`, `src/components/Login.tsx:122-219`.
- **Evidence:** The recovery view skips the App effect that manually parses the hash, while `PasswordRecovery` assumes the Supabase SDK has already established a session. The source has no explicit `exchangeCodeForSession`, `PASSWORD_RECOVERY` event handling, or query-parameter recovery branch. The prior reports explicitly mark real recovery-link timing as pending.
- **Impact:** A real email link may show “Invalid or expired recovery link” if the SDK URL processing and redirect timing do not establish the session before `getSession()` runs. Signup confirmation, session persistence, logout, and password update have not been exercised against the live project.
- **Recommended fix:** First run the live acceptance test. If any failure occurs, make the smallest auth-flow correction and retest both implicit/hash and current Supabase confirmation-link behavior. Confirm the Supabase Site URL, redirect allowlist, email templates, and expiry behavior.
- **Test method:** Use a disposable test account: signup → confirmation link → login → refresh → logout → login again; request password reset → open link in a new browser context → refresh recovery route → update password → confirm sign-in with the new password. Capture console and network results.
- **Release status:** Manual live verification required; do not assume pass from source inspection.

### F-03 — HIGH: Hostinger and Supabase production configuration remain external and unverified

- **File/component:** Hostinger document-root/`.htaccess` configuration; Supabase Auth dashboard; deployed Edge Function; `supabase/functions/send-calculation-email/index.ts:38-52`.
- **Evidence:** No Hostinger, WordPress, or Supabase changes were authorized or performed. The Phase 2 plan requires a root WordPress calculator exclusion and a nested calculator fallback. Supabase redirects and email templates are pending. The Edge Function allows `https://absstem.com` and the legacy Vercel origin, which is source-compatible with the target but not live proof of deployment/configuration.
- **Impact:** The application can be correct in `dist` but fail on direct nested refreshes, confirmation links, recovery links, database writes, or email delivery in production.
- **Recommended fix:** Apply and verify the already documented external checklist only during the deployment operation: upload successful `dist` contents, add the root exclusion before WordPress rules, add the nested fallback, configure Supabase redirects/templates, verify the deployed function, and purge caches. Preserve existing WordPress rules.
- **Test method:** On the deployed URL, request `/calculators/`, `/calculators/reset-password`, every static asset, and a direct refresh of the recovery route. Verify response headers, browser network requests, Supabase auth events, database writes, Edge Function CORS/auth, and Brevo delivery.
- **Release status:** External configuration and live verification required.

### F-04 — MEDIUM: PDF download can succeed while persistence or email delivery silently fails

- **File/component:** `src/components/DownloadPdfButton.tsx:152-209`.
- **Evidence:** The calculation insert result is not inspected. Edge Function non-2xx responses and exceptions are logged to the console, then the PDF is downloaded anyway. The local letterhead fetch has no explicit `response.ok` check. The PDF also includes a remote WordPress logo in `src/components/ReportLayout.tsx:24` and uses `html2canvas` with CORS.
- **Impact:** A user can receive a PDF while the calculation audit record, notification email, or remote logo is missing. The user-facing UI does not distinguish a complete report workflow from a partial failure. A remote logo/CORS failure can affect rendering or produce a console error.
- **Recommended fix:** Decide the product contract with the owner: either make database/email delivery explicit status in the UI or define them as best-effort. In either case, inspect and report insert failures, check letterhead fetch responses, and use a same-origin/local logo or a verified CORS policy for deterministic PDF rendering.
- **Test method:** Authenticated browser test for all six PDF buttons: verify download filename/content, page count, letterhead, fonts, logo, database row, Edge Function response, email attachment, and behavior when the function or database is intentionally unavailable. Test both company and non-company email branches.
- **Release status:** Deployed PDF acceptance test required; recommended UX/error-handling improvement remains.

### F-05 — MEDIUM: runtime errors are not centrally surfaced

- **File/component:** `src/App.tsx:68-89`, `src/components/DownloadPdfButton.tsx:26-214`, application root (`src/main.tsx`).
- **Evidence:** Auth promises do not expose a user-facing rejection path. The PDF handler has `try/finally` but no user-facing `catch`; errors from letterhead fetch, canvas capture, PDF generation, or the calculation insert can reach the browser console. No React error boundary or global unhandled-rejection/error handler was found.
- **Impact:** A failed auth initialization or browser-specific canvas/PDF error can leave users with an incomplete or confusing experience, while support receives little diagnostic information.
- **Recommended fix:** Add a narrowly scoped error boundary and user-visible error state in a future change; preserve the existing formulas and PDF layout. Add structured telemetry only if approved by the privacy/analytics owner.
- **Test method:** Browser test with blocked Supabase, blocked letterhead, denied canvas/image CORS, expired session, and failed database/function responses; confirm the UI recovers and the console has no unhandled errors.
- **Release status:** Manual runtime error testing required; not a proven build blocker.

### F-06 — MEDIUM: initial JavaScript bundle is large

- **File/component:** `package.json`, Vite output, application entry importing all calculator views.
- **Evidence:** Phase 2 recorded the main generated JS at approximately 1.66 MB uncompressed and approximately 446 KB gzip, with Vite’s existing large-chunk warning. The app has no dynamic imports for calculator views. `xlsx`, `resend`, `react-to-print`, and other dependencies appear in `package.json`; this audit did not prove each is unused at runtime.
- **Impact:** Slower first load, especially on mobile or high-latency connections. This is performance risk, not evidence of broken functionality.
- **Recommended fix:** After release acceptance, measure Web Vitals and consider route/tab-level lazy loading and dependency cleanup. Do not change packages as part of this audit.
- **Test method:** Production browser run on representative desktop/mobile network profiles; record transfer size, LCP, TBT/INP, memory, and repeat-navigation behavior.
- **Release status:** Optimization recommended; not a release blocker unless measured targets fail.

### F-07 — MEDIUM: production asset and environment handling depends on build-time configuration

- **File/component:** `vite.config.ts`, `src/utils/supabaseClient.ts`, `.env`, `src/App.tsx`.
- **Evidence:** The only `.env` variable names found are `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; the successful build also requires `VITE_BASE_PATH=/calculators/`. The client is created directly from `import.meta.env`. No service-role key was found in the frontend source or generated artifact scan. The anon/publishable key is expected to be present in browser code, but `.env` itself must not be uploaded.
- **Impact:** A build made without the correct variables can fail at startup or connect to the wrong Supabase project. Uploading `.env` would disclose configuration unnecessarily; omitting required build-time values makes auth and database operations fail.
- **Recommended fix:** Keep `.env` out of Hostinger uploads. Maintain a documented build environment containing the existing Supabase URL, publishable/anon key, and `/calculators/` base path. Verify the built application points to the intended Supabase project without exposing secret server keys.
- **Test method:** Inspect build-time config and production network requests; check for missing/undefined env values, service-role strings, and unexpected Supabase hosts. Then complete a real login and data-write test.
- **Release status:** Configuration verification required; no frontend secret exposure was proven.

### F-08 — LOW: routing is pathname-driven rather than React Router-driven

- **File/component:** `src/App.tsx:47-75`, `src/main.tsx`, Hostinger `.htaccess` plan.
- **Evidence:** No `BrowserRouter`, `HashRouter`, `Route`, or `basename` exists. The application uses one React shell and checks `window.location.pathname` for recovery mode. This is intentional in the migration design.
- **Impact:** Direct routes and refreshes depend completely on the root WordPress exclusion and nested calculator fallback. A missing or reordered rewrite rule can send `/calculators/reset-password` to WordPress even though local static testing passes.
- **Recommended fix:** Keep the current simple routing unless the application later needs true client routes. Verify the documented Apache order in the live environment.
- **Test method:** Direct GET and browser refresh for `/calculators/`, `/calculators/reset-password`, a made-up nested path, and every real asset; confirm assets are not rewritten to HTML.
- **Release status:** Code is acceptable; live server verification required.

### F-09 — LOW: mobile/desktop layout and browser console cleanliness remain unverified in a real browser

- **File/component:** All calculator components, `src/index.css`, header/footer, report layouts.
- **Evidence:** Responsive Tailwind classes and mobile/desktop layout branches are present, and static asset tests passed. This environment did not have a browser executable available for a fresh visual/interaction run, and no automated UI test suite exists. The prior Phase 2 report tested HTTP responses, not full authenticated browser behavior.
- **Impact:** Responsive overflow, chart sizing, keyboard focus, PDF capture differences, or browser-specific console warnings could remain undetected.
- **Recommended fix:** Run a real-browser acceptance pass on a current Chromium/Edge and one mobile viewport. Record screenshots and console/network logs for each calculator and the auth pages.
- **Test method:** Desktop 1440px and mobile 390px/412px: login, switch every tab, enter representative values, inspect charts/tables, scroll, use keyboard focus, generate PDF, and refresh routes.
- **Release status:** Manual testing required.

### F-10 — LOW: intentional legacy Vercel references remain in source/backend allowlists

- **File/component:** `src/App.tsx:47-51`, `supabase/functions/send-calculation-email/index.ts:39-44`, migration reports.
- **Evidence:** The generated `dist` scan found no old Vercel URL. Source retains `/reset-password` compatibility and the legacy Vercel origin in Edge Function CORS, as explicitly planned for the migration window.
- **Impact:** No current Hostinger asset or route failure was found. Removing the legacy path too early could break old recovery links; retaining it longer than intended leaves stale migration surface.
- **Recommended fix:** Keep through the agreed migration window, then remove only after old links are expired/retired and the old deployment is intentionally decommissioned.
- **Test method:** Confirm no Vercel origin occurs in generated application configuration, and separately test only the intended legacy recovery behavior during the transition window.
- **Release status:** Not a current release blocker.

## PDF and letterhead validation

The code path is present for every calculator and the Phase 2 static checks proved local letterhead asset availability. The implementation fetches the selected letterhead, converts it to a data URL, renders report nodes with `html2canvas`, creates a jsPDF blob, and downloads it. The shield/non-shield choice is base-aware.

Not proven in this audit:

- Authenticated browser rendering of every report.
- Visual correctness of letterhead placement, page count, charts, fonts, and page numbering.
- Download behavior across desktop browsers and mobile browsers.
- Database calculation insert success.
- Edge Function authorization, CORS, Brevo attachment delivery, and `logs` insertion.
- Behavior when the remote `Absstem_logo.svg` cannot be fetched by `html2canvas`.

The PDF export scripts exist in `package.json` and `scripts/export-pdf.mjs`, but a browser executable was not available for a new end-to-end run in this environment. The existing Phase 2 report's static asset evidence remains valid and is not equivalent to PDF visual acceptance.

## Supabase and environment audit

- Browser client: `src/utils/supabaseClient.ts` uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- Browser auth: `getSession`, `onAuthStateChange`, password sign-in, signup, password reset, password update, and sign-out are wired.
- Database operations: signup profile upsert, calculation insert, Edge Function profile lookup and log insert.
- Edge Function: Bearer validation, `auth.getUser()`, PDF validation, CORS, Brevo send, and logging are implemented in source.
- Server-only secrets: the Edge Function expects `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `BREVO_API_KEY`, `BREVO_FROM_EMAIL`, and `BREVO_TO_EMAIL` from its server environment. These must not be moved into the frontend.
- Frontend exposure: the Supabase URL and anon/publishable key are inherently exposed in a Vite browser bundle. No service-role key was found in the scanned frontend source or generated artifact. The `.env` file must not be uploaded.
- Live RLS, profiles schema, calculations schema, logs schema, Edge Function deployment, Brevo configuration, and redirect allowlist were not accessible and are not claimed as passed.

## Production asset and routing audit

The fresh generated output has the expected `/calculators/` paths for index, JS, CSS, fonts, and letterheads. There are no generated `vercel.app`, `vercel.com`, or `/vite.svg` references. Absolute `absstem.com` links in the application are intentional website/logo/callback links; they are not old deployment URLs.

The application has no router library. Its direct-path behavior is acceptable only with the already documented Apache rules. The required external structure remains:

```text
public_html/
  .htaccess                         # existing WordPress rules plus calculator exclusion
  index.php                         # existing WordPress file
  calculators/
    .htaccess                       # nested SPA fallback
    index.html
    assets/
    fonts/
    letterhead.jpg.jpeg
    absstem_shield_letterhead.jpg
    absstem_shield_letterhead.jpg.png
```

Upload the complete contents of the successful `dist` directory to `public_html/calculators/`; do not upload source, `node_modules`, `.env`, package files, or the `supabase` directory.

Use the rules already recorded in `PHASE2_PRODUCTION_BUILD_AND_HOSTINGER_PREPARATION.md`:

```apache
# public_html/calculators/.htaccess
Options -MultiViews
DirectoryIndex index.html

<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteBase /calculators/
    RewriteCond %{REQUEST_FILENAME} -f [OR]
    RewriteCond %{REQUEST_FILENAME} -d
    RewriteRule ^ - [L]
    RewriteRule ^ index.html [L]
</IfModule>
```

Before the WordPress-managed block in the root file, preserve all existing rules and add only the documented exclusion:

```apache
# BEGIN ABSSTEM CALCULATOR STATIC APP
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteRule ^calculators(?:/|$) - [L]
</IfModule>
# END ABSSTEM CALCULATOR STATIC APP
```

If Hostinger rejects `Options -MultiViews`, remove only that directive after testing direct nested routes and real assets. Do not replace or delete the existing WordPress/LiteSpeed/security rules.

## Required manual acceptance matrix

| Area | Required test | Current result |
|---|---|---|
| Auth | Signup confirmation, login, refresh persistence, logout, login again | Pending live credentials/email |
| Recovery | Request reset, open real link, direct refresh, update password, sign in with new password | Pending live email/session test |
| Calculator inputs | Representative normal, zero/edge, custom, large-flow, and invalid-input cases for all six views | UI/formula inspection only; expected values pending |
| PDF | Six report types, letterhead, font, charts, page count, filename, download, failure paths | Static assets verified; browser rendering pending |
| Database | `profiles`, `calculations`, `logs`, RLS and error behavior | Pending live Supabase test |
| Edge Function | CORS, missing/expired Bearer, PDF validation, company/non-company email, Brevo attachment | Source inspected; live test pending |
| Routing | Direct `/calculators/`, recovery route, refresh, unknown nested path, asset non-rewrite | Local mapped static test passed; Hostinger pending |
| Responsive UI | Desktop and 390/412px mobile interaction and overflow | Pending real browser |
| Performance | Web Vitals and bundle transfer on representative networks | Bundle warning recorded; measurement pending |

## What still needs fixing or verification

1. Complete the live auth/recovery/session acceptance tests and confirm Supabase redirect/template configuration.
2. Obtain business-approved expected-value cases and verify all six calculator models, especially constants, units, thresholds, multi-unit behavior, and ROI semantics.
3. Run authenticated browser PDF tests and decide how database/email failures should be shown to users; address the silent-failure behavior if the product requires complete delivery guarantees.
4. Verify live Hostinger root and nested rewrite behavior without changing the existing WordPress rules.
5. Verify Supabase RLS, deployed Edge Function configuration, CORS, Brevo delivery, and logs.
6. Perform desktop/mobile browser and console/network testing.

## Freeze decision

**Do not freeze the production release as ready for deployment yet.** The static code/build baseline is suitable for a controlled release candidate, but production readiness is not established until the manual/live tests and business formula approval above pass. No CRITICAL issue was proven, but the HIGH items are release gates because they concern account access, routing, external configuration, and financial output correctness.

## Audit limitations

- No Hostinger, WordPress, or Supabase dashboard access was used.
- No deployment or external configuration was performed.
- No real credentials, confirmation email, recovery email, Brevo delivery, or live database/RLS behavior was available for testing.
- No browser executable was available for a new full visual/authenticated run; the prior Phase 2 mapped HTTP/static tests were relied upon for already-completed checks.
- No source, formula, package, or successful `dist` artifact was changed during this audit.
