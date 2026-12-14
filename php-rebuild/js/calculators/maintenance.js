import {
    escapeHtml,
    fmtCost,
    fmtINR,
    fmtK,
    fmtLakh,
    formatNumber,
} from '../shared/formatters.js';
import { triggerPrintReport } from '../shared/report.js';

const UNIT_DISPLAY = { Nm3: 'Nm³', Sm3: 'Sm³', Liters: 'Liters', Kg: 'Kg' };

function svgTooltip(svg, x, y, lines) {
    let group = svg.querySelector('.roi-svg-tooltip');
    if (!group) {
        svg.insertAdjacentHTML('beforeend', '<g class="roi-svg-tooltip"><rect></rect><text></text></g>');
        group = svg.querySelector('.roi-svg-tooltip');
    }
    const text = group.querySelector('text');
    const width = Math.max(...lines.map((l) => l.length)) * 6.5 + 22;
    const clampedX = Math.max(10, Math.min(440 - width, x));
    text.innerHTML = lines.map((l, i) => `<tspan x="${clampedX + 10}" dy="${i ? 16 : 0}">${escapeHtml(l)}</tspan>`).join('');
    group.querySelector('rect').setAttribute('x', String(clampedX));
    group.querySelector('rect').setAttribute('y', String(y));
    group.querySelector('rect').setAttribute('width', String(width));
    group.querySelector('rect').setAttribute('height', String(lines.length * 16 + 12));
    text.setAttribute('x', String(clampedX + 10));
    text.setAttribute('y', String(y + 20));
    group.removeAttribute('hidden');
}

function hideSvgTooltip(svg) {
    svg?.querySelector('.roi-svg-tooltip')?.setAttribute('hidden', 'hidden');
}

function drawCmc1Bar(svg, chartData) {
    if (!svg) return;
    const vals = [Number(chartData[0]?.current || 0), Number(chartData[1]?.cmc || 0)];
    const max = Math.max(1, ...vals) * 1.15;
    const base = 182, height = 152, left = 64, right = 436;
    const x = [145, 295];
    svg.innerHTML = `<g class="roi-chart-grid">${[0, 1, 2, 3, 4].map((i) => {
        const y = base - (i * height) / 4;
        return `<line x1="${left}" x2="${right}" y1="${y}" y2="${y}"/><text x="${left - 8}" y="${y + 4}" text-anchor="end">${escapeHtml(fmtK((max * i) / 4))}</text>`;
    }).join('')}</g>${vals.map((val, i) => {
        const h = Math.max(0, (val / max) * height);
        const fill = i === 0 ? '#E24B4A' : '#3B6D11';
        const label = i === 0 ? 'Current Ad-hoc' : 'Under CMC';
        return `<rect tabindex="0" data-cmc1-bar="${i}" x="${x[i]}" y="${base - h}" width="56" height="${h}" rx="6" fill="${fill}" class="roi-bar"/><text x="${x[i] + 28}" y="206" text-anchor="middle">${label}</text>`;
    }).join('')}`;
    svg.querySelectorAll('[data-cmc1-bar]').forEach((bar) => {
        const i = Number(bar.dataset.cmc1Bar);
        const enter = () => svgTooltip(svg, Number(bar.getAttribute('x')) + 10, 22, [
            i === 0 ? 'Current ad-hoc cost' : 'Under CMC',
            fmtCost(vals[i]),
        ]);
        const leave = () => hideSvgTooltip(svg);
        bar.addEventListener('mouseenter', enter);
        bar.addEventListener('focus', enter);
        bar.addEventListener('mouseleave', leave);
        bar.addEventListener('blur', leave);
    });
    svg.addEventListener('mouseleave', () => hideSvgTooltip(svg));
}

function drawCmc1Line(svg, rows) {
    if (!svg || !rows.length) return;
    const max = Math.max(1, ...rows.flatMap((r) => [r.current, r.cmc])) * 1.1;
    const left = 64, right = 436, top = 22, height = 156, width = right - left;
    const px = (i) => left + (i * width) / Math.max(1, rows.length - 1);
    const py = (v) => top + height - (v / max) * height;
    const p1 = rows.map((r, i) => `${px(i)},${py(r.current)}`).join(' ');
    const p2 = rows.map((r, i) => `${px(i)},${py(r.cmc)}`).join(' ');
    svg.innerHTML = `<g class="roi-chart-grid">${[0, 1, 2, 3, 4].map((i) => {
        const y = top + (i * height) / 4;
        return `<line x1="${left}" x2="${right}" y1="${y}" y2="${y}"/><text x="${left - 8}" y="${y + 4}" text-anchor="end">${escapeHtml(fmtLakh((max * (4 - i)) / 4))}</text>`;
    }).join('')}</g><polyline fill="none" stroke="#E24B4A" stroke-width="3" points="${p1}"/><polyline fill="none" stroke="#3B6D11" stroke-width="3" points="${p2}"/>${rows.map((r, i) => `
        <circle tabindex="0" data-cmc1-line="${i}" cx="${px(i)}" cy="${py(r.current)}" r="4" fill="#E24B4A" class="roi-point"/>
        <circle tabindex="0" data-cmc1-line="${i}" cx="${px(i)}" cy="${py(r.cmc)}" r="4" fill="#3B6D11" class="roi-point"/>
        <text x="${px(i)}" y="206" text-anchor="middle">${escapeHtml(r.year)}</text>
    `).join('')}`;
    svg.querySelectorAll('[data-cmc1-line]').forEach((dot) => {
        const i = Number(dot.dataset.cmc1Line);
        const enter = () => svgTooltip(svg, Number(dot.getAttribute('cx')) + 8, 22, [
            rows[i].year,
            `Current: ${fmtCost(rows[i].current)}`,
            `Under CMC: ${fmtCost(rows[i].cmc)}`,
        ]);
        const leave = () => hideSvgTooltip(svg);
        dot.addEventListener('mouseenter', enter);
        dot.addEventListener('focus', enter);
        dot.addEventListener('mouseleave', leave);
        dot.addEventListener('blur', leave);
    });
    svg.addEventListener('mouseleave', () => hideSvgTooltip(svg));
}

