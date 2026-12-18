(function () {
  'use strict';
  const concepts = document.querySelectorAll('#model-concepts details');
  const controls = document.querySelector('.ri-controls');

  controls.querySelector('[data-expand]').addEventListener('click', () => {
    concepts.forEach(panel => { panel.open = true; });
  });
  controls.querySelector('[data-collapse]').addEventListener('click', () => {
    concepts.forEach(panel => { panel.open = false; });
  });
  controls.hidden = false;

  // The IDs are inside the disclosures so browsers can reveal fragments natively.
  // Help browsers that leave the containing details closed.
  function revealTarget() {
    const panel = document.querySelector('.ri-index :target')?.closest('details');
    if (panel && !panel.open) {
      panel.open = true;
      panel.scrollIntoView();
    }
  }
  revealTarget();
  window.addEventListener('hashchange', revealTarget);
})();
