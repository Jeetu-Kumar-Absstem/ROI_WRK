# 04 — PSA Vs Liquid Reference UI

Date: 2026-12-14
Branch: `roi-php`
Status: Reference layout pass complete; calculation output wiring pending.

## Reference used

The supplied screenshots show the authenticated React PSA Vs Liquid screen at `/calculators/`. The visual structure used for this pass is:

1. A narrow left input column with vertically stacked system and financial inputs.
2. A wider right column with Current System Costs and PSA System Costs cards side by side.
3. Monthly & Annual Cost Comparison and Return on Investment charts beneath the cost cards.
4. A 10-Year Cumulative Savings table beneath the charts.
5. A Download PDF control aligned at the upper-right of the calculator content.

## PHP implementation

The layout is implemented in:

- `views/calculators/psa-vs-liquid.php`
- `css/calculators.css`
- `js/calculators/psa-vs-liquid.js`

The form inputs use the audited React defaults and labels. The result values, charts and table rows intentionally remain placeholders until `calculateLiquidRoi` and the exact React catalogs are ported.

The layout collapses to one column below the calculator breakpoint while retaining the same input-before-results order.

## Verification

- PHP syntax validation passed for the Liquid view and shared form helper.
- Local PHP server returned HTTP 200.
- Browser verification showed the Liquid input column, two cost cards, two chart panels and ten-year table.
- Browser console reported no errors.

## Next step

Port the complete React gas/compressor catalogs and wire `calculateLiquidRoi` into this layout. Replace placeholders with exact monthly/annual costs, ROI data, charts and cumulative table values, then compare against the supplied React reference inputs.
