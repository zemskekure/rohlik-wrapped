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
    [/ponož/i, '🧦'], [/kostým/i, '🦖'], [/nafukovac/i, '🦩'],
    [/rohlík/i, '🥖'], [/banán/i, '🍌'], [/avok/i, '🥑'], [/rajč/i, '🍅'], [/okurk/i, '🥒'], [/jabl/i, '🍎'],
    [/brambor/i, '🥔'], [/citron/i, '🍋'], [/mléko/i, '🥛'], [/másl/i, '🧈'], [/jogurt/i, '🥣'], [/sýr|eidam|mozzarel|gouda/i, '🧀'],
    [/vejce/i, '🥚'], [/šunk/i, '🍖'], [/kuř/i, '🍗'], [/hověz|vepř/i, '🥩'], [/losos|ryb/i, '🐟'], [/špaget|těstovin/i, '🍝'],
    [/rýž/i, '🍚'], [/vloč|müsli/i, '🥣'], [/káv/i, '☕'], [/voda/i, '💧'], [/džus/i, '🧃'], [/pivo/i, '🍺'], [/víno/i, '🍷'],
    [/čokol/i, '🍫'], [/chips/i, '🥔'], [/medvíd|bonbon/i, '🍬'], [/zmrzl/i, '🍦'], [/pizz/i, '🍕'], [/papír/i, '🧻'],
    [/chléb|chleb/i, '🍞'], [/plameň/i, '🦩'], [/dinosaur|dino/i, '🦖'], [/svíčk/i, '🕯️'], [/cvrč|hmyz/i, '🦗'],
    [/mikuláš|čert/i, '🎅'], [/jednoro/i, '🦄'], [/balónk|párty/i, '🎈'], [/protein|izolát/i, '💪'], [/skyr|tvaroh/i, '🥣'],
    [/plen/i, '🧷'], [/kapsičk|dětsk/i, '👶'], [/granul|pro psy/i, '🐕'], [/kočk/i, '🐈'], [/hummus/i, '🫘'], [/matcha/i, '🍵'],
    [/tofu/i, '🧊'], [/víno|ryzlink/i, '🍷'], [/kofol/i, '🥤'], [/párk/i, '🌭'], [/tatrank|oplat/i, '🍫'], [/croissant/i, '🥐'], [/kaiserk|housk/i, '🥯'], [/kombuch|limon/i, '🫧'],
  ];
  const emojiFor = (list, s, fallback) => (list.find(([re]) => re.test(s)) || [null, fallback])[1];

  // Personas: each one scores the share of spend on its signal products, divided by how much a typical basket
  // spends on them (base). The biggest over-index wins; the top 3 make the "mix".
  const PERSONAS = [
    { id: 'gym', title: 'Gym bro', emoji: '💪', base: .05, re: /protein|skyr|kuřecí prs|tvaroh|cottage|vejce|rýž|ovesné vločky|tuňák|izolát/i, text: 'Bílkoviny počítáš líp než kalorie. Kuře, rýže, skyr, opakovat.' },
    { id: 'millennial', title: 'Avokádový mileniál', emoji: '🥑', base: .03, re: /avok|kombuch|hummus|matcha|ovesný nápoj|mandlový|tofu|tempeh|quinoa|chia|kimchi|sourdough|kváskov/i, text: 'Tvůj košík vypadá jako brunch v Karlíně. Oat flat white, prosím.' },
    { id: 'parent', title: 'Rodič v survival módu', emoji: '👶', base: .02, re: /plen|dětsk|kapsičk(?!a pro|y pro)|příkrm|kojenec|vlhčen|sunar|hami|nutrilon/i, text: 'Pleny, kapsičky, opakovat. Rohlík ti ušetřil hodiny se štěkajícím kočárkem ve frontě.' },
    { id: 'pet', title: 'Majordomus mazlíčka', emoji: '🐾', base: .015, re: /granul|pro psy|pro kočky|kočičí|psí|stelivo|pamlsk|mazlíč/i, text: 'Polovina nákupu není pro tebe. A je ti to úplně jedno.' },
    { id: 'beer', title: 'Pivní sommelier', emoji: '🍺', base: .03, re: /pivo|ležák|ipa|výčepní|pilsner|radler/i, text: 'Kurýr nosí basy a ty víš přesně, které je nejlíp vychlazené.' },
    { id: 'wine', title: 'Vinný connoisseur', emoji: '🍷', base: .02, re: /víno|prosecco|sekt|ryzlink|merlot|frankovk|cabernet|rosé/i, text: 'K večeři vždycky sklenička. Pro zdraví, samozřejmě.' },
    { id: 'coffee', title: 'Kofeinový závislák', emoji: '☕', base: .02, re: /káv|espresso|kapsle|cold brew|energetick|red bull|monster/i, text: 'Bez kafe nefunguješ a Rohlík to ví.' },
    { id: 'sweet', title: 'Mlsná duše', emoji: '🍫', base: .06, re: /čokol|bonbon|medvíd|sušenk|oplatk|tatrank|zmrzl|dort|koláč|donut|chips|brambůrk/i, text: 'Život je krátký, tak proč si ho neosladit? Respekt.' },
    { id: 'trad', title: 'Rohlíkový tradicionalista', emoji: '🥖', base: .10, re: /rohlík|šunk|eidam|párk|máslo|chléb|kofola|hořčic|tlačenk|paštik|vlašák|pomazánk/i, text: 'Rohlík, šunka, eidam. Proč měnit něco, co funguje od roku 1989?' },
    { id: 'veggie', title: 'Zelinářský guru', emoji: '🥦', base: .16, re: /ovoce|zelenin/i, text: 'Tvůj košík by pochválila i babička na trhu. Vitamíny máš na rok dopředu.' },
    { id: 'frozen', title: 'Mražený pohodář', emoji: '🍕', base: .03, re: /mražen|pizza|hotov[éá] jídl|instantní|polévka v sáčku|nudle/i, text: 'Vaření? Na to je mikrovlnka. Ty máš důležitější věci.' },
    { id: 'chef', title: 'Domácí šéfkuchař', emoji: '👨‍🍳', base: .08, re: /mouk|koření|olivový|droždí|smetana na vaření|mleté|hovězí|vepřov|česnek|cibul|bylink|parmaz/i, text: 'Kupuješ suroviny, ne jídla. Gordon by byl hrdý (a možná trochu naštvaný).' },
    { id: 'stock', title: 'Zásobovací mistr', emoji: '📦', base: .08, re: /drogerie|domácnost|toaletní|prací|myčk|trvanliv|konzerv/i, text: 'Kdyby přišla apokalypsa, jsi připraven(a). Spíž plná.' },
    { id: 'fridge', title: 'Strážce lednice', emoji: '🧀', base: .22, re: /mléčné|chlazen|sýr|jogurt|mléko/i, text: 'Tvoje lednice je vždycky plná. Sýr, jogurt, mléko: jistota.' },
  ];
  const FALLBACK_PERSONA = { id: 'all', title: 'Všestranný gurmán', emoji: '🛒', text: 'Od rohlíků po drogerii, bereš všechno. Vyvážený košík jak z učebnice.' };

  // "Největší pičovina": one-off buys that don't belong in a grocery basket.
  const WEIRD_RE = /nafukovac|kostým|jednoro|plyš|hračk|dekorac|svíčk|ve tvaru|limitovan|třpyt|glitter|slime|fidget|párty|balónk|konfet|cvrč|hmyz|svítící|figurk|maska|halloween|xxl|mega|gigant|vtipn|pro psa|ozdob|polštář|kšilt|ponožk/i;
  const NONFOOD_RE = /hračk|domácnost|zahrad|párty|sezón|dárk|elektro|hobby|kancel|mazlíč|textil/i;
  const STAPLE_RE = /rohlík|chléb|mléko|banán|vejce|máslo|voda|toaletní/i;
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

    // Persona: over-index of spend per archetype vs. a typical basket
    const lines = [...products.values()];
    const scored = PERSONAS.map(p => {
      const spent = lines.filter(l => p.re.test(l.name + ' ' + l.category)).reduce((a, l) => a + l.spent, 0);
      const share = spent / (catSpend || 1);
      return { ...p, re: undefined, base: undefined, share: round(share * 100, 1), score: share / p.base };
    }).filter(p => p.share >= 1.5).sort((a, b) => b.score - a.score);
    const mixTop = scored.slice(0, 3); const mixSum = mixTop.reduce((a, p) => a + p.score, 0) || 1;
    let persona = scored[0] && scored[0].score >= 1 ? { ...scored[0] } : { ...FALLBACK_PERSONA };
    const ai = input.highlights && input.highlights.persona;
    if (ai && ai.title) persona = { ...persona, ...ai, id: 'ai' };
    persona.mix = mixTop.map(p => ({ id: p.id, title: p.title, emoji: p.emoji, pct: Math.round((p.score / mixSum) * 100) }));
    if (persona.mix.length) persona.mix[0].pct += 100 - persona.mix.reduce((a, m) => a + m.pct, 0);

    // Největší pičovina roku
    const catPrices = {};
    for (const l of lines) (catPrices[l.category] = catPrices[l.category] || []).push(l.spent / l.quantity);
    const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] || 0; };
    const weirdScored = lines.filter(l => l.orders <= 2 && !STAPLE_RE.test(l.name)).map(l => {
      const unit = l.spent / l.quantity, med = median(catPrices[l.category]);
      let score = 0, reason = 'rare';
      if (NONFOOD_RE.test(l.category)) { score += 2; reason = 'nonfood'; }
      if (unit > 3 * med && unit > 150) { score += 2; reason = 'price'; }
      if (unit > 500) score += 1;
      if (WEIRD_RE.test(l.name)) { score += 5; reason = 'weird'; }
      if (l.orders === 1) score += 1;
      return { l, unit, score, reason };
    }).sort((a, b) => b.score - a.score || b.unit - a.unit);
    const COMMENTS = {
      weird: 'Mezi rohlíky a mlékem. Upřímně: proč? 🤡',
      nonfood: 'Přišlo to s nákupem potravin. Logicky.',
      price: 'Jednou. Za tuhle cenu. Doufáme, že to stálo za to.',
      rare: 'Koupeno jednou a už nikdy. To o něčem vypovídá.',
    };
    let weirdest = null;
    const w = weirdScored[0];
    if (w && w.score >= 2) weirdest = { name: w.l.name, emoji: emojiFor(PRODUCT_EMOJI, w.l.name, '🤡'), price: round(w.unit), date: w.l.first, comment: COMMENTS[w.reason], reason: w.reason };
    const aiW = input.highlights && input.highlights.weirdest;
    if (aiW && aiW.name) {
      const m = lines.find(l => l.name.toLowerCase() === String(aiW.name).toLowerCase());
      weirdest = { ...(weirdest || {}), ...(m ? { name: m.name, price: round(m.spent / m.quantity), date: m.first, emoji: emojiFor(PRODUCT_EMOJI, m.name, '🤡') } : { name: aiW.name, price: null, date: null, emoji: '🤡' }), ...aiW, reason: 'ai' };
    }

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
      timeType, streakWeeks: streak, persona, weirdest, funFacts,
    };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { computeWrapped };
  else root.computeWrapped = computeWrapped;
})(typeof window !== 'undefined' ? window : globalThis);
