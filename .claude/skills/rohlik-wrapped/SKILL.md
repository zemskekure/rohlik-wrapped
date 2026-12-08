---
name: rohlik-wrapped
description: Make the user's "Rohlík Wrapped": a Spotify-Wrapped-style animated Instagram story (1080×1920) of their year of grocery shopping on Rohlík.cz, built from their order history via the Rohlík MCP server. Use when the user asks for Rohlík Wrapped, their Rohlík year in review, or nákupní rok/statistiky z Rohlíku.
---

# Rohlík Wrapped

Goal: the user's real orders from Rohlík → `data/orders.json` → animated story in `wrapped/index.html` + PNGs in `out/`.
All UI text is Czech. Talk to the user in the language they use.

## 1. Get the data (Rohlík MCP)

1. Check that the Rohlík MCP server is connected (its tools are usually prefixed with `rohlik`). If not, tell the user to add it
   (see README → "Připojení Rohlík MCP") and offer a demo with `npm run mock` in the meantime.
2. Find the tools for **order history** and **order detail**. List all of the user's orders for the wrapped year
   (default: the current year; page through all results) and, if line items are not included, fetch each order's detail.
   Getting last year's orders too is a nice-to-have (used for the year-over-year comparison).
3. Map the data into the format in `data/SCHEMA.md` and write it to `data/orders.json`.
   - `category`: the top-level category (e.g. "Ovoce a zelenina", "Pekárna", "Mléčné a chlazené"). If the order API
     doesn't return categories, look them up with the product tools for the ~60 most-bought products and use "Ostatní" for the rest.
   - Ask the user (one question) how they want to be greeted (vocative, "Honzo") and for m/f verb endings, or skip it.
4. **Your picks (the fun part):** build the list of distinct products bought (name, category, how many times, unit price)
   and choose:
   - **`highlights.weirdest`**, "Největší pičovina roku": the single most absurd, useless or out-of-place buy of the year
     (an inflatable flamingo, a costume for the dog, a 1 kg chocolate Santa in March, a 400 Kč "artisan" ketchup…).
     Prefer one-off buys that clearly don't belong in a grocery run. Add a short, affectionate roast line in Czech
     (max ~70 characters, informal, no insults about the person's body, health or money worries).
   - **`highlights.persona`**: only if the built-in result (run `node scripts/prepare.mjs` first and check `persona` in
     `data/stats.json`) clearly misses who they are. Otherwise leave it out; the archetype mix stays either way.
   Write both into `data/orders.json` and re-run `prepare`.
5. Never print the full order list into the chat. Keep the user's data local: `data/orders.json` is git-ignored.

## 2. Build the story

With a shell (Claude Code / Desktop with terminal):
```bash
node scripts/prepare.mjs            # → wrapped/data.js + data/stats.json, prints a summary
npm run bundle                      # → dist/rohlik-wrapped.html (one file, easy to share/AirDrop)
npm install && npm run export       # → out/story-01..13.png (1080×1920, IG story size)
npm run export:video                # optional: animated .webm per slide
```
Then open `wrapped/index.html` (or `dist/rohlik-wrapped.html`) in the browser. Tap right/left = next/previous,
hold = pause, the "⬇ PNG" button downloads the current slide.

Without a shell (claude.ai): take `dist/template.html`, replace `/*__ORDERS_JSON__*/null` with the orders JSON
(the same object as `data/orders.json`) and show the result as an HTML artifact. Do not change anything else in the template.

## 3. Finish

Tell the user the highlights from `data/stats.json` (product of the year, number of orders, persona + mix, pičovina),
and where the PNGs are. Don't invent numbers; everything comes from `computeWrapped` in `wrapped/stats.js`.

## Adjusting
- Slides live in `wrapped/index.html` (one `add(...)` block per slide); stats in `wrapped/stats.js`.
- Personas (14 archetypes, each `re` + `base` = typical share of spend), pičovina heuristics (`WEIRD_RE`, `NONFOOD_RE`)
  and fun facts live in `wrapped/stats.js`.
- Test personas with mock profiles: `node scripts/generate-mock.mjs 2026 42 gym|parent|millennial|pet|beer && node scripts/prepare.mjs`.
- After changes: `node scripts/export.mjs` and look at the PNGs.
