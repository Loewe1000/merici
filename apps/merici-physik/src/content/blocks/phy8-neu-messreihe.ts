// Physik Jahrgang 8, neue Übungen: Auswerten einer Messreihe (Katalog in ../catalog-physik8.ts).
// Messtabelle anlegen, Achsen selbst einteilen und Messpunkte eintragen. Alle Zahlen werden so gewürfelt, dass jeder Punkt
// genau auf dem Raster liegt und die zweckmäßige Schrittweite eindeutig ist (kleinste 1-2-5-Stufe, bei der alles hineinpasst).
import type { BlockDef, Content, Inline, Level, NumberGap, Rng, Step } from "../types";
import { selectGap, uMath, wahl, zahlGap, zahlText, zg, type ZahlFehler } from "../physik/formatkit";
import { symbolLatex } from "../physik/formelLatex";
import { achsenName, sauber } from "../physik/diagramm";
import { aufgabe, between, block, pick, sample, schritt, shuffled, type Gen } from "./phy8-kit";

type Pt = [number, number];

interface Groesse { sym: string; name: string; einheit: string }
const T_S: Groesse = { sym: "t", name: "Zeit", einheit: "s" };
const T_MIN: Groesse = { sym: "t", name: "Zeit", einheit: "min" };
const WEG_M: Groesse = { sym: "s", name: "Weg", einheit: "m" };
const KRAFT: Groesse = { sym: "F", name: "Kraft", einheit: "N" };
const DEHNUNG: Groesse = { sym: "s", name: "Dehnung", einheit: "cm" };
const HOEHE: Groesse = { sym: "h", name: "Wasserstand", einheit: "mm" };
const VOLUMEN: Groesse = { sym: "V", name: "Volumen", einheit: "cm³" };
const MASSE: Groesse = { sym: "m", name: "Masse", einheit: "g" };
const SPANNUNG: Groesse = { sym: "U", name: "Spannung", einheit: "V" };
const STROM: Groesse = { sym: "I", name: "Stromstärke", einheit: "mA" };
const TEMP: Groesse = { sym: "ϑ", name: "Temperatur", einheit: "°C" };
const LAENGE: Groesse = { sym: "l", name: "Länge der Feder", einheit: "cm" };

// ---------------------------------------------------------------------------
// Darstellung

