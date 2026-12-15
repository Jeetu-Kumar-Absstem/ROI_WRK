import {
    escapeHtml,
    formatIndianCurrency,
    formatLoadFactor,
    formatNumber,
    formatToLakhs,
    resolveApiUrl,
} from '../shared/formatters.js';
import {
    renderBarChart,
    renderLineChart,
} from '../shared/charts.js';
import { triggerPrintReport } from '../shared/report.js';

function getAutoSelectedPsaFlow(flowRequired, nitrogenRows) {
    const options = nitrogenRows
        .filter((item) => Number(item.purity) === 99.999)
        .sort((a, b) => a.flow - b.flow);
    const match = options.find((item) => item.flow >= flowRequired);
    return match ? String(match.flow) : (options.at(-1) ? String(options.at(-1).flow) : '');
}

function getDeoxoPsaFlowForPsaFlow(psaFlow, nitrogenRows) {
    const options = nitrogenRows
        .filter((item) => Number(item.purity) === 99.5)
        .sort((a, b) => a.flow - b.flow);
    const match = options.find((item) => item.flow >= psaFlow);
    return match ? String(match.flow) : (options.at(-1) ? String(options.at(-1).flow) : '');
}

function getDeoxoDataFlowForPsaFlow(psaFlow, dataset) {
    const sorted = [...dataset].sort((a, b) => a.flow - b.flow);
    if (!sorted.length) return '';
    const exact = sorted.find((item) => item.flow === psaFlow);
    if (exact) return String(exact.flow);
    const x2 = sorted.find((item) => item.flow > psaFlow);
    const below = sorted.filter((item) => item.flow < psaFlow);
    const x1 = below.length ? below[below.length - 1] : null;
    if (!x2 && !x1) return '';
    if (!x2) return String(x1.flow);
    if (!x1) return String(x2.flow);
    return (psaFlow - x1.flow) < (x2.flow - psaFlow) ? String(x1.flow) : String(x2.flow);
}

function lineChart(rows, chartId = 'screen') {
    const width = 640;
    const height = 340;
    const left = 76;
    const right = 22;
    const top = 24;
    const bottom = 58;
    const chartWidth = width - left - right;
    const chartHeight = height - top - bottom;
    const maximum = Math.max(...rows.map((row) => Math.max(row.absstemCost, row.competitionCost)), 1);
    const axisMax = Math.ceil(maximum / 40000000) * 40000000 || maximum;
    const x = (year) => left + (year / 10) * chartWidth;
    const y = (value) => top + chartHeight - (value / axisMax) * chartHeight;
    const path = (key) => rows.map((row, index) => `${index ? 'L' : 'M'} ${x(row.year).toFixed(2)} ${y(row[key]).toFixed(2)}`).join(' ');
    const grid = [];
    for (let index = 0; index <= 4; index += 1) {
        const value = (axisMax * index) / 4;
        const yPosition = y(value);
        grid.push(`<line x1="${left}" x2="${width - right}" y1="${yPosition}" y2="${yPosition}" class="chart-grid-line"/>`);
        grid.push(`<text x="${left - 10}" y="${yPosition + 5}" class="chart-axis-label chart-axis-label-y">${escapeHtml(formatToLakhs(value))}</text>`);
    }
    for (let year = 0; year <= 10; year += 1) {
        const xPosition = x(year);
        grid.push(`<line x1="${xPosition}" x2="${xPosition}" y1="${top}" y2="${top + chartHeight}" class="chart-grid-line chart-grid-vertical"/>`);
        grid.push(`<text x="${xPosition}" y="${height - 32}" class="chart-axis-label chart-axis-label-x">${year}</text>`);
    }
    const points = rows.map((row) => {
        const tip = escapeHtml(
            `Year ${row.year}|Absstem PSA: ${formatIndianCurrency(row.absstemCost)}|Absstem PSA + Deoxo: ${formatIndianCurrency(row.competitionCost)}|Cumulative Savings: ${formatIndianCurrency(row.savings)}`
        );
        return `<circle tabindex="0" cx="${x(row.year)}" cy="${y(row.absstemCost)}" r="4" class="chart-point chart-point-blue" data-deoxo-tip="${tip}"/><circle tabindex="0" cx="${x(row.year)}" cy="${y(row.competitionCost)}" r="4" class="chart-point chart-point-green" data-deoxo-tip="${tip}"/>`;
    }).join('');
    return `<svg viewBox="0 0 ${width} ${height}" class="roi-deoxo-chart roi-deoxo-line-chart" data-deoxo-chart="${chartId}" role="img" aria-label="10-Year Cumulative Cost Projection"><g>${grid.join('')}</g><line x1="${left}" x2="${left}" y1="${top}" y2="${top + chartHeight}" class="chart-axis-line"/><line x1="${left}" x2="${width - right}" y1="${top + chartHeight}" y2="${top + chartHeight}" class="chart-axis-line"/><path d="${path('absstemCost')}" class="chart-series-blue"/><path d="${path('competitionCost')}" class="chart-series-green"/>${points}<text x="${width / 2}" y="${height - 8}" class="chart-axis-title">Year</text></svg>`;
}

