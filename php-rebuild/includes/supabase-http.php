<?php
declare(strict_types=1);

/**
 * Performs a server-side HTTPS JSON request using curl extension, PHP stream SSL,
 * or Windows/POSIX system curl via stdin config (-K -) so credentials stay off argv.
 */
function roi_http_json(string $method, string $url, array $headers, ?array $payload = null, int $timeout = 20): array
{
    $bodyJson = $payload !== null ? json_encode($payload, JSON_UNESCAPED_SLASHES) : null;
    if ($payload !== null && $bodyJson === false) {
        return ['status' => 0, 'error' => 'Unable to encode JSON payload', 'data' => null];
    }

    $headerLines = [];
    foreach ($headers as $name => $value) {
        $headerLines[] = $name . ': ' . $value;
    }

    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_CUSTOMREQUEST => $method,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => $timeout,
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
                'timeout' => $timeout,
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
    $proc = @proc_open([$curlBin, '-sS', '--http1.1', '-w', "\n__HTTP_CODE__:%{http_code}", '-K', '-'], $descriptorSpec, $pipes);
    if (!is_resource($proc)) {
        return ['status' => 0, 'error' => 'Unable to start HTTP client', 'data' => null];
    }

    $escapeCurlCfg = static function (string $val): string {
        return '"' . str_replace(['\\', '"', "\n", "\r"], ['\\\\', '\\"', '\\n', '\\r'], $val) . '"';
    };

    $cfgLines = [
        'url = ' . $escapeCurlCfg($url),
        'request = ' . $escapeCurlCfg($method),
        'max-time = ' . $timeout,
    ];
    if ($isWindows) {
        $cfgLines[] = 'ssl-no-revoke';
    }
    $hasExpectHeader = false;
    foreach ($headerLines as $h) {
        if (stripos($h, 'expect:') === 0) {
            $hasExpectHeader = true;
        }
        $cfgLines[] = 'header = ' . $escapeCurlCfg($h);
    }
    if (!$hasExpectHeader && $bodyJson !== null) {
        // Avoid HTTP 100-continue stalls on large POST payloads (e.g., base64 PDFs).
        $cfgLines[] = 'header = "Expect:"';
    }

    $tmpBodyFile = null;
    if ($bodyJson !== null) {
        $tmpBodyFile = @tempnam(sys_get_temp_dir(), 'roibody_');
        if ($tmpBodyFile !== false && @file_put_contents($tmpBodyFile, $bodyJson) !== false) {
            $cfgLines[] = 'data-binary = ' . $escapeCurlCfg('@' . $tmpBodyFile);
        } else {
            if ($tmpBodyFile !== false) {
                @unlink($tmpBodyFile);
            }
            $tmpBodyFile = null;
            $cfgLines[] = 'data-binary = ' . $escapeCurlCfg($bodyJson);
        }
    }

    try {
        fwrite($pipes[0], implode("\n", $cfgLines) . "\n");
        fclose($pipes[0]);

        $stdout = stream_get_contents($pipes[1]);
        $stderr = stream_get_contents($pipes[2]);
        fclose($pipes[1]);
        fclose($pipes[2]);
        $exitCode = proc_close($proc);
    } finally {
        if ($tmpBodyFile !== null && is_file($tmpBodyFile)) {
            @unlink($tmpBodyFile);
        }
    }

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

    if ($status === 0) {
        return [
            'status' => 0,
            'error' => trim((string)$stderr) ?: 'Connection timed out or failed',
            'data' => null,
        ];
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

/**
 * Extracts `exp` claim from a Supabase JWT access token (best-effort; returns null if malformed).
 */
function roi_jwt_expires_at(string $jwt): ?int
{
    $parts = explode('.', $jwt);
    if (count($parts) !== 3 || $parts[1] === '') {
        return null;
    }
    $b64 = strtr($parts[1], '-_', '+/');
    $pad = strlen($b64) % 4;
    if ($pad > 0) {
        $b64 .= str_repeat('=', 4 - $pad);
    }
    $decoded = base64_decode($b64, true);
    if (!is_string($decoded) || $decoded === '') {
        return null;
    }
    $claims = json_decode($decoded, true);
    if (!is_array($claims) || !isset($claims['exp']) || !is_numeric($claims['exp'])) {
        return null;
    }
    return (int)$claims['exp'];
}

/**
 * Ensures $_SESSION['roi_auth']['access_token'] is fresh, refreshing via Supabase refresh_token when needed.
 * Returns ['ok' => bool, 'access_token' => string, 'status' => int, 'error' => ?string].
 */
function roi_ensure_fresh_access_token(string $supabaseUrl, string $supabaseAnonKey, array &$authSession, bool $forceRefresh = false): array
{
    $accessToken = trim((string)($authSession['access_token'] ?? ''));
    $refreshToken = trim((string)($authSession['refresh_token'] ?? ''));
    $exp = $accessToken !== '' ? roi_jwt_expires_at($accessToken) : null;
    $now = time();

    if (!$forceRefresh && $accessToken !== '' && ($exp === null || $exp > ($now + 60))) {
        return ['ok' => true, 'access_token' => $accessToken, 'status' => 200, 'error' => null];
    }

    if ($refreshToken === '') {
        if (!$forceRefresh && $accessToken !== '' && ($exp === null || $exp > $now)) {
            return ['ok' => true, 'access_token' => $accessToken, 'status' => 200, 'error' => null];
        }
        return [
            'ok' => false,
            'access_token' => '',
            'status' => 401,
            'error' => 'Your session expired. Please sign out and sign in again.',
        ];
    }

    $res = roi_http_json(
        'POST',
        rtrim($supabaseUrl, '/') . '/auth/v1/token?grant_type=refresh_token',
        roi_base_headers($supabaseAnonKey),
        ['refresh_token' => $refreshToken],
        15
    );

    if ($res['status'] >= 200 && $res['status'] < 300 && !empty($res['data']['access_token'])) {
        $newToken = (string)$res['data']['access_token'];
        $authSession['access_token'] = $newToken;
        if (!empty($res['data']['refresh_token'])) {
            $authSession['refresh_token'] = (string)$res['data']['refresh_token'];
        }
        $authSession['expires_at'] = roi_jwt_expires_at($newToken) ?? ($now + (int)($res['data']['expires_in'] ?? 3600));
        if (is_array($res['data']['user'] ?? null)) {
            $authSession['user'] = [
                'id' => $res['data']['user']['id'] ?? ($authSession['user']['id'] ?? ''),
                'email' => $res['data']['user']['email'] ?? ($authSession['user']['email'] ?? ''),
                'name' => $res['data']['user']['user_metadata']['name'] ?? ($authSession['user']['name'] ?? ''),
            ];
        }
        return ['ok' => true, 'access_token' => $newToken, 'status' => 200, 'error' => null];
    }

    return [
        'ok' => false,
        'access_token' => '',
        'status' => $res['status'] >= 400 && $res['status'] < 500 ? 401 : 502,
        'error' => $res['error'] ?: roi_extract_supabase_error(
            is_array($res['data']) ? $res['data'] : null,
            'Your session expired. Please sign out and sign in again.'
        ),
    ];
}
