# PSA Vs PSA + Deoxo Implementation

Date: 2026-12-14

Implemented the PSA Vs PSA + Deoxo calculator as an independent PHP tab without changing the React application.

## Completed

- Added `includes/deoxo-calculation.php` with the audited React calculation path: PSA/deoxo compressor loading, hydrogen/ammonia consumption, cooling-water cost, dryer/cracker power, annual costs, ten-year lifecycle cost, savings, payback and year 0–10 data.
- Added `api/calculate-deoxo.php` JSON endpoint.
- Rebuilt the tab layout with operational inputs, PSA configuration, PSA + Deoxo configuration, reagent selection, plant costs, selected-model details, comparison cards and ten-year table.
- Added inline SVG lifecycle-cost and input-power charts with hover tooltips.
- Corrected the charts after visual comparison with the original React tab: added gridlines, axes, rupee-lakh scale, year 0–10 labels, 0/50/100/150/200 kW scale, data-driven line geometry, point styling and bar hover details.
- Added browser print-to-PDF behavior to the Download PDF button.
- Reused the PHP gas/compressor catalog and added the missing 99.999% nitrogen model rows required by this tab.

## Default parity check

The local endpoint was tested with the reference inputs (300 Nm³/hr, ₹9/kWh, 8,000 hours/year, 0.90 utilization, Hydrogen, ₹100/kg, ₹2/m³):

- PSA: 304 Nm³/hr, 220 kW compressor, 191.65 kW total input power, annual power cost ₹1,37,98,616.
- PSA + Deoxo: 307 Nm³/hr base model, 75 kW compressor, 61.98 kW total input power, annual power cost ₹42,10,336, Deoxo utility cost ₹39,24,000.
- Annual operating savings: ₹56,64,280.
- Ten-year lifecycle savings: ₹5,66,42,800.
- Payback: 10.6 months.

PHP and JavaScript syntax checks passed, and the JSON endpoint returned `ok: true` for the reference case.

## Next stage

Run a browser-level visual pass for this tab at desktop and mobile widths, then add parity fixtures for Hydrogen and Ammonia edge cases before moving to broader report/export polish. Authentication remains deferred.
