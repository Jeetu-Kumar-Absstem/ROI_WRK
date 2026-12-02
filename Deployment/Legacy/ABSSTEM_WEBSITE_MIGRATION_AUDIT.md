# ABSSTEM WordPress Website Migration Audit

**Scope:** Read-only audit of the supplied ABSSTEM WordPress filesystem for migration of the ROI Calculator from Vercel to `public_html/calculators/`.

**Audit date:** 2026-11-17

**Important:** No existing website file, configuration, database, plugin, or deployment was modified. This report is the only new file created by this audit. Secrets found in local configuration were intentionally not reproduced.

## 1. Executive summary

The supplied filesystem is a complete-looking WordPress document root containing WordPress core, Astra, an Astra child theme, plugins, uploads, and root `.htaccess` files. The child theme is explicitly authored as an Astra child theme (`wp-content/themes/astra-child/style.css:1-7`), and its PHP contains the custom `[iframe]` shortcode and a global ROI sticky link.

There is currently no physical `calculators/` directory or calculator build in this checkout. The current root rewrite rules therefore route `/calculators/` to WordPress when the live database contains a matching page. The exact Elementor content, page ID, shortcode attributes, iframe URL, page template, page-specific CSS, and page-specific JavaScript cannot be verified from this filesystem alone. The repository contains generated Elementor CSS and WordPress import exports, but not a reliable live database export or a definitive page record for `calculators`.

The safe deployment shape is:

```text
public_html/
  .htaccess                 # existing WordPress rules plus a manual calculators exclusion
  wp-admin/
  wp-content/
  wp-includes/
  index.php
  calculators/
    index.html
    assets/
    .htaccess                # SPA fallback to index.html
```

Two routing protections are required for BrowserRouter-style nested routes:

1. A root-level exclusion for every request beginning with `/calculators/`, placed before the WordPress catch-all rule.
2. A calculator-directory `.htaccess` that serves real files/directories and falls back other paths to `index.html`.

Creating the physical directory will make the deployed application take precedence for that URL while leaving the old WordPress page in the database. The old page should be retained as a rollback option and should not be deleted during the initial migration.

## 2. Evidence and limitations

### Verified from source

- WordPress core directories and entry points are present: `wp-admin/`, `wp-content/`, `wp-includes/`, `index.php`, `wp-load.php`, and related core files.
- Root `.htaccess` contains the standard WordPress non-file/non-directory fallback to `/index.php` (`.htaccess:11-19`).
- `wp-content/themes/astra-child/style.css` declares `Template: astra` (`style.css:1-7`).
- `wp-content/themes/astra-child/functions.php` defines `[iframe]` (`functions.php:46-59`) and emits the sticky ROI link globally through `wp_footer` (`functions.php:3602-3609`).
- The sticky link target is `/calculators/` (`functions.php:3605`).
- The child stylesheet defines `.sticky-roi-btn` (`style.css:1468-1508`).
- No physical calculator directory, Vercel URL, or calculator-specific HTML/JS/CSS build is present in the relevant site source.
- Plugins present in `wp-content/plugins/` include Elementor, Elementor Pro, Forminator, Yoast SEO, All-in-One WP Security and Firewall, LiteSpeed-related root markers, WP Mail SMTP, Simple History, Classic Editor, and All-in-One WP Migration.
- The current root `.htaccess` has empty LiteSpeed cache marker sections and a LiteSpeed `noabort` environment rule (`.htaccess:3-5`, `23-30`).

### Not verifiable from this checkout

- Which theme is active at runtime. The child theme is structurally valid and the supplied project documentation says it is used, but the active theme setting is stored in the database.
- Whether the `calculators` page exists, its page ID, status, canonical URL, template, parent, or menu placement.
- Whether the page is built with Elementor, the custom `[iframe]` shortcode, a raw HTML widget, or another mechanism.
- Whether the live iframe points to `https://returnoninvestmentmoduleforabsstem.vercel.app`. That exact URL is not present in the searched site source.
- Whether the listed plugins are active rather than merely installed.
- Current Hostinger hPanel configuration, PHP version/extensions, document root, cache state, CDN, redirect rules, headers, ownership, permissions, or symlink policy.
- Live response headers, live redirect behavior, current browser behavior, and the production WordPress database.

## 3. Existing website architecture

### Directory map

