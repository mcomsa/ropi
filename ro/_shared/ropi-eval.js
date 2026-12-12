// ROPI site: charts for the evaluation and house-effects pages.
import { color, label, pct, signed, fs, textW, polishTips, sideOf, chartBlock } from "./ropi.js";

export const METHODS = {
  model:             { ro: "ROPI",                                    en: "ROPI" },
  model_house_avail: { ro: "ROPI ajustat pentru efectul de institut",   en: "ROPI adjusted for the house effect" },
  last_poll:         { ro: "Ultimul sondaj",                          en: "Last poll" },
  last3:             { ro: "Media ultimelor trei sondaje",            en: "Mean of the last three polls" },
  mean30:            { ro: "Media pe 30 de zile",                     en: "30-day mean" },
  wmean30:           { ro: "Media ponderată pe 30 de zile",           en: "Weighted 30-day mean" },
  mean60:            { ro: "Media pe 60 de zile",                     en: "60-day mean" },
  firm_last60:       { ro: "Media ultimelor sondaje ale institutelor (60 de zile)", en: "Mean of each pollster's last poll (60 days)" },
  mean60_firm:       { ro: "Media pe 60 de zile + abaterea institutului", en: "60-day mean + the pollster's offset" },
  firm_persist:      { ro: "Ultimul sondaj al aceluiași institut",    en: "Latest poll by the same pollster" },
  loess:             { ro: "Regresie locală (loess)",                 en: "Local regression (loess)" },
  ewma:              { ro: "Media ponderată exponențial (EWMA)",     en: "Exponentially weighted mean (EWMA)" }
};
// h: the EWMA half-life in days (meta.rules.ewma_halflife), written into the EWMA label when given
export function method(m, lang, h) {
  const s = METHODS[m]?.[lang] ?? m;
  return m === "ewma" && h ? s.replace("(EWMA)", lang === "ro" ? `(EWMA, ${h} zile)` : `(EWMA, ${h} days)`) : s;
}
// left margin wide enough for the longest method name, measured in the site font
const labelMargin = (labs, size) => Math.ceil(Math.max(...labs.map(l => textW(l, size, 700)))) + 16;

// evenly spaced numbers from a to b (inclusive), without d3
const d3range = (a, b, s) => Array.from({ length: Math.floor((b - a) / s) + 1 }, (_, i) => a + i * s);

const ACCENT = "#c8102e", GREY = "#9aa3b2", GREY_TEXT = "#6b7385", GREEN = "#1b7f5b";

