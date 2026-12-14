# ABSSTEM ROI Calculator PHP Rebuild — Project Tracker

Last updated: 2026-12-14
Current stage: PHP Stage 1 scaffold implemented; calculator logic and authentication not started.

## A. Project overview

Objective: rebuild the existing ABSSTEM ROI Calculator as an independent PHP/HTML/CSS/JavaScript application while preserving verified React behavior, formulas, Supabase project/data, authentication, assets, reports/exports, and compatibility with the Astra WordPress site.

Reference React application: repository root (`src/`, `public/`, `supabase/`, `wordpress-plugin/`, `wordpress-deploy/`).
New PHP application: `php-rebuild/`.
Stack target: PHP, HTML, scoped CSS, browser JavaScript, existing Supabase REST/Auth APIs or a safe browser client configuration; no service-role key in browser code.
Reference stack: React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide, Supabase JS, jsPDF, html2canvas, Playwright export utility.

The first-task audit was performed from the source tree and existing deployment/audit documents. No application code has been rewritten yet.

## B. Architecture and folder structure

### Reference application

- `src/App.tsx`: auth gate, recovery routing, new/existing PSA groups, six calculator tabs.
- `src/components/PSAVsLiquid.tsx`: PSA versus liquid gas UI, charts, report and PDF action.
- `src/components/PSAVsCylinders.tsx`: PSA versus cylinders UI, charts, report and PDF action.
- `src/components/PSAVsAnyPSA.tsx`: PSA versus any PSA comparison UI and report.
- `src/components/PSAVsPSADeoxo.tsx`: PSA versus PSA + Deoxo UI, reagent/cost comparison, charts and report.
- `src/components/cmc/App.tsx`, `Calculator1.tsx`, `Calculator2.tsx`: existing-PSA maintenance/CMC calculators and shield-letterhead reports.
- `src/utils/calculations.ts`: legacy PSA-versus-PSA ROI calculation.
- `src/utils/liquidCalculations.ts`: PSA-versus-liquid calculation, including large-flow multi-unit behavior.
- `src/utils/cylinderCalculations.ts`: PSA-versus-cylinder calculation, including large-flow multi-unit behavior.
- `src/utils/deoxoCalculations.ts`: PSA/Deoxo system and ten-year comparison calculations.
- `src/components/calculator.ts`: any-PSA comparison formula and yearly cost series.
- `src/components/cmc/conversions.ts`: CMC volume-unit conversions.
- `src/types/calculator.ts`, `src/components/types.ts`: calculator inputs, outputs, catalogs and model types.
- `src/data/gasData.ts`: compressor, nitrogen-flow and oxygen-flow catalogs.
- `src/data/deoxoData.ts`, `src/data/dexoxData.ts`: Deoxo consumable/utility catalogs.
- `src/components/DownloadPdfButton.tsx`: PDF capture, Supabase calculation logging, Edge Function request and browser download.
- `src/components/ReportLayout.tsx`, `ReportLayoutShield.tsx`, `StaticChartComponents.tsx`: report/print layouts and static chart support.
- `src/index.css`: Tailwind output and print/export styles; current CSS is React-root scoped in the working source but requires review for PHP isolation.
- `public/fonts/`, `public/*.jpg*`, `src/assets/`: Lufga fonts, letterheads and logo assets.

### PHP rebuild target

The initial scaffold now uses this separation:

- `php-rebuild/index.php`: basic PHP entry point and application shell.
- `php-rebuild/assets/`: reserved for reused/reference assets; `.gitkeep` is present and no assets were recreated.
- `php-rebuild/includes/`: reserved for PHP configuration and safe server-side helpers.
- `php-rebuild/js/app.js`: basic group/tab interaction only; no formulas or authentication.
- `php-rebuild/css/app.css`: application-root-scoped styles with a provisional Lufga/system fallback; served font asset mapping remains pending.
- `php-rebuild/tests/`: reserved for formula fixtures and browser verification notes/scripts.
- `php-rebuild/PROJECT_TRACK/`: project documentation; all Markdown files remain directly in this folder.

