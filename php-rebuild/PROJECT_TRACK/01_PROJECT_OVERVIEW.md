# 01 — PHP Rebuild Stage 1 Overview

Date: 2026-12-14
Branch: `roi-php`
Status: Stage 1 scaffold complete.

## Scope completed

The initial PHP application shell was created inside `php-rebuild/` without modifying the existing React application, `test-roi`, WordPress deployment files, or database configuration.

Created files:

- `php-rebuild/index.php` — basic PHP entry point and semantic application layout.
- `php-rebuild/css/app.css` — styles scoped beneath `.roi-php-app`.
- `php-rebuild/js/app.js` — basic group and tab switching for the shell only.
- `php-rebuild/assets/.gitkeep` — reserves the asset directory without duplicating existing assets.

The shell reflects the audited React structure: new-PSA and existing-PSA groups, four new-PSA tabs, and the Maintenance tab. The content area is intentionally a placeholder.

## React entry-point findings

The React entry point is `src/main.tsx`. It mounts into `[data-absstem-roi-calculator]` for embedded builds or `#root` for standalone use, adds a `.roi-calculator` boundary, and renders `App` through an error boundary. `src/App.tsx` owns the authenticated shell, group selection, tab selection, and calculator component selection.

The PHP scaffold follows the same broad shell concept while remaining independent and omitting formulas, Supabase authentication, database operations, reports, and individual calculator components at this stage.

## Asset plan

Existing fonts and images remain in their current React/public locations. The PHP stylesheet uses a Lufga/system fallback until a proper standalone and WordPress-served asset mapping is defined. No assets were recreated or deleted; the existing files will be reused before report/UI implementation.

## Local run

From the repository root:

```powershell
php -S localhost:8080 -t php-rebuild
```

Open [http://localhost:8080](http://localhost:8080). Stop the server with `Ctrl+C`.

## Verification

The active branch was verified as `roi-php`. The PHP page was served successfully through the local PHP development server, and the shell's group/tab interaction was verified in the browser. No calculator formulas or authentication behavior was tested because they are intentionally not implemented yet.

## Next stage

Create golden calculation fixtures from the React calculation functions, then port the shared gas/compressor catalogs and matching logic. Implement calculator formulas only after each PHP/JavaScript result can be compared with the React reference.
