// ROPI site: party settings, text helpers and charts shared by the RO and EN pages.
// The pages import this module from OJS cells and pass in Plot and d3, so the
// module has no dependencies of its own.

export const PARTIES = {
  AUR:   { color: "#8C6A0F", ro: "Alianța pentru Unirea Românilor", en: "Alliance for the Union of Romanians" },
  PSD:   { color: "#D62828", ro: "Partidul Social Democrat",        en: "Social Democratic Party" },
  PNL:   { color: "#E9B308", ro: "Partidul Național Liberal",       en: "National Liberal Party" },
  USR:   { color: "#1E88E5", ro: "Uniunea Salvați România",         en: "Save Romania Union" },
  USRPLUS: { color: "#1E88E5", ro: "Alianța USR PLUS",              en: "USR PLUS Alliance", short: "USR PLUS" },
  UDMR:  { color: "#2E7D32", ro: "Uniunea Democrată Maghiară din România", en: "Democratic Alliance of Hungarians in Romania" },
  SOSRO: { color: "#7B1E3B", ro: "S.O.S. România",                 en: "S.O.S. Romania", short: "SOS" },
  POT:   { color: "#F57C00", ro: "Partidul Oamenilor Tineri",       en: "Party of Young People" },
  PMP:   { color: "#6A3D9A", ro: "Partidul Mișcarea Populară",      en: "People's Movement Party" },
  PMPFD: { color: "#6A3D9A", short: "PMP–FD" },
  PRORO: { color: "#C2185B", ro: "PRO România",                     en: "PRO Romania", short: "PRO" },
  OTHER: { color: "#9E9E9E", ro: "Alte partide",                    en: "Other parties", short: { ro: "Alții", en: "Others" } }
};

export function color(p) { return (PARTIES[p] || PARTIES.OTHER).color; }

export function label(p, lang) {
  const s = PARTIES[p]?.short;
  if (!s) return p;
  return typeof s === "string" ? s : s[lang];
}

export function fullName(p, lang) { return PARTIES[p]?.[lang] ?? p; }

export function pct(x, lang, digits = 1) {
  const s = Number(x).toFixed(digits);
  return lang === "ro" ? s.replace(".", ",") : s;
}

export function signed(x, lang, digits = 1) {
  const v = Number(x);
  const s = pct(Math.abs(v), lang, digits);
  return v > 0.05 ? `+${s}` : v < -0.05 ? `−${s}` : (lang === "ro" ? "0,0" : "0.0");
}

const LOCALE = { ro: "ro-RO", en: "en-GB" };

export function date(d, lang, opts = { day: "numeric", month: "long", year: "numeric" }) {
  const x = d instanceof Date ? d : new Date(d + "T00:00:00Z");
  return x.toLocaleDateString(LOCALE[lang], { ...opts, timeZone: "UTC" });
}

// Horizontal chart of the latest estimates: dot = median, bar = 90% interval,
// tick = result of the election that opened the term.
export function estimatesChart(Plot, rows, { lang, width, tickLabel = null }) {
  const data = rows.map(r => ({ ...r, lab: label(r.party, lang), col: color(r.party) }));
  const order = data.map(d => d.lab);
  const narrow = width < 560;
  const T = lang === "ro"
    ? { x: "Intenția de vot (%)", est: "Estimare", int: "Interval de 90%", el: "Alegerile din 2024" }
    : { x: "Vote intention (%)", est: "Estimate", int: "90% interval", el: "2024 election" };
  if (tickLabel) T.el = tickLabel;
  return Plot.plot({
    width, height: 44 * data.length + 66,
    marginLeft: narrow ? 52 : 64, marginRight: narrow ? 46 : 60, marginTop: 10, marginBottom: 46,
    x: { label: T.x, labelAnchor: "left", labelOffset: 40, domain: [0, Math.max(...data.map(d => d.hi), ...data.map(d => d.election)) + 4], grid: true, nice: true },
    y: { domain: order, label: null, tickSize: 0 },
    style: { fontSize: narrow ? "12px" : "13px" },
    marks: [
      Plot.ruleY(data, { y: "lab", x1: "lo", x2: "hi", stroke: "col", strokeWidth: 14, strokeOpacity: 0.22, strokeLinecap: "round" }),
      Plot.tickX(data, { y: "lab", x: "election", stroke: "#1b2333", strokeWidth: 2, inset: 9 }),
      Plot.dot(data, { y: "lab", x: "median", fill: "col", r: 7, stroke: "white", strokeWidth: 1.5 }),
      Plot.text(data, { y: "lab", x: d => Math.max(d.hi, d.election), text: d => pct(d.median, lang), dx: 10, textAnchor: "start", fontWeight: 600, fontSize: narrow ? 12 : 14 }),
      Plot.tip(data, Plot.pointerY({
        y: "lab", x: "median",
        title: d => `${fullName(d.party, lang)}\n${T.est}: ${pct(d.median, lang)}%\n${T.int}: ${pct(d.lo, lang)}–${pct(d.hi, lang)}\n${T.el}: ${pct(d.election, lang)}%`
      }))
    ]
  });
}

