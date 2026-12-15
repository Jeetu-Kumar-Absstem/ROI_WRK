import { initAuth } from './auth.js';
import { initPsaVsLiquid } from './calculators/psa-vs-liquid.js';
import { initPsaVsCylinders } from './calculators/psa-vs-cylinders.js';
import { initPsaVsAnyPsa } from './calculators/psa-vs-any-psa.js';
import { initPsaVsPsaDeoxo } from './calculators/psa-vs-psa-deoxo.js';
import { initMaintenance } from './calculators/maintenance.js';

(function () {
    'use strict';
    var app = document.querySelector('[data-absstem-php-app]');
    if (!app) return;
    var groupButtons = Array.prototype.slice.call(app.querySelectorAll('.roi-php-app__group-button'));
    var tabs = Array.prototype.slice.call(app.querySelectorAll('.roi-php-app__tab'));
    var calculators = Array.prototype.slice.call(app.querySelectorAll('[data-calculator]'));
    var workspaceInitialized = false;

    function selectTab(tabId) {
        var tabButtonId = tabId === 'maintenance' ? 'shield' : tabId;
        tabs.forEach(function (tab) {
            var isActive = tab.getAttribute('data-tab') === tabButtonId;
            tab.classList.toggle('is-active', isActive);
            tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
        calculators.forEach(function (calculator) { calculator.hidden = calculator.getAttribute('data-calculator') !== tabId; });
    }

    function selectGroup(group) {
        groupButtons.forEach(function (button) { button.classList.toggle('is-active', button.getAttribute('data-group') === group); });
        var isExisting = group === 'existing-psa';
        tabs.forEach(function (tab) { tab.hidden = isExisting !== (tab.getAttribute('data-tab') === 'shield'); });
        selectTab(isExisting ? 'maintenance' : 'psa-vs-liquid');
    }

    function bootWorkspace() {
        if (!workspaceInitialized) {
            workspaceInitialized = true;
            groupButtons.forEach(function (button) { button.addEventListener('click', function () { selectGroup(button.getAttribute('data-group')); }); });
            tabs.forEach(function (tab) { tab.addEventListener('click', function () { selectTab(tab.getAttribute('data-tab') === 'shield' ? 'maintenance' : tab.getAttribute('data-tab')); }); });

            initPsaVsLiquid(app.querySelector('[data-calculator="psa-vs-liquid"]'));
            initPsaVsCylinders(app.querySelector('[data-calculator="psa-vs-cylinders"]'));
            initPsaVsAnyPsa(app.querySelector('[data-calculator="psa-vs-any-psa"]'));
            initPsaVsPsaDeoxo(app.querySelector('[data-calculator="psa-vs-psa-deoxo"]'));
            initMaintenance(app.querySelector('[data-calculator="maintenance"]'));
            selectGroup('new-psa');
        }
        window.dispatchEvent(new Event('resize'));
    }

    initAuth(app, bootWorkspace);

    var workspaceShell = app.querySelector('[data-workspace-shell]');
    if (workspaceShell && !workspaceShell.hidden) {
        bootWorkspace();
    }
})();
