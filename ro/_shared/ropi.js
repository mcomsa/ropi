// ROPI site: party settings, text helpers and charts shared by the RO and EN pages.
// The pages import this module from OJS cells and pass in Plot and d3 (and html),
// so the module has no dependencies of its own.

// One colour per party, the only source: lines, dots, bands, labels and the page text.
// Labels drawn on a chart get a white halo, so the light colours stay readable.
export const PARTIES = {
  AUR:   { color: "#8B5A00", ro: "Alianța pentru Unirea Românilor", en: "Alliance for the Union of Romanians" },
  PSD:   { color: "#CC0000", ro: "Partidul Social Democrat",        en: "Social Democratic Party" },
  PNL:   { color: "#D4A800", ro: "Partidul Național Liberal", en: "National Liberal Party" },
  USR:   { color: "#00A2E8", ro: "Uniunea Salvați România", en: "Save Romania Union" },
  USRPLUS: { color: "#00A2E8", ro: "Alianța USR PLUS", en: "USR PLUS Alliance", short: "USR PLUS" },
  PLUS:  { color: "#00687F", ro: "Partidul Libertate, Unitate și Solidaritate", en: "Freedom, Unity and Solidarity Party" },
  UDMR:  { color: "#00843D", ro: "Uniunea Democrată Maghiară din România", en: "Democratic Alliance of Hungarians in Romania" },
  SOSRO: { color: "#022A7F", ro: "S.O.S. România",                 en: "S.O.S. Romania", short: "SOS" },
  POT:   { color: "#7B3294", ro: "Partidul Oamenilor Tineri", en: "Party of Young People" },
  SENS:  { color: "#F0107A", ro: "Partidul Sănătate, Educație, Natură, Sustenabilitate", en: "Health, Education, Nature, Sustainability Party" },
  REPER: { color: "#C40075", ro: "Partidul Reînnoim Proiectul European al României", en: "Renewing Romania's European Project" },
  PUSL:  { color: "#3F6FB5", ro: "Partidul Umanist Social Liberal", en: "Social Liberal Humanist Party" },
  PMP:   { color: "#8A9A00", ro: "Partidul Mișcarea Populară",      en: "People's Movement Party" },
  PMPFD: { color: "#8A9A00", ro: "Partidul Mișcarea Populară și Forța Dreptei", en: "People's Movement Party and Force of the Right", short: "PMP–FD" },
  PRORO: { color: "#F57C00", ro: "PRO România",                     en: "PRO Romania", short: "PRO" },
  ALDE:  { color: "#1B3F8B", ro: "Alianța Liberalilor și Democraților", en: "Alliance of Liberals and Democrats" },
  OTHER: { color: "#7F7F7F", ro: "Alte partide",   en: "Other parties", short: { ro: "Alții", en: "Others" } }
};

// Two font sizes on every chart (author, 11.12): FS.big for the values written on the marks, FS.small for
// everything else (axes, labels, tooltips); a little smaller on narrow screens.
// Sizes close to the page text (author, 11.12: the smaller one only a little smaller than the larger).
export function fs(narrow) { return narrow ? { big: 15, small: 14 } : { big: 16, small: 15 }; }

// Width of a text in pixels, measured with the site font (for margins that must fit the longest label).
let ctx2d;
export function textW(s, size, weight = 400) {
  ctx2d ??= document.createElement("canvas").getContext("2d");
  ctx2d.font = `${weight} ${size}px Inter, system-ui, "Segoe UI", sans-serif`;
  return ctx2d.measureText(String(s)).width;
}

