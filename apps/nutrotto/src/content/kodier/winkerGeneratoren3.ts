/**
 * Winkeralphabet, Welle 3 (P2): „Welche Figur zeigt das?“ (S), „Wo hat sich Nutrotto verwinkt?“ (F),
 * „Zwei Wörter winken“ (T) und „Die Bergzeichen“ (S, eine fremde Zeichentafel).
 * Hinweise zu falschen Antworten stehen an den Optionen; die Hinweise für F und T stehen in winkerHilfe.ts.
 */
import type { AufgabeF, AufgabeS, AufgabeT } from "./aufgaben";
import { ARM_NAMEN, BUCHSTABEN, WINKER, winkerBuchstabe, type Armstellung, type Winkerpaar } from "./codes";
import type { Katalogeintrag } from "./katalog";
import { WINKER_REIHEN_TIPP } from "./winkerHilfe";
import { zufall, type Zufall } from "./zufall";

const schritt = (arm: number, d: number): Armstellung => (((arm + d) % 8) + 8) % 8 as Armstellung;
const schluessel = (p: Winkerpaar): string => `${p[0]}${p[1]}`;
const armText = (p: Winkerpaar): string => `Arm links im Bild ${ARM_NAMEN[p[0]]}, Arm rechts im Bild ${ARM_NAMEN[p[1]]}`;

// ---------------------------------------------------------------------------
// ZC1 · S: Welche Figur zeigt das?

const RAHMEN_FIGUR = [
  (b: string) => `Nutrotto soll seinem Freund ein ${b} zuwinken. Vier Nutrottos haben ihre Arme anders eingestellt. Welcher zeigt das ${b}?`,
  (b: string) => `Vom Gipfel soll ein ${b} zur Hütte hinüberwinken. Vier Nutrottos stehen bereit, jeder mit anderen Armen. Welcher zeigt das ${b}?`,
  (b: string) => `Nutrotto übt das ${b}. Vier Nutrottos zeigen etwas Verschiedenes. Welcher winkt das ${b}?`,
];

