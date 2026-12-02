# Final ROI Calculator + ABSSTEM Hostinger Migration Implementation Plan

**Status:** Analysis and implementation plan only  
**Prepared:** 2026-11-19  
**Repository branch:** `hostinger-migration`  
**Target URL:** `https://absstem.com/calculators/`  
**Target directory:** `public_html/calculators/`

This document is the implementation source of truth for moving the existing calculator from Vercel to direct static hosting inside the existing ABSSTEM WordPress document root. It combines and corrects the findings in `ABSSTEM_WEBSITE_MIGRATION_AUDIT.md` and `ROI_CALCULATOR_HOSTINGER_MIGRATION_ANALYSIS.md` after rechecking the current repository source.

No application source, package, Supabase project, WordPress site, Hostinger configuration, or deployment was modified while preparing this plan.

## 1. Executive decision

Proceed with a controlled static-directory migration, but do not deploy the current branch unchanged.

The migration design is compatible with the existing application and backend:

- React remains a direct static application, not an iframe.
- Supabase remains the authentication/database/Edge Function backend.
- WordPress remains PHP-based and continues to own all paths outside `/calculators/`.
- The existing Vercel deployment remains available during rollout and rollback.
- Existing formulas, UI, user data, database schema, and backend functions remain unchanged.

The minimum required work before deployment is:

1. Resolve or formally disposition the current TypeScript and lint failures.
2. Make the remaining root-absolute calculator asset paths base-aware.
3. Produce and inspect a fresh build with `VITE_BASE_PATH=/calculators/`.
4. Add the Hostinger root rewrite exclusion and nested SPA fallback.
5. Configure exact Supabase redirect URLs.
6. Test actual signup and password-recovery email links.
7. Validate PDF, saved calculations, Edge Function email, and WordPress compatibility on the live Hostinger URL.

## 2. Verified architecture

### Application entry and views

- `src/main.tsx` mounts `src/App.tsx` with React `StrictMode`.
- `index.html` provides `#root` and the Vite entry module.
- `src/App.tsx` owns session state, authentication-state subscription, calculator tab state, and top-level view selection.
- There is no `react-router`, `BrowserRouter`, `HashRouter`, `Routes`, `Route`, or `basename` in `package.json` or `src`.
- Application routing is pathname-based:
  - `/calculators/reset-password` → recovery view.
  - `/reset-password` → legacy Vercel recovery view.
  - all other paths → login or authenticated calculator shell.

### Calculator modules

| Product view | Source |
|---|---|
| PSA vs Liquid | `src/components/PSAVsLiquid.tsx` and `src/utils/liquidCalculations.ts` |
| PSA vs Cylinders | `src/components/PSAVsCylinders.tsx` and `src/utils/cylinderCalculations.ts` |
| PSA vs Any PSA | `src/components/PSAVsAnyPSA.tsx` and `src/components/calculator.ts` |
| PSA vs PSA + Deoxo | `src/components/PSAVsPSADeoxo.tsx` and `src/utils/deoxoCalculations.ts` |
| Maintenance/CMC | `src/components/cmc/App.tsx`, `Calculator1.tsx`, and `Calculator2.tsx` |

Shared data, conversion, matching, formatting, chart, and report components are local to the bundle. No calculator formula calls Vercel or WordPress.

### Authentication and backend

- `src/utils/supabaseClient.ts` creates the browser client from `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- Login uses `supabase.auth.signInWithPassword`.
- Signup uses `supabase.auth.signUp`, passes profile metadata, and may upsert `profiles`.
- Forgot password uses `supabase.auth.resetPasswordForEmail`.
- Password reset uses `supabase.auth.updateUser({ password })`.
- Logout uses `supabase.auth.signOut`.
- Session restoration uses `getSession` and `onAuthStateChange`.
- Saved calculations are inserted into `calculations`.
- PDF email requests call the deployed Supabase Edge Function directly.
- `supabase/functions/send-calculation-email/index.ts` validates the bearer token, reads profile data, optionally sends Brevo mail, and inserts a `logs` record.

### Reports, PDF, and email

`DownloadPdfButton.tsx` uses `html2canvas` and `jspdf`, downloads a local PDF, saves calculation metadata, and calls:

`https://opsjzgbzwtocquwwraui.supabase.co/functions/v1/send-calculation-email`