function buildCmc1Rows(r) {
    const maintenanceRows = r.maintenanceMode === 'invoice'
        ? [{ label: 'Invoice Cost', current: fmtCost(r.invoiceVal), cmc: 'Included in CMC' }]
        : [
            { label: `Scheduled PM visits (${r.pv} × ${fmtCost(r.pe)}/visit)`, current: fmtCost(r.pm), cmc: 'Included in CMC' },
            { label: 'Consumables purchased separately', current: fmtCost(r.co), cmc: 'Included in CMC' },
            { label: 'Breakdown spare parts', current: fmtCost(r.bds * r.bdc), cmc: 'Included in CMC' },
        ];
    return [
        { label: 'CURRENT AD-HOC COSTS', current: '', cmc: '', section: true },
        ...maintenanceRows,
        { label: `Downtime — oxygen backup (${r.add} day(s))`, current: fmtCost(r.oxyAnnual), cmc: 'Included in CMC' },
        { label: `Downtime — other costs (${r.add} days × ${fmtINR(r.dother)}/day)`, current: fmtCost(r.otherAnnual), cmc: 'Included in CMC' },
        ...(r.loxRental > 0 ? [{ label: 'Annual rental cost', current: fmtCost(r.loxRental), cmc: 'Included in CMC' }] : []),
        { label: 'TOTAL — CURRENT', current: fmtCost(r.current), cmc: '—', section: true },
        { label: 'CMC CONTRACT', current: '', cmc: '', section: true },
        { label: 'Annual CMC cost', current: '—', cmc: fmtCost(r.cmc) },
        { label: `Residual downtime cost under CMC (${r.cdd} day(s))`, current: '—', cmc: fmtCost(r.cmcDowntime) },
        { label: 'TOTAL — CMC', current: '—', cmc: fmtCost(r.cmcTotal), section: true },
        {
            label: `NET SAVING / (EXTRA COST) = (${fmtCost(r.current)}) - (${fmtCost(r.cmcTotal)})`,
            current: fmtCost(r.annualSavings >= 0 ? r.annualSavings : 0),
            cmc: '',
            isTotalSavings: true,
        },
    ];
}

function renderCmc1Table(rows, forReport = false) {
    return `<table class="roi-cmc-table">
        <thead><tr><th class="is-rose">Item</th><th class="is-rose is-right">Current</th><th class="is-rose is-right">Under CMC</th></tr></thead>
        <tbody>
            ${rows.map((row, idx) => {
                const cls = row.isTotalSavings
                    ? (forReport ? 'pdf-row-total is-total-savings' : 'is-total-savings')
                    : row.section
                        ? (forReport ? 'pdf-row-section is-section' : 'is-section')
                        : (forReport ? (idx % 2 === 0 ? 'pdf-row-even' : 'pdf-row-odd') : '');
                return `<tr class="${cls}"><td>${escapeHtml(row.label)}</td><td class="is-right">${escapeHtml(row.current)}</td><td class="is-right">${escapeHtml(row.cmc)}</td></tr>`;
            }).join('')}
        </tbody>
    </table>`;
}

