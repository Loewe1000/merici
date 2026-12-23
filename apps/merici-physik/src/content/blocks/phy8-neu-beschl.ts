// Physik Jahrgang 8, neue Übungen: beschleunigte Bewegung (Katalog in ../catalog-physik8.ts).
// Nur gleichmäßige Beschleunigung und ohne s = ½ · a · t²: Der Weg kommt immer aus der Fläche im t-v-Diagramm.
// Gerechnet wird aus Kästchen bzw. mit den Formaten ggfra und diagrammUmwandeln, die Szenen geben nur realistische Bereiche vor.
import type { BlockDef, Content, Level, NumberGap, Pt, Rng } from "../types";
import { achsenName } from "../physik/diagramm";
import { diagrammUmwandeln } from "../physik/diagrammUmwandeln";
import { block, deutsch, F, G, groesseFeld, pick, rechne, rund, schritt, wahl, zg, shuffled, type Gen, type Hilfsmittel } from "./phy8-kit";

/** höchstens zwei Nachkommastellen */
const glatt = (v: number) => Math.abs(Math.round(v * 100) - v * 100) < 1e-6;
const zt = (n: number) => deutsch(n).replace(",", "{,}");
const V = "$\\mathsf{m/s}$";
const KMH = "$\\mathsf{km/h}$";
const xName = achsenName("t", "s");
/** typischer falscher Wert mit Denkfrage */
type Fehler = { wert: number; frage: string };
/** nur Fehlerwerte, die sich von der Lösung (und voneinander) unterscheiden */
const echte = (answer: number, fehler: Fehler[]) => fehler.filter((f, i) => Math.abs(f.wert - answer) > 0.02 * Math.max(0.5, Math.abs(answer)) && fehler.findIndex((g) => Math.abs(g.wert - f.wert) < 1e-9) === i);
/** Fehlerwerte an ein Größenfeld hängen, das ein Format geliefert hat */
const mitFehler = (c: Content, fehler: Fehler[]): Content =>
  c.t === "groesse" ? { ...c, draw: { ...c.draw, fehler: echte(c.draw.answer, fehler).map((f) => ({ value: f.wert, message: f.frage })) } } : c;
/** Zahlenfeld für Tabelle und Diagramm */
const zahl = (answer: number, fehler: Fehler[], unit?: string): NumberGap => {
  const liste = echte(answer, fehler);
  return { gap: "number", answer, decimal: true, tolerance: 0.001, ...(unit ? { unit } : {}), ...(liste.length ? { mistakes: liste.map((f) => ({ value: f.wert, message: f.frage })) } : {}) };
};

/** t-v-Koordinatensystem mit X mal Y Kästchen */
const tvKoord = (ts: number, vs: number, X: number, Y: number, extra: Record<string, unknown>, einheit = "m/s"): Content => ({
  t: "coord", xMin: 0, xMax: rund(X * ts), xStep: ts, xLabelEvery: ts < 1 ? 1 : ts, yMin: 0, yMax: rund(Y * vs), yStep: vs, yLabelEvery: vs,
  xLabel: xName, yLabel: achsenName("v", einheit), ...extra,
}) as Content;

// ---------------------------------------------------------------------------
// beschl-steigung

/** Szene mit Werten je Kästchen und realistischen Grenzen (v in der Einheit der Achse, a in m/s²); y0 = erlaubte Startwerte in Kästchen */
interface Fahrzeug { satz: string; /** ein zweites Fahrzeug derselben Art zum Vergleichen */ zweit?: string; ts: number; vs: number; vMax: number; aMin: number; aMax: number; y0: [number, number] }

/** wer aus dem Stand losfährt, beginnt bei 0 */
const ANFAHREN: Fahrzeug[] = [
  { satz: "Ein Radfahrer fährt immer schneller.", zweit: "Ein zweiter Radfahrer", ts: 2, vs: 1, vMax: 10, aMin: 0.25, aMax: 1.5, y0: [0, 2] },
  { satz: "Ein Auto beschleunigt auf der Landstraße.", zweit: "Ein zweites Auto", ts: 1, vs: 2, vMax: 30, aMin: 1, aMax: 4, y0: [1, 2] },
  { satz: "Eine S-Bahn fährt aus der Station.", zweit: "Eine zweite S-Bahn", ts: 5, vs: 2, vMax: 30, aMin: 0.4, aMax: 1.2, y0: [0, 0] },
  { satz: "Ein Motorrad gibt Gas.", zweit: "Ein zweites Motorrad", ts: 1, vs: 4, vMax: 36, aMin: 2, aMax: 6, y0: [0, 2] },
  { satz: "Eine Sprinterin läuft aus dem Startblock los.", zweit: "Eine zweite Sprinterin", ts: 0.5, vs: 1, vMax: 10, aMin: 1.5, aMax: 4, y0: [0, 0] },
];

/** alle Geraden eines Fahrzeugs: Start bei y0, nach x1 Kästchen um h Kästchen höher; a = (h · dv) / (x1 · ts) */
const formen = (f: Fahrzeug, dv: number, hMax: number): { x1: number; h: number; y0: number }[] => {
  const out: { x1: number; h: number; y0: number }[] = [];
  for (let x1 = 3; x1 <= 8; x1++) for (let h = 2; h <= hMax; h++) for (let y0 = f.y0[0]; y0 <= f.y0[1]; y0++) {
    const a = (h * dv) / (x1 * f.ts);
    if ((y0 + h) * f.vs <= f.vMax && a >= f.aMin && a <= f.aMax && glatt(a)) out.push({ x1, h, y0 });
  }
  return out;
};

const KEHRWERT = "Du hast die Zeit durch die Geschwindigkeit geteilt. Was steht beim Steigungsdreieck oben?";

