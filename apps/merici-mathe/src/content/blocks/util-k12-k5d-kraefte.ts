// Jahrgang 12/13 · Streifzug „Vektoren in anderen Zusammenhängen“ (Datei k12-k5d): vekanw-kraefte-geschwindigkeiten.
// Siehe scratchpad q/DESIGN-KAP5.md, Streifzug. Zwei Komponenten (Ebene); Einheiten in jeder Lösungswegzeile; Taschenrechner in Stufe 2–3.

import type { BlockDef, Content, Rng } from "../types";
import {N, choiceOf, coin, degRound, fm, pick, pm, shuffle, step, tn, vecArrow} from "./util-k12-k5";
import {colTxt, degGap, goodDeg, mt, mx, ptxt, regTo, type Draft, W} from "./util-k12-k5d";
import { Wfig } from "./util-k12-k5s";

export const kraefteBlocks: BlockDef[] = [];
const reg = regTo(kraefteBlocks);
/** dieselbe Skizze wie in der Aufgabe an die letzte Lösungsweg-Zeile hängen (Regel 7.1) */
function withFig<T extends ReturnType<typeof step>>(steps: T[], fig: Content, text: string): T[] {
  const last = steps[steps.length - 1];
  last.worked = [...(last.worked ?? []), Wfig("Skizze", text, fig)];
  return steps;
}
const TR = "Runde auf Zehntel.";
void N; void shuffle;

// ===========================================================================
// Stufe 1: skalar oder vektoriell

const SKALAR = ["Masse", "Zeit", "Temperatur", "Energie", "Volumen", "Länge", "Dichte", "Arbeit", "Flächeninhalt", "Leistung", "elektrische Ladung", "Tempo"];
const VEKT = ["Kraft", "Geschwindigkeit", "Beschleunigung", "Verschiebung", "Impuls", "Gewichtskraft", "Auftriebskraft", "Windgeschwindigkeit"];
const OPT2 = ["skalar (nur ein Betrag)", "vektoriell (Betrag und Richtung)"];

