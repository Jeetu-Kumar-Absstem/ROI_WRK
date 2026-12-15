<?php
declare(strict_types=1);

/**
 * Pure URL / slug scope checks restricting WordPress integration to:
 * - /roiCalculator/ (including WordPress lowercase /roicalculator/)
 *   and its /reset-password recovery route.
 */
if (!function_exists('absstem_roi_php_allowed_page_slugs')) {
    function absstem_roi_php_allowed_page_slugs(): array
    {
        $slugs = ['roiCalculator', 'roicalculator'];
        if (function_exists('apply_filters')) {
            $filtered = apply_filters('absstem_roi_php_allowed_slugs', $slugs);
            if (is_array($filtered)) {
                $slugs = array_values(array_filter(array_map('strval', $filtered)));
            }
        }
        return $slugs;
    }
}

if (!function_exists('absstem_roi_php_is_allowed_request_path')) {
    function absstem_roi_php_is_allowed_request_path(?string $requestUri): bool
    {
        if (!is_string($requestUri) || $requestUri === '') {
            return false;
        }

        $path = parse_url($requestUri, PHP_URL_PATH);
        if (!is_string($path) || $path === '') {
            return false;
        }

        $trimmed = trim($path, '/');
        if ($trimmed === '') {
            return false;
        }

        $lowerPath = strtolower($trimmed);
        foreach (absstem_roi_php_allowed_page_slugs() as $slug) {
            $lowerSlug = strtolower(trim($slug, '/'));
            if ($lowerSlug === '') {
                continue;
            }
            if ($lowerPath === $lowerSlug || $lowerPath === $lowerSlug . '/reset-password') {
                return true;
            }
        }

        return false;
    }
}
