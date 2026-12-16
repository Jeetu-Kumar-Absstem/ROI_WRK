# 05 — PSA Vs Liquid Calculation and Charts

Date: 2026-12-14
Branch: `roi-php`
Status: Implemented and locally tested.

## What was added

- `includes/liquid-calculation.php` ports the audited `calculateLiquidRoi` behavior: unit conversion, hourly/monthly consumption, purity flow selection, compressor matching, multi-unit scaling, power, PSA cost, annual savings, ROI and payback.
- `data/gas-catalog.php` provides the PHP compressor and gas-flow catalog used by the endpoint.
- `api/calculate-liquid.php` accepts JSON input and returns calculation results, comparison chart data, ROI series and ten-year rows.
- `js/calculators/psa-vs-liquid.js` sends form inputs to the endpoint and updates every result card, derived value, chart and table row.
- The charts use scoped inline SVG, so the calculator does not need a third-party chart dependency.

## Reference verification

With the audited default inputs (10,000 Sm³/day, 24 hours/day, 25 days/month, ₹15/Nm³, ₹50,000 rental, 95% purity, 0.90 load factor, ₹8/kWh, ₹5,000,000 investment and ₹75,000 annual maintenance), the local API returns:

- Daily equivalent: 9,478 Nm³; monthly consumption: 236,950 Nm³.
- Current monthly cost: ₹3,604,250.
- PSA flow: 433 Nm³/hr; compressor: 75 kW; power: 67.5 kW.
- PSA unit cost: approximately ₹1.2471/Nm³; PSA monthly cost: approximately ₹301,753.
- Annual savings: approximately ₹39,629,958.

These values populate the same cards and chart/table regions shown in the supplied React reference screenshots.

## Testing

- `php -l` passed for all PHP files.
- `node --check` passed for the updated PSA Vs Liquid browser modules.
- The default request was posted to `http://localhost:8080/api/calculate-liquid.php` and returned `ok: true` with complete result, chart and ten-year data.
- Authentication and Supabase operations are not included in this stage, as requested.

## Next stage

Add edge-case/golden parity fixtures for liquid inputs and then implement PSA Vs Cylinders using the same backend/view/module separation.
