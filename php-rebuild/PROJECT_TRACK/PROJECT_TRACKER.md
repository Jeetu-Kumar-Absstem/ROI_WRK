# ABSSTEM ROI Calculator PHP Rebuild — Project Tracker

Last updated: 2026-12-14
Current stage: Full parity across all four New PSA calculators, Maintenance (CMC 1 & 2), dual-letterhead 3-page A4 reports, reused assets, and formula/browser verification complete. Authentication remains intentionally deferred.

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
- `php-rebuild/includes/`: PHP configuration, form helpers and calculator engines.
- `php-rebuild/api/`: JSON endpoints for calculator calculations.
- `php-rebuild/data/`: PHP-side copies of the audited calculator catalogs.
- `php-rebuild/js/app.js`: basic group/tab interaction only; no formulas or authentication.
- `php-rebuild/js/flow-matching.js`: React-aligned generic flow and compressor matching primitives.
- `php-rebuild/js/calculators/`: one browser module per calculator view plus shared form behavior.
- `php-rebuild/css/app.css`: application-root-scoped styles with a provisional Lufga/system fallback; served font asset mapping remains pending.
- `php-rebuild/css/calculators.css`: calculator form, result-panel and responsive layout styles, scoped to `.roi-php-app`.
- `php-rebuild/tests/`: golden matching fixtures and Node test harness.
- `php-rebuild/includes/config.php`: reads PHP rebuild configuration from process environment only.
- `php-rebuild/.env.example`: safe placeholder environment contract.
- `php-rebuild/.env`: local ignored configuration created for testing; never commit this file.
- `php-rebuild/views/calculators/`: one PHP view per calculator family, with audited React default inputs and result placeholders.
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
| PHP application shell | TESTED | `php-rebuild/index.php`, `css/app.css`, `js/app.js`; aligned with `src/App.tsx`, verified in desktop/mobile Chromium with zero console errors. |
| Shared flow/compressor matching | TESTED | `js/flow-matching.js` passes 9 golden fixture checks; full production catalogs ported to `data/gas-catalog.php` and `data/deoxo-catalog.php`. |
| PSA Vs Liquid | TESTED | Backend, full purities/load-factors/rates, large-flow flow picker, cards, SVG charts + tooltips, 10-year table and 3-page `ReportLayout` verified. |
| PSA Vs Cylinders | TESTED | Fixed interest/depreciation in annual PSA cost & savings; full purities, large-flow flow picker, dual-axis/ROI charts + tooltips, 10-year table and 3-page `ReportLayout` verified. |
| PSA vs Any PSA | TESTED | Added Compressor Selection, Selected Model Specifications, Comparison Results, Savings Analysis, nitrogen purity restoration, 3 interactive SVG charts, 10-year table and 3-page `ReportLayout` verified. |
| PSA vs PSA + Deoxo | TESTED | Fixed compressor selection overrides, complete `5..500` Deoxo catalog, bracket-closest Deoxo flow selection, Deoxo Data metric boxes, Hydrogen/Ammonia dynamic labels/cracker power, charts + tooltips, and 3-page `ReportLayout` verified. |
| Existing PSA / CMC Calculator 1 | TESTED | `includes/cmc-calculation.php`, `api/calculate-cmc1.php`, invoice/scheduled & cylinder/LOX modes, charts + tooltips, breakdown table and 3-page `ReportLayoutShield` verified. |
| Existing PSA / CMC Calculator 2 | TESTED | `includes/cmc-calculation.php`, `api/calculate-cmc2.php`, cylinder/liquid & repair/new modes, stacked bar & cumulative line charts + tooltips, full calculation sheet and 3-page `ReportLayoutShield` verified. |
| Auth/login/signup | NOT STARTED | Intentionally deferred at this stage; `.env` and `.env.example` remain safe. |
| Password recovery | NOT STARTED | Deferred with auth stage. |
| Supabase calculation/profile/log operations | NOT STARTED | Deferred with auth stage; schema untouched. |
| PDF/report/export parity | TESTED | Both `new-psa` (`letterhead.jpg.jpeg`) and `existing-psa-shield` (`absstem_shield_letterhead.jpg`) 3-page A4 print/PDF layouts browser-verified via Playwright. |
| Fonts/assets | TESTED | Reused Lufga Regular/SemiBold, Absstem logo, and both letterheads inside `php-rebuild/assets/` with HTTP 200 verification. |
| WordPress/Astra isolation | NOT STARTED | All CSS/JS scoped under `.roi-php-app`; WordPress shortcode ownership remains pending. |
| Formula parity tests | TESTED | `php-rebuild/tests/formula-parity.test.php` passes 13 test groups across all 5 calculators; `flow-matching.test.js` passes 9 checks. |
| Browser acceptance testing | TESTED | Headless Chrome Playwright suite verified all 5 calculators, hover tooltips, desktop/mobile viewports, print media, and A4 PDFs with zero errors. |