// Mean absolute error of the tracker and the benchmarks at one election (bars).
export function maeChart(Plot, rows, { lang, width, ewma, title, id = "mae" }) {
  const data = rows.map(r => ({ ...r, lab: method(r.estimator, lang, ewma), own: r.estimator === "model" }))
                   .sort((a, b) => a.mae - b.mae);
  const narrow = width < 560, F = fs(narrow);
  const ro = lang === "ro", E = ro ? "Eroarea absolută medie" : "Mean absolute error";
  const desc = (ro ? `Bare orizontale: eroarea absolută medie a ${data.length} metode, în puncte procentuale, de la cea mai mică la cea mai mare; ROPI e bara roșie. `
                   : `Horizontal bars: the mean absolute error of ${data.length} methods, in percentage points, from the smallest to the largest; ROPI is the red bar. `) +
    data.map(d => `${d.lab} ${pct(d.mae, lang, 2)}`).join("; ") + ".";
  // on a narrow screen the method names go above the bars, so they are not cut
  const svg = polishTips(Plot.plot({
    width, height: (narrow ? 66 : 34) * data.length + 66, marginBottom: 46, marginLeft: narrow ? 14 : labelMargin(data.map(d => d.lab), F.small), marginRight: 56,
    marginTop: narrow ? 40 : 20,
    x: { label: narrow ? (lang === "ro" ? "Eroarea absolută medie (pp)" : "Mean absolute error (pp)")
                       : (lang === "ro" ? "Eroarea absolută medie (puncte procentuale)" : "Mean absolute error (percentage points)"),
         labelAnchor: "left", labelOffset: 40, grid: true, nice: true, tickFormat: d => pct(d, lang, 1) },
    y: { domain: data.map(d => d.lab), label: null, tickSize: 0, axis: narrow ? null : "left", paddingInner: narrow ? 0.5 : 0.1 },
    style: { fontSize: `${F.small}px` },
    marks: [
      Plot.barX(data, { y: "lab", x: "mae", fill: d => d.own ? ACCENT : "#c9cfd9", insetTop: 6, insetBottom: 6 }),
      // on a narrow screen the name goes above the bar, on two lines if needed
      narrow ? Plot.text(data, { y: "lab", text: "lab", frameAnchor: "left", dy: -17, lineAnchor: "bottom", textAnchor: "start",
                                 lineWidth: (width - 40) / F.small,
                                 fontWeight: d => d.own ? 700 : 400 }) : null,
      Plot.text(data, { y: "lab", x: "mae", text: d => pct(d.mae, lang, 1), dx: 6, textAnchor: "start",
                        fontWeight: d => d.own ? 700 : 400 }),
      Plot.ruleX([0]),
      Plot.tip(data, Plot.pointerY({ y: "lab", x: "mae", fontSize: F.small,
        title: d => `${d.lab}\n${lang === "ro" ? "Eroarea absolută medie" : "Mean absolute error"}: ${pct(d.mae, lang, 2)} ${lang === "ro" ? "puncte procentuale" : "percentage points"}` }))
    ].filter(Boolean)
  }), lang);
  return chartBlock(svg, { lang, id, title: title ?? E, desc,
    cols: [{ label: ro ? "Metoda" : "Method" }, { label: `${E} (pp)`, num: true }],
    rows: data.map(d => [d.lab, pct(d.mae, lang, 2)]) });
}

