# ROI Calculator — Hostinger Migration Analysis

**Audit date:** 2026-11-17  
**Repository:** `ROI_WRK`  
**Audited branch:** `hostinger-migration`  
**Target URL:** `https://absstem.com/calculators/`

## Executive conclusion

The application is a Vite/React/TypeScript single-page application. It does not use React Router. The application currently renders the calculator, login, and password-recovery views by inspecting `window.location.pathname`. Supabase is the backend for authentication, profiles, saved calculations, and the email Edge Function. PDF generation is client-side with `jspdf` and `html2canvas`.

The `hostinger-migration` branch contains useful, correctly scoped migration work:

- Vite has an environment-controlled `base` value.
- Font URLs in the main calculator and report components use `import.meta.env.BASE_URL`.
- Hostinger password-reset and signup-confirmation callbacks are present.
- The old Vercel recovery path remains accepted for transition compatibility.

The branch is **not deployment-ready as verified**. The most important findings are:

1. The current source does not pass TypeScript or lint checks.
2. The production build could not complete in this environment because esbuild hit a Windows access-denied resolution failure; this is an environment/tooling limitation, not proof that the source would build elsewhere.
3. PDF letterhead paths and related CSS use root-absolute URLs (`/letterhead...`, `/absstem...`). They are not covered by the migration branch's `base` edits and will resolve outside `/calculators/` after static deployment.
4. There is no `VITE_APP_URL`, no React Router, and no explicit `basename`; the application relies on pathname checks and server fallback behavior.
5. The direct recovery callback enters recovery mode before `App.tsx` runs its manual hash parser. Supabase's default URL detection may process the hash, but the timing and direct-refresh behavior were not verified with a real recovery email.
6. Hostinger must add a root rewrite exclusion before WordPress's catch-all and a nested SPA fallback. The supplied WordPress audit correctly states that the nested `.htaccess` alone is insufficient for `/calculators/reset-password`.

No source code was modified by this audit. The only new file is this report. The supplied `ABSSTEM_WEBSITE_MIGRATION_AUDIT.md` remains untracked, as it was already present as user-provided audit material.

## 1. Project architecture

### Entry point and rendering

- `src/main.tsx` creates the React root with `createRoot`, enables `StrictMode`, and imports `src/index.css`.
- `src/App.tsx` is the application shell and the only top-level view switch.
- `index.html` provides the `#root` mount point and the Vite module entry.

### Top-level application flow

`App.tsx` maintains the Supabase session, subscribes to `onAuthStateChange`, and renders:

- `Login` when no session exists.
- `PasswordRecovery` when the pathname is `/calculators/reset-password` or `/reset-password`.
- The authenticated calculator shell otherwise.

The authenticated shell exposes four new-PSA calculators and one existing-PSA/maintenance calculator:

| View | Component |
|---|---|
| PSA vs Liquid | `src/components/PSAVsLiquid.tsx` |
| PSA vs Cylinders | `src/components/PSAVsCylinders.tsx` |
| PSA vs Any PSA | `src/components/PSAVsAnyPSA.tsx` |
| PSA vs PSA + Deoxo | `src/components/PSAVsPSADeoxo.tsx` |
| Maintenance/CMC | `src/components/cmc/App.tsx`, `Calculator1.tsx`, `Calculator2.tsx` |

There is no URL route for calculator tabs. Tabs are local React state and therefore do not require additional server routes.

### Calculation modules

- `src/utils/calculations.ts`: core ROI calculations.
- `src/utils/liquidCalculations.ts`: liquid-vs-PSA calculations.
- `src/utils/cylinderCalculations.ts`: cylinder-vs-PSA calculations.
- `src/utils/deoxoCalculations.ts`: PSA/deoxo comparisons.
- `src/components/calculator.ts`: additional calculator calculation helper.
- `src/utils/conversions.ts`, `flowMatching.ts`, `formatting.ts`, and `formatters.ts`: shared conversions, matching, display formatting, and timestamps.
- `src/types/calculator.ts`, `src/components/types.ts`, and `src/types/index.ts`: calculation and component types/data.