/** Zweite Frage in Stufe 1, je Aufgabe eine von drei Arten: Satz deuten, Zuwachs vorhersagen, mit einem zweiten Wert vergleichen */
function steigungDeuten(rng: Rng, f: Fahrzeug, a: number, dv: number) {
  // Zuwachs und Vergleichswert bleiben in dem Bereich, den das Fahrzeug wirklich schafft
  const dauern = [2, 3, 4, 5, 6].filter((k) => a * k <= f.vMax && glatt(a * k) && Math.abs(a * k - dv) > 0.01);
  const vergleiche = [0.5, 1, 1.5, 2].flatMap((faktor) => [2, 4, 6, 8, 10].map((n) => ({ faktor, n })))
    .filter(({ faktor, n }) => { const a2 = a * faktor; return a2 >= f.aMin && a2 <= f.aMax && a2 * n <= f.vMax && glatt(a2) && glatt(a2 * n); });
  const art = Math.floor(rng() * 3);
  if (art === 1 && dauern.length) {
    const n = pick(rng, dauern);
    const zuwachs = rund(a * n, 2);
    return schritt(`Die Beschleunigung bleibt gleich. Um wie viel wächst die Geschwindigkeit in ${zg(n, "s")}?`, [groesseFeld(zuwachs, "m/s", "$\\Delta v =$", { rel: 0.015, units: ["m/s²", "m/s", "m"], fehler: echte(zuwachs, [
      { wert: a, frage: "So viel kommt in einer Sekunde dazu. Wie viele Sekunden sind es hier?" },
      { wert: rund(a / n, 3), frage: "Du hast durch die Zeit geteilt. Kommt in längerer Zeit weniger Geschwindigkeit dazu?" },
    ]) })],
      `Wie viel kommt in einer Sekunde dazu, wenn $a = ${zt(a)}\\,\\mathsf{m/s^2}$ ist?`,
      `$\\Delta v = a \\cdot \\Delta t = ${zt(a)}\\,\\mathsf{m/s^2} \\cdot ${n}\\,\\mathsf{s} = ${zt(zuwachs)}\\,\\mathsf{m/s}$`);
  }
  if (art === 2 && vergleiche.length) {
    // erst das Urteil würfeln, sonst käme „gleich groß“ viel zu oft
    const faktoren = [...new Set(vergleiche.map((x) => x.faktor))];
    const faktor = pick(rng, faktoren);
    const n = pick(rng, vergleiche.filter((x) => x.faktor === faktor)).n;
    const a2 = rund(a * faktor, 2), w = rund(a2 * n, 2);
    const URTEIL = ["größer", "kleiner", "gleich groß"] as const;
    const richtig = URTEIL[faktor > 1 ? 0 : faktor < 1 ? 1 : 2]!;
    return schritt(`${f.zweit} wird in ${zg(n, "s")} um ${zg(w, "m/s")} schneller. Wie ist seine Beschleunigung im Vergleich zu der aus dem Diagramm?`, [wahl(rng, richtig, URTEIL.filter((x) => x !== richtig).map((text) => ({ text, grund: "Vergleiche nicht nur den Zuwachs oder nur die Zeit. Wie viel Geschwindigkeit kommt beim Vergleich in einer Sekunde dazu?" })))],
      "Rechne aus, wie viel Geschwindigkeit bei diesem zweiten Beispiel in einer Sekunde dazukommt.",
      `Beim zweiten Beispiel ist $a = \\frac{${zt(w)}\\,\\mathsf{m/s}}{${n}\\,\\mathsf{s}} = ${zt(a2)}\\,\\mathsf{m/s^2}$, im Diagramm sind es ${zg(a, "m/s²")}. Die zweite Beschleunigung ist ${richtig}.`);
  }
  return schritt(`Was sagt $a = ${zt(a)}\\,\\mathsf{m/s^2}$ über diese Bewegung?`, [wahl(rng, `Die Geschwindigkeit wächst je Sekunde um ${zg(a, "m/s")}.`, [
    { text: `In jeder Sekunde werden genau ${zg(a, "m")} Weg zurückgelegt.`, grund: "Ein Weg je Sekunde wäre eine Geschwindigkeit. Welche Größe ändert sich hier in jeder Sekunde?" },
    { text: `Die Geschwindigkeit bleibt die ganze Zeit bei ${zg(a, "m/s")}.`, grund: "Schau auf die Gerade. Bleibt die Geschwindigkeit gleich?" },
  ])],
    "Lies die Einheit der Beschleunigung als „Meter je Sekunde, und das in jeder Sekunde“. Was ändert sich also?",
    `Die Geschwindigkeit wächst je Sekunde um ${zg(a, "m/s")}.`);
}

/** Stufe 1: Δv am Dreieck ablesen, a berechnen, dann die Zahl deuten. Die Zeit steht nur an der Achse (keine Beschriftung auf den Zahlen). */
function steigungEinfach(rng: Rng): Gen {
  const f = pick(rng, ANFAHREN);
  const { x1, h, y0 } = pick(rng, formen(f, f.vs, 7));
  const dt = rund(x1 * f.ts), dv = rund(h * f.vs), v0 = rund(y0 * f.vs), v1 = rund(v0 + dv), a = rund(dv / dt);
  const linie = { lines: [{ points: [[0, v0], [dt, v1]] }] };
  const dvFeld = zahl(dv, v0 ? [{ wert: v1, frage: "Das ist die Geschwindigkeit am Ende. Um wie viel ist sie seit dem Start größer geworden?" }] : []);
  const dreieck = tvKoord(f.ts, f.vs, x1 + 2, y0 + h + 2, { ...linie, slopes: [{ at: [0, v0], dx: dt, dy: dv, dyLabel: dvFeld }] });
  const deutung = steigungDeuten(rng, f, a, dv);
  return {
    intro: [{ t: "text", parts: [f.satz] }],
    steps: [
      schritt(`Trage am Steigungsdreieck $\\Delta v$ in ${V} ein und berechne die Beschleunigung $a$.`, [dreieck, groesseFeld(a, "m/s²", "$a =$", { rel: 0.015, units: ["m/s²", "m/s"], fehler: echte(a, [
        { wert: rund(dt / dv, 3), frage: KEHRWERT },
        { wert: rund(v1 / dt, 3), frage: "Du hast die Geschwindigkeit am Ende geteilt. Wie viel ist seit dem Start dazugekommen?" },
      ]) })],
        "Wie viel Geschwindigkeit kommt dazu, und wie viele Sekunden dauert das? Die Zeit liest du unten an der Achse ab.",
        `$\\Delta v = ${zt(v1)}\\,\\mathsf{m/s} - ${zt(v0)}\\,\\mathsf{m/s} = ${zt(dv)}\\,\\mathsf{m/s}$\n$a = \\frac{\\Delta v}{\\Delta t} = \\frac{${zt(dv)}\\,\\mathsf{m/s}}{${zt(dt)}\\,\\mathsf{s}} = ${zt(a)}\\,\\mathsf{m/s^2}$`),
      deutung,
    ],
    context: `beschl-steigung 1 ${f.satz} ${x1} ${h} ${y0} ${deutung.instruction}`,
  };
}

/** Stufe 2: Geschwindigkeit in km/h, 18 km/h je Kästchen sind 5 m/s */
const KMH_FAHRZEUGE: Fahrzeug[] = [
  { satz: "Ein Auto beschleunigt auf der Auffahrt zur Autobahn.", ts: 2, vs: 18, vMax: 144, aMin: 1, aMax: 4, y0: [1, 2] },
  { satz: "Ein Sportwagen beschleunigt auf einer Teststrecke.", ts: 1, vs: 18, vMax: 144, aMin: 2.5, aMax: 7, y0: [0, 2] },
  { satz: "Ein Motorrad beschleunigt aus einer Kurve heraus.", ts: 1, vs: 18, vMax: 126, aMin: 2, aMax: 6, y0: [1, 2] },
  { satz: "Ein ICE fährt aus dem Bahnhof.", ts: 10, vs: 18, vMax: 180, aMin: 0.2, aMax: 0.8, y0: [0, 0] },
  { satz: "Eine S-Bahn fährt aus der Station.", ts: 5, vs: 18, vMax: 108, aMin: 0.5, aMax: 1.25, y0: [0, 0] },
];

function steigungKmh(rng: Rng): Gen {
  const f = pick(rng, KMH_FAHRZEUGE);
  const { x1, h, y0 } = pick(rng, formen(f, 5, 6));
  const dt = rund(x1 * f.ts), dvK = h * f.vs, dv = h * 5, a = rund((h * 5) / dt);
  const v0 = y0 * f.vs, v1 = v0 + dvK;
  const linie = { lines: [{ points: [[0, v0], [dt, v1]] }] };
  const dreieck = tvKoord(f.ts, f.vs, x1 + 2, y0 + h + 2, {
    ...linie,
    slopes: [{ at: [0, v0], dx: dt, dy: dvK, dyLabel: zahl(dvK, v0 ? [{ wert: v1, frage: "Das ist die Geschwindigkeit am Ende. Um wie viel ist sie seit dem Start größer geworden?" }] : []) }],
  }, "km/h");
  const ohne = tvKoord(f.ts, f.vs, x1 + 2, y0 + h + 2, linie, "km/h");
  return {
    intro: [{ t: "text", parts: [f.satz] }],
    steps: [
      schritt(`Trage am Steigungsdreieck ein, um wie viel die Geschwindigkeit zunimmt, in ${KMH}.`, [dreieck],
        "Lies die Geschwindigkeit am Anfang und am Ende des Dreiecks an der senkrechten Achse ab. Wie groß ist der Unterschied?",
        `$\\Delta v = ${v1}\\,\\mathsf{km/h} - ${v0}\\,\\mathsf{km/h} = ${dvK}\\,\\mathsf{km/h}$`),
      schritt(`Rechne $\\Delta v$ in ${V} um.`, [{ t: "groesse", draw: { gap: "groesse", answer: dv, unit: "m/s", unitMode: "exact", label: "$\\Delta v =$", units: ["m/s", "km/h"], fehler: [{ value: rund(dvK * 3.6), message: "Du hast mit 3,6 malgenommen. Wird die Zahl beim Umrechnen in Meter je Sekunde größer oder kleiner?" }] } }],
        `1 ${V} sind 3,6 ${KMH}. Musst du also durch 3,6 teilen oder mit 3,6 malnehmen?`,
        `$\\Delta v = ${dvK} : 3{,}6 = ${dv}\\,\\mathsf{m/s}$`),
      schritt(`Berechne die Beschleunigung $a$. Die Zeit dafür ist ${zg(dt, "s")}.`, [ohne, groesseFeld(a, "m/s²", "$a =$", { rel: 0.015, units: ["m/s²", "m/s"], fehler: [{ wert: rund(dvK / dt, 2), frage: "Du hast die Änderung in Kilometern je Stunde durch Sekunden geteilt. Welchen Wert hast du gerade umgerechnet?" }, { wert: rund(dt / dv, 2), frage: KEHRWERT }] })],
        "Die Beschleunigung ist die Änderung der Geschwindigkeit geteilt durch die Zeit.",
        `$a = \\frac{\\Delta v}{\\Delta t} = \\frac{${dv}\\,\\mathsf{m/s}}{${zt(dt)}\\,\\mathsf{s}} = ${zt(a)}\\,\\mathsf{m/s^2}$`),
    ],
    context: `beschl-steigung 2 ${f.satz} ${x1} ${h} ${y0}`,
  };
}

