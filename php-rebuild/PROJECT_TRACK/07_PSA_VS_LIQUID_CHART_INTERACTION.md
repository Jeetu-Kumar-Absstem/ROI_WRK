# 07 — PSA Vs Liquid Chart Interaction

Date: 2026-12-14
Branch: `roi-php`
Status: Implemented and browser verified.

## React behavior audited

The React PSA Vs Liquid screen uses Recharts:

- The cost chart has `Tooltip`, `Legend`, rupee-lakh Y-axis labels, and Monthly Cost/Annual Cost bars.
- The ROI chart has a `Tooltip`, rupee-lakh formatter, a zero `ReferenceLine` labeled Break-even, a monotone line, four-pixel dots, and six-pixel active dots.

## PHP implementation

The PHP version keeps the application dependency-free and reproduces those interactions with scoped SVG event handlers:

- Cost bars respond to mouse and keyboard focus, highlight both bars in the selected category, and show category, monthly cost and annual cost in a tooltip.
- ROI points respond to mouse and keyboard focus, enlarge on hover, and show year and cumulative cash flow in a tooltip.
- The ROI chart includes a dashed zero/break-even line and label.
- Axis labels remain formatted in Indian rupee lakhs, matching the React chart presentation.

## Verification

- Local browser inspection found four cost-bar targets, ten ROI point targets and one break-even line.
- Hovering a cost bar visibly displayed the tooltip with `Current Liquid Supply`, `Monthly Cost`, and `Annual Cost`.
- Browser console contained no errors or warnings.

## Next stage

Add calculation parity fixtures for additional liquid units/purities, then continue with PSA Vs Cylinders.