// Weekly estimates with 90% bands; optional poll dots; one tooltip per date
// listing every shown party.
export function trendChart(Plot, d3, trends, polls, { lang, width, parties, showPolls, height = 440, bands = true, elections = [] }) {
  const t = trends.filter(d => parties.includes(d.party));
  const p = showPolls ? polls.filter(d => parties.includes(d.party)) : [];
  const narrow = width < 560;
  const last = d3.max(t, d => d.date);
  const ends = t.filter(d => +d.date === +last);
  const byDate = d3.groups(t, d => +d.date).map(([k, rows]) => ({
    date: new Date(k),
    rows: rows.sort((a, b) => b.median - a.median)
  }));
  const fmtTick = d => date(d, lang, narrow ? { month: "short", year: "2-digit" } : { month: "short", year: "numeric" });
  const h = narrow ? 360 : height;
  const ymax = Math.max(5, d3.max([...t.map(d => d.hi), ...p.map(d => d.share)]) + 2);
  // end labels: push apart so they do not overlap (min 14 px)
  const gap = 14 * ymax / (h - 46);
  ends.sort((a, b) => a.median - b.median);
  ends.forEach((d, i) => { d.ly = i ? Math.max(d.median, ends[i - 1].ly + gap) : d.median; });
  return Plot.plot({
    width, height: h,
    marginRight: narrow ? 40 : 56, marginLeft: 36, marginTop: 16,
    x: { type: "utc", tickFormat: fmtTick, ticks: narrow ? 4 : 8, label: null },
    y: { label: "%", grid: true, domain: [0, ymax] },
    style: { fontSize: narrow ? "11px" : "12.5px" },
    marks: [
      Plot.ruleX(elections, { x: "date", stroke: "#1b2333", strokeOpacity: 0.35, strokeDasharray: "2,4" }),
      Plot.text(elections, { x: "date", text: "label", frameAnchor: "top", dy: 2, dx: 4, textAnchor: "start", fill: "#5b6475", fontSize: 11 }),
      bands ? Plot.areaY(t, { x: "date", y1: "lo", y2: "hi", z: d => `${d.party}-${d.term}`, fill: d => color(d.party), fillOpacity: 0.14, curve: "monotone-x" }) : null,
      Plot.dot(p, { x: "date", y: "share", fill: d => color(d.party), r: narrow ? 1.8 : 2.4, fillOpacity: 0.5 }),
      Plot.lineY(t, { x: "date", y: "median", z: d => `${d.party}-${d.term}`, stroke: d => color(d.party), strokeWidth: 2.4, curve: "monotone-x" }),
      Plot.text(ends, { x: "date", y: "ly", text: d => label(d.party, lang), fill: d => color(d.party), dx: 6, textAnchor: "start", fontWeight: 700 }),
      Plot.ruleX(byDate, Plot.pointerX({ x: "date", stroke: "#8a93a6", strokeDasharray: "3,3" })),
      Plot.tip(byDate, Plot.pointerX({
        x: "date", frameAnchor: "top-left", anchor: "top-left",
        title: g => [date(g.date, lang)].concat(g.rows.map(r => `${label(r.party, lang)}  ${pct(r.median, lang)}  (${pct(r.lo, lang)}–${pct(r.hi, lang)})`)).join("\n")
      }))
    ].filter(Boolean)
  });
}