### Charts, reports, and exports

- Charts use `recharts` and local static SVG chart components.
- `DownloadPdfButton.tsx` captures report DOM with `html2canvas`, composes an A4 PDF with `jspdf`, downloads it locally, inserts a row into Supabase `calculations`, and calls the `send-calculation-email` Edge Function.
- `ReportLayout.tsx` and `ReportLayoutShield.tsx` provide printable report layouts.
- `xlsx` is listed as a dependency, but no active source reference to an XLSX export was found in the audited application source. This should be confirmed against the intended product behavior.
- `react-to-print` and `resend` are listed dependencies, but no active use was found in the audited source. The active email path is the Supabase Edge Function using Brevo.

### Supabase integration

`src/utils/supabaseClient.ts` creates the client from:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

The frontend uses Supabase Auth, `profiles`, and `calculations`. The Edge Function uses authenticated Supabase access to read the user/profile, optionally send a Brevo email, and insert a `logs` row.

### Static assets

Public assets include fonts and letterhead images. The branch correctly migrated several font-face declarations to `import.meta.env.BASE_URL`, but not every asset reference has been migrated; see the asset findings below.

## 2. Git investigation

### Current state

- Current branch: `hostinger-migration`
- HEAD: `9f90273` — `now added main final chnages to this hostinger branch also`
- `origin/hostinger-migration` points to the same commit.
- `main` / `origin/main`: `977c569`
- Working tree change: untracked `ABSSTEM_WEBSITE_MIGRATION_AUDIT.md` only.
- No tracked source edits or uncommitted migration edits were found.

### Difference from `main`

`git diff main...HEAD` contains these tracked files:

| File | Migration change observed | Assessment |
|---|---|---|
| `vite.config.ts` | Environment-controlled Vite base | Correct direction; requires Hostinger build with `VITE_BASE_PATH=/calculators/`. |
| `src/App.tsx` | Hostinger recovery path, base-aware fonts, legacy Vercel recovery path | Useful, but recovery initialization is not fully proven. |
| `src/components/Login.tsx` | Hostinger reset and signup callback URLs, base-aware fonts | Correct target URLs for the new deployment. |
| `src/components/PSAVsLiquid.tsx` | Base-aware fonts | Correct. |
| `src/components/PSAVsPSADeoxo.tsx` | Base-aware fonts | Correct. |
| `src/components/ReportLayout.tsx` | Base-aware fonts | Correct. |
| `src/components/ReportLayoutShield.tsx` | Base-aware fonts | Correct. |
| `src/components/cmc/Calculator1.tsx` | Base-aware fonts | Correct intent, but existing `style jsx global` is not typed by this project. |
| `src/components/cmc/Calculator2.tsx` | Base-aware fonts | Same typing issue. |

The later branch commits also include calculation/UI changes unrelated to hosting. This audit does not assess whether those business changes are desired; they should not be conflated with Hostinger requirements.

### Existing Vercel configuration

`vercel.json` rewrites all Vercel requests to `/`. It is relevant to the old Vercel deployment only. It is not used by Hostinger and should be retained while the Vercel deployment remains a rollback/parallel environment.

## 3. Verification results

| Check | Result | Evidence / limitation |
|---|---|---|
| Source inventory | Verified | Repository and source files inspected. |
| TypeScript | Failing | `npx tsc -b --pretty false` reports unused symbols, a missing `FlowData` name, unsupported `style jsx` attributes, and a Recharts prop type error. |
| ESLint | Failing | Two warnings are promoted to failure by `--max-warnings 0`: missing `isRecoveryMode` dependency in `App.tsx`, and missing dependencies in `cmc/Calculator2.tsx`. |
| Vite production build | Not verified / environment failure | `npm run build` reached Vite but esbuild failed with access denied while resolving a parent directory and then stopped. It did not produce a fresh verified build. |
| Unit tests | Not available | No test script or test files were found in the package/source inventory. |
| Runtime homepage | Not tested | No live-browser or deployed Hostinger runtime was available in this audit. |
| Live Supabase Auth | Not tested | Requires a safe test account, real email delivery, and dashboard configuration. |
| Live Brevo email | Not tested | Requires authenticated runtime, Edge Function deployment, and configured secrets. |
| Static asset URLs | Partially verified | Source inspection found root-absolute letterhead paths that are incompatible with the subdirectory unless corrected. |

