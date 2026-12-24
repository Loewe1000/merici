// Physik Jahrgang 8, neue Übungen: t-s- und t-v-Diagramme (Katalog in ../catalog-physik8.ts).
// Jede Übung baut ihre Diagramme selbst: Knoten liegen immer auf Gitterpunkten, damit Ablesen und Zeichnen genau aufgehen.
import type { BlockDef, Content, CurveGap, Level, NumberGap, Pt, Rng, SelectGap } from "../types";
import { achsenName } from "../physik/diagramm";
import { selectGap } from "../physik/formatkit";
import { F, G, aufgabe, between, block, deutsch, groesseFeld, pick, rechne, rund, sample, schritt, wahl, type Gen } from "./phy8-kit";

const WTR = { 1: "wtr", 2: "wtr", 3: "wtr" } as const;

// ---------------------------------------------------------------------------
// Darstellung

/** Zahl mit Einheit im Formelsatz; Einheiten mit Schrägstrich setzt die App als Bruch */
const eh = (wert: number, einheit: string) => `$${deutsch(wert).replace(",", "{,}")}\\,\\mathsf{${einheit}}$`;
const einheit = (u: string) => `$\\mathsf{${u}}$`;
/** Dezimalzahl für den Formelsatz */
const dz = (wert: number) => deutsch(wert).replace(",", "{,}");
const txt = (...parts: (string | NumberGap | SelectGap)[]): Content => ({ t: "text", parts });

interface Achsen { tk: number; yk: number; X: number; Y: number; t?: string; y?: string; ySym?: string }

/** Koordinatensystem mit Achsenwerten je Kästchen (tk, yk) und X mal Y Kästchen */
const koord = (a: Achsen, extra: Record<string, unknown>): Content => ({
  t: "coord", xMin: 0, xMax: a.X * a.tk, xStep: a.tk, xLabelEvery: a.tk, yMin: 0, yMax: a.Y * a.yk, yStep: a.yk, yLabelEvery: a.yk,
  xLabel: achsenName("t", a.t ?? "s"),
  yLabel: achsenName(a.ySym ?? "s", a.y ?? "m"), ...extra,
}) as Content;

/** Abschnitte A, B, C: Namensfelder im obersten Kästchen und Trennlinien. Die Achsen lassen darunter ein Kästchen frei, damit der Graph das Band nicht berührt */
const baender = (a: Achsen, grenzen: number[]) => ({
  polygons: grenzen.slice(1).map((bis, i) => ({
    points: [[grenzen[i]!, (a.Y - 1) * a.yk], [bis, (a.Y - 1) * a.yk], [bis, a.Y * a.yk], [grenzen[i]!, a.Y * a.yk]] as Pt[],
    label: buchstabe(i), fill: false as const, color: "muted" as const,
  })),
  vlines: grenzen.slice(1, -1).map((x) => ({ x, color: "muted" as const })),
});
const buchstabe = (i: number) => String.fromCharCode(65 + i);

/** Summen der Schritte: Knoten eines Streckenzugs in Kästchen */
const knoten = (abschnitte: readonly (readonly [dt: number, dy: number])[], y0 = 0): Pt[] => {
  const out: Pt[] = [[0, y0]];
  for (const [dt, dy] of abschnitte) { const [t, y] = out[out.length - 1]!; out.push([t + dt, y + dy]); }
  return out;
};
const skaliert = (pts: readonly Pt[], a: Achsen): Pt[] => pts.map(([t, y]) => [t * a.tk, rund(y * a.yk)] as Pt);

/** Zahlenfeld im Text oder in der Tabelle */
const zahl = (answer: number, fehler: { wert: number; frage: string }[] = []): NumberGap => {
  const mistakes = fehler.filter((f, i) => Math.abs(f.wert - answer) > 1e-9 && fehler.findIndex((g) => g.wert === f.wert) === i).map((f) => ({ value: f.wert, message: f.frage }));
  return { gap: "number", answer, decimal: true, signed: true, tolerance: 0.01, ...(mistakes.length ? { mistakes } : {}) };
};

// ---------------------------------------------------------------------------
// ts-steigung-geschwindigkeit

/** Stufe 1: zwei Geraden in einem Diagramm. Fälle: beide vom Start, Vorsprung (höher ist nicht schneller), parallel (gleich schnell) */
function vergleichen(rng: Rng): Gen {
  const tk = pick(rng, [1, 2, 5]), yk = pick(rng, [5, 10, 20]);
  const fall = pick(rng, ["start", "vorsprung", "vorsprung", "vorsprung", "gleich"] as const);
  // Anstieg in Kästchen nach 4 Kästchen Zeit
  let ha: number, hb: number, ya = 0, yb = 0;
  if (fall === "gleich") {
    ha = hb = pick(rng, [2, 4]);
    yb = pick(rng, [2, 3]);
  } else {
    [ha, hb] = sample(rng, fall === "vorsprung" ? [2, 4] : [2, 4, 6, 8], 2) as [number, number];
    if (fall === "vorsprung") { if (ha < hb) ya = pick(rng, [3, 4]); else yb = pick(rng, [3, 4]); }
  }
  if (fall === "gleich" && rng() < 0.5) [ya, yb] = [yb, ya];
  const a: Achsen = { tk, yk, y: "cm", X: 5, Y: Math.ceil(Math.max(ya + ha * 1.25, yb + hb * 1.25)) + 1 };
  const linie = (y0: number, h: number, name: string) => ({ points: skaliert([[0, y0], [4, y0 + h]], a), label: name, color: name === "A" ? "green" as const : "coral" as const });
  const diagramm = koord(a, { lines: [linie(ya, ha, "A"), linie(yb, hb, "B")] });
  const T = 4 * tk;
  const wegA = ha * yk, wegB = hb * yk;
  const richtig = ha === hb ? "Beide sind gleich schnell." : ha > hb ? "Wagen A ist schneller." : "Wagen B ist schneller.";
  const falsch = ["Wagen A ist schneller.", "Wagen B ist schneller.", "Beide sind gleich schnell."].filter((x) => x !== richtig).map((t) => ({
    text: t,
    grund: fall === "gleich" ? "Um wie viel steigt jede Gerade in derselben Zeit? Vergleiche die beiden Werte."
      : t === "Beide sind gleich schnell." ? "Vergleiche, wie steil die Geraden sind. Steigen beide in derselben Zeit gleich viel?"
        : fall === "start" ? "Vergleiche beide Wagen zur selben Zeit. Welcher ist dann schon weiter?"
          : "Schau nicht darauf, welche Gerade höher liegt. Welche steigt in derselben Zeit mehr?",
  }));
  return aufgabe("Zwei Spielzeugwagen fahren auf geraden Bahnen, das Diagramm zeigt ihre Orte.", [
    schritt("Welcher Wagen ist schneller?", [diagramm, wahl(rng, richtig, falsch)],
      "Wie viel steigt jede Gerade, wenn die Zeit um dasselbe Stück weiterläuft?",
      `${richtig} Je steiler die Gerade, desto größer ist die Geschwindigkeit. Die Höhe beim Start spielt keine Rolle.`),
    schritt(`Lies ab, welchen Weg jeder Wagen in den ersten ${eh(T, "s")} zurücklegt.`, [
      diagramm,
      { t: "table", head: [["Wagen"], [`Weg in ${einheit("cm")}`]], rows: [
        [["A"], [zahl(wegA, ya ? [{ wert: (ya + ha) * yk, frage: "Das ist der Ort am Ende. Wo war der Wagen zu Beginn schon?" }] : [])]],
        [["B"], [zahl(wegB, yb ? [{ wert: (yb + hb) * yk, frage: "Das ist der Ort am Ende. Wo war der Wagen zu Beginn schon?" }] : [])]],
      ], rowHeads: true },
    ], "Der zurückgelegte Weg ist der Ort am Ende minus der Ort am Anfang. Wo beginnt jede Gerade?",
      `Für Wagen A rechnest du ${eh((ya + ha) * yk, "cm")} minus ${eh(ya * yk, "cm")}, das ergibt ${eh(wegA, "cm")}.\nFür Wagen B rechnest du ${eh((yb + hb) * yk, "cm")} minus ${eh(yb * yk, "cm")}, das ergibt ${eh(wegB, "cm")}.`),
  ], `ts-steigung 1 ${tk} ${yk} ${ya} ${ha} ${yb} ${hb}`);
}

