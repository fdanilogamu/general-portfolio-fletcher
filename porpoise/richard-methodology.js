(() => {
  const controls = document.querySelector('.richard-case-controls');
  const cases = document.querySelectorAll('.richard-case');

  for (const button of controls.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      for (const card of cases) card.open = button.value === 'expand';
    });
  }
  controls.hidden = false;

  const prompt = document.querySelector('.richard-prompt');
  const text = prompt.querySelector('.richard-prompt-text');
  const button = prompt.querySelector('button');
  const label = button.querySelector('span');
  const status = prompt.querySelector('[role="status"]');
  let reset;

  prompt.querySelector('.instructions-header').hidden = false;
  button.addEventListener('click', async () => {
    clearTimeout(reset);
    const paragraphs = [...text.querySelectorAll('p')].map(p => p.textContent);
    try {
      await navigator.clipboard.writeText(paragraphs.join('\n\n'));
      label.textContent = 'Copied';
      status.className = 'copy-success';
      status.textContent = 'Prompt copied.';
      reset = setTimeout(() => {
        label.textContent = 'Copy prompt';
        status.textContent = '';
      }, 2500);
    } catch {
      window.getSelection().selectAllChildren(text);
      label.textContent = 'Copy prompt';
      status.className = '';
      status.textContent = 'Copy the selected prompt manually.';
    }
  });
})();
