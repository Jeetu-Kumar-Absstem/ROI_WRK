# WordPress Plugin Stage 3 Report

## Objective and baseline

Stage 3 created a local, reversible WordPress plugin for the approved Stage 2 architecture. The work continued on `hostinger-migration` without branch changes, resets, cleanup, commits, live-site access, PHP theme changes, or Supabase changes.

Stage 2 baseline used:

- Plugin slug: `absstem-roi`.
- Asset base: `/wp-content/plugins/absstem-roi/assets/`.
- Application route: `/calculators/`.
- Recovery route: `/calculators/reset-password`.
- Legacy recovery route: `/reset-password`.
- React mount: `[data-absstem-roi-calculator]`.

Repository state before implementation was clean on commit `8906e1f9f04f18ce9896b9fa363043e7cd2a747d`. No previous `wordpress-plugin/` directory or Stage 3 reports existed.

## Files created

```text
wordpress-plugin/absstem-roi/
  absstem-roi.php
  assets/
    manifest.json
    WORDPRESS_DEPLOYMENT_MANIFEST.json
    index-3d989f8c.js
    index-fb6fa6d6.css
    index.es-aba4f03a.js
    purify.es-2a6231f9.js
    absstem_shield_letterhead.jpg
    absstem_shield_letterhead.jpg.png
    letterhead.jpg.jpeg
    fonts/Lufga-Regular.otf
    fonts/Lufga-SemiBold.otf
```

Stage 3 documentation:

- `Deployment/08_WORDPRESS_PLUGIN_STAGE3_REPORT.md`
- `Deployment/09_WORDPRESS_PLUGIN_INSTALLATION_GUIDE.md`
- `Deployment/10_WORDPRESS_PLUGIN_TEST_CHECKLIST.md`

## Plugin implementation

`absstem-roi.php` registers `[absstem_roi_calculator]` and returns exactly one `<div data-absstem-roi-calculator></div>`. A static guard prevents duplicate shortcode output in one request. Assets are enqueued only when the shortcode is rendered, using WordPress enqueue APIs.

The loader reads `assets/manifest.json`, finds the `isEntry` entry, discovers its CSS, validates manifest imports/dynamic imports, validates every resolved path remains inside the plugin asset directory, and uses file modification time for cache versioning. Hashed JavaScript and CSS names are never hard-coded in PHP.

The page slug defaults to `calculators` and can be changed with the `absstem_roi_page_slug` filter. An optional page ID can be supplied with `absstem_roi_page_id`; otherwise the page is resolved by slug. No page ID was invented.

The plugin registers rewrite rules for the configured page slug's `/reset-password` route and the legacy `/reset-password` route. The request is internally mapped to the configured WordPress page without redirecting the browser. Rewrite rules flush only on activation/deactivation, not on every request.

## Isolation and security review

- The plugin does not render a WordPress document shell, header, footer, Elementor layout, ROI button, CookieYes UI, CRM, or WhatsApp widget.
- It does not modify PHP theme files, WordPress files, Supabase settings, or the live site.
- Manifest paths reject backslashes and traversal segments and are checked with `realpath()` beneath the asset directory.
- Missing/invalid manifests and missing assets fail safely and log only when `WP_DEBUG` is enabled.
- No `.env`, Git metadata, source maps, React source, `node_modules`, or credentials are included in the plugin package.
- No external dependencies were added.

## Validation

- Manifest JSON parsing: `PASS`.
- Entry JavaScript/CSS and dynamic chunk existence: `PASS`.
- Font and letterhead existence: `PASS`.
- Plugin package structure: `PASS`.
- Plugin/source/secret exclusion scan: `PASS`.
- Approved asset base and application route in generated package metadata: `PASS`.
- React build/lint changes: `NOT APPLICABLE` — no React source changed in Stage 3; Stage 2 build/lint evidence remains documented in reports 06 and 07.
- PHP CLI syntax check: `BLOCKED` — PHP CLI is not installed in this workspace.
- WordPress activation, shortcode rendering, rewrite behavior, Astra/Elementor compatibility: `NOT TESTED` — no WordPress runtime is available.

## Remaining risks

1. The real staging WordPress page must contain the shortcode or an Elementor shortcode widget.
2. Rewrite activation and `/calculators/reset-password` behavior must be tested in staging with query parameters and auth hash fragments.
3. The Supabase redirect allowlist must be verified by the site owner; it was not changed.
4. Browser, PDF, email, CORS, cache, mobile, and normal-page regression remain untested.

## Recommendation

The plugin is ready for local code review and staging installation preparation. It is not proven staging-compatible or production-ready until PHP syntax/runtime, WordPress activation, shortcode, rewrite, browser, and regression tests pass.
