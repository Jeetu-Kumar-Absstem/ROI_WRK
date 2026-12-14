<?php
declare(strict_types=1);

$applicationName = 'ABSSTEM ROI Calculator';
$applicationVersion = 'PHP rebuild scaffold';
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="ABSSTEM ROI Calculator PHP rebuild scaffold">
    <title><?= htmlspecialchars($applicationName, ENT_QUOTES, 'UTF-8') ?></title>
    <link rel="stylesheet" href="css/app.css">
</head>
<body>
    <main class="roi-php-app" data-absstem-php-app>
        <header class="roi-php-app__header">
            <div>
                <p class="roi-php-app__eyebrow">ABSSTEM</p>
                <h1><?= htmlspecialchars($applicationName, ENT_QUOTES, 'UTF-8') ?></h1>
                <p class="roi-php-app__subtitle">Independent PHP application scaffold</p>
            </div>
            <span class="roi-php-app__status"><?= htmlspecialchars($applicationVersion, ENT_QUOTES, 'UTF-8') ?></span>
        </header>

        <section class="roi-php-app__group-selector" aria-label="Calculator groups">
            <button type="button" class="roi-php-app__group-button is-active" data-group="new-psa">
                If you are considering a new PSA plant
            </button>
            <button type="button" class="roi-php-app__group-button" data-group="existing-psa">
                If you have an existing PSA plant
            </button>
        </section>

        <section class="roi-php-app__card" aria-label="Calculator workspace">
            <nav class="roi-php-app__tabs" aria-label="Calculator tabs">
                <button type="button" class="roi-php-app__tab is-active" data-tab="psa-vs-liquid">PSA Vs Liquid</button>
                <button type="button" class="roi-php-app__tab" data-tab="psa-vs-cylinders">PSA Vs Cylinders</button>
                <button type="button" class="roi-php-app__tab" data-tab="psa-vs-any-psa">PSA vs Any PSA</button>
                <button type="button" class="roi-php-app__tab" data-tab="psa-vs-psa-deoxo">PSA vs PSA + Deoxo</button>
                <button type="button" class="roi-php-app__tab is-hidden" data-tab="shield">Maintenance</button>
            </nav>

            <div class="roi-php-app__content" data-panel>
                <p class="roi-php-app__eyebrow">Stage 1 scaffold</p>
                <h2 data-panel-title>PSA Vs Liquid</h2>
                <p data-panel-description>
                    The PHP application shell is ready for the calculator UI. Calculation formulas, authentication,
                    and individual calculator components will be added in later stages.
                </p>
                <div class="roi-php-app__placeholder" role="status">
                    <span class="roi-php-app__placeholder-dot" aria-hidden="true"></span>
                    <span>Calculator workspace placeholder</span>
                </div>
            </div>
        </section>

        <footer class="roi-php-app__footer">
            Existing React assets remain the reference source and will be reused through the planned PHP asset mapping.
        </footer>
    </main>
    <script src="js/app.js" defer></script>
</body>
</html>
