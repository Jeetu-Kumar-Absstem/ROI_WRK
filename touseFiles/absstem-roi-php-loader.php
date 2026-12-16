
<?php
/**
 * Plugin Name: ABSSTEM ROI PHP Loader (MU)
 * Description: Loads the isolated ABSSTEM PHP ROI Calculator integration.
 * Version: 1.0.0
 */

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Absolute path to the PHP calculator WordPress entry file.
 */
$absstemRoiPhpEntry = WP_CONTENT_DIR
    . '/absstem-roi-php/wordpress/absstem-roi-php.php';

/**
 * Load the calculator integration only when the entry file exists.
 */
if (is_readable($absstemRoiPhpEntry)) {
    require_once $absstemRoiPhpEntry;
}
