import { escapeHtml, formatInLakhsForPdf, formatToLakhs } from './formatters.js';

export function triggerPrintReport(calculatorRoot) {
    const appRoot = calculatorRoot?.closest('.roi-calculator');
    (appRoot || calculatorRoot)?.querySelectorAll('.roi-print-report.is-active-print').forEach((node) => {
        node.classList.remove('is-active-print');
    });
    const report = calculatorRoot?.querySelector('.roi-print-report');
    if (report) {
        report.classList.add('is-active-print');
    }
    appRoot?.classList.add('roi-is-printing');

    const cleanup = () => {
        appRoot?.classList.remove('roi-is-printing');
        report?.classList.remove('is-active-print');
        window.removeEventListener('afterprint', cleanup);
    };

    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1500);
}

/**
 * Renders the static Monthly or Annual Bar Chart SVG used in ReportLayout (matching StaticChartComponents.tsx).
 */
export function renderStaticCostChartSvg(data, chartType = 'monthly') {
    const svgWidth = 680;
    const height = 240;
    const values = data.map((d) => (chartType === 'monthly' ? Number(d.monthlyCost || 0) : Number(d.annualCost || 0)));
    const maxValue = Math.max(...values, 1);
    const padding = { top: 44, right: 30, bottom: 40, left: 78 };
    const chartWidth = svgWidth - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    const barGroupWidth = chartWidth / Math.max(1, data.length);
    const barWidth = Math.min(barGroupWidth * 0.45, 110);
    const yScale = (val) => (maxValue === 0 ? chartHeight : chartHeight - (val / maxValue) * chartHeight);

    const tickCount = 5;
    const yTicks = Array.from({ length: tickCount + 1 }, (_, i) => (maxValue / tickCount) * i);
    const chartTitle = chartType === 'monthly'
        ? 'Monthly Cost Comparison: Liquid Supply vs PSA System'
        : 'Annual Cost Comparison: Liquid Supply vs PSA System';

    const ticksMarkup = yTicks.map((tick) => {
        const y = padding.top + yScale(tick);
        return `
            <line x1="${padding.left - 5}" y1="${y}" x2="${padding.left}" y2="${y}" stroke="#333" stroke-width="1"/>
            <text x="${padding.left - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#666">${escapeHtml(formatInLakhsForPdf(tick))}</text>
            <line x1="${padding.left}" y1="${y}" x2="${padding.left + chartWidth}" y2="${y}" stroke="#e0e0e0" stroke-width="0.7" stroke-dasharray="4,4"/>
        `;
    }).join('');

    const barsMarkup = data.map((item, idx) => {
        const value = chartType === 'monthly' ? Number(item.monthlyCost || 0) : Number(item.annualCost || 0);
        const x = padding.left + idx * barGroupWidth + (barGroupWidth / 2) - (barWidth / 2);
        const barHeight = Math.max(0, (value / maxValue) * chartHeight);
        const barY = padding.top + chartHeight - barHeight;
        const barColor = idx === 0 ? '#ef4444' : '#10b981';
        const shortName = item.label === 'Current Liquid Supply' ? 'Liquid Supply' : 'PSA System';
        return `
            <rect x="${x}" y="${barY}" width="${barWidth}" height="${barHeight}" fill="${barColor}" rx="2"/>
            <text x="${x + barWidth / 2}" y="${padding.top + chartHeight + 18}" text-anchor="middle" font-size="11" fill="#555">${escapeHtml(shortName)}</text>
            <text x="${x + barWidth / 2}" y="${barY - 6}" text-anchor="middle" font-size="10" fill="${barColor}" font-weight="bold">${escapeHtml(formatInLakhsForPdf(value))}</text>
        `;
    }).join('');

    return `
        <svg viewBox="0 0 ${svgWidth} ${height}" class="roi-report-svg" role="img" aria-label="${escapeHtml(chartTitle)}">
            <text x="${svgWidth / 2}" y="20" text-anchor="middle" font-size="13" font-weight="bold" fill="#333">${escapeHtml(chartTitle)}</text>
            <line x1="${padding.left}" y1="${padding.top}" x2="${padding.left}" y2="${padding.top + chartHeight}" stroke="#333" stroke-width="1.4"/>
            <line x1="${padding.left}" y1="${padding.top + chartHeight}" x2="${padding.left + chartWidth}" y2="${padding.top + chartHeight}" stroke="#333" stroke-width="1.4"/>
            ${ticksMarkup}
            ${barsMarkup}
            <text x="${padding.left - 52}" y="${padding.top + chartHeight / 2}" text-anchor="middle" font-size="11" fill="#666" transform="rotate(-90, ${padding.left - 52}, ${padding.top + chartHeight / 2})">Cost</text>
        </svg>
    `;
}

