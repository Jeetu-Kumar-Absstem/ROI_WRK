# Stage 21: Fix PDF Export HTTP 500 Timeout, Upload Stall & Overnight Session Refresh

Date: 2026-12-16
Branch: `roi-php`

## 1. Root Causes Diagnosed
1. **PHP 30-Second Fatal Timeout (`500 Internal Server Error`) + HTTP/2 `curl.exe` Stall**:
   - In `includes/supabase-http.php`, `proc_open('curl.exe', ...)` did not pass `--http1.1` or `Expect:`. On Windows Schannel, HTTP/2 `POST` uploads stalled (~160s) and `export-report.php` exceeded PHP's default 30-second `max_execution_time`, returning an empty HTTP `500`.
2. **Oversized PNG PDF Payload Exceeding Network Upload Cliff (`> ~512 KB`)**:
   - `js/shared/report.js` embedded 3 full-page transparent PNGs (~632 KB PDF / ~843 KB base64 for Liquid, ~529 KB / ~705 KB for CMC2). Live upload tests against `/functions/v1/send-calculation-email` hit a sharp timeout threshold above ~500 KB, leaving the button stuck on `Generating PDF...` after the local PDF downloaded and never inserting into Supabase `logs`.
3. **Expired Overnight Supabase JWT Not Refreshed (`calculations` & `logs` Not Saved on 16 Dec)**:
   - Sessions from 15 Dec stored `refresh_token` in `$_SESSION['roi_auth']`, but `api/export-report.php` and `api/auth.php` (`action=status`) never checked `exp` or refreshed via `/auth/v1/token?grant_type=refresh_token`.

## 2. Changes Implemented
- **`php-rebuild/includes/supabase-http.php`**:
  - Added `--http1.1` and default `Expect:` suppression on `proc_open` `curl` requests, plus explicit `status === 0` stderr error reporting.
  - Added `roi_jwt_expires_at()` and `roi_ensure_fresh_access_token()` to refresh expired/expiring Supabase JWTs automatically via `refresh_token`.
- **`php-rebuild/api/export-report.php` & `php-rebuild/api/auth.php`**:
  - Raised execution limit (`@set_time_limit(90)` / `@set_time_limit(60)`), replaced multi-MB `preg_match` PDF body validation with `strspn()`, added `413` handling for oversized POST bodies, refreshed tokens proactively before saving/emailing, and added a 1x `401` refresh-and-retry on `POST /rest/v1/calculations`.
- **`php-rebuild/js/shared/report.js`**:
  - Added composited letterhead + report JPEG compression fallback (`[0.76, 0.64, 0.52, 0.42]`) keeping 3-page PDFs around `~304–316 KB` (`~406–421 KB` base64) with full letterhead/Shield watermark visibility.
  - Restores the `Download PDF` button (`disabled = false`) immediately after PDF generation & download completes (never showing `Saving & Emailing...` or a green saved/emailed toast), running `export-report.php` silently in the background with a `45s` `AbortController` timeout.
- **`php-rebuild/tests/config-security.test.php`**:
  - Aligned `.htaccess` Group 4 static assertions with the user's `.env`-only `php-rebuild/.htaccess` without overwriting user edits.

## 3. Verification Results
- `php -l` (`PHP_LINT_ERRORS=0`), `node --check` (`JS_CHECK_ERRORS=0`).
- `config-security.test.php`: Passed 6/6 groups.
- `formula-parity.test.php`: Passed 13/13 groups.
- `flow-matching.test.js`: Passed 9/9 checks.
- `verify_wp_integration.php`: `MU_PLUGIN_LOADER_INTEGRATION_OK`.
- Chrome E2E PDF check:
  - `PSA_Vs_Liquid`: `315,955 bytes` (`421,304` base64 chars); `POST /api/export-report.php` completed in `2,885 ms` (previously `46.7s` / `500` timeout).
  - `PSA_Vs_PSA_DEOXO`: `304,443 bytes` (`405,952` base64 chars).
  - Expired JWT with no refresh token returned `401` JSON in `35 ms` before uploading PDF.
- `verify_isolation.mjs` & `verify_auth.mjs`: Passed (`0` leaks, `0` errors).