This structure is provisional and must be finalized after the PHP/WordPress embedding contract is chosen.

## C. Existing React application audit

### Application/features

`src/App.tsx` exposes two groups: “If you are considering a new PSA plant” with PSA Vs Liquid, PSA Vs Cylinders, PSA vs Any PSA, and PSA vs PSA + Deoxo; and “If you have an existing PSA plant” with Maintenance backed by the CMC app. Authenticated users see the calculators; unauthenticated users see `Login.tsx`; `/reset-password` is handled by `PasswordRecovery.tsx`.

### Calculations

- Shared flow matching selects the smallest catalog flow at or above required flow, otherwise the largest; compressor matching selects the smallest compressor air-flow capacity at or above required air flow (`src/utils/flowMatching.ts`).
- Liquid and cylinder calculators calculate hourly consumption, plant flow/unit count, matched compressor, power, unit PSA price, current cost, annual cost, savings, ROI and payback. Large flow uses identical units and a user-selected flow where applicable.
- Any-PSA calculates proportional compressor load, utilization and flow utilization, annual power costs, ten-year costs, annual/total savings and year 0–10 cost rows (`src/components/calculator.ts`).
- Deoxo calculates PSA base power, reagent consumption, dryer/cracker/cooling-water additions, annual operating cost, ten-year cost, savings, ROI years and year 0–10 rows (`src/utils/deoxoCalculations.ts`).
- CMC Calculator 1 compares current ad-hoc maintenance/downtime cost with CMC cost; Calculator 2 compares oxygen cylinders/liquid with PSA, including conversions, CMC, escalation and plant-life savings.

### Supabase/auth

- Client uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from `.env`; the audited project URL is `https://opsjzgbzwtocquwwraui.supabase.co`. No secret key is recorded here.
- Auth methods used: `signInWithPassword`, `signUp`, `resetPasswordForEmail`, `updateUser`, `signOut`, `getSession`, `setSession`, `exchangeCodeForSession`, and `onAuthStateChange`.
- Signup sends profile metadata and upserts `profiles` when a session is returned.
- PDF download optionally inserts into `calculations`; the Edge Function authenticates the bearer token, reads `profiles`, sends Brevo email for non-`@absstem.com` users, and inserts a `pdf_download` row into `logs`.
- Password recovery uses base-path-aware redirects. Existing source supports `/calculators/reset-password`, `/roiCalculator/reset-password`, `/roicalculator/reset-password`, configured base path, and `/reset-password`.
- No local Supabase migrations/schema were found. Exact columns/RLS policies must be verified from the live project or existing SQL/admin source before PHP persistence is implemented.

### Reports, charts and exports

Recharts renders comparison charts. Report layouts use standard and shield letterheads. `DownloadPdfButton.tsx` uses html2canvas + jsPDF, captures `.print-page` content, composites a letterhead and downloads an A4 PDF; it also logs calculations and calls the deployed `send-calculation-email` Edge Function. `scripts/export-pdf.mjs` is a separate Playwright utility for local exports.

### WordPress/deployment integration

`wordpress-plugin/absstem-roi/` and `wordpress-deploy/` contain prior compiled/deployment assets and plugin metadata. Existing deployment audits recommend WordPress page ownership with a scoped calculator mount, preserving Astra/Astra Child header/footer and global widgets. The PHP rebuild must not alter existing React, deployment or WordPress files unless explicitly requested.

## D. Implementation tracking

