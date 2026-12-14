const money = n => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN') + '/-';
const number = (n, decimals = 2) => (Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
const safe = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));

function svgText(x, y, value, className = '') {
    return `<text x="${x}" y="${y}" class="${className}">${safe(value)}</text>`;
}

function lineChart(rows) {
    const width = 640;
    const height = 340;
    const left = 76;
    const right = 22;
    const top = 24;
    const bottom = 58;
    const chartWidth = width - left - right;
    const chartHeight = height - top - bottom;
    const maximum = Math.max(...rows.map(row => Math.max(row.absstemCost, row.competitionCost)), 1);
    const axisMax = Math.ceil(maximum / 40000000) * 40000000;
    const x = year => left + (year / 10) * chartWidth;
    const y = value => top + chartHeight - (value / axisMax) * chartHeight;
    const path = key => rows.map((row, index) => `${index ? 'L' : 'M'} ${x(row.year).toFixed(2)} ${y(row[key]).toFixed(2)}`).join(' ');
    const grid = [];
    for (let index = 0; index <= 4; index += 1) {
        const value = axisMax * index / 4;
        const yPosition = y(value);
        grid.push(`<line x1="${left}" x2="${width - right}" y1="${yPosition}" y2="${yPosition}" class="chart-grid-line"/>`);
        grid.push(svgText(left - 10, yPosition + 5, `₹${(value / 100000).toFixed(0)}L`, 'chart-axis-label chart-axis-label-y'));
    }
    for (let year = 0; year <= 10; year += 1) {
        const xPosition = x(year);
        grid.push(`<line x1="${xPosition}" x2="${xPosition}" y1="${top}" y2="${top + chartHeight}" class="chart-grid-line chart-grid-vertical"/>`);
        grid.push(svgText(xPosition, height - 32, String(year), 'chart-axis-label chart-axis-label-x'));
    }
    const points = rows.map(row => {
        const label = `Year ${row.year}<br>Absstem PSA: ${money(row.absstemCost)}<br>Absstem PSA + Deoxo: ${money(row.competitionCost)}<br>Cumulative savings: ${money(row.savings)}`;
        return `<circle cx="${x(row.year)}" cy="${y(row.absstemCost)}" r="4.5" class="chart-point chart-point-blue" data-label="${label}"/><circle cx="${x(row.year)}" cy="${y(row.competitionCost)}" r="4.5" class="chart-point chart-point-green" data-label="${label}"/>`;
    }).join('');
    return `<svg viewBox="0 0 ${width} ${height}" class="roi-deoxo-chart roi-deoxo-line-chart" role="img" aria-label="Ten-year cumulative cost projection"><g>${grid.join('')}</g><line x1="${left}" x2="${left}" y1="${top}" y2="${top + chartHeight}" class="chart-axis-line"/><line x1="${left}" x2="${width - right}" y1="${top + chartHeight}" y2="${top + chartHeight}" class="chart-axis-line"/><path d="${path('absstemCost')}" class="chart-series-blue"/><path d="${path('competitionCost')}" class="chart-series-green"/>${points}${svgText(width / 2, height - 8, 'Year', 'chart-axis-title')}</svg>`;
}

function powerChart(psaPower, deoxoPower) {
    const width = 640;
    const height = 320;
    const left = 58;
    const right = 22;
    const top = 24;
    const bottom = 68;
    const chartHeight = height - top - bottom;
    const axisMax = Math.max(200, Math.ceil(Math.max(psaPower, deoxoPower) / 50) * 50);
    const y = value => top + chartHeight - (value / axisMax) * chartHeight;
    const grid = [];
    for (let value = 0; value <= axisMax; value += 50) {
        const yPosition = y(value);
        grid.push(`<line x1="${left}" x2="${width - right}" y1="${yPosition}" y2="${yPosition}" class="chart-grid-line"/>`);
        grid.push(svgText(left - 10, yPosition + 5, String(value), 'chart-axis-label chart-axis-label-y'));
    }
    const bar = (x, value, className, label) => `<rect x="${x}" y="${y(value)}" width="120" height="${y(0) - y(value)}" rx="9" class="${className}" data-label="${label}<br>${number(value)} kW"/>`;
    return `<svg viewBox="0 0 ${width} ${height}" class="roi-deoxo-chart roi-deoxo-power-chart" role="img" aria-label="Total input power comparison"><g>${grid.join('')}</g><line x1="${left}" x2="${left}" y1="${top}" y2="${top + chartHeight}" class="chart-axis-line"/><line x1="${left}" x2="${width - right}" y1="${top + chartHeight}" y2="${top + chartHeight}" class="chart-axis-line"/>${bar(150, psaPower, 'chart-bar-blue', 'Absstem PSA')}${bar(370, deoxoPower, 'chart-bar-green', 'Absstem PSA + Deoxo')}${svgText(210, height - 38, 'Absstem PSA', 'chart-axis-label chart-bar-label')}${svgText(430, height - 38, 'Absstem PSA + Deoxo', 'chart-axis-label chart-bar-label')}</svg>`;
}

