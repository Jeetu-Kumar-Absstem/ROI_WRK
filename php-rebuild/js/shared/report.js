import { escapeHtml, formatInLakhsForPdf, formatToLakhs, resolveApiUrl } from './formatters.js';

let activeExportLock = false;
let vendorPromise = null;

function loadPdfVendors() {
    if (!vendorPromise) {
        vendorPromise = Promise.all([
            import('../vendor/html2canvas.esm.js'),
            import('../vendor/jspdf.es.min.js'),
        ]).then(([h2cMod, jspdfMod]) => ({
            html2canvas: h2cMod.default || h2cMod,
            jsPDF: jspdfMod.jsPDF || jspdfMod.default,
        }));
    }
    return vendorPromise;
}

export function getISTDateTimeForFilename(date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
    }).formatToParts(date);
    const get = (type) => parts.find((p) => p.type === type)?.value || '';
    return `${get('day')}.${get('month')}.${get('year')}-${get('hour')}.${get('minute')}.${get('second')}`;
}

async function loadLetterheadJpeg(src) {
    const response = await fetch(src, { credentials: 'same-origin' });
    if (!response.ok) {
        throw new Error(`Unable to load letterhead asset (${response.status}).`);
    }
    const blob = await response.blob();
    const objUrl = URL.createObjectURL(blob);
    try {
        const img = await new Promise((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error('Failed to decode letterhead image.'));
            el.src = objUrl;
        });
        const canvas = document.createElement('canvas');
        canvas.width = 1240;
        canvas.height = 1754;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        return canvas;
    } finally {
        URL.revokeObjectURL(objUrl);
    }
}

function getStatusBanner(calculatorRoot, downloadBtn) {
    const row = downloadBtn?.closest('.roi-download-row') || calculatorRoot?.querySelector('.roi-download-row');
    let banner = calculatorRoot?.querySelector('[data-export-status]');
    if (!banner && row) {
        banner = document.createElement('div');
        banner.className = 'roi-export-status';
        banner.setAttribute('data-export-status', '');
        banner.setAttribute('role', 'status');
        banner.setAttribute('aria-live', 'polite');
        banner.hidden = true;
        row.prepend(banner);
    }
    return banner;
}

function setStatusBanner(banner, kind, text) {
    if (!banner) return;
    banner.classList.remove('is-success', 'is-warning', 'is-error');
    if (kind) banner.classList.add(kind);
    banner.textContent = text;
    banner.hidden = !text;
}

function normalizePdfBase64DataUri(rawDataUri) {
    const idx = String(rawDataUri || '').indexOf('base64,');
    if (idx === -1) return '';
    const base64Body = rawDataUri.slice(idx + 7).replace(/\s+/g, '');
    return `data:application/pdf;base64,${base64Body}`;
}

function estimateBase64Bytes(dataUri) {
    const body = dataUri.slice(dataUri.indexOf('base64,') + 7);
    const padMatch = body.match(/=*$/);
    const padLen = padMatch ? padMatch[0].length : 0;
    return Math.floor((body.length * 3) / 4) - padLen;
}

