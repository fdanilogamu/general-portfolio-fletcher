(() => {
  const menu = document.querySelector('.portfolio-menu');
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  for (const type of ['click', 'focusin']) {
    document.addEventListener(type, event => {
      if (!menu.contains(event.target)) menu.open = false;
    });
  }

  const search = document.querySelector('#directory-search');
  if (search) {
    const tools = document.querySelector('.directory-tools');
    const status = document.querySelector('#directory-status');
    const normalize = text => text.toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    // Index the rendered text once, including the generated histories and contact actions.
    const categories = Array.from(document.querySelectorAll('.navigation-category'), panel => {
      const heading = panel.querySelector('summary').textContent;
      const entries = Array.from(panel.querySelectorAll('[data-entry]'), item => {
        const group = item.closest('section')?.querySelector('h3')?.textContent;
        const copy = Array.from(item.querySelectorAll(':scope > a, :scope > p'), el => el.textContent);
        const text = normalize([heading, group, ...copy].join(' '));
        const children = Array.from(item.querySelectorAll('li'), child => ({
          child, text: text + ' ' + normalize(child.textContent)
        }));
        return {item, text, children};
      });
      return {panel, entries};
    });
    let filtering = false;
    function filter() {
      const query = normalize(search.value);
      const terms = query.split(' ');
      const matchesQuery = text => terms.every(word => text.includes(word));
      let total = 0;
      for (const category of categories) {
        const {panel, entries} = category;
        if (!filtering) category.wasOpen = panel.open;
        let matches = 0;
        for (const {item, text, children} of entries) {
          for (const entry of children) entry.child.hidden = !matchesQuery(entry.text);
          item.hidden = !matchesQuery(text) && !children.some(entry => !entry.child.hidden);
          if (!item.hidden) matches++;
        }
        for (const group of panel.querySelectorAll('section')) {
          group.hidden = !group.querySelector('[data-entry]:not([hidden])');
        }
        panel.hidden = !matches;
        panel.open = query ? matches > 0 : category.wasOpen;
        total += matches;
      }
      filtering = Boolean(query);
      status.textContent = !query ? '' : total ? total + (total === 1 ? ' entry found' : ' entries found')
        : 'No matches. Try another word or clear the search.';
    }
    tools.hidden = false;
    search.addEventListener('input', filter);
    for (const button of tools.querySelectorAll('button')) {
      button.addEventListener('click', () => {
        for (const {panel} of categories) panel.open = !panel.hidden && button.hasAttribute('data-expand');
      });
    }
    window.addEventListener('pageshow', () => {
      if (search.value || filtering) filter();
    });
  }

  function reveal() {
    // On a fresh request the browser may not have assigned :target yet.
    const target = document.getElementById(location.hash.slice(1));
    if (!target?.closest('main') || target.id === 'navigation-content') return;
    if (target.matches('.bookmarks a')) {
      const destination = new URL(target.href);
      destination.search = location.search;
      location.replace(destination);
      return;
    }
    if (search?.value) {
      search.value = '';
      search.dispatchEvent(new Event('input'));
    }
    const panel = target.closest('details');
    if (panel) panel.open = true;
    target.scrollIntoView();
  }
  // Reopening a closed category via the same fragment doesn't fire hashchange.
  document.querySelector('.navigation-jumps')?.addEventListener('click', event => {
    if (event.target.closest('a')?.hash === location.hash) reveal();
  });
  window.addEventListener('hashchange', reveal);
  reveal();
})();
