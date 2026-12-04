/* Division theme controller. Loaded early to avoid a light-theme flash. */
(() => {
  'use strict';
  const KEY = 'division_theme';
  const root = document.documentElement;
  const readTheme = () => {
    try { return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'; }
    catch { return 'light'; }
  };
  const applyTheme = theme => {
    const dark = theme === 'dark';
    if (dark) root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    try { localStorage.setItem(KEY, dark ? 'dark' : 'light'); } catch {}
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#101512' : '#74ead5');
    const button = document.getElementById('divisionThemeToggle');
    if (button) {
      const mode = dark ? 'dark' : 'light';
      if (button.dataset.mode !== mode) {
        button.innerHTML = dark
          ? '<i class="fa-solid fa-sun" aria-hidden="true"></i>'
          : '<i class="fa-solid fa-moon" aria-hidden="true"></i>';
        button.dataset.mode = mode;
      }
      button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      button.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
      button.setAttribute('aria-pressed', String(dark));
    }
  };
  applyTheme(readTheme());

  function mountToggle() {
    let button = document.getElementById('divisionThemeToggle');
    const header = document.querySelector('.topbar');
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.id = 'divisionThemeToggle';
      button.className = 'division-theme-toggle';
      button.addEventListener('click', () => {
        applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
      });
    }
    if (header) {
      const panic = header.querySelector('#panicKey');
      if (panic && button.parentElement !== header) header.insertBefore(button, panic);
      else if (!panic && button.parentElement !== header) header.append(button);
    } else if (document.body && button.parentElement !== document.body) {
      button.style.cssText = 'position:fixed;z-index:10030;top:14px;right:14px;';
      document.body.append(button);
    }
    applyTheme(readTheme());
  }

  const start = () => {
    mountToggle();
    const observer = new MutationObserver(() => mountToggle());
    observer.observe(document.documentElement, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