/** ZC1 · S: Zu einem Buchstaben die richtige Figur wählen (Richtung Codieren, ohne selbst einzustellen). */
export function zc1WinkerFigurWaehlen(seed: number): AufgabeS {
  const z = zufall(seed);
  const ziel = z.pick(BUCHSTABEN);
  const [zl, zr] = WINKER[ziel];
  const zielPaar = WINKER[ziel];

  const belegt = new Set<string>([schluessel(zielPaar)]);
  const ablenker: Winkerpaar[] = [];
  const nimm = (p: Winkerpaar): void => {
    if (ablenker.length >= 3 || belegt.has(schluessel(p))) return;
    belegt.add(schluessel(p));
    ablenker.push(p);
  };
  if (zl !== zr) nimm([zr, zl]); // gespiegelt
  nimm([schritt(zl, z.pick([-1, 1])), zr]); // linker Arm einen Schritt daneben
  nimm([zl, schritt(zr, z.pick([-1, 1]))]); // rechter Arm einen Schritt daneben
  const einSchritt: Winkerpaar[] = z.mischen([
    [schritt(zl, 1), zr],
    [schritt(zl, -1), zr],
    [zl, schritt(zr, 1)],
    [zl, schritt(zr, -1)],
  ]);
  for (const p of einSchritt) nimm(p);
  for (const p of z.mischen([[schritt(zl, 2), zr], [zl, schritt(zr, 2)], [zl, schritt(zr, 3)], [schritt(zl, 3), zr]] as Winkerpaar[])) nimm(p);

  const hinweisFuer = (p: Winkerpaar): { hinweis: string; fehlercode: string } => {
    if (zl !== zr && p[0] === zr && p[1] === zl)
      return { hinweis: "Bei dieser Figur sind links und rechts im Bild vertauscht. Der Arm links im Bild gehört auf die andere Seite.", fehlercode: "winker-gespiegelt" };
    const anderer = winkerBuchstabe(p[0], p[1]);
    if (anderer) return { hinweis: `Diese Figur zeigt den Buchstaben ${anderer}. Gesucht ist ${ziel}.`, fehlercode: "winker-anderer-buchstabe" };
    return { hinweis: "Diese Stellung gibt es auf der Tafel nicht. Prüfe beide Arme einzeln.", fehlercode: "winker-kein-buchstabe" };
  };

  const alle: { paar: Winkerpaar; hinweis?: string; fehlercode?: string }[] = [
    { paar: zielPaar },
    ...ablenker.map((p) => ({ paar: p, ...hinweisFuer(p) })),
  ];
  const optionen = z.mischen(alle).map((o) => ({
    id: schluessel(o.paar),
    anzeige: { art: "winker" as const, folge: [o.paar] as const },
    text: armText(o.paar),
    ...(o.hinweis ? { hinweis: o.hinweis, fehlercode: o.fehlercode } : {}),
  }));
  return {
    id: "zc1-winker-figur-waehlen",
    seed,
    format: "S",
    station: "Zeichencodes",
    kompetenz: "ZC1",
    titel: "Welche Figur zeigt das?",
    auftrag: z.pick(RAHMEN_FIGUR)(ziel),
    tipps: [
      `Suche das ${ziel} auf der Tafel und merke dir beide Arme.`,
      "Vergleiche bei jeder Figur zuerst den Arm links im Bild. Streiche Figuren, bei denen schon dieser Arm nicht passt.",
      "Zwei Figuren sehen fast gleich aus. Sie unterscheiden sich um einen Schritt (45 Grad) bei einem Arm. Zähle die Schritte nach.",
    ],
    erklaerung: "Die Tafel hat Reihen: In einer Reihe bleibt ein Arm gleich, der andere wandert Schritt für Schritt.",
    reiz: { art: "text", text: ziel },
    optionen,
    richtig: schluessel(zielPaar),
    tafel: "winker",
    tafelOffen: true,
    hinweis: "Suche den Buchstaben auf der Tafel und vergleiche beide Arme einzeln mit jeder Figur.",
  };
}

// ---------------------------------------------------------------------------
// ZC2 · F: Wo hat sich Nutrotto verwinkt?

const WOERTER_FEHLER = [
  "WIND", "ZEIT", "WELT", "YOGA", "TAXI", "HAUS", "VASE", "LUFT", "KOCH", "WAND", "NUSS", "JAHR", "QUIZ", "TEXT", "HEXE", "PFAD",
  "CODE", "BYTE", "ZAHL", "JUNI", "POST", "PUMA", "PILZ", "FUCHS", "WACHS", "VOGEL", "PIXEL", "PANDA", "QUARK",
];

const RAHMEN_FEHLER = [
  (w: string) => `Nutrotto wollte ${w} winken, aber eine Figur ist verrutscht.`,
  (w: string) => `Nutrotto winkt das Wort ${w}, aber eine Figur ging daneben.`,
  (w: string) => `Nutrotto hat ${w} gewinkt, aber nicht jede Figur sitzt.`,
];