The active email path is Supabase Edge Functions + Brevo. No active source use of `resend`, `xlsx`, or `react-to-print` was found, although those packages remain listed dependencies. Confirm whether spreadsheet export is an intended feature before claiming it is supported.

## 3. Repository and branch state

- Current branch: `hostinger-migration`.
- HEAD and `origin/hostinger-migration`: `9f90273`.
- `main` / `origin/main`: `977c569`.
- Existing Vercel configuration: `vercel.json` rewrites all Vercel requests to `/`.
- Current tracked source is unchanged by this analysis.
- The two audit reports are untracked working-tree documents, as is this plan.
- No source reset, branch switch, package install, or deployment was performed.

The branch's migration-specific changes are appropriate in principle:

- `vite.config.ts` supports a build-time base path.
- Font declarations were changed in several components to use `import.meta.env.BASE_URL`.
- Hostinger recovery and signup callback URLs were added.
- Legacy Vercel recovery pathname support was retained.

Unrelated calculator/UI changes in the branch must not be treated as Hostinger requirements.

## 4. Corrections to the earlier reports

### Correction 1: current build is not verified

The earlier report used the label “Build verified, runtime unverified” for some components because an existing `dist` directory contained `/calculators/assets/` output. That is not a fresh build of the current source.

Actual verification found:

- `npx tsc -b --pretty false` fails with unused symbols, missing `FlowData`, unsupported `style jsx` attributes, and a Recharts prop type error.
- `npm run lint` fails because two warnings are promoted to errors by `--max-warnings 0`.
- `npm run build` does not complete. After the TypeScript stage, Vite/esbuild encountered a Windows access-denied directory-resolution error and stopped.

Therefore the current status is **not clean-build verified**. The existing `dist` directory is evidence of an earlier artifact only.

### Correction 2: root-absolute assets are confirmed defects

The earlier reports identified these paths; source verification confirms them:

- `src/index.css:97` → `/letterhead.jpg.jpeg`.
- `src/index.css:109` → `/absstem_shield_letterhead.jpg`.
- `src/components/DownloadPdfButton.tsx:42` → root-absolute fallback paths.
- `src/components/cmc/Calculator1.tsx:423` → `/absstem_shield_letterhead.jpg`.
- `src/components/cmc/Calculator2.tsx:323` → `/absstem_shield_letterhead.jpg`.
- `index.html:5` → `/vite.svg`, while no `public/vite.svg` exists.

These are genuine `/calculators/` compatibility problems, not merely unverified risks.

### Correction 3: recovery concern remains unverified, not proven broken

`App.tsx` returns early from its effect when recovery mode is active, while `PasswordRecovery.tsx` comments that `App.tsx` already parsed the hash. The comment and control flow do not match.

However, the Supabase client defaults may process the URL automatically. Without a real recovery email, this is not enough evidence to rewrite the flow. Treat it as a required live test and a conditional code fix only if the test fails.

### Scope distinction for WordPress evidence

The WordPress audit inspected a supplied WordPress filesystem, not this React repository. The WordPress root `.htaccess`, live database, hPanel, active theme settings, page content, and production headers are therefore external evidence/unknowns, not files that can be safely edited from this workspace.

## 5. Required implementation plan — calculator source

Only the following source changes are justified by the verified migration findings. Preserve all calculation formulas, UI, component behavior, Supabase calls, and business rules.

### 5.1 Fix base-relative letterhead and report assets

| File | Current implementation | Required implementation | Dependencies | Test | Risk |
|---|---|---|---|---|---|
| `src/index.css` | Uses `url('/letterhead.jpg.jpeg')` and `url('/absstem_shield_letterhead.jpg')`. | Resolve these assets through the Vite base path or an equivalent build-time asset URL. | Existing files in `public/`; Vite base. | Inspect generated CSS and load print/report views under `/calculators/`. | Medium; incorrect change affects report backgrounds. |
| `src/components/DownloadPdfButton.tsx` | Fallback `resolvedLetterheadPath` starts with `/`. | Resolve fallback paths relative to `import.meta.env.BASE_URL` or use imported/public base-aware assets. Preserve the current heuristic and explicit prop behavior. | Existing public letterheads. | Generate each PDF under local `/calculators/` preview and live Hostinger. | Medium; PDF can fail if fetch path is wrong. |
| `src/components/cmc/Calculator1.tsx` | Passes `letterheadPath="/absstem_shield_letterhead.jpg"`. | Pass a base-aware path, or centralize path resolution in `DownloadPdfButton`. | Same asset. | CMC calculator 1 PDF and browser network log. | Low to medium. |
| `src/components/cmc/Calculator2.tsx` | Same root-absolute prop. | Same base-aware treatment. | Same asset. | CMC calculator 2 PDF and browser network log. | Low to medium. |
| `index.html` | Favicon points to `/vite.svg`; file is absent from `public/`. | Use an existing logo asset with a base-safe URL, or intentionally remove the stale favicon link. Do not invent a new design asset. | Existing `src/assets/absstem-logo.svg` or public asset. | Request favicon on `/calculators/`; verify 200 or intentional absence. | Low. |

