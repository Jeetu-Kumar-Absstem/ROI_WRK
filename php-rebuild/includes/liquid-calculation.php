<?php
declare(strict_types=1);

function liquid_number(mixed $value, float $default = 0.0): float
{
    return is_numeric($value) ? (float) $value : $default;
}

function liquid_conversion_factor(string $unit, string $gasType): float
{
    $gasType = strtolower($gasType);
    $factors = $gasType === 'oxygen'
        ? ['Sm³' => 0.9478, 'Nm³' => 1.0, 'Liters' => 0.7, 'Kg' => 0.7]
        : ['Sm³' => 0.9478, 'Nm³' => 1.0, 'Liters' => 0.646, 'Kg' => 0.8];
    return $factors[$unit] ?? 1.0;
}

function liquid_cost_to_nm3(float $cost, string $unit, string $gasType): float
{
    $divisors = strtolower($gasType) === 'oxygen'
        ? ['Sm³' => 1.055, 'Nm³' => 1.0, 'Liters' => 0.7, 'Kg' => 0.7]
        : ['Sm³' => 1.055, 'Nm³' => 1.0, 'Liters' => 0.646, 'Kg' => 0.8];
    $divisor = $divisors[$unit] ?? 1.0;
    return $divisor > 0 ? $cost / $divisor : 0.0;
}

function liquid_round(float $value): float|int
{
    return abs($value - round($value)) < 0.000001 ? (int) round($value) : round($value, 4);
}

