import { escapeHtml } from './formatters.js';

const HOST_REGISTRY = new WeakMap();
let sharedResizeObserver = null;

function getResizeObserver() {
    if (sharedResizeObserver || typeof ResizeObserver === 'undefined') return sharedResizeObserver;
    sharedResizeObserver = new ResizeObserver((entries) => {
        entries.forEach((entry) => {
            const state = HOST_REGISTRY.get(entry.target);
            if (!state || !state.drawFn) return;
            const width = Math.round(entry.contentRect.width);
            if (width > 20 && width !== state.lastWidth) {
                state.lastWidth = width;
                state.drawFn();
            }
        });
    });
    return sharedResizeObserver;
}

function setupHost(target, defaultHeight, drawFn) {
    if (!target) return null;
    const isSvg = target.tagName && target.tagName.toLowerCase() === 'svg';
    const host = isSvg ? target.parentElement : target;
    if (!host) return null;

    host.classList.add('roi-recharts-host');
    host.style.position = 'relative';
    host.style.width = '100%';
    host.style.height = `${defaultHeight}px`;

    let svg = isSvg ? target : host.querySelector('svg');
    if (!svg) {
        svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        host.prepend(svg);
    }
    svg.classList.add('roi-recharts-svg');
    svg.style.width = '100%';
    svg.style.height = `${defaultHeight}px`;
    svg.style.display = 'block';
    svg.style.overflow = 'visible';

    let tooltip = host.querySelector('.roi-recharts-tooltip');
    if (!tooltip) {
        tooltip = document.createElement('div');
        tooltip.className = 'roi-recharts-tooltip';
        tooltip.setAttribute('hidden', 'hidden');
        host.appendChild(tooltip);
    }

    let state = HOST_REGISTRY.get(host);
    if (!state) {
        state = { lastWidth: 0, drawFn: null };
        HOST_REGISTRY.set(host, state);
        const ro = getResizeObserver();
        if (ro) ro.observe(host);
    }
    state.drawFn = () => renderWithMeasuredWidth(host, svg, tooltip, defaultHeight, drawFn);
    state.drawFn();
    return { host, svg, tooltip };
}

function renderWithMeasuredWidth(host, svg, tooltip, height, drawFn) {
    const measured = Math.round(host.clientWidth || host.getBoundingClientRect().width || 0);
    const width = measured > 40 ? measured : 420;
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    drawFn(host, svg, tooltip, width, height);
}

/**
 * Generates Recharts-style crisp human-friendly axis ticks starting from 0.
 */
export function computeZeroBasedTicks(maxValue, intervalCount = 4, fixedStep = 0) {
    const safeMax = Math.max(1e-6, Number(maxValue || 0));
    if (fixedStep > 0) {
        const steps = Math.max(4, Math.ceil(safeMax / fixedStep));
        return Array.from({ length: steps + 1 }, (_, i) => i * fixedStep);
    }
    const rawStep = safeMax / intervalCount;
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const normalized = rawStep / magnitude;
    const niceCandidates = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    const niceFactor = niceCandidates.find((c) => c >= normalized - 1e-9) || 10;
    const step = niceFactor * magnitude;
    const ticks = Array.from({ length: intervalCount + 1 }, (_, i) => i * step);
    if (ticks[ticks.length - 1] < safeMax) {
        return Array.from({ length: intervalCount + 1 }, (_, i) => i * (step * 1.25));
    }
    return ticks;
}

/**
 * Generates evenly spaced ticks within a [minVal, maxVal] domain.
 */
export function computeDomainTicks(minVal, maxVal, tickCount = 5) {
    let min = Number(minVal || 0);
    let max = Number(maxVal || 0);
    if (Math.abs(max - min) < 1e-6) {
        min -= 1;
        max += 1;
    }
    const step = (max - min) / Math.max(1, tickCount - 1);
    return Array.from({ length: tickCount }, (_, i) => min + i * step);
}

function positionTooltip(host, tooltip, mx, my, plotLeft, plotRight, plotTop, plotBottom) {
    tooltip.removeAttribute('hidden');
    const tipWidth = tooltip.offsetWidth || 180;
    const tipHeight = tooltip.offsetHeight || 64;
    const hostW = host.clientWidth || plotRight + 20;
    const hostH = host.clientHeight || plotBottom + 36;

    let left = mx + 14;
    if (left + tipWidth > hostW - 6) {
        left = mx - tipWidth - 14;
    }
    left = Math.max(6, Math.min(hostW - tipWidth - 6, left));

    let top = my - tipHeight / 2;
    top = Math.max(6, Math.min(hostH - tipHeight - 6, top));

    tooltip.style.left = `${Math.round(left)}px`;
    tooltip.style.top = `${Math.round(top)}px`;
}

