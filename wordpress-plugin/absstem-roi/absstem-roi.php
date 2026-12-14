<?php
/**
 * Plugin Name: ABSSTEM ROI Calculator
 * Description: Embeds the ABSSTEM React ROI calculator into a WordPress page through a shortcode.
 * Version: 0.1.0
 * Requires at least: 5.8
 * Requires PHP: 7.4
 * Author: ABSSTEM
 */

if (!defined('ABSPATH')) {
    exit;
}

define('ABSSTEM_ROI_PLUGIN_VERSION', '0.1.0');

/**
 * Return the configured primary calculator page slug.
 *
 * The default matches the demo `/roiCalculator/` route. A site-specific
 * integration can override it with the `absstem_roi_page_slug` filter when
 * the calculator is migrated to another page later.
 */
function absstem_roi_page_slug() {
    $slug = apply_filters('absstem_roi_page_slug', 'roiCalculator');
    $slug = is_string($slug) ? trim($slug) : '';

    if ($slug !== '' && preg_match('/^[A-Za-z0-9_-]+$/', $slug)) {
        return $slug;
    }

    return sanitize_title($slug) ?: 'roiCalculator';
}

/**
 * Return an optional additional calculator page slug.
 *
 * Set the filter to an empty value to disable the additional page. This keeps
 * the active page list limited to the configured primary slug by default.
 */
function absstem_roi_additional_page_slug() {
    $slug = apply_filters('absstem_roi_additional_page_slug', '');
    $slug = is_string($slug) ? trim($slug) : '';

    if ($slug !== '' && preg_match('/^[A-Za-z0-9_-]+$/', $slug)) {
        return $slug;
    }

    return sanitize_title($slug);
}

function absstem_roi_page_slugs() {
    $primary_slug = absstem_roi_page_slug();
    $additional_slug = absstem_roi_additional_page_slug();

    return array_values(array_filter(array_unique(array(
        $primary_slug,
        sanitize_title($primary_slug),
        $additional_slug,
        sanitize_title($additional_slug),
    ))));
}

/**
 * Return an optional configured page ID, falling back to the page slug.
 */
function absstem_roi_page_id() {
    $page_id = (int) apply_filters('absstem_roi_page_id', 0);

    if ($page_id > 0) {
        return $page_id;
    }

    $page = get_page_by_path(absstem_roi_page_slug(), OBJECT, 'page');
    return $page instanceof WP_Post ? (int) $page->ID : 0;
}

function absstem_roi_page_id_for_slug($slug) {
    $page = get_page_by_path($slug, OBJECT, 'page');
    return $page instanceof WP_Post ? (int) $page->ID : 0;
}

function absstem_roi_assets_directory() {
    return trailingslashit(plugin_dir_path(__FILE__)) . 'assets/';
}

function absstem_roi_assets_url() {
    return trailingslashit(plugins_url('assets/', __FILE__));
}

function absstem_roi_debug_log($message) {
    if (defined('WP_DEBUG') && WP_DEBUG) {
        error_log('[ABSSTEM ROI] ' . $message);
    }
}

/**
 * Resolve a manifest-relative file while preventing traversal outside assets/.
 */
function absstem_roi_asset_file($relative_path) {
    if (!is_string($relative_path) || $relative_path === '') {
        return false;
    }

    if (strpos($relative_path, '\\') !== false || preg_match('#(^|/)\.\.?(/|$)#', $relative_path)) {
        return false;
    }

    $assets_root = realpath(absstem_roi_assets_directory());
    $candidate = realpath(absstem_roi_assets_directory() . ltrim($relative_path, '/'));

    if ($assets_root === false || $candidate === false) {
        return false;
    }

    $assets_root = trailingslashit($assets_root);
    return strpos($candidate, $assets_root) === 0 ? $candidate : false;
}

function absstem_roi_asset_url($relative_path) {
    return absstem_roi_assets_url() . ltrim($relative_path, '/');
}

function absstem_roi_manifest() {
    static $manifest = null;

    if ($manifest !== null) {
        return $manifest;
    }

    $manifest_path = absstem_roi_assets_directory() . 'manifest.json';

    if (!is_readable($manifest_path)) {
        absstem_roi_debug_log('Manifest is missing or unreadable.');
        $manifest = array();
        return $manifest;
    }

    $json = file_get_contents($manifest_path);
    $decoded = is_string($json) ? json_decode($json, true) : null;

    if (!is_array($decoded) || json_last_error() !== JSON_ERROR_NONE) {
        absstem_roi_debug_log('Manifest JSON is invalid.');
        $manifest = array();
        return $manifest;
    }

    $manifest = $decoded;
    return $manifest;
}

function absstem_roi_entry_manifest() {
    foreach (absstem_roi_manifest() as $entry) {
        if (is_array($entry) && !empty($entry['isEntry'])) {
            return $entry;
        }
    }

    return array();
}

