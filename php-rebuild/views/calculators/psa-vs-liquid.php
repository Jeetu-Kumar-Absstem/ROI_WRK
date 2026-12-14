<?php require_once __DIR__ . '/../../includes/form-fields.php'; ?>
<section class="roi-php-calculator" data-calculator="psa-vs-liquid" data-group="new-psa">
    <div class="roi-calculator-heading"><div><p class="roi-php-app__eyebrow">New PSA plant</p><h2>PSA Vs Liquid</h2><p>Compare current liquid gas supply with an on-site PSA system.</p></div><button type="button" class="roi-primary-button roi-download-button" data-download-pdf>↓ Download PDF</button></div>
    <form class="roi-calculator-form roi-liquid-form" data-calculator-form>
        <div class="roi-liquid-layout">
            <aside class="roi-liquid-input-column">
                <?php roi_section('System configuration'); ?>
                <?php roi_select('gasType', 'Gas type', 'nitrogen', ['nitrogen' => 'Nitrogen', 'oxygen' => 'Oxygen']); ?>
                <div class="roi-inline-fields"><div><?php roi_input('liquidUsedPerDay', 'Daily use', 10000, ''); ?></div><div><?php roi_select('liquidUnit', 'Unit', 'Sm³', ['Nm³' => 'Nm³', 'Sm³' => 'Sm³', 'Kg' => 'Kg', 'Liters' => 'Liters']); ?></div></div>
                <p class="roi-field-note">Daily use in Nm³: <strong data-derived="daily-nm3">—</strong></p>
                <div class="roi-inline-fields"><div><?php roi_input('plantRunningHours', 'Hours / Day', 24, ''); ?></div><div><?php roi_input('workingDaysPerMonth', 'Days / Month', 25, ''); ?></div></div>
                <?php roi_input('gasCost', 'Current gas cost', 15, ''); ?>
                <?php roi_select('gasCostUnit', 'Cost unit', 'Nm³', ['Nm³' => 'Nm³', 'Sm³' => 'Sm³', 'Kg' => 'Kg', 'Liters' => 'Liters']); ?>
                <p class="roi-field-note">Cost per Nm³: <strong data-derived="unit-price">—</strong></p>
                <?php roi_input('monthlyRentalCost', 'Monthly rental (₹)', 50000, ''); ?>
                <?php roi_select('purity', 'Purity (%)', '95', ['95' => '95%', '97' => '97%', '98' => '98%', '99' => '99%', '99.5' => '99.5%', '99.9' => '99.9%', '99.99' => '99.99%']); ?>
                <?php roi_select('loadFactor', 'Load factor', '0.9', ['0.8' => '0.80', '0.85' => '0.85', '0.9' => '0.90', '0.95' => '0.95', '1' => '1.00', '1.1' => '1.10']); ?>
                <?php roi_input('psaPlantFlow', 'PSA plant flow', '—', 'Nm³/hr', 'text'); ?>
                <?php roi_input('compressorKW', 'Compressor unit kW', '—', 'kW', 'text'); ?>
                <?php roi_input('boosterUnitKW', 'Booster unit kW', 0, 'kW'); ?>
                <?php roi_input('powerCostPerUnit', 'Power cost (₹/kWh)', 8, ''); ?>
                <?php roi_input('investmentCost', 'Investment cost (₹)', 5000000, ''); ?>
                <?php roi_input('annualMaintenanceCost', 'Annual maintenance (₹)', 75000, ''); ?>
                <?php roi_select('interestRate', 'Interest rate (%)', '0', ['0' => '0%', '5' => '5%', '7.5' => '7.5%', '10' => '10%']); ?>
                <?php roi_select('depreciationRate', 'Depreciation rate (%)', '0', ['0' => '0%', '5' => '5%', '10' => '10%']); ?>
                <div class="roi-form-actions"><button type="button" class="roi-secondary-button" data-reset-form>Reset</button><button type="button" class="roi-primary-button" data-preview-form>Preview</button></div>
            </aside>

            <div class="roi-liquid-results-column">
                <div class="roi-liquid-cost-grid">
                    <section class="roi-liquid-card roi-liquid-card--current"><h3>₹ &nbsp; Current System Costs</h3><div class="roi-cost-list"><div><span>Monthly Consumption:</span><strong data-result="monthly-consumption">— Nm³</strong></div><div><span>Unit Cost:</span><strong data-result="current-unit-cost">— /Nm³</strong></div><div><span>Monthly Gas Cost:</span><strong data-result="monthly-gas-cost">—</strong></div><div><span>Monthly Rental:</span><strong data-result="monthly-rental">—</strong></div><div class="roi-cost-total"><span>Total Monthly Cost:</span><strong data-result="current-monthly-cost">—</strong></div></div></section>
                    <section class="roi-liquid-card roi-liquid-card--psa"><h3>ϟ &nbsp; PSA System Costs</h3><div class="roi-cost-list"><div><span>Per Hour Consumption:</span><strong data-result="hourly-consumption">— Nm³/hr</strong></div><div><span>PSA Plant Flow:</span><strong data-result="psa-flow">— Nm³/hr</strong></div><div><span>Compressor KW:</span><strong data-result="compressor-kw">— kW</strong></div><div><span>Booster Unit KW:</span><strong data-result="booster-kw">— kW</strong></div><div><span>Power Consumption:</span><strong data-result="power-consumption">— kW</strong></div><div><span>Unit Cost PSA:</span><strong data-result="psa-unit-cost">— /Nm³</strong></div><div><span>Monthly Power Cost:</span><strong data-result="monthly-power-cost">—</strong></div><div><span>Monthly Maintenance:</span><strong data-result="monthly-maintenance">—</strong></div><div class="roi-cost-total"><span>Total Monthly Cost:</span><strong data-result="psa-monthly-cost">—</strong></div></div></section>
                </div>
                <div class="roi-liquid-chart-grid"><section class="roi-liquid-chart-card"><h3>Monthly &amp; Annual Cost Comparison</h3><div class="roi-chart-wrap"><svg data-chart="cost" viewBox="0 0 460 220" role="img" aria-label="Monthly and annual cost comparison"></svg></div><div class="roi-chart-legend"><span class="is-blue">Monthly Cost</span><span class="is-green">Annual Cost</span></div></section><section class="roi-liquid-chart-card"><h3>Return on Investment (ROI)</h3><div class="roi-chart-wrap"><svg data-chart="roi" viewBox="0 0 460 220" role="img" aria-label="Cumulative cash flow"></svg></div><div class="roi-chart-legend"><span class="is-purple">Cumulative Cash Flow</span></div></section></div>
                <section class="roi-liquid-table-card"><h3>10-Year Cumulative Savings</h3><div class="roi-table-scroll"><table><thead><tr><th>Year</th><th>Current System Cost</th><th>PSA System Cost</th><th>Cumulative Savings</th></tr></thead><tbody><?php for ($year = 1; $year <= 10; $year++): ?><tr data-yearly-row="<?= $year ?>"><td>Year <?= $year ?></td><td data-yearly-current>—</td><td data-yearly-psa>—</td><td class="is-green" data-yearly-savings>—</td></tr><?php endfor; ?></tbody></table></div></section>
            </div>
        </div>
    </form>
</section>