function buildTooltipHtml(header, rows) {
    const headerHtml = header !== undefined && header !== null && String(header) !== ''
        ? `<div class="roi-recharts-tooltip__label">${escapeHtml(header)}</div>`
        : '';
    const rowsHtml = rows.map((row) => `
        <div class="roi-recharts-tooltip__item" style="color:${escapeHtml(row.color || '#1f2937')};">
            ${escapeHtml(row.name)} : ${escapeHtml(row.value)}
        </div>
    `).join('');
    return `${headerHtml}${rowsHtml}`;
}

function wrapLabelLines(text, maxLineWidthPx) {
    const str = String(text ?? '');
    if (str.length * 6.5 <= maxLineWidthPx || !str.includes(' ')) return [str];
    const words = str.split(/\s+/);
    const lines = [];
    let current = '';
    for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (current && candidate.length * 6.4 > maxLineWidthPx) {
            lines.push(current);
            current = word;
        } else {
            current = candidate;
        }
    }
    if (current) lines.push(current);
    return lines.slice(0, 3);
}

/**
 * Renders a Recharts-faithful interactive Bar Chart with plot-area hover cursor & floating tooltip.
 */
export function renderBarChart(target, config) {
    const height = config.height || 300;
    setupHost(target, height, (host, svg, tooltip, width, h) => {
        const categories = config.categories || [];
        const series = config.series || [];
        const hasRightAxis = Boolean(config.rightAxis);
        const stacked = Boolean(config.stacked);
        const cornerRadius = config.barRadius ?? 0;

        if (!categories.length) {
            svg.innerHTML = '';
            return;
        }

        // Determine Y scales
        let leftMax = 0;
        let rightMax = 0;
        if (stacked) {
            categories.forEach((_, catIdx) => {
                let sum = 0;
                series.forEach((s) => {
                    sum += Math.max(0, Number(s.values[catIdx] || 0));
                });
                leftMax = Math.max(leftMax, sum);
            });
        } else {
            series.forEach((s) => {
                const maxInSeries = Math.max(0, ...s.values.map((v) => Number(v || 0)));
                if (s.yAxis === 'right' && hasRightAxis) {
                    rightMax = Math.max(rightMax, maxInSeries);
                } else {
                    leftMax = Math.max(leftMax, maxInSeries);
                }
            });
        }

        const leftTicks = config.fixedStep
            ? computeZeroBasedTicks(Math.max(config.minAxisMax || 0, leftMax), 4, config.fixedStep)
            : computeZeroBasedTicks(leftMax * (config.headroom || 1.15), 4, 0);
        const leftDomainMax = Math.max(1e-6, leftTicks[leftTicks.length - 1]);

        const rightTicks = hasRightAxis
            ? computeZeroBasedTicks(rightMax * (config.rightHeadroom || 1.2), 4, 0)
            : [];
        const rightDomainMax = hasRightAxis ? Math.max(1e-6, rightTicks[rightTicks.length - 1]) : 1;

        const formatLeft = config.yFormatter || ((v) => String(v));
        const formatRight = (config.rightAxis && config.rightAxis.formatter) || formatLeft;

        const maxLeftChars = Math.max(...leftTicks.map((t) => String(formatLeft(t)).length), 4);
        const maxRightChars = hasRightAxis
            ? Math.max(...rightTicks.map((t) => String(formatRight(t)).length), 4)
            : 0;

        const plotTop = config.marginTop ?? 16;
        const xAxisLabel = config.xAxisLabel || '';
        const slotEstWidth = Math.max(60, (width - 100) / categories.length);
        const wrappedCats = categories.map((c) => wrapLabelLines(c, slotEstWidth - 8));
        const maxLabelLines = Math.max(1, ...wrappedCats.map((l) => l.length));
        const plotBottom = h - (18 + maxLabelLines * 14 + (xAxisLabel ? 16 : 0));
        const plotLeft = Math.max(48, Math.min(86, Math.round(maxLeftChars * 6.8 + 14)));
        const plotRight = width - (hasRightAxis ? Math.max(48, Math.min(86, Math.round(maxRightChars * 6.8 + 14))) : 18);
        const plotWidth = Math.max(40, plotRight - plotLeft);
        const plotHeight = Math.max(40, plotBottom - plotTop);

        const yLeft = (val) => plotBottom - (Math.max(0, Number(val || 0)) / leftDomainMax) * plotHeight;
        const yRight = (val) => plotBottom - (Math.max(0, Number(val || 0)) / rightDomainMax) * plotHeight;
        const catWidth = plotWidth / categories.length;

        // Horizontal & vertical gridlines matching Recharts CartesianGrid
        const hGrid = leftTicks.map((tickVal) => {
            const y = yLeft(tickVal);
            return `
                <line x1="${plotLeft}" x2="${plotRight}" y1="${y}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 3"/>
                <line x1="${plotLeft - 6}" x2="${plotLeft}" y1="${y}" y2="${y}" stroke="#666666" stroke-width="1"/>
                <text x="${plotLeft - 9}" y="${y + 4}" text-anchor="end" font-size="11.5" font-family="'Lufga', sans-serif" fill="#4b5563">${escapeHtml(formatLeft(tickVal))}</text>
            `;
        }).join('');

        const rightAxisHtml = hasRightAxis
            ? rightTicks.map((tickVal) => {
                const y = yRight(tickVal);
                return `
                    <line x1="${plotRight}" x2="${plotRight + 6}" y1="${y}" y2="${y}" stroke="#666666" stroke-width="1"/>
                    <text x="${plotRight + 9}" y="${y + 4}" text-anchor="start" font-size="11.5" font-family="'Lufga', sans-serif" fill="#4b5563">${escapeHtml(formatRight(tickVal))}</text>
                `;
            }).join('') + `<line x1="${plotRight}" x2="${plotRight}" y1="${plotTop}" y2="${plotBottom}" stroke="#666666" stroke-width="1"/>`
            : '';

        const vGrid = categories.map((_, idx) => {
            const cx = plotLeft + (idx + 0.5) * catWidth;
            return `<line x1="${cx}" x2="${cx}" y1="${plotTop}" y2="${plotBottom}" stroke="#e2e8f0" stroke-dasharray="3 3"/>`;
        }).join('');

        // Hover cursor highlight band (sits behind bars)
        const cursorBand = `<rect class="roi-hover-band" x="0" y="${plotTop}" width="0" height="${plotHeight}" fill="#cbd5e1" fill-opacity="0.32" hidden="hidden"/>`;

        // Bars
        let barsHtml = '';
        categories.forEach((catLabel, catIdx) => {
            const catLeft = plotLeft + catIdx * catWidth;
            const catCenter = catLeft + catWidth / 2;

            if (stacked) {
                const barW = Math.min(92, Math.max(26, catWidth * 0.42));
                const bx = catCenter - barW / 2;
                let cumulativeY = plotBottom;
                // Find the highest non-zero segment to apply top rounded corners cleanly
                const activeSegments = [];
                series.forEach((s) => {
                    const v = Math.max(0, Number(s.values[catIdx] || 0));
                    if (v > 0) activeSegments.push({ s, v });
                });
                activeSegments.forEach(({ s, v }, segIdx) => {
                    const barH = (v / leftDomainMax) * plotHeight;
                    const yTop = cumulativeY - barH;
                    const color = typeof s.color === 'function' ? s.color(catIdx) : (s.color || '#3b82f6');
                    const isTop = segIdx === activeSegments.length - 1;
                    const r = isTop && cornerRadius > 0 ? Math.min(cornerRadius, barW / 2, barH) : 0;
                    barsHtml += buildRoundedTopBar(bx, yTop, barW, barH, r, color, catIdx);
                    cumulativeY = yTop;
                });
            } else {
                const visibleSeries = series.filter((s) => s.values[catIdx] !== null && s.values[catIdx] !== undefined);
                const count = visibleSeries.length;
                const innerGap = count > 1 ? Math.min(10, Math.max(4, catWidth * 0.06)) : 0;
                const maxSingleW = config.maxBarWidth || (count === 1 ? Math.min(110, catWidth * 0.46) : Math.min(48, (catWidth * 0.62) / count));
                const barW = Math.max(12, maxSingleW);
                const groupW = count * barW + Math.max(0, count - 1) * innerGap;
                const startX = catCenter - groupW / 2;

                visibleSeries.forEach((s, sIdx) => {
                    const v = Math.max(0, Number(s.values[catIdx] || 0));
                    const useRight = s.yAxis === 'right' && hasRightAxis;
                    const yTop = useRight ? yRight(v) : yLeft(v);
                    const barH = Math.max(0, plotBottom - yTop);
                    const bx = startX + sIdx * (barW + innerGap);
                    const color = typeof s.color === 'function' ? s.color(catIdx) : (s.color || '#3b82f6');
                    const r = cornerRadius > 0 ? Math.min(cornerRadius, barW / 2, barH) : 0;
                    barsHtml += buildRoundedTopBar(bx, yTop, barW, barH, r, color, catIdx);
                });
            }

            // Category X-axis label + tick
            const lines = wrappedCats[catIdx];
            const tspans = lines.map((line, lIdx) => `<tspan x="${catCenter}" dy="${lIdx === 0 ? 0 : 14}">${escapeHtml(line)}</tspan>`).join('');
            barsHtml += `
                <line x1="${catCenter}" x2="${catCenter}" y1="${plotBottom}" y2="${plotBottom + 6}" stroke="#666666" stroke-width="1"/>
                <text x="${catCenter}" y="${plotBottom + 18}" text-anchor="middle" font-size="11.5" font-family="'Lufga', sans-serif" fill="#374151">${tspans}</text>
            `;
        });

        const xTitleHtml = xAxisLabel
            ? `<text x="${plotLeft + plotWidth / 2}" y="${h - 4}" text-anchor="middle" font-size="11.5" font-weight="500" font-family="'Lufga', sans-serif" fill="#4b5563">${escapeHtml(xAxisLabel)}</text>`
            : '';

        const axisLines = `
            <line x1="${plotLeft}" x2="${plotLeft}" y1="${plotTop}" y2="${plotBottom}" stroke="#666666" stroke-width="1"/>
            <line x1="${plotLeft}" x2="${plotRight}" y1="${plotBottom}" y2="${plotBottom}" stroke="#666666" stroke-width="1"/>
            ${rightAxisHtml}
        `;

        const captureRect = `<rect class="roi-hover-capture" x="${plotLeft}" y="${plotTop}" width="${plotWidth}" height="${plotHeight}" fill="transparent"/>`;

        svg.innerHTML = `<g class="recharts-grid">${vGrid}${hGrid}</g>${cursorBand}${barsHtml}${axisLines}${xTitleHtml}${captureRect}`;

        const bandEl = svg.querySelector('.roi-hover-band');
        const showCategoryHover = (catIdx, mx, my) => {
            if (catIdx < 0 || catIdx >= categories.length) return;
            const catLeft = plotLeft + catIdx * catWidth;
            bandEl.setAttribute('x', String(catLeft));
            bandEl.setAttribute('width', String(catWidth));
            bandEl.removeAttribute('hidden');

            svg.querySelectorAll('[data-bar-cat]').forEach((el) => {
                el.classList.toggle('is-active', Number(el.getAttribute('data-bar-cat')) === catIdx);
            });

            if (config.tooltipBuilder) {
                const built = config.tooltipBuilder(catIdx);
                tooltip.innerHTML = buildTooltipHtml(built.header, built.rows);
            } else {
                const rows = series
                    .filter((s) => s.values[catIdx] !== null && s.values[catIdx] !== undefined)
                    .map((s) => ({
                        name: s.name,
                        value: (s.formatter || config.valueFormatter || formatLeft)(s.values[catIdx], catIdx),
                        color: typeof s.color === 'function' ? s.color(catIdx) : s.color,
                    }));
                tooltip.innerHTML = buildTooltipHtml(categories[catIdx], rows);
            }
            positionTooltip(host, tooltip, mx, my, plotLeft, plotRight, plotTop, plotBottom);
        };

        const clearHover = () => {
            bandEl.setAttribute('hidden', 'hidden');
            svg.querySelectorAll('[data-bar-cat]').forEach((el) => el.classList.remove('is-active'));
            tooltip.setAttribute('hidden', 'hidden');
        };

        const handlePointer = (clientX, clientY) => {
            const rect = svg.getBoundingClientRect();
            const mx = ((clientX - rect.left) / Math.max(1, rect.width)) * width;
            const my = ((clientY - rect.top) / Math.max(1, rect.height)) * h;
            if (mx >= plotLeft && mx <= plotRight && my >= plotTop && my <= plotBottom) {
                const idx = Math.min(categories.length - 1, Math.max(0, Math.floor(((mx - plotLeft) / plotWidth) * categories.length)));
                showCategoryHover(idx, mx, my);
            } else {
                clearHover();
            }
        };

        svg.onmousemove = (e) => handlePointer(e.clientX, e.clientY);
        svg.onmouseleave = clearHover;
        svg.ontouchstart = (e) => {
            if (e.touches && e.touches[0]) handlePointer(e.touches[0].clientX, e.touches[0].clientY);
        };
        svg.querySelectorAll('[data-bar-cat]').forEach((bar) => {
            bar.onfocus = () => {
                const idx = Number(bar.getAttribute('data-bar-cat'));
                showCategoryHover(idx, plotLeft + (idx + 0.5) * catWidth, plotTop + plotHeight / 2);
            };
            bar.onblur = clearHover;
        });
    });
}