| Major feature | Status | Evidence / next action |
|---|---|---|
| Initial React source audit | TESTED | Source tree, formulas, assets, auth and deployment docs inspected on 2026-12-14. |
| Initial project tracker | IMPLEMENTED | This file created before PHP application code. |
| PHP application shell | IMPLEMENTED | `php-rebuild/index.php`, `css/app.css`, `js/app.js`; standalone local scaffold works, WordPress embedding contract remains pending. |
| PSA Vs Liquid | NOT STARTED | Port only after formula fixtures are created. |
| PSA Vs Cylinders | NOT STARTED | Port only after formula fixtures are created. |
| PSA vs Any PSA | NOT STARTED | Port `src/components/calculator.ts` and model/catalog behavior. |
| PSA vs PSA + Deoxo | NOT STARTED | Port `src/utils/deoxoCalculations.ts` and data catalogs. |
| Existing PSA / CMC Calculator 1 | NOT STARTED | Port formula block and report UI. |
| Existing PSA / CMC Calculator 2 | NOT STARTED | Port formula block, conversions and report UI. |
| Auth/login/signup | NOT STARTED | Preserve Supabase anon-key-only browser contract; live-test redirect/RLS. |
| Password recovery | NOT STARTED | Verify WordPress-served recovery URL and hash/query preservation. |
| Supabase calculation/profile/log operations | NOT STARTED | Obtain live schema/RLS confirmation; do not modify tables. |
| PDF/report/export parity | NOT STARTED | Reproduce letterhead, A4 output, logging and email flow; browser-test. |
| Fonts/assets | IN PROGRESS | Existing Lufga, logo and letterhead files are preserved; final PHP/local/WordPress served asset mapping remains pending. |
| WordPress/Astra isolation | NOT STARTED | Confirm page/shortcode ownership and scope CSS/JS to the mount. |
| Formula parity tests | NOT STARTED | Build fixed React-vs-PHP fixture comparisons. |
| Browser acceptance testing | NOT STARTED | Test login, all tabs, responsive layout, print/PDF and recovery. |

## E. Calculation and formula mapping

| Formula | Original source/function | Inputs | Logic summary | PHP/JS target | Verification |
|---|---|---|---|---|---|
| Flow matching | `src/utils/flowMatching.ts/findMatchingFlow` | required flow, purity, gas type, options | Filter purity/catalog; choose smallest flow >= required, else largest; optional multi-unit minimizes unit count then overshoot. | Planned shared JS catalog/matcher | Not verified in PHP |
| Compressor matching | `src/utils/flowMatching.ts/findMatchingCompressor` | air flow | Choose smallest compressor airFlow >= requirement. | Planned shared JS matcher | Not verified in PHP |
| Basic ROI | `src/utils/calculations.ts/calculateRoi` | `RoiInputs` | Hourly consumption = gas/day ÷ running hours; monthly consumption = hourly × hours × working days; PSA unit price = matched compressor kW × load factor × power cost ÷ plant flow; annual savings = cylinder annual cost − PSA annual cost; ROI = annual savings ÷ investment × 100; payback = investment ÷ (annual savings/12) when positive. | Planned `js/calculations.js` | React source inspected; PHP not started |
| PSA Vs Liquid ROI | `src/utils/liquidCalculations.ts/calculateLiquidRoi` | `RoiInputs`, gas/purity/flow/financial inputs | Uses gas/purity threshold, single or selected multi-unit flow; per-unit compressor/utilization; total power scales by units; monthly/annual liquid cost; annual interest and depreciation included; ROI/payback as source. | Planned `js/calculations.js` | React source inspected; PHP not started |
| PSA Vs Cylinders ROI | `src/utils/cylinderCalculations.ts/calculateCylinderRoi` | `CylinderInputs` | Cylinder volume, hourly use, catalog flow/multi-unit selection, compressor totals, utilization, cylinder and PSA costs, maintenance/rental/interest/depreciation, ROI/payback. | Planned `js/calculations.js` | React source inspected; PHP not started |
| Any PSA comparison | `src/components/calculator.ts/calculateResults` | PSA system, competitor system, operational params | PSA power = compressor kW × (air req/compressor air flow) × utilization × (required flow/model flow); competitor power = competitor kW × utilization × (required flow/competitor flow); annual power costs; ten-year totals; annual/total savings and year 0–10 rows. | Planned `js/calculations.js` | React source inspected; PHP not started |
| PSA + Deoxo | `src/utils/deoxoCalculations.ts/calculateDeoxoComparisonResults` | PSA/deoxo system, reagent data, operational params | PSA base power/cost; reagent consumption by type; dryer + ammonia cracker power; water/reagent/add-on costs; annual and ten-year costs; savings, ROI years and year 0–10 rows. | Planned `js/calculations.js` | React source inspected; PHP not started |
| CMC Calculator 1 | `src/components/cmc/Calculator1.ts` calculation `useMemo` | maintenance, downtime, oxygen source, CMC inputs | Current maintenance + downtime + rental; CMC annual + residual downtime; annual savings and five-year savings. | Planned `js/cmc.js` | React source inspected; PHP not started |
| CMC Calculator 2 | `src/components/cmc/Calculator2.tsx` calculation `useMemo` | cylinder/liquid oxygen, PSA utility, CMC, cost mode, plant life | Convert daily use/cost to Nm³; current monthly/annual costs; PSA utility cost; annual saving less CMC; repair/new CMC timing; ROI period and total saving; cumulative year series. | Planned `js/cmc.js` | React source inspected; PHP not started |
| Volume conversion | `src/components/cmc/conversions.ts` | value, unit | Nm3=1; Sm3→Nm3=.9478; Liters/Kg→Nm3=.7; reverse Sm3=1.055 and others=.7, exactly as source. | Planned `js/cmc.js` | React source inspected; PHP not started |

