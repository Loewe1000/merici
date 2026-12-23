// Winkel-Detektiv (Klasse 6, Kapitel 6 Winkel- und Symmetriebetrachtungen): Eine Skizze zeigt gegebene Winkel und einen
// gesuchten Winkel α. Das Kind rechnet ihn mit den Winkelsätzen aus. Hinweiskarten helfen, kosten aber: Wer die Fälle mit wenigen
// Hinweisen löst, schafft die Stufe. Ab Stufe 2 muss das Kind danach den passenden Winkelsatz wählen (Begründen).
// Die Skizzen sind bewusst NICHT maßstabsgetreu: Gezeichnete Winkel und Zahlen sind unabhängig, nur die Lage (Parallelen,
// gleiche Seiten, Nachbarschaft der Winkel) stimmt. So lässt sich nicht aus der Zeichnung raten, ob α spitz oder stumpf ist.
// Stufe 1: Scheitel- und Nebenwinkel, Winkelsumme im Dreieck. Stufe 2: Parallelen (Stufen-, Wechselwinkel), gleichschenkliges
// Dreieck, Viereck. Stufe 3: Zwei Schritte (Parallelen), Außenwinkel am gleichschenkligen Dreieck, Parallelogramm.
import { ganz, misch, waehle, type Rnd, type Stufe } from "./hilfen-k6";

type P = [number, number];
export interface Strecke { a: P; b: P; strichel?: boolean }
/** Winkelbogen um m von der Richtung `von` gegen den Uhrzeigersinn bis `bis` (Grad, y nach oben) */
export interface Bogen { m: P; von: number; bis: number; r: number; text: string; gesucht: boolean }
/** Markierung: gleich lange Seiten (Strich quer) oder parallele Geraden (Pfeilspitzen); richtung = Verlauf der Strecke in Grad */
export interface Marke { typ: "gleich" | "parallel1" | "parallel2"; p: P; richtung: number }
export interface Skizze { strecken: Strecke[]; boegen: Bogen[]; marken: Marke[] }

export interface Fall {
  art: string;
  skizze: Skizze;
  frage: string;
  antwort: number;
  /** zwei Hinweiskarten: erst die Winkelart, dann die Regel (ohne die Lösung) */
  tipps: [string, string];
  /** Winkelsatz zum Auswählen (ab Stufe 2), falls der Fall genau einen Satz braucht */
  grund?: { richtig: string; falsch: string[] };
  /** typische falsche Antworten mit passender Rückmeldung */
  fehler: Record<number, string>;
  /** die gegebenen Winkel (Beschriftung der Bögen) in der Reihenfolge der Bögen, für Tests */
  gegeben: number[];
}

