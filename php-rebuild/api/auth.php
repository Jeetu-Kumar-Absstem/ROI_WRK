<?php
declare(strict_types=1);

@ini_set('display_errors', '0');

require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'includes' . DIRECTORY_SEPARATOR . 'config.php';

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
    echo json_encode(['ok' => false, 'error' => 'Method not allowed.']);
    exit;
}

$raw = file_get_contents('php://input');
$input = json_decode($raw ?: '{}', true);
if (!is_array($input)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Invalid JSON request payload.']);
    exit;
}

$action = (string)($input['action'] ?? '');

if ($action === 'status') {
    $auth = $_SESSION['roi_auth'] ?? null;
    echo json_encode([
        'ok' => true,
        'authenticated' => is_array($auth) && !empty($auth['access_token']),
        'user' => is_array($auth) ? ($auth['user'] ?? null) : null,
    ]);
    exit;
}

if ($action === 'logout') {
    unset($_SESSION['roi_auth'], $_SESSION['roi_recovery_token']);
    echo json_encode(['ok' => true]);
    exit;
}

$config = absstem_php_config();
$supabaseUrl = rtrim((string)($config['supabase_url'] ?? ''), '/');
$supabaseAnonKey = (string)($config['supabase_anon_key'] ?? '');

if ($supabaseUrl === '' || $supabaseAnonKey === '') {
    http_response_code(503);
    echo json_encode([
        'ok' => false,
        'error' => 'Authentication service is not configured on this server.',
    ]);
    exit;
}

/**
 * Performs a server-side HTTPS request using available PHP extensions or system curl.
 * Credentials are passed only via server-side memory/pipes and never exposed to browsers or argv.
 */
function roi_http_json(string $method, string $url, array $headers, ?array $payload = null): array
{
    $bodyJson = $payload !== null ? json_encode($payload, JSON_UNESCAPED_SLASHES) : null;
    $headerLines = [];
    foreach ($headers as $name => $value) {
        $headerLines[] = $name . ': ' . $value;
    }

    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_CUSTOMREQUEST => $method,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 20,
            CURLOPT_HTTPHEADER => $headerLines,
        ]);
        if ($bodyJson !== null) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, $bodyJson);
        }
        $responseBody = curl_exec($ch);
        $status = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $err = curl_error($ch);
        curl_close($ch);
        if ($responseBody === false) {
            return ['status' => 0, 'error' => $err ?: 'Network error', 'data' => null];
        }
        return ['status' => $status, 'error' => null, 'data' => json_decode((string)$responseBody, true)];
    }

    if (extension_loaded('openssl')) {
        $opts = [
            'http' => [
                'method' => $method,
                'header' => implode("\r\n", $headerLines) . "\r\n",
                'ignore_errors' => true,
                'timeout' => 20,
            ],
        ];
        if ($bodyJson !== null) {
            $opts['http']['content'] = $bodyJson;
        }
        $ctx = stream_context_create($opts);
        $responseBody = @file_get_contents($url, false, $ctx);
        $headersList = function_exists('http_get_last_response_headers') ? http_get_last_response_headers() : [];
        $status = 0;
        if (is_array($headersList) && isset($headersList[0]) && preg_match('#HTTP/\S+\s+(\d{3})#', $headersList[0], $m)) {
            $status = (int)$m[1];
        }
        if ($responseBody === false) {
            return ['status' => 0, 'error' => 'Network request failed', 'data' => null];
        }
        return ['status' => $status, 'error' => null, 'data' => json_decode($responseBody, true)];
    }

    $isWindows = stripos(PHP_OS_FAMILY, 'Windows') !== false;
    $curlBin = $isWindows && is_file('C:\\Windows\\System32\\curl.exe')
        ? 'C:\\Windows\\System32\\curl.exe'
        : ($isWindows ? 'curl.exe' : 'curl');
    $descriptorSpec = [
        0 => ['pipe', 'r'],
        1 => ['pipe', 'w'],
        2 => ['pipe', 'w'],
    ];
    $proc = @proc_open([$curlBin, '-sS', '-w', "\n__HTTP_CODE__:%{http_code}", '-K', '-'], $descriptorSpec, $pipes);
    if (!is_resource($proc)) {
        return ['status' => 0, 'error' => 'Unable to start HTTP client', 'data' => null];
    }

    $escapeCurlCfg = static function (string $val): string {
        return '"' . str_replace(['\\', '"', "\n", "\r"], ['\\\\', '\\"', '\\n', '\\r'], $val) . '"';
    };

    $cfgLines = [
        'url = ' . $escapeCurlCfg($url),
        'request = ' . $escapeCurlCfg($method),
        'max-time = 20',
    ];
    if ($isWindows) {
        $cfgLines[] = 'ssl-no-revoke';
    }
    foreach ($headerLines as $h) {
        $cfgLines[] = 'header = ' . $escapeCurlCfg($h);
    }
    if ($bodyJson !== null) {
        $cfgLines[] = 'data = ' . $escapeCurlCfg($bodyJson);
    }

    fwrite($pipes[0], implode("\n", $cfgLines) . "\n");
    fclose($pipes[0]);

    $stdout = stream_get_contents($pipes[1]);
    $stderr = stream_get_contents($pipes[2]);
    fclose($pipes[1]);
    fclose($pipes[2]);
    $exitCode = proc_close($proc);

    if ($exitCode !== 0 && $stdout === '') {
        return ['status' => 0, 'error' => trim((string)$stderr) ?: 'Connection failed', 'data' => null];
    }

    $status = 0;
    $rawBody = (string)$stdout;
    $markerPos = strrpos($rawBody, "\n__HTTP_CODE__:");
    if ($markerPos !== false) {
        $status = (int)trim(substr($rawBody, $markerPos + 15));
        $rawBody = substr($rawBody, 0, $markerPos);
    }

    return [
        'status' => $status,
        'error' => null,
        'data' => json_decode($rawBody, true),
    ];
}

