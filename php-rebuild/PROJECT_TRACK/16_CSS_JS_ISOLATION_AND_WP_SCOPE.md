# Stage 16: Strict `.roi-calculator` CSS/JS Isolation & WordPress Slug Scoping

Date: 2026-12-15
Branch: `roi-php`

## 1. CSS and JavaScript Files Audited
- **Stylesheets**:
  - `php-rebuild/css/app.css`
  - `php-rebuild/css/auth.css`
  - `php-rebuild/css/calculators.css`
  - `php-rebuild/css/report.css`
- **JavaScript Modules**:
  - `php-rebuild/js/app.js`
  - `php-rebuild/js/auth.js`
  - `php-rebuild/js/shared/charts.js`
  - `php-rebuild/js/shared/formatters.js`
  - `php-rebuild/js/shared/report.js`
  - `php-rebuild/js/calculators/psa-vs-liquid.js`
  - `php-rebuild/js/calculators/psa-vs-cylinders.js`
  - `php-rebuild/js/calculators/psa-vs-any-psa.js`
  - `php-rebuild/js/calculators/psa-vs-psa-deoxo.js`
  - `php-rebuild/js/calculators/maintenance.js`
  - `php-rebuild/js/calculators/_form.js`
- **HTML/PHP Mount & Report Templates**:
  - `php-rebuild/index.php`
  - `php-rebuild/views/calculator-app.php` (extracted embeddable shell)
  - `php-rebuild/includes/report-layout.php`
  - `php-rebuild/includes/page-scope.php`
  - `php-rebuild/wordpress/absstem-roi-php.php`

## 2. Global Selectors & DOM Mutations Found and Handled
- **`css/app.css`**:
  - Removed global `body { margin: 0; }` (moved to an inline `<style>body.roi-php-standalone{margin:0;background:#f9fafb;}</style>` inside standalone `php-rebuild/index.php`, so it is never shipped in WordPress).
  - Scoped `.roi-tab-icon` under `.roi-calculator .roi-tab-icon`.
  - Renamed the root boundary class from `.roi-php-app` to `.roi-calculator` across all 4 stylesheets (`app.css`, `auth.css`, `calculators.css`, `report.css`), with `.roi-calculator.is-standalone { min-height: 100vh; }` reserved for standalone mode.
  - Added defensive baseline normalization inside `.roi-calculator` (`button`, `input`, `select`, `textarea`, `table`, `a`, `:focus-visible`) so global WordPress/Astra/Elementor button, input, and table rules cannot corrupt calculator controls while leaking zero styles outside `.roi-calculator`.
- **`css/calculators.css`**:
  - Removed unused global `.roi-svg-tooltip-float` (`position: fixed; z-index: 9999`) rule; interactive tooltips render strictly inside `.roi-calculator .roi-recharts-host .roi-recharts-tooltip`.
- **`css/report.css`**:
  - Removed global `@media print { body { ... } }` override; print layout rules are scoped under `.roi-calculator`.
- **`js/app.js`**:
  - Bound bootstrap lookup specifically to `document.querySelector('.roi-calculator[data-absstem-php-app]')` and exits cleanly if absent.
  - Removed global `window.dispatchEvent(new Event('resize'))`; chart redraws after auth/tab transitions rely on `ResizeObserver` attached to each `.roi-recharts-host`.
- **`js/shared/report.js`**:
  - Replaced `document.body.classList.add('roi-printing')` / `.remove('roi-printing')` and global `document.querySelectorAll('.roi-print-report.is-active-print')` with `.roi-calculator`-scoped `appRoot?.classList.toggle('roi-is-printing')` and scoped DOM queries.
- **`js/shared/formatters.js`, `js/auth.js`, `js/calculators/*.js`**:
  - Added `resolveApiUrl(root, endpoint)` reading `[data-api-base]` on `.roi-calculator` (default `'api'`), ensuring WordPress pages under `/calculators/` and `/roiCalculator/` resolve backend PHP API URLs accurately without touching WordPress globals.