/** Stufe 3: zwei Fahrzeuge aus dem Stand in einem Diagramm; 2 s und 4 m/s je Kästchen */
const PAARE: { satz: string; ts: number; aMin: number; aMax: number }[] = [
  { satz: "Zwei Motorräder fahren gleichzeitig los. Gerade $A$ gehört zum ersten, Gerade $B$ zum zweiten Motorrad.", ts: 2, aMin: 0.75, aMax: 4 },
  { satz: "Zwei Autos fahren gleichzeitig los. Gerade $A$ gehört zum roten, Gerade $B$ zum blauen Auto.", ts: 2, aMin: 0.75, aMax: 4 },
  { satz: "Ein Regionalzug und eine S-Bahn fahren gleichzeitig los. Gerade $A$ gehört zum Regionalzug, Gerade $B$ zur S-Bahn.", ts: 10, aMin: 0.25, aMax: 1.2 },
  { satz: "Zwei Transporter fahren gleichzeitig los. Gerade $A$ gehört zum weißen, Gerade $B$ zum grauen Transporter.", ts: 2, aMin: 0.75, aMax: 2.5 },
];

function steigungVergleich(rng: Rng): Gen {
  const nr = Math.floor(rng() * PAARE.length);
  const { satz, ts, aMin, aMax } = PAARE[nr]!;
  const vs = 4;
  const einzel: { x: number; h: number; a: number }[] = [];
  for (let x = 3; x <= 8; x++) for (let h = 2; h <= 7; h++) { const a = (h * vs) / (x * ts); if (a >= aMin && a <= aMax && glatt(a)) einzel.push({ x, h, a }); }
  /** meistens beschleunigt das Fahrzeug mit der kleineren Endgeschwindigkeit stärker */
  const gegen = rng() < 0.7;
  const paare: [(typeof einzel)[number], (typeof einzel)[number]][] = [];
  for (const p of einzel) for (const q of einzel) {
    const stark = p.a > q.a ? p : q, schwach = p.a > q.a ? q : p;
    if (stark.a >= 1.25 * schwach.a && p.h !== q.h && p.x !== q.x && (stark.h < schwach.h) === gegen) paare.push([p, q]);
  }
  const [A, B] = pick(rng, paare);
  const endA: Pt = [A.x * ts, A.h * vs], endB: Pt = [B.x * ts, B.h * vs];
  const bild = tvKoord(ts, vs, Math.max(A.x, B.x) + 2, Math.max(A.h, B.h) + 2, { lines: [{ points: [[0, 0], endA], label: "A", dots: true }, { points: [[0, 0], endB], label: "B", dots: true }] });
  const aStark = A.a > B.a;
  const feld = (w: typeof A, name: string, andere: typeof A) => groesseFeld(rund(w.a), "m/s²", `$a_{\\mathsf{${name}}} =$`, { rel: 0.015, units: ["m/s²", "m/s"], fehler: [{ wert: rund(andere.a), frage: "Das passt zur anderen Geraden. Welche Gerade gehört zu diesem Fahrzeug?" }, { wert: rund((w.x * ts) / (w.h * vs), 2), frage: KEHRWERT }] });
  return {
    intro: [{ t: "text", parts: [satz] }],
    steps: [
      schritt("Welches Fahrzeug beschleunigt stärker?", [bild, wahl(rng, aStark ? "Fahrzeug A" : "Fahrzeug B", [
        { text: aStark ? "Fahrzeug B" : "Fahrzeug A", grund: gegen ? "Schau nicht darauf, welche Gerade höher endet, sondern darauf, welche steiler ist." : "Vergleiche, wie viel Geschwindigkeit je Sekunde dazukommt." },
        { text: "Beide gleich stark", grund: "Zwei gleich starke Beschleunigungen hätten gleich steile Geraden. Sind die Geraden gleich steil?" },
      ])],
        "Wer beschleunigt stärker, bekommt in jeder Sekunde mehr Geschwindigkeit dazu. Woran siehst du das an den Geraden?",
        `Die Gerade ${aStark ? "A" : "B"} ist steiler, also beschleunigt Fahrzeug ${aStark ? "A" : "B"} stärker.`),
      schritt("Berechne beide Beschleunigungen. Lies dafür den Endpunkt jeder Geraden ab.", [bild, feld(A, "A", B), feld(B, "B", A)],
        "Lies für jede Gerade ab, welche Geschwindigkeit nach welcher Zeit erreicht ist. Teile die Geschwindigkeit durch die Zeit.",
        `$a_{\\mathsf{A}} = \\frac{${endA[1]}\\,\\mathsf{m/s}}{${endA[0]}\\,\\mathsf{s}} = ${zt(rund(A.a))}\\,\\mathsf{m/s^2}$\n$a_{\\mathsf{B}} = \\frac{${endB[1]}\\,\\mathsf{m/s}}{${endB[0]}\\,\\mathsf{s}} = ${zt(rund(B.a))}\\,\\mathsf{m/s^2}$`),
    ],
    context: `beschl-steigung 3 ${nr} ${A.x} ${A.h} ${B.x} ${B.h}`,
  };
}

function beschlSteigung(level: Level, rng: Rng): Gen {
  return level === 1 ? steigungEinfach(rng) : level === 2 ? steigungKmh(rng) : steigungVergleich(rng);
}

// ---------------------------------------------------------------------------
// beschl-v-berechnen

interface Anfahrt { wer: string; a: number[]; t: number[]; vMax: number }
const ANFAHRTEN: Anfahrt[] = [
  { wer: "Ein Auto", a: [2, 2.5, 3], t: [4, 5, 6, 8], vMax: 30 },
  { wer: "Ein Motorrad", a: [3, 4, 5], t: [2, 3, 4, 5], vMax: 30 },
  { wer: "Eine Straßenbahn", a: [0.8, 1, 1.2], t: [5, 8, 10, 12], vMax: 17 },
  { wer: "Ein Zug", a: [0.4, 0.5, 0.8], t: [20, 30, 40, 50], vMax: 45 },
  { wer: "Ein Radfahrer", a: [0.5, 0.8, 1], t: [3, 4, 5, 6], vMax: 9 },
];
const V_FALSCH_AT = [
  { gleichung: "v = a/t", grund: "Je länger die Beschleunigung dauert, desto schneller wird man. Passt das, wenn durch die Zeit geteilt wird?" },
  { gleichung: "v = a + t", grund: "Beschleunigung und Zeit haben verschiedene Einheiten und lassen sich nicht addieren. Wie oft kommt $a$ dazu?" },
];

