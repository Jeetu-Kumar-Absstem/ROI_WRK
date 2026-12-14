import { initCalculatorForm } from './_form.js';

const money = value => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}/-`;
const num = (value, digits = 2) => Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: digits });
const set = (root, key, value) => { const el = root.querySelector(`[data-result="${key}"]`); if (el) el.textContent = value; };
const lakhs = value => `₹${(Number(value || 0) / 100000).toFixed(1)} Lakhs`;

function showChartTooltip(svg, x, y, lines) {
    let tooltip = svg.querySelector('.roi-svg-tooltip');
    if (!tooltip) { svg.insertAdjacentHTML('beforeend', '<g class="roi-svg-tooltip" aria-live="polite"><rect></rect><text></text></g>'); tooltip = svg.querySelector('.roi-svg-tooltip'); }
    const text = tooltip.querySelector('text');
    text.innerHTML = lines.map((line, index) => `<tspan x="${x + 10}" dy="${index ? 16 : 0}">${line}</tspan>`).join('');
    const width = Math.max(...lines.map(line => line.length)) * 6.2 + 20;
    tooltip.querySelector('rect').setAttribute('x', String(x)); tooltip.querySelector('rect').setAttribute('y', String(y)); tooltip.querySelector('rect').setAttribute('width', String(width)); tooltip.querySelector('rect').setAttribute('height', String(lines.length * 16 + 12));
    text.setAttribute('x', String(x + 10)); text.setAttribute('y', String(y + 20)); tooltip.removeAttribute('hidden');
}

function hideChartTooltip(svg) { const tooltip = svg?.querySelector('.roi-svg-tooltip'); if (tooltip) tooltip.setAttribute('hidden', 'hidden'); }

function drawCostChart(svg, data) {
    if (!svg) return;
    const max = Math.max(1, ...data.flatMap(item => [item.monthlyCost, item.annualCost]));
    const chartMax = Math.ceil(max / 15000000) * 15000000 || max;
    const x = [120, 320], top = 22, base = 182, scale = 145 / chartMax;
    const labels = [0, 1, 2, 3, 4].map(i => chartMax * i / 4);
    svg.innerHTML = `<g class="roi-chart-grid">${labels.map((value, i) => { const y = base - i * 40; return `<line x1="48" x2="438" y1="${y}" y2="${y}"/><text x="42" y="${y + 4}" text-anchor="end">₹${(value / 100000).toFixed(1)}L</text>`; }).join('')}</g>`;
    data.forEach((item, i) => { const cx = x[i]; const mh = item.monthlyCost * scale; const ah = item.annualCost * scale; svg.insertAdjacentHTML('beforeend', `<rect data-chart-index="${i}" class="roi-bar roi-bar--blue" x="${cx - 32}" y="${base - mh}" width="26" height="${mh}"/><rect data-chart-index="${i}" class="roi-bar roi-bar--green" x="${cx + 2}" y="${base - ah}" width="26" height="${ah}"/><text x="${cx}" y="207" text-anchor="middle">${i ? 'Proposed PSA System' : 'Current Liquid Supply'}</text>`); });
    svg.querySelectorAll('[data-chart-index]').forEach(bar => { const index = Number(bar.dataset.chartIndex); const item = data[index]; const enter = () => { svg.querySelectorAll(`[data-chart-index="${index}"]`).forEach(node => node.classList.add('is-hovered')); showChartTooltip(svg, Math.min(330, Number(bar.getAttribute('x')) + 30), 28, [item.label, `Monthly Cost: ${lakhs(item.monthlyCost)}`, `Annual Cost: ${lakhs(item.annualCost)}`]); }; const leave = () => { svg.querySelectorAll(`[data-chart-index="${index}"]`).forEach(node => node.classList.remove('is-hovered')); hideChartTooltip(svg); }; bar.addEventListener('mouseenter', enter); bar.addEventListener('focus', enter); bar.addEventListener('mouseleave', leave); bar.addEventListener('blur', leave); });
    svg.addEventListener('mouseleave', () => hideChartTooltip(svg));
}

function drawRoiChart(svg, data) {
    if (!svg || !data.length) return;
    const values = data.map(item => Number(item.cumulativeCashFlow)); const min = Math.min(0, ...values); const max = Math.max(1, ...values) * 1.05; const w = 388, h = 145, left = 48, top = 22;
    const point = (value, index) => `${left + index * (w / (data.length - 1))},${top + (max - value) * h / (max - min)}`;
    const zeroY = top + (max - 0) * h / (max - min);
    svg.innerHTML = `<g class="roi-chart-grid">${[0,1,2,3,4].map(i => { const y = top + i * h / 4; const value = max - (max - min) * i / 4; return `<line x1="${left}" x2="438" y1="${y}" y2="${y}"/><text x="42" y="${y + 4}" text-anchor="end">₹${(value / 100000).toFixed(1)}L</text>`; }).join('')}</g><line class="roi-break-even" x1="${left}" x2="438" y1="${zeroY}" y2="${zeroY}"/><text class="roi-break-even-label" x="438" y="${zeroY - 5}" text-anchor="end">Break-even</text><polyline class="roi-line" points="${values.map(point).join(' ')}"/>${values.map((v,i) => `<circle tabindex="0" data-roi-index="${i}" class="roi-point" cx="${point(v,i).split(',')[0]}" cy="${point(v,i).split(',')[1]}" r="4"/>`).join('')}<text x="48" y="207">Year 1</text><text x="390" y="207">Year 10</text>`;
    svg.querySelectorAll('[data-roi-index]').forEach(dot => { const index = Number(dot.dataset.roiIndex); const enter = () => { dot.classList.add('is-hovered'); const x = Number(dot.getAttribute('cx')); showChartTooltip(svg, Math.min(330, x + 8), 28, [`Year ${index + 1}`, `Cumulative Cash Flow: ${lakhs(values[index])}`]); }; const leave = () => { dot.classList.remove('is-hovered'); hideChartTooltip(svg); }; dot.addEventListener('mouseenter', enter); dot.addEventListener('focus', enter); dot.addEventListener('mouseleave', leave); dot.addEventListener('blur', leave); });
    svg.addEventListener('mouseleave', () => hideChartTooltip(svg));
}

function openPrintReport(root) {
    document.body.classList.add('roi-printing');
    window.print();
    window.setTimeout(() => document.body.classList.remove('roi-printing'), 500);
}

async function calculate(root) {
    const form = root.querySelector('[data-calculator-form]');
    const payload = Object.fromEntries([...form.querySelectorAll('[data-input]')].map(input => [input.name, input.value]));
    const response = await fetch('api/calculate-liquid.php', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload) });
    const json = await response.json();
    if (!json.ok) throw new Error(json.error || 'Calculation failed');
    const r = json.results;
    root.querySelector('[data-derived="daily-nm3"]').textContent = num(r.monthlyConsumption / Number(payload.workingDaysPerMonth || 1));
    root.querySelector('[data-derived="unit-price"]').textContent = `₹${num(r.unitPricePerM3)}`;
    set(root, 'monthly-consumption', `${num(r.monthlyConsumption)} Nm³`); set(root, 'current-unit-cost', `₹${num(r.unitPricePerM3)} /Nm³`); set(root, 'monthly-gas-cost', money(Number(r.monthlyConsumption) * Number(r.unitPricePerM3))); set(root, 'monthly-rental', money(payload.monthlyRentalCost)); set(root, 'current-monthly-cost', money(r.monthlyExpenseCylinder));
    set(root, 'hourly-consumption', `${num(r.perHourConsumption)} Nm³/hr`); set(root, 'psa-flow', `${num(r.psaPlantFlow)} Nm³/hr`); set(root, 'compressor-kw', `${num(r.compressorKW)} kW`); set(root, 'booster-kw', `${num(payload.boosterUnitKW)} kW`); set(root, 'power-consumption', `${num(r.power)} kW`); set(root, 'psa-unit-cost', `₹${num(r.unitPricePSA)} /Nm³`); set(root, 'monthly-power-cost', money(r.monthlyPSAPowerCost)); set(root, 'monthly-maintenance', money(r.monthlyMaintenanceCostPerMonth)); set(root, 'psa-monthly-cost', money(r.monthlyPSACost));
    const flow = root.querySelector('input[name="psaPlantFlow"]'); const kw = root.querySelector('input[name="compressorKW"]'); if (flow) flow.value = num(r.psaPlantFlow); if (kw) kw.value = num(r.compressorKW);
    root.querySelectorAll('[data-yearly-row]').forEach(row => { const y = r.yearlyData.find(item => item.year === Number(row.dataset.yearlyRow)); if (y) { row.querySelector('[data-yearly-current]').textContent = money(y.currentSystemCost); row.querySelector('[data-yearly-psa]').textContent = money(y.psaSystemCost); row.querySelector('[data-yearly-savings]').textContent = money(y.cumulativeSavings); } });
    drawCostChart(root.querySelector('[data-chart="cost"]'), r.chartData); drawRoiChart(root.querySelector('[data-chart="roi"]'), r.roiData);
}

export function initPsaVsLiquid(root) {
    const calculateSafely = () => calculate(root).catch(error => { const status = root.querySelector('[data-result-status]'); if (status) status.textContent = error.message; });
    initCalculatorForm(root, 'PSA Vs Liquid', { onPreview: calculateSafely, onReset: calculateSafely });
    root.querySelectorAll('[data-input]').forEach(input => input.addEventListener('change', calculateSafely));
    ['psaPlantFlow', 'compressorKW'].forEach(name => { const input = root.querySelector(`input[name="${name}"]`); if (input) input.readOnly = true; });
    const downloadButton = root.querySelector('[data-download-pdf]');
    if (downloadButton) downloadButton.addEventListener('click', () => openPrintReport(root));
    calculateSafely();
}
