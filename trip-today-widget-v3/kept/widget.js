// วันนี้ไปไหน: ที่ที่อยู่ตอนนี้หรือที่ถัดไป ตามเวลาจริง และรายการของวันนี้ บนท้องฟ้าของวันนั้น
// ทริปจาก data.json (Claude อัปเดตให้เมื่อส่งแผนในแชต) แต่ละวันมีพิกัดของเมืองที่ไป อากาศของเมืองนั้นจาก Open-Meteo:
// สีท้องฟ้าตามอากาศและเวลา ฝน หิมะ หมอก เมฆ แสงแดด หรือดาว วาดจาง ๆ ทั่วพื้นหลัง
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;                                       // the same chance at each render
const draw = (d, w, h, paint) => Path({ d, width: w, height: h, ...paint });
const line = (color, lineWidth = 2) => ({ stroke: color, lineWidth, lineCap: "round" });
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    quiet: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o, hidden: undefined })),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const onGrid = s => s.match(/[A-Z][^A-Z]*/g).map(c => [c[0], ...(c.slice(1).match(/[\d.]+/g) || []).map((v, i) => (c[0] === "A" && i > 2 ? +v : v / 20))]);   // a line on a grid of 20 x 20
const SKY_GLYPHS = { low: "M5 17.4C3.3 17.4 2 16.1 2 14.4C2 12.9 3.1 11.6 4.6 11.4C5.3 9.6 7 8.4 9 8.4C11.4 8.4 13.3 10.1 13.7 12.4C14.9 12.7 15.8 13.7 15.8 14.9C15.8 16.3 14.7 17.4 13.3 17.4Z", mid: "M5.6 15.6C3.7 15.6 2.2 14.1 2.2 12.2C2.2 10.5 3.5 9 5.2 8.8C6 6.4 7.9 4.6 10.2 4.6C12.9 4.6 15.1 6.8 15.5 9.6C16.9 9.9 17.8 11.2 17.8 12.6C17.8 14.3 16.6 15.6 15 15.6Z", high: "M5.6 12.4C3.7 12.4 2.2 10.9 2.2 9C2.2 7.3 3.5 5.8 5.2 5.6C6 3.6 7.9 2.2 10.2 2.2C12.9 2.2 15.1 4.2 15.5 6.8C16.9 7.1 17.8 8.2 17.8 9.6C17.8 11.2 16.6 12.4 15 12.4Z",
  sun: "M9.4 6.8C9.9 5.2 11.4 4.2 13 4.2C15.1 4.2 16.8 5.9 16.8 8C16.8 9.1 16.3 10.1 15.6 10.8C15.3 10.7 15.1 10.6 14.9 10.6C14 8.4 11.9 6.9 9.4 6.8Z", rays: "M13 1L13 2.2M17.9 3.1L17.1 3.9M20 8L18.8 8M8.1 3.1L8.9 3.9", moon: "M10.4 6.9C10.5 4.6 11.9 2.7 13.9 2C13.5 4.9 15.6 7.6 18.6 7.7C18.1 9.3 16.9 10.5 15.4 11C15.2 10.9 15.1 10.8 14.9 10.7C14.1 8.7 12.4 7.3 10.4 6.9Z",
  rain: "M6.4 14.6L5.4 17.8M10.4 14.6L9.4 17.8M14.4 14.6L13.4 17.8", drizzle: "M6 14.8L5.7 15.8M10 16.6L9.7 17.6M14 14.8L13.7 15.8", snow: "M6 15.2L6 15.3M10 15.2L10 15.3M14 15.2L14 15.3M8 17.8L8 17.9M12 17.8L12 17.9", fog: "M4 14.9L14 14.9M6 17.6L16 17.6", storm: "M10.8 13.2L7.6 16.6L9.8 16.6L9 19.4L12.6 15.6L10.2 15.6Z" };