/**
 * Renders a static ROI Cumulative Cash Flow Line Chart SVG for print reports.
 */
export function renderStaticRoiLineChartSvg(data, breakEvenYearLabel = '', strokeColor = '#8884d8') {
    const svgWidth = 680;
    const height = 240;
    const values = data.map((d) => Number(d.cumulativeCashFlow || 0));
    const roiMin = Math.min(...values, 0);
    const roiMax = Math.max(...values, 1);
    const roiRange = Math.max(roiMax - roiMin, 1);
    const roiBuffer = roiRange * 0.05;
    const yMin = roiMin - roiBuffer;
    const yMax = roiMax + roiBuffer;
    const padding = { top: 30, right: 30, bottom: 40, left: 78 };
    const chartWidth = svgWidth - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    const xScale = (idx) => (data.length <= 1 ? padding.left + chartWidth / 2 : padding.left + (idx / (data.length - 1)) * chartWidth);
    const yScale = (val) => (yMax === yMin ? padding.top + chartHeight / 2 : padding.top + chartHeight - ((val - yMin) / (yMax - yMin)) * chartHeight);

    const ticks = Array.from({ length: 6 }, (_, i) => yMin + (yMax - yMin) * (i / 5));
    const ticksMarkup = ticks.map((tick) => {
        const y = yScale(tick);
        return `
            <line x1="${padding.left - 5}" y1="${y}" x2="${padding.left}" y2="${y}" stroke="#333" stroke-width="1"/>
            <text x="${padding.left - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#666">${escapeHtml(formatToLakhs(tick))}</text>
            <line x1="${padding.left}" y1="${y}" x2="${padding.left + chartWidth}" y2="${y}" stroke="#e0e0e0" stroke-width="0.7" stroke-dasharray="4,4"/>
        `;
    }).join('');

    const xLabels = data.map((item, idx) => {
        if (data.length > 8 && idx % 2 !== 0 && idx !== data.length - 1) return '';
        const x = xScale(idx);
        const label = typeof item.year === 'number' ? `Year ${item.year}` : item.year;
        return `
            <line x1="${x}" y1="${padding.top + chartHeight}" x2="${x}" y2="${padding.top + chartHeight + 5}" stroke="#333" stroke-width="1"/>
            <text x="${x}" y="${padding.top + chartHeight + 18}" text-anchor="middle" font-size="10" fill="#666">${escapeHtml(label)}</text>
        `;
    }).join('');

    const zeroY = yScale(0);
    const points = data.map((item, idx) => ({ x: xScale(idx), y: yScale(Number(item.cumulativeCashFlow || 0)) }));
    const pathD = points.map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`).join(' ');
    const breakEvenIdx = breakEvenYearLabel
        ? data.findIndex((d) => (`Year ${d.year}` === breakEvenYearLabel || d.year === breakEvenYearLabel))
        : -1;

    const breakEvenVertical = breakEvenIdx !== -1
        ? `<line x1="${xScale(breakEvenIdx)}" y1="${padding.top}" x2="${xScale(breakEvenIdx)}" y2="${padding.top + chartHeight}" stroke="#ef4444" stroke-width="1.8" stroke-dasharray="5,4"/>
           <text x="${xScale(breakEvenIdx)}" y="${padding.top - 8}" text-anchor="middle" font-size="10" fill="#ef4444" font-weight="bold">Break-even</text>`
        : '';

    return `
        <svg viewBox="0 0 ${svgWidth} ${height}" class="roi-report-svg" role="img" aria-label="Return on Investment (ROI)">
            <line x1="${padding.left}" y1="${padding.top}" x2="${padding.left}" y2="${padding.top + chartHeight}" stroke="#333" stroke-width="1.4"/>
            <line x1="${padding.left}" y1="${padding.top + chartHeight}" x2="${padding.left + chartWidth}" y2="${padding.top + chartHeight}" stroke="#333" stroke-width="1.4"/>
            ${ticksMarkup}
            ${zeroY >= padding.top && zeroY <= padding.top + chartHeight
                ? `<line x1="${padding.left}" y1="${zeroY}" x2="${padding.left + chartWidth}" y2="${zeroY}" stroke="#000" stroke-width="1.4" stroke-dasharray="5,4"/>
                   <text x="${padding.left + chartWidth - 4}" y="${zeroY - 5}" text-anchor="end" font-size="10" fill="#ef4444" font-weight="bold">Break-even</text>`
                : ''}
            ${breakEvenVertical}
            ${xLabels}
            <path d="${pathD}" fill="none" stroke="${strokeColor}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
            ${points.map((pt) => `<circle cx="${pt.x}" cy="${pt.y}" r="4" fill="${strokeColor}" stroke="#fff" stroke-width="1.5"/>`).join('')}
        </svg>
    `;
}