function buildRoundedTopBar(x, y, w, h, r, fill, catIdx) {
    if (h <= 0) return '';
    if (!r || r <= 0) {
        return `<rect tabindex="0" data-bar-cat="${catIdx}" class="roi-recharts-bar" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" fill="${escapeHtml(fill)}"/>`;
    }
    const radius = Math.min(r, w / 2, h);
    const x0 = x;
    const x1 = x + w;
    const y0 = y;
    const y1 = y + h;
    const d = [
        `M ${x0.toFixed(2)} ${y1.toFixed(2)}`,
        `L ${x0.toFixed(2)} ${(y0 + radius).toFixed(2)}`,
        `Q ${x0.toFixed(2)} ${y0.toFixed(2)} ${(x0 + radius).toFixed(2)} ${y0.toFixed(2)}`,
        `L ${(x1 - radius).toFixed(2)} ${y0.toFixed(2)}`,
        `Q ${x1.toFixed(2)} ${y0.toFixed(2)} ${x1.toFixed(2)} ${(y0 + radius).toFixed(2)}`,
        `L ${x1.toFixed(2)} ${y1.toFixed(2)}`,
        'Z',
    ].join(' ');
    return `<path tabindex="0" data-bar-cat="${catIdx}" class="roi-recharts-bar" d="${d}" fill="${escapeHtml(fill)}"/>`;
}

