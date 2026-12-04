# ABSSTEM ROI – Stage 1.2 Controlled Code Corrections Report

Date: 2026-12-04  
Branch: `test-roi`  
Target test page: `/roiCalculator/`  
Existing production page: `/calculators/`

## 1. Starting state

- Starting branch: `test-roi`
- Starting commit: `7ff094a2ab70bfac7f62aad28c234daa37281af1`
- Existing untracked audit reports were preserved:
  - `Deployment/13_STAGE1_CODE_WORDPRESS_PLUGIN_SAFETY_AUDIT.md`
  - `Deployment/14_STAGE1_1_TARGETED_TECHNICAL_VERIFICATION_REPORT.md`
- No reset, clean, checkout, restore, dependency upgrade, deployment, upload, commit, or push was performed.

## 2. Files inspected

- `Deployment/13_STAGE1_CODE_WORDPRESS_PLUGIN_SAFETY_AUDIT.md`
- `Deployment/14_STAGE1_1_TARGETED_TECHNICAL_VERIFICATION_REPORT.md`
- `src/main.tsx`
- `src/App.tsx`
- `src/components/Login.tsx`
- `src/components/PasswordRecovery.tsx`
- `src/components/DownloadPdfButton.tsx`
- `src/components/ReportLayout.tsx`
- `src/components/ReportLayoutShield.tsx`
- `src/index.css`
- `vite.config.ts`
- `wordpress-plugin/absstem-roi/absstem-roi.php`
- `wordpress-plugin/absstem-roi/assets/manifest.json`
- `wordpress-plugin/absstem-roi/assets/WORDPRESS_DEPLOYMENT_MANIFEST.json`

## 3. Files modified

Source/configuration:

- `src/main.tsx`
- `src/App.tsx`
- `src/components/Login.tsx`
- `src/components/PasswordRecovery.tsx`
- `src/index.css`
- `src/components/ErrorBoundary.tsx` — new
- `vite.config.ts`

Plugin package metadata/assets:

- `wordpress-plugin/absstem-roi/assets/manifest.json`
- `wordpress-plugin/absstem-roi/assets/WORDPRESS_DEPLOYMENT_MANIFEST.json`
- `wordpress-plugin/absstem-roi/assets/index-853ad71f.js` — rebuilt entry
- `wordpress-plugin/absstem-roi/assets/index-41bd7c35.css` — rebuilt CSS
- `wordpress-plugin/absstem-roi/assets/index.es-2a7e7a91.js` — rebuilt dynamic chunk

The PHP plugin file was inspected and intentionally not modified. The shortcode, page filters, asset validation, rewrite behavior, and activation/deactivation behavior remain unchanged.

## 4. Controlled corrections implemented

### A. WordPress-specific React mounting

File: `src/main.tsx`

Added the build flag:

```text
VITE_WORDPRESS_EMBED=true
```

When enabled, React searches only for:

```text
[data-absstem-roi-calculator]
```

The `#root` fallback remains available for standalone Vite development builds. If the WordPress shortcode mount is missing, the bundle logs the existing clear error and does not mount into an unrelated WordPress element.

Duplicate-mount protection was not redesigned or removed.

### B. Print CSS

File: `src/index.css`

Removed the global:

```css
@page {
  size: A4;
  margin: 12mm;
}
```

Investigation showed that PDF generation does not depend on this browser print rule:

- `DownloadPdfButton.tsx` creates `jsPDF` with `format: 'a4'`.
- PDF dimensions, margins, letterhead, and content placement are set in JavaScript.
- `html2canvas` captures `.print-page` content in `export-mode`.
- Existing scoped print rules, page breaks, tables, charts, and letterhead classes remain intact.

This prevents the calculator from changing the surrounding WordPress page’s print size and margins. Browser print appearance still requires staging verification because the global A4 page rule is no longer forcing page size.

### C. Authentication and session error handling

Files:

- `src/App.tsx`
- `src/components/Login.tsx`
- `src/components/PasswordRecovery.tsx`

Changes:

- Added rejection handling for Supabase hash-session processing.
- Added rejection handling for session restoration through `getSession()`.
- Added sign-out rejection handling.
- Added `try/catch/finally` handling for login.
- Added `try/catch/finally` handling for password-reset email requests.
- Added `try/catch/finally` handling for signup and profile upsert flow.
- Added recovery-session initialization rejection handling.
- Added password-update and recovery sign-out error handling.
- Preserved loading indicators and existing returned Supabase error messages.
- Added generic fallback messages for thrown network/runtime failures without exposing tokens or backend internals.