// Tooltips (author, 11.12): the first line (party, firm, method or date) in bold, and a party code that starts
// a line in bold too. Plot sizes the box from an estimate of the text width, so the box is redrawn around the
// text as the browser measures it: a bold or wide line never spills out of the box.
export function polishTips(svg, lang) {
  const codes = new Set(Object.keys(PARTIES).map(p => label(p, lang)));
  const NS = "http://www.w3.org/2000/svg";
  const fix = () => {
    for (const text of svg.querySelectorAll('g[aria-label="tip"] text')) {
      if (text.dataset.done === text.textContent) continue;
      [...text.children].forEach((t, i) => {
        if (t.children.length) return;
        if (i === 0) { t.setAttribute("font-weight", 700); return; }
        const m = t.textContent.match(/^(\u200b?)(\S+)(\s.*)$/);
        if (!m || !codes.has(m[2])) return;
        t.textContent = m[1];
        const b = document.createElementNS(NS, "tspan"); b.setAttribute("font-weight", 700); b.textContent = m[2];
        const r = document.createElementNS(NS, "tspan"); r.textContent = m[3];
        t.append(b, r);
      });
      text.dataset.done = text.textContent;
      const g = text.parentNode, path = g.querySelector("path");
      if (!path || !text.getBBox) continue;
      const tb = text.getBBox(), pb = path.getBBox();
      const tr = (text.getAttribute("transform") || "").match(/translate\(([-\d.]+),\s*([-\d.]+)\)/);
      let tx = tr ? +tr[1] : 0; const ty = tr ? +tr[2] : 0;
      const w = tb.width + 18, h = tb.height + 14;
      if (w > pb.width + 0.5) {
        // the box opens to the left of the pointer: widen it to the left, so it does not cover the point
        if (pb.x + pb.width <= 1) { tx -= w - pb.width; text.setAttribute("transform", `translate(${tx},${ty})`); }
        const box = document.createElementNS(NS, "rect");
        for (const a of ["filter", "fill", "stroke"]) if (path.getAttribute(a)) box.setAttribute(a, path.getAttribute(a));
        box.setAttribute("x", tx + tb.x - 9); box.setAttribute("y", ty + tb.y - 7);
        box.setAttribute("width", w); box.setAttribute("height", h);
        path.replaceWith(box);
      }
      // keep the whole box inside the chart: near the last row or an edge it is moved up or sideways
      // (the tip's own transform, set by Plot, is kept and the shift is added to it)
      const tip = g.parentNode, bb = tip.getBBox();
      const base = (tip.getAttribute("transform") || "").match(/translate\(([-\d.]+),\s*([-\d.]+)\)/);
      const ox = base ? +base[1] : 0, oy = base ? +base[2] : 0;
      const b = { x: bb.x + ox, y: bb.y + oy, width: bb.width, height: bb.height };
      const W = +svg.getAttribute("width") || svg.viewBox.baseVal.width, H = +svg.getAttribute("height") || svg.viewBox.baseVal.height;
      const dx = b.x < 0 ? -b.x : Math.min(0, W - (b.x + b.width) - 1);
      const dy = b.y + b.height > H - 1 ? Math.max(-b.y, H - 1 - (b.y + b.height)) : (b.y < 0 ? -b.y : 0);
      if (dx || dy) tip.setAttribute("transform", `translate(${ox + dx},${oy + dy})`);
    }
  };
  new MutationObserver(fix).observe(svg, { childList: true, subtree: true });
  return svg;
}

export function color(p) { return (PARTIES[p] || PARTIES.OTHER).color; }
// Text in a party's colour: the same hue, darkened until it reaches 4.5:1 on white (WCAG AA); the marks keep the article colour.
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const darken = (h, f) => "#" + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * f).toString(16).padStart(2, "0")).join("");
export function textColor(p) {
  let c = color(p);
  for (let f = 1; 1.05 / (lum(c) + .05) < 4.5 && f > .3; f -= .05) c = darken(color(p), f - .05);
  return c;
}

export function label(p, lang) {
  const s = PARTIES[p]?.short;
  if (!s) return p;
  return typeof s === "string" ? s : s[lang];
}

export function fullName(p, lang) { return PARTIES[p]?.[lang] ?? label(p, lang); }

// Rounding that does not depend on the binary form of x (17.45 -> 17.5, not 17.4).
export function round(x, digits = 1) {
  const f = 10 ** digits, v = Number(x);
  return Math.round(v * f + Math.sign(v) * 1e-7) / f;
}

// Number with the language's decimal mark and a typographic minus.
export function pct(x, lang, digits = 1) {
  const r = round(x, digits);
  const s = Math.abs(r).toFixed(digits);
  return (r < 0 ? "−" : "") + (lang === "ro" ? s.replace(".", ",") : s);
}

// Signed number (+1,2 / −1,2 / 0,0), from the rounded value.
export function signed(x, lang, digits = 1) {
  const r = round(x, digits);
  return (r > 0 ? "+" : "") + pct(r, lang, digits);
}

// Difference of two numbers as shown (rounded first), so the table adds up.
export function diffShown(a, b, lang, digits = 1) { return signed(round(a, digits) - round(b, digits), lang, digits); }

// "46 de sondaje" in Romanian: "de" after numbers ending in 00 or 20–99.
export function nr(n, s, lang = "ro") {
  if (lang !== "ro") return `${n} ${s}`;
  return `${n}${(n % 100 === 0 && n > 0) || n % 100 >= 20 ? " de" : ""} ${s}`;
}

// Small counts in words (author, 11.12): "cinci firme", "una", "două repere". g = "m" for the masculine forms
// (unul, doi); anything else gives the feminine forms, also used for neuter plurals (două repere).
export function words(n, g = "f", lang = "ro") {
  const RO = ["zero", g === "m" ? "unul" : "una", g === "m" ? "doi" : "două", "trei", "patru", "cinci", "șase", "șapte", "opt", "nouă", "zece"];
  const EN = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  return Number.isInteger(n) && n >= 0 && n <= 10 ? (lang === "en" ? EN : RO)[n] : String(n);
}

