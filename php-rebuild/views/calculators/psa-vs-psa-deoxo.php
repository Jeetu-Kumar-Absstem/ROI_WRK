<?php
require_once __DIR__ . '/../../includes/report-layout.php';
$catalog = require __DIR__ . '/../../data/gas-catalog.php';
$deoxoCatalog = require __DIR__ . '/../../data/deoxo-catalog.php';
?>
<script>
window.ROI_GAS_CATALOG = <?= json_encode([
    'nitrogen' => $catalog['nitrogen'],
    'oxygen' => $catalog['oxygen'],
    'compressors' => $catalog['compressors'],
    'loadFactors' => $catalog['loadFactors'],
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?>;
window.ROI_DEOXO_CATALOG = <?= json_encode($deoxoCatalog, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?>;
</script>
<section class="roi-php-calculator roi-deoxo" data-calculator="psa-vs-psa-deoxo" data-group="new-psa" hidden>
    <div class="roi-download-row roi-screen-only">
        <button type="button" class="roi-primary-button roi-download-button" data-deoxo-pdf>
            <svg class="roi-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
            <span>Download PDF</span>
        </button>
    </div>

    <form class="roi-deoxo-form" data-calculator-form>
        <div class="roi-deoxo-inputs">
            <div class="roi-deoxo-column">
                <div class="roi-deoxo-panel">
                    <div class="roi-panel-title">
                        <svg class="roi-panel-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/></svg>
                        <h3>Input Parameters</h3>
                    </div>
                    <div class="roi-deoxo-subbox">
                        <h4>Operational Parameters</h4>
                        <div class="roi-deoxo-grid roi-deoxo-grid-3">
                            <label>
                                <span>Required Flow (Nm³/hr)</span>
                                <input name="flowRequired" type="number" value="300" min="1" step="1">
                            </label>
                            <label>
                                <span>Power Cost (₹/kWh)</span>
                                <input name="powerCostPerUnit" type="number" value="9" min="0.1" step="0.1">
                            </label>
                            <label>
                                <span>Annual Operating Hours</span>
                                <input name="totalRunningHours" type="number" value="8000" min="1" step="1">
                            </label>
                        </div>
                    </div>
                </div>

                <div class="roi-deoxo-panel roi-deoxo-blue">
                    <h3 class="roi-deoxo-blue-title">Absstem PSA System Configuration</h3>
                    <div class="roi-deoxo-grid">
                        <label>
                            <span>Gas Type</span>
                            <select disabled><option value="nitrogen">Nitrogen</option></select>
                        </label>
                        <label>
                            <span>Available Nitrogen Flow (Nm³/hr) <small>(auto-selected from required flow)</small></span>
                            <select name="psaFlow" disabled></select>
                        </label>
                        <label>
                            <span>Utilization Factor</span>
                            <select name="psaUtilizationFactor">
                                <?php foreach ($catalog['loadFactors'] as $lf): ?>
                                    <option value="<?= htmlspecialchars((string)$lf, ENT_QUOTES, 'UTF-8') ?>"<?= abs((float)$lf - 0.9) < 0.001 ? ' selected' : '' ?>><?= number_format((float)$lf, 2) ?></option>
                                <?php endforeach; ?>
                            </select>
                        </label>
                    </div>
                    <div style="margin-top:14px;">
                        <label>
                            <span>Compressor Selection</span>
                            <select name="psaCompressor"></select>
                        </label>
                    </div>
                    <div class="roi-deoxo-rule"></div>
                    <h4 class="roi-deoxo-blue-title">System Data</h4>
                    <label>
                        <span>Plant Cost (₹)</span>
                        <input name="psaPlantCost" type="number" value="5000000" min="1">
                    </label>
                    <div class="roi-deoxo-specs" data-psa-specs></div>
                </div>
            </div>

            <div class="roi-deoxo-panel roi-deoxo-green">
                <h3 class="roi-deoxo-blue-title">Absstem PSA + Deoxo Configuration</h3>
                <div class="roi-deoxo-grid">
                    <label>
                        <span>Gas Type</span>
                        <select disabled><option value="nitrogen">Nitrogen</option></select>
                    </label>
                    <label>
                        <span>Available Nitrogen Flow (Nm³/hr) <small class="is-emerald">(auto-derived from PSA selection)</small></span>
                        <select name="deoxoFlow" disabled></select>
                    </label>
                    <label>
                        <span>Utilization Factor</span>
                        <select name="deoxoUtilizationFactor">
                            <?php foreach ($catalog['loadFactors'] as $lf): ?>
                                <option value="<?= htmlspecialchars((string)$lf, ENT_QUOTES, 'UTF-8') ?>"<?= abs((float)$lf - 0.9) < 0.001 ? ' selected' : '' ?>><?= number_format((float)$lf, 2) ?></option>
                            <?php endforeach; ?>
                        </select>
                    </label>
                </div>
                <div style="margin-top:14px;">
                    <label>
                        <span>Compressor Selection</span>
                        <select name="deoxoCompressor"></select>
                    </label>
                </div>

                <div class="roi-deoxo-specs" data-deoxo-specs></div>

                <div class="roi-deoxo-rule"></div>
                <h4 class="roi-deoxo-blue-title">Deoxo Data</h4>
                <div class="roi-deoxo-grid">
                    <label>
                        <span>Hydrogen / Ammonia</span>
                        <select name="reagentType">
                            <option value="hydrogen">Hydrogen</option>
                            <option value="ammonia">Ammonia</option>
                        </select>
                    </label>
                    <label>
                        <span data-deoxo-reagent-cost-label>Hydrogen Cost (₹/m³)</span>
                        <input name="reagentCostPerKg" type="number" value="100" min="0.01" step="0.01">
                    </label>
                    <label>
                        <span>Water Cost (₹/m³)</span>
                        <input name="waterCostPerM3" type="number" value="2" min="0.01" step="0.01">
                    </label>
                    <label>
                        <span>Deoxo Flow (Nm³/hr) <small class="is-emerald">(auto-derived from PSA selection)</small></span>
                        <select name="selectedDeoxoFlow" disabled></select>
                    </label>
                </div>
                <div class="roi-deoxo-specs" data-deoxo-consumable-specs></div>

                <div class="roi-deoxo-rule"></div>
                <h4 class="roi-deoxo-blue-title">System Data</h4>
                <label>
                    <span>Plant Cost (₹)</span>
                    <input name="deoxoPlantCost" type="number" value="5000000" min="1">
                </label>
            </div>
        </div>

        <div class="roi-deoxo-results" data-deoxo-results>
            <div class="roi-empty-state">Select or change inputs to calculate the comparison.</div>
        </div>
    </form>

    <?php
    roi_render_new_psa_report_shell(
        'psa-vs-psa-deoxo',
        'Absstem PSA vs PSA + Deoxo Lifecycle Analysis',
        '<p>This report compares a standalone Absstem PSA system against an Absstem PSA system integrated with a Deoxo package. The analysis combines PSA power consumption, Deoxo auxiliary power, reagent usage, cooling-water cost, and plant cost to project annual operating cost and 10-year lifecycle cost, with graphical comparisons for cumulative cost projection and total input power.</p>'
    );
    ?>
</section>
