# Stage 19: MU-Plugin Loader Deployment Readiness & Server Guide

Date: 2026-12-15
Branch: `roi-php`

## 1. Compatibility Changes Made for MU-Plugin Loader Deployment
- **`php-rebuild/wordpress/absstem-roi-php.php`**:
  - Replaced Astra Child references with WordPress MU-plugin loader header comments (`wp-content/mu-plugins/` -> `wp-content/absstem-roi-php/wordpress/absstem-roi-php.php`).
  - Added `ABSSTEM_ROI_PHP_LOADED` early-return guard + `defined()` guards (`ABSSTEM_ROI_PHP_ROOT_DIR`, `ABSSTEM_ROI_PHP_VERSION`) + `function_exists()` guards around every helper and WordPress hook registration so repeated `include`/`require` calls cause zero warnings, notices, fatal errors, or duplicate hooks.
  - Added `did_action('parse_query') > 0 || did_action('wp') > 0` check before calling `is_page()` inside `absstem_roi_php_is_calculator_page()`, preventing WordPress `_doing_it_wrong` notices if checked during early MU-plugin/init execution.
  - Moved `absstem_roi_php_maybe_start_session` from `init` to `template_redirect` (priority `1`), where `is_page('roiCalculator')` is already resolved AND HTTP headers have not yet been sent.
  - Added defensive `function_exists()` checks (`wp_unslash`, `wp_parse_url`, `add_action`, `add_filter`, `add_shortcode`) and relaxed parameter type coercion in `absstem_roi_php_module_script_tag` so third-party filter quirks cannot trigger `TypeError`.
- **`php-rebuild/includes/page-scope.php`**:
  - Wrapped `absstem_roi_php_allowed_page_slugs()` and `absstem_roi_php_is_allowed_request_path()` in `if (!function_exists(...))` guards.
- **`php-rebuild/js/auth.js`**:
  - Matched both `/roiCalculator/reset-password` and `/roiCalculator/reset-password/` (`/\/reset-password\/?$/i`) for WordPress trailing-slash permalinks.
  - Normalized `exitRecovery()` to strip `/reset-password` back to `/roiCalculator/` when returning to Sign In or redirecting after a password reset.

---

## 2. Expected Server Directory Structure
```text
public_html/
└── wp-content/
    ├── mu-plugins/
    │   └── absstem-roi-php-loader.php   (created manually on server)
    └── absstem-roi-php/
        ├── .htaccess                    (blocks HTTP access to .env*, dotfiles, includes/, views/, data/, wordpress/, tests/, PROJECT_TRACK/)
        ├── .env                         (created manually on server AFTER verifying .htaccess returns 403/404; never commit/publish)
        ├── wordpress/
        │   └── absstem-roi-php.php      (integration entry file loaded by MU-plugin)
        ├── includes/
        │   ├── any-psa-calculation.php
        │   ├── cmc-calculation.php
        │   ├── config.php
        │   ├── cylinder-calculation.php
        │   ├── deoxo-calculation.php
        │   ├── form-fields.php
        │   ├── liquid-calculation.php
        │   ├── page-scope.php
        │   ├── report-layout.php
        │   └── supabase-http.php
        ├── api/
        │   ├── auth.php
        │   ├── export-report.php
        │   ├── calculate-any-psa.php
        │   ├── calculate-cmc1.php
        │   ├── calculate-cmc2.php
        │   ├── calculate-cylinders.php
        │   ├── calculate-deoxo.php
        │   └── calculate-liquid.php
        ├── views/
        │   ├── calculator-app.php
        │   ├── auth/
        │   └── calculators/
        ├── data/
        ├── css/
        ├── js/
        └── assets/
```
*(Do **not** upload `tests/`, `PROJECT_TRACK/`, or `.env.example` / `.gitignore` if keeping deployment minimal, and never expose `.env` via Apache/Nginx.)*

---

## 3. Manual MU-Plugin Loader Snippet (`wp-content/mu-plugins/`)
Create `public_html/wp-content/mu-plugins/absstem-roi-php-loader.php` manually on the server:
```php
<?php
/**
 * Plugin Name: ABSSTEM ROI PHP Loader (MU)
 * Description: Loads the isolated PHP ROI Calculator from wp-content/absstem-roi-php/.
 */

if (!defined('ABSPATH')) {
    exit;
}

$absstemRoiPhpEntry = WP_CONTENT_DIR . '/absstem-roi-php/wordpress/absstem-roi-php.php';
if (is_readable($absstemRoiPhpEntry)) {
    require_once $absstemRoiPhpEntry;
}
```

## 4. Shortcode
Insert this shortcode on the WordPress `/roiCalculator/` page inside an Elementor **Shortcode** widget:
```text
[absstem_roi_php_calculator]
```
Do **not** use `[absstem_roi_calculator]` (reserved for the untouched React `/calculators/` page).

---

## 5. Supabase & Environment Configuration
Create `public_html/wp-content/absstem-roi-php/.env` (or define via server environment variables):
```ini
ABSSTEM_APP_ENV=production
ABSSTEM_ASSET_BASE_URL=
ABSSTEM_SUPABASE_URL=<your-supabase-project-url>
ABSSTEM_SUPABASE_ANON_KEY=<your-supabase-anon-key>
```
- **Never** include a Supabase `service_role` key anywhere in `.env` or browser JS.
- In Supabase Dashboard → **Authentication → URL Configuration → Redirect URLs**, add:
  - `https://<domain>/roiCalculator/**`
  - `https://<domain>/roiCalculator/reset-password`

---

