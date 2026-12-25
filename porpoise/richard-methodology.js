(() => {
  const controls = document.querySelector('.richard-case-controls');
  const cases = document.querySelectorAll('.richard-case');

  for (const button of controls.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      for (const card of cases) card.open = button.value === 'expand';
    });
  }
  controls.hidden = false;
})();
