# Phase 2 — Production Build and Hostinger Preparation

**Date:** 2026-11-19  
**Branch:** `hostinger-migration`  
**Target:** `https://absstem.com/calculators/`  
**Status:** Fresh Hostinger build verified locally; external deployment remains pending

## Executive result

Phase 2 resolved the production-build blocker without changing packages, source configuration, or dependencies.

The failure had two environmental layers:

1. Inside the Codex sandbox, esbuild could not traverse parent directories during dependency resolution and reported `Cannot read directory "../../..": Access is denied.`
2. When run outside the sandbox, Vite loaded correctly but Node 24 terminated during transformation with a JavaScript heap out-of-memory error.

The least-destructive resolution was:

- Run the existing build outside the sandbox so esbuild can access its normal dependency tree.
- Set the process-only `NODE_OPTIONS=--max-old-space-size=4096` for the build.
- Keep `VITE_BASE_PATH=/calculators/`.

No dependency reinstall, package update, source workaround, Vite-config change, or destructive cleanup was performed.

The actual production build completed successfully:

```text
✓ 2440 modules transformed.
✓ built in 31.58s
BUILD_EXIT=0
```

Vite reported only the existing Browserslist freshness notice and a large-chunk warning. Neither blocked the build.

## 1. Diagnosis evidence

### Runtime/tool versions

| Tool | Version |
|---|---|
| Node.js | `v24.14.1` |
| npm | `11.11.0` |
| Vite | `4.5.14` |
| esbuild | `0.18.20` |

The esbuild Windows executable exists under `node_modules/@esbuild/win32-x64/esbuild.exe`, is approximately 9.5 MB, and is not marked read-only. No `esbuild` process was left running after failed attempts. Project and `node_modules` ACL inspection showed the workspace owner and Codex sandbox users have modify/read access.

### Failure classification

| Hypothesis | Result |
|---|---|
| Project Vite configuration problem | Not the root cause. Unsandboxed Vite loaded `vite.config.ts` and resolved `base: '/calculators/'` correctly. |
| Windows/sandbox permissions | Confirmed for the original failure. Sandboxed esbuild could not read parent directory `../../..`. |
| Broken esbuild installation | Not supported. The binary reports version `0.18.20` and runs. |
| Antivirus/process locking | No evidence found; no esbuild process remained and the executable was readable. |
| Node heap limit | Confirmed second blocker outside the sandbox. Node 24 failed with `FATAL ERROR: ... heap out of memory` during module transformation. |
| Source compilation | Resolved before this phase. TypeScript and ESLint already passed. |

The successful build with a temporary 4 GB heap establishes that no reinstall or package repair was necessary.

## 2. Build command and result

The existing npm build script was used. The only temporary process environment settings were:

```powershell
$env:VITE_BASE_PATH = '/calculators/'
$env:NODE_OPTIONS = '--max-old-space-size=4096'
npm run build
```

The environment variables were process-scoped and were not written to `.env`, `package.json`, or any project configuration.

The build ran outside the sandbox because the sandbox itself caused the original esbuild directory-access failure. The build wrote the fresh artifact to the existing `dist` directory only after the successful build could complete.

## 3. Generated output verification

The fresh `dist` contains 10 files, including:

```text
dist/
  index.html
  assets/index-c7b7741b.js
  assets/index-8f777e09.css
  assets/index.es-d582c75b.js
  assets/purify.es-2a6231f9.js
  fonts/Lufga-Regular.otf
  fonts/Lufga-SemiBold.otf
  letterhead.jpg.jpeg
  absstem_shield_letterhead.jpg
  absstem_shield_letterhead.jpg.png
```

`dist/index.html` contains:

```html
<script type="module" crossorigin src="/calculators/assets/index-c7b7741b.js"></script>
<link rel="stylesheet" href="/calculators/assets/index-8f777e09.css">
```

The stale `/vite.svg` reference is absent.

The generated JavaScript contains the expected base-aware paths:

```text
/calculators/letterhead.jpg.jpeg
/calculators/absstem_shield_letterhead.jpg
/calculators/fonts/Lufga-Regular.otf
/calculators/fonts/Lufga-SemiBold.otf
```

The generated output contains no old Vercel origin and no `/vite.svg` reference. The only root-style HTML references are the expected `/calculators/...` deployment URLs.

The `dist` asset list and content were inspected after the successful build. Existing `dist` contents were preserved until a successful replacement artifact was available.

## 4. Local `/calculators/` test

A temporary static server mapped the fresh build contents as if they were deployed below `/calculators/`. The test server and temporary directory were removed afterward.

| Request | Result | Content type |
|---|---:|---|
| `/calculators/` | HTTP 200 | `text/html` |
| `/calculators/reset-password` | HTTP 200 | `text/html` |
| `/calculators/assets/index-c7b7741b.js` | HTTP 200 | `text/javascript` |
| `/calculators/assets/index-8f777e09.css` | HTTP 200 | `text/css` |
| `/calculators/fonts/Lufga-Regular.otf` | HTTP 200 | `font/otf` |
| `/calculators/letterhead.jpg.jpeg` | HTTP 200 | `image/jpeg` |
| `/calculators/absstem_shield_letterhead.jpg` | HTTP 200 | `image/jpeg` |

The nested route returned the React shell, confirming that the built artifact is suitable for the planned server-side SPA fallback. Supabase authentication and actual PDF browser rendering remain live-service/browser acceptance tests.

## 5. Exact Hostinger upload contents

Upload the **contents** of the successful `dist` directory to:

```text
public_html/calculators/
```

Do not upload the workspace root, `src`, `node_modules`, `.env`, `supabase`, or package files. The resulting deployment should contain:

```text
public_html/
  .htaccess                         # existing WordPress rules plus calculator exclusion
  index.php                         # existing WordPress file
  wp-admin/                         # existing WordPress directory
  wp-content/                       # existing WordPress directory
  wp-includes/                      # existing WordPress directory
  calculators/
    index.html
    assets/
      index-c7b7741b.js
      index-8f777e09.css
      index.es-d582c75b.js
      purify.es-2a6231f9.js
    fonts/
      Lufga-Regular.otf
      Lufga-SemiBold.otf
    letterhead.jpg.jpeg
    absstem_shield_letterhead.jpg
    absstem_shield_letterhead.jpg.png
    .htaccess
```

The exact hashed filenames may change on later builds; upload the complete contents of the fresh `dist` directory rather than hardcoding hashes in Hostinger configuration.

## 6. Required calculator `.htaccess`

Create `public_html/calculators/.htaccess` with:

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

This serves real JS, CSS, image, font, and HTML files directly and falls back only non-file/non-directory calculator paths to the React shell.

If Hostinger rejects `Options -MultiViews`, remove only that line after verifying the direct nested route and asset requests. Do not weaken unrelated WordPress rules.

## 7. Required root WordPress `.htaccess` modification

Before `# BEGIN WordPress`, outside WordPress-managed markers, add:

```apache
# BEGIN ABSSTEM CALCULATOR STATIC APP
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteRule ^calculators(?:/|$) - [L]
</IfModule>
# END ABSSTEM CALCULATOR STATIC APP
```

Preserve the existing:

- `HTTP_AUTHORIZATION` environment rule.
- `RewriteBase /`.
- `index.php` bypass.
- WordPress non-file/non-directory fallback.
- LiteSpeed `noabort` block.
- Existing security and upload-directory rules.

The root exclusion is required because `/calculators/reset-password` is not a physical file or directory. Without the exclusion, WordPress can intercept it before the nested calculator `.htaccess` applies.

Do not apply these rules from this workspace. They remain Hostinger operations.

## 8. Permissions and cache preparation

Verify with Hostinger that:

- The document root is the WordPress `public_html` root.
- Directories are readable/traversable by the web server.
- Files are readable by the web server.
- `.htaccess` overrides and `mod_rewrite`/LiteSpeed equivalents are enabled.
- Hostinger security tooling does not rewrite the manual calculator block.

