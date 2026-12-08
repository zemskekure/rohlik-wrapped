# 🥖 Rohlík Wrapped

Tvůj rok nákupů na Rohlíku jako Spotify Wrapped: animované IG stories (1080×1920) z tvých skutečných objednávek.
Data stáhne Claude přes **Rohlík MCP**, spočítá statistiky a vyrobí příběh, který jde proklikat v prohlížeči a stáhnout jako PNG.

![Náhled](docs/preview.png)

> Neoficiální fan projekt, není spojený s Rohlik.cz.

**13 slidů:** počet nákupů · kolik jsi utratil(a) · produkt roku · top 5 · malá matika (kolik metrů rohlíků) ·
kategorie · nejsilnější měsíc · den a hodina doručení · série týdnů · **největší pičovina roku** 🤡 ·
**nákupní typ + mix** · shrnutí ke sdílení.

### Nákupní typy
Gym bro 💪 · Avokádový mileniál 🥑 · Rodič v survival módu 👶 · Majordomus mazlíčka 🐾 · Pivní sommelier 🍺 ·
Vinný connoisseur 🍷 · Kofeinový závislák ☕ · Mlsná duše 🍫 · Rohlíkový tradicionalista 🥖 · Zelinářský guru 🥦 ·
Mražený pohodář 🍕 · Domácí šéfkuchař 👨‍🍳 · Zásobovací mistr 📦 · Strážce lednice 🧀

Každý typ má sadu „signálních“ produktů a typický podíl v běžném košíku. Vyhraje ten, ve kterém tvůj košík nejvíc
přestřeluje průměr; top 3 tvoří tvůj mix. Pičovinu roku vybírá Claude z tvého seznamu produktů (s vtipným komentářem).

## Jak na to (Claude Code / Claude Desktop)

1. Připoj Rohlík MCP (viz níže).
2. Naklonuj repo a otevři ho v Claude Code:
   ```bash
   git clone <tohle-repo> rohlik-wrapped && cd rohlik-wrapped && claude
   ```
3. Napiš: **„Udělej mi Rohlík Wrapped“**. Claude použije skill v `.claude/skills/rohlik-wrapped/`, stáhne objednávky,
   vygeneruje story a PNG do `out/`.

### Jen claude.ai (bez terminálu)
Připoj Rohlík MCP jako connector a vlož do chatu:

> Stáhni přes Rohlík MCP všechny moje letošní objednávky včetně položek, převeď je do formátu z
> `data/SCHEMA.md` v repu `<odkaz na repo>` a vlož je do `dist/template.html` místo `/*__ORDERS_JSON__*/null`.
> Výsledek mi ukaž jako HTML artefakt.

## Připojení Rohlík MCP
Návod najdeš na <https://www.rohlik.cz/mcp-docs>. Server přidej v Claude (Settings → Connectors) nebo v Claude Code
přes `claude mcp add`.

## Vyzkoušení bez účtu (mock data)
```bash
npm install          # jen kvůli Playwrightu pro export PNG
npm run mock         # vygeneruje vymyšlený rok nákupů
# jiný typ nakupujícího: node scripts/generate-mock.mjs 2026 42 gym|parent|millennial|pet|beer && npm run prepare-data
open wrapped/index.html
npm run export       # → out/story-01.png … story-13.png
```

## Ovládání
Ťuknutí vpravo/vlevo = další/předchozí · podržení = pauza · ←/→ na klávesnici · **⬇ PNG** stáhne aktuální slide.
`?static` vypne animace, `?slide=5` otevře konkrétní slide.

## Struktura
| | |
|---|---|
| `wrapped/index.html` | story přehrávač (slidy, animace, export) |
| `wrapped/stats.js` | výpočet statistik (prohlížeč i Node) |
| `data/SCHEMA.md` | formát objednávek, do kterého se mapuje výstup MCP |
| `scripts/` | mock data, příprava dat, bundle do 1 souboru, PNG/video export |
| `dist/template.html` | self-contained šablona pro claude.ai |

🔒 Tvoje objednávky zůstávají u tebe: `data/orders.json` a `wrapped/data.js` jsou v `.gitignore`.
