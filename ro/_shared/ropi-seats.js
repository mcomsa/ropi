// ROPI site: the seats page (an addition of the site, not in the article).
// Seats come from meta.json (summaries) and seats_draws.csv (1000 posterior draws).
import { color, label, fs, textW, polishTips } from "./ropi.js";

const fmt = (n, lang) => Math.round(n).toLocaleString(lang === "ro" ? "ro-RO" : "en-GB");

// Seats per party: dot = median, bar = 90% interval, dashed line = majority of the chamber.
export function seatsChart(Plot, rows, { lang, width, majority, interval = 90 }) {
  const data = rows.map(r => ({ ...r, lab: label(r.party, lang), col: color(r.party) }));
  const narrow = width < 560, F = fs(narrow);
  const T = lang === "ro"
    ? { x: "Mandate", est: "Mandate", int: `Interval de ${interval}%`, maj: `majoritate: ${majority}`, pin: "Probabilitatea de a primi mandate" }
    : { x: "Seats", est: "Seats", int: `${interval}% interval`, maj: `majority: ${majority}`, pin: "Probability of winning seats" };
  const xmax = Math.max(majority, ...data.map(d => d.hi)) * 1.08;
  return polishTips(Plot.plot({
    width, height: 44 * data.length + 76,
    marginLeft: Math.ceil(Math.max(...data.map(d => textW(d.lab, F.small)))) + 18, marginRight: narrow ? 36 : 48, marginTop: 26, marginBottom: 46,
    x: { label: T.x, labelAnchor: "left", labelOffset: 40, domain: [0, xmax], grid: true, nice: true },
    y: { domain: data.map(d => d.lab), label: null, tickSize: 0 },
    style: { fontSize: `${F.small}px` },
    ariaLabel: T.x,
    marks: [
      Plot.ruleX([majority], { stroke: "#1b2333", strokeDasharray: "4,4", strokeOpacity: 0.7 }),
      Plot.text([majority], { x: d => d, frameAnchor: "top", dy: -18, text: () => T.maj, fill: "#1b2333" }),
      Plot.ruleY(data, { y: "lab", x1: "lo", x2: "hi", stroke: "col", strokeWidth: 14, strokeOpacity: 0.22, strokeLinecap: "round" }),
      Plot.dot(data, { y: "lab", x: "median", fill: "col", r: 7, stroke: "white", strokeWidth: 1.5 }),
      Plot.text(data, { y: "lab", x: "hi", text: d => fmt(d.median, lang), dx: 12, textAnchor: "start", fontWeight: 600, fontSize: F.big }),
      Plot.tip(data, Plot.pointerY({
        y: "lab", x: "median", fontSize: F.small,
        title: d => `${label(d.party, lang)}\n${T.est}: ${fmt(d.median, lang)}\n${T.int}: ${fmt(d.lo, lang)}–${fmt(d.hi, lang)}\n${T.pin}: ${Math.round(100 * d.p_in)}%`
      }))
    ]
  }), lang);
}

// Seats of a coalition in every draw: median, 90% interval, probability of a majority.
export function coalition(draws, parties, { minority = 0, majority }) {
  const s = draws.map(d => parties.reduce((a, p) => a + (d[p] ?? 0), 0) + minority).sort((a, b) => a - b);
  const q = p => s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))];
  return { median: q(0.5), lo: q(0.05), hi: q(0.95), p: s.filter(v => v >= majority).length / s.length, n: s.length };
}

// One bar: the coalition's seats against the majority.
export function coalitionChart(Plot, c, { lang, width, majority, total }) {
  const T = lang === "ro" ? { maj: `majoritate: ${majority}`, x: "Mandate" } : { maj: `majority: ${majority}`, x: "Seats" };
  return Plot.plot({
    width, height: 84, marginLeft: 10, marginRight: 16, marginTop: 24, marginBottom: 24,
    x: { domain: [0, total], grid: true, label: null, ticks: width < 560 ? 4 : 8 },
    y: { axis: null, domain: ["c"] },
    style: { fontSize: `${fs(width < 560).small}px` },
    marks: [
      Plot.barX([c], { y: () => "c", x1: 0, x2: "median", fill: c.median >= majority ? "#1b7f5b" : "#9aa3b2", insetTop: 8, insetBottom: 8 }),
      Plot.ruleY([c], { y: () => "c", x1: "lo", x2: "hi", stroke: "#1b2333", strokeWidth: 2 }),
      Plot.ruleX([majority], { stroke: "#c8102e", strokeWidth: 2 }),
      Plot.text([majority], { x: d => d, frameAnchor: "top", dy: -16, text: () => T.maj, fill: "#c8102e", fontWeight: 600 })
    ]
  });
}