function updateCmc1Report(view, meta, r, rows) {
    const report = view.querySelector('.roi-print-report');
    if (!report) return;
    const maintHtml = r.maintenanceMode === 'invoice'
        ? `<div><span>Invoice Cost</span><span>${fmtCost(r.invoiceVal)}</span></div>`
        : `<div><span>Scheduled PM visits</span><span>${fmtCost(r.pm)}</span></div>
           <div><span>Consumables purchased separately</span><span>${fmtCost(r.co)}</span></div>
           <div><span>Breakdown spare parts</span><span>${fmtCost(r.bds * r.bdc)}</span></div>`;
    const rentalHtml = r.loxRental > 0 ? `<div><span>Annual Rental cost</span><span>${fmtCost(r.loxRental)}</span></div>` : '';

    report.querySelector('[data-report-slot="page-1"]').innerHTML = `
        <div class="roi-report-section-box roi-avoid-break">
            <h3>Input Parameters</h3>
            <div class="roi-report-grid-3">
                <div class="roi-report-kpi"><div class="roi-report-kpi__label">Client / Hospital name</div><div class="roi-report-kpi__value" style="font-size:1rem;">${escapeHtml(meta.client || '—')}</div></div>
                <div class="roi-report-kpi"><div class="roi-report-kpi__label">Prepared by</div><div class="roi-report-kpi__value" style="font-size:1rem;">${escapeHtml(meta.by || '—')}</div></div>
                <div class="roi-report-kpi"><div class="roi-report-kpi__label">Plant / Location</div><div class="roi-report-kpi__value" style="font-size:1rem;">${escapeHtml(meta.plant || '—')}</div></div>
            </div>
        </div>
        <div class="roi-report-grid-2 roi-avoid-break">
            <div class="roi-liquid-card roi-liquid-card--current">
                <h3>Current ad-hoc costs (per year)</h3>
                <div class="roi-cost-list">
                    ${maintHtml}
                    <div><span>Downtime oxygen backup Cost</span><span>${fmtCost(r.oxyAnnual + r.otherAnnual)}</span></div>
                    ${rentalHtml}
                    <div class="roi-cost-total"><span>Total Current Cost</span><strong>${fmtCost(r.current)}</strong></div>
                </div>
            </div>
            <div class="roi-liquid-card roi-liquid-card--psa">
                <h3>Absstem Shield CMC contract</h3>
                <div class="roi-cost-list">
                    <div><span>CMC annual cost</span><span>${fmtCost(r.cmc)}</span></div>
                    <div><span>Residual downtime cost</span><span>${fmtCost(r.cmcDowntime)}</span></div>
                    <div class="roi-cost-total"><span>Total CMC Cost</span><strong>${fmtCost(r.cmcTotal)}</strong></div>
                </div>
            </div>
        </div>
    `;

    const barSvg = (() => {
        const w = 640, h = 230, l = 68, rPad = 24, t = 20, b = 36, ch = h - t - b;
        const vals = [r.current, r.cmcTotal];
        const max = Math.max(1, ...vals) * 1.15;
        const py = (v) => t + ch - (v / max) * ch;
        const grid = [0, 1, 2, 3, 4].map((i) => {
            const y = t + (i * ch) / 4;
            return `<line x1="${l}" x2="${w - rPad}" y1="${y}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3,3"/><text x="${l - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#64748b">${escapeHtml(fmtK((max * (4 - i)) / 4))}</text>`;
        }).join('');
        return `<svg viewBox="0 0 ${w} ${h}" class="roi-report-svg">${grid}<rect x="190" y="${py(vals[0])}" width="80" height="${Math.max(0, t + ch - py(vals[0]))}" rx="6" fill="#E24B4A"/><rect x="370" y="${py(vals[1])}" width="80" height="${Math.max(0, t + ch - py(vals[1]))}" rx="6" fill="#3B6D11"/><text x="230" y="${t + ch + 18}" text-anchor="middle" font-size="11" fill="#334155">Current Ad-hoc</text><text x="410" y="${t + ch + 18}" text-anchor="middle" font-size="11" fill="#334155">Under CMC</text></svg>`;
    })();

    const lineSvg = (() => {
        const w = 640, h = 230, l = 68, rPad = 24, t = 20, b = 36, cw = w - l - rPad, ch = h - t - b;
        const rowsLine = r.lineChartData;
        const max = Math.max(1, ...rowsLine.flatMap((d) => [d.current, d.cmc])) * 1.1;
        const px = (i) => l + (i * cw) / Math.max(1, rowsLine.length - 1);
        const py = (v) => t + ch - (v / max) * ch;
        const grid = [0, 1, 2, 3, 4].map((i) => {
            const y = t + (i * ch) / 4;
            return `<line x1="${l}" x2="${w - rPad}" y1="${y}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3,3"/><text x="${l - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#64748b">${escapeHtml(fmtLakh((max * (4 - i)) / 4))}</text>`;
        }).join('');
        const p1 = rowsLine.map((d, i) => `${i ? 'L' : 'M'} ${px(i)} ${py(d.current)}`).join(' ');
        const p2 = rowsLine.map((d, i) => `${i ? 'L' : 'M'} ${px(i)} ${py(d.cmc)}`).join(' ');
        return `<svg viewBox="0 0 ${w} ${h}" class="roi-report-svg">${grid}<path d="${p1}" fill="none" stroke="#E24B4A" stroke-width="3"/><path d="${p2}" fill="none" stroke="#3B6D11" stroke-width="3"/>${rowsLine.map((d, i) => `<circle cx="${px(i)}" cy="${py(d.current)}" r="3.5" fill="#E24B4A"/><circle cx="${px(i)}" cy="${py(d.cmc)}" r="3.5" fill="#3B6D11"/><text x="${px(i)}" y="${t + ch + 18}" text-anchor="middle" font-size="10" fill="#334155">${escapeHtml(d.year)}</text>`).join('')}</svg>`;
    })();

    report.querySelector('[data-report-slot="page-2"]').innerHTML = `
        <div class="roi-report-banner roi-avoid-break">
            <h2 class="roi-report-banner__title">Savings Analysis</h2>
            <div class="roi-report-grid-2">
                <div class="roi-report-kpi roi-report-kpi--green"><div class="roi-report-kpi__value">${fmtCost(r.annualSavings)}</div><div class="roi-report-kpi__label">Annual Operating Cost Savings</div></div>
                <div class="roi-report-kpi roi-report-kpi--blue"><div class="roi-report-kpi__value">${fmtCost(r.save5yr)}</div><div class="roi-report-kpi__label">Total 5-Year Savings</div></div>
            </div>
        </div>
        <div class="roi-report-section-box roi-avoid-break"><h3>Cost comparison by category</h3>${barSvg}</div>
        <div class="roi-report-section-box roi-avoid-break"><h3>Current vs CMC over 5 years</h3>${lineSvg}</div>
    `;

    report.querySelector('[data-report-slot="page-3"]').innerHTML = `
        <div class="roi-report-section-box roi-avoid-break">
            <h3>Recommendation</h3>
            <div class="roi-report-prose">
                <p>This comparison shows the lifecycle impact of upgrading from a standalone PSA maintenance approach to an Absstem Shield CMC contract. The projected annual operating-cost difference is <strong style="color:#15803d;">${fmtCost(r.annualSavings)}</strong>, with a five-year savings impact of <strong style="color:#15803d;">${fmtCost(r.save5yr)}</strong>.</p>
                <p>Beyond direct operating cost, the CMC option reduces breakdown downtime and simplifies upkeep by bundling preventive maintenance, spares and response coverage into one contract.</p>
                <p><strong style="color:#1F4E79;">Recommendation: Use CMC when the service coverage and downtime reduction justify the annual contract cost.</strong></p>
                <p style="color:#16a34a;font-weight:600;">Additional Features of Absstem Shield CMC:</p>
                <ul><li>10-Year Warranty on Molecular Sieves</li><li>Guaranteed Fixed Costs with Zero Hidden Charges</li><li>Priority Support and Faster Response Times</li></ul>
            </div>
        </div>
        <div class="roi-report-section-box roi-avoid-break">
            <h3>Detailed Cost Breakdown</h3>
            ${renderCmc1Table(rows, true)}
        </div>
    `;
}

function drawCmc2Bar(svg, r) {
    if (!svg) return;
    const max = Math.max(1, r.yearlyOxygenCost, r.yearlyPSAGasCost + Math.max(0, r.yearlySaving)) * 1.15;
    const left = 64, right = 436, top = 22, height = 156, base = top + height;
    const y = (v) => base - (v / max) * height;
    const oxyH = Math.max(0, (r.yearlyOxygenCost / max) * height);
    const psaH = Math.max(0, (r.yearlyPSAGasCost / max) * height);
    const savH = Math.max(0, (Math.max(0, r.yearlySaving) / max) * height);

    svg.innerHTML = `<g class="roi-chart-grid">${[0, 1, 2, 3, 4].map((i) => {
        const yPos = top + (i * height) / 4;
        return `<line x1="${left}" x2="${right}" y1="${yPos}" y2="${yPos}"/><text x="${left - 8}" y="${yPos + 4}" text-anchor="end">${escapeHtml(fmtLakh((max * (4 - i)) / 4))}</text>`;
    }).join('')}</g>
    <rect tabindex="0" data-cmc2-bar="0" x="125" y="${base - oxyH}" width="72" height="${oxyH}" rx="6" fill="#E24B4A" class="roi-bar"/>
    <rect tabindex="0" data-cmc2-bar="1" x="275" y="${base - psaH}" width="64" height="${psaH}" fill="#2563EB" class="roi-bar"/>
    <rect tabindex="0" data-cmc2-bar="1" x="275" y="${base - psaH - savH}" width="64" height="${savH}" rx="6" fill="#EAB308" class="roi-bar"/>
    <text x="161" y="206" text-anchor="middle">Oxygen Current Year Cost</text>
    <text x="307" y="206" text-anchor="middle">PSA Operational + Savings</text>`;

    svg.querySelectorAll('[data-cmc2-bar]').forEach((bar) => {
        const idx = Number(bar.dataset.cmc2Bar);
        const enter = () => svgTooltip(svg, Number(bar.getAttribute('x')) + 10, 22, idx === 0
            ? ['Oxygen Current Year Cost', `Oxygen Current Year Cost: ${fmtCost(r.yearlyOxygenCost)}`]
            : ['PSA Operational Cost + Savings', `PSA Operational Cost: ${fmtCost(r.yearlyPSAGasCost)}`, `Savings: ${fmtCost(r.yearlySaving)}`]
        );
        const leave = () => hideSvgTooltip(svg);
        bar.addEventListener('mouseenter', enter);
        bar.addEventListener('focus', enter);
        bar.addEventListener('mouseleave', leave);
        bar.addEventListener('blur', leave);
    });
    svg.addEventListener('mouseleave', () => hideSvgTooltip(svg));
}