interface Aussage { text: string; vekt: boolean; why: string }
const AUSSAGEN: ((r: Rng) => Aussage)[] = [
  (r) => ({ text: `Das Auto fährt mit einem Tempo von ${pick(r, [30, 50, 80, 100, 120])} km/h.`, vekt: false, why: "Das Tempo ist der Betrag der Geschwindigkeit: Eine Richtung wird nicht genannt." }),
  (r) => ({ text: `Der Wind weht mit ${pick(r, [10, 20, 30, 45])} km/h aus Westen.`, vekt: true, why: "Zum Betrag kommt die Richtung (aus Westen): Die Angabe beschreibt einen Vektor." }),
  (r) => ({ text: `Das Paket hat eine Masse von ${pick(r, [2, 5, 8, 12, 20])} kg.`, vekt: false, why: "Die Masse hat nur einen Betrag, keine Richtung." }),
  (r) => ({ text: `Eine Kraft von ${pick(r, [20, 50, 80, 150, 300])} N wirkt senkrecht nach unten.`, vekt: true, why: "Betrag und Richtung (senkrecht nach unten) gehören zur Angabe: ein Vektor." }),
  (r) => ({ text: `Der Zug braucht ${pick(r, [2, 3, 4, 5])} Stunden für die Fahrt.`, vekt: false, why: "Die Zeit hat nur einen Betrag, keine Richtung." }),
  (r) => ({ text: `Der Ball wird um ${pick(r, [3, 5, 8, 12])} m nach rechts verschoben.`, vekt: true, why: "Betrag und Richtung (nach rechts): Die Verschiebung ist ein Vektor." }),
  (r) => ({ text: `Im Zimmer herrschen ${pick(r, [18, 20, 22, 24])} °C.`, vekt: false, why: "Die Temperatur hat nur einen Betrag, keine Richtung." }),
  (r) => ({ text: `Das Boot beschleunigt mit ${pick(r, [1, 2, 3])} m/s² in Fahrtrichtung.`, vekt: true, why: "Betrag und Richtung (Fahrtrichtung): Die Beschleunigung ist ein Vektor." }),
];
function krLv1(rng: Rng): Draft | null {
  const nS = pick(rng, [2, 3, 3, 4]);
  const sk = shuffle(rng, SKALAR).slice(0, nS), vk = shuffle(rng, VEKT).slice(0, 6 - nS);
  const items = shuffle(rng, [...sk.map((t) => ({ t, v: false })), ...vk.map((t) => ({ t, v: true }))]);
  const left = items.map((x) => x.t);
  const answer = items.map((x) => (x.v ? 1 : 0));
  const mistakes = items.flatMap((x, i) => [0, 1].filter((r) => r !== (x.v ? 1 : 0)).map((r) => ({ left: i, right: r, message: x.v ? `${x.t} hat nicht nur einen Betrag, sondern auch eine Richtung.` : `${x.t} hat keine Richtung, nur einen Betrag.`, next: "Frage dich: Kann man die Größe mit einer Richtung angeben (nach oben, nach Norden)?", short: x.v ? "Die Größe hat auch eine Richtung." : "Die Größe hat keine Richtung." })));
  const s1 = step("Ordne jede Größe zu: skalar oder vektoriell?", [{ t: "match", left, right: OPT2, answer, mistakes }], `Prüfe die ${left.length} Größen einzeln: Kann man eine Richtung angeben?`, left.map((l, i) => `${l} → ${OPT2[answer[i]]}`).join("; "), [W("Skalar oder vektoriell", "Skalare Größen haben nur einen Betrag, vektorielle zusätzlich eine Richtung.", undefined, [`skalar: ${sk.join(", ")}`, `vektoriell: ${vk.join(", ")}`])]);
  const a = pick(rng, AUSSAGEN)(rng);
  const r = a.vekt ? 1 : 0;
  const s2 = step(`Welche Art von Größe wird hier angegeben? „${a.text}“`, [choiceOf(rng, OPT2[r], [{ text: OPT2[1 - r], message: a.why, next: "Wird neben dem Betrag eine Richtung genannt?", short: a.why }])], `Nennt der Satz außer der Zahl ${a.text.match(/\d+/)![0]} auch eine Richtung?`, OPT2[r], [W("Betrag und Richtung?", a.why)]);
  return { steps: [s1, s2], context: `kr1-${nS}` };
}

// ===========================================================================
// Stufe 2: senkrechte Geschwindigkeiten

