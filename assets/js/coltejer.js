// The unenhanced notebook shows every panel in reading order.
for (const study of document.querySelectorAll('[data-study]')) {
  const choices = study.querySelector('fieldset');
  const panels = study.querySelectorAll('[data-panel]');
  if (!CSS.supports('selector(:has(*))')) continue;
  const display = () => {
    const selected = choices.querySelector('input:checked');
    for (const panel of panels) panel.hidden = panel.id !== selected.value;
  };
  choices.addEventListener('change', display);
  const revealFragment = () => {
    const target = [...panels].find(panel => '#' + panel.id === location.hash);
    if (target) choices.querySelector('input[value="' + target.id + '"]').checked = true;
    display();
    if (target) study.scrollIntoView();
  };
  window.addEventListener('hashchange', revealFragment);
  window.addEventListener('pageshow', revealFragment);
  choices.hidden = false;
  revealFragment();
}

const drawing = document.querySelector('.drawing');
const dialog = document.querySelector('dialog');
if (dialog.showModal) {
  const pan = dialog.querySelector('.pan');
  pan.append(drawing.querySelector('img').cloneNode());
  pan.addEventListener('keydown', event => {
    if (event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    pan.scrollLeft = event.key === 'Home' ? 0 : pan.scrollWidth;
  });
  drawing.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.showModal();
    pan.scrollLeft = 0;
  });
}

// Use the same reader preference as the other portfolio pages.
const toggle = document.getElementById('theme-toggle');
function applyTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  toggle.setAttribute('aria-pressed', String(dark));
}
try { applyTheme(localStorage.getItem('theme') === 'dark'); } catch { /* Private browsing */ }
toggle.hidden = false;
toggle.addEventListener('click', () => {
  applyTheme(toggle.getAttribute('aria-pressed') !== 'true');
  try { localStorage.setItem('theme', document.documentElement.dataset.theme); } catch { /* Session only */ }
});

const menu = document.querySelector('.menu');
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) menu.open = false;
});
menu.addEventListener('focusout', event => {
  if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
});
