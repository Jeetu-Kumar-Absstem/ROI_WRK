<?php require_once __DIR__ . '/../../includes/form-fields.php'; ?>
<section class="roi-php-calculator" data-calculator="psa-vs-psa-deoxo" data-group="new-psa" hidden>
    <div class="roi-calculator-heading"><div><p class="roi-php-app__eyebrow">New PSA plant</p><h2>PSA Vs PSA + Deoxo</h2><p>Compare standard PSA nitrogen with a Deoxo polishing system.</p></div><span class="roi-calculator-tag">Inputs</span></div>
    <form class="roi-calculator-form" data-calculator-form>
        <?php roi_section('Operational parameters'); ?><div class="roi-form-grid">
            <?php roi_input('flowRequired', 'Required flow', 300, 'Nm³/hr'); ?>
            <?php roi_input('totalRunningHours', 'Total running hours', 8000, 'hrs/year'); ?>
            <?php roi_input('powerCostPerUnit', 'Power cost', 9, '₹ / kWh'); ?>
        </div>
        <?php roi_section('Standard PSA system'); ?><div class="roi-form-grid">
            <?php roi_input('psaFlow', 'PSA flow', 300, 'Nm³/hr'); ?>
            <?php roi_input('psaAirRequirement', 'Required air flow', 330, 'CFM'); ?>
            <?php roi_input('psaCompressorKW', 'Compressor power', 75, 'kW'); ?>
            <?php roi_input('psaCompressorAirFlow', 'Compressor air flow', 520, 'CFM'); ?>
            <?php roi_select('psaUtilizationFactor', 'Utilization factor', '0.9', ['0.8' => '0.80', '0.9' => '0.90', '1' => '1.00']); ?>
            <?php roi_input('psaPlantCost', 'Plant cost', 5000000, '₹'); ?>
        </div>
        <?php roi_section('Deoxo system'); ?><div class="roi-form-grid">
            <?php roi_input('deoxoFlow', 'Deoxo PSA flow', 300, 'Nm³/hr'); ?>
            <?php roi_input('deoxoAirRequirement', 'Required air flow', 330, 'CFM'); ?>
            <?php roi_input('deoxoCompressorKW', 'Compressor power', 75, 'kW'); ?>
            <?php roi_input('deoxoCompressorAirFlow', 'Compressor air flow', 520, 'CFM'); ?>
            <?php roi_select('deoxoUtilizationFactor', 'Utilization factor', '0.9', ['0.8' => '0.80', '0.9' => '0.90', '1' => '1.00']); ?>
            <?php roi_input('deoxoPlantCost', 'Plant cost', 5000000, '₹'); ?>
            <?php roi_select('reagentType', 'Reagent type', 'hydrogen', ['hydrogen' => 'Hydrogen', 'ammonia' => 'Ammonia']); ?>
            <?php roi_input('reagentCostPerKg', 'Reagent cost', 100, '₹ / kg'); ?>
            <?php roi_input('waterCostPerM3', 'Cooling water cost', 2, '₹ / m³'); ?>
            <?php roi_input('deoxoReagentConsumption', 'Reagent consumption', 0, 'kg/hr'); ?>
            <?php roi_input('dryerHeaterPower', 'Dryer heater power', 0, 'kW'); ?>
            <?php roi_input('ammoniaCrackerPower', 'Ammonia cracker power', 0, 'kW'); ?>
            <?php roi_input('coolingWaterFlow', 'Cooling water flow', 0, 'm³/hr'); ?>
        </div>
        <div class="roi-form-actions"><button type="button" class="roi-secondary-button" data-reset-form>Reset inputs</button><button type="button" class="roi-primary-button" data-preview-form>Preview inputs</button></div>
    </form>
    <?php roi_result_panel('Deoxo comparison results'); ?>
</section>
