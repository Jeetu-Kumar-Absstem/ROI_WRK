<?php
require_once __DIR__ . '/../../includes/form-fields.php';
require_once __DIR__ . '/../../includes/report-layout.php';
$liquidCatalog = require __DIR__ . '/../../data/gas-catalog.php';
$liquidPurities = array_combine(array_map('strval', $liquidCatalog['purities']), array_map(fn($p) => "{$p}%", $liquidCatalog['purities']));
$liquidLoadFactors = array_combine(array_map('strval', $liquidCatalog['loadFactorsLiquid']), array_map(fn($f) => number_format((float)$f, 2), $liquidCatalog['loadFactorsLiquid']));
$liquidInterestRates = array_combine(array_map('strval', $liquidCatalog['interestRates']), array_map(fn($r) => "{$r}%", $liquidCatalog['interestRates']));
$liquidDepRates = array_combine(array_map('strval', $liquidCatalog['depreciationRates']), array_map(fn($r) => "{$r}%", $liquidCatalog['depreciationRates']));
?>
<section class="roi-php-calculator" data-calculator="psa-vs-liquid" data-group="new-psa">
    <div class="roi-download-row roi-screen-only">
        <button type="button" class="roi-primary-button roi-download-button" data-download-pdf>
            <svg class="roi-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
            <span>Download PDF</span>
        </button>
    </div>
    <form class="roi-calculator-form roi-liquid-form" data-calculator-form>
        <div class="roi-liquid-layout">
            <aside class="roi-liquid-input-column">
                <div class="roi-panel-title">
                    <svg class="roi-panel-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/></svg>
                    <h3>System Configuration</h3>
                </div>
                <?php roi_select('gasType', 'Gas Type', 'nitrogen', ['nitrogen' => 'Nitrogen', 'oxygen' => 'Oxygen']); ?>
                <div class="roi-inline-fields">
                    <div><?php roi_input('liquidUsedPerDay', 'Daily Use', 10000, ''); ?></div>
                    <div><?php roi_select('liquidUnit', 'Unit', 'Sm³', ['Nm³' => 'Nm³', 'Sm³' => 'Sm³', 'Kg' => 'Kg', 'Liters' => 'Liters']); ?></div>
                </div>
                <p class="roi-field-note">Daily Use in Nm³: <strong data-derived="daily-nm3">—</strong></p>
                <div class="roi-inline-fields">
                    <div><?php roi_input('plantRunningHours', 'Hours/Day', 24, ''); ?></div>
                    <div><?php roi_input('workingDaysPerMonth', 'Days/Month', 25, ''); ?></div>
                </div>
                <label class="roi-field"><span class="roi-field__label">Current Gas Cost</span></label>
                <div class="roi-inline-fields">
                    <div><label class="roi-field"><input name="gasCost" type="number" value="15" min="0" step="any" data-input aria-label="Current Gas Cost"></label></div>
                    <div><?php roi_select('gasCostUnit', '', 'Nm³', ['Sm³' => 'Sm³', 'Nm³' => 'Nm³', 'Kg' => 'Kg', 'Liters' => 'Liters']); ?></div>
                </div>
                <p class="roi-field-note">Cost per Nm³: <strong data-derived="unit-price">—</strong></p>
                <?php roi_input('monthlyRentalCost', 'Monthly Rental (₹)', 50000, ''); ?>
                <?php roi_select('purity', 'Purity (%)', '95', $liquidPurities); ?>
                <?php roi_select('loadFactor', 'Load Factor', '0.9', $liquidLoadFactors); ?>
                <?php roi_input('psaPlantFlow', 'PSA Plant Flow', '—', '', 'text'); ?>
                <?php roi_input('compressorKW', 'Compressor Unit kW', '—', '', 'text'); ?>
                <?php roi_input('boosterUnitKW', 'Booster Unit KW', 0, '', 'number', '0.1'); ?>
                <?php roi_input('totalPowerConsumption', 'Total Power Consumption', '—', '', 'text'); ?>
                <?php roi_input('powerCostPerUnit', 'Power Cost (₹/kWh)', 8, '', 'number', '0.1'); ?>
                <?php roi_input('investmentCost', 'Investment Cost (₹)', 5000000, ''); ?>
                <?php roi_input('annualMaintenanceCost', 'Annual Maintenance (₹)', 75000, ''); ?>
                <?php roi_select('interestRate', 'Interest Rate (%)', '0', $liquidInterestRates); ?>
                <?php roi_select('depreciationRate', 'Depreciation Rate (%)', '0', $liquidDepRates); ?>
                <div class="roi-large-flow-box" data-liquid-large-flow hidden>
                    <?php roi_select('selectedFlow', 'Select PSA Unit Flow', '', []); ?>
                </div>
            </aside>

            <div class="roi-liquid-results-column">
                <div class="roi-liquid-cost-grid">
                    <section class="roi-liquid-card roi-liquid-card--current">
                        <h3>₹ &nbsp; Current System Costs</h3>
                        <div class="roi-cost-list">
                            <div><span>Monthly Consumption:</span><strong data-result="monthly-consumption">— Nm³</strong></div>
                            <div><span>Unit Cost:</span><strong data-result="current-unit-cost">—/Nm³</strong></div>
                            <div><span>Monthly Gas Cost:</span><strong data-result="monthly-gas-cost">—</strong></div>
                            <div><span>Monthly Rental:</span><strong data-result="monthly-rental">—</strong></div>
                            <div class="roi-cost-total"><span>Total Monthly Cost:</span><strong data-result="current-monthly-cost">—</strong></div>
                        </div>
                    </section>
                    <section class="roi-liquid-card roi-liquid-card--psa">
                        <h3>ϟ &nbsp; PSA System Costs</h3>
                        <div class="roi-cost-list">
                            <div><span>Per Hour Consumption:</span><strong data-result="hourly-consumption">— Nm³/hr</strong></div>
                            <div><span>PSA Plant Flow:</span><strong data-result="psa-flow">— Nm³/hr</strong></div>
                            <div><span>Compressor KW:</span><strong data-result="compressor-kw">— kW</strong></div>
                            <div><span>Booster Unit KW:</span><strong data-result="booster-kw">— kW</strong></div>
                            <div><span>Power Consumption:</span><strong data-result="power-consumption">— kW</strong></div>
                            <div><span>Unit Cost PSA:</span><strong data-result="psa-unit-cost">—/Nm³</strong></div>
                            <div><span>Monthly Power Cost:</span><strong data-result="monthly-power-cost">—</strong></div>
                            <div><span>Monthly Maintenance:</span><strong data-result="monthly-maintenance">—</strong></div>
                            <div data-result-row="monthly-interest" hidden><span>Monthly Interest:</span><strong data-result="monthly-interest">—</strong></div>
                            <div data-result-row="monthly-depreciation" hidden><span>Monthly Depreciation (Tax Deduction):</span><strong class="is-green" data-result="monthly-depreciation">—</strong></div>
                            <div class="roi-cost-total"><span>Total Monthly Cost:</span><strong data-result="psa-monthly-cost">—</strong></div>
                        </div>
                    </section>
                </div>
                <div class="roi-liquid-chart-grid">
                    <section class="roi-liquid-chart-card">
                        <h3>Monthly &amp; Annual Cost Comparison</h3>
                        <div class="roi-chart-wrap"><svg data-chart="cost" viewBox="0 0 460 220" role="img" aria-label="Monthly and annual cost comparison"></svg></div>
                        <div class="roi-chart-legend"><span class="is-blue">Monthly Cost</span><span class="is-green">Annual Cost</span></div>
                    </section>
                    <section class="roi-liquid-chart-card">
                        <h3>Return on Investment (ROI)</h3>
                        <div class="roi-chart-wrap"><svg data-chart="roi" viewBox="0 0 460 220" role="img" aria-label="Cumulative cash flow"></svg></div>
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
                                    <tr data-yearly-row="<?= $year ?>"><td>Year <?= $year ?></td><td data-yearly-current>—</td><td data-yearly-psa>—</td><td class="is-green" data-yearly-savings>—</td></tr>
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
        'psa-vs-liquid',
        'PSA vs. Liquid Supply: A Cost-Benefit Analysis',
        '<p>This report presents a comprehensive financial analysis comparing the current expenditure on liquid nitrogen/oxygen supply with the projected costs and savings of implementing an on-site PSA (Pressure Swing Adsorption) generation plant. The evaluation indicates substantial long-term financial benefits, a rapid return on investment, and enhanced operational autonomy.</p>'
    );
    ?>
</section>
