<?php require_once __DIR__ . '/../../includes/form-fields.php'; ?>
<section class="roi-php-calculator" data-calculator="psa-vs-cylinders" data-group="new-psa" hidden>
    <div class="roi-calculator-heading"><div><p class="roi-php-app__eyebrow">New PSA plant</p><h2>PSA Vs Cylinders</h2><p>Compare cylinder supply costs with an on-site PSA system.</p></div><button type="button" class="roi-primary-button roi-download-button" data-download-pdf>↓ Download PDF</button></div>
    <form class="roi-calculator-form roi-cylinder-form" data-calculator-form>
        <div class="roi-cylinder-layout">
            <aside class="roi-cylinder-input-column">
                <?php roi_section('Input parameters'); ?>
                <?php roi_select('gasType', 'Gas type', 'nitrogen', ['nitrogen'=>'Nitrogen','oxygen'=>'Oxygen']); ?>
                <?php roi_input('cylindersPerDay', 'Cylinders per day', 10, ''); ?>
                <?php roi_input('plantRunningHours', 'Plant running hours', 24, 'hrs/day'); ?>
                <?php roi_input('plantRunningDays', 'Plant running days', 30, 'days/month'); ?>
                <?php roi_select('cylinderVolume', 'Cylinder volume', '7', ['7'=>'7 m³','10'=>'10 m³','other'=>'Other']); ?>
                <?php roi_input('cylinderVolumeCustom', 'Custom cylinder volume', 0, 'm³'); ?>
                <?php roi_select('purity', 'Purity', '95', ['95'=>'95%','97'=>'97%','98'=>'98%','99'=>'99%','99.5'=>'99.5%','99.9'=>'99.9%','99.99'=>'99.99%']); ?>
                <?php roi_select('loadFactor', 'Load factor', '0.9', ['0.8'=>'0.80','0.85'=>'0.85','0.9'=>'0.90','0.95'=>'0.95','1'=>'1.00','1.1'=>'1.10']); ?>
                <?php roi_input('cylinderCost', 'Cylinder cost', 1000, '₹/cylinder'); ?>
                <?php roi_input('powerCostPerUnit', 'Power cost per unit', 8, '₹/kWh'); ?>
                <?php roi_input('investmentCost', 'Investment cost (₹)', 5000000, ''); ?>
                <?php roi_input('annualMaintenanceCost', 'Annual maintenance (₹)', 75000, ''); ?>
                <?php roi_select('interestRate', 'Interest rate (%)', '0', ['0'=>'0%','5'=>'5%','7.5'=>'7.5%','10'=>'10%']); ?>
                <?php roi_select('depreciationRate', 'Depreciation rate (%)', '0', ['0'=>'0%','5'=>'5%','10'=>'10%']); ?>
                <?php roi_input('cylinderOperatorCostMonth', 'Cylinder operator cost', 15000, '₹/month'); ?>
                <?php roi_input('psaOperatorCostMonth', 'PSA operator cost', 10000, '₹/month'); ?>
                <?php roi_input('rentalCost', 'Rental cost', 5000, '₹/month'); ?>
                <p class="roi-field-note">PSA flow and compressor are matched automatically from consumption.</p>
                <?php roi_input('psaPlantFlow', 'PSA plant flow', '—', 'm³/hr', 'text'); ?>
                <?php roi_input('compressorKW', 'Compressor unit kW', '—', 'kW', 'text'); ?>
                <div class="roi-form-actions"><button type="button" class="roi-secondary-button" data-reset-form>Reset</button><button type="button" class="roi-primary-button" data-preview-form>Preview</button></div>
            </aside>
            <div class="roi-cylinder-results-column">
                <div class="roi-cylinder-cost-grid">
                    <section class="roi-cylinder-card roi-cylinder-card--current"><h3>₹ &nbsp; Cylinder System Costs</h3><div class="roi-cost-list"><div><span>Gas Cost per m³:</span><strong data-result="cylinder-unit-cost">—/-</strong></div><div><span>Monthly Expense:</span><strong data-result="cylinder-monthly-expense">—</strong></div><div><span>Operator Cost (Annual):</span><strong data-result="cylinder-operator-cost">—</strong></div><div><span>Rental Cost (Annual):</span><strong data-result="cylinder-rental-cost">—</strong></div><div class="roi-cost-total"><span>Total Annual Cost:</span><strong data-result="cylinder-annual-cost">—</strong></div></div></section>
                    <section class="roi-cylinder-card roi-cylinder-card--psa"><h3>ϟ &nbsp; PSA System Costs</h3><div class="roi-cost-list"><div><span>Flow Required Per Hour:</span><strong data-result="flow-required">— m³/hr</strong></div><div><span>PSA Plant Flow:</span><strong data-result="psa-flow">— m³/hr</strong></div><div><span>Gas Cost per m³:</span><strong data-result="psa-unit-cost">—/-</strong></div><div><span>Power Consumption:</span><strong data-result="power-consumption">— kW</strong></div><div><span>Operator Cost (Annual):</span><strong data-result="psa-operator-cost">—</strong></div><div><span>Utilization Factor:</span><strong data-result="utilization-factor">—</strong></div><div class="roi-cost-total"><span>Total Annual Cost:</span><strong data-result="psa-annual-cost">—</strong></div></div></section>
                </div>
                <div class="roi-cylinder-chart-grid"><section class="roi-liquid-chart-card"><h3>Monthly &amp; Annual Cost Comparison</h3><div class="roi-chart-wrap"><svg data-chart="cylinder-cost" viewBox="0 0 460 220" role="img" aria-label="Cylinder monthly and annual cost comparison"></svg></div><div class="roi-chart-legend"><span class="is-blue">Cylinder System</span><span class="is-green">PSA System</span></div></section><section class="roi-liquid-chart-card"><h3>Return on Investment (ROI)</h3><div class="roi-chart-wrap"><svg data-chart="cylinder-roi" viewBox="0 0 460 220" role="img" aria-label="Cylinder cumulative cash flow"></svg></div><div class="roi-chart-legend"><span class="is-purple">Cumulative Cash Flow</span></div></section></div>
                <section class="roi-liquid-table-card"><h3>10-Year Cumulative Savings</h3><div class="roi-table-scroll"><table><thead><tr><th>Year</th><th>Current System Cost</th><th>PSA System Cost</th><th>Cumulative Savings</th></tr></thead><tbody><?php for ($year=1;$year<=10;$year++): ?><tr data-cylinder-year="<?= $year ?>"><td>Year <?= $year ?></td><td data-cylinder-current>—</td><td data-cylinder-psa>—</td><td class="is-green" data-cylinder-savings>—</td></tr><?php endfor; ?></tbody></table></div></section>
            </div>
        </div>
    </form>
</section>
