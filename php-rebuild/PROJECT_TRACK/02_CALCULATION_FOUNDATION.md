# 02 — Calculation Foundation

Date: 2026-12-14
Branch: `roi-php`
Status: Stage 2 foundation complete; full calculator parity not started.

## Implemented

Added `php-rebuild/js/flow-matching.js` with two browser-compatible ES module functions:

- `findMatchingFlow(requiredFlow, purity, flowData, options)`
- `findMatchingCompressor(requiredAirFlow, compressorData)`

The functions follow the audited React semantics: purity filtering, ascending flow selection, largest-flow fallback, optional multi-unit selection by minimum unit count and overshoot, compressor-capacity filtering, and smallest suitable compressor selection.

Catalog data is injected by the caller. This is intentional: the complete React catalog has not yet been ported, and the PHP rebuild must not silently invent or omit catalog rows.

## Fixtures and verification

Added `php-rebuild/tests/fixtures/flow-matching-fixtures.json` and `php-rebuild/tests/flow-matching.test.js`.

The fixture suite covers:

- smallest single unit at or above a required flow;
- largest available fallback;
- multi-unit selection;
- purity filtering;
- unsupported purity;
- compressor matching and no-match behavior;
- compressor-limited multi-unit matching.

Command executed:

```powershell
node --test php-rebuild/tests/flow-matching.test.js
```

Result: 9 fixture checks passed.

PHP validation also passed:

```powershell
php -l php-rebuild/index.php
php -l php-rebuild/includes/config.php
```

## Environment handling

Added `php-rebuild/.env.example` with placeholders only and `php-rebuild/includes/config.php`, which reads `ABSSTEM_*` values from the process environment. The existing root `.env` was not copied, modified, or committed. No service-role key is used or exposed.

## Not implemented yet

This stage does not implement ROI formulas, calculator UI components, Supabase authentication, database operations, PDF generation, or WordPress integration. The complete React production catalogs still need to be ported exactly before full formula fixtures can be trusted.

## Next stage

Port the complete React catalogs into the PHP rebuild, then create golden fixtures for the shared ROI calculations and compare their outputs with the React reference implementation.
