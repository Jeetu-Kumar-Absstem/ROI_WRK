<?php
declare(strict_types=1);

// Exact PHP-side copy of src/data/deoxoData.ts
$ammonia = [
    ['flow' => 5, 'ammoniaConsumptionKgHr' => 0.04, 'coolingWaterFlow' => 1, 'dryerHeaterPower' => 0.5, 'ammoniaCrackerPower' => 3],
    ['flow' => 10, 'ammoniaConsumptionKgHr' => 0.08, 'coolingWaterFlow' => 1, 'dryerHeaterPower' => 0.5, 'ammoniaCrackerPower' => 3],
    ['flow' => 15, 'ammoniaConsumptionKgHr' => 0.12, 'coolingWaterFlow' => 1, 'dryerHeaterPower' => 0.5, 'ammoniaCrackerPower' => 3],
    ['flow' => 20, 'ammoniaConsumptionKgHr' => 0.16, 'coolingWaterFlow' => 1, 'dryerHeaterPower' => 0.5, 'ammoniaCrackerPower' => 3],
    ['flow' => 26, 'ammoniaConsumptionKgHr' => 0.2, 'coolingWaterFlow' => 1.5, 'dryerHeaterPower' => 1.0, 'ammoniaCrackerPower' => 3],
    ['flow' => 31, 'ammoniaConsumptionKgHr' => 0.24, 'coolingWaterFlow' => 1.5, 'dryerHeaterPower' => 1.0, 'ammoniaCrackerPower' => 3],
    ['flow' => 40, 'ammoniaConsumptionKgHr' => 0.32, 'coolingWaterFlow' => 1.5, 'dryerHeaterPower' => 1.0, 'ammoniaCrackerPower' => 3],
    ['flow' => 50, 'ammoniaConsumptionKgHr' => 0.4, 'coolingWaterFlow' => 1.5, 'dryerHeaterPower' => 1.0, 'ammoniaCrackerPower' => 3],
    ['flow' => 64, 'ammoniaConsumptionKgHr' => 0.48, 'coolingWaterFlow' => 1.5, 'dryerHeaterPower' => 1.5, 'ammoniaCrackerPower' => 3],
    ['flow' => 75, 'ammoniaConsumptionKgHr' => 0.6, 'coolingWaterFlow' => 2.0, 'dryerHeaterPower' => 1.5, 'ammoniaCrackerPower' => 3],
    ['flow' => 100, 'ammoniaConsumptionKgHr' => 0.8, 'coolingWaterFlow' => 2.0, 'dryerHeaterPower' => 2.0, 'ammoniaCrackerPower' => 3],
    ['flow' => 130, 'ammoniaConsumptionKgHr' => 1.0, 'coolingWaterFlow' => 2.5, 'dryerHeaterPower' => 2.0, 'ammoniaCrackerPower' => 3],
    ['flow' => 160, 'ammoniaConsumptionKgHr' => 1.2, 'coolingWaterFlow' => 2.5, 'dryerHeaterPower' => 2.5, 'ammoniaCrackerPower' => 3],
    ['flow' => 182, 'ammoniaConsumptionKgHr' => 1.4, 'coolingWaterFlow' => 2.5, 'dryerHeaterPower' => 2.5, 'ammoniaCrackerPower' => 5.5],
    ['flow' => 200, 'ammoniaConsumptionKgHr' => 1.6, 'coolingWaterFlow' => 3.0, 'dryerHeaterPower' => 3.0, 'ammoniaCrackerPower' => 5.5],
    ['flow' => 267, 'ammoniaConsumptionKgHr' => 2.0, 'coolingWaterFlow' => 3.5, 'dryerHeaterPower' => 3.5, 'ammoniaCrackerPower' => 7.5],
    ['flow' => 300, 'ammoniaConsumptionKgHr' => 2.4, 'coolingWaterFlow' => 4.5, 'dryerHeaterPower' => 3.5, 'ammoniaCrackerPower' => 7.5],
    ['flow' => 330, 'ammoniaConsumptionKgHr' => 2.8, 'coolingWaterFlow' => 5.0, 'dryerHeaterPower' => 5.0, 'ammoniaCrackerPower' => 9.0],
    ['flow' => 400, 'ammoniaConsumptionKgHr' => 3.2, 'coolingWaterFlow' => 6.0, 'dryerHeaterPower' => 7.5, 'ammoniaCrackerPower' => 9.0],
    ['flow' => 500, 'ammoniaConsumptionKgHr' => 4.0, 'coolingWaterFlow' => 8.0, 'dryerHeaterPower' => 9.0, 'ammoniaCrackerPower' => 15.0],
];

$hydrogen = array_map(
    static fn(array $item): array => [
        'flow' => $item['flow'],
        'hydrogenConsumptionKgHr' => $item['ammoniaConsumptionKgHr'] * 1.875,
        'coolingWaterFlow' => $item['coolingWaterFlow'],
        'dryerHeaterPower' => $item['dryerHeaterPower'],
    ],
    $ammonia
);

return [
    'ammonia' => $ammonia,
    'hydrogen' => $hydrogen,
];
