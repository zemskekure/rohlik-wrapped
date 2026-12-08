/* Rohlík Wrapped: turns normalized orders (see data/SCHEMA.md) into story stats.
   Runs in the browser (window.computeWrapped) and in Node (require / module.exports). */
(function (root) {
  const TZ = 'Europe/Prague';
  const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
  const MONTHS_IN = ['v lednu', 'v únoru', 'v březnu', 'v dubnu', 'v květnu', 'v červnu', 'v červenci', 'v srpnu', 'v září', 'v říjnu', 'v listopadu', 'v prosinci'];
  const DAYS = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];
  const DAYS_ACC = ['v neděli', 'v pondělí', 'v úterý', 've středu', 've čtvrtek', 'v pátek', 'v sobotu'];

  const CATEGORY_EMOJI = [
    [/ovoce|zelenin/i, '🥦'], [/pečivo|pekárn/i, '🥐'], [/mléč|chlazen|sýr/i, '🧀'], [/maso|ryb|uzenin/i, '🥩'],
    [/nápoj/i, '🥤'], [/sladk|snack|cukrov/i, '🍫'], [/mražen/i, '🧊'], [/drogerie|domácnost/i, '🧻'],
    [/dět|bab/i, '🍼'], [/zvířat|mazlíč/i, '🐾'], [/trvanliv/i, '🥫'], [/alkohol|víno|pivo/i, '🍷'],
  ];
  const PRODUCT_EMOJI = [
    [/rohlík/i, '🥖'], [/banán/i, '🍌'], [/avok/i, '🥑'], [/rajč/i, '🍅'], [/okurk/i, '🥒'], [/jabl/i, '🍎'],
    [/brambor/i, '🥔'], [/citron/i, '🍋'], [/mléko/i, '🥛'], [/másl/i, '🧈'], [/jogurt/i, '🥣'], [/sýr|eidam|mozzarel|gouda/i, '🧀'],
    [/vejce/i, '🥚'], [/šunk/i, '🍖'], [/kuř/i, '🍗'], [/hověz|vepř/i, '🥩'], [/losos|ryb/i, '🐟'], [/špaget|těstovin/i, '🍝'],
    [/rýž/i, '🍚'], [/vloč|müsli/i, '🥣'], [/káv/i, '☕'], [/voda/i, '💧'], [/džus/i, '🧃'], [/pivo/i, '🍺'], [/víno/i, '🍷'],
    [/čokol/i, '🍫'], [/chips/i, '🥔'], [/medvíd|bonbon/i, '🍬'], [/zmrzl/i, '🍦'], [/pizz/i, '🍕'], [/papír/i, '🧻'],
    [/chléb|chleb/i, '🍞'], [/croissant/i, '🥐'], [/kaiserk|housk/i, '🥯'], [/kombuch|limon/i, '🫧'],
  ];
  const emojiFor = (list, s, fallback) => (list.find(([re]) => re.test(s)) || [null, fallback])[1];

  const PERSONAS = [
    { id: 'zelinar', match: /ovoce|zelenin/i, title: 'Zelinářský guru', emoji: '🥦', text: 'Tvůj košík by pochválila i babička na trhu. Vitamíny máš na rok dopředu.' },
    { id: 'pekar', match: /pečivo|pekárn/i, title: 'Pekařský fanoušek', emoji: '🥐', text: 'Křupavá kůrčička je tvůj love language. Bez pečiva to prostě nejde.' },
    { id: 'mlsoun', match: /sladk|snack/i, title: 'Mlsná duše', emoji: '🍫', text: 'Život je krátký, tak proč si ho neosladit? Respekt.' },
    { id: 'lednice', match: /mléč|chlazen/i, title: 'Strážce lednice', emoji: '🧀', text: 'Tvoje lednice je vždycky plná. Sýr, jogurt, mléko: jistota.' },
    { id: 'masozrout', match: /maso|ryb/i, title: 'Grilmistr', emoji: '🍗', text: 'Bílkoviny pod kontrolou. Gril se u tebe nezastaví.' },
    { id: 'zasobovac', match: /trvanliv|drogerie/i, title: 'Zásobovací mistr', emoji: '📦', text: 'Kdyby přišla apokalypsa, jsi připraven(a). Spíž plná.' },
    { id: 'piti', match: /nápoj/i, title: 'Hydratační šampion', emoji: '🥤', text: 'Pitný režim zvládáš na jedničku. Nebo aspoň ten pivní.' },
  ];

  function parts(iso) {
    const d = new Date(iso);
    const f = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', weekday: 'short', hour12: false });
    const o = Object.fromEntries(f.formatToParts(d).map(p => [p.type, p.value]));
    const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday);
    return { year: +o.year, month: +o.month - 1, day: +o.day, hour: +o.hour % 24, weekday: wd, date: d };
  }
  const round = (n, d = 0) => Math.round(n * 10 ** d) / 10 ** d;
  const isoWeek = (date) => { // ISO week number for streaks
    const t = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
    const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return Math.ceil(((t - y0) / 86400000 + 1) / 7);
  };

  function computeWrapped(input, opts = {}) {
    const allOrders = (input.orders || []).filter(o => o && o.deliveredAt);
    const year = opts.year || input.year || Math.max(...allOrders.map(o => parts(o.deliveredAt).year));
    const orders = allOrders.map(o => ({ ...o, p: parts(o.deliveredAt) })).filter(o => o.p.year === year)
      .sort((a, b) => a.p.date - b.p.date);
    const prevYearOrders = allOrders.filter(o => parts(o.deliveredAt).year === year - 1);

    const products = new Map(); const categories = new Map();
    const byMonth = Array(12).fill(0), spendByMonth = Array(12).fill(0), byDay = Array(7).fill(0), byHour = Array(24).fill(0);
    let totalSpent = 0, totalItems = 0, biggest = null;

    for (const o of orders) {
      const itemsTotal = (o.items || []).reduce((s, i) => s + (i.quantity || 1) * (i.unitPrice || 0), 0);
      const total = typeof o.total === 'number' ? o.total : itemsTotal;
      totalSpent += total; byMonth[o.p.month]++; spendByMonth[o.p.month] += total; byDay[o.p.weekday]++; byHour[o.p.hour]++;
      if (!biggest || total > biggest.total) biggest = { total, date: o.deliveredAt, items: (o.items || []).reduce((s, i) => s + (i.quantity || 1), 0) };
      for (const it of o.items || []) {
        const q = it.quantity || 1; totalItems += q;
        const key = it.productId != null ? String(it.productId) : it.name;
        const pr = products.get(key) || { name: it.name, category: it.category || 'Ostatní', quantity: 0, spent: 0, orders: 0, first: o.deliveredAt };
        pr.quantity += q; pr.spent += q * (it.unitPrice || 0); pr.orders++; products.set(key, pr);
        const cat = it.category || 'Ostatní';
        const c = categories.get(cat) || { name: cat, quantity: 0, spent: 0 };
        c.quantity += q; c.spent += q * (it.unitPrice || 0); categories.set(cat, c);
      }
    }

    const topProducts = [...products.values()].sort((a, b) => b.quantity - a.quantity || b.orders - a.orders).slice(0, 5)
      .map(p => ({ ...p, spent: round(p.spent), emoji: emojiFor(PRODUCT_EMOJI, p.name, emojiFor(CATEGORY_EMOJI, p.category, '🛒')) }));
    const catSpend = [...categories.values()].reduce((s, c) => s + c.spent, 0) || 1;
    const topCategories = [...categories.values()].sort((a, b) => b.spent - a.spent).slice(0, 5)
      .map(c => ({ name: c.name, spent: round(c.spent), share: round((c.spent / catSpend) * 100), emoji: emojiFor(CATEGORY_EMOJI, c.name, '🛒') }));

    const topMonth = byMonth.indexOf(Math.max(...byMonth));
    const topDay = byDay.indexOf(Math.max(...byDay));
    const topHour = byHour.indexOf(Math.max(...byHour));
    const timeType = topHour < 11 ? { title: 'Ranní ptáče', emoji: '🌅', text: 'Nákup u dveří, ještě než se uvaří káva.' }
      : topHour < 16 ? { title: 'Polední plánovač', emoji: '☀️', text: 'Nákup přes oběd, večer volno.' }
      : topHour < 20 ? { title: 'Večerní klasik', emoji: '🌆', text: 'Z práce domů a nákup už čeká.' }
      : { title: 'Noční sova', emoji: '🦉', text: 'Když ostatní spí, tobě přijíždí večeře.' };

    // Longest streak of consecutive ISO weeks with at least one order
    const weeks = [...new Set(orders.map(o => isoWeek(o.p.date)))].sort((a, b) => a - b);
    let streak = 0, cur = 0, prev = null;
    for (const w of weeks) { cur = prev !== null && w === prev + 1 ? cur + 1 : 1; streak = Math.max(streak, cur); prev = w; }

    // Persona = top category by spend that has a persona
    const persona = (() => {
      for (const c of topCategories) { const p = PERSONAS.find(x => x.match.test(c.name)); if (p) return { ...p, match: undefined, share: c.share, category: c.name }; }
      return { id: 'all', title: 'Všestranný gurmán', emoji: '🛒', text: 'Od rohlíků po drogerii, bereš všechno. Vyvážený košík jak z učebnice.' };
    })();

    // Fun facts from quantities
    const qtyOf = (re) => [...products.values()].filter(p => re.test(p.name)).reduce((s, p) => s + p.quantity, 0);
    const funFacts = [];
    const rohliky = qtyOf(/rohlík/i), banany = qtyOf(/^banán/i), mleko = qtyOf(/mléko/i), vejce = qtyOf(/vejce/i);
    if (rohliky) funFacts.push({ emoji: '🥖', value: rohliky, unit: 'rohlíků', text: `Za sebou by měřily ${round(rohliky * 0.21)} metrů. To je ${round((rohliky * 0.21) / 3.5)} tramvají.` });
    if (banany) funFacts.push({ emoji: '🍌', value: banany, unit: 'banánů', text: `To je asi ${round(banany * 0.12)} kg draslíku na nohou. Opice by záviděly.` });
    if (mleko) funFacts.push({ emoji: '🥛', value: mleko, unit: 'litrů mléka', text: `Naplnil(a) bys ${round(mleko / 150, 1)} vany. Kleopatra by koukala.` });
    if (vejce) funFacts.push({ emoji: '🥚', value: vejce * 10, unit: 'vajec', text: `To je ${round(vejce * 10 / 2)} omelet. Snídaně šampionů.` });

    const totalHoursSaved = round(orders.length * 0.75); // ~45 min per trip to the shop
    return {
      year, name: (input.user && (input.user.nameVocative || input.user.firstName)) || null, source: input.source || 'unknown',
      totals: {
        orders: orders.length, spent: round(totalSpent), avgOrder: round(totalSpent / (orders.length || 1)), items: totalItems,
        distinctProducts: products.size, hoursSaved: totalHoursSaved,
        prevYearOrders: prevYearOrders.length || null,
      },
      biggestOrder: biggest && { ...biggest, total: round(biggest.total) },
      firstOrder: orders[0] ? orders[0].deliveredAt : null,
      topProducts, topCategories,
      months: { counts: byMonth, spend: spendByMonth.map(v => round(v)), top: topMonth, topName: MONTHS[topMonth], topIn: MONTHS_IN[topMonth] },
      days: { counts: byDay, top: topDay, topName: DAYS[topDay], topOn: DAYS_ACC[topDay] },
      hours: { counts: byHour, top: topHour },
      timeType, streakWeeks: streak, persona, funFacts,
    };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { computeWrapped };
  else root.computeWrapped = computeWrapped;
})(typeof window !== 'undefined' ? window : globalThis);
