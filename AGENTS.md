# Website implementation rules

## Readiness consistency (required)

- `apps[].quality` in `index.html` is the single source for each project's readiness rating, on a 0–5 scale.
- The top stars and bottom Development Progress bars must always show the same rating for the same project. Bar width is rating × 20%, and its label and status must use that rating.
- Do not introduce separately stored progress percentages, rating labels or duplicate project records for the lower panel. Derive them from the project catalogue through `readiness(app)`.
- Preserve the regression check in `scripts/test-blog.mjs` that compares rendered stars, labels and bar widths, including after a catalogue rating changes. Run `npm run test:blog` after changes to catalogue data or either renderer.
