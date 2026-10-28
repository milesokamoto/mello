// Run before styles load to avoid flashing the light palette on a dark session.
(() => {
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let preference = null;
  const defaultBaseColor = '#899373';
  let baseColor = defaultBaseColor;
  try {
    const savedColor = localStorage.getItem('mello-base-color');
    if (/^#[0-9a-f]{6}$/i.test(savedColor || '')) baseColor = savedColor;
  } catch { /* Color switching still works without storage. */ }
  function applyBaseColor() {
    document.documentElement.style.setProperty('--base-color', baseColor);
    const input = document.querySelector('#base-color');
    if (input) input.value = baseColor;
  }
  applyBaseColor();
  const defaultAccentColor = '#d4774d';
  let accentColor = defaultAccentColor;
  try {
    const savedAccent = localStorage.getItem('mello-accent-color');
    if (/^#[0-9a-f]{6}$/i.test(savedAccent || '')) accentColor = savedAccent;
  } catch { /* Color switching still works without storage. */ }
  function applyAccentColor() {
    document.documentElement.style.setProperty('--orange', accentColor);
    const input = document.querySelector('#accent-color');
    if (input) input.value = accentColor;
  }
  const palettes = {
    sage: ['#899373', '#d4774d'],
    ocean: ['#789ba8', '#d57852'],
    rose: ['#c28d91', '#794662'],
    lavender: ['#a39abb', '#a95264'],
    sand: ['#c6aa7c', '#a95039']
  };
  let palette = 'sage';
  try {
    const savedPalette = localStorage.getItem('mello-palette');
    if (savedPalette === 'custom' || palettes[savedPalette]) palette = savedPalette;
    else if (localStorage.getItem('mello-base-color') || localStorage.getItem('mello-accent-color')) palette = 'custom';
  } catch {}
  function applyPalette() {
    const [base, accent] = palette === 'custom' ? [baseColor, accentColor] : palettes[palette];
    document.documentElement.style.setProperty('--base-color', base);
    document.documentElement.style.setProperty('--orange', accent);
    document.documentElement.dataset.palette = palette;
    const select = document.querySelector('#palette');
    if (select) select.value = palette;
    document.querySelectorAll('.custom-color').forEach(el => { el.hidden = palette !== 'custom'; });
  }
  applyPalette();
  try {
    const saved = localStorage.getItem('mello-theme');
    if (saved === 'dark' || saved === 'light') preference = saved;
  } catch { /* Theme switching still works when storage is unavailable. */ }
  function apply() {
    const dark = (preference ?? (system.matches ? 'dark' : 'light')) === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#151a15' : '#ecebe3');
    const button = document.querySelector('#theme-toggle');
    if (button) {
      button.setAttribute('aria-pressed', String(dark));
      button.title = dark ? 'Switch to day mode' : 'Switch to night mode';
    }
  }
  apply();
  document.addEventListener('DOMContentLoaded', () => {
    apply();
    applyBaseColor();
    applyAccentColor();
    applyPalette();
    document.querySelector('#palette')?.addEventListener('change', event => {
      palette = event.target.value;
      applyPalette();
      try { localStorage.setItem('mello-palette', palette); } catch {}
    });
    document.querySelector('#accent-color')?.addEventListener('input', event => {
      accentColor = event.target.value;
      applyAccentColor();
      try { localStorage.setItem('mello-accent-color', accentColor); } catch {}
    });
    document.querySelector('#base-color')?.addEventListener('input', event => {
      baseColor = event.target.value;
      applyBaseColor();
      try { localStorage.setItem('mello-base-color', baseColor); } catch {}
    });
    document.querySelector('#theme-toggle').addEventListener('click', () => {
      preference = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('mello-theme', preference); } catch {}
      apply();
    });
  });
  system.addEventListener('change', () => { if (preference === null) apply(); });
  window.addEventListener('storage', event => {
    if (event.key === 'mello-palette') {
      palette = event.newValue === 'custom' || palettes[event.newValue] ? event.newValue : 'sage';
      applyPalette();
      return;
    }
    if (event.key === 'mello-accent-color') {
      accentColor = /^#[0-9a-f]{6}$/i.test(event.newValue || '') ? event.newValue : defaultAccentColor;
      applyAccentColor();
      applyPalette();
      return;
    }
    if (event.key === 'mello-base-color') {
      baseColor = /^#[0-9a-f]{6}$/i.test(event.newValue || '') ? event.newValue : defaultBaseColor;
      applyBaseColor();
      applyPalette();
      return;
    }
    if (event.key !== 'mello-theme' && event.key !== null) return;
    preference = event.newValue === 'dark' || event.newValue === 'light' ? event.newValue : null;
    apply();
  });
})();