function powerChart(psaPower, deoxoPower, psaColorClass = 'chart-bar-green', deoxoColorClass = 'chart-bar-blue') {
    const width = 640;
    const height = 320;
    const left = 58;
    const right = 22;
    const top = 24;
    const bottom = 68;
    const chartHeight = height - top - bottom;
    const axisMax = Math.max(200, Math.ceil(Math.max(psaPower, deoxoPower) / 50) * 50);
    const y = (value) => top + chartHeight - (value / axisMax) * chartHeight;
    const grid = [];
    for (let value = 0; value <= axisMax; value += 50) {
        const yPosition = y(value);
        grid.push(`<line x1="${left}" x2="${width - right}" y1="${yPosition}" y2="${yPosition}" class="chart-grid-line"/>`);
        grid.push(`<text x="${left - 10}" y="${yPosition + 5}" class="chart-axis-label chart-axis-label-y">${value}</text>`);
    }
    const bar = (xPos, value, className, label) => {
        const h = Math.max(0, y(0) - y(value));
        const tip = escapeHtml(`${label}|Input Power: ${formatNumber(value)} kW`);
        return `<rect tabindex="0" x="${xPos}" y="${y(value)}" width="120" height="${h}" rx="10" class="${className}" data-deoxo-tip="${tip}"/>`;
    };
    return `<svg viewBox="0 0 ${width} ${height}" class="roi-deoxo-chart roi-deoxo-power-chart" role="img" aria-label="Total Input Power Comparison (kW)"><g>${grid.join('')}</g><line x1="${left}" x2="${left}" y1="${top}" y2="${top + chartHeight}" class="chart-axis-line"/><line x1="${left}" x2="${width - right}" y1="${top + chartHeight}" y2="${top + chartHeight}" class="chart-axis-line"/>${bar(150, psaPower, psaColorClass, 'Absstem PSA')}${bar(370, deoxoPower, deoxoColorClass, 'Absstem PSA + Deoxo')}<text x="210" y="${height - 38}" class="chart-axis-label chart-bar-label">Absstem PSA</text><text x="430" y="${height - 38}" class="chart-axis-label chart-bar-label">Absstem PSA + Deoxo</text></svg>`;
}

