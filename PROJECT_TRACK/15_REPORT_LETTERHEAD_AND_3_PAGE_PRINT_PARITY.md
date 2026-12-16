# Stage 15: Exact Report Letterheads, Footer Removal & 3-Page Print Parity

Date: 2026-12-15
Branch: `roi-php`

## Summary of Changes

Resolved all PDF/Print report formatting and pagination issues reported on browser print preview (`window.print()`):

- **Removed custom footer & duplicate top-left logo**: Deleted `.roi-print-page-footer` (`Absstem Technologies LLP | medo@absstem.com | 1800 3010 3394 | Page X of 3` and `Absstem Shield | ...`) from `includes/report-layout.php` and `css/report.css`, and removed the duplicate `absstem-logo.svg` emblem from the New PSA report header bar (keeping only `Report Date` right-aligned) since the letterhead image itself displays the official header branding.
2. **Rendered Exact Letterheads via Foreground `<img>` (`includes/report-layout.php`, `css/report.css`)**:
   - Replaced CSS `background-image` letterhead layers with real fixed `<img class="roi-print-letterhead-img">` elements (`assets/letterhead.jpg.jpeg` copied from `public/letterhead.jpg.jpeg` for **If you are considering a new PSA plant**, and `assets/absstem_shield_letterhead.jpg` copied from `public/absstem_shield_letterhead.jpg` for **If you have an existing PSA plant**).
   - Ensures Chrome Print Preview and Save-as-PDF render the full A4 letterhead (`210mm × 297mm`) on every page even when Chrome's `Background graphics` print option is unchecked by default.
   - Set transparent print card/section backgrounds (matching `src/index.css` `@media print`) so letterhead watermarks (blue/grey rings and Shield watermark) show clearly behind content while preserving Shield breakdown table row colors.
3. **Eliminated Page Overflow & Blank Page 3 (`css/report.css`, `js/shared/report.js`)**:
   - Moved `.roi-print-header-bar` cleanly inside Page 1 with `20mm` top / `26mm` bottom letterhead safe padding (`22mm` top on Shield).
   - Laid out `Input Parameters` (`.roi-report-kv-list`) in a compact 2-column grid in `@media print` and tuned static report SVG heights (`204px` max print height for Liquid/New PSA Page 2 SVGs) + CMC breakdown table print padding (`0.23rem 0.55rem`, `0.7rem`) so Page 1, Page 2, and Page 3 fit cleanly without overflowing into a blank Page 3 / Page 4 shift.
4. **Enlarged Shield Page 2 Charts & Added Frosted Contrast Panels (`js/calculators/maintenance.js`, `css/report.css`)**:
   - Increased Shield Page 2 SVG viewBoxes & max print heights (`640x290` / `max-height: 292px` via `.roi-shield-cmc1-svg` for CMC 1, `640x230` / `max-height: 215px` via `.roi-shield-cmc2-svg` for CMC 2) to use the lower Page 2 space cleanly without spilling onto Page 3.
   - Added a translucent white SVG backdrop (`fill="#ffffff" fill-opacity="0.82"`), solid `#475569` axis lines, inline chart legends, and larger dark `12–13px` typography so bars, trend lines, values, and axis labels remain crisp over `absstem_shield_letterhead.jpg` even when Chrome's `Background graphics` print option is unchecked.

## Files Created
- `php-rebuild/PROJECT_TRACK/15_REPORT_LETTERHEAD_AND_3_PAGE_PRINT_PARITY.md`

## Files Modified
- `php-rebuild/includes/report-layout.php`
- `php-rebuild/css/report.css`
- `php-rebuild/js/shared/report.js`
- `php-rebuild/js/calculators/maintenance.js`
- `php-rebuild/PROJECT_TRACK/PROJECT_TRACKER.md`

## Verification Summary
- Verified PHP syntax (`php -l`) across all 26 PHP files and JS syntax (`node --check`) across all JS files.
- Verified `verify_reports_pdf.mjs` with `printBackground: false` across all 6 calculators:
  - `liquid`: 3 A4 pages (with `letterhead.jpg.jpeg`)
  - `cylinders`: 3 A4 pages (with `letterhead.jpg.jpeg`)
  - `any-psa`: 3 A4 pages (with `letterhead.jpg.jpeg`)
  - `deoxo`: 3 A4 pages (with `letterhead.jpg.jpeg`)
  - `shield-cmc1`: 3 A4 pages (with `absstem_shield_letterhead.jpg`)
  - `shield-cmc2`: 3 A4 pages (with `absstem_shield_letterhead.jpg`)
- Visually inspected `fixed-liquid-report.pdf`, `fixed-shield-report.pdf`, and `fixed-shield-cmc2.pdf` page-by-page confirming real letterheads, transparent watermark visibility, complete Page 3 tables, zero blank pages, and zero `Absstem Technologies LLP | medo@absstem.com | 1800 3010 3394` strings.
