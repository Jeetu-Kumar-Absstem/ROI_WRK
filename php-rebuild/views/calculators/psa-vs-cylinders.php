<?php
require_once __DIR__ . '/../../includes/form-fields.php';
require_once __DIR__ . '/../../includes/report-layout.php';
$cylCatalog = require __DIR__ . '/../../data/gas-catalog.php';
$cylPurities = array_combine(array_map('strval', $cylCatalog['purities']), array_map(fn($p) => "{$p}%", $cylCatalog['purities']));
$cylLoadFactors = array_combine(array_map('strval', $cylCatalog['loadFactors']), array_map(fn($f) => number_format((float)$f, 2), $cylCatalog['loadFactors']));
$cylInterestRates = array_combine(array_map('strval', $cylCatalog['interestRates']), array_map(fn($r) => "{$r}%", $cylCatalog['interestRates']));
$cylDepRates = array_combine(array_map('strval', $cylCatalog['depreciationRates']), array_map(fn($r) => "{$r}%", $cylCatalog['depreciationRates']));
?>
<section class="roi-php-calculator" data-calculator="psa-vs-cylinders" data-group="new-psa" hidden>
    <div class="roi-download-row roi-screen-only">
        <button type="button" class="roi-primary-button roi-download-button" data-download-pdf>
            <svg class="roi-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
            <span>Download PDF</span>
        </button>
    </div>
    <form class="roi-calculator-form roi-cylinder-form" data-calculator-form>
        <div class="roi-cylinder-layout">
            <aside class="roi-cylinder-input-column">
                <div class="roi-panel-title">
                    <svg class="roi-panel-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></svg>
                    <h3>Input Parameters</h3>
                </div>
                <?php roi_select('gasType', 'Gas Type', 'nitrogen', ['nitrogen' => 'Nitrogen', 'oxygen' => 'Oxygen']); ?>
                <?php roi_input('cylindersPerDay', 'Cylinders per Day', 10, ''); ?>
                <?php roi_input('plantRunningHours', 'Plant Running Hours', 24, 'hrs/day'); ?>
                <?php roi_input('plantRunningDays', 'Plant Running Days', 30, 'days/month'); ?>
                <?php roi_select('cylinderVolume', 'Cylinder Volume', '7', ['7' => '7 m³', '10' => '10 m³', 'other' => 'Other']); ?>
                <?php roi_input('cylinderVolumeCustom', 'Custom Cylinder Volume', 0, 'm³'); ?>
                <?php roi_select('purity', 'Purity', '95', $cylPurities); ?>
                <?php roi_select('loadFactor', 'Load Factor', '0.9', $cylLoadFactors); ?>
                <?php roi_input('cylinderCost', 'Cylinder Cost', 1000, '₹/cylinder'); ?>
                <?php roi_input('powerCostPerUnit', 'Power Cost per Unit', 8, '₹/kWh'); ?>
                <?php roi_input('investmentCost', 'Investment Cost (₹)', 5000000, ''); ?>
                <?php roi_input('annualMaintenanceCost', 'Annual Maintenance (₹)', 75000, ''); ?>
                <?php roi_select('interestRate', 'Interest Rate (%)', '0', $cylInterestRates); ?>
                <?php roi_select('depreciationRate', 'Depreciation Rate (%)', '0', $cylDepRates); ?>

                <div class="roi-large-flow-box" data-cylinder-large-flow hidden>
                    <?php roi_input('flowRequiredPerHour', 'Flow Required Per Hour', '0.00', 'm³/hr', 'text'); ?>
                    <p class="roi-field-note">Auto calculated from consumption</p>
                    <p class="roi-choose-flow-heading">Choose Flow</p>
                    <?php roi_select('selectedFlow', 'Select Unit PSA Flow', '', []); ?>
                </div>

                <?php roi_input('psaPlantFlow', 'PSA Plant Flow Per Unit:', '0', 'm³/hr', 'text'); ?>
                <p class="roi-field-note">Auto matched from consumption</p>
                <?php roi_input('compressorKW', 'Compressor Unit kW', '0', 'kW', 'text'); ?>
                <p class="roi-field-note">Auto matched from consumption</p>
                <?php roi_input('cylinderOperatorCostMonth', 'Cylinder Operator Cost (Monthly)', 15000, '₹/month'); ?>
                <?php roi_input('psaOperatorCostMonth', 'PSA Operator Cost (Monthly)', 10000, '₹/month'); ?>
                <?php roi_input('rentalCost', 'Rental Cost (Monthly)', 5000, '₹/month'); ?>
            </aside>

            <div class="roi-cylinder-results-column">
                <div class="roi-cylinder-cost-grid">
                    <section class="roi-cylinder-card roi-cylinder-card--current">
                        <h3>₹ &nbsp; Cylinder System Costs</h3>
                        <div class="roi-cost-list">
                            <div><span>Gas Cost per m³:</span><strong data-result="cylinder-unit-cost">—/-</strong></div>
                            <div><span>Monthly Expense:</span><strong data-result="cylinder-monthly-expense">—</strong></div>
                            <div><span>Operator Cost (Annual):</span><strong data-result="cylinder-operator-cost">—</strong></div>
                            <div><span>Rental Cost (Annual):</span><strong data-result="cylinder-rental-cost">—</strong></div>
                            <div class="roi-cost-total"><span>Total Annual Cost:</span><strong data-result="cylinder-annual-cost">—</strong></div>
                        </div>
                    </section>
                    <section class="roi-cylinder-card roi-cylinder-card--psa">
                        <h3>ϟ &nbsp; PSA System Costs</h3>
                        <div class="roi-cost-list">
                            <div><span>Flow Required Per Hour:</span><strong data-result="flow-required">— m³/hr</strong></div>
                            <div><span>PSA Plant Flow:</span><strong data-result="psa-flow">— m³/hr</strong></div>
                            <div><span>Gas Cost per m³:</span><strong data-result="psa-unit-cost">—/-</strong></div>
                            <div><span>Power Consumption:</span><strong data-result="power-consumption">— kW</strong></div>
                            <div><span>Operator Cost (Annual):</span><strong data-result="psa-operator-cost">—</strong></div>
                            <div><span>Utilization Factor:</span><strong data-result="utilization-factor">—</strong></div>
                            <div data-result-row="cyl-annual-interest" hidden><span>Annual Interest:</span><strong data-result="cyl-annual-interest">—</strong></div>
                            <div data-result-row="cyl-annual-depreciation" hidden><span>Annual Depreciation (Tax Shield):</span><strong class="is-green" data-result="cyl-annual-depreciation">—</strong></div>
                            <div class="roi-cost-total"><span>Total Annual Cost:</span><strong data-result="psa-annual-cost">—</strong></div>
                        </div>
                    </section>
                </div>
                <div class="roi-cylinder-chart-grid">
                    <section class="roi-liquid-chart-card">
                        <h3>Monthly &amp; Annual Cost Comparison</h3>
                        <div class="roi-chart-wrap"><svg data-chart="cylinder-cost" viewBox="0 0 460 220" role="img" aria-label="Cylinder monthly and annual cost comparison"></svg></div>
                        <div class="roi-chart-legend"><span class="is-blue">Cylinder System</span><span class="is-green">PSA System</span></div>
                    </section>
                    <section class="roi-liquid-chart-card">
                        <h3>Return on Investment (ROI)</h3>
                        <div class="roi-chart-wrap"><svg data-chart="cylinder-roi" viewBox="0 0 460 220" role="img" aria-label="Cylinder cumulative cash flow"></svg></div>
                        <div class="roi-chart-legend"><span class="is-purple">Cumulative Cash Flow</span></div>
                    </section>
                </div>
                <section class="roi-liquid-table-card">
                    <h3>10-Year Cumulative Savings</h3>
                    <div class="roi-table-scroll">
                        <table>
                            <thead>
                                <tr><th>Year</th><th>Current System Cost</th><th>PSA System Cost</th><th>Cumulative Savings</th></tr>
                            </thead>
                            <tbody>
                                <?php for ($year = 1; $year <= 10; $year++): ?>
                                    <tr data-cylinder-year="<?= $year ?>"><td>Year <?= $year ?></td><td data-cylinder-current>—</td><td data-cylinder-psa>—</td><td class="is-green" data-cylinder-savings>—</td></tr>
                                <?php endfor; ?>
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </div>
    </form>

    <?php
    roi_render_new_psa_report_shell(
        'psa-vs-cylinders',
        'PSA vs. Cylinder Supply: A Cost-Benefit Analysis',
        '<p>This report presents a comprehensive financial analysis comparing the current expenditure on cylinder supply with the projected costs and savings of implementing an on-site PSA (Pressure Swing Adsorption) generation plant. The evaluation indicates substantial long-term financial benefits, a rapid return on investment, and enhanced operational autonomy.</p>'
    );
    ?>
</section>
