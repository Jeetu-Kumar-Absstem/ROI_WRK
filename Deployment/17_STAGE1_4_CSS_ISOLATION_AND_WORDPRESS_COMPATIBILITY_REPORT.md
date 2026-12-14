# Stage 1.4 — CSS Isolation and WordPress Compatibility

## Root cause identified

PASS — Tailwind Preflight is disabled as required, but there was no scoped replacement for the browser baseline applied to form controls. Several buttons therefore retained native appearance, border, background, and font behavior. This was most visible on authentication controls such as the Sign In/Create Account tabs, password visibility buttons, and Forgot Password control. Existing utility and inline styles already supplied the intended visual borders/backgrounds for most inputs, selects, calculator tabs, and primary actions.

PASS — The React application is mounted inside `.roi-calculator` in `src/main.tsx` in both standalone and WordPress builds. The shortcode supplies `[data-absstem-roi-calculator]`; React adds the wrapper around the complete application, including login and recovery screens.

PASS — No global `body`, `html`, bare `button`, WordPress navigation, Elementor, Astra, form, cookie, or floating-widget selectors were added.

## Files inspected

- `tailwind.config.js`
- `src/index.css`
- `src/main.tsx`
- `src/App.tsx`
- `src/components/Login.tsx`
- `src/components/PasswordRecovery.tsx`
- Relevant calculator and shared control components under `src/components/`
- `vite.config.ts`
- `wordpress-plugin/absstem-roi/absstem-roi.php`
- `wordpress-plugin/absstem-roi/assets/manifest.json`
- `wordpress-plugin/absstem-roi/assets/WORDPRESS_DEPLOYMENT_MANIFEST.json`

## Files modified

- `src/index.css`
- `src/components/PasswordRecovery.tsx`
- `wordpress-plugin/absstem-roi/assets/WORDPRESS_DEPLOYMENT_MANIFEST.json`
- `wordpress-plugin/absstem-roi/assets/manifest.json` and generated plugin assets were refreshed by the required production build.
- This report.

## Exact CSS changes

Added under `.roi-calculator`:

- App-local Lufga family/regular weight defaults.
- `box-sizing: border-box`, inherited font, and inherited line-height for buttons, inputs, selects, and textareas.
- Buttons use `appearance: none`, transparent default background, no default border, and inherited color.
- Buttons retain `border-style: solid` so Tailwind border-width/color utilities such as calculator tab `border-b-2 border-blue-500` continue to render.
- Inputs, selects, and textareas use transparent default background, no default border, and inherited color. Existing Tailwind border/background/focus utilities remain authoritative because they are more specific.
- A scoped `:focus-visible` outline preserves keyboard focus visibility.

No `!important` declarations were added. No intentional component borders or backgrounds were removed from component classes.

The follow-up screenshot review also identified and corrected two consequences of the first reset: the Sign In submit label now has an explicit `text-center` class, and selected calculator tabs retain a solid border style so their blue underline is visible.

## WordPress conflict prevention

All new selectors begin with `.roi-calculator`, the wrapper created by React after mounting. The WordPress shortcode contract, PHP enqueue logic, Astra/Elementor files, and global page styles were not changed. Tailwind remains configured with `preflight: false` and `important: '.roi-calculator'`.

## Browser-native styling and typography

PASS — Native button appearance, default border, default background, inherited font, and inherited color are explicitly controlled within the app boundary.

PASS — The existing Lufga Regular and SemiBold OTF assets remain the source of the two declared weights. Login already declared and loaded them; recovery now does the same and applies Lufga to its root. Calculator/report declarations and asset paths were preserved.

PASS — The WordPress build retains `fonts/Lufga-Regular.otf` and `fonts/Lufga-SemiBold.otf` under the plugin assets directory.

## Validation results

- TypeScript: PASS (`npm run build` completed `tsc` successfully).
- Lint: PASS (`npm run lint`, zero warnings/errors).
- Required WordPress production build: PASS.
- Build warnings: Browserslist data is stale and Vite reports large chunks; neither blocked the build and neither was changed because dependency upgrades were out of scope.
- Generated entry JavaScript: `index-cb39917b.js`.
- Generated entry CSS: `index-d810a2b2.css`.
- Generated dynamic JavaScript: `index.es-103a93f1.js`, `purify.es-2a6231f9.js`.

## Manifest and plugin verification

PASS — `manifest.json` points to the new entry CSS/JS and both dynamic chunks.

PASS — Every manifest-referenced file exists in `wordpress-plugin/absstem-roi/assets/`.

PASS — `WORDPRESS_DEPLOYMENT_MANIFEST.json` was updated to match the new generated hashes and Stage 1.4 build metadata.

PASS — PHP reads the `isEntry` manifest entry, enqueues its `css` list and JavaScript file, recursively validates `imports`/`dynamicImports`, and validates required public assets. No PHP change was necessary.

Older generated assets were retained as required; no cleanup or deletion was performed.

## Runtime testing status

NOT TESTED — Interactive localhost browser testing of login, signup, password toggles/recovery, calculator controls, and PDF download was not run in this environment. The source, generated CSS, build, and asset wiring were statically verified.

NOT TESTED — Vercel deployment and screenshot comparison were not performed.

NOT TESTED — Actual runtime embedding inside Astra/Astra Child and Elementor was not available. Static scoping and plugin asset checks pass, but WordPress runtime compatibility still requires verification on staging/live test access.

## Remaining risks

- WordPress runtime CSS can only be fully confirmed by rendering the plugin in the target Astra/Elementor page.
- Browser-specific select rendering remains native; the fix intentionally preserves the existing select arrow and component design rather than replacing it.
- Large bundle and stale Browserslist warnings remain pre-existing build concerns and are outside this focused CSS task.
