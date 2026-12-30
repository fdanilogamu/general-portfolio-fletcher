(() => {
  const gallery = document.querySelector('#workshop');
  const dialog = gallery.querySelector('dialog');
  if (!dialog?.showModal) return; // The full linked inventory is the static page.

  const frame = gallery.querySelector('.workshop-frame');
  const viewport = frame.querySelector('.workshop-viewport');
  const controls = frame.querySelector('.workshop-controls');
  const walls = [...frame.querySelectorAll('[data-view]')];
  const tabs = [...controls.querySelectorAll('[data-wall]')];
  const announcement = frame.querySelector('[role="status"]');
  const toggle = gallery.querySelector('#workshop-toggle');
  const hint = gallery.querySelector('#workshop-hint');
  const list = gallery.querySelector('#workshop-list');
  const url = new URL(location.href);
  const initial = walls.findIndex(wall => wall.dataset.view === url.searchParams.get('wall'));
  let current = Math.max(initial, 0);
  let selected;
  let lastWidth;

  function loadWall(wall) {
    for (const img of wall.querySelectorAll('img[data-src]')) {
      if (img.dataset.srcset) img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
    }
  }

  function centerScene() {
    if (!viewport.clientWidth || lastWidth === viewport.clientWidth) return;
    lastWidth = viewport.clientWidth;
    // The turn animation temporarily increases scrollWidth. Measure the untransformed wall.
    const wall = walls[current];
    const canPan = wall.offsetWidth > viewport.clientWidth;
    viewport.classList.toggle('can-pan', canPan);
    const middle = wall.querySelector('[data-featured]')?.offsetLeft ?? wall.offsetWidth / 2;
    viewport.scrollLeft = canPan ? middle - viewport.clientWidth / 2 : 0;
  }

  function showWall(index, direction = 0) {
    hideName();
    const previous = current;
    current = (index + walls.length) % walls.length;
    const wall = walls[current];
    loadWall(wall);
    walls.forEach((item, i) => {
      item.hidden = i !== current;
      if (i === current) tabs[i].setAttribute('aria-current', 'true');
      else tabs[i].removeAttribute('aria-current');
    });
    if (previous !== current) {
      const step = direction || Math.sign(current - previous);
      wall.style.setProperty('--from', step * 3 + '%');
      wall.classList.add('turning');
      announcement.textContent = wall.getAttribute('aria-label');
      const next = new URL(location.href);
      if (current) next.searchParams.set('wall', wall.dataset.view);
      else next.searchParams.delete('wall');
      history.replaceState(history.state, '', next);
      lastWidth = null;
    }
    centerScene();
  }

  function setList(open) {
    hideName();
    list.hidden = !open;
    hint.hidden = open;
    frame.hidden = open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('span').textContent = open ? 'View the room' : 'View as a list';
    if (!open) centerScene();
  }

  toggle.addEventListener('click', () => setList(list.hidden));
  controls.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const step = Number(button.dataset.step);
    if (step) showWall(current + step, step);
    else showWall(tabs.indexOf(button));
  });
  frame.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'Escape') hideName();
    const step = {ArrowLeft: -1, ArrowRight: 1}[event.key];
    if (!step) return;
    event.preventDefault();
    const exploring = viewport.contains(event.target);
    showWall(current + step, step);
    const target = exploring ? walls[current].querySelector('button') : tabs[current];
    target.focus({preventScroll: true});
  });

  // Give one miniature at a time the foreground, including in a panned view.
  let named;
  function hideName() {
    named?.classList.remove('is-named');
    named = null;
  }
  function positionName() {
    if (!named) return;
    const label = named.querySelector('span');
    const bounds = viewport.getBoundingClientRect();
    const box = named.getBoundingClientRect();
    label.classList.toggle('below', box.top - label.offsetHeight < Math.max(0, bounds.top) + 14);
    const margin = label.offsetWidth / 2 + 6;
    const center = Math.max(bounds.left + margin, Math.min(bounds.right - margin, box.left + box.width / 2));
    label.style.left = (center - box.left) + 'px';
  }
  function showName(piece) {
    hideName();
    named = piece;
    named.classList.add('is-named');
    positionName();
  }
  for (const piece of viewport.querySelectorAll('[data-piece]')) {
    piece.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') showName(piece);
    });
    piece.addEventListener('pointerleave', () => {
      if (piece !== named) return;
      hideName();
      const focused = viewport.querySelector('[data-piece]:focus-visible');
      if (focused) showName(focused);
    });
    piece.addEventListener('blur', () => {
      if (piece === named) hideName();
    });
  }
  viewport.addEventListener('scroll', positionName, {passive: true});
  window.addEventListener('scroll', positionName, {passive: true});

  // Keep a focused object and its name in view without scrolling the whole page.
  viewport.addEventListener('focusin', event => {
    const piece = event.target.closest('[data-piece]');
    if (!piece || !piece.matches(':focus-visible')) return;
    const box = piece.getBoundingClientRect();
    const windowBox = viewport.getBoundingClientRect();
    const center = box.left + box.width / 2;
    const margin = Math.max(115, box.width / 2 + 12);
    if (center < windowBox.left + margin || center > windowBox.right - margin) {
      viewport.scrollLeft += center - windowBox.left - windowBox.width / 2;
    }
    showName(piece);
  });

  // On narrow screens, native scrolling owns the picture. Only the name strip turns.
  let gesture;
  frame.addEventListener('touchstart', event => {
    gesture = null;
    if (event.touches.length !== 1) return;
    if (viewport.contains(event.target) && viewport.classList.contains('can-pan')) return;
    const touch = event.touches[0];
    gesture = {x: touch.clientX, y: touch.clientY};
  }, {passive: true});
  frame.addEventListener('touchcancel', () => { gesture = null; });
  frame.addEventListener('touchend', event => {
    if (!gesture) return;
    const dx = event.changedTouches[0].clientX - gesture.x;
    const dy = event.changedTouches[0].clientY - gesture.y;
    gesture = null;
    if (Math.abs(dx) < 48 || Math.abs(dx) < 1.7 * Math.abs(dy)) return;
    if (event.cancelable) event.preventDefault();
    const step = dx < 0 ? 1 : -1;
    showWall(current + step, step);
  }, {passive: false});

  viewport.addEventListener('click', event => {
    const piece = event.target.closest('[data-piece]');
    if (!piece) return;
    hideName();
    selected = piece;
    const record = document.getElementById('entry-' + piece.dataset.piece).firstElementChild.cloneNode(true);
    const heading = document.createElement('h2');
    heading.id = 'inspected-title';
    heading.textContent = record.querySelector('h4').textContent;
    record.querySelector('h4').replaceWith(heading);
    dialog.querySelector('.workshop-details').replaceChildren(record);
    dialog.querySelector('img').src = piece.querySelector('img').src;
    dialog.showModal();
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => selected?.focus({preventScroll: true}));
  window.addEventListener('pageshow', event => {
    if (event.persisted && dialog.open) dialog.close();
  });
  window.addEventListener('resize', () => {
    centerScene();
    positionName();
  });
  // Warm just the adjacent plates, after the visitor signals intent to turn.
  for (const type of ['pointerenter', 'focusin', 'touchstart']) {
    controls.addEventListener(type, () => {
      if (navigator.connection?.saveData) return;
      for (const step of [-1, 1]) {
        const room = walls[(current + step + walls.length) % walls.length].querySelector('.workshop-room');
        if (room.dataset.srcset) room.srcset = room.dataset.srcset;
      }
    }, {once: true, passive: true});
  }

  // Keep the ordinary links within reach even when an image fails on a slow connection.
  function reportMissingArt() {
    hint.textContent = 'Some artwork couldn’t load. View the list for all projects.';
  }
  viewport.addEventListener('error', reportMissingArt, true);
  showWall(current);
  setList(false);
  toggle.hidden = false;
  if ([...viewport.querySelectorAll('img[src]')].some(img => img.complete && !img.naturalWidth)) {
    reportMissingArt();
  }
})();