Do not solve these by copying duplicate files into the WordPress root. The application must resolve its own assets inside `/calculators/`.

### 5.2 Build and type/lint readiness

The following are existing code-quality/build defects. They are not necessarily caused by Hostinger, but the deployment build cannot be accepted until they are resolved or explicitly waived:

- `src/components/cmc/Calculator1.tsx`: unused imports/locals and unsupported `style jsx global` typing.
- `src/components/cmc/Calculator2.tsx`: unused imports/locals and unsupported `style jsx global` typing.
- `src/components/ComparisonCharts.tsx`: Recharts `isAnimationActive` type mismatch.
- `src/components/PSAVsCylinders.tsx`: unused `DollarSign` and `LARGE_FLOW_THRESHOLD`.
- `src/components/PSAVsLiquid.tsx`: unused `DollarSign` and `breakEvenYearLabel`.
- `src/components/PSAVsPSADeoxo.tsx`: unused imports/variables/parameters.
- `src/components/SiteFooter.tsx`, `SiteHeader.tsx`, and `StaticChartComponents.tsx`: unused imports/props.
- `src/types/only_nitrogen.ts`: missing `FlowData` declaration/import.
- `src/App.tsx`: missing `isRecoveryMode` dependency warning.
- `src/components/cmc/Calculator2.tsx`: missing `useMemo` dependencies warning.

These should be fixed minimally, without changing formulas or output. If the team intentionally accepts them, the deployment record must state that the build was not clean and provide a tested artifact; an unverified artifact is not acceptable for this migration.

## 6. Environment configuration

### Frontend variables

| Variable | Current purpose | Hostinger value/handling |
|---|---|---|
| `VITE_SUPABASE_URL` | Browser Supabase project URL | Keep the existing project URL. Do not expose its value in reports. |
| `VITE_SUPABASE_ANON_KEY` | Browser publishable/anon key | Keep the existing key. Do not expose its value in reports. |
| `VITE_BASE_PATH` | Read by `vite.config.ts` at build time | Set to `/calculators/` for the Hostinger build. |
| `VITE_APP_URL` | Not present and not used | Do not add unless a specific implementation change needs it. |

Build command in PowerShell:

~~~powershell
$env:VITE_BASE_PATH = '/calculators/'
npm run build
~~~

The Vercel artifact can continue to use the default `/` base. Do not accidentally reuse a `/calculators/` artifact at the Vercel root.

### Backend variables

The Edge Function's `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and Brevo variables remain Supabase-side secrets. Do not move them into Hostinger frontend files or expose them in this plan.

## 7. Required Hostinger and Apache configuration

### Deployment directory

Upload the **contents** of the successfully built `dist` directory to:

~~~text
public_html/
  .htaccess
  index.php
  wp-admin/
  wp-content/
  wp-includes/
  calculators/
    index.html
    assets/
    fonts/
    letterhead.jpg.jpeg
    absstem_shield_letterhead.jpg
    .htaccess
~~~

Do not upload the workspace's `src`, `node_modules`, `.env`, or Supabase secrets.

### Root WordPress `.htaccess`

Add this block before `# BEGIN WordPress`, outside WordPress-managed markers:

~~~apache
# BEGIN ABSSTEM CALCULATOR STATIC APP
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteRule ^calculators(?:/|$) - [L]
</IfModule>
# END ABSSTEM CALCULATOR STATIC APP
~~~

