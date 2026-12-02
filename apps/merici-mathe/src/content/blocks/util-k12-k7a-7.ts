// Jahrgang 12/13 · Streifzug Kugelgeometrie (Datei k12-k7a): kugelgeo-abstand-grosskreis, kugelgeo-breitenkreis, kugelgeo-sachaufgaben.
// Siehe scratchpad q/DESIGN-KAP7.md (Streifzug). Erdumfang als Modell U = 40 000 km. Rundung „auf ganze km“ nur mit Taschenrechner.

import type { BlockDef, Content, Rng } from "../types";
import { W, cl, fm, step, tn, fe, numStep, choiceOf, pick, shuffle, coin, randInt, retry, mergeSteps,
} from "./util-k12-k7a";
import { regIn, singleFixed } from "./util-k12-k6";
import { sphereArc } from "./util-k12-k7";
import { keyless } from "@schule/luecken/src/content/helpers";
import { latFig, poleRouteFig } from "./util-k12-k7bild";

export const kg2Blocks: BlockDef[] = [];
const reg = regIn(kg2Blocks);
const DEG = "^{\\circ}";
const U0 = 40000;
const rnd = (x: number, d = 0): number => cl(Math.round(x * 10 ** d) / 10 ** d, 6);
/** Zahl als Klartext ohne TeX-Dünnraum (für `short`-Zeilen) */
const plt = (x: number): string => tn(x).replace(/\\,/g, "");
/** liegt x nahe an einer Rundungsgrenze (…,5 bei d Stellen)? */
const nearHalfOnly = (x: number, d = 0): boolean => { const f = (((x * 10 ** d) % 1) + 1) % 1; return Math.abs(f - 0.5) < 0.03; };
const kmTxt = (x: number) => `${tn(rnd(x))}\\text{ km}`;
const lonTxt = (x: number) => `${Math.abs(x)}° ${x >= 0 ? "O" : "W"}`;
const latTxt = (x: number) => `${Math.abs(x)}° ${x >= 0 ? "N" : "S"}`;
const U_NOTE = "Erdumfang U = 40 000 km (Modell)";
const bogenW = (alpha: number, U = U0, label = "b") => {
  const exact = sphereArc(alpha, U);
  const rounded = rnd(exact);
  return [
    W("Bogenlänge", "Die Bogenlänge ist der Anteil α : 360° vom Umfang des Großkreises.", `${label}=\\frac{\\alpha}{360${DEG}}\\cdot U=\\frac{${tn(alpha)}${DEG}}{360${DEG}}\\cdot ${tn(U)}\\text{ km}`),
    W("Ausrechnen", Number.isInteger(exact) ? "Das Ergebnis ist eine ganze Zahl." : "Mit dem Taschenrechner, auf ganze km gerundet.", `${label}${Number.isInteger(exact) ? "=" : "\\approx "}${tn(rounded)}\\text{ km}`),
  ];
};
const bogenStep = (alpha: number, o: { U?: number; row?: number; instr?: string; lead?: string } = {}) => {
  const U = o.U ?? U0;
  const exact = sphereArc(alpha, U);
  const s = numStep({
    instr: o.instr ?? "Berechne die Länge des Bogens auf dem Großkreis. Runde auf ganze km.", lead: o.lead ?? "b=", answer: exact, unit: "km", round: 0, roundLabel: "auf ganze km", width: 4,
    mistakes: [fe(alpha, "Das sind nur die Grad. Die Bogenlänge ist der Anteil α : 360° vom Umfang.", "Rechne α : 360° mal den Umfang.", 1,
      "Die Gradzahl allein ist keine Länge: Es fehlt der Anteil am Umfang.", `Richtig: b = ${plt(rnd(exact))} km.`, "Grad statt Länge", "b = (α : 360°) · U."), fe(rnd((alpha / 180) * U), "Der Anteil ist α : 360°, nicht α : 180°.", "Ein voller Umlauf sind 360°.", 1,
      "Ein voller Umlauf sind 360°, nicht 180°.", `Richtig: b = ${plt(rnd(exact))} km.`, "180° statt 360°", "b = (α : 360°) · U."), fe(rnd((alpha / 360) * 2 * Math.PI * U), "Hier wurde der Umfang noch einmal mit 2π multipliziert. U ist schon der Umfang des Großkreises.", "Bogenlänge = α : 360° mal U.", 1,
      "U ist bereits der Umfang: Der Faktor 2π ist doppelt.", `Richtig: b = ${plt(rnd(exact))} km.`, "2π zu viel", "b = (α : 360°) · U.")],
    hint: "Der volle Umlauf hat 360°: Welchen Anteil davon nimmt der Bogen ein, bevor du ihn mit U multiplizierst?",
    expl: "Die Bogenlänge ist der Anteil α : 360° vom Umfang U.",
    worked: bogenW(alpha, U),
  });
  s.hintRetry = `Rechne zuerst ${alpha} : 360 = ${fm(cl(alpha / 360, 4))}. Wie viel km sind das von ${fm(U)} km?`;
  return s;
};

// ===========================================================================
// 4. kugelgeo-abstand-grosskreis