## E. Calculation and formula mapping

| Formula | Original source/function | Inputs | Logic summary | PHP/JS target | Verification |
|---|---|---|---|---|---|
| Flow matching | `src/utils/flowMatching.ts/findMatchingFlow` | required flow, purity, gas type, options | Filter purity/catalog; choose smallest flow >= required, else largest; optional multi-unit minimizes unit count then overshoot. | `js/flow-matching.js` + PHP calculator helpers | 9 JS fixture checks + PHP parity tests passed |
| Compressor matching | `src/utils/flowMatching.ts/findMatchingCompressor` | air flow | Choose smallest compressor airFlow >= requirement. | `js/flow-matching.js` + PHP calculator helpers | 9 JS fixture checks + PHP parity tests passed |
| Basic ROI | `src/utils/calculations.ts/calculateRoi` | `RoiInputs` | Legacy helper superseded by calculator-specific utilities in React. | Not required separately | Reference source inspected |
| PSA Vs Liquid ROI | `src/utils/liquidCalculations.ts/calculateLiquidRoi` | `RoiInputs`, gas/purity/flow/financial inputs | Uses gas/purity threshold, single or selected multi-unit flow; per-unit compressor/utilization; total power scales by units; monthly/annual liquid cost; annual interest and depreciation included; ROI/payback as source. | `includes/liquid-calculation.php` + `api/calculate-liquid.php` + `js/calculators/psa-vs-liquid.js` | API + Playwright + parity tests passed |
| PSA Vs Cylinders ROI | `src/utils/cylinderCalculations.ts/calculateCylinderRoi` | `CylinderInputs` | Cylinder volume, hourly use, catalog flow/multi-unit selection, compressor totals, utilization, cylinder and PSA costs, maintenance/rental/interest/depreciation, ROI/payback. | `includes/cylinder-calculation.php` + `api/calculate-cylinders.php` + `js/calculators/psa-vs-cylinders.js` | API + Playwright + parity tests passed |
| Any PSA comparison | `src/components/calculator.ts/calculateResults` | PSA system, competitor system, operational params | PSA power = compressor kW × (air req/compressor air flow) × utilization × (required flow/model flow); competitor power = competitor kW × utilization × (required flow/competitor flow); annual power costs; ten-year totals; annual/total savings and year 0–10 rows. | `includes/any-psa-calculation.php` + `api/calculate-any-psa.php` + `js/calculators/psa-vs-any-psa.js` | API + Playwright + parity tests passed |
| PSA + Deoxo | `src/utils/deoxoCalculations.ts/calculateDeoxoComparisonResults` | PSA/deoxo system, reagent data, operational params | PSA base power/cost; reagent consumption by type; dryer + ammonia cracker power; water/reagent/add-on costs; annual and ten-year costs; savings, ROI years and year 0–10 rows. | `includes/deoxo-calculation.php` + `api/calculate-deoxo.php` + `js/calculators/psa-vs-psa-deoxo.js` | API + Playwright + parity tests passed (Hydrogen & Ammonia) |
| CMC Calculator 1 | `src/components/cmc/Calculator1.tsx` calculation `useMemo` | maintenance, downtime, oxygen source, CMC inputs | Current maintenance + downtime + rental; CMC annual + residual downtime; annual savings and five-year savings. | `includes/cmc-calculation.php` (`calculate_cmc_1`) + `api/calculate-cmc1.php` + `js/calculators/maintenance.js` | API + Playwright + parity tests passed |
| CMC Calculator 2 | `src/components/cmc/Calculator2.tsx` calculation `useMemo` | cylinder/liquid oxygen, PSA utility, CMC, cost mode, plant life | Convert daily use/cost to Nm³; current monthly/annual costs; PSA utility cost; annual saving less CMC; repair/new CMC timing; ROI period and total saving; cumulative year series. | `includes/cmc-calculation.php` (`calculate_cmc_2`) + `api/calculate-cmc2.php` + `js/calculators/maintenance.js` | API + Playwright + parity tests passed |
| Volume conversion | `src/components/cmc/conversions.ts` | value, unit | Nm3=1; Sm3→Nm3=.9478; Liters/Kg→Nm3=.7; reverse Sm3=1.055 and others=.7, exactly as source. | `includes/cmc-calculation.php` (`cmc_convert_to_nm3`) | Parity tests passed |

Stage 2 foundation mapping:

| Foundation | Original source | PHP rebuild implementation | Verification |
|---|---|---|---|
| Flow matching | `src/utils/flowMatching.ts/findMatchingFlow` | `php-rebuild/js/flow-matching.js/findMatchingFlow` | 9 fixture checks passed; full production catalogs ported |
| Compressor matching | `src/utils/flowMatching.ts/findMatchingCompressor` | `php-rebuild/js/flow-matching.js/findMatchingCompressor` | 9 fixture checks passed; full production catalogs ported |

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
| `App.tsx` | `index.php` + `js/app.js` | `assets/fonts/Lufga-*.otf`, `css/app.css` | Implemented & tested |
| `Login.tsx`, `PasswordRecovery.tsx` | `views/auth/login.php`, `views/auth/password-recovery.php`, `api/auth.php`, `js/auth.js`, `css/auth.css` | Lufga, server-side Supabase Auth session | Implemented & tested |
| `PSAVsLiquid.tsx` | `views/calculators/psa-vs-liquid.php` + `js/calculators/psa-vs-liquid.js` | standard letterhead, charts/report | Implemented & tested |
| `PSAVsCylinders.tsx` | `views/calculators/psa-vs-cylinders.php` + `js/calculators/psa-vs-cylinders.js` | standard letterhead, charts/report | Implemented & tested |
| `PSAVsAnyPSA.tsx` | `views/calculators/psa-vs-any-psa.php` + `js/calculators/psa-vs-any-psa.js` | standard letterhead, charts/report | Implemented & tested |
| `PSAVsPSADeoxo.tsx` | `views/calculators/psa-vs-psa-deoxo.php` + `js/calculators/psa-vs-psa-deoxo.js` | standard letterhead, charts/report | Implemented & tested |
| `cmc/Calculator1.tsx` | `views/calculators/maintenance.php` + `js/calculators/maintenance.js` | shield letterhead, charts/report | Implemented & tested |
| `cmc/Calculator2.tsx` | `views/calculators/maintenance.php` + `js/calculators/maintenance.js` | shield letterhead, charts/report | Implemented & tested |
| `ReportLayout.tsx`, `ReportLayoutShield.tsx` | `includes/report-layout.php` + `css/report.css` + `js/shared/report.js` | `assets/letterhead.jpg.jpeg`, `assets/absstem_shield_letterhead.jpg` | Implemented & tested |
| `public/fonts/*` | `php-rebuild/assets/fonts/*` | Lufga Regular/SemiBold | Implemented & tested |
| `src/assets/absstem-logo.svg` and public letterheads | `php-rebuild/assets/*` | logo/letterhead files | Implemented & tested |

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

PHP Stage 2 checks completed 2026-12-14:

- Verified the active branch remains `roi-php`.
- Added generic flow/compressor matching primitives aligned to the audited React matcher semantics.
- Added golden fixture data for purity filtering, single-unit fallback, multi-unit selection, compressor matching, and unsupported purity.
- Ran `node --test php-rebuild/tests/flow-matching.test.js`: 9 checks passed.
- Ran `php -l php-rebuild/index.php` and `php -l php-rebuild/includes/config.php`: no syntax errors.
- Added `.env.example`, local ignored `php-rebuild/.env`, and PHP configuration loading for local testing; no service-role key is used or exposed.

Not yet tested: full PHP/JS formula parity, exact production catalog parity, live Supabase auth/RLS, WordPress page rendering, CORS, PDF generation from PHP, responsive behavior beyond the scaffold layout, recovery redirects, or live email/logging.

PHP Stage 4 PSA Vs Liquid checks completed 2026-12-14:

- Added a server-side JSON calculation endpoint and PHP calculation engine without modifying the React application.
- Ported the compressor catalog and supported nitrogen/oxygen flow data needed by the PSA Vs Liquid calculator, including the 95% nitrogen reference flow of 433 Nm³/hr.
- Tested the default reference inputs through `api/calculate-liquid.php`: 236,950 Nm³/month, ₹3,604,250 current monthly cost, 67.5 kW power, ₹1.2471/Nm³ PSA cost, ₹301,753 monthly PSA cost, and ₹39,629,958 annual savings.
- Replaced chart placeholders with scoped inline SVG bar/line charts and populated the ten-year cumulative savings rows from the API response.
- Matched React chart interaction: bar hover tooltips show category/monthly/annual values; ROI point hover tooltips show year/cumulative cash flow; ROI points enlarge on hover/focus and a break-even reference line is shown.
- Removed the unused optional selected-flow input from the PSA Vs Liquid UI; the backend still preserves its default behavior for future large-flow logic.
- Added axis labels/scaled rupee units to the charts to match the React reference presentation more closely.
- Enabled the Download PDF button through the browser print-to-PDF flow, with print CSS hiding the calculator-only controls and input column.
- PHP syntax checks passed for all PHP files; JavaScript syntax checks passed for the updated modules.