/** ZC2 · F: In einer Folge von Winkerfiguren ist genau eine verrutscht oder mit vertauschten Armen gezeigt. */
export function zc2WinkerFehler(seed: number): AufgabeF {
  const z = zufall(seed);
  const wort = z.pick(WOERTER_FEHLER);
  const buchstaben = wort.split("");
  const vertauscht = z.next() < 0.5;
  // Vertauschen geht nur bei Buchstaben mit zwei verschiedenen Armen
  const moeglich = buchstaben.map((_, i) => i).filter((i) => !vertauscht || WINKER[buchstaben[i]][0] !== WINKER[buchstaben[i]][1]);
  const index = z.pick(moeglich);
  const soll = WINKER[buchstaben[index]];
  const zeigt: Winkerpaar = vertauscht
    ? [soll[1], soll[0]]
    : z.next() < 0.5
      ? [schritt(soll[0], z.pick([-1, 1])), soll[1]]
      : [soll[0], schritt(soll[1], z.pick([-1, 1]))];
  const winker = buchstaben.map((b, i) => (i === index ? zeigt : WINKER[b]));
  const gezeigt = winkerBuchstabe(zeigt[0], zeigt[1]);
  const tokens = winker.map((p) => winkerBuchstabe(p[0], p[1]) ?? "?");
  const fehlerCode = vertauscht ? "winker-arme-vertauscht" : "winker-arm-versetzt";
  const was = vertauscht
    ? "Die Arme sind vertauscht."
    : zeigt[0] !== soll[0]
      ? "Der Arm links im Bild steht einen Schritt daneben."
      : "Der Arm rechts im Bild steht einen Schritt daneben.";
  return {
    id: "zc2-winker-fehler",
    seed,
    format: "F",
    art: "sequenz",
    station: "Zeichencodes",
    kompetenz: "ZC2",
    titel: "Wo hat sich Nutrotto verwinkt?",
    auftrag: `${z.pick(RAHMEN_FEHLER)(wort)} Welche Figur passt nicht?`,
    regel: { titel: "So geht es:", schritte: ["Über jeder Figur steht der Buchstabe, der gemeint ist."] },
    tipps: [
      "Lies jede Figur mit der Tafel und vergleiche sie mit dem Buchstaben, der darüber steht.",
      "Es ist nur eine Figur falsch. Geh von links nach rechts.",
      "Bei der falschen Figur steht ein Arm einen Schritt (45 Grad) daneben, oder beide Arme sind vertauscht.",
    ],
    erklaerung: `${gezeigt ? `Gezeigt wird ein ${gezeigt}.` : "Gezeigt wird eine Stellung, die es auf der Tafel nicht gibt."} ${was}`,
    tokens,
    richtig: buchstaben,
    winker,
    fehlerIndex: index,
    fehlerCode,
    tafel: "winker",
    tafelOffen: true,
  };
}

// ---------------------------------------------------------------------------
// ZC2 · T: Zwei Wörter winken

/** Zwei-Wort-Sätze, höchstens 8 Buchstaben, jeder mit mindestens einem Buchstaben aus H bis Z */
export const WINKER_SAETZE: readonly (readonly [string, string])[] = [
  ["TOR", "AUF"], ["ZU", "HAUS"], ["WIR", "ESSEN"], ["KOMM", "HER"], ["ICH", "BIN"], ["HILF", "MIR"], ["GEH", "WEG"], ["RUF", "MICH"],
  ["KOMM", "MIT"], ["ICH", "KOMM"], ["BIS", "BALD"], ["ALLES", "GUT"], ["NICHT", "WEG"], ["WIR", "GEHEN"], ["LOS", "JETZT"], ["SEE", "ZU"],
  ["HALT", "STOP"], ["ZUM", "TOR"],
];

const RAHMEN_SATZ = [
  "Nutrotto winkt dir zwei Wörter.",
  "Vom Gipfel winkt Nutrotto dir zwei Wörter.",
  "Nutrotto sendet dir zwei Wörter hintereinander.",
];

