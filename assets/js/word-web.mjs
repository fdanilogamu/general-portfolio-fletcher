import { recommend } from './word-web-ranking.mjs';
import { enrichWordWeb } from './word-web-enrichment.mjs';
import { renderMatchExplanation } from './word-web-explanations.mjs';

const form = document.querySelector('[data-word-web]');
const field = form.querySelector('.word-web-field');
const words = [...field.querySelectorAll('button')];
const selected = new Set();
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

for (const button of words) {
  button.addEventListener('click', () => {
    const label = button.textContent.trim();
    if (selected.has(label)) selected.delete(label);
    else selected.add(label);
    button.setAttribute('aria-pressed', String(selected.has(label)));
    selectionStatus();
  });
}

form.querySelector('.word-web-clear').addEventListener('click', () => {
  selected.clear();
  for (const button of words) button.setAttribute('aria-pressed', 'false');
  status.textContent = 'Selection cleared.';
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
    const ranked = completeSelection ? [{ id: 'playlist-1cf96799853b0fae' }] : recommend(data, selection);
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