function roi_extract_supabase_error(?array $data, string $fallback): string
{
    if (!is_array($data)) {
        return $fallback;
    }
    foreach (['msg', 'error_description', 'message', 'error'] as $key) {
        if (!empty($data[$key]) && is_string($data[$key])) {
            return $data[$key];
        }
    }
    return $fallback;
}

function roi_base_headers(string $anonKey, ?string $bearer = null): array
{
    $headers = [
        'apikey' => $anonKey,
        'Content-Type' => 'application/json',
    ];
    if ($bearer !== null && $bearer !== '') {
        $headers['Authorization'] = 'Bearer ' . $bearer;
    }
    return $headers;
}

if ($action === 'login') {
    $email = trim((string)($input['email'] ?? ''));
    $password = (string)($input['password'] ?? '');
    if ($email === '' || $password === '') {
        http_response_code(422);
        echo json_encode(['ok' => false, 'error' => 'Email and password are required.']);
        exit;
    }

    $res = roi_http_json(
        'POST',
        $supabaseUrl . '/auth/v1/token?grant_type=password',
        roi_base_headers($supabaseAnonKey),
        ['email' => $email, 'password' => $password]
    );

    if ($res['status'] >= 200 && $res['status'] < 300 && !empty($res['data']['access_token'])) {
        $_SESSION['roi_auth'] = [
            'access_token' => $res['data']['access_token'],
            'refresh_token' => $res['data']['refresh_token'] ?? '',
            'user' => [
                'id' => $res['data']['user']['id'] ?? '',
                'email' => $res['data']['user']['email'] ?? $email,
                'name' => $res['data']['user']['user_metadata']['name'] ?? '',
            ],
        ];
        echo json_encode(['ok' => true, 'user' => $_SESSION['roi_auth']['user']]);
        exit;
    }

    $status = $res['status'] >= 400 ? $res['status'] : 400;
    http_response_code($status);
    echo json_encode([
        'ok' => false,
        'error' => roi_extract_supabase_error(
            $res['data'],
            'Unable to sign in right now. Please check your connection and try again.'
        ),
    ]);
    exit;
}

