# ABSSTEM ROI — Stage 1.3 Final Diff and Build Integrity Verification

Date: 2026-12-04  
Branch: `test-roi`  
Verification type: Strictly read-only, except for creation of this report  
Starting commit: `7ff094a2ab70bfac7f62aad28c234daa37281af1`

## 1. Git verification

Current branch:

```text
test-roi
```

Current commit:

```text
7ff094a2ab70bfac7f62aad28c234daa37281af1
```

The working tree contains the Stage 1.2 corrections and the previously created audit reports. No reset, restore, checkout, clean, commit, push, dependency installation, build, or deployment was performed during this Stage 1.3 verification.

### Modified tracked files compared with the starting commit

- `src/App.tsx`
- `src/components/Login.tsx`
- `src/components/PasswordRecovery.tsx`
- `src/index.css`
- `src/main.tsx`
- `vite.config.ts`
- `wordpress-plugin/absstem-roi/assets/WORDPRESS_DEPLOYMENT_MANIFEST.json`
- `wordpress-plugin/absstem-roi/assets/manifest.json`

### Untracked files

- `Deployment/13_STAGE1_CODE_WORDPRESS_PLUGIN_SAFETY_AUDIT.md`
- `Deployment/14_STAGE1_1_TARGETED_TECHNICAL_VERIFICATION_REPORT.md`
- `Deployment/15_STAGE1_2_CONTROLLED_CODE_CORRECTIONS_REPORT.md`
- `src/components/ErrorBoundary.tsx`
- `wordpress-plugin/absstem-roi/assets/index-41bd7c35.css`
- `wordpress-plugin/absstem-roi/assets/index-853ad71f.js`
- `wordpress-plugin/absstem-roi/assets/index.es-2a7e7a91.js`

### Complete change summary from the starting commit

- Added WordPress-only mount behavior controlled by `VITE_WORDPRESS_EMBED`.
- Preserved standalone `#root` fallback behavior.
- Added `ErrorBoundary` around the React application.
- Added rejection handling for session restoration, hash authentication, login, signup, password reset, recovery initialization, password update, and sign-out.
- Removed the global `@page` rule from `src/index.css`.
- Added WordPress build preservation behavior in `vite.config.ts` so direct plugin builds do not empty the plugin asset directory.
- Rebuilt the WordPress entry bundle, stylesheet, and dynamic chunk.
- Updated both plugin deployment manifests to the new generated filenames.
- Added reports 13 through 16.

The PHP plugin source and existing calculator/business logic were not changed.

## 2. Application base-path verification

The WordPress build uses:

```text
VITE_APP_BASE_PATH=/calculators/
```

This value is used as the configured fallback in `src/utils/authUrls.ts:11`. It does not force all runtime URLs to `/calculators/`.

The helper also defines supported paths at `src/utils/authUrls.ts:12-14`:

- `/calculators/`
- `/roiCalculator/`
- `/roicalculator/`

`getApplicationBasePath()` at `src/utils/authUrls.ts:16-21` selects the matching path from `window.location.pathname` before falling back to the configured base. Therefore, on `/roiCalculator/`, signup and recovery URLs use `/roiCalculator/`, even though the build-time fallback is `/calculators/`.

Redirect usage:

- Password reset: `src/components/Login.tsx:138-140`
- Signup confirmation: `src/components/Login.tsx:188-194`
- Recovery exit: `src/App.tsx:48`
- Recovery hash redirect: `src/App.tsx:64-70`
- Password recovery completion: `src/components/PasswordRecovery.tsx:142-144`

There is no React Router configuration. Routing is pathname-driven through `authUrls.ts` and `App.tsx`.

### Result

**PASS.** Using `VITE_APP_BASE_PATH='/calculators/'` in the WordPress build does not cause incorrect routing or authentication redirects from `/roiCalculator/`, provided the browser is actually on the `/roiCalculator/` path.

External Supabase redirect allowlists remain unverified and must include the final staging URLs before real email testing.

## 3. Generated asset integrity

The current manifest entry is:

- JavaScript: `index-853ad71f.js`
- CSS: `index-41bd7c35.css`
- Dynamic chunks: `index.es-2a7e7a91.js`, `purify.es-2a6231f9.js`

Verified assets:

- `manifest.json`: present and valid
- `WORDPRESS_DEPLOYMENT_MANIFEST.json`: present and consistent
- `index-853ad71f.js`: present
- `index-41bd7c35.css`: present
- `index.es-2a7e7a91.js`: present
- `purify.es-2a6231f9.js`: present
- `fonts/Lufga-Regular.otf`: present
- `fonts/Lufga-SemiBold.otf`: present
- `absstem_shield_letterhead.jpg`: present
- `absstem_shield_letterhead.jpg.png`: present
- `letterhead.jpg.jpeg`: present

All manifest-referenced files exist. The deployment manifest entry, CSS, and dynamic dependency names match the Vite manifest, treating dependency ordering as immaterial.

### Existing and unexpected package files

The package also contains older hashed bundles and stylesheets:

- `index-3d989f8c.js`
- `index-d69944f8.js`
- `index-fb6fa6d6.css`
- `index.es-7fc29f4c.js`
- `index.es-aba4f03a.js`

These files are not referenced by the current manifest. They are stale package artifacts, but they were not deleted or overwritten during the Stage 1.2 build because the WordPress build now uses `emptyOutDir: false`. They do not affect current PHP enqueue behavior.

The current package contains no `.env`, source maps, `node_modules`, or Git metadata.

## 4. PHP enqueue consistency

The plugin reads `assets/manifest.json` at `absstem-roi.php:115-140` and selects the `isEntry` manifest object at `absstem-roi.php:143-150`.

It validates:

- Entry JavaScript
- Manifest imports and dynamic imports
- Entry CSS
- Public fonts and letterheads
- Real paths beneath the plugin asset directory

References:

- `absstem-roi.php:153-180`
- `absstem-roi.php:190-228`
- `absstem-roi.php:250-320`

The PHP plugin enqueues the current entry JavaScript and CSS. Dynamic chunks are not separately enqueued as independent WordPress scripts; they are validated for existence and loaded by the generated Vite runtime when needed. This is consistent with the manifest and dynamic-import architecture.

The shortcode, recovery routing, page restrictions, and activation/deactivation behavior remain unchanged.

### Result

**PASS.** PHP reads the current manifest and enqueues the generated entry and stylesheet while validating the referenced dynamic dependencies.

## 5. React mount verification

Source: `src/main.tsx:6-62`.

Behavior:

- WordPress build flag: `import.meta.env.VITE_WORDPRESS_EMBED === 'true'`.
- WordPress build searches for `[data-absstem-roi-calculator]`.
- When the WordPress flag is true, the `#root` fallback is bypassed.
- Standalone builds retain `document.getElementById('root')` fallback support.
- Missing shortcode mount logs a clear error and stops.
- Existing mounted-attribute duplicate protection remains present.
- `ErrorBoundary` wraps `<App />` inside `.roi-calculator`.

The generated entry bundle confirms the WordPress flag is compiled true and includes the error-boundary fallback message. The bundle still contains the standalone fallback code path, but the compiled WordPress condition prevents it from being used in the WordPress build.

### Result

**PASS.** WordPress mode cannot mount into an unrelated `#root` element.

## 6. Authentication verification

### App session handling

`src/App.tsx:63-87` now catches rejected hash-session and `getSession()` promises. User-facing messages are generic and do not expose tokens or backend details.

`src/App.tsx:101-108` catches sign-out failures.

### Login and signup

`src/components/Login.tsx:109-151` uses `try/catch/finally` for login and password-reset email requests.

`src/components/Login.tsx:161-231` uses `try/catch/finally` for signup and profile upsert handling. Existing validation, Supabase calls, success messages, and loading cleanup remain intact.

### Password recovery

`src/components/PasswordRecovery.tsx:39-101` catches recovery initialization failures.

`src/components/PasswordRecovery.tsx:121-150` uses `try/catch/finally` for password update and sign-out.

### Result

**PASS for static promise/error-flow inspection.** No new unhandled authentication promise was identified in the corrected paths. Real Supabase functionality, email delivery, query/hash processing, and session persistence remain untested.

No incorrect redirect was found. The current browser path continues to determine the calculator base URL.

## 7. Print CSS verification

The global `@page` rule was removed from `src/index.css`.

Remaining print styles are scoped beneath `.roi-calculator`, including print pages, letterhead, tables, charts, page breaks, positioning, and visibility rules.

PDF generation remains explicitly A4-based in `src/components/DownloadPdfButton.tsx:89-103`:

```tsx
new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4', compress: true })
```

The PDF flow uses `.export-mode` and `html2canvas` at `DownloadPdfButton.tsx:30`, `:105-123`, so it does not depend on the removed browser-wide `@page` rule.

### Result

**PASS for source-level verification.** The calculator should no longer impose A4 print margins on the complete WordPress page. Browser print appearance and PDF visual output remain untested.

## 8. Remaining risks

- WordPress and Elementor runtime behavior has not been tested.
- Browser dynamic chunk loading has not been tested.
- Supabase redirect allowlists and real authentication flows have not been tested.
- PDF rendering, CORS, Edge Function, and email delivery have not been tested.
- Older unreferenced hashed assets remain in the plugin package because the safe build uses `emptyOutDir: false`.
- Browser print layout may differ after removing the global `@page` rule.
- Generated JavaScript chunks remain large.

## 9. Final recommendation

# READY FOR STAGING VERIFICATION

The Stage 1.2 corrections and generated asset package are internally consistent by static inspection. The `/calculators/` build fallback does not incorrectly override `/roiCalculator/` runtime redirects.

The next step is controlled WordPress staging verification covering page rendering, dynamic chunks, authentication, PDF generation, print behavior, Astra/Elementor compatibility, and unrelated-page isolation.

This report does not claim browser, WordPress, Elementor, Supabase, or production testing.