// Paired difference tracker − benchmark (negative = tracker better), 90% bootstrap interval.
export function diffChart(Plot, rows, { lang, width, ewma, interval = 90, title, id = "diff" }) {
  const data = rows.map(r => ({ ...r, lab: method(r.benchmark, lang, ewma),
      verdict: ({ "-1": "better", "1": "worse", "0": "same" })[sideOf(r)] }))
    .sort((a, b) => a.mean_diff - b.mean_diff);
  const col = { better: GREEN, worse: ACCENT, same: GREY_TEXT };
  const V = lang === "ro"
    ? { better: "✓ ROPI e mai bun", worse: "✗ ROPI e mai slab", same: "– nu se distinge" }
    : { better: "✓ ROPI is better", worse: "✗ ROPI is worse", same: "– not distinguishable" };
  const narrow = width < 560, F = fs(narrow);
  const ext = Math.max(...data.map(d => Math.max(Math.abs(d.lo), Math.abs(d.hi)))) * 1.1;
  const vW = Math.ceil(Math.max(...Object.values(V).map(v => textW(v, F.small, 600)))) + 12;
  const ro = lang === "ro", D = ro ? "Diferența erorilor (pp)" : "Difference in errors (pp)";
  const desc = (ro ? `Puncte cu bare orizontale: diferența dintre eroarea ROPI și eroarea fiecăruia dintre cele ${data.length} repere, cu intervalul de ${interval}%; o valoare negativă înseamnă că ROPI e mai aproape. `
                   : `Dots with horizontal bars: the difference between the error of ROPI and that of each of the ${data.length} benchmarks, with the ${interval}% interval; a negative value means ROPI is closer. `) +
    data.map(d => `${d.lab}: ${pct(d.mean_diff, lang, 3)} (${pct(d.lo, lang, 3)} … ${pct(d.hi, lang, 3)}), ${V[d.verdict].slice(2)}`).join("; ") + ".";
  const svg = polishTips(Plot.plot({
    width, height: (narrow ? 74 : 38) * data.length + 72, marginBottom: 46, marginLeft: narrow ? 14 : labelMargin(data.map(d => d.lab), F.small), marginRight: narrow ? 8 : vW + 8,
    marginTop: narrow ? 40 : 20,
    x: { domain: [-ext, ext], grid: true, labelAnchor: "center", labelOffset: 40, tickFormat: d => pct(d, lang, 1),
         label: narrow ? (lang === "ro" ? "← ROPI mai bun · pp · mai slab →" : "← ROPI better · pp · worse →")
                       : (lang === "ro" ? "← ROPI mai bun · diferența de eroare (puncte) · ROPI mai slab →"
                                        : "← ROPI better · difference in error (points) · ROPI worse →") },
    y: { domain: data.map(d => d.lab), label: null, tickSize: 0, axis: narrow ? null : "left" },
    style: { fontSize: `${F.small}px` },
    marks: [
      Plot.ruleX([0], { stroke: "#1b2333" }),
      Plot.ruleY(data, { y: "lab", x1: "lo", x2: "hi", stroke: d => col[d.verdict], strokeWidth: 3 }),
      Plot.dot(data, { y: "lab", x: "mean_diff", fill: d => col[d.verdict], r: 6 }),
      narrow ? Plot.text(data, { y: "lab", text: "lab", frameAnchor: "left", dy: -12, lineAnchor: "bottom", textAnchor: "start",
                                 lineWidth: (width - 40) / F.small, stroke: "white", strokeWidth: 6, strokeLinejoin: "round", paintOrder: "stroke" }) : null,
      Plot.text(data, { y: "lab", frameAnchor: "right", text: d => V[d.verdict], dx: narrow ? 0 : vW + 4, dy: narrow ? 15 : 0,
                        textAnchor: "end", fill: d => col[d.verdict], fontWeight: 600 }),
      Plot.tip(data, Plot.pointerY({ y: "lab", x: "mean_diff", fontSize: F.small,
        title: d => `${d.lab}
${V[d.verdict]}
${lang === "ro" ? "Diferența erorilor (pp)" : "Difference in errors (pp)"}: ${pct(d.mean_diff, lang, 3)} (${pct(d.lo, lang, 3)} … ${pct(d.hi, lang, 3)})` }))
    ].filter(Boolean)
  }), lang);
  return chartBlock(svg, { lang, id, title: title ?? D, desc,
    cols: [{ label: ro ? "Reperul" : "Benchmark" }, { label: D, num: true }, { label: ro ? `Interval de ${interval}%` : `${interval}% interval`, num: true },
           { label: ro ? "Verdict" : "Verdict" }],
    rows: data.map(d => [d.lab, pct(d.mean_diff, lang, 3), `${pct(d.lo, lang, 3)} … ${pct(d.hi, lang, 3)}`, V[d.verdict].slice(2)]) });
}