```text
.
├── .htaccess
├── .htaccess.bk
├── index.php
├── wp-admin/
├── wp-content/
│   ├── aiowps_backups/
│   ├── plugins/
│   │   ├── all-in-one-wp-migration/
│   │   ├── all-in-one-wp-security-and-firewall/
│   │   ├── classic-editor/
│   │   ├── elementor/
│   │   ├── elementor-pro/
│   │   ├── forminator/
│   │   ├── simple-history/
│   │   ├── wp-mail-smtp/
│   │   └── wordpress-seo/
│   ├── themes/
│   │   ├── astra/
│   │   └── astra-child/
│   │       ├── functions.php
│   │       ├── style.css
│   │       ├── custom_script.js
│   │       ├── ajax-filter.js
│   │       └── templates/custom post type files
│   ├── uploads/
│   │   ├── elementor/css/
│   │   ├── forminator/
│   │   ├── wpallimport/
│   │   └── media and generated assets
│   └── wpvivid*/
├── wp-includes/
└── WordPress PHP entry points
```

### Theme and custom code

The parent theme is Astra, version metadata `4.14.0` (`wp-content/themes/astra/style.css:1-17`). The child theme declares Astra as its parent (`wp-content/themes/astra-child/style.css:1-7`). The child `functions.php` contains a substantial amount of site-specific code: enqueues, SVG handling, shortcodes, custom post types, AJAX hooks, schema output, SEO filters, footer scripts, forms, and redirects. This is the main WordPress-side dependency surface.

The child stylesheet contains global site styling, iframe-related selectors, custom fonts, cookie-consent positioning, and sticky ROI button styling. `custom_script.js` contains browser behavior that expects WordPress/Astra DOM elements such as `#ast-desktop-header`, `#ast-mobile-header`, and the WordPress page structure. These files are not loaded on a static calculator page unless the React app explicitly loads equivalents.

The normal WordPress page rendering path would load the WordPress header/footer, Astra markup, enqueued theme/plugin assets, cookie-consent integration, analytics/tracking snippets, Forminator markup where applicable, and custom `wp_head`/`wp_footer` output. A static directory bypasses that path.

## 4. Calculator implementation investigation

### Search results

The relevant source references are:

| Reference | Finding |
|---|---|
| `wp-content/themes/astra-child/functions.php:46-59` | Generic `[iframe]` shortcode. It accepts `src`, `width`, and `height`; defaults are a Brevo/Sendinblue form URL, `600`, and `320`. It emits only an iframe element and adds no sandbox, `allow`, responsive wrapper, title, or calculator-specific behavior. |
| `wp-content/themes/astra-child/functions.php:3602-3609` | Global `wp_footer` callback emits a sticky link to `/calculators/` with label `ROI Calculator`. |
| `wp-content/themes/astra-child/style.css:1468-1508` | Global styling for the sticky button. |
| Relevant implementation-source search | No exact `returnoninvestmentmoduleforabsstem.vercel.app` match was found in PHP, HTML, JavaScript, CSS, JSON, XML, or configuration. No physical `calculators/` directory was found. The exact URL does appear in repository documentation. |
| `README.md:98-106` and `CALCULATOR_MIGRATION_ANALYSIS.md:6-23` | Existing repository documentation describes the current implementation as a WordPress page embedding a Vercel React app, but this remains documentation/evidence rather than a live database verification. |

### Shortcode assessment

The `[iframe]` shortcode is generic, not specifically designed for the ROI calculator. It does not add `sandbox`, `allow`, `loading`, `referrerpolicy`, responsive sizing, or JavaScript. It is impossible to determine from PHP whether it is used on the calculator page because shortcode usage is stored in page content/database data. The default source in PHP is not the Vercel calculator URL.

### Sticky button assessment

The sticky ROI button is generated site-wide whenever the normal WordPress footer runs. It points to the relative path `/calculators/`, so it will continue to point to the desired public URL after the static application is deployed. On the static calculator page itself, WordPress footer execution will be bypassed, so the button will not be emitted there. The accompanying Forminator modal and CRM widget in the same footer callback will also not run on the static page.

### Dependencies found near the global footer

