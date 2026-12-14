(function () {
    'use strict';

    var app = document.querySelector('[data-absstem-php-app]');
    if (!app) return;

    var groupButtons = Array.prototype.slice.call(app.querySelectorAll('[data-group]'));
    var tabs = Array.prototype.slice.call(app.querySelectorAll('[data-tab]'));
    var panelTitle = app.querySelector('[data-panel-title]');

    var tabLabels = {};
    tabs.forEach(function (tab) {
        tabLabels[tab.getAttribute('data-tab')] = tab.textContent.trim();
    });

    function selectGroup(group) {
        groupButtons.forEach(function (button) {
            button.classList.toggle('is-active', button.getAttribute('data-group') === group);
        });

        var existing = group === 'existing-psa';
        tabs.forEach(function (tab) {
            var isMaintenance = tab.getAttribute('data-tab') === 'shield';
            tab.classList.toggle('is-hidden', existing !== isMaintenance);
        });

        selectTab(existing ? 'shield' : 'psa-vs-liquid');
    }

    function selectTab(tabId) {
        tabs.forEach(function (tab) {
            tab.classList.toggle('is-active', tab.getAttribute('data-tab') === tabId);
        });

        if (panelTitle && tabLabels[tabId]) {
            panelTitle.textContent = tabLabels[tabId];
        }
    }

    groupButtons.forEach(function (button) {
        button.addEventListener('click', function () {
            selectGroup(button.getAttribute('data-group'));
        });
    });

    tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            selectTab(tab.getAttribute('data-tab'));
        });
    });
})();
