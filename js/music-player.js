(() => {
  const button = document.getElementById('music-play');
  const panel = document.getElementById('music-window');
  const status = document.getElementById('music-status');
  const track = 'https://open.spotify.com/track/3gz4hYRbU6wzZ5IcbvChjT?t=22';
  let controller, loading = false, ready = false, playing = false, wantPlay = false, timeout;

  function label(text, icon = '▶') {
    button.querySelector('.music-button-label').textContent = text;
    button.querySelector('.action-icon').textContent = icon;
    button.setAttribute('aria-label', `${text} music`);
  }
  function unavailable() {
    clearTimeout(timeout);
    loading = false;
    button.removeAttribute('aria-busy');
    label('Play');
    status.textContent = 'Use the Spotify player below, or open the song in Spotify if it cannot load.';
  }
  function play() {
    wantPlay = true;
    try {
      controller.resume();
      status.textContent = 'If playback does not start, press Play in Spotify. Signing in may be required.';
    } catch { unavailable(); }
  }
  function close() {
    wantPlay = false;
    try { controller?.pause(); } catch { /* The external player may be unavailable. */ }
    playing = false;
    label('Play');
    panel.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    button.focus({ preventScroll: true });
  }
  function load() {
    loading = true;
    button.setAttribute('aria-busy', 'true');
    label('Loading…');
    status.textContent = 'Loading Spotify…';
    timeout = setTimeout(unavailable, 15000);
    window.onSpotifyIframeApiReady = api => {
      try {
        // Preserve Spotify's timestamp parameter. Music embeds may ignore it;
        // Spotify documents guaranteed custom start points only for podcasts.
        api.createController(document.getElementById('spotify-player'), {
          url: track, width: '100%', height: 152
        }, embed => {
          controller = embed;
          const iframe = panel.querySelector('iframe');
          if (iframe) iframe.title = 'Spotify song player';
          embed.addListener('ready', () => {
            clearTimeout(timeout);
            ready = true;
            loading = false;
            button.removeAttribute('aria-busy');
            label('Play');
            if (wantPlay && !panel.hidden) play();
          });
          embed.addListener('playback_update', event => {
            playing = !event.data.isPaused;
            label(playing ? 'Pause' : 'Play', playing ? '⏸' : '▶');
            status.textContent = event.data.isBuffering ? 'Buffering…' : playing ? 'Playing on Spotify.' : 'Paused.';
          });
        });
      } catch { unavailable(); }
    };
    const script = document.createElement('script');
    script.src = 'https://open.spotify.com/embed/iframe-api/v1';
    script.async = true;
    script.onerror = () => {
      script.remove();
      unavailable();
    };
    document.head.append(script);
  }
  button.addEventListener('click', () => {
    panel.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    wantPlay = true;
    if (ready) {
      if (playing) { wantPlay = false; controller.pause(); }
      else play();
    } else if (!loading && !controller) load();
  });
  document.getElementById('music-close').addEventListener('click', close);
  // Handle Escape before the portfolio's return-to-hero shortcut.
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
    }
  }, true);
})();
