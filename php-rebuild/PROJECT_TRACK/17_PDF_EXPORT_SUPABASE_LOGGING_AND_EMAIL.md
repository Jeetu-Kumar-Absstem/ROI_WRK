# Stage 17: Real PDF Download, Supabase `calculations` Logging & Edge Function Email Delivery

Date: 2026-12-15
Branch: `roi-php`

## Overview
Implemented client-side 3-page A4 `.pdf` file generation + browser download alongside authenticated server-side Supabase `calculations` database insertion and `send-calculation-email` Edge Function execution across all 6 calculators.

## Files Created
- `php-rebuild/js/vendor/html2canvas.esm.js` (self-contained MIT-licensed ESM capture library, zero React dependency)
- `php-rebuild/js/vendor/jspdf.es.min.js` (self-contained MIT-licensed ESM jsPDF generator, zero React dependency)
- `php-rebuild/includes/supabase-http.php` (shared server-side HTTPS client extracted from `api/auth.php`, streaming multi-megabyte JSON bodies safely via temporary binary payload file deleted in `finally`)
- `php-rebuild/api/export-report.php` (authenticated session-gated endpoint enforcing auth, deduplicating `requestId`, inserting `calculations`, and calling `send-calculation-email`)
- `php-rebuild/PROJECT_TRACK/17_PDF_EXPORT_SUPABASE_LOGGING_AND_EMAIL.md`

## Files Modified
- `php-rebuild/api/auth.php` (reuses `includes/supabase-http.php`)
- `php-rebuild/js/shared/report.js` (offscreen `.roi-calculator .roi-pdf-capture-host` cloning, SVG sizing, `html2canvas` + `jsPDF` A4 compositing over compressed `letterhead.jpg.jpeg` / `absstem_shield_letterhead.jpg`, IST filename `Report-<tabName>-DD.MM.YYYY-HH.MM.SS.pdf`, re-entry click lock, scoped status alerts)
- `php-rebuild/js/calculators/psa-vs-liquid.js` (`PSA_Vs_Liquid` + inputs)
- `php-rebuild/js/calculators/psa-vs-cylinders.js` (`PSA_Vs_Cylinders` + inputs)
- `php-rebuild/js/calculators/psa-vs-any-psa.js` (`PSA_Vs_Any_PSA` + inputs preserving initial competition override contract)
- `php-rebuild/js/calculators/psa-vs-psa-deoxo.js` (`PSA_Vs_PSA_DEOXO` + payload)
- `php-rebuild/js/calculators/maintenance.js` (`CMC_CALCULATOR_1` & `CMC_CALCULATOR_2` + inputs)
- `php-rebuild/css/calculators.css` (`.roi-calculator .roi-export-status` states & disabled button style)
- `php-rebuild/css/report.css` (`.roi-calculator .roi-pdf-capture-host` offscreen print-parity styling)
- `php-rebuild/PROJECT_TRACK/PROJECT_TRACKER.md`

## Exact Flow
1. Logged-in user clicks **Download PDF**; button locks (`Generating PDF...`) with `activeExportLock` preventing double clicks.
2. `generateReportPdfBundle()` clones the calculator's `.roi-print-report` inside `.roi-pdf-capture-host` (scoped within `.roi-calculator`), measures inline `<svg>` elements cleanly, captures each `.roi-print-page` via `html2canvas` (`scale: 1.5`), composites the compressed A4 letterhead (`1240×1754` JPEG behind every page) via `jsPDF`, and enforces `< 5 MB` attachment size.
3. Browser immediately downloads `Report-${tabName}-${DD.MM.YYYY-HH.MM.SS}.pdf`.
4. Client posts `{ tabName, inputs, pdfBase64, requestId }` to `api/export-report.php`.
5. `export-report.php` verifies `$_SESSION['roi_auth']['access_token']` (`401` if unauthenticated), checks session `requestId` deduplication, inserts into `POST /rest/v1/calculations` (`user_id`, `user_email`, `tab_type`, `inputs`, `pdf_downloaded`, `pdf_downloaded_at`), and calls `POST /functions/v1/send-calculation-email` (`pdfBase64`, `tabName`) using the user's session Bearer token + server `apikey`.
6. Scoped UI banner shows confirmation only when both `dbSaved` and `emailSent` succeed, or surfaces explicit errors when email delivery or logging fails.

## Verification Results
- `php -l` on all PHP files and `node --check` on all updated JS files: passed.
- `php php-rebuild/tests/formula-parity.test.php`: passed 13 groups.
- `node php-rebuild/tests/flow-matching.test.js`: passed 9 checks.
- `verify_pdf_export.mjs`:
  - `export-report.php` backend test against mock Supabase REST + Edge Function confirmed: unauthenticated `401` rejection (`0` upstream calls), authenticated `calculations` insert + `send-calculation-email` `Bearer` call, `requestId` deduplication, and `502` failure propagation when email fails.
  - All 6 calculators (`PSA_Vs_Liquid` 618 KB, `PSA_Vs_Cylinders` 583 KB, `PSA_Vs_Any_PSA` 622 KB, `PSA_Vs_PSA_DEOXO` 636 KB, `CMC_CALCULATOR_1` 517 KB, `CMC_CALCULATOR_2` 589 KB) generated valid 3-page A4 `%PDF-` files, triggered browser download with exact IST filenames, blocked simultaneous double-clicks, and displayed accurate success/error status banners.
  - Visually inspected downloaded `e2e-real-liquid.pdf` and `e2e-real-cmc1.pdf` confirming crisp Lufga typography, official letterheads, visible transparent watermarks, and legible Page 2 charts.
- `verify_isolation.mjs` & `verify_auth.mjs`: passed with `0` leaks and `0` console/page errors.

## Remaining Deployment Verification
- Execute one live signed-in PDF download on `/roiCalculator/` against live Supabase/Brevo to confirm production `calculations` row, `logs` entry, and Brevo inbox delivery with a non-`@absstem.com` test email (remember `send-calculation-email` intentionally skips Brevo SMTP for `@absstem.com` addresses).
