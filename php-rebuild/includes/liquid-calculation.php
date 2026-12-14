<?php
declare(strict_types=1);

function liquid_number(mixed $value, float $default = 0.0): float
{
    return is_numeric($value) ? (float) $value : $default;
}

function liquid_conversion_factor(string $unit, string $gasType): float
{
    $gasType = strtolower($gasType);
    $normalized = match ($unit) {
        'Sm³', 'SmÂ³', 'Sm3' => 'Sm3',
        'Nm³', 'NmÂ³', 'Nm3' => 'Nm3',
        default => $unit,
    };
    $factors = $gasType === 'oxygen'
        ? ['Sm3' => 0.9478, 'Nm3' => 1.0, 'Liters' => 0.7, 'Kg' => 0.7]
        : ['Sm3' => 0.9478, 'Nm3' => 1.0, 'Liters' => 0.646, 'Kg' => 0.8];
    return $factors[$normalized] ?? 1.0;
}

function liquid_cost_to_nm3(float $cost, string $unit, string $gasType): float
{
    $normalized = match ($unit) {
        'Sm³', 'SmÂ³', 'Sm3' => 'Sm3',
        'Nm³', 'NmÂ³', 'Nm3' => 'Nm3',
        default => $unit,
    };
    $divisors = strtolower($gasType) === 'oxygen'
        ? ['Sm3' => 1.055, 'Nm3' => 1.0, 'Liters' => 0.7, 'Kg' => 0.7]
        : ['Sm3' => 1.055, 'Nm3' => 1.0, 'Liters' => 0.646, 'Kg' => 0.8];
    $divisor = $divisors[$normalized] ?? 1.0;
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
    $maxCompressorAirFlow = !empty($compressors) ? max(array_column($compressors, 'airFlow')) : 0.0;

    $validLargeFlows = array_values(array_filter($flows, fn($f) => (float) $f['airRequirement'] <= $maxCompressorAirFlow));
    $availableFlowValues = array_map(fn($f) => $f['flow'], $validLargeFlows);
    $threshold = !empty($availableFlowValues) ? (float) max($availableFlowValues) : 2362.0;

    $selectedFlow = max(0.0, liquid_number($input['selectedFlow'] ?? 0));
    $large = $hourly > $threshold && $threshold > 0;
    $chosen = null;

    if ($large) {
        if ($selectedFlow > 0) {
            foreach ($validLargeFlows as $flow) {
                if ((float) $flow['flow'] === $selectedFlow) {
                    $chosen = $flow;
                    break;
                }
            }
        }
        if ($chosen === null && !empty($validLargeFlows)) {
            $chosen = $validLargeFlows[count($validLargeFlows) - 1];
        }
    } else {
        foreach ($flows as $flow) {
            if ($flow['flow'] >= $hourly) {
                $chosen = $flow;
                break;
            }
        }
        if ($chosen === null && !empty($flows)) {
            $chosen = $flows[count($flows) - 1];
        }
    }

    if (!$chosen) {
        $chosen = ['flow' => 0, 'airRequirement' => 0, 'purity' => $purity];
    }

    $units = $large ? max(1, (int) ceil($hourly / max(0.0001, (float) $chosen['flow']))) : 1;
    $singleFlow = (float) $chosen['flow'];
    $totalFlow = $singleFlow * $units;
    $airRequirement = (float) $chosen['airRequirement'] * $units;

    $compressor = ['kw' => 0, 'airFlow' => 0];
    foreach ($compressors as $candidate) {
        if ($candidate['airFlow'] >= $chosen['airRequirement']) {
            $compressor = $candidate;
            break;
        }
    }

    $loadFactor = max(0.0, liquid_number($input['loadFactor'] ?? 0.9, 0.9));
    $booster = max(0.0, liquid_number($input['boosterUnitKW'] ?? 0));
    $power = ((float) $compressor['kw'] + $booster) * $units * $loadFactor;
    $powerCost = max(0.0, liquid_number($input['powerCostPerUnit'] ?? 0));
    $unitPricePsa = $totalFlow > 0 ? ($power * $powerCost) / $totalFlow : 0.0;
    $unitPrice = liquid_cost_to_nm3(max(0.0, liquid_number($input['gasCost'] ?? 0)), $gasCostUnit, $gasType);
    $monthlyConsumption = $hourly * $runningHours * $days;
    $monthlyRental = max(0.0, liquid_number($input['monthlyRentalCost'] ?? 0));
    $monthlyCurrent = $monthlyConsumption * $unitPrice + $monthlyRental;
    $annualMaintenance = max(0.0, liquid_number($input['annualMaintenanceCost'] ?? 0));
    $investment = max(0.0, liquid_number($input['investmentCost'] ?? 0));
    $interest = $investment * (liquid_number($input['interestRate'] ?? 0) / 100);
    $depreciation = $investment * (liquid_number($input['depreciationRate'] ?? 0) / 100);

    $monthlyPower = $monthlyConsumption * $unitPricePsa;
    $monthlyMaintenance = $annualMaintenance / 12;
    $monthlyPsa = $monthlyPower + $monthlyMaintenance + ($interest / 12) - ($depreciation / 12);
    $monthlySavings = $monthlyCurrent - $monthlyPsa;

    $annualCurrent = $monthlyCurrent * 12;
    $annualPsa = $monthlyConsumption * $unitPricePsa * 12 + $annualMaintenance + $interest - $depreciation;
    $annualSavings = $annualCurrent - $annualPsa;
    $savingsPerM3 = $unitPrice - $unitPricePsa;
    $roi = $investment > 0 ? ($annualSavings / $investment) * 100 : null;
    $payback = ($investment > 0 && $annualSavings > 0) ? $investment / ($annualSavings / 12) : null;

    $yearly = $roiData = [];
    for ($year = 1; $year <= 10; $year++) {
        $yearly[] = [
            'year' => $year,
            'currentSystemCost' => $annualCurrent * $year,
            'psaSystemCost' => $annualPsa * $year,
            'cumulativeSavings' => $annualSavings * $year,
        ];
        $roiData[] = [
            'year' => $year,
            'cumulativeCashFlow' => -$investment + ($annualSavings * $year),
        ];
    }

    return [
        'gasUsedPerDayNm3' => liquid_round($gasUsedPerDay),
        'perHourConsumption' => liquid_round($hourly),
        'unitPricePerM3' => liquid_round($unitPrice),
        'monthlyConsumption' => liquid_round($monthlyConsumption),
        'monthlyExpenseCylinder' => liquid_round($monthlyCurrent),
        'power' => liquid_round($power),
        'unitPricePSA' => liquid_round($unitPricePsa),
        'savingsPerM3' => liquid_round($savingsPerM3),
        'monthlySavingsPSA' => liquid_round($monthlyConsumption * $savingsPerM3),
        'yearlySavingsPSA' => liquid_round($monthlyConsumption * $savingsPerM3 * 12),
        'monthlySavings' => liquid_round($monthlySavings),
        'totalRunningCostCylinder' => liquid_round($annualCurrent),
        'totalRunningCostPSA' => liquid_round($annualPsa),
        'annualSavings' => liquid_round($annualSavings),
        'airRequirement' => liquid_round($airRequirement),
        'roiPercentage' => $roi === null ? null : liquid_round($roi),
        'paybackPeriodMonths' => $payback === null ? null : liquid_round($payback),
        'annualRentalCost' => liquid_round($monthlyRental * 12),
        'utilizationFactor' => $compressor['airFlow'] > 0 ? liquid_round((float) $chosen['airRequirement'] / $compressor['airFlow']) : 0,
        'compressorKW' => liquid_round((float) $compressor['kw']),
        'psaPlantFlow' => liquid_round($large ? $totalFlow : $singleFlow),
        'psaSingleFlow' => liquid_round($singleFlow),
        'psaPlantUnits' => $units,
        'isLargeFlow' => $large,
        'largeFlowThreshold' => liquid_round($threshold),
        'availableFlows' => $availableFlowValues,
        'annualInterest' => liquid_round($interest),
        'annualDepreciation' => liquid_round($depreciation),
        'monthlyPSAPowerCost' => liquid_round($monthlyPower),
        'monthlyMaintenanceCostPerMonth' => liquid_round($monthlyMaintenance),
        'monthlyPSACost' => liquid_round($monthlyPsa),
        'chartData' => [
            ['label' => 'Current Liquid Supply', 'monthlyCost' => $monthlyCurrent, 'annualCost' => $annualCurrent],
            ['label' => 'Proposed PSA System', 'monthlyCost' => $monthlyPsa, 'annualCost' => $annualPsa],
        ],
        'yearlyData' => $yearly,
        'roiData' => $roiData,
    ];
}