The child theme footer code includes a Forminator form shortcode (`functions.php:3609-3615`), FAQ-related JavaScript beginning at `functions.php:3617`, and an external CRM widget loaded from CloudFront (`functions.php:3661-3684`). These are WordPress-page dependencies and will not automatically load in the static application. They must only be recreated in React if the calculator product requirement explicitly needs them.

## 5. Database, WordPress, and Elementor findings

The source tree does not include the live WordPress database. Elementor-generated CSS files under `wp-content/uploads/elementor/css/` demonstrate that Elementor has generated page assets, but filenames such as `post-986.css` do not prove which page is `calculators` without matching database rows or live inspection. WP All Import CSV/XML exports contain ordinary post content and ROI-related editorial text, but they are not a complete authoritative export of `wp_posts`, `wp_postmeta`, `wp_options`, menus, Elementor JSON, or current page state.

The following must be verified in WordPress Admin or a sanitized database export:

- Page ID, slug, status, parent, permalink, and whether a page named/slugged `calculators` exists.
- Elementor edit mode content and widgets, including any HTML widget or `[iframe]` shortcode attributes.
- Elementor document metadata, page template, content-width/full-width settings, and page-specific CSS.
- Page-specific scripts, tracking settings, SEO canonical/noindex settings, and menu references.
- Active theme and active plugin list.
- Whether the old page is indexed in Yoast sitemap/canonical metadata.
- Whether `/calculators/reset-password` is currently a WordPress route or only an intended React route.

## 6. Root `.htaccess` and Apache routing analysis

### Current root rules

The current root `.htaccess` contains:

```apache
# BEGIN LSCACHE
# END LSCACHE
# BEGIN NON_LSCACHE
# END NON_LSCACHE
# BEGIN WordPress
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteRule .* - [E=HTTP_AUTHORIZATION:%{HTTP:Authorization}]
RewriteBase /
RewriteRule ^index\.php$ - [L]
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule . /index.php [L]
</IfModule>
# END WordPress
# BEGIN LiteSpeed
<IfModule Litespeed>
SetEnv noabort 1
</IfModule>
# END LiteSpeed
```

The backup `.htaccess.bk` contains the same standard WordPress fallback plus `mod_expires` rules for common asset types (`.htaccess.bk:2-13`). It is not the current active root file and must not be treated as live configuration.

Other `.htaccess` files exist inside upload, backup, staging, and plugin-storage directories. They protect those areas; none is a calculator application rule. The All-in-One WP Security backup directory contains historical copies, not active root rules.

### Why the nested rule alone is insufficient

With only the existing root rules, `/calculators/` is excluded from the WordPress rewrite if it is a real directory because `REQUEST_FILENAME` is a directory. However, `/calculators/reset-password` is not normally a real file or directory. The root rule then satisfies `!-f` and `!-d` and sends the request to `/index.php` before the request reaches the calculator directory's `.htaccess`. The nested fallback therefore cannot repair routing by itself.

### MultiViews

Apache `mod_negotiation` MultiViews can map extensionless URLs to similarly named files before or alongside rewrite processing. The calculator `.htaccess` should disable it with `Options -MultiViews` if the hosting environment permits that directive. If Hostinger/LiteSpeed rejects it, omit that line after confirming the server's supported overrides; do not weaken unrelated rules.

### LiteSpeed

The root contains LiteSpeed markers and `SetEnv noabort 1`, so the host may be LiteSpeed or may have LiteSpeed-compatible configuration. The exact server cannot be proven from source. After deployment, purge any Hostinger/LiteSpeed cache and test headers and route behavior with cache bypassed and uncached requests.

## 7. Proposed routing changes (do not apply from this report)

### Proposed root addition

Add this manual block **before** `# BEGIN WordPress`, outside the WordPress-managed markers, so WordPress regeneration does not overwrite it:

```apache
# BEGIN ABSSTEM CALCULATOR STATIC APP
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteRule ^calculators(?:/|$) - [L]
</IfModule>
# END ABSSTEM CALCULATOR STATIC APP
```

The existing WordPress block, including the `HTTP_AUTHORIZATION` environment rule, `RewriteBase`, `index.php` bypass, and non-file/non-directory fallback, remains unchanged. The exclusion must be before the WordPress catch-all at `.htaccess:16-18`. The `[L]` flag ends the root per-directory rewrite pass while allowing directory traversal to apply `calculators/.htaccess`; do not use `[END]` for this exclusion if the nested application `.htaccess` is required.

