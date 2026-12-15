<?php
declare(strict_types=1);

/**
 * Loads the application-root .env file (`dirname(__DIR__) . '/.env'`) cleanly.
 * Values are cached per request, support quoted strings and comments, and
 * respect pre-existing server variables across getenv(), $_ENV, and $_SERVER.
 */
if (!function_exists('absstem_php_parse_env_value')) {
    function absstem_php_parse_env_value(string $raw): string
    {
        $raw = trim($raw);
        if ($raw === '') {
            return '';
        }

        $len = strlen($raw);
        $first = $raw[0];
        if (($first === '"' || $first === "'") && $len >= 2 && $raw[$len - 1] === $first) {
            $inner = substr($raw, 1, -1);
            if ($first === '"') {
                return str_replace(['\\n', '\\r', '\\"', '\\\\'], ["\n", "\r", '"', '\\'], $inner);
            }
            return $inner;
        }

        // Strip trailing inline comment preceded by whitespace for unquoted values.
        $commentPos = strpos($raw, ' #');
        if ($commentPos === false) {
            $commentPos = strpos($raw, "\t#");
        }
        if ($commentPos !== false) {
            $raw = rtrim(substr($raw, 0, $commentPos));
        }

        return $raw;
    }
}

if (!function_exists('absstem_php_read_env')) {
    function absstem_php_read_env(string $name, array $fileValues = []): string
    {
        $envVal = getenv($name);
        if ($envVal !== false) {
            return (string)$envVal;
        }
        if (isset($_ENV[$name]) && (is_string($_ENV[$name]) || is_numeric($_ENV[$name]))) {
            return (string)$_ENV[$name];
        }
        if (isset($_SERVER[$name]) && (is_string($_SERVER[$name]) || is_numeric($_SERVER[$name]))) {
            return (string)$_SERVER[$name];
        }
        if (array_key_exists($name, $fileValues)) {
            return (string)$fileValues[$name];
        }
        return '';
    }
}

if (!function_exists('load_absstem_php_env')) {
    function load_absstem_php_env(bool $forceReload = false, ?string $envFileOverride = null): array
    {
        static $cache = [];
        static $populatedByLoader = [];

        $envFile = $envFileOverride !== null && $envFileOverride !== ''
            ? $envFileOverride
            : dirname(__DIR__) . DIRECTORY_SEPARATOR . '.env';

        if (!$forceReload && array_key_exists($envFile, $cache)) {
            return $cache[$envFile];
        }

        if ($forceReload) {
            // Clear only unchanged variables previously populated by this loader.
            foreach ($populatedByLoader as $prevName => $prevVal) {
                $envCur = getenv($prevName);
                $sameEnv = ($envCur === false || $envCur === $prevVal);
                $sameArrEnv = (!isset($_ENV[$prevName]) || $_ENV[$prevName] === $prevVal);
                $sameServer = (!isset($_SERVER[$prevName]) || $_SERVER[$prevName] === $prevVal);
                if ($sameEnv && $sameArrEnv && $sameServer) {
                    unset($_ENV[$prevName], $_SERVER[$prevName], $populatedByLoader[$prevName]);
                    if (function_exists('putenv')) {
                        @putenv($prevName);
                    }
                }
            }
        }

        $parsed = [];
        if (@is_readable($envFile)) {
            $lines = @file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
            if (is_array($lines)) {
                foreach ($lines as $index => $line) {
                    if ($index === 0 && str_starts_with($line, "\xEF\xBB\xBF")) {
                        $line = substr($line, 3);
                    }
                    $line = trim($line);
                    if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) {
                        continue;
                    }

                    [$name, $rawValue] = explode('=', $line, 2);
                    $name = trim($name);
                    if (str_starts_with($name, 'export ')) {
                        $name = trim(substr($name, 7));
                    }
                    if ($name === '' || !preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/', $name)) {
                        continue;
                    }

                    $value = absstem_php_parse_env_value($rawValue);
                    $parsed[$name] = $value;

                    $hasProcessVar = getenv($name) !== false || isset($_ENV[$name]) || isset($_SERVER[$name]);
                    if (!$hasProcessVar) {
                        $_ENV[$name] = $value;
                        $_SERVER[$name] = $value;
                        if (function_exists('putenv')) {
                            @putenv($name . '=' . $value);
                        }
                        $populatedByLoader[$name] = $value;
                    }
                }
            }
        }

        $cache[$envFile] = $parsed;
        return $parsed;
    }
}

if (!function_exists('absstem_php_config')) {
    function absstem_php_config(bool $forceReload = false, ?string $envFileOverride = null): array
    {
        static $configCache = [];

        $cacheKey = $envFileOverride ?? '__default__';
        if (!$forceReload && array_key_exists($cacheKey, $configCache)) {
            return $configCache[$cacheKey];
        }

        $fileValues = load_absstem_php_env($forceReload, $envFileOverride);
        $environment = absstem_php_read_env('ABSSTEM_APP_ENV', $fileValues);
        $assetBaseUrl = absstem_php_read_env('ABSSTEM_ASSET_BASE_URL', $fileValues);
        $supabaseUrl = absstem_php_read_env('ABSSTEM_SUPABASE_URL', $fileValues);
        $supabaseAnonKey = absstem_php_read_env('ABSSTEM_SUPABASE_ANON_KEY', $fileValues);

        $config = [
            'environment' => $environment !== '' ? $environment : 'local',
            'asset_base_url' => $assetBaseUrl,
            'supabase_url' => $supabaseUrl,
            'supabase_anon_key' => $supabaseAnonKey,
            'is_configured' => ($supabaseUrl !== '' && $supabaseAnonKey !== ''),
        ];

        $configCache[$cacheKey] = $config;
        return $config;
    }
}

if (!function_exists('absstem_php_config_is_ready')) {
    function absstem_php_config_is_ready(?array $config = null): bool
    {
        $cfg = $config ?? absstem_php_config();
        return !empty($cfg['supabase_url']) && !empty($cfg['supabase_anon_key']);
    }
}