### Current functionality status

| Component | Status | Evidence | Issue |
|---|---|---|---|
| Application loading | Build verified, runtime unverified | Entry point and imports are present; existing `dist` has a `/calculators/assets/` build from an earlier build. | Current source build was not freshly verified; TypeScript fails. |
| Authentication | Partially working | Login, signup, signout, session restoration, and auth listener calls are present. | Live Supabase workflow not tested; callback allowlist and email templates are external. |
| ROI calculations | Build verified, runtime unverified | Calculation modules and calculator components are present. | TypeScript failures prevent a clean current build claim. |
| Supabase integration | Build verified, runtime unverified | Client and table/Auth calls are present. | Credentials/configuration and RLS cannot be validated locally. |
| PDF generation | Partially working | `jspdf`/`html2canvas` implementation exists. | Root-absolute letterhead paths will fail under `/calculators/`; browser capture/CORS not tested. |
| Export functionality | Partially working | PDF download is implemented; no active XLSX export was found. | Confirm whether “export” means only PDF or an expected spreadsheet export. |
| Email functionality | Build verified, runtime unverified | Frontend calls Edge Function; Edge Function calls Brevo. | CORS, auth, RLS, Edge Function deployment, and Brevo secrets not tested. |
| Routing | Partially working | Pathname checks cover two recovery paths. | No router; direct nested routes require correct Apache/WordPress fallback. |

## 4. URL and redirect inventory

No `VITE_APP_URL` variable exists in the supplied `.env` or source. The only frontend environment variable names found are `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Secret values are intentionally omitted here.

| Functionality | Current implementation | Current URL/path | Required new URL | Required change |
|---|---|---|---|---|
| Main calculator entry | Static app root; no router route | `/` on Vercel; target `/calculators/` | `https://absstem.com/calculators/` | Build with `VITE_BASE_PATH=/calculators/`; deploy `dist` contents into `public_html/calculators/`. |
| Login | `Login` rendered when no session | Current app root | `/calculators/` | No code route change; server must return the app shell. |
| Signup confirmation | `supabase.auth.signUp({ options.emailRedirectTo })` | Hardcoded `https://absstem.com/calculators/` | Same | Already target-correct; allowlist it in Supabase. |
| Forgot password | `resetPasswordForEmail({ redirectTo })` | Hardcoded `https://absstem.com/calculators/reset-password` | Same | Already target-correct; allowlist it in Supabase. |
| Recovery callback | Supabase client default URL handling plus manual hash logic in `App.tsx` | `/calculators/reset-password#access_token=...` expected for implicit/hash flow | Same | Verify with a real email. Do not assume PKCE/query handling from source alone. |
| Reset password | `PasswordRecovery` calls `updateUser({ password })` | `/calculators/reset-password` | Same | No target URL change; verify direct refresh and session timing. |
| Recovery success | `PasswordRecovery` signs out, then sets absolute location | `https://absstem.com/calculators/` | Same | Already target-correct. |
| Recovery cancel/back | `App.tsx` sets absolute-path location | `/calculators/` | Same | Already target-correct for Hostinger; legacy Vercel back behavior is not preserved. |
| Legacy Vercel recovery | `App.tsx` recognizes `/reset-password` | `https://returnoninvestmentmoduleforabsstem.vercel.app/reset-password` | Keep temporarily for old email links | Retain during transition; remove only after old links are intentionally expired/retired. |
| OAuth callback | No OAuth call or provider callback code found | None | None | No change identified. |
| Logout | `supabase.auth.signOut()` | No URL redirect in `App.tsx` | App remains at `/calculators/` | No code change identified. |
| Session restoration | `supabase.auth.getSession()` and `onAuthStateChange` | Current browser URL | Same | Runtime verification required. |
| Email/PDF Edge Function | Direct absolute Supabase function URL | `https://opsjzgbzwtocquwwraui.supabase.co/functions/v1/send-calculation-email` | Same | No Hostinger URL change; verify Edge Function CORS accepts origin `https://absstem.com`. |
| WordPress navigation | External anchors and WordPress sticky link | `/calculators/` and `https://absstem.com/...` | Same | Keep relative WordPress sticky link; static app does not inherit WordPress footer. |