If the host's Apache/LiteSpeed version supports `DirectoryCheckHandler` or other provider-specific behavior, verify it with Hostinger before adding anything. No provider-specific rule is justified by the local source alone.

### Proposed `public_html/calculators/.htaccess`

```apache
Options -MultiViews
DirectoryIndex index.html

<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteBase /calculators/

    # Serve deployed assets and real files/directories as-is.
    RewriteCond %{REQUEST_FILENAME} -f [OR]
    RewriteCond %{REQUEST_FILENAME} -d
    RewriteRule ^ - [L]

    # Client-side routes such as /calculators/reset-password.
    RewriteRule ^ index.html [L]
</IfModule>
```

This preserves asset requests and sends only non-file/non-directory paths to the React entry point. It does not change WordPress routing outside `/calculators/`. The ROI application workspace must confirm whether it uses BrowserRouter, a basename, and Vite's `base: '/calculators/'`; the server rule cannot correct incorrectly rooted asset URLs or a router configured for `/`.

### Rules that must not be changed

- Keep the existing WordPress fallback and `HTTP_AUTHORIZATION` handling unchanged.
- Keep the existing LiteSpeed block unchanged unless Hostinger support specifically requires an adjustment.
- Preserve existing security and upload-directory `.htaccess` files.
- Do not delete or rename the WordPress `calculators` page during the first deployment.

## 8. WordPress routing and conflict behavior

Before deployment, `/calculators/` is expected to be a database-backed WordPress route if the live database contains that slug. WordPress resolves it after Apache rewrites to `index.php`; Elementor and the active theme can then render database-stored page content.

After an actual `public_html/calculators/` directory with `index.html` exists, the directory is a physical filesystem object and is excluded from the WordPress fallback. The old WordPress page row remains in the database, but normal public requests to that URL are served by the static application. Menus and links pointing to `/calculators/` remain syntactically valid. The old page can remain as a rollback asset, but it may not be reachable at its original public slug while the physical directory is present.

The physical directory does not delete or alter the page row, Elementor JSON, Yoast metadata, menus, or revisions. It can still create operational confusion in Admin and may leave stale cache or SEO metadata. Verify the sitemap and canonical output after deployment. Do not remove the page until rollback and acceptance testing are complete.

## 9. Theme, plugin, and page dependencies

The static calculator will not automatically receive:

- Astra header, navigation, footer, typography, and theme markup.
- Child-theme `wp_head` and `wp_footer` output, including schema snippets and global scripts.
- The site-wide sticky button, Forminator modal, FAQ footer script, and CRM widget.
- Elementor layout, Elementor-generated page CSS, Elementor Pro widgets, and page-level custom CSS.
- Yoast-generated title/meta/canonical/robots output for the WordPress page.
- WordPress cookie-consent integration, analytics injection, or plugin-provided scripts that are emitted through WordPress.
- WordPress authentication/session behavior and PHP endpoints, unless the React app calls external services directly.

This is normally desirable for a self-contained calculator, but the ROI workspace must decide whether the application needs a shared branded shell, analytics, cookie consent, lead capture, or authenticated reset-password behavior. If it needs any of them, they must be implemented in the React app or via a carefully designed integration; the WordPress theme will not supply them on a static page.

## 10. Hostinger environment findings

### Confirmed or strongly evidenced

- The intended document-root shape is compatible with ordinary WordPress hosting.
- Root `.htaccess` is already in use.
- LiteSpeed-compatible markers are present.
- Static files can be expected to be served from a physical directory if Hostinger's document root is the supplied WordPress root and permissions allow it.

### Unknown and requiring hPanel verification

- Shared hosting versus VPS and the actual web server (Apache, LiteSpeed, or proxy combination).
- Exact document root (`public_html` or another mapped directory).
- PHP version and enabled extensions.
- Allowed `.htaccess` directives and `AllowOverride` behavior.
- Directory/file ownership and permissions.
- Symlink policy.
- `mod_rewrite`, `mod_headers`, `mod_mime`, `mod_expires`, `mod_negotiation`, Brotli/Gzip availability.
- Hostinger cache, object cache, CDN, Cloudflare, redirect, and security settings.
- Whether hPanel or a security plugin rewrites root `.htaccess` automatically.
- Whether response headers include CSP, X-Frame-Options, Referrer-Policy, Permissions-Policy, or custom cache headers.

