import { loadAnalytics, track } from './scripts/analytics.js';
import { initializeDevToFeed } from './scripts/articles.js';
import { initializeDrawing } from './scripts/diagram.js';

loadAnalytics();
initializeTheme();
initializeNavigation();
initializeDrawing();
// The feed sits above Contact and can push a direct #contact visit out of view.
let userScrolled = false;
const pending = new AbortController();
for (const event of ['wheel', 'touchmove', 'keydown']) {
  window.addEventListener(event, () => { userScrolled = true; }, { once: true, signal: pending.signal });
}
Promise.all([initializeDevToFeed(), document.fonts.ready]).then(() => {
  pending.abort();
  if (location.hash === '#contact' && !userScrolled) {
    document.getElementById('contact').scrollIntoView({ behavior: 'instant' });
  }
});

function initializeTheme() {
  const toggle = document.getElementById('theme-toggle');
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');

  function syncTheme() {
    const dark = root.dataset.theme === 'dark';
    toggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    meta.content = getComputedStyle(root).getPropertyValue('--paper').trim();
  }

  syncTheme();
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = theme;
    syncTheme();
    try {
      localStorage.setItem('theme', theme);
    } catch {
      // A blocked storage API only affects persistence.
    }
    track('theme_toggled', { theme });
  });
}

function initializeNavigation() {
  const header = document.querySelector('.topbar');
  const menu = document.getElementById('navigation');
  const toggle = document.getElementById('menu-toggle');
  const links = [...menu.querySelectorAll('a')];
  const sections = links.map(link => document.querySelector(link.hash));
  const viewed = new Set();

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
  }

  header.classList.add('menu-ready');
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const opening = !menu.classList.contains('is-open');
    setOpen(opening);
    if (opening) links[0].focus({ preventScroll: true });
  });
  document.addEventListener('click', event => {
    if (menu.classList.contains('is-open') && !toggle.contains(event.target)) setOpen(false);
  });
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) setOpen(false);
  });
  window.matchMedia('(max-width: 840px)').addEventListener('change', () => setOpen(false));
  header.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });

  // At the bottom the final section may be too short to reach the header.
  let current;
  function updateSection() {
    const bottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
    const threshold = header.offsetHeight + innerHeight * 0.2;
    const index = bottom ? sections.length - 1 :
      Math.max(0, sections.findLastIndex(section => section.getBoundingClientRect().top <= threshold));
    if (index === current) return;

    links[current]?.removeAttribute('aria-current');
    links[index].setAttribute('aria-current', 'location');
    current = index;
    const section = sections[index];
    if (!viewed.has(section)) {
      viewed.add(section);
      track('section_viewed', { sheet: section.dataset.sheet, section: section.id, name: section.dataset.sheetName });
    }
  }

  window.addEventListener('scroll', updateSection, { passive: true });
  new ResizeObserver(updateSection).observe(document.body);
  updateSection();
}
