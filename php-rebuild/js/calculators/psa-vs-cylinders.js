import {
    escapeHtml,
    formatAxisINRShort,
    formatCardCurrency,
    formatIndianCurrency,
    formatNumber,
    formatPayback,
} from '../shared/formatters.js';
import {
    renderStaticRoiLineChartSvg,
    triggerPrintReport,
} from '../shared/report.js';

const NITROGEN_PURITIES = [95, 97, 98, 99, 99.5, 99.9, 99.95, 99.99, 99.995, 99.999];
const OXYGEN_PURITIES = [95];

const set = (root, key, value) => {
    const node = root.querySelector(`[data-result="${key}"]`);
    if (node) node.textContent = value;
};

function tooltip(svg, x, y, lines) {
    let group = svg.querySelector('.roi-svg-tooltip');
    if (!group) {
        svg.insertAdjacentHTML('beforeend', '<g class="roi-svg-tooltip"><rect></rect><text></text></g>');
        group = svg.querySelector('.roi-svg-tooltip');
    }
    const text = group.querySelector('text');
    const width = Math.max(...lines.map((line) => line.length)) * 6.4 + 22;
    const clampedX = Math.max(10, Math.min(440 - width, x));
    text.innerHTML = lines.map((line, i) => `<tspan x="${clampedX + 10}" dy="${i ? 16 : 0}">${escapeHtml(line)}</tspan>`).join('');
    group.querySelector('rect').setAttribute('x', String(clampedX));
    group.querySelector('rect').setAttribute('y', String(y));
    group.querySelector('rect').setAttribute('width', String(width));
    group.querySelector('rect').setAttribute('height', String(lines.length * 16 + 12));
    text.setAttribute('x', String(clampedX + 10));
    text.setAttribute('y', String(y + 20));
    group.removeAttribute('hidden');
}

function hideTooltip(svg) {
    svg?.querySelector('.roi-svg-tooltip')?.setAttribute('hidden', 'hidden');
}

function drawDualCostChart(svg, data) {
    if (!svg) return;
    const cylinderMax = Math.max(1, ...data.map((item) => item.cylinderSystem));
    const psaMax = Math.max(1, ...data.map((item) => item.psaSystem));
    const base = 182;
    const height = 156;
    const x = [150, 315];
    svg.innerHTML = `<g class="roi-chart-grid">${[0, 1, 2, 3, 4].map((i) => {
        const y = base - i * 39;
        return `<line x1="56" x2="404" y1="${y}" y2="${y}"/><text x="50" y="${y + 4}" text-anchor="end">${escapeHtml(formatAxisINRShort((cylinderMax * 1.2 * i) / 4))}</text><text x="410" y="${y + 4}" text-anchor="start">${escapeHtml(formatAxisINRShort((psaMax * 1.2 * i) / 4))}</text>`;
    }).join('')}</g>`;
    data.forEach((item, index) => {
        const cx = x[index];
        const cylinderHeight = Math.max(0, (item.cylinderSystem / (cylinderMax * 1.2)) * height);
        const psaHeight = Math.max(0, (item.psaSystem / (psaMax * 1.2)) * height);
        svg.insertAdjacentHTML(
            'beforeend',
            `<rect tabindex="0" data-cylinder-chart-index="${index}" class="roi-bar roi-bar--blue" x="${cx - 32}" y="${base - cylinderHeight}" width="26" height="${cylinderHeight}"/><rect tabindex="0" data-cylinder-chart-index="${index}" class="roi-bar roi-bar--green" x="${cx + 4}" y="${base - psaHeight}" width="26" height="${psaHeight}"/><text x="${cx}" y="207" text-anchor="middle">${escapeHtml(item.label)}</text>`
        );
    });
    svg.querySelectorAll('[data-cylinder-chart-index]').forEach((bar) => {
        const index = Number(bar.dataset.cylinderChartIndex);
        const enter = () => {
            svg.querySelectorAll(`[data-cylinder-chart-index="${index}"]`).forEach((node) => node.classList.add('is-hovered'));
            tooltip(svg, Number(bar.getAttribute('x')) + 30, 24, [
                data[index].label,
                `Cylinder System: ${formatIndianCurrency(data[index].cylinderSystem)}`,
                `PSA System: ${formatIndianCurrency(data[index].psaSystem)}`,
            ]);
        };
        const leave = () => {
            svg.querySelectorAll(`[data-cylinder-chart-index="${index}"]`).forEach((node) => node.classList.remove('is-hovered'));
            hideTooltip(svg);
        };
        bar.addEventListener('mouseenter', enter);
        bar.addEventListener('focus', enter);
        bar.addEventListener('mouseleave', leave);
        bar.addEventListener('blur', leave);
    });
    svg.addEventListener('mouseleave', () => hideTooltip(svg));
}