## 6. PHP Requirements, `.htaccess` Protection & Permissions
- **PHP version**: PHP `8.1+` (uses `str_starts_with`, `str_contains`, typed functions, `json_encode(..., JSON_THROW_ON_ERROR)`).
- **HTTPS transport**: PHP `curl` extension (recommended) or `openssl` PHP extension (or system `curl` executable enabled cleanly for `proc_open`).
- **PHP sessions**: Writable session save path with cookies enabled (`HttpOnly`, `SameSite=Lax`, `Path=/`).
- **Included root `.htaccess`**: `php-rebuild/.htaccess` (uploaded to `public_html/wp-content/absstem-roi-php/.htaccess`) blocks direct HTTP access to `.env`, `.env.*`, dotfiles, docs/logs, and internal directories (`includes/`, `views/`, `data/`, `wordpress/`, `tests/`, `PROJECT_TRACK/`) while allowing `api/`, `css/`, `js/`, and `assets/` without modifying the WordPress root `.htaccess`.
- **Recommended file permissions**:
  - Directories: `0755`
  - PHP/CSS/JS/asset/`.htaccess` files: `0644`
  - `.env`: `0640` (or `0600` if readable by PHP worker).

---

## 7. Upload & Hostinger Verification Sequence (Verify `.htaccess` BEFORE Uploading Secrets)
1. Upload the runtime contents of `php-rebuild/` **including `.htaccess`** (`wordpress/`, `includes/`, `api/`, `views/`, `data/`, `css/`, `js/`, `assets/`, `.htaccess`) into `public_html/wp-content/absstem-roi-php/`. **Do not upload production `.env` secrets yet.**
2. Create an empty/placeholder `public_html/wp-content/absstem-roi-php/.env` (or test dotfiles + internal files first) and **verify `.htaccess` enforcement on the actual Hostinger server before placing production secrets inside `.env`**:
   - Request `https://<domain>/wp-content/absstem-roi-php/.env` directly → confirm **HTTP `403` or `404`** (must NOT return HTTP `200` or file contents).
   - Request `https://<domain>/wp-content/absstem-roi-php/includes/config.php` directly → confirm **HTTP `403` or `404`** (must NOT return HTTP `200`).
3. Only after confirming both `.env` and `includes/config.php` return `403`/`404` on Hostinger, populate `public_html/wp-content/absstem-roi-php/.env` with production values (`ABSSTEM_APP_ENV=production`, `ABSSTEM_SUPABASE_URL`, `ABSSTEM_SUPABASE_ANON_KEY`).
4. Upload the MU-plugin loader to `public_html/wp-content/mu-plugins/absstem-roi-php-loader.php`.
5. Ensure the WordPress page with slug `roiCalculator` exists and contains `[absstem_roi_php_calculator]`.
6. In WordPress Admin, open **Settings → Permalinks** and click **Save Changes** to register the `/roiCalculator/reset-password` rewrite rule.

---

## 8. Post-Deployment Verification Checklist (Live Hostinger Server)
- [ ] **`.htaccess` `.env` block (CRITICAL — verify before adding secrets)**: Direct browser/`curl` request to `https://<domain>/wp-content/absstem-roi-php/.env` returns **403 or 404**.
- [ ] **`.htaccess` internal PHP block**: Direct browser/`curl` request to `https://<domain>/wp-content/absstem-roi-php/includes/config.php` returns **403 or 404**.
- [ ] **API endpoint functional**: `POST https://<domain>/wp-content/absstem-roi-php/api/calculate-liquid.php` with valid JSON payload returns **HTTP 200** JSON (`"ok": true`).
- [ ] **Unrelated pages & React page**: Visit `/` and `/calculators/` → View Source confirms zero `/wp-content/absstem-roi-php/` `<link>`/`<script>` tags, and `/calculators/` still loads the existing React calculator normally.
- [ ] **`/roiCalculator/` assets**: Loads `/wp-content/absstem-roi-php/css/{app,auth,calculators,report}.css` and `/wp-content/absstem-roi-php/js/app.js` (`type="module"`) with HTTP 200.
- [ ] **Astra / Elementor / Consent isolation**: Site header, navigation, sidebar, cookie consent widget, and footer match the rest of the site with zero style shifts.
- [ ] **Login & Auth lifecycle**: Sign In, Create Account, Sign Out, Forgot Password email → `/roiCalculator/?mode=recovery` or `/roiCalculator/reset-password` → Update Password → redirect cleanly back to `/roiCalculator/`.
- [ ] **Calculators**: Verify PSA vs Liquid, PSA vs Cylinders, PSA vs Any PSA, PSA vs PSA + Deoxo, Maintenance CMC 1, and Maintenance CMC 2 update inputs, hover charts, and show no console errors.
- [ ] **PDF export + Supabase + Email**: Click Download PDF while signed in with a non-`@absstem.com` email → confirms 3-page A4 `.pdf` download (`letterhead.jpg.jpeg` & `absstem_shield_letterhead.jpg`), row inserted in Supabase `calculations`, row inserted in `logs`, and Brevo email arrives with PDF attached.
- [ ] **Unauthenticated security check**: Signed-out `POST /wp-content/absstem-roi-php/api/export-report.php` returns HTTP `401`.

---

## 9. Rollback Procedure
1. Delete or rename `public_html/wp-content/mu-plugins/absstem-roi-php-loader.php`.
2. Optionally remove `public_html/wp-content/absstem-roi-php/`.
3. Remove `[absstem_roi_php_calculator]` (or unpublish `/roiCalculator/`), and click **Save Changes** under **Settings → Permalinks**.
Zero database tables, Astra/Astra Child files, `/calculators/`, or existing React plugin files are affected.
