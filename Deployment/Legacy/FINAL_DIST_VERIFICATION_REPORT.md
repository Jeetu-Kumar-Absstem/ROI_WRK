# Final `dist` Verification Report

**Date:** 2026-11-19  
**Target:** `https://absstem.com/calculators/`  
**Scope:** Read-only audit of the newly generated production artifact  
**Build reported:** TypeScript pass, Vite pass, 2,441 modules transformed, 25.94 seconds

## Verdict

# READY WITH WARNINGS

The generated `dist` artifact is internally consistent and ready to be uploaded as the calculator application payload. It contains the expected `/calculators/` references, current dynamic password-recovery implementation, JavaScript/CSS bundles, fonts, and letterhead assets.

The warnings are external deployment requirements, not failures in the generated artifact:

1. `dist` does not contain the required Apache `.htaccess` files. Add the already documented nested calculator `.htaccess` and root WordPress exclusion separately during deployment.
2. Supabase redirect allowlist and email-template configuration remain dashboard requirements.
3. Live Hostinger route, cache, and browser verification have not been performed because deployment was explicitly out of scope.
4. The artifact has a large main JavaScript bundle of approximately 1.59 MiB; this is a performance warning, not a functional upload blocker.

No rebuild, modification, deletion, or overwrite was performed during this audit.

## 1. `dist/index.html`

Present:

```text
dist/index.html
```

References found:

```html
<script type="module" crossorigin src="/calculators/assets/index-fbcb8b99.js"></script>
<link rel="stylesheet" href="/calculators/assets/index-8f777e09.css">
```

Both references use `/calculators/` and point to files that exist in the generated folder.

The hashed filenames differ from the previous build, as expected. Deployment must upload the complete current `dist` contents rather than relying on old hashes.

## 2. Asset reference verification

The compiled application contains the expected base-aware paths, including:

```text
/calculators/fonts/Lufga-Regular.otf
/calculators/fonts/Lufga-SemiBold.otf
/calculators/letterhead.jpg.jpeg
/calculators/absstem_shield_letterhead.jpg
/calculators/assets/...
```

The CSS and application HTML references use `/calculators/`. The generated JavaScript also embeds the configured `/calculators/` base for PDF, font, and letterhead assets.

No stale `/vite.svg` reference was found.

## 3. Generated file structure and sizes

```text
dist/
├── index.html                                      1,472 bytes
├── assets/
│   ├── index-fbcb8b99.js                    1,662,671 bytes
│   ├── index-8f777e09.css                      38,815 bytes
│   ├── index.es-d717dc38.js                   150,892 bytes
│   └── purify.es-2a6231f9.js                   24,291 bytes
├── fonts/
│   ├── Lufga-Regular.otf                      67,384 bytes
│   └── Lufga-SemiBold.otf                     69,192 bytes
├── letterhead.jpg.jpeg                        119,155 bytes
├── absstem_shield_letterhead.jpg              385,529 bytes
└── absstem_shield_letterhead.jpg.png          454,163 bytes
```

Total generated size: approximately 2,973,564 bytes / 2.84 MiB.

Verified present:

- Main JavaScript bundle
- CSS bundle
- Supabase/other generated JavaScript chunks
- `Lufga-Regular.otf`
- `Lufga-SemiBold.otf`
- `letterhead.jpg.jpeg`
- `absstem_shield_letterhead.jpg`
- `absstem_shield_letterhead.jpg.png`

## 4. Dynamic password-recovery implementation

The compiled main bundle contains the current implementation from `src/utils/authUrls.ts`, including:

```text
window.location.origin
```

and the base-aware logic equivalent to:

```text
base path + reset-password
```

The compiled recovery component also contains:

- `onAuthStateChange`
- `PASSWORD_RECOVERY`
- `INITIAL_SESSION`
- `exchangeCodeForSession`
- hash `access_token` and `refresh_token` handling
- delayed invalid/expired-link handling

This confirms the final bundle includes the password-recovery fix rather than the stale pre-fix implementation.