Other external URLs are branding/navigation links to `absstem.com`, the WordPress logo, a Cloudflare image URL in metadata, Supabase, Brevo, and Deno/npm imports in the Edge Function. These are not frontend-hosting redirects.

## 5. Authentication flow analysis

### Login

`Login.tsx` calls `supabase.auth.signInWithPassword({ email, password })`. There is no explicit post-login redirect; the `onAuthStateChange` callback in `App.tsx` updates the session and causes the calculator shell to render.

### Signup and email confirmation

`Login.tsx` calls `supabase.auth.signUp` with profile metadata and `emailRedirectTo: 'https://absstem.com/calculators/'`. When a session is returned immediately, it upserts `profiles`. When email confirmation is required, it shows a confirmation message and returns the user to the login view.

The confirmation target is application-generated and already points to the target Hostinger URL. Supabase must permit that exact redirect. The source does not implement a separate confirmation route or explicit token exchange. The Supabase client is created with its defaults, so any confirmation link processing is delegated to the SDK/dashboard template behavior. It is not verified without a real confirmation email.

### Logout and session persistence

`App.tsx` calls `supabase.auth.signOut()`. Session restoration uses `supabase.auth.getSession()` and an `onAuthStateChange` subscription. No localStorage/sessionStorage, iframe, `postMessage`, or `document.referrer` dependency was found in the application source. Supabase's own client persistence behavior is therefore the relevant browser-storage dependency.

### Protected behavior

The calculator shell is effectively protected by `if (!session) return <Login />`. This is an in-app guard, not a server-side route guard. Direct requests to any path are served by the static shell if the server fallback is correct, then the app decides whether to show Login or the authenticated UI.

## 6. Forgot-password and reset-password flow

The implemented flow is:

1. User is on the login view and enters an email.
2. `handleForgotPassword` calls `supabase.auth.resetPasswordForEmail(email, { redirectTo: 'https://absstem.com/calculators/reset-password' })`.
3. Supabase generates the recovery email according to the project Auth settings/template.
4. The user opens the link. The expected callback is the Hostinger path with Supabase URL parameters, normally a hash for the implicit recovery flow or a query `code` for PKCE-style processing.
5. `App.tsx` determines `isRecoveryMode` from the pathname and immediately renders `PasswordRecovery`.
6. In recovery mode, the `App.tsx` effect returns before its manual hash parser. `PasswordRecovery` calls `supabase.auth.getSession()` and enables the form only if a session exists.
7. On submit, `PasswordRecovery` calls `supabase.auth.updateUser({ password })`.
8. It signs out, displays success, and redirects after two seconds to `https://absstem.com/calculators/`.

### Important recovery observation

The comment in `PasswordRecovery.tsx` says `App.tsx` parsed the hash and called `setSession` first, but the current `App.tsx` explicitly returns from its effect when `isRecoveryMode` is true. Therefore the manual parser is not executed on the direct Hostinger recovery path. The flow can still work if the Supabase client default `detectSessionInUrl` behavior processes the callback before `getSession()` resolves, but that is an SDK/runtime timing dependency and was not verified.

The code does not explicitly call:

- `exchangeCodeForSession`
- `setSession` from the recovery component
- `detectSessionInUrl` configuration
- a `PASSWORD_RECOVERY` event handler

