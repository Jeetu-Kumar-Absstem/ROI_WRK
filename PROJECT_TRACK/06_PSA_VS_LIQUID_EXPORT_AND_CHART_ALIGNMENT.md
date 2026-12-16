# 06 — PSA Vs Liquid Export and Chart Alignment

Date: 2026-12-14
Branch: `roi-php`
Status: Implemented and locally verified.

## Changes

- Enabled the PSA Vs Liquid Download PDF control. It now opens the browser print dialog with print-specific CSS; choose “Save as PDF” to download the report.
- Removed `Selected unit flow (optional)` from the Liquid calculator UI. The backend continues to default that internal input to zero so the existing matching behavior is preserved.
- Added rupee-scaled axis labels to the monthly/annual comparison chart and ROI chart.
- Kept the existing scoped SVG bar and line rendering, ten-year table, and result-card calculations.

## Verification

- The rendered page no longer contains the optional selected-flow control.
- The charts expose rupee axis labels such as `₹450.0L` and cumulative cash-flow labels.
- The Download PDF click reached the browser print flow during local testing; the native print dialog takes focus, after which the user can select Save as PDF.
- No browser console errors were reported.

## Next stage

Continue with PSA Vs Cylinders after adding broader PSA Vs Liquid edge-case parity fixtures.
