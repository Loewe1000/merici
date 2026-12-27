// knobel-qschar-ortskurve: Die Lichtspur. Jeder Edelstein verlangt ein Paar von Steigungen. Die Paare sehen verschieden aus, haben aber etwas gemeinsam, und genau
// das müssen die Terme mit a leisten. Gespeichert ist nur die Lage der Edelsteine („Laser B bei L, Verknüpfung, Punkte“); sie wird gespiegelt, und die acht
// Karten werden dazu gesucht: mindestens zwei wirklich verschiedene Lösungen, höchstens vier (Vertauschen nicht mitgezählt).
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { istFest, karteTex, type LichtspurBrett, schnitt, steigungen, steinTex, termVon, treffer, wertBei } from "@schule/luecken/src/content/knobel/art-lichtspur";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock, retry, sample, shuffle } from "../util-knobel5";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { eintraege } from "../knobel-k9-raetsel/fassungen";
import { reiheTex } from "./reihe";

const EINE = eintraege(`10=1:-3,2:4,9:-3 6=1:2.5,1.5:4.5,5:-2.5 10=1:-3,1:3,9:-3 6=1.5:4.5,4.5:-4.5,4.5:4.5 10=2:-4,8:-4,8:4 6=1:-2.5,4.5:4.5,5:2.5 10=1:3,2:-4,9:-3
  6=1:-2.5,3:-4.5,5:-2.5 10=1:-3,8:4,9:-3 10=2:-4,9:-3,9:3 10=1:3,2:-4,9:3 6=1.5:-4.5,1.5:4.5,4.5:4.5 6=1:2.5,4.5:-4.5,5:-2.5 6=1:-2.5,1.5:-4.5,5:2.5
  6=1.5:-4.5,4.5:-4.5,4.5:4.5 6=1.5:-4.5,1.5:4.5,4.5:-4.5 6=1:2.5,3:4.5,5:2.5 6=1:-2.5,1.5:-4.5,4.5:4.5 8=2:-3,4:-4,6:-3 6=1.5:4.5,4.5:-4.5,5:-2.5
  6=1.5:-4.5,4.5:4.5,5:2.5 8=2:3,4:4,6:3 6=1:2.5,1.5:4.5,4.5:-4.5`);
const ZWEI = eintraege(`10*2:-4,8:4,9:-3 6+1:-2.5,4.5:4.5,5:2.5 10*1:-3,2:4,8:-4 10*1:-1.5,8:2,9:-1.5 10*2:-2,9:-1.5,9:1.5 10*1:-1.5,5:2.5,8:-2 10*2:-2,5:2.5,8:-2
  10+2:-4,2:4,9:-3 10*2:-2,5:-2.5,8:-2 10*5:-2.5,8:2,9:-1.5 10*2:-2,2:2,8:-2 10+1:-3,2:4,9:-3 10+1:-3,1:3,8:-4 10*1:-3,1:3,9:-3 10*2:-4,9:-3,9:3
  10*1:-1.5,8:-2,8:2 10*2:-2,5:2.5,8:2 10*1:-1.5,8:-2,9:1.5 10*5:-2.5,8:-2,9:1.5 10*1:-1.5,9:-1.5,9:1.5 6+1.5:-4.5,4.5:4.5,5:2.5 10*2:-2,5:-2.5,9:-1.5
  10*1:-1.5,5:2.5,9:1.5 10*2:-2,5:-2.5,5:2.5 10*1:-1.5,2:2,8:2 10*2:-2,8:-2,8:2 10*2:-2,2:2,5:-2.5 10*1:-1.5,5:-2.5,8:2 10*1:-1.5,2:2,8:-2
  6*1.5:-4.5,4.5:-4.5,4.5:4.5 6+1.5:-4.5,4.5:-4.5,4.5:4.5 6+1:-2.5,1.5:-4.5,5:2.5 6+1.5:-4.5,1.5:4.5,4.5:-4.5 6*1.5:-4.5,1.5:4.5,4.5:-4.5
  6+1:-2.5,1.5:-4.5,4.5:4.5`);
