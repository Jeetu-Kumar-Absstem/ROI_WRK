# 12 — Full Calculator Parity, Maintenance (CMC 1 & 2), and Dual-Letterhead PDF Reports

Date: 2026-12-14
Branch: `roi-php`
Status: Complete and locally verified across PHP, JS, API parity fixtures, desktop/mobile Chromium, and A4 PDF outputs.

## Files Created

- `php-rebuild/assets/fonts/Lufga-Regular.otf` (reused from `public/fonts/Lufga-Regular.otf`)
- `php-rebuild/assets/fonts/Lufga-SemiBold.otf` (reused from `public/fonts/Lufga-SemiBold.otf`)
- `php-rebuild/assets/letterhead.jpg.jpeg` (reused from `public/letterhead.jpg.jpeg`)
- `php-rebuild/assets/absstem_shield_letterhead.jpg` (reused from `public/absstem_shield_letterhead.jpg`)
- `php-rebuild/assets/absstem-logo.svg` (reused from `src/assets/absstem-logo.svg`)
- `php-rebuild/data/deoxo-catalog.php` — complete copy of `src/data/deoxoData.ts` (`deoxoDataForAmmonia` & `deoxoDataForHydrogen`, flows `5..500`)
- `php-rebuild/includes/report-layout.php` — two distinct letterhead report shells (`roi_render_new_psa_report_shell` and `roi_render_shield_report_shell`)
- `php-rebuild/includes/cmc-calculation.php` — exact React ports of CMC Calculator 1 (`Calculator1.tsx`), CMC Calculator 2 (`Calculator2.tsx`), and `conversions.ts`
- `php-rebuild/api/calculate-cmc1.php` — JSON endpoint for CMC Calculator 1
- `php-rebuild/api/calculate-cmc2.php` — JSON endpoint for CMC Calculator 2
- `php-rebuild/js/shared/formatters.js` — shared Indian currency, lakhs/crores, payback, and number formatters
- `php-rebuild/js/shared/report.js` — shared active-calculator print dispatcher (`triggerPrintReport`) and static SVG chart renderers (`renderStaticCostChartSvg`, `renderStaticRoiLineChartSvg`)
- `php-rebuild/css/report.css` — scoped `@media print` A4 page/letterhead styling and preserved Shield table colors
- `php-rebuild/tests/formula-parity.test.php` — 13-group PHP formula parity test suite covering all 5 calculator modules

## Files Modified

- `php-rebuild/index.php` — aligned shell with `src/App.tsx` (pill group selectors, tab icons, Lufga fonts, clean footer, removed scaffold badge)
- `php-rebuild/css/app.css` — loaded local Lufga fonts (`400` and `600`), React shell colors/spacing, and footer styles scoped to `.roi-php-app`
- `php-rebuild/css/calculators.css` — formatted and extended scoped styles for all 5 calculators, responsive mobile stacking, and `.roi-deoxo-card > strong` scoping
- `php-rebuild/data/gas-catalog.php` — added missing purities (`99.95%`, `99.995%`, `99.999%`) and constants (`loadFactors`, `loadFactorsLiquid`, `interestRates`, `depreciationRates`) matching `src/types/calculator.ts`
- `php-rebuild/includes/liquid-calculation.php` — added large-flow multi-unit threshold metadata and `monthlySavings` parity
- `php-rebuild/views/calculators/psa-vs-liquid.php` & `php-rebuild/js/calculators/psa-vs-liquid.js` — added full purities, `LOAD_FACTORS_LIQUID` (up to `1.35`), `INTEREST_RATES`/`DEPRECIATION_RATES`, oxygen purity lock (`95%`), `Total Power Consumption` field, large-flow `Select PSA Unit Flow`, conditional monthly interest/depreciation rows, hover tooltips, and 3-page `ReportLayout`
- `php-rebuild/includes/cylinder-calculation.php` — fixed `totalRunningCostPSA` and `annualSavings` to include `annualInterest - annualDepreciation` matching `cylinderCalculations.ts`
- `php-rebuild/views/calculators/psa-vs-cylinders.php` & `php-rebuild/js/calculators/psa-vs-cylinders.js` — added full purities, exact interest/depreciation options, oxygen purity lock, large-flow `Flow Required Per Hour` and `Select Unit PSA Flow`, per-unit vs total flow display, conditional interest/depreciation rows, hover tooltips, and 3-page `ReportLayout`
- `php-rebuild/views/calculators/psa-vs-any-psa.php` & `php-rebuild/js/calculators/psa-vs-any-psa.js` — added `Compressor Selection` dropdown, `Selected Model Specifications`, `Comparison Results` cards, `Savings Analysis` banner, restored Nitrogen purities when switching back from Oxygen, hover tooltips across line/bar/pie charts, and 3-page `ReportLayout`
- `php-rebuild/includes/deoxo-calculation.php` — honored explicit `psaFlow`, `deoxoFlow`, `psaCompressor`, `deoxoCompressor`, and `selectedDeoxoFlow` inputs; ported complete `deoxoData` (`5..500`) and React bracket-closest Deoxo flow selection (`getDeoxoDataFlowForPsaFlow`)
- `php-rebuild/views/calculators/psa-vs-psa-deoxo.php` & `php-rebuild/js/calculators/psa-vs-psa-deoxo.js` — added full `LOAD_FACTORS`, dynamic `Hydrogen Cost (₹/m³)` / `Ammonia Cost (₹/kg)` labels, `Deoxo Data` MetricBoxes (`Consumption`, `Cooling Water Flow`, `Dryer Heater Power`, conditional `Ammonia Cracker Power`), conditional `Ammonia Cracker Power` result row, data-driven 10-year and input-power SVG charts with hover tooltips, 10-year table, and 3-page `ReportLayout`
- `php-rebuild/views/calculators/maintenance.php` & `php-rebuild/js/calculators/maintenance.js` — replaced Stage 3 placeholder with full CMC Calculator 1 and CMC Calculator 2 UIs, live API calculation, interactive SVG charts with tooltips, breakdown table / full calculation sheet, and 3-page `ReportLayoutShield`