`setSession` exists only in the non-recovery `App.tsx` hash branch. The client is created without explicit options, so default Supabase behavior must be confirmed for the project SDK version and actual email link format.

### Recovery risks to test, not rewrite speculatively

- Recovery page may render before SDK URL processing has established the session.
- A direct refresh after the recovery hash has been consumed may have no session and show “invalid or expired recovery link,” which is expected for some flows but must be tested.
- The source supports hash handling in the non-recovery effect, but does not explicitly handle a `?code=` query parameter.
- The target path requires both the root WordPress exclusion and nested SPA fallback; otherwise the recovery link can fail before React loads.

No recovery rewrite is recommended solely from static inspection. First run the real Supabase email-link test described below. If it fails, then make the smallest evidence-based initialization change.

## 7. Vite, assets, and Hostinger compatibility

### Current Vite behavior

`vite.config.ts` reads `process.env.VITE_BASE_PATH` and uses `/` by default. For Hostinger, it is intended to be built with:

```powershell
$env:VITE_BASE_PATH = '/calculators/'
npm run build
```

The existing `dist/index.html` shows `/calculators/assets/...`, which is evidence that a prior build used the intended base. It is not a fresh build verification for the current source.

### Correctly base-aware references

The branch changed font-face URLs in `App.tsx`, `Login.tsx`, calculator components, and report layouts to use `import.meta.env.BASE_URL`. This is appropriate for the subdirectory deployment.

### Remaining subdirectory issues

The following source references remain root-absolute and will request from the WordPress document root rather than the calculator directory:

| File | Current reference | Impact |
|---|---|---|
| `src/index.css` | `url('/letterhead.jpg.jpeg')` | Letterhead background request goes to `/letterhead.jpg.jpeg`. |
| `src/index.css` | `url('/absstem_shield_letterhead.jpg')` | Shield letterhead background request goes to root. |
| `src/components/DownloadPdfButton.tsx` | fallback `'/absstem_shield_letterhead.jpg'` and `'/letterhead.jpg.jpeg'` | PDF generation fetches the wrong location under Hostinger. |
| `src/components/cmc/Calculator1.tsx` | `letterheadPath="/absstem_shield_letterhead.jpg"` | Explicit PDF path is root-relative and wrong under `/calculators/`. |
| `src/components/cmc/Calculator2.tsx` | `letterheadPath="/absstem_shield_letterhead.jpg"` | Same issue. |
| `index.html` | favicon `href="/vite.svg"` | Root path; `public/vite.svg` is not present in the inventory. |

These are required Hostinger compatibility changes if those images/PDFs are expected to work. They are not general refactors: they are concrete subdirectory path defects. The exact fix should use Vite's base-aware URL mechanism or a build-time asset import, preserving the existing assets and behavior.

### Router and direct refresh

There is no BrowserRouter, HashRouter, `basename`, `Route`, or route definition. The only application-level path logic is:

- `/calculators/reset-password`
- `/reset-password`
- browser history replacement to `/calculators`
- absolute/relative redirects to `/calculators/`

Because this is a pathname-driven SPA, `/calculators/reset-password` must return the same `index.html` as `/calculators/` on a fresh request and refresh. The nested fallback must not rewrite real assets.

### Required Hostinger/WordPress routing

Based on the supplied website audit, add the following root exclusion before the WordPress catch-all, outside WordPress-managed markers:

```apache
# BEGIN ABSSTEM CALCULATOR STATIC APP
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteRule ^calculators(?:/|$) - [L]
</IfModule>
# END ABSSTEM CALCULATOR STATIC APP
```

Add `public_html/calculators/.htaccess`:

```apache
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
```

The root exclusion is required because `/calculators/reset-password` is not a physical file or directory and would otherwise be sent to WordPress before the nested fallback can help. Preserve existing WordPress, LiteSpeed, authorization, security, and upload-directory rules. Verify `Options -MultiViews` is permitted; omit only if Hostinger rejects it and route behavior is confirmed.