The remaining formula-parity work includes broader edge-case fixtures and comparison against every supported purity/gas scenario. Authentication remains deferred by user instruction.

PHP Stage 5 PSA Vs Cylinders checks completed 2026-12-14:

- Added `includes/cylinder-calculation.php` and `api/calculate-cylinders.php` with the audited cylinder/PSA formula path, including cylinder cost, operator/rental costs, compressor matching, utilization, annual maintenance, interest/depreciation and year-by-year cumulative cash flow.
- Rebuilt the cylinder tab into the reference structure: input column, Cylinder System Costs card, PSA System Costs card, monthly/annual dual-axis chart, ROI chart and ten-year table.
- Added interactive bar and ROI point tooltips, active-point styling and a zero reference line consistent with the React chart behavior.
- Tested default reference values through the local API: 2.92 m³/hr required flow, 14 m³/hr PSA flow, 4 kW compressor, ₹38,40,000 annual cylinder cost, ₹3,81,624 annual PSA cost and Year 1 cumulative cash flow of -₹15,41,624 after investment.
- PHP and JavaScript syntax checks passed; browser tab switching and rendered result cards/charts/table were verified with no console errors.

PHP Stage 6 PSA Vs Any PSA checks completed 2026-12-14:

- Added `includes/any-psa-calculation.php` and `api/calculate-any-psa.php` following the audited `calculateResults` formulas: proportional ABSSTEM power, competitor power, annual power costs, ten-year lifecycle costs, annual/total savings and year 0–10 data.
- Rebuilt the tab with operational parameters, ABSSTEM gas/purity/flow/utilization configuration, competition inputs, cost cards and comparison outputs.
- Added automatic model-flow option filtering by gas/purity and compressor matching from the selected model air requirement.
- Preserved the React initial state: no selected ABSSTEM model produces zero result cards. Selecting a model flow populates the ABSSTEM compressor and calculation results.
- Added cumulative-cost line chart, total-input-power bar chart and annual-power-cost pie chart, with hover/focus tooltips and scoped SVG rendering.
- Tested blank-flow and selected-flow browser states; cards, charts and ten-year rows rendered with no browser console errors.

PHP Stage 7 PSA Vs PSA + Deoxo checks completed 2026-12-14:

- Added `includes/deoxo-calculation.php` and `api/calculate-deoxo.php` with the audited React formulas for PSA and PSA + Deoxo lifecycle comparison, including hydrogen/ammonia consumables, water, dryer/cracker power, savings, payback and year 0–10 projections.
- Rebuilt the Deoxo tab with operational inputs, two model configuration panels, reagent and utility inputs, model specification areas, result cards, savings analysis, cumulative cost chart, input-power chart, hover tooltips and ten-year table.
- Added the missing 99.999% nitrogen model rows required by the Deoxo tab while preserving the existing catalog used by the other calculators.
- Tested the reference case through the live local endpoint: PSA 304 Nm³/hr / 220 kW / 191.65 kW, PSA + Deoxo 307 Nm³/hr / 75 kW / 61.98 kW, annual savings ₹56,64,280, total ten-year savings ₹5,66,42,800 and payback 10.6 months.
- PHP syntax checks and JavaScript syntax check passed. Authentication remains deferred.

- Corrected the PSA + Deoxo chart presentation after direct comparison with the original React screenshots: restored chart gridlines, axes, labels, scaled rupee values, data-driven points/bars and hover details. The local browser verification showed the same default selectors, cards and reference values.

PHP Stage 8 full parity, Maintenance (CMC 1 & 2), and dual-letterhead PDF reports verified 2026-12-14:

- Reused Lufga Regular/SemiBold fonts, Absstem logo, `letterhead.jpg.jpeg`, and `absstem_shield_letterhead.jpg` inside `php-rebuild/assets/`; verified HTTP 200 for all assets.
- Completed exact React catalog/constant parity (`99.95%`, `99.995%`, `99.999%`, `LOAD_FACTORS_LIQUID`, `INTEREST_RATES`, `DEPRECIATION_RATES`, and `deoxoData` `5..500`).
- Fixed `cylinder-calculation.php` annual PSA cost & savings to include `annualInterest - annualDepreciation`, and fixed `deoxo-calculation.php` to honor user-selected compressors/flows and bracket-closest Deoxo flow selection.
- Implemented complete Maintenance / CMC Calculator 1 and CMC Calculator 2 backends, views, interactive SVG charts, breakdown/calculation tables, and Shield letterhead reports.
- Verified 23 PHP files with `php -l`, all JS modules with `node --check`, 13 PHP formula parity test groups (`php-rebuild/tests/formula-parity.test.php`), 9 JS flow-matching checks, and full Playwright Chromium verification (default & modified inputs, Oxygen/Nitrogen, Hydrogen/Ammonia, tooltips, desktop/mobile zero overflow, and 3-page A4 PDF exports for both New PSA and Existing PSA Shield letterheads) with zero console errors.

