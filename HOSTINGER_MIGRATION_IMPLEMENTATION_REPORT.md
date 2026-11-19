# Hostinger Migration Implementation Report

**Date:** 2026-11-19  
**Branch:** `hostinger-migration`  
**Target:** `https://absstem.com/calculators/`

## Result

The approved calculator-side migration changes were implemented without modifying ROI formulas, Supabase backend code, database behavior, WordPress files, `.htaccess`, Supabase dashboard settings, packages, or deployment configuration.

TypeScript and ESLint now pass. The Vite production build remains blocked by a Windows/esbuild access-denied resolver failure while loading the Vite config; this was reproduced with both the normal config and a temporary JavaScript verification config. The existing `dist` directory was not overwritten.

The requested `roi_migration_to_mainWeb.txt` file was not present in the workspace. Implementation followed `FINAL_ROI_HOSTINGER_MIGRATION_IMPLEMENTATION_PLAN.md`, `ROI_CALCULATOR_HOSTINGER_MIGRATION_ANALYSIS.md`, and `ABSSTEM_WEBSITE_MIGRATION_AUDIT.md`.

## Files modified

| File | Changes |
|---|---|
| `index.html` | Removed stale `/vite.svg` favicon reference, which points to a missing root asset. |
| `src/App.tsx` | Added Vite-base-aware CSS variables for letterhead assets; added the genuinely used `isRecoveryMode` dependency to the auth effect. |
| `src/index.css` | Replaced root-absolute letterhead URLs with the CSS variables supplied by `App.tsx`. |
| `src/components/DownloadPdfButton.tsx` | Added base-aware asset resolution for explicit and fallback letterhead paths. |
| `src/components/cmc/Calculator1.tsx` | Made the explicit letterhead path base-aware; removed unused symbols and unsupported `style jsx global` usage. |
| `src/components/cmc/Calculator2.tsx` | Made the explicit letterhead path base-aware; removed unused symbols and unsupported `style jsx global` usage; completed the `useMemo` dependency list. |
| `src/components/ComparisonCharts.tsx` | Removed the unsupported `LineChart` `isAnimationActive` prop. |
| `src/components/PSAVsCylinders.tsx` | Removed unused import/constant only. |
| `src/components/PSAVsLiquid.tsx` | Removed unused import/dead local only. |
| `src/components/PSAVsPSADeoxo.tsx` | Removed unused imports, dead helpers, dead fixed-purity setters, dead props, and an unused handler. Fixed-purity behavior remains unchanged. |
| `src/components/SiteFooter.tsx` | Removed unused React import. |
| `src/components/SiteHeader.tsx` | Removed unused React import. |
| `src/components/StaticChartComponents.tsx` | Removed unused import and applied the existing `width` prop to the chart containers. |
| `src/types/only_nitrogen.ts` | Added the missing type-only `FlowData` import. |

## Exact migration changes

### Base-aware PDF and letterhead paths

`DownloadPdfButton.tsx` now resolves local asset paths against `import.meta.env.BASE_URL`. It preserves explicit `letterheadPath` values and the existing shield/non-shield fallback selection.

CMC report callers now pass:

```ts
`${import.meta.env.BASE_URL}absstem_shield_letterhead.jpg`
```

The print CSS uses `--letterhead-url` and `--shield-letterhead-url`, defined by the authenticated application shell using the Vite base. This supports both `/` for Vercel and `/calculators/` for Hostinger without duplicating assets or hardcoding the subdirectory throughout the application.

### Build/type fixes

Only unused/dead declarations, unsupported JSX style attributes, an invalid Recharts prop, a missing type import, and a genuinely missing hook dependency were changed. No calculation expression, displayed result, business rule, or report layout was intentionally changed.

### Authentication

No authentication flow rewrite was made. Existing URLs remain:

- Signup confirmation: `https://absstem.com/calculators/`
- Password recovery: `https://absstem.com/calculators/reset-password`
- Recovery success: `https://absstem.com/calculators/`
- Legacy Vercel pathname support: `/reset-password`