// House effects of the firms for one party (pp), 90% interval.
export function houseChart(Plot, rows, { lang, width, party, interval = 90, title, id = "house" }) {
  const other = lang === "ro" ? "Alte institute" : "Other pollsters";
  const data = rows.filter(d => d.party === party)
    .map(d => ({ ...d, lab: d.company === "Other" ? other : d.company,
                 verdict: ({ "1": "up", "-1": "down", "0": "same" })[sideOf(d)] }))
    .sort((a, b) => b.median - a.median);
  const c = color(party);
  const ext = Math.max(2, ...data.map(d => Math.max(Math.abs(d.lo), Math.abs(d.hi)))) * 1.1;
  const narrow = width < 560, F = fs(narrow);
  const P = lang === "ro" ? "sondaje" : "polls";
  // whole-point ticks on both sides of zero, so a narrow chart never shows zero alone
  const k = Math.floor(ext), step = Math.max(1, Math.ceil(k / (narrow ? 2 : 4)));
  const ticks = d3range(-Math.floor(k / step) * step, k + 1e-9, step);
  const countW = Math.ceil(Math.max(...data.map(d => textW(`${d.polls} ${P}`, F.small)))) + 16;   // right margin: the number of polls, clear of the bars
  const halo = { stroke: "white", strokeWidth: 6, strokeLinejoin: "round", paintOrder: "stroke" };
  const VH = lang === "ro"
    ? { up: "dă mai mult decât media", down: "dă mai puțin decât media", same: "nu se distinge de medie" }
    : { up: "gives more than the average", down: "gives less than the average", same: "not distinguishable from the average" };
  const ro = lang === "ro", EF = ro ? "Efectul de institut (pp)" : "House effect (pp)";
  const desc = (ro ? `Puncte cu bare orizontale: efectul de institut pentru ${label(party, lang)}, la ${data.length} institute sau grupuri de institute, în puncte procentuale față de media institutelor, cu intervalul de credibilitate de ${interval}%. `
                   : `Dots with horizontal bars: the house effect for ${label(party, lang)} of ${data.length} pollsters or groups of pollsters, in percentage points from the average of the pollsters, with the ${interval}% credible interval. `) +
    data.map(d => `${d.lab} ${signed(d.median, lang)} (${signed(d.lo, lang)} … ${signed(d.hi, lang)}), ${VH[d.verdict]}`).join("; ") + ".";
  const svg = polishTips(Plot.plot({
    width, height: 52 * data.length + 72, marginBottom: 46, marginLeft: Math.ceil(Math.max(...data.map(d => textW(d.lab, F.small)))) + 14, marginRight: countW,
    x: { domain: [-ext, ext], grid: true, labelAnchor: "center", labelOffset: 40, ticks,
         label: lang === "ro" ? (narrow ? "← mai puțin · puncte · mai mult →" : "← dă mai puțin · puncte procentuale · dă mai mult →")
                            : (narrow ? "← less · points · more →" : "← gives less · percentage points · gives more →"),
         tickFormat: d => signed(d, lang, 0) },
    y: { domain: data.map(d => d.lab), label: null, tickSize: 0 },
    style: { fontSize: `${F.small}px` },
    marks: [
      Plot.ruleX([0], { stroke: "#1b2333" }),
      Plot.ruleY(data, { y: "lab", x1: "lo", x2: "hi", stroke: d => d.verdict === "same" ? GREY : c,
                         strokeWidth: 10, strokeOpacity: 0.3, strokeLinecap: "round" }),
      Plot.dot(data, { y: "lab", x: "median", fill: d => d.verdict === "same" ? GREY : c, r: 6, stroke: "white" }),
      // the effect, in points, above the dot (author, 11.12)
      Plot.text(data, { y: "lab", x: "median", text: d => signed(d.median, lang), dy: -15, fontWeight: 700, fontSize: F.big,
                        fill: d => d.verdict === "same" ? GREY_TEXT : "#1b2333", ...halo }),
      Plot.text(data, { y: "lab", frameAnchor: "right", text: d => `${d.polls} ${P}`, dx: countW - 4,
                        textAnchor: "end", fill: "#5b6475" }),
      Plot.tip(data, Plot.pointerY({ y: "lab", x: "median", fontSize: F.small,
        title: d => `${d.lab} · ${label(party, lang)}\n${signed(d.median, lang)} (${signed(d.lo, lang)} … ${signed(d.hi, lang)})\n${VH[d.verdict]}\n${d.polls} ${P}` }))
    ]
  }), lang);
  return chartBlock(svg, { lang, id, title: title ?? `${EF} · ${label(party, lang)}`, desc,
    cols: [{ label: ro ? "Institutul" : "Pollster" }, { label: EF, num: true }, { label: ro ? `Interval de ${interval}%` : `${interval}% interval`, num: true },
           { label: ro ? "Verdict" : "Verdict" }, { label: ro ? "Sondaje" : "Polls", num: true }],
    rows: data.map(d => [d.lab, signed(d.median, lang), `${signed(d.lo, lang)} … ${signed(d.hi, lang)}`, VH[d.verdict], String(d.polls)]) });
}
