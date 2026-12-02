# Final Production Build Readiness

**Date:** 2026-11-19  
**Target:** `https://absstem.com/calculators/`  
**Scope:** Pre-build inspection only  
**Status:** Safe to proceed with the final Hostinger build; no build was run and `dist` was not modified

## Readiness result

The project is configured for a Hostinger production build using `/calculators/` as the Vite base path. The required Supabase frontend variables are present and non-empty in the local `.env` file. No additional build-time application variables were found.

There is no confirmed build-blocking source configuration issue. The final build should be run in a normal unrestricted Windows process with the previously required Node heap setting. The existing `dist` must not be uploaded as the final release because it predates the password-recovery URL fix and therefore can contain stale compiled authentication code.

No source, package, environment, Vercel, Supabase, WordPress, Hostinger, DNS, or `dist` changes were made during this inspection.

## 1. Build configuration inspected

### `package.json`

The production script is:

```text
npm run build
```

It executes:

```text
tsc && vite build
```

No separate Hostinger build script exists. The correct production base path is supplied through the process environment for the build.

### `vite.config.ts`

The configuration reads `process.env.VITE_BASE_PATH` and defaults to `/` when the variable is absent:

```ts
const rawBase = process.env.VITE_BASE_PATH ?? '/';
const base = typeof rawBase === 'string' && rawBase.length > 0 ? rawBase : '/';
```

Therefore:

- Vercel/root build: no `VITE_BASE_PATH` override → `/`
- Hostinger build: `VITE_BASE_PATH=/calculators/` → `/calculators/`

The existing React plugin and `lucide-react` dependency optimization remain unchanged.

### Environment variables

The local `.env` contains these required names with non-empty values. Their values are intentionally not included in this report:

```text
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

`VITE_BASE_PATH` is not stored in `.env`, which is appropriate because the same source must continue to support both the root Vercel build and the `/calculators/` Hostinger build. It must be supplied explicitly for the Hostinger build.

The source scan found no other `VITE_*` or `process.env.*` application variables required at build time. `import.meta.env.BASE_URL` is provided by Vite from the configured base path and is used for fonts, letterheads, PDF assets, and the recovery URL helper.

The frontend client uses only the expected Supabase URL and anon/publishable key. No service-role key was exposed or required by the production frontend build.

## 2. Password-recovery URL verification

`src/utils/authUrls.ts` combines `window.location.origin` with `import.meta.env.BASE_URL` and normalizes the trailing slash.

Expected results:

| Build/runtime | Vite base | Recovery URL |
|---|---|---|
| Local development | `/` | `http://localhost:5173/reset-password` |
| Hostinger production | `/calculators/` | `https://absstem.com/calculators/reset-password` |
| Existing Vercel root deployment | `/` | Current Vercel origin + `/reset-password` |

The URL assertions for all three base-path cases passed without exposing environment values. Signup confirmation similarly uses the current origin plus the configured calculator base path.

## 3. Build-risk inspection

### Existing `dist` may be stale

The current `dist` contains a valid `/calculators/` artifact from the previous Phase 2 build, including:

- `index.html`
- hashed JS and CSS bundles
- both Lufga font files
- all letterhead assets

However, its timestamp predates the current auth URL changes, and its compiled JavaScript still contains the previous hardcoded production recovery URL. It is therefore a stale release candidate for the current source and must be replaced only by a successful final build.

The inspection did not delete, overwrite, or clean `dist`.

### Local configuration risk

The build process automatically loads `.env` for the Supabase variables. The Hostinger-specific base path is not in `.env` and must be set in the PowerShell process. No current process-level `VITE_*` variables were set, so the next command must set `VITE_BASE_PATH` explicitly.

Do not upload `.env`; Vite embeds the required public Supabase configuration into the compiled frontend at build time. Do not place any service-role or server-only secret in a `VITE_*` variable.

### Asset and public-reference risk

The `public/` directory contains:

```text
public/absstem_shield_letterhead.jpg
public/absstem_shield_letterhead.jpg.png
public/letterhead.jpg.jpeg
public/fonts/Lufga-Regular.otf
public/fonts/Lufga-SemiBold.otf
```

The source references these through `import.meta.env.BASE_URL` or the Vite-generated base path. The previous successful artifact confirmed `/calculators/` asset URLs. The final build must repeat that generated-output verification after replacement.

### Vercel compatibility

`vercel.json` remains unchanged and continues to rewrite the root-hosted Vercel application to `/`. `vite.config.ts` still defaults to `/` when `VITE_BASE_PATH` is not provided. No Vercel configuration or root-path source behavior was changed by this inspection.

### Previous Windows build risk

The Phase 2 report established two environmental requirements:

1. The build must run outside the restricted sandbox so esbuild can traverse its dependency tree.
2. Node 24 required a temporary 4 GB heap limit during the Vite transformation phase.

This is not a dependency or source configuration blocker. No dependency reinstall is required.

## 4. Required final Hostinger build command

Run this in a normal unrestricted Windows PowerShell session from the project root:

```powershell
$env:VITE_BASE_PATH = '/calculators/'
$env:NODE_OPTIONS = '--max-old-space-size=4096'
npm run build
```

This uses the existing build script, preserves the source configuration, and generates the Hostinger artifact with the required base path. It will replace `dist` only after Vite completes its build process; inspect the result before uploading anything.

For the existing Vercel/root build, do not set `VITE_BASE_PATH` to `/calculators/`; allow the existing default `/` behavior.

## 5. Post-build verification required

After the final build succeeds, verify without uploading:

1. `dist/index.html` exists.
2. Script and stylesheet URLs begin with `/calculators/`.
3. Generated JS contains `/calculators/` asset paths for fonts and letterheads.
4. `dist` contains all expected assets and no `.env`, source, or `node_modules` files.
5. No generated `vercel.app`, `vercel.com`, or stale `/vite.svg` references exist.
6. The new compiled bundle contains the dynamic recovery URL behavior rather than only the previous hardcoded production URL.
7. Static requests under `/calculators/` return the expected content types.
8. The successful artifact is retained for the later Hostinger upload checklist.

The actual deployed Hostinger route, WordPress rewrite exclusion, Supabase dashboard redirects, and live email recovery remain external operations and must not be inferred from a local build.

## 6. Decision

**Safe to proceed with the final production build:** Yes, subject to running it outside the restricted sandbox with the exact environment settings above.

**Safe to upload the current `dist` now:** No. It is stale relative to the password-recovery fix.

**Build blocker requiring approval before source changes:** None identified.

## Exact next command

```powershell
$env:VITE_BASE_PATH = '/calculators/'; $env:NODE_OPTIONS = '--max-old-space-size=4096'; npm run build
```

This command has intentionally not been run during the inspection phase.