Existing signup, login, logout, password recovery, confirmation redirect, and session persistence logic was preserved.

### D. React error boundary

New file: `src/components/ErrorBoundary.tsx`

The application is now wrapped in an application-level React error boundary from `src/main.tsx`.

Behavior:

- Catches unexpected rendering errors.
- Displays a calculator-specific fallback message.
- Does not expose stack traces.
- Logs only a generic diagnostic message to the console.
- Provides a reload button.
- Remains inside `.roi-calculator`, so WordPress header/footer and unrelated page content are unaffected.

The error boundary does not replace normal promise error handling.

## 5. Findings deliberately left unchanged

The following Stage 1 findings were not changed because Stage 1.1 disproved them or found no concrete defect:

- No `type="module"` change was made. Dynamic `import()` is valid in classic scripts, and relative chunks resolve from the active entry script URL.
- No duplicate-mount redesign was made.
- Tailwind custom-property generation was not changed.
- Lufga font declarations were not rewritten.
- WordPress PHP routing/hooks were not redesigned.
- The existing shortcode `[absstem_roi_calculator]` was preserved.
- The existing React mount contract `[data-absstem-roi-calculator]` was preserved.
- No calculator calculations, UI design, PDF report content, Supabase configuration, or production page settings were changed.

## 6. Build and asset results

The WordPress-targeted build used:

```powershell
$env:VITE_ASSET_BASE_PATH='/wp-content/plugins/absstem-roi/assets/'
$env:VITE_APP_BASE_PATH='/calculators/'
$env:VITE_WORDPRESS_EMBED='true'
$env:NODE_OPTIONS='--max-old-space-size=4096'
npm run build -- --outDir wordpress-plugin/absstem-roi/assets
```

Build result:

- PASS
- 2,440 modules transformed
- Entry: `index-853ad71f.js`
- CSS: `index-41bd7c35.css`
- Dynamic chunks: `index.es-2a7e7a91.js`, `purify.es-2a6231f9.js`
- WordPress asset base preserved as `/wp-content/plugins/absstem-roi/assets/`
- WordPress-only mount flag confirmed in the generated entry bundle
- Existing plugin package metadata and public assets were preserved during the direct package build

Build warnings:

- Browserslist reported stale local `caniuse-lite` data.
- Vite reported large chunks over 500 kB.

No dependency or version changes were made to address these warnings.

## 7. Validation results

| Check | Result |
|---|---|
| `npx tsc --noEmit` | PASS |
| `npm run lint` | PASS |
| PHP syntax validation with PHP 8.6 | PASS |
| Manifest JSON validation | PASS |
| Manifest asset existence | PASS; 10 files checked |
| Required fonts and letterheads | PASS |
| Secret-pattern scan | PASS |
| `git diff --check` | PASS |
| WordPress-targeted production build | PASS |
| WordPress runtime | NOT TESTED |
| Elementor rendering | NOT TESTED |
| Browser dynamic-chunk loading | NOT TESTED |
| Supabase authentication | NOT TESTED |
| PDF generation in browser | NOT TESTED |
| Email delivery and Edge Function CORS | NOT TESTED |

## 8. Remaining limitations and staging tests

1. Confirm the Elementor page contains `[absstem_roi_calculator]`.
2. Open `/roiCalculator/` and confirm React does not mount into any unrelated `#root` element.
3. Trigger PDF generation and confirm dynamic chunks load from the plugin asset directory.
4. Verify login, signup, confirmation, logout, session restoration, and password recovery.
5. Test `/roiCalculator/reset-password` with real Supabase query/hash parameters.
6. Print the full Elementor page and confirm the global page margin behavior is acceptable after removing `@page`.
7. Verify Astra header/footer, consent controls, floating widgets, and Elementor content remain unchanged.
8. Test unrelated WordPress pages for missing assets, console errors, and visual changes.

## 9. Unresolved issues

- WordPress and Elementor runtime behavior remains unverified.
- Supabase dashboard redirect allowlists remain unchanged and unverified.
- Browser PDF, dynamic import, CORS, and email behavior remains unverified.
- Large generated JavaScript chunks remain a performance consideration.

## 10. Final readiness assessment

# READY FOR STAGING TESTING

The justified low-risk corrections are implemented and validated locally. The result is not production-ready and must complete WordPress, Elementor, browser, authentication, PDF, CORS, and email testing before any production decision.

No commit or push was made.