const rad = (g: number) => (g * Math.PI) / 180;
const norm = (g: number) => ((g % 360) + 360) % 360;
const richtung = (a: P, b: P) => norm((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI);
const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const mitte = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const R_BOGEN = 15;

/** Skizze auf Größe 100 bringen, Mitte in den Ursprung; Bogenradien bleiben fest */
function normiere(s: Skizze): Skizze {
  const pts: P[] = [...s.strecken.flatMap((t) => [t.a, t.b])];
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  const f = 100 / Math.max(w, h), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const t = (p: P): P => [(p[0] - cx) * f, (p[1] - cy) * f];
  return {
    strecken: s.strecken.map((x) => ({ ...x, a: t(x.a), b: t(x.b) })),
    boegen: s.boegen.map((b) => ({ ...b, m: t(b.m), r: R_BOGEN })),
    marken: s.marken.map((m) => ({ ...m, p: t(m.p) })),
  };
}
/** Skizze um den Ursprung drehen (Winkel gegen den Uhrzeigersinn) */
function drehe(s: Skizze, w: number): Skizze {
  const c = Math.cos(rad(w)), si = Math.sin(rad(w));
  const d = (p: P): P => [p[0] * c - p[1] * si, p[0] * si + p[1] * c];
  return {
    strecken: s.strecken.map((x) => ({ ...x, a: d(x.a), b: d(x.b) })),
    boegen: s.boegen.map((b) => { const von = norm(b.von + w); return { ...b, m: d(b.m), von, bis: von + (b.bis - b.von) }; }),
    marken: s.marken.map((m) => ({ ...m, p: d(m.p), richtung: norm(m.richtung + w) })),
  };
}
const fertig = (s: Skizze, w = 0) => drehe(normiere(s), w);

const wertText = (w: number) => `${w}°`;
/** Bogen am Eckpunkt i eines Vielecks (gegen den Uhrzeigersinn angeordnet). visuell = gezeichnete Größe, text = Beschriftung */
function eckBogen(ecken: P[], i: number, visuell: number, text: string, gesucht: boolean): Bogen {
  const n = ecken.length;
  const von = richtung(ecken[i], ecken[(i + 1) % n]);
  return { m: ecken[i], von, bis: von + visuell, r: R_BOGEN, text: gesucht ? "α" : text, gesucht };
}
const streckenAus = (ecken: P[]): Strecke[] => ecken.map((p, i) => ({ a: p, b: ecken[(i + 1) % ecken.length] }));
const gleichMarke = (a: P, b: P): Marke => ({ typ: "gleich", p: mitte(a, b), richtung: richtung(a, b) });

// ---- Winkelsätze zum Auswählen ----
const SATZ = {
  scheitel: "Scheitelwinkel sind gleich groß.",
  neben: "Nebenwinkel ergeben zusammen 180°.",
  stufe: "Stufenwinkel an Parallelen sind gleich groß.",
  wechsel: "Wechselwinkel an Parallelen sind gleich groß.",
  dreieck: "Die Winkelsumme im Dreieck ist 180°.",
  viereck: "Die Winkelsumme im Viereck ist 360°.",
  basisUndSumme: "Die Basiswinkel sind gleich groß. Alle drei Winkel ergeben 180°.",
  gegen: "Im Parallelogramm sind gegenüberliegende Winkel gleich groß.",
  nachbar: "Im Parallelogramm ergeben benachbarte Winkel zusammen 180°.",
};
type SatzKey = keyof typeof SATZ;
/** Falsche Sätze aus derselben Familie: gleiche Art von Aussage, aber andere Lage der Winkel */
const FAMILIE: Record<SatzKey, SatzKey[]> = {
  scheitel: ["neben", "stufe", "wechsel"], neben: ["scheitel", "stufe", "wechsel"], stufe: ["wechsel", "scheitel", "neben"], wechsel: ["stufe", "scheitel", "neben"],
  dreieck: ["viereck", "scheitel", "neben"], viereck: ["dreieck", "neben", "scheitel"], basisUndSumme: ["viereck", "neben", "scheitel"],
  gegen: ["scheitel", "stufe", "neben"], nachbar: ["neben", "stufe", "scheitel"],
};
function grundFuer(rnd: Rnd, richtig: SatzKey): Fall["grund"] {
  return { richtig: SATZ[richtig], falsch: misch(rnd, FAMILIE[richtig]).slice(0, 2).map((k) => SATZ[k]) };
}
/** Rückmeldung zu einem falsch gewählten Satz: sagt, wo der Satz gilt, nicht, was richtig ist */
const GRUND_MELDUNG: Record<string, string> = {
  [SATZ.scheitel]: "Scheitelwinkel liegen sich an einem Schnittpunkt gegenüber. Prüfe, wo α und der gegebene Winkel liegen.",
  [SATZ.neben]: "Nebenwinkel liegen nebeneinander an einer Geraden. Prüfe, ob das hier passt.",
  [SATZ.stufe]: "Stufenwinkel liegen an zwei Parallelen auf derselben Seite der Querlinie. Prüfe die Lage.",
  [SATZ.wechsel]: "Wechselwinkel liegen zwischen den Parallelen auf verschiedenen Seiten. Prüfe die Lage.",
  [SATZ.dreieck]: "Dieser Satz handelt von drei Winkeln in einem Dreieck. Passt das zur Skizze?",
  [SATZ.viereck]: "Dieser Satz handelt von vier Winkeln in einem Viereck. Passt das zur Skizze?",
  [SATZ.basisUndSumme]: "Dafür braucht man zwei gleich lange Seiten. Gibt es die in der Skizze?",
  [SATZ.gegen]: "Das gilt für gegenüberliegende Ecken. Prüfe, wo die Winkel liegen.",
  [SATZ.nachbar]: "Das gilt für benachbarte Ecken. Prüfe, wo die Winkel liegen.",
};
export const grundMeldung = (satz: string) => GRUND_MELDUNG[satz] ?? "Dieser Satz passt hier nicht. Schau, wo die Winkel liegen.";

function fehlerMap(antwort: number, eintraege: [number, string][]): Record<number, string> {
  const m: Record<number, string> = {};
  for (const [w, t] of eintraege) if (w > 0 && w < 360 && w !== antwort) m[w] = t;
  return m;
}

// ---- Fälle ----
/** gezeichnete Winkel eines Dreiecks, unabhängig von den Zahlen */
function sichtDreieck(rnd: Rnd): [number, number, number] {
  for (;;) { const a = ganz(rnd, 35, 100), b = ganz(rnd, 35, 100), c = 180 - a - b; if (c >= 28 && c <= 105) return [a, b, c]; }
}

function kreuz(rnd: Rnd): Fall {
  let phi = ganz(rnd, 35, 145);
  if (Math.abs(phi - 90) < 8) phi += rnd() < 0.5 ? -15 : 15;
  const phiV = ganz(rnd, 40, 140);
  const tA = ganz(rnd, 5, 80), tB = tA + phiV;
  const o: P = [0, 0];
  const L = 50;
  const ray = (t: number): P => [L * Math.cos(rad(t)), L * Math.sin(rad(t))];
  const strecken: Strecke[] = [{ a: ray(tA + 180), b: ray(tA) }, { a: ray(tB + 180), b: ray(tB) }];
  const sicht = [{ von: tA, w: phiV }, { von: tB, w: 180 - phiV }, { von: tA + 180, w: phiV }, { von: tB + 180, w: 180 - phiV }];
  const zahl = [phi, 180 - phi, phi, 180 - phi];
  const g = ganz(rnd, 0, 3);
  const scheitel = rnd() < 0.5;
  const a = scheitel ? (g + 2) % 4 : (g + (rnd() < 0.5 ? 1 : 3)) % 4;
  const bg = (i: number, gesucht: boolean): Bogen => ({ m: o, von: sicht[i].von, bis: sicht[i].von + sicht[i].w, r: R_BOGEN, text: gesucht ? "α" : wertText(zahl[i]), gesucht });
  const gegeben = zahl[g];
  const antwort = zahl[a];
  const skizze = fertig({ strecken, boegen: [bg(g, false), bg(a, true)], marken: [] });
  return {
    art: "kreuz", skizze, frage: "Zwei Geraden schneiden sich. Wie groß ist der Winkel α?", antwort, gegeben: [gegeben],
    tipps: scheitel
      ? ["Die beiden Winkel liegen sich am Schnittpunkt gegenüber.", "Scheitelwinkel sind gleich groß."]
      : ["Die beiden Winkel liegen am Schnittpunkt nebeneinander.", "Nebenwinkel bilden zusammen eine gerade Linie."],
    // ohne Parallelen in der Skizze stehen keine Parallelensätze zur Wahl
    grund: { richtig: SATZ[scheitel ? "scheitel" : "neben"], falsch: misch(rnd, [SATZ[scheitel ? "neben" : "scheitel"], SATZ.dreieck]) },
    fehler: {},
  };
}

function dreieckEcken(a: number, b: number): P[] {
  const c = 180 - a - b;
  const bb = (Math.sin(rad(b)) / Math.sin(rad(c))) * 100;
  return [[0, 0], [100, 0], [bb * Math.cos(rad(a)), bb * Math.sin(rad(a))]];
}
function dreieck(rnd: Rnd): Fall {
  let w: number[];
  do { const a = ganz(rnd, 30, 100), b = ganz(rnd, 30, 100); w = [a, b, 180 - a - b]; } while (w[2] < 25 || w[2] > 110 || (w[0] === w[1] && w[1] === w[2]));
  const sicht = sichtDreieck(rnd);
  const gesucht = ganz(rnd, 0, 2);
  const ecken = dreieckEcken(sicht[0], sicht[1]);
  const boegen = [0, 1, 2].map((i) => eckBogen(ecken, i, sicht[i], wertText(w[i]), i === gesucht));
  const bekannt = w.filter((_, i) => i !== gesucht);
  const antwort = w[gesucht];
  return {
    art: "dreieck", skizze: fertig({ strecken: streckenAus(ecken), boegen, marken: [] }, 30 * ganz(rnd, 0, 11)),
    frage: "Wie groß ist der Winkel α im Dreieck?", antwort, gegeben: bekannt,
    tipps: ["Die drei Winkel eines Dreiecks gehören zusammen.", "Alle drei Winkel haben zusammen eine feste Summe."],
    grund: grundFuer(rnd, "dreieck"),
    fehler: fehlerMap(antwort, [[bekannt[0] + bekannt[1], "Du hast die beiden bekannten Winkel addiert. Alle drei Winkel zusammen sollen eine feste Summe ergeben."]]),
  };
}

function gleichschenklig(rnd: Rnd): Fall {
  const w = ganz(rnd, 30, 75), spitze = 180 - 2 * w;
  const wV = ganz(rnd, 40, 70);
  const ecken: P[] = [[0, 0], [100, 0], [50, 50 * Math.tan(rad(wV))]];
  const variante = waehle(rnd, ["spitze", "basis", "andere"] as const);
  const gegeben = variante === "spitze" ? 2 : 0;
  const gesucht = variante === "spitze" ? 0 : variante === "basis" ? 2 : 1;
  const wert = [w, w, spitze], sicht = [wV, wV, 180 - 2 * wV];
  const antwort = wert[gesucht];
  const boegen = [gegeben, gesucht].map((i) => eckBogen(ecken, i, sicht[i], wertText(wert[i]), i === gesucht));
  const marken = [gleichMarke(ecken[0], ecken[2]), gleichMarke(ecken[1], ecken[2])];
  const fehler = variante === "spitze"
    ? fehlerMap(antwort, [[180 - spitze, "Das sind beide Basiswinkel zusammen. Ein Basiswinkel ist nur ein Teil davon."]])
    : variante === "basis"
      ? fehlerMap(antwort, [[180 - w, "So rechnest du mit nur einem Basiswinkel. Es gibt zwei gleiche Basiswinkel."]])
      : fehlerMap(antwort, [[180 - w, "Das ergänzt den Winkel zu 180°. Welcher Winkel ist an der anderen Basisecke genauso groß?"]]);
  return {
    art: "gleichschenklig", skizze: fertig({ strecken: streckenAus(ecken), boegen, marken }, 30 * ganz(rnd, 0, 11)),
    frage: "Das Dreieck hat zwei gleich lange Seiten. Wie groß ist α?", antwort, gegeben: [wert[gegeben]],
    tipps: variante === "andere"
      ? ["Zwei Seiten sind gleich lang. Das Dreieck ist gleichschenklig.", "Die Winkel an der Basis sind gleich groß."]
      : ["Zwei Seiten sind gleich lang. Das Dreieck ist gleichschenklig.", "Die zwei Winkel an der Basis sind gleich groß. Alle drei haben eine feste Summe."],
    grund: variante === "andere" ? undefined : grundFuer(rnd, "basisUndSumme"),
    fehler,
  };
}

/** Eckpunkte eines Vierecks aus den Innenwinkeln (gegen den Uhrzeigersinn), oder null, wenn es sich nicht gut schließt */
function viereckEcken(winkel: number[], l1: number): P[] | null {
  const d = [0]; for (let k = 1; k < 4; k++) d.push(d[k - 1] + (180 - winkel[k]));
  const l0 = 100;
  const u = (k: number): P => [Math.cos(rad(d[k])), Math.sin(rad(d[k]))];
  const rx = -(l0 * u(0)[0] + l1 * u(1)[0]), ry = -(l0 * u(0)[1] + l1 * u(1)[1]);
  const det = u(2)[0] * u(3)[1] - u(2)[1] * u(3)[0];
  if (Math.abs(det) < 0.2) return null;
  const l2 = (rx * u(3)[1] - ry * u(3)[0]) / det, l3 = (u(2)[0] * ry - u(2)[1] * rx) / det;
  if (l2 < 40 || l3 < 40 || l2 > 200 || l3 > 200) return null;
  const ecken: P[] = [[0, 0]];
  const ls = [l0, l1, l2];
  for (let k = 0; k < 3; k++) ecken.push([ecken[k][0] + ls[k] * u(k)[0], ecken[k][1] + ls[k] * u(k)[1]]);
  return ecken;
}
function viereckWinkel(rnd: Rnd, von: number, bis: number): number[] | null {
  const i = [ganz(rnd, von, bis), ganz(rnd, von, bis), ganz(rnd, von, bis)];
  const i3 = 360 - i[0] - i[1] - i[2];
  return i3 < von || i3 > bis ? null : [...i, i3];
}
function viereck(rnd: Rnd): Fall {
  for (let v = 0; v < 2000; v++) {
    const winkel = viereckWinkel(rnd, 55, 125), sicht = viereckWinkel(rnd, 60, 120);
    if (!winkel || !sicht) continue;
    const ecken = viereckEcken(sicht, ganz(rnd, 60, 130));
    if (!ecken) continue;
    const gesucht = ganz(rnd, 0, 3);
    const boegen = [0, 1, 2, 3].map((k) => eckBogen(ecken, k, sicht[k], wertText(winkel[k]), k === gesucht));
    const antwort = winkel[gesucht];
    const summe3 = 360 - antwort;
    return {
      art: "viereck", skizze: fertig({ strecken: streckenAus(ecken), boegen, marken: [] }, 30 * ganz(rnd, 0, 11)),
      frage: "Wie groß ist der Winkel α im Viereck?", antwort, gegeben: winkel.filter((_, k) => k !== gesucht),
      tipps: ["Ein Viereck lässt sich in zwei Dreiecke zerlegen.", "Alle vier Winkel haben zusammen eine feste Summe."],
      grund: grundFuer(rnd, "viereck"),
      fehler: fehlerMap(antwort, [[summe3, "Du hast die drei bekannten Winkel addiert. Alle vier zusammen sollen eine feste Summe ergeben."], [180 - antwort, "Ein Viereck hat vier Winkel. Die Summe ist größer als bei einem Dreieck."]]),
    };
  }
  throw new Error("Kein Viereck gefunden");
}

// ---- Parallelen ----
/** Sektoren an einem Schnittpunkt: 0 rechts oben, 1 links oben, 2 links unten, 3 rechts unten (gegen den Uhrzeigersinn) */
export type Beziehung = "scheitel" | "neben" | "stufe" | "wechsel" | "zwei";
export function beziehung(pg: 0 | 1, sg: number, pa: 0 | 1, sa: number): Beziehung | null {
  if (pg === pa) return sg === sa ? null : (sa === (sg + 2) % 4 ? "scheitel" : "neben");
  if (sa === sg) return "stufe";
  // Punkt 0 liegt auf der oberen, Punkt 1 auf der unteren Parallelen: innere Wechselwinkel
  const wechsel = pg === 0 ? (sg === 2 && sa === 0) || (sg === 3 && sa === 1) : (sg === 0 && sa === 2) || (sg === 1 && sa === 3);
  return wechsel ? "wechsel" : "zwei";
}
const sektorWert = (theta: number, s: number) => (s % 2 === 0 ? theta : 180 - theta);

function parallel(rnd: Rnd, zweiSchritte: boolean): Fall {
  let theta = ganz(rnd, 35, 145);
  if (Math.abs(theta - 90) < 10) theta += theta < 90 ? -15 : 15;
  const thetaV = ganz(rnd, 40, 140);
  const paare: [0 | 1, number, 0 | 1, number, Beziehung][] = [];
  for (const pg of [0, 1] as const) for (const pa of [0, 1] as const) for (let sg = 0; sg < 4; sg++) for (let sa = 0; sa < 4; sa++) {
    const b = beziehung(pg, sg, pa, sa);
    if (!b) continue;
    if (zweiSchritte ? b === "zwei" : b !== "zwei") paare.push([pg, sg, pa, sa, b]);
  }
  const [pg, sg, pa, sa, bez] = waehle(rnd, paare);
  const P: P = [0, 20], Q: P = [-40 / Math.tan(rad(thetaV)), -20];
  const u: P = [Math.cos(rad(thetaV)), Math.sin(rad(thetaV))];
  const xmin = Math.min(P[0], Q[0]) - 75, xmax = Math.max(P[0], Q[0]) + 75;
  const strecken: Strecke[] = [
    { a: [xmin, 20], b: [xmax, 20] }, { a: [xmin, -20], b: [xmax, -20] },
    { a: [P[0] + 30 * u[0], 20 + 30 * u[1]], b: [Q[0] - 30 * u[0], -20 - 30 * u[1]] },
  ];
  const sektor = (m: P, s: number, gesucht: boolean): Bogen => {
    const von = [0, thetaV, 180, 180 + thetaV][s], w = sektorWert(thetaV, s);
    return { m, von, bis: von + w, r: R_BOGEN, text: gesucht ? "α" : wertText(sektorWert(theta, s)), gesucht };
  };
  const punkt = (p: 0 | 1) => (p === 0 ? P : Q);
  const gegeben = sektorWert(theta, sg), antwort = sektorWert(theta, sa);
  const marken: Marke[] = [{ typ: "parallel1", p: [xmax - 22, 20], richtung: 0 }, { typ: "parallel1", p: [xmax - 22, -20], richtung: 0 }];
  const skizze = fertig({ strecken, boegen: [sektor(punkt(pg), sg, false), sektor(punkt(pa), sa, true)], marken }, waehle(rnd, [0, 0, 25, 335, 90]));
  const gleichWert = antwort === gegeben;
  const tipps: Record<Beziehung, [string, string]> = {
    scheitel: ["Die beiden Winkel liegen sich am Schnittpunkt gegenüber.", "Scheitelwinkel sind gleich groß."],
    neben: ["Die beiden Winkel liegen am Schnittpunkt nebeneinander.", "Nebenwinkel bilden zusammen eine gerade Linie."],
    stufe: ["Die Winkel liegen an zwei Parallelen auf derselben Seite der Querlinie.", "Stufenwinkel an Parallelen sind gleich groß."],
    wechsel: ["Die Winkel liegen zwischen den Parallelen auf verschiedenen Seiten der Querlinie.", "Wechselwinkel an Parallelen sind gleich groß."],
    zwei: [gleichWert ? "Das sind äußere Wechselwinkel. Du kommst mit zwei Schritten ans Ziel." : "Hier brauchst du zwei Schritte.", gleichWert ? "Gehe zuerst zur anderen Parallelen und dann zum gegenüberliegenden Winkel." : "Gehe zuerst zur anderen Parallelen und dann zum Nachbarwinkel."],
  };
  const satz: Record<Exclude<Beziehung, "zwei">, SatzKey> = { scheitel: "scheitel", neben: "neben", stufe: "stufe", wechsel: "wechsel" };
  return {
    art: zweiSchritte ? "parallel2" : "parallel", skizze, gegeben: [gegeben],
    frage: "Die Geraden mit den Pfeilen sind parallel. Wie groß ist α?", antwort, tipps: tipps[bez],
    grund: bez === "zwei" ? undefined : grundFuer(rnd, satz[bez]),
    fehler: {},
  };
}

// ---- Stufe 3: Außenwinkel am gleichschenkligen Dreieck, Zickzack, Außenwinkel am Dreieck, Parallelogramm ----
function aussenwinkel(rnd: Rnd): Fall {
  const w = ganz(rnd, 40, 75), spitze = 180 - 2 * w, aussen = 180 - w;
  const wV = ganz(rnd, 40, 70);
  const A: P = [0, 0], B: P = [100, 0], C: P = [50, 50 * Math.tan(rad(wV))], D: P = [165, 0];
  const strecken: Strecke[] = [{ a: A, b: B }, { a: B, b: C }, { a: C, b: A }, { a: B, b: D }];
  const gegebenAussen = rnd() < 0.5;
  const bAussen: Bogen = { m: B, von: 0, bis: 180 - wV, r: R_BOGEN, text: gegebenAussen ? wertText(aussen) : "α", gesucht: !gegebenAussen };
  const bSpitze = eckBogen([A, B, C], 2, 180 - 2 * wV, wertText(spitze), gegebenAussen);
  const antwort = gegebenAussen ? spitze : aussen;
  const marken = [gleichMarke(A, C), gleichMarke(B, C)];
  return {
    art: "aussen", skizze: fertig({ strecken, boegen: [bAussen, bSpitze], marken }, waehle(rnd, [0, 0, 30, 330])),
    frage: "Das Dreieck hat zwei gleich lange Seiten. Wie groß ist α?", antwort, gegeben: [gegebenAussen ? aussen : spitze],
    tipps: gegebenAussen
      ? ["Gehe in Schritten. Erst Nebenwinkel, dann gleiche Basiswinkel, dann Winkelsumme.", "Der Winkel innen neben dem gegebenen Winkel ist ein Basiswinkel."]
      : ["Gehe in Schritten. Erst Basiswinkel, dann Nebenwinkel.", "Die Basiswinkel sind gleich groß. Alle drei Winkel haben eine feste Summe."],
    fehler: fehlerMap(antwort, gegebenAussen
      ? [[180 - aussen, "Das ist ein Basiswinkel. Gesucht ist der Winkel an der Spitze."]]
      : [[w, "Das ist ein Basiswinkel. Gesucht ist der Winkel außen neben einem Basiswinkel."]]),
  };
}

/** Zickzack zwischen Parallelen: Teilwinkel bei A und B gegeben, gesucht ist der ganze Winkel bei C (Summe) */
function zickzack(rnd: Rnd): Fall {
  const a = ganz(rnd, 25, 80), b = ganz(rnd, 25, 80);
  const aV = ganz(rnd, 30, 75), bV = ganz(rnd, 30, 75);
  const tA = 20 / Math.sin(rad(aV)), tB = 20 / Math.sin(rad(bV));
  const C: P = [0, 0], A: P = [-tA * Math.cos(rad(aV)), 20], B: P = [-tB * Math.cos(rad(bV)), -20];
  const xmin = Math.min(A[0], B[0]) - 45, xmax = 55;
  const strecken: Strecke[] = [{ a: [xmin, 20], b: [xmax, 20] }, { a: [xmin, -20], b: [xmax, -20] }, { a: A, b: C }, { a: C, b: B }];
  const boegen: Bogen[] = [
    { m: A, von: 360 - aV, bis: 360, r: R_BOGEN, text: wertText(a), gesucht: false },
    { m: B, von: 0, bis: bV, r: R_BOGEN, text: wertText(b), gesucht: false },
    { m: C, von: 180 - aV, bis: 180 + bV, r: R_BOGEN, text: "α", gesucht: true },
  ];
  const marken: Marke[] = [{ typ: "parallel1", p: [xmax - 14, 20], richtung: 0 }, { typ: "parallel1", p: [xmax - 14, -20], richtung: 0 }];
  const antwort = a + b;
  return {
    art: "zickzack", skizze: fertig({ strecken, boegen, marken }, waehle(rnd, [0, 0, 90, 270])),
    frage: "Die Geraden mit den Pfeilen sind parallel. Wie groß ist α bei C?", antwort, gegeben: [a, b],
    tipps: ["Zeichne in Gedanken eine Parallele durch den Punkt C.", "So entstehen Wechselwinkel. Der Winkel bei C besteht aus zwei Teilen."],
    fehler: fehlerMap(antwort, [[a, "Das ist nur ein Teil des Winkels bei C. Gesucht ist der ganze Winkel."], [b, "Das ist nur ein Teil des Winkels bei C. Gesucht ist der ganze Winkel."], [180 - antwort, "Das ergänzt den Winkel zu 180°. Hier wird aber nichts zu 180° ergänzt."]]),
  };
}

/** Dreieck mit einem Innenwinkel bei A und dem Außenwinkel bei B gegeben, gesucht ist der Winkel bei C */
function dreieckAussen(rnd: Rnd): Fall {
  let a: number, b: number, c: number;
  do { a = ganz(rnd, 30, 80); b = ganz(rnd, 40, 100); c = 180 - a - b; } while (c < 25);
  const aussen = 180 - b;
  const sicht = sichtDreieck(rnd);
  const ecken = dreieckEcken(sicht[0], sicht[1]);
  const D: P = [ecken[1][0] + 60, 0];
  const strecken: Strecke[] = [...streckenAus(ecken), { a: ecken[1], b: D }];
  const boegen: Bogen[] = [
    eckBogen(ecken, 0, sicht[0], wertText(a), false),
    { m: ecken[1], von: 0, bis: 180 - sicht[1], r: R_BOGEN, text: wertText(aussen), gesucht: false },
    eckBogen(ecken, 2, sicht[2], wertText(c), true),
  ];
  return {
    art: "dreieckAussen", skizze: fertig({ strecken, boegen, marken: [] }, waehle(rnd, [0, 0, 30, 330])),
    frage: "Wie groß ist der Winkel α bei C?", antwort: c, gegeben: [a, aussen],
    tipps: ["Gehe in zwei Schritten. Erst der Winkel innen bei B, dann die Winkelsumme.", "Der Winkel innen bei B und der Winkel außen sind Nebenwinkel."],
    fehler: fehlerMap(c, [[b, "Das ist der Winkel innen bei B. Gesucht ist der Winkel bei C."], [a + aussen, "Der Winkel außen gehört nicht zu den drei Winkeln im Dreieck. Rechne erst den Winkel innen bei B aus."]]),
  };
}

function parallelogramm(rnd: Rnd): Fall {
  const alpha = rnd() < 0.5 ? ganz(rnd, 50, 80) : ganz(rnd, 100, 130);
  const alphaV = rnd() < 0.5 ? ganz(rnd, 55, 80) : ganz(rnd, 100, 125);
  const b = ganz(rnd, 60, 90);
  const A: P = [0, 0], B: P = [100, 0], D: P = [b * Math.cos(rad(alphaV)), b * Math.sin(rad(alphaV))];
  const C: P = [B[0] + D[0], B[1] + D[1]];
  const ecken = [A, B, C, D];
  const wert = [alpha, 180 - alpha, alpha, 180 - alpha], sicht = [alphaV, 180 - alphaV, alphaV, 180 - alphaV];
  const g = ganz(rnd, 0, 3), gegenueber = rnd() < 0.5;
  const a = gegenueber ? (g + 2) % 4 : (g + (rnd() < 0.5 ? 1 : 3)) % 4;
  const marken: Marke[] = [
    { typ: "parallel1", p: mitte(A, B), richtung: 0 }, { typ: "parallel1", p: mitte(D, C), richtung: 0 },
    { typ: "parallel2", p: mitte(A, D), richtung: alphaV }, { typ: "parallel2", p: mitte(B, C), richtung: alphaV },
  ];
  const antwort = wert[a];
  return {
    art: "parallelogramm",
    skizze: fertig({ strecken: streckenAus(ecken), boegen: [eckBogen(ecken, g, sicht[g], wertText(wert[g]), false), eckBogen(ecken, a, sicht[a], wertText(wert[a]), true)], marken }, waehle(rnd, [0, 0, 20, 340])),
    frage: "Die Gegenseiten sind parallel. Wie groß ist α?", antwort, gegeben: [wert[g]],
    tipps: gegenueber
      ? ["Die Winkel liegen an gegenüberliegenden Ecken des Parallelogramms.", "Winkel an gegenüberliegenden Ecken sind gleich groß."]
      : ["Die Winkel liegen an benachbarten Ecken des Parallelogramms.", "Winkel an benachbarten Ecken ergeben zusammen 180°."],
    grund: grundFuer(rnd, gegenueber ? "gegen" : "nachbar"),
    fehler: {},
  };
}

export const ARTEN: Record<Stufe, string[]> = {
  1: ["kreuz", "dreieck", "dreieckAussen", "dreieck", "kreuz"],
  2: ["parallel", "gleichschenklig", "viereck", "dreieckAussen", "parallel"],
  3: ["parallel2", "aussen", "zickzack", "dreieckAussen", "parallelogramm"],
};
/** höchstens so viele Hinweiskarten dürfen in der ganzen Stufe aufgedeckt werden */
export const HINWEIS_MAX: Record<Stufe, number> = { 1: 6, 2: 7, 3: 8 };

export function neuerFall(art: string, rnd: Rnd): Fall {
  switch (art) {
    case "kreuz": return kreuz(rnd);
    case "dreieck": return dreieck(rnd);
    case "gleichschenklig": return gleichschenklig(rnd);
    case "viereck": return viereck(rnd);
    case "parallel": return parallel(rnd, false);
    case "parallel2": return parallel(rnd, true);
    case "aussen": return aussenwinkel(rnd);
    case "parallelogramm": return parallelogramm(rnd);
    case "zickzack": return zickzack(rnd);
    case "dreieckAussen": return dreieckAussen(rnd);
  }
  throw new Error("Unbekannter Fall " + art);
}
/** Fälle einer Stufe in zufälliger Reihenfolge der Arten (die Zahl der Runden bleibt gleich) */
export const artenFuer = (stufe: Stufe, rnd: Rnd): string[] => misch(rnd, ARTEN[stufe]);

/** Antwort des Kindes bewerten: null = richtig, sonst Rückmeldung */
export function pruefeAntwort(fall: Fall, eingabe: number): string | null {
  if (eingabe === fall.antwort) return null;
  const f = fall.fehler[eingabe];
  if (f) return f;
  if (eingabe <= 0 || eingabe >= 180) return "Ein Winkel hier ist größer als 0° und kleiner als 180°.";
  return "Das stimmt noch nicht. Welcher Winkelsatz passt zu den Winkeln in der Skizze? Ein Hinweis kann helfen.";
}

// ---- Spuren: Jeder gelöste Winkel entscheidet, welches Merkmal die gesuchte Person hatte ----
export const PERSONEN_ZAHL = 6;
/** Merkmale, die man im Porträt sieht; der Satz steht nach „Die gesuchte Person …“ */
export const MERKMALE = {
  hut: { ja: "trug einen Hut.", nein: "trug keinen Hut." },
  brille: { ja: "trug eine Brille.", nein: "trug keine Brille." },
  schal: { ja: "trug einen Schal.", nein: "trug keinen Schal." },
  blume: { ja: "hatte eine Blume an der Jacke.", nein: "hatte keine Blume an der Jacke." },
  tasche: { ja: "hatte eine Tasche dabei.", nein: "hatte keine Tasche dabei." },
} as const;
export type Merkmal = keyof typeof MERKMALE;
export interface SpurenPlan {
  /** Merkmale je Person */
  personen: Record<Merkmal, boolean>[];
  taeter: number;
  /** je Runde das Merkmal und die Person, die dadurch ausscheidet */
  runden: { merkmal: Merkmal; raus: number }[];
}
/** In jeder Runde passt genau eine noch verdächtige Person nicht zum Merkmal der gesuchten Person; am Ende bleibt diese übrig */
export function spurenPlan(rnd: Rnd): SpurenPlan {
  const [taeter, ...rest] = misch(rnd, Array.from({ length: PERSONEN_ZAHL }, (_, i) => i));
  const folge = misch(rnd, Object.keys(MERKMALE) as Merkmal[]);
  const personen = Array.from({ length: PERSONEN_ZAHL }, () => ({ hut: false, brille: false, schal: false, blume: false, tasche: false }));
  folge.forEach((m, k) => {
    const v = rnd() < 0.5;
    personen[taeter][m] = v;
    rest.forEach((p, j) => { personen[p][m] = j === k ? !v : j > k ? v : rnd() < 0.5; });
  });
  return { personen, taeter, runden: folge.map((merkmal, k) => ({ merkmal, raus: rest[k] })) };
}
/** Die Zeugenaussage hängt an der Winkelart: eine Zeile für spitz, eine für 90° oder größer. Gültig ist die, die zu α passt. */
export function zeugenKarte(plan: SpurenPlan, runde: number, alpha: number): { spitz: string; sonst: string } {
  const { merkmal } = plan.runden[runde];
  const wahr = plan.personen[plan.taeter][merkmal];
  const satz = (ja: boolean) => MERKMALE[merkmal][ja ? "ja" : "nein"];
  return { spitz: satz(alpha < 90 ? wahr : !wahr), sonst: satz(alpha < 90 ? !wahr : wahr) };
}

// Prüfhilfen für den Test: Strahlenrichtungen an einem Punkt
export function strahlen(s: Skizze, m: P): number[] {
  const aus: number[] = [];
  for (const t of s.strecken) {
    const da = dist(t.a, m), db = dist(t.b, m), l = dist(t.a, t.b);
    if (da < 1e-6) aus.push(richtung(t.a, t.b));
    else if (db < 1e-6) aus.push(richtung(t.b, t.a));
    else if (Math.abs(da + db - l) < 1e-6) aus.push(richtung(t.a, t.b), richtung(t.b, t.a));
  }
  return aus;
}
