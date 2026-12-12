const search = document.querySelector('.playlist-title-search');
const input = search.querySelector('input');
const results = search.querySelector('.playlist-title-results');
const list = results.querySelector('ul');
const status = results.querySelector('[role="status"]');
const normalize = text => text.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const entries = [...search.querySelector('template').content.querySelectorAll('li')].map(item => ({
  item,
  title: normalize(item.querySelector('span').textContent),
}));

function renderResults() {
  const query = normalize(input.value);
  results.hidden = !query;
  const exact = [];
  const prefix = [];
  const partial = [];
  if (query) {
    for (const { item, title } of entries) {
      if (title === query) exact.push(item);
      else if (title.startsWith(query)) prefix.push(item);
      else if (title.includes(query)) partial.push(item);
    }
  }
  list.replaceChildren(...exact, ...prefix, ...partial);
  status.textContent = query && !list.childElementCount ? 'No matching playlists.' : '';
  results.scrollTop = 0;
}

input.addEventListener('input', renderResults);
input.addEventListener('focus', () => { if (results.hidden) renderResults(); });
search.addEventListener('keydown', event => {
  const { key, target } = event;
  if (key === 'Escape' && !results.hidden) {
    event.preventDefault();
    input.focus();
    results.hidden = true;
    return;
  }
  if (results.hidden) return;
  const links = [...list.querySelectorAll('a')];
  if (!links.length) return;
  if (target === input && key === 'Enter') {
    event.preventDefault();
    links[0].click();
  }
  if (key === 'ArrowDown' || key === 'ArrowUp') {
    event.preventDefault();
    const controls = [input, ...links];
    const step = key === 'ArrowDown' ? 1 : -1;
    controls[(controls.indexOf(target) + step + controls.length) % controls.length].focus();
  }
});
search.addEventListener('focusout', event => {
  if (!search.contains(event.relatedTarget)) results.hidden = true;
});
window.addEventListener('pageshow', renderResults);
search.hidden = false;
renderResults();