function drawCmc2Line(svg, rows) {
    if (!svg || !rows.length) return;
    const max = Math.max(1, ...rows.flatMap((d) => [d.buy, d.psa])) * 1.1;
    const left = 64, right = 436, top = 22, height = 156, width = right - left;
    const px = (i) => left + (i * width) / Math.max(1, rows.length - 1);
    const py = (v) => top + height - (v / max) * height;
    const p1 = rows.map((d, i) => `${px(i)},${py(d.buy)}`).join(' ');
    const p2 = rows.map((d, i) => `${px(i)},${py(d.psa)}`).join(' ');

    svg.innerHTML = `<g class="roi-chart-grid">${[0, 1, 2, 3, 4].map((i) => {
        const y = top + (i * height) / 4;
        return `<line x1="${left}" x2="${right}" y1="${y}" y2="${y}"/><text x="${left - 8}" y="${y + 4}" text-anchor="end">${escapeHtml(fmtLakh((max * (4 - i)) / 4))}</text>`;
    }).join('')}</g>
    <polyline fill="none" stroke="#E24B4A" stroke-width="3" points="${p1}"/>
    <polyline fill="none" stroke="#3B6D11" stroke-width="3" points="${p2}"/>
    ${rows.map((d, i) => `
        <circle tabindex="0" data-cmc2-line="${i}" cx="${px(i)}" cy="${py(d.buy)}" r="3.5" fill="#E24B4A" class="roi-point"/>
        <circle tabindex="0" data-cmc2-line="${i}" cx="${px(i)}" cy="${py(d.psa)}" r="3.5" fill="#3B6D11" class="roi-point"/>
        ${(rows.length <= 12 || i % 2 === 0 || i === rows.length - 1) ? `<text x="${px(i)}" y="206" text-anchor="middle">${escapeHtml(d.label)}</text>` : ''}
    `).join('')}`;

    svg.querySelectorAll('[data-cmc2-line]').forEach((dot) => {
        const i = Number(dot.dataset.cmc2Line);
        const enter = () => svgTooltip(svg, Number(dot.getAttribute('cx')) + 8, 22, [
            rows[i].label,
            `Buy Oxygen: ${fmtCost(rows[i].buy)}`,
            `PSA plant total: ${fmtCost(rows[i].psa)}`,
        ]);
        const leave = () => hideSvgTooltip(svg);
        dot.addEventListener('mouseenter', enter);
        dot.addEventListener('focus', enter);
        dot.addEventListener('mouseleave', leave);
        dot.addEventListener('blur', leave);
    });
    svg.addEventListener('mouseleave', () => hideSvgTooltip(svg));
}

function buildCmc2SheetHtml(r, forReport = false) {
    const unitLabel = UNIT_DISPLAY[r.dailyUseUnit] || r.dailyUseUnit;
    const rows = [
        { label: 'OXYGEN PURCHASE (CURRENT)', uom: '', val: '', section: true },
        { label: 'Comparison type', uom: '', val: r.comparisonType === 'cylinder' ? 'vs Cylinders' : 'vs Liquid', highlight: true },
        ...(r.comparisonType === 'cylinder'
            ? [
                { label: 'Oxygen cylinders per day', uom: 'Nos', val: String(r.cylindersPerDay) },
                { label: 'Gas per cylinder', uom: 'm³', val: String(r.gasPerCylinder) },
            ]
            : [
                { label: 'Daily Use', uom: unitLabel, val: String(r.dailyUseValue) },
                { label: 'Daily Use in Nm³', uom: 'Nm³', val: Number(r.dailyUseNm3).toFixed(2) },
            ]),
        { label: 'Per Hour Oxygen Consumption', uom: 'm³/hr', val: Number(r.gasPerHr).toFixed(3) },
        { label: 'Oxygen gas used / Month', uom: 'm³', val: Number(r.gasPerMonth).toFixed(0) },
        { label: 'Unit price per m³ (current)', uom: '₹/m³', val: fmtINR(r.unitPriceOxy), highlight: true },
        { label: 'Monthly Oxygen Expense', uom: '₹', val: fmtCost(r.oxyMonthCost) },
        ...(r.comparisonType === 'liquid' ? [{ label: 'Annual Rental Cost', uom: '₹', val: fmtCost(r.annualRentalCost) }] : []),
        { label: 'Oxygen Current Year Cost', uom: '₹', val: fmtCost(r.yearlyOxygenCost), highlight: true },
        { label: 'PSA OXYGEN PLANT', uom: '', val: '', section: true },
        { label: 'Plant Capacity', uom: 'Nm³/hr', val: r.plantCapacity !== null && r.plantCapacity !== undefined ? String(r.plantCapacity) : '—' },
        { label: 'PSA plant flow rate', uom: 'm³/hr', val: Number(r.plantFlow).toFixed(2) },
        { label: 'Power per m³ produced', uom: 'kW', val: String(r.powerPerM3) },
        { label: 'Total plant power draw', uom: 'kW', val: Number(r.totalPowerKW).toFixed(2) },
        { label: 'Electricity cost per kWh', uom: '₹', val: String(r.elecRate) },
        { label: 'Electricity expense per month', uom: '₹', val: fmtCost(r.elecPerMonth) },
        { label: 'Unit price per m³ (PSA)', uom: '₹/m³', val: fmtCost(r.unitPricePSA), highlight: true },
        { label: 'SAVINGS', uom: '', val: '', section: true },
        { label: 'Monthly saving by using PSA', uom: '₹', val: fmtCost(r.monthlySaving) },
        { label: 'CMC charges per year', uom: '₹', val: fmtCost(r.cmcYr) },
        { label: r.costMode === 'repair' ? 'Yearly saving by using PSA (Monthly Savings * 12 - CMC Charges)' : 'Yearly saving by using PSA', uom: '₹', val: fmtCost(r.yearlySaving), highlight: true },
        { label: 'ROI & INVESTMENT', uom: '', val: '', section: true },
        { label: 'Cost type', uom: '', val: r.costMode === 'new' ? 'New plant purchase' : 'Repair / revamp of existing plant', highlight: true },
        { label: r.costMode === 'new' ? 'Oxygen plant purchase cost' : 'Plant repair / restoration cost', uom: '₹', val: fmtCost(r.plantCost) },
        { label: 'CMC charges per year', uom: '₹', val: fmtCost(r.cmcYr) },
        { label: 'Life of oxygen plant', uom: 'Years', val: String(r.plantLife) },
        { label: `CMC charges for ${r.plantLife} years`, uom: '₹', val: fmtCost(r.cmcTotal) },
        { label: 'ROI period', uom: r.roiSheetUnit, val: r.roiSheetValue, isCyan: true, highlight: true },
        { label: `Total saving in ${r.plantLife} years`, uom: '₹', val: fmtCost(r.totalSaving), isTotal: true, highlight: true },
    ];

    return `<table class="roi-cmc-table">
        <thead><tr class="${forReport ? 'pdf-row-header2' : ''}" style="background:#fda4af;"><th>Parameter</th><th>UOM</th><th class="is-right">Value</th></tr></thead>
        <tbody>
            ${rows.map((row) => {
                if (row.section && !row.isTotal) {
                    return `<tr class="${forReport ? 'pdf-row-section2' : ''}" style="background:#86efac;font-weight:700;"><td colspan="3">${escapeHtml(row.label)}</td></tr>`;
                }
                const bg = row.isTotal ? '#22c55e' : (row.isCyan ? '#67e8f9' : '#ffffff');
                const cls = row.isTotal ? (forReport ? 'pdf-row-total2' : '') : (forReport ? 'pdf-row-data2' : '');
                const fw = row.highlight ? 'font-weight:700;' : '';
                return `<tr class="${cls}" style="background:${bg};${fw}"><td>${escapeHtml(row.label)}</td><td>${escapeHtml(row.uom)}</td><td class="is-right">${escapeHtml(row.val)}</td></tr>`;
            }).join('')}
        </tbody>
    </table>`;
}