No PHP version, extension list, credentials, or hosting plan should be inferred from `wp-config.php` or plugin source. Do not use the database credentials present in local configuration for this audit.

## 11. Security, redirects, CSP, and caching

No active root CSP, `X-Frame-Options`, `frame-ancestors`, `connect-src`, `script-src`, Referrer-Policy, or Permissions-Policy header was found in the supplied root `.htaccess`. This does not prove that the live host, CDN, security plugin, or hPanel adds none. The All-in-One WP Security plugin is present, and its effective rules/settings may be database-driven.

No calculator-specific redirect or exact Vercel URL was found in the implementation PHP, CSS, JavaScript, HTML, JSON, XML, or configuration. The exact URL is present in repository documentation (`README.md:101` and `CALCULATOR_MIGRATION_ANALYSIS.md:19`). The child theme does contain an unrelated subscriber login redirect (`functions.php:3101-3111`), a testimonial 404 route (`functions.php:3421-3433`), and Yoast robots/sitemap filters (`functions.php:3435-3461`). These run only through WordPress and should not affect the static directory once the root exclusion is correct.

The proposed React app may make browser-side requests to Supabase or other origins. Those requests are governed by the static app's own browser policy and by any response CSP headers from Hostinger/CDN. Before launch, inspect live response headers and confirm that any enforced CSP permits the app's required `script-src`, `style-src`, `img-src`, `font-src`, and `connect-src` origins. Do not add a broad `*` policy or disable security headers. If the app remains embedded in an iframe during a transitional period, also verify the app's `frame-ancestors` and the WordPress page's framing policy.

Static assets should use fingerprinted filenames and conservative long-lived caching. `index.html` should not be cached so aggressively that a new release is hidden. The older `.htaccess.bk` contains generic `mod_expires` rules, but they are not active evidence and should not be copied wholesale without checking current cache policy.

## 12. Exact migration impact table

| File / component | Current behavior | Required action | Risk |
|---|---|---|---|
| `.htaccess:3-30` | Root cache markers, WordPress rewrites, LiteSpeed environment rule | **MODIFY AFTER AUDIT**: add only the calculator exclusion before WordPress catch-all; preserve existing rules | High: incorrect ordering can route SPA paths to WordPress or break the site |
| `.htaccess.bk:1-23` | Historical WordPress/expiry configuration | **KEEP UNCHANGED**; reference only for history | Low unless mistakenly deployed |
| `wp-content/themes/astra-child/functions.php:46-59` | Generic `[iframe]` shortcode | **KEEP UNCHANGED initially**; verify live shortcode usage in database | Medium if the old page depends on it or if later cleanup removes another page's iframe |
| `wp-content/themes/astra-child/functions.php:3602-3609` | Global sticky ROI link to `/calculators/` | **KEEP UNCHANGED**; target remains correct | Low; static calculator will not render the button itself |
| `wp-content/themes/astra-child/functions.php:3609-3615` | Global Forminator modal footer output | **KEEP UNCHANGED**; do not duplicate without product requirement | Medium for lead capture expectations |
| `wp-content/themes/astra-child/functions.php:3661-3684` | Global CRM footer widget | **KEEP UNCHANGED**; verify whether calculator needs it | Medium for analytics/lead capture expectations |
| `wp-content/themes/astra-child/style.css:1468-1508` | Sticky button styling | **KEEP UNCHANGED** | Low |
| `wp-content/themes/astra-child/custom_script.js` | Astra/WordPress DOM behavior | **NOT REQUIRED** by static app unless intentionally recreated | Low for calculator; high only if someone assumes it loads there |
| `wp-content/themes/astra/` | Parent theme | **KEEP UNCHANGED** | High if changed unnecessarily |
| `wp-content/plugins/elementor*` | WordPress page builder and generated assets | **KEEP UNCHANGED**; verify old page in Admin | Medium for rollback/page editing |
| `wp-content/plugins/wordpress-seo/` | SEO metadata/sitemap integration | **KEEP UNCHANGED**; verify stale calculator URL metadata | Medium for SEO |
| `wp-content/plugins/forminator/` | Forms and lead capture | **KEEP UNCHANGED**; verify calculator lead workflow | Medium |
| Existing WordPress `calculators` page/database rows | Current page/iframe likely stored here | **VERIFY IN WORDPRESS DATABASE**; retain for rollback | High if deleted or altered prematurely |
| New `public_html/calculators/index.html` and assets | Does not exist in this checkout | **ADD DURING DEPLOYMENT** from ROI workspace build | High if base path/build output is wrong |
| New `public_html/calculators/.htaccess` | Does not exist | **ADD DURING DEPLOYMENT** using proposed SPA fallback | High for nested route refreshes |
| Hostinger hPanel/cache/CDN rules | Not represented locally | **VERIFY IN HOSTINGER** and purge after deployment | High if stale cache or redirects override routing |
| `wp-config.php` | WordPress runtime/database configuration | **KEEP UNCHANGED**; never expose or reuse secrets in report | Critical |