No Supabase settings, email templates, Edge Functions, or CORS allowlists were changed.

## Verification results

### TypeScript

**Pass.** Local `node_modules/.bin/tsc.cmd -b --pretty false` completed with exit code 0 after the fixes.

### ESLint

**Pass.** Local ESLint completed with exit code 0 using:

```text
eslint src --report-unused-disable-directives --max-warnings 0
```

### Production build

**Blocked by environment/toolchain failure.** The normal build command was run with `VITE_BASE_PATH=/calculators/`:

```text
npm run build
```

The failure occurs while Vite/esbuild loads the config:

```text
Cannot read directory "../../..": Access is denied.
failed to load config ... vite.config.ts
Error: The service was stopped
```

The same resolver failure occurred with a temporary JavaScript Vite config and a separate output directory, so it is not specific to the TypeScript config edits. The temporary config and output artifacts were removed. No existing `dist` content was overwritten.

### Existing generated artifact

The pre-existing `dist/index.html` still contains `/calculators/assets/...` paths and the existing letterhead files are present in `dist`. This is not treated as a fresh build result.

### Asset scan

The scan found no remaining application root-absolute font or letterhead asset references. The remaining `index.html` `/src/main.tsx` reference is the normal Vite source entry and is transformed during a successful production build. The remaining `/public/fonts/` occurrence is a comment only.

## Files intentionally not changed

- `vite.config.ts`: existing environment-controlled `VITE_BASE_PATH` support was preserved.
- `src/components/Login.tsx`: Hostinger auth callback URLs were already correct.
- `src/components/PasswordRecovery.tsx`: retained pending real Supabase recovery-email verification.
- `src/utils/supabaseClient.ts`: unchanged.
- `supabase/functions/send-calculation-email/index.ts`: unchanged.
- `vercel.json`: unchanged so the Vercel root deployment remains compatible.
- WordPress files and all `.htaccess` files: unchanged as explicitly required.
- `package.json` and `package-lock.json`: unchanged.

## Remaining unresolved issues

1. A fresh production bundle cannot be verified in this environment until the esbuild access-denied resolver problem is resolved or the build is run in a normal unrestricted Windows environment.
2. The direct Supabase recovery-link timing behavior is not verified. The current code relies on the SDK's default URL processing because `App.tsx` skips its manual hash branch in recovery mode.
3. Live Hostinger root and nested `.htaccess` rules still need to be added; they were intentionally not changed here.
4. Supabase Site URL, allowed redirect URLs, email templates, and actual confirmation/recovery email delivery still require dashboard/live testing.
5. The WordPress `calculators` page record, active theme/plugin state, live cache/CDN behavior, and production response headers remain external deployment checks.

## Required external configuration tasks

1. Build and upload the successful artifact contents to `public_html/calculators/`.
2. Add the root WordPress calculator exclusion before the WordPress catch-all.
3. Add the nested calculator SPA fallback `.htaccess`.
4. Configure/verify Supabase redirects:
   - `https://absstem.com/calculators/`
   - `https://absstem.com/calculators/reset-password`
5. Keep the old Vercel deployment and old redirect entries during the migration window.
6. Purge Hostinger/LiteSpeed/CDN caches after deployment.

## Tests still requiring live services

- Actual signup confirmation email.
- Actual forgot-password recovery email.
- Recovery-link session establishment and password update.
- Session persistence after browser refresh.
- Supabase profile/calculation writes and RLS behavior.
- Edge Function authorization, CORS, and Brevo email behavior.
- Live Hostinger direct nested-route refresh.
- WordPress page/admin/menu/footer compatibility.
- PDF letterhead loading and browser download on the deployed URL.

## Git diff summary

```text
14 tracked files modified
54 insertions
97 deletions
No package, backend, WordPress, Hostinger, or Supabase configuration changes
No commit or push performed
```

The working tree contains only the intended source modifications from this implementation, plus the previously supplied audit/report documents.
