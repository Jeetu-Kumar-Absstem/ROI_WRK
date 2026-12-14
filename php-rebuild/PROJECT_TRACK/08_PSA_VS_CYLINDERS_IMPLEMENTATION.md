# 08 — PSA Vs Cylinders Implementation

Date: 2026-12-14
Branch: `roi-php`
Status: Implemented and locally verified.

## Formula and backend

The PHP engine in `includes/cylinder-calculation.php` follows the audited React `calculateCylinderRoi` path:

- Cylinder consumption is derived from cylinders/day, cylinder volume, and running hours.
- PSA flow and compressor are matched automatically from gas type and purity.
- Power, utilization, PSA unit cost, cylinder cost, operator cost, rental, maintenance, interest and depreciation are included.
- Yearly rows apply the React-style declining WDV interest/depreciation calculation and cumulative cash flow beginning with the investment cost.

The JSON endpoint is `api/calculate-cylinders.php`.

## UI and charts

The tab now contains the reference layout:

- Input Parameters column
- Cylinder System Costs and PSA System Costs cards
- Monthly & Annual Cost Comparison chart with separate cylinder/PSA scales
- ROI cumulative cash-flow line chart with zero reference line
- Ten-year cumulative savings table

Both charts include hover and keyboard-focus tooltips. The cylinder chart reports the selected category’s cylinder and PSA values; ROI points report year and cumulative cash flow.

## Default verification

The default React inputs return:

- Required flow: `2.92 m³/hr`
- PSA flow: `14 m³/hr`
- Compressor: `4 kW`
- Cylinder annual cost: `₹38,40,000/-`
- PSA annual cost: `₹3,81,624/-`
- Year 1 cumulative cash flow: `-₹15,41,624/-`

PHP syntax, JavaScript syntax, local API output, tab switching, cards, charts, table rows and browser console output were verified.

## Next stage

Add broader edge-case fixtures for cylinder volume, oxygen, purity and large-flow cases, then implement PSA vs Any PSA.
