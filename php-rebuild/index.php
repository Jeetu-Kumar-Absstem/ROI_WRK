<?php
declare(strict_types=1);

$applicationName = 'ABSSTEM ROI Calculator';
$currentYear = date('Y');
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="Built by Absstem - Professional PSA gas system comparison tool for industrial applications with ROI analysis and cost optimization">
    <title><?= htmlspecialchars($applicationName, ENT_QUOTES, 'UTF-8') ?></title>
    <link rel="stylesheet" href="css/app.css">
    <link rel="stylesheet" href="css/calculators.css">
    <link rel="stylesheet" href="css/report.css">
</head>
<body>
    <main class="roi-php-app" data-absstem-php-app>
        <div class="roi-php-app__container">
            <section class="roi-php-app__group-selector" aria-label="Calculator groups">
                <button type="button" class="roi-php-app__group-button is-active" data-group="new-psa">
                    If you are considering a new PSA plant
                </button>
                <button type="button" class="roi-php-app__group-button" data-group="existing-psa">
                    If you have an existing PSA plant
                </button>
            </section>

            <section class="roi-php-app__card" aria-label="Calculator workspace">
                <div class="roi-php-app__tabs-bar">
                    <nav class="roi-php-app__tabs" aria-label="Calculator tabs">
                        <button type="button" class="roi-php-app__tab is-active" data-tab="psa-vs-liquid">
                            <svg class="roi-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></svg>
                            <span>PSA Vs Liquid</span>
                        </button>
                        <button type="button" class="roi-php-app__tab" data-tab="psa-vs-cylinders">
                            <svg class="roi-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
                            <span>PSA Vs Cylinders</span>
                        </button>
                        <button type="button" class="roi-php-app__tab" data-tab="psa-vs-any-psa">
                            <svg class="roi-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
                            <span>PSA vs Any PSA</span>
                        </button>
                        <button type="button" class="roi-php-app__tab" data-tab="psa-vs-psa-deoxo">
                            <svg class="roi-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
                            <span>PSA vs PSA + Deoxo</span>
                        </button>
                        <button type="button" class="roi-php-app__tab" data-tab="shield" hidden>
                            <svg class="roi-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/></svg>
                            <span>Maintenance</span>
                        </button>
                    </nav>
                </div>

                <div class="roi-php-app__content" data-panel>
                    <?php
                    require __DIR__ . '/views/calculators/psa-vs-liquid.php';
                    require __DIR__ . '/views/calculators/psa-vs-cylinders.php';
                    require __DIR__ . '/views/calculators/psa-vs-any-psa.php';
                    require __DIR__ . '/views/calculators/psa-vs-psa-deoxo.php';
                    require __DIR__ . '/views/calculators/maintenance.php';
                    ?>
                </div>
            </section>
        </div>

        <footer class="roi-php-app__footer">
            <div class="roi-php-app__footer-inner">
                <p>© <?= htmlspecialchars($currentYear, ENT_QUOTES, 'UTF-8') ?> Absstem Technologies. All rights reserved.</p>
                <a href="https://absstem.com/" target="_blank" rel="noreferrer">Visit absstem.com</a>
            </div>
        </footer>
    </main>
    <script type="module" src="js/app.js"></script>
</body>
</html>