No formulas were invented or changed in this audit. The PHP rebuild must add fixture results before any formula is marked tested.

## F. Supabase and authentication

- Project URL: `https://opsjzgbzwtocquwwraui.supabase.co` from local `.env`; anon key exists locally but is intentionally not recorded here.
- Tables observed in source: `profiles`, `calculations`, `logs`. Operations: profile upsert/select, calculation insert, log insert.
- Auth methods and recovery flow are documented in section C. Browser code must use only the public anon key and user session token.
- Edge Function: `https://opsjzgbzwtocquwwraui.supabase.co/functions/v1/send-calculation-email`; source CORS allowlist contains localhost ports, `https://absstem.com`, and the legacy Vercel origin. The deployed allowlist is unverified.
- RLS policies, exact column types, required fields, and deployed function configuration are UNKNOWN because no local migrations are present. Verify read-only before implementation; do not alter schema or policies without approval.
- Redirect URLs requiring live verification: calculator base, signup confirmation base, password recovery path, WordPress canonical redirects, Supabase Site URL and redirect allowlist.

## G. UI and asset mapping

| React source | PHP target | Assets/styles | Status |
|---|---|---|---|
| `App.tsx` | Planned PHP shell + JS tab state | Lufga, scoped calculator CSS | Pending |
| `Login.tsx`, `PasswordRecovery.tsx` | Planned auth forms | Lufga, Supabase browser auth | Pending |
| `PSAVsLiquid.tsx` | Planned Liquid view | standard letterhead, charts/report | Pending |
| `PSAVsCylinders.tsx` | Planned Cylinder view | standard letterhead, charts/report | Pending |
| `PSAVsAnyPSA.tsx` | Planned Any PSA view | standard letterhead, charts/report | Pending |
| `PSAVsPSADeoxo.tsx` | Planned Deoxo view | standard letterhead, charts/report | Pending |
| `cmc/Calculator1.tsx` | Planned CMC 1 view | shield letterhead, charts/report | Pending |
| `cmc/Calculator2.tsx` | Planned CMC 2 view | shield letterhead, charts/report | Pending |
| `ReportLayout.tsx`, `ReportLayoutShield.tsx` | Planned report templates | `public/letterhead.jpg.jpeg`, `public/absstem_shield_letterhead.jpg*` | Pending |
| `public/fonts/*` | `php-rebuild/assets/fonts/*` or stable asset URL | Lufga Regular/SemiBold | Pending |
| `src/assets/absstem-logo.svg` and public letterheads | PHP asset mapping | logo/letterhead files | Pending |

The WordPress page must retain Astra/Astra Child header/footer, ROI capsule, consent UI and other global widgets. The PHP calculator must not duplicate them or load assets site-wide.

## H. Testing and verification

Audit checks completed 2026-12-14:

