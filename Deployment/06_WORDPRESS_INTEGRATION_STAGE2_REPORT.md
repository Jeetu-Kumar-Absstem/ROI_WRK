# WordPress Integration Stage 2 Report

## Completed

- Continued on `hostinger-migration` at the user's direction because `.git` branch writes are unavailable.
- Backed up source/configuration files and the prior `dist/` directory before changes.
- Added a WordPress-specific mount contract with safe missing-element handling, duplicate-mount protection, and unmount support.
- Removed React-owned global header/footer rendering.
- Disabled Tailwind preflight and scoped generated utilities beneath `.roi-calculator`.
- Scoped calculator print/export rules to the calculator wrapper while preserving PDF/print behavior.
- Enabled the Vite build manifest.
- Created `wordpress-deploy/` containing only built assets required by the future plugin.
- Preserved Supabase client behavior, calculator formulas, authentication components, PDF generation, and backend endpoints.

## Verified automatically

- `npm run build`: PASSED.
- `npm run lint`: PASSED.
- Vite manifest and hashed output files exist.
- Deployment package excludes `.env`, source code, Git files, and development-only project files.
- No dependency changes were made.

## Not verified here

- Real WordPress/Astra/Elementor rendering.
- Supabase production redirect allowlist and email verification.
- Live password recovery callback.
- Real PDF download, letterhead rendering, or report email submission.
- Desktop/tablet/mobile browser regression and console/network behavior.

## Unresolved risks

1. The final WordPress plugin asset URL is not known. Rebuild with the plugin's actual `VITE_ASSET_BASE_PATH` before deployment.
2. The WordPress plugin and shortcode do not exist yet by design.
3. `/calculators/reset-password` must resolve to the WordPress calculator page and remain in the Supabase redirect allowlist.
4. The source still contains intentionally retained standalone components/assets such as `SiteHeader.tsx` and `SiteFooter.tsx`; they are no longer imported by `App.tsx` and were not deleted.

## Next stage

Create the isolated WordPress plugin, enqueue the manifest assets only on `/calculators/`, render the mount element, configure the actual asset base, implement the recovery-page rewrite/alias, and run the full regression checklist before any production upload.