function updateCmc2Report(view, meta, r) {
    const report = view.querySelector('.roi-print-report');
    if (!report) return;
    const titleEl = report.querySelector('[data-report-title]');
    if (titleEl) {
        titleEl.textContent = r.costMode === 'new' ? 'New Plant Purchase vs Buying Oxygen' : 'Repair / Revamp vs Buying Oxygen';
    }

    report.querySelector('[data-report-slot="page-1"]').innerHTML = `
        <div class="roi-report-section-box roi-avoid-break">
            <h3>Input Parameters</h3>
            <div class="roi-report-grid-3">
                <div class="roi-report-kpi"><div class="roi-report-kpi__label">Client / Hospital name</div><div class="roi-report-kpi__value" style="font-size:1rem;">${escapeHtml(meta.client || '—')}</div></div>
                <div class="roi-report-kpi"><div class="roi-report-kpi__label">Prepared by</div><div class="roi-report-kpi__value" style="font-size:1rem;">${escapeHtml(meta.by || '—')}</div></div>
                <div class="roi-report-kpi"><div class="roi-report-kpi__label">Plant / Location</div><div class="roi-report-kpi__value" style="font-size:1rem;">${escapeHtml(meta.plant || '—')}</div></div>
            </div>
        </div>
        <div class="roi-report-grid-2 roi-avoid-break">
            <div class="roi-liquid-card roi-liquid-card--current">
                <h3>Current Oxygen Purchase</h3>
                <div class="roi-cost-list">
                    <div><span>Comparison type</span><strong>${r.comparisonType === 'cylinder' ? 'vs Cylinders' : 'vs Liquid'}</strong></div>
                    <div><span>Gas used/month</span><strong>${Number(r.gasPerMonth).toFixed(0)} m³</strong></div>
                    <div><span>Monthly oxygen expense</span><strong>${fmtCost(r.oxyMonthCost)}</strong></div>
                    <div><span>Unit Price</span><strong>${fmtINR(r.unitPriceOxy)}/m³</strong></div>
                </div>
            </div>
            <div class="roi-report-section-box">
                <h3>PSA Plant Specifications</h3>
                <div class="roi-cost-list">
                    <div><span>Plant Capacity</span><strong>${r.plantCapacity !== null && r.plantCapacity !== undefined ? `${r.plantCapacity} Nm³/hr` : '—'}</strong></div>
                    <div><span>Oxygen flow rate</span><strong>${Number(r.plantFlow).toFixed(2)} Nm³/hr</strong></div>
                    <div><span>Power per m³</span><strong>${r.powerPerM3} kW</strong></div>
                    <div><span>Electricity expense/month</span><strong>${fmtCost(r.elecPerMonth)}</strong></div>
                </div>
            </div>
        </div>
        <div class="roi-liquid-card roi-liquid-card--psa roi-avoid-break" style="min-height:auto;">
            <h3>Investment &amp; CMC</h3>
            <div class="roi-cost-list">
                <div><span>Cost type</span><strong>${r.costMode === 'new' ? 'New plant purchase' : 'Repair / revamp of existing plant'}</strong></div>
                <div><span>${r.costMode === 'new' ? 'Plant purchase cost' : 'Repair / restoration cost'}</span><strong>${fmtCost(r.plantCost)}</strong></div>
                <div><span>CMC charges per year</span><strong>${fmtCost(r.cmcYr)}</strong></div>
                <div><span>Total saving in life cycle</span><strong>${fmtCost(r.totalSaving)}</strong></div>
            </div>
        </div>
        <div class="roi-report-grid-2 roi-avoid-break">
            <div class="roi-report-kpi roi-report-kpi--green"><div class="roi-report-kpi__label">Monthly Saving</div><div class="roi-report-kpi__value">${fmtCost(r.monthlySaving)}</div></div>
            <div class="roi-report-kpi roi-report-kpi--blue"><div class="roi-report-kpi__label">Yearly Saving</div><div class="roi-report-kpi__value">${fmtCost(r.yearlySaving)}</div></div>
        </div>
    `;

    const barSvg = (() => {
        const w = 640, h = 210, l = 68, rPad = 24, t = 20, b = 34, ch = h - t - b;
        const max = Math.max(1, r.yearlyOxygenCost, r.yearlyPSAGasCost + Math.max(0, r.yearlySaving)) * 1.15;
        const oxyH = Math.max(0, (r.yearlyOxygenCost / max) * ch);
        const psaH = Math.max(0, (r.yearlyPSAGasCost / max) * ch);
        const savH = Math.max(0, (Math.max(0, r.yearlySaving) / max) * ch);
        const grid = [0, 1, 2, 3, 4].map((i) => {
            const y = t + (i * ch) / 4;
            return `<line x1="${l}" x2="${w - rPad}" y1="${y}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3,3"/><text x="${l - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#64748b">${escapeHtml(fmtLakh((max * (4 - i)) / 4))}</text>`;
        }).join('');
        return `<svg viewBox="0 0 ${w} ${h}" class="roi-report-svg">${grid}<rect x="180" y="${t + ch - oxyH}" width="90" height="${oxyH}" rx="6" fill="#E24B4A"/><rect x="370" y="${t + ch - psaH}" width="90" height="${psaH}" fill="#2563EB"/><rect x="370" y="${t + ch - psaH - savH}" width="90" height="${savH}" rx="6" fill="#EAB308"/><text x="225" y="${t + ch + 18}" text-anchor="middle" font-size="10" fill="#334155">Oxygen Current Year Cost</text><text x="415" y="${t + ch + 18}" text-anchor="middle" font-size="10" fill="#334155">PSA Operational + Savings</text></svg>`;
    })();

    const lineSvg = (() => {
        const w = 640, h = 210, l = 68, rPad = 24, t = 20, b = 34, cw = w - l - rPad, ch = h - t - b;
        const rows = r.lineChartData;
        const max = Math.max(1, ...rows.flatMap((d) => [d.buy, d.psa])) * 1.1;
        const px = (i) => l + (i * cw) / Math.max(1, rows.length - 1);
        const py = (v) => t + ch - (v / max) * ch;
        const grid = [0, 1, 2, 3, 4].map((i) => {
            const y = t + (i * ch) / 4;
            return `<line x1="${l}" x2="${w - rPad}" y1="${y}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3,3"/><text x="${l - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#64748b">${escapeHtml(fmtLakh((max * (4 - i)) / 4))}</text>`;
        }).join('');
        const p1 = rows.map((d, i) => `${i ? 'L' : 'M'} ${px(i)} ${py(d.buy)}`).join(' ');
        const p2 = rows.map((d, i) => `${i ? 'L' : 'M'} ${px(i)} ${py(d.psa)}`).join(' ');
        return `<svg viewBox="0 0 ${w} ${h}" class="roi-report-svg">${grid}<path d="${p1}" fill="none" stroke="#E24B4A" stroke-width="3"/><path d="${p2}" fill="none" stroke="#3B6D11" stroke-width="3"/>${rows.map((d, i) => `<circle cx="${px(i)}" cy="${py(d.buy)}" r="3" fill="#E24B4A"/><circle cx="${px(i)}" cy="${py(d.psa)}" r="3" fill="#3B6D11"/><text x="${px(i)}" y="${t + ch + 18}" text-anchor="middle" font-size="9" fill="#334155">${escapeHtml(d.label)}</text>`).join('')}</svg>`;
    })();

    report.querySelector('[data-report-slot="page-2"]').innerHTML = `
        <div class="roi-report-banner roi-avoid-break">
            <h2 class="roi-report-banner__title">Results Summary</h2>
            <div class="roi-report-grid-2">
                <div class="roi-report-kpi roi-report-kpi--purple"><div class="roi-report-kpi__label">ROI Period</div><div class="roi-report-kpi__value">${escapeHtml(r.roiLabel)}</div></div>
                <div class="roi-report-kpi"><div class="roi-report-kpi__label">Total Saving over ${r.plantLife} years</div><div class="roi-report-kpi__value" style="color:#334155;">${fmtCost(r.totalSaving)}</div></div>
            </div>
        </div>
        <div class="roi-report-section-box roi-avoid-break"><h3>Yearly Cost Comparison</h3>${barSvg}</div>
        <div class="roi-report-section-box roi-avoid-break"><h3>Cumulative cost over plant life</h3>${lineSvg}</div>
        <div class="roi-report-section-box roi-avoid-break">
            <h3>Business Case &amp; Recommendation</h3>
            <div class="roi-report-prose">
                <p>The PSA plant can deliver a monthly saving of <strong style="color:#15803d;">${fmtCost(r.monthlySaving)}</strong> compared with buying oxygen. Over ${r.plantLife} years, the projected total saving is <strong style="color:#15803d;">${fmtCost(r.totalSaving)}</strong>.</p>
                <p>The analysis also includes CMC charges of <strong style="color:#1F4E79;">${fmtCost(r.cmcTotal)}</strong> across the analysis period, which should be considered alongside plant purchase or revamp cost.</p>
                <p><strong style="color:#1F4E79;">Recommendation: Choose the PSA plant where utility cost and savings justify the investment over the plant life.</strong></p>
            </div>
        </div>
    `;

    report.querySelector('[data-report-slot="page-3"]').innerHTML = `
        <div class="roi-report-section-box roi-avoid-break">
            <h3>Full calculation sheet</h3>
            ${buildCmc2SheetHtml(r, true)}
        </div>
    `;
}

