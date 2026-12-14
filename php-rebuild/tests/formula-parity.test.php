<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/liquid-calculation.php';
require_once __DIR__ . '/../includes/cylinder-calculation.php';
require_once __DIR__ . '/../includes/any-psa-calculation.php';
require_once __DIR__ . '/../includes/deoxo-calculation.php';
require_once __DIR__ . '/../includes/cmc-calculation.php';

function assert_close(float $actual, float $expected, float $tolerance, string $label): void
{
    if (abs($actual - $expected) > $tolerance) {
        fwrite(STDERR, "FAIL [{$label}]: expected {$expected}, got {$actual}\n");
        exit(1);
    }
}

function assert_true(bool $condition, string $label): void
{
    if (!$condition) {
        fwrite(STDERR, "FAIL [{$label}]\n");
        exit(1);
    }
}

$passed = 0;

// 1. PSA Vs Liquid — Default & Edge cases
$liqDefault = calculate_liquid_roi([
    'gasType' => 'nitrogen',
    'liquidUsedPerDay' => 10000,
    'liquidUnit' => 'Sm³',
    'plantRunningHours' => 24,
    'workingDaysPerMonth' => 25,
    'gasCost' => 15,
    'gasCostUnit' => 'Nm³',
    'monthlyRentalCost' => 50000,
    'purity' => 95,
    'loadFactor' => 0.9,
    'powerCostPerUnit' => 8,
    'boosterUnitKW' => 0,
    'investmentCost' => 5000000,
    'annualMaintenanceCost' => 75000,
    'interestRate' => 0,
    'depreciationRate' => 0,
]);
assert_close((float) $liqDefault['perHourConsumption'], 394.9167, 0.01, 'liquid default hourly');
assert_close((float) $liqDefault['psaPlantFlow'], 433.0, 0.01, 'liquid default psa flow');
assert_close((float) $liqDefault['compressorKW'], 75.0, 0.01, 'liquid default compressor');
assert_close((float) $liqDefault['power'], 67.5, 0.01, 'liquid default power');
assert_close((float) $liqDefault['monthlyPSACost'], 301752.8868, 1.0, 'liquid default monthly psa cost');
assert_close((float) $liqDefault['annualSavings'], 39629958.0, 5.0, 'liquid default annual savings');
$passed++;

$liqOxygen = calculate_liquid_roi([
    'gasType' => 'oxygen',
    'liquidUsedPerDay' => 1000,
    'liquidUnit' => 'Liters',
    'plantRunningHours' => 24,
    'workingDaysPerMonth' => 30,
    'gasCost' => 20,
    'gasCostUnit' => 'Liters',
    'monthlyRentalCost' => 0,
    'purity' => 95,
    'loadFactor' => 0.9,
    'powerCostPerUnit' => 8,
    'investmentCost' => 2000000,
    'annualMaintenanceCost' => 50000,
]);
assert_close((float) $liqOxygen['psaPlantFlow'], 30.0, 0.01, 'liquid oxygen flow');
assert_close((float) $liqOxygen['compressorKW'], 37.0, 0.01, 'liquid oxygen compressor');
$passed++;

$liqLarge = calculate_liquid_roi([
    'gasType' => 'nitrogen',
    'liquidUsedPerDay' => 100000,
    'liquidUnit' => 'Nm³',
    'plantRunningHours' => 24,
    'workingDaysPerMonth' => 30,
    'gasCost' => 15,
    'gasCostUnit' => 'Nm³',
    'purity' => 95,
    'loadFactor' => 0.9,
    'powerCostPerUnit' => 8,
    'investmentCost' => 10000000,
    'annualMaintenanceCost' => 100000,
]);
assert_true((bool) $liqLarge['isLargeFlow'], 'liquid large flow flag');
assert_true((int) $liqLarge['psaPlantUnits'] >= 2, 'liquid multi-unit count');
$passed++;

