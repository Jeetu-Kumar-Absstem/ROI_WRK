import {
    escapeHtml,
    formatIndianCurrency,
    formatNumber,
    formatToLakhs,
    formatToLakhsVerbose,
} from '../shared/formatters.js';
import {
    renderStaticCostChartSvg,
    renderStaticRoiLineChartSvg,
    triggerPrintReport,
} from '../shared/report.js';

const NITROGEN_PURITIES = [95, 97, 98, 99, 99.5, 99.9, 99.95, 99.99, 99.995, 99.999];
const OXYGEN_PURITIES = [95];

const set = (root, key, value) => {
    const el = root.querySelector(`[data-result="${key}"]`);
    if (el) el.textContent = value;
};

function showChartTooltip(svg, x, y, lines) {
    let tooltip = svg.querySelector('.roi-svg-tooltip');
    if (!tooltip) {
        svg.insertAdjacentHTML('beforeend', '<g class="roi-svg-tooltip" aria-live="polite"><rect></rect><text></text></g>');
        tooltip = svg.querySelector('.roi-svg-tooltip');
    }
    const text = tooltip.querySelector('text');
    text.innerHTML = lines.map((line, index) => `<tspan x="${x + 10}" dy="${index ? 16 : 0}">${escapeHtml(line)}</tspan>`).join('');
    const width = Math.max(...lines.map((line) => line.length)) * 6.4 + 22;
    const clampedX = Math.max(10, Math.min(440 - width, x));
    text.innerHTML = lines.map((line, index) => `<tspan x="${clampedX + 10}" dy="${index ? 16 : 0}">${escapeHtml(line)}</tspan>`).join('');
    tooltip.querySelector('rect').setAttribute('x', String(clampedX));
    tooltip.querySelector('rect').setAttribute('y', String(y));
    tooltip.querySelector('rect').setAttribute('width', String(width));
    tooltip.querySelector('rect').setAttribute('height', String(lines.length * 16 + 12));
    text.setAttribute('x', String(clampedX + 10));
    text.setAttribute('y', String(y + 20));
    tooltip.removeAttribute('hidden');
}

function hideChartTooltip(svg) {
    const tooltip = svg?.querySelector('.roi-svg-tooltip');
    if (tooltip) tooltip.setAttribute('hidden', 'hidden');
}

function drawCostChart(svg, data) {
    if (!svg) return;
    const max = Math.max(1, ...data.flatMap((item) => [item.monthlyCost, item.annualCost]));
    const chartMax = Math.ceil(max / 15000000) * 15000000 || max;
    const x = [145, 330];
    const base = 182;
    const scale = 156 / chartMax;
    const labels = [0, 1, 2, 3, 4].map((i) => (chartMax * i) / 4);
    svg.innerHTML = `<g class="roi-chart-grid">${labels.map((value, i) => {
        const y = base - i * 39;
        return `<line x1="56" x2="438" y1="${y}" y2="${y}"/><text x="50" y="${y + 4}" text-anchor="end">${escapeHtml(formatToLakhs(value))}</text>`;
    }).join('')}</g>`;
    data.forEach((item, i) => {
        const cx = x[i];
        const mh = Math.max(0, item.monthlyCost * scale);
        const ah = Math.max(0, item.annualCost * scale);
        svg.insertAdjacentHTML(
            'beforeend',
            `<rect tabindex="0" data-chart-index="${i}" class="roi-bar roi-bar--blue" x="${cx - 32}" y="${base - mh}" width="26" height="${mh}"/><rect tabindex="0" data-chart-index="${i}" class="roi-bar roi-bar--green" x="${cx + 2}" y="${base - ah}" width="26" height="${ah}"/><text x="${cx}" y="207" text-anchor="middle">${i ? 'Proposed PSA System' : 'Current Liquid Supply'}</text>`
        );
    });
    svg.querySelectorAll('[data-chart-index]').forEach((bar) => {
        const index = Number(bar.dataset.chartIndex);
        const item = data[index];
        const enter = () => {
            svg.querySelectorAll(`[data-chart-index="${index}"]`).forEach((node) => node.classList.add('is-hovered'));
            showChartTooltip(svg, Number(bar.getAttribute('x')) + 30, 24, [
                item.label,
                `Monthly Cost: ${formatIndianCurrency(item.monthlyCost)}`,
                `Annual Cost: ${formatIndianCurrency(item.annualCost)}`,
            ]);
        };
        const leave = () => {
            svg.querySelectorAll(`[data-chart-index="${index}"]`).forEach((node) => node.classList.remove('is-hovered'));
            hideChartTooltip(svg);
        };
        bar.addEventListener('mouseenter', enter);
        bar.addEventListener('focus', enter);
        bar.addEventListener('mouseleave', leave);
        bar.addEventListener('blur', leave);
    });
    svg.addEventListener('mouseleave', () => hideChartTooltip(svg));
}