const skyGlyph = (kind, font, cloud, sun, wet = cloud, night = false) => { const s = font * 1.2, fill = (k, c) => draw(onGrid(SKY_GLYPHS[k]), s, s, { fill: c }), rule = (k, c, w = 13) => draw(onGrid(SKY_GLYPHS[k]), s, s, line(c, s / w));   // the weather. kind: clear, partly, cloud, fog, drizzle, rain, snow, storm. cloud, sun, wet: colors
  return kind === "clear" ? Icon(night ? "moon" : "sun", { style: "fill", font, color: sun, label: kind }) : ZStack({ width: s, height: s, label: kind }, kind === "partly" ? [fill("low", cloud), fill(night ? "moon" : "sun", sun), night ? null : rule("rays", sun, 16)] : kind === "cloud" ? fill("mid", cloud) : [fill("high", cloud), kind === "storm" ? fill(kind, sun) : rule(kind, kind === "rain" || kind === "drizzle" ? wet : cloud, kind === "snow" ? 11 : 13)]); };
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
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" }, TH = "th-TH";
const INK = "#FFFFFF", GRAY = "#FFFFFFE0", MUTED = "#FFFFFFBD", SUN = "#FFD15C", WET = "#9AD8FF", RAIL = "#FFFFFF47", FX = "#FFFFFF1C", FAINT = "#FFFFFF12";
const S = system({ ground: P("#1F5596", "#0B1E4A"), well: "#FFFFFF24", ink: INK, gray: GRAY, accent: SUN, muted: MUTED }), { t, second } = S;
// the sky of the day: 1 deep color by its weather, deeper in dark mode, navy at night. White ink holds on each
const DAYS = { none: P("#1F5596", "#0B1E4A"), clear: P("#0B54B4", "#0A2F66"), partly: P("#1D52A3", "#112C5A"), cloud: P("#3A4796", "#1D2452"), fog: P("#255866", "#14323A"),
  drizzle: P("#1F4A86", "#112746"), rain: P("#173F7E", "#0E2042"), snow: P("#384FA0", "#1B2656"), storm: P("#36246E", "#1C1238") };
