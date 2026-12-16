<?php
declare(strict_types=1);

@ini_set('display_errors', '0');
if (function_exists('set_time_limit')) {
    @set_time_limit(90);
}

require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'includes' . DIRECTORY_SEPARATOR . 'config.php';
require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'includes' . DIRECTORY_SEPARATOR . 'supabase-http.php';

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'httponly' => true,
        'samesite' => 'Lax',
        'path' => '/',
    ]);
    session_start();
}

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'dbSaved' => false, 'emailSent' => false, 'error' => 'Method not allowed.']);
    exit;
}

$auth = $_SESSION['roi_auth'] ?? null;
$accessToken = is_array($auth) ? trim((string)($auth['access_token'] ?? '')) : '';
$user = is_array($auth) && is_array($auth['user'] ?? null) ? $auth['user'] : [];
$userId = trim((string)($user['id'] ?? ''));
$userEmail = trim((string)($user['email'] ?? ''));

if ($accessToken === '' || $userId === '') {
    http_response_code(401);
    echo json_encode([
        'ok' => false,
        'dbSaved' => false,
        'emailSent' => false,
        'error' => 'You must be signed in to log and email calculation reports.',
    ]);
    exit;
}

$raw = file_get_contents('php://input');
$contentLength = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
if (($raw === false || $raw === '') && $contentLength > 0) {
    http_response_code(413);
    echo json_encode(['ok' => false, 'dbSaved' => false, 'emailSent' => false, 'error' => 'Generated PDF payload exceeds the server POST size limit.']);
    exit;
}
$input = json_decode($raw ?: '{}', true);
if (!is_array($input)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'dbSaved' => false, 'emailSent' => false, 'error' => 'Invalid JSON request payload.']);
    exit;
}

$tabName = trim((string)($input['tabName'] ?? ''));
$pdfBase64 = trim((string)($input['pdfBase64'] ?? ''));
$calcInputs = array_key_exists('inputs', $input) ? $input['inputs'] : null;
$requestId = trim((string)($input['requestId'] ?? ''));

$allowedTabs = [
    'PSA_Vs_Liquid',
    'PSA_Vs_Cylinders',
    'PSA_Vs_Any_PSA',
    'PSA_Vs_PSA_DEOXO',
    'CMC_CALCULATOR_1',
    'CMC_CALCULATOR_2',
];

if ($tabName === '' || strlen($tabName) > 120 || !in_array($tabName, $allowedTabs, true)) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'dbSaved' => false, 'emailSent' => false, 'error' => 'Invalid or unsupported calculator tabName.']);
    exit;
}

$base64Pos = stripos($pdfBase64, ';base64,');
$headerPrefix = $base64Pos !== false ? substr($pdfBase64, 0, $base64Pos + 8) : '';
$rawBase64Body = $base64Pos !== false ? substr($pdfBase64, $base64Pos + 8) : '';
if (
    $base64Pos === false
    || strlen($headerPrefix) > 160
    || !preg_match('/^data:application\/pdf(?:;[^;,]+=[^;,]+)*;base64,$/i', $headerPrefix)
    || $rawBase64Body === ''
    || strspn($rawBase64Body, "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=\r\n") !== strlen($rawBase64Body)
) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'dbSaved' => false, 'emailSent' => false, 'error' => 'Invalid pdfBase64 format. Expected a base64 PDF data URI.']);
    exit;
}

$base64Content = str_replace(["\r", "\n", ' ', "\t"], '', $rawBase64Body);
$paddingLen = strlen($base64Content) - strlen(rtrim($base64Content, '='));
$estimatedBytes = (int)floor((strlen($base64Content) * 3) / 4) - $paddingLen;
$maxAttachmentBytes = 5 * 1024 * 1024;

if ($estimatedBytes <= 0 || $estimatedBytes > $maxAttachmentBytes) {
    http_response_code(422);
    echo json_encode([
        'ok' => false,
        'dbSaved' => false,
        'emailSent' => false,
        'error' => $estimatedBytes <= 0 ? 'Generated PDF attachment is empty.' : 'Generated PDF attachment exceeds the 5 MB Edge Function limit.',
    ]);
    exit;
}

// Session-level idempotency check prevents duplicate DB rows / emails on accidental repeat submissions.
$now = time();
if (!isset($_SESSION['roi_export_dedup']) || !is_array($_SESSION['roi_export_dedup'])) {
    $_SESSION['roi_export_dedup'] = [];
}
foreach ($_SESSION['roi_export_dedup'] as $seenId => $seenMeta) {
    if (($now - (int)($seenMeta['ts'] ?? 0)) > 300) {
        unset($_SESSION['roi_export_dedup'][$seenId]);
    }
}
if ($requestId !== '' && isset($_SESSION['roi_export_dedup'][$requestId])) {
    $prev = $_SESSION['roi_export_dedup'][$requestId];
    echo json_encode([
        'ok' => !empty($prev['ok']),
        'dbSaved' => !empty($prev['dbSaved']),
        'emailSent' => !empty($prev['emailSent']),
        'deduplicated' => true,
        'message' => 'Report export already recorded.',
    ]);
    exit;
}

