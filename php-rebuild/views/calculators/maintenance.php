<?php
require_once __DIR__ . '/../../includes/form-fields.php';
require_once __DIR__ . '/../../includes/report-layout.php';
$unitOptions = ['Nm3' => 'Nm³', 'Sm3' => 'Sm³', 'Liters' => 'Liters', 'Kg' => 'Kg'];
?>
<section class="roi-php-calculator roi-cmc-root" data-calculator="maintenance" data-group="existing-psa" hidden>
    <div class="roi-cmc-tabs-bar roi-screen-only" role="tablist" aria-label="CMC calculators">
        <button type="button" class="is-active" data-maintenance-tab="calculator-1">Calculator 1 — Existing Maintenance vs Absstem Shield Premium</button>
        <button type="button" data-maintenance-tab="calculator-2">Calculator 2 — Repair / Revamp vs Buying Oxygen</button>
    </div>

    <!-- CMC Calculator 1 -->
    <div class="roi-maintenance-view is-active" data-maintenance-view="calculator-1">
        <div class="roi-download-row roi-screen-only">
            <button type="button" class="roi-primary-button roi-download-button" data-cmc1-pdf>
                <svg class="roi-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                <span>Download PDF</span>
            </button>
        </div>

        <form class="roi-cmc-screen" data-cmc1-form>
            <h2 class="roi-cmc-heading">Existing Maintenance vs Absstem Shield Premium</h2>
            <p class="roi-cmc-subtitle">Enter your current annual maintenance costs to see how they compare to an Absstem Shield CMC contract.</p>

            <div class="roi-cmc-card">
                <div class="roi-cmc-grid-3">
                    <?php roi_input('client', 'Client / Hospital name', '', '', 'text'); ?>
                    <?php roi_input('by', 'Prepared by', '', '', 'text'); ?>
                    <?php roi_input('plant', 'Plant / Location', '', '', 'text'); ?>
                </div>
            </div>

            <div class="roi-cmc-grid-2">
                <div class="roi-cmc-card">
                    <div class="roi-cmc-card-title">Current ad-hoc costs (per year)</div>
                    <?php roi_select('maintenanceMode', 'Maintenance Cost', 'invoice', ['invoice' => 'Invoice Cost', 'scheduled' => 'Scheduled Cost']); ?>

                    <div data-cmc1-invoice-group>
                        <?php roi_input('invoiceCost', 'Invoice Cost ₹', 160000, '', 'number', '1000'); ?>
                        <div class="roi-cmc-hint">Total annual maintenance invoice amount</div>
                    </div>

                    <div data-cmc1-scheduled-group hidden>
                        <?php roi_input('pmVisits', 'Number of Service visits per year', 4, '', 'number', '1'); ?>
                        <div class="roi-cmc-hint">How many visits the vendor/engineer currently does per year</div>
                        <?php roi_input('pmEach', 'Cost per Service per visit ₹', 10000, '', 'number', '500'); ?>
                        <div class="roi-cmc-hint">Labour + travel charges per visit</div>
                        <div class="roi-cmc-derived" data-cmc1-derived="pm">Annual PM cost: ₹40,000/- (4 visits × ₹10,000/visit)</div>
                        <?php roi_input('cons', 'Consumables purchased separately ₹', 55000, '', 'number', '1000'); ?>
                        <div class="roi-cmc-hint">Filters, sensors, oil, separator, grease etc.</div>
                        <?php roi_input('bdSpares', 'Breakdown spare parts cost ₹', 80000, '', 'number', '1000'); ?>
                    </div>

                    <?php roi_select('dtMode', 'Backup Oxygen Source During Breakdown', 'cylinder', ['cylinder' => 'Cylinders', 'liquid' => 'Liquid Oxygen / LOX']); ?>

                    <div data-cmc1-dt-cylinder>
                        <?php roi_input('dtQty', 'Cylinders needed per day during breakdown', 8, '', 'number', '1'); ?>
                        <div class="roi-cmc-hint">How many cylinders the hospital requires per day when the PSA plant is down</div>
                        <?php roi_input('dtGpu', 'Gas per cylinder (m³)', 7, '', 'number', '0.5'); ?>
                        <div class="roi-cmc-hint">Standard cylinder (7 m³ water capacity)</div>
                        <?php roi_input('dtCost', 'Cost per cylinder ₹', 400, '', 'number', '10'); ?>
                        <div class="roi-cmc-hint">Incl. rent, delivery, demurrage — emergency rates may be higher</div>
                    </div>

                    <div data-cmc1-dt-liquid hidden>
                        <label class="roi-field"><span class="roi-field__label">Daily use</span></label>
                        <div class="roi-cmc-unit-row">
                            <input name="loxDailyUseValue" type="number" min="0" step="100" value="10000" data-input>
                            <select name="loxDailyUseUnit" data-input>
                                <?php foreach ($unitOptions as $k => $v): ?>
                                    <option value="<?= htmlspecialchars($k, ENT_QUOTES, 'UTF-8') ?>"><?= htmlspecialchars($v, ENT_QUOTES, 'UTF-8') ?></option>
                                <?php endforeach; ?>
                            </select>
                        </div>
                        <div class="roi-cmc-hint">Hospital's daily oxygen consumption during breakdown</div>

                        <label class="roi-field"><span class="roi-field__label">Gas cost</span></label>
                        <div class="roi-cmc-unit-row">
                            <input name="loxGasCostValue" type="number" min="0" step="1" value="15" data-input>
                            <select name="loxGasCostUnit" data-input>
                                <?php foreach ($unitOptions as $k => $v): ?>
                                    <option value="<?= htmlspecialchars($k, ENT_QUOTES, 'UTF-8') ?>"><?= htmlspecialchars($v, ENT_QUOTES, 'UTF-8') ?></option>
                                <?php endforeach; ?>
                            </select>
                        </div>
                        <div class="roi-cmc-hint">Cost per unit of liquid oxygen</div>

                        <?php roi_input('loxRentalCost', 'Annual Rental cost ₹', 25000, '', 'number', '1000'); ?>
                        <div class="roi-cmc-hint">Annual LOX tank equipment rental charges</div>
                    </div>

                    <?php roi_input('avgDowntimePerYear', 'Avg breakdown/downtime Per Year (In Days)', 20, '', 'number', '0.5'); ?>
                    <div class="roi-cmc-hint">Total downtime days per year due to breakdowns</div>
                    <?php roi_input('dtOther', 'Other downtime costs per day ₹', 2000, '', 'number', '500'); ?>
                    <div class="roi-cmc-hint">Clinical disruption, staff overtime, emergency logistics etc.</div>

                    <div class="roi-cmc-derived" data-cmc1-derived="breakdown"></div>
                </div>

                <div class="roi-cmc-card">
                    <div class="roi-cmc-card-title">Absstem Shield CMC contract</div>
                    <?php roi_input('cmcCost', 'Annual CMC Cost ₹', 250000, '', 'number', '5000'); ?>
                    <?php roi_input('cmcDd', 'Avg downtime per breakdown under CMC (days)', 2, '', 'number', '0.5'); ?>
                    <div class="roi-cmc-hint">Faster response under CMC reduces downtime duration</div>
                    <div class="roi-cmc-derived" data-cmc1-derived="cmc"></div>
                </div>
            </div>

            <div class="roi-cmc-section-pill">Key results</div>
            <div class="roi-cmc-grid-4">
                <div class="roi-cmc-metric"><span>Current annual cost</span><strong class="is-red" data-cmc1-metric="current">—</strong></div>
                <div class="roi-cmc-metric"><span>CMC annual cost</span><strong data-cmc1-metric="cmcTotal">—</strong></div>
                <div class="roi-cmc-metric"><span data-cmc1-metric-label="saving">Annual saving</span><strong class="is-green" data-cmc1-metric="annualSavings">—</strong></div>
                <div class="roi-cmc-metric"><span>5-year saving</span><strong class="is-green" data-cmc1-metric="save5yr">—</strong></div>
            </div>
            <div class="roi-cmc-grid-4" style="margin-top:0.75rem;">
                <div class="roi-cmc-metric"><span>CMC over 5 years</span><strong data-cmc1-metric="cmc5yr">—</strong></div>
            </div>

            <div class="roi-cmc-verdict" data-cmc1-verdict></div>

            <div class="roi-cmc-grid-2">
                <div class="roi-cmc-card">
                    <div class="roi-cmc-chart-title">Cost Comparison by Category</div>
                    <div class="roi-cmc-chart-legend" data-cmc1-legend="bar"></div>
                    <div class="roi-chart-wrap"><svg data-chart="cmc1-bar" viewBox="0 0 460 220" role="img" aria-label="Cost Comparison by Category"></svg></div>
                </div>
                <div class="roi-cmc-card">
                    <div class="roi-cmc-chart-title">Current vs CMC over 5 years</div>
                    <div class="roi-cmc-chart-legend" data-cmc1-legend="line"></div>
                    <div class="roi-chart-wrap"><svg data-chart="cmc1-line" viewBox="0 0 460 220" role="img" aria-label="Current vs CMC over 5 years"></svg></div>
                </div>
            </div>

            <div class="roi-cmc-card">
                <div class="roi-cmc-card-title">Detailed cost breakdown</div>
                <div class="roi-table-scroll" data-cmc1-table></div>
            </div>
        </form>

        <?php
        roi_render_shield_report_shell(
            'cmc-calculator-1',
            'Existing Maintenance vs Absstem Shield Premium',
            '<p>This report compares the current annual maintenance spend of a PSA oxygen plant against an Absstem Shield CMC contract. The analysis combines preventive visits, consumables, breakdown labour, spares, downtime oxygen backup and the CMC contract to show annual savings and a five-year savings view.</p>'
        );
        ?>
    </div>

    <!-- CMC Calculator 2 -->
    <div class="roi-maintenance-view" data-maintenance-view="calculator-2" hidden>
        <div class="roi-download-row roi-screen-only">
            <button type="button" class="roi-primary-button roi-download-button" data-cmc2-pdf>
                <svg class="roi-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                <span>Download PDF</span>
            </button>
        </div>

        <form class="roi-cmc-screen" data-cmc2-form>
            <h2 class="roi-cmc-heading" data-cmc2-title>Repair / Revamp vs Buying Oxygen</h2>
            <p class="roi-cmc-subtitle">Based on Absstem's ROI logic. It calculates monthly saving, ROI period and total saving over the plant life.</p>

            <div class="roi-cmc-card">
                <div class="roi-cmc-grid-3">
                    <?php roi_input('client', 'Client / Hospital name', '', '', 'text'); ?>
                    <?php roi_input('by', 'Prepared by', '', '', 'text'); ?>
                    <?php roi_input('plant', 'Plant / Location', '', '', 'text'); ?>
                </div>
            </div>

            <div class="roi-cmc-mode-toggle">
                <button type="button" class="is-active" data-cmc2-comp-btn="cylinder">vs Cylinders</button>
                <button type="button" data-cmc2-comp-btn="liquid">vs Liquid</button>
                <input type="hidden" name="comparisonType" value="cylinder" data-input>
            </div>

            <div class="roi-cmc-grid-3">
                <div class="roi-cmc-card">
                    <div class="roi-cmc-card-title">Oxygen Purchase (Current)</div>

                    <div data-cmc2-cylinder-fields>
                        <?php roi_input('cylindersPerDay', 'Cylinders consumed per day', 70, '', 'number', '5'); ?>
                        <div class="roi-cmc-hint">Average actual cylinders used per day</div>
                        <?php roi_input('gasPerCylinder', 'Gas per cylinder (m³)', 7, '', 'number', '0.5'); ?>
                        <?php roi_input('costPerCylinder', 'Cost per cylinder ₹', 400, '', 'number', '10'); ?>
                    </div>

                    <div data-cmc2-liquid-fields hidden>
                        <label class="roi-field"><span class="roi-field__label">Daily Use</span></label>
                        <div class="roi-cmc-unit-row">
                            <input name="dailyUseValue" type="number" min="0" step="100" value="10000" data-input>
                            <select name="dailyUseUnit" data-input>
                                <?php foreach ($unitOptions as $k => $v): ?>
                                    <option value="<?= htmlspecialchars($k, ENT_QUOTES, 'UTF-8') ?>"<?= $k === 'Sm3' ? ' selected' : '' ?>><?= htmlspecialchars($v, ENT_QUOTES, 'UTF-8') ?></option>
                                <?php endforeach; ?>
                            </select>
                        </div>
                        <div class="roi-cmc-derived" data-cmc2-derived="dailyNm3">Daily Use in Nm³: —</div>

                        <label class="roi-field"><span class="roi-field__label">Gas cost per</span></label>
                        <div class="roi-cmc-unit-row">
                            <input name="gasCostValue" type="number" min="0" step="1" value="15" data-input>
                            <select name="gasCostUnit" data-input>
                                <?php foreach ($unitOptions as $k => $v): ?>
                                    <option value="<?= htmlspecialchars($k, ENT_QUOTES, 'UTF-8') ?>"<?= $k === 'Nm3' ? ' selected' : '' ?>><?= htmlspecialchars($v, ENT_QUOTES, 'UTF-8') ?></option>
                                <?php endforeach; ?>
                            </select>
                        </div>
                        <div class="roi-cmc-derived" data-cmc2-derived="gasCostNm3">Cost per Nm³: —</div>
                    </div>

                    <?php roi_input('oxyEsc', 'Annual oxygen price escalation (%)', 7, '', 'number', '1'); ?>
                    <div class="roi-cmc-hint">Typical 5–10% per year</div>

                    <div data-cmc2-liquid-rental hidden>
                        <?php roi_input('annualRentalCost', 'Annual Rental Cost ₹', 25000, '', 'number', '1000'); ?>
                        <div class="roi-cmc-hint">Annual tank/equipment rental for liquid supply</div>
                    </div>

                    <div class="roi-cmc-derived" data-cmc2-derived="oxygen"></div>
                </div>

                <div class="roi-cmc-card">
                    <div class="roi-cmc-card-title">PSA Oxygen Plant</div>
                    <?php roi_input('plantCapacity', 'Plant Capacity (Nm³/hr)', 22, '', 'number', '1'); ?>
                    <?php roi_input('plantFlow', 'Oxygen flow rate (Nm³/hr)', '20.42', '', 'text'); ?>
                    <div class="roi-cmc-hint">Auto-calculated = Daily use / 24</div>
                    <?php roi_input('powerPerM3', 'Power per m³ of oxygen produced (kW)', 1.1, '', 'number', '0.1'); ?>
                    <div class="roi-cmc-hint">Typically 1.0–1.2 kW/m³ for PSA plants</div>
                    <?php roi_input('totalPowerKW', 'Total plant power draw (kW) — auto', '22.46', '', 'text'); ?>
                    <div class="roi-cmc-hint">Auto-calculated = flow × kW/m³</div>
                    <?php roi_input('elecRate', 'Electricity cost ₹ per kWh (unit)', 8, '', 'number', '0.5'); ?>
                    <div class="roi-cmc-derived" data-cmc2-derived="psa"></div>
                </div>

                <div class="roi-cmc-card">
                    <div class="roi-cmc-card-title">Plant Investment &amp; CMC Now</div>
                    <?php roi_select('costMode', 'Cost type', 'repair', ['new' => 'New plant purchase', 'repair' => 'Repair / revamp of existing plant']); ?>
                    <label class="roi-field">
                        <span class="roi-field__label" data-cmc2-plant-cost-label>Repair / restoration cost ₹</span>
                        <input name="plantCost" type="number" min="0" step="50000" value="4599820" data-input>
                    </label>
                    <div class="roi-cmc-hint" data-cmc2-plant-cost-hint>Labour + spares for complete restoration</div>
                    <?php roi_input('cmcYr', 'CMC charges per year ₹', 425000, '', 'number', '5000'); ?>
                    <div class="roi-cmc-hint">Absstem Shield Premium CMC annual value</div>
                    <?php roi_input('plantLife', 'Plant life (years)', 10, '', 'number', '1'); ?>
                    <div class="roi-cmc-hint">Typically 10 years for a PSA plant</div>
                    <div class="roi-cmc-derived" data-cmc2-derived="cmcTotal"></div>
                </div>
            </div>

            <div class="roi-cmc-grid-4">
                <div class="roi-cmc-metric"><span>Monthly saving by using PSA</span><strong class="is-green" data-cmc2-metric="monthlySaving">—</strong></div>
                <div class="roi-cmc-metric"><span>Oxygen Current Year Cost</span><strong class="is-red" data-cmc2-metric="yearlyOxygenCost">—</strong></div>
                <div class="roi-cmc-metric"><span>PSA Yearly Cost=Operational Cost+CMC</span><strong class="is-amber" data-cmc2-metric="yearlyPSACost">—</strong></div>
                <div class="roi-cmc-metric"><span>Yearly saving by using PSA</span><strong class="is-green" data-cmc2-metric="yearlySaving">—</strong></div>
            </div>
            <div class="roi-cmc-grid-3" style="margin-top:0.75rem;">
                <div class="roi-cmc-metric"><span>ROI period</span><strong class="is-navy" data-cmc2-metric="roiLabel">—</strong></div>
                <div class="roi-cmc-metric"><span data-cmc2-metric-label="totalSaving">Total saving over 10 years</span><strong class="is-green" data-cmc2-metric="totalSaving">—</strong></div>
                <div class="roi-cmc-metric"><span data-cmc2-metric-label="cmcTotal">CMC over 10 years</span><strong data-cmc2-metric="cmcTotal">—</strong></div>
            </div>

            <div class="roi-cmc-verdict" data-cmc2-verdict></div>

            <div class="roi-cmc-grid-2">
                <div class="roi-cmc-card">
                    <div class="roi-cmc-chart-title">Yearly Cost Comparison</div>
                    <div class="roi-chart-wrap"><svg data-chart="cmc2-bar" viewBox="0 0 460 220" role="img" aria-label="Yearly Cost Comparison"></svg></div>
                    <div class="roi-cmc-pill-legend" data-cmc2-legend="bar"></div>
                </div>
                <div class="roi-cmc-card">
                    <div class="roi-cmc-chart-title">Cumulative cost over plant life</div>
                    <div class="roi-chart-wrap"><svg data-chart="cmc2-line" viewBox="0 0 460 220" role="img" aria-label="Cumulative cost over plant life"></svg></div>
                    <div class="roi-cmc-pill-legend" data-cmc2-legend="line"></div>
                </div>
            </div>

            <div class="roi-cmc-card">
                <div class="roi-cmc-card-title">Full Calculation Sheet</div>
                <div class="roi-table-scroll" data-cmc2-sheet></div>
            </div>
        </form>

        <?php
        roi_render_shield_report_shell(
            'cmc-calculator-2',
            'Repair / Revamp vs Buying Oxygen',
            '<p>This report compares buying oxygen externally against a PSA plant, and includes the investment and CMC impact over plant life. The calculation includes monthly savings, ROI period and cumulative cost analysis.</p>'
        );
        ?>
    </div>
</section>
