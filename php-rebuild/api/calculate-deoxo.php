<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../includes/deoxo-calculation.php';
$input=json_decode(file_get_contents('php://input') ?: '',true); if(!is_array($input)) $input=$_POST ?: [];
try { echo json_encode(['ok'=>true,'results'=>calculate_deoxo($input)],JSON_THROW_ON_ERROR); }
catch(Throwable $e){ http_response_code(422); echo json_encode(['ok'=>false,'error'=>'Unable to calculate PSA + Deoxo inputs.']); }
