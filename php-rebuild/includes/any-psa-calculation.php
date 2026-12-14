<?php
declare(strict_types=1);
require_once __DIR__ . '/liquid-calculation.php';

function calculate_any_psa(array $input): array
{
    $catalog = require __DIR__ . '/../data/gas-catalog.php';
    $gasType = strtolower((string)($input['gasType'] ?? 'nitrogen')) === 'oxygen' ? 'oxygen' : 'nitrogen';
    $requiredFlow = max(0.0, liquid_number($input['flowRequired'] ?? 0));
    $powerCost = max(0.0, liquid_number($input['powerCostPerUnit'] ?? 0));
    $hours = max(0.0, liquid_number($input['totalRunningHours'] ?? 0));
    $absstemFlow = max(0.0, liquid_number($input['absstemFlow'] ?? 0));
    $airRequirement = max(0.0, liquid_number($input['absstemAirRequirement'] ?? 0));
    $absstemCompressorKW = max(0.0, liquid_number($input['absstemCompressorKW'] ?? 0));
    $absstemCompressorAirFlow = max(0.0, liquid_number($input['absstemCompressorAirFlow'] ?? 0));
    $absstemUtilization = max(0.0, liquid_number($input['absstemUtilization'] ?? 0.9, 0.9));
    $absstemPlantCost = max(0.0, liquid_number($input['absstemPlantCost'] ?? 0));
    $competitionFlow = max(0.0, liquid_number($input['competitionFlow'] ?? 0));
    $competitionKW = max(0.0, liquid_number($input['competitionCompressorKW'] ?? 0));
    $competitionUtilization = max(0.0, liquid_number($input['competitionUtilization'] ?? 1, 1));
    $competitionPlantCost = max(0.0, liquid_number($input['competitionPlantCost'] ?? 0));
    $modelSelected = $absstemFlow > 0 && $absstemCompressorKW > 0;
    if (!$modelSelected) {
        $competitionFlow = $competitionKW = $competitionUtilization = $competitionPlantCost = 0.0;
        $absstemPlantCost = 0.0;
    }
    $compressorLoad = $absstemCompressorAirFlow > 0 ? $airRequirement / $absstemCompressorAirFlow : 0.0;
    $flowUtilization = $absstemFlow > 0 ? $requiredFlow / $absstemFlow : 0.0;
    $absstemPower = $absstemCompressorKW * $compressorLoad * $absstemUtilization * $flowUtilization;
    $absstemSpecific = $absstemFlow > 0 ? $absstemPower / $absstemFlow : 0.0;
    $competitionFlowUtilization = $competitionFlow > 0 ? $requiredFlow / $competitionFlow : 0.0;
    $competitionPower = $competitionKW * $competitionUtilization * $competitionFlowUtilization;
    $competitionSpecific = $competitionFlow > 0 ? $competitionPower / $competitionFlow : 0.0;
    $absstemAnnualPower = $absstemPower * $hours * $powerCost;
    $competitionAnnualPower = $competitionPower * $hours * $powerCost;
    $absstemTenYear = $absstemPlantCost + $absstemAnnualPower * 10;
    $competitionTenYear = $competitionPlantCost + $competitionAnnualPower * 10;
    $annualSavings = $competitionAnnualPower - $absstemAnnualPower;
    $totalSavings = $competitionTenYear - $absstemTenYear;
    $additionalInvestment = $absstemPlantCost - $competitionPlantCost;
    $roi = $additionalInvestment > 0 && $annualSavings > 0 ? $additionalInvestment / $annualSavings : 0.0;
    $yearly = [];
    for ($year = 0; $year <= 10; $year++) {
        $yearly[] = ['year'=>$year,'absstemCost'=>$absstemPlantCost + $absstemAnnualPower*$year,'competitionCost'=>$competitionPlantCost + $competitionAnnualPower*$year,'savings'=>($competitionPlantCost + $competitionAnnualPower*$year) - ($absstemPlantCost + $absstemAnnualPower*$year)];
    }
    $round = fn(float $value) => liquid_round($value);
    return [
        'modelSelected'=>$modelSelected,
        'absstem'=>['modelFlow'=>$round($absstemFlow),'airRequirement'=>$round($airRequirement),'compressorKW'=>$round($absstemCompressorKW),'compressorAirFlow'=>$round($absstemCompressorAirFlow),'nitrogenSupply'=>$round($absstemFlow),'totalInputPower'=>$round($absstemPower),'specificPower'=>$round($absstemSpecific),'utilizationFactor'=>$round($modelSelected ? $absstemUtilization : 0.0),'plantCost'=>$round($absstemPlantCost),'annualPowerCost'=>$round($absstemAnnualPower),'tenYearCost'=>$round($absstemTenYear)],
        'competition'=>['flow'=>$round($competitionFlow),'compressorKW'=>$round($competitionKW),'totalInputPower'=>$round($competitionPower),'specificPower'=>$round($competitionSpecific),'utilizationFactor'=>$round($competitionUtilization),'plantCost'=>$round($competitionPlantCost),'annualPowerCost'=>$round($competitionAnnualPower),'tenYearCost'=>$round($competitionTenYear)],
        'comparison'=>['annualSavings'=>$round($annualSavings),'totalSavings'=>$round($totalSavings),'roi'=>$round($roi),'yearlyData'=>$yearly],
    ];
}