/** Stufe 2: Geschwindigkeit aus dem Steigungsdreieck */
const DREIECK_SZENEN = [
  { satz: "Eine Läuferin läuft auf einer geraden Bahn.", t: "s", y: "m", e: "m/s", tk: 2, yk: 5 },
  { satz: "Ein Lastwagen fährt auf einer geraden Straße.", t: "s", y: "m", e: "m/s", tk: 5, yk: 50 },
  { satz: "Eine Schnecke kriecht an einem Lineal entlang.", t: "min", y: "cm", e: "cm/min", tk: 2, yk: 5 },
  { satz: "Eine Radfahrerin fährt auf einem geraden Weg.", t: "h", y: "km", e: "km/h", tk: 1, yk: 10 },
  { satz: "Ein Schiff fährt auf einem Kanal.", t: "h", y: "km", e: "km/h", tk: 1, yk: 5 },
  { satz: "Ein Aufzug fährt in einem hohen Turm nach oben.", t: "s", y: "m", e: "m/s", tk: 2, yk: 2 },
  { satz: "Ein Förderband bewegt ein Paket.", t: "s", y: "cm", e: "cm/s", tk: 5, yk: 10 },
  { satz: "Ein Zug fährt auf einer geraden Strecke.", t: "h", y: "km", e: "km/h", tk: 1, yk: 50 },
] as const;

function dreieck(rng: Rng): Gen {
  const s = pick(rng, DREIECK_SZENEN);
  const k = pick(rng, [1, 2]);           // Kästchen nach oben je Kästchen nach rechts
  const y0 = pick(rng, [0, 1, 2]);
  const von = y0 + k < 2 ? 2 : pick(rng, [1, 2]), breite = pick(rng, [2, 3, 4].filter((w) => w !== von));
  const X = 7;
  const a: Achsen = { tk: s.tk, yk: s.yk, X, Y: y0 + k * 6 + 1, t: s.t, y: s.y };
  const punkt: Pt = [von * s.tk, (y0 + k * von) * s.yk];
  const dx = breite * s.tk, dy = k * breite * s.yk, v = rund(dy / dx);
  const bild = (dxL: string | NumberGap, dyL: string | NumberGap) => koord(a, {
    lines: [{ points: skaliert([[0, y0], [6, y0 + k * 6]], a) }],
    slopes: [{ at: punkt, dx, dy, dxLabel: dxL, dyLabel: dyL }],
  });
  return aufgabe(s.satz, [
    schritt(`Lies am Steigungsdreieck ab, wie lang die beiden Seiten sind: $\\Delta t$ in ${einheit(s.t)} und $\\Delta s$ in ${einheit(s.y)}.`, [
      bild(zahl(dx, [{ wert: punkt[0] + dx, frage: "Das ist der Wert am rechten Ende. Wie weit ist es von der linken Ecke bis dorthin?" }]),
        zahl(dy, [{ wert: punkt[1] + dy, frage: "Das ist der Wert an der oberen Ecke. Wie weit geht es von der unteren Ecke nach oben?" }, { wert: k * breite, frage: "Du hast Kästchen gezählt. Wie viel ist ein Kästchen an der senkrechten Achse wert?" }])),
    ], "Lies an beiden Ecken die Werte an den Achsen ab. Der Unterschied ist Endwert minus Anfangswert.",
      `Die Zeit im Dreieck ist $\\Delta t = ${punkt[0] + dx}\\,\\mathsf{${s.t}} - ${punkt[0]}\\,\\mathsf{${s.t}} = ${dx}\\,\\mathsf{${s.t}}$.\nDer Weg im Dreieck ist $\\Delta s = ${punkt[1] + dy}\\,\\mathsf{${s.y}} - ${punkt[1]}\\,\\mathsf{${s.y}} = ${dy}\\,\\mathsf{${s.y}}$.`),
    schritt("Wie groß ist die Geschwindigkeit?", [
      bild(`Δt = ${dx} ${s.t}`, `Δs = ${dy} ${s.y}`),
      groesseFeld(v, s.e, "$v =$", { rel: 0.01, units: [...new Set([s.e, s.e === "m/s" ? "km/h" : "m/s", s.y, s.t])], fehler: [
        { wert: rund(dx / dy, 4), frage: "Teile den Weg durch die Zeit, nicht umgekehrt." },
        { wert: rund((punkt[1] + dy) / (punkt[0] + dx), 4), frage: y0 ? "Du hast die Werte an einem Punkt geteilt. Die Gerade beginnt nicht bei null: Nimm die Unterschiede." : "" },
      ].filter((f) => f.frage) }),
    ], "Die Geschwindigkeit ist der Weg je Zeit. Welchen Weg und welche Zeit zeigt das Dreieck?",
      `$v = \\frac{\\Delta s}{\\Delta t} = \\frac{${dy}\\,\\mathsf{${s.y}}}{${dx}\\,\\mathsf{${s.t}}} = ${dz(v)}\\,\\mathsf{${s.e}}$`),
  ], `ts-steigung 2 ${s.e} ${s.tk} ${s.yk} ${k} ${y0} ${von} ${breite}`);
}