interface Bew { id: string; text: (p: number, q: number) => string; unit: "km/h" | "m/s"; pairs: [number, number][] }
const BEW: Bew[] = [
  { id: "kajak", unit: "km/h", pairs: [[4, 3], [3, 4], [8, 6], [6, 8]], text: (p, q) => `Ein Kajak hält mit ${p} km/h Kurs senkrecht zum Ufer, die Strömung treibt es mit ${q} km/h flussabwärts.` },
  { id: "ruder", unit: "km/h", pairs: [[4, 3], [8, 6], [6, 8], [3, 4]], text: (p, q) => `Ein Ruderboot fährt mit ${p} km/h quer über einen Fluss, die Strömung hat ${q} km/h.` },
  { id: "faehre", unit: "km/h", pairs: [[12, 5], [15, 8], [12, 9], [9, 12], [8, 15], [5, 12]], text: (p, q) => `Eine Fähre fährt mit ${p} km/h geradeaus über einen Fluss; die Strömung versetzt sie mit ${q} km/h.` },
  { id: "rad", unit: "m/s", pairs: [[4, 3], [3, 4], [8, 6], [6, 8]], text: (p, q) => `Ein Radfahrer fährt mit ${p} m/s geradeaus, ein Seitenwind drückt ihn mit ${q} m/s zur Seite.` },
];
const fracU = (u: string) => (u === "km/h" ? "\\frac{\\text{km}}{\\text{h}}" : "\\frac{\\text{m}}{\\text{s}}");
function krLv2(rng: Rng): Draft | null {
  const b = pick(rng, BEW);
  const [p, q] = pick(rng, b.pairs);
  const d = Math.round(Math.sqrt(p * p + q * q));
  if (d * d !== p * p + q * q) return null;
  const sq = coin(rng) ? 1 : -1;
  const axis = coin(rng) ? 0 : 1;
  const v1: [number, number] = axis === 0 ? [p, 0] : [0, p];
  const v2: [number, number] = axis === 0 ? [0, sq * q] : [sq * q, 0];
  const vg: [number, number] = [v1[0] + v2[0], v1[1] + v2[1]];
  const deg = (Math.atan(q / p) * 180) / Math.PI;
  if (!goodDeg(deg, 0.015)) return null;
  const U = fracU(b.unit);
  if (Math.max(0, v1[0], v2[0], vg[0]) - Math.min(0, v1[0], v2[0], vg[0]) > 13 || Math.max(0, v1[1], v2[1], vg[1]) - Math.min(0, v1[1], v2[1], vg[1]) > 13) return null;
  const col2 = (v: readonly number[]) => `\\begin{pmatrix}${v.map(tn).join("\\\\")}\\end{pmatrix}\\,${U}`;
  const fig: Content = { t: "coord", xMin: Math.min(0, v1[0], v2[0], vg[0]) - 1, xMax: Math.max(0, v1[0], v2[0], vg[0]) + 1, yMin: Math.min(0, v1[1], v2[1], vg[1]) - 1, yMax: Math.max(0, v1[1], v2[1], vg[1]) + 1, xLabel: "x₁", yLabel: "x₂", lines: [vecArrow([0, 0], v1, "v₁", "accent"), vecArrow(v1, v2, "v₂", "coral")] };
  const wr = [{ v: [Math.abs(v1[0]) + Math.abs(v2[0]), Math.abs(v1[1]) + Math.abs(v2[1])], message: "Die Beträge werden nicht addiert, sondern die Vektoren komponentenweise.", next: "Addiere die erste Komponente zur ersten, die zweite zur zweiten." }];
  void wr;
  const s1 = step("Bestimme die tatsächliche Geschwindigkeit v = v₁ + v₂ als Vektor.", [mx().t("\\vec{v}=\\vec{v}_{1}+\\vec{v}_{2}=").col(vg, { wrongs: [{ v: [v1[0] - v2[0], v1[1] - v2[1]], message: "Die Strömung wird zur Fahrt addiert, nicht subtrahiert (beide Pfeile aneinandergesetzt).", next: "Addiere die Vektoren komponentenweise." }] }).t(`\\,${U}`).done()], `Rechne komponentenweise: Was ergibt die x₁-Komponente von v₁ plus die von v₂?`, `${colTxt(vg)} ${b.unit}`, [W("Vektoren addieren", "Komponentenweise addieren; die Einheit steht in jeder Zeile.", `\\vec{v}=${col2(v1)}+${col2(v2)}=${col2(vg)}`)]);
  s1.hintRetry = `Die x₁-Komponente entsteht aus $${tn(v1[0])}+${v2[0] < 0 ? `(${tn(v2[0])})` : tn(v2[0])}$; die x₂-Komponente aus $${tn(v1[1])}+${v2[1] < 0 ? `(${tn(v2[1])})` : tn(v2[1])}$.`;
  const s2 = step("Berechne den Betrag der tatsächlichen Geschwindigkeit.", [mx().t(`\\left|\\vec{v}\\right|=`).num(d, [pm(p + q, "Du hast die Beträge der beiden Geschwindigkeiten addiert; sie stehen senkrecht aufeinander.", "Bei senkrechten Vektoren gilt der Satz des Pythagoras.", "Rechne √(v₁² + v₂²).", 0, undefined, "kr.betraege-addiert"), pm(p * p + q * q, "Das ist die Quadratsumme. Ziehe noch die Wurzel.", "Der Betrag ist die Wurzel aus der Quadratsumme.", "Wurzel ziehen.", 0, undefined, "kr.wurzel")], { width: 3, unit: b.unit }).done()], `Quadriere die x₁- und x₂-Komponenten von v, addiere, dann Wurzel.`, `${d} ${b.unit}`, [W("Betrag", "Wurzel aus der Quadratsumme, Einheit in jeder Zeile.", `\\left|\\vec{v}\\right|=\\sqrt{\\left(${tn(vg[0])}\\,${U}\\right)^{2}+\\left(${tn(vg[1])}\\,${U}\\right)^{2}}=\\sqrt{${tn(p * p + q * q)}\\,\\left(${U}\\right)^{2}}=${tn(d)}\\,${U}`)]);
  s2.hintRetry = `Quadriere zuerst ${ptxt(vg[0])}; das Quadrat von ${ptxt(vg[1])} kommt dazu.`;
  const s3 = step(`Unter welchem Winkel weicht die tatsächliche Bewegung von der Fahrtrichtung ab? ${TR}`, [mx().t("\\alpha=").gap(degGap(deg, p / d, { row: 0, supplement: false, width: 5 })).done()], `Rechne ${tn(q)} durch ${tn(p)} und wende tan⁻¹ an; DEG einstellen.`, `${fm(degRound(deg))}°`, [W("Winkel", "Tangens im rechtwinkligen Dreieck aus Strömung und Fahrt.", `\\tan(\\alpha)=\\frac{${tn(q)}\\,${U}}{${tn(p)}\\,${U}}\\ \\Rightarrow\\ \\alpha=\\tan^{-1}\\left(\\frac{${tn(q)}}{${tn(p)}}\\right)\\approx ${tn(degRound(deg))}^{\\circ}`)]);
  s3.content = [mx().t("\\alpha=").gap(N(deg, [pm((Math.atan(q / p)), "Dein Taschenrechner steht im Bogenmaß. Stelle auf Grad (DEG).", "Winkel in Grad sind größer als 1; dein Wert passt zum Bogenmaß.", "Stelle auf DEG um.", 0, undefined, "winkel.bogenmass"), pm(q / p, "Das ist tan(α), noch nicht der Winkel α. Wende die Umkehrfunktion tan⁻¹ an.", "Der Bruch ist der Tangens des Winkels.", "tan⁻¹ am Taschenrechner.", 0, undefined, "kr.tan-statt-winkel"), pm(90 - deg, "Das ist der Winkel zur Strömungsrichtung (Ergänzung zu 90°). Gefragt ist der Winkel zur Fahrtrichtung.", "Die Fahrtrichtung ist die Ankathete.", "Welche Seite liegt am gesuchten Winkel an?", 0, undefined, "kr.ergaenzung")].filter((m) => Math.abs(m.value - deg) > 0.2), { round: 1, width: 5, unit: "°" })).done()];
  s3.hintRetry = `Der Tangens ist ${fm(q)} : ${fm(p)} = ${fm(Math.round((q / p) * 10000) / 10000)}. Drücke danach die Umkehrtaste tan⁻¹ im Gradmaß.`;
  return { intro: [{ t: "text", parts: [`${b.text(p, q)} Die Fahrtgeschwindigkeit ist v₁, die der Strömung v₂.`] }, mt(`\\begin{aligned}&\\vec{v}_{1}=${col2(v1)}\\\\&\\vec{v}_{2}=${col2(v2)}\\end{aligned}`), fig], steps: withFig([s1, s2, s3], fig, "v₁ und v₂ stehen senkrecht aufeinander; die tatsächliche Geschwindigkeit ist die Diagonale des Rechtecks."), context: `kr2-${b.id}` };
}