Use the host's existing WordPress permissions as the baseline. Do not broaden permissions recursively or apply `777`.

After upload and rule changes:

1. Purge Hostinger/LiteSpeed cache.
2. Purge any CDN/Cloudflare cache if present.
3. Test uncached requests first.
4. Test again with normal cache enabled.
5. Ensure `index.html` is not cached so aggressively that deployments remain stale.
6. Inspect live response headers for CSP, `connect-src`, font/image restrictions, and unexpected redirects.

## 9. Remaining external configuration

### Supabase

Verify the Authentication URL configuration without changing the backend code:

```text
https://absstem.com/calculators/
https://absstem.com/calculators/reset-password
```

Keep the old Vercel redirect temporarily if old links or parallel operation must continue. Verify signup and recovery email templates do not hardcode Vercel. No `/calculators/` CORS origin is required; browser CORS uses the origin `https://absstem.com`, which the existing Edge Function already allows.

### WordPress

Before deployment, record and retain the existing `calculators` page, page ID, content, template, menu references, and SEO state. Do not delete or rename it during initial rollout. The physical directory will take public precedence while leaving the database content available for rollback.

The static calculator will not inherit WordPress/Astra/Elementor footer widgets, Forminator, CRM, cookie consent, analytics, or Yoast page metadata. Confirm that standalone React behavior is the intended product behavior.

## 10. Deployment checklist

- [x] Branch remains `hostinger-migration`.
- [x] TypeScript passes.
- [x] ESLint passes.
- [x] Fresh build generated with `VITE_BASE_PATH=/calculators/`.
- [x] Build completed with the existing npm script and temporary process heap setting.
- [x] Fresh `dist/index.html` uses `/calculators/assets/...`.
- [x] Fonts and letterhead files are present in `dist`.
- [x] Local `/calculators/` shell and nested reset route return HTTP 200.
- [x] Local JS, CSS, fonts, and letterhead requests return HTTP 200.
- [ ] Upload `dist` contents to Hostinger.
- [ ] Add root calculator exclusion in Hostinger `.htaccess`.
- [ ] Add nested calculator `.htaccess`.
- [ ] Purge Hostinger/LiteSpeed/CDN caches.
- [ ] Verify live homepage and nested route.
- [ ] Run real signup confirmation test.
- [ ] Run real forgot-password recovery test.
- [ ] Verify live PDF generation and email behavior.
- [ ] Verify WordPress compatibility and rollback readiness.

## 11. Rollback procedure

If the deployed artifact fails:

1. Keep the existing WordPress calculator page and database content intact.
2. Remove or rename only the newly uploaded `public_html/calculators/` directory.
3. Remove the manual calculator exclusion from the root `.htaccess`.
4. Restore the verified pre-deployment root `.htaccess` if necessary.
5. Purge Hostinger/LiteSpeed/CDN caches.
6. Confirm `/calculators/` is again handled by WordPress.
7. Keep Vercel and Supabase redirect compatibility during diagnosis.

Do not delete users, calculations, Supabase data, the WordPress page, or the Vercel deployment.

## 12. Outstanding risks

1. Live Hostinger server behavior, `.htaccess` support, cache/CDN, and response headers are not verified from this workspace.
2. Supabase confirmation/recovery email workflows still require actual inbox links and dashboard configuration.
3. PDF browser rendering, CORS, saved calculation writes, and Brevo email delivery require live runtime testing.
4. The build emits a large JavaScript chunk warning; it is not a deployment blocker, but it may affect first-load performance.
5. Browserslist data is stale by approximately seven months. Updating it was intentionally not performed because it would modify dependency metadata and is not required for this migration.
6. Node heap configuration is needed in this environment for the build; it is not committed to project configuration. The deployment record should retain the successful build command and heap setting.

## Final status

The production artifact is fresh and locally verified for `/calculators/` pathing. It is ready for controlled Hostinger deployment preparation, but it is **not yet live-production verified** until the external rewrite, cache, Supabase, WordPress, authentication, PDF, and email acceptance tests are completed.
