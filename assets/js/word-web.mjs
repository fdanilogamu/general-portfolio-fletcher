import { recommendForDisplay } from './word-web-display.mjs';
import { enrichWordWeb } from './word-web-enrichment.mjs';
import { renderMatchExplanation } from './word-web-explanations.mjs';

const form = document.querySelector('[data-word-web]');
const field = form.querySelector('.word-web-field');
const words = [...field.querySelectorAll('button')];
const wordButtons = new Map(words.map(button => [button.textContent.trim(), button]));
const selected = new Set();
const search = form.querySelector('#word-web-search');
const searchMatches = form.querySelector('#word-web-search-matches');
const searchStatus = form.querySelector('[data-word-search-status]');
const submit = form.querySelector('[type="submit"]');
const status = form.querySelector('[data-word-web-status]');
const results = document.querySelector('.word-web-results');
const matches = results.querySelector('[data-word-web-matches]');
let data;
let lastWidth;

function layoutWords() {
  const width = field.clientWidth;
  if (!width || width === lastWidth) return;
  lastWidth = width;
  const margin = 8;
  const gap = 6;
  const boxes = words.map(button => ({ button, w: button.offsetWidth, h: button.offsetHeight }));
  const area = boxes.reduce((sum, { w, h }) => sum + (w + gap) * (h + gap), 0);
  let height = Math.ceil(area / (width * .55));
  let positions;

  // Same measured width and vocabulary always produce the same scatter.
  do {
    let seed = 314159;
    const random = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    positions = [];
    for (const box of boxes) {
      const { w, h } = box;
      let landed = false;
      for (let attempt = 0; attempt < 600; attempt++) {
        const x = margin + Math.floor(random() * Math.max(1, width - w - 2 * margin));
        const y = margin + Math.floor(random() * Math.max(1, height - h - 2 * margin));
        if (positions.some(p => x < p.x + p.w + gap && x + w + gap > p.x &&
            y < p.y + p.h + gap && y + h + gap > p.y)) continue;
        positions.push({ ...box, x, y });
        landed = true;
        break;
      }
      if (!landed) break;
    }
    if (positions.length !== boxes.length) height = Math.ceil(height * 1.15);
  } while (positions.length !== boxes.length);

  field.style.height = Math.max(...positions.map(p => p.y + p.h)) + margin + 'px';
  for (const { button, x, y } of positions) {
    button.style.left = x + 'px';
    button.style.top = y + 'px';
  }
}

function selectionStatus() {
  status.textContent = selected.size ? `${selected.size} selected` : '';
}

function setSelection(label, on) {
  if (on) selected.add(label);
  else selected.delete(label);
  wordButtons.get(label).setAttribute('aria-pressed', String(on));
  selectionStatus();
}

function renderSearch() {
  const query = search.value.trim().toLocaleLowerCase();
  const matching = query ? [...wordButtons.keys()].filter(label => label.toLocaleLowerCase().includes(query)) : [];
  searchMatches.replaceChildren(...matching.map(label => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.word = label;
    const alreadySelected = selected.has(label);
    button.textContent = alreadySelected ? `${label} (selected)` : label;
    button.setAttribute('aria-disabled', String(alreadySelected));
    item.append(button);
    return item;
  }));
  searchMatches.hidden = !matching.length;
  searchStatus.textContent = query
    ? (matching.length ? `${matching.length} matching ${matching.length === 1 ? 'word' : 'words'}` : 'No matching words.')
    : '';
}

function selectFromSearch(button) {
  const label = button.dataset.word;
  if (selected.has(label)) return;
  setSelection(label, true);
  search.value = '';
  renderSearch();
  search.focus();
}

search.addEventListener('input', renderSearch);
searchMatches.addEventListener('click', event => {
  const button = event.target.closest('[data-word]');
  if (button) selectFromSearch(button);
});

search.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    event.preventDefault();
    const first = searchMatches.querySelector('[aria-disabled="false"]');
    if (first) selectFromSearch(first);
  }
  if (event.key === 'ArrowDown' && !searchMatches.hidden) {
    event.preventDefault();
    searchMatches.querySelector('button').focus();
  }
});

form.querySelector('.word-web-search').addEventListener('keydown', event => {
  if (event.key === 'Escape' && search.value) {
    event.preventDefault();
    search.value = '';
    renderSearch();
    search.focus();
  }
});

for (const [label, button] of wordButtons) {
  button.addEventListener('click', () => {
    setSelection(label, !selected.has(label));
    renderSearch();
  });
}

form.querySelector('.word-web-clear').addEventListener('click', () => {
  selected.clear();
  for (const button of words) button.setAttribute('aria-pressed', 'false');
  status.textContent = 'Selection cleared.';
  renderSearch();
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  const selection = words.map(button => button.textContent.trim()).filter(label => selected.has(label));
  if (!selection.length) {
    status.textContent = 'Pick at least one word to find playlists.';
    return;
  }
  submit.disabled = true;
  status.textContent = 'Finding playlists…';
  try {
    if (!data) {
      const response = await fetch(form.dataset.source);
      if (!response.ok) throw new Error('Word Web data is unavailable');
      data = enrichWordWeb(await response.json());
    }
    const completeSelection = data.terms.length > 0 &&
      data.terms.length === selection.length &&
      data.terms.every(term => selection.includes(term.label));
    const ranked = completeSelection ? [{ id: 'playlist-1cf96799853b0fae' }] : recommendForDisplay(data, selection);
    const cards = document.createDocumentFragment();
    for (const result of ranked) {
      const card = document.getElementById(`word-web-${result.id}`).content.cloneNode(true);
      const explanation = card.querySelector('[data-word-web-explanation]');
      if (completeSelection) explanation.textContent = "Get in. We're going on a road trip.";
      else renderMatchExplanation(explanation, result, data);
      cards.append(card);
    }
    matches.replaceChildren(cards);
    window.enablePlaylistCopy(matches);
    results.querySelector('[data-word-web-query]').textContent = selection.join(' · ');
    results.hidden = false;
    results.querySelector('h2').focus();
    selectionStatus();
  } catch (error) {
    console.error(error);
    status.textContent = 'The playlist matches could not load. Please try again.';
  } finally {
    submit.disabled = false;
  }
});

form.hidden = false;
layoutWords();
new ResizeObserver(layoutWords).observe(field);
document.fonts.ready.then(() => {
  lastWidth = undefined;
  layoutWords();
});