/** Stufe 3: drei Abschnitte, Geschwindigkeit je Abschnitt, dann über die ganze Fahrt */
function abschnitteV(rng: Rng): Gen {
  // nur Paare, deren Achsenschritt tk · v1k gut ablesbar ist
  const [tk, v1k] = pick(rng, [[5, 2], [10, 2], [10, 5]] as const);
  const yk = tk * v1k; // ein Kästchen nach oben je Kästchen nach rechts entspricht v1k
  for (let i = 0; i < 400; i++) {
    const d = [between(rng, 2, 4), between(rng, 1, 3), between(rng, 1, 4)];
    const k = [pick(rng, [1, 2, 3]), pick(rng, [0, 0, 1, 2]), pick(rng, [1, 2, 3])];
    if (k[0] === k[1] || k[1] === k[2]) continue;
    const pts = knoten(d.map((dt, j) => [dt, dt * k[j]!] as const));
    const [X, Y] = pts[3]!;
    if (Y > 12 || X > 10) continue;
    const gesT = X * tk, gesS = Y * yk, vm = gesS / gesT;
    if (Math.abs(vm * 100 - Math.round(vm * 100)) > 1e-7) continue;
    const v = k.map((x) => x * v1k);
    const mittel = rund((v[0]! + v[1]! + v[2]!) / 3, 4);
    if (Math.abs(mittel - vm) < 0.15) continue;
    const a: Achsen = { tk, yk, X: X + 1, Y: Y + 2 };
    const grenzen = pts.map((p) => p[0]! * tk);
    const bild = koord(a, { lines: [{ points: skaliert(pts, a), dots: true }], ...baender(a, grenzen) });
    const dtw = d.map((x) => x * tk), dsw = d.map((x, j) => x * k[j]! * yk);
    return aufgabe("Ein Motorroller fährt eine gerade Straße entlang.", [
      schritt(`Bestimme die Geschwindigkeit in jedem Abschnitt in ${einheit("m/s")}.`, [
        bild,
        { t: "table", head: [["Abschnitt"], [`$v$ in ${einheit("m/s")}`]], rows: v.map((w, j) => [[buchstabe(j)], [zahl(w, [
          { wert: rund((pts[j + 1]![1]! * yk) / (pts[j + 1]![0]! * tk), 2), frage: "Du hast die Werte am Ende des Abschnitts geteilt. Nimm nur den Unterschied innerhalb des Abschnitts." },
        ])]]), rowHeads: true },
      ], "Wie viel Weg kommt im Abschnitt dazu, und wie viel Zeit vergeht dabei?",
        v.map((w, j) => `In Abschnitt ${buchstabe(j)} ist $v = \\frac{${dz(dsw[j]!)}\\,\\mathsf{m}}{${dtw[j]}\\,\\mathsf{s}} = ${dz(w)}\\,\\mathsf{m/s}$.`).join("\n"),
        { hintRetry: `Abschnitt A dauert ${eh(dtw[0]!, "s")}. Welchen Weg liest du in dieser Zeit ab?` }),
      schritt("Wie groß ist die Durchschnittsgeschwindigkeit über die ganze Fahrt?", [
        bild,
        groesseFeld(rund(vm), "m/s", "$v =$", { rel: 0.01, units: ["m/s", "km/h", "m", "s"], fehler: [{ wert: mittel, frage: "Das ist der Mittelwert der drei Werte. Die Abschnitte dauern verschieden lang: Teile den ganzen Weg durch die ganze Zeit." }] }),
      ], "Welchen Weg legt der Roller insgesamt zurück, und wie lange ist er unterwegs, Pausen mitgezählt?",
        `$v = \\frac{${gesS}\\,\\mathsf{m}}{${gesT}\\,\\mathsf{s}} = ${dz(rund(vm))}\\,\\mathsf{m/s}$`),
    ], `ts-steigung 3 ${tk} ${v1k} ${d.join(",")} ${k.join(",")}`);
  }
  throw new Error("ts-steigung-geschwindigkeit: keine Abschnitte gefunden");
}

const steigung = (level: Level, rng: Rng): Gen => (level === 1 ? vergleichen(rng) : level === 2 ? dreieck(rng) : abschnitteV(rng));

// ---------------------------------------------------------------------------
// ts-geschichte

type Art = "schnell" | "langsam" | "steht" | "zurueck";
const ARTEN: Art[] = ["schnell", "langsam", "steht", "zurueck"];
/** Anstieg in Kästchen je 2 Kästchen Zeit */
const HUB: Record<Art, number> = { schnell: 4, langsam: 1, steht: 0, zurueck: -2 };
const SATZ: Record<Art, string> = { schnell: "fährt schnell vom Start weg", langsam: "fährt langsam vom Start weg", steht: "bleibt stehen", zurueck: "fährt zurück Richtung Start" };
const PERSONEN = ["Mia", "Jonas", "Elif", "Paul", "Lea", "Karim", "Nele", "Tim"] as const;

function folge(rng: Rng, n: number, passt: (f: Art[]) => boolean): Art[] {
  for (let i = 0; i < 500; i++) {
    const f = Array.from({ length: n }, () => pick(rng, ARTEN));
    if (f.some((x, j) => j > 0 && x === f[j - 1])) continue;
    let y = 0, ok = true;
    for (const x of f) { y += HUB[x]; if (y < 0 || y > 10) ok = false; }
    if (ok && passt(f)) return f;
  }
  throw new Error("ts-geschichte: keine Folge gefunden");
}

/** (Sekunden, Meter) je Kästchen für Fahrrad und Roller: schnell 4 bis 8 m/s, langsam 1 bis 2 m/s */
const SKALEN = [[5, 10], [10, 20], [20, 50], [5, 20], [10, 50]] as const;

/** Rückmeldung je gewählter Art, mit dem Abschnitt, um den es geht */
function artGrund(i: number, gewaehlt: Art, richtig: Art): string {
  const wo = `Abschnitt ${buchstabe(i)}: `;
  if (gewaehlt === "steht") return `${wo}Steht jemand, ändert sich die Entfernung nicht. Ist der Graph dort waagerecht?`;
  if (gewaehlt === "zurueck") return `${wo}Beim Zurückfahren wird die Entfernung vom Start kleiner. Fällt der Graph dort?`;
  if (richtig === "schnell" || richtig === "langsam") return `${wo}Vergleiche die Steilheit mit den anderen Abschnitten, in denen der Graph steigt.`;
  return `${wo}Vorwärts heißt, die Entfernung vom Start wächst. Steigt der Graph dort?`;
}

function bildGeschichte(rng: Rng, f: Art[]) {
  const [tk, yk] = pick(rng, SKALEN);
  const pts = knoten(f.map((x) => [2, HUB[x]] as const));
  const a: Achsen = { tk, yk, X: f.length * 2 + 1, Y: Math.max(...pts.map((p) => p[1]!)) + 2, ySym: "d" };
  const grenzen = pts.map((p) => p[0]! * tk);
  return { tk, yk, pts, a, grenzen, bild: koord(a, { lines: [{ points: skaliert(pts, a), dots: true }], ...baender(a, grenzen) }) };
}

const KURZ: Record<Art, string> = { schnell: "schnell vom Start weg", langsam: "langsam vom Start weg", steht: "eine Pause", zurueck: "zurück Richtung Start" };
const geschichteText = (f: Art[]) => `Erst ${KURZ[f[0]!]}, dann ${KURZ[f[1]!]}, zuletzt ${KURZ[f[2]!]}.`;