function vBerechnen(level: Level, rng: Rng): Gen {
  const s = pick(rng, ANFAHRTEN);
  const paare = s.a.flatMap((a) => s.t.map((t) => ({ a, t, v: rund(a * t, 2) }))).filter((p) => p.v <= s.vMax);
  if (level === 1) {
    // ab 4 s, damit die Wertetabelle das Ergebnis des zweiten Schritts nicht vorwegnimmt
    const { a, t } = pick(rng, paare.filter((p) => p.t >= 4));
    const g = rechne({
      kontext: `beschl-v 1 ${s.wer} ${a} ${t}`,
      aufgabe: `${s.wer} fährt aus dem Stand ${zg(t, "s")} lang mit der Beschleunigung ${zg(a, "m/s²")} an. Wie groß ist dann die Geschwindigkeit?`,
      gegeben: [G("a", "Beschleunigung", a, "m/s²"), G("t", "Zeit", t, "s")],
      gesucht: ["v", "Geschwindigkeit", "m/s", { units: ["m/s", "km/h", "m/s²"] }],
      formel: F("v = a · t", "a*t", ["v", "a", "t"], V_FALSCH_AT, "a*t"),
      antwort: "Die Geschwindigkeit beträgt {wert}.",
      zusammen: true, antwortsatz: false,
      tipp: `In jeder Sekunde kommen ${zg(a, "m/s")} dazu. Wie oft in der angegebenen Zeit?`,
    }, 1, rng);
    const tabelle: Content = {
      t: "table",
      head: [["Zeit"], [`Geschwindigkeit in ${V}`]],
      rows: [1, 2, 3].map((n) => [[`${n} s`], [zahl(rund(n * a, 2), [
        { wert: rund(a + n, 2), frage: "Du hast die Zeit zur Beschleunigung addiert. Wie oft kommt der Zuwachs einer Sekunde dazu?" },
        ...(n > 1 ? [{ wert: a, frage: "So viel kommt in einer Sekunde dazu. Wie viel ist es nach mehreren Sekunden zusammen?" }] : []),
      ])]]),
    };
    const rechnen = g.steps[0]!;
    return {
      ...g,
      steps: [
        schritt("Wie groß ist die Geschwindigkeit nach 1 s, 2 s und 3 s?", [tabelle],
          "Was sagt die Einheit der Beschleunigung: Um wie viel wächst die Geschwindigkeit in jeder Sekunde?",
          `In jeder Sekunde kommen ${zg(a, "m/s")} dazu.`),
        { ...rechnen, content: rechnen.content.map((c) => mitFehler(c, [
          { wert: rund(a / t, 3), frage: "Du hast durch die Zeit geteilt. Wird man langsamer, wenn man länger beschleunigt?" },
          { wert: rund(a + t, 2), frage: "Du hast addiert. Wie oft kommt der Zuwachs einer Sekunde dazu?" },
        ])) },
      ],
    };
  }
  if (level === 2) {
    const { a, t, v } = pick(rng, paare);
    // mal ist die Zeit gesucht, mal die Beschleunigung
    const zeit = rng() < 0.5;
    const g = rechne({
      kontext: `beschl-v 2 ${s.wer} ${zeit ? `t ${a} ${v}` : `a ${t} ${v}`}`,
      aufgabe: zeit
        ? `${s.wer} fährt aus dem Stand mit der Beschleunigung ${zg(a, "m/s²")} an. Nach welcher Zeit ist die Geschwindigkeit ${zg(v, "m/s")} erreicht?`
        : `${s.wer} fährt aus dem Stand gleichmäßig an und erreicht nach ${zg(t, "s")} die Geschwindigkeit ${zg(v, "m/s")}. Wie groß ist die Beschleunigung?`,
      gegeben: [G("v", "Geschwindigkeit", v, "m/s"), zeit ? G("a", "Beschleunigung", a, "m/s²") : G("t", "Zeit", t, "s")],
      gesucht: zeit ? ["t", "Zeit", "s", { units: ["s", "min", "m/s"] }] : ["a", "Beschleunigung", "m/s²", { units: ["m/s²", "m/s", "s"] }],
      formel: F("v = a · t", "a*t", ["v", "a", "t"], V_FALSCH_AT, zeit ? "v/a" : "v/t"),
      antwort: zeit ? "Die Zeit beträgt {wert}." : "Die Beschleunigung beträgt {wert}.",
      zusammen: true,
      tipp: zeit
        ? "Wie oft passt der Zuwachs aus einer Sekunde in die erreichte Geschwindigkeit?"
        : "Die ganze Geschwindigkeit ist gleichmäßig in der Zeit dazugekommen. Wie viel entfällt auf eine Sekunde?",
    }, 2, rng);
    const b = zeit ? a : t;
    const fehler: Fehler[] = [
      { wert: rund(b / v, 3), frage: "Du hast durch die Geschwindigkeit geteilt. Welche Größe muss beim Umstellen allein stehen?" },
      { wert: rund(v * b, 2), frage: "Du hast malgenommen. Mit welcher Rechnung kommst du vom Produkt zurück zu einem Faktor?" },
    ];
    // ohne die immer gleiche Formelwahl: umstellen und rechnen
    const steps = g.steps.filter((x) => !x.content.some((c) => c.t === "choice"));
    return { ...g, steps: steps.map((x) => ({ ...x, content: x.content.map((c) => mitFehler(c, fehler)) })) };
  }
  const f = pick(rng, [
    { satz: "Ein Auto fährt", start: "beschleunigt dann", v0: [36, 54, 72], a: [1, 1.5, 2, 2.5], t: [4, 5, 6, 8], vMax: 40 },
    { satz: "Ein Motorrad fährt", start: "beschleunigt zum Überholen", v0: [36, 54, 72], a: [2, 3, 4], t: [2, 3, 4], vMax: 36 },
    { satz: "Ein Zug fährt", start: "beschleunigt dann", v0: [72, 90, 108], a: [0.4, 0.5], t: [20, 30, 40], vMax: 55 },
    { satz: "Ein Radfahrer fährt", start: "beschleunigt dann bergab", v0: [18], a: [0.5, 0.8, 1], t: [4, 5, 6, 8], vMax: 14 },
  ]);
  const faelle = f.v0.flatMap((v0) => f.a.flatMap((a) => f.t.map((t) => ({ v0, a, t })))).filter((x) => x.v0 / 3.6 + x.a * x.t <= f.vMax);
  const { v0, a, t } = pick(rng, faelle);
  const g = rechne({
    kontext: `beschl-v 3 ${f.satz} ${v0} ${a} ${t}`,
    aufgabe: `${f.satz} mit ${zg(v0, "km/h")} und ${f.start} ${zg(t, "s")} lang mit ${zg(a, "m/s²")}. Wie groß ist danach die Geschwindigkeit in ${V}?`,
    gegeben: [G("v_0", "Anfangsgeschwindigkeit", v0, "km/h"), G("a", "Beschleunigung", a, "m/s²"), G("t", "Zeit", t, "s")],
    gesucht: ["v", "Geschwindigkeit", "m/s", { units: ["m/s", "km/h", "m/s²"] }],
    formel: F("v = v_0 + a · t", "v_0 + a*t", ["v", "v_0", "a", "t"], [
      { gleichung: "v = a · t", grund: "So rechnest du nur, wenn aus dem Stand gestartet wird. Wie schnell ist das Fahrzeug schon am Anfang?" },
      { gleichung: "v = v_0 + a/t", grund: "Je länger beschleunigt wird, desto mehr Geschwindigkeit kommt dazu. Passt dazu das Teilen durch $t$?" },
      { gleichung: "v = (v_0 + a) · t", grund: "Die Anfangsgeschwindigkeit ist schon da. Wächst sie auch noch mit der Zeit?" },
    ]),
    antwort: "Die Geschwindigkeit beträgt {wert}.",
    zusammen: true,
    tipp: "Berechne zuerst, wie viel Geschwindigkeit dazukommt, und addiere dann die Anfangsgeschwindigkeit.",
  }, 3, rng);
  const steps = g.steps.map((x) => ({
    ...x,
    content: x.content.map((c): Content => {
      if (c.t !== "groesse") return c;
      // erstes Feld: Umrechnen der Anfangsgeschwindigkeit (kurze Beschriftung), sonst das Ergebnis
      if (c.draw.unitMode === "exact") return mitFehler({ ...c, draw: { ...c.draw, label: "$v_0 =$" } }, [{ wert: rund(v0 * 3.6, 2), frage: "Du hast mit 3,6 malgenommen. Wird die Zahl beim Umrechnen in Meter je Sekunde größer oder kleiner?" }]);
      return mitFehler(c, [
        { wert: rund(a * t, 2), frage: "Das ist nur die Geschwindigkeit, die dazukommt. Wie schnell war das Fahrzeug schon am Anfang?" },
        { wert: rund(v0 + a * t, 2), frage: "Du hast die Anfangsgeschwindigkeit in Kilometern je Stunde eingesetzt. Welche Einheit braucht die Rechnung?" },
        { wert: rund(v0 * 3.6 + a * t, 2), frage: "Schau auf deine Anfangsgeschwindigkeit: Beim Umrechnen in Meter je Sekunde wird die Zahl kleiner." },
      ]);
    }),
  }));
  return { ...g, steps };
}

