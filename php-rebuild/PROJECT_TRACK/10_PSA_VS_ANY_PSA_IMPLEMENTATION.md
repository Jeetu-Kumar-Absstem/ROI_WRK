# 10 — PSA Vs Any PSA Implementation

Date: 2026-12-14
Branch: `roi-php`
Status: Implemented and locally verified.

## Formula and backend

The PHP engine in `includes/any-psa-calculation.php` ports the audited `calculateResults` behavior from `src/components/calculator.ts`:

- ABSSTEM power uses compressor load, utilization and required-flow utilization.
- Competition power uses compressor power, utilization and required-flow utilization.
- Annual power costs, ten-year lifecycle costs, annual savings, total savings and payback-style ROI are returned.
- Year 0–10 lifecycle rows are returned for charts and the table.

The endpoint is `api/calculate-any-psa.php`.

## UI behavior

- Operational parameters are separated from ABSSTEM and competition system configuration.
- ABSSTEM purity and flow options are filtered by gas type; compressor capacity is matched automatically from the selected flow’s air requirement.
- The initial blank-flow state intentionally shows zero result cards, matching React before a model is selected.
- Selecting an ABSSTEM flow populates model/compressor values and all calculations.
- The competition system remains manually configurable.

## Charts and verification

The tab includes:

- Ten-year cumulative cost projection line chart
- Total input power comparison bar chart
- Annual power cost comparison pie chart
- Hover/focus tooltips on chart points, bars and pie slices
- Ten-year comparison table

The default blank-flow state and a selected 287 Nm³/hr nitrogen model were tested locally. The selected state returned 90 kW / 602 CFM compressor matching, populated all cards and charts, and produced ten-year rows without browser console errors.

## Next stage

Add broader parity fixtures for all three completed tabs, then implement PSA Vs PSA + Deoxo.
