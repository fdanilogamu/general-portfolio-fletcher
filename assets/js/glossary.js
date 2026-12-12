const search = document.querySelector('.glossary-search');
const query = search.querySelector('input');
const clear = search.querySelector('[data-glossary-clear]');
const status = search.querySelector('[data-glossary-status]');
const entries = [...document.querySelectorAll('[data-glossary-entry]')];

function reconcileSearch() {
  const text = query.value.trim().toLocaleLowerCase();
  let count = 0;
  for (const entry of entries) {
    const concept = entry.querySelector('h2').textContent;
    const matches = [concept, entry.dataset.definition].some(value => value.toLocaleLowerCase().includes(text));
    entry.hidden = !matches;
    count += Number(matches);
  }
  status.textContent = text ? (count ? `${count} ${count === 1 ? 'concept' : 'concepts'} found.` : 'No concepts match your search.') : '';
}

query.addEventListener('input', reconcileSearch);
clear.addEventListener('click', () => {
  query.value = '';
  reconcileSearch();
  query.focus();
});
window.addEventListener('pageshow', reconcileSearch);
search.hidden = false;
reconcileSearch();
