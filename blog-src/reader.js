(() => {
  const settings = JSON.parse(document.getElementById('blog-settings').textContent);
  // Folder URLs work on a web server, but file:// needs the actual HTML file.
  if (location.protocol === 'file:') {
    const root = new URL(settings.slug === 'library' ? '../' : '../../', location.href);
    const rewriteLinks = container => container.querySelectorAll('a[href^="/"]').forEach(link => {
      let target = link.getAttribute('href').slice(1);
      if (target === 'apps/') target = 'index.html#app/search';
      else if (!target || target.startsWith('#')) target = `index.html${target}`;
      else if (target.endsWith('/')) target += 'index.html';
      link.href = new URL(target, root).href;
    });
    rewriteLinks(document);
    document.querySelectorAll('template').forEach(template => rewriteLinks(template.content));
  }
  function selectFile(button) {
    const slug = button.dataset.fileDetails;
    const template = document.getElementById(`details-${slug}`);
    if (!template) return;
    document.getElementById('file-details').replaceChildren(template.content.cloneNode(true));
    const href = document.querySelector('#file-details a').href;
    document.querySelectorAll('[data-open-selected], [data-save-selected]').forEach(link => { link.href = href; link.hidden = false; });
    document.querySelector('[data-save-selected]').download = `${slug}.html`;
    const copyButton = document.querySelector('[data-copy-selected]');
    copyButton.disabled = false;
    copyButton.dataset.slug = slug;
    document.querySelectorAll('[data-file]').forEach(row => row.classList.toggle('selected', row.dataset.file === slug));
    document.querySelectorAll('[data-file-details]').forEach(control => control.setAttribute('aria-pressed', String(control === button)));
    document.getElementById('selection-status').textContent = `File details: ${document.querySelector('#file-details h3').textContent}`;
  }
  document.querySelectorAll('[data-file-details]').forEach(button => {
    button.addEventListener('click', () => selectFile(button));
    button.closest('tr').addEventListener('click', event => {
      if (!event.target.closest('a,button')) selectFile(button);
    });
  });
  const initialFile = document.querySelector('[data-file-details][aria-pressed="true"]');
  if (initialFile) selectFile(initialFile);
  else if (document.querySelector('[data-copy-selected]')) document.querySelector('[data-copy-selected]').disabled = true;
  const filters = document.getElementById('library-filters');
  const filterToggle = document.getElementById('library-filter-toggle');
  function closeFilters() {
    filters?.classList.remove('mobile-open');
    filterToggle?.setAttribute('aria-expanded','false');
  }
  filterToggle?.addEventListener('click', () => {
    const open = filters.classList.toggle('mobile-open');
    filterToggle.setAttribute('aria-expanded',String(open));
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && filters?.classList.contains('mobile-open')) { closeFilters(); filterToggle.focus(); }
  });
  document.querySelectorAll('[data-file-filter]').forEach(button => button.addEventListener('click', () => {
    const category = button.dataset.fileFilter;
    const rows = [...document.querySelectorAll('[data-file]')];
    rows.forEach(row => row.hidden = category !== 'all' && row.dataset.status !== category);
    const visible = rows.filter(row => !row.hidden);
    document.getElementById('empty-files').hidden = visible.length > 0;
    document.querySelector('h1.search-label-text').textContent = `${category === 'all' ? 'Library' : category === 'published' ? 'Shared files' : 'Preview files'} (${visible.length})`;
    document.querySelectorAll('[data-file-filter]').forEach(control => {
      control.classList.toggle('current',control === button);
      control.setAttribute('aria-pressed',String(control === button));
    });
    if (visible.length) selectFile(visible[0].querySelector('[data-file-details]'));
    else {
      document.getElementById('file-details').textContent = 'No file selected.';
      document.querySelectorAll('[data-open-selected], [data-save-selected]').forEach(link => link.hidden = true);
      document.querySelector('[data-copy-selected]').disabled = true;
    }
    closeFilters();
    if (matchMedia('(max-width:768px)').matches) filterToggle.focus();
  }));
  const announce = document.getElementById('copy-status');
  document.querySelectorAll('[data-js]').forEach(el => el.hidden = false);
  const config = settings.analytics;
  const canTrack = !settings.preview && config.provider !== 'none'
    && location.hostname === new URL(settings.siteUrl).hostname;
  if (canTrack) {
    const script = document.createElement('script');
    script.src = config.scriptUrl;
    script.defer = true;
    if (config.provider === 'umami') script.dataset.websiteId = config.websiteId;
    if (config.provider === 'plausible') {
      window.plausible = window.plausible || function() { (window.plausible.q = window.plausible.q || []).push(arguments); };
      window.plausible.init = window.plausible.init || function(options) { window.plausible.o = options || {}; };
      window.plausible.init();
    }
    document.head.append(script);
  }
  // Never send slider values, free text or copied URLs as analytics properties.
  window.vibeTrack = (name, properties = {}) => {
    if (!canTrack) return;
    const data = { article: settings.slug, ...properties };
    if (config.provider === 'plausible') window.plausible?.(name, { props: data });
    if (config.provider === 'umami') window.umami?.track(name, data);
  };
  function shareUrl(source, section) {
    const url = new URL(settings.canonical);
    if (source) {
      url.searchParams.set('utm_source', source);
      url.searchParams.set('utm_medium', 'social');
      url.searchParams.set('utm_campaign', settings.slug);
      url.searchParams.set('utm_content', section ? 'try-it' : 'article');
    }
    if (section) url.hash = section;
    return url.href;
  }
  async function copy(url) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(url);
      announce.textContent = 'Link copied.';
      document.getElementById('copy-fallback').hidden = true;
    } catch {
      const fallback = document.getElementById('copy-fallback');
      const field = document.getElementById('copy-url');
      fallback.hidden = false;
      field.value = url;
      field.focus(); field.select();
      announce.textContent = 'Select and copy the link below.';
    }
  }
  document.addEventListener('click', event => {
    const control = event.target.closest('[data-copy-selected], [data-copy-link], [data-copy-section], [data-share-source], [data-print], [data-track]');
    if (!control) return;
    if (control.hasAttribute('data-copy-selected')) copy(new URL(`/blog/${control.dataset.slug}/`,settings.siteUrl).href);
    if (control.hasAttribute('data-print')) window.print();
    if (control.hasAttribute('data-copy-link')) copy(shareUrl());
    if (control.hasAttribute('data-copy-section')) {
      event.preventDefault(); copy(shareUrl(null, control.dataset.copySection));
    }
    if (control.hasAttribute('data-share-source')) {
      copy(shareUrl(control.dataset.shareSource, control.dataset.shareTarget));
    }
    if (control.dataset.track) window.vibeTrack(control.dataset.track);
  });
})();