function initPsaVsPsaDeoxo(root) {
    const form = root.querySelector('form');
    const results = root.querySelector('[data-deoxo-results]');
    const field = name => form.elements[name];
    const model = (purity, required) => {
        const rows = window.ROI_GAS_CATALOG.nitrogen.filter(item => String(item.purity) === purity).sort((a, b) => a.flow - b.flow);
        return rows.find(item => item.flow >= required) || rows.at(-1);
    };
    const suitableCompressors = air => window.ROI_GAS_CATALOG.compressors.filter(item => item.airFlow >= air).sort((a, b) => a.airFlow - b.airFlow);
    const specificationMarkup = (item, compressor, annualPowerCost = 0) => `<h4>Selected PSA Model Specifications</h4><div class="roi-deoxo-metrics"><span>Available Flow<b>${number(item.flow)} Nm³/hr</b></span><span>Required Air Flow<b>${number(item.airRequirement, 0)} CFM</b></span><span>Compressor Power<b>${number(compressor.kw)} kW</b></span><span>Annual Power Cost<b>${money(annualPowerCost)}</b></span></div>`;

    const populate = () => {
        const required = Number(field('flowRequired').value) || 300;
        const psaModel = model('99.999', required);
        const deoxoModel = model('99.5', psaModel.flow);
        const psaCompressors = suitableCompressors(psaModel.airRequirement);
        const deoxoCompressors = suitableCompressors(deoxoModel.airRequirement);
        field('psaFlow').innerHTML = `<option value="${psaModel.flow}">${psaModel.flow} Nm³/hr</option>`;
        field('deoxoFlow').innerHTML = `<option value="${deoxoModel.flow}">${deoxoModel.flow} Nm³/hr</option>`;
        field('psaCompressor').innerHTML = psaCompressors.map(item => `<option value="${item.kw}-${item.airFlow}">${item.kw} kW - ${item.airFlow} CFM</option>`).join('');
        field('deoxoCompressor').innerHTML = deoxoCompressors.map(item => `<option value="${item.kw}-${item.airFlow}">${item.kw} kW - ${item.airFlow} CFM</option>`).join('');
        const deoxoFlows = [5, 10, 15, 20, 26, 31, 40, 50, 64, 75, 100, 130, 160, 182, 200, 267, 300, 330];
        const deoxoFlow = deoxoFlows.find(item => item >= required) || 330;
        field('selectedDeoxoFlow').innerHTML = `<option value="${deoxoFlow}">${deoxoFlow} Nm³/hr</option>`;
        root.querySelector('[data-psa-specs]').innerHTML = specificationMarkup(psaModel, psaCompressors[0]);
        root.querySelector('[data-deoxo-specs]').innerHTML = specificationMarkup(deoxoModel, deoxoCompressors[0]);
        calculate();
    };

    const calculate = () => fetch('api/calculate-deoxo.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) })
        .then(response => response.json()).then(payload => { if (!payload.ok) throw new Error(payload.error); render(payload.results); })
        .catch(error => { results.innerHTML = `<div class="roi-error">${safe(error.message)}</div>`; });

    const attachTooltips = () => root.querySelectorAll('[data-label]').forEach(element => {
        element.addEventListener('mouseenter', () => { const tooltip = document.createElement('div'); tooltip.className = 'roi-svg-tooltip'; tooltip.innerHTML = element.dataset.label; document.body.append(tooltip); element._tooltip = tooltip; });
        element.addEventListener('mousemove', event => { if (element._tooltip) { element._tooltip.style.left = `${event.clientX + 14}px`; element._tooltip.style.top = `${event.clientY + 14}px`; } });
        element.addEventListener('mouseleave', () => element._tooltip?.remove());
    });

    const render = data => {
        const psa = data.psa;
        const deoxo = data.deoxo;
        const comparison = data.comparison;
        const roi = comparison.annualSavings > 0 ? `${((comparison.annualSavings / deoxo.plantCost) * 100).toFixed(1)}%` : 'N/A';
        const rows = values => values.map(([label, value]) => `<p>${label}<b>${value}</b></p>`).join('');
        root.querySelector('[data-psa-specs]').innerHTML = specificationMarkup({ flow: psa.flow, airRequirement: psa.airRequirement }, { kw: psa.compressorKW }, psa.annualPowerCost);
        root.querySelector('[data-deoxo-specs]').innerHTML = specificationMarkup({ flow: deoxo.flow, airRequirement: deoxo.airRequirement }, { kw: deoxo.compressorKW }, deoxo.annualPowerCost);
        results.innerHTML = `<div class="roi-deoxo-summary"><div class="roi-deoxo-card blue-card"><h3>Absstem PSA System</h3>${rows([['Available Nitrogen Flow', `${number(psa.flow)} Nm³/hr`], ['Compressor Power', `${number(psa.compressorKW)} kW`], ['Utilization Factor', number(psa.utilizationFactor)], ['Total Input Power', `${number(psa.totalInputPower)} kW`], ['Specific Power', `${number(psa.specificPower, 3)} kW/Nm³`], ['Plant Cost', money(psa.plantCost)], ['Annual Power Cost', money(psa.annualPowerCost)]])}<strong>10-Year Lifecycle Cost <b>${money(psa.tenYearCost)}</b></strong></div><div class="roi-deoxo-card green-card"><h3>Absstem PSA + Deoxo</h3>${rows([['Required Purity', '99.999%'], ['Selected Flow', `${number(deoxo.deoxoFlow)} Nm³/hr`], ['Reagent Type', deoxo.reagentType === 'hydrogen' ? 'Hydrogen' : 'Ammonia'], ['Reagent Consumption', `${number(deoxo.consumptionKgHr)} ${deoxo.reagentType === 'hydrogen' ? 'm³/hr' : 'kg/hr'}`], ['Cooling Water Flow', `${number(deoxo.coolingWaterFlow)} m³/hr`], ['Total Input Power', `${number(deoxo.totalInputPower)} kW`], ['Specific Power', `${number(deoxo.specificPower, 3)} kW/Nm³`], ['Plant Cost', money(deoxo.plantCost)], ['PSA Annual Power Cost', money(deoxo.annualPowerCost)], ['Deoxo Annual Utility Cost', money(deoxo.annualConsumableCost)]])}<strong>10-Year Lifecycle Cost <b>${money(deoxo.tenYearCost)}</b></strong></div></div><div class="roi-deoxo-card savings"><h3>Savings Analysis</h3><div class="roi-deoxo-metrics"><span>Annual Operating Cost Savings<b>${money(comparison.annualSavings)}</b></span><span>Total 10-Year Lifecycle Savings<b>${money(comparison.totalSavings)}</b></span><span>Return on Investment (ROI)<b>${roi}</b></span></div><p>Payback in ${comparison.roiYears ? number(comparison.roiYears * 12, 1) : 'N/A'} months</p></div><div class="roi-deoxo-chart-grid"><div class="roi-deoxo-card"><h3>10-Year Cumulative Cost Projection</h3>${lineChart(comparison.yearlyData)}<div class="roi-legend"><i class="blue"></i> Absstem PSA <i class="green"></i> Absstem PSA + Deoxo</div></div><div class="roi-deoxo-card"><h3>Total Input Power Comparison (kW)</h3>${powerChart(psa.totalInputPower, deoxo.totalInputPower)}<div class="roi-legend"><i class="blue"></i> PSA <i class="green"></i> PSA + Deoxo</div></div></div><div class="roi-deoxo-card"><h3>10-Year Cumulative Savings</h3><div class="roi-table-wrap"><table><thead><tr><th>Year</th><th>PSA + Deoxo Cost</th><th>Only PSA Cost</th><th>Cumulative Savings</th></tr></thead><tbody>${comparison.yearlyData.slice(1).map(row => `<tr><td>Year ${row.year}</td><td>${money(row.competitionCost)}</td><td>${money(row.absstemCost)}</td><td class="green-text">${money(row.savings)}</td></tr>`).join('')}</tbody></table></div></div>`;
        attachTooltips();
    };

    form.addEventListener('input', calculate);
    field('flowRequired').addEventListener('change', populate);
    field('reagentType').addEventListener('change', () => { field('reagentCostPerKg').value = field('reagentType').value === 'ammonia' ? 60 : 100; calculate(); });
    root.querySelector('[data-deoxo-pdf]').addEventListener('click', () => window.print());
    populate();
}

export { initPsaVsPsaDeoxo };