function drawRoiChart(svg, data) {
    if (!svg || !data.length) return;
    const values = data.map((item) => Number(item.cumulativeCashFlow));
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const range = Math.max(maxVal - minVal, 1);
    const buffer = range * 0.05;
    const min = minVal - buffer;
    const max = maxVal + buffer;
    const w = 382;
    const h = 156;
    const left = 56;
    const top = 20;
    const point = (value, index) => `${left + index * (w / Math.max(1, data.length - 1))},${top + ((max - value) * h) / (max - min)}`;
    const zeroY = top + ((max - 0) * h) / (max - min);
    const zeroLine = zeroY >= top && zeroY <= top + h
        ? `<line class="roi-break-even" x1="${left}" x2="438" y1="${zeroY}" y2="${zeroY}"/><text class="roi-break-even-label" x="436" y="${zeroY - 5}" text-anchor="end">Break-even</text>`
        : '';

    const xTicks = data.map((_, i) => {
        if (i % 2 !== 0 && i !== data.length - 1) return '';
        const xPos = left + i * (w / Math.max(1, data.length - 1));
        return `<text x="${xPos}" y="207" text-anchor="middle">Year ${i + 1}</text>`;
    }).join('');

    svg.innerHTML = `<g class="roi-chart-grid">${[0, 1, 2, 3, 4].map((i) => {
        const y = top + (i * h) / 4;
        const value = max - ((max - min) * i) / 4;
        return `<line x1="${left}" x2="438" y1="${y}" y2="${y}"/><text x="50" y="${y + 4}" text-anchor="end">${escapeHtml(formatToLakhs(value))}</text>`;
    }).join('')}</g>${zeroLine}<polyline class="roi-line" points="${values.map(point).join(' ')}"/>${values.map((v, i) => {
        const [cx, cy] = point(v, i).split(',');
        return `<circle tabindex="0" data-roi-index="${i}" class="roi-point" cx="${cx}" cy="${cy}" r="4"/>`;
    }).join('')}${xTicks}`;

    svg.querySelectorAll('[data-roi-index]').forEach((dot) => {
        const index = Number(dot.dataset.roiIndex);
        const enter = () => {
            dot.classList.add('is-hovered');
            const x = Number(dot.getAttribute('cx'));
            showChartTooltip(svg, x + 8, 24, [
                `Year ${index + 1}`,
                `Cumulative Cash Flow: ${formatToLakhsVerbose(values[index])}`,
            ]);
        };
        const leave = () => {
            dot.classList.remove('is-hovered');
            hideChartTooltip(svg);
        };
        dot.addEventListener('mouseenter', enter);
        dot.addEventListener('focus', enter);
        dot.addEventListener('mouseleave', leave);
        dot.addEventListener('blur', leave);
    });
    svg.addEventListener('mouseleave', () => hideChartTooltip(svg));
}