/**
 * Renders a smooth cubic monotone curve SVG path (similar to Recharts type="monotone").
 */
function buildMonotonePath(pts) {
    if (!pts.length) return '';
    if (pts.length === 1) return `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
    if (pts.length === 2) {
        return `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)} L ${pts[1].x.toFixed(2)} ${pts[1].y.toFixed(2)}`;
    }
    const n = pts.length;
    const dxs = [];
    const ms = [];
    for (let i = 0; i < n - 1; i++) {
        dxs.push(pts[i + 1].x - pts[i].x);
        ms.push((pts[i + 1].y - pts[i].y) / (pts[i + 1].x - pts[i].x || 1));
    }
    const c1s = [ms[0]];
    for (let i = 0; i < dxs.length - 1; i++) {
        const m = ms[i];
        const mNext = ms[i + 1];
        if (m * mNext <= 0) {
            c1s.push(0);
        } else {
            const dx = dxs[i];
            const dxNext = dxs[i + 1];
            const common = dx + dxNext;
            c1s.push((3 * common) / ((common + dxNext) / m + (common + dx) / mNext));
        }
    }
    c1s.push(ms[ms.length - 1]);

    let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
    for (let i = 0; i < n - 1; i++) {
        const dx = dxs[i] / 3;
        const cp1x = pts[i].x + dx;
        const cp1y = pts[i].y + c1s[i] * dx;
        const cp2x = pts[i + 1].x - dx;
        const cp2y = pts[i + 1].y - c1s[i + 1] * dx;
        d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${pts[i + 1].x.toFixed(2)} ${pts[i + 1].y.toFixed(2)}`;
    }
    return d;
}

