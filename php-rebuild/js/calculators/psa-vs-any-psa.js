import { initCalculatorForm } from './_form.js';

const money = value => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}/-`;
const num = (value, digits = 2) => Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: digits });
const axis = value => { const n = Number(value || 0); if (Math.abs(n) >= 10000000) return `₹${(n / 10000000).toFixed(1)}Cr`; if (Math.abs(n) >= 100000) return `₹${(n / 100000).toFixed(1)}L`; return `₹${Math.round(n).toLocaleString('en-IN')}`; };
const set = (root, key, value) => { const node = root.querySelector(`[data-any-result="${key}"]`); if (node) node.textContent = value; };

function tooltip(svg, x, y, lines) {
    let group = svg.querySelector('.roi-svg-tooltip');
    if (!group) { svg.insertAdjacentHTML('beforeend', '<g class="roi-svg-tooltip"><rect></rect><text></text></g>'); group = svg.querySelector('.roi-svg-tooltip'); }
    const text = group.querySelector('text'); text.innerHTML = lines.map((line, i) => `<tspan x="${x + 10}" dy="${i ? 16 : 0}">${line}</tspan>`).join('');
    const width = Math.max(...lines.map(line => line.length)) * 6.2 + 20; group.querySelector('rect').setAttribute('x', x); group.querySelector('rect').setAttribute('y', y); group.querySelector('rect').setAttribute('width', width); group.querySelector('rect').setAttribute('height', lines.length * 16 + 12); text.setAttribute('x', x + 10); text.setAttribute('y', y + 20); group.removeAttribute('hidden');
}
function hideTooltip(svg) { svg.querySelector('.roi-svg-tooltip')?.setAttribute('hidden', 'hidden'); }

function drawCostChart(svg, yearly) {
    const rows = yearly.filter(row => row.year >= 0); const values = rows.flatMap(row => [row.absstemCost, row.competitionCost]); const max = Math.max(1, ...values) * 1.1; const left = 45, top = 20, width = 390, height = 145;
    const point = (value, index) => `${left + index * width / Math.max(1, rows.length - 1)},${top + (max - value) * height / max}`;
    svg.innerHTML = `<g class="roi-chart-grid">${[0,1,2,3,4].map(i => { const y = top + i * height / 4; return `<line x1="${left}" x2="438" y1="${y}" y2="${y}"/><text x="40" y="${y + 4}" text-anchor="end">${axis(max * (4-i) / 4)}</text>`; }).join('')}</g><polyline class="roi-line roi-line--green" points="${rows.map((row,i) => point(row.absstemCost,i)).join(' ')}"/><polyline class="roi-line roi-line--blue" points="${rows.map((row,i) => point(row.competitionCost,i)).join(' ')}"/>${rows.map((row,i) => `<circle tabindex="0" data-any-cost-index="${i}" data-series="absstem" class="roi-point roi-point--green" cx="${point(row.absstemCost,i).split(',')[0]}" cy="${point(row.absstemCost,i).split(',')[1]}" r="4"/><circle tabindex="0" data-any-cost-index="${i}" data-series="competition" class="roi-point roi-point--blue" cx="${point(row.competitionCost,i).split(',')[0]}" cy="${point(row.competitionCost,i).split(',')[1]}" r="4"/>`).join('')}<text x="45" y="207">Year 0</text><text x="390" y="207">Year 10</text>`;
    svg.querySelectorAll('[data-any-cost-index]').forEach(dot => { const index = Number(dot.dataset.anyCostIndex); const enter = () => { dot.classList.add('is-hovered'); const row = rows[index]; tooltip(svg, Math.min(320, Number(dot.getAttribute('cx')) + 8), 28, [`Year ${row.year}`, `Absstem: ${money(row.absstemCost)}`, `Competition: ${money(row.competitionCost)}`]); }; const leave = () => { dot.classList.remove('is-hovered'); hideTooltip(svg); }; dot.addEventListener('mouseenter', enter); dot.addEventListener('focus', enter); dot.addEventListener('mouseleave', leave); dot.addEventListener('blur', leave); }); svg.addEventListener('mouseleave', () => hideTooltip(svg));
}

function drawPowerChart(svg, results) {
    const values = [Number(results.absstem.totalInputPower), Number(results.competition.totalInputPower)]; const max = Math.max(1, ...values) * 1.2; const base = 180, height = 145, x = [150, 310];
    svg.innerHTML = `<g class="roi-chart-grid">${[0,1,2,3,4].map(i => { const y = base - i * 40; return `<line x1="48" x2="438" y1="${y}" y2="${y}"/><text x="42" y="${y + 4}" text-anchor="end">${(max*i/4).toFixed(1)} kW</text>`; }).join('')}</g>${values.map((value,i) => { const h = value / max * height; return `<rect tabindex="0" data-any-power-index="${i}" class="roi-bar ${i ? 'roi-bar--blue' : 'roi-bar--green'}" x="${x[i]}" y="${base-h}" width="42" height="${h}"/><text x="${x[i]+21}" y="207" text-anchor="middle">${i ? 'Competition' : 'Absstem'}</text>`; }).join('')}`;
    svg.querySelectorAll('[data-any-power-index]').forEach(bar => { const i = Number(bar.dataset.anyPowerIndex); const enter = () => { bar.classList.add('is-hovered'); tooltip(svg, Math.min(320, Number(bar.getAttribute('x')) + 38), 28, [i ? 'Competition' : 'Absstem', `Power: ${num(values[i])} kW`]); }; const leave = () => { bar.classList.remove('is-hovered'); hideTooltip(svg); }; bar.addEventListener('mouseenter', enter); bar.addEventListener('focus', enter); bar.addEventListener('mouseleave', leave); bar.addEventListener('blur', leave); }); svg.addEventListener('mouseleave', () => hideTooltip(svg));
}

function drawCostPie(svg, results) {
    const values = [Number(results.absstem.annualPowerCost), Number(results.competition.annualPowerCost)]; const total = values.reduce((a,b)=>a+b,0); const radius = 62, cx = 180, cy = 100; let angle = -Math.PI/2;
    const slice = (value, index) => { const next = angle + (total ? value/total : 0) * Math.PI*2; const large = next-angle > Math.PI ? 1 : 0; const x1=cx+radius*Math.cos(angle), y1=cy+radius*Math.sin(angle), x2=cx+radius*Math.cos(next), y2=cy+radius*Math.sin(next); const path = total && value ? `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2} Z` : ''; angle=next; return `<path tabindex="0" data-any-pie-index="${index}" class="roi-pie roi-pie--${index ? 'blue' : 'green'}" d="${path}"/>`; };
    svg.innerHTML = `${values.map(slice).join('')}<text x="260" y="75">Absstem: ${axis(values[0])}</text><text x="260" y="105">Competition: ${axis(values[1])}</text>`;
    svg.querySelectorAll('[data-any-pie-index]').forEach(path => { const i=Number(path.dataset.anyPieIndex); const enter=()=>{path.classList.add('is-hovered');tooltip(svg,230,25,[i?'Competition':'Absstem',`Annual Power Cost: ${money(values[i])}`]);}; const leave=()=>{path.classList.remove('is-hovered');hideTooltip(svg);}; path.addEventListener('mouseenter',enter);path.addEventListener('focus',enter);path.addEventListener('mouseleave',leave);path.addEventListener('blur',leave); }); svg.addEventListener('mouseleave',()=>hideTooltip(svg));
}

function updateFlowOptions(root, catalog) {
    const gas = root.querySelector('select[name="gasType"]').value; const purity = Number(root.querySelector('select[name="absstemPurity"]').value); const flow = root.querySelector('select[name="absstemFlow"]'); const compressorMax = Math.max(...catalog.compressors.map(item => item.airFlow)); const rows = catalog[gas].filter(item => Number(item.purity) === purity && Number(item.airRequirement) <= compressorMax);
    const current = flow.value; flow.innerHTML = '<option value="">Select Flow</option>' + rows.map(item => `<option value="${item.flow}" data-air-requirement="${item.airRequirement}">${item.flow} Nm³/hr</option>`).join(''); if (rows.some(item => String(item.flow) === current)) flow.value = current;
}

async function calculate(root, catalog) {
    const form = root.querySelector('[data-calculator-form]'); const payload = Object.fromEntries([...form.querySelectorAll('[data-input]')].map(input => [input.name, input.value])); const selected = root.querySelector('select[name="absstemFlow"]')?.selectedOptions[0];
    if (selected?.dataset.airRequirement) payload.absstemAirRequirement = selected.dataset.airRequirement;
    const selectedFlow = Number(payload.absstemFlow || 0); const compressors = catalog.compressors.filter(item => Number(item.airFlow) >= Number(payload.absstemAirRequirement || 0)).sort((a,b)=>a.airFlow-b.airFlow); const compressor = selectedFlow > 0 ? compressors[0] : undefined; payload.absstemCompressorKW = compressor?.kw || 0; payload.absstemCompressorAirFlow = compressor?.airFlow || 0;
    root.querySelector('[data-any-derived="compressor-kw"]').textContent = compressor ? `${num(compressor.kw)} kW` : '— kW'; root.querySelector('[data-any-derived="air-requirement"]').textContent = selected?.dataset.airRequirement ? `${num(selected.dataset.airRequirement)} CFM` : '— CFM';
    const response = await fetch('api/calculate-any-psa.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}); const json=await response.json(); if(!json.ok) throw new Error(json.error || 'Calculation failed'); const r=json.results;
    const a=r.absstem,c=r.competition;
    set(root,'absstem-model',selectedFlow?`Model-${selectedFlow}`:'—');set(root,'absstem-compressor',compressor?`${num(compressor.kw)} kW - ${num(compressor.airFlow)} CFM`:'—');set(root,'absstem-flow',`${num(a.nitrogenSupply)} Nm³/hr`);set(root,'absstem-kw',`${num(a.compressorKW)} kW`);set(root,'absstem-power',`${num(a.totalInputPower)} kW`);set(root,'absstem-specific',`${num(a.specificPower,3)} kW/Nm³`);set(root,'absstem-utilization',num(a.utilizationFactor));set(root,'absstem-annual-power',money(a.annualPowerCost));set(root,'absstem-ten-year',money(a.tenYearCost));
    set(root,'competition-flow',`${num(c.flow)} Nm³/hr`);set(root,'competition-kw',`${num(c.compressorKW)} kW`);set(root,'competition-power',`${num(c.totalInputPower)} kW`);set(root,'competition-specific',`${num(c.specificPower,3)} kW/Nm³`);set(root,'competition-utilization',num(c.utilizationFactor));set(root,'competition-annual-power',money(c.annualPowerCost));set(root,'competition-ten-year',money(c.tenYearCost));
    root.querySelectorAll('[data-any-year]').forEach(row=>{const year=r.comparison.yearlyData.find(item=>item.year===Number(row.dataset.anyYear));if(year){row.querySelector('[data-any-competition]').textContent=money(year.competitionCost);row.querySelector('[data-any-absstem]').textContent=money(year.absstemCost);row.querySelector('[data-any-savings]').textContent=money(year.savings);}});
    drawCostChart(root.querySelector('[data-chart="any-psa-cost"]'),r.comparison.yearlyData);drawPowerChart(root.querySelector('[data-chart="any-psa-power"]'),r);drawCostPie(root.querySelector('[data-chart="any-psa-cost-pie"]'),r);
}

export function initPsaVsAnyPsa(root) {
    const catalog = JSON.parse(root.ownerDocument.querySelector('[data-any-psa-catalog]')?.textContent || '{"nitrogen":[],"oxygen":[],"compressors":[]}');
    catalog.compressors = catalog.compressors?.length ? catalog.compressors : [];
    const safe = () => calculate(root,catalog).catch(error=>{const status=root.querySelector('[data-result-status]');if(status)status.textContent=error.message;});
    initCalculatorForm(root,'PSA Vs Any PSA',{onPreview:safe,onReset:safe});
    const gas=root.querySelector('select[name="gasType"]'),purity=root.querySelector('select[name="absstemPurity"]'),flow=root.querySelector('select[name="absstemFlow"]');
    const refresh=()=>{if(gas.value==='oxygen'){purity.innerHTML='<option value="95">95%</option>';purity.value='95';}updateFlowOptions(root,catalog);safe();};
    gas.addEventListener('change',refresh);purity.addEventListener('change',()=>{updateFlowOptions(root,catalog);safe();});flow.addEventListener('change',safe);root.querySelectorAll('[data-input]').forEach(input=>input.addEventListener('change',safe));
    root.querySelector('[data-download-pdf]')?.addEventListener('click',()=>{document.body.classList.add('roi-printing');window.print();window.setTimeout(()=>document.body.classList.remove('roi-printing'),500);});
    updateFlowOptions(root,catalog);safe();
}
