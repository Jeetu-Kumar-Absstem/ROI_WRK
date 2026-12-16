<?php
declare(strict_types=1);

@ini_set('display_errors', '0');
if (function_exists('set_time_limit')) {
    @set_time_limit(60);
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
    if (is_array($auth) && !empty($auth['access_token'])) {
        $configStatus = absstem_php_config();
        $supUrlStatus = rtrim((string)($configStatus['supabase_url'] ?? ''), '/');
        $supKeyStatus = (string)($configStatus['supabase_anon_key'] ?? '');
        if ($supUrlStatus !== '' && $supKeyStatus !== '') {
            $fresh = roi_ensure_fresh_access_token($supUrlStatus, $supKeyStatus, $_SESSION['roi_auth']);
            if ($fresh['ok']) {
                $auth = $_SESSION['roi_auth'];
            } elseif ($fresh['status'] === 401) {
                unset($_SESSION['roi_auth']);
                $auth = null;
            }
        }
    }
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
            'expires_at' => roi_jwt_expires_at((string)$res['data']['access_token']) ?? (time() + (int)($res['data']['expires_in'] ?? 3600)),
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

    $signupUrl = $supabaseUrl . '/auth/v1/signup';
    $signupRedirectTo = trim((string)($input['redirectTo'] ?? ''));
    if ($signupRedirectTo !== '') {
        $signupUrl .= '?redirect_to=' . rawurlencode($signupRedirectTo);
    }

    $res = roi_http_json(
        'POST',
        $signupUrl,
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
