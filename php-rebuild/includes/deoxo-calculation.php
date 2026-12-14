<?php
declare(strict_types=1);
require_once __DIR__ . '/liquid-calculation.php';

function deoxo_models(string $purity): array
{
    $catalog = require __DIR__ . '/../data/gas-catalog.php';
    $rows = array_values(array_filter(
        $catalog['nitrogen'],
        static fn(array $row): bool => (string) $row['purity'] === $purity
    ));
    usort($rows, static fn(array $a, array $b): int => $a['flow'] <=> $b['flow']);
    return $rows;
}

function deoxo_pick_model(array $rows, float $targetFlow, ?float $explicitFlow = null): array
{
    usort($rows, static fn(array $a, array $b): int => $a['flow'] <=> $b['flow']);
    if ($explicitFlow !== null && $explicitFlow > 0) {
        foreach ($rows as $row) {
            if ((float) $row['flow'] === $explicitFlow) {
                return $row;
            }
        }
    }
    foreach ($rows as $row) {
        if ((float) $row['flow'] >= $targetFlow) {
            return $row;
        }
    }
    return $rows[count($rows) - 1] ?? ['flow' => 0, 'airRequirement' => 0];
}

function deoxo_pick_compressor(array $catalog, float $airRequirement, string $explicitKey = ''): array
{
    $suitable = array_values(array_filter(
        $catalog,
        static fn(array $row): bool => (float) $row['airFlow'] >= $airRequirement
    ));
    usort($suitable, static fn(array $a, array $b): int => $a['airFlow'] <=> $b['airFlow']);

    if ($explicitKey !== '' && str_contains($explicitKey, '-')) {
        [$kwStr, $airStr] = explode('-', $explicitKey, 2);
        $kwVal = (float) $kwStr;
        $airVal = (float) $airStr;
        foreach ($suitable as $comp) {
            if ((float) $comp['kw'] === $kwVal && (float) $comp['airFlow'] === $airVal) {
                return $comp;
            }
        }
    }

    return $suitable[0] ?? ($catalog[count($catalog) - 1] ?? ['kw' => 0, 'airFlow' => 0]);
}

function deoxo_pick_closest_data(array $dataset, float $psaFlow, ?float $explicitDeoxoFlow = null): array
{
    usort($dataset, static fn(array $a, array $b): int => $a['flow'] <=> $b['flow']);
    if ($explicitDeoxoFlow !== null && $explicitDeoxoFlow > 0) {
        foreach ($dataset as $item) {
            if ((float) $item['flow'] === $explicitDeoxoFlow) {
                return $item;
            }
        }
    }
    if (empty($dataset)) {
        return ['flow' => 0, 'coolingWaterFlow' => 0, 'dryerHeaterPower' => 0];
    }

    foreach ($dataset as $item) {
        if ((float) $item['flow'] === $psaFlow) {
            return $item;
        }
    }

    $x2 = null;
    $x1 = null;
    foreach ($dataset as $item) {
        if ((float) $item['flow'] > $psaFlow && $x2 === null) {
            $x2 = $item;
        }
        if ((float) $item['flow'] < $psaFlow) {
            $x1 = $item;
        }
    }

    if ($x2 === null) {
        return $x1 ?? $dataset[count($dataset) - 1];
    }
    if ($x1 === null) {
        return $x2;
    }

    return ($psaFlow - (float) $x1['flow']) < ((float) $x2['flow'] - $psaFlow) ? $x1 : $x2;
}