const KRUMM = eintraege(`8+4:-4,4:2,6:-3 6+2:-1,3:-3,4.5:1.5 10+6:-2,6:2,8:-4 6+3:-3,4:4,4.5:1.5 6+2:-2,4.5:3,5:-2 6+2:-2,2:2,4.5:-3 8+3.5:-1.5,6:-2,7.5:2.5
  6+2:-1,3:-3,4:4,4.5:1.5 6+2:-4,2:2,5:-2.5 6+2:-2,2:2,4.5:-3,4.5:3 8+4:-4,7.5:-2.5,7.5:3 6+2:-4,2:2,5:2 6+2:-4,5:-2.5,5:2 6+2:-2,4.5:-3,4.5:3
  8+3.5:-1.5,7.5:-1.5,7.5:2.5 8+3.5:-3,6:-3,6:4 10+5:-1,7.5:-2.5,9:3 6+2:-4,2:2,4.5:-3,5:2 10+2:-4,9:-4,9:4.5 8+4:-4,4:2,7.5:-1.5 6+2:-2,5:-2,5:2.5
  10+2.5:-1.5,5:-2.5,9:-1.5 10+6:-2,6:2,8:-4,8:4 8+4:-4,6:-3,6:2 6+2:-4,4.5:-3,5:2 6+2:-4,2:2,4.5:-3 8+5:-3,7.5:-2.5,7.5:4.5 6+2:-1,4:4,4.5:1.5
  10+5:-1,8:-4,9:3 10+2.5:-1.5,5:-2.5,7.5:-2.5 6+2:-1,3:-3,4:4 10+6:-2,8:-4,8:4 6+2:-4,2:2,5:-2.5,5:2 8+2:-1.5,4:-4,7:3.5 6+3:-1.5,4:-4,5:2.5
  8+4:-4,6:2,7.5:-1.5`);
const MIT_A = ["a", "2a", "3a", "4a", "a/2", "1/a", "2/a", "4/a"].flatMap((t) => [t, `−${t}`]), ZAHLEN = ["1/2", "1", "2", "3", "4"].flatMap((t) => [t, `−${t}`]);
const VERSCHOBEN = ["a − 1", "a + 1", "a − 2", "a + 2", "a − 3", "a + 3", "1 − a", "2 − a", "3 − a"];
type Stein = readonly [number, number];
type Lage = Pick<LichtspurBrett, "l" | "b" | "steine">;
const gleich = (p: number, q: number) => Math.abs(p - q) < 1e-9;

/** alle Belegungen aus dem ganzen Vorrat, die passen: [A, B] oder [A, B, B] */
function passende({ l, b, steine }: Lage, vorrat: readonly string[]): string[][] {
  const out: string[][] = [], va = steine.map(([x, y]) => y / x), vb = steine.map(([x, y]) => y / (x - l));
  for (const karte of vorrat) {
    const m = termVon(karte);
    if (istFest(m)) continue;
    const a = va.map((v) => (m[-1] !== undefined ? m[-1] / v : (v - (m[0] ?? 0)) / m[1]!)), rest = vorrat.filter((k) => k !== karte), w = rest.map((k) => a.map((x) => wertBei(termVon(k), x)));
    rest.forEach((k, i) => {
      if (!b) { if (vb.every((v, s) => gleich(w[i][s], v))) out.push([karte, k]); return; }
      for (let j = i + 1; j < rest.length; j++) if (vb.every((v, s) => gleich(b === "+" ? w[i][s] + w[j][s] : w[i][s] * w[j][s], v))) out.push([karte, k, rest[j]]);
    });
  }
  return out;
}

