import {
    escapeHtml,
    formatAxisINRMixed,
    formatIndianCurrency,
    formatNumber,
} from '../shared/formatters.js';
import { triggerPrintReport } from '../shared/report.js';

const set = (root, key, value) => {
    const node = root.querySelector(`[data-any-result="${key}"]`);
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

function drawCostChart(svg, yearly) {
    if (!svg) return;
    const rows = yearly.filter((row) => row.year >= 0);
    const values = rows.flatMap((row) => [row.absstemCost, row.competitionCost]);
    const max = Math.max(1, ...values) * 1.1;
    const left = 56;
    const top = 20;
    const width = 380;
    const height = 156;
    const point = (value, index) => `${left + (index * width) / Math.max(1, rows.length - 1)},${top + ((max - value) * height) / max}`;
    const xTicks = rows.map((row, idx) => {
        if (idx % 2 !== 0 && idx !== rows.length - 1) return '';
        const xPos = left + (idx * width) / Math.max(1, rows.length - 1);
        return `<text x="${xPos}" y="207" text-anchor="middle">${row.year}</text>`;
    }).join('');

    svg.innerHTML = `<g class="roi-chart-grid">${[0, 1, 2, 3, 4].map((i) => {
        const y = top + (i * height) / 4;
        return `<line x1="${left}" x2="436" y1="${y}" y2="${y}"/><text x="50" y="${y + 4}" text-anchor="end">${escapeHtml(formatAxisINRMixed((max * (4 - i)) / 4))}</text>`;
    }).join('')}</g><polyline class="roi-line roi-line--green" points="${rows.map((row, i) => point(row.absstemCost, i)).join(' ')}"/><polyline class="roi-line roi-line--blue" points="${rows.map((row, i) => point(row.competitionCost, i)).join(' ')}"/>${rows.map((row, i) => {
        const [ax, ay] = point(row.absstemCost, i).split(',');
        const [cx, cy] = point(row.competitionCost, i).split(',');
        return `<circle tabindex="0" data-any-cost-index="${i}" data-series="absstem" class="roi-point roi-point--green" cx="${ax}" cy="${ay}" r="4"/><circle tabindex="0" data-any-cost-index="${i}" data-series="competition" class="roi-point roi-point--blue" cx="${cx}" cy="${cy}" r="4"/>`;
    }).join('')}${xTicks}<text x="${left + width / 2}" y="218" text-anchor="middle" font-size="10">Year</text>`;

    svg.querySelectorAll('[data-any-cost-index]').forEach((dot) => {
        const index = Number(dot.dataset.anyCostIndex);
        const enter = () => {
            dot.classList.add('is-hovered');
            const row = rows[index];
            tooltip(svg, Number(dot.getAttribute('cx')) + 8, 22, [
                `Year ${row.year}`,
                `Absstem: ${formatIndianCurrency(row.absstemCost)}`,
                `Competition: ${formatIndianCurrency(row.competitionCost)}`,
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

function drawPowerChart(svg, results) {
    if (!svg) return;
    const values = [Number(results.absstem.totalInputPower), Number(results.competition.totalInputPower)];
    const max = Math.max(1, ...values) * 1.2;
    const base = 182;
    const height = 156;
    const x = [145, 295];
    svg.innerHTML = `<g class="roi-chart-grid">${[0, 1, 2, 3, 4].map((i) => {
        const y = base - i * 39;
        return `<line x1="56" x2="436" y1="${y}" y2="${y}"/><text x="50" y="${y + 4}" text-anchor="end">${((max * i) / 4).toFixed(1)} kW</text>`;
    }).join('')}</g>${values.map((value, i) => {
        const h = Math.max(0, (value / max) * height);
        return `<rect tabindex="0" data-any-power-index="${i}" class="roi-bar ${i ? 'roi-bar--blue' : 'roi-bar--green'}" x="${x[i]}" y="${base - h}" width="46" height="${h}"/><text x="${x[i] + 23}" y="207" text-anchor="middle">${i ? 'Competition' : 'Absstem'}</text>`;
    }).join('')}`;

    svg.querySelectorAll('[data-any-power-index]').forEach((bar) => {
        const i = Number(bar.dataset.anyPowerIndex);
        const enter = () => {
            bar.classList.add('is-hovered');
            tooltip(svg, Number(bar.getAttribute('x')) + 38, 24, [
                i ? 'Competition' : 'Absstem',
                `Power: ${formatNumber(values[i])} kW`,
            ]);
        };
        const leave = () => {
            bar.classList.remove('is-hovered');
            hideTooltip(svg);
        };
        bar.addEventListener('mouseenter', enter);
        bar.addEventListener('focus', enter);
        bar.addEventListener('mouseleave', leave);
        bar.addEventListener('blur', leave);
    });
    svg.addEventListener('mouseleave', () => hideTooltip(svg));
}

function drawCostPie(svg, results) {
    if (!svg) return;
    const values = [Number(results.absstem.annualPowerCost), Number(results.competition.annualPowerCost)];
    const total = values.reduce((a, b) => a + b, 0);
    const radius = 64;
    const cx = 165;
    const cy = 104;
    let angle = -Math.PI / 2;
    const slice = (value, index) => {
        const next = angle + (total ? value / total : 0) * Math.PI * 2;
        const large = next - angle > Math.PI ? 1 : 0;
        const x1 = cx + radius * Math.cos(angle);
        const y1 = cy + radius * Math.sin(angle);
        const x2 = cx + radius * Math.cos(next);
        const y2 = cy + radius * Math.sin(next);
        const path = total && value ? `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2} Z` : '';
        angle = next;
        return `<path tabindex="0" data-any-pie-index="${index}" class="roi-pie roi-pie--${index ? 'blue' : 'green'}" d="${path}"/>`;
    };
    svg.innerHTML = `${values.map(slice).join('')}<text x="255" y="88" fill="#10b981" font-weight="600">Absstem: ${escapeHtml(formatAxisINRMixed(values[0]))}</text><text x="255" y="118" fill="#3b82f6" font-weight="600">Competition: ${escapeHtml(formatAxisINRMixed(values[1]))}</text>`;
    svg.querySelectorAll('[data-any-pie-index]').forEach((path) => {
        const i = Number(path.dataset.anyPieIndex);
        const enter = () => {
            path.classList.add('is-hovered');
            tooltip(svg, 230, 22, [
                i ? 'Competition' : 'Absstem',
                `Annual Power Cost: ${formatIndianCurrency(values[i])}`,
            ]);
        };
        const leave = () => {
            path.classList.remove('is-hovered');
            hideTooltip(svg);
        };
        path.addEventListener('mouseenter', enter);
        path.addEventListener('focus', enter);
        path.addEventListener('mouseleave', leave);
        path.addEventListener('blur', leave);
    });
    svg.addEventListener('mouseleave', () => hideTooltip(svg));
}

function updateGasLabels(root, gasType) {
    const gasName = gasType === 'oxygen' ? 'Oxygen' : 'Nitrogen';
    const purityLabel = root.querySelector('select[name="absstemPurity"]')?.closest('.roi-field')?.querySelector('.roi-field__label');
    if (purityLabel) purityLabel.textContent = `Required ${gasName} Purity`;
    const flowLabel = root.querySelector('select[name="absstemFlow"]')?.closest('.roi-field')?.querySelector('.roi-field__label');
    if (flowLabel) flowLabel.textContent = `Available ${gasName} Flow (Nm³/hr)`;
    const compFlowLabel = root.querySelector('input[name="competitionFlow"]')?.closest('.roi-field')?.querySelector('.roi-field__label');
    if (compFlowLabel) compFlowLabel.textContent = `Available ${gasName} Flow (Nm³/hr)`;
    const specLabel = root.querySelector('[data-any-spec-flow-label]');
    if (specLabel) specLabel.textContent = `Available ${gasName} Flow:`;
    root.querySelectorAll('[data-any-gas-supply-label]').forEach((el) => {
        el.textContent = `${gasName} Supply:`;
    });
    root.querySelectorAll('[data-any-avail-label]').forEach((el) => {
        el.textContent = `Available ${gasName} Flow:`;
    });
}

function updatePurityOptions(root, catalog) {
    const gas = root.querySelector('select[name="gasType"]').value;
    const puritySelect = root.querySelector('select[name="absstemPurity"]');
    const list = gas === 'oxygen' ? catalog.oxygenPurities : catalog.purities;
    const current = Number(puritySelect.value);
    puritySelect.innerHTML = list.map((p) => `<option value="${p}">${p}%</option>`).join('');
    if (list.includes(current)) {
        puritySelect.value = String(current);
    } else {
        puritySelect.value = gas === 'oxygen' ? '95' : '99.9';
    }
}

function updateFlowOptions(root, catalog) {
    const gas = root.querySelector('select[name="gasType"]').value;
    const purity = Number(root.querySelector('select[name="absstemPurity"]').value);
    const flow = root.querySelector('select[name="absstemFlow"]');
    const rows = (catalog[gas] || []).filter((item) => Number(item.purity) === purity);
    const current = flow.value;
    flow.innerHTML = '<option value="">Select Flow Rate</option>' + rows.map((item) => `<option value="${item.flow}" data-air-requirement="${item.airRequirement}">${item.flow} Nm³/hr</option>`).join('');
    if (rows.some((item) => String(item.flow) === current)) {
        flow.value = current;
    }
}

function syncCompressorOptions(root, catalog, preserveSelection = false) {
    const flowSelect = root.querySelector('select[name="absstemFlow"]');
    const compWrap = root.querySelector('[data-any-compressor-wrap]');
    const compSelect = root.querySelector('select[name="absstemCompressorSelect"]');
    const specsBox = root.querySelector('[data-any-specs]');
    const selectedOpt = flowSelect?.selectedOptions[0];
    const selectedFlow = Number(flowSelect?.value || 0);
    const airReq = Number(selectedOpt?.dataset.airRequirement || 0);

    if (!selectedFlow || !airReq) {
        if (compWrap) compWrap.hidden = true;
        if (specsBox) specsBox.hidden = true;
        if (compSelect) compSelect.innerHTML = '';
        return null;
    }

    const suitable = catalog.compressors
        .filter((item) => Number(item.airFlow) >= airReq)
        .sort((a, b) => a.airFlow - b.airFlow);

    if (compWrap) compWrap.hidden = suitable.length === 0;
    const prevValue = preserveSelection ? compSelect?.value : '';
    if (compSelect) {
        compSelect.innerHTML = suitable.map((c) => `<option value="${c.kw}-${c.airFlow}">${c.kw} kW - ${c.airFlow} CFM</option>`).join('');
        if (prevValue && suitable.some((c) => `${c.kw}-${c.airFlow}` === prevValue)) {
            compSelect.value = prevValue;
        }
    }

    const chosenKey = compSelect?.value || '';
    const compressor = suitable.find((c) => `${c.kw}-${c.airFlow}` === chosenKey) || suitable[0] || null;
    if (specsBox) specsBox.hidden = !compressor;
    root.querySelector('[data-any-derived="flow"]').textContent = `${selectedFlow} Nm³/hr`;
    root.querySelector('[data-any-derived="air-requirement"]').textContent = `${airReq} CFM`;
    root.querySelector('[data-any-derived="compressor-kw"]').textContent = compressor ? `${compressor.kw} kW` : '— kW';

    return { airReq, compressor };
}

function updateReport(root, payload, r) {
    const report = root.querySelector('.roi-print-report');
    if (!report) return;
    const gasName = payload.gasType === 'oxygen' ? 'Oxygen' : 'Nitrogen';
    const a = r.absstem;
    const c = r.competition;
    const cmp = r.comparison;
    const roiText = Number(cmp.roi) > 0 ? `${Number(cmp.roi).toFixed(1)} Years` : 'Immediate/N/A';
    const roiTextLower = Number(cmp.roi) > 0 ? `${Number(cmp.roi).toFixed(1)} years` : 'Immediate/N/A';

    report.querySelector('[data-report-slot="page-1"]').innerHTML = `
        <div class="roi-report-section-box roi-avoid-break">
            <h3>Input Parameters</h3>
            <div class="roi-report-kv-list">
                <div><span>Gas Type:</span><span>${escapeHtml(gasName)}</span></div>
                <div><span>Flow Required:</span><span>${escapeHtml(payload.flowRequired)} Nm³/hr</span></div>
                <div><span>Total Running Hours:</span><span>${escapeHtml(payload.totalRunningHours)} hrs/year</span></div>
                <div><span>Power Cost:</span><span>${escapeHtml(payload.powerCostPerUnit)} ₹/kWh</span></div>
                <div><span>Absstem Plant Cost:</span><span>${formatIndianCurrency(payload.absstemPlantCost)}</span></div>
                <div><span>Absstem Utilization:</span><span>${formatNumber(payload.absstemUtilization, 2)}</span></div>
                <div><span>Competition Flow:</span><span>${escapeHtml(payload.competitionFlow)} Nm³/hr</span></div>
                <div><span>Competition Compressor KW:</span><span>${escapeHtml(payload.competitionCompressorKW)} kW</span></div>
                <div><span>Competition Plant Cost:</span><span>${formatIndianCurrency(payload.competitionPlantCost)}</span></div>
                <div><span>Competition Specific Power:</span><span>${formatNumber(c.specificPower, 3)} kW/Nm³</span></div>
                <div><span>Competition Utilization:</span><span>${formatNumber(payload.competitionUtilization, 2)}</span></div>
            </div>
        </div>
        <div class="roi-report-grid-2 roi-avoid-break">
            <section class="roi-any-sys-card roi-any-sys-card--blue">
                <h4>Absstem System</h4>
                <div class="roi-cost-list">
                    <div><span>Available ${escapeHtml(gasName)} Flow:</span><strong>${formatNumber(a.nitrogenSupply)} Nm³/hr</strong></div>
                    <div><span>Compressor Power:</span><strong>${formatNumber(a.compressorKW)} kW</strong></div>
                    <div><span>Utilization Factor:</span><strong>${formatNumber(a.utilizationFactor, 2)}</strong></div>
                    <div><span>Total Input Power:</span><strong>${formatNumber(a.totalInputPower, 2)} kW</strong></div>
                    <div><span>Specific Power:</span><strong>${formatNumber(a.specificPower, 2)} kW/Nm³</strong></div>
                    <div><span>Plant Cost:</span><strong>${formatIndianCurrency(a.plantCost)}</strong></div>
                    <div><span>Annual Power Cost:</span><strong>${formatIndianCurrency(a.annualPowerCost)}</strong></div>
                    <div class="roi-cost-total"><span>10-Year Lifecycle Cost:</span><strong>${formatIndianCurrency(a.tenYearCost)}</strong></div>
                </div>
            </section>
            <section class="roi-any-sys-card roi-any-sys-card--orange">
                <h4>Competition System</h4>
                <div class="roi-cost-list">
                    <div><span>Available ${escapeHtml(gasName)} Flow:</span><strong>${formatNumber(c.flow)} Nm³/hr</strong></div>
                    <div><span>Compressor Power:</span><strong>${formatNumber(c.compressorKW)} kW</strong></div>
                    <div><span>Utilization Factor:</span><strong>${formatNumber(c.utilizationFactor, 2)}</strong></div>
                    <div><span>Total Input Power:</span><strong>${formatNumber(c.totalInputPower, 2)} kW</strong></div>
                    <div><span>Specific Power:</span><strong>${formatNumber(c.specificPower, 2)} kW/Nm³</strong></div>
                    <div><span>Plant Cost:</span><strong>${formatIndianCurrency(c.plantCost)}</strong></div>
                    <div><span>Annual Power Cost:</span><strong>${formatIndianCurrency(c.annualPowerCost)}</strong></div>
                    <div class="roi-cost-total"><span>10-Year Lifecycle Cost:</span><strong>${formatIndianCurrency(c.tenYearCost)}</strong></div>
                </div>
            </section>
        </div>
    `;

    // Static report charts
    const lineSvg = (() => {
        const w = 680, h = 250, l = 76, rPad = 24, t = 24, b = 42;
        const cw = w - l - rPad, ch = h - t - b;
        const rows = cmp.yearlyData || [];
        const max = Math.max(1, ...rows.flatMap((d) => [d.absstemCost, d.competitionCost])) * 1.1;
        const px = (i) => l + (i * cw) / Math.max(1, rows.length - 1);
        const py = (v) => t + ch - (v / max) * ch;
        const grid = [0, 1, 2, 3, 4].map((i) => {
            const y = t + (i * ch) / 4;
            return `<line x1="${l}" x2="${w - rPad}" y1="${y}" y2="${y}" stroke="#e5e7eb" stroke-dasharray="3,3"/><text x="${l - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#666">${escapeHtml(formatAxisINRMixed((max * (4 - i)) / 4))}</text>`;
        }).join('');
        const p1 = rows.map((d, i) => `${i ? 'L' : 'M'} ${px(i).toFixed(1)} ${py(d.absstemCost).toFixed(1)}`).join(' ');
        const p2 = rows.map((d, i) => `${i ? 'L' : 'M'} ${px(i).toFixed(1)} ${py(d.competitionCost).toFixed(1)}`).join(' ');
        return `<svg viewBox="0 0 ${w} ${h}" class="roi-report-svg">${grid}<line x1="${l}" y1="${t}" x2="${l}" y2="${t + ch}" stroke="#333"/><line x1="${l}" y1="${t + ch}" x2="${w - rPad}" y2="${t + ch}" stroke="#333"/><path d="${p1}" fill="none" stroke="#10B981" stroke-width="3"/><path d="${p2}" fill="none" stroke="#3B82F6" stroke-width="3"/>${rows.map((d, i) => `<circle cx="${px(i)}" cy="${py(d.absstemCost)}" r="3.5" fill="#10B981"/><circle cx="${px(i)}" cy="${py(d.competitionCost)}" r="3.5" fill="#3B82F6"/><text x="${px(i)}" y="${t + ch + 16}" text-anchor="middle" font-size="10" fill="#555">${d.year}</text>`).join('')}</svg>`;
    })();

    const barSvg = (() => {
        const w = 680, h = 210, l = 66, rPad = 24, t = 20, b = 38;
        const ch = h - t - b;
        const vals = [Number(a.totalInputPower), Number(c.totalInputPower)];
        const max = Math.max(1, ...vals) * 1.2;
        const py = (v) => t + ch - (v / max) * ch;
        const grid = [0, 1, 2, 3, 4].map((i) => {
            const y = t + (i * ch) / 4;
            return `<line x1="${l}" x2="${w - rPad}" y1="${y}" y2="${y}" stroke="#e5e7eb" stroke-dasharray="3,3"/><text x="${l - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#666">${((max * (4 - i)) / 4).toFixed(0)} kW</text>`;
        }).join('');
        return `<svg viewBox="0 0 ${w} ${h}" class="roi-report-svg">${grid}<line x1="${l}" y1="${t}" x2="${l}" y2="${t + ch}" stroke="#333"/><line x1="${l}" y1="${t + ch}" x2="${w - rPad}" y2="${t + ch}" stroke="#333"/><rect x="200" y="${py(vals[0])}" width="90" height="${Math.max(0, t + ch - py(vals[0]))}" fill="#10B981"/><rect x="400" y="${py(vals[1])}" width="90" height="${Math.max(0, t + ch - py(vals[1]))}" fill="#3B82F6"/><text x="245" y="${t + ch + 18}" text-anchor="middle" font-size="11" fill="#374151">Absstem</text><text x="445" y="${t + ch + 18}" text-anchor="middle" font-size="11" fill="#374151">Competition</text></svg>`;
    })();

    report.querySelector('[data-report-slot="page-2"]').innerHTML = `
        <div class="roi-report-banner roi-avoid-break">
            <h2 class="roi-report-banner__title"><span class="roi-report-step-badge">2</span>Financial Summary &amp; Investment Analysis</h2>
            <div class="roi-report-grid-3">
                <div class="roi-report-kpi roi-report-kpi--green"><div class="roi-report-kpi__value">${formatIndianCurrency(cmp.annualSavings)}</div><div class="roi-report-kpi__label">Estimated Annual Savings</div></div>
                <div class="roi-report-kpi roi-report-kpi--blue"><div class="roi-report-kpi__value">${formatIndianCurrency(cmp.totalSavings)}</div><div class="roi-report-kpi__label">Estimated 10-Year Savings</div></div>
                <div class="roi-report-kpi roi-report-kpi--purple"><div class="roi-report-kpi__value">${escapeHtml(roiText)}</div><div class="roi-report-kpi__label">Return on Investment (Payback)</div></div>
            </div>
        </div>
        <div class="roi-report-section-box roi-avoid-break">
            <h3>10-Year Cumulative Cost Projection</h3>
            ${lineSvg}
            <div class="roi-chart-legend"><span class="is-green">Absstem</span><span class="is-blue">Competition</span></div>
        </div>
        <div class="roi-report-section-box roi-avoid-break">
            <h3>Total Input Power Comparison (kW)</h3>
            ${barSvg}
        </div>
    `;

    const rows1to10 = (cmp.yearlyData || []).filter((row) => row.year >= 1 && row.year <= 10);
    report.querySelector('[data-report-slot="page-3"]').innerHTML = `
        <div class="roi-report-banner roi-report-banner--indigo roi-avoid-break">
            <h2 class="roi-report-banner__title"><span class="roi-report-step-badge roi-report-step-badge--indigo">3</span>Business Case &amp; Recommendation</h2>
            <div class="roi-report-prose">
                <p>Upgrading to an Absstem PSA system demonstrates clear economic and operational advantages over the competitor's setup. With projected annual savings of <strong style="color:#15803d;">${formatIndianCurrency(cmp.annualSavings)}</strong> and cumulative ten-year savings of <strong style="color:#15803d;">${formatIndianCurrency(cmp.totalSavings)}</strong>, the investment is supported by strong lifecycle economics.</p>
                <p>The indicated payback period of <strong style="color:#1d4ed8;">${escapeHtml(roiTextLower)}</strong> reflects efficient capital deployment. Beyond the financials, Absstem's integrated design reduces energy consumption, simplifies maintenance, and provides single-vendor accountability for reliability and support.</p>
                <p><strong>Recommendation: Proceed with the Absstem PSA solution to achieve immediate operational efficiency gains, reduce long-term OPEX, and ensure dependable performance under a unified support framework.</strong></p>
            </div>
        </div>
        <div class="roi-report-section-box roi-avoid-break">
            <h3>10-Year Cumulative Savings</h3>
            <table class="roi-report-table">
                <thead><tr><th>Year</th><th>Current System Cost</th><th>PSA System Cost</th><th>Cumulative Savings</th></tr></thead>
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

async function calculate(root, catalog, preserveCompressor = false) {
    const form = root.querySelector('[data-calculator-form]');
    const compMeta = syncCompressorOptions(root, catalog, preserveCompressor);
    const payload = Object.fromEntries([...form.querySelectorAll('[data-input]')].map((input) => [input.name, input.value]));

    if (compMeta?.compressor) {
        payload.absstemAirRequirement = String(compMeta.airReq);
        payload.absstemCompressorKW = String(compMeta.compressor.kw);
        payload.absstemCompressorAirFlow = String(compMeta.compressor.airFlow);
    } else {
        payload.absstemAirRequirement = '0';
        payload.absstemCompressorKW = '0';
        payload.absstemCompressorAirFlow = '0';
    }

    const response = await fetch('api/calculate-any-psa.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    const json = await response.json();
    if (!json.ok) throw new Error(json.error || 'Calculation failed');
    const r = json.results;
    const a = r.absstem;
    const c = r.competition;
    const cmp = r.comparison;
    const selectedFlow = Number(payload.absstemFlow || 0);

    set(root, 'absstem-model', selectedFlow ? `Model-${selectedFlow}` : '—');
    set(root, 'absstem-compressor', compMeta?.compressor ? `${formatNumber(compMeta.compressor.kw)} kW - ${formatNumber(compMeta.compressor.airFlow)} CFM` : '—');
    set(root, 'absstem-flow', `${formatNumber(a.nitrogenSupply)} Nm³/hr`);
    set(root, 'absstem-kw', `${formatNumber(a.compressorKW)} kW`);
    set(root, 'absstem-power', `${formatNumber(a.totalInputPower)} kW`);
    set(root, 'absstem-specific', `${formatNumber(a.specificPower, 3)} kW/Nm³`);
    set(root, 'absstem-utilization', formatNumber(a.utilizationFactor));
    set(root, 'absstem-annual-power', formatIndianCurrency(a.annualPowerCost));
    set(root, 'absstem-ten-year', formatIndianCurrency(a.tenYearCost));

    set(root, 'competition-flow', `${formatNumber(c.flow)} Nm³/hr`);
    set(root, 'competition-kw', `${formatNumber(c.compressorKW)} kW`);
    set(root, 'competition-power', `${formatNumber(c.totalInputPower)} kW`);
    set(root, 'competition-specific', `${formatNumber(c.specificPower, 3)} kW/Nm³`);
    set(root, 'competition-utilization', formatNumber(c.utilizationFactor));
    set(root, 'competition-annual-power', formatIndianCurrency(c.annualPowerCost));
    set(root, 'competition-ten-year', formatIndianCurrency(c.tenYearCost));

    const cmpPanel = root.querySelector('[data-any-comparison-panel]');
    if (cmpPanel) {
        cmpPanel.hidden = !r.modelSelected;
    }

    if (r.modelSelected) {
        set(root, 'cmp-absstem-flow', `${a.nitrogenSupply} Nm³/hr`);
        set(root, 'cmp-absstem-kw', `${a.compressorKW} kW`);
        set(root, 'cmp-absstem-util', Number(a.utilizationFactor).toFixed(2));
        set(root, 'cmp-absstem-power', `${Number(a.totalInputPower).toFixed(2)} kW`);
        set(root, 'cmp-absstem-specific', `${Number(a.specificPower).toFixed(2)} kW/Nm³`);
        set(root, 'cmp-absstem-cost', formatIndianCurrency(a.plantCost));
        set(root, 'cmp-absstem-annual', formatIndianCurrency(a.annualPowerCost));
        set(root, 'cmp-absstem-10yr', formatIndianCurrency(a.tenYearCost));

        set(root, 'cmp-comp-flow', `${c.flow} Nm³/hr`);
        set(root, 'cmp-comp-kw', `${c.compressorKW} kW`);
        set(root, 'cmp-comp-util', Number(c.utilizationFactor).toFixed(2));
        set(root, 'cmp-comp-power', `${Number(c.totalInputPower).toFixed(2)} kW`);
        set(root, 'cmp-comp-specific', `${Number(c.specificPower).toFixed(2)} kW/Nm³`);
        set(root, 'cmp-comp-cost', formatIndianCurrency(c.plantCost));
        set(root, 'cmp-comp-annual', formatIndianCurrency(c.annualPowerCost));
        set(root, 'cmp-comp-10yr', formatIndianCurrency(c.tenYearCost));

        set(root, 'annual-savings', formatIndianCurrency(cmp.annualSavings));
        set(root, 'total-savings', formatIndianCurrency(cmp.totalSavings));
        set(root, 'roi-years', Number(cmp.roi) > 0 ? `${Number(cmp.roi).toFixed(1)} Years` : 'Immediate/N/A');

        root.querySelectorAll('[data-any-year]').forEach((row) => {
            const year = cmp.yearlyData.find((item) => item.year === Number(row.dataset.anyYear));
            if (year) {
                row.querySelector('[data-any-competition]').textContent = formatIndianCurrency(year.competitionCost);
                row.querySelector('[data-any-absstem]').textContent = formatIndianCurrency(year.absstemCost);
                row.querySelector('[data-any-savings]').textContent = formatIndianCurrency(year.savings);
            }
        });

        drawCostChart(root.querySelector('[data-chart="any-psa-cost"]'), cmp.yearlyData);
        drawPowerChart(root.querySelector('[data-chart="any-psa-power"]'), r);
        drawCostPie(root.querySelector('[data-chart="any-psa-cost-pie"]'), r);
    }

    updateReport(root, payload, r);
}

export function initPsaVsAnyPsa(root) {
    if (!root) return;
    const catalog = JSON.parse(root.ownerDocument.querySelector('[data-any-psa-catalog]')?.textContent || '{"nitrogen":[],"oxygen":[],"compressors":[],"purities":[],"oxygenPurities":[]}');
    const safe = (preserveCompressor = false) => calculate(root, catalog, preserveCompressor).catch((error) => {
        const status = root.querySelector('[data-result-status]');
        if (status) status.textContent = error.message;
    });

    const gas = root.querySelector('select[name="gasType"]');
    const purity = root.querySelector('select[name="absstemPurity"]');
    const flow = root.querySelector('select[name="absstemFlow"]');
    const compressorSelect = root.querySelector('select[name="absstemCompressorSelect"]');

    gas?.addEventListener('change', () => {
        updateGasLabels(root, gas.value);
        updatePurityOptions(root, catalog);
        updateFlowOptions(root, catalog);
        safe(false);
    });

    purity?.addEventListener('change', () => {
        updateFlowOptions(root, catalog);
        safe(false);
    });

    flow?.addEventListener('change', () => safe(false));
    compressorSelect?.addEventListener('change', () => safe(true));

    root.querySelectorAll('[data-input]').forEach((input) => {
        if (input === gas || input === purity || input === flow) return;
        input.addEventListener('change', () => safe(true));
        if (input.tagName === 'INPUT' && input.type === 'number') {
            input.addEventListener('input', () => safe(true));
        }
    });

    root.querySelector('[data-download-pdf]')?.addEventListener('click', () => triggerPrintReport(root));
    updateGasLabels(root, gas?.value || 'nitrogen');
    updatePurityOptions(root, catalog);
    updateFlowOptions(root, catalog);
    safe(false);
}