- Enumerated the complete tracked source/deployment inventory with `rg --files`.
- Confirmed `php-rebuild/` did not exist before this tracker was created.
- Inspected application shell, calculators, calculation utilities, catalogs, auth, PDF/Edge Function, CMC formulas, styles and asset paths.
- Inspected existing deployment/audit reports, including WordPress ownership and integration risks.
- Confirmed no local `supabase/migrations` directory exists.
- Confirmed no service-role key is present in the audited frontend source; local `.env` contains URL and anon-key variables only (values not copied into this tracker).

PHP Stage 1 checks completed 2026-12-14:

- Read `php-rebuild/PROJECT_TRACK/README.md` and this tracker before implementation.
- Verified the active Git branch is `roi-php`; no changes were made to `test-roi` or the React source.
- Inspected `src/main.tsx` and `src/App.tsx` entry/mount behavior and group/tab structure.
- Created and served the basic PHP entry point with scoped CSS and separate JavaScript.
- Verified the PHP page response and basic group/tab interaction using the local PHP development server.
- Confirmed no calculator formulas, Supabase authentication, database operations, or individual calculator components were added.

Not yet tested: PHP/JS formula parity, live Supabase auth/RLS, WordPress page rendering, CORS, PDF generation from PHP, responsive behavior beyond the scaffold layout, recovery redirects, or live email/logging.

Reference test fixtures are not yet established. The first implementation test set should include normal and zero/invalid edge cases, single-unit and large-flow multi-unit cases, nitrogen and oxygen, each supported purity, CMC cylinder/liquid modes, and negative/zero savings behavior.

## I. Decisions and changes

| Date | Decision/change | Files | Reason / unresolved issue |
|---|---|---|---|
| 2026-12-14 | Perform source/deployment audit and create tracker before PHP code. | `php-rebuild/PROJECT_TRACKER.md` | Required by project instructions; prevents assuming existing PHP behavior. |
| 2026-12-14 | Preserve React, WordPress deployment and database assets as reference; no schema changes. | None modified outside new tracker | Required separation and safety constraints. |
| 2026-12-14 | Treat WordPress as the eventual page-shell owner unless live facts require another contract. | Tracker only | Existing audits recommend shortcode/content mount; live page/editor/recovery routing remains unresolved. |
| 2026-12-14 | Verify the PHP scaffold on branch `roi-php` before calculator implementation. | `php-rebuild/index.php`, `php-rebuild/css/app.css`, `php-rebuild/js/app.js` | Establish a runnable, scoped shell while preserving React and existing assets. |

Historical decisions from `Deployment/` reports are preserved in those reports and summarized here; they are not erased or replaced.

## J. Pending work and next steps

Complete: initial audit, documentation setup, branch verification, and PHP Stage 1 scaffold.

Currently worked on: PHP shell and reusable asset mapping preparation.

Remaining: decide PHP embedding contract; create formula fixtures; port shared catalogs/matchers and calculators; implement UI/reports/auth; map assets; confirm Supabase schema/RLS and redirects; integrate with WordPress safely; run parity and browser tests.

Known blockers/unknowns: live WordPress page/editor and shortcode placement; exact Supabase schema/RLS; deployed Edge Function CORS/configuration; whether recovery URL is WordPress-served; whether PHP may use a public Supabase JS client or must proxy selected operations; exact browser/PDF parity acceptance criteria.

Exact next recommended task: create golden calculation fixtures from the React functions, then implement the shared PHP/JavaScript catalog and matching layer before porting individual calculator views. Keep Supabase/auth and WordPress integration out of scope until the calculation layer has parity coverage.

## K. Instructions for the next AI agent

Read this file before acting. The React source at the repository root is the reference implementation; `php-rebuild/` is the independent target. Do not modify or delete React files, WordPress deployment files, or database tables without explicit approval. Do not expose or copy service-role secrets. Inspect the relevant React function/component before porting it. Keep this tracker updated on every audit, implementation, modification and test; only mark TESTED after an actual test. Preserve historical decisions by appending dated entries. Start with live integration facts and formula fixtures, then implement the shared data/matching layer before calculator-specific UI. Verify PHP results against React outputs before declaring parity.
