# Blog / Library

The blog belongs to the existing Netlify site. The portfolio and blog share `css/vibewire-shell.css`: colours, title bar, toolbar, wordmark, sidebar headings and status bar. The build embeds these styles in each blog page so standalone reading is preserved. It also reads the canonical header between the `shared-app-header` markers in `index.html`, changing only navigation targets and the active tab. Rebuild the blog after editing that header or the shared CSS; do not create a second header design in the blog generator. The Blog tab opens a Library of Shared files; the interface uses file-sharing language while article prose remains straightforward. Its visual language follows the portfolio: Tahoma, green title bars, beige panels, file rows, blue selections and plain window controls. It has normal document scrolling and readable text sizes on phones.

## Current state

- `/blog/` is the library. There are **no published articles** yet.
- `/blog/reader-preview/` demonstrates selected paths from the **Visualize my AI workflow** task. It is labelled as a preview, has `noindex`, and is excluded from the feed and sitemap. This is a reader demonstration, not a finished article or the complete personal workflow map.
- The example uses selected paths from the AI workflow map. It distinguishes inputs, data transfers, actions, approvals and results.
- Analytics is **off**. No account, subscription, cookies or tracking service has been created. Configure an existing provider when ready.

## Presentation

The file list shows the row number, name, type, publication date, subject tags and reading time. On phones, scroll the table sideways to see every column. Select a row number to view file details or open the article by its name. Article links work without JavaScript.

Articles use the same full-width application frame with a 180px contents sidebar and a readable 740px text column. Titles are restrained, body text is 16px, and interactive panels share the frame's title gradients and blue selected state. Mobile contents appear above the article and controls expand to touch size.

## Files and build

- `blog-src/config.json`: canonical site origin, author, optional analytics.
- `blog-src/articles/*.json`: title, summary, category, subject `tags` array, date, status, body, optional `xArticleUrl` and optional interactive script.
- `blog-src/articles/*.html`: complete article text and meaningful static interactive state.
- `blog-src/articles/*.js`: optional enhancement; no network requests required.
- `blog-src/styles.css`, `reader.js`: reusable reader design, sharing, optional analytics.
- `scripts/build-blog.mjs`: generates the library, complete HTML pages, RSS and sitemap entries.
- `scripts/render-blog-previews.mjs`: renders a unique **1200×630 PNG** share card per page using the same window design.
- `blog/`: committed, deployable output. Each article's CSS, interaction script and full text are embedded in its HTML. No runtime framework or build service is required. PNG share cards are separate files for social crawlers.

One-time development setup:

```sh
npm ci
npx playwright install chromium
```

Start the local preview with `npm run preview`, then open `http://127.0.0.1:4180/blog/`. The server supports both blog pages and the existing `/apps/` rewrites. It must remain running while using localhost links.

Build and validate:

```sh
npm run build:blog
npm run test:blog
```

Netlify continues to publish the repository root with no build command. Commit the generated `blog/` files and `sitemap.xml` alongside their source. Existing `/apps/` 200 rewrites are unchanged.

## New article

```sh
node scripts/new-article.mjs my-article "My article title"
```

1. Edit the generated JSON and HTML. The text belongs in HTML, never in a client-side fetch or render function.
2. Give each heading/interactive a stable, unique `id`. List desired headings in `sections` so the reader builds its contents links.
3. To add interactivity, create `my-article.js` beside the HTML and set `"interactive": "my-article.js"` and `"interactiveId": "try-it"` in the metadata. The build embeds the script into the final page. Inline any article-specific graphics (for example SVG) and scope CSS to the interactive's root. The body can include its own scoped `<style>` block if needed.
4. Make the static HTML useful on its own. Enable controls only after enhancement loads. Use buttons, labels, visible focus states, touch targets of at least 44px and in-page explanations rather than hover-only tooltips. Wide maps should have a focused path/list view for phones.
5. Build and open `/blog/my-article/` locally. Preview status is **not private** if committed to the public repository or deployed; it only excludes the page from search/feed/sitemap.
6. When complete, set `"status": "published"`, supply `"date": "YYYY-MM-DD"`, and rebuild. The article enters the library, RSS and sitemap automatically. The title, description, canonical, Open Graph, X card metadata and structured data are in the initial HTML source.
7. When the X Article or thread is published, set `xArticleUrl` to its direct HTTPS X link and rebuild. A **Read on X ↗** link appears near the title, before the article body, and opens in a new tab. It works without JavaScript. Leave the field empty until publication; only the reader demo shows an explicitly unpublished placeholder.
8. Check the generated share image. The renderer rejects titles too large to fit; edit a long title before publication.