$config = absstem_php_config();
$supabaseUrl = rtrim((string)($config['supabase_url'] ?? ''), '/');
$supabaseAnonKey = (string)($config['supabase_anon_key'] ?? '');

if ($supabaseUrl === '' || $supabaseAnonKey === '') {
    http_response_code(503);
    echo json_encode([
        'ok' => false,
        'dbSaved' => false,
        'emailSent' => false,
        'error' => 'Supabase export service is not configured on this server.',
    ]);
    exit;
}

// Refresh Supabase access_token if expired/expiring so overnight sessions still log and email cleanly.
$tokenCheck = roi_ensure_fresh_access_token($supabaseUrl, $supabaseAnonKey, $_SESSION['roi_auth']);
if (!$tokenCheck['ok']) {
    if ($tokenCheck['status'] === 401) {
        unset($_SESSION['roi_auth']);
    }
    http_response_code($tokenCheck['status']);
    echo json_encode([
        'ok' => false,
        'dbSaved' => false,
        'emailSent' => false,
        'error' => $tokenCheck['error'],
    ]);
    exit;
}
$accessToken = $tokenCheck['access_token'];
$user = is_array($_SESSION['roi_auth']['user'] ?? null) ? $_SESSION['roi_auth']['user'] : $user;
$userId = trim((string)($user['id'] ?? $userId));
$userEmail = trim((string)($user['email'] ?? $userEmail));

// 1. Insert calculation record into Supabase `calculations` table (matches DownloadPdfButton.tsx fields).
$dbSaved = false;
$dbError = null;
$calcRow = [
    'user_id' => $userId,
    'user_email' => $userEmail,
    'tab_type' => $tabName,
    'inputs' => is_array($calcInputs) && $calcInputs !== [] ? $calcInputs : new stdClass(),
    'pdf_downloaded' => true,
    'pdf_downloaded_at' => gmdate('c'),
];

$calcHeaders = roi_base_headers($supabaseAnonKey, $accessToken);
$calcHeaders['Prefer'] = 'return=minimal';

$calcRes = roi_http_json(
    'POST',
    $supabaseUrl . '/rest/v1/calculations',
    $calcHeaders,
    $calcRow,
    20
);

if ($calcRes['status'] === 401) {
    $retryToken = roi_ensure_fresh_access_token($supabaseUrl, $supabaseAnonKey, $_SESSION['roi_auth'], true);
    if ($retryToken['ok']) {
        $accessToken = $retryToken['access_token'];
        $calcHeaders = roi_base_headers($supabaseAnonKey, $accessToken);
        $calcHeaders['Prefer'] = 'return=minimal';
        $calcRes = roi_http_json('POST', $supabaseUrl . '/rest/v1/calculations', $calcHeaders, $calcRow, 20);
    }
}

if ($calcRes['status'] >= 200 && $calcRes['status'] < 300) {
    $dbSaved = true;
} else {
    $dbError = $calcRes['error'] ?: roi_extract_supabase_error(
        is_array($calcRes['data']) ? $calcRes['data'] : null,
        'Failed to save calculation record (HTTP ' . $calcRes['status'] . ').'
    );
}

// 2. Call Supabase Edge Function `send-calculation-email` (sends email for non-@absstem.com users & inserts into `logs`).
$emailSent = false;
$emailError = null;
$emailRes = roi_http_json(
    'POST',
    $supabaseUrl . '/functions/v1/send-calculation-email',
    roi_base_headers($supabaseAnonKey, $accessToken),
    [
        'pdfBase64' => $pdfBase64,
        'tabName' => $tabName,
    ],
    45
);

if ($emailRes['status'] >= 200 && $emailRes['status'] < 300 && is_array($emailRes['data']) && !empty($emailRes['data']['success'])) {
    $emailSent = true;
} else {
    $emailError = $emailRes['error'] ?: roi_extract_supabase_error(
        is_array($emailRes['data']) ? $emailRes['data'] : null,
        'Email delivery failed (HTTP ' . $emailRes['status'] . ').'
    );
}

$allOk = $dbSaved && $emailSent;

if ($requestId !== '' && ($dbSaved || $emailSent)) {
    $_SESSION['roi_export_dedup'][$requestId] = [
        'ts' => $now,
        'ok' => $allOk,
        'dbSaved' => $dbSaved,
        'emailSent' => $emailSent,
    ];
}

if ($calcRes['status'] === 401 || $emailRes['status'] === 401) {
    http_response_code(401);
} elseif (!$allOk) {
    http_response_code(502);
}

echo json_encode([
    'ok' => $allOk,
    'dbSaved' => $dbSaved,
    'emailSent' => $emailSent,
    'dbError' => $dbError,
    'emailError' => $emailError,
    'tabName' => $tabName,
    'error' => !$allOk ? ($emailError ?: $dbError ?: 'Report export partially failed.') : null,
]);
