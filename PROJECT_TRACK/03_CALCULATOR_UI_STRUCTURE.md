# 03 — Calculator UI Structure

Date: 2026-12-14
Branch: `roi-php`
Status: Stage 3 UI/input structure complete; calculation wiring pending.

## Structure implemented

The PHP rebuild now mirrors the React calculator boundaries:

- `views/calculators/psa-vs-liquid.php`
- `views/calculators/psa-vs-cylinders.php`
- `views/calculators/psa-vs-any-psa.php`
- `views/calculators/psa-vs-psa-deoxo.php`
- `views/calculators/maintenance.php`
- `js/calculators/psa-vs-liquid.js`
- `js/calculators/psa-vs-cylinders.js`
- `js/calculators/psa-vs-any-psa.js`
- `js/calculators/psa-vs-psa-deoxo.js`
- `js/calculators/maintenance.js`

Shared form markup is provided by `includes/form-fields.php`. Shared form reset/preview behavior is in `js/calculators/_form.js`. Calculator-specific styling is isolated in `css/calculators.css`, and all selectors remain rooted at `.roi-php-app`.

## UI coverage

The views include the audited React default input groups for:

- PSA Vs Liquid: gas, liquid usage/unit, running schedule, purity, current supply costs, rental, load factor, power, booster, investment and financial assumptions.
- PSA Vs Cylinders: gas, cylinder usage/volume/cost, running schedule, purity, load factor, power, investment, maintenance, operator, rental and large-flow selection.
- PSA Vs Any PSA: operating parameters, ABSSTEM system, competing PSA system, compressor/system utilization and plant costs.
- PSA Vs PSA + Deoxo: operational parameters, standard PSA system, Deoxo PSA system, reagent type/cost, water, reagent consumption, heater, cracker and cooling-water inputs.
- Maintenance: both CMC Calculator 1 and CMC Calculator 2 input sets, with their own sub-tabs.

Result panels and action controls are present but intentionally do not calculate yet. The current preview action confirms that inputs are captured; it does not represent ROI output.

## Verification

- PHP syntax validation passed for the entry point and shared form helper.
- Local PHP server returned HTTP 200 for the page, calculator CSS and module JavaScript.
- Browser verification confirmed Liquid, Cylinders, Any PSA, PSA + Deoxo, Maintenance and CMC Calculator 2 headings switch correctly.
- Browser console contained no errors after loading `app.js` as an ES module.

## Next step

Port the exact React production catalogs and wire the Liquid calculation first. Add real result cards, charts and report sections only after golden React-vs-PHP results match.
