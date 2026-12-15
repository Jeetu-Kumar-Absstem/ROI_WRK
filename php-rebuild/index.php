<?php
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'httponly' => true,
        'samesite' => 'Lax',
        'path' => '/',
    ]);
    session_start();
}

$applicationName = 'ABSSTEM ROI Calculator';
$roiEmbedOptions = [
    'isStandalone' => true,
    'includeFooter' => true,
    'apiBase' => 'api',
    'isAuthenticated' => !empty($_SESSION['roi_auth']['access_token']),
];
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="Built by Absstem - Professional PSA gas system comparison tool for industrial applications with ROI analysis and cost optimization">
    <title><?= htmlspecialchars($applicationName, ENT_QUOTES, 'UTF-8') ?></title>
    <style>
        body.roi-php-standalone { margin: 0; background: #f9fafb; }
        @media print { body.roi-php-standalone { margin: 0 !important; padding: 0 !important; background: #fff !important; } }
    </style>
    <link rel="stylesheet" href="css/app.css">
    <link rel="stylesheet" href="css/auth.css">
    <link rel="stylesheet" href="css/calculators.css">
    <link rel="stylesheet" href="css/report.css">
</head>
<body class="roi-php-standalone">
    <?php require __DIR__ . '/views/calculator-app.php'; ?>
    <script type="module" src="js/app.js"></script>
</body>
</html>