## 8. Environment variables

| Name | Purpose | Production need | Change needed |
|---|---|---|---|
| `VITE_SUPABASE_URL` | Browser Supabase project URL | Yes | No domain change; keep the existing project URL. |
| `VITE_SUPABASE_ANON_KEY` | Browser Supabase public/publishable key | Yes | No domain change; do not expose its value in reports. |
| `VITE_BASE_PATH` | Vite build-time base path in `vite.config.ts` | Yes for Hostinger build | Set to `/calculators/` for the Hostinger artifact. Do not set it globally if the same branch still builds the root-hosted Vercel artifact. |
| `VITE_APP_URL` | Not present | No current use | Do not add unless a specific code path is changed to consume it; it is not needed for the current explicit callback URLs. |

The Edge Function independently uses server-side secrets such as `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and Brevo variables. These are not frontend `.env` values and must remain configured in Supabase, not Hostinger. The report intentionally does not include secret values.

Do not use one new `VITE_APP_URL` for both the site origin and application base path unless code semantics are explicitly defined. A browser origin is `https://absstem.com`; the calculator application URL is `https://absstem.com/calculators/`; the recovery callback is `https://absstem.com/calculators/reset-password`.

## 9. Supabase configuration requirements

No database schema, RLS policy, Edge Function code, or Supabase project URL change is required merely because the frontend moves from Vercel to a subdirectory on the same origin.

### Auth URL Configuration

Verify the following in Supabase Authentication URL Configuration:

- **Site URL:** choose the canonical application URL used by the project. For this standalone calculator, the intended canonical URL is `https://absstem.com/calculators/`; confirm the dashboard accepts the path and that this matches the project's email-template behavior.
- **Allowed redirect URLs:**
  - `https://absstem.com/calculators/`
  - `https://absstem.com/calculators/reset-password`
  - approved localhost URLs used during development, if needed
  - the old Vercel callback URLs temporarily, if already-issued links or parallel operation must continue

Do not add broad wildcard redirects. Keep Supabase verification/action URLs as Supabase-managed URLs; they are not replaced with Hostinger URLs. Confirm email templates use the redirect supplied by the SDK rather than a hardcoded Vercel destination.

### CORS and Edge Function

`send-calculation-email` currently allows origins including `https://absstem.com` and the old Vercel origin. CORS compares the origin only, not the `/calculators/` path, so `https://absstem.com` is the correct origin for the new frontend. No `/calculators/` CORS entry should be added.

The function requires a Bearer token, Supabase user access, profiles/calculations/logs permissions, and Brevo environment secrets. Hostinger does not replace or host this function.

## 10. Vercel dependency inventory

| Dependency | Classification | Hostinger impact |
|---|---|---|
| `vercel.json` catch-all rewrite | Vercel hosting only | Not used by Hostinger; retain while old deployment is kept. |
| Hardcoded old Vercel recovery path in comments/legacy pathname support | Transitional frontend compatibility | Keep until old links are no longer needed; it is not the new callback target. |
| Old Vercel origin in Edge Function CORS | External service allowlist | Not required for Hostinger, but retaining it does not block the new origin. Remove only after old deployment is retired and tested. |
| Vercel environment variables | Not represented in this repository | Verify separately; do not assume they are available to Hostinger. |
| Serverless/backend functions | None found in the Vercel project files | Active email backend is Supabase Edge Functions, not Vercel. |
| Vercel analytics/rewrites | None found | No evidence of application dependence. |

Do not delete the Vercel deployment during the initial migration.

## 11. Feature impact assessment