// Lower-case only the first letter (method names in a sentence).
// "A", "A și B", "A, B și C" (RO) / "A and B", "A, B and C" (EN)
export function list(a, lang) {
  const and = lang === "en" ? " and " : " și ";
  return a.length > 1 ? a.slice(0, -1).join(", ") + and + a.at(-1) : (a[0] ?? "");
}
export function lcFirst(s) { return s.charAt(0).toLowerCase() + s.slice(1); }

const LOCALE = { ro: "ro-RO", en: "en-GB" };

// One criterion for "the interval includes zero" (Codex S47): the side exported by export_data.R, computed there
// on the unrounded bounds (1 above zero, -1 below, 0 includes zero); the same rule on the shown bounds otherwise.
export function sideOf(r, key = "side", lo = "lo", hi = "hi") {
  const s = r?.[key];
  if (s === 0 || s === 1 || s === -1) return s;
  return r[lo] > 0 ? 1 : r[hi] < 0 ? -1 : 0;
}

// Text alternative of a chart (Codex S45): a title and a description tied to the svg (aria-labelledby and
// aria-describedby, hidden on screen), then "Chart data" in a collapsible block, with a table built from the
// same rows as the chart, so it follows the selection. Whether the block is open is kept across redraws.
const OPEN = {};
let uid = 0;
export function chartBlock(chart, { lang, id, title, desc, cols, rows, note }) {
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const wrap = el("div", "chart-block"), k = ++uid;
  const t = el("p", "visually-hidden", title), d = el("p", "visually-hidden", desc);
  t.id = `chart-title-${id}-${k}`; d.id = `chart-desc-${id}-${k}`;
  const svg = chart.tagName?.toLowerCase() === "svg" ? chart : chart.querySelector?.("svg");
  if (svg) {
    svg.removeAttribute("aria-label");
    svg.setAttribute("role", "img");
    svg.querySelectorAll("[aria-label]").forEach(g => g.removeAttribute("aria-label"));   // Plot labels its inner groups (x-grid, rule…): not for a role="img" chart (audit 4.2)
    svg.setAttribute("aria-labelledby", t.id);
    svg.setAttribute("aria-describedby", d.id);
  }
  wrap.append(t, d, chart);
  if (!cols || !rows) return wrap;
  const det = el("details", "more chart-data");
  det.open = !!OPEN[id];
  det.addEventListener("toggle", () => { OPEN[id] = det.open; });
  det.append(el("summary", null, lang === "en" ? "Chart data" : "Datele graficului"));
  const tw = el("div", "table-wrap"), tb = el("table", "table table-sm ropi-table chart-table");
  const cap = el("caption", "visually-hidden", title);
  const hr = el("tr");
  cols.forEach(c => { const th = el("th", c.num ? "num" : null, c.label); th.scope = "col"; hr.append(th); });
  const thead = el("thead"); thead.append(hr);
  const tbody = el("tbody");
  rows.forEach(r => {
    const tr = el("tr");
    r.forEach((v, i) => { const td = el(i === 0 ? "th" : "td", cols[i].num ? "num" : null, v ?? "–"); if (i === 0) td.scope = "row"; tr.append(td); });
    tbody.append(tr);
  });
  tb.append(cap, thead, tbody); tw.append(tb); det.append(tw);
  if (note) det.append(el("p", "chart-source", note));
  wrap.append(det);
  return wrap;
}

// A message in place of a chart, when there is nothing to draw (Codex S48).
export function emptyState(text) {
  const p = document.createElement("p"); p.className = "empty-state"; p.textContent = text; return p;
}
// The note at the start of a term (X-019): while the current term has few polls (cur.early.show), or none at all
// (cur.no_model: the page shows the election result, there is no estimate yet). Nothing otherwise.
export function termNote(cur, lang) {
  const ro = lang === "ro", none = document.createTextNode("");
  if (!cur?.label || !cur?.election || !(cur.no_model || cur.early?.show)) return none;
  const lab = cur.label.replace("-", "–"), when = date(cur.election, lang);
  const one = (n, sg, pl) => ro ? (n === 1 ? `1 ${sg}` : nr(n, pl)) : `${n} ${n === 1 ? sg : pl}`;
  const txt = cur.no_model
    ? (ro ? `Nu a apărut încă niciun sondaj în legislatura ${lab}. Pagina arată rezultatul alegerilor din ${when}; estimarea pornește de la primul sondaj.`
          : `No poll has been published yet in the ${lab} term. The page shows the result of the election of ${when}; the estimate starts with the first poll.`)
    : (ro ? `Legislatura ${lab} a început la alegerile din ${when}. Estimarea se bazează încă în principal pe rezultatul alegerilor: ${one(cur.early.n_polls, "sondaj", "sondaje")} de la ${one(cur.early.n_firms, "institut", "institute")} până acum.`
          : `The ${lab} term began with the election of ${when}. The estimate still rests mainly on the election result: ${one(cur.early.n_polls, "poll", "polls")} from ${one(cur.early.n_firms, "pollster", "pollsters")} so far.`);
  const div = document.createElement("div"); div.className = "ropi-note"; div.textContent = txt;
  return div;
}

