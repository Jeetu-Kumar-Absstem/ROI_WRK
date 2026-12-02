# WordPress Integration Stage 2 Baseline

## Repository state

- Branch: `hostinger-migration`
- Commit at baseline: `1fb88800812a307c5ce4ff2bd1980d66bfc3b26f`
- The requested `wordpress-integration-preparation` branch could not be created because this workspace denies writes inside `.git`. Work continued on the existing branch only after explicit user authorization.
- Existing user changes were preserved. No reset, clean, force checkout, or dependency upgrade was performed.

## Existing project

- Vite + React + TypeScript SPA.
- Entry point: `src/main.tsx`.
- Application/session state and calculator selection: `src/App.tsx`.
- Authentication: `src/components/Login.tsx`, `src/components/PasswordRecovery.tsx`, `src/utils/authUrls.ts`, `src/utils/supabaseClient.ts`.
- PDF generation: `src/components/DownloadPdfButton.tsx`, report layout components, `public/` letterhead and font assets.
- Existing calculators: New PSA tabs and the PSA maintenance/CMC calculator.
- Build configuration: `vite.config.ts`, `tailwind.config.js`, `package.json`, `package-lock.json`.

## Backups

Backups were created before source/configuration changes at:

`.stage2-backups/20261202-143752/`

This contains the original `main.tsx`, `App.tsx`, `index.css`, `tailwind.config.js`, `vite.config.ts`, `index.html`, and the pre-change `dist/` directory.

## Baseline risks recorded

- The WordPress plugin asset URL is not known yet. The build is configurable through `VITE_ASSET_BASE_PATH`; the plugin stage must rebuild with its actual asset URL.
- Supabase redirect allowlist settings were not changed or verified against production.
- WordPress/Elementor browser behavior was not tested in this stage.