function geschichteWaehlen(rng: Rng): Gen {
  const f = folge(rng, 3, (x) => (x.includes("steht") || x.includes("zurueck")) && x.includes("schnell") && x.includes("langsam"));
  const { bild, tk, yk } = bildGeschichte(rng, f);
  const name = pick(rng, PERSONEN);
  // jede falsche Geschichte nennt wie die richtige „schnell“ und „langsam“: andere Reihenfolge oder Pause gegen Rückweg
  const andere = f.map((x): Art => (x === "steht" ? "zurueck" : x === "zurueck" ? "steht" : x));
  const reihenfolgen = (g: Art[]) => [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map((o) => o.map((i) => g[i]!));
  const eindeutig = [...reihenfolgen(f), ...reihenfolgen(andere)].filter((x) => x.join() !== f.join() && x[0] !== "zurueck");
  const falsche = sample(rng, eindeutig, 3).map((g) => {
    const i = g.findIndex((x, j) => x !== f[j]);
    return { text: geschichteText(g), grund: artGrund(i, g[i]!, f[i]!) };
  });
  return aufgabe(`${name} ist mit dem Fahrrad unterwegs, das Diagramm zeigt die Entfernung vom Start.`, [
    schritt("Welche Geschichte passt zum Diagramm?", [bild, wahl(rng, geschichteText(f), falsche)],
      "Gehe die Abschnitte der Reihe nach durch. Wo steigt der Graph, wo ist er waagerecht, wo fällt er?",
      f.map((x, i) => `Abschnitt ${buchstabe(i)}: ${name} ${SATZ[x]}.`).join(" ")),
  ], `ts-geschichte 1 ${f.join()} ${tk} ${yk} ${name}`);
}

const WAHL_ART: Record<Art, string> = { schnell: "schnell vorwärts", langsam: "langsam vorwärts", steht: "steht", zurueck: "zurück Richtung Start" };

function abschnitteBeschreiben(rng: Rng): Gen {
  const f = folge(rng, 4, (x) => x.includes("schnell") && x.includes("langsam") && (x.includes("steht") || x.includes("zurueck")));
  const { bild, tk, yk } = bildGeschichte(rng, f);
  const name = pick(rng, PERSONEN);
  const rows = f.map((x, i) => [[buchstabe(i)], [selectGap(rng, WAHL_ART[x], ARTEN.filter((y) => y !== x).map((y) => ({ text: WAHL_ART[y], grund: artGrund(i, y, x) })))]]);
  return aufgabe(`${name} ist mit dem Roller unterwegs, das Diagramm zeigt die Entfernung vom Start.`, [
    schritt("Was passiert in jedem Abschnitt?", [bild, { t: "table", head: [["Abschnitt"], ["Was passiert?"]], rows, rowHeads: true }],
      "Vergleiche die Steilheit der Abschnitte miteinander. Was bedeutet es, wenn die Entfernung kleiner wird?",
      f.map((x, i) => `Abschnitt ${buchstabe(i)}: ${WAHL_ART[x]}.`).join(" ")),
  ], `ts-geschichte 2 ${f.join()} ${tk} ${yk} ${name}`);
}

function fehlerFinden(rng: Rng): Gen {
  // vier Abschnitte mit beiden Vorwärtsarten: „schnell“ und „langsam“ sind nur im Vergleich entscheidbar
  const f = folge(rng, 4, (x) => x.includes("zurueck") && x.includes("schnell") && x.includes("langsam"));
  const { bild, tk, yk, pts, grenzen } = bildGeschichte(rng, f);
  const name = pick(rng, PERSONEN);
  const gesamt = f.reduce((s, x) => s + Math.abs(HUB[x]), 0) * yk;
  const n4 = f.length; // Nummer des Satzes zum gesamten Weg
  const ende = pts[n4]![1]! * yk;
  const hoch = Math.max(...pts.map((p) => p[1]!)) * yk;
  const falscheArt: Record<Art, Art[]> = { schnell: ["langsam", "steht"], langsam: ["schnell", "steht"], steht: ["langsam", "zurueck"], zurueck: ["steht", "langsam"] };
  const n = pick(rng, [1, 2, 2]);
  const fehlerStellen = sample(rng, [0, 1, 2, 3, 4], n).sort();
  const gesagt = f.map((x, i) => (fehlerStellen.includes(i) ? pick(rng, falscheArt[x]) : x));
  const zeit = (i: number) => `Von ${eh(grenzen[i]!, "s")} bis ${eh(grenzen[i + 1]!, "s")}`;
  const wegFalsch = pick(rng, [...new Set([ende, hoch, gesamt + yk])].filter((w) => w !== gesamt));
  const wegSatz = (w: number) => `Insgesamt legt ${name} ${eh(w, "m")} zurück.`;
  const saetze = [...gesagt.map((x, i) => `${zeit(i)}: ${name} ${SATZ[x]}.`), wegSatz(fehlerStellen.includes(n4) ? wegFalsch : gesamt)];
  const content: Content = {
    t: "choice", multiple: true, options: saetze, answer: fehlerStellen,
    mistakes: saetze.flatMap((_, option) => (fehlerStellen.includes(option) ? [] : [{ option, message: option === n4 ? "Zähle jedes Stück, das gefahren wird, auch den Rückweg." : `Vergleiche den Satz mit Abschnitt ${buchstabe(option)}: Er passt zum Graphen.` }])),
  };
  const korrektur: Content[] = [bild, {
    t: "table", head: [["Satz"], ["Richtig ist"]], rowHeads: true,
    rows: fehlerStellen.map((i) => (i === n4
      ? [[`Insgesamt legt ${name} zurück:`], [selectGap(rng, `${gesamt} m`, [...new Set([ende, hoch, gesamt + yk, gesamt + 2 * yk])].filter((w) => w !== gesamt).slice(0, 3).map((w) => ({ text: `${w} m`, grund: "Addiere die Wege aller Abschnitte, auch den Rückweg." })))]]
      : [[`Abschnitt ${buchstabe(i)}`], [selectGap(rng, WAHL_ART[f[i]!], ARTEN.filter((y) => y !== f[i]).map((y) => ({ text: WAHL_ART[y], grund: artGrund(i, y, f[i]!) })))]])),
  }];
  return aufgabe(`${name} erzählt von der Radtour, das Diagramm zeigt die Entfernung vom Start.`, [
    schritt("Welche Sätze passen nicht zum Diagramm? Tippe alle an.", [bild, content],
      "Prüfe jeden Satz einzeln am Graphen. Der Weg zählt auch den Rückweg mit.",
      `Nicht passend: ${fehlerStellen.map((i) => (i === n4 ? "der Satz zum gesamten Weg" : `der Satz zu Abschnitt ${buchstabe(i)}`)).join(" und ")}.`),
    schritt("Berichtige, was nicht passt.", korrektur,
      "Lies im Diagramm neu ab, was in diesem Abschnitt wirklich passiert.",
      fehlerStellen.map((i) => (i === n4 ? `Für den gesamten Weg rechnest du ${f.map((x) => `${Math.abs(HUB[x]) * yk}`).join(" plus ")}, das ergibt ${eh(gesamt, "m")}.` : `Abschnitt ${buchstabe(i)}: ${WAHL_ART[f[i]!]}.`)).join(" ")),
  ], `ts-geschichte 3 ${f.join()} ${gesagt.join()} ${fehlerStellen.join()} ${tk} ${yk} ${name}`);
}

const geschichte = (level: Level, rng: Rng): Gen => (level === 1 ? geschichteWaehlen(rng) : level === 2 ? abschnitteBeschreiben(rng) : fehlerFinden(rng));

// ---------------------------------------------------------------------------
// ts-diagramm-zeichnen

/** Achsenschritte, die sich gut ablesen lassen: 1, 2 oder 5 mal Zehnerpotenz */
const REIHE = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500];
const stufe = (x: number) => REIHE.findIndex((r) => Math.abs(r - x) < 1e-9);

/** Streckenzug zum Zeichnen: feste Stellen, nur die Höhe wird gesetzt */
const zugGap = (pts: Pt[], a: Achsen, falsch: string[]): CurveGap => ({
  gap: "curve", kind: "poly", answer: { pts }, xs: pts.map((p) => p[0]), points: pts, linear: "verbunden",
  abschnitte: falsch.map((f, i) => ({ name: `Abschnitt ${buchstabe(i)}`, falsch: f })), tolerance: 1e-6, snap: 1, snapY: a.yk,
});

