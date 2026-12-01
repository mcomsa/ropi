// ROPI site: charts for the evaluation and house-effects pages.
import { color, textColor, label, pct, signed } from "./ropi.js";

export const METHODS = {
  model:             { ro: "ROPI (estimarea publicată)",             en: "ROPI (published estimate)" },
  model_house_avail: { ro: "ROPI ajustat pentru firma sondajului", en: "ROPI adjusted for the poll's pollster" },
  last_poll:         { ro: "Ultimul sondaj",                          en: "Last poll" },
  last3:             { ro: "Media ultimelor 3 sondaje",               en: "Mean of the last 3 polls" },
  mean30:            { ro: "Media pe 30 de zile",                     en: "30-day mean" },
  wmean30:           { ro: "Media pe 30 de zile, ponderată cu răspunsurile valide", en: "30-day mean, weighted by valid answers" },
  mean60:            { ro: "Media pe 60 de zile",                     en: "60-day mean" },
  firm_last60:       { ro: "Media ultimelor sondaje ale firmelor (60 de zile)", en: "Mean of each pollster's last poll (60 days)" },
  mean60_firm:       { ro: "Media pe 60 de zile + abaterea firmei", en: "60-day mean + the pollster's offset" },
  loess:             { ro: "Regresie locală (loess)",                 en: "Local regression (loess)" },
  ewma:              { ro: "Media ponderată exponențial (EWMA, 14 zile)", en: "Exponentially weighted mean (EWMA, 14 days)" }
};
export function method(m, lang) { return METHODS[m]?.[lang] ?? m; }
// left margin wide enough for the longest method name (about 7 px per character at 13 px)
const labelMargin = labs => Math.min(380, 24 + 7 * Math.max(...labs.map(l => l.length)));

const ACCENT = "#c8102e", GREY = "#9aa3b2", GREY_TEXT = "#6b7385", GREEN = "#1b7f5b";

// Mean absolute error of the tracker and the benchmarks at one election (bars).
export function maeChart(Plot, rows, { lang, width }) {
  const data = rows.map(r => ({ ...r, lab: method(r.estimator, lang), own: r.estimator === "model" }))
                   .sort((a, b) => a.mae - b.mae);
  const narrow = width < 560;
  // on a narrow screen the method names go above the bars, so they are not cut
  return Plot.plot({
    width, height: (narrow ? 48 : 32) * data.length + 66, marginBottom: 46, marginLeft: narrow ? 8 : labelMargin(data.map(d => d.lab)), marginRight: 50,
    marginTop: narrow ? 16 : 20,
    x: { label: lang === "ro" ? "Eroarea absolută medie (puncte procentuale)" : "Mean absolute error (percentage points)",
         labelAnchor: "left", labelOffset: 40, grid: true, nice: true, tickFormat: d => pct(d, lang, 1) },
    y: { domain: data.map(d => d.lab), label: null, tickSize: 0, axis: narrow ? null : "left", paddingInner: narrow ? 0.45 : 0.1 },
    style: { fontSize: narrow ? "11.5px" : "13px" },
    marks: [
      Plot.barX(data, { y: "lab", x: "mae", fill: d => d.own ? ACCENT : "#c9cfd9", insetTop: narrow ? 0 : 6, insetBottom: narrow ? 0 : 6 }),
      narrow ? Plot.text(data, { y: "lab", text: "lab", frameAnchor: "left", dy: -19, textAnchor: "start",
                                 fontWeight: d => d.own ? 700 : 400 }) : null,
      Plot.text(data, { y: "lab", x: "mae", text: d => pct(d.mae, lang, 1), dx: 6, textAnchor: "start",
                        fontWeight: d => d.own ? 700 : 400 }),
      Plot.ruleX([0])
    ].filter(Boolean)
  });
}