/**
 * Renders a Recharts-faithful interactive Line Chart with full X/Y plot-area auto-hover,
 * vertical crosshair cursor, activeDot halos, and smart floating tooltip.
 */
export function renderLineChart(target, config) {
    const height = config.height || 300;
    setupHost(target, height, (host, svg, tooltip, width, h) => {
        const labels = config.labels || [];
        const series = config.series || [];
        if (!labels.length || !series.length) {
            svg.innerHTML = '';
            return;
        }

        const allValues = series.flatMap((s) => s.values.map((v) => Number(v || 0)));
        const rawMin = Math.min(...allValues);
        const rawMax = Math.max(...allValues);

        let domainTicks;
        if (config.startAtZero) {
            domainTicks = computeZeroBasedTicks(rawMax * (config.headroom || 1.12), 4, 0);
        } else {
            const span = Math.max(rawMax - rawMin, 1);
            const buffer = span * (config.domainBuffer ?? 0.05);
            const minDom = config.domainMin !== undefined ? config.domainMin : rawMin - buffer;
            const maxDom = config.domainMax !== undefined ? config.domainMax : rawMax + buffer;
            domainTicks = computeDomainTicks(minDom, maxDom, 4);
        }

        const domMin = domainTicks[0];
        const domMax = domainTicks[domainTicks.length - 1];
        const domSpan = Math.max(1e-6, domMax - domMin);
        const yFormatter = config.yFormatter || ((v) => String(v));

        const maxYChars = Math.max(...domainTicks.map((t) => String(yFormatter(t)).length), 4);
        const xAxisLabel = config.xAxisLabel || '';
        const plotTop = config.marginTop ?? 18;
        const plotBottom = h - (xAxisLabel ? 44 : 28);
        const plotLeft = Math.max(52, Math.min(88, Math.round(maxYChars * 6.8 + 14)));
        const plotRight = width - 20;
        const plotWidth = Math.max(40, plotRight - plotLeft);
        const plotHeight = Math.max(40, plotBottom - plotTop);

        const px = (idx) => plotLeft + (labels.length === 1 ? plotWidth / 2 : (idx * plotWidth) / (labels.length - 1));
        const py = (val) => plotBottom - ((Number(val || 0) - domMin) / domSpan) * plotHeight;

        // Smart X-axis tick interval to guarantee zero overlap (just like Recharts interval/minTickGap)
        const longestXLabel = Math.max(...labels.map((l) => String(l).length), 2);
        const minSlotPx = longestXLabel * 5.8 + 8;
        const maxTicks = Math.max(2, Math.floor(plotWidth / minSlotPx));
        const stride = labels.length <= maxTicks ? 1 : Math.ceil((labels.length - 1) / Math.max(1, maxTicks - 1));

        const hGrid = domainTicks.map((tickVal) => {
            const y = py(tickVal);
            return `
                <line x1="${plotLeft}" x2="${plotRight}" y1="${y}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 3"/>
                <line x1="${plotLeft - 6}" x2="${plotLeft}" y1="${y}" y2="${y}" stroke="#666666" stroke-width="1"/>
                <text x="${plotLeft - 9}" y="${y + 4}" text-anchor="end" font-size="11.5" font-family="'Lufga', sans-serif" fill="#4b5563">${escapeHtml(yFormatter(tickVal))}</text>
            `;
        }).join('');

        const vGrid = labels.map((_, idx) => {
            const x = px(idx);
            return `<line x1="${x}" x2="${x}" y1="${plotTop}" y2="${plotBottom}" stroke="#e2e8f0" stroke-dasharray="3 3"/>`;
        }).join('');

        const xTicksHtml = labels.map((label, idx) => {
            if (idx % stride !== 0 && !(idx === labels.length - 1 && labels.length - 1 - Math.floor((labels.length - 1) / stride) * stride >= stride - 1)) {
                return '';
            }
            const x = px(idx);
            const anchor = idx === labels.length - 1 && x + longestXLabel * 3.4 > width - 4 ? 'end' : 'middle';
            return `
                <line x1="${x}" x2="${x}" y1="${plotBottom}" y2="${plotBottom + 6}" stroke="#666666" stroke-width="1"/>
                <text x="${x}" y="${plotBottom + 18}" text-anchor="${anchor}" font-size="11.5" font-family="'Lufga', sans-serif" fill="#374151">${escapeHtml(label)}</text>
            `;
        }).join('');

        // Optional Break-even horizontal reference line (y = 0)
        let refLineHtml = '';
        if (config.showZeroReference) {
            const zeroY = py(0);
            if (zeroY >= plotTop - 2 && zeroY <= plotBottom + 2) {
                refLineHtml += `<line x1="${plotLeft}" x2="${plotRight}" y1="${zeroY}" y2="${zeroY}" stroke="#111827" stroke-dasharray="3 3" stroke-width="1.2"/>`;
                if (config.zeroReferenceLabel) {
                    const labelY = zeroY - 6 < plotTop + 10 ? zeroY + 13 : zeroY - 6;
                    refLineHtml += `<text x="${plotRight - 4}" y="${labelY}" text-anchor="end" font-size="11" font-weight="600" font-family="'Lufga', sans-serif" fill="#ef4444">${escapeHtml(config.zeroReferenceLabel)}</text>`;
                }
            }
        }
        if (config.breakEvenLabelIndex !== undefined && config.breakEvenLabelIndex >= 0) {
            const bx = px(config.breakEvenLabelIndex);
            refLineHtml += `<line x1="${bx}" x2="${bx}" y1="${plotTop}" y2="${plotBottom}" stroke="#ef4444" stroke-dasharray="5 5" stroke-width="1.4"/>`;
            refLineHtml += `<text x="${bx}" y="${plotTop + 12}" text-anchor="middle" font-size="11" font-weight="600" font-family="'Lufga', sans-serif" fill="#ef4444">Break-even</text>`;
        }

        const xTitleHtml = xAxisLabel
            ? `<text x="${plotLeft + plotWidth / 2}" y="${h - 4}" text-anchor="middle" font-size="11.5" font-weight="500" font-family="'Lufga', sans-serif" fill="#4b5563">${escapeHtml(xAxisLabel)}</text>`
            : '';

        const axisLines = `
            <line x1="${plotLeft}" x2="${plotLeft}" y1="${plotTop}" y2="${plotBottom}" stroke="#666666" stroke-width="1"/>
            <line x1="${plotLeft}" x2="${plotRight}" y1="${plotBottom}" y2="${plotBottom}" stroke="#666666" stroke-width="1"/>
        `;

        // Lines & resting dots
        const linesHtml = series.map((s) => {
            const pts = s.values.map((v, i) => ({ x: px(i), y: py(v) }));
            const d = buildMonotonePath(pts);
            const dots = pts.map((pt, idx) => `<circle data-line-dot="${idx}" cx="${pt.x.toFixed(2)}" cy="${pt.y.toFixed(2)}" r="${config.dotRadius || 3.5}" fill="#ffffff" stroke="${escapeHtml(s.color)}" stroke-width="2"/>`).join('');
            return `<path d="${d}" fill="none" stroke="${escapeHtml(s.color)}" stroke-width="${s.strokeWidth || 3}" stroke-linecap="round" stroke-linejoin="round"/>${dots}`;
        }).join('');

        const crosshair = `<line class="roi-hover-cursor" x1="0" x2="0" y1="${plotTop}" y2="${plotBottom}" stroke="#94a3b8" stroke-width="1.2" hidden="hidden"/>`;
        const activeDotsLayer = '<g class="roi-hover-dots" hidden="hidden"></g>';
        const captureRect = `<rect class="roi-hover-capture" x="${plotLeft}" y="${plotTop}" width="${plotWidth}" height="${plotHeight}" fill="transparent" style="cursor:crosshair;"/>`;

        svg.innerHTML = `<g class="recharts-grid">${vGrid}${hGrid}</g>${refLineHtml}${crosshair}${linesHtml}${activeDotsLayer}${axisLines}${xTicksHtml}${xTitleHtml}${captureRect}`;

        const cursorEl = svg.querySelector('.roi-hover-cursor');
        const activeDotsEl = svg.querySelector('.roi-hover-dots');

        const showIndexHover = (idx, mx, my) => {
            if (idx < 0 || idx >= labels.length) return;
            const x = px(idx);
            cursorEl.setAttribute('x1', String(x));
            cursorEl.setAttribute('x2', String(x));
            cursorEl.removeAttribute('hidden');

            activeDotsEl.innerHTML = series.map((s) => {
                const y = py(s.values[idx]);
                return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="6" fill="${escapeHtml(s.color)}" stroke="#ffffff" stroke-width="2"/>`;
            }).join('');
            activeDotsEl.removeAttribute('hidden');

            if (config.tooltipBuilder) {
                const built = config.tooltipBuilder(idx);
                tooltip.innerHTML = buildTooltipHtml(built.header, built.rows);
            } else {
                const rows = series.map((s) => ({
                    name: s.name,
                    value: (s.formatter || config.valueFormatter || yFormatter)(s.values[idx], idx),
                    color: s.color,
                }));
                tooltip.innerHTML = buildTooltipHtml(labels[idx], rows);
            }
            positionTooltip(host, tooltip, mx, my, plotLeft, plotRight, plotTop, plotBottom);
        };

        const clearHover = () => {
            cursorEl.setAttribute('hidden', 'hidden');
            activeDotsEl.setAttribute('hidden', 'hidden');
            tooltip.setAttribute('hidden', 'hidden');
        };

        const handlePointer = (clientX, clientY) => {
            const rect = svg.getBoundingClientRect();
            const mx = ((clientX - rect.left) / Math.max(1, rect.width)) * width;
            const my = ((clientY - rect.top) / Math.max(1, rect.height)) * h;
            if (mx >= plotLeft && mx <= plotRight && my >= plotTop && my <= plotBottom) {
                const idx = labels.length <= 1
                    ? 0
                    : Math.min(labels.length - 1, Math.max(0, Math.round(((mx - plotLeft) / plotWidth) * (labels.length - 1))));
                showIndexHover(idx, mx, my);
            } else {
                clearHover();
            }
        };

        svg.onmousemove = (e) => handlePointer(e.clientX, e.clientY);
        svg.onmouseleave = clearHover;
        svg.ontouchstart = (e) => {
            if (e.touches && e.touches[0]) handlePointer(e.touches[0].clientX, e.touches[0].clientY);
        };
    });
}

/**
 * Renders a Recharts-faithful interactive Pie Chart with center-area hover & floating tooltip.
 */
export function renderPieChart(target, config) {
    const height = config.height || 300;
    setupHost(target, height, (host, svg, tooltip, width, h) => {
        const slices = config.slices || [];
        const total = slices.reduce((sum, s) => sum + Math.max(0, Number(s.value || 0)), 0);
        const cx = width / 2;
        const cy = h / 2;
        const radius = Math.min(width, h) * 0.34;
        const labelRadius = radius + 24;

        if (!total || radius < 20) {
            svg.innerHTML = '';
            return;
        }

        let startAngle = -Math.PI / 2;
        const sliceMeta = slices.map((slice, idx) => {
            const val = Math.max(0, Number(slice.value || 0));
            const sweep = (val / total) * Math.PI * 2;
            const endAngle = startAngle + sweep;
            const midAngle = startAngle + sweep / 2;
            const x1 = cx + radius * Math.cos(startAngle);
            const y1 = cy + radius * Math.sin(startAngle);
            const x2 = cx + radius * Math.cos(endAngle);
            const y2 = cy + radius * Math.sin(endAngle);
            const large = sweep > Math.PI ? 1 : 0;
            const path = val > 0
                ? (sweep >= Math.PI * 1.999
                    ? `M ${cx} ${cy - radius} A ${radius} ${radius} 0 1 1 ${cx - 0.01} ${cy - radius} Z`
                    : `M ${cx.toFixed(2)} ${cy.toFixed(2)} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`)
                : '';

            const lx = cx + labelRadius * Math.cos(midAngle);
            const ly = cy + labelRadius * Math.sin(midAngle);
            const anchor = Math.cos(midAngle) >= 0 ? 'start' : 'end';
            const lineX = cx + (radius + 10) * Math.cos(midAngle);
            const lineY = cy + (radius + 10) * Math.sin(midAngle);
            const edgeX = cx + radius * Math.cos(midAngle);
            const edgeY = cy + radius * Math.sin(midAngle);

            const meta = {
                ...slice,
                idx,
                val,
                startAngle,
                endAngle,
                path,
                lx,
                ly,
                anchor,
                lineX,
                lineY,
                edgeX,
                edgeY,
            };
            startAngle = endAngle;
            return meta;
        });

        const pathsHtml = sliceMeta.map((s) => `
            <path tabindex="0" data-pie-idx="${s.idx}" d="${s.path}" fill="${escapeHtml(s.color)}" stroke="#ffffff" stroke-width="2" class="roi-recharts-pie-slice"/>
            ${s.val > 0 ? `<polyline points="${s.edgeX.toFixed(1)},${s.edgeY.toFixed(1)} ${s.lineX.toFixed(1)},${s.lineY.toFixed(1)}" stroke="${escapeHtml(s.color)}" fill="none" stroke-width="1"/>
            <text x="${s.lx.toFixed(1)}" y="${(s.ly + 4).toFixed(1)}" text-anchor="${s.anchor}" font-size="11.5" font-weight="500" font-family="'Lufga', sans-serif" fill="${escapeHtml(s.color)}">${escapeHtml(s.labelText || '')}</text>` : ''}
        `).join('');

        svg.innerHTML = pathsHtml;

        const showSliceHover = (idx, mx, my) => {
            const item = sliceMeta[idx];
            if (!item) return;
            svg.querySelectorAll('[data-pie-idx]').forEach((el) => {
                el.classList.toggle('is-active', Number(el.getAttribute('data-pie-idx')) === idx);
            });
            const pct = total ? ((item.val / total) * 100).toFixed(1) : '0.0';
            tooltip.innerHTML = buildTooltipHtml(item.name, [{
                name: config.valueLabel || 'Value',
                value: `${(config.valueFormatter || ((v) => String(v)))(item.val)} (${pct}%)`,
                color: item.color,
            }]);
            positionTooltip(host, tooltip, mx, my, 0, width, 0, h);
        };

        const clearHover = () => {
            svg.querySelectorAll('[data-pie-idx]').forEach((el) => el.classList.remove('is-active'));
            tooltip.setAttribute('hidden', 'hidden');
        };

        svg.onmousemove = (e) => {
            const rect = svg.getBoundingClientRect();
            const mx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * width;
            const my = ((e.clientY - rect.top) / Math.max(1, rect.height)) * h;
            const dx = mx - cx;
            const dy = my - cy;
            const dist = Math.hypot(dx, dy);
            if (dist <= radius + 6) {
                let theta = Math.atan2(dy, dx);
                if (theta < -Math.PI / 2) theta += Math.PI * 2;
                const match = sliceMeta.find((s) => theta >= s.startAngle && theta <= s.endAngle) || sliceMeta[0];
                if (match) showSliceHover(match.idx, mx, my);
            } else {
                clearHover();
            }
        };
        svg.onmouseleave = clearHover;
        svg.querySelectorAll('[data-pie-idx]').forEach((path) => {
            path.onfocus = () => showSliceHover(Number(path.getAttribute('data-pie-idx')), cx + 20, cy);
            path.onblur = clearHover;
        });
    });
}
