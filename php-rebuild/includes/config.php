<?php
declare(strict_types=1);

/**
 * Loads the local PHP rebuild .env when the host has not supplied variables.
 * The file is ignored by Git and values are never rendered into the page.
 */
function load_absstem_php_env(): void
{
    $envFile = dirname(__DIR__) . DIRECTORY_SEPARATOR . '.env';
    if (!is_readable($envFile)) {
        return;
    }

    foreach (file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) {
            continue;
        }

        [$name, $value] = explode('=', $line, 2);
        $name = trim($name);
        $value = trim($value);
        if ($name !== '' && getenv($name) === false) {
            putenv($name . '=' . $value);
        }
    }
}

function absstem_php_config(): array
{
    load_absstem_php_env();

    return [
        'environment' => getenv('ABSSTEM_APP_ENV') ?: 'local',
        'asset_base_url' => getenv('ABSSTEM_ASSET_BASE_URL') ?: '',
        'supabase_url' => getenv('ABSSTEM_SUPABASE_URL') ?: '',
        'supabase_anon_key' => getenv('ABSSTEM_SUPABASE_ANON_KEY') ?: '',
    ];
}
