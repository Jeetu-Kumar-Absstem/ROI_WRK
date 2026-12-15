<?php
declare(strict_types=1);

function roi_report_assets_base(): string
{
    $custom = $GLOBALS['roiEmbedOptions']['assetsBase'] ?? 'assets';
    return rtrim(is_string($custom) && $custom !== '' ? $custom : 'assets', '/');
}

/**
 * Renders the New PSA Plant print/PDF report shell matching src/components/ReportLayout.tsx.
 */
function roi_render_new_psa_report_shell(string $reportId, string $defaultTitle, string $summaryHtml): void
{
    $dateStr = date('j F Y');
    $safeId = htmlspecialchars($reportId, ENT_QUOTES, 'UTF-8');
    $safeTitle = htmlspecialchars($defaultTitle, ENT_QUOTES, 'UTF-8');
    $letterheadSrc = htmlspecialchars(roi_report_assets_base() . '/letterhead.jpg.jpeg', ENT_QUOTES, 'UTF-8');
    ?>
    <div class="roi-print-report roi-print-report--new-psa" data-report-id="<?= $safeId ?>" data-letterhead="new-psa">
        <img src="<?= $letterheadSrc ?>" alt="" class="roi-print-letterhead-img" aria-hidden="true">

        <div class="roi-report-content">
            <div class="roi-print-page roi-print-page-1">
                <div class="roi-print-header-bar">
                    <div class="roi-print-date-pill">
                        <p>Report Date: <span data-report-date><?= htmlspecialchars($dateStr, ENT_QUOTES, 'UTF-8') ?></span></p>
                    </div>
                </div>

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
            </div>

            <div class="roi-print-page roi-print-page-2">
                <div class="roi-report-slot" data-report-slot="page-2"></div>
            </div>

            <div class="roi-print-page roi-print-page-3">
                <div class="roi-report-slot" data-report-slot="page-3"></div>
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
    $shieldSrc = htmlspecialchars(roi_report_assets_base() . '/absstem_shield_letterhead.jpg', ENT_QUOTES, 'UTF-8');
    ?>
    <div class="roi-print-report roi-print-report--shield" data-report-id="<?= $safeId ?>" data-letterhead="existing-psa-shield">
        <img src="<?= $shieldSrc ?>" alt="" class="roi-print-letterhead-img" aria-hidden="true">

        <div class="roi-report-content roi-report-content--shield">
            <div class="roi-print-page roi-print-page-1">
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
            </div>

            <div class="roi-print-page roi-print-page-2">
                <div class="roi-report-slot" data-report-slot="page-2"></div>
            </div>

            <div class="roi-print-page roi-print-page-3">
                <div class="roi-report-slot" data-report-slot="page-3"></div>
            </div>
        </div>
    </div>
    <?php
}
