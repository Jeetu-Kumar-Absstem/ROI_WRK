# WordPress Plugin Installation Guide

## Scope

This guide is for a staging WordPress environment only. It does not authorize production upload, live Elementor edits, Hostinger changes, or Supabase settings changes.

## Plugin architecture

The plugin directory is:

```text
wordpress-plugin/absstem-roi/
  absstem-roi.php
  assets/
    manifest.json
    hashed JavaScript/CSS bundles
    fonts/
    letterhead images
```

The PHP entry file dynamically reads the Vite manifest. The shortcode enqueues the entry CSS/JavaScript only when intentionally rendered and outputs one React mount element. The plugin does not replace the WordPress page or render a second shell.

## Staging installation

1. Confirm a staging backup and rollback point.
2. Copy the `wordpress-plugin/absstem-roi/` directory into `wp-content/plugins/`.
3. In WordPress Admin, activate **ABSSTEM ROI Calculator**.
4. Confirm the staging page slug is `calculators`. If it differs, configure the `absstem_roi_page_slug` filter or use the documented `absstem_roi_page_id` filter; do not guess a page ID.
5. Open the existing calculator page in Elementor and add a Shortcode widget where the calculator should appear.
6. Enter `[absstem_roi_calculator]` and preserve all existing Elementor content, SEO content, header/footer templates, and global widgets.
7. If an old Vercel embed exists, replace only that embed/widget with the shortcode. Do not delete the WordPress page or Vercel deployment.
8. Save and clear only the staging page/plugin/cache layers needed for the test.

## Asset verification

Inspect the staging page source and network panel. The entry assets should load from the plugin asset directory, and filenames should come from `assets/manifest.json`, not PHP hard-coding. Confirm fonts, both letterhead families, CSS, the entry bundle, and dynamic PDF chunks return successful responses.

## Recovery routing

The intended recovery URL is:

`https://staging.example.invalid/calculators/reset-password`

Replace the placeholder only with the actual staging domain. The plugin rewrite maps the route internally to the configured calculator page and preserves the browser route. Verify query parameters and Supabase hash fragments are not discarded. The legacy `/reset-password` route is also registered for compatibility.

The production redirect that must eventually be verified in Supabase Auth is:

`https://absstem.com/calculators/reset-password`

Do not change the Supabase dashboard from this guide. The site owner must verify the redirect allowlist separately.

## Functional staging tests

Run the numbered test checklist in `10_WORDPRESS_PLUGIN_TEST_CHECKLIST.md`. Test the calculator tabs, authentication, recovery, calculations, PDF generation/download, letterheads, report submission, responsive layouts, browser console, network requests, and normal WordPress pages.

## Rollback

1. Remove the shortcode from the staging Elementor widget or restore the previous embed.
2. Deactivate the ABSSTEM ROI Calculator plugin.
3. Confirm `/calculators/` renders the previous WordPress content and global shell.
4. Clear staging page/plugin caches only as needed.
5. Keep the plugin directory available for inspection until the rollback is verified.

No production rollback procedure is claimed here because production page configuration and access were not inspected.