// 2. PSA Vs Cylinders — Default & Interest/Depreciation parity
$cylDefault = calculate_cylinder_roi([
    'gasType' => 'nitrogen',
    'cylindersPerDay' => 10,
    'plantRunningHours' => 24,
    'plantRunningDays' => 30,
    'cylinderVolume' => 7,
    'purity' => 95,
    'loadFactor' => 0.9,
    'cylinderCost' => 1000,
    'powerCostPerUnit' => 8,
    'cylinderOperatorCostMonth' => 15000,
    'psaOperatorCostMonth' => 10000,
    'rentalCost' => 5000,
    'investmentCost' => 5000000,
    'annualMaintenanceCost' => 75000,
    'interestRate' => 0,
    'depreciationRate' => 0,
]);
assert_close((float) $cylDefault['perHourConsumption'], 2.9167, 0.01, 'cyl default hourly');
assert_close((float) $cylDefault['psaPlantFlow'], 14.0, 0.01, 'cyl default psa flow');
assert_close((float) $cylDefault['totalRunningCostCylinder'], 3840000.0, 1.0, 'cyl default annual cylinder');
assert_close((float) $cylDefault['totalRunningCostPSA'], 381624.0, 1.0, 'cyl default annual psa');
assert_close((float) $cylDefault['yearlyData'][0]['cumulativeSavings'], -1541624.0, 5.0, 'cyl yr1 cumulative');
$passed++;

$cylInterest = calculate_cylinder_roi([
    'gasType' => 'nitrogen',
    'cylindersPerDay' => 10,
    'plantRunningHours' => 24,
    'plantRunningDays' => 30,
    'cylinderVolume' => 7,
    'purity' => 95,
    'loadFactor' => 0.9,
    'cylinderCost' => 1000,
    'powerCostPerUnit' => 8,
    'cylinderOperatorCostMonth' => 15000,
    'psaOperatorCostMonth' => 10000,
    'rentalCost' => 5000,
    'investmentCost' => 5000000,
    'annualMaintenanceCost' => 75000,
    'interestRate' => 10,
    'depreciationRate' => 0,
]);
assert_close((float) $cylInterest['totalRunningCostPSA'], 881624.0, 1.0, 'cyl annual psa includes interest');
$passed++;

// 3. PSA Vs Any PSA
$anyPsa = calculate_any_psa([
    'gasType' => 'nitrogen',
    'flowRequired' => 300,
    'powerCostPerUnit' => 9,
    'totalRunningHours' => 8000,
    'absstemFlow' => 287,
    'absstemAirRequirement' => 543,
    'absstemCompressorKW' => 90,
    'absstemCompressorAirFlow' => 602,
    'absstemUtilization' => 0.9,
    'absstemPlantCost' => 5000000,
    'competitionFlow' => 293,
    'competitionCompressorKW' => 175,
    'competitionUtilization' => 1.0,
    'competitionPlantCost' => 5000000,
]);
assert_true($anyPsa['modelSelected'] === true, 'any psa selected');
assert_close((float) $anyPsa['absstem']['totalInputPower'], 76.3709, 0.05, 'any psa absstem power');
$passed++;