if ($action === 'recover') {
    $email = trim((string)($input['email'] ?? ''));
    if ($email === '') {
        http_response_code(422);
        echo json_encode(['ok' => false, 'error' => 'Enter your email address first, then click Forgot password.']);
        exit;
    }

    $redirectTo = trim((string)($input['redirectTo'] ?? ''));
    $body = ['email' => $email];
    $url = $supabaseUrl . '/auth/v1/recover';
    if ($redirectTo !== '') {
        $url .= '?redirect_to=' . rawurlencode($redirectTo);
    }

    $res = roi_http_json('POST', $url, roi_base_headers($supabaseAnonKey), $body);
    if ($res['status'] >= 200 && $res['status'] < 300) {
        echo json_encode([
            'ok' => true,
            'message' => 'Password reset email sent. Open the recovery link in your inbox to set a new password.',
        ]);
        exit;
    }

    http_response_code($res['status'] >= 400 ? $res['status'] : 400);
    echo json_encode([
        'ok' => false,
        'error' => roi_extract_supabase_error(
            $res['data'],
            'Unable to send a password reset email right now. Please try again.'
        ),
    ]);
    exit;
}

if ($action === 'signup') {
    $name = trim((string)($input['name'] ?? ''));
    $company = trim((string)($input['company_name'] ?? ''));
    $country = trim((string)($input['country'] ?? ''));
    $email = trim((string)($input['email'] ?? ''));
    $phone = trim((string)($input['phone'] ?? ''));
    $engineerRef = trim((string)($input['engineer_reference'] ?? ''));
    $password = (string)($input['password'] ?? '');
    $confirmPassword = (string)($input['confirmPassword'] ?? '');

    if ($name === '' || $country === '' || $email === '' || $phone === '') {
        http_response_code(422);
        echo json_encode(['ok' => false, 'error' => 'Please fill in all required registration fields.']);
        exit;
    }
    if ($password !== $confirmPassword) {
        http_response_code(422);
        echo json_encode(['ok' => false, 'error' => 'Password and confirm password must match.']);
        exit;
    }
    if (strlen($password) < 6) {
        http_response_code(422);
        echo json_encode(['ok' => false, 'error' => 'Password must be at least 6 characters long.']);
        exit;
    }

    $profilePayload = [
        'name' => $name,
        'company_name' => $company !== '' ? $company : null,
        'country' => $country,
        'phone' => $phone,
        'engineer_reference' => $engineerRef !== '' ? $engineerRef : null,
        'updated_at' => gmdate('c'),
    ];

    $res = roi_http_json(
        'POST',
        $supabaseUrl . '/auth/v1/signup',
        roi_base_headers($supabaseAnonKey),
        [
            'email' => $email,
            'password' => $password,
            'data' => $profilePayload,
        ]
    );

    if ($res['status'] < 200 || $res['status'] >= 300) {
        http_response_code($res['status'] >= 400 ? $res['status'] : 400);
        echo json_encode([
            'ok' => false,
            'error' => roi_extract_supabase_error(
                $res['data'],
                'Unable to create your account right now. Please check your connection and try again.'
            ),
        ]);
        exit;
    }

    $accessToken = (string)($res['data']['access_token'] ?? '');
    $userId = (string)($res['data']['user']['id'] ?? $res['data']['id'] ?? '');

    if ($accessToken !== '' && $userId !== '') {
        $profileHeaders = roi_base_headers($supabaseAnonKey, $accessToken);
        $profileHeaders['Prefer'] = 'resolution=merge-duplicates';
        roi_http_json(
            'POST',
            $supabaseUrl . '/rest/v1/profiles?on_conflict=id',
            $profileHeaders,
            array_merge(['id' => $userId], $profilePayload)
        );

        $_SESSION['roi_auth'] = [
            'access_token' => $accessToken,
            'refresh_token' => (string)($res['data']['refresh_token'] ?? ''),
            'user' => [
                'id' => $userId,
                'email' => $email,
                'name' => $name,
            ],
        ];
        echo json_encode([
            'ok' => true,
            'needsVerification' => false,
            'message' => 'Account created successfully. Redirecting you into the calculators...',
            'user' => $_SESSION['roi_auth']['user'],
        ]);
        exit;
    }

    echo json_encode([
        'ok' => true,
        'needsVerification' => true,
        'message' => 'Account created. Please verify your email, then sign in to continue.',
    ]);
    exit;
}

