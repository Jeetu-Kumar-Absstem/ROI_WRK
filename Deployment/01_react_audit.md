# ABSSTEM ROI — WordPress Integration Readiness

**Investigation date:** 2026-11-25  
**Target:** `https://absstem.com/calculators/`  
**Scope:** Read-only investigation of the React workspace, migration changes, and supplied WordPress technical audit.  
**Changes made:** This report only. No application source, configuration, `dist`, WordPress, Supabase, package, or `.htaccess` file was modified.

## Executive conclusion

The current application is a Vite-built standalone SPA. It mounts `<App />` into a document-level `#root`, owns its own header and footer, uses pathname checks rather than React Router, and expects Vite to produce a complete HTML document. That architecture is suitable for the previous standalone/Hostinger model but is not yet ready for a WordPress-owned `/calculators/` page.

The target architecture is feasible without changing Supabase: WordPress should render the normal Astra/Astra Child page lifecycle and place a dedicated React mount element in the page content through a small page-scoped PHP plugin/shortcode. The React bundle should mount only into that element, omit the React header/footer and any duplicate floating/global widgets, and load only on the calculator page.

The existing migration work already made asset URLs base-aware and documented the Hostinger build. The remaining integration work is primarily an embedding contract, CSS isolation, route/base-path redesign, and live verification. The current uncommitted `src/App.tsx` change adds React-owned shell markup and therefore moves in the opposite direction from the new requirement; it must be treated as migration history to review, not as the final WordPress integration design.

## 1. Existing repository and migration state

### Verified Git state

- Branch: `hostinger-migration`, tracking `origin/hostinger-migration`.
- `HEAD`: `43dccf3` (`.htaccess file added for calculators folder in public_html folder`).
- Working tree: `src/App.tsx` is modified; `ABSSTEM_WORDPRESS_TECHNICAL_AUDIT.md` is untracked.
- No other tracked changes were reported by `git status --short`.
- The existing `dist` directory is present locally and was not touched by this investigation.

### Existing migration modifications

`HOSTINGER_MIGRATION_IMPLEMENTATION_REPORT.md:15-32` records the prior migration file set. It includes base-aware Vite/PDF/letterhead handling, TypeScript/ESLint cleanup, and auth URL work, while deliberately leaving `vite.config.ts`, Supabase client/backend code, `vercel.json`, WordPress files, `.htaccess`, packages, and Supabase dashboard settings unchanged (`HOSTINGER_MIGRATION_IMPLEMENTATION_REPORT.md:103-112`).

The current worktree diff is only `src/App.tsx`: it wraps login, recovery, and authenticated content with React `SiteHeader` and `SiteFooter`, and adds `<main>` wrappers (`src/App.tsx:124-157`, `src/App.tsx:159-257`). This is a duplicate-shell risk under the new requirement.

## 2. Existing architecture

### Build and document model

- `package.json:6-9` defines `npm run build` as `tsc && vite build`.
- `index.html:16-18` is a standalone document containing `<div id="root"></div>` and a Vite source entry at `/src/main.tsx`.
- `vite.config.ts:4-18` reads `process.env.VITE_BASE_PATH`, defaulting to `/`, and passes it to Vite as `base`.
- `src/main.tsx:1-10` imports global CSS and calls `createRoot(document.getElementById('root')!)` under `StrictMode`.
- There is no mount API, no exported bootstrap function, and no guard for a missing mount element. A shortcode integration therefore needs either a compatible DOM contract (`id="root"`) or a future React bootstrap/mount refactor.

### Application shell and feature areas

`src/App.tsx:42-122` owns session state, group/tab state, sign-out, and the calculator selection. The currently visible application tabs are:

- New PSA: `psa-vs-liquid`, `psa-vs-cylinders`, `psa-vs-any-psa`, `psa-vs-psa-deoxo` (`src/App.tsx:102-107`).
- Existing PSA: `shield` / maintenance, backed by `CmcApp` (`src/App.tsx:109-111`, `src/App.tsx:243-249`).

The calculator UI and calculations are currently working source functionality; no change to formulas is proposed by this report. PDF buttons, Supabase persistence, and email submission are also existing functionality subject to live verification.

## 3. Build failure diagnosis

The exact historical failure is documented in `HOSTINGER_MIGRATION_IMPLEMENTATION_REPORT.md:77-93`:

```text
Cannot read directory "../../..": Access is denied.
failed to load config ... vite.config.ts
Error: The service was stopped
```