Preserve the existing `HTTP_AUTHORIZATION` rule, `RewriteBase /`, `index.php` bypass, WordPress fallback, LiteSpeed block, and security rules. Do not use `[END]` for this exclusion if nested calculator rules must run.

### Nested `public_html/calculators/.htaccess`

Add:

~~~apache
Options -MultiViews
DirectoryIndex index.html

<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteBase /calculators/

    RewriteCond %{REQUEST_FILENAME} -f [OR]
    RewriteCond %{REQUEST_FILENAME} -d
    RewriteRule ^ - [L]

    RewriteRule ^ index.html [L]
</IfModule>
~~~

The root exclusion is essential. With only the nested rule, `/calculators/reset-password` can be intercepted by the root WordPress catch-all before the request reaches the calculator directory.

If Hostinger rejects `Options -MultiViews`, remove only that directive after confirming direct nested-route behavior. Do not modify unrelated WordPress rules.

### Cache and server checks

Before deployment verify the actual document root, server type, `.htaccess` override support, and Hostinger/LiteSpeed/CDN behavior. After deployment:

- Purge Hostinger/LiteSpeed/CDN caches.
- Test with cache bypassed and with normal cache enabled.
- Keep `index.html` from being cached so aggressively that releases are hidden.
- Allow long-lived caching for fingerprinted assets if the host policy supports it.
- Inspect response headers for CSP, `connect-src`, `script-src`, font/image restrictions, and redirects.

## 8. WordPress compatibility requirements

The supplied website audit found:

- WordPress core and Astra/child-theme files.
- A generic `[iframe]` shortcode.
- A global sticky ROI link to `/calculators/`.
- Existing root WordPress fallback rules.
- No physical calculator directory in the supplied website filesystem.

The static directory will bypass WordPress rendering. Therefore the calculator will not automatically receive Astra header/footer, Elementor markup, Yoast metadata, Forminator, CRM widgets, cookie consent, analytics, or WordPress PHP authentication behavior.

Before deployment, verify in WordPress Admin or a sanitized database export:

- Whether a `calculators` page exists, its slug, page ID, template, and content.
- Whether the current page uses the iframe shortcode or an Elementor widget.
- Whether the old page has SEO canonical/sitemap metadata.
- Whether the old page is needed for rollback.
- Whether `/calculators/reset-password` has any existing WordPress meaning.

Do not delete, rename, or overwrite the old WordPress page during the first deployment. A physical directory takes precedence for public requests while leaving the database row available for rollback.

The existing site-wide sticky link should remain unchanged because `/calculators/` is still the desired destination. The static calculator itself will not emit the WordPress footer sticky widget.

## 9. Supabase Auth and redirect configuration

### Code-confirmed callback URLs

Current source contains:

- Forgot password: `https://absstem.com/calculators/reset-password`.
- Signup confirmation: `https://absstem.com/calculators/`.
- Recovery success redirect: `https://absstem.com/calculators/`.
- Recovery cancel redirect: `/calculators/`.
- Legacy recovery pathname: `/reset-password` for old Vercel links.

### Dashboard configuration

Configure/verify the Supabase Authentication URL settings:

**Canonical Site URL**

Use `https://absstem.com/calculators/` as the intended calculator application URL if the project dashboard accepts the path and the email templates are designed around it. Verify the resulting link behavior rather than assuming the Site URL alone controls every callback.

**Allowed redirect URLs**

At minimum:

~~~text
https://absstem.com/calculators/
https://absstem.com/calculators/reset-password
~~~

Keep approved localhost callback URLs only if used for development. Retain old Vercel callback URLs temporarily if already-issued links or parallel Vercel operation must continue. Do not add broad wildcards.

Supabase-managed verification/action URLs remain Supabase URLs. They are not replaced with Hostinger URLs. Check email templates for hardcoded Vercel destinations.

### Recovery flow and conditional code decision

The current flow is:

1. Login view calls `resetPasswordForEmail` with the Hostinger recovery URL.
2. Supabase sends the recovery email.
3. The link opens `/calculators/reset-password` with SDK parameters.
4. `App.tsx` renders `PasswordRecovery` based on pathname.
5. `PasswordRecovery` calls `getSession` and enables reset only with a session.
6. `updateUser({ password })` updates the password.
7. The app signs out and redirects to `/calculators/`.