## 3. Page Restriction to `/calculators/` and `/roiCalculator/`
- Created `php-rebuild/includes/page-scope.php` and `php-rebuild/wordpress/absstem-roi-php.php`:
  - `absstem_roi_php_allowed_page_slugs()` allows strictly `['calculators', 'roiCalculator', 'roicalculator']` (and their `/reset-password` recovery routes).
  - `absstem_roi_php_enqueue_assets()` on `wp_enqueue_scripts` returns immediately if `!absstem_roi_php_is_calculator_page()`, enqueueing zero CSS `<link>` or JS `<script>` tags on any other WordPress page.
  - `[absstem_roi_calculator]` / `[absstem_roi_php_calculator]` renders `views/calculator-app.php` (`$isStandalone = false`, `$includeFooter = false`, explicit plugin `apiBase` & `assetsBase`) only on allowed pages and returns `''` elsewhere.
  - `php-rebuild/includes/report-layout.php` reads `assetsBase` cleanly so report letterhead `<img>` tags work on `/calculators/`, `/roiCalculator/`, and standalone `localhost:8080`.

## 4. Remaining Risks
- `@page { size: A4 portrait; margin: 0; }` inside `css/report.css` is only enqueued on `/calculators/` and `/roiCalculator/`, so unrelated pages never load it; however, when printing directly from those two WordPress pages via `window.print()`, because no global selector suppresses Astra's site `<header>` / `<footer>` outside `.roi-calculator`, browser Print on live WordPress could include theme header/footer unless Astra/Elementor print rules or a WordPress page template hides theme chrome on print.
- `@font-face { font-family: 'Lufga'; ... }` declares the `'Lufga'` face name globally while only applying `font-family: 'Lufga', sans-serif` inside `.roi-calculator`.

## 5. Testing Performed and Results
- `php -l` across every `.php` file and `node --check` across every `.js` file in `php-rebuild/`: passed with 0 errors.
- Static CSS selector AST audit across `app.css`, `auth.css`, `calculators.css`, `report.css`: `0` unscoped selectors outside `.roi-calculator`.
- PHP slug restriction check (`includes/page-scope.php`): `/calculators/`, `/calculators`, `/roiCalculator/`, `/roiCalculator`, `/roicalculator/`, `/calculators/reset-password`, `/roiCalculator/reset-password` allowed; `/`, `/about/`, `/products/`, `/contact/`, `/blog/calculators/`, `/calculators-info/`, `/roiCalculator-test/`, `/wp-admin/` blocked.
- `php php-rebuild/tests/formula-parity.test.php`: `Passed 13 PHP formula parity test groups.`
- Chromium WordPress (Astra + Elementor + external form + Cookie Consent widget + mobile `390×844` + desktop `1440×900`) simulation via `verify_isolation.mjs` on `/calculators/`, `/roiCalculator/`, `/about/`: `0` computed style changes across all 16 external theme/form/consent probes before vs after load & interaction, Lufga & calculator styling intact inside `.roi-calculator`, zero console/page errors, zero mobile horizontal overflow.
- `verify_reports_pdf.mjs` (`printBackground: false`): all 6 reports (`liquid`, `cylinders`, `any-psa`, `deoxo`, `shield-cmc1`, `shield-cmc2`) passed strictly at **3 A4 pages**.
- `verify_auth.mjs`: Login, Create Account, Password Recovery UI & validations passed with `0` errors.

## 6. Issues Requiring Live WordPress Staging/Production Testing
- Actual Astra/Astra Child + Elementor shortcode rendering inside `/calculators/` and `/roiCalculator/` with WordPress `is_page()` and active theme/plugin stylesheets (Complianz/CookieYes/WP Rocket/LiteSpeed Cache).
- Browser `window.print()` / Download PDF on live `/calculators/` and `/roiCalculator/` to confirm whether Astra header/footer/consent floating button needs Elementor/WordPress print-hide handling on the live calculator pages.
- Verification that WordPress permalink normalization (`roiCalculator` vs `roicalculator`) and `/reset-password` rewrite rules flush cleanly after activation.