/** ZC2 · T: Zwei Wörter lesen, getrennt durch die Pause (beide Arme unten). */
export function zc2WinkerSatz(seed: number): AufgabeT {
  const z = zufall(seed);
  const [w1, w2] = z.pick(WINKER_SAETZE);
  const folge: Winkerpaar[] = [...w1.split("").map((b) => WINKER[b]), [0, 0], ...w2.split("").map((b) => WINKER[b])];
  return {
    id: "zc2-winker-satz",
    seed,
    format: "T",
    station: "Zeichencodes",
    kompetenz: "ZC2",
    titel: "Zwei Wörter winken",
    auftrag: `${z.pick(RAHMEN_SATZ)} Lies die Figuren und tippe beide Wörter.`,
    regel: { titel: "So trennt die Pause die Wörter:", schritte: ["Zwischen den Wörtern steht Nutrotto still, beide Arme unten.", "Das ist die Pause, wie die Lücke im Morsecode."] },
    tipps: [
      "Die Figur mit beiden Armen unten ist die Pause. Sie ist kein Buchstabe.",
      "Lies erst das erste Wort, dann das zweite.",
      WINKER_REIHEN_TIPP,
    ],
    erklaerung: "Die Figur mit beiden Armen gerade nach unten ist die Pause. Sie trennt die zwei Wörter.",
    reiz: [{ art: "winker", folge }],
    eingabe: { label: "Die zwei Wörter", platzhalter: "", art: "text" },
    erwartet: [w1 + w2],
    tafel: "winker",
    tafelOffen: false,
  };
}

// ---------------------------------------------------------------------------
// ZC2 · S: Die Bergzeichen (eine fremde Zeichentafel)

/** Paare, die kein Buchstabe der Tafel sind; die Ruhestellung bleibt der Pause vorbehalten */
const BERG_PAARE: readonly Winkerpaar[] = ([0, 1, 2, 3, 4, 5, 6, 7] as const).flatMap((l) =>
  ([0, 1, 2, 3, 4, 5, 6, 7] as const)
    .filter((r) => winkerBuchstabe(l, r) === undefined && !(l === 0 && r === 0))
    .map((r): Winkerpaar => [l, r]),
);

const BERG_BEDEUTUNGEN = ["Ja", "Nein", "Hilfe", "Komm", "Halt", "Wasser", "Essen", "Gefahr", "Alles gut", "Weiter"];