function drawRoiChart(svg, data) {
    if (!svg || !data.length) return;
    const values = data.map((item) => Number(item.cumulativeCashFlow));
    const min = Math.min(0, ...values);
    const max = Math.max(1, ...values);
    const top = 22;
    const height = 156;
    const left = 56;
    const width = 380;
    const point = (value, index) => `${left + (index * width) / Math.max(1, data.length - 1)},${top + ((max - value) * height) / Math.max(1, max - min)}`;
    const zeroY = top + ((max - 0) * height) / Math.max(1, max - min);
    const zeroLine = zeroY >= top && zeroY <= top + height
        ? `<line class="roi-break-even" x1="${left}" x2="436" y1="${zeroY}" y2="${zeroY}"/>`
        : '';
    const xTicks = data.map((_, i) => {
        if (i % 2 !== 0 && i !== data.length - 1) return '';
        const xPos = left + (i * width) / Math.max(1, data.length - 1);
        return `<text x="${xPos}" y="207" text-anchor="middle">Year ${i + 1}</text>`;
    }).join('');

    svg.innerHTML = `<g class="roi-chart-grid">${[0, 1, 2, 3, 4].map((i) => {
        const y = top + (i * height) / 4;
        const value = max - ((max - min) * i) / 4;
        return `<line x1="${left}" x2="436" y1="${y}" y2="${y}"/><text x="50" y="${y + 4}" text-anchor="end">${escapeHtml(formatAxisINRShort(value))}</text>`;
    }).join('')}</g>${zeroLine}<polyline class="roi-line" points="${values.map(point).join(' ')}"/>${values.map((value, index) => {
        const [cx, cy] = point(value, index).split(',');
        return `<circle tabindex="0" data-cylinder-roi-index="${index}" class="roi-point" cx="${cx}" cy="${cy}" r="4"/>`;
    }).join('')}${xTicks}`;

    svg.querySelectorAll('[data-cylinder-roi-index]').forEach((dot) => {
        const index = Number(dot.dataset.cylinderRoiIndex);
        const enter = () => {
            dot.classList.add('is-hovered');
            tooltip(svg, Number(dot.getAttribute('cx')) + 8, 24, [
                `Year ${index + 1}`,
                `Cumulative Cash Flow: ${formatIndianCurrency(values[index])}`,
            ]);
        };
        const leave = () => {
            dot.classList.remove('is-hovered');
            hideTooltip(svg);
        };
        dot.addEventListener('mouseenter', enter);
        dot.addEventListener('focus', enter);
        dot.addEventListener('mouseleave', leave);
        dot.addEventListener('blur', leave);
    });
    svg.addEventListener('mouseleave', () => hideTooltip(svg));
}

function renderReportDualCostSvg(data) {
    const svgWidth = 520;
    const height = 260;
    const cylinderMax = Math.max(1, ...data.map((item) => item.cylinderSystem));
    const psaMax = Math.max(1, ...data.map((item) => item.psaSystem));
    const left = 64;
    const right = 64;
    const top = 24;
    const bottom = 44;
    const chartHeight = height - top - bottom;
    const x = [175, 345];

    const grid = [0, 1, 2, 3, 4].map((i) => {
        const y = top + chartHeight - (i * chartHeight) / 4;
        return `
            <line x1="${left}" x2="${svgWidth - right}" y1="${y}" y2="${y}" stroke="#e5e7eb" stroke-dasharray="3,3"/>
            <text x="${left - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#374151">${escapeHtml(formatAxisINRShort((cylinderMax * 1.2 * i) / 4))}</text>
            <text x="${svgWidth - right + 8}" y="${y + 4}" text-anchor="start" font-size="10" fill="#374151">${escapeHtml(formatAxisINRShort((psaMax * 1.2 * i) / 4))}</text>
        `;
    }).join('');

    const bars = data.map((item, idx) => {
        const cx = x[idx];
        const cylH = Math.max(0, (item.cylinderSystem / (cylinderMax * 1.2)) * chartHeight);
        const psaH = Math.max(0, (item.psaSystem / (psaMax * 1.2)) * chartHeight);
        return `
            <rect x="${cx - 34}" y="${top + chartHeight - cylH}" width="30" height="${cylH}" fill="#3b82f6"/>
            <rect x="${cx + 4}" y="${top + chartHeight - psaH}" width="30" height="${psaH}" fill="#10b981"/>
            <text x="${cx}" y="${top + chartHeight + 18}" text-anchor="middle" font-size="11" fill="#111827">${escapeHtml(item.label)}</text>
        `;
    }).join('');

    return `
        <svg viewBox="0 0 ${svgWidth} ${height}" class="roi-report-svg" role="img" aria-label="Monthly and Annual Cost Comparison">
            ${grid}
            <line x1="${left}" y1="${top}" x2="${left}" y2="${top + chartHeight}" stroke="#6b7280"/>
            <line x1="${svgWidth - right}" y1="${top}" x2="${svgWidth - right}" y2="${top + chartHeight}" stroke="#6b7280"/>
            <line x1="${left}" y1="${top + chartHeight}" x2="${svgWidth - right}" y2="${top + chartHeight}" stroke="#6b7280"/>
            ${bars}
        </svg>
    `;
}

