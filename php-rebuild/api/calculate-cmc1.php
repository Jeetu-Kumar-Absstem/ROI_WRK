<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../includes/cmc-calculation.php';
$body = file_get_contents('php://input');
$input = json_decode($body ?: '', true);
if (!is_array($input)) {
    $input = $_POST ?: [];
}
try {
    echo json_encode(['ok' => true, 'results' => calculate_cmc_1($input)], JSON_THROW_ON_ERROR);
} catch (Throwable $error) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'error' => 'Unable to calculate CMC Calculator 1 inputs.']);
}
