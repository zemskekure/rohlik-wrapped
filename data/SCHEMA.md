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
