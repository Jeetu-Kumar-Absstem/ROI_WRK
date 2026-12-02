# WordPress Stage 2 Review Report

## Existing configuration

Before this review, `vite.config.ts` read `VITE_BASE_PATH` and passed it directly to Vite as `base`. All `import.meta.env.BASE_URL` references therefore used the same value for JavaScript/CSS URLs, public fonts, letterheads, PDF assets, and the authentication URL helper in `src/utils/authUrls.ts`.

`authUrls.ts` built both the calculator URL and password-recovery URL from `import.meta.env.BASE_URL`. `App.tsx` separately recognized `/calculators/reset-password` and `/reset-password`.

## Coupling finding

The paths were coupled. If `VITE_BASE_PATH` were changed to `/wp-content/plugins/absstem-roi/assets/`, the authentication helper would have generated a recovery URL under that asset directory instead of `/calculators/reset-password`.

## Changes made

- `VITE_ASSET_BASE_PATH` now controls Vite's asset URL base.
- `VITE_APP_BASE_PATH` now controls calculator and recovery routes, defaulting to `/calculators/`.
- `VITE_BASE_PATH` remains only as a compatibility fallback for older build commands.
- `authUrls.ts` no longer derives application routes from Vite's asset base.
- `App.tsx` uses the configured application route while retaining `/reset-password` compatibility.
- Vite output files are placed at the root of the configured asset directory (`assetsDir: ''`), so public fonts and letterheads resolve from the same package directory.
- The deployment package was rebuilt for asset base `/wp-content/plugins/absstem-roi/assets/` and application route `/calculators/`.

## Asset verification

The generated HTML references `/wp-content/plugins/absstem-roi/assets/index-3d989f8c.js` and `/wp-content/plugins/absstem-roi/assets/index-fb6fa6d6.css`. The bundle contains the configured plugin asset base for fonts and letterheads. The compiled route configuration contains `/calculators/` and the legacy `/reset-password` fallback. Every manifest JavaScript/CSS reference exists in `wordpress-deploy/`, and all public fonts and letterhead files are present.

## CSS scope review

Custom calculator, responsive container, utility, print, and export selectors are scoped beneath `.roi-calculator`. Tailwind preflight is disabled. The generated CSS contains scoped `.roi-calculator .flex` and `.roi-calculator .container` rules rather than global utility rules. The remaining document-level exception is `@page`, required for print page sizing. Empty universal/backdrop scaffolding emitted by Tailwind has no declarations and does not reset WordPress styles.

## Validation

- `npm run build`: PASSED with separate asset and application bases.
- `npm run lint`: PASSED in the Stage 2 validation; TypeScript compilation also passed as part of this review build.
- Generated manifest: VERIFIED.
- Deployment package references: VERIFIED.
- Package secret/source-map/development-file check: VERIFIED clean.
- Live WordPress, Elementor, Supabase redirect allowlist, email, and browser checks: NOT TESTED.

## Remaining risks

1. The real plugin slug and public asset URL must replace the review example before deployment.
2. WordPress must route `/calculators/reset-password` to the calculator page.
3. The exact recovery URL must remain in the Supabase Auth redirect allowlist.
4. The package has not been loaded by the future PHP plugin or tested inside Astra/Elementor.

## Recommendation

Stage 3 plugin implementation may begin. It must use the manifest/package contract above, enqueue assets only on the calculator page, render the documented mount element, and complete the regression checklist before production deployment. No WordPress plugin or PHP was created in this review.