function gkLv1(rng: Rng) {
  const alpha = pick(rng, [30, 45, 60, 90, 120, 135, 150]);
  const x1 = randInt(rng, -170, 170 - alpha);
  const x2 = x1 + alpha;
  if (Math.abs(x1) < 5 && Math.abs(x2) < 5) return null;
  if (nearHalfOnly(sphereArc(alpha))) return null;
  const mixed = x1 < 0 && x2 > 0;
  const s1 = numStep({
    instr: "Bestimme den Mittelpunktswinkel α zwischen den beiden Orten.", lead: "\\alpha=", unit: "°", answer: alpha, width: 3,
    mistakes: mixed ? [fe(Math.abs(Math.abs(x1) - Math.abs(x2)), "Die Orte liegen auf verschiedenen Seiten des Nullmeridians: Die Längen werden addiert.", "Eine Länge ist West, die andere Ost.", 0,
      "Auf verschiedenen Seiten des Nullmeridians addieren sich die Beträge der Längen.", `Richtig: α = ${alpha}°.`, "subtrahiert statt addiert", "Gegenüberliegende Seiten: Beträge addieren.")] : (x1 > 0 || x2 < 0 ? [fe(Math.abs(x1) + Math.abs(x2), "Beide Orte liegen auf derselben Seite des Nullmeridians: Die Längen werden subtrahiert.", "Beide Orte sind Ost oder beide West.", 0,
      "Auf derselben Seite des Nullmeridians ist der Winkel die Differenz der Längen.", `Richtig: α = ${alpha}°.`, "addiert statt subtrahiert", "Gleiche Seite: Beträge subtrahieren.")] : []),
    hint: `Liegen ${lonTxt(x1)} und ${lonTxt(x2)} auf derselben Seite des Nullmeridians? Was bedeutet das für den Winkel zwischen ihnen?`,
    expl: "Auf dem Äquator ist der Mittelpunktswinkel der Unterschied der geografischen Längen.",
    worked: [
      W("Längen vergleichen", mixed ? "Ein Ort liegt westlich, der andere östlich vom Nullmeridian: Die Beträge der Längen werden addiert." : "Beide Orte liegen auf derselben Seite des Nullmeridians: Der Winkel ist die Differenz der Längen.", mixed ? `\\alpha=\\left|${tn(x1)}\\right|+\\left|${tn(x2)}\\right|` : `\\alpha=\\left|${tn(x2)}-${x1 < 0 ? `\\left(${tn(x1)}\\right)` : tn(x1)}\\right|`),
      W("Ergebnis", "Der Winkel ist der Mittelpunktswinkel des Großkreisbogens (Äquator).", `\\alpha=${tn(alpha)}${DEG}`),
    ],
  });
  s1.hintRetry = mixed
    ? `Addiere die Beträge der Längen: ${Math.abs(x1)} + ${Math.abs(x2)}. Beide Seiten des Nullmeridians zählen.`
    : `Subtrahiere die beiden Längenwerte. Rechne (${x2}) − (${x1}) und nimm vom Ergebnis den Betrag.`;
  const s2 = bogenStep(alpha);
  return { intro: [{ t: "text" as const, parts: [`Zwei Orte A (${lonTxt(x1)}) und B (${lonTxt(x2)}) liegen auf dem Äquator. ${U_NOTE}.`] }], steps: [s1, s2], context: `gk1-${alpha}` };
}
function gkLv2(rng: Rng) {
  const same = coin(rng);
  const l = randInt(rng, -170, 170);
  const p1 = randInt(rng, 5, 70);
  const p2 = same ? randInt(rng, 5, 70) : randInt(rng, 5, 60);
  if (same && p1 === p2) return null;
  const n1 = coin(rng) ? 1 : -1;
  const lat1 = p1 * n1, lat2 = same ? p2 * n1 : -p2 * n1;
  const alpha = same ? Math.abs(p1 - p2) : p1 + p2;
  if (alpha < 12 || alpha > 125) return null;
  const exact = sphereArc(alpha);
  if (nearHalfOnly(exact)) return null;
  const s1 = numStep({
    instr: "Bestimme den Mittelpunktswinkel α zwischen A und B.", lead: "\\alpha=", unit: "°", answer: alpha, width: 3,
    mistakes: [fe(same ? p1 + p2 : Math.abs(p1 - p2), same ? "Beide Orte liegen auf derselben Seite des Äquators: Die Breiten werden subtrahiert." : "Auf verschiedenen Seiten des Äquators addieren sich die Breiten.", same ? "Beide Breiten haben dieselbe Himmelsrichtung." : "Eine Breite ist Nord, die andere Süd.", 0,
      same ? "Gleiche Seite des Äquators: Der Winkel ist die Differenz der Breiten." : "Verschiedene Seiten des Äquators: Der Winkel ist die Summe der Breiten.", `Richtig: α = ${alpha}°.`, same ? "addiert statt subtrahiert" : "subtrahiert statt addiert", "Gleiche Seite: Differenz; verschiedene Seiten: Summe.")],
    hint: `A liegt bei ${latTxt(lat1)} und B bei ${latTxt(lat2)}: Wie kommst du von den beiden Breiten zum Mittelpunktswinkel?`,
    expl: "Beide Orte liegen auf demselben Längengrad: Der Winkel ist der Unterschied der Breiten, bei verschiedenen Seiten des Äquators die Summe.",
    worked: [
      W("Breiten vergleichen", same ? "Beide Orte liegen auf derselben Seite des Äquators: Differenz der Breiten." : "Die Orte liegen auf verschiedenen Seiten des Äquators: Die Breiten addieren sich.", same ? `\\alpha=\\left|${tn(p1)}${DEG}-${tn(p2)}${DEG}\\right|` : `\\alpha=${tn(p1)}${DEG}+${tn(p2)}${DEG}`),
      W("Ergebnis", "Der Winkel liegt in der Meridianebene.", `\\alpha=${tn(alpha)}${DEG}`),
    ],
  });
  s1.hintRetry = same
    ? `Subtrahiere die Breiten: ${p1}° − ${p2}°; nimm den Betrag.`
    : `Addiere die Beträge der Breiten: ${p1}° + ${p2}°.`;
  const s2 = bogenStep(alpha);
  return { intro: [{ t: "text" as const, parts: [`Die Orte A (${latTxt(lat1)}, ${lonTxt(l)}) und B (${latTxt(lat2)}, ${lonTxt(l)}) liegen auf demselben Längengrad. ${U_NOTE}.`] }], steps: [s1, s2], context: `gk2-${same ? "gleich" : "versch"}` };
}
function gkLv3(rng: Rng) {
  const lA = randInt(rng, 10, 170);
  const north = coin(rng);
  const p1 = randInt(rng, 20, 75), p2 = coin(rng) ? p1 : randInt(rng, 20, 75);
  const alpha = 180 - p1 - p2;
  if (alpha < 20) return null;
  const exact = sphereArc(alpha);
  if (nearHalfOnly(exact)) return null;
  const sg = north ? 1 : -1;
  const s1 = numStep({
    instr: "Bestimme den Mittelpunktswinkel α auf dem kürzesten Weg: Er führt über den Pol.", lead: "\\alpha=", unit: "°", answer: alpha, width: 3,
    mistakes: [fe(Math.abs(p1 - p2) === 0 ? 90 - p1 : Math.abs(p1 - p2), "Das ist der Winkel entlang des Längengrades – die beiden Orte liegen auf Gegenmeridianen.", "Beide Orte sind je (90° − φ) vom Pol entfernt.", 0,
      "Der kürzeste Weg führt über den Pol: Die Poldistanzen werden addiert.", `Richtig: α = ${alpha}°.`, "Weg entlang des Längengrades", "α = (90° − φ₁) + (90° − φ₂)."), fe(p1 + p2, "Das ist die Summe der Breiten. Gesucht ist die Summe der beiden Poldistanzen.", "Poldistanz = 90° − φ.", 0,
      "Gesucht ist die Summe der Poldistanzen, nicht der Breiten.", `Richtig: α = ${alpha}°.`, "Breiten statt Poldistanzen", "Poldistanz = 90° − φ."), ...(p1 === p2 ? [fe(90 - p1, "Das ist nur die Poldistanz eines Ortes; der Weg führt von A über den Pol zu B.", "Beide Orte sind je (90° − φ) vom Pol entfernt.", 0,
      "Der Weg geht über den Pol: beide Poldistanzen zählen.", `Richtig: α = ${alpha}°.`, "nur eine Poldistanz", "α = 2 · (90° − φ).")] : [])],
    hint: `A liegt bei ${latTxt(p1 * sg)}, B bei ${latTxt(p2 * sg)}: Wie weit ist jeder Ort vom Pol entfernt?`,
    expl: "Die Längen unterscheiden sich um 180°: Der kürzeste Weg führt über den Pol. Jeder Ort ist (90° − φ) vom Pol entfernt.",
    worked: [
      W("Poldistanzen", "Der Abstand eines Ortes vom Pol ist 90° − φ.", `\\alpha=\\left(90${DEG}-${tn(p1)}${DEG}\\right)+\\left(90${DEG}-${tn(p2)}${DEG}\\right)`),
      W("Ergebnis", "Zusammenfassen.", `\\alpha=180${DEG}-${tn(p1)}${DEG}-${tn(p2)}${DEG}=${tn(alpha)}${DEG}`),
    ],
  });
  s1.hintRetry = `A ist ${90 - p1} Grad vom Pol entfernt. Wie viele solche Poldistanzen zählt der Weg von A über den Pol nach B?`;
  const s2 = bogenStep(alpha);
  return { intro: [{ t: "text" as const, parts: [`Die Orte A (${latTxt(p1 * sg)}, ${lonTxt(lA)}) und B (${latTxt(p2 * sg)}, ${lonTxt(lA - 180)}) liegen auf Gegenmeridianen. ${U_NOTE}.`] }, keyless(poleRouteFig(p1 * sg, p2 * sg, lA, false))], steps: [s1, s2], context: `gk3-${p1 === p2 ? "gleich" : "versch"}` };
}
reg("kugelgeo-abstand-grosskreis", gkLv1, gkLv2, gkLv3);

