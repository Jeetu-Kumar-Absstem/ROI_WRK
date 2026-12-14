<?php require_once __DIR__ . '/../../includes/form-fields.php'; ?>
<section class="roi-php-calculator" data-calculator="psa-vs-cylinders" data-group="new-psa" hidden>
    <div class="roi-calculator-heading"><div><p class="roi-php-app__eyebrow">New PSA plant</p><h2>PSA Vs Cylinders</h2><p>Compare cylinder supply costs with an on-site PSA system.</p></div><span class="roi-calculator-tag">Inputs</span></div>
    <form class="roi-calculator-form" data-calculator-form>
        <?php roi_section('Cylinder supply'); ?><div class="roi-form-grid">
            <?php roi_select('gasType', 'Gas type', 'nitrogen', ['nitrogen' => 'Nitrogen', 'oxygen' => 'Oxygen']); ?>
            <?php roi_input('cylindersPerDay', 'Cylinders per day', 10, 'cylinders'); ?>
            <?php roi_input('plantRunningHours', 'Plant running hours', 24, 'hrs/day'); ?>
            <?php roi_input('plantRunningDays', 'Plant running days', 30, 'days/month'); ?>
            <?php roi_select('cylinderVolume', 'Cylinder volume', '7', ['7' => '7 m³', '10' => '10 m³', 'other' => 'Other']); ?>
            <?php roi_input('cylinderVolumeCustom', 'Custom cylinder volume', 0, 'm³'); ?>
            <?php roi_input('cylinderCost', 'Cylinder cost', 1000, '₹ / cylinder'); ?>
            <?php roi_select('purity', 'Purity', '95', ['95' => '95%', '97' => '97%', '98' => '98%', '99' => '99%', '99.5' => '99.5%', '99.9' => '99.9%', '99.99' => '99.99%']); ?>
        </div>
        <?php roi_section('PSA operating and financial assumptions'); ?><div class="roi-form-grid">
            <?php roi_select('loadFactor', 'Load factor', '0.9', ['0.8' => '0.80', '0.85' => '0.85', '0.9' => '0.90', '0.95' => '0.95', '1' => '1.00', '1.1' => '1.10']); ?>
            <?php roi_input('powerCostPerUnit', 'Power cost', 8, '₹ / kWh'); ?>
            <?php roi_input('investmentCost', 'Investment cost', 5000000, '₹'); ?>
            <?php roi_input('annualMaintenanceCost', 'Annual maintenance', 75000, '₹ / year'); ?>
            <?php roi_input('interestRate', 'Interest rate', 0, '%'); ?>
            <?php roi_input('depreciationRate', 'Depreciation rate', 0, '%'); ?>
            <?php roi_input('selectedFlow', 'Selected PSA flow (optional)', 0, 'Nm³/hr'); ?>
            <?php roi_input('cylinderOperatorCostMonth', 'Cylinder operator cost', 15000, '₹ / month'); ?>
            <?php roi_input('psaOperatorCostMonth', 'PSA operator cost', 10000, '₹ / month'); ?>
            <?php roi_input('rentalCost', 'Rental cost', 5000, '₹ / month'); ?>
        </div>
        <div class="roi-form-actions"><button type="button" class="roi-secondary-button" data-reset-form>Reset inputs</button><button type="button" class="roi-primary-button" data-preview-form>Preview inputs</button></div>
    </form>
    <?php roi_result_panel(); ?>
</section>
