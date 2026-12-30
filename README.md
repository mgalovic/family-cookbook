# Family cookbook

A phone-first recipe app for simple family dinners and breakfasts. Preact, TypeScript and Vite; no server.

- `public/data/` holds the recipes. Refresh them with `npm run data -- <folder>`; never edit them by hand.
- `src/logic.ts` has amounts, search, filters, groups and the daily idea. Tests are in `tests/`.
- `src/planning.ts` matches recipes to what is at home, plans breakfasts and dinners by day and adds up the shopping list.
- `src/edits.ts` holds the family's own edits and comments. They stay on the device, lie over the published recipe and are copied out as text by hand. Ids listed in `public/data/applied.json` have been taken into the book, and the app drops its own copy of those only. Never rename the `cookbook:*` storage keys or existing recipe ids.
- `src/art.ts` draws every dish and step from its ingredients. A recipe with an `image` shows the photo instead.
- `src/styles/tokens.css` is the look: colours and type, light and dark. `npm run shots -- <folder>` takes pictures of every screen and checks that text fits.

```
npm install
npm run dev      # work on it
npm test         # logic
npm run build    # type check and build into dist/
PLAYWRIGHT=<path> npm run e2e   # click through the built app
```

Every push to `main` tests, builds and publishes the website (`.github/workflows/website.yml`). `src/sw.js` keeps the app on the device for use without a connection. Favourites, plan and shopping list are stored in the browser only.

Nutrition and health values are estimates. No names, private details, keys or passwords belong in this repository; the app needs none.
