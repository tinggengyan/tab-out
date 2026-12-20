'use strict';

(() => {
  const key = 'tabOutAppearance';
  const system = matchMedia('(prefers-color-scheme: dark)');
  const root = document.documentElement;
  let select;

  function renderTheme() {
    const value = localStorage.getItem(key);
    const preference = value === 'light' || value === 'dark' ? value : 'system';
    const systemTheme = system.matches ? 'dark' : 'light';
    root.dataset.theme = preference === 'system' ? systemTheme : preference;
    if (select) select.value = preference;
  }

  // Read the preference before the stylesheet paints, including on a cold New Tab.
  renderTheme();
  system.addEventListener('change', renderTheme);
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) renderTheme();
  });

  document.addEventListener('DOMContentLoaded', () => {
    select = document.getElementById('themeSelect');
    const trigger = document.getElementById('settingsTrigger');
    const dialog = document.getElementById('settingsDialog');
    const settingsTitle = t('theme.settings');
    trigger.title = settingsTitle;
    trigger.setAttribute('aria-label', settingsTitle);
    document.getElementById('settingsTitle').textContent = settingsTitle;
    document.getElementById('settingsDone').textContent = t('theme.done');
    document.getElementById('themeLabel').textContent = t('theme.label');
    document.getElementById('aboutTitle').textContent = t('about.title');
    document.getElementById('aboutVersion').textContent = t('about.version', { version: chrome.runtime.getManifest().version });
    document.getElementById('aboutDeveloper').textContent = t('about.developer');
    document.getElementById('aboutCredits').textContent = t('about.credits');
    document.getElementById('aboutLicense').textContent = t('about.license');
    document.getElementById('aboutPrivacy').textContent = t('about.privacy');
    for (const option of select.options) option.textContent = t(`theme.${option.value}`);
    trigger.addEventListener('click', () => dialog.showModal());
    dialog.addEventListener('close', () => trigger.focus());
    renderTheme();
    select.addEventListener('change', () => {
      localStorage.setItem(key, select.value);
      renderTheme();
    });
  });
})();