The same failure occurred with a temporary JavaScript Vite config and a separate output directory, so it was not caused by the TypeScript Vite config or the `/calculators/` base-path edit (`HOSTINGER_MIGRATION_IMPLEMENTATION_REPORT.md:85-93`).

The later Phase 2 investigation identified two environmental layers (`PHASE2_PRODUCTION_BUILD_AND_HOSTINGER_PREPARATION.md:12-23`, `:48-59`):

1. In the restricted sandbox, esbuild could not traverse parent directories during dependency resolution.
2. Outside the sandbox, Node 24 hit a JavaScript heap-out-of-memory failure during transformation.

The recorded successful command was process-scoped and wrote the existing `dist` only during that prior migration work:

```powershell
$env:VITE_BASE_PATH = '/calculators/'
$env:NODE_OPTIONS = '--max-old-space-size=4096'
npm run build
```

It produced 2,440 transformed modules and exit code 0 (`PHASE2_PRODUCTION_BUILD_AND_HOSTINGER_PREPARATION.md:25-33`, `:61-73`). This investigation did not rerun the build because the request prohibits overwriting `dist` and only the requested Markdown report may be created. The diagnosis is therefore verified from the existing reproducible migration record, not from a new build.

## 4. Routing and nested-route requirements

There is no `BrowserRouter`, `HashRouter`, `Routes`, `Route`, `basename`, or route table in the source tree. The prior validation explicitly classified this as pathname-driven routing (`REMAINING_PRODUCTION_VALIDATION_REPORT.md:128-134`).

The only application route distinction is:

- `/calculators/reset-password` (Hostinger target) or `/reset-password` (legacy Vercel) → recovery UI (`src/App.tsx:48-53`).
- Every other pathname → login or authenticated calculator shell (`src/App.tsx:55-96`, `:136-257`).

The application has no separate nested calculator routes for the tabs; tabs are in-memory state and browser refresh returns to the default tab. The required direct route today is therefore `/calculators/`, plus direct refresh and auth callback handling for `/calculators/reset-password`.

For WordPress ownership, the normal request to `/calculators/` must remain a WordPress page request. The PHP integration should mount React in content, not create a second document shell. The recovery URL must be a route that WordPress serves with the same shortcode/mount, or the app must move to a query/hash/state mechanism that does not require WordPress to resolve a second page route. This is a key design decision before implementation.

## 5. Supabase authentication and redirect behavior

### Existing behavior

- Client creation uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (`src/utils/supabaseClient.ts:1-6`).
- Login uses `signInWithPassword` (`src/components/Login.tsx:109-121`).
- Signup calls `signUp` with profile metadata and `emailRedirectTo: getCalculatorBaseUrl()` (`src/components/Login.tsx:155-190`). If Supabase does not return a session, the UI tells the user to verify email (`src/components/Login.tsx:214-219`).
- If signup returns a session, the code upserts `profiles` (`src/components/Login.tsx:198-211`).
- Password reset calls `resetPasswordForEmail` with `getRecoveryRedirectUrl()` (`src/components/Login.tsx:123-145`).
- `src/utils/authUrls.ts:1-10` derives the base from Vite `import.meta.env.BASE_URL`, normalizes its trailing slash, and builds origin-relative calculator and recovery URLs.
- `PasswordRecovery` listens for `PASSWORD_RECOVERY`, `SIGNED_IN`, and `INITIAL_SESSION`, supports query `code`, hash access/refresh tokens, waits four seconds before showing an invalid-link message, updates the password, signs out, and returns to the calculator base (`src/components/PasswordRecovery.tsx:22-99`, `:101-145`).
- `App.tsx` manually parses hash tokens only when not already in recovery mode (`src/App.tsx:55-79`). That is a timing-sensitive dual path; the recovery component relies on the Supabase client/event processing for recovery pages.

### Risks and required verification

- Signup confirmation and password recovery require live Supabase Site URL, redirect allowlist, email template, and actual email-link verification. The migration report marks these pending (`HOSTINGER_MIGRATION_IMPLEMENTATION_REPORT.md:114-120`).
- The intended standalone redirects are `https://absstem.com/calculators/` and `https://absstem.com/calculators/reset-password` (`HOSTINGER_MIGRATION_IMPLEMENTATION_REPORT.md:52-61`). Under WordPress ownership, verify whether the recovery path is a WordPress page, whether the shortcode is present there, and whether WordPress canonical redirects preserve query/hash parameters.
- No service role key is used in the frontend source. Do not move server-only secrets into the PHP shortcode or browser bundle.

## 6. URL, asset, and standalone-hosting references

