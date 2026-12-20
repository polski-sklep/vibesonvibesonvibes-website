# Blog validation — 2026-10-13

Local Chromium checks passed with Playwright. Tested widths: 320, 390, 768 and 1440px; no horizontal page overflow in the library or reader.

- Four workflow paths, touch selection, keyboard next-step, reset and in-page descriptions.
- Full text and all 20 step descriptions with JavaScript disabled; standalone HTML opens from disk and its interactive works.
- Copy X/LinkedIn links with correct UTM source and `#try-it`; clean canonical copy and unavailable-clipboard fallback.
- Local-file project → library → reader → library navigation passed, including hash routing without browser history errors.
- Existing `/apps/` navigation reaches Blog. The Netlify 200 rewrites remain unchanged.
- Per-page metadata, 1200×630 PNG dimensions and image responses; preview excluded from sitemap and RSS.
- No external requests from the preview with analytics disabled; no browser JavaScript errors.
- A temporary published-article fixture verifies static text, listing, RSS, sitemap, structured metadata and deterministic HTML generation. Fixture content was removed and is not in deployable output.
- Desktop/mobile screenshots and the social image were visually reviewed for typography, hierarchy and consistency with the portfolio.

Not verified: physical iOS/Android devices, real X/LinkedIn preview caches, or analytics dashboard delivery. No analytics provider is connected. This blog addition has not yet been deployed.

## 2026-10-14 — Library language and X article links

Updated the interface copy and regenerated social cards. Browser checks cover the preview's clearly unpublished X-link placeholder and a temporary published article with a real-shaped test URL: its Read on X anchor appears before the body and remains usable with JavaScript disabled. The fixture is outside deployable output and is removed after testing. Responsive layouts, workflow controls and local-file navigation also passed. No actual X article has been provided or linked; changes remain local.

## 2026-10-14 — Navigation and icon

Launch removal, Explore → blog navigation, the local-file Explore destination, and existing top-tab navigation passed browser checks. Rebuilt all pages and share cards with the shared document icon; visually inspected its scale/alignment in the app. The icon is inlined in article HTML to preserve standalone reading. AI export remains a recommendation, not an implemented feature.

## 2026-10-17 — Shared frame and file-list library

Passed local Chromium checks at 320, 390, 768 and 1440px with no horizontal page overflow. Verified matching computed app/blog title bar, toolbar, menu, tab dimensions/styles and sidebar width. Details selection works with Enter and touch; a temporary multi-article fixture verifies switching details and correct file links. Local-file navigation, no-JavaScript reading, workflow controls, sharing fallback, metadata and publishing fixture checks still pass. Desktop and mobile library/reader screenshots were visually reviewed. Physical phones remain untested. No deployment was performed.

## 2026-10-17 — Reuse the actual app interface

The blog now embeds the main app's canonical header rather than separately reproducing it. Local Chromium checks passed at 320, 390, 768 and 1440px. Expanded comparisons verify menu text, tab positions, selected-tab styling, warning bars, table headers, action rows and status bars as well as the original frame measurements. A two-file fixture checks that Open File follows the selected details row and opens the correct standalone article. Desktop and mobile screenshots were visually compared with the fully loaded app. Existing workflow, no-JavaScript, sharing, offline navigation and publishing checks passed. Physical phones remain untested; no deployment was performed.

## 2026-10-17 — Split-pane density correction

Compared the app and library at 690×854, matching the supplied narrow-browser screenshots. Automated geometry checks now cover matching row height (21px), filter strip position/height, warning and table positions, action-bar placement, 132px lower pane, and navigation-tab positions. Visually checked the paired captures and phone layout. Removed the tall in-row Details button; row numbers select details, names still open articles. Tested filters (including empty categories), selection restoration, Copy Link, and an actual standalone HTML download. Existing responsive, keyboard/touch, offline, static-text and publishing checks passed. Favicon is the same character image, embedded for standalone files. No deployment performed.