## React Source Inspected

- `src/App.tsx`, `src/main.tsx`, `src/index.css`
- `src/components/PSAVsLiquid.tsx`, `src/components/PSAVsCylinders.tsx`, `src/components/PSAVsAnyPSA.tsx`, `src/components/PSAVsPSADeoxo.tsx`
- `src/components/ModelSelector.tsx`, `src/components/CompetitionInput.tsx`, `src/components/OperationalParams.tsx`, `src/components/ComparisonResult.tsx`, `src/components/ComparisonCharts.tsx`
- `src/components/ReportLayout.tsx`, `src/components/ReportLayoutShield.tsx`, `src/components/DownloadPdfButton.tsx`, `src/components/StaticChartComponents.tsx`
- `src/components/cmc/App.tsx`, `src/components/cmc/Calculator1.tsx`, `src/components/cmc/Calculator2.tsx`, `src/components/cmc/BreakdownTable.tsx`, `src/components/cmc/conversions.ts`, `src/components/cmc/format.ts`, `src/components/cmc/UI.tsx`
- `src/utils/liquidCalculations.ts`, `src/utils/cylinderCalculations.ts`, `src/components/calculator.ts`, `src/utils/deoxoCalculations.ts`, `src/utils/flowMatching.ts`, `src/utils/conversions.ts`, `src/utils/formatting.ts`
- `src/types/calculator.ts`, `src/data/deoxoData.ts`

## Verification Summary

- `php -l` passed across all 23 PHP files in `php-rebuild/`.
- `node --check` passed across all JS files in `php-rebuild/js/`.
- `php php-rebuild/tests/formula-parity.test.php` passed all 13 formula parity test groups.
- `node --test php-rebuild/tests/flow-matching.test.js` passed all 9 flow-matching fixture checks.
- Headless Chrome Playwright suite against `http://localhost:8080` verified:
  - HTTP 200 for all CSS, Lufga font, logo, and both letterhead assets
  - Default and modified inputs across all 4 New PSA calculators + Maintenance CMC 1 & CMC 2
  - Model and compressor selection updates, Oxygen/Nitrogen switching, Hydrogen/Ammonia switching
  - Chart SVG hover tooltips across all tabs
  - Print/PDF media rendering and A4 PDF generation for both `new-psa` (`letterhead.jpg.jpeg`, 3 clean pages) and `existing-psa-shield` (`absstem_shield_letterhead.jpg`, 3 clean pages)
  - Desktop (`1440×900`) and Mobile (`390×844`) responsive layout checks with zero horizontal overflow
  - Zero browser console errors, zero page errors, and zero failed local requests

## Remaining Work

- Authentication/Supabase login/signup/password-recovery and Supabase calculation logging/email Edge Function calls remain intentionally deferred as instructed.
- WordPress/Astra shortcode embedding contract remains pending for deployment integration.