### Base-aware references already working

- `vite.config.ts:12-18` supports `/` and `/calculators/` builds.
- Fonts and letterheads use `import.meta.env.BASE_URL` in `src/App.tsx:17-35`, `src/components/Login.tsx:10-17`, `src/components/ReportLayout.tsx:63-75`, `src/components/ReportLayoutShield.tsx:52-58`, `src/components/PSAVsLiquid.tsx:19-26`, `src/components/PSAVsPSADeoxo.tsx:19-26`, and CMC files at `src/components/cmc/Calculator1.tsx:377-406` and `Calculator2.tsx:289-322`.
- `DownloadPdfButton` resolves local paths against `BASE_URL` (`src/components/DownloadPdfButton.tsx:15-21`).
- The public assets include both letterhead families and Lufga fonts (`public/absstem_shield_letterhead.jpg`, `public/absstem_shield_letterhead.jpg.png`, `public/letterhead.jpg.jpeg`, `public/fonts/*`).

### Hardcoded or standalone assumptions

- `index.html:18` uses root-absolute `/src/main.tsx`; this is a source-development entry transformed by Vite, not a production asset path. A PHP integration will not use the standalone HTML file as its page shell.
- `App.tsx:51-52` hardcodes both standalone/Hostinger recovery pathnames.
- `SiteHeader.tsx:1-20` and `SiteFooter.tsx:1-30` hardcode external website links and implement a second website shell.
- `ReportLayout.tsx:24` fetches a WordPress logo from `https://absstem.com/wp-content/uploads/2025/03/Absstem_logo.svg`, with `crossOrigin="anonymous"`. PDF rendering therefore depends on live availability and CORS/cache behavior.
- `DownloadPdfButton.tsx:176-187` calls the fixed Supabase Edge Function URL. The browser must be allowed to call it from the WordPress origin.
- `vercel.json:1-5` rewrites all requests to `/` for the legacy Vercel deployment. It is not a WordPress routing mechanism.
- No `service-worker`, `manifest`, or PWA file was found in the source/public file inventory, and no registration call was found. There is no local evidence of a service-worker dependency.

## 7. Tailwind, global CSS, and WordPress conflict risks

- `tailwind.config.js:1-8` scans `index.html` and `src/**/*`; it enables the default Tailwind preflight. In WordPress, that global reset can affect Astra/Elementor content outside the mount if the compiled stylesheet is enqueued page-wide.
- `src/index.css:1-3` imports Tailwind base/components/utilities globally.
- The print rules use broad selectors such as `body`, `.grid`, `.bg-white`, `.bg-gray-50`, `.border`, `.shadow`, `h1`–`h6`, `table`, and `.flex` (`src/index.css:10-16`, `:31-39`, `:55-84`, `:118-148`). These can collide with Astra/Elementor/Forminator markup when the stylesheet is loaded without a scope.
- Print/export selectors and CSS variables are global (`src/index.css:90-116`, `:178-253`; `App.tsx:17-21`). They need a root scope or an explicitly documented exception for the calculator mount.
- The WordPress audit identifies Astra/child body, link, heading, form, color-variable, Elementor, Forminator, fixed/sticky, font, and z-index collision risks (`ABSSTEM_WORDPRESS_TECHNICAL_AUDIT.md:452-464`).
- The current uncommitted App change adds React-owned header/footer (`src/App.tsx:124-157`, `:256-257`), while the supplied WordPress audit requires Astra header/footer and `wp_head`/`wp_footer` to remain active (`ABSSTEM_WORDPRESS_TECHNICAL_AUDIT.md:592-603`).

## 8. PDF generation and downloadable files

Existing client-side PDF behavior is implemented and should be preserved initially:

- `DownloadPdfButton.tsx:1-6` uses `jspdf` and `html2canvas`.
- It fetches a base-aware local letterhead, converts it to a data URL, captures `.print-page` nodes or the report root, composites the letterhead, and creates an A4 PDF (`src/components/DownloadPdfButton.tsx:26-143`).
- It saves an authenticated row to Supabase `calculations` when inputs are supplied (`:152-169`), calls the `send-calculation-email` Edge Function (`:172-201`), then downloads a browser Blob with a timestamped filename (`:203-209`).
- CMC callers explicitly pass `BASE_URL`-aware shield letterhead files (`Calculator1.tsx:403-406`, `Calculator2.tsx:319-322`). Other tabs use the normal letterhead fallback (`DownloadPdfButton.tsx:48-53`).
- `scripts/export-pdf.mjs:10-82` is a separate Playwright/local-server export utility and is not the browser shortcode runtime.

