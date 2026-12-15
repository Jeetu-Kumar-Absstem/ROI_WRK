<?php
/**
 * Plugin Name: ABSSTEM ROI Calculator (PHP Rebuild)
 * Description: Strictly isolated PHP ROI calculator shortcode & asset loader restricted to /calculators/ and /roiCalculator/.
 * Version: 1.0.0
 * Requires at least: 5.8
 * Requires PHP: 8.1
 * Author: ABSSTEM
 */

if (!defined('ABSPATH')) {
    exit;
}

require_once __DIR__ . '/../includes/page-scope.php';

define('ABSSTEM_ROI_PHP_ROOT_DIR', dirname(__DIR__));
define('ABSSTEM_ROI_PHP_VERSION', '1.0.0');

function absstem_roi_php_root_url(): string
{
    return trailingslashit(plugins_url('', __FILE__) . '/..');
}

function absstem_roi_php_is_recovery_request(): bool
{
    $requestUri = isset($_SERVER['REQUEST_URI']) ? wp_unslash((string)$_SERVER['REQUEST_URI']) : '';
    $path = wp_parse_url($requestUri, PHP_URL_PATH);
    if (!is_string($path) || $path === '') {
        return false;
    }

    $trimmed = strtolower(trim($path, '/'));
    foreach (absstem_roi_php_allowed_page_slugs() as $slug) {
        $lowerSlug = strtolower(trim($slug, '/'));
        if ($lowerSlug !== '' && $trimmed === $lowerSlug . '/reset-password') {
            return true;
        }
    }

    return false;
}

function absstem_roi_php_is_calculator_page(): bool
{
    if (function_exists('is_admin') && is_admin()) {
        return false;
    }

    if (absstem_roi_php_is_recovery_request()) {
        return true;
    }

    if (function_exists('is_page')) {
        foreach (absstem_roi_php_allowed_page_slugs() as $slug) {
            if (is_page($slug)) {
                return true;
            }
        }
        return false;
    }

    $requestUri = isset($_SERVER['REQUEST_URI']) ? (string)$_SERVER['REQUEST_URI'] : '';
    return absstem_roi_php_is_allowed_request_path($requestUri);
}

function absstem_roi_php_maybe_start_session(): void
{
    if (!absstem_roi_php_is_calculator_page()) {
        return;
    }

    if (session_status() === PHP_SESSION_NONE && !headers_sent()) {
        session_set_cookie_params([
            'httponly' => true,
            'samesite' => 'Lax',
            'path' => '/',
        ]);
        session_start();
    }
}
add_action('init', 'absstem_roi_php_maybe_start_session', 5);

function absstem_roi_php_enqueue_assets(): void
{
    if (!absstem_roi_php_is_calculator_page()) {
        return;
    }

    static $enqueued = false;
    if ($enqueued) {
        return;
    }
    $enqueued = true;

    $baseUrl = absstem_roi_php_root_url();
    $stylesheets = [
        'absstem-roi-php-app' => 'css/app.css',
        'absstem-roi-php-auth' => 'css/auth.css',
        'absstem-roi-php-calculators' => 'css/calculators.css',
        'absstem-roi-php-report' => 'css/report.css',
    ];

    foreach ($stylesheets as $handle => $relPath) {
        $filePath = ABSSTEM_ROI_PHP_ROOT_DIR . '/' . $relPath;
        $ver = is_readable($filePath) ? (string)filemtime($filePath) : ABSSTEM_ROI_PHP_VERSION;
        wp_enqueue_style($handle, esc_url_raw($baseUrl . $relPath), [], $ver);
    }

    $jsRel = 'js/app.js';
    $jsPath = ABSSTEM_ROI_PHP_ROOT_DIR . '/' . $jsRel;
    $jsVer = is_readable($jsPath) ? (string)filemtime($jsPath) : ABSSTEM_ROI_PHP_VERSION;
    wp_enqueue_script('absstem-roi-php-js', esc_url_raw($baseUrl . $jsRel), [], $jsVer, true);
}
add_action('wp_enqueue_scripts', 'absstem_roi_php_enqueue_assets', 20);

function absstem_roi_php_module_script_tag(string $tag, string $handle, string $src): string
{
    if ($handle !== 'absstem-roi-php-js') {
        return $tag;
    }

    return '<script type="module" src="' . esc_url($src) . '" id="absstem-roi-php-js-js"></script>' . "\n";
}
add_filter('script_loader_tag', 'absstem_roi_php_module_script_tag', 10, 3);

function absstem_roi_php_render_shortcode(): string
{
    if (!absstem_roi_php_is_calculator_page()) {
        return '';
    }

    static $rendered = false;
    if ($rendered) {
        return '';
    }
    $rendered = true;

    absstem_roi_php_enqueue_assets();

    $baseUrl = rtrim(absstem_roi_php_root_url(), '/');
    $GLOBALS['roiEmbedOptions'] = [
        'isStandalone' => false,
        'includeFooter' => false,
        'apiBase' => $baseUrl . '/api',
        'assetsBase' => $baseUrl . '/assets',
        'isAuthenticated' => !empty($_SESSION['roi_auth']['access_token']),
    ];

    ob_start();
    require ABSSTEM_ROI_PHP_ROOT_DIR . '/views/calculator-app.php';
    return (string)ob_get_clean();
}
add_shortcode('absstem_roi_calculator', 'absstem_roi_php_render_shortcode');
add_shortcode('absstem_roi_php_calculator', 'absstem_roi_php_render_shortcode');

function absstem_roi_php_register_rewrite_rules(): void
{
    foreach (absstem_roi_php_allowed_page_slugs() as $slug) {
        add_rewrite_rule(
            '^' . preg_quote($slug, '#') . '/reset-password/?$',
            'index.php?absstem_roi_php_recovery=1',
            'top'
        );
    }
}
add_action('init', 'absstem_roi_php_register_rewrite_rules');