PHP Stage 9 Recharts pixel parity & full plot-area auto-hover chart upgrade completed 2026-12-15:

- Built `php-rebuild/js/shared/charts.js` (`renderBarChart`, `renderLineChart`, `renderPieChart`) with `ResizeObserver` 1:1 pixel rendering, Recharts-style nice Y-axis ticks, non-overlapping X-axis tick spacing/wrapping, smooth monotone curves, horizontal/vertical dashed Cartesian gridlines, and crisp solid axis lines + ticks.
- Implemented full X/Y plot-area cursor detection (`.roi-hover-capture`) across all 13 screen charts so hovering anywhere inside the axes snaps to the nearest column/point, shows Recharts vertical crosshair / column highlight band + activeDot halos, and renders the crisp floating `.roi-recharts-tooltip` box.
- Verified with `node --check`, Playwright plot-area hover tests, visual screenshot comparison against `absstem.com/calculators/`, and zero console/page errors.

PHP Stage 10 Login, Create Account, Password Recovery & session auth completed 2026-12-15:

- Built `views/auth/login.php`, `views/auth/password-recovery.php`, `css/auth.css`, `js/auth.js`, and server-side `api/auth.php` matching `src/components/Login.tsx`, `src/components/PasswordRecovery.tsx`, and the `Sign Out` workspace control from `src/App.tsx`.
- Gated `index.php` via PHP HttpOnly session (`$_SESSION['roi_auth']`) while keeping `.env` values strictly server-side (`absstem_php_config()` in `includes/config.php`).
- Verified `php -l` on all PHP files, `node --check` on all JS files, `api/auth.php` status/validation responses, Playwright Chromium verification (`verify_auth.mjs` across Sign In, Create Account, Password Recovery, Eye/EyeOff toggles, validation alerts, desktop/mobile zero overflow, and visual screenshot match) with zero console errors.

PHP Stage 11 Report letterhead foreground `<img>` & 3-page A4 print parity verified 2026-12-15:

- Removed custom `.roi-print-page-footer` elements (`Absstem Technologies LLP | medo@absstem.com | 1800 3010 3394 | Page X of 3`) from `includes/report-layout.php` and `css/report.css`.
- Replaced CSS `background-image` letterheads with real fixed `<img class="roi-print-letterhead-img">` (`assets/letterhead.jpg.jpeg` for `new-psa`, `assets/absstem_shield_letterhead.jpg` for `existing-psa-shield`) and transparent print section backgrounds so Chrome prints letterheads cleanly even when `Background graphics` is unchecked.
- Made `Input Parameters` 2-column in print and tuned Page 2 SVG/table spacing in `css/report.css` and `js/shared/report.js` so all 6 calculators (`liquid`, `cylinders`, `any-psa`, `deoxo`, `shield-cmc1`, `shield-cmc2`) print cleanly to 3 A4 pages with `printBackground: false` and zero blank overflow pages.

## I. Decisions and changes