function zeichnenTabelle(rng: Rng): Gen {
  const s = pick(rng, [
    { satz: "Ein Spielzeugzug fährt gleichmäßig auf einer geraden Schiene.", v: [0.5, 1], tk: [2, 5] },
    { satz: "Eine Joggerin läuft gleichmäßig auf einer geraden Bahn.", v: [2, 3, 4], tk: [5, 10] },
    { satz: "Ein Schwimmer schwimmt gleichmäßig durch das Becken.", v: [1, 2], tk: [5, 10] },
    { satz: "Ein Radfahrer fährt gleichmäßig auf einem geraden Weg.", v: [4, 5, 6], tk: [2, 5, 10] },
    { satz: "Ein Auto fährt gleichmäßig auf einer geraden Straße.", v: [10, 15, 20], tk: [2, 5, 10] },
  ]);
  const { v, tk, k } = pick(rng, s.v.flatMap((v) => s.tk.flatMap((tk) => [1, 2].map((k) => ({ v, tk, k })))).filter((x) => stufe((x.v * x.tk) / x.k) >= 0));
  const yk = rund((v * tk) / k);
  // ungleiche Zeitabstände: ohne die Tabelle entsteht kein gleichmäßiges Treppenmuster
  const zeiten = pick(rng, [[0, 1, 3, 4], [0, 2, 3, 4], [0, 1, 2, 4], ...(k === 1 ? [[0, 2, 3, 5], [0, 1, 4, 5]] : [])]);
  const ende = zeiten[3]!;
  const a: Achsen = { tk, yk, X: ende + 1, Y: ende * k + 1 };
  const pts: Pt[] = zeiten.map((i) => [i * tk, i * v * tk]);
  const tabelle: Content = { t: "table", head: [[`$t$ in ${einheit("s")}`], [`$s$ in ${einheit("m")}`]], rows: pts.map(([t, w]) => [[String(t)], [String(w)]]) };
  const grund = "Lies in der Tabelle den Weg am Ende dieses Abschnitts ab. Wo liegt dieser Wert an der senkrechten Achse?";
  return aufgabe(s.satz, [
    schritt("Zeichne das t-s-Diagramm: Setze zu jeder Zeit aus der Tabelle einen Punkt.", [tabelle, koord(a, { draw: [zugGap(pts, a, [grund, grund, grund])] })],
      "Jede Zeile der Tabelle ist ein Punkt. Wie viel ist ein Kästchen an der senkrechten Achse wert?",
      `${pts.map(([t, w]) => `Bei ${eh(t, "s")} beträgt der Weg ${eh(w, "m")}.`).join(" ")} Die Punkte liegen auf einer Geraden durch den Ursprung.`),
    schritt("Wie groß ist die Geschwindigkeit?", [tabelle, groesseFeld(v, "m/s", "$v =$", { rel: 0.01, units: ["m/s", "km/h", "m", "s"], fehler: [{ wert: rund(1 / v, 4), frage: "Teile den Weg durch die Zeit, nicht umgekehrt." }, { wert: pts[1]![1], frage: "Das ist ein Weg aus der Tabelle. In welcher Zeit wurde er zurückgelegt?" }] })],
      "Wähle eine Zeile der Tabelle. Wie viele Meter kommen auf eine Sekunde?",
      `$v = \\frac{${dz(pts[3]![1])}\\,\\mathsf{m}}{${pts[3]![0]}\\,\\mathsf{s}} = ${dz(v)}\\,\\mathsf{m/s}$`),
  ], `ts-zeichnen 1 ${v} ${tk} ${k} ${zeiten.join()} ${s.satz.slice(0, 12)}`);
}

/** Eigener Schritt vor dem Zeichnen: Zeit seit dem Start am Ende jedes Teils (sonst verraten die Hilfslinien die Knickzeiten) */
function zeitenSchritt(dauern: number[]): ReturnType<typeof schritt> {
  const summen = dauern.map((_, i) => dauern.slice(0, i + 1).reduce((a, b) => a + b, 0));
  const rows = summen.map((t, i) => [[`Teil ${i + 1}`], [zahl(t, i ? [{ wert: dauern[i]!, frage: "Das ist nur die Dauer dieses Teils. Wie viel Zeit ist seit dem Start vergangen?" }] : [])]]);
  return schritt("Wie viel Zeit ist seit dem Start am Ende jedes Teils vergangen?",
    [{ t: "table", head: [["Ende von"], [`$t$ in ${einheit("s")}`]], rows, rowHeads: true }],
    "Die Zeit läuft die ganze Zeit weiter, auch beim Warten.",
    summen.map((t, i) => (i ? `Am Ende von Teil ${i + 1} sind vergangen:\n$${summen[i - 1]}\\,\\mathsf{s} + ${dauern[i]}\\,\\mathsf{s} = ${t}\\,\\mathsf{s}$.` : `Am Ende von Teil 1 sind ${eh(t, "s")} vergangen.`)).join("\n"));
}

/** Geschwindigkeit eines Teils in m/s liegt im Bereich, der zur Szene passt (Pausen zählen nicht) */
const passend = (weg: number, zeit: number, [von, bis]: readonly [number, number]) => weg === 0 || (weg / zeit >= von && weg / zeit <= bis);

function zeichnenPause(rng: Rng): Gen {
  const s = pick(rng, [
    { wer: "Ein Roller", tk: [5, 10], yk: [10, 20], v: [1.5, 7] },
    { wer: "Ein Bus", tk: [10, 20], yk: [50, 100], v: [3, 14] },
    { wer: "Ein Lieferroboter", tk: [10, 20], yk: [5, 10], v: [0.25, 2] },
    { wer: "Ein Fahrrad", tk: [10, 20], yk: [20, 50], v: [1.2, 8] },
    { wer: "Ein Spielzeugauto", tk: [2, 5], yk: [1, 2], v: [0.1, 1.5] },
  ] as const);
  for (let i = 0; i < 400; i++) {
    const tk = pick(rng, s.tk), yk = pick(rng, s.yk);
    const d = [between(rng, 2, 3), between(rng, 1, 3), between(rng, 2, 3)];
    const h = [between(rng, 1, 5), 0, between(rng, 1, 5)];
    if (h[0]! / d[0]! === h[2]! / d[2]!) continue;
    const cells = knoten(d.map((dt, j) => [dt, h[j]!] as const));
    const [X, Y] = cells[3]!;
    if (Y > 8 || ![0, 2].every((j) => passend(h[j]! * yk, d[j]! * tk, s.v))) continue;
    const a: Achsen = { tk, yk, X: X + 1, Y: Y + 1 };
    const pts = skaliert(cells, a);
    const falsch = [
      "Wie weit kommt das Fahrzeug bis zum Ende des ersten Teils, und wie lange dauert er?",
      "Was passiert mit dem Weg, wenn das Fahrzeug steht?",
      "Kommt der neue Weg zum alten dazu? Rechne die beiden Wege zusammen.",
    ];
    const text = `${s.wer} fährt ${eh(d[0]! * tk, "s")} lang und kommt ${eh(h[0]! * yk, "m")} weit, steht dann ${eh(d[1]! * tk, "s")} und fährt danach in ${eh(d[2]! * tk, "s")} noch ${eh(h[2]! * yk, "m")} weiter.`;
    return aufgabe(text, [
      zeitenSchritt(d.map((x) => x * tk)),
      schritt("Zeichne das t-s-Diagramm: Setze die vier Punkte am Anfang und an den Knicken.", [koord(a, { draw: [zugGap(pts, a, falsch)] })],
        "Welche Zeit ist am Ende jedes Teils vergangen, und welcher Weg ist dann insgesamt zurückgelegt?",
        pts.map(([t, w]) => `Bei ${eh(t, "s")} beträgt der Weg ${eh(w, "m")}.`).join(" "),
        { hintRetry: `Nach ${eh(d[0]! * tk, "s")} sind ${eh(h[0]! * yk, "m")} geschafft. Was passiert mit diesem Weg in der Pause?` }),
    ], `ts-zeichnen 2 ${s.wer} ${tk} ${yk} ${d.join()} ${h.join()}`);
  }
  throw new Error("ts-diagramm-zeichnen: keine Bewegung gefunden");
}

