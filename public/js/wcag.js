/**
 * WCAG 2.1 AA/AAA — Pasek Ułatwień Dostępu (rozmiar czcionki, wysoki kontrast, podkreślenie linków)
 * Ustawienia zapisywane w localStorage i współdzielone między stroną główną a blogiem.
 */
(function() {
  'use strict';

  const STORAGE_KEY = 'mmk_wcag_prefs';

  function loadPrefs() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function savePrefs(prefs) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {}
  }

  function applyPrefs(prefs) {
    const html = document.documentElement;
    // Rozmiar czcionki: 100%, 115%, 130%
    html.classList.remove('wcag-font-lg', 'wcag-font-xl');
    if (prefs.fontSize === 'lg') html.classList.add('wcag-font-lg');
    if (prefs.fontSize === 'xl') html.classList.add('wcag-font-xl');

    // Wysoki kontrast (czarno-żółty WCAG AAA)
    html.classList.toggle('wcag-high-contrast', Boolean(prefs.highContrast));

    // Podkreślenie wszystkich linków
    html.classList.toggle('wcag-underline-links', Boolean(prefs.underlineLinks));

    // Zaktualizuj atrybuty aria-pressed na przyciskach paska
    const btnFontNormal = document.getElementById('wcag-font-normal');
    const btnFontLg = document.getElementById('wcag-font-lg');
    const btnFontXl = document.getElementById('wcag-font-xl');
    const btnContrast = document.getElementById('wcag-contrast');
    const btnLinks = document.getElementById('wcag-links');

    if (btnFontNormal) btnFontNormal.setAttribute('aria-pressed', String(!prefs.fontSize || prefs.fontSize === 'normal'));
    if (btnFontLg) btnFontLg.setAttribute('aria-pressed', String(prefs.fontSize === 'lg'));
    if (btnFontXl) btnFontXl.setAttribute('aria-pressed', String(prefs.fontSize === 'xl'));
    if (btnContrast) btnContrast.setAttribute('aria-pressed', String(Boolean(prefs.highContrast)));
    if (btnLinks) btnLinks.setAttribute('aria-pressed', String(Boolean(prefs.underlineLinks)));
  }

  // Zastosuj zapisane ustawienia jak najszybciej
  let prefs = loadPrefs();
  applyPrefs(prefs);

  document.addEventListener('DOMContentLoaded', () => {
    applyPrefs(prefs);

    const update = (patch) => {
      prefs = { ...prefs, ...patch };
      savePrefs(prefs);
      applyPrefs(prefs);
    };

    document.getElementById('wcag-font-normal')?.addEventListener('click', () => update({ fontSize: 'normal' }));
    document.getElementById('wcag-font-lg')?.addEventListener('click', () => update({ fontSize: 'lg' }));
    document.getElementById('wcag-font-xl')?.addEventListener('click', () => update({ fontSize: 'xl' }));
    document.getElementById('wcag-contrast')?.addEventListener('click', () => update({ highContrast: !prefs.highContrast }));
    document.getElementById('wcag-links')?.addEventListener('click', () => update({ underlineLinks: !prefs.underlineLinks }));
  });
})();
