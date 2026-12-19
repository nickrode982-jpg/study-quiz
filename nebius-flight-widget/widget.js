// Nebius (NBIS) price with the day's move, the flight on Dec 24 and the day to be ready (Dec 23).
const API = "https://query1.finance.yahoo.com/v8/finance/chart/NBIS?range=1d&interval=5m";
const QUOTE = "https://finance.yahoo.com/quote/NBIS/";
const UP = "#7DF5B8", DOWN = "#FFB3AB", AMBER = "#FFC94D", BROWN = "#2B1D00", BROWN2 = "#5C4300";

// from start.js, as they are
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;                                           // month: 1 to 12. dayAt(2026, 11, 31) is Dec 1
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };   // each format is made 1 time: to make one is slow
const dayOf = (when, zone) => {   // NaN when there is no date: null, "", a text that is no date. Guard it, and show a dash
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;   // a day already
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};   // 1e9 to 4e9 are the seconds of 2001 to 2096. As ms they would be 5 weeks of 1970
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };   // weekday: 0 is Sunday
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));   // the weekday and the date from 1 number: "Sat, Nov 14"
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);                                       // "1 day", "2 days", "0 days"
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);                                      // a forecast: daysFrom(dayOf(now, zone), 5)
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

const FLIGHT = dayAt(2026, 12, 24), READY = dayAt(2026, 12, 23), PLAN = daysFrom(dayAt(2026, 12, 19), 6);
const S = system({ ground: { light: "#151922", dark: "#0F1218" }, well: { light: "#252B38", dark: "#1C212B" }, ink: "#FFFFFF", gray: "#FFFFFFC2", muted: "#FFFFFF9E", accent: AMBER });
const { t, second, round, root } = S, WIDE = { maxWidth: "infinity" }, LEFT = { ...WIDE, frameAlign: "leading" }, digits = { monospacedDigit: true };