function updateReport(root, payload, r) {
    const report = root.querySelector('.roi-print-report');
    if (!report) return;
    const gasLabel = payload.gasType === 'oxygen' ? 'Oxygen' : 'Nitrogen';
    const cylVol = payload.cylinderVolume === 'other' ? payload.cylinderVolumeCustom : payload.cylinderVolume;
    const displayFlow = r.isLargeFlow ? r.psaTotalFlow : r.psaPlantFlow;
    const breakEvenYear = r.paybackPeriodMonths ? `Year ${Math.ceil(Number(r.paybackPeriodMonths) / 12)}` : '';

    const interestRow = Number(r.annualInterest) > 0
        ? `<div><span>Annual Interest:</span><strong>${formatIndianCurrency(r.annualInterest)}</strong></div>` : '';
    const depRow = Number(r.annualDepreciation) > 0
        ? `<div><span>Annual Depreciation (Tax Shield):</span><strong class="is-green">-${formatIndianCurrency(r.annualDepreciation)}</strong></div>` : '';
    const largeFlowSummary = r.isLargeFlow
        ? `<div><span>Flow Required Per Hour:</span><span>${Number(r.perHourConsumption).toFixed(2)} m³/hr</span></div>
           <div><span>PSA Plant Flow:</span><span>${escapeHtml(displayFlow)} m³/hr</span></div>`
        : '';

    report.querySelector('[data-report-slot="page-1"]').innerHTML = `
        <div class="roi-report-section-box roi-avoid-break">
            <h3>Input Parameters</h3>
            <div class="roi-report-kv-list">
                <div><span>Gas Type:</span><span>${escapeHtml(gasLabel)}</span></div>
                <div><span>Cylinders per Day:</span><span>${escapeHtml(payload.cylindersPerDay)}</span></div>
                <div><span>Cylinder Volume:</span><span>${escapeHtml(cylVol)} m³</span></div>
                <div><span>Running Hours:</span><span>${escapeHtml(payload.plantRunningHours)} hrs/day</span></div>
                <div><span>Running Days:</span><span>${escapeHtml(payload.plantRunningDays)} days/month</span></div>
                <div><span>Cylinder Cost:</span><span>₹${escapeHtml(payload.cylinderCost)}/cylinder</span></div>
                <div><span>Purity:</span><span>${escapeHtml(payload.purity)}%</span></div>
                <div><span>Power Cost:</span><span>₹${escapeHtml(payload.powerCostPerUnit)}/kWh</span></div>
                <div><span>Investment Cost:</span><span>${formatIndianCurrency(payload.investmentCost)}</span></div>
                <div><span>Annual Maintenance:</span><span>${formatIndianCurrency(payload.annualMaintenanceCost)}</span></div>
                ${largeFlowSummary}
            </div>
        </div>
        <div class="roi-report-grid-2 roi-avoid-break">
            <section class="roi-cylinder-card roi-cylinder-card--current">
                <h3>₹ &nbsp; Cylinder System Costs</h3>
                <div class="roi-cost-list">
                    <div><span>Gas Cost per m³:</span><strong>₹${Number(r.unitPricePerM3).toFixed(2)}/-</strong></div>
                    <div><span>Monthly Expense:</span><strong>${formatIndianCurrency(r.monthlyExpenseCylinder)}</strong></div>
                    <div><span>Operator Cost (Annual):</span><strong>${formatIndianCurrency(r.cylinderOperatorCostYear)}</strong></div>
                    <div><span>Rental Cost (Annual):</span><strong>${formatIndianCurrency(r.annualRentalCost)}</strong></div>
                    <div class="roi-cost-total"><span>Total Annual Cost:</span><strong>${formatIndianCurrency(r.totalRunningCostCylinder)}</strong></div>
                </div>
            </section>
            <section class="roi-cylinder-card roi-cylinder-card--psa">
                <h3>ϟ &nbsp; PSA System Costs</h3>
                <div class="roi-cost-list">
                    <div><span>Flow Required Per Hour:</span><strong>${Number(r.perHourConsumption).toFixed(2)} m³/hr</strong></div>
                    <div><span>PSA Plant Flow:</span><strong>${escapeHtml(displayFlow)} m³/hr</strong></div>
                    <div><span>Gas Cost per m³:</span><strong>₹${Number(r.unitPricePSA).toFixed(2)}/-</strong></div>
                    <div><span>Power Consumption:</span><strong>${Number(r.power).toFixed(2)} kW</strong></div>
                    <div><span>Operator Cost (Annual):</span><strong>${formatIndianCurrency(r.psaOperatorCostYear)}</strong></div>
                    <div><span>Utilization Factor:</span><strong>${Number(r.utilizationFactor).toFixed(2)}</strong></div>
                    ${interestRow}
                    ${depRow}
                    <div class="roi-cost-total"><span>Total Annual Cost:</span><strong>${formatIndianCurrency(r.totalRunningCostPSA)}</strong></div>
                </div>
            </section>
        </div>
    `;

    const roiPctText = Number(r.roiPercentage) > 99999 ? '>99,999%' : `${Number(r.roiPercentage || 0).toFixed(1)}%`;

    report.querySelector('[data-report-slot="page-2"]').innerHTML = `
        <div class="roi-report-banner roi-avoid-break">
            <h2 class="roi-report-banner__title"><span class="roi-report-step-badge">2</span>Financial Summary &amp; Investment Analysis</h2>
            <div class="roi-report-grid-3">
                <div class="roi-report-kpi roi-report-kpi--green"><div class="roi-report-kpi__value">${escapeHtml(formatCardCurrency(r.monthlySavingsPSA))}</div><div class="roi-report-kpi__label">Estimated Monthly Savings</div></div>
                <div class="roi-report-kpi roi-report-kpi--blue"><div class="roi-report-kpi__value">${escapeHtml(formatCardCurrency(r.annualSavings))}</div><div class="roi-report-kpi__label">Estimated Annual Savings</div></div>
                <div class="roi-report-kpi roi-report-kpi--purple"><div class="roi-report-kpi__value">${escapeHtml(roiPctText)}</div><div class="roi-report-kpi__label">Return on Investment (ROI)</div><div class="roi-report-kpi__sub">Payback in ${escapeHtml(formatPayback(r.paybackPeriodMonths))}</div></div>
            </div>
        </div>
        <h2 style="text-align:center;margin:0;font-size:1.35rem;">Visual Cost Comparison</h2>
        <div class="roi-report-grid-2 roi-avoid-break">
            <div class="roi-report-section-box">
                <h3 style="text-align:center;">Monthly &amp; Annual Cost Comparison</h3>
                ${renderReportDualCostSvg(r.chartData)}
                <div class="roi-chart-legend"><span class="is-blue">Cylinder System</span><span class="is-green">PSA System</span></div>
            </div>
            <div class="roi-report-section-box">
                <h3 style="text-align:center;">Return on Investment (ROI)</h3>
                ${renderStaticRoiLineChartSvg(r.roiData, breakEvenYear, '#2563eb')}
                <div class="roi-chart-legend"><span class="is-blue">Cumulative Cash Flow</span></div>
            </div>
        </div>
    `;

    report.querySelector('[data-report-slot="page-3"]').innerHTML = `
        <div class="roi-report-banner roi-report-banner--indigo roi-avoid-break">
            <h2 class="roi-report-banner__title"><span class="roi-report-step-badge roi-report-step-badge--indigo">3</span>Business Case &amp; Recommendation</h2>
            <div class="roi-report-prose">
                <p>Transitioning from cylinder supply to an on-site PSA plant presents a compelling financial and operational advantage. With projected monthly savings of <strong style="color:#15803d;">${formatIndianCurrency(r.monthlySavingsPSA)}</strong> and annual savings of <strong style="color:#15803d;">${formatIndianCurrency(r.annualSavings)}</strong>, the initial investment is quickly recovered, leading to significant long-term cost reduction.</p>
                <p>The calculated return on investment of <strong style="color:#1d4ed8;">${escapeHtml(roiPctText)}</strong>, with a payback period of just <strong style="color:#1d4ed8;">${escapeHtml(formatPayback(r.paybackPeriodMonths))}</strong>, underscores the financial viability of this project. Beyond the numbers, on-site generation eliminates dependence on external suppliers, mitigates logistical risks, and reduces the carbon footprint associated with cylinder deliveries.</p>
                <p><strong>Recommendation: We strongly recommend proceeding with the implementation of the PSA generation system to realize immediate cost savings, improve operational efficiency, and achieve supply chain independence.</strong></p>
            </div>
        </div>
        <div class="roi-report-section-box roi-avoid-break">
            <h3>10-Year Cumulative Savings</h3>
            <table class="roi-report-table">
                <thead><tr><th>Year</th><th>Current System Cost</th><th>PSA System Cost</th><th>Cumulative Savings</th></tr></thead>
                <tbody>
                    ${r.yearlyData.map((row) => `
                        <tr>
                            <td>Year ${row.year}</td>
                            <td>${formatIndianCurrency(row.currentSystemCost)}</td>
                            <td>${formatIndianCurrency(row.psaSystemCost)}</td>
                            <td style="color:#059669;font-weight:600;">${formatIndianCurrency(row.cumulativeSavings)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function syncPurityOptions(root) {
    const gasSelect = root.querySelector('select[name="gasType"]');
    const puritySelect = root.querySelector('select[name="purity"]');
    if (!gasSelect || !puritySelect) return;
    const list = gasSelect.value === 'oxygen' ? OXYGEN_PURITIES : NITROGEN_PURITIES;
    const current = Number(puritySelect.value);
    puritySelect.innerHTML = list.map((p) => `<option value="${p}">${p}%</option>`).join('');
    puritySelect.value = list.includes(current) ? String(current) : String(list[0]);
}

function syncLargeFlowPicker(root, r) {
    const box = root.querySelector('[data-cylinder-large-flow]');
    const select = root.querySelector('select[name="selectedFlow"]');
    const flowReqInput = root.querySelector('input[name="flowRequiredPerHour"]');
    if (!box || !select) return;
    if (!r.isLargeFlow) {
        box.hidden = true;
        select.innerHTML = '';
        return;
    }
    box.hidden = false;
    if (flowReqInput) flowReqInput.value = Number(r.perHourConsumption || 0).toFixed(2);
    const flows = r.availableFlows || [];
    const current = Number(select.value);
    select.innerHTML = '<option value="">-- Select a flow --</option>' + flows.map((f) => `<option value="${f}">${f} m³/hr</option>`).join('');
    if (flows.includes(current)) {
        select.value = String(current);
    }
}

async function calculate(root) {
    const form = root.querySelector('[data-calculator-form]');
    const payload = Object.fromEntries([...form.querySelectorAll('[data-input]')].map((input) => [input.name, input.value]));
    const response = await fetch('api/calculate-cylinders.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    const json = await response.json();
    if (!json.ok) throw new Error(json.error || 'Calculation failed');
    const r = json.results;

    const displayPsaSystemFlow = r.isLargeFlow ? r.psaTotalFlow : r.psaPlantFlow;
    const displaySingleUnitFlow = r.isLargeFlow && Number(payload.selectedFlow) > 0 ? Number(payload.selectedFlow) : r.psaPlantFlow;

    set(root, 'cylinder-unit-cost', `₹${Number(r.unitPricePerM3).toFixed(2)}/-`);
    set(root, 'cylinder-monthly-expense', formatIndianCurrency(r.monthlyExpenseCylinder));
    set(root, 'cylinder-operator-cost', formatIndianCurrency(r.cylinderOperatorCostYear));
    set(root, 'cylinder-rental-cost', formatIndianCurrency(r.annualRentalCost));
    set(root, 'cylinder-annual-cost', formatIndianCurrency(r.totalRunningCostCylinder));

    set(root, 'flow-required', `${Number(r.perHourConsumption).toFixed(2)} m³/hr`);
    set(root, 'psa-flow', `${displayPsaSystemFlow} m³/hr`);
    set(root, 'psa-unit-cost', `₹${Number(r.unitPricePSA).toFixed(2)}/-`);
    set(root, 'power-consumption', `${Number(r.power).toFixed(2)} kW`);
    set(root, 'psa-operator-cost', formatIndianCurrency(r.psaOperatorCostYear));
    set(root, 'utilization-factor', Number(r.utilizationFactor).toFixed(2));

    const intRow = root.querySelector('[data-result-row="cyl-annual-interest"]');
    if (intRow) {
        intRow.hidden = !(Number(r.annualInterest) > 0);
        set(root, 'cyl-annual-interest', formatIndianCurrency(r.annualInterest));
    }
    const depRow = root.querySelector('[data-result-row="cyl-annual-depreciation"]');
    if (depRow) {
        depRow.hidden = !(Number(r.annualDepreciation) > 0);
        set(root, 'cyl-annual-depreciation', `-${formatIndianCurrency(r.annualDepreciation)}`);
    }

    set(root, 'psa-annual-cost', formatIndianCurrency(r.totalRunningCostPSA));

    const flowInput = root.querySelector('input[name="psaPlantFlow"]');
    const kwInput = root.querySelector('input[name="compressorKW"]');
    if (flowInput) flowInput.value = String(displaySingleUnitFlow ?? 0);
    if (kwInput) kwInput.value = String(r.matchedCompressorKW ?? 0);

    syncLargeFlowPicker(root, r);

    root.querySelectorAll('[data-cylinder-year]').forEach((row) => {
        const year = r.yearlyData.find((item) => item.year === Number(row.dataset.cylinderYear));
        if (year) {
            row.querySelector('[data-cylinder-current]').textContent = formatIndianCurrency(year.currentSystemCost);
            row.querySelector('[data-cylinder-psa]').textContent = formatIndianCurrency(year.psaSystemCost);
            row.querySelector('[data-cylinder-savings]').textContent = formatIndianCurrency(year.cumulativeSavings);
        }
    });

    drawDualCostChart(root.querySelector('[data-chart="cylinder-cost"]'), r.chartData);
    drawRoiChart(root.querySelector('[data-chart="cylinder-roi"]'), r.roiData);
    updateReport(root, payload, r);
}

export function initPsaVsCylinders(root) {
    if (!root) return;
    const calculateSafely = () => calculate(root).catch((error) => {
        const status = root.querySelector('[data-result-status]');
        if (status) status.textContent = error.message;
    });

    const gasSelect = root.querySelector('select[name="gasType"]');
    const puritySelect = root.querySelector('select[name="purity"]');
    const selectedFlowSelect = root.querySelector('select[name="selectedFlow"]');
    const volume = root.querySelector('select[name="cylinderVolume"]');
    const customField = root.querySelector('input[name="cylinderVolumeCustom"]')?.closest('.roi-field');
    const updateCustom = () => {
        if (customField) customField.hidden = volume?.value !== 'other';
    };

    gasSelect?.addEventListener('change', () => {
        if (selectedFlowSelect) selectedFlowSelect.innerHTML = '';
        syncPurityOptions(root);
        calculateSafely();
    });

    puritySelect?.addEventListener('change', () => {
        if (selectedFlowSelect) selectedFlowSelect.innerHTML = '';
        calculateSafely();
    });

    volume?.addEventListener('change', () => {
        updateCustom();
        calculateSafely();
    });

    root.querySelectorAll('[data-input]').forEach((input) => {
        if (input === gasSelect || input === puritySelect || input === volume) return;
        input.addEventListener('change', calculateSafely);
        if (input.tagName === 'INPUT' && input.type === 'number') {
            input.addEventListener('input', calculateSafely);
        }
    });

    ['psaPlantFlow', 'compressorKW', 'flowRequiredPerHour'].forEach((name) => {
        const input = root.querySelector(`input[name="${name}"]`);
        if (input) input.readOnly = true;
    });

    updateCustom();
    syncPurityOptions(root);
    root.querySelector('[data-download-pdf]')?.addEventListener('click', () => triggerPrintReport(root));
    calculateSafely();
}
