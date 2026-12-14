import { initCalculatorForm } from './_form.js';

const money = value => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}/-`;
const num = (value, digits = 2) => Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: digits });
const lakhs = value => `₹${(Number(value || 0) / 100000).toFixed(1)}L`;
const axisMoney = value => { const amount = Number(value || 0); const absolute = Math.abs(amount); if (absolute >= 10000000) return `₹${(amount / 10000000).toFixed(1)}Cr`; if (absolute >= 100000) return `₹${(amount / 100000).toFixed(1)}L`; if (absolute >= 1000) return `₹${(amount / 1000).toFixed(1)}K`; return `₹${amount.toFixed(0)}`; };
const set = (root, key, value) => { const node = root.querySelector(`[data-result="${key}"]`); if (node) node.textContent = value; };

function tooltip(svg, x, y, lines) {
    let group = svg.querySelector('.roi-svg-tooltip');
    if (!group) { svg.insertAdjacentHTML('beforeend', '<g class="roi-svg-tooltip"><rect></rect><text></text></g>'); group = svg.querySelector('.roi-svg-tooltip'); }
    const text = group.querySelector('text');
    text.innerHTML = lines.map((line, i) => `<tspan x="${x + 10}" dy="${i ? 16 : 0}">${line}</tspan>`).join('');
    const width = Math.max(...lines.map(line => line.length)) * 6.2 + 20;
    group.querySelector('rect').setAttribute('x', x); group.querySelector('rect').setAttribute('y', y); group.querySelector('rect').setAttribute('width', width); group.querySelector('rect').setAttribute('height', lines.length * 16 + 12); text.setAttribute('x', x + 10); text.setAttribute('y', y + 20); group.removeAttribute('hidden');
}
function hideTooltip(svg) { svg.querySelector('.roi-svg-tooltip')?.setAttribute('hidden', 'hidden'); }

function drawDualCostChart(svg, data) {
    const cylinderMax = Math.max(1, ...data.map(item => item.cylinderSystem)); const psaMax = Math.max(1, ...data.map(item => item.psaSystem));
    const top = 22, base = 182, height = 145, x = [150, 330];
    svg.innerHTML = `<g class="roi-chart-grid">${[0,1,2,3,4].map(i => { const y = base - i * 40; return `<line x1="48" x2="438" y1="${y}" y2="${y}"/><text x="42" y="${y + 4}" text-anchor="end">${lakhs(cylinderMax * 1.2 * i / 4)}</text><text x="444" y="${y + 4}">${lakhs(psaMax * 1.2 * i / 4)}</text>`; }).join('')}</g>`;
    data.forEach((item, index) => { const cx = x[index]; const cylinderHeight = item.cylinderSystem / (cylinderMax * 1.2) * height; const psaHeight = item.psaSystem / (psaMax * 1.2) * height; svg.insertAdjacentHTML('beforeend', `<rect data-cylinder-chart-index="${index}" class="roi-bar roi-bar--blue" x="${cx - 30}" y="${base - cylinderHeight}" width="25" height="${cylinderHeight}"/><rect data-cylinder-chart-index="${index}" class="roi-bar roi-bar--green" x="${cx + 3}" y="${base - psaHeight}" width="25" height="${psaHeight}"/><text x="${cx}" y="207" text-anchor="middle">${item.label}</text>`); });
    svg.querySelectorAll('[data-cylinder-chart-index]').forEach(bar => { const index = Number(bar.dataset.cylinderChartIndex); const enter = () => { svg.querySelectorAll(`[data-cylinder-chart-index="${index}"]`).forEach(node => node.classList.add('is-hovered')); tooltip(svg, Math.min(330, Number(bar.getAttribute('x')) + 30), 28, [data[index].label, `Cylinder System: ${money(data[index].cylinderSystem)}`, `PSA System: ${money(data[index].psaSystem)}`]); }; const leave = () => { svg.querySelectorAll(`[data-cylinder-chart-index="${index}"]`).forEach(node => node.classList.remove('is-hovered')); hideTooltip(svg); }; bar.addEventListener('mouseenter', enter); bar.addEventListener('focus', enter); bar.addEventListener('mouseleave', leave); bar.addEventListener('blur', leave); });
    svg.addEventListener('mouseleave', () => hideTooltip(svg));
}

function drawRoiChart(svg, data) {
    if (!data.length) return;
    const values = data.map(item => Number(item.cumulativeCashFlow)); const min = Math.min(0, ...values); const max = Math.max(1, ...values); const top = 22, height = 145, left = 48, width = 388;
    const point = (value, index) => `${left + index * width / (data.length - 1)},${top + (max - value) * height / (max - min)}`; const zeroY = top + (max - 0) * height / (max - min);
    svg.innerHTML = `<g class="roi-chart-grid">${[0,1,2,3,4].map(i => { const y = top + i * height / 4; const value = max - (max - min) * i / 4; return `<line x1="${left}" x2="438" y1="${y}" y2="${y}"/><text x="42" y="${y + 4}" text-anchor="end">${axisMoney(value)}</text>`; }).join('')}</g><line class="roi-break-even" x1="${left}" x2="438" y1="${zeroY}" y2="${zeroY}"/><polyline class="roi-line" points="${values.map(point).join(' ')}"/>${values.map((value, index) => `<circle tabindex="0" data-cylinder-roi-index="${index}" class="roi-point" cx="${point(value,index).split(',')[0]}" cy="${point(value,index).split(',')[1]}" r="4"/>`).join('')}<text x="48" y="207">Year 1</text><text x="390" y="207">Year 10</text>`;
    svg.querySelectorAll('[data-cylinder-roi-index]').forEach(dot => { const index = Number(dot.dataset.cylinderRoiIndex); const enter = () => { dot.classList.add('is-hovered'); tooltip(svg, Math.min(330, Number(dot.getAttribute('cx')) + 8), 28, [`Year ${index + 1}`, `Cumulative Cash Flow: ${money(values[index])}`]); }; const leave = () => { dot.classList.remove('is-hovered'); hideTooltip(svg); }; dot.addEventListener('mouseenter', enter); dot.addEventListener('focus', enter); dot.addEventListener('mouseleave', leave); dot.addEventListener('blur', leave); });
    svg.addEventListener('mouseleave', () => hideTooltip(svg));
}

function openPrintReport() { document.body.classList.add('roi-printing'); window.print(); window.setTimeout(() => document.body.classList.remove('roi-printing'), 500); }

async function calculate(root) {
    const form = root.querySelector('[data-calculator-form]');
    const payload = Object.fromEntries([...form.querySelectorAll('[data-input]')].map(input => [input.name, input.value]));
    const response = await fetch('api/calculate-cylinders.php', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload) });
    const json = await response.json(); if (!json.ok) throw new Error(json.error || 'Calculation failed');
    const r = json.results;
    set(root, 'cylinder-unit-cost', `₹${num(r.unitPricePerM3)}/-`); set(root, 'cylinder-monthly-expense', money(r.monthlyExpenseCylinder)); set(root, 'cylinder-operator-cost', money(r.cylinderOperatorCostYear)); set(root, 'cylinder-rental-cost', money(r.annualRentalCost)); set(root, 'cylinder-annual-cost', money(r.totalRunningCostCylinder));
    set(root, 'flow-required', `${num(r.perHourConsumption)} m³/hr`); set(root, 'psa-flow', `${num(r.psaTotalFlow)} m³/hr`); set(root, 'psa-unit-cost', `₹${num(r.unitPricePSA)}/-`); set(root, 'power-consumption', `${num(r.power)} kW`); set(root, 'psa-operator-cost', money(r.psaOperatorCostYear)); set(root, 'utilization-factor', num(r.utilizationFactor)); set(root, 'psa-annual-cost', money(r.totalRunningCostPSA));
    const flow = root.querySelector('input[name="psaPlantFlow"]'); const kw = root.querySelector('input[name="compressorKW"]'); if (flow) flow.value = num(r.psaTotalFlow); if (kw) kw.value = num(r.matchedCompressorKW);
    root.querySelectorAll('[data-cylinder-year]').forEach(row => { const year = r.yearlyData.find(item => item.year === Number(row.dataset.cylinderYear)); if (year) { row.querySelector('[data-cylinder-current]').textContent = money(year.currentSystemCost); row.querySelector('[data-cylinder-psa]').textContent = money(year.psaSystemCost); row.querySelector('[data-cylinder-savings]').textContent = money(year.cumulativeSavings); } });
    drawDualCostChart(root.querySelector('[data-chart="cylinder-cost"]'), r.chartData); drawRoiChart(root.querySelector('[data-chart="cylinder-roi"]'), r.roiData);
}

export function initPsaVsCylinders(root) {
    const calculateSafely = () => calculate(root).catch(error => { const status = root.querySelector('[data-result-status]'); if (status) status.textContent = error.message; });
    initCalculatorForm(root, 'PSA Vs Cylinders', { onPreview: calculateSafely, onReset: calculateSafely });
    root.querySelectorAll('[data-input]').forEach(input => input.addEventListener('change', calculateSafely));
    ['psaPlantFlow', 'compressorKW'].forEach(name => { const input = root.querySelector(`input[name="${name}"]`); if (input) input.readOnly = true; });
    const volume = root.querySelector('select[name="cylinderVolume"]'); const customField = root.querySelector('input[name="cylinderVolumeCustom"]')?.closest('.roi-field');
    const updateCustom = () => { if (customField) customField.hidden = volume?.value !== 'other'; }; volume?.addEventListener('change', updateCustom); updateCustom();
    root.querySelector('[data-download-pdf]')?.addEventListener('click', openPrintReport);
    calculateSafely();
}
