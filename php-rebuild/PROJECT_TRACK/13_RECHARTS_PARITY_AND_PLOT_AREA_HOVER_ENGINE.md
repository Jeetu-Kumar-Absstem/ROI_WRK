# Stage 13: Recharts Pixel Parity & Plot-Area Auto-Hover Chart Engine

Date: 2026-12-15
Branch: `roi-php`

## Summary of Changes

Replaced all legacy fixed-`viewBox` inline chart renderers with a unified, Recharts-faithful interactive SVG chart engine in `php-rebuild/js/shared/charts.js` so that:
1. Charts measure live container dimensions (`ResizeObserver` + 1:1 CSS pixels to SVG coordinate space) instead of downscaling fixed `viewBox` attributes, eliminating tiny/blurry typography and squished labels.
2. Y-axis scales use Recharts-style human-friendly tick generation (`0`, `₹150.0L`, `₹300.0L`, `₹450.0L`, `₹600.0L`; `0..200 kW` in steps of `50`), while X-axis labels compute non-overlapping pixel strides (`Year 1`, `Year 4`, `Year 7`, `Year 10`) and clean wrapped multi-line category labels.
3. Moving the cursor **anywhere inside the X/Y plot area** automatically activates the nearest category/point via a transparent full-plot `.roi-hover-capture` hit layer + coordinate snapping:
   - **Line Charts (`renderLineChart`)**: displays vertical crosshair cursor line (`.roi-hover-cursor`), enlarged colored `activeDot` circles with white halo, and floating crisp `.roi-recharts-tooltip` box showing header and series values.
   - **Bar / Dual-Y / Stacked Charts (`renderBarChart`)**: highlights the hovered category column with a translucent grey Recharts band (`.roi-hover-band`), crisp rounded/flat top bars, and floating category breakdown tooltip.
   - **Pie Charts (`renderPieChart`)**: detects cursor angle/radius inside the chart and displays slice value + percentage share in `.roi-recharts-tooltip`.

## Files Created
- `php-rebuild/js/shared/charts.js` — `renderBarChart`, `renderLineChart`, `renderPieChart`, `computeZeroBasedTicks`, `computeDomainTicks`

## Files Modified
- `php-rebuild/css/calculators.css` — added `.roi-recharts-host`, `.roi-recharts-tooltip`, `.roi-recharts-bar`, `.roi-recharts-pie-slice`, and aligned legend styling
- `php-rebuild/js/calculators/psa-vs-liquid.js` — migrated `drawCostChart` and `drawRoiChart` to `shared/charts.js`
- `php-rebuild/js/calculators/psa-vs-cylinders.js` — migrated `drawDualCostChart` and `drawRoiChart` to `shared/charts.js`
- `php-rebuild/js/calculators/psa-vs-any-psa.js` — migrated `drawCostChart`, `drawPowerChart`, and `drawCostPie` to `shared/charts.js`
- `php-rebuild/js/calculators/psa-vs-psa-deoxo.js` — migrated screen cumulative-cost line and input-power bar charts to `shared/charts.js` (while retaining `lineChart`/`powerChart` static SVG builders for printable PDF report output)
- `php-rebuild/js/calculators/maintenance.js` — migrated CMC 1 (`cmc1-bar`, `cmc1-line`) and CMC 2 (`cmc2-bar`, `cmc2-line`) screen charts to `shared/charts.js`
- `php-rebuild/PROJECT_TRACK/PROJECT_TRACKER.md` — recorded Stage 9 verification & chart engine migration

## Verification Summary
- `node --check` passed on all JS modules including `php-rebuild/js/shared/charts.js`.
- `php -l` passed on all PHP files; `formula-parity.test.php` (13 test groups) and `flow-matching.test.js` (9 checks) passed.
- Playwright Chromium verification (`verify_all.mjs`) verified plot-area cursor snap and tooltip visibility on PSA Vs Liquid, PSA Vs Cylinders, PSA Vs Any PSA, PSA Vs PSA + Deoxo, Maintenance CMC 1 & 2, visual screenshot inspection (`liquid-charts-hover.png`, `deoxo-charts-hover.png`), zero horizontal overflow on desktop (`1440x900`) and mobile (`390x844`), zero console errors, and clean PDF generation.