// Paired difference tracker − benchmark (negative = tracker better), 90% bootstrap interval.
export function diffChart(Plot, rows, { lang, width }) {
  const data = rows.map(r => ({ ...r, lab: method(r.benchmark, lang),
      verdict: r.hi < 0 ? "better" : r.lo > 0 ? "worse" : "same" }))
    .sort((a, b) => a.mean_diff - b.mean_diff);
  const col = { better: GREEN, worse: ACCENT, same: GREY_TEXT };
  const V = lang === "ro"
    ? { better: "✓ ROPI e mai bun", worse: "✗ ROPI e mai slab", same: "– nu se distinge" }
    : { better: "✓ ROPI is better", worse: "✗ ROPI is worse", same: "– not distinguishable" };
  const narrow = width < 560;
  const ext = Math.max(...data.map(d => Math.max(Math.abs(d.lo), Math.abs(d.hi)))) * 1.1;
  return Plot.plot({
    width, height: (narrow ? 50 : 36) * data.length + 72, marginBottom: 46, marginLeft: narrow ? 8 : labelMargin(data.map(d => d.lab)), marginRight: narrow ? 8 : 160,
    marginTop: narrow ? 18 : 20,
    x: { domain: [-ext, ext], grid: true, labelAnchor: "center", labelOffset: 40, tickFormat: d => pct(d, lang, 1),
         label: narrow ? (lang === "ro" ? "← ROPI mai bun · diferența (puncte) · mai slab →" : "← ROPI better · difference (points) · worse →")
                       : (lang === "ro" ? "← ROPI mai bun · diferența de eroare (puncte) · ROPI mai slab →"
                                        : "← ROPI better · difference in error (points) · ROPI worse →") },
    y: { domain: data.map(d => d.lab), label: null, tickSize: 0, axis: narrow ? null : "left" },
    style: { fontSize: narrow ? "11.5px" : "13px" },
    marks: [
      Plot.ruleX([0], { stroke: "#1b2333" }),
      Plot.ruleY(data, { y: "lab", x1: "lo", x2: "hi", stroke: d => col[d.verdict], strokeWidth: 3 }),
      Plot.dot(data, { y: "lab", x: "mean_diff", fill: d => col[d.verdict], r: 6 }),
      narrow ? Plot.text(data, { y: "lab", text: "lab", frameAnchor: "left", dy: -15, textAnchor: "start" }) : null,
      Plot.text(data, { y: "lab", frameAnchor: "right", text: d => V[d.verdict], dx: narrow ? 0 : 156, dy: narrow ? 14 : 0,
                        textAnchor: "end", fill: d => col[d.verdict], fontWeight: 600 }),
      Plot.tip(data, Plot.pointerY({ y: "lab", x: "mean_diff",
        title: d => `${d.lab}
${V[d.verdict]}
${pct(d.mean_diff, lang, 2)} (${pct(d.lo, lang, 2)} … ${pct(d.hi, lang, 2)})` }))
    ].filter(Boolean)
  });
}

// House effects of the firms for one party (pp), 90% interval.
export function houseChart(Plot, rows, { lang, width, party }) {
  const other = lang === "ro" ? "Alte firme" : "Other pollsters";
  const data = rows.filter(d => d.party === party)
    .map(d => ({ ...d, lab: d.company === "Other" ? other : d.company,
                 verdict: d.lo > 0 ? "up" : d.hi < 0 ? "down" : "same" }))
    .sort((a, b) => b.median - a.median);
  const c = color(party);
  const ext = Math.max(2, ...data.map(d => Math.max(Math.abs(d.lo), Math.abs(d.hi)))) * 1.1;
  const narrow = width < 560;
  const P = lang === "ro" ? "sondaje" : "polls";
  const VH = lang === "ro"
    ? { up: "dă mai mult decât media", down: "dă mai puțin decât media", same: "nu se distinge de medie" }
    : { up: "gives more than the average", down: "gives less than the average", same: "not distinguishable from the average" };
  return Plot.plot({
    width, height: 40 * data.length + 72, marginBottom: 46, marginLeft: narrow ? 92 : 120, marginRight: narrow ? 56 : 84,
    x: { domain: [-ext, ext], grid: true, labelAnchor: "center", labelOffset: 40,
         label: lang === "ro" ? (narrow ? "← mai puțin · puncte · mai mult →" : "← dă mai puțin · puncte procentuale · dă mai mult →")
                            : (narrow ? "← less · points · more →" : "← gives less · percentage points · gives more →"),
         tickFormat: d => signed(d, lang, 0) },
    y: { domain: data.map(d => d.lab), label: null, tickSize: 0 },
    style: { fontSize: narrow ? "11px" : "13px" },
    marks: [
      Plot.ruleX([0], { stroke: "#1b2333" }),
      Plot.ruleY(data, { y: "lab", x1: "lo", x2: "hi", stroke: d => d.verdict === "same" ? GREY : c,
                         strokeWidth: 10, strokeOpacity: 0.3, strokeLinecap: "round" }),
      Plot.dot(data, { y: "lab", x: "median", fill: d => d.verdict === "same" ? GREY : c, r: 6, stroke: "white" }),
      Plot.text(data, { y: "lab", frameAnchor: "right", text: d => `${d.verdict === "same" ? "" : "● "}${d.polls} ${P}`, dx: narrow ? 52 : 80,
                        textAnchor: "end", fill: "#5b6475", fontSize: 11 }),
      Plot.tip(data, Plot.pointerY({ y: "lab", x: "median",
        title: d => `${d.lab} · ${label(party, lang)}\n${signed(d.median, lang)} (${signed(d.lo, lang)} … ${signed(d.hi, lang)})\n${VH[d.verdict]}\n${d.polls} ${P}` }))
    ]
  });
}
