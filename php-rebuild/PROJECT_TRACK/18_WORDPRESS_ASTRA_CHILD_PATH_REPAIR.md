# Stage 18: WordPress Integration Path Repair & Astra Child Loading (`wp-content/absstem-roi-php/`)

Date: 2026-12-15
Branch: `roi-php`

## Summary of Fixes
Repaired WordPress integration paths so the PHP rebuild can be uploaded directly to `public_html/wp-content/absstem-roi-php/` and loaded from Astra Child theme's `functions.php` without WordPress plugin activation or shortcode conflicts with the existing React `/calculators/` implementation.

## Changes Made
- **`php-rebuild/wordpress/absstem-roi-php.php`**:
  - Replaced plugin header comments with Astra Child theme integration documentation.
  - Replaced `plugins_url('', __FILE__)` in `absstem_roi_php_root_url()` with `content_url($folder . '/')` path extraction (`wp_parse_url(..., PHP_URL_PATH)`), resolving cleanly to `/wp-content/absstem-roi-php/` without hardcoding any domain (and confirming `WP_CONTENT_DIR` relative subpath when running inside `wp-content/`).
  - Removed `add_shortcode('absstem_roi_calculator', ...)` so only `[absstem_roi_php_calculator]` is registered, avoiding conflicts with the live React `[absstem_roi_calculator]` shortcode.
  - Set both local `$roiEmbedOptions` and `$GLOBALS['roiEmbedOptions']` inside `absstem_roi_php_render_shortcode()` so `views/calculator-app.php` (`data-api-base`) and `includes/report-layout.php` (`assetsBase`) always receive `/wp-content/absstem-roi-php/api` and `/wp-content/absstem-roi-php/assets`.
  - Added `absstem_roi_php_query_vars`, `absstem_roi_php_resolve_recovery_request`, and `absstem_roi_php_preserve_recovery_url` filters to handle `/roiCalculator/reset-password` cleanly without canonical redirects stripping URL fragments.
- **`php-rebuild/includes/page-scope.php`**:
  - Narrowed `absstem_roi_php_allowed_page_slugs()` strictly to `['roiCalculator', 'roicalculator']` (and `/roiCalculator/reset-password`), excluding `/calculators/` so the live React page never loads PHP assets.
- **`php-rebuild/views/calculator-app.php`**:
  - Added fallback to `$GLOBALS['roiEmbedOptions']` if invoked via helper wrapper without local `$roiEmbedOptions` scope.

## Astra Child Integration Snippet (`functions.php`)
```php
$absstem_roi_php = WP_CONTENT_DIR . '/absstem-roi-php/wordpress/absstem-roi-php.php';
if (is_readable($absstem_roi_php)) {
    require_once $absstem_roi_php;
}
```

## Verification
- `php -l` passed on all PHP files in `php-rebuild/`.
- Mock-WordPress integration test (`verify_wp_integration.php`, without `plugins_url()` defined): `WP_INTEGRATION_PATHS_OK`:
  - `absstem_roi_php_root_url()` returned `/wp-content/absstem-roi-php/`.
  - Verified all CSS (`app.css`, `auth.css`, `calculators.css`, `report.css`), JS (`js/app.js`), `api/`, `assets/`, `views/`, and `includes/` exist under `ABSSTEM_ROI_PHP_ROOT_DIR`.
  - Verified `[absstem_roi_calculator]` is NOT registered and `[absstem_roi_php_calculator]` IS registered.
  - Verified `/`, `/about/`, and `/calculators/` load zero CSS/JS assets and return empty shortcode output.
  - Verified `/roiCalculator/` and `/roiCalculator/reset-password` enqueue exact `/wp-content/absstem-roi-php/*` URLs and render `data-api-base="/wp-content/absstem-roi-php/api"` and `/wp-content/absstem-roi-php/assets/*` letterheads.
- Existing suites passed: `formula-parity.test.php` (13 groups), `flow-matching.test.js` (9 checks), `verify_isolation.mjs` (0 CSS leaks / 0 console errors), and `verify_auth.mjs`.