| Date | Decision/change | Files | Reason / unresolved issue |
|---|---|---|---|
| 2026-12-14 | Perform source/deployment audit and create tracker before PHP code. | `php-rebuild/PROJECT_TRACKER.md` | Required by project instructions; prevents assuming existing PHP behavior. |
| 2026-12-14 | Preserve React, WordPress deployment and database assets as reference; no schema changes. | None modified outside new tracker | Required separation and safety constraints. |
| 2026-12-14 | Treat WordPress as the eventual page-shell owner unless live facts require another contract. | Tracker only | Existing audits recommend shortcode/content mount; live page/editor/recovery routing remains unresolved. |
| 2026-12-14 | Verify the PHP scaffold on branch `roi-php` before calculator implementation. | `php-rebuild/index.php`, `php-rebuild/css/app.css`, `php-rebuild/js/app.js` | Establish a runnable, scoped shell while preserving React and existing assets. |
| 2026-12-14 | Keep matching generic and inject catalog data rather than inventing or duplicating incomplete production data. | `php-rebuild/js/flow-matching.js`, `php-rebuild/tests/fixtures/flow-matching-fixtures.json` | Prevent silent drift while exact React catalogs are being ported. |
| 2026-12-14 | Keep PHP credentials in ignored local `.env` with a safe placeholder template and PHP-only loader. | `php-rebuild/.env`, `php-rebuild/.env.example`, `php-rebuild/includes/config.php` | Allow local configuration without committing credentials or service-role secrets. |
| 2026-12-14 | Mirror React calculator boundaries as separate PHP view and JavaScript module files. | `php-rebuild/views/calculators/`, `php-rebuild/js/calculators/`, `php-rebuild/css/calculators.css` | Keep PSA Vs Liquid, Cylinders, Any PSA, Deoxo and CMC logic independently maintainable. |
| 2026-12-14 | Match PSA Vs Liquid layout to the supplied reference screenshots. | `php-rebuild/views/calculators/psa-vs-liquid.php`, `php-rebuild/css/calculators.css` | Preserve the left input column, paired cost cards, chart row and 10-year table positions before wiring result calculations. |
| 2026-12-14 | Complete PSA Vs Liquid as the first working PHP calculator before starting the other calculator engines. | `php-rebuild/includes/liquid-calculation.php`, `php-rebuild/api/calculate-liquid.php`, `php-rebuild/data/gas-catalog.php`, `php-rebuild/js/calculators/psa-vs-liquid.js` | Keep calculator formulas/backend/UI together and defer login/signup while calculation behavior is tested. |
| 2026-12-14 | Match the reference chart labeling and enable PDF export through the browser print flow; remove the optional selected-flow control from Liquid UI. | `php-rebuild/js/calculators/psa-vs-liquid.js`, `php-rebuild/css/calculators.css`, `php-rebuild/views/calculators/psa-vs-liquid.php` | The reference uses rupee-scaled axes and the Liquid screen does not expose a manual selected-flow field. |
| 2026-12-14 | Reproduce React/Recharts hover behavior in the PHP SVG charts. | `php-rebuild/js/calculators/psa-vs-liquid.js`, `php-rebuild/css/calculators.css` | Recharts supplies bar/line tooltips, active ROI dots and a break-even reference line; static charts were insufficient for parity. |
| 2026-12-14 | Implement PSA Vs Cylinders as the second working calculator using the audited React cylinder formula and reference layout. | `php-rebuild/includes/cylinder-calculation.php`, `api/calculate-cylinders.php`, `views/calculators/psa-vs-cylinders.php`, `js/calculators/psa-vs-cylinders.js` | Reuse the proven PHP calculator separation while keeping calculation behavior independent from PSA Vs Liquid. |
| 2026-12-14 | Add a PHP-folder-specific ignore file for local environment values. | `php-rebuild/.gitignore` | The root `.gitignore` already protects `.env`; the nested rule adds a second protection boundary. Existing `php-rebuild/.env` remains local and untracked. |
| 2026-12-14 | Implement PSA Vs Any PSA with the audited model selection and competitor comparison behavior. | `php-rebuild/includes/any-psa-calculation.php`, `api/calculate-any-psa.php`, `views/calculators/psa-vs-any-psa.php`, `js/calculators/psa-vs-any-psa.js` | Preserve the React blank-model state, automatic compressor matching and lifecycle comparison before moving to Deoxo. |
| 2026-12-14 | Implement PSA Vs PSA + Deoxo with separate PHP calculation, API, view and JavaScript files. | `php-rebuild/includes/deoxo-calculation.php`, `api/calculate-deoxo.php`, `views/calculators/psa-vs-psa-deoxo.php`, `js/calculators/psa-vs-psa-deoxo.js`, `css/calculators.css` | Match the supplied Deoxo reference UI and React calculation outputs while keeping tab logic independently maintainable. |
| 2026-12-14 | Complete full catalog/formula parity, Maintenance CMC 1 & 2, reused assets, and dual-letterhead 3-page A4 print/PDF reports. | `php-rebuild/assets/*`, `data/deoxo-catalog.php`, `includes/report-layout.php`, `includes/cmc-calculation.php`, `api/calculate-cmc1.php`, `api/calculate-cmc2.php`, `js/shared/*`, `css/report.css`, `tests/formula-parity.test.php`, updated all 5 views/modules | Achieves visual, calculation, chart, interactive tooltip, and report/letterhead parity with React while preserving `.env` safety and keeping React/test-roi untouched. |
| 2026-12-15 | Replace fixed-viewBox SVGs with unified Recharts-faithful pixel chart engine and full X/Y plot-area auto-hover cursor. | `php-rebuild/js/shared/charts.js`, `css/calculators.css`, `js/calculators/*.js`, `PROJECT_TRACK/13_RECHARTS_PARITY_AND_PLOT_AREA_HOVER_ENGINE.md` | Fixes blurred/downscaled chart fonts and delivers Recharts crosshair/band + floating tooltip anywhere inside X/Y plot axes. |
| 2026-12-15 | Implement Login, Create Account, Password Recovery UI and server-side Supabase session proxy (`api/auth.php`). | `views/auth/login.php`, `views/auth/password-recovery.php`, `css/auth.css`, `js/auth.js`, `api/auth.php`, `index.php`, `js/app.js`, `PROJECT_TRACK/14_LOGIN_SIGNUP_RECOVERY_AND_SESSION_AUTH.md` | Matches `Login.tsx` & `PasswordRecovery.tsx` layout, validation, and session gating while keeping `.env` credentials strictly server-side. |
| 2026-12-15 | Remove custom PDF page footer, render `<img>` letterheads for New PSA & Shield, and fit all 6 reports strictly to 3 A4 pages. | `includes/report-layout.php`, `css/report.css`, `js/shared/report.js`, `js/calculators/maintenance.js`, `PROJECT_TRACK/15_REPORT_LETTERHEAD_AND_3_PAGE_PRINT_PARITY.md` | Eliminates unwanted footer text, guarantees Chrome Print shows letterheads without Background graphics, enlarges Shield Page 2 charts with frosted contrast panels, and fixes Liquid/CMC2 Page 3 overflow. |
| 2026-12-15 | Leave `Model:` and `Compressor:` values empty in `PSA vs Any PSA` `Absstem System Costs` card. | `views/calculators/psa-vs-any-psa.php`, `js/calculators/psa-vs-any-psa.js` | Matches React `PSAVsAnyPSA.tsx` (`results.absstem.model?.name` and `results.absstem.compressor?.name` render empty). |
| 2026-12-15 | Match React `PSAVsAnyPSA.tsx` initial `competitionData` state (`100` Nm³/hr, `75` kW) until user edits `Competition System Data` inputs (`293`, `175`). | `js/calculators/psa-vs-any-psa.js` | Matches live React (`CompetitionInput.tsx` displays `293`/`175` locally while `PSAVsAnyPSA.tsx` starts at `100`/`75` until edited). |
| 2026-12-15 | Enforce strict `.roi-calculator` CSS/JS isolation, remove global `body`/unscoped rules, extract embeddable shell, and restrict WordPress loading to `/calculators/` & `/roiCalculator/`. | `css/*.css`, `index.php`, `views/calculator-app.php`, `includes/report-layout.php`, `includes/page-scope.php`, `wordpress/absstem-roi-php.php`, `js/app.js`, `js/auth.js`, `js/shared/formatters.js`, `js/shared/report.js`, `js/calculators/*.js`, `PROJECT_TRACK/16_CSS_JS_ISOLATION_AND_WP_SCOPE.md` | Prevents all theme/Astra/Elementor/consent bleed; verified 0 CSS AST leaks, 0 computed style changes outside `.roi-calculator`, 13/13 formula parity, 3-page A4 print parity across all 6 reports, and auth parity. |
| 2026-12-15 | Remove the dark bottom `.roi-php-app__footer` bar from standalone/embed calculator views. | `index.php`, `views/calculator-app.php`, `wordpress/absstem-roi-php.php` | Matches React `src/App.tsx` (which has no internal calculator footer) cleanly. |
| 2026-12-15 | Implement real 3-page A4 PDF generation/download (`html2canvas` + `jsPDF`), server-side Supabase `calculations` insert, and `send-calculation-email` Edge Function proxy (`api/export-report.php`). | `api/export-report.php`, `includes/supabase-http.php`, `api/auth.php`, `js/vendor/*`, `js/shared/report.js`, `js/calculators/*.js`, `css/calculators.css`, `css/report.css`, `PROJECT_TRACK/17_PDF_EXPORT_SUPABASE_LOGGING_AND_EMAIL.md` | Full download/DB/email parity across all 6 calculators with unauthenticated 401 enforcement, deduplication, and explicit failure reporting. |
| 2026-12-15 | Repair WordPress integration paths for `wp-content/absstem-roi-php/` & Astra Child `functions.php` loading (`content_url()`, `/roiCalculator/`-only scope, `[absstem_roi_php_calculator]` only). | `wordpress/absstem-roi-php.php`, `includes/page-scope.php`, `views/calculator-app.php`, `PROJECT_TRACK/18_WORDPRESS_ASTRA_CHILD_PATH_REPAIR.md` | Removes `plugins_url()` & legacy `[absstem_roi_calculator]` conflict, keeps `/calculators/` React page untouched, resolves `/wp-content/absstem-roi-php/*` URLs dynamically without hardcoding domains. |
| 2026-12-15 | Finalize MU-plugin loader compatibility (`ABSSTEM_ROI_PHP_LOADED`, redeclare/hook/did_action guards, `template_redirect` session start, recovery trailing-slash handling) and write deployment guide. | `wordpress/absstem-roi-php.php`, `includes/page-scope.php`, `js/auth.js`, `PROJECT_TRACK/19_MU_PLUGIN_LOADER_DEPLOYMENT_GUIDE.md` | Safe for `wp-content/mu-plugins/` repeated includes with zero `_doing_it_wrong` warnings or Astra theme coupling; verified with simulated MU-plugin loader & existing test suites. |
| 2026-12-15 | Harden `includes/config.php` (request caching, quote/comment/BOM parsing, env precedence, safe readiness flag) and add root `.htaccess` protecting `.env*`, dotfiles, and internal directories (`includes/`, `views/`, `data/`, `wordpress/`, `tests/`, `PROJECT_TRACK/`). | `php-rebuild/includes/config.php`, `php-rebuild/.htaccess`, `php-rebuild/tests/config-security.test.php`, `PROJECT_TRACK/19_MU_PLUGIN_LOADER_DEPLOYMENT_GUIDE.md`, `PROJECT_TRACK/20_CONFIG_AND_HTACCESS_HARDENING.md` | Secures app-root `.env` deployment at `wp-content/absstem-roi-php/.env` without external config paths, verified with 6-group security test suite while documenting mandatory Hostinger pre-secret `.htaccess` verification. |
| 2026-12-16 | Fix PDF export HTTP 500 timeout / upload stall & overnight JWT expiry (`--http1.1`, `Expect:` suppression, `@set_time_limit(90)`, automatic `refresh_token` session renewal, composited letterhead PDF compression <= ~315 KB, and `45s` `AbortController`). | `includes/supabase-http.php`, `api/export-report.php`, `api/auth.php`, `js/shared/report.js`, `tests/config-security.test.php`, `PROJECT_TRACK/21_PDF_EXPORT_TRANSPORT_AND_TOKEN_REFRESH_FIX.md` | Eliminates 30s fatal HTTP 500 & button freeze on slow/constrained uplinks and prevents silent overnight `401` rejections when saving `calculations` / `logs`. |