function absstem_roi_validate_manifest_dependencies($entry, $manifest, &$visited = array()) {
    $dependencies = array();

    foreach (array('dynamicImports', 'imports') as $field) {
        if (!empty($entry[$field]) && is_array($entry[$field])) {
            $dependencies = array_merge($dependencies, $entry[$field]);
        }
    }

    foreach ($dependencies as $dependency_key) {
        if (!is_string($dependency_key) || isset($visited[$dependency_key])) {
            continue;
        }

        $visited[$dependency_key] = true;
        $dependency = isset($manifest[$dependency_key]) && is_array($manifest[$dependency_key])
            ? $manifest[$dependency_key]
            : array();
        $dependency_file = isset($dependency['file']) && is_string($dependency['file'])
            ? $dependency['file']
            : '';

        if ($dependency_file === '' || absstem_roi_asset_file($dependency_file) === false) {
            return false;
        }

        if (!absstem_roi_validate_manifest_dependencies($dependency, $manifest, $visited)) {
            return false;
        }
    }

    return true;
}

/**
 * Return every JavaScript file reachable from the manifest entry so cache
 * versions change when an imported chunk changes as well.
 */
function absstem_roi_manifest_dependency_files($entry, $manifest, &$visited = array()) {
    $files = array();
    $dependencies = array();

    foreach (array('dynamicImports', 'imports') as $field) {
        if (!empty($entry[$field]) && is_array($entry[$field])) {
            $dependencies = array_merge($dependencies, $entry[$field]);
        }
    }

    foreach ($dependencies as $dependency_key) {
        if (!is_string($dependency_key) || isset($visited[$dependency_key])) {
            continue;
        }

        $visited[$dependency_key] = true;
        $dependency = isset($manifest[$dependency_key]) && is_array($manifest[$dependency_key])
            ? $manifest[$dependency_key]
            : array();
        $dependency_file = isset($dependency['file']) && is_string($dependency['file'])
            ? $dependency['file']
            : '';

        if ($dependency_file === '' || absstem_roi_asset_file($dependency_file) === false) {
            return false;
        }

        $files[] = $dependency_file;
        $nested_files = absstem_roi_manifest_dependency_files($dependency, $manifest, $visited);

        if ($nested_files === false) {
            return false;
        }

        $files = array_merge($files, $nested_files);
    }

    return array_values(array_unique($files));
}

function absstem_roi_validate_public_assets() {
    $required_assets = array(
        'absstem_shield_letterhead.jpg',
        'absstem_shield_letterhead.jpg.png',
        'letterhead.jpg.jpeg',
        'fonts/Lufga-Regular.otf',
        'fonts/Lufga-SemiBold.otf',
    );

    foreach ($required_assets as $asset) {
        if (absstem_roi_asset_file($asset) === false) {
            absstem_roi_debug_log('A required public asset is missing: ' . $asset);
            return false;
        }
    }

    return true;
}

function absstem_roi_enqueue_assets() {
    static $enqueued = false;

    if ($enqueued) {
        return true;
    }

    $manifest = absstem_roi_manifest();
    $entry = absstem_roi_entry_manifest();
    $javascript = isset($entry['file']) && is_string($entry['file']) ? $entry['file'] : '';
    $stylesheets = isset($entry['css']) && is_array($entry['css']) ? $entry['css'] : array();

    if ($javascript === '' || absstem_roi_asset_file($javascript) === false) {
        absstem_roi_debug_log('Entry JavaScript is missing from the plugin assets.');
        return false;
    }

    if (!absstem_roi_validate_manifest_dependencies($entry, $manifest) || !absstem_roi_validate_public_assets()) {
        return false;
    }

    $asset_files = array($javascript, 'manifest.json');
    $dependency_files = absstem_roi_manifest_dependency_files($entry, $manifest);

    if ($dependency_files === false) {
        return false;
    }

    $asset_files = array_merge($asset_files, $dependency_files);

    foreach ($stylesheets as $stylesheet) {
        if (!is_string($stylesheet) || absstem_roi_asset_file($stylesheet) === false) {
            absstem_roi_debug_log('A manifest stylesheet is missing from the plugin assets.');
            return false;
        }

        $asset_files[] = $stylesheet;
    }

    $version = 0;

    foreach ($asset_files as $asset_file) {
        $mtime = filemtime(absstem_roi_asset_file($asset_file));
        if ($mtime !== false) {
            $version = max($version, (int) $mtime);
        }
    }

    if ($version === 0) {
        $version = ABSSTEM_ROI_PLUGIN_VERSION;
    }

    foreach ($stylesheets as $index => $stylesheet) {
        wp_enqueue_style(
            'absstem-roi-' . $index,
            esc_url_raw(absstem_roi_asset_url($stylesheet)),
            array(),
            $version
        );
    }

    wp_enqueue_script(
        'absstem-roi-calculator',
        esc_url_raw(absstem_roi_asset_url($javascript)),
        array(),
        $version,
        true
    );

    $enqueued = true;
    return true;
}