function calculate_deoxo(array $input): array
{
    $catalog = require __DIR__ . '/../data/gas-catalog.php';
    $deoxoCatalog = require __DIR__ . '/../data/deoxo-catalog.php';

    $flowRequired = max(1.0, liquid_number($input['flowRequired'] ?? 300, 300));
    $powerCost = max(0.1, liquid_number($input['powerCostPerUnit'] ?? 9, 9));
    $hours = max(1.0, liquid_number($input['totalRunningHours'] ?? 8000, 8000));
    $utilPsa = max(0.0, liquid_number($input['psaUtilizationFactor'] ?? 0.9, 0.9));
    $utilDeoxo = max(0.0, liquid_number($input['deoxoUtilizationFactor'] ?? 0.9, 0.9));

    $explicitPsaFlow = isset($input['psaFlow']) && is_numeric($input['psaFlow']) ? (float) $input['psaFlow'] : null;
    $explicitDeoxoBaseFlow = isset($input['deoxoFlow']) && is_numeric($input['deoxoFlow']) ? (float) $input['deoxoFlow'] : null;

    $psaModel = deoxo_pick_model(deoxo_models('99.999'), $flowRequired, $explicitPsaFlow);
    $deoxoModel = deoxo_pick_model(deoxo_models('99.5'), (float) $psaModel['flow'], $explicitDeoxoBaseFlow);

    $psaComp = deoxo_pick_compressor(
        $catalog['compressors'],
        (float) $psaModel['airRequirement'],
        (string) ($input['psaCompressor'] ?? '')
    );
    $deoxoComp = deoxo_pick_compressor(
        $catalog['compressors'],
        (float) $deoxoModel['airRequirement'],
        (string) ($input['deoxoCompressor'] ?? '')
    );

    $psaPlantCost = max(1.0, liquid_number($input['psaPlantCost'] ?? 5000000, 5000000));
    $deoxoPlantCost = max(1.0, liquid_number($input['deoxoPlantCost'] ?? 5000000, 5000000));

    $calcBase = static function (array $model, array $comp, float $util, float $plant) use ($flowRequired, $powerCost, $hours): array {
        $flow = (float) $model['flow'];
        $air = (float) $model['airRequirement'];
        $kw = (float) $comp['kw'];
        $compAir = (float) $comp['airFlow'];
        $flowUtil = $flow > 0 ? $flowRequired / $flow : 0.0;
        $compLoad = $compAir > 0 ? $air / $compAir : 0.0;
        $power = $kw * $compLoad * $util * $flowUtil;
        $annual = $power * $hours * $powerCost;
        return [
            'flow' => $flow,
            'nitrogenSupply' => $flow,
            'airRequirement' => $air,
            'compressorKW' => $kw,
            'compressorAirFlow' => $compAir,
            'totalInputPower' => $power,
            'specificPower' => $flow > 0 ? $power / $flow : 0.0,
            'utilizationFactor' => $util,
            'plantCost' => $plant,
            'annualPowerCost' => $annual,
            'annualOperatingCost' => $annual,
            'tenYearCost' => $plant + ($annual * 10),
        ];
    };

    $psaResult = $calcBase($psaModel, $psaComp, $utilPsa, $psaPlantCost);
    $deoxoResult = $calcBase($deoxoModel, $deoxoComp, $utilDeoxo, $deoxoPlantCost);

    $reagent = strtolower((string) ($input['reagentType'] ?? 'hydrogen')) === 'ammonia' ? 'ammonia' : 'hydrogen';
    $dataset = $reagent === 'ammonia' ? $deoxoCatalog['ammonia'] : $deoxoCatalog['hydrogen'];
    $explicitDeoxoFlow = isset($input['selectedDeoxoFlow']) && is_numeric($input['selectedDeoxoFlow'])
        ? (float) $input['selectedDeoxoFlow']
        : null;
    $row = deoxo_pick_closest_data($dataset, (float) $psaModel['flow'], $explicitDeoxoFlow);

    $defaultReagentCost = $reagent === 'ammonia' ? 60.0 : 100.0;
    $reagentCost = max(0.01, liquid_number($input['reagentCostPerKg'] ?? $defaultReagentCost, $defaultReagentCost));
    $waterCost = max(0.01, liquid_number($input['waterCostPerM3'] ?? 2.0, 2.0));

    $reagentConsumption = $reagent === 'ammonia'
        ? (float) ($row['ammoniaConsumptionKgHr'] ?? 0)
        : (float) ($row['hydrogenConsumptionKgHr'] ?? 0);
    $coolingWaterFlow = (float) ($row['coolingWaterFlow'] ?? 0);
    $dryerHeaterPower = (float) ($row['dryerHeaterPower'] ?? 0);
    $ammoniaCrackerPower = $reagent === 'ammonia' ? (float) ($row['ammoniaCrackerPower'] ?? 0) : null;

    $addonPower = $dryerHeaterPower + ($ammoniaCrackerPower ?? 0.0);
    $deoxoTotalInputPower = $deoxoResult['totalInputPower'] + $addonPower;
    $deoxoFlowVal = (float) $row['flow'];
    $deoxoSpecificPower = $deoxoFlowVal > 0 ? $deoxoTotalInputPower / $deoxoFlowVal : 0.0;

    $hourlyPowerAddonCost = $addonPower * $powerCost;
    $hourlyConsumableCost = ($reagentCost * $reagentConsumption) + ($waterCost * $coolingWaterFlow) + $hourlyPowerAddonCost;
    $annualConsumableCost = $hourlyConsumableCost * $hours;
    $deoxoAnnualOperating = $deoxoResult['annualPowerCost'] + $annualConsumableCost;
    $deoxoTenYear = $deoxoPlantCost + ($deoxoAnnualOperating * 10);

    $deoxoResult['requiredPurity'] = '99.999';
    $deoxoResult['reagentType'] = $reagent;
    $deoxoResult['deoxoFlow'] = $deoxoFlowVal;
    $deoxoResult['consumptionKgHr'] = $reagentConsumption;
    $deoxoResult['coolingWaterFlow'] = $coolingWaterFlow;
    $deoxoResult['dryerHeaterPower'] = $dryerHeaterPower;
    if ($ammoniaCrackerPower !== null) {
        $deoxoResult['ammoniaCrackerPower'] = $ammoniaCrackerPower;
    }
    $deoxoResult['reagentCostPerKg'] = $reagentCost;
    $deoxoResult['waterCostPerM3'] = $waterCost;
    $deoxoResult['hourlyPowerAddonCost'] = $hourlyPowerAddonCost;
    $deoxoResult['hourlyConsumableCost'] = $hourlyConsumableCost;
    $deoxoResult['totalInputPower'] = $deoxoTotalInputPower;
    $deoxoResult['specificPower'] = $deoxoSpecificPower;
    $deoxoResult['annualConsumableCost'] = $annualConsumableCost;
    $deoxoResult['annualOperatingCost'] = $deoxoAnnualOperating;
    $deoxoResult['tenYearCost'] = $deoxoTenYear;

    $annualSavings = $psaResult['annualOperatingCost'] - $deoxoAnnualOperating;
    $totalSavings = $psaResult['tenYearCost'] - $deoxoTenYear;
    $roiYears = ($annualSavings > 0 && $deoxoPlantCost > 0) ? $deoxoPlantCost / $annualSavings : null;
    $roiPercentage = ($annualSavings > 0 && $deoxoPlantCost > 0) ? ($annualSavings / $deoxoPlantCost) * 100 : null;
    $paybackMonths = ($annualSavings > 0 && $deoxoPlantCost > 0) ? $deoxoPlantCost / ($annualSavings / 12) : null;

    $yearly = [];
    for ($year = 0; $year <= 10; $year++) {
        $psaCost = $psaPlantCost + ($psaResult['annualOperatingCost'] * $year);
        $deoxoCost = $deoxoPlantCost + ($deoxoAnnualOperating * $year);
        $yearly[] = [
            'year' => $year,
            'absstemCost' => $psaCost,
            'competitionCost' => $deoxoCost,
            'savings' => $psaCost - $deoxoCost,
        ];
    }

    return [
        'psa' => $psaResult,
        'deoxo' => $deoxoResult,
        'comparison' => [
            'annualSavings' => $annualSavings,
            'totalSavings' => $totalSavings,
            'roiYears' => $roiYears,
            'roiPercentage' => $roiPercentage,
            'paybackMonths' => $paybackMonths,
            'yearlyData' => $yearly,
        ],
    ];
}