// ---------------------------------------------------------------------------
// beschl-weg-flaeche

interface Lauf { wer: string; satz1: string; satz2: string; ts: number; vs: number; vMax: number; aMin: number; aMax: number }
const LAEUFE: Lauf[] = [
  { wer: "der Radfahrer", satz1: "Ein Radfahrer fährt aus dem Stand los.", satz2: "Ein Radfahrer fährt los und behält dann sein Tempo.", ts: 2, vs: 1, vMax: 10, aMin: 0.25, aMax: 1.5 },
  { wer: "das Auto", satz1: "Ein Auto fährt an der Ampel an.", satz2: "Ein Auto fährt an der Ampel an und behält dann sein Tempo.", ts: 1, vs: 2, vMax: 20, aMin: 1, aMax: 4 },
  { wer: "die Straßenbahn", satz1: "Eine Straßenbahn fährt an.", satz2: "Eine Straßenbahn fährt an und behält dann ihr Tempo.", ts: 2, vs: 2, vMax: 16, aMin: 0.5, aMax: 1.5 },
  { wer: "der Zug", satz1: "Ein Zug fährt aus dem Bahnhof.", satz2: "Ein Zug fährt aus dem Bahnhof und behält dann sein Tempo.", ts: 10, vs: 5, vMax: 40, aMin: 0.2, aMax: 0.8 },
  { wer: "der Sprinter", satz1: "Ein Sprinter startet.", satz2: "Ein Sprinter startet und hält dann sein Tempo.", ts: 1, vs: 2, vMax: 10, aMin: 1.5, aMax: 4 },
];
const passt = (f: Lauf, x1: number, h: number) => { const a = (h * f.vs) / (x1 * f.ts); return h * f.vs <= f.vMax && a >= f.aMin && a <= f.aMax; };
const gerade = (a: Pt, b: Pt) => { const m = (b[1] - a[1]) / (b[0] - a[0]); return `${m.toFixed(8)}*x${a[1] - m * a[0] < 0 ? "-" : "+"}${Math.abs(a[1] - m * a[0]).toFixed(8)}`; };
const HALBIEREN = "Das ist die Fläche eines Rechtecks. Welche Form hat die Fläche unter der ansteigenden Geraden?";

/** Stufe 1: Dreiecksfläche, dann der Weg bis zur halben Zeit (ein Viertel, nicht die Hälfte) */
function wegDreieck(rng: Rng): Gen {
  const f = pick(rng, LAEUFE);
  const liste: { x1: number; h: number }[] = [];
  // gerade Kästchenzahlen: Die halbe Zeit und die Höhe dort liegen auf dem Gitter
  for (let x1 = 4; x1 <= 8; x1 += 2) for (let h = 2; h <= 6; h += 2) if (passt(f, x1, h)) liste.push({ x1, h });
  const { x1, h } = pick(rng, liste);
  const t = rund(x1 * f.ts), v = rund(h * f.vs), sg = rund((t * v) / 2), halb = rund(t / 2), viertel = rund(sg / 4);
  const linie = { lines: [{ points: [[0, 0], [t, v]] }] };
  const bild = tvKoord(f.ts, f.vs, x1 + 2, h + 2, linie);
  const flaeche = tvKoord(f.ts, f.vs, x1 + 2, h + 2, { ...linie, areas: [{ fn: gerade([0, 0], [t, v]), from: 0, to: t }] });
  const meter = (answer: number, label: string, fehler: Fehler[]) => groesseFeld(answer, "m", label, { rel: 0.015, units: ["m", "km", "m/s"], fehler: echte(answer, fehler) });
  return {
    intro: [{ t: "text", parts: [f.satz1] }],
    steps: [
      schritt(`Bestimme den Weg $s$, der in den ersten ${zg(t, "s")} zurückgelegt wird.`, [flaeche, meter(sg, "$s =$", [{ wert: rund(t * v), frage: HALBIEREN }])],
        "Welche Form hat die gefärbte Fläche? Lies ihre Grundseite und ihre Höhe an den Achsen ab.",
        `Die Fläche ist ein Dreieck:\n$s = \\frac{1}{2} \\cdot ${zt(t)}\\,\\mathsf{s} \\cdot ${zt(v)}\\,\\mathsf{m/s} = ${zt(sg)}\\,\\mathsf{m}$`),
      schritt(`Welchen Weg hat ${f.wer} nach der halben Zeit, also nach ${zg(halb, "s")}, zurückgelegt?`, [bild, meter(viertel, "$s =$", [
        { wert: rund(sg / 2), frage: "Am Anfang ist man noch langsam. Wie hoch ist der Graph bei der halben Zeit, und wie groß ist die Fläche bis dorthin?" },
        { wert: sg, frage: "So weit kommt man in der ganzen Zeit. Welcher Teil der Fläche gehört zur ersten Hälfte?" },
      ])],
        `Lies ab, wie schnell es nach ${zg(halb, "s")} ist. Zeichne dir in Gedanken das Dreieck bis dorthin.`,
        `Bis dorthin ist das Dreieck halb so breit und halb so hoch:\n$s = \\frac{1}{2} \\cdot ${zt(halb)}\\,\\mathsf{s} \\cdot ${zt(rund(v / 2))}\\,\\mathsf{m/s} = ${zt(viertel)}\\,\\mathsf{m}$`),
    ],
    context: `beschl-weg 1 ${f.satz1} ${x1} ${h}`,
  };
}