function absstem_roi_shortcode() {
    static $rendered = false;

    if ($rendered) {
        return '';
    }

    $rendered = true;

    return '<div data-absstem-roi-calculator></div>';
}
add_shortcode('absstem_roi_calculator', 'absstem_roi_shortcode');

/**
 * Enqueue before wp_head, while keeping the load restricted to the
 * configured calculator page. The shortcode remains responsible only for
 * rendering the React mount element.
 */
function absstem_roi_is_calculator_page() {
    if (absstem_roi_is_recovery_request()) {
        return true;
    }

    $page_id = absstem_roi_page_id();

    if ($page_id > 0) {
        if (is_page($page_id)) {
            return true;
        }

        foreach (absstem_roi_page_slugs() as $page_slug) {
            $additional_page_id = absstem_roi_page_id_for_slug($page_slug);
            if ($additional_page_id > 0 && is_page($additional_page_id)) {
                return true;
            }
        }

        return false;
    }

    foreach (absstem_roi_page_slugs() as $page_slug) {
        if (is_page($page_slug)) {
            return true;
        }
    }

    return false;
}

function absstem_roi_enqueue_on_calculator_page() {
    if (absstem_roi_is_calculator_page()) {
        absstem_roi_enqueue_assets();
    }
}
add_action('wp_enqueue_scripts', 'absstem_roi_enqueue_on_calculator_page', 20);

function absstem_roi_register_rewrite_rules() {
    foreach (absstem_roi_page_slugs() as $page_slug) {
        add_rewrite_rule(
            '^' . preg_quote($page_slug, '#') . '/reset-password/?$',
            'index.php?absstem_roi_recovery=1',
            'top'
        );
    }

    add_rewrite_rule(
        '^reset-password/?$',
        'index.php?absstem_roi_recovery=1',
        'top'
    );
}

function absstem_roi_query_vars($vars) {
    $vars[] = 'absstem_roi_recovery';
    return $vars;
}

function absstem_roi_resolve_recovery_request($query_vars) {
    if (empty($query_vars['absstem_roi_recovery'])) {
        return $query_vars;
    }

    unset($query_vars['absstem_roi_recovery']);
    $page_slug = absstem_roi_page_slug();
    $request_uri = isset($_SERVER['REQUEST_URI']) ? wp_unslash($_SERVER['REQUEST_URI']) : '';
    $request_path = wp_parse_url($request_uri, PHP_URL_PATH);

    if (is_string($request_path)) {
        foreach (absstem_roi_page_slugs() as $candidate_slug) {
            if (preg_match('#/' . preg_quote($candidate_slug, '#') . '/reset-password/?$#i', $request_path)) {
                $page_slug = $candidate_slug;
                break;
            }
        }
    }

    $page_id = $page_slug === absstem_roi_page_slug()
        ? absstem_roi_page_id()
        : absstem_roi_page_id_for_slug($page_slug);

    if ($page_id > 0) {
        $query_vars['page_id'] = $page_id;
    } else {
        $query_vars['pagename'] = $page_slug;
    }

    return $query_vars;
}

function absstem_roi_is_recovery_request() {
    $request_uri = isset($_SERVER['REQUEST_URI']) ? wp_unslash($_SERVER['REQUEST_URI']) : '';
    $request_path = wp_parse_url($request_uri, PHP_URL_PATH);

    if (!is_string($request_path)) {
        return false;
    }

    foreach (absstem_roi_page_slugs() as $page_slug) {
        if (preg_match('#/' . preg_quote($page_slug, '#') . '/reset-password/?$#i', $request_path)) {
            return true;
        }
    }

    return (bool) preg_match('#/reset-password/?$#i', $request_path);
}

/**
 * Keep the recovery browser URL intact. React reads query/hash tokens from
 * window.location; PHP never receives a URL fragment.
 */
function absstem_roi_preserve_recovery_url($redirect_url, $requested_url) {
    return absstem_roi_is_recovery_request() ? false : $redirect_url;
}

add_filter('query_vars', 'absstem_roi_query_vars');
add_filter('request', 'absstem_roi_resolve_recovery_request');
add_filter('redirect_canonical', 'absstem_roi_preserve_recovery_url', 10, 2);
add_action('init', 'absstem_roi_register_rewrite_rules');

function absstem_roi_activate() {
    absstem_roi_register_rewrite_rules();
    flush_rewrite_rules();
}
register_activation_hook(__FILE__, 'absstem_roi_activate');

function absstem_roi_deactivate() {
    flush_rewrite_rules();
}
register_deactivation_hook(__FILE__, 'absstem_roi_deactivate');
