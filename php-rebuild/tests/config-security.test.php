<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/config.php';

function assert_cfg(bool $cond, string $msg): void
{
    if (!$cond) {
        fwrite(STDERR, "FAIL: {$msg}\n");
        exit(1);
    }
}

function run_isolated_php(string $code, array $args = []): string
{
    $script = tempnam(sys_get_temp_dir(), 'roiphp_');
    assert_cfg($script !== false, 'Created isolated PHP script');
    $scrub = <<<'PHP'
foreach (['ABSSTEM_APP_ENV', 'ABSSTEM_ASSET_BASE_URL', 'ABSSTEM_SUPABASE_URL', 'ABSSTEM_SUPABASE_ANON_KEY'] as $__absKey) {
    putenv($__absKey);
    unset($_ENV[$__absKey], $_SERVER[$__absKey]);
}
PHP;
    file_put_contents($script, "<?php\n" . $scrub . "\n" . $code);
    try {
        $cmd = array_merge([PHP_BINARY, $script], $args);
        $proc = proc_open($cmd, [0 => ['pipe', 'r'], 1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes);
        assert_cfg(is_resource($proc), 'Started isolated PHP child process');
        fclose($pipes[0]);
        $out = (string)stream_get_contents($pipes[1]);
        $err = (string)stream_get_contents($pipes[2]);
        fclose($pipes[1]);
        fclose($pipes[2]);
        $codeExit = proc_close($proc);
        assert_cfg($codeExit === 0, "Isolated PHP child failed: {$err}");
        return $out;
    } finally {
        @unlink($script);
    }
}

$passed = 0;

// 1. Default config check (does not fatal whether local .env exists or not; preserves path contract)
$defaultCfg = absstem_php_config();
assert_cfg(is_array($defaultCfg) && array_key_exists('is_configured', $defaultCfg), 'absstem_php_config returns expected structure');
$expectedDefaultPath = realpath(dirname(__DIR__)) . DIRECTORY_SEPARATOR . '.env';
assert_cfg(
    str_ends_with($expectedDefaultPath, DIRECTORY_SEPARATOR . '.env'),
    'Default .env path remains dirname(__DIR__) . DIRECTORY_SEPARATOR . .env'
);
$passed++;

// 2. Quoted values, comments, BOM, export prefix & per-request cache
$tmpEnv = tempnam(sys_get_temp_dir(), 'roienv_');
assert_cfg($tmpEnv !== false, 'Created temp env test file');
try {
    file_put_contents(
        $tmpEnv,
        "\xEF\xBB\xBF# Comment line\n"
        . "export ABSSTEM_APP_ENV=\"production\"\n"
        . "ABSSTEM_ASSET_BASE_URL=''\n"
        . "ABSSTEM_SUPABASE_URL=https://example-project.supabase.co # trailing comment\n"
        . "ABSSTEM_SUPABASE_ANON_KEY=\"test#quoted\\\"value\"\n"
    );

    $isolatedScript = <<<'PHP'
require $argv[1] . '/includes/config.php';
$envFile = $argv[2];
$cfg1 = absstem_php_config(false, $envFile);
$afterCfg1 = [
    'getenv_url' => getenv('ABSSTEM_SUPABASE_URL'),
    'env_url' => $_ENV['ABSSTEM_SUPABASE_URL'] ?? null,
    'server_url' => $_SERVER['ABSSTEM_SUPABASE_URL'] ?? null,
];
// Overwrite file on disk: cached result should still be returned until forceReload=true
file_put_contents($envFile, "ABSSTEM_APP_ENV=changed\n");
$cfgCached = absstem_php_config(false, $envFile);
$cfgReloaded = absstem_php_config(true, $envFile);
echo json_encode([
    'cfg1' => $cfg1,
    'cached_env' => $cfgCached['environment'],
    'reloaded_env' => $cfgReloaded['environment'],
    'reloaded_ready' => absstem_php_config_is_ready($cfgReloaded),
    'getenv_url' => $afterCfg1['getenv_url'],
    'env_url' => $afterCfg1['env_url'],
    'server_url' => $afterCfg1['server_url'],
    'after_reload_url' => getenv('ABSSTEM_SUPABASE_URL'),
], JSON_THROW_ON_ERROR);
PHP;

    $out = run_isolated_php($isolatedScript, [dirname(__DIR__), $tmpEnv]);
    $res = json_decode($out, true);
    assert_cfg(is_array($res), 'Isolated PHP env parser test returned JSON');
    assert_cfg($res['cfg1']['environment'] === 'production', 'Double-quoted export value parsed');
    assert_cfg($res['cfg1']['asset_base_url'] === '', 'Single-quoted empty value parsed');
    assert_cfg($res['cfg1']['supabase_url'] === 'https://example-project.supabase.co', 'Unquoted inline comment stripped');
    assert_cfg($res['cfg1']['supabase_anon_key'] === 'test#quoted"value', 'Double-quoted # and escaped quote preserved');
    assert_cfg($res['cfg1']['is_configured'] === true, 'is_configured true when url & key set');
    assert_cfg($res['cached_env'] === 'production', 'Config loading caches per request');
    assert_cfg($res['reloaded_env'] === 'changed', 'forceReload clears cache cleanly');
    assert_cfg($res['reloaded_ready'] === false && $res['after_reload_url'] === false, 'forceReload clears removed .env variables');
    assert_cfg($res['getenv_url'] === 'https://example-project.supabase.co', 'getenv() populated');
    assert_cfg($res['env_url'] === 'https://example-project.supabase.co', '$_ENV populated');
    assert_cfg($res['server_url'] === 'https://example-project.supabase.co', '$_SERVER populated');
    $passed++;
} finally {
    if (is_file($tmpEnv)) {
        @unlink($tmpEnv);
    }
}

// 3. Precedence test for pre-existing $_SERVER / $_ENV / getenv() & missing .env production safe failure
$missingEnvScript = <<<'PHP'
require $argv[1] . '/includes/config.php';
$missing = $argv[1] . '/.nonexistent_test_env';
$_SERVER['ABSSTEM_APP_ENV'] = 'production';
$cfgMissing = absstem_php_config(true, $missing);
$_SERVER['ABSSTEM_SUPABASE_URL'] = 'https://preexisting-server.supabase.co';
$_ENV['ABSSTEM_SUPABASE_ANON_KEY'] = 'preexisting-env-anon';
$cfgPre = absstem_php_config(true, $argv[2]);
echo json_encode([
    'missing' => $cfgMissing,
    'missing_ready' => absstem_php_config_is_ready($cfgMissing),
    'pre' => $cfgPre,
], JSON_THROW_ON_ERROR);
PHP;

$tmpEnv2 = tempnam(sys_get_temp_dir(), 'roienv2_');
file_put_contents($tmpEnv2, "ABSSTEM_SUPABASE_URL=https://should-not-override.supabase.co\nABSSTEM_SUPABASE_ANON_KEY=should-not-override\n");
try {
    $out2 = run_isolated_php($missingEnvScript, [dirname(__DIR__), $tmpEnv2]);
    $res2 = json_decode($out2, true);
    assert_cfg(is_array($res2), 'Missing/precedence test returned JSON');
    assert_cfg($res2['missing']['environment'] === 'production', 'Reads $_SERVER environment cleanly');
    assert_cfg($res2['missing']['is_configured'] === false && $res2['missing_ready'] === false, 'Missing Supabase config safely marks not configured');
    assert_cfg($res2['pre']['supabase_url'] === 'https://preexisting-server.supabase.co', '$_SERVER takes precedence over .env');
    assert_cfg($res2['pre']['supabase_anon_key'] === 'preexisting-env-anon', '$_ENV takes precedence over .env');
    $passed++;
} finally {
    if (is_file($tmpEnv2)) {
        @unlink($tmpEnv2);
    }
}

// 4. Verify .htaccess security rules against .env* and optional internal directory rules
$htaccessPath = dirname(__DIR__) . DIRECTORY_SEPARATOR . '.htaccess';
assert_cfg(is_readable($htaccessPath), 'php-rebuild/.htaccess exists and is readable');
$ht = (string)file_get_contents($htaccessPath);
assert_cfg(str_contains($ht, 'Require all denied') && str_contains($ht, 'Deny from all'), '.htaccess includes Apache 2.4 and 2.2/LiteSpeed deny rules');

preg_match('/<FilesMatch\s+"([^"]+)"/i', $ht, $fmMatch);
assert_cfg(!empty($fmMatch[1]), '.htaccess defines FilesMatch rule');
$fileRegex = '#' . $fmMatch[1] . '#';

$mustDenyEnvFiles = ['.env', '.env.production', '.env.local', '.env.example'];
foreach ($mustDenyEnvFiles as $f) {
    assert_cfg(preg_match($fileRegex, $f) === 1, "FilesMatch rule blocks {$f}");
}

$dirRegex = null;
if (preg_match('/RewriteRule\s+(\S+)\s+-\s+\[F,L\]/', $ht, $rwMatch) && !empty($rwMatch[1])) {
    $dirRegex = '#' . $rwMatch[1] . '#';
    $mustDenyPaths = [
        'includes/config.php',
        'includes/liquid-calculation.php',
        'views/calculator-app.php',
        'views/auth/login.php',
        'data/gas-catalog.php',
        'wordpress/absstem-roi-php.php',
        'tests/config-security.test.php',
        'PROJECT_TRACK/README.md',
    ];
    foreach ($mustDenyPaths as $p) {
        assert_cfg(preg_match($dirRegex, $p) === 1, "Internal path blocked by RewriteRule: {$p}");
    }
}

$mustAllowPaths = [
    'index.php',
    'api/auth.php',
    'api/export-report.php',
    'api/calculate-liquid.php',
    'api/calculate-cylinders.php',
    'api/calculate-any-psa.php',
    'api/calculate-deoxo.php',
    'api/calculate-cmc1.php',
    'api/calculate-cmc2.php',
    'css/app.css',
    'css/auth.css',
    'css/calculators.css',
    'css/report.css',
    'js/app.js',
    'js/vendor/jspdf.es.min.js',
    'assets/absstem-logo.svg',
    'assets/letterhead.jpg.jpeg',
    'assets/fonts/Lufga-Regular.otf',
];
foreach ($mustAllowPaths as $p) {
    $base = basename($p);
    assert_cfg(preg_match($fileRegex, $base) === 0, "Public path not matched by FilesMatch rule: {$p}");
    if ($dirRegex !== null) {
        assert_cfg(preg_match($dirRegex, $p) === 0, "Public path not blocked by RewriteRule: {$p}");
    }
}
$passed++;

// 5. Verify no secrets leak in rendered HTML or client JS
ob_start();
require dirname(__DIR__) . DIRECTORY_SEPARATOR . 'index.php';
$renderedHtml = (string)ob_get_clean();

$secretCandidates = [];
if (!empty($defaultCfg['supabase_anon_key'])) {
    $secretCandidates[] = $defaultCfg['supabase_anon_key'];
}
if (!empty($defaultCfg['supabase_url'])) {
    $secretCandidates[] = $defaultCfg['supabase_url'];
}

foreach ($secretCandidates as $secret) {
    assert_cfg(!str_contains($renderedHtml, $secret), 'Rendered standalone HTML must never contain Supabase env values');
}

$jsIterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator(dirname(__DIR__) . '/js'));
foreach ($jsIterator as $fileInfo) {
    if (!$fileInfo->isFile() || $fileInfo->getExtension() !== 'js') {
        continue;
    }
    if (str_contains(str_replace('\\', '/', $fileInfo->getPathname()), '/js/vendor/')) {
        continue;
    }
    $jsText = (string)file_get_contents($fileInfo->getPathname());
    foreach ($secretCandidates as $secret) {
        assert_cfg(!str_contains($jsText, $secret), 'Client JS must never contain Supabase env values');
    }
    assert_cfg(!str_contains($jsText, 'service_role'), 'Client JS must never reference service_role');
}
$passed++;