/** Stufe 2: Anfahren und Fahren, Teilwege und Summe in einer Tabelle */
function wegZweiTeile(rng: Rng): Gen {
  const f = pick(rng, LAEUFE);
  const liste: { x1: number; h: number; w: number }[] = [];
  for (let x1 = 2; x1 <= 4; x1++) for (let h = 2; h <= 6; h++) for (let w = 2; w <= 5; w++) if (passt(f, x1, h)) liste.push({ x1, h, w });
  const { x1, h, w } = pick(rng, liste);
  const t1 = rund(x1 * f.ts), dt = rund(w * f.ts), t2 = rund(t1 + dt), v = rund(h * f.vs);
  const s1 = rund((t1 * v) / 2), s2 = rund(dt * v), sg = rund(s1 + s2);
  const punkte: Pt[] = [[0, 0], [t1, v], [t2, v]];
  const bild = tvKoord(f.ts, f.vs, x1 + w + 2, h + 2, {
    lines: [{ points: punkte }],
    areas: [{ fn: gerade(punkte[0]!, punkte[1]!), from: 0, to: t1, label: "s₁" }, { fn: gerade(punkte[1]!, punkte[2]!), from: t1, to: t2, label: "s₂" }],
  });
  const tabelle: Content = {
    t: "table",
    head: [["Abschnitt"], ["Form"], ["Weg"]],
    rows: [
      [["1"], ["Dreieck"], [zahl(s1, [{ wert: rund(t1 * v), frage: HALBIEREN }], "m")]],
      [["2"], ["Rechteck"], [zahl(s2, [
        { wert: rund(t2 * v), frage: "Das Rechteck beginnt nicht bei 0. Wie lange dauert nur dieser Abschnitt?" },
        { wert: rund(s2 / 2), frage: "Hier bleibt die Geschwindigkeit gleich. Musst du bei einem Rechteck halbieren?" },
      ], "m")]],
      [["zusammen"], [""], [zahl(sg, [{ wert: rund(t2 * v), frage: "So weit käme man, wenn die ganze Zeit das Endtempo gefahren würde. Was war am Anfang?" }], "m")]],
    ],
  };
  return {
    intro: [{ t: "text", parts: [f.satz2] }],
    steps: [
      schritt("Bestimme den Weg in jedem Abschnitt und den gesamten Weg.", [bild, tabelle],
        `Rechteck: Länge mal Höhe. Dreieck: die Hälfte davon. Wie lange dauert jeder Abschnitt?`,
        `$s_1 = \\frac{1}{2} \\cdot ${zt(t1)}\\,\\mathsf{s} \\cdot ${zt(v)}\\,\\mathsf{m/s} = ${zt(s1)}\\,\\mathsf{m}$\n$s_2 = ${zt(dt)}\\,\\mathsf{s} \\cdot ${zt(v)}\\,\\mathsf{m/s} = ${zt(s2)}\\,\\mathsf{m}$\n$s = ${zt(s1)}\\,\\mathsf{m} + ${zt(s2)}\\,\\mathsf{m} = ${zt(sg)}\\,\\mathsf{m}$`),
    ],
    context: `beschl-weg 2 ${f.satz1} ${x1} ${h} ${w}`,
  };
}

function wegFlaeche(level: Level, rng: Rng): Gen {
  return level === 1 ? wegDreieck(rng) : level === 2 ? wegZweiTeile(rng) : bremsweg(rng);
}

/** Stufe 3: Reaktionszeit 1 s (Rechteck), dann gleichmäßiges Bremsen bis zum Stand (Dreieck) */
const BREMSEN = [
  { wer: "das Auto", satz: "Eine Autofahrerin sieht plötzlich ein Hindernis. Sie fährt kurz weiter und bremst dann gleichmäßig bis zum Stand.", v: [10, 15, 20, 25], tb: [2, 3, 4, 5], aMin: 4, aMax: 8 },
  { wer: "das Motorrad", satz: "Ein Motorradfahrer sieht plötzlich ein Reh. Er fährt kurz weiter und bremst dann gleichmäßig bis zum Stand.", v: [10, 15, 20, 25], tb: [2, 3, 4], aMin: 4, aMax: 8 },
  { wer: "der Lastwagen", satz: "Ein Lastwagenfahrer sieht plötzlich ein Stauende. Er fährt kurz weiter und bremst dann gleichmäßig bis zum Stand.", v: [10, 15, 20], tb: [3, 4, 5], aMin: 3, aMax: 5 },
  { wer: "das Fahrrad", satz: "Vor einer Radfahrerin rollt plötzlich ein Ball auf den Weg. Sie fährt kurz weiter und bremst dann gleichmäßig bis zum Stand.", v: [5], tb: [1, 2], aMin: 2.5, aMax: 5 },
];

function bremsweg(rng: Rng): Gen {
  const f = pick(rng, BREMSEN);
  const faelle = f.v.flatMap((v) => f.tb.map((tb) => ({ v, tb }))).filter((x) => x.v / x.tb >= f.aMin && x.v / x.tb <= f.aMax);
  const { v, tb } = pick(rng, faelle);
  const tr = 1, sr = v * tr, sb = rund((v * tb) / 2), ges = rund(sr + sb);
  const rad = v <= 5;
  const vs = rad ? 1 : 5;
  const reicht = rng() < 0.5;
  // Hindernis immer weiter weg als der reine Bremsweg: Nur der ganze Anhalteweg entscheidet
  let abstand = reicht ? Math.ceil(ges + (rad ? 1 : 3 + Math.floor(rng() * 6))) : Math.floor(sb + sr * (rad ? 0.6 : 0.4 + 0.4 * rng()));
  // Gefahr genau in der Mitte zwischen Brems- und Anhalteweg: Richtige und falsche Antwort hießen wortgleich
  if (!reicht && Math.abs(abstand - (sb + sr / 2)) < 1e-9) abstand += 1;
  const bild = tvKoord(0.5, vs, (tr + tb) * 2 + 2, v / vs + 2, { lines: [{ points: [[0, v], [tr, v], [tr + tb, 0]], dots: true }] });
  const meter = (answer: number, label: string, fehler: { wert: number; frage: string }[]) => groesseFeld(answer, "m", label, { rel: 0.015, units: ["m", "m/s", "s"], fehler });
  /** Unterschied zum Anhalteweg und (falsch) nur zum Bremsweg */
  const rest = zg(rund(Math.abs(abstand - ges)), "m"), nurBremsen = zg(rund(Math.abs(abstand - sb)), "m");
  const antwort = (ja: boolean, m: string) => (ja ? `Ja, es bleiben noch ${m} Platz.` : `Nein, es fehlen noch ${m} Platz.`);
  const VERGLEICH = "Vergleiche deinen Anhalteweg mit der Entfernung. Welcher Wert ist größer?";
  const OHNE_REAKTION = "Rechne nach: Welche beiden Wege vergleichst du? Vor dem Bremsen rollt das Fahrzeug schon weiter.";
  return {
    intro: [{ t: "text", parts: [f.satz] }],
    steps: [
      schritt("Wie lang ist der Bremsweg? Er beginnt erst, wenn gebremst wird.", [bild, meter(sb, "$s_{\\mathsf{Brems}} =$", [
        { wert: ges, frage: "Du hast die ganze Fläche genommen. Ab welchem Zeitpunkt wird gebremst?" },
        { wert: v * tb, frage: "Das ist die Fläche eines Rechtecks. Welche Form hat die Fläche, während die Geschwindigkeit sinkt?" },
        { wert: sr, frage: "Das ist der Weg vor dem Bremsen. Welcher Teil der Fläche gehört zum Bremsen?" },
      ])],
        "Suche den Teil, in dem die Gerade fällt. Welche Form hat die Fläche darunter, und wie groß sind Grundseite und Höhe?",
        `Die Fläche unter der fallenden Geraden ist ein Dreieck:\n$s_{\\mathsf{Brems}} = \\frac{1}{2} \\cdot ${tb}\\,\\mathsf{s} \\cdot ${v}\\,\\mathsf{m/s} = ${zt(sb)}\\,\\mathsf{m}$`),
      schritt(`Wie lang ist der Anhalteweg, also der ganze Weg vom ersten Blick auf die Gefahr bis zum Stand?`, [bild, meter(ges, "$s =$", [
        { wert: sb, frage: "Das ist nur der Bremsweg. Was passiert in der Zeit, bevor gebremst wird?" },
        { wert: v * (tr + tb), frage: "So wäre es, wenn die ganze Zeit gleich schnell gefahren würde. Welche Form hat die Fläche beim Bremsen?" },
      ])],
        "Vor dem Bremsen fährt das Fahrzeug weiter. Welche Fläche kommt zum Bremsweg noch dazu?",
        `Vor dem Bremsen ist die Fläche ein Rechteck:\n$${v}\\,\\mathsf{m/s} \\cdot ${tr}\\,\\mathsf{s} = ${sr}\\,\\mathsf{m}$\n$s = ${sr}\\,\\mathsf{m} + ${zt(sb)}\\,\\mathsf{m} = ${zt(ges)}\\,\\mathsf{m}$`),
      schritt(`Die Gefahr ist beim ersten Blick ${zg(abstand, "m")} entfernt. Kommt ${f.wer} rechtzeitig zum Stehen?`, [wahl(rng, antwort(reicht, rest), [
        { text: antwort(!reicht, rest), grund: VERGLEICH },
        { text: antwort(true, nurBremsen), grund: OHNE_REAKTION },
        { text: antwort(false, nurBremsen), grund: OHNE_REAKTION },
      ])],
        "Welcher Weg wird insgesamt zurückgelegt, bis alles steht?",
        `Der Anhalteweg ist ${zg(ges, "m")}, die Gefahr ${zg(abstand, "m")} entfernt. ${reicht ? "Es reicht." : "Es reicht nicht."}`),
    ],
    context: `beschl-weg 3 ${f.wer} ${v} ${tb} ${abstand}`,
  };
}

