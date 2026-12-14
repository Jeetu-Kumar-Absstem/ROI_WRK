<?php
declare(strict_types=1);
require_once __DIR__ . '/liquid-calculation.php';

function deoxo_models(string $purity): array {
    $catalog = require __DIR__ . '/../data/gas-catalog.php';
    $rows = array_values(array_filter($catalog['nitrogen'], fn(array $row): bool => (string)$row['purity'] === $purity));
    if ($purity === '99.999' && !$rows) return [['purity'=>99.999,'flow'=>2,'airRequirement'=>11],['purity'=>99.999,'flow'=>3,'airRequirement'=>16],['purity'=>99.999,'flow'=>5,'airRequirement'=>22],['purity'=>99.999,'flow'=>10,'airRequirement'=>45],['purity'=>99.999,'flow'=>20,'airRequirement'=>95],['purity'=>99.999,'flow'=>32,'airRequirement'=>151],['purity'=>99.999,'flow'=>64,'airRequirement'=>302],['purity'=>99.999,'flow'=>128,'airRequirement'=>603],['purity'=>99.999,'flow'=>192,'airRequirement'=>905],['purity'=>99.999,'flow'=>256,'airRequirement'=>1207],['purity'=>99.999,'flow'=>304,'airRequirement'=>1432],['purity'=>99.999,'flow'=>320,'airRequirement'=>1509],['purity'=>99.999,'flow'=>385,'airRequirement'=>1810]];
    return $rows;
}

function deoxo_model(array $rows, float $flow): array {
    usort($rows, fn(array $a, array $b): int => $a['flow'] <=> $b['flow']);
    foreach ($rows as $row) if ((float)$row['flow'] >= $flow) return $row;
    return $rows[count($rows) - 1] ?? ['flow'=>0,'airRequirement'=>0];
}

function deoxo_compressor(array $catalog, float $air): array {
    usort($catalog, fn(array $a, array $b): int => $a['airFlow'] <=> $b['airFlow']);
    foreach ($catalog as $row) if ((float)$row['airFlow'] >= $air) return $row;
    return $catalog[count($catalog) - 1] ?? ['kw'=>0,'airFlow'=>0];
}