// ===========================================================================
// 5. kugelgeo-breitenkreis

const BODIES = [
  { id: "erde", U: 40000, txt: "Die Erde hat am Äquator den Umfang 40 000 km." },
  { id: "planet", U: 24000, txt: "Ein Planet hat am Äquator den Umfang 24 000 km." },
  { id: "mond", U: 12000, txt: "Ein Mond hat am Äquator den Umfang 12 000 km." },
  { id: "planet2", U: 36000, txt: "Ein Planet hat am Äquator den Umfang 36 000 km." },
  { id: "zwerg", U: 8000, txt: "Ein Zwergplanet hat am Äquator den Umfang 8 000 km." },
  { id: "planet3", U: 20000, txt: "Ein Planet hat am Äquator den Umfang 20 000 km." },
  { id: "mond2", U: 16000, txt: "Ein Mond hat am Äquator den Umfang 16 000 km." },
  { id: "planet4", U: 28000, txt: "Ein Planet hat am Äquator den Umfang 28 000 km." },
  { id: "planet5", U: 32000, txt: "Ein Planet hat am Äquator den Umfang 32 000 km." },
  { id: "zwerg2", U: 6000, txt: "Ein Zwergplanet hat am Äquator den Umfang 6 000 km." },
];
function bkLv1a(rng: Rng) {
  const b = pick(rng, BODIES);
  const north = coin(rng);
  const phi = 60;
  const val = b.U / 2;
  const pad = (t: string) => (coin(rng) ? `genau ${t}` : t);
  const rightTxt = pad("die Hälfte des Äquatorumfangs");
  const opts = shuffle(rng, ["ein Viertel des Äquatorumfangs", "ein Drittel des Äquatorumfangs", "zwei Drittel des Äquatorumfangs", "drei Viertel des Äquatorumfangs", "das Doppelte des Äquatorumfangs"]).slice(0, 2).map(pad).concat([pad("so viel wie der Äquatorumfang")]);
  const s1 = step(`Der Umfang des Breitenkreises ${phi}° ${north ? "N" : "S"} beträgt …`, [choiceOf(rng, rightTxt, opts.map((t) => ({ text: t, message: t.includes("so viel wie") ? "Der Breitenkreis ist kleiner als der Äquator: sein Radius ist R · cos(φ), also kleiner als R." : "Der Radius des Breitenkreises ist R · cos(60°); cos(60°) = ½.", why: "Der Umfang wächst und schrumpft mit dem Radius: U_φ = U · cos(φ).", next: "cos(60°) = ½." })), 0)], `Der Äquatorumfang ist ${fm(b.U)} km: Welchen Anteil davon hat der Breitenkreis ${phi}° ${north ? "N" : "S"}?`, rightTxt, [
    { ...W("Radius des Breitenkreises", "In der Skizze ist der Radius des Breitenkreises die Ankathete im Dreieck mit Winkel φ und Hypotenuse R.", `r_{\\varphi}=R\\cdot\\cos(\\varphi)`), show: [latFig(north ? phi : -phi)] },
    W("Umfang", "Der Umfang ist proportional zum Radius.", `U_{${phi}${DEG}}=U\\cdot\\cos(60${DEG})=U\\cdot\\frac{1}{2}`),
  ]);
  const s2 = numStep({
    instr: "Berechne den Umfang dieses Breitenkreises.", lead: `U_{${phi}${DEG}}=`, unit: "km", answer: val, width: 4,
    mistakes: [fe(b.U / 4, "Das ist ein Viertel. cos(60°) ist ½.", "cos(60°) = ½.", 1,
      "Der Breitenkreisradius ist R·cos(60°) = ½R, nicht ¼R.", `Richtig: U = ${val} km.`, "falscher cos-Wert", "cos(60°) = ½."), fe(b.U, "So groß ist der Äquator. Der Breitenkreis ist kleiner.", "Multipliziere U mit cos(60°).", 1,
      "Der Breitenkreis ist kleiner als der Äquator: Es fehlt der Faktor cos(60°).", `Richtig: U = ${val} km.`, "Äquatorumfang", "U_φ = U · cos(φ)."), fe(cl(b.U * Math.cos((phi * Math.PI) / 180) * 2, 4), "Hier wurde mit 2 multipliziert statt durch 2 geteilt.", "cos(60°) = ½.", 1,
      "cos(60°) = ½: Der Umfang wird halbiert, nicht verdoppelt.", `Richtig: U = ${val} km.`, "verdoppelt", "U_φ = U · cos(φ).")].filter((x) => x.value !== val),
    hint: `Der Radius des Breitenkreises ist R · cos(60°) = ½R: Welchen Anteil hat sein Umfang dann vom Äquatorumfang ${fm(b.U)} km?`,
    expl: "Der Radius des Breitenkreises ist R · cos(60°) = ½R. Was folgt für den Umfang?",
    worked: [
      W("Formel", "Der Umfang des Breitenkreises ist U mal Kosinus der Breite.", `U_{\\varphi}=U\\cdot\\cos(\\varphi)`),
      W("Einsetzen", "cos(60°) = ½.", `U_{60${DEG}}=${tn(b.U)}\\text{ km}\\cdot\\frac{1}{2}=${tn(val)}\\text{ km}`),
    ],
  });
  s2.hintRetry = `Setze φ = 60° in cos(φ) ein. Welchen Faktor erhältst du?`;
  return { intro: [{ t: "text" as const, parts: [b.txt] }], steps: [s1, s2], context: `breitenkreis1-${b.id}` };
}
function bkLv1(rng: Rng) {
  if (rng() < 0.3) return bkLv1a(rng);
  const b = pick(rng, BODIES);
  const phi = pick(rng, [0, 30, 40, 45, 50, 25, 35]);
  const hem = coin(rng) ? "N" : "S";
  const Uphi = b.U * Math.cos((phi * Math.PI) / 180);
  if (nearHalfOnly(Uphi)) return null;
  const opts = phi === 0 ? [pick(rng, ["deutlich kleiner als der Äquatorumfang", "kleiner als der Äquatorumfang"]), "genauso groß wie der Äquatorumfang", pick(rng, ["etwas größer als der Äquatorumfang", "größer als der Äquatorumfang"])] : ["kleiner als der Äquatorumfang", "genauso groß wie der Äquatorumfang", "größer als der Äquatorumfang"];
  const rIdx = phi === 0 ? 1 : 0;
  const s1 = step(`Der Umfang des Breitenkreises ${phi === 0 ? "0° (Äquator)" : `${phi}° ${hem}`} ist …`, [choiceOf(rng, opts[rIdx], opts.filter((_, i) => i !== rIdx).map((t) => ({ text: t, message: phi === 0 ? "Der Äquator hat den vollen Umfang: cos(0°) = 1." : "Der Radius des Breitenkreises ist R · cos(φ) mit cos(φ) < 1: Er ist kleiner als R.", why: "Nur der Äquator (φ = 0°) hat den vollen Umfang.", next: "Vergleiche R · cos(φ) mit R." })), 0)], `Beim Breitenkreis ${phi === 0 ? "0° (Äquator)" : `${phi}° ${hem}`}: Wie groß ist cos(${phi}°) im Vergleich zu 1?`, opts[rIdx], [
    { ...W("Radius", "In der Skizze ist der Radius die Ankathete im Dreieck mit Winkel φ und Hypotenuse R.", "r_{\\varphi}=R\\cdot\\cos(\\varphi)"), show: [latFig(hem === "N" ? phi : -phi)] },
    W("Vergleich", phi === 0 ? "Für φ = 0° ist cos(φ) = 1, also $r_{\\varphi}=R$." : "Für φ > 0° ist cos(φ) < 1, also $r_{\\varphi}<R$.", phi === 0 ? "\\cos(0^{\\circ})=1" : "\\cos(\\varphi)<1"),
  ]);
  const s2 = numStep({
    instr: "Berechne den Umfang dieses Breitenkreises. Runde auf ganze km.", lead: `U_{${phi}${DEG}}=`, unit: "km", answer: Uphi, round: 0, roundLabel: "auf ganze km", width: 4,
    mistakes: [fe(b.U, "So groß ist der Äquator. Der Breitenkreis ist kleiner.", "Multipliziere U mit cos(φ).", 1,
      "Der Breitenkreis ist kleiner als der Äquator: Der Faktor cos(φ) fehlt.", `Richtig: U ≈ ${plt(rnd(Uphi))} km.`, "Äquatorumfang", "U_φ = U · cos(φ)."), fe(rnd(b.U * Math.sin((phi * Math.PI) / 180)), "Hier steht der Sinus. Der Radius des Breitenkreises ist R · cos(φ).", "Die Ankathete zum Winkel φ ist R · cos(φ).", 1,
      "Im Querschnitt ist der Radius die Ankathete: R·cos(φ), nicht R·sin(φ).", `Richtig: U ≈ ${plt(rnd(Uphi))} km.`, "sin statt cos", "r_φ = R·cos(φ).")],
    hint: `Beim Breitenkreis ${phi}° ${hem}: Welchen Anteil vom Äquatorumfang ${fm(b.U)} km bestimmt cos(${phi}°)?`,
    expl: "Der Radius des Breitenkreises ist R · cos(φ). Was folgt für den Umfang?",
    worked: [
      W("Formel", "Umfang mal Kosinus der Breite.", "U_{\\varphi}=U\\cdot\\cos(\\varphi)"),
      W("Einsetzen", "Mit dem Taschenrechner (Gradmaß), auf ganze km gerundet.", `U_{${phi}${DEG}}=${tn(b.U)}\\text{ km}\\cdot\\cos(${phi}${DEG})\\approx ${tn(rnd(Uphi))}\\text{ km}`),
    ],
  });
  if (phi !== 0) s2.hintRetry = `Multipliziere ${b.U} km mit cos(${phi}°) am Taschenrechner.`;
  return { intro: [{ t: "text" as const, parts: [b.txt] }], steps: [s1, s2], context: `breitenkreis1b-${b.id}-${phi}` };
}
function bkLv2(rng: Rng) {
  const easy = rng() < 0.25;
  const phi = easy ? 60 : pick(rng, [25, 30, 35, 40, 45, 48, 50, 52, 55, 65]);
  const dl = pick(rng, [30, 45, 60, 90, 180]);
  const Uphi = U0 * Math.cos((phi * Math.PI) / 180);
  const arc = (dl / 360) * Uphi;
  if (nearHalfOnly(Uphi) || nearHalfOnly(arc)) return null;
  if (rnd(arc) !== rnd((dl / 360) * rnd(Uphi))) return null;
  const s1 = numStep({
    instr: `Berechne den Umfang des Breitenkreises ${phi}° N.${easy ? "" : " Runde auf ganze km."}`, lead: `U_{${phi}${DEG}}=`, unit: "km", answer: Uphi, ...(easy ? {} : { round: 0, roundLabel: "auf ganze km" }), width: 4,
    mistakes: [fe(U0, "So groß ist der Äquator. Der Breitenkreis ist kleiner.", "Multipliziere U mit cos(φ).", 1,
      "Der Breitenkreis ist kleiner als der Äquator: Der Faktor cos(φ) fehlt.", `Richtig: U ≈ ${plt(rnd(Uphi))} km.`, "Äquatorumfang", "U_φ = U · cos(φ)."), fe(rnd(U0 * Math.sin((phi * Math.PI) / 180)), "Hier steht der Sinus. Der Radius des Breitenkreises ist R · cos(φ).", "Die Ankathete zum Winkel φ ist R · cos(φ).", 1,
      "Im Querschnitt ist der Radius die Ankathete: R·cos(φ), nicht R·sin(φ).", `Richtig: U ≈ ${plt(rnd(Uphi))} km.`, "sin statt cos", "r_φ = R·cos(φ).")].filter((x) => Math.abs(x.value - Uphi) > 1),
    hint: `Beim Breitenkreis ${phi}° N: Welchen Wert hat cos(${phi}°), und was folgt daraus für U · cos(φ)?`,
    expl: "Umfang des Breitenkreises = U · cos(φ).",
    worked: [
      W("Formel", "Umfang mal Kosinus der Breite.", `U_{\\varphi}=U\\cdot\\cos(\\varphi)`),
      W("Einsetzen", easy ? "cos(60°) = ½." : "Mit dem Taschenrechner (Gradmaß).", easy ? `U_{60${DEG}}=${tn(U0)}\\text{ km}\\cdot\\frac{1}{2}=${tn(Uphi)}\\text{ km}` : `U_{${phi}${DEG}}=${tn(U0)}\\text{ km}\\cdot\\cos(${phi}${DEG})\\approx ${tn(rnd(Uphi))}\\text{ km}`),
    ],
  });
  s1.hintRetry = `Multipliziere ${U0} km mit cos(${phi}°) am Taschenrechner.`;
  const s2 = numStep({
    instr: `Wie lang ist der Bogen auf diesem Breitenkreis zwischen zwei Orten, deren Längen sich um ${dl}° unterscheiden?${easy ? " Auf ganze km gerundet." : " Runde auf ganze km."}`, lead: "b=", unit: "km", answer: arc, round: 0, roundLabel: "auf ganze km", width: 4,
    mistakes: [fe(rnd((dl / 360) * U0), "Das wäre der Bogen auf dem Äquator. Auf dem Breitenkreis zählt sein kleinerer Umfang.", "Anteil Δλ : 360° vom Umfang des Breitenkreises.", 1,
      "Der Bogen zählt vom Umfang des Breitenkreises, nicht des Äquators.", `Richtig: b ≈ ${plt(rnd(arc))} km.`, "Äquator statt Breitenkreis", "b = (Δλ : 360°) · U_φ."), fe(dl, "Das sind nur die Grad. Der Bogen ist der Anteil Δλ : 360° vom Umfang.", "Rechne Δλ : 360° mal U_φ.", 1,
      "Die Gradzahl allein ist keine Länge: Es fehlt der Anteil am Umfang.", `Richtig: b ≈ ${plt(rnd(arc))} km.`, "Grad statt Länge", "b = (Δλ : 360°) · U_φ.")].filter((x) => Math.abs(x.value - arc) > 1),
    hint: `Die Längen unterscheiden sich um ${dl}°: Welchen Anteil des Breitenkreisumfangs nimmt dieser Bogen ein?`,
    expl: "Der Anteil Δλ : 360° vom Umfang des Breitenkreises.",
    worked: [
      W("Anteil", "Der Bogen ist der Anteil Δλ : 360° vom Umfang des Breitenkreises.", `b=\\frac{\\Delta\\lambda}{360${DEG}}\\cdot U_{\\varphi}=\\frac{${dl}${DEG}}{360${DEG}}\\cdot ${tn(rnd(Uphi))}\\text{ km}`),
      W("Ergebnis", Number.isInteger(arc) ? "Das Ergebnis ist eine ganze Zahl." : "Auf ganze km gerundet.", `b${Number.isInteger(arc) ? "=" : "\\approx "}${tn(rnd(arc))}\\text{ km}`),
    ],
  });
  s2.hintRetry = `Der Anteil ist ${dl} : 360 = ${fm(cl(dl / 360, 4))}. Wie viel km sind das vom Umfang des Breitenkreises?`;
  return { intro: [{ t: "text" as const, parts: [`Zwei Orte liegen auf dem Breitenkreis ${phi}° N. ${U_NOTE}.`] }, keyless(latFig(phi))], steps: [s1, s2], context: `breitenkreis2-${easy ? "60" : phi}` };
}
function bkLv3(rng: Rng) {
  const phi = pick(rng, [25, 30, 35, 40, 45, 50, 55, 60, 65, 70]);
  const lA = randInt(rng, 10, 170), hem = coin(rng) ? "N" : "S";
  const cosv = Math.cos((phi * Math.PI) / 180);
  const half = (U0 * cosv) / 2;
  const alphaPole = 180 - 2 * phi;
  const pole = sphereArc(alphaPole);
  if (nearHalfOnly(half) || nearHalfOnly(pole)) return null;
  const diff = rnd(half) - rnd(pole);
  if (rnd(half - pole) !== diff) return null;
  const s1 = numStep({ instr: "Wie lang ist der Weg entlang des Breitenkreises? Runde auf ganze km.", lead: "s_1=", unit: "km", answer: half, round: 0, roundLabel: "auf ganze km", width: 4, mistakes: [fe(rnd(U0 * cosv), "Das ist der ganze Breitenkreis. Die Orte liegen auf Gegenmeridianen: Der Weg ist der halbe Umfang.", "Gegenmeridiane: 180° von 360°.", 1,
      "Die Gegenmeridiane teilen den Breitenkreis: Der Weg ist der halbe Umfang.", `Richtig: s₁ ≈ ${plt(rnd(half))} km.`, "voller Umfang", "s₁ = ½ · U_φ.")].filter((x) => Math.abs(x.value - half) > 1), hint: "Die Längen unterscheiden sich um 180°: Der Weg ist der halbe Umfang des Breitenkreises.", worked: [
    { ...W("Halber Umfang", "Gegenmeridiane: Der Weg auf dem Breitenkreis ist der halbe Umfang; sein Radius ist R · cos(φ).", `s_1=\\frac{1}{2}\\cdot U\\cdot\\cos(${phi}${DEG})`), show: [latFig(hem === "N" ? phi : -phi)] },
    W("Einsetzen", "Mit dem Taschenrechner, auf ganze km gerundet.", `s_1=\\frac{1}{2}\\cdot ${tn(U0)}\\text{ km}\\cdot\\cos(${phi}${DEG})\\approx ${tn(rnd(half))}\\text{ km}`),
  ] });
  const s2 = numStep({ instr: "Wie lang ist der Weg über den Pol (Großkreis)? Runde auf ganze km.", lead: "s_2=", unit: "km", answer: pole, round: 0, roundLabel: "auf ganze km", width: 4, mistakes: [fe(rnd(sphereArc(90 - phi)), "Das ist nur der Weg von einem Ort bis zum Pol. Der Weg geht bis zum zweiten Ort.", "Beide Orte sind je (90° − φ) vom Pol entfernt.", 1,
      "Der Weg über den Pol enthält beide Poldistanzen.", `Richtig: s₂ ≈ ${plt(rnd(pole))} km.`, "nur eine Poldistanz", "α = 2 · (90° − φ)."), fe(rnd(sphereArc(180 - phi)), "Der Winkel ist 2 · (90° − φ), nicht 180° − φ.", "Beide Orte sind je (90° − φ) vom Pol entfernt.", 1,
      "Der Winkel ist 2·(90° − φ), nicht 180° − φ.", `Richtig: s₂ ≈ ${plt(rnd(pole))} km.`, "falsche Formel", "α = 2 · (90° − φ).")].filter((x) => Math.abs(x.value - pole) > 1), hint: "Beide Orte sind je (90° − φ) vom Pol entfernt: α = 2 · (90° − φ).", worked: [
    W("Mittelpunktswinkel", "Je (90° − φ) bis zum Pol und vom Pol zum anderen Ort.", `\\alpha=2\\cdot\\left(90${DEG}-${phi}${DEG}\\right)=${alphaPole}${DEG}`),
    ...bogenW(alphaPole, U0, "s_2").slice(0, 2),
  ] });
  const s3 = numStep({ instr: "Wie viel kürzer ist der Weg über den Pol?", lead: "s_1-s_2=", unit: "km", answer: diff, width: 4, mistakes: [fe(cl(rnd(half) + rnd(pole)), "Der Unterschied ist die Differenz, nicht die Summe.", "Subtrahiere den kürzeren Weg vom längeren.", 1,
      "Gesucht ist die Differenz der beiden Wege.", `Richtig: Δs = ${plt(diff)} km.`, "Summe statt Differenz", "Δs = s₁ − s₂.")], hint: "Ziehe den kürzeren Weg vom längeren ab: Wie viel km liegen zwischen s₁ und s₂?", expl: "Differenz der beiden Wege (mit den gerundeten Werten).", worked: [
    W("Differenz", "Längerer Weg minus kürzerer Weg.", `s_1-s_2=${tn(rnd(half))}\\text{ km}-${tn(rnd(pole))}\\text{ km}`),
    W("Ergebnis", "Der Weg über den Pol ist kürzer.", `s_1-s_2=${tn(diff)}\\text{ km}`),
  ] });
  const longer = coin(rng);
  const pol = pick(rng, ["Der Weg über den Pol", "Der Großkreisweg über den Pol", "Der Weg über den Pol (Großkreisbogen)", "Der Polweg"]);
  const brk = pick(rng, ["Der Weg entlang des Breitenkreises", "Der Weg auf dem Breitenkreis", "Der Kleinkreisweg", "Der Breitenkreisweg"]);
  const gl = pick(rng, ["Beide Wege sind gleich lang", "Beide sind gleich lang", "Beide Wege haben dieselbe Länge"]);
  const kRight = longer ? brk : pol;
  const kWrong1 = longer ? pol : brk;
  const optsKurz = [kRight, kWrong1, gl];
  const s4 = step(`Welcher Weg ist ${longer ? "länger" : "kürzer"}?`, [choiceOf(rng, optsKurz[0], optsKurz.slice(1).map((t) => ({ text: t, message: t === gl ? "Die beiden Wege haben unterschiedliche Längen." : `Der Breitenkreisweg ist ${fm(rnd(half))} km lang, der Weg über den Pol nur ${fm(rnd(pole))} km.`, why: "Der Großkreisbogen ist die kürzeste Verbindung.", next: "Vergleiche die beiden Längen." })), 0)], "Vergleiche s₁ und s₂: Welcher Wert ist größer, welcher kleiner?", optsKurz[0], [
    W("Vergleich", "Der kleinere Wert gehört zum kürzeren Weg.", `${tn(rnd(pole))}\\text{ km}<${tn(rnd(half))}\\text{ km}`),
    W("Ergebnis", longer ? "Der Breitenkreisweg ist länger." : "Der Weg über den Pol ist kürzer.", "s_2<s_1"),
  ]);
  const rightS = longer
    ? pick(rng, ["Er liegt auf einem Kleinkreis.", "Er liegt auf einem Kleinkreis; der Großkreisbogen ist der kürzeste Weg.", "Der Weg liegt auf einem Kleinkreis der Kugel."])
    : pick(rng, ["Er liegt auf einem Großkreis.", "Er liegt auf einem Großkreis, dem kürzesten Weg zwischen zwei Punkten der Kugel.", "Der Weg liegt auf einem Großkreis der Kugel."]);
  const wrongS = longer
    ? ["Er liegt auf einem Großkreis.", "Er ist länger, weil er den Pol umgeht.", "Er verläuft auf einem Kleinkreis, der kürzer ist als der Großkreis.", "Er ist länger, weil Großkreise gekrümmter sind.", "Er ist gerade."]
    : ["Er verläuft entlang des Breitenkreises.", "Er ist länger, weil er den Pol berührt.", "Er liegt auf einem Kleinkreis.", "Er verläuft auf einem Breitenkreis, der den Pol berührt.", "Er ist kürzer, weil Kleinkreise flacher sind."];
  const s5 = step(`Warum ist dieser Weg ${longer ? "länger" : "kürzer"}?`, [choiceOf(rng, rightS, shuffle(rng, wrongS).slice(0, 2).map((t) => ({ text: t, message: "Das ist kein Grund.", why: "Der kürzeste Weg zwischen zwei Punkten der Kugel liegt auf einem Großkreis.", next: "Auf welcher Art von Kreis liegt der kürzeste Weg?" })), 0)], `Der Breitenkreis bei φ = ${phi}° ist ein Kleinkreis, der Weg über den Pol ein Großkreisbogen. Welcher Bogen ist bei gleichem Mittelpunktswinkel länger?`, rightS, [
    W("Kürzester Weg", "Der kürzeste Weg liegt auf einem Großkreis.", "\\text{Großkreisbogen}<\\text{Kleinkreisbogen}"),
    W("Breitenkreis", "Der Breitenkreis ist ein Kleinkreis.", `\\varphi=${phi}${DEG}\\neq 0${DEG}`),
  ]);
  const both = mergeSteps("Wie lang sind beide Wege: entlang des Breitenkreises und über den Pol (Großkreis)? Runde auf ganze km.", [s1, s2], { line: true, hint: `Bei φ = ${phi}°: Der Breitenkreisweg ist der halbe Umfang. Wie weit ist jeder Ort vom Pol entfernt?`, expl: `s₁ ≈ ${rnd(half)} km, s₂ ≈ ${rnd(pole)} km` });
  both.hintRetry = `Der halbe Äquatorumfang ist ${fm(U0 / 2)} km; multipliziere ihn mit cos(${phi}°).`;
  return { intro: [{ t: "text" as const, parts: [`Die Orte A (${phi}° ${hem}, ${lonTxt(lA)}) und B (${phi}° ${hem}, ${lonTxt(lA - 180)}) liegen auf Gegenmeridianen. ${U_NOTE}.`] }, keyless(poleRouteFig(hem === "N" ? phi : -phi, hem === "N" ? phi : -phi, lA, true))], steps: [both, s3, s4, s5], context: `breitenkreis3-${phi}` };
}
reg("kugelgeo-breitenkreis", bkLv1, bkLv2, bkLv3);