/** Zeichen gesetzt ($t$, $ϑ$) */
const sym = (g: Groesse) => `$${g.sym === "ϑ" ? "\\vartheta" : symbolLatex(g.sym)}$`;
/** Einheit im Text; °C steht als Zeichen da (ohne Formelsatz, sonst rückt ein Abstand zwischen ° und C) */
const einheitText = (g: Groesse) => (g.einheit === "°C" ? "°C" : uMath(g.einheit));
const kopf = (g: Groesse): string => `${sym(g)} in ${einheitText(g)}`;
/** achsenName kennt ϑ nicht; bei °C gibt es keinen Bruch */
const achse = (g: Groesse) => (g.sym === "ϑ" ? `$ϑ$ in ${g.einheit}` : achsenName(g.sym, g.einheit));
const wert = (v: number, g: Groesse) => (g.einheit === "°C" ? `${zahlText(v)} °C` : zg(v, g.einheit));
/** Messpunkte P₁, P₂, … */
const punkt = (i: number) => `P${"₀₁₂₃₄₅₆₇₈₉"[i + 1]}`;
const liste = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} und ${a[a.length - 1]}` : a[0]!);

const absatz = (...zeilen: string[]): Content[] => zeilen.map((z) => ({ t: "text" as const, parts: [z] }));
const tabelle = (head: Inline[][], rows: Inline[][][], rowHeads = false): Content =>
  ({ t: "table", head, rows, ...(rowHeads ? { rowHeads: true } : {}) }) as Content;
/** liegende Wertetabelle (zwei Zeilen), damit die Seite kurz bleibt */
const querTabelle = (x: Groesse, y: Groesse, pts: Pt[]): Content =>
  tabelle([[kopf(x)], ...pts.map((p): Inline[] => [zahlText(p[0])])], [[[kopf(y)], ...pts.map((p): Inline[] => [zahlText(p[1])])]], true);
/** Wertetabelle der Messreihe mit Punktnamen */
const messTabelle = (x: Groesse, y: Groesse, pts: Pt[]): Content =>
  tabelle([["Punkt"], [kopf(x)], [kopf(y)]], pts.map(([a, b], i) => [[punkt(i)], [zahlText(a)], [zahlText(b)]]), true);

interface Fenster { x: Groesse; y: Groesse; sx: number; sy: number; nx: number; ny: number; y0?: number; xEvery?: number; yEvery?: number }
function diagramm(f: Fenster, extra: Record<string, unknown> = {}): Content {
  const y0 = f.y0 ?? 0;
  return {
    t: "coord", xMin: 0, xMax: sauber(f.nx * f.sx), xStep: f.sx, xLabelEvery: sauber(f.sx * (f.xEvery ?? 2)),
    yMin: y0, yMax: sauber(y0 + f.ny * f.sy), yStep: f.sy, yLabelEvery: sauber(f.sy * (f.yEvery ?? 5)),
    xLabel: achse(f.x), yLabel: achse(f.y), ...extra,
  } as Content;
}

// ---------------------------------------------------------------------------
// Zweckmäßige Schrittweite

const STUFEN = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200];
/** kleinste 1-2-5-Stufe, bei der „spanne“ in „zellen“ Kästchen passt */
const schrittweite = (spanne: number, zellen: number) => STUFEN.find((s) => s * zellen >= spanne - 1e-9)!;

/** häufig eingetippte Schritte außerhalb der 1-2-5-Reihe */
const NICHT_IN_REIHE = [0.25, 0.3, 0.4, 1.5, 2.5, 3, 4, 8, 15, 25, 30, 40];

function schrittFeld(spanne: number, zellen: number, achsenName: "Waagerecht" | "Senkrecht"): NumberGap {
  const beste = schrittweite(spanne, zellen);
  const i = STUFEN.indexOf(beste);
  const fehler: ZahlFehler[] = [];
  for (const s of STUFEN.slice(0, i)) fehler.push({ wert: s, frage: `${achsenName}: Rechne ${zellen} Kästchen mal deine Zahl. Passt der größte Wert dann noch auf die Achse?`, tag: "Schritt zu klein" });
  for (const s of STUFEN.slice(i + 1)) fehler.push({ wert: s, frage: `${achsenName} bleibt dann mindestens die Hälfte der Achse leer. Passt auch ein kleinerer Schritt?`, tag: "Schritt zu groß" });
  const krumm = sauber(spanne / zellen);
  if (!STUFEN.includes(krumm)) fehler.push({ wert: krumm, frage: `${achsenName}: Damit passt der Wert genau, aber kaum jemand kann die Striche ablesen. Welche Zahl aus der Reihe passt?`, tag: "krumme Schrittweite" });
  for (const s of NICHT_IN_REIHE) if (s !== krumm) fehler.push({ wert: s, frage: `${achsenName}: Steht deine Zahl in der Reihe aus der Aufgabe?`, tag: "nicht aus der Reihe" });
  return { ...zahlGap(beste, { fehler }), decimal: true };
}

/** Regel zur Schrittweite; steht als Textabsatz da, damit die Zahlenreihe nicht als Formel gesetzt wird */
const REGEL = "Nimm den kleinsten Schritt aus 0,1; 0,2; 0,5; 1; 2; 5; 10; 20; 50; 100, mit dem alles passt.";

// ---------------------------------------------------------------------------
// Szenen (proportionale Messreihen ohne Streuung)

interface Szene { id: string; satz: string; x: Groesse; y: Groesse; xs: number[]; faktoren: number[] }
const SZENEN: Szene[] = [
  { id: "wagen", satz: "Ein Spielzeugwagen fährt an einem Maßband entlang.", x: T_S, y: WEG_M, xs: [10, 20, 30, 40], faktoren: [0.2, 0.3, 0.4, 0.5] },
  { id: "feder", satz: "An eine Feder hängst du nacheinander Gewichtstücke.", x: KRAFT, y: DEHNUNG, xs: [1, 2, 3, 4], faktoren: [2, 3, 4, 5] },
  { id: "regen", satz: "Unter einem tropfenden Wasserhahn steht ein Messbecher.", x: T_MIN, y: HOEHE, xs: [2, 4, 6, 8], faktoren: [2.5, 5, 10] },
  { id: "oel", satz: "Du füllst Öl in kleinen Portionen in einen Messzylinder und wiegst das Öl.", x: VOLUMEN, y: MASSE, xs: [20, 30, 40, 50], faktoren: [0.8, 0.9] },
  { id: "draht", satz: "An einen Draht legst du verschiedene Spannungen und misst die Stromstärke.", x: SPANNUNG, y: STROM, xs: [2, 4, 6, 8], faktoren: [15, 20, 25, 30] },
  { id: "alu", satz: "Du wiegst Aluminiumklötze mit verschiedenem Volumen.", x: VOLUMEN, y: MASSE, xs: [10, 20, 30, 40], faktoren: [2.7] },
];
const reihe = (sz: Szene, k: number, xs = sz.xs): Pt[] => xs.map((v) => [v, sauber(k * v)] as Pt);

// ---------------------------------------------------------------------------
// mess-tabelle-anlegen

/** Zelle einer Messtabelle; Fehlerwert: die Zahl aus der anderen Spalte */
const zelle = (v: number, andere: number, frageText: string): NumberGap =>
  zahlGap(v, { decimal: true, fehler: andere === v ? [] : [{ wert: andere, frage: frageText, tag: "Spalten vertauscht" }] });

function tabelle1(rng: Rng): Gen {
  const sz = pick(rng, SZENEN);
  const k = pick(rng, sz.faktoren);
  const pts = reihe(sz, k);
  let notiz = shuffled(rng, pts);
  if (notiz.every((p, i) => p[0] === pts[i]![0])) notiz = [...notiz].reverse();
  // eine Notiz nennt die Größen in umgekehrter Reihenfolge
  const gedreht = between(rng, 0, 3);
  const rows: Inline[][][] = pts.map(([a, b]) => [
    [zelle(a, b, `Links steht ${sym(sz.x)}. Der kleinste Wert kommt zuerst.`)],
    [zelle(b, a, `Rechts steht ${sym(sz.y)}. Welche Notiz gehört zu dieser Zeile?`)],
  ]);
  const notizText = ([a, b]: Pt, i: number) => (i === gedreht
    ? `Du misst ${sym(sz.y)} = ${wert(b, sz.y)} bei ${sym(sz.x)} = ${wert(a, sz.x)}.`
    : `Bei ${sym(sz.x)} = ${wert(a, sz.x)} misst du ${sym(sz.y)} = ${wert(b, sz.y)}.`);
  return aufgabe(null, [
    schritt(
      `Übertrage die Notizen in die Tabelle. Ordne die Zeilen nach ${sym(sz.x)}, von klein nach groß.`,
      [...absatz(sz.satz, ...notiz.map(notizText)), tabelle([[kopf(sz.x)], [kopf(sz.y)]], rows)],
      "Welche Notiz hat den kleinsten Wert für die linke Spalte? Schreibe beide Zahlen dieser Notiz in die erste Zeile.",
      `Geordnet nach ${sym(sz.x)}:\n${pts.map(([a, b]) => `${wert(a, sz.x)} und ${wert(b, sz.y)}`).join("\n")}\nIn den Zellen stehen nur Zahlen, die Einheit steht im Kopf.`,
    ),
  ], `mess-tabelle 1 ${sz.id} ${k} ${notiz.map((p) => p[0]).join(",")} ${gedreht}`);
}

interface Umrechnung { id: string; satz: string; x: Groesse; y: Groesse; xs: number[]; faktoren: number[]; spalte: 0 | 1; andere: string; teiler: number; dazu: [Groesse, string] }
/** eine Notiz steht in einer anderen Einheit: andere Einheit = Spalteneinheit · teiler */
const UMRECHNEN: Umrechnung[] = [
  { id: "wagen", satz: "Ein Spielzeugwagen fährt an einem Maßband entlang. Du liest den Weg nach festen Zeiten ab.", x: T_S, y: WEG_M, xs: [30, 60, 90], faktoren: [0.2, 0.3, 0.4, 0.5], spalte: 0, andere: "min", teiler: 60, dazu: [{ sym: "v", name: "Geschwindigkeit", einheit: "m/s" }, "Steht in den Notizen ein Zeichen für das Tempo?"] },
  { id: "feder", satz: "An eine Feder hängst du nacheinander Gewichtstücke und liest die Dehnung ab.", x: KRAFT, y: DEHNUNG, xs: [1, 2, 3], faktoren: [1.5, 2.5, 3.5], spalte: 1, andere: "mm", teiler: 0.1, dazu: [MASSE, "Welche Zeichen stehen in den Notizen?"] },
  { id: "regen", satz: "Unter einem tropfenden Wasserhahn steht ein Messbecher. Du liest den Wasserstand nach festen Zeiten ab.", x: T_MIN, y: HOEHE, xs: [5, 10, 15], faktoren: [3, 4, 5], spalte: 1, andere: "cm", teiler: 10, dazu: [VOLUMEN, "Welche Zeichen stehen in den Notizen?"] },
  { id: "draht", satz: "Du stellst am Netzgerät Spannungen ein und misst die Stromstärke in einem Draht.", x: SPANNUNG, y: STROM, xs: [2, 4, 6], faktoren: [15, 20, 25], spalte: 1, andere: "A", teiler: 1000, dazu: [T_S, "Welche Zeichen stehen in den Notizen?"] },
  { id: "oel", satz: "Du füllst bestimmte Mengen Öl in einen Messzylinder und wiegst das Öl.", x: VOLUMEN, y: MASSE, xs: [100, 200, 300], faktoren: [0.8, 0.9], spalte: 1, andere: "kg", teiler: 1000, dazu: [{ sym: "l", name: "Länge", einheit: "cm" }, "Welche Zeichen stehen in den Notizen?"] },
];

function tabelle2(rng: Rng): Gen {
  const sz = pick(rng, UMRECHNEN);
  const k = pick(rng, sz.faktoren);
  const pts = sz.xs.map((v) => [v, sauber(k * v)] as Pt);
  const anders = between(rng, 0, 2);
  const zeige = (i: number, sp: 0 | 1) => {
    const g = sp === 0 ? sz.x : sz.y;
    const v = pts[i]![sp];
    return i === anders && sp === sz.spalte ? zg(sauber(v / sz.teiler), sz.andere) : wert(v, g);
  };
  const reihenfolge = shuffled(rng, [0, 1, 2]);
  const notizen = reihenfolge.map((i) => `Bei ${sym(sz.x)} = ${zeige(i, 0)} misst du ${sym(sz.y)} = ${zeige(i, 1)}.`);
  const text = (g: Groesse) => `${g.name} ${sym(g)}`;
  const groesse = (g: Groesse, andere: Groesse) => selectGap(rng, text(g), [
    { text: text(andere), grund: "Links steht die Größe, die du selbst einstellst oder vorgibst. Rechts steht, was du dazu misst." },
    { text: text(sz.dazu[0]), grund: sz.dazu[1] },
  ]);
  const einheit = (g: Groesse, andereGroesse: Groesse) => selectGap(rng, uMath(g.einheit), [
    { text: uMath(andereGroesse.einheit), grund: "Diese Einheit gehört zu der anderen Größe." },
    { text: uMath(sz.andere), grund: g === (sz.spalte === 0 ? sz.x : sz.y)
      ? "Nur eine Notiz steht in dieser Einheit. In welcher Einheit sind die meisten Werte notiert?"
      : "Diese Einheit gehört zu der anderen Größe." },
  ]);
  const gx = pts.map((p) => p[0]), gy = pts.map((p) => p[1]);
  const umrechnung = `${zg(sauber(pts[anders]![sz.spalte] / sz.teiler), sz.andere)} = ${wert(pts[anders]![sz.spalte], sz.spalte === 0 ? sz.x : sz.y)}`;
  const rows: Inline[][][] = pts.map((p, i) => [0, 1].map((sp) => {
    const v = p[sp as 0 | 1];
    const fehler: ZahlFehler[] = i === anders && sp === sz.spalte
      ? [{ wert: sauber(v / sz.teiler), frage: "Diese Notiz hat eine andere Einheit als die Spalte. Wie viel ist das in der Einheit im Kopf?", tag: "nicht umgerechnet" }]
      : [];
    return [zahlGap(v, { decimal: true, fehler })];
  }));
  return aufgabe(null, [
    schritt(
      "Lege die Spaltenköpfe fest. Links steht die Größe, die du vorgibst, rechts die gemessene, und für jede Spalte gilt die Einheit der meisten Notizen.",
      [...absatz(sz.satz, ...notizen), tabelle([[groesse(sz.x, sz.y), " in ", einheit(sz.x, sz.y)], [groesse(sz.y, sz.x), " in ", einheit(sz.y, sz.x)]], [[["…"], ["…"]]])],
      "Was legst du bei diesem Versuch selbst fest, und was liest du dann ab?",
      `Links steht ${text(sz.x)} in ${uMath(sz.x.einheit)}, rechts ${text(sz.y)} in ${uMath(sz.y.einheit)}.`,
    ),
    schritt(
      `Fülle die Tabelle aus. Ordne nach ${sym(sz.x)}, von klein nach groß.`,
      [...absatz(...notizen), tabelle([[kopf(sz.x)], [kopf(sz.y)]], rows)],
      "Stehen alle Notizen in der Einheit aus dem Spaltenkopf?",
      `Eine Notiz muss umgerechnet werden:\n${umrechnung}\n${gx.map((a, i) => `${wert(a, sz.x)} und ${wert(gy[i]!, sz.y)}`).join("\n")}`,
    ),
  ], `mess-tabelle 2 ${sz.id} ${k} ${anders} ${reihenfolge.join("")}`);
}

interface Fehlertabelle { id: string; satz: string; x: Groesse; y: Groesse; xs: number[]; faktoren: number[]; andere: string; teiler: number; ab: number; falsch: string; ablenker: [Groesse, Groesse] }
const TEMPO: Groesse = { sym: "v", name: "Geschwindigkeit", einheit: "m/s" };
/** linke Spalte ohne Kopf, Einheiten in den Zellen; ab diesem Wert steht die größere Einheit da (immer in der Minderheit) */
const FEHLERTABELLEN: Fehlertabelle[] = [
  { id: "wagen", satz: "Mika hat eine Fahrt mit einem Spielzeugwagen notiert.", x: T_S, y: WEG_M, xs: [30, 40, 50, 60, 90], faktoren: [0.2, 0.3, 0.4, 0.5], andere: "min", teiler: 60, ab: 60, falsch: "m", ablenker: [TEMPO, MASSE] },
  { id: "feder", satz: "Jule hat notiert, wie weit verschiedene Gewichtstücke eine Feder dehnen.", x: MASSE, y: DEHNUNG, xs: [250, 500, 750, 1000, 1250], faktoren: [0.008, 0.012, 0.016], andere: "kg", teiler: 1000, ab: 1000, falsch: "N", ablenker: [KRAFT, LAENGE] },
  { id: "band", satz: "Tarek hat notiert, was er an einem Förderband gemessen hat.", x: { sym: "s", name: "Weg", einheit: "cm" }, y: T_S, xs: [40, 60, 80, 100, 120], faktoren: [0.1, 0.15, 0.2, 0.25], andere: "m", teiler: 100, ab: 100, falsch: "s", ablenker: [TEMPO, MASSE] },
];

function tabelle3(rng: Rng): Gen {
  const sz = pick(rng, FEHLERTABELLEN);
  const k = pick(rng, sz.faktoren);
  const aus = between(rng, 1, 3);
  const hoch = rng() < 0.5;
  const pts = sz.xs.map((v, i) => [v, sauber(k * v * (i === aus ? (hoch ? 1.5 : 0.5) : 1))] as Pt);
  const zellText = (v: number) => (v >= sz.ab ? zg(sauber(v / sz.teiler), sz.andere) : wert(v, sz.x));
  const kopfRichtig = kopf(sz.x);
  const name = (g: Groesse) => `${g.name} ${sym(g)}`;
  const groesseFeld = selectGap(rng, name(sz.x), [
    { text: name(sz.ablenker[0]), grund: "Welche Größe wurde in den Zellen links wirklich notiert?" },
    { text: name(sz.ablenker[1]), grund: "Schau auf die Einheiten in den Zellen links. Welche Größe misst man damit?" },
  ]);
  const einheitFeld = selectGap(rng, uMath(sz.x.einheit), [
    { text: uMath(sz.andere), grund: "Nur wenige Zellen stehen in dieser Einheit. Welche kommt am häufigsten vor?" },
    { text: uMath(sz.falsch), grund: "Ist das eine Einheit für die Größe in dieser Spalte?" },
  ]);
  const spalte: Inline[][][] = pts.map(([a, b]) => [
    [zellText(a)],
    [zahlGap(a, { decimal: true, fehler: a >= sz.ab ? [{ wert: sauber(a / sz.teiler), frage: "Hier stand eine andere Einheit. Wie viel ist das in der Einheit im Kopf?", tag: "nicht umgerechnet" }] : [] })],
    [zahlText(b)],
  ]);
  const zeilen = pts.map(([a, b]) => `${sym(sz.x)} = ${wert(a, sz.x)} und ${sym(sz.y)} = ${wert(b, sz.y)}`);
  return aufgabe(null, [
    schritt(
      "Der linken Spalte fehlt der Kopf. Wähle die Größe und die Einheit, in der die meisten Zellen stehen.",
      [...absatz(sz.satz), tabelle([[groesseFeld, " in ", einheitFeld], [kopf(sz.y)]], pts.map(([a, b]) => [[zellText(a)], [zahlText(b)]]))],
      "Was wurde links gemessen, und welche Einheit steht dort am häufigsten?",
      `Der Kopf nennt Größe und Einheit: ${kopfRichtig}.`,
    ),
    schritt(
      "Schreibe die linke Spalte als reine Zahlen in der Einheit aus dem Kopf.",
      [tabelle([["notiert"], [kopfRichtig], [kopf(sz.y)]], spalte)],
      "Welche Zellen haben eine andere Einheit als der Kopf? Rechne sie zuerst um.",
      `In der Einheit ${uMath(sz.x.einheit)}: ${pts.map(([a]) => zahlText(a)).join("; ")}.`,
    ),
    schritt(
      "Ein Wertepaar passt nicht zum Verlauf der anderen. Welches solltest du neu messen?",
      [{ t: "choice", options: zeilen, answer: [aus], mistakes: zeilen.flatMap((_, option) => (option === aus ? [] : [{ option, message: "Vergleiche dieses Paar mit seinen Nachbarn: Wächst der rechte Wert hier ungefähr im selben Maß wie der linke?" }])) } as Content],
      "Verdoppelt sich links der Wert: Was passiert dann rechts? Prüfe Paar für Paar.",
      `Bei ${wert(pts[aus]![0], sz.x)} müsste etwa ${wert(sauber(k * pts[aus]![0]), sz.y)} stehen, notiert sind ${wert(pts[aus]![1], sz.y)}.`,
    ),
  ], `mess-tabelle 3 ${sz.id} ${k} ${aus} ${hoch}`);
}

// ---------------------------------------------------------------------------
// typische Fehlstellen beim Punktesetzen

const ganz = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;

/** Rückmeldungen für gesetzte Punkte: anderer Messwert, Achsen vertauscht, Kästchen als 1 gezählt, ein Kästchen daneben */
function punktFehler([a, b]: Pt, andere: Pt[], f: Fenster): { at: Pt; message: string }[] {
  const y0 = f.y0 ?? 0;
  const kaestchen = "Hast du Kästchen gezählt? Wie viel ist ein Kästchen bei dir wert?";
  const liste: [Pt, string][] = [
    ...andere.map((p): [Pt, string] => [p, "Dort liegt ein anderer Messwert. Lies die Zeile zu deinem Punkt noch einmal."]),
    [[b, a], "Welche Größe steht waagerecht, und welche senkrecht?"],
    [[sauber(a * f.sx), sauber(b * f.sy)], kaestchen],
    [[sauber(a * f.sx), b], kaestchen],
    [[a, sauber(b * f.sy)], kaestchen],
    [[sauber(a - f.sx), b], "Schau waagerecht noch einmal hin: Wie viel ist ein Kästchen?"],
    [[sauber(a + f.sx), b], "Schau waagerecht noch einmal hin: Wie viel ist ein Kästchen?"],
    [[a, sauber(b - f.sy)], "Schau senkrecht noch einmal hin: Wie viel ist ein Kästchen?"],
    [[a, sauber(b + f.sy)], "Schau senkrecht noch einmal hin: Wie viel ist ein Kästchen?"],
  ];
  const gesehen = new Set([`${a}|${b}`]);
  return liste.flatMap(([at, message]) => {
    const [x, y] = at;
    const drin = x >= 0 && x <= f.nx * f.sx + 1e-9 && y >= y0 && y <= y0 + f.ny * f.sy + 1e-9 && ganz(x / f.sx) && ganz((y - y0) / f.sy);
    if (!drin || gesehen.has(`${x}|${y}`)) return [];
    gesehen.add(`${x}|${y}`);
    return [{ at, message }];
  });
}

// ---------------------------------------------------------------------------
// mess-achsen-skalieren

const NX = 8, NY = 10;

/** Szene und Faktor, bei denen die beste Teilung mindestens 60 % der senkrechten Achse nutzt und die größten Werte auf dem Raster liegen */
function achsenReihe(rng: Rng): { sz: Szene; k: number; pts: Pt[]; sx: number; sy: number; ymax: number } {
  const alle = SZENEN.flatMap((sz) => sz.faktoren.map((k) => ({ sz, k }))).filter(({ sz, k }) => {
    const xmax = sz.xs[sz.xs.length - 1]!, ymax = sauber(k * xmax);
    const sy = schrittweite(ymax, NY);
    return ymax / (sy * NY) >= 0.6 - 1e-9 && ganz(ymax / sy) && ganz(xmax / schrittweite(xmax, NX));
  });
  const szene = pick(rng, [...new Set(alle.map((a) => a.sz))]);
  const { sz, k } = pick(rng, alle.filter((a) => a.sz === szene));
  const pts = reihe(sz, k);
  const xmax = pts[pts.length - 1]![0], ymax = pts[pts.length - 1]![1];
  return { sz, k, pts, ymax, sx: schrittweite(xmax, NX), sy: schrittweite(ymax, NY) };
}

/** unbequeme Teilungen (keine 1-2-5-Zahlen) für die Karten */
const KRUMM = [0.3, 0.7, 0.9, 1.5, 3, 6, 7, 9, 15, 30];

function achsen1(rng: Rng): Gen {
  const { sz, k, pts, sy, ymax } = achsenReihe(rng);
  const i = STUFEN.indexOf(sy);
  const gross = { s: STUFEN[i + 2]!, grund: "Die Punkte drängen sich unten. Wie viele Kästchen der senkrechten Achse werden wirklich genutzt?", tag: "Schritt zu groß" };
  const klein = { s: STUFEN[i - 1]!, grund: "Zähle die Punkte im Diagramm und die Werte in der Tabelle. Wo ist der größte Wert geblieben?", tag: "Schritt zu klein" };
  // nur Teilungen, bei denen mindestens zwei Messwerte zwischen den Gitterlinien liegen; sonst wäre die Karte brauchbar
  const passend = KRUMM.filter((c) => c * NY >= ymax - 1e-9 && ymax / (c * NY) >= 0.6 && pts.filter((p) => !ganz(p[1] / c)).length >= 2);
  const falsch = passend.length
    ? [{ s: pick(rng, passend), grund: "Lies die Zahlen an der Achse. Wie viel ist ein Kästchen wert, und findest du damit deine Messwerte leicht?", tag: "krumme Schrittweite" }, pick(rng, [gross, klein])]
    : [gross, klein];
  const karten = shuffled(rng, [{ s: sy, grund: "", tag: "" }, ...falsch]);
  // wenige Kästchen waagerecht: die Diagramme bleiben schmal, die Zahlen werden wenig verkleinert
  const xmax = pts[pts.length - 1]![0];
  const bild = (s: number) => diagramm({ x: sz.x, y: sz.y, sx: schrittweite(xmax, 4), sy: s, nx: 4, ny: NY, xEvery: 2, yEvery: 2 }, { dots: pts.filter((p) => p[1] <= s * NY + 1e-9) });
  return aufgabe(null, [
    schritt(
      "In welchem Diagramm ist die senkrechte Achse zweckmäßig eingeteilt?",
      [...absatz(sz.satz), querTabelle(sz.x, sz.y, pts),
        // Bildreihe statt Auswahlkarten: in den Karten würden die Achsenzahlen winzig
        { t: "figrow", cols: 3, phoneCols: 1, items: karten.map((c, n) => ({ content: bild(c.s), label: "ABC"[n]! })) } as Content,
        { t: "choice", options: karten.map((_, n) => `Diagramm ${"ABC"[n]!}`), answer: [karten.findIndex((c) => c.s === sy)], mistakes: karten.flatMap((c, option) => (c.grund ? [{ option, message: c.grund, tag: c.tag }] : [])) } as Content],
      "Passen alle Werte der Tabelle auf die Achse? Wird der Platz gut genutzt, und kannst du die Zahlen leicht ablesen?",
      `Der größte Wert ist ${wert(ymax, sz.y)}. Bei ${wert(sy, sz.y)} je Kästchen reicht die Achse bis ${wert(sauber(sy * NY), sz.y)}: Alle Punkte passen, und die Zahlen lassen sich leicht ablesen.`,
    ),
  ], `mess-achsen 1 ${sz.id} ${k} ${karten.map((c) => c.s).join(",")}`);
}

function achsen2(rng: Rng): Gen {
  const { sz, k, pts, sx, sy, ymax } = achsenReihe(rng);
  const xmax = pts[pts.length - 1]![0];
  const fenster: Fenster = { x: sz.x, y: sz.y, sx, sy, nx: NX, ny: NY };
  // markierte Stellen: Kästchennummern gewürfelt, Abstand mindestens drei Kästchen
  const xa = between(rng, 2, 4), xb = between(rng, xa + 3, NX);
  const ya = between(rng, 3, 5), yb = between(rng, ya + 3, NY);
  const feld = (n: number, s: number, anderer: number): NumberGap => {
    const v = sauber(n * s);
    const fehler: ZahlFehler[] = [];
    if (n !== v) fehler.push({ wert: n, frage: "Das ist die Nummer des Kästchens. Wie viel ist ein Kästchen bei dir wert?", tag: "Kästchen gezählt" });
    const fremd = sauber(n * anderer);
    if (fremd !== v && fremd !== n) fehler.push({ wert: fremd, frage: "Welche Schrittweite gehört zu dieser Achse?", tag: "andere Achse" });
    return zahlGap(v, { decimal: true, fehler });
  };
  const marken = [
    { at: [sauber(sx * 0.8), sauber(sy * ya)] as Pt, gap: feld(ya, sy, sx) },
    { at: [sauber(sx * 0.8), sauber(sy * yb)] as Pt, gap: feld(yb, sy, sx) },
    { at: [sauber(sx * xa), sauber(sy * 0.8)] as Pt, gap: feld(xa, sx, sy) },
    { at: [sauber(sx * xb), sauber(sy * 0.8)] as Pt, gap: feld(xb, sx, sy) },
  ];
  const letzter = pts[pts.length - 1]!;
  return aufgabe(null, [
    schritt(
      "Teile die Achsen selbst ein: Wie viel bedeutet ein Kästchen?",
      [...absatz(`Beide Achsen beginnen bei 0, waagerecht sind es ${NX} Kästchen, senkrecht ${NY}.`, REGEL), querTabelle(sz.x, sz.y, pts),
        tabelle([[`1 Kästchen waagerecht in ${uMath(sz.x.einheit)}`], [`1 Kästchen senkrecht in ${uMath(sz.y.einheit)}`]], [
          [[schrittFeld(xmax, NX, "Waagerecht")], [schrittFeld(ymax, NY, "Senkrecht")]],
        ])],
      "Suche den größten Wert jeder Zeile. Bis wohin reicht die Achse, wenn ein Kästchen 1 bedeutet, und bis wohin bei 2 oder 5?",
      `Waagerecht muss die Achse bis ${wert(xmax, sz.x)} reichen: ${NX} Kästchen mal ${wert(sx, sz.x)}. Senkrecht muss sie bis ${wert(ymax, sz.y)} reichen: ${NY} Kästchen mal ${wert(sy, sz.y)}.`,
    ),
    schritt(
      "Beschrifte die markierten Stellen deiner Achsen.",
      [diagramm(fenster, { yNumbers: false, xTicks: [], labelGaps: marken })],
      "Zähle die Kästchen vom Ursprung bis zum Feld. Jedes Kästchen ist so viel wert, wie du vorhin gewählt hast.",
      `Senkrecht: ${zahlText(sauber(sy * ya))} und ${zahlText(sauber(sy * yb))}. Waagerecht: ${zahlText(sauber(sx * xa))} und ${zahlText(sauber(sx * xb))}.`,
    ),
    schritt(
      "Trage den letzten Messwert der Tabelle in dein Diagramm ein.",
      [querTabelle(sz.x, sz.y, pts), diagramm(fenster, { place: [{ gap: "gridpoint", label: "P", answer: letzter, mistakes: punktFehler(letzter, pts.slice(0, -1), fenster) }] })],
      `Suche zuerst ${sym(sz.x)} auf der waagerechten Achse und dann ${sym(sz.y)} auf der senkrechten.`,
      `Der Punkt liegt bei ${sym(sz.x)} = ${wert(letzter[0], sz.x)} und ${sym(sz.y)} = ${wert(letzter[1], sz.y)}.`,
    ),
  ], `mess-achsen 2 ${sz.id} ${k} ${xa},${xb},${ya},${yb}`);
}

interface Versatz { id: string; satz: string; x: Groesse; y: Groesse; starts: number[]; s: number }
/** Werte weit weg von null: Die Achse darf beim glatten Zehner darunter beginnen */
const VERSATZ: Versatz[] = [
  { id: "wasser", satz: "Du erwärmst Wasser auf einer Heizplatte und misst die Temperatur.", x: T_MIN, y: TEMP, starts: [40, 50, 60], s: 2 },
  { id: "tee", satz: "Du erhitzt Wasser für Tee und misst die Temperatur.", x: T_MIN, y: TEMP, starts: [30, 40], s: 5 },
  { id: "feder", satz: "An eine Feder hängst du Gewichtstücke und misst ihre ganze Länge.", x: KRAFT, y: LAENGE, starts: [20, 30, 40], s: 2 },
  { id: "becher", satz: "Du füllst Wasser in einen Becher und wiegst Becher und Wasser zusammen.", x: VOLUMEN, y: MASSE, starts: [100, 120, 150], s: 5 },
];

type Fehlbild = "gequetscht" | "abgeschnitten" | "vertauscht";
const FEHLBILDER: Record<Fehlbild, { text: string; grund: string }> = {
  gequetscht: { text: "Die Punkte nutzen nur einen kleinen Teil der Achse.", grund: "Schau, wie weit die Punkte auseinander liegen. Ist wirklich viel Platz frei?" },
  abgeschnitten: { text: "Die Achse ist zu kurz für alle Messwerte.", grund: "Zähle die Punkte im Diagramm und vergleiche mit der Tabelle." },
  vertauscht: { text: "Die beiden Größen stehen auf den falschen Achsen.", grund: "Welche Größe gibst du vor, und wo steht sie im Diagramm?" },
};

function achsen3(rng: Rng): Gen {
  const v = pick(rng, VERSATZ);
  const start = pick(rng, v.starts);
  // der kleinste Messwert ist nie selbst ein Zehner und liegt weniger als 10 über dem Anfang
  const d = 2, k0 = pick(rng, [1, 2].filter((k) => v.s * k < 10 && (start + v.s * k) % 10 !== 0));
  const xs = v.id === "becher" ? [10, 20, 30, 40, 50] : [1, 2, 3, 4, 5];
  const pts = xs.map((x, i) => [x, start + v.s * (k0 + d * i)] as Pt);
  const ymin = pts[0]![1], ymax = pts[pts.length - 1]![1];
  const sx = schrittweite(xs[4]!, NX);
  const art = pick(rng, Object.keys(FEHLBILDER) as Fehlbild[]);
  // schlechte Teilung: ab 0 bis weit über den größten Wert
  const grob = schrittweite(ymax * 1.5, NY);
  const fein = sauber(v.s / 2);
  const schlecht = art === "gequetscht"
    ? diagramm({ x: v.x, y: v.y, sx, sy: grob, nx: NX, ny: NY }, { dots: pts })
    : art === "abgeschnitten"
      ? diagramm({ x: v.x, y: v.y, sx, sy: fein, nx: NX, ny: NY, y0: start, yEvery: sauber(10 / fein) }, { dots: pts.filter((p) => p[1] <= start + NY * fein) })
      : diagramm({ x: v.y, y: v.x, sx: v.s, sy: xs[0]!, nx: NY, ny: 5, yEvery: 1 }, { xMin: start, xMax: start + NY * v.s, xLabelEvery: 10, dots: pts.map(([a, b]) => [b, a] as Pt) });
  const erklaerung = art === "gequetscht"
    ? `Die Werte liegen nur zwischen ${wert(ymin, v.y)} und ${wert(ymax, v.y)}, die Achse reicht aber von 0 bis ${wert(sauber(grob * NY), v.y)}.`
    : art === "abgeschnitten"
      ? `Die Achse endet bei ${wert(sauber(start + NY * fein), v.y)}, der größte Wert ist aber ${wert(ymax, v.y)}.`
      : `${v.x.name} gibst du vor, sie gehört auf die waagerechte Achse. ${v.y.name} misst du, sie gehört auf die senkrechte.`;
  const grund = wahl(rng, FEHLBILDER[art].text, [
    ...(Object.keys(FEHLBILDER) as Fehlbild[]).filter((f) => f !== art).map((f) => FEHLBILDER[f]),
    { text: "Die Achse muss immer beim kleinsten Messwert beginnen.", grund: "Sie darf auch bei einer glatten Zahl darunter beginnen. Was stört an diesem Bild?" },
  ]);
  const fenster: Fenster = { x: v.x, y: v.y, sx, sy: v.s, nx: NX, ny: NY, y0: start, yEvery: sauber(10 / v.s) };
  const anfang = zahlGap(start, { fehler: [
    { wert: 0, frage: "Dann bleibt unten viel Platz leer. Welcher glatte Zehner liegt knapp unter dem kleinsten Wert?", tag: "bei null begonnen" },
    { wert: ymin, frage: "Das ist der kleinste Messwert selbst. Gesucht ist der glatte Zehner darunter.", tag: "Messwert als Anfang" },
  ] });
  const zwei: Pt[] = [pts[0]!, pts[4]!];
  return aufgabe(null, [
    schritt(
      "Was ist an diesem Diagramm schlecht?",
      [...absatz(v.satz), querTabelle(v.x, v.y, pts), schlecht, grund],
      "Prüfe nacheinander: Was steht an welcher Achse, sind alle Punkte da, und wird der Platz genutzt?",
      erklaerung,
    ),
    schritt(
      `Teile die senkrechte Achse für ${sym(v.y)} richtig ein (${NY} Kästchen). Sie beginnt beim nächsten glatten Zehner unter dem kleinsten Wert.`,
      [...absatz(REGEL), querTabelle(v.x, v.y, pts), tabelle([["senkrechte Achse"], [`in ${einheitText(v.y)}`]], [
        [["Anfang"], [anfang]],
        [["1 Kästchen"], [schrittFeld(ymax - start, NY, "Senkrecht")]],
      ], true)],
      "Wie groß ist der Abstand vom Anfang der Achse bis zum größten Wert? Auf wie viele Kästchen verteilst du ihn?",
      `Die Achse beginnt bei ${wert(start, v.y)}. Bis ${wert(ymax, v.y)} sind es ${wert(ymax - start, v.y)}, verteilt auf ${NY} Kästchen: ein Kästchen ist ${wert(v.s, v.y)}.`,
    ),
    schritt(
      "Trage den ersten und den letzten Messwert in das neu eingeteilte Diagramm ein.",
      [querTabelle(v.x, v.y, pts), diagramm(fenster, { place: zwei.map((p, i) => ({ gap: "gridpoint", label: punkt(i === 0 ? 0 : 4), answer: p, mistakes: punktFehler(p, pts.filter((q) => !zwei.includes(q)), fenster) })) })],
      "Lies zuerst an der senkrechten Achse, bei welcher Zahl sie beginnt und wie viel ein Kästchen bedeutet.",
      zwei.map((p) => `${wert(p[0], v.x)} und ${wert(p[1], v.y)}`).join("\n"),
    ),
  ], `mess-achsen 3 ${v.id} ${start} ${k0} ${art}`);
}

// ---------------------------------------------------------------------------
// mess-punkte-eintragen

interface PunktSzene { id: string; satz: string; x: Groesse; y: Groesse; sx: number; xs: number[]; sy: number }
const PUNKTE: PunktSzene[] = [
  { id: "wagen", satz: "Ein Spielzeugwagen fährt an einem Maßband entlang.", x: T_S, y: WEG_M, sx: 1, xs: [2, 4, 6, 8, 10], sy: 1 },
  { id: "feder", satz: "An eine Feder hängst du Gewichtstücke.", x: KRAFT, y: DEHNUNG, sx: 0.5, xs: [1, 2, 3, 4, 5], sy: 2 },
  { id: "regen", satz: "Unter einem tropfenden Wasserhahn steht ein Messbecher.", x: T_MIN, y: HOEHE, sx: 0.5, xs: [1, 2, 3, 4, 5], sy: 5 },
  { id: "draht", satz: "Du misst die Stromstärke in einem Draht bei verschiedenen Spannungen.", x: SPANNUNG, y: STROM, sx: 1, xs: [2, 4, 6, 8, 10], sy: 10 },
  { id: "stange", satz: "Du wiegst verschieden lange Stücke einer Metallstange.", x: { sym: "l", name: "Länge", einheit: "cm" }, y: MASSE, sx: 5, xs: [10, 20, 30, 40, 50], sy: 5 },
];
const FEIN: PunktSzene[] = [
  { id: "feder", satz: "An eine weiche Feder hängst du kleine Gewichtstücke.", x: KRAFT, y: DEHNUNG, sx: 0.25, xs: [0.5, 1, 1.5, 2, 2.5], sy: 0.2 },
  { id: "schnecke", satz: "Eine Schnecke kriecht an einem Lineal entlang.", x: T_MIN, y: { sym: "s", name: "Weg", einheit: "cm" }, sx: 0.25, xs: [0.5, 1, 1.5, 2, 2.5], sy: 0.5 },
  { id: "draht", satz: "Du misst die Stromstärke in einem Draht bei kleinen Spannungen.", x: SPANNUNG, y: { sym: "I", name: "Stromstärke", einheit: "A" }, sx: 0.25, xs: [0.5, 1, 1.5, 2, 2.5], sy: 0.02 },
  { id: "regen", satz: "Bei Regen liest du den Regenmesser ab.", x: { sym: "t", name: "Zeit", einheit: "h" }, y: HOEHE, sx: 0.25, xs: [0.5, 1, 1.5, 2, 2.5], sy: 0.2 },
];
const PX = 10;
/** Wachstum in Kästchen je Messstelle und Höhe der Diagramme (Kästchen groß genug für den Finger) */
const D = 3, NY_PUNKTE = 16;

/** Messreihe auf dem Raster mit leichter Streuung; Nachbarwerte wachsen immer um mindestens zwei Kästchen */
function rasterReihe(sz: PunktSzene, rng: Rng): Pt[] {
  let wackel = 0;
  return sz.xs.map((x, i) => {
    wackel = pick(rng, i === 0 ? [-1, 0, 0, 1] : [-1, 0, 0, 1].filter((n) => Math.abs(n - wackel) <= 1));
    return [x, sauber(sz.sy * (D * (i + 1) + wackel))] as Pt;
  });
}

/** Schritt „Punkte eintragen“: die Punkte „setzen“ trägt das Kind ein, die übrigen sind schon da */
function eintragen(sz: PunktSzene, pts: Pt[], setzen: number[], fenster: Fenster): Step {
  const gegeben = pts.filter((_, i) => !setzen.includes(i));
  const place = setzen.map((i) => ({
    gap: "gridpoint" as const, label: punkt(i), answer: pts[i]!,
    mistakes: punktFehler(pts[i]!, gegeben, fenster),
  }));
  return schritt(
    `Trage ${liste(setzen.map(punkt))} aus der Tabelle in das Diagramm ein.`,
    [messTabelle(sz.x, sz.y, pts), diagramm(fenster, { dots: gegeben, place })],
    `Gehe Zeile für Zeile vor: Suche ${sym(sz.x)} auf der waagerechten Achse und ${sym(sz.y)} auf der senkrechten. Wie viel bedeutet ein Kästchen?`,
    setzen.map((i) => `${punkt(i)}: ${wert(pts[i]![0], sz.x)} und ${wert(pts[i]![1], sz.y)}`).join("\n"),
  );
}

const fensterFuer = (sz: PunktSzene, ny: number, nx = PX): Fenster => ({ x: sz.x, y: sz.y, sx: sz.sx, sy: sz.sy, nx, ny, xEvery: 2, yEvery: 5 });

function punkte1(rng: Rng): Gen {
  const sz = pick(rng, PUNKTE);
  const pts = rasterReihe(sz, rng);
  const schon = between(rng, 0, 4);
  return aufgabe(sz.satz, [eintragen(sz, pts, [0, 1, 2, 3, 4].filter((i) => i !== schon), fensterFuer(sz, NY_PUNKTE))],
    `mess-punkte 1 ${sz.id} ${schon} ${pts.map((p) => p[1]).join(",")}`);
}

function punkte2(rng: Rng): Gen {
  const sz = pick(rng, FEIN);
  const pts = rasterReihe(sz, rng);
  const schon = between(rng, 0, 4);
  const fenster = fensterFuer(sz, NY_PUNKTE);
  const kaestchen = zahlGap(sz.sy, { decimal: true, fehler: [
    { wert: sauber(sz.sy * 5), frage: "Das ist der Abstand zwischen zwei Zahlen an der Achse. Wie viele Kästchen liegen dazwischen?", tag: "Zahlenabstand statt Kästchen" },
    ...(sz.sy === 1 || sauber(sz.sy * 5) === 1 ? [] : [{ wert: 1, frage: "Zähle die Kästchen zwischen zwei Zahlen an der Achse und teile den Abstand durch diese Anzahl.", tag: "ein Kästchen als 1" }]),
  ] });
  return aufgabe(sz.satz, [
    schritt(
      `Wie viel bedeutet ein Kästchen auf der senkrechten Achse in ${uMath(sz.y.einheit)}?`,
      [diagramm(fenster), tabelle([["1 Kästchen"]], [[[kaestchen]]])],
      "Nimm zwei benachbarte Zahlen an der Achse. Wie groß ist ihr Unterschied, und wie viele Kästchen liegen dazwischen?",
      `Zwischen zwei Zahlen liegen 5 Kästchen mit zusammen ${wert(sauber(sz.sy * 5), sz.y)}, ein Kästchen ist also ${wert(sz.sy, sz.y)}.`,
    ),
    eintragen(sz, pts, [0, 1, 2, 3, 4].filter((i) => i !== schon), fenster),
  ], `mess-punkte 2 ${sz.id} ${schon} ${pts.map((p) => p[1]).join(",")}`);
}

function punkte3(rng: Rng): Gen {
  const sz = pick(rng, PUNKTE);
  const xs = [...sz.xs, sauber(sz.xs[4]! + sz.xs[0]!)];
  const d = 2;
  const aus = between(rng, 1, 4);
  const sprung = d * (aus + 1) > 5 && rng() < 0.5 ? -5 : 5;
  const pts = xs.map((x, i) => [x, sauber(sz.sy * (d * (i + 1) + (i === aus ? sprung : 0)))] as Pt);
  const andere = [0, 1, 2, 3, 4, 5].filter((i) => i !== aus);
  const setzen = [aus, ...sample(rng, andere, 2)].sort((a, b) => a - b);
  const fenster = fensterFuer(sz, NY_PUNKTE, 12);
  const marke = {
    gap: "gridpoint" as const, label: "A", answer: pts[aus]!,
    mistakes: andere.map((i) => ({ at: pts[i]!, message: "Halte in Gedanken ein Lineal an die Punkte: Liegt dieser Punkt wirklich weit weg von der Linie der anderen?" })),
  };
  const soll = sauber(sz.sy * d * (aus + 1));
  const neu = zahlGap(soll, { decimal: true, tolerance: sz.sy, fehler: [
    { wert: pts[aus]![1], frage: "Das ist der alte Wert, der nicht zu den anderen passt. Wo läge der Punkt auf der Linie der anderen?", tag: "Ausreißer übernommen" },
    { wert: pts[aus - 1]![1], frage: "Das ist der Wert davor. Wie stark wächst der Wert von Messpunkt zu Messpunkt?", tag: "Nachbarwert" },
    { wert: pts[aus + 1]![1], frage: "Das ist der Wert danach. Wie stark wächst der Wert von Messpunkt zu Messpunkt?", tag: "Nachbarwert" },
  ] });
  return aufgabe(sz.satz, [
    eintragen(sz, pts, setzen, fenster),
    schritt(
      "Ein Messwert ist ein Ausreißer. Setze die Markierung A genau auf diesen Punkt.",
      [diagramm(fenster, { dots: pts, place: [marke] })],
      "Auf welcher Linie liegen die meisten Punkte ungefähr? Welcher Punkt liegt deutlich daneben?",
      `Der Punkt ${punkt(aus)} bei ${wert(pts[aus]![0], sz.x)} und ${wert(pts[aus]![1], sz.y)} liegt weit neben den anderen.`,
    ),
    schritt(
      `Du misst bei ${sym(sz.x)} = ${wert(pts[aus]![0], sz.x)} noch einmal nach. Welchen Wert erwartest du ungefähr?`,
      [tabelle([[`neuer Wert für ${sym(sz.y)} in ${uMath(sz.y.einheit)}`]], [[[neu]]])],
      "Wie stark wächst der Wert von einem guten Messpunkt zum nächsten?",
      `Die anderen Punkte liegen auf einer Linie. Dort gehört zu ${wert(pts[aus]![0], sz.x)} etwa ${wert(soll, sz.y)}.`,
    ),
  ], `mess-punkte 3 ${sz.id} ${aus} ${sprung} ${setzen.join("")}`);
}

const nachStufe = (erzeuge: [(r: Rng) => Gen, (r: Rng) => Gen, (r: Rng) => Gen]) => (level: Level, rng: Rng) => erzeuge[level - 1]!(rng);

export const phy8NeuMessreiheBlocks: BlockDef[] = [
  block("mess-tabelle-anlegen", nachStufe([tabelle1, tabelle2, tabelle3])),
  block("mess-achsen-skalieren", nachStufe([achsen1, achsen2, achsen3])),
  block("mess-punkte-eintragen", nachStufe([punkte1, punkte2, punkte3])),
];