const NUMS = new Map();
const money = (ctx, v, cur = "USD", n = 2) => {
  if (typeof v !== "number" || !isFinite(v)) return "—";
  const k = ctx.locale + cur + n;
  if (!NUMS.has(k)) NUMS.set(k, new Intl.NumberFormat(ctx.locale, { style: "currency", currency: cur, minimumFractionDigits: n, maximumFractionDigits: n }));
  return NUMS.get(k).format(v);
};
const change = q => (q && q.prev > 0 ? (q.price / q.prev - 1) * 100 : null);
const tone = v => (v >= 0 ? UP : DOWN);
const move = (v, font = 15) => t(v == null ? "+0.00%" : (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(2) + "%", font, "semibold", { color: tone(v ?? 0), ...digits, fixedSize: true, hidden: v == null });

const trip = ctx => {
  const today = dayOf(ctx.now, ctx.timeZone), f = FLIGHT - today, r = READY - today, md = d => sayDay(d, ctx.locale, { month: "short", day: "numeric" });
  return { today, f, r, md, when: f > 1 ? "In " + count(f, "day") : f === 1 ? "Tomorrow" : f === 0 ? "Today" : "Over" };
};

const priceSlot = (ctx, q, size) => q
  ? t(money(ctx, q.price, q.cur), size, "bold", { contentTransition: "numericText", accentable: true, minScale: 0.8, height: Math.ceil(size * 1.2) })
  : t(ctx.loadError ? "No price now" : "Getting price", 17, "semibold", { color: S.gray, height: Math.ceil(size * 1.2) });

const again = () => Button({ action: "refresh", margin: { top: -4, trailing: -4 } }, Icon("arrow-clockwise", { label: "Refresh", font: 17, color: S.gray, width: 32, height: 32 }));
const head = (ctx, q, size, mid, lead = {}, btn = true) => HStack({ align: "top", spacing: 8, ...WIDE },
  Link(QUOTE, VStack({ align: "leading", spacing: 0, ...lead },
    HStack({ spacing: 8 }, t("Nebius", 15, "regular", { color: S.gray }), move(change(q))),
    priceSlot(ctx, q, size))),
  mid ?? Spacer({ minLength: 0 }),
  btn ? again() : null);

const spark = (q, h) => {
  const p = q?.points ?? [];
  if (p.length < 2) return Rectangle({ fill: "clear", height: h, ...WIDE });
  const lo = Math.min(...p, q.prev > 0 ? q.prev : Infinity), hi = Math.max(...p, q.prev > 0 ? q.prev : -Infinity);
  return Chart({ type: "line", data: p, color: tone(change(q) ?? 0), lineWidth: 2.5, domain: [lo, Math.max(hi, lo + 0.01)], ...(q.prev > 0 ? { goal: q.prev } : {}),
    mark: { at: -1, dot: 6 }, xAxis: false, yAxis: false, height: h, ...WIDE });
};

const fact = (label, value, align = "leading") => VStack({ align, spacing: 4, ...WIDE, frameAlign: align }, t(value, 13, "semibold", digits), second(label, 13));
const facts = (ctx, q) => HStack({ spacing: 8, ...WIDE },
  fact("Prev close", money(ctx, q?.prev, q?.cur)), fact("Day high", money(ctx, q?.high, q?.cur), "center"), fact("Day low", money(ctx, q?.low, q?.cur), "trailing"));

const yearBar = (ctx, q, w) => {
  const ok = q && q.yHigh > q.yLow, s = ok ? Math.min(Math.max((q.price - q.yLow) / (q.yHigh - q.yLow), 0), 1) : 0;
  return VStack({ align: "leading", spacing: 6, width: w },
    second("52-week range", 13),
    ZStack({ align: "leading", width: w, height: 10, label: ok ? "Price at " + Math.round(s * 100) + "% of its 52-week range" : "52-week range not loaded" },
      Capsule({ fill: { color: "#FFFFFF", opacity: 0.15 }, width: w, height: 10 }),
      Capsule({ fill: "#FFFFFF", width: Math.max(10, Math.round(s * w)), height: 10, hidden: !ok })),
    HStack({ width: w }, t(money(ctx, q?.yLow, q?.cur), 13, "semibold", digits), Spacer({ minLength: 8 }), t(money(ctx, q?.yHigh, q?.cur), 13, "semibold", digits)));
};

// the departure sign: the flight's countdown, and the day to be ready
const sign = (ctx, tr, size, o = {}, ...more) => VStack({ align: "leading", spacing: 12, padding: 12, background: AMBER, cornerRadius: "concentric", margin: { leading: -4, trailing: -4, bottom: -4 }, ...LEFT, ...o },
  HStack({ align: "bottom", spacing: 8, ...WIDE },
    Icon("airplane-tilt", { font: 17, style: "fill", color: BROWN, label: "Flight" }),
    VStack({ align: "leading", spacing: 2 },
      HStack({ spacing: 4 }, t("Flight", 15, "regular", { color: BROWN2 }), t(tr.md(FLIGHT), 15, "regular", { color: BROWN2 })),
      t(tr.when, size, size > 20 ? "bold" : "semibold", { color: BROWN, minScale: 0.8 })),
    Spacer({ minLength: 8 }),
    VStack({ align: "trailing", spacing: 2, hidden: tr.r < 0 },
      t("Be ready", 15, "regular", { color: BROWN2 }),
      t(tr.r === 0 ? "Today" : tr.r === 1 ? "Tomorrow" : size > 20 ? tr.md(READY) : sayDay(READY, ctx.locale), 17, "semibold", { color: BROWN }))),
  ...more);

// the days up to the flight, as cells on the sign: past days fade, today has a ring
const cells = (ctx, tr, w) => {
  const cw = Math.floor((w - 5 * 8) / 6);
  return HStack({ spacing: 8 }, PLAN.map(day => {
    const fl = day === FLIGHT, rd = day === READY;
    return VStack({ spacing: 2, width: cw, height: 52, cornerRadius: 10, opacity: day < tr.today ? 0.45 : 1,
      ...(fl ? { background: BROWN } : {}), ...(day === tr.today ? { border: { color: BROWN, width: 2 } } : {}) },
      t(sayDay(day, ctx.locale, { weekday: "short" }), 13, "regular", { color: fl ? AMBER : BROWN2 }),
      fl ? Icon("airplane-tilt", { font: 17, style: "fill", color: AMBER, label: "Flight day" })
        : rd ? Icon("suitcase-rolling", { font: 17, style: "fill", color: BROWN, label: "Be ready" })
        : t(String(partsOf(day).n), 15, "semibold", { color: BROWN }));
  }));
};

widget = {
  layout: 2,
  initialState: { q: null },
  refreshMinutes: 5, // asked for 30 s; 5 min is the least iOS allows
  async load(ctx) {
    const r = await fetch(API);
    if (!r.ok) throw new Error("HTTP " + r.status + " for NBIS quote: " + (await r.text()).slice(0, 200));
    const res = (await r.json())?.chart?.result?.[0], m = res?.meta;
    if (!(m?.regularMarketPrice > 0)) throw new Error("No NBIS price in the reply");
    const num = v => (typeof v === "number" && isFinite(v) ? v : null);
    const close = res.indicators?.quote?.[0]?.close;
    ctx.state.q = {
      price: m.regularMarketPrice, prev: num(m.previousClose) ?? num(m.chartPreviousClose),
      high: num(m.regularMarketDayHigh), low: num(m.regularMarketDayLow), yHigh: num(m.fiftyTwoWeekHigh), yLow: num(m.fiftyTwoWeekLow),
      cur: /^[A-Z]{3}$/.test(m.currency ?? "") ? m.currency : "USD",
      points: (Array.isArray(close) ? close : []).filter(v => typeof v === "number" && v > 0).map(v => Math.round(v * 100) / 100).slice(-80),
    };
  },
  timeline(ctx) { return midnights(ctx.now); },
  relevantNow(ctx) { const f = FLIGHT - dayOf(ctx.now, ctx.timeZone); return f === 0 || f === 1; },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  leftOut: { small: ["refresh"] },
  render(ctx) {
    const q = ctx.state.q, f = ctx.family, tr = trip(ctx), H = ctx.height - 40, W = ctx.width - 40;
    if (f === "small") return VStack({ ...root, align: "leading", spacing: 0 },
      VStack({ align: "leading", spacing: 0, ...LEFT }, t("Nebius", 15, "regular", { color: S.gray }), priceSlot(ctx, q, 28), move(change(q), 13)),
      Spacer({ minLength: 8 }),
      HStack({ spacing: 6, ...LEFT }, Icon("airplane-tilt", { font: 17, style: "fill", color: AMBER, label: "Flight" }), t(tr.f < 0 ? "Flight over" : tr.when, 15, "semibold", { color: AMBER })),
      HStack({ spacing: 4, ...LEFT, padding: { top: 4 }, hidden: tr.r < 0 }, t("Be ready", 13, "regular", { color: S.gray }), t(tr.r === 0 ? "today" : tr.md(READY), 13, "semibold")));
    if (f === "medium") return VStack({ ...root, spacing: 0 }, head(ctx, q, 28, spark(q, 52), { width: 150, frameAlign: "leading" }), Spacer({ minLength: 8 }), sign(ctx, tr, 17));
    const stock = (h, btn = true) => [head(ctx, q, 34, null, {}, btn), spark(q, h), facts(ctx, q)];
    if (f === "large") return VStack({ ...root, spacing: 16 }, ...stock(H + 4 - 59 - 36 - 78 - 48), sign(ctx, tr, 28));
    if (f === "extraLarge") return VStack({ ...root, spacing: 16 }, ...stock(H + 4 - 59 - 36 - 54 - 142 - 64), yearBar(ctx, q, W), sign(ctx, tr, 28, {}, cells(ctx, tr, W - 16)));
    const cw = Math.floor((W - 32) / 2); // extraWide (iPad): the stock at the left, the year and the trip at the right
    return HStack({ ...root, align: "top", spacing: 32 },
      VStack({ spacing: 16, width: cw, maxHeight: "infinity" }, ...stock(H - 59 - 36 - 32, false)),
      VStack({ spacing: 16, width: cw, maxHeight: "infinity" }, HStack({ align: "top", spacing: 8, width: cw }, yearBar(ctx, q, cw - 40), Spacer({ minLength: 0 }), again()),
        sign(ctx, tr, 28, { maxHeight: "infinity", margin: { trailing: -4, bottom: -4 } }, Spacer({ minLength: 0 }), cells(ctx, tr, cw - 20))));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const q = ctx.state.q; return VStack({ spacing: 0 }, Text("NBIS", { font: 13, color: "secondary" }), Text(q ? money(ctx, q.price, q.cur, 0) : "—", { font: 17, weight: "semibold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => {
      const q = ctx.state.q, c = change(q), tr = trip(ctx);
      return VStack({ align: "leading", spacing: 0, ...LEFT },
        Text(q ? "Nebius " + money(ctx, q.price, q.cur) : "Nebius", { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        Text(c == null ? "Price not loaded" : (c >= 0 ? "Up " : "Down ") + Math.abs(c).toFixed(2) + "% today", { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(tr.r === 0 ? "Get ready today" : tr.f > 1 ? "Flight in " + count(tr.f, "day") : tr.f === 1 ? "Flight tomorrow" : tr.f === 0 ? "Flight today" : "Flight over", { font: 15, lineLimit: 1, minScale: 0.6 }));
    },
    inline: ctx => { const q = ctx.state.q, c = change(q); return Text(q ? "NBIS " + money(ctx, q.price, q.cur) + (c == null ? "" : (c >= 0 ? " +" : " -") + Math.abs(c).toFixed(1) + "%") : "NBIS price"); },
  },
};
