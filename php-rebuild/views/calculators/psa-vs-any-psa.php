<?php
require_once __DIR__ . '/../../includes/form-fields.php';
require_once __DIR__ . '/../../includes/report-layout.php';
$anyPsaCatalog = require __DIR__ . '/../../data/gas-catalog.php';
$anyPurities = array_combine(array_map('strval', $anyPsaCatalog['purities']), array_map(fn($p) => "{$p}%", $anyPsaCatalog['purities']));
$anyLoadFactors = array_combine(array_map('strval', $anyPsaCatalog['loadFactors']), array_map(fn($f) => number_format((float)$f, 2), $anyPsaCatalog['loadFactors']));
?>
<section class="roi-php-calculator" data-calculator="psa-vs-any-psa" data-group="new-psa" hidden>
    <div class="roi-download-row roi-screen-only">
        <button type="button" class="roi-primary-button roi-download-button" data-download-pdf>
            <svg class="roi-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
            <span>Download PDF</span>
        </button>
    </div>
    <form class="roi-calculator-form roi-any-psa-form" data-calculator-form>
        <div class="roi-any-psa-layout">
            <aside class="roi-any-psa-input-column">
                <div class="roi-any-psa-subpanel roi-any-psa-subpanel--white">
                    <div class="roi-panel-title">
                        <svg class="roi-panel-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/></svg>
                        <h3>Input Parameters</h3>
                    </div>
                    <div class="roi-any-psa-subpanel roi-any-psa-subpanel--neutral" style="margin-bottom:0;">
                        <h4>Operational Parameters</h4>
                        <div class="roi-any-psa-three-fields">
                            <?php roi_input('flowRequired', 'Required Flow (Nm³/hr)', 300, ''); ?>
                            <?php roi_input('powerCostPerUnit', 'Power Cost (₹/kWh)', 9, '', 'number', '0.1'); ?>
                            <?php roi_input('totalRunningHours', 'Annual Operating Hours', 8000, ''); ?>
                        </div>
                    </div>
                </div>

                <div class="roi-any-psa-subpanel roi-any-psa-subpanel--blue">
                    <h3>Absstem System Configuration</h3>
                    <div class="roi-any-psa-two-fields">
                        <?php roi_select('gasType', 'Gas Type', 'nitrogen', ['nitrogen' => 'Nitrogen', 'oxygen' => 'Oxygen']); ?>
                        <?php roi_select('absstemPurity', 'Required Nitrogen Purity', '99.9', $anyPurities); ?>
                        <?php roi_select('absstemFlow', 'Available Nitrogen Flow (Nm³/hr)', '', ['' => 'Select Flow Rate']); ?>
                        <?php roi_select('absstemUtilization', 'Utilization Factor', '0.9', $anyLoadFactors); ?>
                    </div>
                    <div data-any-compressor-wrap hidden style="margin-top:0.65rem;">
                        <?php roi_select('absstemCompressorSelect', 'Compressor Selection', '', []); ?>
                    </div>
                    <div class="roi-any-specs-box" data-any-specs hidden>
                        <h4>Selected Model Specifications</h4>
                        <div class="roi-any-specs-grid">
                            <div class="roi-any-spec-card"><span data-any-spec-flow-label>Available Nitrogen Flow:</span><strong data-any-derived="flow">— Nm³/hr</strong></div>
                            <div class="roi-any-spec-card"><span>Required Air Flow:</span><strong data-any-derived="air-requirement">— CFM</strong></div>
                            <div class="roi-any-spec-card"><span>Compressor Power:</span><strong data-any-derived="compressor-kw">— kW</strong></div>
                        </div>
                    </div>
                    <input type="hidden" name="absstemAirRequirement" data-input value="0">
                    <input type="hidden" name="absstemCompressorKW" data-input value="0">
                    <input type="hidden" name="absstemCompressorAirFlow" data-input value="0">
                </div>

                <div class="roi-any-psa-subpanel roi-any-psa-subpanel--blue">
                    <h3>Absstem System Data</h3>
                    <?php roi_input('absstemPlantCost', 'Absstem Plant Cost (₹)', 5000000, ''); ?>
                </div>

                <div class="roi-any-psa-subpanel roi-any-psa-subpanel--orange">
                    <h3>Competition System Data</h3>
                    <?php roi_input('competitionFlow', 'Available Nitrogen Flow (Nm³/hr)', 293, ''); ?>
                    <?php roi_input('competitionCompressorKW', 'Compressor Power (kW)', 175, ''); ?>
                    <?php roi_select('competitionUtilization', 'Utilization Factor', '1', $anyLoadFactors); ?>
                    <?php roi_input('competitionPlantCost', 'Plant Cost (₹)', 5000000, ''); ?>
                </div>
            </aside>

            <div class="roi-any-psa-results-column">
                <div class="roi-any-psa-cost-grid">
                    <section class="roi-any-psa-card roi-any-psa-card--blue">
                        <h3>Absstem System Costs</h3>
                        <div class="roi-cost-list">
                            <div><span>Model:</span><strong data-any-result="absstem-model">—</strong></div>
                            <div><span>Compressor:</span><strong data-any-result="absstem-compressor">—</strong></div>
                            <div><span data-any-gas-supply-label="absstem">Nitrogen Supply:</span><strong data-any-result="absstem-flow">0.00 Nm³/hr</strong></div>
                            <div><span>Compressor KW:</span><strong data-any-result="absstem-kw">0.00 kW</strong></div>
                            <div><span>Total Input Power:</span><strong data-any-result="absstem-power">0.00 kW</strong></div>
                            <div><span>Specific Power:</span><strong data-any-result="absstem-specific">0.000 kW/Nm³</strong></div>
                            <div><span>Utilization Factor:</span><strong data-any-result="absstem-utilization">0.00</strong></div>
                            <div><span>Annual Power Cost:</span><strong data-any-result="absstem-annual-power">₹0/-</strong></div>
                            <div class="roi-cost-total"><span>10 Year Cost:</span><strong data-any-result="absstem-ten-year">₹0/-</strong></div>
                        </div>
                    </section>
                    <section class="roi-any-psa-card roi-any-psa-card--green">
                        <h3>Competition System Costs</h3>
                        <div class="roi-cost-list">
                            <div><span data-any-gas-supply-label="competition">Nitrogen Supply:</span><strong data-any-result="competition-flow">0.00 Nm³/hr</strong></div>
                            <div><span>Compressor KW:</span><strong data-any-result="competition-kw">0.00 kW</strong></div>
                            <div><span>Total Input Power:</span><strong data-any-result="competition-power">0.00 kW</strong></div>
                            <div><span>Specific Power:</span><strong data-any-result="competition-specific">0.000 kW/Nm³</strong></div>
                            <div><span>Utilization Factor:</span><strong data-any-result="competition-utilization">0.00</strong></div>
                            <div><span>Annual Power Cost:</span><strong data-any-result="competition-annual-power">₹0/-</strong></div>
                            <div class="roi-cost-total"><span>10 Year Cost:</span><strong data-any-result="competition-ten-year">₹0/-</strong></div>
                        </div>
                    </section>
                </div>

                <div class="roi-any-comparison-panel" data-any-comparison-panel hidden>
                    <div class="roi-any-comparison-head">
                        <h3>Comparison Results</h3>
                    </div>

                    <div class="roi-any-psa-cost-grid" style="margin-bottom:1.25rem;">
                        <section class="roi-any-sys-card roi-any-sys-card--blue">
                            <h4>Absstem System</h4>
                            <div class="roi-cost-list">
                                <div><span data-any-avail-label="absstem">Available Nitrogen Flow:</span><strong data-any-result="cmp-absstem-flow">0 Nm³/hr</strong></div>
                                <div><span>Compressor Power:</span><strong data-any-result="cmp-absstem-kw">0 kW</strong></div>
                                <div><span>Utilization Factor:</span><strong data-any-result="cmp-absstem-util">0.00</strong></div>
                                <div><span>Total Input Power:</span><strong data-any-result="cmp-absstem-power">0.00 kW</strong></div>
                                <div><span>Specific Power:</span><strong data-any-result="cmp-absstem-specific">0.00 kW/Nm³</strong></div>
                                <div><span>Plant Cost:</span><strong data-any-result="cmp-absstem-cost">₹0/-</strong></div>
                                <div><span>Annual Power Cost:</span><strong data-any-result="cmp-absstem-annual">₹0/-</strong></div>
                                <div class="roi-cost-total"><span>10-Year Lifecycle Cost:</span><strong data-any-result="cmp-absstem-10yr">₹0/-</strong></div>
                            </div>
                        </section>
                        <section class="roi-any-sys-card roi-any-sys-card--orange">
                            <h4>Competition System</h4>
                            <div class="roi-cost-list">
                                <div><span data-any-avail-label="competition">Available Nitrogen Flow:</span><strong data-any-result="cmp-comp-flow">0 Nm³/hr</strong></div>
                                <div><span>Compressor Power:</span><strong data-any-result="cmp-comp-kw">0 kW</strong></div>
                                <div><span>Utilization Factor:</span><strong data-any-result="cmp-comp-util">0.00</strong></div>
                                <div><span>Total Input Power:</span><strong data-any-result="cmp-comp-power">0.00 kW</strong></div>
                                <div><span>Specific Power:</span><strong data-any-result="cmp-comp-specific">0.00 kW/Nm³</strong></div>
                                <div><span>Plant Cost:</span><strong data-any-result="cmp-comp-cost">₹0/-</strong></div>
                                <div><span>Annual Power Cost:</span><strong data-any-result="cmp-comp-annual">₹0/-</strong></div>
                                <div class="roi-cost-total"><span>10-Year Lifecycle Cost:</span><strong data-any-result="cmp-comp-10yr">₹0/-</strong></div>
                            </div>
                        </section>
                    </div>

                    <div class="roi-any-savings-banner">
                        <h4>Savings Analysis</h4>
                        <div class="roi-any-savings-grid">
                            <div class="roi-any-kpi"><span>Annual Power Cost Savings</span><strong class="is-green" data-any-result="annual-savings">₹0/-</strong></div>
                            <div class="roi-any-kpi"><span>Total 10-Year Lifecycle Savings</span><strong class="is-green" data-any-result="total-savings">₹0/-</strong></div>
                            <div class="roi-any-kpi"><span>Return on Investment</span><strong class="is-blue" data-any-result="roi-years">Immediate/N/A</strong></div>
                        </div>
                    </div>

                    <div class="roi-liquid-chart-card" style="margin-top:1.25rem;">
                        <h3>10-Year Cumulative Cost Projection</h3>
                        <div class="roi-chart-wrap"><svg data-chart="any-psa-cost" viewBox="0 0 460 220" role="img" aria-label="Ten-year cost comparison"></svg></div>
                        <div class="roi-chart-legend"><span class="is-green">Absstem</span><span class="is-blue">Competition</span></div>
                    </div>

                    <div class="roi-any-psa-chart-grid">
                        <section class="roi-liquid-chart-card">
                            <h3>Total Input Power Comparison (kW)</h3>
                            <div class="roi-chart-wrap"><svg data-chart="any-psa-power" viewBox="0 0 460 220" role="img" aria-label="Total input power comparison"></svg></div>
                            <div class="roi-chart-legend"><span class="is-green">Absstem</span><span class="is-blue">Competition</span></div>
                        </section>
                        <section class="roi-liquid-chart-card">
                            <h3>Annual Power Cost Comparison</h3>
                            <div class="roi-chart-wrap"><svg data-chart="any-psa-cost-pie" viewBox="0 0 460 220" role="img" aria-label="Annual power cost comparison"></svg></div>
                            <div class="roi-chart-legend"><span class="is-green">Absstem</span><span class="is-blue">Competition</span></div>
                        </section>
                    </div>

                    <section class="roi-liquid-table-card">
                        <h3>10-Year Cumulative Savings</h3>
                        <div class="roi-table-scroll">
                            <table>
                                <thead>
                                    <tr><th>Year</th><th>Current System Cost</th><th>PSA System Cost</th><th>Cumulative Savings</th></tr>
                                </thead>
                                <tbody>
                                    <?php for ($year = 1; $year <= 10; $year++): ?>
                                        <tr data-any-year="<?= $year ?>"><td>Year <?= $year ?></td><td data-any-competition>—</td><td data-any-absstem>—</td><td class="is-green" data-any-savings>—</td></tr>
                                    <?php endfor; ?>
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    </form>

    <?php
    roi_render_new_psa_report_shell(
        'psa-vs-any-psa',
        'Absstem PSA vs. Competitor PSA Performance & Cost Analysis',
        '<p>This comparative analysis evaluates the performance, efficiency, and long-term cost-effectiveness of an Absstem PSA system against a competitor\'s PSA system. The report highlights key differentiators in specific power consumption, operational costs, and return on investment, providing a clear basis for an informed procurement decision.</p>'
    );
    ?>
</section>
<script type="application/json" data-any-psa-catalog><?= htmlspecialchars(json_encode(['nitrogen' => $anyPsaCatalog['nitrogen'], 'oxygen' => $anyPsaCatalog['oxygen'], 'compressors' => $anyPsaCatalog['compressors'], 'purities' => $anyPsaCatalog['purities'], 'oxygenPurities' => $anyPsaCatalog['oxygenPurities']], JSON_THROW_ON_ERROR), ENT_NOQUOTES, 'UTF-8') ?></script>