if ($action === 'exchange_hash') {
    $accessToken = trim((string)($input['access_token'] ?? ''));
    $type = trim((string)($input['type'] ?? ''));
    if ($accessToken === '') {
        http_response_code(422);
        echo json_encode(['ok' => false, 'error' => 'Invalid or expired recovery link. Please request a new one.']);
        exit;
    }

    $res = roi_http_json(
        'GET',
        $supabaseUrl . '/auth/v1/user',
        roi_base_headers($supabaseAnonKey, $accessToken)
    );

    if ($res['status'] < 200 || $res['status'] >= 300 || empty($res['data']['id'])) {
        http_response_code(401);
        echo json_encode(['ok' => false, 'error' => 'Invalid or expired recovery link. Please request a new one.']);
        exit;
    }

    if ($type === 'recovery') {
        $_SESSION['roi_recovery_token'] = $accessToken;
        echo json_encode(['ok' => true, 'mode' => 'recovery']);
        exit;
    }

    $_SESSION['roi_auth'] = [
        'access_token' => $accessToken,
        'refresh_token' => trim((string)($input['refresh_token'] ?? '')),
        'user' => [
            'id' => $res['data']['id'],
            'email' => $res['data']['email'] ?? '',
            'name' => $res['data']['user_metadata']['name'] ?? '',
        ],
    ];
    echo json_encode(['ok' => true, 'mode' => 'authenticated', 'user' => $_SESSION['roi_auth']['user']]);
    exit;
}

if ($action === 'update_password') {
    $password = (string)($input['password'] ?? '');
    $confirmPassword = (string)($input['confirmPassword'] ?? '');
    $token = (string)($_SESSION['roi_recovery_token'] ?? ($input['access_token'] ?? ''));

    if ($token === '') {
        http_response_code(401);
        echo json_encode(['ok' => false, 'error' => 'Invalid or expired recovery link. Please request a new one.']);
        exit;
    }
    if ($password !== $confirmPassword) {
        http_response_code(422);
        echo json_encode(['ok' => false, 'error' => 'Password and confirm password must match.']);
        exit;
    }
    if (strlen($password) < 6) {
        http_response_code(422);
        echo json_encode(['ok' => false, 'error' => 'Password must be at least 6 characters long.']);
        exit;
    }

    $res = roi_http_json(
        'PUT',
        $supabaseUrl . '/auth/v1/user',
        roi_base_headers($supabaseAnonKey, $token),
        ['password' => $password]
    );

    if ($res['status'] >= 200 && $res['status'] < 300) {
        unset($_SESSION['roi_recovery_token'], $_SESSION['roi_auth']);
        echo json_encode([
            'ok' => true,
            'message' => 'Password updated successfully. Redirecting you back to the calculators...',
        ]);
        exit;
    }

    http_response_code($res['status'] >= 400 ? $res['status'] : 400);
    echo json_encode([
        'ok' => false,
        'error' => roi_extract_supabase_error(
            $res['data'],
            'Unable to update the password right now. Please try again.'
        ),
    ]);
    exit;
}

http_response_code(400);
echo json_encode(['ok' => false, 'error' => 'Unsupported authentication action.']);