function initCmc1(view) {
    if (!view) return;
    const form = view.querySelector('[data-cmc1-form]');
    const field = (name) => form.elements[name];

    const syncVisibility = () => {
        const isInvoice = field('maintenanceMode').value === 'invoice';
        view.querySelector('[data-cmc1-invoice-group]').hidden = !isInvoice;
        view.querySelector('[data-cmc1-scheduled-group]').hidden = isInvoice;
        const isCyl = field('dtMode').value === 'cylinder';
        view.querySelector('[data-cmc1-dt-cylinder]').hidden = !isCyl;
        view.querySelector('[data-cmc1-dt-liquid]').hidden = isCyl;
    };

    const calculate = async () => {
        syncVisibility();
        const payload = Object.fromEntries([...form.querySelectorAll('[data-input]')].map((i) => [i.name, i.value]));
        const res = await fetch('api/calculate-cmc1.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!json.ok) return;
        const r = json.results;

        const pmBox = view.querySelector('[data-cmc1-derived="pm"]');
        if (pmBox) pmBox.innerHTML = `Annual PM cost: <strong>${fmtCost(r.pm)}</strong> (${r.pv} visit${r.pv !== 1 ? 's' : ''} × ${fmtINR(r.pe)}/visit)`;

        const bdBox = view.querySelector('[data-cmc1-derived="breakdown"]');
        if (bdBox) {
            const oxyDetails = r.dtMode === 'cylinder'
                ? `<div>Cylinder qty: <strong>${r.dq} cyl/day × ${r.add} days = ${(r.dq * r.add).toFixed(1)} cyl(s)</strong></div>
                   <div>Gas consumed: <strong>${r.gasPerBd.toFixed(1)} m³</strong></div>
                   <div>Oxygen cost: <strong class="is-red">${fmtCost(r.oxyPerBd)}</strong> (${r.dq} × ${fmtCost(r.dc)} × ${r.add} days)</div>
                   <div>Unit price during downtime: <strong class="is-red">${fmtINR(r.unitPriceDt)}/m³</strong></div>`
                : `<div>Daily use: <strong>${payload.loxDailyUseValue} ${UNIT_DISPLAY[payload.loxDailyUseUnit] || payload.loxDailyUseUnit} = ${r.gasPerBd.toFixed(1)} Nm³ over ${r.add} day(s)</strong></div>
                   <div>Gas cost: <strong class="is-red">${fmtCost(r.oxyPerBd)}</strong> @ ${fmtINR(r.unitPriceDt)}/Nm³</div>`;
            const rentalLine = r.loxRental > 0 ? `<div>Annual rental: <strong class="is-red">${fmtCost(r.loxRental)}</strong></div>` : '';
            bdBox.innerHTML = `
                <div style="font-weight:600;color:#1F4E79;">Per breakdown event (${r.add} day${r.add !== 1 ? 's' : ''})</div>
                ${oxyDetails}
                <div>Other costs: <strong>${fmtCost(r.dother * r.add)}</strong> (${fmtINR(r.dother)}/day × ${r.add} days)</div>
                ${rentalLine}
                <div style="font-weight:600;">Annual downtime cost: <strong class="is-red">${fmtCost(r.dtTotal)}</strong></div>
            `;
        }

        const cmcBox = view.querySelector('[data-cmc1-derived="cmc"]');
        if (cmcBox) {
            cmcBox.innerHTML = `
                <div>Annual CMC cost: <strong>${fmtCost(r.cmcGross)}</strong></div>
                <div>Residual downtime under CMC: <strong>${fmtCost(r.cmcDowntime)}</strong></div>
                <div style="border-top:1px solid #e2e8f0;padding-top:4px;margin-top:4px;font-weight:600;">Total CMC cost: <strong>${fmtCost(r.cmcTotal)}</strong></div>
            `;
        }

        view.querySelector('[data-cmc1-metric="current"]').textContent = fmtCost(r.current);
        view.querySelector('[data-cmc1-metric="cmcTotal"]').textContent = fmtCost(r.cmcTotal);
        view.querySelector('[data-cmc1-metric-label="saving"]').textContent = r.annualSavings >= 0 ? 'Annual saving' : 'Extra cost';
        const annEl = view.querySelector('[data-cmc1-metric="annualSavings"]');
        annEl.textContent = fmtCost(Math.abs(r.annualSavings));
        annEl.className = r.annualSavings >= 0 ? 'is-green' : 'is-red';
        const s5El = view.querySelector('[data-cmc1-metric="save5yr"]');
        s5El.textContent = fmtCost(Math.abs(r.save5yr));
        s5El.className = r.save5yr >= 0 ? 'is-green' : 'is-red';
        view.querySelector('[data-cmc1-metric="cmc5yr"]').textContent = fmtCost(r.cmc5yr);

        const verdict = view.querySelector('[data-cmc1-verdict]');
        verdict.className = `roi-cmc-verdict ${r.annualSavings >= 0 ? 'is-save' : 'is-loss'}`;
        verdict.innerHTML = r.annualSavings >= 0
            ? `Switching to CMC saves ${fmtCost(r.annualSavings)} per year. Over 5 years that is ${fmtCost(r.save5yr)} in total savings. Absstem gives 10 years warranty to your Molecular Sieves*.<br>*Terms &amp; Conditions Apply.`
            : `The CMC costs ${fmtCost(Math.abs(r.annualSavings))} more per year than current ad-hoc spend. Review breakdown frequency inputs*.<br>*Terms &amp; Conditions Apply.`;

        view.querySelector('[data-cmc1-legend="bar"]').innerHTML = `
            <span><i style="background:#E24B4A;"></i> <strong style="color:#E24B4A;">Current</strong> ${fmtCost(r.current)} per year</span>
            <span><i style="background:#3B6D11;"></i> <strong style="color:#3B6D11;">Under CMC</strong> ${fmtCost(r.cmcTotal)} per year</span>
        `;
        view.querySelector('[data-cmc1-legend="line"]').innerHTML = `
            <span><i style="background:#E24B4A;"></i> <strong style="color:#E24B4A;">Current</strong> ${fmtCost(r.current * 5)} over 5 yrs</span>
            <span><i style="background:#3B6D11;"></i> <strong style="color:#3B6D11;">Under CMC</strong> ${fmtCost(r.cmcTotal * 5)} over 5 yrs</span>
        `;

        drawCmc1Bar(view.querySelector('[data-chart="cmc1-bar"]'), r.chartData);
        drawCmc1Line(view.querySelector('[data-chart="cmc1-line"]'), r.lineChartData);

        const rows = buildCmc1Rows(r);
        view.querySelector('[data-cmc1-table]').innerHTML = renderCmc1Table(rows, false);
        updateCmc1Report(view, { client: payload.client, by: payload.by, plant: payload.plant }, r, rows);
    };

    form.querySelectorAll('[data-input]').forEach((input) => {
        input.addEventListener('change', calculate);
        if (input.tagName === 'INPUT') input.addEventListener('input', calculate);
    });
    view.querySelector('[data-cmc1-pdf]')?.addEventListener('click', () => triggerPrintReport(view));
    calculate();
}

function initCmc2(view) {
    if (!view) return;
    const form = view.querySelector('[data-cmc2-form]');
    const field = (name) => form.elements[name];

    const syncVisibility = () => {
        const isCyl = field('comparisonType').value === 'cylinder';
        view.querySelector('[data-cmc2-cylinder-fields]').hidden = !isCyl;
        view.querySelector('[data-cmc2-liquid-fields]').hidden = isCyl;
        view.querySelector('[data-cmc2-liquid-rental]').hidden = isCyl;
        view.querySelectorAll('[data-cmc2-comp-btn]').forEach((btn) => {
            btn.classList.toggle('is-active', btn.dataset.cmc2CompBtn === field('comparisonType').value);
        });
        const isNew = field('costMode').value === 'new';
        view.querySelector('[data-cmc2-title]').textContent = isNew ? 'New Plant Purchase vs Buying Oxygen' : 'Repair / Revamp vs Buying Oxygen';
        view.querySelector('[data-cmc2-plant-cost-label]').textContent = isNew ? 'Plant purchase cost ₹' : 'Repair / restoration cost ₹';
        view.querySelector('[data-cmc2-plant-cost-hint]').textContent = isNew ? 'Ex-factory price excluding GST' : 'Labour + spares for complete restoration';
    };

    const calculate = async () => {
        syncVisibility();
        const payload = Object.fromEntries([...form.querySelectorAll('[data-input]')].map((i) => [i.name, i.value]));
        const res = await fetch('api/calculate-cmc2.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!json.ok) return;
        const r = json.results;

        field('plantFlow').value = Number(r.plantFlow).toFixed(2);
        field('totalPowerKW').value = Number(r.totalPowerKW).toFixed(2);

        const dailyNm3Box = view.querySelector('[data-cmc2-derived="dailyNm3"]');
        if (dailyNm3Box) dailyNm3Box.innerHTML = `Daily Use in <strong>Nm³</strong>: <strong>${Number(r.dailyUseNm3).toFixed(2)}</strong>`;
        const gasCostNm3Box = view.querySelector('[data-cmc2-derived="gasCostNm3"]');
        if (gasCostNm3Box) gasCostNm3Box.innerHTML = `Cost per <strong>Nm³</strong>: <strong>${formatNumber(r.gasCostPerNm3, 2)}</strong>`;

        view.querySelector('[data-cmc2-derived="oxygen"]').innerHTML = `
            <div>Gas used/day: <strong>${Number(r.gasPerDay).toFixed(1)} m³</strong></div>
            <div>Gas used/month: <strong>${Number(r.gasPerMonth).toFixed(0)} m³</strong></div>
            <div>Unit price: <strong class="is-red">${fmtINR(r.unitPriceOxy)}/m³</strong></div>
            <div>Monthly oxygen expense: <strong class="is-red">${fmtCost(r.oxyMonthCost)}</strong></div>
        `;
        view.querySelector('[data-cmc2-derived="psa"]').innerHTML = `
            <div>PSA Operational Cost Monthly: <strong>${fmtCost(r.elecPerMonth)}</strong></div>
            <div>PSA unit price: <strong style="color:#3B6D11;">${fmtINR(r.unitPricePSA)}/m³</strong></div>
            <div>Saving per m³: <strong style="color:#3B6D11;">${fmtCost(r.savingPerM3)}</strong></div>
        `;
        view.querySelector('[data-cmc2-derived="cmcTotal"]').innerHTML = `<div>CMC over ${r.plantLife} years: <strong>${fmtCost(r.cmcTotal)}</strong></div>`;

        view.querySelector('[data-cmc2-metric="monthlySaving"]').textContent = fmtCost(r.monthlySaving);
        view.querySelector('[data-cmc2-metric="yearlyOxygenCost"]').textContent = fmtCost(r.yearlyOxygenCost);
        view.querySelector('[data-cmc2-metric="yearlyPSACost"]').textContent = fmtCost(r.yearlyPSAGasCost);
        view.querySelector('[data-cmc2-metric="yearlySaving"]').textContent = fmtCost(r.yearlySaving);
        view.querySelector('[data-cmc2-metric="roiLabel"]').textContent = r.roiLabel;
        view.querySelector('[data-cmc2-metric-label="totalSaving"]').textContent = `Total saving over ${r.plantLife} years`;
        const totEl = view.querySelector('[data-cmc2-metric="totalSaving"]');
        totEl.textContent = fmtCost(r.totalSaving);
        totEl.className = r.totalSaving >= 0 ? 'is-green' : 'is-red';
        view.querySelector('[data-cmc2-metric-label="cmcTotal"]').textContent = `CMC over ${r.plantLife} years`;
        view.querySelector('[data-cmc2-metric="cmcTotal"]').textContent = fmtCost(r.cmcTotal);

        const verdict = view.querySelector('[data-cmc2-verdict]');
        verdict.className = `roi-cmc-verdict ${r.totalSaving >= 0 ? 'is-save' : 'is-loss'}`;
        verdict.textContent = r.totalSaving >= 0
            ? `PSA plant can save ${fmtCost(r.monthlySaving)} per month. Over ${r.plantLife} years, the projected total saving is ${fmtCost(r.totalSaving)}.`
            : `Over ${r.plantLife} years, buying oxygen is cheaper by ${fmtCost(Math.abs(r.totalSaving))}. Review inputs.`;

        drawCmc2Bar(view.querySelector('[data-chart="cmc2-bar"]'), r);
        drawCmc2Line(view.querySelector('[data-chart="cmc2-line"]'), r.lineChartData);

        view.querySelector('[data-cmc2-legend="bar"]').innerHTML = `
            <span class="roi-pill-tag is-red">Oxygen Current Year Cost <strong>${fmtLakh(r.yearlyOxygenCost)}</strong></span>
            <span class="roi-pill-tag is-blue">PSA Operational Cost <strong>${fmtLakh(r.yearlyPSAGasCost)}</strong></span>
            <span class="roi-pill-tag is-amber">Savings <strong>${fmtLakh(r.yearlySaving)}</strong></span>
        `;
        const last = r.lineChartData[r.lineChartData.length - 1];
        view.querySelector('[data-cmc2-legend="line"]').innerHTML = `
            <span class="roi-pill-tag is-red">Buy Oxygen <strong>${fmtLakh(last.buy)} (Yr ${r.plantLife})</strong></span>
            <span class="roi-pill-tag is-green">PSA plant total <strong>${fmtLakh(last.psa)} (Yr ${r.plantLife})</strong></span>
        `;

        view.querySelector('[data-cmc2-sheet]').innerHTML = buildCmc2SheetHtml(r, false);
        updateCmc2Report(view, { client: payload.client, by: payload.by, plant: payload.plant }, r);
    };

    view.querySelectorAll('[data-cmc2-comp-btn]').forEach((btn) => {
        btn.addEventListener('click', () => {
            field('comparisonType').value = btn.dataset.cmc2CompBtn;
            calculate();
        });
    });

    ['plantFlow', 'totalPowerKW'].forEach((name) => {
        const el = field(name);
        if (el) el.readOnly = true;
    });

    form.querySelectorAll('[data-input]').forEach((input) => {
        input.addEventListener('change', calculate);
        if (input.tagName === 'INPUT') input.addEventListener('input', calculate);
    });
    view.querySelector('[data-cmc2-pdf]')?.addEventListener('click', () => triggerPrintReport(view));
    calculate();
}

export function initMaintenance(root) {
    if (!root) return;
    const views = Array.from(root.querySelectorAll('[data-maintenance-view]'));
    const buttons = Array.from(root.querySelectorAll('[data-maintenance-tab]'));

    function selectMaintenanceTab(tabId) {
        views.forEach((view) => {
            view.hidden = view.getAttribute('data-maintenance-view') !== tabId;
        });
        buttons.forEach((button) => {
            button.classList.toggle('is-active', button.getAttribute('data-maintenance-tab') === tabId);
        });
    }

    buttons.forEach((button) => {
        button.addEventListener('click', () => selectMaintenanceTab(button.getAttribute('data-maintenance-tab')));
    });

    initCmc1(views[0]);
    initCmc2(views[1]);
    selectMaintenanceTab('calculator-1');
}
