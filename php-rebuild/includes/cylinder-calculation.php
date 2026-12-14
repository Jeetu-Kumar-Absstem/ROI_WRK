<?php
declare(strict_types=1);
require_once __DIR__ . '/liquid-calculation.php';

function calculate_cylinder_roi(array $input): array
{
    $catalog = require __DIR__ . '/../data/gas-catalog.php';
    $gasType = strtolower((string) ($input['gasType'] ?? 'nitrogen')) === 'oxygen' ? 'oxygen' : 'nitrogen';
    $cylinderVolume = (string) ($input['cylinderVolume'] ?? '7') === 'other'
        ? max(0.0, liquid_number($input['cylinderVolumeCustom'] ?? 0))
        : max(0.0, liquid_number($input['cylinderVolume'] ?? 0));
    $cylindersPerDay = max(0.0, liquid_number($input['cylindersPerDay'] ?? 0));
    $hours = max(0.0, liquid_number($input['plantRunningHours'] ?? 0));
    $days = max(0.0, liquid_number($input['plantRunningDays'] ?? 0));
    $purity = liquid_number($input['purity'] ?? 95, 95);
    $perHour = $hours > 0 ? ($cylindersPerDay * $cylinderVolume) / $hours : 0.0;

    $flows = array_values(array_filter($catalog[$gasType], fn($row) => (float) $row['purity'] === $purity));
    usort($flows, fn($a, $b) => $a['flow'] <=> $b['flow']);

    $compressors = $catalog['compressors'];
    usort($compressors, fn($a, $b) => $a['airFlow'] <=> $b['airFlow']);
    $maxCompressorAirFlow = !empty($compressors) ? max(array_column($compressors, 'airFlow')) : 0.0;

    $validLargeFlows = array_values(array_filter($flows, fn($f) => (float) $f['airRequirement'] <= $maxCompressorAirFlow));
    $availableFlowValues = array_map(fn($f) => $f['flow'], $validLargeFlows);
    $threshold = !empty($availableFlowValues) ? (float) max($availableFlowValues) : 2362.0;

    $isLargeFlow = $perHour > $threshold && $threshold > 0;
    $selectedFlow = max(0.0, liquid_number($input['selectedFlow'] ?? 0));
    $chosen = null;

    if ($isLargeFlow) {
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
            if ($flow['flow'] >= $perHour) {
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

    $units = $isLargeFlow ? max(1, (int) ceil($perHour / max(0.0001, (float) $chosen['flow']))) : 1;
    $singleFlow = (float) $chosen['flow'];
    $totalFlow = $singleFlow * $units;

    $compressor = ['kw' => 0, 'airFlow' => 0];
    foreach ($compressors as $candidate) {
        if ($candidate['airFlow'] >= $chosen['airRequirement']) {
            $compressor = $candidate;
            break;
        }
    }

    $utilization = $compressor['airFlow'] > 0 ? (float) $chosen['airRequirement'] / $compressor['airFlow'] : 0.0;
    $loadFactor = max(0.0, liquid_number($input['loadFactor'] ?? 0.9, 0.9));
    $power = (float) $compressor['kw'] * $units * $loadFactor;
    $powerCost = max(0.0, liquid_number($input['powerCostPerUnit'] ?? 0));
    $unitPrice = $cylinderVolume > 0 ? max(0.0, liquid_number($input['cylinderCost'] ?? 0)) / $cylinderVolume : 0.0;
    $monthlyConsumption = $hours * $perHour * $days;
    $monthlyExpense = $unitPrice * $monthlyConsumption;
    $cylinderOperatorYear = max(0.0, liquid_number($input['cylinderOperatorCostMonth'] ?? 0)) * 12;
    $psaOperatorYear = max(0.0, liquid_number($input['psaOperatorCostMonth'] ?? 0)) * 12;
    $annualRental = max(0.0, liquid_number($input['rentalCost'] ?? 0)) * 12;
    $annualPowerCost = $power * $powerCost * $utilization * $hours * $days * 12;
    $unitPricePsa = $totalFlow > 0 ? ($power * $powerCost * $utilization) / $totalFlow : 0.0;
    $annualMaintenance = max(0.0, liquid_number($input['annualMaintenanceCost'] ?? 0));
    $investment = max(0.0, liquid_number($input['investmentCost'] ?? 0));
    $interestRate = liquid_number($input['interestRate'] ?? 0) / 100;
    $depreciationRate = liquid_number($input['depreciationRate'] ?? 0) / 100;

    $annualInterest = $investment * $interestRate;
    $annualDepreciation = $investment * $depreciationRate;

    $annualCurrent = ($monthlyExpense * 12) + $cylinderOperatorYear + $annualRental;
    $annualPsa = $annualPowerCost + $psaOperatorYear + $annualMaintenance + $annualInterest - $annualDepreciation;
    $annualSavings = $annualCurrent - $annualPsa;
    $roi = $investment > 0 ? ($annualSavings / $investment) * 100 : 0.0;
    $payback = $annualSavings > 0 ? $investment / ($annualSavings / 12) : 0.0;

    $yearly = $roiData = [];
    $cash = -$investment;
    $wdv = $investment;
    for ($year = 1; $year <= 10; $year++) {
        $yrInterest = $wdv * $interestRate;
        $yrDepreciation = $wdv * $depreciationRate;
        $psaCost = $annualPowerCost + $psaOperatorYear + $annualMaintenance + $yrInterest - $yrDepreciation;
        $netCashFlow = $annualCurrent - $psaCost;
        $cash += $netCashFlow;
        $yearly[] = [
            'year' => $year,
            'currentSystemCost' => $annualCurrent * $year,
            'psaSystemCost' => $psaCost * $year,
            'cumulativeSavings' => $cash,
        ];
        $roiData[] = [
            'year' => $year,
            'cumulativeCashFlow' => $cash,
        ];
        $wdv -= $yrDepreciation;
    }

    $round = fn(float $value) => liquid_round($value);
    return [
        'perHourConsumption' => $round($perHour),
        'unitPricePerM3' => $round($unitPrice),
        'monthlyConsumption' => $round($monthlyConsumption),
        'monthlyExpenseCylinder' => $round($monthlyExpense),
        'power' => $round($power),
        'unitPricePSA' => $round($unitPricePsa),
        'savingsPerM3' => $round($unitPrice - $unitPricePsa),
        'monthlySavingsPSA' => $round($monthlyConsumption * ($unitPrice - $unitPricePsa)),
        'yearlySavingsPSA' => $round($monthlyConsumption * ($unitPrice - $unitPricePsa) * 12),
        'cylinderOperatorCostYear' => $round($cylinderOperatorYear),
        'psaOperatorCostYear' => $round($psaOperatorYear),
        'totalRunningCostCylinder' => $round($annualCurrent),
        'totalRunningCostPSA' => $round($annualPsa),
        'annualSavings' => $round($annualSavings),
        'airRequirement' => $round((float) $chosen['airRequirement'] * $units),
        'annualRentalCost' => $round($annualRental),
        'annualPowerCost' => $round($annualPowerCost),
        'utilizationFactor' => $round($utilization),
        'annualInterest' => $round($annualInterest),
        'annualDepreciation' => $round($annualDepreciation),
        'roiPercentage' => $round($roi),
        'paybackPeriodMonths' => $round($payback),
        'matchedCompressorKW' => $round((float) $compressor['kw']),
        'matchedCompressorTotalKW' => $round((float) $compressor['kw'] * $units),
        'matchedCompressorAirFlow' => $round((float) $compressor['airFlow'] * $units),
        'psaPlantFlow' => $round($singleFlow),
        'psaTotalFlow' => $round($totalFlow),
        'psaPlantUnits' => $units,
        'isLargeFlow' => $isLargeFlow,
        'largeFlowThreshold' => $round($threshold),
        'availableFlows' => $availableFlowValues,
        'chartData' => [
            ['label' => 'Monthly Cost', 'cylinderSystem' => $annualCurrent / 12, 'psaSystem' => $annualPsa / 12],
            ['label' => 'Annual Cost', 'cylinderSystem' => $annualCurrent, 'psaSystem' => $annualPsa],
        ],
        'yearlyData' => $yearly,
        'roiData' => $roiData,
    ];
}