function calculate_liquid_roi(array $input): array
{
    $catalog = require __DIR__ . '/../data/gas-catalog.php';
    $gasType = strtolower((string) ($input['gasType'] ?? 'nitrogen')) === 'oxygen' ? 'oxygen' : 'nitrogen';
    $liquidUnit = (string) ($input['liquidUnit'] ?? 'Sm³');
    $gasCostUnit = (string) ($input['gasCostUnit'] ?? 'Nm³');
    $dailyUse = max(0.0, liquid_number($input['liquidUsedPerDay'] ?? 0));
    $runningHours = max(0.0, liquid_number($input['plantRunningHours'] ?? 0));
    $days = max(0.0, liquid_number($input['workingDaysPerMonth'] ?? 0));
    $gasUsedPerDay = $dailyUse * liquid_conversion_factor($liquidUnit, $gasType);
    $hourly = $runningHours > 0 ? $gasUsedPerDay / $runningHours : 0.0;
    $purity = liquid_number($input['purity'] ?? 95, 95);
    $flows = array_values(array_filter($catalog[$gasType], fn($row) => (float) $row['purity'] === $purity));
    usort($flows, fn($a, $b) => $a['flow'] <=> $b['flow']);
    $compressors = $catalog['compressors'];
    usort($compressors, fn($a, $b) => $a['airFlow'] <=> $b['airFlow']);
    $threshold = 0.0;
    foreach ($flows as $flow) {
        $hasCompressor = false;
        foreach ($compressors as $compressor) if ($compressor['airFlow'] >= $flow['airRequirement']) { $hasCompressor = true; break; }
        if ($hasCompressor) $threshold = max($threshold, (float) $flow['flow']);
    }
    $selectedFlow = max(0.0, liquid_number($input['selectedFlow'] ?? 0));
    $large = $hourly > $threshold && $threshold > 0;
    $chosen = null;
    foreach ($flows as $flow) {
        if (!$large && $flow['flow'] >= $hourly) { $chosen = $flow; break; }
        if ($large && $selectedFlow > 0 && $flow['flow'] >= $selectedFlow) { $chosen = $flow; break; }
    }
    if ($chosen === null && $flows) $chosen = $flows[count($flows) - 1];
    if (!$chosen) $chosen = ['flow' => 0, 'airRequirement' => 0, 'purity' => $purity];
    $units = $large ? max(1, (int) ceil($hourly / max(0.0001, (float) $chosen['flow']))) : 1;
    $totalFlow = (float) $chosen['flow'] * $units;
    $airRequirement = (float) $chosen['airRequirement'] * $units;
    $compressor = $compressors[count($compressors) - 1] ?? ['kw' => 0, 'airFlow' => 0];
    foreach ($compressors as $candidate) if ($candidate['airFlow'] >= $chosen['airRequirement']) { $compressor = $candidate; break; }
    $loadFactor = max(0.0, liquid_number($input['loadFactor'] ?? 0.9, 0.9));
    $booster = max(0.0, liquid_number($input['boosterUnitKW'] ?? 0));
    $power = ((float) $compressor['kw'] + $booster) * $units * $loadFactor;
    $powerCost = max(0.0, liquid_number($input['powerCostPerUnit'] ?? 0));
    $unitPricePsa = $totalFlow > 0 ? $power * $powerCost / $totalFlow : 0.0;
    $unitPrice = liquid_cost_to_nm3(max(0.0, liquid_number($input['gasCost'] ?? 0)), $gasCostUnit, $gasType);
    $monthlyConsumption = $gasUsedPerDay * $days;
    $monthlyRental = max(0.0, liquid_number($input['monthlyRentalCost'] ?? 0));
    $monthlyCurrent = $monthlyConsumption * $unitPrice + $monthlyRental;
    $annualMaintenance = max(0.0, liquid_number($input['annualMaintenanceCost'] ?? 0));
    $investment = max(0.0, liquid_number($input['investmentCost'] ?? 0));
    $interest = $investment * liquid_number($input['interestRate'] ?? 0) / 100;
    $depreciation = $investment * liquid_number($input['depreciationRate'] ?? 0) / 100;
    $monthlyPower = $monthlyConsumption * $unitPricePsa;
    $monthlyMaintenance = $annualMaintenance / 12;
    $monthlyPsa = $monthlyPower + $monthlyMaintenance + $interest / 12 - $depreciation / 12;
    $annualCurrent = $monthlyCurrent * 12;
    $annualPsa = $monthlyConsumption * $unitPricePsa * 12 + $annualMaintenance + $interest - $depreciation;
    $annualSavings = $annualCurrent - $annualPsa;
    $savingsPerM3 = $unitPrice - $unitPricePsa;
    $roi = $investment > 0 ? ($annualSavings / $investment) * 100 : 0.0;
    $payback = $annualSavings > 0 ? $investment / ($annualSavings / 12) : null;
    $yearly = $roiData = [];
    for ($year = 1; $year <= 10; $year++) {
        $yearly[] = ['year' => $year, 'currentSystemCost' => $annualCurrent * $year, 'psaSystemCost' => $annualPsa * $year, 'cumulativeSavings' => $annualSavings * $year];
        $roiData[] = ['year' => $year, 'cumulativeCashFlow' => -$investment + $annualSavings * $year];
    }
    return [
        'perHourConsumption' => liquid_round($hourly), 'unitPricePerM3' => liquid_round($unitPrice), 'monthlyConsumption' => liquid_round($monthlyConsumption),
        'monthlyExpenseCylinder' => liquid_round($monthlyCurrent), 'power' => liquid_round($power), 'unitPricePSA' => liquid_round($unitPricePsa),
        'savingsPerM3' => liquid_round($savingsPerM3), 'monthlySavingsPSA' => liquid_round($monthlyConsumption * $savingsPerM3), 'yearlySavingsPSA' => liquid_round($monthlyConsumption * $savingsPerM3 * 12),
        'totalRunningCostCylinder' => liquid_round($annualCurrent), 'totalRunningCostPSA' => liquid_round($annualPsa), 'annualSavings' => liquid_round($annualSavings),
        'airRequirement' => liquid_round($airRequirement), 'roiPercentage' => liquid_round($roi), 'paybackPeriodMonths' => $payback === null ? null : liquid_round($payback),
        'annualRentalCost' => liquid_round($monthlyRental * 12), 'utilizationFactor' => $compressor['airFlow'] > 0 ? liquid_round((float) $chosen['airRequirement'] / $compressor['airFlow']) : 0,
        'compressorKW' => liquid_round((float) $compressor['kw']), 'psaPlantFlow' => liquid_round($totalFlow), 'annualInterest' => liquid_round($interest), 'annualDepreciation' => liquid_round($depreciation),
        'monthlyPSAPowerCost' => liquid_round($monthlyPower), 'monthlyMaintenanceCostPerMonth' => liquid_round($monthlyMaintenance), 'monthlyPSACost' => liquid_round($monthlyPsa),
        'chartData' => [['label'=>'Current Liquid Supply','monthlyCost'=>$monthlyCurrent,'annualCost'=>$annualCurrent],['label'=>'Proposed PSA System','monthlyCost'=>$monthlyPsa,'annualCost'=>$annualPsa]],
        'yearlyData' => $yearly, 'roiData' => $roiData,
    ];
}
