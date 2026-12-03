# ROI Calculator Test Page Support Report

Date: 2026-12-03  
Branch: `test-roi`  
Scope: local code and plugin-package preparation only

## Result

The shared React calculator now recognizes both `/calculators/` and `/roiCalculator/` (plus the lowercased WordPress-slug form `/roicalculator/`). The WordPress plugin keeps `calculators` as the primary page and adds a configurable `roiCalculator` test-page slug through the `absstem_roi_additional_page_slug` filter. The shortcode remains `[absstem_roi_calculator]`.

No WordPress site, Elementor page, Hostinger files, Supabase settings, credentials, or deployment was changed.

## Files inspected

- `src/App.tsx`, `src/main.tsx`, `src/utils/authUrls.ts`, `src/components/PasswordRecovery.tsx`
- `src/index.css`, `vite.config.ts`, `tailwind.config.js`, `postcss.config.js`, `package.json`, `index.html`
- `wordpress-plugin/absstem-roi/absstem-roi.php`
- `wordpress-plugin/absstem-roi/assets/manifest.json`
- Deployment reports `01` through `11`
- Existing public assets, build scripts, and environment references

The current source differs from the oldest architecture reports: `main.tsx` already has a shortcode mount API, the React shell is not rendering WordPress-global header/footer components, Tailwind preflight is disabled, and utility selectors are configured as `.roi-calculator`-important. The implementation below preserves that current architecture.

## Files modified

- `src/utils/authUrls.ts`
- `wordpress-plugin/absstem-roi/absstem-roi.php`
- `wordpress-plugin/absstem-roi/assets/manifest.json`
- `wordpress-plugin/absstem-roi/assets/WORDPRESS_DEPLOYMENT_MANIFEST.json`
- Rebuilt plugin assets: `index-d69944f8.js` and `index.es-7fc29f4c.js` (with the existing CSS and DOMPurify chunk retained)
- This report

## React routing and recovery

Routing remains pathname-driven; no second React application or router was introduced. The helper now chooses the longest matching supported calculator base from the current browser pathname. Therefore:

- `/calculators/` uses `/calculators/` for signup and recovery callbacks.
- `/calculators/reset-password` continues to render `PasswordRecovery`.
- `/roiCalculator/` uses `/roiCalculator/` for signup and recovery callbacks.
- `/roiCalculator/reset-password` is recognized by React and renders `PasswordRecovery`.
- `/reset-password` remains a legacy compatibility route.

Query parameters and hash fragments are still read in the browser by the existing Supabase recovery code. No redirect allowlist or Supabase configuration was changed. The recovery route is implemented in code, but actual email-link, token, browser-refresh, and Supabase-session behavior remain untested locally.

## WordPress plugin behavior

The plugin now exposes:

```php
apply_filters('absstem_roi_page_slug', 'calculators');
apply_filters('absstem_roi_additional_page_slug', 'roiCalculator');
```

Assets are enqueued only for the primary page, the additional configured page, or a matching recovery request. The primary page-ID path no longer prevents the additional page from being recognized. Manifest-based discovery, dependency traversal, real-path validation, public-asset checks, cache versioning, CSS isolation, and the unchanged shortcode are retained.

Rewrite rules are registered for both configured page slugs plus the legacy `/reset-password` route. The recovery request is internally mapped to the matching calculator page without a browser redirect, so the current URL, query string, and browser hash remain available to React.

WordPress slugs are normally normalized to lowercase. The React helper accepts both `/roiCalculator/` and `/roicalculator/`; the Elementor page should use the exact public permalink confirmed in WordPress after creation.

## Build and asset configuration

The successful plugin build used:

```powershell
$env:VITE_ASSET_BASE_PATH='/wp-content/plugins/absstem-roi/assets/'
$env:VITE_APP_BASE_PATH='/calculators/'
$env:NODE_OPTIONS='--max-old-space-size=4096'
npm run build -- --outDir wordpress-plugin/absstem-roi/assets
```

The generated JavaScript continues to reference `/wp-content/plugins/absstem-roi/assets/`, independent of the application page route. No `.env`, source map, `node_modules`, or Git metadata was included in the plugin assets. The generated manifest resolves the new hashed entry and dynamic chunk names.

## Validation results

| Check | Result |
|---|---|
| TypeScript (`npx tsc --noEmit`, and build `tsc`) | PASS |
| ESLint (`npm run lint`) | PASS |
| Vite production build into plugin assets | PASS; 2,439 modules transformed |
| PHP syntax using `C:\php\php-8.6.0-Win32-vs18-x64\php.exe -l` | PASS |
| Manifest JSON and referenced asset existence | PASS |
| Required fonts and letterheads | PASS |
| Supabase configuration search | PASS; no service-role credential added |
| WordPress runtime / Elementor rendering | NOT PERFORMED |
| Browser routing and direct refresh | NOT PERFORMED |
| Supabase email recovery and allowlist | NOT PERFORMED |
| PDF, email, CORS, cache, and production behavior | NOT PERFORMED |

The first sandboxed build attempt reproduced the documented esbuild access-denied failure; the elevated retry completed successfully. Browserslist also reported stale local `caniuse-lite` data, which is a warning only.

## Elementor creation guide

1. In WordPress staging, create a new page with the desired public slug. Confirm whether WordPress normalizes it to `roiCalculator` or `roicalculator`.
2. Use the existing Elementor page template/layout conventions so Astra’s global header, footer, typography, consent controls, and site-wide widgets remain active.
3. Add one Elementor Shortcode widget containing `[absstem_roi_calculator]`.
4. Do not add a React HTML document, duplicate header/footer, duplicate cookie widget, or duplicate floating site widget.
5. Publish the page and visit the exact resulting permalink. Confirm the plugin assets load only on `/calculators/` and the new test page.
6. If the page slug differs, configure it with the `absstem_roi_additional_page_slug` filter in the site-specific integration layer, then resave permalinks or reactivate the plugin so rewrite rules are refreshed.
7. Verify `/roiCalculator/reset-password` (or the normalized equivalent) resolves to the test page without a browser redirect and that query/hash values remain visible to the browser.
8. Perform the staging regression checklist: login, signup, recovery, all tabs, calculations, PDF download, email/report submission, responsive layout, console errors, and unrelated WordPress pages.

## Remaining steps and rollback

Hostinger/WordPress steps are still pending: upload/install the reviewed plugin package, activate it in staging, create the Elementor page, confirm the actual slug and page ID, flush permalinks through normal WordPress controls, and update Supabase redirect allowlists only if the final recovery URL is not already allowed. These steps require browser and WordPress access and were not performed.

Rollback is to deactivate/remove the plugin shortcode from the new test page and restore the prior plugin asset package. The existing `/calculators/` Elementor content and global WordPress shell are not modified by this change. No commit or push was made.

## Risks and unresolved questions

- WordPress permalink normalization may make the public path lowercase; confirm the actual published URL.
- Supabase dashboard redirect allowlists and email templates may need the final test recovery URL before recovery testing.
- Elementor, Astra, browser, PDF, email, CORS, and production behavior remain unverified.
- This is locally prepared code, not a production-readiness certification.