/** Form der Spur: Kegelschnitt durch viele Schnittpunkte */
export function spurForm(brett: LichtspurBrett, plaetze: readonly number[]): "Gerade" | "Kreis" | "Parabel" | "Ellipse" | "Hyperbel" | null {
  const [m, n] = steigungen(brett, plaetze);
  if (!m || !n) return null;
  const p = [-4.7, -3.1, -2.3, -1.6, -0.9, -0.4, 0.3, 0.7, 1.3, 1.9, 2.6, 3.7, 4.9].flatMap((a) => { const s = schnitt(brett.l, wertBei(m, a), wertBei(n, a)); return s && s.every((z) => Math.abs(z) < 300) ? [s.map((z) => z / 5)] : []; });
  if (p.length < 8) return null;
  const kern = (zeilen: number[][]): number[][] => {
    const M = zeilen.map((z) => { const g = Math.hypot(...z); return z.map((x) => x / g); }), breit = M[0].length, piv: number[] = [];
    for (let c = 0; c < breit; c++) {
      const r = piv.length, i = M.slice(r).reduce((best, z, k) => (Math.abs(z[c]) > Math.abs(M[best][c]) ? r + k : best), r);
      if (r >= M.length || Math.abs(M[i][c]) < 1e-8) continue;
      [M[r], M[i]] = [M[i], M[r]];
      M[r] = M[r].map((x) => x / M[r][c]);
      M.forEach((z, k) => { if (k !== r) { const f = z[c]; M[k] = z.map((x, q) => x - f * M[r][q]); } });
      piv.push(c);
    }
    return Array.from({ length: breit }, (_, c) => c).filter((c) => !piv.includes(c)).map((frei) => Array.from({ length: breit }, (_, c) => (c === frei ? 1 : piv.includes(c) ? -M[piv.indexOf(c)][frei] : 0)));
  };
  if (kern(p.map(([x, y]) => [x, y, 1])).length) return "Gerade";
  const k = kern(p.map(([x, y]) => [x * x, x * y, y * y, x, y, 1]));
  if (k.length !== 1) return null;
  const [a, b, c] = k[0], g = Math.max(Math.abs(a), Math.abs(b), Math.abs(c)), d = (b * b - 4 * a * c) / (g * g);
  return Math.abs(d) < 1e-6 ? "Parabel" : d > 0 ? "Hyperbel" : Math.abs(a - c) < 1e-6 * g && Math.abs(b) < 1e-6 * g ? "Kreis" : "Ellipse";
}