const NIGHTS = { none: "#0B1438", clear: "#0B1438", partly: "#0F1A42", cloud: "#1A2149", fog: "#11282F", drizzle: "#0F1F3A", rain: "#0C1A36", snow: "#161F48", storm: "#170F30" };
const kindOf = c => (c == null ? "none" : c <= 1 ? "clear" : c === 2 ? "partly" : c === 3 ? "cloud" : c <= 48 ? "fog" : c <= 57 ? "drizzle" : (c >= 71 && c <= 77) || c === 85 || c === 86 ? "snow" : c >= 95 ? "storm" : "rain");
const wordOf = c => (c === 0 ? "ฟ้าใส" : c === 1 ? "ฟ้าโปร่ง" : c === 2 ? "มีเมฆบางส่วน" : c === 3 ? "เมฆมาก" : c <= 48 ? "หมอก" : c <= 57 ? "ฝนปรอย" : c <= 67 ? "ฝนตก" : c <= 77 ? "หิมะตก" : c <= 82 ? "ฝนซู่" : c <= 86 ? "หิมะตก" : "พายุฝนฟ้าคะนอง");
const glyph = (w, font) => skyGlyph(w.kind, font, INK, SUN, WET, w.night);
const FORECAST = "https://api.open-meteo.com/v1/forecast?current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto&timeformat=unixtime&forecast_days=16";
const ICON = { flight: "airplane", hotel: "bed", transport: "train", activity: "map-pin", food: "fork-knife", other: "map-pin" };
const TONE = { flight: "#FFD15C", hotel: "#CDBBFF", transport: "#8ED6FF", activity: "#7FE3C3", food: "#FFAD98", other: "#FFFFFF" };
const KINDS = { flight: "เที่ยวบิน", hotel: "ที่พัก", transport: "เดินทาง", activity: "ที่เที่ยว", food: "ของกิน", other: "นัดหมาย" };
const mins = s => { const m = /^(\d{1,2}):(\d{2})/.exec(s || ""); return m ? +m[1] * 60 + +m[2] : null; };
const timed = i => mins(i.t) != null;
const nowMin = (now, zone) => { const p = {}; for (const { type, value } of formatOf("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(now))) p[type] = +value; return p.hour * 60 + p.minute; };
const str = v => (typeof v === "string" ? v : ""), num = v => (typeof v === "number" && isFinite(v) ? v : null);
const clean = d => {
  if (!d || typeof d !== "object") return null;
  // the plan's own order within a day: a stop with no time keeps its place between the timed ones
  const items = (Array.isArray(d.items) ? d.items : []).filter(i => i && typeof i.n === "string" && !isNaN(dayOf(i.d)))
    .map((i, o) => ({ day: dayOf(i.d), o, t: str(i.t), e: str(i.e), k: ICON[i.k] ? i.k : "other", n: i.n, p: str(i.p), q: str(i.q) }))
    .sort((a, b) => a.day - b.day || a.o - b.o).slice(0, 60);
  const heads = {}, where = {};   // where: the city of each day, for its weather
  for (const h of Array.isArray(d.days) ? d.days : []) { const day = h ? dayOf(h.d) : NaN; if (isNaN(day)) continue; if (typeof h.n === "string") heads[day] = h.n;
    const lat = num(h.lat), lon = num(h.lon); if (lat != null && lon != null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) where[day] = { w: str(h.w), lat, lon, key: lat.toFixed(2) + "," + lon.toFixed(2) }; }
  const days = items.map(i => i.day), start = dayOf(d.start), end = dayOf(d.end);
  return { name: str(d.name), at: Date.parse(d.at) || 0, items, heads, where, start: isNaN(start) ? Math.min(...days) : start, end: isNaN(end) ? Math.max(...days) : end };
};
// 1 city's forecast: now, and each day by its date there
const forecast = j => { const c = j?.current || {}, d = j?.daily || {}, at = (a, k) => (Array.isArray(a) ? num(a[k]) : null);
  let zone = typeof j?.timezone === "string" ? j.timezone : "UTC"; try { formatOf("en-US", { timeZone: zone }); } catch (e) { zone = "UTC"; }
  return { now: num(c.time) != null ? { at: c.time * 1000, code: num(c.weather_code), temp: num(c.temperature_2m) } : null,
    days: (Array.isArray(d.time) ? d.time : []).slice(0, 16).map((x, k) => ({ day: dayOf(x, zone), code: at(d.weather_code, k), hi: at(d.temperature_2m_max, k), lo: at(d.temperature_2m_min, k), rise: at(d.sunrise, k) * 1000 || null, set: at(d.sunset, k) * 1000 || null })) }; };
const dayWx = (ctx, day) => { const at = ctx.state.trip?.where?.[day], p = at && ctx.state.sky?.by?.[at.key]; return p?.days?.find(x => x.day === day) || null; };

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
// the sky that the view stands under: the first day's before the trip, today's during it
function weather(ctx, v) {
  const d = ctx.state.trip, s = ctx.state.sky, today = dayOf(ctx.now, ctx.timeZone), hour = Math.floor(nowMin(ctx.now, ctx.timeZone) / 60), dark = hour < 6 || hour >= 18;
  const day = v.mode === "before" ? d.start : v.mode === "on" || v.mode === "rest" ? today : null, f = day == null ? null : dayWx(ctx, day), on = day === today;
  if (!f || f.code == null) return { kind: "none", night: dark };
  const at = d.where[day], p = s.by[at.key], fresh = on && p.now && p.now.code != null && Math.abs(ctx.now - p.now.at) < 7200000;
  const code = fresh ? p.now.code : f.code, u = s.unit === "fahrenheit" ? "°F" : "°C", r = x => Math.round(x) + "";
  const now = fresh && p.now.temp != null ? r(p.now.temp) + u : "", range = f.lo != null && f.hi != null ? r(f.lo) + "–" + r(f.hi) + u : "";
  return { kind: kindOf(code), night: on && f.rise && f.set ? ctx.now < f.rise || ctx.now >= f.set : dark, word: wordOf(code), place: at.w, temp: now || range };
}
const mapUrl = i => "https://maps.apple.com/?q=" + encodeURIComponent(i.q || i.p || i.n);
const statusOf = s => s === "now" ? "ตอนนี้" : s === "done" ? "ผ่านแล้ว" : "ถัดไป";

// the day's weather drawn faintly across the whole sky: rain, flakes, fog, clouds, rays of the sun, stars at night
function weatherFx(w, W, H) {
  const r = dice(7919), a = Math.max(0.35, W * H / 122000), M = Math.min(W, H), k = w.kind, out = [], n = m => Math.min(95, Math.round(m * a));
  const fall = (m, len, slant, width) => { const d = []; for (let j = n(m); j > 0; j--) { const x = 0.05 + r() * 0.9, y = 0.02 + r() * 0.88, l = len * (0.7 + r() * 0.6); d.push(["M", x, y], ["L", x - slant * l / W, Math.min(0.99, y + l / H)]); } return draw(d, W, H, line(FX, width)); };
  const dots = (m, width) => { const d = []; for (let j = n(m); j > 0; j--) { const x = 0.03 + r() * 0.94, y = 0.03 + r() * 0.94; d.push(["M", x, y], ["L", x + 0.2 / W, y]); } return draw(d, W, H, line(FX, width)); };
  const cloud = (x, y, s) => draw(onGrid(SKY_GLYPHS.mid), s, s, { fill: FAINT, offset: { x: x * W - s / 2, y: y * H - s / 2 } });
  if (k === "rain" || k === "storm") out.push(fall(44, 18, 0.3, 2));
  if (k === "drizzle") out.push(cloud(0.22, 0.1, M * 0.7), fall(28, 9, 0.2, 1.5));
  if (k === "snow") out.push(dots(30, 3), dots(14, 5));
  if (k === "fog") { const d = []; for (let y = 0.1; y < 0.97; y += 0.12) { const x = 0.02 + r() * 0.3; d.push(["M", x, y], ["L", Math.min(0.98, x + 0.45 + r() * 0.35), y]); } out.push(draw(d, W, H, line(FAINT, 9))); }
  if (k === "cloud") out.push(cloud(0.15, 0.22, M * 0.8), cloud(0.85, 0.55, M * 0.9), cloud(0.4, 0.95, M * 0.7));
  if (k === "partly") out.push(cloud(0.2, 0.85, M * 0.75), cloud(0.78, 0.62, M * 0.55));
  if (w.night && (k === "clear" || k === "partly" || k === "none")) out.push(dots(24, 2.5));
  if (!w.night && (k === "clear" || k === "partly")) { const d = [];   // rays from the sun past the top right corner
    for (let j = 0; j < 6; j++) { const g = (100 + j * 14) * Math.PI / 180, cx = Math.cos(g), cy = Math.sin(g), r0 = M * 0.35, len = Math.min(W / -cx, H / cy); d.push(["M", 1 + r0 * cx / W, r0 * cy / H], ["L", 1 + len * cx / W, len * cy / H]); }
    out.push(draw(d, W, H, line("#FFD15C1C", M / 18))); }
  return ZStack({ align: "topLeading", ...FULL, label: "อากาศของวันนี้" }, out);
}

// 1 stop of the day. From medium on, a route runs down through the icons of its kind
function stop(i, h, size, firstNext) {
  const dim = i.s === "done", c = dim ? { color: MUTED } : {}, mark = i.s === "now" || i === firstNext, say = mark || dim ? statusOf(i.s) : "";
  if (size === "small") return VStack({ align: "leading", spacing: 4, height: h, ...LEFT, frameAlign: "topLeading" },
    t(i.n, 17, "bold", { lineLimit: 2, minScale: 0.8, ...LEFT, ...c }),
    i.p ? second(i.p, 15, { minScale: 0.8, ...LEFT }) : null, Spacer({ minLength: 0 }),
    t((say ? say + " · " : "") + (i.t || "จุดที่ " + i.no + " จาก " + i.of), 15, "semibold", { color: dim ? MUTED : SUN }));
  const seg = Math.max(0, Math.floor((h - 25) / 2)), route = VStack({ spacing: 2, width: 20, height: h },
    Rectangle({ fill: RAIL, width: 2, height: seg, hidden: i.no === 1 }), Icon(ICON[i.k], { font: 17, style: "fill", color: dim ? MUTED : TONE[i.k], label: KINDS[i.k] }),
    Rectangle({ fill: RAIL, width: 2, height: seg, hidden: i.no === i.of }));
  if (size === "medium") return Link(mapUrl(i), HStack({ spacing: 8, height: h, ...LEFT }, route, VStack({ align: "leading", spacing: 4, ...LEFT },
    t(i.n, 13, "semibold", { ...LEFT, ...c }),
    t(i.t ? i.t + (say ? " · " + say : "") : (say ? say + " · " : "") + (i.p || "จุดที่ " + i.no), 13, "regular", { color: mark ? SUN : MUTED, ...LEFT }))));
  // at the end: a tick when done, else the time (the stop now or next in yellow, in bold), or "ถัดไป" for the next stop with no time
  const name = t(i.n, 15, mark ? "bold" : "semibold", { ...LEFT, ...c }), end = dim ? Icon("check", { font: 15, weight: "bold", color: MUTED, label: "ผ่านแล้ว" })
    : t(i.t || statusOf(i.s), 15, mark ? "bold" : "semibold", { color: mark ? SUN : INK, monospacedDigit: true, hidden: !i.t && !mark });
  return Link(mapUrl(i), HStack({ spacing: 10, height: h, ...LEFT }, route,
    size === "large" ? name : VStack({ align: "leading", spacing: 6, ...LEFT }, name, i.p ? second(i.p, 15, { ...LEFT, ...c }) : null),
    ZStack({ align: "trailing", width: 56 }, end)));
}
function list(ctx, v, room, size, headText) {
  const big = size === "large" || size === "xl", again = S.round("arrow-clockwise", "รีเฟรชอากาศ", "refresh", {}, { frameAlign: "trailing" });
  if (!v.rows.length) { const empty = VStack({ spacing: 8, ...FULL }, Icon(v.mode === "after" ? "suitcase-rolling" : "airplane", { font: 34, style: "fill", color: SUN, label: "ทริป" }),
      t(v.mode === "after" ? "จบทริปแล้ว" : v.mode === "none" ? "ยังไม่มีแผน" : "วันนี้ไม่มีนัด", 15, "semibold"));
    return big ? ZStack({ align: "topTrailing", ...FULL }, empty, again) : empty; }
  let rows = v.rows;
  // the stop marked "next": the next timed one, or after the day's last timed one the first stop still to come
  const firstNext = rows.find(r => r.s === "later") || (rows.some(timed) ? rows.find(r => r.s === "plan") : null);
  if (size === "small") { const k = rows.findIndex(r => r.s !== "done"); if (k > 0) rows = [...rows.slice(k), ...rows.slice(0, k)]; }
  const fit = size === "small" ? 1 : size === "medium" ? 2 : Math.max(1, Math.floor((room - 32) / (size === "large" ? 40 : 56)));
  const h = Math.floor((room - (size === "medium" ? 24 : 32)) / (rows.length <= fit ? (big ? Math.max(rows.length, Math.min(fit, 4)) : fit) : fit));
  const head = size === "medium" ? null : Header({ height: 32, padding: { trailing: big ? 32 : 0 } }, t(headText ?? v.head, size === "small" ? 15 : 17, "semibold", { minScale: 0.8, ...LEFT }));
  const lst = List({ id: "today", spacing: 0 }, head, rows.map(r => stop(r, big ? Math.min(h, 76) : h, size, firstNext)));
  return big ? ZStack({ align: "topTrailing", ...FULL }, lst, again) : lst;
}
function hero(v, size, w) {
  const long = v.title.length > (size === "medium" ? 8 : w.kind === "none" ? 14 : 10), fs = v.mode === "before" ? (size === "large" ? 34 : 28) : long ? 20 : 28, lab = size === "medium" && fs < 28 ? 13 : 15;
  return VStack({ align: "leading", spacing: size === "medium" ? 4 : 6, padding: { top: 3 }, ...LEFT },
    size === "medium" && v.mode === "before" ? null : second(v.label, lab),
    t(v.title, fs, "bold", { lineLimit: 2, accentable: true, contentTransition: "numericText", ...LEFT }),
    v.sub ? second(v.sub, lab, LEFT) : null);
}
// the weather of each day of the trip, under its number
const STRIP = 126;
function tripStrip(ctx) {
  const d = ctx.state.trip; if (!d || !d.items.length) return null;
  const today = dayOf(ctx.now, ctx.timeZone), n = Math.min(d.end - d.start + 1, 7), u = ctx.state.sky?.unit === "fahrenheit" ? "°F" : "°C"; if (!(n > 0)) return null;
  const cols = Array.from({ length: n }, (_, k) => { const day = d.start + k, on = day === today, past = day < today, x = dayWx(ctx, day), c = past ? MUTED : INK;
    const hi = x && x.hi != null ? Math.round(x.hi) + u : "", lo = x && x.lo != null ? Math.round(x.lo) + u : "";   // the high over the low
    return VStack({ spacing: 4, maxWidth: "infinity" }, t(String(k + 1), 15, "bold", { color: on ? "#0B1438" : c, width: 32, height: 32, background: on ? SUN : "clear", clip: "circle" }),
      ZStack({ height: 24, opacity: past ? 0.6 : 1 }, x && x.code != null ? skyGlyph(kindOf(x.code), 20, INK, SUN, WET) : t("—", 13, "regular", { color: MUTED })),
      VStack({ spacing: 4 }, t(hi || "—", 13, "semibold", { color: c, fixedSize: true }), t(lo || "—", 13, "regular", { color: MUTED, fixedSize: true, hidden: !lo }))); });
  return VStack({ align: "leading", spacing: 8, height: STRIP, ...LEFT }, t("อากาศทั้งทริป", 15, "semibold"), HStack({ spacing: 4, ...LEFT }, cols));
}

widget = {
  layout: 2,
  initialState: { trip: null, sky: null },
  refreshMinutes: 60,
  async load(ctx) {
    const trip = clean(storage.get("data", null)), spots = [];
    ctx.state.trip = trip;
    for (const p of Object.values(trip?.where || {})) if (!spots.some(s => s.key === p.key)) spots.push(p);
    if (!spots.length) return;
    const unit = ctx.units.temperature === "fahrenheit" ? "fahrenheit" : "celsius";
    try {
      const got = await Promise.all(spots.slice(0, 8).map(async s => {
        const r = await fetch(FORECAST + "&latitude=" + s.lat.toFixed(2) + "&longitude=" + s.lon.toFixed(2) + "&temperature_unit=" + unit);
        if (!r.ok) throw new Error("HTTP " + r.status + " for the forecast: " + (await r.text()).slice(0, 200));
        return [s.key, forecast(await r.json())];
      }));
      ctx.state.sky = { unit, by: Object.fromEntries(got) };
    } catch (e) { console.log("no new weather: " + e.message); }   // the trip still loads, and the last weather stays
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  leftOut: { small: ["refresh"], medium: ["refresh"] },
  timeline(ctx) {
    const d = ctx.state.trip, out = midnights(ctx.now), end = ctx.now + 2 * DAY, today = dayOf(ctx.now, ctx.timeZone);
    const add = at => { if (at > ctx.now && at < end) out.push({ at: at + 1000, state: {} }); };
    const clock = (day, m) => { const p = partsOf(day); return new Date(p.year, p.month - 1, p.n, Math.floor(m / 60), m % 60).getTime(); };
    if (d) for (const i of d.items) for (const s of [i.t, i.e]) { const m = mins(s); if (m != null) add(clock(i.day, m)); }
    // the sky turns to night and back: at sunset and sunrise of the day's city, else at 6:00 and 18:00
    for (let k = 0; k <= 2; k++) { const f = dayWx(ctx, today + k); if (f && f.rise && f.set) { add(f.rise); add(f.set); } else { add(clock(today + k, 360)); add(clock(today + k, 1080)); } }
    return out.sort((a, b) => a.at - b.at).slice(0, 40);
  },
  relevantNow(ctx) { const v = view(ctx); return v.mode === "on" && v.label.startsWith("ตอนนี้"); },
  render(ctx) {
    const f = ctx.family, v = view(ctx), w = weather(ctx, v), g = w.night ? NIGHTS[w.kind] : DAYS[w.kind];
    const frame = (...kids) => ZStack({ ...S.root, containerBackground: { linear: [g, g] }, design: "rounded", fullBleed: true, padding: 0 }, weatherFx(w, ctx.width, ctx.height), VStack({ align: "leading", spacing: 0, padding: 20, ...FULL }, kids));
    if (f === "small") return frame(list(ctx, v, ctx.height - 40, "small", v.mode === "before" ? v.title : v.head.split(" · ")[0]));
    if (f === "medium") return frame(HStack({ align: "top", spacing: 16, ...FULL },
      VStack({ align: "leading", spacing: 0, width: 140, maxHeight: "infinity" }, hero(v, "medium", w), Spacer({ minLength: 0 }),
        w.kind === "none" ? null : HStack({ spacing: 6, ...LEFT }, glyph(w, 17), t(w.temp, 13, "semibold", { fixedSize: true }), second(w.place, 13, { minScale: 0.8 }))),
      VStack({ ...FULL }, list(ctx, v, ctx.height - 40, "medium"))));
    // the stop at the top left, the day's weather at the top right: its sign, temperature, city and word
    const top = HStack({ align: "top", spacing: 12, height: 108, ...LEFT }, hero(v, "large", w), w.kind === "none" ? null : VStack({ align: "trailing", spacing: 2, width: 100 },
      glyph(w, 28), VStack({ align: "trailing", spacing: 6 }, t(w.temp, 20, "bold", { minScale: 0.8 }), second(w.place, 15, { minScale: 0.8 }), second(w.word, 15, { minScale: 0.8 }))));
    const strip = f === "large" ? null : tripStrip(ctx);
    if (f === "extraWide") return frame(HStack({ align: "top", spacing: 32, ...FULL }, VStack({ align: "leading", spacing: 0, ...FULL }, top, Spacer({ minLength: 16 }), strip),
      VStack({ ...FULL }, list(ctx, v, ctx.height - 40, "xl"))));
    return frame(top, Spacer({ minLength: 8, maxHeight: 8 }), VStack({ ...FULL }, list(ctx, v, ctx.height - 40 - 116 - (strip ? 16 + STRIP : 0), f === "large" ? "large" : "xl")),
      strip ? Spacer({ minLength: 16, maxHeight: 16 }) : null, strip);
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