function zeichnenRueckweg(rng: Rng): Gen {
  const s = pick(rng, [
    { wer: "Eine Läuferin", zurueck: "läuft", tk: [10, 20], yk: [20, 50], v: [2, 6] }, { wer: "Ein Radfahrer", zurueck: "fährt", tk: [10, 20], yk: [20, 50], v: [3, 8] },
    { wer: "Ein Hund", zurueck: "läuft", tk: [10], yk: [10, 20], v: [1, 5] }, { wer: "Ein Lieferroboter", zurueck: "fährt", tk: [10, 20], yk: [5, 10], v: [0.5, 2] },
    { wer: "Eine Skaterin", zurueck: "fährt", tk: [10], yk: [10, 20], v: [2, 6] },
  ] as const);
  let yk = 0, tk = 0, hin = 0, rueck = 0, d: number[] = [];
  for (let i = 0; ; i++) {
    if (i === 200) throw new Error("ts-diagramm-zeichnen: kein Rückweg gefunden");
    yk = pick(rng, s.yk); tk = pick(rng, s.tk);
    hin = between(rng, 4, 6);
    rueck = pick(rng, [hin, hin, hin - 2, hin - 3].filter((x) => x > 0));
    d = [between(rng, 2, 4), between(rng, 1, 2), between(rng, 2, 3)];
    if (passend(hin * yk, d[0]! * tk, s.v) && passend(rueck * yk, d[2]! * tk, s.v)) break;
  }
  const cells = knoten([[d[0]!, hin], [d[1]!, 0], [d[2]!, -rueck]]);
  const a: Achsen = { tk, yk, X: cells[3]![0]! + 1, Y: 6, ySym: "d" };
  const pts = skaliert(cells, a);
  const D = hin * yk;
  const wert = (w: number) => `1 Kästchen entspricht ${eh(w, "m")}`;
  const ende = rueck === hin ? "bis zum Start zurück" : `${eh(rueck * yk, "m")} zurück`;
  const text = `${s.wer} entfernt sich in ${eh(d[0]! * tk, "s")} um ${eh(D, "m")} vom Start, wartet ${eh(d[1]! * tk, "s")} und ${s.zurueck} dann in ${eh(d[2]! * tk, "s")} ${ende}.`;
  return aufgabe(text, [
    schritt("Die senkrechte Achse für die Entfernung $d$ hat 6 Kästchen. Welche Einteilung passt, damit der Graph ganz darauf passt und möglichst groß ist?", [
      wahl(rng, wert(yk), pick(rng, [[-2, -1], [1, 2], [-1, 2], [-1, 1]]).map((o) => {
        const w = REIHE[stufe(yk) + o]!;
        return {
          text: wert(w),
          grund: o < 0 ? `Wie weit reicht die Achse mit 6 Kästchen zu je ${eh(w, "m")}? Passt die größte Entfernung noch darauf?`
            : `Wie viele Kästchen hoch wäre der Graph mit ${eh(w, "m")} je Kästchen? Geht es auch größer?`,
        };
      })),
    ], "Rechne aus, wie weit die Achse bei jeder Einteilung reicht: 6 mal der Wert eines Kästchens.",
      `Die größte Entfernung ist ${eh(D, "m")}. Mit ${eh(yk, "m")} je Kästchen reicht die Achse bis ${eh(6 * yk, "m")}.`),
    zeitenSchritt(d.map((x) => x * tk)),
    schritt("Zeichne das t-d-Diagramm: Setze die vier Punkte am Anfang und an den Knicken.", [koord(a, { draw: [zugGap(pts, a, [
      "Wie groß ist die Entfernung vom Start am Ende des ersten Teils?",
      "Was passiert mit der Entfernung beim Warten?",
      "Wird die Entfernung beim Rückweg größer oder kleiner, und um wie viel?",
    ])] })],
      "Die senkrechte Achse zeigt die Entfernung vom Start, nicht den gesamten Weg. Was passiert mit ihr auf dem Rückweg?",
      pts.map(([t, w]) => `Bei ${eh(t, "s")} beträgt die Entfernung ${eh(w, "m")}.`).join(" ")),
  ], `ts-zeichnen 3 ${s.wer} ${tk} ${yk} ${hin} ${rueck} ${d.join()}`);
}

const zeichnen = (level: Level, rng: Rng): Gen => (level === 1 ? zeichnenTabelle(rng) : level === 2 ? zeichnenPause(rng) : zeichnenRueckweg(rng));

// ---------------------------------------------------------------------------
// ts-diagramm-umwandeln

/** Fahrzeug mit Geschwindigkeit je Kästchen (höchstens viermal so groß) */
const GERAET = [
  { wer: "Ein Auto", vk: 5 }, { wer: "Eine Straßenbahn", vk: 5 }, { wer: "Ein Fahrrad", vk: 2 }, { wer: "Ein Roller", vk: 2 },
  { wer: "Ein Spielzeugauto", vk: 1 }, { wer: "Ein Lieferroboter", vk: 0.5 }, { wer: "Eine Modellbahn", vk: 0.5 },
] as const;