// ===========================================================================
// Stufe 3: Kräfte mit Winkel

interface Zug { id: string; text: (th: number) => string; name: string }
const ZUG: Zug[] = [
  { id: "hunde", name: "Hunde", text: (th) => `Zwei Hunde ziehen an Leinen, die an einem Ring am Boden befestigt sind. Die Leinen schließen den Winkel ${th}° ein.` },
  { id: "pfosten", name: "Pfosten", text: (th) => `Zwei Spannseile ziehen an einem Pfosten. Die Seile schließen den Winkel ${th}° ein.` },
  { id: "wagen", name: "Wagen", text: (th) => `Zwei Kinder ziehen mit Seilen an einem Bollerwagen. Die Seile schließen den Winkel ${th}° ein.` },
];
function krLv3(rng: Rng): Draft | null {
  const z = pick(rng, ZUG);
  const th = pick(rng, [20, 30, 40, 50, 60, 70, 80, 100, 110, 120]);
  const f1 = pick(rng, [100, 120, 150, 180, 200, 250, 300]), f2 = pick(rng, [80, 100, 120, 150, 180, 200, 250]);
  if (z.id === "wagen" && (f1 > 150 || f2 > 150)) return null;
  const rad = (th * Math.PI) / 180;
  const F2: [number, number] = [f2 * Math.cos(rad), f2 * Math.sin(rad)];
  const F: [number, number] = [f1 + F2[0], F2[1]];
  const len = Math.sqrt(F[0] ** 2 + F[1] ** 2);
  // Rundungsgrenzen der Komponenten
  const near = (x: number) => Math.abs(Math.abs(x * 10 - Math.floor(x * 10)) - 0.5) < 0.12;
  if (near(F2[0]) || near(F2[1]) || near(len)) return null;
  const r1 = (x: number) => degRound(x, 1);
  const F2r: [number, number] = [r1(F2[0]), r1(F2[1])];
  const Fr: [number, number] = [r1(f1 + F2[0]), r1(F2[1])];
  const U = "\\text{N}";
  const col2 = (v: readonly number[]) => `\\begin{pmatrix}${v.map(tn).join("\\\\")}\\end{pmatrix}\\,${U}`;
  const xs = [0, f1 / 50, F2[0] / 50, F[0] / 50], ys = [0, F2[1] / 50];
  if (Math.ceil(Math.max(...xs)) - Math.floor(Math.min(...xs)) > 9) return null;
  const fig: Content = { t: "coord", xMin: Math.floor(Math.min(...xs)) - 1, xMax: Math.ceil(Math.max(...xs)) + 1, yMin: -1, yMax: Math.ceil(Math.max(...ys)) + 1, xLabel: "x₁ (Einheit 50 N)", yLabel: "x₂ (Einheit 50 N)", lines: [vecArrow([0, 0], [f1 / 50, 0], "F₁", "accent"), vecArrow([0, 0], [F2[0] / 50, F2[1] / 50], "F₂", "coral")] };
  const s1 = step("Gib F₁ als Vektor an.", [mx().t("\\vec{F}_{1}=").col([f1, 0], { wrongs: [{ v: [0, f1], message: "F₁ zeigt in x₁-Richtung: Die x₁-Komponente ist der Betrag, die x₂-Komponente 0.", next: "Das Koordinatensystem ist so gewählt, dass F₁ entlang der x₁-Achse zeigt." }] }).t(`\\,${U}`).done()], `F₁ hat den Betrag ${tn(f1)} N und zeigt in x₁-Richtung. Welche x₂-Komponente folgt?`, `(${f1} | 0)ᵀ N`, [W("Koordinatenwahl", "x₁-Achse in Richtung von F₁.", `\\vec{F}_{1}=\\begin{pmatrix}${tn(f1)}\\\\0\\end{pmatrix}\\,${U}`)]);
  const slack = { round: 1 as const, roundSlack: 1, width: 5 };
  const s2 = step(`Bestimme F₂ als Vektor. Der Winkel zwischen F₁ und F₂ beträgt ${th}°. ${TR}`, [mx().t("\\vec{F}_{2}=").col(F2, { wrongs: [{ v: [f2 * Math.sin(rad), f2 * Math.cos(rad)], message: "Sinus und Kosinus sind vertauscht: Die x₁-Komponente ist F₂ · cos(θ).", next: "Der Winkel θ liegt zwischen F₂ und der x₁-Achse." }, { v: [f2, f2], message: "Die Komponenten sind F₂ mal Kosinus bzw. Sinus des Winkels, nicht F₂ selbst.", next: "x₁: F₂ · cos(θ), x₂: F₂ · sin(θ)." }], extra: slack }).t(`\\,${U}`).done()], `F₂ zeigt unter ${th}° zur x₁-Achse. Welche Komponente bekommt cos, welche sin?`, `(${fm(F2r[0])} | ${fm(F2r[1])})ᵀ N`, [W("Komponenten", "Zerlege F₂ mit Kosinus und Sinus; auf Zehntel runden.", `\\vec{F}_{2}=\\begin{pmatrix}${tn(f2)}\\,\\text{N}\\cdot\\cos(${th}^{\\circ})\\\\${tn(f2)}\\,\\text{N}\\cdot\\sin(${th}^{\\circ})\\end{pmatrix}\\approx\\begin{pmatrix}${tn(F2r[0])}\\\\${tn(F2r[1])}\\end{pmatrix}\\,${U}`)]);
  s2.hintRetry = `Berechne cos(${th}°) und sin(${th}°) und multipliziere beide Werte mit ${fm(f2)}.`;
  const s3 = step("Bestimme die Gesamtkraft F = F₁ + F₂ als Vektor.", [mx().t("\\vec{F}=\\vec{F}_{1}+\\vec{F}_{2}=").col(F, { wrongs: [{ v: [f1 - F2[0], -F2[1]], message: "Die Kräfte werden addiert, nicht subtrahiert.", next: "Addiere die Vektoren komponentenweise." }], extra: slack }).t(`\\,${U}`).done()], `Addiere F₁ und F₂ komponentenweise: x₁ zu x₁, x₂ zu x₂.`, `(${fm(Fr[0])} | ${fm(Fr[1])})ᵀ N`, [W("Vektoren addieren", "Komponentenweise addieren; die Einheit steht in jeder Zeile.", `\\vec{F}=${col2([f1, 0])}+${col2(F2r)}=${col2(Fr)}`)]);
  s3.hintRetry = `Die x₁-Komponente entsteht aus ${fm(f1)} + ${fm(F2r[0])}; die x₂-Komponente übernimmst du aus F₂.`;
  const s4 = step("Berechne den Betrag der Gesamtkraft. Runde auf Zehntel.", [mx().t("\\left|\\vec{F}\\right|=").num(len, [pm(f1 + f2, "Die Beträge addiert man nur, wenn die Kräfte in dieselbe Richtung zeigen.", "Die Kräfte schließen einen Winkel ein; die Gesamtkraft ist kleiner als die Summe der Beträge (bei Winkeln über 0°).", "Rechne √(F₁² + F₂²) mit den Komponenten der Gesamtkraft.", 0, undefined, "kr.betraege-addiert")], { ...slack, unit: "N" }).done()], `Quadriere die x₁- und x₂-Komponenten von F, addiere, dann Wurzel.`, `${fm(r1(len))} N`, [W("Betrag", "Wurzel aus der Quadratsumme der Komponenten, Einheit in jeder Zeile.", `\\left|\\vec{F}\\right|=\\sqrt{\\left(${tn(Fr[0])}\\,${U}\\right)^{2}+\\left(${tn(Fr[1])}\\,${U}\\right)^{2}}\\approx ${tn(r1(len))}\\,${U}`)]);
  s4.hintRetry = `Quadriere zuerst ${fm(Fr[0])}; das Quadrat von ${fm(Fr[1])} kommt dazu. Dann Wurzel.`;
  return { intro: [{ t: "text", parts: [`${z.text(th)} Die Beträge der Kräfte sind |F₁| = ${f1} N und |F₂| = ${f2} N. Das Koordinatensystem ist so gewählt, dass F₁ in x₁-Richtung zeigt und F₂ nach oben (x₂ > 0).`] }, fig], steps: withFig([s1, s2, s3, s4], fig, "Die Kräfte F₁ und F₂ im Kräfteparallelogramm; die Gesamtkraft ist die Diagonale."), context: `kr3-${z.id}` };
}
reg("vekanw-kraefte-geschwindigkeiten", krLv1, krLv2, krLv3);