To remove an article, remove its metadata/source and its generated `blog/<slug>/` directory and share PNG, then rebuild. The build deliberately does not delete arbitrary existing article files.

## Interactives and the workflow reference

The reader preview supports touch/click selection, four labelled paths, a next-step control, reset, keyboard use and a no-JavaScript version showing every description. Its legends use text as well as colour. These are reusable interaction patterns for a richer workflow article; the final article can have a complete graph, focused routes, explanatory panels or other controls without changing the reader shell.

`window.vibeTrack('Use interactive', { interactive: 'my-interactive-id' })` records first meaningful use when called by a post's script. Avoid firing on every animation frame or slider input. Do not send user-entered text or input values. Preview pages and local development do not send analytics.

## Analytics connection

Choose one provider in `blog-src/config.json` and rebuild all pages:

- **Plausible:** `provider: "plausible"`, set `scriptUrl` to the exact personalised HTTPS script URL from the site's Plausible installation snippet. The reader initialises Plausible and sends named events with article properties. Create matching goals for `Try interactive`, `Use interactive`, `Copy interactive link`, `Copy article link`, `Copy X link`, `Copy LinkedIn link`, and `Read on X`.
- **Umami:** `provider: "umami"`, set `scriptUrl` and `websiteId` from the website's Umami snippet. The reader uses `umami.track(name, data)`.
- **Off:** `provider: "none"` (default). Sharing and all interactive controls work normally.

Configuration follows [Plausible custom events](https://plausible.io/docs/custom-event-goals), [Plausible's current script installation](https://plausible.io/docs/script-update-guide), and [Umami tracker functions](https://docs.umami.is/docs/tracker-functions). Confirm events in the chosen dashboard after connecting the account; a working hook alone is not evidence of collected analytics.

## Publishing workflow

1. Finish the complete site edition and its interactive. Test on a **physical phone**, including iOS Safari, portrait/landscape, tapping every control and returning from an external app. Browser emulation is useful but does not replace this check.
2. Record GIFs/video of the live interactive; no recording is required until the actual article exists.
3. Build and deploy the site edition. Check its URL, image response and initial HTML metadata. Use the platform's link-preview tools to inspect the actual X/LinkedIn card before posting; local metadata/image checks do not guarantee a platform has refreshed its cache.
4. Use **Share file → Copy X link** for the interactive deep link, and post the full text as an X Article or thread with the recording in place of the live element.
5. Add the published X Article/thread URL to `xArticleUrl`, rebuild and deploy so the site article links back to X.
6. One to two days later, post the adapted native LinkedIn version with **Copy LinkedIn link**.

The copied links include `utm_source=x` or `linkedin`, `utm_medium=social`, `utm_campaign=<article-slug>`, `utm_content=try-it` (or `article` when there is no interactive), and the interactive anchor. Ordinary copy-link controls create clean canonical URLs. The copy controls do not post to any social account.

## Verification limits

Automated checks cover narrow/mobile layouts, keyboard/touch interaction, static reading with JavaScript off, independent file opening, metadata and images, share links, routing, and absence of tracking requests while disabled. Physical phones, real social preview caches, and analytics dashboard delivery require those devices/accounts and a finished article.

### Library interaction

File names open articles directly. Row-number buttons (or other non-link cells in a row) select the file for the compact details pane. The primary toolbar opens the selected file; the lower toolbar saves its standalone HTML or copies its canonical link. On narrow screens, Filter opens the category sidebar; Escape closes it. Shared/Preview filters update counts and hide file actions when the category is empty. The library uses compact application rows at narrow desktop widths; article prose and interactive controls retain their reading/touch sizing.

Article metadata supports `"tags": ["AI", "Workflows"]`. Tags appear in the library Subject column and article header. Date published uses the published article’s ISO `date` in readable day/month/year format; previews show Unpublished. The file table scrolls horizontally on small screens instead of hiding these columns. New article scaffolds start with an empty tags array.