const NOMEN = new Set(["Hilfe", "Wasser", "Essen", "Gefahr"]);
const kleinAnfang = (s: string): string => (NOMEN.has(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
const meldung = (a: string, b: string): string => `${a}, ${kleinAnfang(b)}`;

const RAHMEN_BERG = [
  "Nutrotto und sein Freund haben sechs Bergzeichen ausgemacht.",
  "Für die Bergtour haben Nutrotto und seine Freunde sechs Zeichen verabredet.",
  "Auf dem Berg ist es zu laut. Nutrotto und sein Freund haben sechs Zeichen ausgemacht.",
];

/** Zwei Zeichen der Tafel als Meldung (a, b) oder die Alternativen dazu, alle verschieden */
function bergOptionen(z: Zufall, bedeutungen: readonly string[], a: string, b: string): { text: string; hinweis?: string; fehlercode?: string }[] | undefined {
  const andere = (ohne: readonly string[]) => bedeutungen.filter((x) => !ohne.includes(x));
  const richtig = meldung(a, b);
  const belegt = new Set([richtig]);
  const ergebnis: { text: string; hinweis?: string; fehlercode?: string }[] = [{ text: richtig }];
  const fuege = (text: string, hinweis: string, fehlercode: string): boolean => {
    if (belegt.has(text)) return false;
    belegt.add(text);
    ergebnis.push({ text, hinweis, fehlercode });
    return true;
  };
  fuege(meldung(b, a), "Die beiden Zeichen stimmen, aber die Reihenfolge ist vertauscht. Lies zuerst Figur 1, dann Figur 2.", "bergzeichen-reihenfolge");
  const ersatzErstes = z.pick(andere([a, b]));
  const ersatzZweites = z.pick(andere([a, b]));
  if (z.next() < 0.5) fuege(meldung(ersatzErstes, b), "Das erste Zeichen stimmt nicht. Suche Figur 1 noch einmal in der Zeichentafel.", "bergzeichen-zeichen");
  else fuege(meldung(a, ersatzZweites), "Das zweite Zeichen stimmt nicht. Suche Figur 2 noch einmal in der Zeichentafel.", "bergzeichen-zeichen");
  for (let versuch = 0; ergebnis.length < 4 && versuch < 40; versuch++) {
    const x = z.pick(andere([a, b]));
    const y = z.pick(andere([a, b, x]));
    fuege(meldung(x, y), "Beide Zeichen stimmen nicht. Suche jede Figur einzeln in der Zeichentafel.", "bergzeichen-zeichen");
  }
  return ergebnis.length === 4 ? ergebnis : undefined;
}

/** ZC2 · S: Eine Meldung mit einer neuen Zeichentafel (sechs Bergzeichen, in jeder Aufgabe anders belegt) lesen. */
export function zc2WinkerBergzeichen(seed: number): AufgabeS {
  const z = zufall(seed);
  const paare = z.auswahl(BERG_PAARE, 6);
  const bedeutungen = z.auswahl(BERG_BEDEUTUNGEN, 6);
  const tafel = paare.map((p, i) => ({ paar: p, text: bedeutungen[i] }));
  const gewaehlt = z.auswahl(tafel, 2);
  const [ersterEintrag, zweiterEintrag] = gewaehlt;
  const optionenRoh = bergOptionen(z, bedeutungen, ersterEintrag.text, zweiterEintrag.text);
  if (!optionenRoh) throw new Error("zc2-winker-bergzeichen: keine vier Antworten");
  const richtigText = meldung(ersterEintrag.text, zweiterEintrag.text);
  const optionen = z.mischen(optionenRoh).map((o, i) => ({
    id: `o${i}`,
    anzeige: { art: "text" as const, text: o.text },
    text: o.text,
    ...(o.hinweis ? { hinweis: o.hinweis, fehlercode: o.fehlercode } : {}),
  }));
  return {
    id: "zc2-winker-bergzeichen",
    seed,
    format: "S",
    station: "Zeichencodes",
    kompetenz: "ZC2",
    titel: "Die Bergzeichen",
    auftrag: `${z.pick(RAHMEN_BERG)} Die Zeichentafel steht unten. Nutrotto winkt zwei Zeichen. Was meldet er?`,
    tipps: [
      "Das ist eine neue Tafel. Suche jede Figur in der Zeichentafel unten.",
      "Lies zuerst das erste Zeichen, dann das zweite. Die Reihenfolge zählt.",
      "Zwei Antworten haben dieselben Wörter. Achte darauf, welches Wort zuerst kommt.",
    ],
    erklaerung: "Winken ist eine Kodierung. Wer die Tafel hat, kann mitlesen. Nutrotto und sein Freund haben sie vorher ausgemacht.",
    reiz: { art: "winker", folge: [ersterEintrag.paar, zweiterEintrag.paar] },
    optionen,
    richtig: optionen.find((o) => o.text === richtigText)!.id,
    tabelle: z.mischen(tafel).map((t) => ({ anzeige: { art: "winker" as const, folge: [t.paar] as const }, text: t.text })),
    hinweis: "Suche jede Figur in der Zeichentafel unten und achte auf die Reihenfolge.",
  };
}

export const WINKER3_EINTRAEGE: readonly Katalogeintrag[] = [
  { id: "zc1-winker-figur-waehlen", format: "S", kompetenz: "ZC1", station: "Zeichencodes", titel: "Welche Figur zeigt das?", generator: zc1WinkerFigurWaehlen, reihenfolge: 1 },
  { id: "zc2-winker-satz", format: "T", kompetenz: "ZC2", station: "Zeichencodes", titel: "Zwei Wörter winken", generator: zc2WinkerSatz },
  { id: "zc2-winker-bergzeichen", format: "S", kompetenz: "ZC2", station: "Zeichencodes", titel: "Die Bergzeichen", generator: zc2WinkerBergzeichen, reihenfolge: 5.5 },
  { id: "zc2-winker-fehler", format: "F", kompetenz: "ZC2", station: "Zeichencodes", titel: "Wo hat sich Nutrotto verwinkt?", generator: zc2WinkerFehler },
];