function calculate_deoxo(array $input): array {
    $catalog = require __DIR__ . '/../data/gas-catalog.php';
    $flowRequired = max(0, liquid_number($input['flowRequired'] ?? 300, 300));
    $powerCost = max(0, liquid_number($input['powerCostPerUnit'] ?? 9, 9));
    $hours = max(0, liquid_number($input['totalRunningHours'] ?? 8000, 8000));
    $utilPsa = max(0, liquid_number($input['psaUtilizationFactor'] ?? .9, .9));
    $utilDeoxo = max(0, liquid_number($input['deoxoUtilizationFactor'] ?? .9, .9));
    $psa = deoxo_model(deoxo_models('99.999'), $flowRequired);
    $deoxo = deoxo_model(deoxo_models('99.5'), (float)($input['deoxoFlow'] ?? $psa['flow']));
    $psaComp = deoxo_compressor($catalog['compressors'], (float)$psa['airRequirement']);
    $deoxoComp = deoxo_compressor($catalog['compressors'], (float)$deoxo['airRequirement']);
    $psaPlant = max(0, liquid_number($input['psaPlantCost'] ?? 5000000, 5000000));
    $deoxoPlant = max(0, liquid_number($input['deoxoPlantCost'] ?? 5000000, 5000000));
    $base = function(array $model, array $comp, float $util, float $plant) use ($flowRequired,$powerCost,$hours): array {
        $flow=(float)$model['flow']; $air=(float)$model['airRequirement']; $kw=(float)$comp['kw'];
        $power=$kw*($air/(float)$comp['airFlow'])*$util*($flow>0?$flowRequired/$flow:0);
        $annual=$power*$hours*$powerCost;
        return ['flow'=>$flow,'airRequirement'=>$air,'compressorKW'=>$kw,'compressorAirFlow'=>(float)$comp['airFlow'],'totalInputPower'=>$power,'specificPower'=>$flow>0?$power/$flow:0,'utilizationFactor'=>$util,'plantCost'=>$plant,'annualPowerCost'=>$annual,'annualOperatingCost'=>$annual,'tenYearCost'=>$plant+$annual*10];
    };
    $psaResult=$base($psa,$psaComp,$utilPsa,$psaPlant); $deoxoResult=$base($deoxo,$deoxoComp,$utilDeoxo,$deoxoPlant);
    $reagent=strtolower((string)($input['reagentType']??'hydrogen'))==='ammonia'?'ammonia':'hydrogen';
    $deoxoRows=$reagent==='ammonia' ? [['flow'=>5,'consumption'=>.04,'water'=>1,'heater'=>.5,'cracker'=>3],['flow'=>10,'consumption'=>.08,'water'=>1,'heater'=>.5,'cracker'=>3],['flow'=>15,'consumption'=>.12,'water'=>1,'heater'=>.5,'cracker'=>3],['flow'=>20,'consumption'=>.16,'water'=>1,'heater'=>.5,'cracker'=>3],['flow'=>26,'consumption'=>.2,'water'=>1.5,'heater'=>1,'cracker'=>3],['flow'=>31,'consumption'=>.24,'water'=>1.5,'heater'=>1,'cracker'=>3],['flow'=>40,'consumption'=>.32,'water'=>1.5,'heater'=>1,'cracker'=>3],['flow'=>50,'consumption'=>.4,'water'=>1.5,'heater'=>1,'cracker'=>3],['flow'=>64,'consumption'=>.48,'water'=>1.5,'heater'=>1.5,'cracker'=>3],['flow'=>75,'consumption'=>.6,'water'=>2,'heater'=>1.5,'cracker'=>3],['flow'=>100,'consumption'=>.8,'water'=>2,'heater'=>2,'cracker'=>3],['flow'=>130,'consumption'=>1,'water'=>2.5,'heater'=>2,'cracker'=>3],['flow'=>160,'consumption'=>1.2,'water'=>2.5,'heater'=>2.5,'cracker'=>3],['flow'=>182,'consumption'=>1.4,'water'=>2.5,'heater'=>2.5,'cracker'=>5.5],['flow'=>200,'consumption'=>1.6,'water'=>3,'heater'=>3,'cracker'=>5.5],['flow'=>267,'consumption'=>2,'water'=>3.5,'heater'=>3.5,'cracker'=>7.5],['flow'=>300,'consumption'=>2.4,'water'=>4.5,'heater'=>3.5,'cracker'=>7.5],['flow'=>330,'consumption'=>2.8,'water'=>5,'heater'=>5,'cracker'=>9]] : [['flow'=>5,'consumption'=>.075,'water'=>1,'heater'=>.5,'cracker'=>0],['flow'=>10,'consumption'=>.15,'water'=>1,'heater'=>.5,'cracker'=>0],['flow'=>15,'consumption'=>.225,'water'=>1,'heater'=>.5,'cracker'=>0],['flow'=>20,'consumption'=>.3,'water'=>1,'heater'=>.5,'cracker'=>0],['flow'=>26,'consumption'=>.375,'water'=>1.5,'heater'=>1,'cracker'=>0],['flow'=>31,'consumption'=>.45,'water'=>1.5,'heater'=>1,'cracker'=>0],['flow'=>40,'consumption'=>.6,'water'=>1.5,'heater'=>1,'cracker'=>0],['flow'=>50,'consumption'=>.75,'water'=>1.5,'heater'=>1,'cracker'=>0],['flow'=>64,'consumption'=>.9,'water'=>1.5,'heater'=>1.5,'cracker'=>0],['flow'=>75,'consumption'=>1.125,'water'=>2,'heater'=>1.5,'cracker'=>0],['flow'=>100,'consumption'=>1.5,'water'=>2,'heater'=>2,'cracker'=>0],['flow'=>130,'consumption'=>1.875,'water'=>2.5,'heater'=>2,'cracker'=>0],['flow'=>160,'consumption'=>2.25,'water'=>2.5,'heater'=>2.5,'cracker'=>0],['flow'=>182,'consumption'=>2.625,'water'=>2.5,'heater'=>2.5,'cracker'=>0],['flow'=>200,'consumption'=>3,'water'=>3,'heater'=>3,'cracker'=>0],['flow'=>267,'consumption'=>3.75,'water'=>3.5,'heater'=>3.5,'cracker'=>0],['flow'=>300,'consumption'=>4.5,'water'=>4.5,'heater'=>3.5,'cracker'=>0],['flow'=>330,'consumption'=>5.25,'water'=>5,'heater'=>5,'cracker'=>0]];
    $selected=(float)($input['selectedDeoxoFlow']??$flowRequired); $row=$deoxoRows[0]; foreach($deoxoRows as $candidate) if($candidate['flow'] >= $selected){$row=$candidate;break;}
    $reagentCost=max(0,liquid_number($input['reagentCostPerKg']??100,100)); $waterCost=max(0,liquid_number($input['waterCostPerM3']??2,2));
    $addon=$row['heater']+$row['cracker']; $deoxoResult['deoxoFlow']=$row['flow']; $deoxoResult['consumptionKgHr']=$row['consumption']; $deoxoResult['coolingWaterFlow']=$row['water']; $deoxoResult['dryerHeaterPower']=$row['heater']; $deoxoResult['ammoniaCrackerPower']=$row['cracker']; $deoxoResult['requiredPurity']='99.999'; $deoxoResult['reagentType']=$reagent;
    $deoxoResult['totalInputPower'] += $addon; $deoxoResult['specificPower']=$row['flow']>0?$deoxoResult['totalInputPower']/$row['flow']:0; $deoxoResult['annualConsumableCost']=($reagentCost*$row['consumption']+$waterCost*$row['water']+$addon*$powerCost)*$hours; $deoxoResult['annualOperatingCost']=$deoxoResult['annualPowerCost']+$deoxoResult['annualConsumableCost']; $deoxoResult['tenYearCost']=$deoxoPlant+$deoxoResult['annualOperatingCost']*10;
    $annualSavings=$psaResult['annualOperatingCost']-$deoxoResult['annualOperatingCost']; $yearly=[]; for($year=0;$year<=10;$year++){$a=$psaPlant+$psaResult['annualOperatingCost']*$year;$b=$deoxoPlant+$deoxoResult['annualOperatingCost']*$year;$yearly[]=['year'=>$year,'absstemCost'=>$a,'competitionCost'=>$b,'savings'=>$a-$b];}
    return ['psa'=>$psaResult,'deoxo'=>$deoxoResult,'comparison'=>['annualSavings'=>$annualSavings,'totalSavings'=>$psaResult['tenYearCost']-$deoxoResult['tenYearCost'],'roiYears'=>$annualSavings>0?$deoxoPlant/$annualSavings:null,'yearlyData'=>$yearly]];
}