// ---------------------------------------------------------------------------
// beschl-diagramme-umwandeln

type Bewegung = "anfahren" | "fahren" | "bremsen" | "stehen";
type Kurve = "waagerecht" | "gerade" | "steiler" | "flacher" | "auf" | "oben" | "unten" | "steigt" | "faellt";
const LINIEN: Record<Exclude<Kurve, "steiler" | "flacher">, Pt[]> = {
  waagerecht: [[0, 1], [4, 1]], gerade: [[0, 0], [4, 2.6]], auf: [[0, 0], [4, 0]], oben: [[0, 1.2], [4, 1.2]], unten: [[0, -1.2], [4, -1.2]], steigt: [[0, 0], [4, 2.6]], faellt: [[0, 2.6], [4, 0]],
};
/** kleines Diagramm ohne Zahlen; bei s- und v-Graphen beginnt die Achse bei 0, a kann negativ sein */
const bildchen = (k: Kurve, achse: "s" | "v" | "a", gross = false): Content => ({
  t: "coord", xMin: 0, xMax: 4.4, xStep: 1.1, yMin: achse === "a" ? -2 : 0, yMax: achse === "a" ? 2 : 3.3, yStep: achse === "a" ? 1 : 1.1, grid: false, yNumbers: false, xLabelEvery: 99,
  xLabel: gross ? "$t$" : "", yLabel: gross ? `$${achse}$` : "",
  ...(k === "steiler" ? { graphs: [{ fn: "0.17*x^2", domain: [0, 4] }] } : k === "flacher" ? { graphs: [{ fn: "2.7-0.17*(4-x)^2", domain: [0, 4] }] } : { lines: [{ points: LINIEN[k] }] }),
}) as Content;

const KURVEN: Record<"s" | "v" | "a", { k: Kurve; name: string }[]> = {
  s: [{ k: "waagerecht", name: "waagerecht" }, { k: "gerade", name: "steigende Gerade" }, { k: "steiler", name: "gekrümmt, immer steiler" }, { k: "flacher", name: "gekrümmt, immer flacher" }],
  v: [{ k: "auf", name: "auf der Achse" }, { k: "waagerecht", name: "waagerecht über der Achse" }, { k: "steigt", name: "steigende Gerade" }, { k: "faellt", name: "fallende Gerade" }],
  a: [{ k: "oben", name: "über der Achse" }, { k: "auf", name: "auf der Achse" }, { k: "unten", name: "unter der Achse" }],
};
const RICHTIG: Record<Bewegung, Record<"s" | "v" | "a", Kurve>> = {
  anfahren: { s: "steiler", v: "steigt", a: "oben" },
  fahren: { s: "gerade", v: "waagerecht", a: "auf" },
  bremsen: { s: "flacher", v: "faellt", a: "unten" },
  stehen: { s: "waagerecht", v: "auf", a: "auf" },
};
const SATZ: Record<Bewegung, string> = {
  anfahren: "Das Fahrzeug fährt aus dem Stand los und wird gleichmäßig schneller.",
  fahren: "Das Fahrzeug fährt mit gleichbleibender Geschwindigkeit.",
  bremsen: "Das Fahrzeug bremst gleichmäßig bis zum Stand.",
  stehen: "Das Fahrzeug steht.",
};
const FRAGE: Record<"s" | "v" | "a", string> = {
  s: "Schau auf die Geschwindigkeit: Sie ist die Steilheit im Weg-Diagramm. Wird sie größer, kleiner, bleibt sie gleich oder ist sie 0?",
  v: "Die Geschwindigkeit ist die Steilheit im Weg-Diagramm. Wird der Graph steiler, flacher oder bleibt er gleich steil?",
  a: "Die Beschleunigung sagt, wie sich die Geschwindigkeit ändert. Wird das Fahrzeug schneller, langsamer oder bleibt das Tempo gleich?",
};
/** was die gewählte Art behaupten würde */
const HIESSE: Record<"s" | "v" | "a", Partial<Record<Kurve, string>>> = {
  s: { waagerecht: "Waagerecht hieße, der Weg ändert sich nicht.", gerade: "Eine steigende Gerade hieße, der Weg wächst gleichmäßig.", steiler: "Immer steiler hieße, das Fahrzeug wird schneller.", flacher: "Immer flacher hieße, das Fahrzeug wird langsamer." },
  v: { auf: "Auf der Achse hieße, die Geschwindigkeit ist 0.", waagerecht: "Waagerecht über der Achse hieße, das Fahrzeug fährt mit gleichem Tempo.", steigt: "Eine steigende Gerade hieße, das Fahrzeug wird schneller.", faellt: "Eine fallende Gerade hieße, das Fahrzeug wird langsamer." },
  a: { oben: "Über der Achse hieße, die Geschwindigkeit nimmt zu.", auf: "Auf der Achse hieße, die Geschwindigkeit ändert sich nicht.", unten: "Unter der Achse hieße, die Geschwindigkeit nimmt ab." },
};
const NAME: Record<"s" | "v" | "a", string> = { s: "Zeit-Weg-Diagramm", v: "Geschwindigkeits-Zeit-Diagramm", a: "Beschleunigungs-Zeit-Diagramm" };

const ACHSEN = ["s", "v", "a"] as const;
/** gibt es eine Bewegung, zu der beide Kurven gehören? */
const vertraeglich = (x: "s" | "v" | "a", k: Kurve, y: "s" | "v" | "a", l: Kurve) => Object.values(RICHTIG).some((r) => r[x] === k && r[y] === l);
/** Fehlersuche: drei Diagramme, genau eines lässt sich weglassen, damit die beiden anderen zusammenpassen */
const FEHLERSUCHE = (Object.keys(RICHTIG) as Bewegung[]).flatMap((bew) => ACHSEN.flatMap((falsch) => KURVEN[falsch].flatMap(({ k }) => {
  if (k === RICHTIG[bew][falsch]) return [];
  const kurven = { ...RICHTIG[bew], [falsch]: k };
  const eindeutig = ACHSEN.every((weg) => { const [x, y] = ACHSEN.filter((z) => z !== weg) as ["s" | "v" | "a", "s" | "v" | "a"]; return vertraeglich(x, kurven[x], y, kurven[y]) === (weg === falsch); });
  return eindeutig ? [{ bew, falsch, kurven }] : [];
})));
/** Anfahren, Fahren und Bremsen öfter als Stehen */
const BEWEGUNGEN: Bewegung[] = ["anfahren", "anfahren", "fahren", "fahren", "bremsen", "bremsen", "stehen"];

