# Rohlík Wrapped

Fan project: a Spotify-Wrapped-style animated IG story from a Rohlík.cz order history (via the Rohlík MCP).
When the user wants their wrapped, follow `.claude/skills/rohlik-wrapped/SKILL.md`.

- Data format: `data/SCHEMA.md`. Real data (`data/orders.json`, `wrapped/data.js`) must never be committed.
- `wrapped/stats.js` is a plain browser script (no ESM), loaded in Node via `vm` in `scripts/prepare.mjs`.
- Demo without a connection: `npm run mock`.
- It's an unofficial project: no Rohlík logos or brand assets.