function assemblePdfFromCanvases(jsPDF, letterheadCanvas, canvases, isShield, compositeQuality = null) {
    const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4', compress: true });
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const marginLeft = 10;
    const marginRight = 10;
    const topMargin = isShield ? 24 : 22;
    const bottomMargin = isShield ? 38 : 30;
    const contentWidth = pdfWidth - marginLeft - marginRight;
    const maxContentHeight = pdfHeight - topMargin - bottomMargin;
    const letterheadDataUrl = compositeQuality === null ? letterheadCanvas.toDataURL('image/jpeg', 0.72) : '';

    canvases.forEach((canvas, idx) => {
        if (idx > 0) pdf.addPage();
        const naturalH = (canvas.height / Math.max(1, canvas.width)) * contentWidth;
        const drawH = Math.min(maxContentHeight, naturalH);

        if (compositeQuality !== null) {
            // Composite letterhead + transparent report overlay into one compact JPEG so the
            // Edge Function upload stays well under HTTP upload proxy thresholds while preserving watermarks.
            const pageW = letterheadCanvas.width;
            const pageH = letterheadCanvas.height;
            const comp = document.createElement('canvas');
            comp.width = pageW;
            comp.height = pageH;
            const ctx = comp.getContext('2d');
            ctx.drawImage(letterheadCanvas, 0, 0, pageW, pageH);
            const pxPerMmX = pageW / pdfWidth;
            const pxPerMmY = pageH / pdfHeight;
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(
                canvas,
                marginLeft * pxPerMmX,
                topMargin * pxPerMmY,
                contentWidth * pxPerMmX,
                drawH * pxPerMmY
            );
            const pageDataUrl = comp.toDataURL('image/jpeg', compositeQuality);
            pdf.addImage(pageDataUrl, 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
        } else {
            pdf.addImage(letterheadDataUrl, 'JPEG', 0, 0, pdfWidth, pdfHeight, 'roi-letterhead', 'FAST');
            const dataUrl = canvas.toDataURL('image/png');
            pdf.addImage(dataUrl, 'PNG', marginLeft, topMargin, contentWidth, drawH, undefined, 'FAST');
        }
    });

    const dataUri = normalizePdfBase64DataUri(pdf.output('datauristring'));
    const blob = pdf.output('blob');
    return { pdfBase64: dataUri, blob, estimatedBytes: estimateBase64Bytes(dataUri) };
}

export async function generateReportPdfBundle(calculatorRoot) {
    const report = calculatorRoot?.querySelector('.roi-print-report');
    if (!report) {
        throw new Error('Report layout is not ready yet.');
    }

    const { html2canvas, jsPDF } = await loadPdfVendors();
    const letterheadEl = report.querySelector('.roi-print-letterhead-img');
    const letterheadSrc = letterheadEl?.getAttribute('src') || '';
    const isShield = report.getAttribute('data-letterhead') === 'existing-psa-shield' || letterheadSrc.includes('shield');
    if (!letterheadSrc) {
        throw new Error('Report letterhead asset is missing.');
    }

    const appRoot = calculatorRoot.closest('.roi-calculator') || calculatorRoot;
    const captureHost = document.createElement('div');
    captureHost.className = 'roi-pdf-capture-host';
    captureHost.setAttribute('aria-hidden', 'true');

    const clone = report.cloneNode(true);
    clone.querySelectorAll('.roi-print-letterhead-img').forEach((img) => img.remove());
    captureHost.appendChild(clone);
    appRoot.appendChild(captureHost);

    try {
        if (document.fonts?.ready) {
            await document.fonts.ready;
        }
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

        const pageNodes = Array.from(clone.querySelectorAll('.roi-print-page'));
        const targetNodes = pageNodes.length > 0 ? pageNodes : [clone];

        targetNodes.forEach((node) => {
            node.querySelectorAll('svg').forEach((svg) => {
                const rect = svg.getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0) {
                    svg.setAttribute('width', String(Math.round(rect.width)));
                    svg.setAttribute('height', String(Math.round(rect.height)));
                }
            });
        });

        const letterheadPromise = loadLetterheadJpeg(letterheadSrc);
        const canvases = [];
        for (const node of targetNodes) {
            const canvas = await html2canvas(node, {
                scale: 1.5,
                useCORS: true,
                backgroundColor: null,
                logging: false,
                ignoreElements: (el) => {
                    if (el.tagName === 'IMG' && el.classList?.contains('roi-print-letterhead-img')) return true;
                    if (el.hidden && (el.classList?.contains('roi-php-calculator') || el.classList?.contains('roi-maintenance-view'))) return true;
                    return false;
                },
            });
            canvases.push(canvas);
        }

        const letterheadCanvas = await letterheadPromise;
        let bundle = assemblePdfFromCanvases(jsPDF, letterheadCanvas, canvases, isShield, null);
        // Keep the base64 payload comfortably under ~430 KB (approx 315 KB PDF) so Edge Function
        // uploads complete quickly without stalling on constrained upstream connections.
        const maxEmailSafePdfBytes = 290 * 1024;
        for (const q of [0.76, 0.64, 0.52, 0.42]) {
            if (bundle.estimatedBytes <= maxEmailSafePdfBytes) break;
            bundle = assemblePdfFromCanvases(jsPDF, letterheadCanvas, canvases, isShield, q);
        }
        return bundle;
    } finally {
        captureHost.remove();
    }
}