- **ROI formulas and inputs:** no hosting-specific dependency found. Business logic is local TypeScript; runtime verification remains outstanding because the current source does not pass TypeScript.
- **Charts:** local `recharts`/SVG rendering; no Vercel dependency found.
- **PDF:** logic is local, but letterhead asset URLs must be made base-aware for Hostinger.
- **Saved calculations:** Supabase table call; same backend URL and auth token model.
- **Profile operations:** Supabase `profiles` upsert; same backend dependency.
- **Email reports:** Supabase Edge Function and Brevo; same backend dependency, with `https://absstem.com` already allowed by the current function CORS list.
- **Cookies/storage:** no direct app-level cookie, localStorage, or sessionStorage code found. Supabase client persistence still needs browser testing.
- **iframe/parent communication:** none found in the React application. The static application is suitable for direct hosting. WordPress theme iframe behavior does not automatically carry over.
- **WordPress shell:** the static directory will not inherit Astra header/footer, Forminator, CRM widget, cookie consent, analytics, Elementor, or Yoast output. This is an integration/product decision, not a React hosting failure.

## 12. Exact required change matrix

| File/configuration | Current status | Required change | Class | Risk |
|---|---|---|---|---|
| `vite.config.ts` | Base is configurable | Build Hostinger artifact with `VITE_BASE_PATH=/calculators/`. | A/C | High if omitted; assets load from root. |
| `src/index.css` | Root-absolute letterhead URLs | Make letterhead URLs base-aware. | A | Medium; affects PDF/visual report backgrounds. |
| `src/components/DownloadPdfButton.tsx` | Root-absolute fallback paths | Make fallback and explicit letterhead resolution base-aware. | A | Medium; PDF generation fails or omits letterhead. |
| `src/components/cmc/Calculator1.tsx` | Root-absolute explicit letterhead prop | Pass a base-aware path or resolve inside the PDF component. | A | Medium. |
| `src/components/cmc/Calculator2.tsx` | Root-absolute explicit letterhead prop | Same as Calculator1. | A | Medium. |
| `index.html` | Root favicon `/vite.svg`; missing public asset evidence | Replace with an existing asset and base-aware reference, or intentionally omit. | A/F | Low to medium; favicon only, but root request is incorrect. |
| `src/App.tsx` | Manual pathname routing and recovery hash logic | No change before live recovery test. If test fails, fix the smallest initialization issue. | B/C | High if changed without evidence. |
| `src/components/Login.tsx` | Target callbacks already hardcoded correctly | No change required; verify Supabase allowlist/templates. | B/F | Low. |
| `src/components/PasswordRecovery.tsx` | Uses `getSession`, `updateUser`, signout, absolute target redirect | No change before live recovery test. | B/F | High if rewritten unnecessarily. |
| `supabase/functions/send-calculation-email/index.ts` | CORS includes `https://absstem.com` and old Vercel | No change required for Hostinger; optionally remove old Vercel only after retirement. | D/F | Medium if old client is cut off. |
| WordPress root `.htaccess` | WordPress catch-all | Add calculator exclusion before WordPress block. | A/D | High if ordering is wrong. |
| `public_html/calculators/.htaccess` | Does not exist in repository/site audit | Add SPA fallback preserving real files/directories. | A/C | High for nested route refresh. |
| Supabase Auth dashboard | External state | Set canonical Site URL and exact allowed redirects. | D | High for email flows. |
| WordPress `calculators` page | Database state not available | Retain unchanged for rollback; verify live content and slug. | D/F | High if deleted prematurely. |
| Vercel deployment | Existing deployment | Keep during rollout. | F | Low. |

## 13. Deployment procedure and test plan

### Local/build checks

- Resolve the current TypeScript errors and lint failures, or document an approved baseline exception before deployment.
- Run a clean production build with `VITE_BASE_PATH=/calculators/`.
- Inspect generated `dist/index.html` for `/calculators/assets/` paths.
- Confirm every generated JS/CSS/font/image request is present under `dist` and has a subdirectory-safe URL.
- Do not overwrite the existing `dist` as a substitute for a fresh successful build; the checked-in/generated directory is not proof of the current source state.
- Run the PDF export scripts only after a local server is available; they require a browser URL and currently default to `http://localhost:5174/`.

### Hostinger/WordPress checks