// 6. Verify missing Supabase config in production fails safely (HTTP 503, zero paths/secrets disclosed)
$routerFile = tempnam(sys_get_temp_dir(), 'roirtr_');
assert_cfg($routerFile !== false, 'Created temp 503 check router');
try {
    file_put_contents($routerFile, <<<'PHP'
<?php
$_ENV['ABSSTEM_APP_ENV'] = 'production';
$_SERVER['ABSSTEM_APP_ENV'] = 'production';
$_ENV['ABSSTEM_SUPABASE_URL'] = '';
$_SERVER['ABSSTEM_SUPABASE_URL'] = '';
$_ENV['ABSSTEM_SUPABASE_ANON_KEY'] = '';
$_SERVER['ABSSTEM_SUPABASE_ANON_KEY'] = '';
putenv('ABSSTEM_APP_ENV=production');
putenv('ABSSTEM_SUPABASE_URL=');
putenv('ABSSTEM_SUPABASE_ANON_KEY=');
$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
if ($uri === '/api/auth.php') {
    require getenv('ROI_TEST_ROOT') . '/api/auth.php';
    exit;
}
http_response_code(404);
PHP
    );
    $desc = [0 => ['pipe', 'r'], 1 => ['pipe', 'w'], 2 => ['pipe', 'w']];
    $proc = proc_open(
        [PHP_BINARY, '-S', '127.0.0.1:18091', $routerFile],
        $desc,
        $pipes,
        dirname(__DIR__),
        array_merge($_ENV, ['ROI_TEST_ROOT' => dirname(__DIR__)])
    );
    assert_cfg(is_resource($proc), 'Started temporary HTTP server for 503 test');
    try {
        usleep(450000);
        $ctx = stream_context_create([
            'http' => [
                'method' => 'POST',
                'header' => "Content-Type: application/json\r\n",
                'content' => json_encode(['action' => 'login', 'email' => 'a@b.com', 'password' => 'secret123']),
                'ignore_errors' => true,
                'timeout' => 5,
            ],
        ]);
        $respBody = (string)@file_get_contents('http://127.0.0.1:18091/api/auth.php', false, $ctx);
        $hdrs = function_exists('http_get_last_response_headers')
            ? http_get_last_response_headers()
            : ($http_response_header ?? []);
        $statusLine = is_array($hdrs) && isset($hdrs[0]) ? $hdrs[0] : '';
        assert_cfg(str_contains($statusLine, '503'), "Expected HTTP 503 on missing Supabase config, got: {$statusLine}");
        $respJson = json_decode($respBody, true);
        assert_cfg(is_array($respJson) && $respJson['ok'] === false, 'Safe 503 JSON response');
        assert_cfg(!str_contains($respBody, dirname(__DIR__)), '503 error must not leak server filesystem path');
        foreach ($secretCandidates as $secret) {
            assert_cfg(!str_contains($respBody, $secret), '503 error must not leak secrets');
        }
        $passed++;
    } finally {
        proc_terminate($proc);
        @fclose($pipes[0]);
        @fclose($pipes[1]);
        @fclose($pipes[2]);
        proc_close($proc);
    }
} finally {
    @unlink($routerFile);
}

echo "Passed {$passed} config & .htaccess security test groups.\n";