function triggerBlobDownload(appRoot, blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    appRoot.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 15000);
}

export async function triggerPrintReport(calculatorRoot, options = {}) {
    if (activeExportLock) return;
    activeExportLock = true;

    const appRoot = calculatorRoot?.closest('.roi-calculator') || calculatorRoot;
    const downloadBtn = options.button || calculatorRoot?.querySelector('[data-download-pdf], [data-deoxo-pdf], [data-cmc1-pdf], [data-cmc2-pdf]');
    const labelSpan = downloadBtn?.querySelector('span');
    const originalLabel = labelSpan ? labelSpan.textContent : 'Download PDF';
    const banner = getStatusBanner(calculatorRoot, downloadBtn);
    const tabName = options.tabName || calculatorRoot?.querySelector('.roi-print-report')?.getAttribute('data-report-id') || 'ROI_Report';

    setStatusBanner(banner, '', '');
    if (downloadBtn) downloadBtn.disabled = true;
    if (labelSpan) labelSpan.textContent = 'Generating PDF...';

    try {
        const inputs = typeof options.getInputs === 'function' ? options.getInputs() : (options.inputs || null);
        const requestId = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

        const bundle = await generateReportPdfBundle(calculatorRoot);
        const filename = `Report-${String(tabName).replace(/\s+/g, '_')}-${getISTDateTimeForFilename()}.pdf`;

        triggerBlobDownload(appRoot, bundle.blob, filename);

        // Immediately restore Download PDF button so the user can download again without waiting on background logging/email.
        activeExportLock = false;
        if (downloadBtn) downloadBtn.disabled = false;
        if (labelSpan) labelSpan.textContent = originalLabel;

        void (async () => {
            const controller = typeof AbortController === 'function' ? new AbortController() : null;
            const timeoutId = controller ? window.setTimeout(() => controller.abort(), 45000) : null;
            try {
                const apiRes = await fetch(resolveApiUrl(calculatorRoot, 'export-report.php'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        tabName,
                        inputs,
                        pdfBase64: bundle.pdfBase64,
                        requestId,
                    }),
                    ...(controller ? { signal: controller.signal } : {}),
                });
                const apiJson = await apiRes.json().catch(() => ({}));

                if (apiRes.status === 401) {
                    const msg = apiJson.error || 'Please sign in again to save calculations and email reports.';
                    setStatusBanner(banner, 'is-warning', `PDF downloaded. ${msg}`);
                    return;
                }

                if (apiRes.ok && apiJson.ok && apiJson.emailSent) {
                    return;
                }

                const detail = apiJson.emailError || apiJson.dbError || apiJson.error || `Server error (${apiRes.status})`;
                setStatusBanner(banner, 'is-error', `PDF downloaded, but email/logging did not complete: ${detail}`);
            } catch (netErr) {
                const msg = netErr?.name === 'AbortError' ? 'request timed out after 45s' : (netErr?.message || 'network error');
                setStatusBanner(banner, 'is-error', `PDF downloaded, but logging and email delivery failed: ${msg}.`);
            } finally {
                if (timeoutId !== null) window.clearTimeout(timeoutId);
            }
        })();
    } catch (err) {
        activeExportLock = false;
        if (downloadBtn) downloadBtn.disabled = false;
        if (labelSpan) labelSpan.textContent = originalLabel;
        setStatusBanner(banner, 'is-error', `Unable to generate PDF: ${err?.message || 'unexpected error'}.`);
    }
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
