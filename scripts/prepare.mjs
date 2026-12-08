// Loads normalized orders (default data/orders.json), writes wrapped/data.js + data/stats.json.
// Usage: node scripts/prepare.mjs [path/to/orders.json]
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
// stats.js is a plain browser script; run it in a sandbox to get computeWrapped.
const sandbox = { Intl, Date, Math, Map, Set, Object, Array, String, Number };
vm.runInNewContext(readFileSync(new URL('../wrapped/stats.js', import.meta.url), 'utf8'), sandbox);
const { computeWrapped } = sandbox;

const src = process.argv[2] || new URL('../data/orders.json', import.meta.url);
const data = JSON.parse(readFileSync(src, 'utf8'));
if (!Array.isArray(data.orders) || !data.orders.length) throw new Error('No orders found. See data/SCHEMA.md');
const stats = computeWrapped(data);
writeFileSync(new URL('../wrapped/data.js', import.meta.url), `window.WRAPPED_DATA = ${JSON.stringify(data)};\n`);
writeFileSync(new URL('../data/stats.json', import.meta.url), JSON.stringify(stats, null, 2));
const t = stats.totals;
console.log(`✔ ${stats.year}: ${t.orders} nákupů, ${t.spent} Kč, top: ${stats.topProducts[0]?.name}, typ: ${stats.persona.title}`);
console.log('  → wrapped/data.js, data/stats.json. Otevři wrapped/index.html');
