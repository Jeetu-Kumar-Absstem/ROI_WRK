# WordPress Plugin Correction Review Report

## Scope

This review changed only `wordpress-plugin/absstem-roi/absstem-roi.php` and created this report. No React source, Vite package, Supabase configuration, calculator logic, PDF generation, WordPress theme, live site, Hostinger files, or production settings were changed.

The work remains on `hostinger-migration`. Existing changes were preserved and no reset, clean, branch switch, or commit was performed.

## Corrections made

### Head-time asset loading

The plugin now hooks `absstem_roi_enqueue_on_calculator_page()` to `wp_enqueue_scripts` at priority 20. It checks the configured page ID first, then the configured page slug (`calculators` by default), and enqueues the manifest entry assets before `wp_head` is printed. This is compatible with Elementor shortcode rendering because Elementor content is rendered after the normal enqueue phase.

The shortcode callback now renders only:

```html
<div data-absstem-roi-calculator></div>
```

It does not render or enqueue global WordPress shell components. The static shortcode guard remains in place to prevent duplicate mount elements in one request.

### Page-specific loading

Assets are loaded only when WordPress identifies the configured calculator page with `is_page($page_id)` or `is_page($slug)`. The existing `absstem_roi_page_id` and `absstem_roi_page_slug` filters remain supported. No page ID was invented.

### Manifest and path validation

The loader still discovers the `isEntry` manifest entry dynamically. Entry JavaScript, entry CSS, imported chunks, dynamic chunks, the manifest itself, fonts, and letterhead files are checked with `realpath()` beneath the plugin asset directory. Backslashes and traversal segments are rejected.

### Cache versioning

The cache version now uses the newest modification time across the entry JavaScript, entry CSS, all manifest imports/dynamic imports, and `manifest.json`. Changes to imported PDF-related chunks therefore invalidate WordPress's enqueued asset URLs.

### Recovery routing

The plugin continues to register internal rewrite rules for:

- `/calculators/reset-password`
- `/reset-password`

The request is mapped internally to the configured calculator page; no browser redirect is issued and the browser URL remains unchanged. Rewrite rules are flushed only during activation/deactivation.

The plugin also suppresses WordPress canonical redirects only while the request path matches one of the two recovery routes. This avoids normalizing the recovery URL back to the calculator page and helps preserve its query string. URL fragments are not sent to PHP and remain available to the React browser code.

PHP does not receive URL fragments. The existing React code handles fragments in the browser: `App.tsx` checks the recovery pathname, and `PasswordRecovery.tsx` reads `window.location.search` and `window.location.hash`. Query/hash preservation still requires WordPress runtime testing; this local review does not claim it.

## Actual package verification

The actual plugin manifest is `wordpress-plugin/absstem-roi/assets/manifest.json`. Its entry is:

- JavaScript: `index-3d989f8c.js`
- CSS: `index-fb6fa6d6.css`
- Dynamic/imported chunks: `index.es-aba4f03a.js`, `purify.es-2a6231f9.js`

All referenced files exist. Fonts and letterheads exist. The compiled application contains the approved asset base `/wp-content/plugins/absstem-roi/assets/`, application route `/calculators/`, and recovery compatibility `/reset-password`.

## Static test results

- Manifest JSON validation: `PASS`.
- Entry/dynamic asset existence: `PASS`.
- Public font/letterhead existence: `PASS`.
- Plugin copy hash comparison with `wordpress-deploy/`: `PASS`.
- Forbidden `.env`, source-map, Git, source, and `node_modules` scan: `PASS`.
- Plugin header/shortcode/mount/rewrite hook inspection: `PASS`.
- PHP CLI syntax validation: `BLOCKED` — PHP CLI is unavailable.
- WordPress `wp_enqueue_scripts` timing: `NOT TESTED` — no WordPress runtime.
- Elementor rendering and duplicate-widget behavior: `NOT TESTED`.
- WordPress rewrite/query-string behavior: `NOT TESTED`.
- Browser recovery hash handling: `NOT TESTED`.
- Supabase, PDF, email, CORS, cache, and production behavior: `NOT TESTED`.

## Remaining staging blockers

1. Run `php -l absstem-roi.php` with PHP CLI or WordPress/PHP tooling.
2. Activate the plugin in staging and confirm the calculator page ID/slug.
3. Verify assets appear in the page head and not on unrelated pages.
4. Verify both recovery paths, query parameters, and hash-token behavior in a browser.
5. Run the Stage 2 and Stage 3 regression checklists inside staging.

The plugin remains suitable for local review and correction review. It is not certified for WordPress staging or production until those runtime checks pass.