// Line patterns, so the lines differ by more than colour (Codex S45); assigned in the order of the parties shown.
const DASH = [null, "9,4", "2,3", "12,4,2,4", "5,5", "1,3", "16,4", "6,2,2,2"];

export function toDate(d) { return d instanceof Date ? d : new Date(String(d).slice(0, 10) + "T00:00:00Z"); }

export function date(d, lang, opts = { day: "numeric", month: "long", year: "numeric" }) {
  const x = toDate(d);
  return x.toLocaleDateString(LOCALE[lang], { ...opts, timeZone: "UTC" });
}

// Fieldwork period, short: "22–27 oct. 2026", "28 sept.–3 oct. 2026".
export function period(a, b, lang) {
  const A = toDate(a), B = toDate(b);
  const end = date(B, lang, { day: "numeric", month: "short", year: "numeric" });
  if (+A === +B) return end;
  const sameMonth = A.getUTCMonth() === B.getUTCMonth() && A.getUTCFullYear() === B.getUTCFullYear();
  const start = sameMonth ? String(A.getUTCDate())
    : date(A, lang, A.getUTCFullYear() === B.getUTCFullYear() ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" });
  return `${start}–${end}`;
}

const MODES = {
  ro: { cati: "telefon", f2f: "față în față", online: "online", rdr: "telefon (RDD)", "online+cati": "online și telefon" },
  en: { cati: "phone", f2f: "face to face", online: "online", rdr: "phone (RDD)", "online+cati": "online and phone" }
};
export function mode(m, lang) { return MODES[lang][m] ?? m ?? ""; }

// Horizontal chart of the latest estimates: dot = median, bar = interval,
// tick = result of the election that opened the term (none for a party that entered later).
export function estimatesChart(Plot, rows, { lang, width, elLabel, tipLabel, interval = 90, title, id = "estimates", bare = false }) {
  // bare (a term without polls, X-019): only the election result as a dot, no interval and no second mark
  const data = rows.map(r => ({ ...r, election: bare ? null : (r.election ?? null), lab: label(r.party, lang), col: color(r.party) }));
  const order = data.map(d => d.lab);
  const narrow = width < 560, F = fs(narrow);
  const T = lang === "ro"
    ? { x: "Intenția de vot (%)", est: "Estimare", int: `Interval de ${interval}%` }
    : { x: "Vote intention (%)", est: "Estimate", int: `${interval}% interval` };
  const el = tipLabel ?? elLabel ?? (lang === "ro" ? "Alegeri" : "Election");
  const xmax = Math.max(...data.map(d => d.hi), ...data.filter(d => d.election != null).map(d => d.election));
  // Two labels per row, never on the same line: the estimate above the dot (bold),
  // the election result below the tick (grey). Rows are tall enough for both.
  const rowH = 60, off = 19;
  const elec = data.filter(d => d.election != null);
  const halo = { stroke: "white", strokeWidth: 3, paintOrder: "stroke" };
  const ro = lang === "ro";
  const desc = bare
    ? (ro ? `Puncte pentru ${data.length} categorii: rezultatul alegerilor (${el}). ` : `Dots for ${data.length} categories: the election result (${el}). `) +
      data.map(d => `${d.lab} ${pct(d.median, lang)}%`).join("; ") + "."
    : (ro
    ? `Puncte și bare orizontale pentru ${data.length} categorii: estimarea (mediana) și intervalul de credibilitate de ${interval}%${elec.length ? `; o linie verticală marchează rezultatul (${el})` : ""}. `
    : `Dots and horizontal bars for ${data.length} categories: the estimate (median) and the ${interval}% credible interval${elec.length ? `; a vertical line marks the result (${el})` : ""}. `) +
    data.map(d => `${d.lab} ${pct(d.median, lang)}% (${pct(d.lo, lang)}–${pct(d.hi, lang)})${d.election != null ? (ro ? `, rezultat ${pct(d.election, lang)}%` : `, result ${pct(d.election, lang)}%`) : ""}`).join("; ") + ".";
  const svg = polishTips(Plot.plot({
    width, height: rowH * data.length + 56,
    marginLeft: Math.ceil(Math.max(...data.map(d => textW(d.lab, F.small)))) + 18, marginRight: narrow ? 22 : 28, marginTop: 10, marginBottom: 46,
    x: { label: T.x, labelAnchor: "left", labelOffset: 40, domain: [0, xmax + 2], grid: true, nice: true },
    y: { domain: order, label: null, tickSize: 0, padding: 0 },
    style: { fontSize: `${F.small}px` },
    marks: [
      bare ? null : Plot.ruleY(data, { y: "lab", x1: "lo", x2: "hi", stroke: "col", strokeWidth: 14, strokeOpacity: 0.22, strokeLinecap: "round" }),
      Plot.tickX(elec, { y: "lab", x: "election", stroke: "#1b2333", strokeWidth: 2, insetTop: rowH / 2 - 10, insetBottom: rowH / 2 - 10 }),
      Plot.dot(data, { y: "lab", x: "median", fill: "col", r: 7, stroke: "white", strokeWidth: 1.5 }),
      Plot.text(data, { y: "lab", x: "median", text: d => pct(d.median, lang), dy: -off, fontWeight: 700, fontSize: F.big, fill: "#1b2333", ...halo }),
      Plot.text(elec, { y: "lab", x: "election", text: d => pct(d.election, lang), dy: off, fontSize: F.small, fill: "#5b6475", ...halo }),
      Plot.tip(data, Plot.pointerY({
        y: "lab", x: "median", fontSize: F.small,
        title: d => bare ? `${label(d.party, lang)}\n${el}: ${pct(d.median, lang)}%`
                         : `${label(d.party, lang)}\n${T.est}: ${pct(d.median, lang)}%\n${T.int}: ${pct(d.lo, lang)}–${pct(d.hi, lang)}` +
                           (d.election != null ? `\n${el}: ${pct(d.election, lang)}%` : "")
      }))
    ].filter(Boolean)
  }), lang);
  if (bare) return chartBlock(svg, { lang, id, title: title ?? T.x, desc,
    cols: [{ label: ro ? "Partid" : "Party" }, { label: `${el} (%)`, num: true }], rows: data.map(d => [d.lab, pct(d.median, lang)]) });
  return chartBlock(svg, { lang, id, title: title ?? T.x, desc,
    cols: [{ label: ro ? "Partid" : "Party" }, { label: `${T.est} (%)`, num: true }, { label: T.int, num: true },
           ...(elec.length ? [{ label: `${el} (%)`, num: true }] : [])],
    rows: data.map(d => [d.lab, pct(d.median, lang), `${pct(d.lo, lang)}–${pct(d.hi, lang)}`,
                         ...(elec.length ? [d.election == null ? "–" : pct(d.election, lang)] : [])]) });
}

// Weekly estimates with bands; optional poll dots; one tooltip per date listing
// every shown party. Works on copies: the rows are shared between cells.
export function trendChart(Plot, d3, trends, polls, { lang, width, parties, showPolls, height = 440, bands = true, elections = [],
                                                     interval = 90, title, id = "trend" }) {
  const t = trends.filter(d => parties.includes(d.party));
  const p = showPolls ? polls.filter(d => parties.includes(d.party)) : [];
  const ro = lang === "ro";
  if (!t.length) return emptyState(trends.length ? (ro ? "Alegeți cel puțin un partid." : "Choose at least one party.")
                                                 : (ro ? "Nu sunt încă sondaje eligibile în legislatura selectată." : "There are no eligible polls yet in the selected term."));
  const narrow = width < 560, F = fs(narrow);
  const shownP = parties.filter(q => t.some(d => d.party === q));
  const dash = q => DASH[shownP.indexOf(q) % DASH.length];
  const last = d3.max(t, d => d.date);
  const byDate = d3.groups(t, d => +d.date).map(([k, rows]) => ({
    date: new Date(k),
    rows: [...rows].sort((a, b) => b.median - a.median)
  }));
  // about one tick per 90 px, in whole months
  const span = t.length ? (d3.max(t, d => d.date) - d3.min(t, d => d.date)) / (30.44 * 864e5) : 12;
  const step = [1, 2, 3, 4, 6, 12, 24, 48].find(s => span / s <= Math.max(2, Math.floor(width / 90))) ?? 60;
  const fmtTick = d => step >= 12 ? String(d.getUTCFullYear())
    : date(d, lang, narrow ? { month: "short", year: "2-digit" } : { month: "short", year: "numeric" });
  const [t0, t1] = t.length ? d3.extent(t, d => d.date) : [new Date(), new Date()];
  const tickVals = step >= 12
    ? d3.utcYears(d3.utcYear.ceil(t0), t1).filter(d => d.getUTCFullYear() % (step / 12) === 0)
    : d3.utcMonths(d3.utcMonth.ceil(t0), t1).filter(d => d.getUTCMonth() % step === 0);
  const h = narrow ? 360 : height;
  const ymax = Math.max(5, d3.max([...t.map(d => d.hi), ...p.map(d => d.share)]) + 2);
  // end labels: pushed apart so they do not overlap (one line of text apart), kept inside the frame
  const gap = (F.small + 6) * ymax / (h - 51);
  const ends = t.filter(d => +d.date === +last).map(d => ({ ...d })).sort((a, b) => a.median - b.median);
  ends.forEach((d, i) => { d.ly = i ? Math.max(d.median, ends[i - 1].ly + gap) : d.median; });
  const over = ends.length ? ends.at(-1).ly - (ymax - gap / 2) : 0;
  if (over > 0) ends.forEach(d => { d.ly -= over; });
  const first = d3.min(t, d => d.date);
  const endTxt = [...ends].reverse().map(d => `${label(d.party, lang)} ${pct(d.median, lang)}% (${pct(d.lo, lang)}–${pct(d.hi, lang)})`).join("; ");
  const desc = ro
    ? `Grafic cu linii: estimarea săptămânală pentru ${list(shownP.map(q => label(q, lang)), lang)}, de la ${date(first, lang)} la ${date(last, lang)}, cu banda intervalului de credibilitate de ${interval}%${p.length ? ` și ${nr(new Set(p.map(d => d.poll_id)).size, "sondaje")} ca puncte` : ""}; liniile diferă prin culoare și prin model (continuă, întreruptă, punctată). La ${date(last, lang)}: ${endTxt}.`
    : `Line chart: the weekly estimate for ${list(shownP.map(q => label(q, lang)), lang)}, from ${date(first, lang)} to ${date(last, lang)}, with the band of the ${interval}% credible interval${p.length ? ` and ${new Set(p.map(d => d.poll_id)).size} polls as dots` : ""}; the lines differ in colour and pattern (solid, dashed, dotted). On ${date(last, lang)}: ${endTxt}.`;
  const svg = polishTips(Plot.plot({
    width, height: h,
    marginRight: Math.ceil(Math.max(30, ...ends.map(d => textW(label(d.party, lang), F.small, 700)))) + 14, marginLeft: 38, marginTop: 16,
    x: { type: "utc", tickFormat: fmtTick, ticks: tickVals, label: null },
    y: { label: "%", grid: true, domain: [0, ymax], insetBottom: 5 },
    style: { fontSize: `${F.small}px` },
    marks: [
      Plot.ruleX(elections, { x: "date", stroke: "#1b2333", strokeOpacity: 0.35, strokeDasharray: "2,4" }),
      Plot.text(elections, { x: "date", text: "label", frameAnchor: "top", dy: 2, dx: 4, textAnchor: "start", fill: "#5b6475" }),
      bands ? Plot.areaY(t, { x: "date", y1: "lo", y2: "hi", z: d => `${d.party}-${d.term}`, fill: d => color(d.party), fillOpacity: 0.14, curve: "monotone-x" }) : null,
      Plot.dot(p, { x: "date", y: "share", fill: d => color(d.party), r: narrow ? 1.8 : 2.4, fillOpacity: 0.5 }),
      // one mark per party: Plot takes the dash pattern as a constant, not as a channel
      ...shownP.map(q => Plot.lineY(t.filter(d => d.party === q), { x: "date", y: "median", z: d => `${d.party}-${d.term}`, stroke: color(q),
                                                                    strokeWidth: 2.4, strokeDasharray: dash(q), curve: "monotone-x" })),
      Plot.text(ends, { x: "date", y: "ly", text: d => label(d.party, lang), fill: d => textColor(d.party), dx: 6, textAnchor: "start", fontWeight: 700,
                         stroke: "white", strokeWidth: 3, paintOrder: "stroke" }),
      Plot.ruleX(byDate, Plot.pointerX({ x: "date", stroke: "#8a93a6", strokeDasharray: "3,3" })),
      Plot.tip(byDate, Plot.pointerX({
        // no fixed anchor: Plot picks the side that fits, so near the last weeks the tip opens to the left
        x: "date", frameAnchor: "top", preferredAnchor: "top-left", fontSize: F.small,
        title: g => [date(g.date, lang)].concat(g.rows.map(r => `${label(r.party, lang)}  ${pct(r.median, lang)}%  (${pct(r.lo, lang)}–${pct(r.hi, lang)})`)).join("\n")
      }))
    ].filter(Boolean)
  }), lang);
  // chart data: one row per date (the latest first), one column per party: estimate (interval)
  const rows = [...byDate].sort((a, b) => b.date - a.date).map(g => [date(g.date, lang, { day: "numeric", month: "short", year: "numeric" }),
    ...shownP.map(q => { const r = g.rows.find(x => x.party === q); return r ? `${pct(r.median, lang)} (${pct(r.lo, lang)}–${pct(r.hi, lang)})` : "–"; })]);
  return chartBlock(svg, { lang, id, title: title ?? (ro ? "Evoluția intenției de vot" : "Vote intention over time"), desc,
    cols: [{ label: ro ? "Data" : "Date" }, ...shownP.map(q => ({ label: label(q, lang), num: true }))], rows,
    note: ro ? `Estimarea (mediana) și, în paranteză, intervalul de credibilitate de ${interval}%, în procente, o dată pe săptămână. Sondajele sunt în fișierul polls.csv (pagina Date).`
             : `The estimate (median) and, in brackets, the ${interval}% credible interval, in per cent, once a week. The polls are in the file polls.csv (Data page).` });
}

// Table of the latest polls: one row per poll, one column per party (in `parties` order).
export function pollsTable(html, polls, { lang, parties, n = 10 }) {
  const T = lang === "ro"
    ? { firm: "Institut de sondare", field: "Culegere", n: "Eșantion", mode: "Mod", unk: "nespecificat" }
    : { firm: "Pollster", field: "Fieldwork", n: "Sample", mode: "Mode", unk: "not given" };
  const byPoll = new Map();
  for (const r of polls) {
    if (!byPoll.has(r.poll_id)) byPoll.set(r.poll_id, { ...r, shares: {} });
    byPoll.get(r.poll_id).shares[r.party] = r.share;
  }
  const rows = [...byPoll.values()].sort((a, b) => (toDate(b.fieldend) - toDate(a.fieldend)) || (toDate(b.date) - toDate(a.date))).slice(0, n);
  const cols = parties.filter(p => rows.some(r => r.shares[p] != null));
  const firm = f => f === "Unknown" ? T.unk : f;
  return html`<div class="table-wrap"><table class="table table-sm ropi-table polls-table">
<thead><tr><th>${T.firm}</th><th>${T.field}</th><th class="num hide-sm">${T.n}</th><th class="hide-sm">${T.mode}</th>${cols.map(p => html`<th class="num" style="color:${textColor(p)}">${label(p, lang)}</th>`)}</tr></thead>
<tbody>${rows.map(r => html`<tr><td><b>${firm(r.firm)}</b></td><td class="nowrap">${period(r.fieldstart, r.fieldend, lang)}</td>
<td class="num hide-sm">${r.n ? r.n.toLocaleString(lang === "ro" ? "ro-RO" : "en-GB") : "–"}</td><td class="hide-sm">${mode(r.mode, lang)}</td>
${cols.map(p => html`<td class="num">${r.shares[p] == null ? "–" : pct(r.shares[p], lang, Object.values(r.shares).some(v => v != null && !Number.isInteger(v)) ? 1 : 0)}</td>`)}</tr>`)}</tbody></table></div>`;
}

// Chart of the two models (main and with shocks) for one term, daily values: main = solid line and band, with shocks = dashed
// line (same colour) and a lighter band; the events of the term are dotted vertical lines, named in a tooltip (marker at the top).
export function shockChart(Plot, d3, rows, events, { lang, width, parties, height = 480, interval = 90, title, id = "shocks" }) {
  const ro = lang === "ro";
  const t = rows.filter(d => parties.includes(d.party));
  if (!rows.length) return emptyState(ro ? "Modelul cu șocuri nu are încă rezultate pentru această legislatură." : "The shock model has no results yet for this term.");
  if (!t.length) return emptyState(ro ? "Alegeți cel puțin un partid." : "Choose at least one party.");
  const narrow = width < 560, F = fs(narrow), h = narrow ? 360 : height;
  const shownP = parties.filter(q => t.some(d => d.party === q));
  const ymax = Math.max(5, d3.max(t, d => d.hi) + 2);
  const [t0, t1] = d3.extent(t, d => d.date);
  const span = (t1 - t0) / (30.44 * 864e5);
  const step = [1, 2, 3, 4, 6, 12, 24, 48].find(s => span / s <= Math.max(2, Math.floor(width / 90))) ?? 60;
  const fmtTick = d => step >= 12 ? String(d.getUTCFullYear()) : date(d, lang, narrow ? { month: "short", year: "2-digit" } : { month: "short", year: "numeric" });
  const tickVals = step >= 12 ? d3.utcYears(d3.utcYear.ceil(t0), t1).filter(d => d.getUTCFullYear() % (step / 12) === 0)
                              : d3.utcMonths(d3.utcMonth.ceil(t0), t1).filter(d => d.getUTCMonth() % step === 0);
  const mName = m => m === "main" ? (ro ? "model principal" : "main model") : (ro ? "model cu șocuri" : "shock model");
  const byDate = d3.groups(t, d => +d.date).map(([k, rs]) => ({ date: new Date(k), rows: rs }));
  const ev = events.map(e => ({ date: e.date, name: ro ? e.event_ro : e.event, y: ymax }));
  const ends = (m, q) => t.filter(d => d.model === m && d.party === q);
  const svg = polishTips(Plot.plot({
    width, height: h, marginLeft: 38, marginRight: 14, marginTop: 20,
    x: { type: "utc", tickFormat: fmtTick, ticks: tickVals, label: null },
    y: { label: "%", grid: true, domain: [0, ymax], insetBottom: 5 },
    style: { fontSize: `${F.small}px` },
    marks: [
      Plot.ruleX(ev, { x: "date", stroke: "#1b2333", strokeOpacity: 0.45, strokeDasharray: "1,3", strokeWidth: 1.4 }),
      Plot.areaY(t.filter(d => d.model === "main"), { x: "date", y1: "lo", y2: "hi", z: d => d.party, fill: d => color(d.party), fillOpacity: 0.14 }),
      Plot.areaY(t.filter(d => d.model === "shocks"), { x: "date", y1: "lo", y2: "hi", z: d => d.party, fill: d => color(d.party), fillOpacity: 0.07 }),
      ...shownP.map(q => Plot.lineY(ends("main", q), { x: "date", y: "median", stroke: color(q), strokeWidth: 2.4 })),
      ...shownP.map(q => Plot.lineY(ends("shocks", q), { x: "date", y: "median", stroke: color(q), strokeWidth: 2.2, strokeDasharray: "7,4" })),
      Plot.dot(ev, { x: "date", y: "y", symbol: "triangle", rotate: 180, r: 5, fill: "#1b2333", fillOpacity: 0.75, dy: -6 }),
      Plot.tip(ev, Plot.pointer({ x: "date", y: "y", title: d => `${date(d.date, lang)}\n${d.name}`, fontSize: F.small, maxRadius: 24 })),
      Plot.ruleX(byDate, Plot.pointerX({ x: "date", stroke: "#8a93a6", strokeDasharray: "3,3", maxRadius: 18 })),
      Plot.tip(byDate, Plot.pointerX({ x: "date", frameAnchor: "bottom", preferredAnchor: "bottom-left", fontSize: F.small, maxRadius: 18,
        title: g => [date(g.date, lang)].concat(shownP.map(q => {
          const a = g.rows.find(r => r.party === q && r.model === "main"), b = g.rows.find(r => r.party === q && r.model === "shocks");
          return a && b ? `${label(q, lang)}  ${pct(a.median, lang)}% | ${pct(b.median, lang)}%` : null;
        }).filter(Boolean)).join("\n") }))
    ]
  }), lang);
  const last = d3.max(t, d => d.date);
  const endTxt = shownP.map(q => { const a = byDate.find(g => +g.date === +last)?.rows; const x = a?.find(r => r.party === q && r.model === "main"), y = a?.find(r => r.party === q && r.model === "shocks");
    return x && y ? `${label(q, lang)} ${pct(x.median, lang)}% / ${pct(y.median, lang)}%` : null; }).filter(Boolean).join("; ");
  const desc = ro
    ? `Grafic cu linii: estimarea zilnică a modelului principal (linie plină) și a modelului cu șocuri (linie întreruptă) pentru ${list(shownP.map(q => label(q, lang)), lang)}, de la ${date(t0, lang)} la ${date(t1, lang)}, cu benzile intervalului de ${interval}% și ${nr(ev.length, "evenimente")} marcate prin linii verticale punctate. La ${date(last, lang)} (principal / cu șocuri): ${endTxt}.`
    : `Line chart: the daily estimate of the main model (solid line) and of the shock model (dashed line) for ${list(shownP.map(q => label(q, lang)), lang)}, from ${date(t0, lang)} to ${date(t1, lang)}, with ${interval}% interval bands and ${ev.length} events marked by dotted vertical lines. On ${date(last, lang)} (main / shocks): ${endTxt}.`;
  // chart data: the last dates first, one column per party and model
  const cols = [{ label: ro ? "Data" : "Date" }, ...shownP.flatMap(q => ["main", "shocks"].map(m => ({ label: `${label(q, lang)} (${mName(m)})`, num: true })))];
  const tr = [...byDate].sort((a, b) => b.date - a.date).map(g => [date(g.date, lang, { day: "numeric", month: "short", year: "numeric" }),
    ...shownP.flatMap(q => ["main", "shocks"].map(m => { const r = g.rows.find(x => x.party === q && x.model === m); return r ? `${pct(r.median, lang)} (${pct(r.lo, lang)}–${pct(r.hi, lang)})` : "–"; }))]);
  return chartBlock(svg, { lang, id, title: title ?? (ro ? "Modelul principal și modelul cu șocuri" : "Main model and shock model"), desc, cols, rows: tr,
    note: ro ? `Estimarea (mediana) și, în paranteză, intervalul de credibilitate de ${interval}%, în procente, pentru fiecare zi.` : `The estimate (median) and, in brackets, the ${interval}% credible interval, in per cent, for each day.` });
}