function updateDeoxoReport(root, operationalParams, data) {
    const report = root.querySelector('.roi-print-report');
    if (!report) return;
    const { psa, deoxo, comparison } = data;
    const roiPct = comparison.roiPercentage !== null && comparison.roiPercentage !== undefined
        ? `${Number(comparison.roiPercentage).toFixed(1)}%` : 'N/A';
    const paybackText = comparison.paybackMonths !== null && comparison.paybackMonths !== undefined
        ? `${Number(comparison.paybackMonths).toFixed(1)} months` : 'N/A';

    const crackerCardRow = deoxo.reagentType === 'ammonia'
        ? `<div><span>Ammonia Cracker Power</span><strong>${formatNumber(deoxo.ammoniaCrackerPower ?? 0, 2)} kW</strong></div>` : '';
    const reagentReportUnit = deoxo.reagentType === 'hydrogen' ? 'Nm³/hr' : 'kg/hr';

    report.querySelector('[data-report-slot="page-1"]').innerHTML = `
        <div class="roi-report-section-box roi-avoid-break">
            <h3>Input Parameters</h3>
            <div class="roi-report-grid-3">
                <div class="roi-report-kpi"><div class="roi-report-kpi__label" style="color:#6b7280;">Required Flow (Nm³/hr)</div><div class="roi-report-kpi__value" style="font-size:1.25rem;color:#111827;">${formatNumber(operationalParams.flowRequired, 0)}</div></div>
                <div class="roi-report-kpi"><div class="roi-report-kpi__label" style="color:#6b7280;">Power Cost (Rs/kWh)</div><div class="roi-report-kpi__value" style="font-size:1.25rem;color:#111827;">${formatNumber(operationalParams.powerCostPerUnit, 2)}</div></div>
                <div class="roi-report-kpi"><div class="roi-report-kpi__label" style="color:#6b7280;">Annual Operating Hours</div><div class="roi-report-kpi__value" style="font-size:1.25rem;color:#111827;">${formatNumber(operationalParams.totalRunningHours, 0)}</div></div>
            </div>
        </div>
        <div class="roi-report-grid-2 roi-avoid-break">
            <section class="roi-deoxo-card blue-card">
                <h3 style="color:#1e40af;">Absstem PSA System</h3>
                <div class="roi-cost-list">
                    <div><span>Available Nitrogen Flow</span><strong>${formatNumber(psa.nitrogenSupply)} Nm³/hr</strong></div>
                    <div><span>Compressor Power</span><strong>${formatNumber(psa.compressorKW)} kW</strong></div>
                    <div><span>Utilization Factor</span><strong>${formatLoadFactor(psa.utilizationFactor)}</strong></div>
                    <div><span>Total Input Power</span><strong>${formatNumber(psa.totalInputPower)} kW</strong></div>
                    <div><span>Specific Power</span><strong>${formatNumber(psa.specificPower, 3)} kW/Nm³</strong></div>
                    <div><span>Plant Cost</span><strong>${formatIndianCurrency(psa.plantCost)}</strong></div>
                    <div><span>Annual Power Cost</span><strong>${formatIndianCurrency(psa.annualPowerCost)}</strong></div>
                    <div class="roi-cost-total"><span>10-Year Lifecycle Cost</span><strong>${formatIndianCurrency(psa.tenYearCost)}</strong></div>
                </div>
            </section>
            <section class="roi-deoxo-card green-card">
                <h3 style="color:#065f46;">Absstem PSA + Deoxo</h3>
                <div class="roi-cost-list">
                    <div><span>Required Purity</span><strong>${escapeHtml(deoxo.requiredPurity)}%</strong></div>
                    <div><span>Selected Flow</span><strong>${formatNumber(deoxo.deoxoFlow)} Nm³/hr</strong></div>
                    <div><span>Reagent Type</span><strong>${deoxo.reagentType === 'hydrogen' ? 'Hydrogen' : 'Ammonia'}</strong></div>
                    <div><span>Reagent Consumption</span><strong>${formatNumber(deoxo.consumptionKgHr, 2)} ${reagentReportUnit}</strong></div>
                    <div><span>Cooling Water Flow</span><strong>${formatNumber(deoxo.coolingWaterFlow, 2)} m³/hr</strong></div>
                    ${crackerCardRow}
                    <div><span>Total Input Power</span><strong>${formatNumber(deoxo.totalInputPower)} kW</strong></div>
                    <div><span>Specific Power</span><strong>${formatNumber(deoxo.specificPower, 3)} kW/Nm³</strong></div>
                    <div><span>Plant Cost</span><strong>${formatIndianCurrency(deoxo.plantCost)}</strong></div>
                    <div><span>PSA Annual Power Cost</span><strong>${formatIndianCurrency(deoxo.annualPowerCost)}</strong></div>
                    <div><span>Deoxo Annual Utility Cost</span><strong>${formatIndianCurrency(deoxo.annualConsumableCost)}</strong></div>
                    <div class="roi-cost-total"><span>10-Year Lifecycle Cost</span><strong>${formatIndianCurrency(deoxo.tenYearCost)}</strong></div>
                </div>
            </section>
        </div>
    `;

    report.querySelector('[data-report-slot="page-2"]').innerHTML = `
        <div class="roi-report-banner roi-avoid-break">
            <h2 class="roi-report-banner__title"><span class="roi-report-step-badge">2</span>Savings Analysis</h2>
            <div class="roi-report-grid-3">
                <div class="roi-report-kpi roi-report-kpi--green"><div class="roi-report-kpi__value">${formatIndianCurrency(comparison.annualSavings)}</div><div class="roi-report-kpi__label">Annual Operating Cost Savings</div></div>
                <div class="roi-report-kpi roi-report-kpi--blue"><div class="roi-report-kpi__value">${formatIndianCurrency(comparison.totalSavings)}</div><div class="roi-report-kpi__label">Total 10-Year Lifecycle Savings</div></div>
                <div class="roi-report-kpi roi-report-kpi--purple"><div class="roi-report-kpi__value">${escapeHtml(roiPct)}</div><div class="roi-report-kpi__label">Return on Investment (ROI)</div><div class="roi-report-kpi__sub">${paybackText !== 'N/A' ? `Payback in ${escapeHtml(paybackText)}` : 'Payback unavailable'}</div></div>
            </div>
        </div>
        <div class="roi-report-section-box roi-avoid-break">
            <h3>10-Year Cumulative Cost Projection</h3>
            ${lineChart(comparison.yearlyData, 'report-line')}
            <div class="roi-legend"><i class="blue"></i> Absstem PSA &nbsp; <i class="green"></i> Absstem PSA + Deoxo</div>
        </div>
        <div class="roi-report-section-box roi-avoid-break">
            <h3>Total Input Power Comparison (kW)</h3>
            ${powerChart(psa.totalInputPower, deoxo.totalInputPower, 'chart-bar-blue', 'chart-bar-green')}
            <div class="roi-legend"><i class="blue"></i> Absstem PSA &nbsp; <i class="green"></i> Absstem PSA + Deoxo</div>
        </div>
    `;

    const rows1to10 = comparison.yearlyData.filter((row) => row.year >= 1 && row.year <= 10);
    report.querySelector('[data-report-slot="page-3"]').innerHTML = `
        <div class="roi-report-banner roi-report-banner--indigo roi-avoid-break">
            <h2 class="roi-report-banner__title"><span class="roi-report-step-badge roi-report-step-badge--indigo">3</span>Business Case &amp; Recommendation</h2>
            <div class="roi-report-prose">
                <p>This comparison shows the lifecycle impact of upgrading from a standalone Absstem PSA system to an Absstem PSA system with Deoxo. The projected annual operating-cost difference is <strong style="color:#15803d;">${formatIndianCurrency(comparison.annualSavings)}</strong>, with a 10-year cumulative savings impact of <strong style="color:#15803d;">${formatIndianCurrency(comparison.totalSavings)}</strong>. The calculated payback period is <strong style="color:#6d28d9;">${escapeHtml(paybackText)}</strong>, with an ROI of <strong style="color:#6d28d9;">${escapeHtml(roiPct)}</strong>.</p>
                <p>Beyond direct operating cost, the Deoxo-integrated option changes the total input power requirement to <strong style="color:#1d4ed8;">${formatNumber(deoxo.totalInputPower)} kW</strong> and adds reagent plus utility costs that should be weighed against purity requirements and downstream process needs.</p>
                <p><strong>Recommendation: Use the standalone Absstem PSA system when the required purity can be met without Deoxo. Choose PSA + Deoxo when the higher final purity justifies the additional lifecycle cost and utility consumption.</strong></p>
            </div>
        </div>
        <div class="roi-report-section-box roi-avoid-break">
            <h3>10-Year Cumulative Savings</h3>
            <table class="roi-report-table">
                <thead><tr><th>Year</th><th>PSA+Deoxo Cost</th><th>Only PSA Cost</th><th>Cumulative Savings</th></tr></thead>
                <tbody>
                    ${rows1to10.map((row) => `
                        <tr>
                            <td>Year ${row.year}</td>
                            <td>${formatIndianCurrency(row.competitionCost)}</td>
                            <td>${formatIndianCurrency(row.absstemCost)}</td>
                            <td style="color:#059669;font-weight:600;">${formatIndianCurrency(row.savings)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

export function initPsaVsPsaDeoxo(root) {
    if (!root) return;
    const form = root.querySelector('form');
    const results = root.querySelector('[data-deoxo-results]');
    const field = (name) => form.elements[name];
    const nitrogenRows = window.ROI_GAS_CATALOG?.nitrogen || [];
    const compressors = window.ROI_GAS_CATALOG?.compressors || [];
    const deoxoCatalog = window.ROI_DEOXO_CATALOG || { hydrogen: [], ammonia: [] };

    const getModelByFlow = (purity, flowVal) => nitrogenRows.find((item) => String(item.purity) === purity && String(item.flow) === String(flowVal));
    const suitableCompressors = (air) => compressors.filter((item) => item.airFlow >= air).sort((a, b) => a.airFlow - b.airFlow);
    const specificationMarkup = (item, compressor, annualPowerCost = 0) => `
        <h4>Selected PSA Model Specifications</h4>
        <div class="roi-deoxo-metrics roi-deoxo-metrics-4">
            <span>Available Nitrogen Flow<b>${formatNumber(item.flow)} Nm³/hr</b></span>
            <span>Required Air Flow<b>${formatNumber(item.airRequirement, 0)} CFM</b></span>
            <span>Compressor Power<b>${formatNumber(compressor.kw)} kW</b></span>
            <span>Annual Power Cost<b>${formatIndianCurrency(annualPowerCost)}</b></span>
        </div>
    `;

    const renderDeoxoConsumableBoxes = () => {
        const reagentType = field('reagentType').value === 'ammonia' ? 'ammonia' : 'hydrogen';
        const dataset = reagentType === 'ammonia' ? deoxoCatalog.ammonia : deoxoCatalog.hydrogen;
        const selectedFlow = field('selectedDeoxoFlow').value;
        const item = dataset.find((entry) => String(entry.flow) === String(selectedFlow));
        const boxHost = root.querySelector('[data-deoxo-consumable-specs]');
        if (!boxHost || !item) return;
        const consLabel = reagentType === 'hydrogen' ? 'Hydrogen Consumption' : 'Ammonia Consumption';
        const consValue = reagentType === 'hydrogen'
            ? `${formatNumber(item.hydrogenConsumptionKgHr ?? 0, 2)} m³/hr`
            : `${formatNumber(item.ammoniaConsumptionKgHr ?? 0, 2)} kg/hr`;
        const crackerBox = reagentType === 'ammonia'
            ? `<span>Ammonia Cracker Power<b>${formatNumber(item.ammoniaCrackerPower ?? 0, 2)} kW</b></span>` : '';
        boxHost.innerHTML = `
            <div class="roi-deoxo-metrics ${reagentType === 'ammonia' ? 'roi-deoxo-metrics-4' : ''}">
                <span>${consLabel}<b>${consValue}</b></span>
                <span>Cooling Water Flow<b>${formatNumber(item.coolingWaterFlow, 2)} m³/hr</b></span>
                <span>Dryer Heater Power<b>${formatNumber(item.dryerHeaterPower, 2)} kW</b></span>
                ${crackerBox}
            </div>
        `;
    };

    const syncDeoxoDataDropdown = () => {
        const psaFlowNum = Number(field('psaFlow').value || 304);
        const reagentType = field('reagentType').value === 'ammonia' ? 'ammonia' : 'hydrogen';
        const dataset = reagentType === 'ammonia' ? deoxoCatalog.ammonia : deoxoCatalog.hydrogen;
        const autoDeoxoDataFlow = getDeoxoDataFlowForPsaFlow(psaFlowNum, dataset);
        field('selectedDeoxoFlow').innerHTML = dataset.map((item) => `<option value="${item.flow}">${item.flow} Nm³/hr</option>`).join('');
        field('selectedDeoxoFlow').value = autoDeoxoDataFlow;
        const costLabel = root.querySelector('[data-deoxo-reagent-cost-label]');
        if (costLabel) {
            costLabel.textContent = reagentType === 'hydrogen' ? 'Hydrogen Cost (₹/m³)' : 'Ammonia Cost (₹/kg)';
        }
        renderDeoxoConsumableBoxes();
    };

    const populate = () => {
        const required = Math.max(1, Number(field('flowRequired').value) || 300);
        const psaFlowVal = getAutoSelectedPsaFlow(required, nitrogenRows);
        const psaModel = getModelByFlow('99.999', psaFlowVal);
        const deoxoFlowVal = getDeoxoPsaFlowForPsaFlow(Number(psaFlowVal), nitrogenRows);
        const deoxoModel = getModelByFlow('99.5', deoxoFlowVal);

        const psaOpts = nitrogenRows.filter((i) => Number(i.purity) === 99.999).sort((a, b) => a.flow - b.flow);
        const deoxoOpts = nitrogenRows.filter((i) => Number(i.purity) === 99.5).sort((a, b) => a.flow - b.flow);

        field('psaFlow').innerHTML = psaOpts.map((i) => `<option value="${i.flow}">${i.flow} Nm³/hr</option>`).join('');
        field('psaFlow').value = psaFlowVal;
        field('deoxoFlow').innerHTML = deoxoOpts.map((i) => `<option value="${i.flow}">${i.flow} Nm³/hr</option>`).join('');
        field('deoxoFlow').value = deoxoFlowVal;

        const psaCompressors = psaModel ? suitableCompressors(psaModel.airRequirement) : [];
        const deoxoCompressors = deoxoModel ? suitableCompressors(deoxoModel.airRequirement) : [];
        field('psaCompressor').innerHTML = psaCompressors.map((item) => `<option value="${item.kw}-${item.airFlow}">${item.kw} kW - ${item.airFlow} CFM</option>`).join('');
        field('deoxoCompressor').innerHTML = deoxoCompressors.map((item) => `<option value="${item.kw}-${item.airFlow}">${item.kw} kW - ${item.airFlow} CFM</option>`).join('');

        syncDeoxoDataDropdown();

        if (psaModel && psaCompressors[0]) {
            root.querySelector('[data-psa-specs]').innerHTML = specificationMarkup(psaModel, psaCompressors[0]);
        }
        if (deoxoModel && deoxoCompressors[0]) {
            root.querySelector('[data-deoxo-specs]').innerHTML = specificationMarkup(deoxoModel, deoxoCompressors[0]);
        }
        calculate();
    };

    const buildPayload = () => ({
        flowRequired: field('flowRequired').value,
        powerCostPerUnit: field('powerCostPerUnit').value,
        totalRunningHours: field('totalRunningHours').value,
        psaFlow: field('psaFlow').value,
        psaUtilizationFactor: field('psaUtilizationFactor').value,
        psaCompressor: field('psaCompressor').value,
        psaPlantCost: field('psaPlantCost').value,
        deoxoFlow: field('deoxoFlow').value,
        deoxoUtilizationFactor: field('deoxoUtilizationFactor').value,
        deoxoCompressor: field('deoxoCompressor').value,
        reagentType: field('reagentType').value,
        reagentCostPerKg: field('reagentCostPerKg').value,
        waterCostPerM3: field('waterCostPerM3').value,
        selectedDeoxoFlow: field('selectedDeoxoFlow').value,
        deoxoPlantCost: field('deoxoPlantCost').value,
    });

    const calculate = () => {
        const payload = buildPayload();
        return fetch(resolveApiUrl(root, 'calculate-deoxo.php'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        })
            .then((response) => response.json())
            .then((json) => {
                if (!json.ok) throw new Error(json.error);
                render(payload, json.results);
            })
            .catch((error) => {
                results.innerHTML = `<div class="roi-error">${escapeHtml(error.message)}</div>`;
            });
    };

    const render = (payload, data) => {
        const { psa, deoxo, comparison } = data;
        const roiPct = comparison.roiPercentage !== null && comparison.roiPercentage !== undefined
            ? `${Number(comparison.roiPercentage).toFixed(1)}%` : 'N/A';
        const paybackStr = comparison.paybackMonths !== null && comparison.paybackMonths !== undefined
            ? `Payback in ${Number(comparison.paybackMonths).toFixed(1)} months` : 'Payback unavailable';

        const rowsHtml = (values) => values.map(([label, value]) => `<p><span>${escapeHtml(label)}</span><b>${escapeHtml(value)}</b></p>`).join('');

        root.querySelector('[data-psa-specs]').innerHTML = specificationMarkup(
            { flow: psa.flow, airRequirement: psa.airRequirement },
            { kw: psa.compressorKW },
            psa.annualPowerCost
        );
        root.querySelector('[data-deoxo-specs]').innerHTML = specificationMarkup(
            { flow: deoxo.flow, airRequirement: deoxo.airRequirement },
            { kw: deoxo.compressorKW },
            deoxo.annualPowerCost
        );

        const deoxoCardRows = [
            ['Required Purity', `${deoxo.requiredPurity}%`],
            ['Selected Flow', `${formatNumber(deoxo.deoxoFlow)} Nm³/hr`],
            ['Reagent Type', deoxo.reagentType === 'hydrogen' ? 'Hydrogen' : 'Ammonia'],
            ['Reagent Consumption', `${formatNumber(deoxo.consumptionKgHr, 2)} ${deoxo.reagentType === 'hydrogen' ? 'm³/hr' : 'kg/hr'}`],
            ['Cooling Water Flow', `${formatNumber(deoxo.coolingWaterFlow, 2)} m³/hr`],
            ...(deoxo.reagentType === 'ammonia'
                ? [['Ammonia Cracker Power', `${formatNumber(deoxo.ammoniaCrackerPower ?? 0, 2)} kW`]]
                : []),
            ['Total Input Power', `${formatNumber(deoxo.totalInputPower)} kW`],
            ['Specific Power', `${formatNumber(deoxo.specificPower, 3)} kW/Nm³`],
            ['Plant Cost', formatIndianCurrency(deoxo.plantCost)],
            ['PSA Annual Power Cost', formatIndianCurrency(deoxo.annualPowerCost)],
            ['Deoxo Annual Utility Cost', formatIndianCurrency(deoxo.annualConsumableCost)],
        ];

        results.innerHTML = `
            <div class="roi-deoxo-summary">
                <div class="roi-deoxo-card blue-card">
                    <h3 style="color:#1e40af;">Absstem PSA System</h3>
                    ${rowsHtml([
                        ['Available Nitrogen Flow', `${formatNumber(psa.flow)} Nm³/hr`],
                        ['Compressor Power', `${formatNumber(psa.compressorKW)} kW`],
                        ['Utilization Factor', formatLoadFactor(psa.utilizationFactor)],
                        ['Total Input Power', `${formatNumber(psa.totalInputPower)} kW`],
                        ['Specific Power', `${formatNumber(psa.specificPower, 3)} kW/Nm³`],
                        ['Plant Cost', formatIndianCurrency(psa.plantCost)],
                        ['Annual Power Cost', formatIndianCurrency(psa.annualPowerCost)],
                    ])}
                    <strong><span>10-Year Lifecycle Cost</span><b>${formatIndianCurrency(psa.tenYearCost)}</b></strong>
                </div>
                <div class="roi-deoxo-card green-card">
                    <h3 style="color:#065f46;">Absstem PSA + Deoxo</h3>
                    ${rowsHtml(deoxoCardRows)}
                    <strong><span>10-Year Lifecycle Cost</span><b>${formatIndianCurrency(deoxo.tenYearCost)}</b></strong>
                </div>
            </div>

            <div class="roi-deoxo-card savings">
                <h3 style="color:#065f46;">Savings Analysis</h3>
                <div class="roi-deoxo-metrics">
                    <span>Annual Operating Cost Savings<b>${formatIndianCurrency(comparison.annualSavings)}</b></span>
                    <span>Total 10-Year Lifecycle Savings<b>${formatIndianCurrency(comparison.totalSavings)}</b></span>
                    <span>Return on Investment (ROI)<b>${escapeHtml(roiPct)}</b></span>
                </div>
                <div style="margin-top:12px;font-size:14px;color:#6d28d9;">${escapeHtml(paybackStr)}</div>
            </div>

            <div class="roi-deoxo-chart-grid">
                <div class="roi-deoxo-card">
                    <h3>10-Year Cumulative Cost Projection</h3>
                    <div class="roi-chart-wrap"><svg data-deoxo-chart="screen-line" role="img" aria-label="10-Year Cumulative Cost Projection"></svg></div>
                    <div class="roi-legend"><i class="blue"></i> Absstem PSA &nbsp; <i class="green"></i> Absstem PSA + Deoxo</div>
                </div>
                <div class="roi-deoxo-card">
                    <h3>Total Input Power Comparison (kW)</h3>
                    <div class="roi-chart-wrap"><svg data-deoxo-chart="screen-power" role="img" aria-label="Total Input Power Comparison (kW)"></svg></div>
                    <div class="roi-legend"><i class="green"></i> Absstem PSA &nbsp; <i class="blue"></i> Absstem PSA + Deoxo</div>
                </div>
            </div>

            <div class="roi-deoxo-card">
                <h3>10-Year Cumulative Savings</h3>
                <div class="roi-table-wrap">
                    <table>
                        <thead><tr><th>Year</th><th>PSA+Deoxo Cost</th><th>Only PSA Cost</th><th>Cumulative Savings</th></tr></thead>
                        <tbody>
                            ${comparison.yearlyData.slice(1).map((row) => `
                                <tr>
                                    <td>Year ${row.year}</td>
                                    <td>${formatIndianCurrency(row.competitionCost)}</td>
                                    <td>${formatIndianCurrency(row.absstemCost)}</td>
                                    <td class="green-text">${formatIndianCurrency(row.savings)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        renderLineChart(results.querySelector('[data-deoxo-chart="screen-line"]'), {
            height: 400,
            startAtZero: true,
            xAxisLabel: 'Year',
            labels: comparison.yearlyData.map((row) => String(row.year)),
            series: [
                { name: 'Absstem PSA', color: '#2563eb', strokeWidth: 3, values: comparison.yearlyData.map((row) => Number(row.absstemCost || 0)) },
                { name: 'Absstem PSA + Deoxo', color: '#10b981', strokeWidth: 3, values: comparison.yearlyData.map((row) => Number(row.competitionCost || 0)) },
            ],
            yFormatter: formatToLakhs,
            headroom: 1.12,
            dotRadius: 3.5,
            tooltipBuilder: (i) => {
                const row = comparison.yearlyData[i];
                return {
                    header: `Year ${row.year}`,
                    rows: [
                        { name: 'Absstem PSA', color: '#2563eb', value: formatIndianCurrency(row.absstemCost) },
                        { name: 'Absstem PSA + Deoxo', color: '#10b981', value: formatIndianCurrency(row.competitionCost) },
                        { name: 'Cumulative Savings', color: '#059669', value: formatIndianCurrency(row.savings) },
                    ],
                };
            },
        });
        renderBarChart(results.querySelector('[data-deoxo-chart="screen-power"]'), {
            height: 400,
            categories: ['Absstem PSA', 'Absstem PSA + Deoxo'],
            series: [
                {
                    name: 'Input Power',
                    color: (idx) => (idx === 0 ? '#10b981' : '#2563eb'),
                    values: [Number(psa.totalInputPower || 0), Number(deoxo.totalInputPower || 0)],
                },
            ],
            yFormatter: (v) => String(Math.round(v)),
            valueFormatter: (v) => `${formatNumber(v)} kW`,
            fixedStep: 50,
            minAxisMax: 200,
            barRadius: 12,
        });
        updateDeoxoReport(root, {
            flowRequired: Number(payload.flowRequired),
            powerCostPerUnit: Number(payload.powerCostPerUnit),
            totalRunningHours: Number(payload.totalRunningHours),
        }, data);
    };

    field('flowRequired').addEventListener('input', populate);
    field('flowRequired').addEventListener('change', populate);
    field('reagentType').addEventListener('change', () => {
        field('reagentCostPerKg').value = field('reagentType').value === 'ammonia' ? '60' : '100';
        syncDeoxoDataDropdown();
        calculate();
    });

    ['powerCostPerUnit', 'totalRunningHours', 'psaUtilizationFactor', 'psaCompressor', 'psaPlantCost', 'deoxoUtilizationFactor', 'deoxoCompressor', 'reagentCostPerKg', 'waterCostPerM3', 'deoxoPlantCost'].forEach((name) => {
        const el = field(name);
        if (!el) return;
        el.addEventListener('change', calculate);
        if (el.tagName === 'INPUT') el.addEventListener('input', calculate);
    });

    const deoxoPdfBtn = root.querySelector('[data-deoxo-pdf]');
    deoxoPdfBtn?.addEventListener('click', () => triggerPrintReport(root, {
        button: deoxoPdfBtn,
        tabName: 'PSA_Vs_PSA_DEOXO',
        getInputs: () => buildPayload(),
    }));
    populate();
}
