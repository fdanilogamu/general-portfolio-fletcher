window.enablePlaylistCopy = (root = document) => root.querySelectorAll('[data-playlist-copy][hidden]').forEach(button => {
  const actions = button.parentElement;
  const title = actions.querySelector('[data-playlist-title]');
  const status = actions.querySelector('[role="status"]');

  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(title.value);
      status.textContent = 'Playlist name copied.';
    } catch {
      title.focus();
      title.select();
      status.textContent = 'Playlist name selected. Use your device’s copy command.';
    }
  });
});
window.enablePlaylistCopy();
