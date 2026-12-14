<?php
declare(strict_types=1);

/**
 * Renders the New PSA Plant print/PDF report shell matching src/components/ReportLayout.tsx.
 */
function roi_render_new_psa_report_shell(string $reportId, string $defaultTitle, string $summaryHtml): void
{
    $dateStr = date('j F Y');
    $safeId = htmlspecialchars($reportId, ENT_QUOTES, 'UTF-8');
    $safeTitle = htmlspecialchars($defaultTitle, ENT_QUOTES, 'UTF-8');
    ?>
    <div class="roi-print-report roi-print-report--new-psa" data-report-id="<?= $safeId ?>" data-letterhead="new-psa">
        <div class="roi-print-letterhead roi-print-letterhead--new-psa" aria-hidden="true"></div>

        <div class="roi-print-header-bar">
            <img
                src="https://absstem.com/wp-content/uploads/2025/03/Absstem_logo.svg"
                onerror="this.onerror=null;this.src='assets/absstem-logo.svg';"
                alt="Absstem Logo"
                class="roi-print-logo"
            >
            <div class="roi-print-date-pill">
                <p>Report Date: <span data-report-date><?= htmlspecialchars($dateStr, ENT_QUOTES, 'UTF-8') ?></span></p>
            </div>
        </div>

        <div class="roi-report-content">
            <div class="roi-print-page">
                <div class="roi-report-title-block">
                    <h1 data-report-title><?= $safeTitle ?></h1>
                    <div class="roi-report-title-bar"></div>
                </div>

                <div class="roi-exec-summary">
                    <div class="roi-exec-summary__head">
                        <div class="roi-exec-summary__badge">ES</div>
                        <h2>Executive Summary</h2>
                    </div>
                    <div class="roi-exec-summary__body" data-report-summary><?= $summaryHtml ?></div>
                </div>

                <div class="roi-report-slot" data-report-slot="page-1"></div>
                <div class="roi-print-page-footer">Absstem Technologies LLP | medo@absstem.com | 1800 3010 3394 | Page 1 of 3</div>
            </div>

            <div class="roi-print-page roi-print-page-2">
                <div class="roi-report-slot" data-report-slot="page-2"></div>
                <div class="roi-print-page-footer">Absstem Technologies LLP | medo@absstem.com | 1800 3010 3394 | Page 2 of 3</div>
            </div>

            <div class="roi-print-page roi-print-page-3">
                <div class="roi-report-slot" data-report-slot="page-3"></div>
                <div class="roi-print-page-footer">Absstem Technologies LLP | medo@absstem.com | 1800 3010 3394 | Page 3 of 3</div>
            </div>
        </div>
    </div>
    <?php
}

/**
 * Renders the Existing PSA Plant (Shield) print/PDF report shell matching src/components/ReportLayoutShield.tsx.
 */
function roi_render_shield_report_shell(string $reportId, string $defaultTitle, string $summaryHtml): void
{
    $safeId = htmlspecialchars($reportId, ENT_QUOTES, 'UTF-8');
    $safeTitle = htmlspecialchars($defaultTitle, ENT_QUOTES, 'UTF-8');
    ?>
    <div class="roi-print-report roi-print-report--shield" data-report-id="<?= $safeId ?>" data-letterhead="existing-psa-shield">
        <div class="roi-print-letterhead roi-print-letterhead--shield" aria-hidden="true"></div>

        <div class="roi-report-content roi-report-content--shield">
            <div class="roi-print-page">
                <div class="roi-report-title-block roi-report-title-block--compact">
                    <h1 data-report-title><?= $safeTitle ?></h1>
                    <div class="roi-report-title-bar"></div>
                </div>

                <div class="roi-exec-summary">
                    <div class="roi-exec-summary__head">
                        <div class="roi-exec-summary__badge">ES</div>
                        <h2>Executive Summary</h2>
                    </div>
                    <div class="roi-exec-summary__body" data-report-summary><?= $summaryHtml ?></div>
                </div>

                <div class="roi-report-slot" data-report-slot="page-1"></div>
                <div class="roi-print-page-footer">Absstem Shield | medo@absstem.com | 1800 3010 3394 | Page 1 of 3</div>
            </div>

            <div class="roi-print-page roi-print-page-2">
                <div class="roi-report-slot" data-report-slot="page-2"></div>
                <div class="roi-print-page-footer">Absstem Shield | medo@absstem.com | 1800 3010 3394 | Page 2 of 3</div>
            </div>

            <div class="roi-print-page roi-print-page-3">
                <div class="roi-report-slot" data-report-slot="page-3"></div>
                <div class="roi-print-page-footer">Absstem Shield | medo@absstem.com | 1800 3010 3394 | Page 3 of 3</div>
            </div>
        </div>
    </div>
    <?php
}
