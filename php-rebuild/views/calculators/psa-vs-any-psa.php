<?php require_once __DIR__ . '/../../includes/form-fields.php'; ?>
<section class="roi-php-calculator" data-calculator="psa-vs-any-psa" data-group="new-psa" hidden>
    <div class="roi-calculator-heading"><div><p class="roi-php-app__eyebrow">New PSA plant</p><h2>PSA Vs Any PSA</h2><p>Compare an ABSSTEM PSA system with another PSA system.</p></div><span class="roi-calculator-tag">Inputs</span></div>
    <form class="roi-calculator-form" data-calculator-form>
        <?php roi_section('Operating parameters'); ?><div class="roi-form-grid">
            <?php roi_select('gasType', 'Gas type', 'nitrogen', ['nitrogen' => 'Nitrogen', 'oxygen' => 'Oxygen']); ?>
            <?php roi_input('flowRequired', 'Required flow', 300, 'Nm³/hr'); ?>
            <?php roi_input('totalRunningHours', 'Total running hours', 8000, 'hrs/year'); ?>
            <?php roi_input('powerCostPerUnit', 'Power cost', 9, '₹ / kWh'); ?>
        </div>
        <?php roi_section('ABSSTEM PSA system'); ?><div class="roi-form-grid">
            <?php roi_input('absstemPlantFlow', 'PSA plant flow', 300, 'Nm³/hr'); ?>
            <?php roi_input('absstemAirRequirement', 'Required air flow', 330, 'CFM'); ?>
            <?php roi_input('absstemCompressorKW', 'Compressor power', 75, 'kW'); ?>
            <?php roi_input('absstemCompressorAirFlow', 'Compressor air flow', 520, 'CFM'); ?>
            <?php roi_select('absstemUtilization', 'Utilization factor', '0.9', ['0.8' => '0.80', '0.9' => '0.90', '1' => '1.00']); ?>
            <?php roi_input('absstemPlantCost', 'Plant cost', 5000000, '₹'); ?>
        </div>
        <?php roi_section('Competing PSA system'); ?><div class="roi-form-grid">
            <?php roi_input('competitionFlow', 'Competition flow', 100, 'Nm³/hr'); ?>
            <?php roi_input('competitionCompressorKW', 'Compressor power', 75, 'kW'); ?>
            <?php roi_select('competitionUtilization', 'Utilization factor', '1', ['0.8' => '0.80', '0.9' => '0.90', '1' => '1.00']); ?>
            <?php roi_input('competitionPlantCost', 'Plant cost', 5000000, '₹'); ?>
        </div>
        <div class="roi-form-actions"><button type="button" class="roi-secondary-button" data-reset-form>Reset inputs</button><button type="button" class="roi-primary-button" data-preview-form>Preview inputs</button></div>
    </form>
    <?php roi_result_panel('Comparison results'); ?>
</section>