- Confirm the actual document root is the WordPress `public_html` root.
- Upload the contents of the build output into `public_html/calculators/`.
- Add the root exclusion before the WordPress catch-all.
- Add the nested calculator `.htaccess`.
- Confirm `/calculators/` serves React and not the old WordPress page HTML.
- Confirm `/calculators/reset-password` serves the React shell on a fresh request and browser refresh.
- Confirm assets, fonts, favicon, letterheads, and source maps if deployed return 200 with correct MIME types.
- Purge Hostinger/LiteSpeed/CDN caches and repeat the checks uncached and normally cached.
- Confirm ordinary WordPress pages, `/wp-admin/`, login, menus, footer links, and the sticky ROI link continue to work.
- Retain the old WordPress calculator page/database data for rollback.

### Authentication tests using real links

Use a non-production test account and actual delivered emails:

1. Open the calculator homepage.
2. Sign up with a test address.
3. Open the actual confirmation email link.
4. Confirm the link returns to `https://absstem.com/calculators/` and the session behavior is correct.
5. Log in, refresh, and verify session persistence.
6. Log out and confirm the login view returns.
7. Request forgot password from the login view.
8. Open the actual recovery email link; do not manually type the reset URL.
9. Confirm the browser lands at `/calculators/reset-password` with the expected Supabase parameters.
10. Confirm the reset view waits for/obtains a recovery session and enables the form.
11. Set a new password and verify success redirect to `/calculators/`.
12. Log in with the new password.
13. Test an expired or reused recovery link and confirm safe error feedback.

### Calculator and export tests

- Enter known values in each of the five calculator views and compare outputs with the current accepted Vercel deployment.
- Verify tabs, charts, input validation, and mobile layout.
- Generate a PDF for every calculator/report type.
- Confirm letterhead images appear in PDFs and are loaded from `/calculators/`-correct paths.
- Confirm browser download succeeds.
- Confirm `calculations` rows are written for authenticated users.
- Confirm Edge Function email behavior for both `@absstem.com` and non-company test accounts according to the current business rule.
- Confirm the Edge Function response and browser console have no CORS/auth errors.

## 14. Risks and unresolved questions

1. The current clean build status is unknown because TypeScript fails and the sandbox build hit an esbuild access error.
2. The Supabase Auth dashboard Site URL, redirect allowlist, email templates, and actual recovery link format are not available in the repository.
3. The recovery implementation's direct callback timing is unverified and should be tested before changing it.
4. Hostinger's actual web server, `.htaccess` support, cache/CDN behavior, document root, and security headers are unknown.
5. The live WordPress database/page record for `calculators` was not supplied; the old page may still be a database-backed route and must be retained.
6. Root-absolute letterhead and CSS asset paths are concrete migration defects for PDF/report behavior.
7. The current `index.html` references `/vite.svg`, but no matching public asset was found.
8. No active spreadsheet export implementation was found despite `xlsx` being a dependency; product expectations should be confirmed.
9. The static app will not receive WordPress global widgets, analytics, cookie consent, or lead-capture markup. Confirm whether those are required on the calculator page.

## Final recommendation

Proceed with a controlled static-directory migration, but do not declare the current branch production-ready yet. Preserve the existing formulas, UI, Supabase backend, Edge Function, WordPress page, and Vercel deployment. The minimum evidence-based work before deployment is:

1. Resolve or explicitly disposition the existing TypeScript/lint failures.
2. Produce and inspect a fresh `/calculators/`-based build.
3. Correct the identified root-absolute letterhead/PDF asset paths and favicon reference.
4. Add the WordPress root exclusion and nested SPA fallback in Hostinger.
5. Configure and verify exact Supabase redirect URLs.
6. Run the real signup-confirmation and forgot-password email-link tests.
7. Validate PDF, saved-calculation, Edge Function, and Brevo behavior on the live Hostinger URL.

No database, formula, UI redesign, authentication rewrite, or backend rewrite is justified by this audit.
