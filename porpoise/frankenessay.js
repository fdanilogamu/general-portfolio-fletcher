document.querySelectorAll('.guide-instructions').forEach(block => {
  const quote = block.querySelector('blockquote');
  const button = block.querySelector('button');
  const label = button.querySelector('span');
  const status = block.querySelector('[role="status"]');
  let reset;

  button.hidden = false;
  button.addEventListener('click', async () => {
    clearTimeout(reset);
    // Keep the original paragraph breaks, excluding the heading and the surrounding guide.
    const text = [...quote.querySelectorAll('p')].map(p => p.textContent).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      label.textContent = 'Copied';
      status.className = 'copy-success';
      status.textContent = 'Instructions copied.';
      reset = setTimeout(() => {
        label.textContent = 'Copy';
        status.textContent = '';
      }, 2500);
    } catch {
      // Keep the text usable when this browser or origin disallows clipboard access.
      window.getSelection().selectAllChildren(quote);
      label.textContent = 'Copy';
      status.className = '';
      status.textContent = 'Copy the selected instructions manually.';
    }
  });
});
