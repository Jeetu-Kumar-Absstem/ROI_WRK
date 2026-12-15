export function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    }[character]));
}

export function formatIndianCurrency(amount) {
    const num = Number(amount || 0);
    const prefix = num < 0 ? '-₹' : '₹';
    const absoluteAmount = Math.abs(num);
    return `${prefix}${new Intl.NumberFormat('en-IN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(absoluteAmount)}/-`;
}

export function fmtINR(value) {
    return `₹${Math.round(Number(value || 0)).toLocaleString('en-IN')}`;
}

export function fmtCost(value) {
    return `${fmtINR(value)}/-`;
}

export function formatNumber(num, decimals = 2) {
    return new Intl.NumberFormat('en-IN', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    }).format(Number(num || 0));
}

export function formatLoadFactor(value) {
    return formatNumber(value, 2);
}

export function formatToLakhs(value) {
    const val = Number(value || 0);
    const lakhs = Math.abs(val) / 100000;
    const sign = val < 0 ? '-' : '';
    return `${sign}₹${lakhs.toFixed(1)}L`;
}

export function formatToLakhsVerbose(value) {
    const val = Number(value || 0);
    const lakhs = Math.abs(val) / 100000;
    const sign = val < 0 ? '-' : '';
    return `${sign}₹${lakhs.toFixed(1)} Lakhs`;
}

export function formatAxisINRShort(value) {
    const v = Number(value || 0);
    if (Math.abs(v) >= 10000000) return `₹${(v / 10000000).toFixed(1)}Cr`;
    if (Math.abs(v) >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
    if (Math.abs(v) >= 1000) return `₹${(v / 1000).toFixed(1)}K`;
    return `₹${v.toFixed(0)}`;
}

export function formatAxisINRMixed(value) {
    const n = Number(value || 0);
    if (!Number.isFinite(n)) return '';
    return Math.abs(n) >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : formatIndianCurrency(n);
}

export function formatInLakhsForPdf(value) {
    const val = Number(value || 0);
    const isNegative = val < 0;
    const absoluteValue = Math.abs(val);
    const lakhs = absoluteValue / 100000;
    let formattedValue = '';
    if (lakhs >= 100) {
        formattedValue = `₹${(lakhs / 100).toFixed(1)}Cr`;
    } else if (lakhs >= 1) {
        formattedValue = `₹${lakhs.toFixed(1)}L`;
    } else {
        formattedValue = `₹${absoluteValue.toFixed(0)}`;
    }
    return isNegative ? `-${formattedValue}` : formattedValue;
}

export function formatCardCurrency(value) {
    const v = Number(value || 0);
    const abs = Math.abs(v);
    if (abs >= 10000000000) return `₹${(v / 10000000000).toFixed(2)} TCr`;
    if (abs >= 10000000) return `₹${(v / 10000000).toFixed(2)} Cr`;
    if (abs >= 100000) return `₹${(v / 100000).toFixed(2)} L`;
    return `₹${v.toLocaleString('en-IN')}`;
}

export function formatPayback(months) {
    const m = Number(months || 0);
    if (!m || m <= 0) return 'N/A';
    if (m < 1 / 30) {
        const h = m * 30 * 24;
        return `${h.toFixed(1)} hrs`;
    }
    if (m < 1) {
        const d = m * 30;
        return `${d.toFixed(1)} days`;
    }
    return `${m.toFixed(1)} months`;
}

export function fmtLakh(value) {
    return `₹${(Number(value || 0) / 100000).toFixed(1)}L`;
}

export function fmtK(value) {
    return `₹${(Number(value || 0) / 1000).toFixed(1)}K`;
}

export function formatReportDate(date = new Date()) {
    return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}

export function resolveApiUrl(root, endpoint) {
    const host = root?.closest?.('[data-api-base]') || root?.querySelector?.('[data-api-base]');
    const base = (host?.getAttribute('data-api-base') || 'api').replace(/\/+$/, '');
    return `${base}/${String(endpoint).replace(/^\/+/, '')}`;
}
