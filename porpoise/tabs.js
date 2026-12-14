(() => {
  // Without JavaScript the links and sections work as an ordinary document.
  const list = document.querySelector('.library-tabs');
  const tabs = [...list.querySelectorAll('a')];
  const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));

  function select(index) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
  }

  function activate(index) {
    const tab = tabs[index];
    if (location.hash !== tab.hash) history.pushState(null, '', tab.hash);
    select(index);
    tab.focus({ preventScroll: true });
    // A sticky tab bar may have been used from deep inside the previous panel.
    if (panels[index].getBoundingClientRect().top < list.offsetHeight) {
      panels[index].scrollIntoView();
    }
  }

  function followFragment() {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.id === 'main' || target?.id === 'top') {
      // The skip link and Back to top should retain the current tab on history traversal.
      const current = panels.findIndex(panel => !panel.hidden);
      if (history.state?.panel) {
        select(panels.findIndex(panel => panel.id === history.state.panel));
      } else {
        history.replaceState({ panel: panels[current].id }, '');
      }
      return;
    }
    const index = panels.findIndex(panel => panel.contains(target));
    select(index < 0 ? 0 : index);
    if (index < 0) return;
    const disclosure = target.closest('details');
    if (disclosure) disclosure.open = true;
    // A previously hidden section cannot receive a native fragment jump.
    target.scrollIntoView();
  }

  list.setAttribute('role', 'tablist');
  tabs.forEach((tab, i) => {
    const panel = panels[i];
    tab.id = 'tab-' + panel.id;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;

    tab.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      activate(i);
    });
    tab.addEventListener('keydown', event => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      let next;
      switch (event.key) {
        case 'ArrowLeft': next = (i + tabs.length - 1) % tabs.length; break;
        case 'ArrowRight': next = (i + 1) % tabs.length; break;
        case 'Home': next = 0; break;
        case 'End': next = tabs.length - 1; break;
        case ' ': next = i; break;
        default: return;
      }
      event.preventDefault();
      activate(next);
    });
  });

  select(0);
  followFragment();
  window.addEventListener('hashchange', followFragment);
})();
