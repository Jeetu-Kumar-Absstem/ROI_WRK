<?php
declare(strict_types=1);
require_once __DIR__ . '/liquid-calculation.php';

function cmc_to_nm3_factor(string $unit): float
{
    return match ($unit) {
        'Sm3', 'Sm³', 'SmÂ³' => 0.9478,
        'Liters', 'L', 'l' => 0.7,
        'Kg', 'kg', 'KG' => 0.7,
        default => 1.0,
    };
}

function cmc_convert_to_nm3(float $value, string $unit): float
{
    return $value * cmc_to_nm3_factor($unit);
}

function calculate_cmc_1(array $input): array
{
    $maintenanceMode = (($input['maintenanceMode'] ?? 'invoice') === 'scheduled') ? 'scheduled' : 'invoice';
    $invoiceVal = max(1.0, liquid_number($input['invoiceCost'] ?? 160000, 160000));
    $pv = max(0.0, liquid_number($input['pmVisits'] ?? 4, 4));
    $pe = max(0.0, liquid_number($input['pmEach'] ?? 10000, 10000));
    $pm = $pv * $pe;
    $co = max(0.0, liquid_number($input['cons'] ?? 55000, 55000));
    $bds = max(0.0, liquid_number($input['bdSpares'] ?? 80000, 80000));
    $bdc = 1.0;
    $maintenanceTotal = $maintenanceMode === 'invoice' ? $invoiceVal : ($pm + $co + $bds * $bdc);

    $dtMode = (($input['dtMode'] ?? 'cylinder') === 'liquid') ? 'liquid' : 'cylinder';
    $dq = max(0.0, liquid_number($input['dtQty'] ?? 8, 8));
    $dg = max(0.0, liquid_number($input['dtGpu'] ?? 7, 7));
    $dc = max(0.0, liquid_number($input['dtCost'] ?? 400, 400));
    $loxDailyUseValue = max(0.0, liquid_number($input['loxDailyUseValue'] ?? 10000, 10000));
    $loxDailyUseUnit = (string) ($input['loxDailyUseUnit'] ?? 'Nm3');
    $loxGasCostValue = max(0.0, liquid_number($input['loxGasCostValue'] ?? 15, 15));
    $loxGasCostUnit = (string) ($input['loxGasCostUnit'] ?? 'Nm3');
    $loxRentalCost = max(0.0, liquid_number($input['loxRentalCost'] ?? 25000, 25000));

    $add = max(0.0, liquid_number($input['avgDowntimePerYear'] ?? 20, 20));
    $dother = max(0.0, liquid_number($input['dtOther'] ?? 2000, 2000));
    $cmc = max(0.0, liquid_number($input['cmcCost'] ?? 250000, 250000));
    $cdd = max(0.0, liquid_number($input['cmcDd'] ?? 2, 2));

    if ($dtMode === 'cylinder') {
        $oxyPerDay = $dq * $dc;
        $oxyPerBd = $oxyPerDay * $add;
        $oxyAnnual = $oxyPerBd * $bdc;
        $gasPerBd = $dq * $dg * $add;
        $gasAnnual = $gasPerBd * $bdc;
        $unitPriceDt = $dg > 0 ? $dc / $dg : 0.0;
        $loxRental = 0.0;
    } else {
        $loxDailyNm3 = cmc_convert_to_nm3($loxDailyUseValue, $loxDailyUseUnit);
        $unitFactor = cmc_convert_to_nm3(1.0, $loxGasCostUnit);
        $loxGasCostPerNm3 = $unitFactor > 0 ? ($loxGasCostValue / $unitFactor) : $loxGasCostValue;
        $oxyPerDay = $loxDailyNm3 * $loxGasCostPerNm3;
        $oxyPerBd = $oxyPerDay * $add;
        $oxyAnnual = $oxyPerBd * $bdc;
        $gasPerBd = $loxDailyNm3 * $add;
        $gasAnnual = $gasPerBd * $bdc;
        $unitPriceDt = $loxGasCostPerNm3;
        $loxRental = $loxRentalCost;
    }

    $otherAnnual = $dother * $add * $bdc;
    $dtTotal = $oxyAnnual + $otherAnnual;
    $dtCostPerDay = $oxyPerDay + $dother;
    $current = $maintenanceTotal + $dtTotal + $loxRental;
    $cmcGross = $cmc;
    $cmcDowntime = $dtCostPerDay * $cdd;
    $cmcTotal = $cmcGross + $cmcDowntime;
    $annualSavings = $current - $cmcTotal;
    $save5yr = $annualSavings * 5;

    $lineChartData = [['year' => 'Now', 'current' => 0, 'cmc' => 0]];
    for ($yr = 1; $yr <= 5; $yr++) {
        $lineChartData[] = [
            'year' => "Yr {$yr}",
            'current' => $current * $yr,
            'cmc' => $cmcTotal * $yr,
        ];
    }

    return [
        'maintenanceMode' => $maintenanceMode,
        'dtMode' => $dtMode,
        'pv' => $pv,
        'pe' => $pe,
        'pm' => $pm,
        'co' => $co,
        'bds' => $bds,
        'bdc' => $bdc,
        'invoiceVal' => $invoiceVal,
        'maintenanceTotal' => $maintenanceTotal,
        'dq' => $dq,
        'dg' => $dg,
        'dc' => $dc,
        'add' => $add,
        'dother' => $dother,
        'cmc' => $cmc,
        'cdd' => $cdd,
        'oxyPerDay' => $oxyPerDay,
        'oxyPerBd' => $oxyPerBd,
        'oxyAnnual' => $oxyAnnual,
        'gasPerBd' => $gasPerBd,
        'gasAnnual' => $gasAnnual,
        'unitPriceDt' => $unitPriceDt,
        'loxRental' => $loxRental,
        'otherAnnual' => $otherAnnual,
        'dtTotal' => $dtTotal,
        'dtCostPerDay' => $dtCostPerDay,
        'current' => $current,
        'cmcGross' => $cmcGross,
        'cmcDowntime' => $cmcDowntime,
        'cmcTotal' => $cmcTotal,
        'annualSavings' => $annualSavings,
        'save5yr' => $save5yr,
        'cmc5yr' => $cmcGross * 5,
        'chartData' => [
            ['name' => 'Current Ad-hoc', 'current' => $current, 'cmc' => 0],
            ['name' => 'Under CMC', 'current' => 0, 'cmc' => $cmcTotal],
        ],
        'lineChartData' => $lineChartData,
    ];
}

