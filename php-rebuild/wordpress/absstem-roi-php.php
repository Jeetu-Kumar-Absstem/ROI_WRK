<?php
declare(strict_types=1);

/**
 * ABSSTEM ROI Calculator (PHP Rebuild) — WordPress MU-Plugin Loader Bridge
 *
 * Designed to be included via require_once from a lightweight loader in wp-content/mu-plugins/
 * while keeping all application files cleanly inside wp-content/absstem-roi-php/.
 * Independent of Astra / Astra Child themes and unrelated plugins.
 * Restricts asset enqueueing and shortcode [absstem_roi_php_calculator] to /roiCalculator/.
 */

if (!defined('ABSPATH')) {
    exit;
}

if (defined('ABSSTEM_ROI_PHP_LOADED')) {
    return;
}
define('ABSSTEM_ROI_PHP_LOADED', true);

if (!defined('ABSSTEM_ROI_PHP_ROOT_DIR')) {
    define('ABSSTEM_ROI_PHP_ROOT_DIR', dirname(__DIR__));
}
if (!defined('ABSSTEM_ROI_PHP_VERSION')) {
    define('ABSSTEM_ROI_PHP_VERSION', '1.0.0');
}

require_once ABSSTEM_ROI_PHP_ROOT_DIR . '/includes/page-scope.php';

if (!function_exists('absstem_roi_php_root_url')) {
    function absstem_roi_php_root_url(): string
    {
        $folder = 'absstem-roi-php';
        if (defined('WP_CONTENT_DIR')) {
            $rootNorm = str_replace('\\', '/', ABSSTEM_ROI_PHP_ROOT_DIR);
            $wpContentNorm = rtrim(str_replace('\\', '/', (string)WP_CONTENT_DIR), '/');
            if ($wpContentNorm !== '' && str_starts_with($rootNorm, $wpContentNorm . '/')) {
                $folder = trim(substr($rootNorm, strlen($wpContentNorm)), '/');
            }
        }

        if (function_exists('content_url')) {
            $url = content_url($folder . '/');
            $path = function_exists('wp_parse_url') ? wp_parse_url($url, PHP_URL_PATH) : parse_url($url, PHP_URL_PATH);
            if (is_string($path) && $path !== '') {
                return '/' . trim($path, '/') . '/';
            }
        }

        return '/wp-content/' . trim($folder, '/') . '/';
    }
}

if (!function_exists('absstem_roi_php_is_recovery_request')) {
    function absstem_roi_php_is_recovery_request(): bool
    {
        $rawUri = isset($_SERVER['REQUEST_URI']) ? (string)$_SERVER['REQUEST_URI'] : '';
        $requestUri = function_exists('wp_unslash') ? (string)wp_unslash($rawUri) : $rawUri;
        $path = function_exists('wp_parse_url') ? wp_parse_url($requestUri, PHP_URL_PATH) : parse_url($requestUri, PHP_URL_PATH);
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
}

if (!function_exists('absstem_roi_php_is_calculator_page')) {
    function absstem_roi_php_is_calculator_page(): bool
    {
        if (function_exists('is_admin') && is_admin()) {
            return false;
        }

        if (absstem_roi_php_is_recovery_request()) {
            return true;
        }

        $queryReady = !function_exists('did_action') || did_action('parse_query') > 0 || did_action('wp') > 0;
        if ($queryReady && function_exists('is_page')) {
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
}

if (!function_exists('absstem_roi_php_maybe_start_session')) {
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
}
if (function_exists('add_action')) {
    add_action('template_redirect', 'absstem_roi_php_maybe_start_session', 1);
}

if (!function_exists('absstem_roi_php_enqueue_assets')) {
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
}
if (function_exists('add_action')) {
    add_action('wp_enqueue_scripts', 'absstem_roi_php_enqueue_assets', 20);
}

if (!function_exists('absstem_roi_php_module_script_tag')) {
    function absstem_roi_php_module_script_tag($tag, $handle, $src): string
    {
        if ((string)$handle !== 'absstem-roi-php-js') {
            return (string)$tag;
        }

        return '<script type="module" src="' . esc_url((string)$src) . '" id="absstem-roi-php-js-js"></script>' . "\n";
    }
}
if (function_exists('add_filter')) {
    add_filter('script_loader_tag', 'absstem_roi_php_module_script_tag', 10, 3);
}

if (!function_exists('absstem_roi_php_render_shortcode')) {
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
        $roiEmbedOptions = $GLOBALS['roiEmbedOptions'] = [
            'isStandalone' => false,
            'apiBase' => $baseUrl . '/api',
            'assetsBase' => $baseUrl . '/assets',
            'isAuthenticated' => !empty($_SESSION['roi_auth']['access_token']),
        ];

        ob_start();
        require ABSSTEM_ROI_PHP_ROOT_DIR . '/views/calculator-app.php';
        return (string)ob_get_clean();
    }
}
if (function_exists('add_shortcode')) {
    add_shortcode('absstem_roi_php_calculator', 'absstem_roi_php_render_shortcode');
}

if (!function_exists('absstem_roi_php_register_rewrite_rules')) {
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
}
if (function_exists('add_action')) {
    add_action('init', 'absstem_roi_php_register_rewrite_rules');
}

if (!function_exists('absstem_roi_php_query_vars')) {
    function absstem_roi_php_query_vars(array $vars): array
    {
        $vars[] = 'absstem_roi_php_recovery';
        return $vars;
    }
}
if (function_exists('add_filter')) {
    add_filter('query_vars', 'absstem_roi_php_query_vars');
}

if (!function_exists('absstem_roi_php_resolve_recovery_request')) {
    function absstem_roi_php_resolve_recovery_request(array $queryVars): array
    {
        if (empty($queryVars['absstem_roi_php_recovery'])) {
            return $queryVars;
        }

        unset($queryVars['absstem_roi_php_recovery']);
        $page = function_exists('get_page_by_path') ? (get_page_by_path('roiCalculator', OBJECT, 'page') ?: get_page_by_path('roicalculator', OBJECT, 'page')) : null;
        if ($page && isset($page->ID)) {
            $queryVars['page_id'] = (int)$page->ID;
        } else {
            $queryVars['pagename'] = 'roiCalculator';
        }
        return $queryVars;
    }
}
if (function_exists('add_filter')) {
    add_filter('request', 'absstem_roi_php_resolve_recovery_request');
}

if (!function_exists('absstem_roi_php_preserve_recovery_url')) {
    function absstem_roi_php_preserve_recovery_url($redirectUrl)
    {
        return absstem_roi_php_is_recovery_request() ? false : $redirectUrl;
    }
}
if (function_exists('add_filter')) {
    add_filter('redirect_canonical', 'absstem_roi_php_preserve_recovery_url');
}