/** t-s → t-v: erst die Geschwindigkeit je Abschnitt, dann das t-v-Diagramm zeichnen. vz je Abschnitt: +1 hin, 0 Pause, -1 zurück */
function umwandeln(level: Level, rng: Rng): Gen {
  const { wer, vk } = pick(rng, GERAET);
  const tk = pick(rng, [2, 5, 10].filter((t) => stufe(vk * t) >= 0));
  for (let i = 0; i < 300; i++) {
    let abschn: { dt: number; k: number; vz: number }[];
    if (level === 1) abschn = [{ dt: between(rng, 2, 5), k: between(rng, 1, 4), vz: 1 }];
    else if (level === 2) abschn = [{ dt: between(rng, 1, 3), k: between(rng, 1, 4), vz: 1 }, { dt: between(rng, 1, 2), k: 0, vz: 0 }, { dt: between(rng, 1, 3), k: between(rng, 1, 4), vz: 1 }];
    else abschn = [{ dt: between(rng, 1, 3), k: between(rng, 1, 4), vz: 1 }, { dt: between(rng, 1, 2), k: 0, vz: 0 }, { dt: between(rng, 1, 3), k: between(rng, 1, 4), vz: -1 }];
    if (level > 1 && abschn[0]!.k === abschn[2]!.k) continue;
    const cells = knoten(abschn.map((x) => [x.dt, x.vz * x.k * x.dt] as const));
    const Ymax = Math.max(...cells.map((p) => p[1]!));
    if (cells.some((p) => p[1]! < 0) || Ymax > 9 || cells[cells.length - 1]![0]! > 8) continue;
    // ein Kästchen Ort = vk · tk, damit die Geschwindigkeit in Kästchen je Kästchen gleich k · vk ist
    const rueck = level === 3;
    const s: Achsen = { tk, yk: vk * tk, X: cells[cells.length - 1]![0]! + 1, Y: Ymax + (level > 1 ? 2 : 1), ...(rueck ? { ySym: "d" } : {}) };
    const grenzen = cells.map((p) => p[0]! * tk);
    const quelle = koord(s, { lines: [{ points: skaliert(cells, s), dots: true }], ...(level > 1 ? baender(s, grenzen) : {}) });
    const v = abschn.map((x) => x.k * vk);
    const vMax = Math.max(...v) / vk;
    const va: Achsen = { tk, yk: vk, X: s.X, Y: Math.max(vMax + 2, 4), y: "m/s", ySym: "v" };
    const pts: Pt[] = v.flatMap((w, j) => [[grenzen[j]!, w], [grenzen[j + 1]!, w]] as Pt[]);
    const gap: CurveGap = {
      gap: "curve", kind: "poly", answer: { pts }, xs: pts.map((p) => p[0]), points: pts, linear: "abschnitte",
      abschnitte: v.map((_, j) => ({ name: v.length > 1 ? `Abschnitt ${buchstabe(j)}` : "Der Graph", falsch: "Ändert sich die Geschwindigkeit innerhalb dieses Abschnitts? Schau, ob der obere Graph dort gleichmäßig verläuft." })),
      tolerance: 1e-6, snap: 1, snapY: vk,
    };
    const felder = v.map((w, j) => zahl(w, [
      ...(abschn[j]!.vz < 0 ? [{ wert: -w, frage: "Gesucht ist der Betrag, also nur wie schnell, ohne Vorzeichen." }] : []),
      { wert: rund((cells[j + 1]![1]! * s.yk) / grenzen[j + 1]!, 2), frage: "Du hast die Werte am Ende des Abschnitts geteilt. Nimm nur die Änderung innerhalb des Abschnitts." },
    ]));
    const erkl = v.map((w, j) => {
      const dy = Math.abs(cells[j + 1]![1]! - cells[j]![1]!) * s.yk, dt = grenzen[j + 1]! - grenzen[j]!;
      return `${v.length > 1 ? `In Abschnitt ${buchstabe(j)} ist ` : ""}$v = \\frac{${dz(dy)}\\,\\mathsf{m}}{${dt}\\,\\mathsf{s}} = ${dz(w)}\\,\\mathsf{m/s}$${v.length > 1 ? "." : ""}`;
    }).join("\n");
    const intro = level === 1 ? `${wer} fährt gleichmäßig geradeaus.` : level === 2 ? `${wer} fährt geradeaus und hält zwischendurch an.` : `${wer} fährt geradeaus vom Start weg, hält an und fährt zurück. Das Diagramm zeigt die Entfernung vom Start.`;
    return aufgabe(intro, [
      v.length === 1
        ? schritt("Wie groß ist die Geschwindigkeit?", [quelle, groesseFeld(v[0]!, "m/s", "$v =$", { rel: 0.01, units: ["m/s", "km/h", "m", "s"], fehler: [{ wert: rund(1 / v[0]!, 4), frage: "Teile den Weg durch die Zeit, nicht umgekehrt." }] })],
          "Lies einen Punkt am Ende der Geraden ab. Wie viele Meter kommen auf eine Sekunde?", erkl)
        : schritt(`Wie groß ist ${rueck ? "der Betrag der Geschwindigkeit" : "die Geschwindigkeit"} in jedem Abschnitt?`, [quelle, { t: "table", head: [["Abschnitt"], [`$v$ in ${einheit("m/s")}`]], rows: felder.map((g, j) => [[buchstabe(j)], [g]]), rowHeads: true }],
          rueck ? "Wie weit ändert sich die Entfernung in jedem Abschnitt, egal in welche Richtung? Wie lange dauert er?" : "Wie viel Weg kommt in jedem Abschnitt dazu, und wie lange dauert er?", erkl),
      schritt(`Zeichne das t-v-Diagramm${rueck ? " für den Betrag der Geschwindigkeit" : ""}: Setze in jedem Abschnitt Anfang und Ende.`, [quelle, koord(va, { draw: [gap], ...(level > 1 ? baender(va, grenzen) : {}) })],
        "Wie verläuft der Graph der Geschwindigkeit, solange sich die Geschwindigkeit nicht ändert?",
        `In jedem Abschnitt bleibt die Geschwindigkeit gleich, der Graph ist waagerecht: ${v.map((w, j) => `${v.length > 1 ? `${buchstabe(j)} bei ` : "bei "}${eh(w, "m/s")}`).join(", ")}.`),
    ], `ts-umwandeln ${level} ${wer} ${vk} ${tk} ${abschn.map((x) => `${x.dt}:${x.k}`).join()}`);
  }
  throw new Error("ts-diagramm-umwandeln: keine Abschnitte gefunden");
}

// ---------------------------------------------------------------------------
// ts-geschwindigkeitskontrolle

/** v = Geschwindigkeiten in m/s an den Messpunkten, limits = passende Tempolimits in km/h */
const FAHRZEUG = [
  { nom: "Ein Auto", der: "das Auto", v: [10, 12, 14, 15, 18, 20, 25, 30], limits: [30, 50, 70, 100] },
  { nom: "Ein Motorrad", der: "das Motorrad", v: [10, 12, 14, 15, 18, 20, 25], limits: [30, 50, 70, 100] },
  { nom: "Ein Lieferwagen", der: "der Lieferwagen", v: [8, 10, 12, 14, 15, 18, 20], limits: [30, 50, 70] },
  { nom: "Ein Bus", der: "der Bus", v: [8, 10, 12, 14, 15, 18], limits: [30, 50, 70] },
  { nom: "Ein Roller", der: "der Roller", v: [5, 6, 8, 10, 12], limits: [30] },
] as const;

function zweiPunkte(rng: Rng): Gen {
  const fz = pick(rng, FAHRZEUG);
  const v = pick(rng, fz.v);
  const dt = pick(rng, [4, 5, 6, 8, 10, 12]);
  const ds = v * dt;
  const sa = pick(rng, [100, 200, 250, 400, 500]), ta = pick(rng, [3, 5, 7, 12, 20]);
  const tab: Content = { t: "table", head: [["Messpunkt"], [`Ort in ${einheit("m")}`], [`Zeit in ${einheit("s")}`]], rows: [[["1"], [String(sa)], [String(ta)]], [["2"], [String(sa + ds)], [String(ta + dt)]]], rowHeads: true };
  return aufgabe(`${fz.nom} fährt an zwei Messpunkten vorbei.`, [
    schritt("Welcher Weg und welche Zeit liegen zwischen den beiden Messpunkten?", [tab,
      txt(`Weg in ${einheit("m")}: `, zahl(ds, [{ wert: sa + ds, frage: "Das ist der Ort am zweiten Messpunkt. Wie weit ist es vom ersten dorthin?" }])),
      txt(`Zeit in ${einheit("s")}: `, zahl(dt, [{ wert: ta + dt, frage: "Das ist die Uhrzeit am zweiten Messpunkt. Wie viel Zeit ist seit dem ersten vergangen?" }]))],
      "Ziehe jeweils den ersten Wert vom zweiten ab.", `Für den Weg rechnest du ${eh(sa + ds, "m")} minus ${eh(sa, "m")}, das ergibt ${eh(ds, "m")}.\nFür die Zeit rechnest du ${eh(ta + dt, "s")} minus ${eh(ta, "s")}, das ergibt ${eh(dt, "s")}.`),
    schritt("Wie groß ist die Durchschnittsgeschwindigkeit zwischen den Messpunkten?", [tab,
      groesseFeld(v, "m/s", "$v =$", { rel: 0.01, units: ["m/s", "km/h", "m", "s"], fehler: [{ wert: rund((sa + ds) / (ta + dt), 3), frage: "Du hast Ort durch Uhrzeit geteilt. Nimm den Weg und die Zeit zwischen den Messpunkten." }] })],
      "Teile den Weg zwischen den Messpunkten durch die Zeit dafür.", `$v = \\frac{${ds}\\,\\mathsf{m}}{${dt}\\,\\mathsf{s}} = ${v}\\,\\mathsf{m/s}$`),
  ], `ts-kontrolle 1 ${fz.nom} ${v} ${dt} ${sa} ${ta}`);
}

