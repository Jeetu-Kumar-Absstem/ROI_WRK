import { initCalculatorForm } from './_form.js';
export function initMaintenance(root) {
    if (!root) return;
    var views = Array.prototype.slice.call(root.querySelectorAll('[data-maintenance-view]'));
    var buttons = Array.prototype.slice.call(root.querySelectorAll('[data-maintenance-tab]'));
    function selectMaintenanceTab(tabId) {
        views.forEach(function (view) { view.hidden = view.getAttribute('data-maintenance-view') !== tabId; });
        buttons.forEach(function (button) { button.classList.toggle('is-active', button.getAttribute('data-maintenance-tab') === tabId); });
    }
    buttons.forEach(function (button) { button.addEventListener('click', function () { selectMaintenanceTab(button.getAttribute('data-maintenance-tab')); }); });
    initCalculatorForm(views[0], 'CMC Calculator 1');
    initCalculatorForm(views[1], 'CMC Calculator 2');
    selectMaintenanceTab('calculator-1');
}