## 5. Hardcoded recovery URL check

The exact old hardcoded URL:

```text
https://absstem.com/calculators/reset-password
```

was not found as the sole recovery implementation in the compiled artifact.

The compiled bundle contains `/calculators/reset-password` for the intended production pathname check, while the generated redirect itself uses the current browser origin plus Vite’s compiled `/calculators/` base. This preserves the same source for local, Hostinger, and root-path Vercel builds.

The intentional production pathname check is not an obsolete hardcoded email redirect.

## 6. Forbidden or accidental content checks

| Check | Result |
|---|---|
| `.env` in `dist` | Not present |
| `node_modules` in `dist` | Not present |
| TypeScript/source files | Not present |
| Source maps or development metadata | Not present |
| `vite.svg` | Not present |
| Old `vercel.app` references | Not present |
| Old `vercel.com` references | Not present |
| `/src/` references | Not present |

The compiled Supabase SDK includes the literal `http://localhost:9999` as an internal SDK fallback/default string, and a `localhost` hostname check used by WebAuthn validation. These are library internals, not application API URLs or local recovery redirects. No application localhost endpoint was found.

## 7. Vercel and Supabase compatibility

The final artifact was built with `/calculators/`, as required for Hostinger. The source-level Vercel configuration remains separate and untouched:

- `vite.config.ts` defaults to `/` when `VITE_BASE_PATH` is absent.
- `vercel.json` remains unchanged with its existing root rewrite.
- The dynamic auth URL helper uses the serving origin, so the same source remains compatible with a root-path Vercel build.
- Supabase URL and anon/publishable key are compiled from the existing environment configuration; no service-role key was found in the artifact scan.

## 8. Upload contents

Upload the **contents** of this `dist` directory into:

```text
public_html/calculators/
```

The upload payload consists of:

- `index.html`
- `assets/`
- `fonts/`
- the three letterhead files

Do not upload:

- the workspace root
- `src/`
- `public/`
- `node_modules/`
- `.env`
- `package.json`
- `package-lock.json`
- `supabase/`

## 9. External requirements that can prevent deployment

### Nested calculator `.htaccess`

The generated `dist` intentionally does not include `.htaccess`. The deployment directory still needs the documented nested SPA fallback:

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

### Root WordPress exclusion

Before the WordPress-managed catch-all in the existing root `.htaccess`, preserve existing rules and add the documented calculator exclusion:

```apache
# BEGIN ABSSTEM CALCULATOR STATIC APP
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteRule ^calculators(?:/|$) - [L]
</IfModule>
# END ABSSTEM CALCULATOR STATIC APP
```

Without this external rule, WordPress may intercept `/calculators/reset-password` before the nested SPA fallback can return the React shell.

### Supabase dashboard configuration

The following redirect URLs must be present in Supabase Auth configuration:

```text
http://localhost:5173/reset-password
https://absstem.com/calculators/reset-password
https://returnoninvestmentmoduleforabsstem.vercel.app/reset-password
```

Signup confirmation base URLs should also be allowed for the environments being retained. Email templates should use Supabase’s dynamic `{{ .RedirectTo }}` value rather than hardcoding one deployment URL.

### Cache and live verification

After an authorized deployment, clear Hostinger/LiteSpeed/CDN caches as applicable and verify:

- `/calculators/` returns `index.html`.
- `/calculators/reset-password` returns the React shell on direct request and refresh.
- Every JS, CSS, font, and letterhead request returns the correct content type.
- The browser console has no asset or Supabase configuration errors.
- Authentication, PDF generation, database writes, Edge Function calls, and recovery email behavior work against the live services.

## 10. Final assessment

**Artifact status:** Internally verified and suitable for Hostinger upload.

**Required action before or during upload:** Add/preserve the external Apache rules and verify Supabase redirect configuration. These are not part of `dist` and were intentionally not changed.

**Deployment performed:** No.

**Final verdict:** READY WITH WARNINGS.