function tempolimit(rng: Rng): Gen {
  const fz = pick(rng, FAHRZEUG);
  // Geschwindigkeiten in m/s, die in km/h glatt sind, knapp ober- oder unterhalb des Limits
  const limit = pick(rng, fz.limits);
  const fall = { limit, v: ({ 30: [7.5, 10], 50: [12.5, 15, 17.5], 70: [17.5, 20, 22.5], 100: [25, 27.5, 30] } as Record<number, number[]>)[limit]! };
  const v = pick(rng, fall.v);
  const t = pick(rng, [2, 4, 6, 8]);
  const s = v * t;
  const kmh = rund(v * 3.6);
  const zuSchnell = kmh > fall.limit;
  const ja = "Ja, das Fahrzeug fährt zu schnell.";
  const nein = `Nein, das Tempolimit wird eingehalten.`;
  return aufgabe(`${fz.nom} braucht zwischen zwei Lichtschranken im Abstand von ${eh(s, "m")} die Zeit ${eh(t, "s")}. Erlaubt sind ${eh(fall.limit, "km/h")}.`, [
    schritt(`Wie groß ist die Geschwindigkeit in ${einheit("m/s")}?`, [txt(`$v$ in ${einheit("m/s")}: `, zahl(v, [{ wert: rund(t / s, 4), frage: "Teile den Weg durch die Zeit, nicht umgekehrt." }]))],
      "Welcher Weg liegt zwischen den Lichtschranken, und wie lange dauert er?", `$v = \\frac{${s}\\,\\mathsf{m}}{${t}\\,\\mathsf{s}} = ${deutsch(v).replace(",", "{,}")}\\,\\mathsf{m/s}$`),
    schritt(`Rechne die Geschwindigkeit in ${einheit("km/h")} um.`, [txt(`$v$ in ${einheit("km/h")}: `, zahl(kmh, [
      { wert: rund(v / 3.6, 2), frage: "Du hast durch den Faktor geteilt. Ist die Zahl in Kilometer je Stunde größer oder kleiner?" },
      { wert: v, frage: "Das ist noch der Wert in Meter je Sekunde. Mit welchem Faktor rechnest du um?" },
    ]))], `Von ${einheit("m/s")} zu ${einheit("km/h")} rechnest du mal $3{,}6$.`, `$${deutsch(v).replace(",", "{,}")} \\cdot 3{,}6 = ${deutsch(kmh).replace(",", "{,}")}$, also ${eh(kmh, "km/h")}.`),
    schritt("Ist das Tempolimit überschritten?", [wahl(rng, zuSchnell ? ja : nein, [{ text: zuSchnell ? nein : ja, grund: "Vergleiche deinen Wert in Kilometer je Stunde mit dem erlaubten Wert. Welcher ist größer?" }])],
      "Vergleiche beide Werte in derselben Einheit.", `${eh(kmh, "km/h")} ist ${zuSchnell ? "größer" : "kleiner"} als ${eh(fall.limit, "km/h")}. ${zuSchnell ? ja : nein}`),
  ], `ts-kontrolle 2 ${fz.nom} ${fall.limit} ${v} ${t}`);
}

function mindestzeit(rng: Rng): Gen {
  const fz = pick(rng, FAHRZEUG);
  // Tempolimits, die in m/s glatt sind
  const limit = pick(rng, fz.nom === "Ein Roller" ? [36] : fz.nom === "Ein Auto" || fz.nom === "Ein Motorrad" ? [36, 54, 72, 90] : [36, 54, 72]);
  const v = limit / 3.6;
  const t = pick(rng, [4, 6, 8, 10, 12, 16, 20]);
  const s = rund(v * t);
  const tm = rund(t + pick(rng, [-1.5, -1, -0.5, 0.5, 1, 1.5]), 1);
  const a = rechne({
    kontext: `ts-kontrolle 3 ${fz.nom} ${limit} ${t} ${tm}`,
    aufgabe: `Auf einer Teststrecke liegen zwei Messpunkte ${deutsch(s)} m auseinander, erlaubt sind ${eh(limit, "km/h")}. Wie lange muss ${fz.nom.replace(/^Ein /, "ein ")} für diese Strecke mindestens brauchen?`,
    gegeben: [G("s", "Abstand", s, "m"), G("v", "Höchstgeschwindigkeit", limit, "km/h")],
    gesucht: ["t", "Mindestzeit", "s", { units: ["s", "min"] }],
    formel: F("t = s/v", "s/v", ["t", "s", "v"], [{ gleichung: "t = s·v", grund: "Probe mit Einheiten: Meter mal Meter je Sekunde ergibt keine Zeit." }, { gleichung: "t = v/s", grund: "Stell dir eine längere Strecke vor. Wird dieser Bruch dann größer oder kleiner? Passt das zu einer Fahrzeit?" }], "s/v", "Muss die Zeit größer werden, wenn die Strecke länger ist?"),
    antwort: "Die Fahrt darf nicht kürzer als {wert} dauern.",
    zusammen: true, antwortsatz: false,
  }, 3, rng);
  // Lösungswege und Feldname in eigener Fassung: Umrechnung mit „: 3,6“, Einsetzen mit Einheiten
  const [um, formel, rechnen] = a.steps;
  const feld = um!.content.find((c) => c.t === "groesse");
  if (feld?.t === "groesse") feld.draw.label = "$v =$";
  um!.explanation = `Von ${einheit("km/h")} zu ${einheit("m/s")} teilst du durch $3{,}6$.\nTeile also $${limit}$ durch $3{,}6$, das ergibt $${dz(v)}$.\nDamit ist $v = ${dz(v)}\\,\\mathsf{m/s}$.`;
  formel!.explanation = `Eine längere Strecke braucht mehr Zeit, eine größere Geschwindigkeit weniger Zeit.\nDeshalb gilt $t = \\frac{s}{v}$.`;
  rechnen!.explanation = `$t = \\frac{s}{v} = \\frac{${dz(s)}\\,\\mathsf{m}}{${dz(v)}\\,\\mathsf{m/s}} = ${t}\\,\\mathsf{s}$`;
  const zuSchnell = tm < t;
  const ja = "Ja, das Fahrzeug war zu schnell.";
  const nein = "Nein, das Fahrzeug war nicht zu schnell.";
  a.steps.push(schritt(`Gemessen werden ${eh(tm, "s")}. War ${fz.der} zu schnell?`,
    [wahl(rng, zuSchnell ? ja : nein, [{ text: zuSchnell ? nein : ja, grund: "Vergleiche die gemessene Zeit mit der kürzesten erlaubten. Bedeutet weniger Zeit schneller oder langsamer?" }])],
    "Wer schneller fährt, braucht für dieselbe Strecke weniger Zeit.",
    `${eh(tm, "s")} ist ${zuSchnell ? "kürzer" : "länger"} als ${eh(t, "s")}. ${zuSchnell ? ja : nein}`));
  return a;
}

const kontrolle = (level: Level, rng: Rng): Gen => (level === 1 ? zweiPunkte(rng) : level === 2 ? tempolimit(rng) : mindestzeit(rng));

export const phy8NeuTsBlocks: BlockDef[] = [
  block("ts-steigung-geschwindigkeit", steigung, WTR),
  block("ts-geschichte", geschichte),
  block("ts-diagramm-zeichnen", zeichnen, WTR),
  block("ts-diagramm-umwandeln", umwandeln, WTR),
  block("ts-geschwindigkeitskontrolle", kontrolle, WTR),
];
