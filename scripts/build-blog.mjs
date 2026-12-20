import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const write = (name, data) => { fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true }); fs.writeFileSync(path.join(root, name), data); };
const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const json = value => JSON.stringify(value).replace(/</g, '\\u003c');
const config = JSON.parse(read('blog-src/config.json'));
if (!/^https:\/\/[^/]+$/.test(config.siteUrl)) throw new Error('siteUrl must be an HTTPS origin without a trailing slash.');
if (!['none','plausible','umami'].includes(config.analytics.provider)) throw new Error('Unknown analytics provider.');
if (config.analytics.provider !== 'none') {
  if (!config.analytics.scriptUrl.startsWith('https://')) throw new Error('Set the HTTPS script URL from your analytics dashboard.');
  if (config.analytics.provider === 'umami' && !config.analytics.websiteId) throw new Error('Umami requires websiteId.');
}
const css = read('css/vibewire-shell.css') + '\n' + read('blog-src/styles.css');
const readerJS = read('blog-src/reader.js');
const blogIcon = read('images/ui/blog-file.svg');
const favicon = 'data:image/png;base64,' + fs.readFileSync(path.join(root,'images/aku-aku.png')).toString('base64');
const articles = fs.readdirSync(path.join(root, 'blog-src/articles')).filter(f => f.endsWith('.json')).map(file => {
  const post = JSON.parse(read(`blog-src/articles/${file}`));
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug)) throw new Error(`Invalid slug: ${file}`);
  if (!['preview','published'].includes(post.status)) throw new Error(`Invalid status: ${file}`);
  for (const field of ['title','description','category','body']) if (!post[field]) throw new Error(`Missing ${field}: ${file}`);
  if (post.status === 'published' && (!/^\d{4}-\d{2}-\d{2}$/.test(post.date || '') || !Number.isFinite(Date.parse(post.date)))) throw new Error(`Published articles need an ISO date: ${file}`);
  for (const asset of [post.body, post.interactive].filter(Boolean)) if (path.basename(asset) !== asset) throw new Error(`Article assets must be in blog-src/articles: ${asset}`);
  if (post.xArticleUrl) {
    const xUrl = new URL(post.xArticleUrl);
    if (xUrl.protocol !== 'https:' || !['x.com','www.x.com','twitter.com','www.twitter.com'].includes(xUrl.hostname) || xUrl.pathname === '/' || xUrl.username || xUrl.password || xUrl.port) throw new Error(`Use a direct HTTPS X article/post URL: ${file}`);
  }
  post.tags ??= [];
  if (!Array.isArray(post.tags) || post.tags.some(tag => typeof tag !== 'string' || !tag.trim())) throw new Error(`Tags must be non-empty strings: ${file}`);
  post.tags = [...new Set(post.tags.map(tag => tag.trim()))];
  post.html = read(`blog-src/articles/${post.body}`);
  post.sections ||= [];
  for (const section of post.sections) if (!/^[a-z][a-z0-9-]*$/.test(section.id) || !post.html.includes(`id="${section.id}"`)) throw new Error(`Section ID missing in ${file}: ${section.id}`);
  if (post.interactiveId && !post.html.includes(`id="${post.interactiveId}"`)) throw new Error(`Interactive anchor missing: ${file}`);
  post.minutes = Math.max(1, Math.ceil(post.html.replace(/<[^>]+>/g, ' ').split(/\s+/).length / 220));
  post.canonical = `${config.siteUrl}/blog/${post.slug}/`;
  return post;
}).sort((a,b) => String(b.date || '').localeCompare(String(a.date || '')));
if (new Set(articles.map(a => a.slug)).size !== articles.length) throw new Error('Duplicate article slug.');
const published = articles.filter(a => a.status === 'published');
const previews = articles.filter(a => a.status === 'preview');
function head({title,description,canonical,slug='library',preview=false,article=false,date}) {
  const image = `${config.siteUrl}/blog/assets/${slug}-og.png`;
  return `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)} · vibewire</title>
<meta name="description" content="${escape(description)}"><meta name="robots" content="${preview ? 'noindex, follow' : 'index, follow'}"><link rel="canonical" href="${escape(canonical)}">
<meta property="og:type" content="${article ? 'article' : 'website'}"><meta property="og:site_name" content="vibesonvibesonvibes.com"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${escape(canonical)}"><meta property="og:image" content="${image}"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${escape(title)} — vibewire ${preview ? 'reader preview' : 'blog'}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(title)}"><meta name="twitter:description" content="${escape(description)}"><meta name="twitter:image" content="${image}"><meta name="twitter:image:alt" content="${escape(title)} — vibewire">
${date ? `<meta property="article:published_time" content="${date}">` : ''}
<link rel="icon" type="image/png" href="${favicon}">
<link rel="alternate" type="application/rss+xml" title="vibewire blog" href="${config.siteUrl}/blog/feed.xml"><style>${css}</style></head>`;
}
// The main app owns the header markup. Blog pages only change navigation targets
// and the active tab; the resulting HTML is still fully embedded in each file.
const appSource = read('index.html');
const headerMatch = appSource.match(/<!-- shared-app-header:start -->([\s\S]*?)<!-- shared-app-header:end -->/);
if (!headerMatch) throw new Error('Missing shared app header in index.html.');
const appHeader = headerMatch[1]
  .replace(/<button([^>]*id="tab-projects"[^>]*)>([\s\S]*?)<\/button>/, '<a class="tab-button" href="/apps/">$2</a>')
  .replace(/<button([^>]*id="tab-contact"[^>]*)>([\s\S]*?)<\/button>/, '<a class="tab-button" href="/#connect">$2</a>')
  .replace(/<button([^>]*id="win-close"[^>]*)>[\s\S]*?<\/button>/, '<a class="win-btn close" href="/" aria-label="Close and return to home" title="Return to hero">×</a>')
  .replace('role="tablist"', 'role="navigation"')
  .replace('href="blog/" role="tab" aria-selected="false"', 'href="/blog/" aria-current="page"')
  .replace(/<img class="blog-icon"[^>]*>/, blogIcon);