WordPress integration must not rewrite the PDF assets to WordPress media unless intentionally tested. The PHP asset loader must preserve the built font/letterhead URLs, and live testing must cover WordPress-origin CORS for the remote logo, Supabase Edge Function, and any asset fetches. Existing error handling logs database/email failures and still downloads the PDF (`DownloadPdfButton.tsx:160-209`); this is existing behavior, not a proposed change.

## 9. External APIs and hosting dependencies

- Supabase frontend client: `src/utils/supabaseClient.ts:1-6`.
- Supabase Edge Function: `src/components/DownloadPdfButton.tsx:176-187`.
- Edge Function CORS allows localhost ports, `https://absstem.com`, and the legacy Vercel origin (`supabase/functions/send-calculation-email/index.ts:38-52`). This is source evidence, not proof that the deployed function has current settings.
- Brevo is called server-side by the Edge Function (`supabase/functions/send-calculation-email/index.ts:188`); its secrets must remain server-side.
- Remote WordPress logo: `ReportLayout.tsx:24`; website links in `SiteHeader.tsx`/`SiteFooter.tsx`.
- No service worker or manifest dependency was found.
- The previous standalone Hostinger plan depended on a physical `/calculators/` directory and nested SPA fallback. That model would bypass WordPress and contradict the new ownership requirement. The supplied WordPress audit explicitly recommends a normal WordPress page with React content mount (`ABSSTEM_WORDPRESS_TECHNICAL_AUDIT.md:570-588`).

## 10. Required React changes for the shortcode mount

These are proposed changes, not performed in this investigation:

1. Introduce an explicit embedded bootstrap contract. The PHP shortcode should output a unique mount element and the React entry should mount into that element; avoid relying on a standalone `index.html` and avoid a non-null assertion against a missing `#root` (`src/main.tsx:6-9`).
2. Split shell ownership from app content. Remove or conditionally disable `SiteHeader` and `SiteFooter` for the WordPress mode; the PHP page must retain Astra/Astra Child header, navigation, footer, `wp_head`, and `wp_footer`. The current worktree App diff must not be carried into the final embedded shell unchanged.
3. Do not render React copies of the global ROI tab, CookieYes/consent UI, CRM/WhatsApp widget, or other footer widgets. The WordPress audit identifies these as `wp_footer`/global behaviors (`ABSSTEM_WORDPRESS_TECHNICAL_AUDIT.md:494-514`).
4. Decide route ownership. Preferred first integration is one WordPress page at `/calculators/` with recovery state handled in a compatible way, or a second WordPress-served recovery page carrying the same shortcode. If BrowserRouter is introduced later, use a verified basename and a server/WordPress fallback contract; do not assume the old static `.htaccess` plan applies.
5. Scope CSS beneath a calculator root or use a build strategy that cannot affect Astra/Elementor. At minimum, review Tailwind preflight, `body`, headings, tables, forms, `.grid`, `.flex`, `.border`, `.shadow`, print classes, CSS variables, and z-indexes.
6. Make asset URLs injectable/configurable by the PHP loader or preserve a stable public asset base. `BASE_URL` currently assumes a Vite build path; a plugin-served bundle may live under a plugin asset directory rather than `/calculators/`.
7. Preserve Supabase behavior but verify that `window.location.origin`, recovery URLs, WordPress canonical redirects, query strings, hash fragments, and the Supabase redirect allowlist agree.
8. Add a safe unmount/duplicate-mount guard if WordPress navigation, AJAX page builders, or partial refreshes can re-run the shortcode script.

## 11. Required PHP/plugin responsibilities

The eventual isolated PHP integration should:

- Register a shortcode or page-scoped render hook that outputs the React mount element inside normal page content.
- Enqueue the hashed JS/CSS assets only for the `/calculators/` page or shortcode instance, with stable versioning and correct dependencies.
- Pass the asset base, public mount ID, environment-independent configuration, and optional embedded-mode flag without exposing secrets.
- Keep normal WordPress template execution: `get_header()`, `wp_head()`, page content, `get_footer()`, and `wp_footer()`.
- Avoid enqueueing calculator assets site-wide and avoid loading a second `index.html`.
- Preserve Astra/Astra Child global widgets and avoid adding a duplicate ROI tab, CRM widget, consent UI, header, or footer.
- Confirm whether the existing calculator page is Classic/Block/Elementor content and place the shortcode in the correct content mechanism. The supplied audit cannot verify the live page record or active plugin settings (`ABSSTEM_WORDPRESS_TECHNICAL_AUDIT.md:630-648`).
- Provide a rollback path by disabling the plugin or removing the shortcode while leaving the WordPress page and global shell intact.

