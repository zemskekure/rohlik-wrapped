// Generates realistic mock Rohlík order history for one year.
// Usage: node scripts/generate-mock.mjs [year] [seed] [profile]
//   profile: default | gym | parent | millennial | pet | beer
import { writeFileSync } from 'node:fs';

const YEAR = Number(process.argv[2] || 2026);
let seed = Number(process.argv[3] || 42);
const rand = () => { // mulberry32
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const int = (a, b) => a + Math.floor(rand() * (b - a + 1));

// [name, category, price CZK, chance per order, [minQty, maxQty]]
const CATALOG = [
  ['Rohlík tukový 43 g', 'Pekárna', 3.9, 0.85, [4, 12]],
  ['Chléb Šumava 1200 g', 'Pekárna', 54.9, 0.35, [1, 1]],
  ['Croissant máslový', 'Pekárna', 24.9, 0.25, [2, 4]],
  ['Kaiserka', 'Pekárna', 5.9, 0.2, [2, 6]],
  ['Banány', 'Ovoce a zelenina', 7.9, 0.8, [4, 8]],
  ['Avokádo Hass', 'Ovoce a zelenina', 29.9, 0.4, [1, 3]],
  ['Rajčata cherry 250 g', 'Ovoce a zelenina', 39.9, 0.5, [1, 2]],
  ['Okurka hadovka', 'Ovoce a zelenina', 19.9, 0.45, [1, 2]],
  ['Jablka Gala 1 kg', 'Ovoce a zelenina', 44.9, 0.35, [1, 1]],
  ['Brambory 2 kg', 'Ovoce a zelenina', 49.9, 0.2, [1, 1]],
  ['Citrony', 'Ovoce a zelenina', 9.9, 0.3, [2, 4]],
  ['Mléko polotučné 1 l', 'Mléčné a chlazené', 22.9, 0.75, [1, 4]],
  ['Máslo 82 % 250 g', 'Mléčné a chlazené', 59.9, 0.4, [1, 2]],
  ['Řecký jogurt bílý', 'Mléčné a chlazené', 32.9, 0.5, [2, 4]],
  ['Eidam 30 % plátky', 'Mléčné a chlazené', 39.9, 0.4, [1, 2]],
  ['Vejce M 10 ks', 'Mléčné a chlazené', 64.9, 0.45, [1, 1]],
  ['Tvaroh měkký', 'Mléčné a chlazené', 26.9, 0.2, [1, 2]],
  ['Mozzarella', 'Mléčné a chlazené', 29.9, 0.25, [1, 2]],
  ['Šunka nejvyšší jakosti', 'Maso a ryby', 49.9, 0.4, [1, 2]],
  ['Kuřecí prsní řízky 500 g', 'Maso a ryby', 129.9, 0.3, [1, 1]],
  ['Mleté hovězí 500 g', 'Maso a ryby', 149.9, 0.15, [1, 1]],
  ['Losos filet', 'Maso a ryby', 189.9, 0.1, [1, 1]],
  ['Špagety 500 g', 'Trvanlivé', 34.9, 0.25, [1, 2]],
  ['Rýže basmati 1 kg', 'Trvanlivé', 69.9, 0.12, [1, 1]],
  ['Ovesné vločky', 'Trvanlivé', 29.9, 0.2, [1, 1]],
  ['Arašídové máslo', 'Trvanlivé', 89.9, 0.12, [1, 1]],
  ['Káva zrnková 1 kg', 'Trvanlivé', 449.0, 0.1, [1, 1]],
  ['Minerální voda 1,5 l', 'Nápoje', 14.9, 0.4, [2, 6]],
  ['Pomerančový džus 1 l', 'Nápoje', 49.9, 0.25, [1, 2]],
  ['Pivo ležák 0,5 l', 'Nápoje', 24.9, 0.25, [4, 10]],
  ['Kombucha', 'Nápoje', 49.9, 0.15, [1, 3]],
  ['Hořká čokoláda 70 %', 'Sladkosti a snacky', 39.9, 0.35, [1, 3]],
  ['Chipsy solené', 'Sladkosti a snacky', 44.9, 0.25, [1, 2]],
  ['Gumové medvídky', 'Sladkosti a snacky', 34.9, 0.15, [1, 2]],
  ['Zmrzlina vanilková', 'Mražené', 99.9, 0.12, [1, 1]],
  ['Pizza mražená', 'Mražené', 89.9, 0.12, [1, 2]],
  ['Toaletní papír 8 rolí', 'Drogerie', 119.9, 0.12, [1, 1]],
  ['Prací gel', 'Drogerie', 229.9, 0.06, [1, 1]],
  ['Banánové chipsy', 'Sladkosti a snacky', 39.9, 0.08, [1, 1]],
  ['Párky jemné', 'Maso a ryby', 59.9, 0.15, [1, 2]],
  ['Kofola 2 l', 'Nápoje', 39.9, 0.1, [1, 2]],
  ['Tatranka lískooříšková', 'Sladkosti a snacky', 14.9, 0.1, [2, 5]],
  ['Víno Ryzlink rýnský', 'Nápoje', 189.0, 0.05, [1, 2]],
  ['Skyr natur', 'Mléčné a chlazené', 29.9, 0.05, [2, 6]],
  ['Hummus klasik', 'Mléčné a chlazené', 49.9, 0.04, [1, 2]],
  ['Ovesný nápoj Barista', 'Nápoje', 59.9, 0.03, [1, 3]],
  // only bought by some profiles
  ['Protein whey čokoláda 1 kg', 'Trvanlivé', 699.0, 0, [1, 1]],
  ['Tvaroh cottage', 'Mléčné a chlazené', 34.9, 0, [2, 4]],
  ['Pleny vel. 4', 'Drogerie', 399.0, 0, [1, 2]],
  ['Dětská výživa kapsička', 'Dětské', 24.9, 0, [3, 8]],
  ['Vlhčené ubrousky', 'Drogerie', 59.9, 0, [1, 2]],
  ['Granule pro psy 3 kg', 'Mazlíčci', 349.0, 0, [1, 1]],
  ['Kapsička pro kočky', 'Mazlíčci', 19.9, 0, [4, 12]],
  ['Matcha latte', 'Nápoje', 59.9, 0, [1, 2]],
  ['Tofu natural', 'Mléčné a chlazené', 39.9, 0, [1, 2]],
  ['Kváskový chléb', 'Pekárna', 89.9, 0, [1, 1]],
  ['Pivo IPA 0,5 l', 'Nápoje', 49.9, 0, [4, 8]],
];

const PROFILES = {
  default: [],
  gym: [[/protein|skyr|tvaroh|kuřecí|vejce|rýž|vločky/i, 3], [/pivo|chips|čokol|medvíd|tatrank|zmrzl|pizza/i, 0.3]],
  parent: [[/plen|dětsk|vlhčen|banán|jogurt|tvaroh/i, 3], [/pivo|víno/i, 0.3]],
  millennial: [[/avok|kombuch|hummus|matcha|ovesný|tofu|kváskov|losos/i, 3], [/párk|šunk|rohlík|kofol/i, 0.3]],
  pet: [[/granul|kočk/i, 4]],
  beer: [[/pivo|chips|párk/i, 3]],
};
const profile = PROFILES[process.argv[4] || 'default'] || [];
const chanceOf = (name, chance) => {
  let c = chance;
  for (const [re, m] of profile) if (re.test(name)) c = (c || 0.12) * m;
  return Math.min(c, 0.95);
};

// Silly one-off buys: a few end up in random orders (for the "pičovina roku" slide)
const WEIRD = [
  ['Nafukovací plameňák XXL', 'Párty a sezóna', 349.0],
  ['Sušení cvrčci s chilli', 'Trvanlivé', 129.9],
  ['Svíčka s vůní čerstvého rohlíku', 'Domácnost', 199.0],
  ['Kostým dinosaura pro psa', 'Mazlíčci', 459.0],
  ['Čokoládový Mikuláš XXL 1 kg', 'Sladkosti a snacky', 399.0],
  ['Ponožky s motivem avokáda', 'Textil', 149.0],
];

const SEASON = [1.2, 1.0, 1.0, 0.9, 0.8, 0.7, 0.6, 0.7, 1.0, 1.1, 1.3, 1.6]; // order likelihood per month
const DAY_WEIGHT = [1.4, 0.8, 0.9, 1.3, 1.0, 0.7, 1.6]; // Sun..Sat
const SLOTS = [7, 8, 8, 9, 17, 18, 18, 19, 19, 20, 21];

const orders = [];
let id = 100000000 + int(0, 899999);
for (let d = new Date(Date.UTC(YEAR, 0, 1)); d.getUTCFullYear() === YEAR; d.setUTCDate(d.getUTCDate() + 1)) {
  const p = 0.19 * SEASON[d.getUTCMonth()] * DAY_WEIGHT[d.getUTCDay()];
  if (rand() > p) continue;
  const items = [];
  for (const [name, category, price, base, [a, b]] of CATALOG) {
    const chance = chanceOf(name, base);
    const boost = d.getUTCMonth() === 11 && category === 'Sladkosti a snacky' ? 2 : 1;
    if (rand() < chance * boost) {
      items.push({ productId: CATALOG.findIndex(c => c[0] === name) + 1000, name, category, quantity: int(a, b), unitPrice: price });
    }
  }
  if (!items.length) continue;
  if (rand() < 0.04) { const [name, category, price] = pick(WEIRD); items.push({ productId: 9000 + WEIRD.findIndex(w => w[0] === name), name, category, quantity: 1, unitPrice: price }); }
  const hour = pick(SLOTS);
  const deliveredAt = new Date(Date.UTC(YEAR, d.getUTCMonth(), d.getUTCDate(), hour - 1, pick([0, 30])));
  const total = Math.round(items.reduce((s, i) => s + i.quantity * i.unitPrice, 0) * 100) / 100;
  orders.push({ id: String(id += int(1000, 90000)), deliveredAt: deliveredAt.toISOString(), total, currency: 'CZK', items });
}

// make sure there's always at least one silly buy
for (const [name, category, price] of [pick(WEIRD), pick(WEIRD)]) {
  const o = pick(orders);
  if (!o.items.some(i => i.name === name)) { o.items.push({ productId: 9000 + WEIRD.findIndex(w => w[0] === name), name, category, quantity: 1, unitPrice: price }); o.total = Math.round((o.total + price) * 100) / 100; }
}

const out = { source: 'mock', generatedAt: new Date().toISOString(), user: { nameVocative: 'Rohlíkáři' }, year: YEAR, orders };
writeFileSync(new URL('../data/orders.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(`Mock: ${orders.length} orders in ${YEAR} → data/orders.json`);
