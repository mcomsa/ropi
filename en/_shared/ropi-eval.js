// ROPI site: charts for the evaluation and house-effects pages.
import { color, label, pct, signed } from "./ropi.js";

export const METHODS = {
  model:             { ro: "ROPI",                                   en: "ROPI" },
  model_house_avail: { ro: "ROPI + efectul de casă al institutului", en: "ROPI + the firm's house effect" },
  last_poll:         { ro: "Ultimul sondaj",                          en: "Last poll" },
  last3:             { ro: "Media ultimelor 3 sondaje",               en: "Mean of the last 3 polls" },
  mean30:            { ro: "Media pe 30 de zile",                     en: "30-day mean" },
  wmean30:           { ro: "Media pe 30 de zile, ponderată",          en: "30-day mean, weighted" },
  mean60:            { ro: "Media pe 60 de zile",                     en: "60-day mean" },
  firm_last60:       { ro: "Ultimul sondaj al fiecărui institut",    en: "Last poll of each firm" },
  loess:             { ro: "Regresie locală (loess)",                 en: "Local regression (loess)" }
};
export function method(m, lang) { return METHODS[m]?.[lang] ?? m; }

const ACCENT = "#c8102e", GREY = "#9aa3b2", GREEN = "#1b7f5b";

// Mean absolute error of the tracker and the benchmarks at one election (bars).
export function maeChart(Plot, rows, { lang, width }) {
  const data = rows.map(r => ({ ...r, lab: method(r.estimator, lang), own: r.estimator === "model" }))
                   .sort((a, b) => a.mae - b.mae);
  const narrow = width < 560;
  return Plot.plot({
    width, height: 32 * data.length + 66, marginBottom: 46, marginLeft: narrow ? 150 : 260, marginRight: 50,
    x: { label: lang === "ro" ? "Eroarea absolută medie (puncte procentuale)" : "Mean absolute error (percentage points)",
         labelAnchor: "left", labelOffset: 40, grid: true, nice: true },
    y: { domain: data.map(d => d.lab), label: null, tickSize: 0 },
    style: { fontSize: narrow ? "11px" : "13px" },
    marks: [
      Plot.barX(data, { y: "lab", x: "mae", fill: d => d.own ? ACCENT : "#c9cfd9", insetTop: 6, insetBottom: 6 }),
      Plot.text(data, { y: "lab", x: "mae", text: d => pct(d.mae, lang, 2), dx: 6, textAnchor: "start",
                        fontWeight: d => d.own ? 700 : 400 }),
      Plot.ruleX([0])
    ]
  });
}

// Paired difference tracker − benchmark (negative = tracker better), 90% bootstrap interval.
export function diffChart(Plot, rows, { lang, width }) {
  const data = rows.map(r => ({ ...r, lab: method(r.benchmark, lang),
      verdict: r.hi < 0 ? "better" : r.lo > 0 ? "worse" : "same" }))
    .sort((a, b) => a.mean_diff - b.mean_diff);
  const col = { better: GREEN, worse: ACCENT, same: GREY };
  const V = lang === "ro"
    ? { better: "ROPI e mai bun", worse: "ROPI e mai slab", same: "nu se distinge" }
    : { better: "ROPI is better", worse: "ROPI is worse", same: "not distinguishable" };
  const narrow = width < 560;
  const ext = Math.max(...data.map(d => Math.max(Math.abs(d.lo), Math.abs(d.hi)))) * 1.1;
  return Plot.plot({
    width, height: 36 * data.length + 72, marginBottom: 46, marginLeft: narrow ? 140 : 260, marginRight: narrow ? 16 : 140,
    x: { domain: [-ext, ext], grid: true, labelAnchor: "center", labelOffset: 40,
         label: lang === "ro" ? "← ROPI mai bun · diferența de eroare (puncte) · ROPI mai slab →"
                              : "← ROPI better · difference in error (points) · ROPI worse →" },
    y: { domain: data.map(d => d.lab), label: null, tickSize: 0 },
    style: { fontSize: narrow ? "11px" : "13px" },
    marks: [
      Plot.ruleX([0], { stroke: "#1b2333" }),
      Plot.ruleY(data, { y: "lab", x1: "lo", x2: "hi", stroke: d => col[d.verdict], strokeWidth: 3 }),
      Plot.dot(data, { y: "lab", x: "mean_diff", fill: d => col[d.verdict], r: 6 }),
      narrow ? null : Plot.text(data, { y: "lab", frameAnchor: "right", text: d => V[d.verdict], dx: 136,
                                        textAnchor: "end", fill: d => col[d.verdict], fontWeight: 600 }),
      Plot.tip(data, Plot.pointerY({ y: "lab", x: "mean_diff",
        title: d => `${d.lab}\n${V[d.verdict]}\n${pct(d.mean_diff, lang, 2)} (${pct(d.lo, lang, 2)} … ${pct(d.hi, lang, 2)})` }))
    ].filter(Boolean)
  });
}

// House effects of the firms for one party (pp), 90% interval.
export function houseChart(Plot, rows, { lang, width, party }) {
  const other = lang === "ro" ? "Alte institute" : "Other firms";
  const data = rows.filter(d => d.party === party)
    .map(d => ({ ...d, lab: d.company === "Other" ? other : d.company,
                 verdict: d.lo > 0 ? "up" : d.hi < 0 ? "down" : "same" }))
    .sort((a, b) => b.median - a.median);
  const c = color(party);
  const ext = Math.max(2, ...data.map(d => Math.max(Math.abs(d.lo), Math.abs(d.hi)))) * 1.1;
  const narrow = width < 560;
  const P = lang === "ro" ? "sondaje" : "polls";
  return Plot.plot({
    width, height: 40 * data.length + 72, marginBottom: 46, marginLeft: narrow ? 92 : 120, marginRight: narrow ? 56 : 84,
    x: { domain: [-ext, ext], grid: true, labelAnchor: "center", labelOffset: 40,
         label: lang === "ro" ? "← dă mai puțin · puncte procentuale · dă mai mult →" : "← gives less · percentage points · gives more →",
         tickFormat: d => (d > 0 ? "+" : "") + pct(d, lang, 0) },
    y: { domain: data.map(d => d.lab), label: null, tickSize: 0 },
    style: { fontSize: narrow ? "11px" : "13px" },
    marks: [
      Plot.ruleX([0], { stroke: "#1b2333" }),
      Plot.ruleY(data, { y: "lab", x1: "lo", x2: "hi", stroke: d => d.verdict === "same" ? GREY : c,
                         strokeWidth: 10, strokeOpacity: 0.3, strokeLinecap: "round" }),
      Plot.dot(data, { y: "lab", x: "median", fill: d => d.verdict === "same" ? GREY : c, r: 6, stroke: "white" }),
      Plot.text(data, { y: "lab", frameAnchor: "right", text: d => `${d.polls} ${P}`, dx: narrow ? 52 : 80,
                        textAnchor: "end", fill: "#5b6475", fontSize: 11 }),
      Plot.tip(data, Plot.pointerY({ y: "lab", x: "median",
        title: d => `${d.lab} · ${label(party, lang)}\n${signed(d.median, lang)} (${signed(d.lo, lang)} … ${signed(d.hi, lang)})\n${d.polls} ${P}` }))
    ]
  });
}