## 13. Website-side validation checklist

Run this after deployment, first with cache bypassed and then again after cache purge:

- [ ] Homepage returns HTTP 200 and renders normally.
- [ ] Several existing Elementor and non-Elementor WordPress pages return HTTP 200.
- [ ] `/wp-admin/`, login, and admin assets remain accessible.
- [ ] `/calculators/` returns the React `index.html`, not the old WordPress HTML.
- [ ] `/calculators/reset-password` returns the React shell on a direct fresh request and on browser refresh.
- [ ] All JS, CSS, fonts, images, and favicon requests use `/calculators/`-correct paths and return 200 with correct MIME types.
- [ ] Browser console has no CSP, mixed-content, CORS, or failed module-loading errors.
- [ ] Supabase/API requests complete successfully from HTTPS.
- [ ] The sticky ROI button on normal WordPress pages still opens `/calculators/`.
- [ ] Navigation, footer links, forms, cookie consent, CRM widget, and analytics continue working on normal WordPress pages.
- [ ] `/calculators/` does not unexpectedly render the WordPress header/footer or sticky button.
- [ ] HTTPS and any existing canonical host redirect work for both `/calculators/` and nested routes.
- [ ] Query strings and trailing-slash behavior are acceptable to the React router.
- [ ] WordPress page content remains intact in Admin for rollback.
- [ ] Sitemap/canonical/robots behavior is reviewed for the old database page and the new public URL.
- [ ] LiteSpeed/Hostinger/CDN caches are purged, then the same tests pass with normal caching enabled.

## 14. Rollback strategy

1. Keep the existing WordPress `calculators` page, Elementor data, and old content unchanged.
2. Before deployment, record the current live response, redirects, page ID, and page content in the change ticket.
3. If the static application fails, remove or rename only the newly deployed `calculators/` directory and remove the manually added calculator root exclusion, restoring the pre-deployment root `.htaccess` from a verified backup or controlled edit.
4. Purge Hostinger/LiteSpeed/CDN caches.
5. Confirm `/calculators/` is again handled by WordPress and the existing iframe/page content is available.
6. Do not delete old Vercel deployment or WordPress content until acceptance testing and a rollback window have passed.

## 15. Information required from the ROI Calculator workspace

The separate React workspace should provide:

- Build command and exact deploy directory contents.
- Whether the build is Vite and the configured `base` path.
- Router type (`BrowserRouter`, `HashRouter`, or another router), basename, and every required route.
- Confirmation that `/calculators/reset-password` must work on direct refresh.
- Required environment variables, with secret values omitted from shared documentation.
- External API/Supabase origins and browser request requirements.
- Required CSP/connect destinations and authentication callback URLs.
- Whether the app needs a WordPress header/footer, cookie consent, analytics, CRM widget, Forminator lead capture, or only a standalone branded UI.
- Asset filename strategy and whether assets are fingerprinted.
- Whether service workers, manifest files, or absolute root paths are used.
- Expected fallback behavior for unknown routes and trailing slashes.
- Test credentials or a safe non-production test workflow, if authentication routes need verification.

## 16. Final recommendation

Proceed as a controlled static-directory migration only after verifying the live WordPress page and Hostinger document root. Preserve the old WordPress page. Add a manually maintained root `/calculators/` rewrite exclusion before the WordPress fallback, add the nested SPA fallback, deploy the React build with `/calculators/`-correct asset and router configuration, purge caches, and execute the website-side checklist. No existing PHP, theme, plugin, database, or security configuration should be changed merely because the static directory is introduced.