function lage(level: Level, rng: Rng): Lage {
  const [, l, b, punkte] = /^(\d+)([=+*])(.+)$/.exec(pick(rng, level === 1 ? EINE : level === 2 ? ZWEI : KRUMM))!, L = Number(l), hoch = coin(rng) ? 1 : -1, quer = coin(rng);
  const steine = punkte.split(",").map((p) => p.split(":").map(Number)).map(([x, y]): Stein => [quer ? L - x : x, y * hoch]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  return { l: L, ...(b === "=" ? {} : { b: b === "+" ? "+" as const : "·" as const }), steine };
}
/** Karten zu einer Lage; null = noch einmal */
function versuch(level: Level, rng: Rng): { brett: LichtspurBrett; loesungen: number[][]; form: string } | null {
  const ort = lage(level, rng), vorrat = level === 1 ? [...VERSCHOBEN, ...MIT_A, ...ZAHLEN] : [...MIT_A, ...ZAHLEN], alle = passende(ort, vorrat), wieviele = level === 1 ? 2 : 3;
  if (alle.length < 2) return null;
  const [p, q] = sample(rng, alle, 2), kern = [...new Set([...p, ...q])];
  if (kern.length > 7) return null;
  const karten = shuffle(rng, [...kern, ...sample(rng, vorrat.filter((k) => !kern.includes(k)), 8 - kern.length)]), fest = karten.filter((k) => istFest(termVon(k))).length;
  if (fest < 1 || fest > 3 || alle.filter((w) => w.every((k) => karten.includes(k))).length > 4) return null;
  const brett: LichtspurBrett = { art: "lichtspur", ...ort, karten }, nr = karten.map((_, i) => i), belegungen = nr.flatMap((x) => nr.flatMap((y) => (x === y ? [] : wieviele === 2 ? [[x, y]] : nr.filter((z) => z !== x && z !== y).map((z) => [x, y, z]))));
  const loesungen = belegungen.filter((w) => treffer(brett, w).every((a) => a !== null)), formen = new Set(loesungen.map((w) => spurForm(brett, w))), form = [...formen][0];
  // eine Form für alle Lösungen, und einfach der Reihe nach getippt ist es keine
  return loesungen.length < (level === 1 ? 2 : 4) || formen.size > 1 || !form || form === "Gerade" || loesungen.some((w) => w.every((k, i) => k === i)) ? null : { brett, loesungen, form };
}

const kurz = (z: number): string => { for (let n = 1; n < 60; n++) if (gleich(Math.round(z * n), z * n)) return `${z < -1e-9 ? "-" : ""}${n === 1 ? Math.abs(Math.round(z)) : `\\frac{${Math.abs(Math.round(z * n))}}{${n}}`}`; return String(z); };
function gemeinsam(paare: readonly (readonly [number, number])[]): string | null {
  const fest = (f: (m: number, n: number) => number) => { const w = paare.map(([m, n]) => f(m, n)); return w.every((x) => gleich(x, w[0])) ? w[0] : null; };
  const produkt = fest((m, n) => m * n), summe = fest((m, n) => m + n), mehr = fest((m, n) => n - m);
  return produkt !== null ? `Multipliziert man beide Steigungen, kommt immer $${kurz(produkt)}$ heraus.` : summe !== null ? `Addiert man beide Steigungen, kommt immer $${kurz(summe)}$ heraus.` : mehr !== null ? `Die Steigung von B ist immer um $${kurz(Math.abs(mehr))}$ ${mehr > 0 ? "größer" : "kleiner"} als die von A.` : null;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const { brett, loesungen, form } = retry(() => versuch(level, rng)), { l, steine, karten } = brett, anzahl = steine.length === 4 ? "vier" : "drei";
  const eigen = pick(rng, loesungen), stand = (w: number[]) => ({ art: "lichtspur" as const, plaetze: w }), zuA = (w: number[]) => `zu Laser A die Karte $${karteTex(karten[w[0]])}$.`;
  const drei = tippDrei(loesungen, eigen, stand, (w) => `In jeder Lösung gehört ${zuA(w)}`, (w) => `Bei einer Lösung gehört ${zuA(w)}`);
  const paare = steine.map(([x, y]) => [y / x, y / (x - l)] as const), satz = gemeinsam(paare), a = treffer(brett, eigen), [ta, ...tb] = eigen.map((k) => karteTex(karten[k]));
  const klammer = (t: string, i: number) => (i && t.startsWith("-") ? `\\left(${t}\\right)` : t);
  return knobelAufgabe({
    frage: `Läuft $a$ durch alle Zahlen, soll der Schnittpunkt der Strahlen alle ${anzahl} Edelsteine treffen. Lege dafür die Steigungen.`,
    regelzeile: "Beide Laser leuchten nach beiden Seiten.",
    brett, regeln: [{ r: "lichtspur.alle" }], loesung: stand(eigen), formeln: true, ablauf: { dauer: 4 },
    tipps: [
      "Such dir einen Edelstein aus. Welche Steigung braucht Laser A, um ihn zu treffen, und welche Laser B?",
      `Schreib die beiden Steigungen für jeden Edelstein nebeneinander. ${satz ? "Was haben alle Paare gemeinsam? Achte auf Summe, Produkt und Unterschied." : "Probier für Laser A eine Karte und rechne aus, bei welchem $a$ er jeden Edelstein trifft. Was muss Laser B dann können?"}`,
      drei.tipp,
    ], ...drei.mehr,
    weg: [
      { titel: "Zugleich", text: "Der Schnittpunkt trifft einen Edelstein, wenn beide Strahlen beim selben $a$ durch ihn gehen. Diese Steigungen sind nötig, zuerst A, dann B.", rechnung: steine.map((s, i) => `$${steinTex(s)}\\colon\\quad ${reiheTex(paare[i].map(kurz))}$`) },
      { titel: "Zusammenhang", text: satz ?? "Setzt man für Laser A eine Karte ein, liefert jeder Edelstein seinen Wert von $a$. Mit diesen Werten muss auch die Steigung von B stimmen." },
      { titel: "Karten", text: "So passt es, zuerst A, dann B.", rechnung: [`$${ta};\\ \\ ${tb.map(klammer).join(brett.b === "+" ? " + " : " \\cdot ")}$`] },
      { titel: "Werte von $a$", text: "Bei diesen Werten werden die Edelsteine getroffen, von links nach rechts.", rechnung: [`$${reiheTex(a.map((w) => kurz(w!)))}$`] },
    ],
    ueberraschung: form === "Kreis" ? "Der Schnittpunkt läuft auf einem Kreis, weil die Strahlen immer senkrecht aufeinander stehen." : `Zwei gerade Strahlen, und ihr Schnittpunkt zeichnet eine ${form}.`,
  });
}
export const lichtspur = raetselBlock("knobel-qschar-ortskurve", erzeuge);