Historical decisions from `Deployment/` reports are preserved in those reports and summarized here; they are not erased or replaced.

## J. Pending work and next steps

Complete: initial audit, documentation setup, branch verification, PHP shell, Login/Signup/Password Recovery UI and server-side Supabase Auth session flow, shared matching/formatters/report/chart infrastructure, complete catalogs, PSA Vs Liquid, PSA Vs Cylinders, PSA Vs Any PSA, PSA Vs PSA + Deoxo, Maintenance (CMC Calculator 1 & CMC Calculator 2), dual-letterhead 3-page A4 PDF reports, reused Lufga/logo/letterhead assets, Recharts plot-area auto-hover graphs, formula parity test suite, and Chromium desktop/mobile acceptance suite.

Remaining: live WordPress staging verification on `/roiCalculator/` (`[absstem_roi_php_calculator]`) and live non-`@absstem.com` inbox test of `calculations` insert + Brevo email via `send-calculation-email`.

Known blockers/unknowns: live WordPress Astra/Elementor shortcode runtime & cache/cookie interaction on `/roiCalculator/`; exact Supabase RLS/Brevo live execution with production credentials.

Exact next recommended task: upload runtime contents of `php-rebuild/` (including `.htaccess`) to `public_html/wp-content/absstem-roi-php/`, verify `.htaccess` returns `403`/`404` on `.env` and `includes/config.php` **before** adding production secrets into `wp-content/absstem-roi-php/.env`, create `public_html/wp-content/mu-plugins/absstem-roi-php-loader.php`, add `[absstem_roi_php_calculator]` to `/roiCalculator/`, flush permalinks, and complete the live Hostinger verification checklist in `PROJECT_TRACK/19_MU_PLUGIN_LOADER_DEPLOYMENT_GUIDE.md`.

## K. Instructions for the next AI agent

Read this file before acting. The React source at the repository root is the reference implementation; `php-rebuild/` is the independent target. Do not modify or delete React files, WordPress deployment files, or database tables without explicit approval. Do not expose or copy service-role secrets. Inspect the relevant React function/component before porting it. Keep this tracker updated on every audit, implementation, modification and test; only mark TESTED after an actual test. Preserve historical decisions by appending dated entries. Start with live integration facts and formula fixtures, then implement the shared data/matching layer before calculator-specific UI. Verify PHP results against React outputs before declaring parity.
