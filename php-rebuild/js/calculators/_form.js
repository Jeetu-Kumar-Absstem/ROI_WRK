export function initCalculatorForm(root, label, handlers = {}) {
    if (!root) return;
    var form = root.querySelector('[data-calculator-form]');
    if (!form) return;
    var status = root.querySelector('[data-result-status]');
    var previewButton = form.querySelector('[data-preview-form]');
    var resetButton = form.querySelector('[data-reset-form]');
    if (previewButton) previewButton.addEventListener('click', function () {
        if (handlers.onPreview) return handlers.onPreview();
        var filled = form.querySelectorAll('[data-input]').length;
        if (status) status.textContent = label + ': ' + filled + ' inputs captured. Calculation wiring is the next step.';
    });
    if (resetButton) resetButton.addEventListener('click', function () {
        form.reset();
        if (handlers.onReset) return handlers.onReset();
        if (status) status.textContent = 'Inputs reset to the audited React defaults.';
    });
}