function updateReport(root, payload, r) {
    const report = root.querySelector('.roi-print-report');
    if (!report) return;
    const gasLabel = payload.gasType === 'oxygen' ? 'Oxygen' : 'Nitrogen';
    const monthlySavings = Number(r.monthlySavings ?? 0);
    const annualSavings = Number(r.annualSavings ?? 0);
    const roiPct = r.roiPercentage !== null && r.roiPercentage !== undefined ? `${Number(r.roiPercentage).toFixed(1)}%` : 'N/A';
    const payback = r.paybackPeriodMonths !== null && r.paybackPeriodMonths !== undefined ? `${Number(r.paybackPeriodMonths).toFixed(1)} months` : 'N/A';

    const interestRow = Number(r.annualInterest) > 0
        ? `<div><span>Monthly Interest:</span><strong>${formatIndianCurrency(Number(r.annualInterest) / 12)}</strong></div>` : '';
    const depRow = Number(r.annualDepreciation) > 0
        ? `<div><span>Monthly Depreciation (Tax Deduction):</span><strong class="is-green">-${formatIndianCurrency(Number(r.annualDepreciation) / 12)}</strong></div>` : '';

    report.querySelector('[data-report-slot="page-1"]').innerHTML = `
        <div class="roi-report-section-box roi-avoid-break">
            <h3>Input Parameters</h3>
            <div class="roi-report-kv-list">
                <div><span>Gas Type:</span><span>${escapeHtml(gasLabel)}</span></div>
                <div><span>Daily Use:</span><span>${escapeHtml(payload.liquidUsedPerDay)} ${escapeHtml(payload.liquidUnit)}</span></div>
                <div><span>Running Hours:</span><span>${escapeHtml(payload.plantRunningHours)} hrs/day</span></div>
                <div><span>Working Days:</span><span>${escapeHtml(payload.workingDaysPerMonth)} days/month</span></div>
                <div><span>Current Gas Cost:</span><span>${escapeHtml(payload.gasCost)} ₹/${escapeHtml(payload.gasCostUnit)}</span></div>
                <div><span>Monthly Rental:</span><span>${formatIndianCurrency(payload.monthlyRentalCost)}</span></div>
                <div><span>Purity:</span><span>${escapeHtml(payload.purity)}%</span></div>
                <div><span>Power Cost:</span><span>₹${escapeHtml(payload.powerCostPerUnit)}/kWh</span></div>
                <div><span>Investment Cost:</span><span>${formatIndianCurrency(payload.investmentCost)}</span></div>
                <div><span>Annual Maintenance:</span><span>${formatIndianCurrency(payload.annualMaintenanceCost)}</span></div>
            </div>
        </div>
        <div class="roi-report-grid-2 roi-avoid-break">
            <section class="roi-liquid-card roi-liquid-card--current">
                <h3>₹ &nbsp; Current System Costs</h3>
                <div class="roi-cost-list">
                    <div><span>Monthly Consumption:</span><strong>${formatNumber(r.monthlyConsumption)} Nm³</strong></div>
                    <div><span>Unit Cost:</span><strong>₹${formatNumber(r.unitPricePerM3, 2)}/Nm³</strong></div>
                    <div><span>Monthly Gas Cost:</span><strong>${formatIndianCurrency(Number(r.monthlyConsumption) * Number(r.unitPricePerM3))}</strong></div>
                    <div><span>Monthly Rental:</span><strong>${formatIndianCurrency(payload.monthlyRentalCost)}</strong></div>
                    <div class="roi-cost-total"><span>Total Monthly Cost:</span><strong>${formatIndianCurrency(r.monthlyExpenseCylinder)}</strong></div>
                </div>
            </section>
            <section class="roi-liquid-card roi-liquid-card--psa">
                <h3>ϟ &nbsp; PSA System Costs</h3>
                <div class="roi-cost-list">
                    <div><span>Per Hour Consumption:</span><strong>${formatNumber(r.perHourConsumption)} Nm³/hr</strong></div>
                    <div><span>PSA Plant Flow:</span><strong>${r.psaPlantFlow ? formatNumber(r.psaPlantFlow) : 'N/A'} Nm³/hr</strong></div>
                    <div><span>Compressor KW:</span><strong>${r.compressorKW ? formatNumber(r.compressorKW) : 'N/A'} kW</strong></div>
                    <div><span>Booster Unit KW:</span><strong>${formatNumber(payload.boosterUnitKW)} kW</strong></div>
                    <div><span>Power Consumption:</span><strong>${formatNumber(r.power)} kW</strong></div>
                    <div><span>Unit Cost PSA:</span><strong>₹${formatNumber(r.unitPricePSA, 2)}/Nm³</strong></div>
                    <div><span>Monthly Power Cost:</span><strong>${formatIndianCurrency(r.monthlyPSAPowerCost)}</strong></div>
                    <div><span>Monthly Maintenance:</span><strong>${formatIndianCurrency(r.monthlyMaintenanceCostPerMonth)}</strong></div>
                    ${interestRow}
                    ${depRow}
                    <div class="roi-cost-total"><span>Total Monthly Cost:</span><strong>${formatIndianCurrency(r.monthlyPSACost)}</strong></div>
                </div>
            </section>
        </div>
    `;

    report.querySelector('[data-report-slot="page-2"]').innerHTML = `
        <div class="roi-report-banner roi-avoid-break">
            <h2 class="roi-report-banner__title"><span class="roi-report-step-badge">2</span>Financial Summary &amp; Investment Analysis</h2>
            <div class="roi-report-grid-3">
                <div class="roi-report-kpi roi-report-kpi--green"><div class="roi-report-kpi__value">${formatIndianCurrency(monthlySavings)}</div><div class="roi-report-kpi__label">Estimated Monthly Savings</div></div>
                <div class="roi-report-kpi roi-report-kpi--blue"><div class="roi-report-kpi__value">${formatIndianCurrency(annualSavings)}</div><div class="roi-report-kpi__label">Estimated Annual Savings</div></div>
                <div class="roi-report-kpi roi-report-kpi--purple"><div class="roi-report-kpi__value">${escapeHtml(roiPct)}</div><div class="roi-report-kpi__label">Return on Investment (ROI)</div><div class="roi-report-kpi__sub">Payback in ${escapeHtml(payback)}</div></div>
            </div>
        </div>
        <div class="roi-report-section-box roi-avoid-break">${renderStaticCostChartSvg(r.chartData, 'monthly')}</div>
        <div class="roi-report-section-box roi-avoid-break">${renderStaticCostChartSvg(r.chartData, 'annual')}</div>
        <div class="roi-report-section-box roi-avoid-break">
            <h3 style="text-align:center;">Return on Investment (ROI)</h3>
            ${renderStaticRoiLineChartSvg(r.roiData)}
        </div>
    `;

    report.querySelector('[data-report-slot="page-3"]').innerHTML = `
        <div class="roi-report-banner roi-report-banner--indigo roi-avoid-break">
            <h2 class="roi-report-banner__title"><span class="roi-report-step-badge roi-report-step-badge--indigo">3</span>Business Case &amp; Recommendation</h2>
            <div class="roi-report-prose">
                <p>Transitioning from liquid supply to an on-site PSA plant presents a compelling financial and operational advantage. With projected monthly savings of <strong style="color:#15803d;">${formatIndianCurrency(monthlySavings)}</strong> and annual savings of <strong style="color:#15803d;">${formatIndianCurrency(annualSavings)}</strong>, the initial investment is quickly recovered, leading to significant long-term cost reduction.</p>
                <p>The calculated return on investment of <strong style="color:#1d4ed8;">${escapeHtml(roiPct)}</strong>, with a payback period of just <strong style="color:#1d4ed8;">${escapeHtml(payback)}</strong>, underscores the financial viability of this project. Beyond the numbers, on-site generation eliminates dependence on external suppliers, mitigates logistical risks, and reduces operational disruptions.</p>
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

function syncLargeFlowOptions(root, r) {
    const wrapper = root.querySelector('[data-liquid-large-flow]');
    const select = root.querySelector('select[name="selectedFlow"]');
    if (!wrapper || !select) return;
    if (!r.isLargeFlow) {
        wrapper.hidden = true;
        select.innerHTML = '';
        return;
    }
    wrapper.hidden = false;
    const flows = r.availableFlows || [];
    const current = Number(select.value);
    select.innerHTML = flows.map((flow) => `<option value="${flow}">${flow} Nm³/hr</option>`).join('');
    if (flows.includes(current)) {
        select.value = String(current);
    } else if (flows.length > 0) {
        select.value = String(flows[flows.length - 1]);
    }
}

async function calculate(root) {
    const form = root.querySelector('[data-calculator-form]');
    const payload = Object.fromEntries([...form.querySelectorAll('[data-input]')].map((input) => [input.name, input.value]));
    const response = await fetch('api/calculate-liquid.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    const json = await response.json();
    if (!json.ok) throw new Error(json.error || 'Calculation failed');
    const r = json.results;

    root.querySelector('[data-derived="daily-nm3"]').textContent = Number(r.gasUsedPerDayNm3 ?? 0).toFixed(2);
    root.querySelector('[data-derived="unit-price"]').textContent = formatNumber(r.unitPricePerM3, 2);

    set(root, 'monthly-consumption', `${formatNumber(r.monthlyConsumption)} Nm³`);
    set(root, 'current-unit-cost', `₹${formatNumber(r.unitPricePerM3, 2)}/Nm³`);
    set(root, 'monthly-gas-cost', formatIndianCurrency(Number(r.monthlyConsumption) * Number(r.unitPricePerM3)));
    set(root, 'monthly-rental', formatIndianCurrency(payload.monthlyRentalCost));
    set(root, 'current-monthly-cost', formatIndianCurrency(r.monthlyExpenseCylinder));

    set(root, 'hourly-consumption', `${formatNumber(r.perHourConsumption)} Nm³/hr`);
    set(root, 'psa-flow', `${r.psaPlantFlow ? formatNumber(r.psaPlantFlow) : 'N/A'} Nm³/hr`);
    set(root, 'compressor-kw', `${r.compressorKW ? formatNumber(r.compressorKW) : 'N/A'} kW`);
    set(root, 'booster-kw', `${formatNumber(payload.boosterUnitKW)} kW`);
    set(root, 'power-consumption', `${formatNumber(r.power)} kW`);
    set(root, 'psa-unit-cost', `₹${formatNumber(r.unitPricePSA, 2)}/Nm³`);
    set(root, 'monthly-power-cost', formatIndianCurrency(r.monthlyPSAPowerCost));
    set(root, 'monthly-maintenance', formatIndianCurrency(r.monthlyMaintenanceCostPerMonth));

    const intRow = root.querySelector('[data-result-row="monthly-interest"]');
    if (intRow) {
        intRow.hidden = !(Number(r.annualInterest) > 0);
        set(root, 'monthly-interest', formatIndianCurrency(Number(r.annualInterest) / 12));
    }
    const depRow = root.querySelector('[data-result-row="monthly-depreciation"]');
    if (depRow) {
        depRow.hidden = !(Number(r.annualDepreciation) > 0);
        set(root, 'monthly-depreciation', `-${formatIndianCurrency(Number(r.annualDepreciation) / 12)}`);
    }

    set(root, 'psa-monthly-cost', formatIndianCurrency(r.monthlyPSACost));

    const flowInput = root.querySelector('input[name="psaPlantFlow"]');
    const kwInput = root.querySelector('input[name="compressorKW"]');
    const powerInput = root.querySelector('input[name="totalPowerConsumption"]');
    if (flowInput) flowInput.value = r.psaPlantFlow ? `${formatNumber(r.psaPlantFlow)} Nm³/hr` : 'N/A';
    if (kwInput) kwInput.value = r.compressorKW ? `${formatNumber(r.compressorKW)} kW` : 'N/A';
    if (powerInput) powerInput.value = r.power ? `${formatNumber(r.power)} kW` : 'N/A';

    syncLargeFlowOptions(root, r);

    root.querySelectorAll('[data-yearly-row]').forEach((row) => {
        const y = r.yearlyData.find((item) => item.year === Number(row.dataset.yearlyRow));
        if (y) {
            row.querySelector('[data-yearly-current]').textContent = formatIndianCurrency(y.currentSystemCost);
            row.querySelector('[data-yearly-psa]').textContent = formatIndianCurrency(y.psaSystemCost);
            row.querySelector('[data-yearly-savings]').textContent = formatIndianCurrency(y.cumulativeSavings);
        }
    });

    drawCostChart(root.querySelector('[data-chart="cost"]'), r.chartData);
    drawRoiChart(root.querySelector('[data-chart="roi"]'), r.roiData);
    updateReport(root, payload, r);
}

export function initPsaVsLiquid(root) {
    if (!root) return;
    const calculateSafely = () => calculate(root).catch((error) => {
        const status = root.querySelector('[data-result-status]');
        if (status) status.textContent = error.message;
    });

    const gasSelect = root.querySelector('select[name="gasType"]');
    const puritySelect = root.querySelector('select[name="purity"]');
    const selectedFlowSelect = root.querySelector('select[name="selectedFlow"]');

    gasSelect?.addEventListener('change', () => {
        if (selectedFlowSelect) selectedFlowSelect.innerHTML = '';
        syncPurityOptions(root);
        if (puritySelect) puritySelect.value = '95';
        calculateSafely();
    });

    puritySelect?.addEventListener('change', () => {
        if (selectedFlowSelect) selectedFlowSelect.innerHTML = '';
        calculateSafely();
    });

    root.querySelectorAll('[data-input]').forEach((input) => {
        if (input === gasSelect || input === puritySelect) return;
        input.addEventListener('change', calculateSafely);
        if (input.tagName === 'INPUT' && input.type === 'number') {
            input.addEventListener('input', calculateSafely);
        }
    });

    ['psaPlantFlow', 'compressorKW', 'totalPowerConsumption'].forEach((name) => {
        const input = root.querySelector(`input[name="${name}"]`);
        if (input) input.readOnly = true;
    });

    root.querySelector('[data-download-pdf]')?.addEventListener('click', () => triggerPrintReport(root));
    syncPurityOptions(root);
    calculateSafely();
}