// ===========================================================================
// 6. kugelgeo-sachaufgaben

const SM_M = 1851.851851851;
function sachLv1(rng: Rng) {
  const g = pick(rng, [1, 2, 3, 4, 5, 6, 10, 15]);
  const m = pick(rng, [1, 2, 3, 5, 10, 15, 20, 30]);
  const kmDeg = (g * U0) / 360, meters = m * SM_M;
  if (nearHalfOnly(kmDeg) || nearHalfOnly(meters)) return null;
  const s1 = numStep({ instr: `Wie lang ist ein Bogen von ${g}° auf einem Großkreis der Erde? Runde auf ganze km.`, lead: `${g}${DEG}\\ \\hat{=}\\ `, unit: "km", answer: kmDeg, round: 0, roundLabel: "auf ganze km", width: 4,
    mistakes: [fe(rnd((g / 180) * U0), "Der Anteil ist α : 360°, nicht α : 180°.", "Ein voller Umlauf sind 360°.", 1,
      "Ein voller Umlauf sind 360°, nicht 180°.", `Richtig: b ≈ ${plt(rnd(kmDeg))} km.`, "180° statt 360°", "b = (α : 360°) · U."), fe(g, "Das sind nur die Grad. Die Länge ist der Anteil α : 360° vom Umfang.", "Rechne α : 360° mal U.", 1,
      "Die Gradzahl allein ist keine Länge: Es fehlt der Anteil am Umfang.", `Richtig: b ≈ ${plt(rnd(kmDeg))} km.`, "Grad statt Länge", "b = (α : 360°) · U.")],
    hint: "Die Länge ist der Anteil α : 360° vom Umfang U = 40 000 km.", worked: bogenW(g) });
  const s2 = numStep({ instr: `Wie lang ist ein Bogen von ${m}′ auf einem Großkreis der Erde? Gib die Länge in m an. Runde auf ganze m.`, lead: `${m}'\\ \\hat{=}\\ `, unit: "m", answer: meters, round: 0, roundLabel: "auf ganze m", width: 5,
    mistakes: [fe(rnd(m * 111), "Mit gerundeten Zwischenwerten wird das Ergebnis ungenau: Rechne mit dem ungerundeten Wert.", "1′ ist der 60. Teil von 1°; benutze U = 40 000 km und rechne in m.", 1,
      "Der Faktor 111 km/° ist gerundet: Rechne exakt mit U : 21 600′.", `Richtig: b ≈ ${plt(rnd(meters))} m.`, "gerundeter Zwischenwert", "1′ = U : 21 600."), fe(rnd((m * U0) / 21600), "Das Ergebnis ist in km. Rechne in m um (1 km = 1000 m).", "Rechne km in m um.", 1,
      "Das Ergebnis der Anteilsrechnung steht in km und muss in m umgerechnet werden.", `Richtig: b ≈ ${plt(rnd(meters))} m.`, "km statt m", "1 km = 1000 m.")],
    hint: "1° = 60′; der Umfang U = 40 000 km = 40 000 000 m. Anteil Bogenminuten : 21 600′.", worked: [
      W("Anteil", "Der volle Umfang hat 360° · 60 = 21 600′.", `b=\\frac{${m}'}{21\\,600'}\\cdot 40\\,000\\,000\\text{ m}`),
      W("Ergebnis", "Mit dem Taschenrechner, auf ganze m gerundet.", `b\\approx ${tn(rnd(meters))}\\text{ m}`),
    ] });
  const both = mergeSteps(`Wie lang sind ein Bogen von ${g}° und ein Bogen von ${m}′ auf einem Großkreis der Erde? Gib die erste Länge in km, die zweite in m an (auf ganze Einheiten gerundet).`, [s1, s2], { line: true, hint: `Bei ${g}° und ${m}′: Welchen Anteil am vollen Umlauf von 360° hat jeder Bogen, wenn 1° = 60′ ist?`, expl: `${rnd(kmDeg)} km und ${rnd(meters)} m` });
  both.hintRetry = `Rechne ohne Zwischenrundung: ${g} : 360 mal 40 000 km und ${m} : 21 600 mal 40 000 000 m. Runde erst am Ende.`;
  return { intro: [{ t: "text" as const, parts: ["1° = 60′ (Bogenminuten). Eine Seemeile ist die Länge von 1′ auf einem Großkreis der Erde. Erdumfang U = 40 000 km (Modell)."] }], steps: [both], context: `sach1-${g}-${m}` };
}
const SCTX = [
  { id: "fracht", text: (a: string, b: string, v: number) => `Ein Frachtschiff fährt längs desselben Längengrades von ${a} nach ${b} mit ${v} Knoten (1 Knoten = 1 Seemeile pro Stunde).` },
  { id: "forschung", text: (a: string, b: string, v: number) => `Ein Forschungsschiff fährt längs eines Längengrades von ${a} nach ${b} mit ${v} Knoten (1 Knoten = 1 Seemeile pro Stunde).` },
  { id: "yacht", text: (a: string, b: string, v: number) => `Eine Segelyacht legt die Strecke längs desselben Längengrades von ${a} nach ${b} mit ${v} Knoten zurück (1 Knoten = 1 Seemeile pro Stunde).` },
];
function sachLv2(rng: Rng) {
  const c = pick(rng, SCTX);
  const same = coin(rng);
  const p1 = randInt(rng, 5, 60) * (coin(rng) ? 1 : -1);
  const p2 = same ? p1 + (p1 > 0 ? -1 : 1) * randInt(rng, 6, 40) : -p1 + (p1 > 0 ? 1 : -1) * randInt(rng, -4, 4);
  if (Math.abs(p2) > 75) return null;
  const alpha = Math.abs(p1 - p2);
  if (alpha < 10 || alpha > 110) return null;
  const sm = alpha * 60;
  const v = pick(rng, [20, 22, 24, 25, 28, 30]);
  const t = sm / v;
  if (nearHalfOnly(t)) return null;
  if (rnd(t) !== rnd(sm / v)) return null;
  const s1 = numStep({ instr: "Bestimme den Mittelpunktswinkel α zwischen Start und Ziel.", lead: "\\alpha=", unit: "°", answer: alpha, width: 3, mistakes: [fe(Math.abs(p1) + Math.abs(p2) === alpha ? alpha + 1 : Math.abs(p1) + Math.abs(p2), "Beide Orte liegen auf derselben Seite des Äquators: Die Breiten werden subtrahiert.", "Beide Breiten haben dieselbe Himmelsrichtung.", 0,
      "Gleiche Seite des Äquators: Der Mittelpunktswinkel ist die Differenz der Breiten.", `Richtig: α = ${alpha}°.`, "addiert statt subtrahiert", "Gleiche Seite: Differenz; verschiedene Seiten: Summe."), fe(Math.abs(Math.abs(p1) - Math.abs(p2)) === alpha ? alpha + 1 : Math.abs(Math.abs(p1) - Math.abs(p2)), "Die Orte liegen auf verschiedenen Seiten des Äquators: Die Breiten werden addiert.", "Eine Breite ist Nord, die andere Süd.", 0,
      "Verschiedene Seiten des Äquators: Die Breiten addieren sich.", `Richtig: α = ${alpha}°.`, "subtrahiert statt addiert", "Gleiche Seite: Differenz; verschiedene Seiten: Summe.")].filter((x) => x.value !== alpha), hint: `Start liegt bei ${latTxt(p1)}, Ziel bei ${latTxt(p2)}: Wie kommst du von den beiden Breiten zum Mittelpunktswinkel?`, expl: "Gleicher Längengrad: Unterschied der Breiten, bei verschiedenen Seiten des Äquators die Summe.", worked: [
    W("Breiten vergleichen", same ? "Beide Orte auf derselben Seite des Äquators: Differenz." : "Verschiedene Seiten des Äquators: Summe.", same ? `\\alpha=\\left|${tn(Math.abs(p1))}${DEG}-${tn(Math.abs(p2))}${DEG}\\right|` : `\\alpha=${tn(Math.abs(p1))}${DEG}+${tn(Math.abs(p2))}${DEG}`),
    W("Ergebnis", "Mittelpunktswinkel.", `\\alpha=${tn(alpha)}${DEG}`),
  ] });
  s1.hintRetry = same
    ? `Subtrahiere die kleinere Breite von der größeren: ${Math.max(Math.abs(p1), Math.abs(p2))}° − ${Math.min(Math.abs(p1), Math.abs(p2))}°.`
    : `Addiere die Beträge der Breiten: ${Math.abs(p1)}° + ${Math.abs(p2)}°.`;
  const s2 = numStep({ instr: "Wie lang ist die Strecke in Seemeilen? (1′ Bogen = 1 Seemeile)", lead: "s=", unit: "sm", answer: sm, width: 4, mistakes: [fe(alpha * 111, "Das sind km (1° ≈ 111 km), keine Seemeilen.", "1° = 60′ und 1′ = 1 Seemeile.", 1,
      "111 km/° ist eine Kilometerangabe; gesucht sind Seemeilen.", `Richtig: s = ${sm} sm.`, "km statt sm", "1° = 60′ = 60 sm."), fe(alpha, "Das sind nur die Grad: Rechne in Bogenminuten um.", "1° = 60′.", 1,
      "Die Gradzahl muss in Bogenminuten umgerechnet werden (1° = 60′).", `Richtig: s = ${sm} sm.`, "Grad statt Minuten", "1° = 60′.")], hint: "Rechne den Winkel aus dem ersten Schritt in Bogenminuten um: Wie viele Seemeilen sind das?", expl: "1° = 60′ und 1′ = 1 Seemeile.", worked: [
    W("Grad in Minuten", "Ein Grad hat 60 Bogenminuten.", `s=${tn(alpha)}\\cdot 60'=${tn(alpha * 60)}'`),
    W("Seemeilen", "1′ entspricht 1 Seemeile.", `s=${tn(sm)}\\text{ sm}`),
  ] });
  s2.hintRetry = `Rechne ${alpha}° mal 60; ein Grad hat 60 Bogenminuten.`;
  const s3 = numStep({ instr: "Wie lange fährt das Schiff? Gib die Zeit in Stunden an. Runde auf ganze Stunden.", lead: "t=", unit: "h", answer: t, round: 0, roundLabel: "auf ganze Stunden", width: 3, mistakes: [fe(rnd(t / 24, 1), "Das Ergebnis ist in Tagen. Gefragt sind Stunden.", "Rechne Tage in Stunden um.", 1,
      "Gefragt sind Stunden, nicht Tage.", `Richtig: t ≈ ${plt(rnd(t))} h.`, "Tage statt Stunden", "1 Tag = 24 h."), fe(rnd(sm * v), "Hier wurde multipliziert. Zeit = Strecke : Geschwindigkeit.", "t = s : v.", 1,
      "Zeit ist Strecke geteilt durch Geschwindigkeit.", `Richtig: t ≈ ${plt(rnd(t))} h.`, "multipliziert", "t = s : v.")], hint: `Das Schiff fährt ${v} Knoten: Wie kommst du von der Strecke in Seemeilen zur Fahrzeit?`, expl: "Zeit = Strecke : Geschwindigkeit.", worked: [
    W("Zeit", "Strecke durch Geschwindigkeit.", `t=\\frac{s}{v}=\\frac{${tn(sm)}\\text{ sm}}{${v}\\,\\frac{\\text{sm}}{\\text{h}}}`),
    W("Ergebnis", "Mit dem Taschenrechner, auf ganze Stunden gerundet.", `t\\approx ${tn(rnd(t))}\\text{ h}`),
  ] });
  return { intro: [{ t: "text" as const, parts: [c.text(latTxt(p1), latTxt(p2), v)] }], steps: [s1, s2, s3], context: `sach2-${c.id}-${same ? "gleich" : "versch"}` };
}
function sachLv3(rng: Rng) {
  const phi = pick(rng, [40, 45, 50, 55, 60, 65]);
  const lA = randInt(rng, 10, 170);
  const v = pick(rng, [700, 750, 800, 850, 900]);
  const alpha = 180 - 2 * phi;
  const pole = sphereArc(alpha);
  const half = (U0 * Math.cos((phi * Math.PI) / 180)) / 2;
  const t = rnd(pole) / v;
  const umweg = rnd(half) - rnd(pole);
  if (nearHalfOnly(pole) || nearHalfOnly(half) || nearHalfOnly(t, 1)) return null;
  if (rnd(pole / v, 1) !== rnd(t, 1)) return null;
  if (rnd(half - pole) !== umweg) return null;
  const s1 = numStep({ instr: "Bestimme den Mittelpunktswinkel α für den Weg über den Pol.", lead: "\\alpha=", unit: "°", answer: alpha, width: 3, mistakes: [fe(90 - phi, "Das ist nur die Strecke von einem Ort bis zum Pol. Der Flug führt bis zum zweiten Ort.", "Beide Orte sind je (90° − φ) vom Pol entfernt.", 0,
      "Der Weg über den Pol enthält beide Poldistanzen.", `Richtig: α = ${alpha}°.`, "nur eine Poldistanz", "α = 2 · (90° − φ)."), fe(180 - phi, "Der Winkel ist 2 · (90° − φ), nicht 180° − φ.", "Beide Orte sind je (90° − φ) vom Pol entfernt.", 0,
      "Der Winkel ist 2·(90° − φ), nicht 180° − φ.", `Richtig: α = ${alpha}°.`, "falsche Formel", "α = 2 · (90° − φ).")], hint: `Jeder Ort ist 90° − ${phi}° vom Pol entfernt. Wie viele solcher Poldistanzen zählt der Weg von A über den Pol nach B?`, expl: "Beide Orte sind je (90° − φ) vom Pol entfernt.", worked: [
    W("Poldistanzen", "Zweimal 90° − φ.", `\\alpha=2\\cdot\\left(90${DEG}-${phi}${DEG}\\right)`),
    W("Ergebnis", "Zusammenfassen.", `\\alpha=${tn(alpha)}${DEG}`),
  ] });
  s1.hintRetry = `Jeder Ort ist ${90 - phi} Grad vom Pol entfernt; addiere diese beiden Poldistanzen.`;
  const s2 = bogenStep(alpha, { instr: "Wie lang ist die Strecke über den Pol? Runde auf ganze km.", lead: "s=" });
  const s3 = numStep({ instr: "Wie lange dauert der Flug? Runde auf Zehntel.", lead: "t=", unit: "h", answer: t, round: 1, roundLabel: "auf Zehntel", width: 3, mistakes: [fe(rnd(rnd(pole) * v), "Hier wurde multipliziert. Zeit = Strecke : Geschwindigkeit.", "t = s : v.", 1,
      "Zeit ist Strecke geteilt durch Geschwindigkeit.", `Richtig: t ≈ ${plt(rnd(t, 1))} h.`, "multipliziert", "t = s : v.")], hint: `Das Flugzeug fliegt ${v} km/h: Wie kommst du von der Strecke in km zur Flugzeit?`, expl: "Zeit = Strecke : Geschwindigkeit.", worked: [
    W("Zeit", "Strecke durch Geschwindigkeit; Einheiten in jeder Zeile.", `t=\\frac{s}{v}=\\frac{${tn(rnd(pole))}\\text{ km}}{${v}\\,\\frac{\\text{km}}{\\text{h}}}`),
    W("Ergebnis", "Mit dem Taschenrechner, auf Zehntel gerundet.", `t\\approx ${fm(rnd(t, 1)).replace(",", "{,}")}\\text{ h}`),
  ] });
  s3.hintRetry = `Teile ${rnd(pole)} km durch ${v} km/h.`;
  const s4 = numStep({ instr: "Wie viel länger wäre der Weg entlang des Breitenkreises? Runde auf ganze km.", lead: "\\Delta s=", unit: "km", answer: half - pole, round: 0, roundLabel: "auf ganze km", width: 4, mistakes: [fe(rnd(half), "Das ist die Länge des Breitenkreisweges. Gefragt ist der Unterschied zum Weg über den Pol.", "Subtrahiere den Weg über den Pol.", 1,
      "Gesucht ist die Differenz der beiden Wege.", `Richtig: Δs ≈ ${plt(umweg)} km.`, "Weg statt Differenz", "Δs = s_B − s_Pol.")], hint: `Beim Breitenkreis ${phi}° N: Wie lang ist der halbe Umfang, und was bleibt als Unterschied zum Polweg?`, expl: "Der Breitenkreisweg ist der halbe Umfang des Breitenkreises: U · cos(φ) : 2.", worked: [
    W("Weg auf dem Breitenkreis", "Gegenmeridiane: halber Umfang des Breitenkreises.", `s_B=\\frac{1}{2}\\cdot ${tn(U0)}\\text{ km}\\cdot\\cos(${phi}${DEG})\\approx ${tn(rnd(half))}\\text{ km}`),
    W("Unterschied", "Differenz der beiden Wege.", `\\Delta s=${tn(rnd(half))}\\text{ km}-${tn(rnd(pole))}\\text{ km}=${tn(umweg)}\\text{ km}`),
  ] });
  s4.hintRetry = `Der halbe Breitenkreisumfang ist ${fm(rnd(half))} km. Wie groß ist der Unterschied zum Polweg?`;
  return { intro: [{ t: "text" as const, parts: [`Ein Langstreckenflug führt von A (${phi}° N, ${lonTxt(lA)}) nach B (${phi}° N, ${lonTxt(lA - 180)}) mit ${v} km/h über den Pol. ${U_NOTE}.`] }, keyless(poleRouteFig(phi, phi, lA, true))], steps: [s1, s2, s3, s4], context: `sach3-${phi}` };
}
reg("kugelgeo-sachaufgaben", sachLv1, sachLv2, sachLv3);

void singleFixed; void retry; void shuffle; void kmTxt; void (null as unknown as Content);