The code does not explicitly call `exchangeCodeForSession`, `PASSWORD_RECOVERY`, or `detectSessionInUrl`. `App.tsx`'s manual hash parser is skipped in recovery mode. This is a verified inconsistency, but not yet a proven production defect because the Supabase client defaults may process the URL automatically.

Do not rewrite this flow before testing an actual delivered recovery email. If the session is unavailable on the recovery page, make the smallest evidence-based change to wait for/handle the SDK auth event or explicit callback format. Test both the actual link format and refresh behavior.

## 10. Edge Function, CORS, and backend compatibility

`send-calculation-email/index.ts` currently allows the browser origins:

- local development origins.
- `https://absstem.com`.
- the old Vercel origin.

CORS checks the origin, not the path. The Hostinger calculator's browser origin is `https://absstem.com`, so no `/calculators/` CORS entry is required.

No database schema, RLS, Edge Function, Supabase URL, or Brevo configuration change is justified merely by moving the frontend into a subdirectory on the same HTTPS origin.

Keep the old Vercel CORS origin until the Vercel deployment and old links are intentionally retired. Remove it only as a separate cleanup after acceptance testing.

## 11. Ordered implementation sequence

### Phase 0 — Preserve and record

1. Keep the current Vercel deployment live.
2. Record the current live calculator URL, response behavior, and accepted ROI outputs.
3. Back up the active WordPress `.htaccess` and record its exact content.
4. Record the WordPress `calculators` page ID, slug, content, template, SEO state, and rollback procedure.
5. Confirm the Hostinger document root and backup/restore method.

### Phase 1 — Prepare the calculator artifact

1. Make only the base-aware asset fixes listed in Section 5.1.
2. Resolve or document the existing TypeScript/lint defects listed in Section 5.2.
3. Build with `VITE_BASE_PATH=/calculators/`.
4. Inspect `dist/index.html`, generated CSS, and generated asset URLs.
5. Serve the build locally under a `/calculators/` path or equivalent static-server mapping.
6. Confirm direct `/calculators/` and `/calculators/reset-password` shell loading locally.

### Phase 2 — Prepare external configuration

1. Configure/verify Supabase Site URL and exact redirect allowlist.
2. Verify Auth email templates do not hardcode Vercel.
3. Verify Edge Function deployment and CORS still include `https://absstem.com`.
4. Do not change database schema, RLS, backend functions, or user records.

### Phase 3 — Deploy to Hostinger

1. Create `public_html/calculators/`.
2. Upload the fresh build output contents.
3. Add the root calculator exclusion before the WordPress block.
4. Add the nested calculator `.htaccess`.
5. Purge Hostinger/LiteSpeed/CDN caches.
6. Test static shell, assets, and nested route before enabling user traffic.

### Phase 4 — Acceptance and cutover

1. Run the full acceptance checklist in Section 12.
2. Test real signup confirmation and recovery emails.
3. Compare calculator outputs and PDFs against the current Vercel deployment.
4. Confirm normal WordPress pages and admin remain functional.
5. Keep Vercel and old WordPress content available through the rollback window.

## 12. Testing and acceptance criteria

### Tests that can be performed locally

- TypeScript build check.
- ESLint check.
- Vite production build with `/calculators/` base.
- Generated asset-path inspection.
- Static local shell loading.
- Direct nested-route fallback using a local web server.
- Login form rendering and protected-shell behavior with mocked/unavailable backend limitations clearly recorded.
- ROI formulas using known input/output cases.
- Chart rendering.
- PDF generation after local server startup.
- Letterhead fetch and PDF rendering after asset path corrections.
- Mobile layout at representative viewport sizes.

### Tests requiring Hostinger

- `/calculators/` returns React, not WordPress HTML.
- `/calculators/reset-password` direct request and browser refresh return React shell.
- Root WordPress pages, `/wp-admin/`, menus, login, and existing forms remain functional.
- Hostinger/LiteSpeed/CDN cache behavior.
- Actual HTTPS origin and response headers.
- Favicon, fonts, letterheads, JS, CSS, and images return 200 with correct MIME types.
- WordPress sticky ROI link opens the static application.

### Tests requiring live Supabase/email services

- Login with a valid test account.
- Signup and actual confirmation email.
- Forgot password and actual recovery email.
- Recovery link opening with its real hash/query parameters.
- Password update and post-reset login.
- Expired/reused link error handling.
- Session persistence and refresh.
- Saved `calculations` insert.
- Profile upsert.
- Edge Function authorization and CORS.
- Brevo email behavior for the intended company/non-company rules.