function calculate_cmc_2(array $input): array
{
    $comparisonType = (($input['comparisonType'] ?? 'cylinder') === 'liquid') ? 'liquid' : 'cylinder';
    $dailyUseValue = max(0.0, liquid_number($input['dailyUseValue'] ?? 10000, 10000));
    $dailyUseUnit = (string) ($input['dailyUseUnit'] ?? 'Sm3');
    $gasCostValue = max(0.0, liquid_number($input['gasCostValue'] ?? 15, 15));
    $gasCostUnit = (string) ($input['gasCostUnit'] ?? 'Nm3');
    $oxyEsc = max(0.0, liquid_number($input['oxyEsc'] ?? 7, 7));
    $annualRentalCost = max(0.0, liquid_number($input['annualRentalCost'] ?? 25000, 25000));
    $powerPerM3 = max(0.0, liquid_number($input['powerPerM3'] ?? 1.1, 1.1));
    $elecRate = max(0.0, liquid_number($input['elecRate'] ?? 8, 8));
    $costMode = (($input['costMode'] ?? 'repair') === 'new') ? 'new' : 'repair';
    $plantCost = max(0.0, liquid_number($input['plantCost'] ?? 4599820, 4599820));
    $cmcYr = max(0.0, liquid_number($input['cmcYr'] ?? 425000, 425000));
    $plantLife = max(1, (int) round(liquid_number($input['plantLife'] ?? 10, 10)));
    $plantCapacity = isset($input['plantCapacity']) && is_numeric($input['plantCapacity']) && (float) $input['plantCapacity'] > 0
        ? (float) $input['plantCapacity'] : null;

    $gasPerCylinder = max(0.0, liquid_number($input['gasPerCylinder'] ?? 7, 7));
    $costPerCylinder = max(0.0, liquid_number($input['costPerCylinder'] ?? 400, 400));
    $cylindersPerDay = max(0.0, liquid_number($input['cylindersPerDay'] ?? 70, 70));

    $dailyUseNm3 = cmc_convert_to_nm3($dailyUseValue, $dailyUseUnit);
    $unitFactor = cmc_convert_to_nm3(1.0, $gasCostUnit);
    $gasCostPerNm3 = $unitFactor > 0 ? ($gasCostValue / $unitFactor) : $gasCostValue;

    if ($comparisonType === 'cylinder') {
        $gasPerDay = $cylindersPerDay * $gasPerCylinder;
        $unitPriceOxy = $gasPerCylinder > 0 ? ($costPerCylinder / $gasPerCylinder) : 0.0;
        $oxyMonthCost = $cylindersPerDay * $costPerCylinder * 30;
    } else {
        $gasPerDay = $dailyUseNm3;
        $unitPriceOxy = $gasCostPerNm3;
        $oxyMonthCost = $dailyUseNm3 * $gasCostPerNm3 * 30;
    }

    $gasPerMonth = $gasPerDay * 30;
    $gasPerHr = $gasPerDay / 24;
    $plantFlow = $gasPerDay / 24;
    $totalPowerKW = $plantFlow * $powerPerM3;
    $elecPerMonth = $totalPowerKW * $elecRate * 24 * 30;
    $unitPricePSA = $powerPerM3 * $elecRate;
    $savingPerM3 = $unitPriceOxy - $unitPricePSA;
    $monthlySaving = $savingPerM3 * $gasPerMonth;
    $yearlySaving = ($monthlySaving * 12) - $cmcYr;

    $cmcTotal = $costMode === 'repair' ? ($cmcYr * $plantLife) : ($cmcYr * ($plantLife - 1));
    $roiYears = $yearlySaving > 0 ? ($plantCost / $yearlySaving) : null;
    $roiMonths = $roiYears !== null ? ($roiYears * 12) : null;
    $totalSaving = $costMode === 'repair'
        ? ($yearlySaving * $plantLife - $plantCost)
        : ($yearlySaving * $plantLife + $cmcYr - $plantCost);

    $roiLabel = 'N/A';
    $roiSheetValue = 'N/A';
    $roiSheetUnit = 'N/A';
    if ($roiYears !== null) {
        if ($roiYears < 1) {
            $roiLabel = number_format($roiMonths, 2) . ' months';
            $roiSheetValue = number_format($roiMonths, 2, '.', '');
            $roiSheetUnit = 'Months';
        } else {
            $roiLabel = number_format($roiYears, 2) . ' years';
            $roiSheetValue = number_format($roiYears, 4, '.', '');
            $roiSheetUnit = 'Years';
        }
    }

    $yearlyOxygenCost = ($oxyMonthCost * 12) + ($comparisonType === 'liquid' ? $annualRentalCost : 0.0);
    $yearlyPSAGasCost = ($elecPerMonth * 12) + $cmcYr;

    $lineChartData = [['label' => 'Now', 'buy' => 0, 'psa' => (int) round($plantCost)]];
    $buySum = 0.0;
    $psaSum = $plantCost;
    for ($year = 1; $year <= $plantLife; $year++) {
        $oxyThis = $oxyMonthCost * 12 * pow(1 + ($oxyEsc / 100), $year - 1);
        $buySum += $oxyThis + ($comparisonType === 'liquid' ? $annualRentalCost : 0.0);
        $psaSum += ($elecPerMonth * 12) + ($year === 1 ? 0.0 : $cmcYr);
        $lineChartData[] = [
            'label' => "Yr {$year}",
            'buy' => (int) round($buySum),
            'psa' => (int) round($psaSum),
        ];
    }

    return [
        'comparisonType' => $comparisonType,
        'dailyUseValue' => $dailyUseValue,
        'dailyUseUnit' => $dailyUseUnit,
        'dailyUseNm3' => $dailyUseNm3,
        'gasCostValue' => $gasCostValue,
        'gasCostUnit' => $gasCostUnit,
        'gasCostPerNm3' => $gasCostPerNm3,
        'cylindersPerDay' => $cylindersPerDay,
        'gasPerCylinder' => $gasPerCylinder,
        'costPerCylinder' => $costPerCylinder,
        'gasPerDay' => $gasPerDay,
        'gasPerMonth' => $gasPerMonth,
        'gasPerHr' => $gasPerHr,
        'unitPriceOxy' => $unitPriceOxy,
        'oxyMonthCost' => $oxyMonthCost,
        'yearlyOxygenCost' => $yearlyOxygenCost,
        'yearlyPSAGasCost' => $yearlyPSAGasCost,
        'yearlySavings' => $yearlySaving,
        'plantFlow' => $plantFlow,
        'plantCapacity' => $plantCapacity,
        'powerPerM3' => $powerPerM3,
        'totalPowerKW' => $totalPowerKW,
        'elecRate' => $elecRate,
        'elecPerMonth' => $elecPerMonth,
        'unitPricePSA' => $unitPricePSA,
        'savingPerM3' => $savingPerM3,
        'monthlySaving' => $monthlySaving,
        'yearlySaving' => $yearlySaving,
        'plantCost' => $plantCost,
        'costMode' => $costMode,
        'cmcYr' => $cmcYr,
        'cmcTotal' => $cmcTotal,
        'plantLife' => $plantLife,
        'annualRentalCost' => $annualRentalCost,
        'roiYears' => $roiYears,
        'roiMonths' => $roiMonths,
        'totalSaving' => $totalSaving,
        'roiLabel' => $roiLabel,
        'roiSheetValue' => $roiSheetValue,
        'roiSheetUnit' => $roiSheetUnit,
        'barData' => [
            ['name' => 'Oxygen Current Year Cost', 'oxygen' => $yearlyOxygenCost, 'psaCost' => 0, 'savings' => 0],
            ['name' => 'PSA Operational Cost + Savings', 'oxygen' => 0, 'psaCost' => $yearlyPSAGasCost, 'savings' => $yearlySaving],
        ],
        'lineChartData' => $lineChartData,
    ];
}
