// วันนี้ไปไหน: ที่ที่อยู่ตอนนี้หรือที่ถัดไป ตามเวลาจริง และรายการของวันนี้ ข้อมูลจาก data.json (Claude อัปเดตให้เมื่อส่งแผนในแชต)
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" }, TH = "th-TH";
const S = system({ ground: P("#C0D4FE", "#152448"), well: P("#A8C4FE", "#21335E"), ink: P("#111E3B", "#ECF2FE"), gray: P("#111E3BBF", "#ECF2FEB8"), accent: P("#1B3D9C", "#ADC7FF"), muted: P("#111E3BB8", "#ECF2FE9E") });
const { t, second, tile, root: base, accent, muted } = S;
const ICON = { flight: "airplane", hotel: "bed", transport: "train", activity: "map-pin", food: "fork-knife", other: "map-pin" };
const mins = s => { const m = /^(\d{1,2}):(\d{2})/.exec(s || ""); return m ? +m[1] * 60 + +m[2] : null; };
const timed = i => mins(i.t) != null;
const nowMin = (now, zone) => { const p = {}; for (const { type, value } of formatOf("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(now))) p[type] = +value; return p.hour * 60 + p.minute; };
const str = v => (typeof v === "string" ? v : "");
const clean = d => {
  if (!d || typeof d !== "object") return null;
  // the plan's own order within a day: a stop with no time keeps its place between the timed ones
  const items = (Array.isArray(d.items) ? d.items : []).filter(i => i && typeof i.n === "string" && !isNaN(dayOf(i.d)))
    .map((i, o) => ({ day: dayOf(i.d), o, t: str(i.t), e: str(i.e), k: ICON[i.k] ? i.k : "other", n: i.n, p: str(i.p), q: str(i.q) }))
    .sort((a, b) => a.day - b.day || a.o - b.o).slice(0, 60);
  const heads = {}; for (const h of Array.isArray(d.days) ? d.days : []) if (h && typeof h.n === "string" && !isNaN(dayOf(h.d))) heads[dayOf(h.d)] = h.n;
  const days = items.map(i => i.day), start = dayOf(d.start), end = dayOf(d.end);
  return { name: str(d.name), at: Date.parse(d.at) || 0, items, heads, start: isNaN(start) ? Math.min(...days) : start, end: isNaN(end) ? Math.max(...days) : end };
};

// what the widget says at this moment
function view(ctx) {
  const d = ctx.state.trip, today = dayOf(ctx.now, ctx.timeZone), m = nowMin(ctx.now, ctx.timeZone);
  if (!d || !d.items.length) return { mode: "none", label: "ทริปต่างประเทศ", title: "ยังไม่มีแผน", sub: "", rows: [], head: "" };
  const of = day => d.items.filter(i => i.day === day);
  const clock = i => { const s = mins(i.t), e = mins(i.e); if (m < s) return "later"; if (e != null && e > s && m < e) return "now"; return e == null && m < s + 60 ? "now" : "done"; };
  // a stop with no time is "plan" until a timed stop after it in the plan has begun
  const mark = (list, day) => { let begun = false; const out = [];
    for (let k = list.length - 1; k >= 0; k--) { const i = list[k];
      const s = day < today ? "done" : day > today ? (timed(i) ? "later" : "plan") : timed(i) ? clock(i) : begun ? "done" : "plan";
      if (day === today && timed(i) && s !== "later") begun = true;
      out.unshift({ ...i, s, no: k + 1, of: list.length }); }
    return out; };
  if (today < d.start) { const first = d.items[0].day, rows = mark(of(first), first), n = d.start - today;
    return { mode: "before", label: d.name || "ทริปต่างประเทศ", title: n === 1 ? "พรุ่งนี้" : "อีก " + n + " วัน", sub: "ออก " + sayDay(d.start, TH), rows, head: "วันแรก · " + rows.length + " ที่" }; }
  if (today > d.end) return { mode: "after", label: d.name || "ทริปต่างประเทศ", title: "จบทริปแล้ว", sub: sayDay(d.start, TH, { month: "short", day: "numeric" }) + " – " + sayDay(d.end, TH, { month: "short", day: "numeric" }), rows: [], head: "" };
  const rows = mark(of(today), today), no = today - d.start + 1, head = "วันที่ " + no + " · " + sayDay(today, TH), on = { mode: "on", rows, head, no };
  const cur = rows.find(r => r.s === "now"), nxt = rows.find(r => r.s === "later"), plan = rows.filter(r => r.s === "plan"), headline = (d.heads || {})[today];
  if (cur) return { ...on, label: "ตอนนี้" + (cur.e ? " · ถึง " + cur.e : ""), title: cur.n, sub: cur.p, k: cur.k, tm: cur.t };
  if (nxt) return { ...on, label: "ถัดไป · " + nxt.t, title: nxt.n, sub: nxt.p, k: nxt.k, tm: nxt.t };
  if (plan.length && rows.some(timed)) return { ...on, label: "ต่อไปตามโปรแกรม", title: plan[0].n, sub: plan[0].p, k: plan[0].k };
  if (plan.length) return { ...on, label: "วันนี้ไป " + rows.length + " ที่", title: headline || plan[0].n, sub: headline ? "" : plan[0].p, k: "activity" };
  const f = d.items.find(i => i.day > today);
  return { ...on, mode: "rest", label: f ? (f.day === today + 1 ? "พรุ่งนี้" : sayDay(f.day, TH)) + (f.t ? " · " + f.t : "") : "วันนี้ครบแล้ว", title: f ? f.n : "พักผ่อนได้เลย", sub: f ? f.p : "", k: f?.k };
}
const mapUrl = i => "https://maps.apple.com/?q=" + encodeURIComponent(i.q || i.p || i.n);
const statusOf = s => s === "now" ? "ตอนนี้" : s === "done" ? "ผ่านแล้ว" : "ถัดไป";

function row(i, h, size, firstNext) {
  const dim = i.s === "done", c = dim ? { color: muted } : {}, mark = i.s === "now" || i === firstNext, say = mark || dim ? statusOf(i.s) : "";
  if (size === "small") return VStack({ align: "leading", spacing: 4, height: h, ...LEFT, frameAlign: "topLeading" },
    t(i.n, 17, "bold", { lineLimit: 2, minScale: 0.8, ...LEFT, ...c }), i.p ? second(i.p, 15, { minScale: 0.8, ...LEFT }) : null, Spacer({ minLength: 0 }),
    t((say ? say + " · " : "") + (i.t || "จุดที่ " + i.no + " จาก " + i.of), 15, "semibold", { color: dim ? muted : accent }));
  if (size === "medium") return Link(mapUrl(i), VStack({ align: "leading", spacing: 6, height: h, ...LEFT },
    t(i.n, 13, "semibold", { ...LEFT, ...c }),
    t(i.t ? i.t + (say ? " · " + say : "") : (say ? say + " · " : "") + (i.p || "จุดที่ " + i.no), 13, "regular", { color: mark ? accent : muted, ...LEFT })));
  return Link(mapUrl(i), HStack({ spacing: 10, height: h, ...LEFT },
    t(i.t || "—", 15, "semibold", { width: 48, monospacedDigit: true, frameAlign: "leading", ...c }),
    size === "large" ? t(i.n, 15, "semibold", { ...LEFT, ...c }) :
      VStack({ align: "leading", spacing: 8, ...LEFT }, t(i.n, 15, "semibold", { ...LEFT, ...c }), i.p ? second(i.p, 15, { ...LEFT, ...(dim ? c : {}) }) : null),
    dim ? Icon("check", { font: 15, weight: "bold", color: muted, label: "ผ่านแล้ว, " + i.n }) :
      t(statusOf(i.s), 15, "semibold", { color: accent, fixedSize: true, hidden: !mark })));
}
function list(ctx, v, room, size, headText) {
  if (!v.rows.length) return VStack({ spacing: 8, ...FULL }, Icon(v.mode === "after" ? "suitcase-rolling" : "airplane", { font: 34, style: "duotone", color: accent, fill: S.well, label: v.mode === "after" ? "จบทริป" : "เครื่องบิน" }),
    t(v.mode === "after" ? "จบทริปแล้ว" : v.mode === "none" ? "ยังไม่มีแผน" : "วันนี้ไม่มีนัด", 15, "semibold"));
  let rows = v.rows;
  // the stop marked "next": the next timed one, or after the day's last timed one the first stop still to come
  const firstNext = rows.find(r => r.s === "later") || (rows.some(timed) ? rows.find(r => r.s === "plan") : null);
  if (size === "small") { const k = rows.findIndex(r => r.s !== "done"); if (k > 0) rows = [...rows.slice(k), ...rows.slice(0, k)]; }
  const fit = size === "small" ? 1 : size === "medium" ? 2 : Math.max(1, Math.floor((room - 32) / (size === "large" ? 40 : 56)));
  const h = Math.floor((room - (size === "medium" ? 24 : 32)) / (rows.length <= fit ? (size === "small" || size === "medium" ? fit : Math.max(rows.length, Math.min(fit, 4))) : fit));
  const head = size === "medium" ? null : Header({ height: 32 }, t(headText ?? v.head, size === "small" ? 15 : 17, "semibold", { minScale: 0.8, ...LEFT }));
  return List({ id: "today", spacing: 0 }, head, rows.map(r => row(r, Math.min(h, size === "small" || size === "medium" ? h : 76), size, firstNext)));
}
function hero(ctx, v, size) {
  const long = v.title.length > (size === "small" ? 10 : 14), fs = v.mode === "before" ? (size === "large" ? 34 : 28) : size === "small" ? 17 : long ? 20 : 28, lab = fs >= 28 ? 15 : 13;
  return VStack({ align: "leading", spacing: 6, padding: { top: 3 }, ...LEFT },
    size === "medium" && v.mode === "before" ? null : second(v.label, lab, { lineLimit: 2 }),
    t(v.title, fs, "bold", { lineLimit: size === "small" ? 3 : 2, accentable: true, contentTransition: "numericText", ...LEFT }),
    v.sub ? second(v.sub, lab, LEFT) : null);
}
function daysStrip(ctx, v) {
  const d = ctx.state.trip; if (!d || !d.items.length) return null;
  const today = dayOf(ctx.now, ctx.timeZone), n = Math.min(d.end - d.start + 1, 10); if (!(n > 0)) return null;
  const cols = Array.from({ length: n }, (_, k) => { const day = d.start + k, on = day === today, past = day < today, c = d.items.filter(i => i.day === day).length;
    return VStack({ spacing: 4, maxWidth: "infinity" }, t(String(k + 1), 15, "bold", { color: on ? S.ground : past ? muted : S.ink, width: 36, height: 36, background: on ? accent : S.well, clip: "circle" }),
      t(c + " ที่", 13, "regular", { color: past ? muted : S.gray })); });
  return VStack({ align: "leading", spacing: 8, ...LEFT }, t("ทั้งทริป " + n + " วัน", 15, "semibold"), HStack({ spacing: 4, ...LEFT }, cols));
}

widget = {
  layout: 2,
  initialState: { trip: null },
  refreshMinutes: 60,
  async load(ctx) { ctx.state.trip = clean(storage.get("data", null)); },
  timeline(ctx) {
    const d = ctx.state.trip, out = midnights(ctx.now);
    if (d) for (const i of d.items) for (const s of [i.t, i.e]) { const m = mins(s); if (m == null) continue;
      const [y, mo, da] = new Date(i.day * DAY).toISOString().slice(0, 10).split("-").map(Number);
      const at = new Date(y, mo - 1, da, Math.floor(m / 60), m % 60).getTime() + 1000; if (at > ctx.now && at < ctx.now + 2 * DAY) out.push({ at, state: {} }); }
    return out.sort((a, b) => a.at - b.at).slice(0, 40);
  },
  relevantNow(ctx) { const v = view(ctx); return v.mode === "on" && v.label.startsWith("ตอนนี้"); },
  render(ctx) {
    const f = ctx.family, v = view(ctx), root = { ...base, align: "leading", spacing: 0 };
    if (f === "small") return VStack(root, list(ctx, v, ctx.height - 40, "small", v.mode === "before" ? v.title : v.head.split(" · ")[0]));
    if (f === "medium") return HStack({ ...root, align: "top", spacing: 16 },
      VStack({ align: "leading", spacing: 0, width: 140, maxHeight: "infinity" }, hero(ctx, v, "medium"), Spacer({ minLength: 0 })),
      VStack({ ...FULL }, list(ctx, v, ctx.height - 40, "medium")));
    const top = HStack({ align: "top", spacing: 12, ...LEFT }, v.k ? tile(ICON[v.k], { label: v.k }) : tile(v.mode === "after" ? "house" : "airplane", { label: "ทริป" }), hero(ctx, v, "large"));
    const heroH = 110, tb = f === "large" ? null : daysStrip(ctx, v), tbH = tb ? 90 : 0;
    if (f === "extraWide") return HStack({ ...root, align: "top", spacing: 32 },
      VStack({ align: "leading", spacing: 16, ...FULL }, top, Spacer({ minLength: 0 }), tb),
      VStack({ ...FULL }, list(ctx, v, ctx.height - 40, "xl")));
    return VStack(root, VStack({ height: heroH, ...LEFT, frameAlign: "topLeading" }, top), Spacer({ minLength: 8, maxHeight: 8 }),
      VStack({ ...FULL }, list(ctx, v, ctx.height - 40 - heroH - 8 - (tb ? tbH + 16 : 0), f === "large" ? "large" : "xl")), tb ? Spacer({ minLength: 16, maxHeight: 16 }) : null, tb);
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const v = view(ctx), n = ctx.state.trip ? ctx.state.trip.start - dayOf(ctx.now, ctx.timeZone) : 0;
      const val = v.mode === "before" ? n + " วัน" : v.tm || (v.mode === "on" || v.mode === "rest" ? "วันที่ " + v.no : "—");
      return VStack({ spacing: 0 }, Icon("airplane", { font: 15, label: "ทริป" }), Text(val, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const v = view(ctx);
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text(v.label, { font: 15, weight: "semibold", lineLimit: 1 }), Text(v.title, { font: 15, lineLimit: 1 }), v.sub ? Text(v.sub, { font: 15, lineLimit: 1, color: "secondary" }) : null); },
    inline: ctx => { const v = view(ctx), s = v.mode === "before" ? "ออกทริป " + v.title : (v.tm ? v.tm + " " : "") + v.title; return Text(s.length > 24 ? s.slice(0, 23) + "…" : s); },
  },
};
