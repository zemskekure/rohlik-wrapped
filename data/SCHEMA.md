# Normalized order format

Everything (stats + story) runs off one JSON file, `data/orders.json`. Whatever the Rohlík MCP returns, map it into this shape:

```jsonc
{
  "source": "rohlik-mcp",            // or "mock"
  "year": 2026,                      // the year to wrap (optional, defaults to the latest year in the data)
  "user": {
    "nameVocative": "Honzo",         // optional, used in "Ahoj Honzo 👋" (Czech 5th case)
    "gender": "m"                    // optional: "m" | "f"; without it verbs read "nakoupil(a)"
  },
  "highlights": {                    // optional: Claude's own picks, override the built-in heuristics
    "weirdest": {                    // "Největší pičovina roku"
      "name": "Nafukovací plameňák XXL", // exact product name from the orders, if possible
      "comment": "Do 2+kk. V listopadu. Odvaha."  // 1 short roast line, Czech
    },
    "persona": {                     // optional: only if the built-in persona clearly misses
      "title": "Sýrový baron", "emoji": "🧀", "text": "1–2 sentences, Czech, friendly roast"
    }
  },
  "orders": [
    {
      "id": "123456789",
      "deliveredAt": "2026-03-14T17:30:00+01:00", // ISO 8601; delivery time (or order time if unknown)
      "total": 812.4,                // CZK paid; optional, otherwise summed from items
      "currency": "CZK",
      "items": [
        {
          "productId": 1234,         // optional but recommended (merges renamed products)
          "name": "Banány",
          "category": "Ovoce a zelenina", // top-level category; drives charts + persona
          "quantity": 6,
          "unitPrice": 7.9           // CZK per piece
        }
      ]
    }
  ]
}
```

Notes
- Include the previous year's orders too if they're cheap to get; they're ignored except for the year-over-year count.
- Weighted goods (kg): use `quantity: 1` and the line price as `unitPrice`.
- Unknown category: `"Ostatní"`.
- Without `highlights`, the persona comes from scoring 14 archetypes in `wrapped/stats.js` (`PERSONAS`) and the pičovina from
  a heuristic (one-off buy + silly keywords + non-grocery category + price outlier).
