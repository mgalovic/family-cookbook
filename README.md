# Family cookbook

A phone-first recipe app for simple family dinners. Preact, TypeScript and Vite; no server.

- `public/data/` holds the recipes. Refresh them with `npm run data -- <folder>`; never edit them by hand.
- `src/logic.ts` has amounts, search, filters, groups and the daily idea. Tests are in `tests/`.
- `src/art.ts` draws every dish and step from its ingredients. A recipe with an `image` shows the photo instead.
- `src/styles/tokens.css` is the Poster look: colours, type and corners. `looks.css` holds three alternatives until one is chosen; `npm run looks` takes their pictures and checks that text fits.

```
npm install
npm run dev      # work on it
npm test         # logic
npm run build    # type check and build into dist/
PLAYWRIGHT=<path> npm run e2e   # click through the built app
```

Nutrition and health values are estimates. No names or private details belong in this repository.
