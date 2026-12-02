# WordPress Integration Handoff

## Mount contract

The shortcode must render exactly one dedicated element, for example:

```html
<div data-absstem-roi-calculator></div>
```

`src/main.tsx` mounts into the first `[data-absstem-roi-calculator]` element, prevents duplicate mounts with `data-absstem-roi-mounted`, and exports `mountCalculator`/`unmountCalculator` for lifecycle control. Standalone Vite development continues to use the fallback `#root` element.

## Deployment package

`wordpress-deploy/` contains only the plugin-loaded assets:

```text
wordpress-deploy/
  index-3d989f8c.js
  index-fb6fa6d6.css
  index.es-aba4f03a.js
  purify.es-2a6231f9.js
  fonts/
    Lufga-Regular.otf
    Lufga-SemiBold.otf
  absstem_shield_letterhead.jpg
  absstem_shield_letterhead.jpg.png
  letterhead.jpg.jpeg
  manifest.json
  WORDPRESS_DEPLOYMENT_MANIFEST.json
```

The hashed names above come from the verified Vite build manifest. Do not hard-code them in PHP; read `manifest.json` or update the enqueue code when the build changes.

## Plugin loading contract

The next-stage plugin should enqueue the manifest's entry JavaScript and CSS only on the WordPress calculator page, then render the mount element through the shortcode. The plugin should not load `index.html`, `.htaccess`, source files, `.env` files, or the original project.

The build was validated with `VITE_ASSET_BASE_PATH=/wp-content/plugins/absstem-roi/assets/` and `VITE_APP_BASE_PATH=/calculators/`. The plugin asset directory and application route are intentionally independent. Rebuild with the plugin's real public asset URL and route before deployment; the plugin directory must not be assumed to be `/calculators/`.

## Shell and CSS behavior

WordPress owns the header, footer, navigation, floating calculator button, CookieYes UI, CRM, and WhatsApp widgets. React no longer renders `SiteHeader` or `SiteFooter`. Calculator UI remains intact, including login, signup, tabs, maintenance/CMC flows, modals, PDF reports, and validation.

Tailwind preflight is disabled. Tailwind utilities are generated beneath `.roi-calculator`, and print/export selectors are scoped to that wrapper. This prevents React typography, form defaults, and resets from leaking into Astra or Elementor. The `@page` rule remains a document-level print rule by design.

## Configuration and authentication

The existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` names remain unchanged. The Supabase client and backend behavior were not modified.

The calculator page is the callback owner. With `VITE_APP_BASE_PATH=/calculators/`, password recovery resolves to `/calculators/reset-password`, and hash/query tokens are preserved for the recovery component. The plugin/WordPress stage must ensure that `/calculators/reset-password` resolves to the same page and that the exact callback URL is present in the Supabase Auth redirect allowlist. No Supabase dashboard changes were made here.

## Security and caching

- Enqueue assets with normal WordPress versioning based on the build manifest or Git commit.
- Serve JavaScript, CSS, fonts, and images from the same approved HTTPS origin where possible.
- Confirm font and image CORS headers if assets are served from a separate CDN.
- Do not expose `.env`, credentials, Git metadata, source maps, or development files.
- Test cache invalidation after each hashed build.

## WordPress stage still required

Implement the isolated shortcode/plugin, page-only enqueue conditions, the asset-base build, recovery-page handling/rewrite, and browser testing inside the real Astra/Elementor page. Do not replace the live page or upload this package without those tests.