function dreiDiagramme(rng: Rng): Gen {
  const bew = pick(rng, BEWEGUNGEN);
  const gegeben = pick(rng, ["s", "v"] as const);
  const achse = pick(rng, (["s", "v", "a"] as const).filter((x) => x !== gegeben));
  const bild = bildchen(RICHTIG[bew][gegeben], gegeben, true);
  const opts = shuffled(rng, KURVEN[achse]);
  const richtig = opts.findIndex((o) => o.k === RICHTIG[bew][achse]);
  const zuordnen = schritt(`Welcher Graph gehört zur selben Bewegung im ${NAME[achse]}?`, [bild, {
    t: "choice", options: opts.map((o) => o.name), answer: [richtig], cards: opts.map((o) => bildchen(o.k, achse)),
    mistakes: opts.flatMap((_o, option) => (option === richtig ? [] : [{ option, message: `${HIESSE[achse][opts[option]!.k]} Passt das zum gegebenen Diagramm?` }])),
  } as Content], FRAGE[achse], `${SATZ[bew]} Im ${NAME[achse]} passt dazu: ${opts[richtig]!.name}.`);

  const fall = pick(rng, FEHLERSUCHE.filter((x) => x.bew !== bew));
  const reihe = shuffled(rng, ACHSEN);
  const suche = schritt("Hier sind drei Diagramme. Zwei zeigen dieselbe Bewegung, eines passt nicht dazu. Welches?", [{
    t: "choice", options: reihe.map((x) => `t-${x}-Diagramm`), answer: [reihe.indexOf(fall.falsch)], cards: reihe.map((x) => bildchen(fall.kurven[x], x, true)),
    mistakes: reihe.flatMap((x, option) => (x === fall.falsch ? [] : [{ option, message: "Vergleiche die beiden anderen Diagramme miteinander. Können sie zur selben Bewegung gehören?" }])),
  } as Content],
    "Sage zu jedem Diagramm, was das Fahrzeug darin tut: stehen, gleich schnell fahren, schneller oder langsamer werden.",
    `${SATZ[fall.bew]} Dazu passt das ${NAME[fall.falsch]} nicht.`);
  return {
    intro: [{ t: "text", parts: [`Das ${NAME[gegeben]} zeigt die Bewegung eines Fahrzeugs.`] }],
    steps: [zuordnen, suche],
    context: `beschl-um 2 ${bew} ${gegeben} ${achse} ${fall.bew} ${fall.falsch} ${fall.kurven[fall.falsch]}`,
  };
}

/** Stufe 3: so lange würfeln, bis die Fahrt anfahren (aus dem Stand), fahren, bremsen ist */
function anfahrenFahrenBremsen(rng: Rng): Gen {
  for (let i = 0; i < 2000; i++) {
    const a = diagrammUmwandeln({ stufe: 3, paar: "v-a" }, rng);
    const [p, q, r] = a.arten;
    if (!(p!.startsWith("oberhalb") && q!.startsWith("auf") && r!.startsWith("unterhalb"))) continue;
    const quelle = a.steps[0]!.content.find((c) => c.t === "coord") as Extract<Content, { t: "coord" }>;
    if (quelle.lines![0]!.points[0]![1] !== 0) continue;
    const punkte = quelle.lines![0]!.points;
    // Schritt 1 (Beschleunigung je Abschnitt) und Schritt 2 (Zeichnen) kommen vom Format, Auftrag und Tipp kurz und passend
    const [rechnen, zeichnen] = a.steps as [typeof a.steps[number], typeof a.steps[number]];
    // eigene Zahlenfelder mit Minus-Taste (die Zifferntastatur mancher Telefone hat keine), alle drei gleich, damit nichts das Vorzeichen verrät
    const werte = rechnen.content.flatMap((c) => (c.t === "groesse" ? [c.draw.answer] : []));
    const tabelle: Content = {
      t: "table",
      head: [["Abschnitt"], ["Beschleunigung in $\\mathsf{m/s^2}$"]],
      rows: werte.map((wert, i) => {
        const dt = rund(punkte[i + 1]![0] - punkte[i]![0]), dv = rund(punkte[i + 1]![1] - punkte[i]![1]);
        const fehler: Fehler[] = dv === 0 ? [] : [
          { wert: dv, frage: "Das ist die Änderung der Geschwindigkeit. Auf wie viele Sekunden verteilt sie sich?" },
          { wert: rund(dt / dv, 3), frage: "Du hast die Zeit durch die Geschwindigkeit geteilt. Was gehört nach oben?" },
          ...(dv < 0 ? [{ wert: -wert, frage: "Schau auf die Richtung der Geraden. Wird der Wagen schneller oder langsamer?" }] : []),
        ];
        return [[`${"ABC"[i]}`], [{ ...zahl(wert, fehler), signed: true }]];
      }),
    };
    const content = [...rechnen.content.filter((c) => c.t !== "groesse"), tabelle];
    return {
      intro: [{ t: "text", parts: ["Ein Wagen fährt los, fährt dann gleichmäßig und bremst danach. Das Geschwindigkeits-Zeit-Diagramm zeigt den Verlauf."] }],
      steps: [
        { ...rechnen, instruction: "Berechne die Beschleunigung in jedem Abschnitt.", hint: "Um wie viel ändert sich $v$ im Abschnitt, und wie viele Sekunden dauert er?", content },
        { ...zeichnen, instruction: "Zeichne das Beschleunigungs-Zeit-Diagramm." },
      ],
      context: `beschl-um 3 ${a.dauern.join()} ${a.loesung.join(";")}`,
    };
  }
  throw new Error("beschl-diagramme-umwandeln: keine Fahrt mit Anfahren, Fahren, Bremsen gefunden");
}

/** Antwortkarten für das t-v-Diagramm: alles über der Zeitachse, der Wagen fährt nie rückwärts */
const geschwindigkeitsKarte = (art: string): Content => ({
  t: "coord", xMin: 0, xMax: 4, yMin: 0, yMax: 3.3, yStep: 1.1, xLabel: "", yLabel: "", grid: false, yNumbers: false, xLabelEvery: 99,
  lines: [{ points: art === "waagerecht" ? [[0.2, 1.6], [3.8, 1.6]] : art.startsWith("steigend") ? [[0.2, 0.5], [3.8, 2.7]] : [[0.2, 2.7], [3.8, 0.5]] }],
}) as Content;

function diagrammeUmwandeln(level: Level, rng: Rng): Gen {
  if (level === 2) return dreiDiagramme(rng);
  if (level === 3) return anfahrenFahrenBremsen(rng);
  const paar = pick(rng, ["v-a", "a-v"] as const);
  const a = diagrammUmwandeln({ stufe: 1, paar }, rng);
  const [quelle, ziel] = paar === "v-a" ? [NAME.v, NAME.a] : [NAME.a, NAME.v];
  return {
    intro: [{ t: "text", parts: [`Das ${quelle} zeigt die Fahrt eines Wagens.`] }],
    // die Frage steht einmal im Auftrag, über den Karten nur noch der Abschnitt
    steps: a.steps.map((x) => {
      let i = 0;
      return {
        ...x,
        instruction: `Wie verläuft der Graph im ${ziel}? Wähle für jeden Abschnitt.`,
        content: x.content.map((c): Content => {
          if (c.t === "text") return { t: "text", parts: [`Abschnitt ${"ABC"[i++]}`] };
          if (c.t === "choice" && paar === "a-v") return { ...c, cards: c.options.map((o) => geschwindigkeitsKarte(String(o))) };
          return c;
        }),
      };
    }),
    context: `beschl-um 1 ${paar} ${a.dauern.join()} ${a.arten.join()}`,
  };
}

const WTR: Hilfsmittel = { 1: "none", 2: "wtr", 3: "wtr" };

export const phy8NeuBeschlBlocks: BlockDef[] = [
  block("beschl-steigung", beschlSteigung, WTR),
  block("beschl-v-berechnen", vBerechnen, WTR),
  block("beschl-weg-flaeche", wegFlaeche, WTR),
  block("beschl-diagramme-umwandeln", diagrammeUmwandeln),
];