## 12. Existing working functionality vs proposed changes

### Existing / evidenced

- TypeScript and ESLint previously passed (`HOSTINGER_MIGRATION_IMPLEMENTATION_REPORT.md:63-75`).
- The recorded `/calculators/` build completed successfully with a temporary Node heap setting (`PHASE2_PRODUCTION_BUILD_AND_HOSTINGER_PREPARATION.md:25-33`).
- Vite base-path support, base-aware fonts/letterheads, auth URL helpers, calculator tabs, Supabase auth, PDF generation, calculation persistence, and Edge Function submission are present in source.
- No service worker or manifest requirement was found.
- No source calculation formulas are proposed for change.

### Proposed / not implemented

- WordPress shortcode/plugin asset loader and content mount.
- Conditional removal of React header/footer and global-widget duplication.
- React mount API/embedded mode and CSS scoping.
- Final route/basename/recovery strategy under WordPress-owned URL handling.
- Live Supabase, WordPress, Hostinger, cache, CORS, PDF, and browser acceptance verification.

## 13. Prioritized implementation checklist

### P0 — architecture and live facts

- [ ] Confirm the live `/calculators/` WordPress page, page ID, editor/builder, template, permalink, and current embed mechanism.
- [ ] Confirm Astra/Astra Child header/footer ownership and active global widgets/plugins.
- [ ] Choose the page-scoped plugin/shortcode contract and document the mount ID, asset URL, and rollback procedure.
- [ ] Decide whether recovery is a separate WordPress-served route/page or a single-page state that preserves Supabase callbacks.

### P1 — React/plugin implementation

- [ ] Add an explicit embedded mount/bootstrap path.
- [ ] Disable React `SiteHeader`/`SiteFooter` in WordPress mode.
- [ ] Scope Tailwind/global/print CSS and verify modal, table, form, font, and z-index behavior inside Astra/Elementor.
- [ ] Build the PHP asset loader for hashed assets and page-only enqueueing.
- [ ] Preserve the existing calculator tabs, formulas, Supabase client, PDF assets, and Edge Function contract.

### P1 — authentication and routing acceptance

- [ ] Verify signup confirmation, session persistence, logout/login, password reset, hash and PKCE/code callbacks, expired links, and recovery success redirect.
- [ ] Verify WordPress canonical/trailing-slash behavior does not strip Supabase query/hash parameters.
- [ ] Verify direct refresh and browser back/forward behavior for every supported route/state.

### P2 — release verification

- [ ] Build in an unrestricted environment without overwriting the existing artifact until an approved release build is ready.
- [ ] Test all six PDF workflows, local letterheads/fonts, remote logo/CORS, Supabase calculation rows, Edge Function response, Brevo delivery, and failure states.
- [ ] Test normal WordPress pages for unchanged Astra shell, navigation, footer, ROI tab, consent, CRM widget, analytics, SEO, and cache behavior.

## 14. Items requiring live verification

### WordPress

- Active theme, Astra/Astra Child versions, header/footer builder conditions, menus, page template, page content, Elementor usage, shortcode/iframe state, active plugins, global widgets, page-specific CSS/JS, canonical/SEO output, and cache behavior.

### Hostinger/server

- Actual document root, Apache/LiteSpeed behavior, parent/child `.htaccess`, rewrites, CDN/cache, PHP/runtime versions, CSP/CORS/security headers, MIME types, file permissions, compression, and whether WordPress serves both `/calculators/` and the recovery callback route.

### Supabase/Edge Function

- Auth Site URL and redirect allowlist, confirmation/recovery email templates, email delivery and expiry, PKCE/implicit behavior, session persistence, database RLS/profile/calculation writes, deployed Edge Function CORS, server secrets, and Brevo delivery.

### Browser/PDF

- CSS/JS collisions, duplicate widgets, fonts, remote logo CORS, letterhead fetches, html2canvas capture, PDF output, download behavior, and mobile/responsive layout inside the real Astra content container.

## Final readiness statement

The calculator logic and standalone build preparation are substantially present, but the application is not yet ready to be mounted under a WordPress-owned page without an integration change. The safe next implementation is a page-scoped PHP shortcode/plugin plus an explicit embedded React mount, with React global chrome disabled and CSS/routing/auth contracts verified against the live WordPress page. No source implementation was performed here.