function chrome(page = '') {
  return `<body><a class="skip" href="#main">Skip to content</a><div class="window vw-shell ${page === 'library' ? 'library-window' : ''}"><header class="app-header">${appHeader}</header>`;
}
function status(label) {
  return `<footer class="status-bar"><span class="dot" aria-hidden="true"></span><span class="signal" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="status-cluster">${escape(label)}</span><span class="status-badge">Support tools built with AI and open protocols. Get vibewire PRO.</span><span class="media-player" aria-hidden="true" title="vibewire Media Player (decorative)"><span class="media-controls">◀◀ ▶ ▶▶</span><span class="player-label">vibewire Media Player</span></span></footer></div>`;
}
function fileActions(post) {
  return `<nav class="actions-row" aria-label="File actions">${post ? `<a class="action-button" data-open-selected href="/blog/${post.slug}/"><span class="action-icon" aria-hidden="true">📂</span><span>Open File</span></a>` : ''}<a class="action-button" href="/#connect"><span class="action-icon" aria-hidden="true">🔍</span><span>Browse Host</span></a><a class="action-button subscribe-action" href="/blog/feed.xml"><span class="action-icon" aria-hidden="true">📡</span><span>Subscribe</span></a></nav>`;
}
function xArticleLink(post) {
  if (post.xArticleUrl) return `<div class="article-origin"><a class="retro-button" href="${escape(post.xArticleUrl)}" target="_blank" rel="noopener noreferrer" data-track="Read on X">Read on X ↗</a><span>Original article</span></div>`;
  // Show the placement in the demo without inventing a live article URL.
  return post.status === 'preview' ? '<div class="article-origin"><span class="retro-button x-pending" aria-disabled="true">Read on X ↗</span><span>Not published on X yet.</span></div>' : '';
}
function publishedDate(post) {
  if (post.status !== 'published' || !post.date) return 'Unpublished';
  const label = new Date(post.date+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  return `<time datetime="${escape(post.date)}">${label}</time>`;
}
function subjectTags(post) {
  return post.tags.length ? post.tags.map(tag => `<span class="subject-tag">${escape(tag)}</span>`).join(' ') : '<span class="no-tags">—</span>';
}
function fileDetails(post) {
  if (!post) return '<p class="details-empty">No file selected.</p>';
  return `<table class="details-table"><thead><tr><th>Name</th><th>Type</th><th>Date published</th><th>Read time</th><th>Shared by</th></tr></thead><tbody><tr><td><h3><a href="/blog/${post.slug}/">${escape(post.title)}</a></h3></td><td>HTML</td><td>${publishedDate(post)}</td><td>${post.minutes} min</td><td>${escape(config.author)}</td></tr></tbody></table><p class="details-description">${escape(post.description)}</p>`;
}
function fileTools(post) {
  return `<nav class="download-actions" aria-label="Selected file tools"><a class="download-tool" data-save-selected href="${post ? `/blog/${post.slug}/` : '#'}" download="${post?.slug || 'article'}.html" ${post ? '' : 'hidden'}><span class="action-icon" aria-hidden="true">⬇️</span><span>Save File</span></a><button class="download-tool" type="button" data-copy-selected data-js hidden><span class="action-icon" aria-hidden="true">📋</span><span>Copy Link</span></button><a class="download-tool" href="/apps/"><span class="action-icon" aria-hidden="true">🔍</span><span>Search / Share</span></a></nav>`;
}
const firstFile = published[0] || previews[0];
function fileTable(posts, label) {
  return `<table class="file-table" aria-label="${label}"><thead><tr><th scope="col" class="number-col">#</th><th scope="col">Name</th><th scope="col" class="type-col">Type</th><th scope="col" class="date-col">Date published</th><th scope="col" class="subjects-col">Subject</th><th scope="col" class="time-col">Read time</th></tr></thead><tbody>${posts.map((post,i) => `<tr data-file="${post.slug}" data-status="${post.status}" class="${post === firstFile ? 'selected' : ''}"><td class="number-col"><button type="button" class="file-select" data-file-details="${post.slug}" aria-controls="file-details" aria-pressed="${post === firstFile}" aria-label="Show details for ${escape(post.title)}">${i+1}</button></td><td><a class="file-row" href="/blog/${post.slug}/">${blogIcon}<span>${escape(post.title)}</span></a></td><td class="type-col">html</td><td class="date-col">${publishedDate(post)}</td><td class="subjects-col"><span class="subject-tags">${subjectTags(post)}</span></td><td class="time-col">${post.minutes} min</td></tr>`).join('')}<tr id="empty-files" ${posts.length ? 'hidden' : ''}><td colspan="6" class="empty-library">No files in this category.</td></tr></tbody></table>`;
}
const library = {title:'Blog / Library',description:'Articles and interactive files shared by Jacob Kowalewski on vibewire.',canonical:`${config.siteUrl}/blog/`};
write('blog/index.html', `${head(library)}${chrome('library')}<div class="workspace library-workspace"><aside id="library-filters" class="sidebar archive-sidebar" aria-label="Blog library"><div class="sidebar-inner"><div class="side-section"><h2 class="side-header">Library</h2><button class="side-link current" type="button" data-file-filter="all" aria-pressed="true"><span>📂 All files</span><span>${articles.length}</span></button><button class="side-link" type="button" data-file-filter="published" aria-pressed="false"><span>▣ Shared files</span><span>${published.length}</span></button>${previews.length ? `<button class="side-link" type="button" data-file-filter="preview" aria-pressed="false"><span>▣ Preview files</span><span>${previews.length}</span></button>` : ''}</div><div class="side-section"><h2 class="side-header">File Type</h2><div class="side-link"><span>▣ HTML</span></div><div class="side-link"><span>${blogIcon} Interactive articles</span></div></div><div class="side-section"><h2 class="side-header">Builder</h2><div class="side-link"><span>▣ All (1)</span></div><a class="side-link" href="/#connect"><strong>▣ ${escape(config.author)}</strong></a></div><div class="sidebar-actions"><a class="retro-button" href="/apps/">Back To Search</a></div></div></aside><main id="main" class="main-panel library-main"><div class="search-tabbar"><button class="retro-button mobile-filter" id="library-filter-toggle" type="button" aria-controls="library-filters" aria-expanded="false" data-js hidden>☰ Filter</button><div class="search-label"><span class="search-close" aria-hidden="true">×</span><h1 class="search-label-text">Library (${articles.length})</h1></div></div><div class="warning">Articles, ideas and interactive files.${previews.length ? ' Preview files are not published articles.' : ''}</div><div class="library-files" id="published" role="region" aria-label="Article files; scroll horizontally for all columns" tabindex="0"><span id="previews"></span>${fileTable([...published,...previews],'Library files')}</div>${fileActions(firstFile)}</main></div><section class="file-details-panel" aria-labelledby="details-title"><h2 class="downloads-header" id="details-title">File details</h2><div id="file-details" class="file-details">${fileDetails(firstFile)}</div><span id="selection-status" class="sr-only" role="status"></span>${fileTools(firstFile)}</section><p id="copy-status" class="sr-only" role="status"></p><div id="copy-fallback" class="copy-fallback" hidden><label for="copy-url">Copy this link</label><input id="copy-url" readonly type="url"></div>${status(`${published.length} shared · ${previews.length} preview`)}${articles.map(post => `<template id="details-${post.slug}">${fileDetails(post)}</template>`).join('')}<script type="application/json" id="blog-settings">${json({...library,slug:'library',siteUrl:config.siteUrl,analytics:config.analytics,preview:false})}</script><script>${readerJS}</script></body></html>`);
for (const post of articles) {
 const preview = post.status === 'preview';
 const settings = {slug:post.slug,canonical:post.canonical,siteUrl:config.siteUrl,analytics:config.analytics,preview};
 const schema = preview ? '' : `<script type="application/ld+json">${json({'@context':'https://schema.org','@type':'BlogPosting',headline:post.title,description:post.description,datePublished:post.date,author:{'@type':'Person',name:config.author},mainEntityOfPage:post.canonical,image:`${config.siteUrl}/blog/assets/${post.slug}-og.png`})}</script>`;
 write(`blog/${post.slug}/index.html`, `${head({...post,preview,article:true})}${chrome(preview ? 'Reader preview' : post.title)}<div class="workspace"><aside class="sidebar" aria-label="Article contents"><div class="sidebar-inner"><a class="side-link back-link" href="/blog/">← Library</a><h2 class="side-header">In this file</h2><ol class="contents">${post.sections.map(s=>`<li><a href="#${s.id}">${escape(s.title)}</a></li>`).join('')}</ol><p class="side-note">${post.minutes} min read${post.interactiveId ? '<br>Interactive HTML' : ''}</p></div></aside><main id="main" class="main-panel article-panel"><div class="search-tabbar reader-tabbar"><div class="search-label"><a class="search-close" href="/blog/" aria-label="Close article and return to Library">×</a><span class="search-label-text">${post.slug}.html</span></div></div><article><header class="article-header">${preview ? '<div class="warning article-preview-label">Reader preview · This is a layout demonstration, not a published article.</div>' : ''}<p class="eyebrow">${escape(post.category)}</p><h1>${escape(post.title)}</h1><p class="article-deck">${escape(post.description)}</p><div class="article-meta"><span>${preview ? 'vibewire reader demo' : escape(config.author)}</span>${post.date ? `<span><time datetime="${post.date}">${new Date(post.date+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}</time></span>` : ''}<span>${post.minutes} min read</span>${post.interactiveId ? '<span>Interactive edition</span>' : ''}</div>${post.tags.length ? `<div class="article-tags" aria-label="Subjects">${subjectTags(post)}</div>` : ''}${xArticleLink(post)}</header><div class="article-toolbar">${post.interactiveId ? `<a class="retro-button primary" href="#${post.interactiveId}" data-track="Try interactive">▶ Open interactive</a>` : ''}<button class="retro-button" type="button" data-js data-copy-link data-track="Copy article link" hidden>Copy file link</button><button class="retro-button" type="button" data-js data-print hidden>Print / Save PDF</button></div><p id="copy-status" class="copy-status" role="status" aria-live="polite"></p><div id="copy-fallback" class="copy-fallback" hidden><label for="copy-url">Copy this link</label><input id="copy-url" readonly type="url"></div><div class="article-body">${post.html}</div><p class="print-only">${escape(post.canonical)}</p></article><details class="share-panel" data-js hidden><summary>Share file</summary><div class="share-links"><button class="retro-button" type="button" data-share-source="x" data-share-target="${post.interactiveId || ''}" data-track="Copy X link">Copy X link ↗</button><button class="retro-button" type="button" data-share-source="linkedin" data-share-target="${post.interactiveId || ''}" data-track="Copy LinkedIn link">Copy LinkedIn link ↗</button></div></details><nav class="reader-end" aria-label="After the article"><a href="/blog/">← Back to Library</a><a href="#main">Back to top ↑</a></nav></main></div>${status(preview ? 'Preview file · Not a published article' : 'Shared file · Complete article')}${schema}<script type="application/json" id="blog-settings">${json(settings)}</script><script>${readerJS}</script>${post.interactive ? `<script>${read(`blog-src/articles/${post.interactive}`)}</script>` : ''}</body></html>`);
}
write('blog/feed.xml', `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>vibewire / Shared files</title><link>${config.siteUrl}/blog/</link><description>Complete articles and interactive editions by ${escape(config.author)}.</description><language>en</language>${published.map(p=>`<item><title>${escape(p.title)}</title><link>${p.canonical}</link><guid isPermaLink="true">${p.canonical}</guid><description>${escape(p.description)}</description><pubDate>${new Date(p.date+'T12:00:00Z').toUTCString()}</pubDate></item>`).join('')}</channel></rss>`);
// Preserve unrelated sitemap entries when rebuilding the blog.
let sitemap = read('sitemap.xml').replace(/\s*<url>\s*<loc>[^<]*\/blog\/?[^<]*<\/loc>[\s\S]*?<\/url>/g, '');
sitemap = sitemap.replace('</urlset>', `  <url><loc>${config.siteUrl}/blog/</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>\n${published.map(p=>`  <url><loc>${p.canonical}</loc><lastmod>${p.date}</lastmod><priority>0.7</priority></url>\n`).join('')}</urlset>`);
write('sitemap.xml', sitemap);
write('blog-src/preview-manifest.json', json([{slug:'library',title:'Library',category:'Shared files',preview:false},...articles.map(p=>({slug:p.slug,title:p.title,category:p.category,preview:p.status==='preview'}))]));
console.log(`Built library, ${published.length} published articles and ${previews.length} previews. Analytics: ${config.analytics.provider}.`);
