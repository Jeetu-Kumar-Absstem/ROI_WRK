# Stage 20: Configuration & `.htaccess` Hardening (App-Root `.env`)

Date: 2026-12-15
Branch: `roi-php`

## 1. Architectural Decision Preserved
- Local `.env` path: `php-rebuild/.env` (untracked, ignored by `php-rebuild/.gitignore` and root `.gitignore`).
- Production `.env` path: `public_html/wp-content/absstem-roi-php/.env`.
- Resolution path inside `php-rebuild/includes/config.php` remains `dirname(__DIR__) . DIRECTORY_SEPARATOR . '.env'` (with an internal test-only `$envFileOverride` parameter). No `.private` or external path indirection was introduced.

---

## 2. Changes Implemented

### A. `php-rebuild/includes/config.php`
- Added per-request static caching (`$cache` for `.env` parsing and `$configCache` for normalized config arrays), with `$forceReload` clearing only unchanged values originally populated by the loader.
- Added `absstem_php_parse_env_value()` to strip UTF-8 BOMs, `export ` prefixes, surrounding quotes (`'...'` and `"..."` with `\n`/`\r`/`\"`/`\\` unescaping), and trailing unquoted inline `#` comments cleanly.
- Added `absstem_php_read_env()` checking `getenv()`, `$_ENV`, `$_SERVER`, and parsed `.env` values consistently, preserving pre-existing server/OS environment precedence even if `putenv()` is disabled.
- Added `absstem_php_config_is_ready()` and `'is_configured' => ($supabaseUrl !== '' && $supabaseAnonKey !== '')` so `api/auth.php` and `api/export-report.php` fail safely with generic HTTP `503` JSON when required Supabase credentials are missing in production, without disclosing filesystem paths or secrets.

### B. `php-rebuild/.htaccess`
- Uses `<IfModule mod_autoindex.c> IndexIgnore * </IfModule>` to prevent directory listings without triggering HTTP 500 when `Options` overrides are restricted.
- Blocks all dotfiles (`<FilesMatch "^\.">`) including `.env` and `.env.*`, plus `*.md`, `*.log`, `*.sql`, `*.bak`, and `*.sh` using Apache 2.4 (`Require all denied`) with Apache 2.2 / LiteSpeed (`Order allow,deny / Deny from all`) fallback.
- Blocks direct HTTP access to internal directories (`includes/`, `views/`, `data/`, `wordpress/`, `tests/`, `PROJECT_TRACK/`) via `mod_rewrite` `[F,L]` and `mod_alias` `RedirectMatch 403` fallback.
- Leaves `api/`, `css/`, `js/`, `assets/`, `index.php`, and root WordPress permalinks/routing untouched.

### C. `php-rebuild/tests/config-security.test.php`
- Added isolated 6-group verification suite covering:
  1. Default `.env` resolution path contract.
  2. BOM, `export`, quoted values, inline comments, per-request caching, `$forceReload`, and `getenv()`/`$_ENV`/`$_SERVER` population.
  3. Pre-existing `$_SERVER`/`$_ENV` precedence and missing `.env` readiness detection (`is_configured === false`).
  4. `.htaccess` static regex checks confirming deny coverage for `.env*`, dotfiles, and internal directories while allowing `api/`, `css/`, `js/`, `assets/`, and `index.php`.
  5. Secret-leak scan confirming rendered standalone HTML and non-vendor client JS never contain `.env` Supabase URLs, anon keys, or `service_role`.
  6. Live HTTP `503` test of `api/auth.php` with empty Supabase credentials under `ABSSTEM_APP_ENV=production`, confirming generic JSON error output with zero filesystem paths or secrets exposed.

### D. `php-rebuild/PROJECT_TRACK/19_MU_PLUGIN_LOADER_DEPLOYMENT_GUIDE.md`
- Documented `public_html/wp-content/absstem-roi-php/.env` and `.htaccess` upload instructions, requiring live HTTP `403`/`404` checks on `.env` and `includes/config.php` **before** writing real Supabase production credentials.

---

## 3. Verification Results (Local)
- `php -l` across all `.php` files in `php-rebuild/`: `0` syntax errors (`PHP_LINT_ERRORS=0`).
- `node --check` across all non-vendor `.js` files in `php-rebuild/js/`: `0` syntax errors (`JS_CHECK_ERRORS=0`).
- `php php-rebuild/tests/config-security.test.php`: **Passed 6 config & .htaccess security test groups** (`EXIT_SECURITY=0`).
- `php php-rebuild/tests/formula-parity.test.php`: **Passed 13 PHP formula parity test groups** (`EXIT_FORMULA=0`).
- `node php-rebuild/tests/flow-matching.test.js`: **Passed 9 flow-matching fixture checks** (`EXIT_FLOW=0`).
- `verify_wp_integration.php`: **MU_PLUGIN_LOADER_INTEGRATION_OK** (`EXIT_WP=0`).
- Live PHP dev server (`php -S localhost:8080 -t php-rebuild`):
  - `GET /css/app.css` → HTTP `200`
  - `GET /js/app.js` → HTTP `200`
  - `POST /api/calculate-liquid.php` → HTTP `200` (`"ok": true`)
  - `verify_isolation.mjs` → **PASSED** (0 CSS AST leaks, WordPress/Astra/Elementor desktop+mobile isolation 0 errors)
  - `verify_auth.mjs` → **PASSED** (0 errors)

---

## 4. Remaining Security Limitations & Mandatory Hostinger Verification
- Because `.htaccess` is only enforced by Apache/LiteSpeed when `AllowOverride` permits `AuthConfig`/`Limit`/`FileInfo`, and cannot be executed by PHP's built-in dev server (`php -S`), live HTTP blocking is **not** verified until tested on Hostinger.
- Before uploading real Supabase secrets into `public_html/wp-content/absstem-roi-php/.env`:
  1. Upload `.htaccess` (plus an empty/placeholder `.env`) and request `https://<domain>/wp-content/absstem-roi-php/.env` → must return **403 or 404**.
  2. Request `https://<domain>/wp-content/absstem-roi-php/includes/config.php` → must return **403 or 404**.
  3. Populate `.env`, then confirm `POST https://<domain>/wp-content/absstem-roi-php/api/calculate-liquid.php` returns HTTP `200` JSON, and test Login + PDF export on `/roiCalculator/`.
