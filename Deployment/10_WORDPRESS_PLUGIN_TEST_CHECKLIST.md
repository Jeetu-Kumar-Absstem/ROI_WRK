# WordPress Plugin Stage 3 Test Checklist

Use only these statuses: `PASS`, `FAIL`, `NOT TESTED`, `BLOCKED`.

## Package and manifest

- [PASS] Vite manifest is valid JSON.
- [PASS] Manifest entry JavaScript exists.
- [PASS] Manifest entry CSS exists.
- [PASS] Manifest dynamic/imported chunks exist.
- [PASS] Public fonts exist in the plugin package.
- [PASS] Letterhead images exist in the plugin package.
- [PASS] Asset base is `/wp-content/plugins/absstem-roi/assets/` in the generated package metadata.
- [PASS] Application route is `/calculators/` in the generated package metadata.
- [PASS] Package excludes `.env`, Git metadata, source maps, React source, and `node_modules`.

## Plugin code

- [PASS] WordPress plugin header is present.
- [PASS] `[absstem_roi_calculator]` registration is present.
- [PASS] Shortcode output contains one `[data-absstem-roi-calculator]` mount contract.
- [PASS] PHP reads the Vite manifest dynamically.
- [PASS] PHP validates manifest paths and rejects traversal patterns.
- [PASS] PHP validates required public assets.
- [PASS] Duplicate shortcode output is suppressed per request.
- [PASS] Assets are enqueued through WordPress APIs.
- [PASS] Cache version uses asset modification time.
- [PASS] Activation/deactivation rewrite hooks are present.
- [BLOCKED] PHP syntax check — PHP CLI unavailable.
- [NOT TESTED] Plugin activation in WordPress.
- [NOT TESTED] Missing-manifest behavior in WordPress runtime.

## Page-specific loading

- [PASS] Assets are enqueued from the shortcode callback rather than globally.
- [PASS] Default page slug is `calculators`.
- [PASS] Page ID and slug filters are supported.
- [NOT TESTED] Elementor shortcode widget renders exactly once in staging.
- [NOT TESTED] Unrelated WordPress pages remain free of calculator assets.

## Recovery routing

- [PASS] `/calculators/reset-password` rewrite rule is implemented.
- [PASS] Legacy `/reset-password` rewrite rule is implemented.
- [PASS] Rewrite flushing is limited to activation/deactivation hooks.
- [NOT TESTED] WordPress resolves both routes to the calculator page.
- [NOT TESTED] Query parameters and authentication hash fragments survive staging requests.
- [NOT TESTED] Supabase redirect allowlist contains the production URL.

## Stage 2 regression items

- [NOT TESTED] Calculator page loads inside the WordPress page.
- [NOT TESTED] Astra header and navigation remain visible.
- [NOT TESTED] Astra footer remains visible.
- [NOT TESTED] Existing Elementor layout remains unchanged.
- [NOT TESTED] Fonts and typography remain correct.
- [NOT TESTED] Calculator tabs work.
- [NOT TESTED] All existing calculation flows work.
- [NOT TESTED] Login works.
- [NOT TESTED] Signup works.
- [NOT TESTED] Email verification works.
- [NOT TESTED] Password recovery works.
- [NOT TESTED] Supabase database operations work.
- [NOT TESTED] PDF generation works.
- [NOT TESTED] PDF downloads work.
- [NOT TESTED] Correct letterhead appears.
- [NOT TESTED] Email/report submission works.
- [NOT TESTED] No duplicate ROI button.
- [NOT TESTED] Cookie preference UI remains intact.
- [NOT TESTED] CRM/WhatsApp widgets remain intact.
- [NOT TESTED] Modals and dropdowns appear above the correct elements.
- [NOT TESTED] Desktop, tablet, and mobile layouts work.
- [NOT TESTED] Normal WordPress pages remain unaffected.
- [NOT TESTED] No broken network requests.
- [NOT TESTED] No unexpected JavaScript console errors.
- [NOT TESTED] Direct refresh and authentication callback behavior work.

## Security and readiness

- [PASS] No secrets or service-role keys were added.
- [PASS] No live website or Hostinger upload was performed.
- [PASS] No WordPress theme files or Supabase settings were changed.
- [NOT TESTED] PHP runtime warnings/fatals under the target WordPress/PHP version.
- [NOT TESTED] WordPress capability and plugin activation behavior.
- [NOT TESTED] Browser security headers, CORS, and caching.
- [NOT TESTED] Staging acceptance.
- [NOT TESTED] Production readiness.