// 4. PSA Vs PSA + Deoxo — Hydrogen & Ammonia + Compressor override
$deoxoH2 = calculate_deoxo([
    'flowRequired' => 300,
    'powerCostPerUnit' => 9,
    'totalRunningHours' => 8000,
    'psaUtilizationFactor' => 0.9,
    'psaPlantCost' => 5000000,
    'deoxoUtilizationFactor' => 0.9,
    'deoxoPlantCost' => 5000000,
    'reagentType' => 'hydrogen',
    'reagentCostPerKg' => 100,
    'waterCostPerM3' => 2,
]);
assert_close((float) $deoxoH2['psa']['flow'], 304.0, 0.01, 'deoxo H2 psa flow');
assert_close((float) $deoxoH2['psa']['compressorKW'], 220.0, 0.01, 'deoxo H2 psa comp');
assert_close((float) $deoxoH2['psa']['totalInputPower'], 191.6474, 0.02, 'deoxo H2 psa power');
assert_close((float) $deoxoH2['psa']['annualPowerCost'], 13798615.72, 5.0, 'deoxo H2 psa annual cost');
assert_close((float) $deoxoH2['deoxo']['flow'], 307.0, 0.01, 'deoxo H2 deoxo base flow');
assert_close((float) $deoxoH2['deoxo']['deoxoFlow'], 300.0, 0.01, 'deoxo H2 selected deoxo flow');
assert_close((float) $deoxoH2['deoxo']['totalInputPower'], 61.9769, 0.02, 'deoxo H2 deoxo total power');
assert_close((float) $deoxoH2['deoxo']['annualPowerCost'], 4210335.9, 5.0, 'deoxo H2 deoxo annual power cost');
assert_close((float) $deoxoH2['deoxo']['annualConsumableCost'], 3924000.0, 1.0, 'deoxo H2 utility cost');
assert_close((float) $deoxoH2['comparison']['annualSavings'], 5664279.82, 5.0, 'deoxo H2 annual savings');
assert_close((float) $deoxoH2['comparison']['roiPercentage'], 113.2856, 0.1, 'deoxo H2 roi');
assert_close((float) $deoxoH2['comparison']['paybackMonths'], 10.59, 0.1, 'deoxo H2 payback');
$passed++;

$deoxoNh3 = calculate_deoxo([
    'flowRequired' => 300,
    'powerCostPerUnit' => 9,
    'totalRunningHours' => 8000,
    'reagentType' => 'ammonia',
    'reagentCostPerKg' => 60,
    'waterCostPerM3' => 2,
]);
assert_close((float) $deoxoNh3['deoxo']['ammoniaCrackerPower'], 7.5, 0.01, 'deoxo NH3 cracker power');
assert_close((float) $deoxoNh3['deoxo']['totalInputPower'], 69.4769, 0.02, 'deoxo NH3 total power');
$passed++;

$deoxoOverride = calculate_deoxo([
    'flowRequired' => 300,
    'powerCostPerUnit' => 9,
    'totalRunningHours' => 8000,
    'deoxoCompressor' => '90-602',
    'reagentType' => 'hydrogen',
]);
assert_close((float) $deoxoOverride['deoxo']['compressorKW'], 90.0, 0.01, 'deoxo compressor override honored');
$passed++;

// 5. Maintenance CMC 1 & CMC 2
$cmc1 = calculate_cmc_1([]);
assert_close((float) $cmc1['current'], 264000.0, 0.01, 'cmc1 default current');
assert_close((float) $cmc1['cmcTotal'], 260400.0, 0.01, 'cmc1 default cmcTotal');
assert_close((float) $cmc1['annualSavings'], 3600.0, 0.01, 'cmc1 default annualSavings');
$passed++;

$cmc1Lox = calculate_cmc_1([
    'maintenanceMode' => 'scheduled',
    'dtMode' => 'liquid',
]);
assert_true($cmc1Lox['loxRental'] === 25000.0, 'cmc1 LOX rental included');
$passed++;

$cmc2Cyl = calculate_cmc_2([]);
assert_true($cmc2Cyl['comparisonType'] === 'cylinder', 'cmc2 default mode');
assert_close((float) $cmc2Cyl['monthlySaving'], 710640.0, 1.0, 'cmc2 default monthly saving');
$passed++;

$cmc2Liq = calculate_cmc_2(['comparisonType' => 'liquid', 'costMode' => 'new']);
assert_true($cmc2Liq['cmcTotal'] === 425000.0 * 9, 'cmc2 new plant CMC starts year 2');
$passed++;

echo "Passed {$passed} PHP formula parity test groups.\n";