### Acceptance checklist

#### Hosting and routing

- [ ] Homepage loads at `https://absstem.com/calculators/`.
- [ ] No iframe is used.
- [ ] Browser network requests use `/calculators/`-safe asset URLs.
- [ ] Assets, fonts, favicon, and letterheads load.
- [ ] `/calculators/reset-password` loads directly.
- [ ] Browser refresh on `/calculators/reset-password` remains in the React app.
- [ ] Unknown `/calculators/...` paths follow the agreed SPA fallback behavior.

#### Authentication

- [ ] Login works.
- [ ] Signup succeeds.
- [ ] Actual confirmation email returns to the target app.
- [ ] Logout returns to login state.
- [ ] Session survives refresh.
- [ ] Forgot-password email is delivered.
- [ ] Actual recovery link opens the target recovery route.
- [ ] Recovery session is available before enabling reset.
- [ ] Password update succeeds.
- [ ] Post-reset redirect goes to `/calculators/`.
- [ ] Expired/reused links show safe error feedback.

#### Calculator and exports

- [ ] All calculator tabs render.
- [ ] Known ROI outputs match the accepted Vercel deployment.
- [ ] Input validation works.
- [ ] Charts render.
- [ ] PDFs generate for all report types.
- [ ] Letterheads appear in PDFs.
- [ ] Browser downloads work.
- [ ] Saved calculation rows are created.
- [ ] Email report/notification behavior is confirmed.
- [ ] Any promised XLSX export is separately verified; no active implementation was found in source.
- [ ] Mobile layout is acceptable.

#### WordPress

- [ ] Existing homepage and representative pages remain HTTP 200.
- [ ] `/wp-admin/` and admin assets remain accessible.
- [ ] Existing WordPress page content remains available in Admin for rollback.
- [ ] Sticky ROI link points to `/calculators/`.
- [ ] No unwanted WordPress HTML appears inside the static calculator.
- [ ] SEO/canonical/sitemap behavior is reviewed.
- [ ] Cache purge and post-purge behavior are confirmed.

## 13. Rollback procedure

Rollback must preserve the old WordPress page and the Vercel deployment.

1. Stop directing acceptance traffic to the static calculator if necessary.
2. Remove or rename only the newly deployed `public_html/calculators/` directory.
3. Remove the manually added root calculator exclusion from the active root `.htaccess`.
4. Restore the verified pre-deployment root `.htaccess` if needed.
5. Purge Hostinger/LiteSpeed/CDN caches.
6. Confirm `/calculators/` is again handled by WordPress and the old page/iframe is available.
7. Keep the Vercel application and Supabase redirect entries until the failure is diagnosed and the rollback window ends.

Do not delete the WordPress page, database rows, Supabase users, calculations, or Vercel deployment as part of rollback.

## 14. Outstanding questions requiring external confirmation

1. What is the actual Hostinger document root and web server (Apache, LiteSpeed, or proxy combination)?
2. Are the proposed `.htaccess` directives permitted by the active Hostinger plan?
3. Does Hostinger or a security/cache plugin rewrite the root `.htaccess` automatically?
4. What is the live WordPress `calculators` page ID, content, template, and SEO state?
5. Is the calculator expected to have WordPress analytics, cookie consent, CRM, Forminator, or shared footer behavior, or is standalone React sufficient?
6. What exact Supabase Auth email-link format is generated for this project: hash tokens, PKCE `code`, or another flow?
7. Does the Supabase dashboard accept `https://absstem.com/calculators/` as Site URL, and are the email templates using `{{ .RedirectTo }}` correctly?
8. Are the current TypeScript/lint failures known baselines or must the branch be clean before deployment?
9. Is spreadsheet export a required product feature, given that `xlsx` is installed but not actively referenced?
10. What non-production test accounts and email inboxes are approved for live authentication testing?

## Final implementation rule

Do not redesign or rebuild the calculator. Do not change formulas, UI, database schema, backend functions, or user data. Implement only the base-path asset corrections, build-readiness fixes, Hostinger/WordPress routing configuration, exact Supabase redirect configuration, and evidence-based recovery adjustment if the real email-link test proves one is necessary.


