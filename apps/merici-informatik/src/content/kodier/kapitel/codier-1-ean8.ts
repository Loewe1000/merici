/**
 * Ergänzung zu codier-1-13 „Strichcodes und QR-Codes“: der Strichcode EAN-8 als Striche (Plan Weitere Kodierungen, Posten P06,
 * Kurs EP-if3). Die Übungen zur Prüfziffer selbst (berechnen, Lesefehler finden) stehen schon in codier-1-kodierungen-neu.ts;
 * hier kommt dazu, was dort fehlt:
 * - codier-ean8-block (S): einen Block aus 7 Modulen lesen (Ziffer wählen) oder schreiben (Block wählen), links L-Code, rechts R-Code.
 * - codier-ean8-dekodieren (T): einen ganzen Strichcode mit 67 Modulen ohne Ziffern darunter in die acht Ziffern übersetzen.
 * - codier-ean8-tippfehler (S): Welche vertippte Fassung einer gültigen Nummer besteht die Prüfung trotzdem?
 * Dazu `ean8Hinweis`: die Rückmeldung je Block beim Dekodieren und die Denkfehler beim Berechnen der Prüfziffer
 * (codier-ean8-berechnen: ohne Gewichte, mit 1 begonnen, Endziffer der Summe statt Ergänzung, 10 statt 0).
 *
 * Fachlich (Unterrichtsvorlage ean-bausteine.typ): 67 Module, schwarz 1, weiß 0. Start 101, vier Ziffern mit je 7 Modulen im
 * L-Code, Mitte 01010, vier Ziffern im R-Code (jedes Bit des L-Codes umgedreht), Ende 101. Prüfziffer: die ersten sieben Ziffern
 * abwechselnd mal 3 und mal 1 (links mit 3), Summe, Ergänzung bis zum nächsten Vielfachen von 10. Alle Nummern rechnet der
 * Generator selbst aus; keine Prüfziffer steht fest im Text.
 */
import type { Anzeige, AufgabeS, AufgabeT, Pruefung } from "../aufgaben";
import { zufall, type Zufall } from "../zufall";
import { kopf } from "./hilfen";

const ORT_EAN = "codier-1-13";

export const EAN_BLOCK_ID = "codier-ean8-block";
export const EAN_DEKODIEREN_ID = "codier-ean8-dekodieren";
export const EAN_TIPPFEHLER_ID = "codier-ean8-tippfehler";
/** Übung aus codier-1-kodierungen-neu.ts, deren Rückmeldung `ean8Hinweis` verbessert */
const EAN_BERECHNEN_ID = "codier-ean8-berechnen";

// ---------------------------------------------------------------------------------------------------------------------
// Kodierung und Prüfziffer

/** L-Code der Ziffern 0 bis 9 (linke Hälfte) */
export const EAN_L: readonly string[] = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
/** R-Code (rechte Hälfte): jedes Bit des L-Codes umgedreht */
export const EAN_R: readonly string[] = EAN_L.map((c) => [...c].map((b) => (b === "1" ? "0" : "1")).join(""));
export const EAN_START = "101";
export const EAN_MITTE = "01010";
export const EAN_ENDE = "101";

/** Gewichte der ersten sieben Ziffern */
export const EAN8_GEWICHTE = [3, 1, 3, 1, 3, 1, 3] as const;

const summeVon = (liste: readonly number[]): number => liste.reduce((s, x) => s + x, 0);
/** Summe der Produkte der ersten sieben Ziffern */
export const ean8Summe = (d: readonly number[]): number => summeVon(d.slice(0, 7).map((x, i) => x * EAN8_GEWICHTE[i]));
/** Prüfziffer: Ergänzung der Summe bis zum nächsten Vielfachen von 10 (Summe schon ein Vielfaches: 0) */
export const ean8Pruefziffer = (d: readonly number[]): number => (10 - (ean8Summe(d) % 10)) % 10;
/** Besteht eine achtstellige Nummer die Prüfung? */
export const ean8Gueltig = (n: readonly number[]): boolean => n.length === 8 && n.every((x) => Number.isInteger(x) && x >= 0 && x <= 9) && ean8Pruefziffer(n) === n[7];

/** Die 67 Module einer EAN-8 */
export function ean8Module(n: readonly number[]): string {
  return EAN_START + n.slice(0, 4).map((x) => EAN_L[x]).join("") + EAN_MITTE + n.slice(4, 8).map((x) => EAN_R[x]).join("") + EAN_ENDE;
}

/** Aus 67 Modulen die acht Ziffern lesen (null, wenn ein Block in seiner Tabelle fehlt) */
export function ean8Lesen(module: string): number[] | null {
  if (module.length !== 67 || !module.startsWith(EAN_START) || !module.endsWith(EAN_ENDE) || module.slice(31, 36) !== EAN_MITTE) return null;
  const ziffern: number[] = [];
  for (let i = 0; i < 8; i++) {
    const start = i < 4 ? 3 + 7 * i : 36 + 7 * (i - 4);
    const x = (i < 4 ? EAN_L : EAN_R).indexOf(module.slice(start, start + 7));
    if (x < 0) return null;
    ziffern.push(x);
  }
  return ziffern;
}

const abstand = (a: string, b: string): number => [...a].filter((c, i) => c !== b[i]).length;
const ziffernText = (n: readonly number[]): string => n.join("");
/** Zur besseren Lesbarkeit in zwei Vierergruppen: „9638 5074“ */
const nummerText = (n: readonly number[]): string => `${n.slice(0, 4).join("")} ${n.slice(4).join("")}`;
const zufallsNummer = (z: Zufall): number[] => {
  const d = Array.from({ length: 7 }, () => z.int(0, 9));
  return [...d, ean8Pruefziffer(d)];
};

const strichcode = (module: string): Anzeige => ({ art: "strichcode", module });
const tafelEan = { tafel: "ean8", tafelOffen: true } as const;

type Opt = { text: string; anzeige?: Anzeige; richtig: true } | { text: string; anzeige?: Anzeige; richtig?: false; hinweis: string; fehlercode: string };

/** Optionen mischen und ids vergeben (genau eine richtig) */
function waehlen(z: Zufall, liste: readonly Opt[]): Pick<AufgabeS, "optionen" | "richtig"> {
  const gemischt = z.mischen(liste);
  const optionen = gemischt.map((o, i) => ({
    id: `o${i}`,
    anzeige: o.anzeige ?? ({ art: "text", text: o.text } as Anzeige),
    text: o.text,
    ...(o.richtig ? {} : { hinweis: o.hinweis, fehlercode: o.fehlercode }),
  }));
  return { optionen, richtig: optionen[gemischt.findIndex((o) => o.richtig)].id };
}

// ---------------------------------------------------------------------------------------------------------------------
// codier-ean8-block

/** Ziffern, deren Block (in derselben Tabelle) sich in genau zwei Modulen unterscheidet: ein Balken um ein Modul verschoben */
const nachbarn = (x: number): number[] => EAN_L.map((_, e) => e).filter((e) => e !== x && abstand(EAN_L[e], EAN_L[x]) === 2);

const BLOCK_REGEL = {
  titel: "So hängen Ziffer und Block zusammen",
  schritte: [
    "Jede Ziffer ist ein Block aus 7 Modulen. Ein schwarzes Modul ist 1, ein weißes 0.",
    "In der linken Hälfte gilt der L-Code, in der rechten Hälfte der R-Code.",
    "Der R-Code ist der L-Code mit jedem Bit umgedreht.",
  ],
};

/** S: Einen Block aus 7 Modulen lesen (welche Ziffer?) oder schreiben (welcher Block?) */
export function codierEan8Block(seed: number): AufgabeS {
  const z = zufall(seed);
  const links = z.next() < 0.5;
  const lesen = z.next() < 0.6;
  const x = z.int(0, 9);
  const tabelle = links ? EAN_L : EAN_R;
  const andere = links ? EAN_R : EAN_L;
  const seite = links ? "linken" : "rechten";
  const code = links ? "L-Code" : "R-Code";
  const basis = {
    id: EAN_BLOCK_ID,
    seed,
    format: "S" as const,
    ...kopf(ORT_EAN),
    titel: "Strichcode-Block lesen und schreiben",
    regel: BLOCK_REGEL,
    erklaerung: `Die Ziffer ${x} hat im L-Code den Block ${EAN_L[x]}, im R-Code den Block ${EAN_R[x]}. In der ${seite} Hälfte gilt der ${code}, also ${tabelle[x]}.`,
    ...tafelEan,
  };
  const nb = z.mischen(nachbarn(x));
  if (lesen) {
    const falsch: Opt[] = nb.slice(0, 2).map((e) => ({
      text: String(e),
      hinweis: `Zum Block der Ziffer ${e} fehlt nicht viel: Ein Balken ist dort ein Modul breiter, schmaler oder verschoben. Zähle die Module einzeln von links.`,
      fehlercode: "ean-modul-verlesen",
    }));
    const verrutscht = z.mischen([x - 1, x + 1].filter((e) => e >= 0 && e <= 9 && !falsch.some((o) => o.text === String(e))));
    for (const e of verrutscht) {
      if (falsch.length >= 3) break;
      falsch.push({ text: String(e), hinweis: "Du bist in der Tabelle eine Zeile verrutscht. Die Ziffer steht in derselben Zeile wie das Muster.", fehlercode: "ean-zeile-verrutscht" });
    }
    // Reicht das nicht für drei falsche Antworten, kommt eine weitere Ziffer mit kleinem Abstand dazu
    for (const e of [...EAN_L.keys()].filter((e) => e !== x).sort((a, b) => abstand(EAN_L[a], EAN_L[x]) - abstand(EAN_L[b], EAN_L[x]))) {
      if (falsch.length >= 3) break;
      if (falsch.some((o) => o.text === String(e))) continue;
      falsch.push({ text: String(e), hinweis: `Vergleiche das Muster Modul für Modul mit der Spalte ${code} der Tabelle.`, fehlercode: "ean-modul-verlesen" });
    }
    return {
      ...basis,
      auftrag: `Dieser Block steht in der ${seite} Hälfte einer EAN-8. Welche Ziffer ist es?`,
      tipps: [
        "Schreibe zuerst die 7 Module als Bits auf: schwarz 1, weiß 0.",
        `Der Block steht ${links ? "links" : "rechts"}. Suche die Bits in der Spalte ${code}.`,
        `Der Block beginnt mit ${tabelle[x].slice(0, 3)}. Suche in der Spalte ${code} die Zeilen, die so anfangen.`,
      ],
      reiz: strichcode(tabelle[x]),
      ...waehlen(z, [{ text: String(x), richtig: true }, ...falsch]),
      hinweis: `Lies die Bits und suche sie in der Spalte ${code}.`,
    };
  }
  // Schreiben: Welcher Block gehört zur Ziffer?
  const gespiegelt = [...tabelle[x]].reverse().join("");
  const falsch: Opt[] = [
    {
      text: andere[x],
      anzeige: strichcode(andere[x]),
      hinweis: `Das ist der Block aus der Spalte ${links ? "R-Code" : "L-Code"}. In der ${seite} Hälfte gilt der ${code}.`,
      fehlercode: links ? "ean-r-statt-l" : "ean-l-statt-r",
    },
    {
      text: tabelle[nb[0]],
      anzeige: strichcode(tabelle[nb[0]]),
      hinweis: `Dieser Block ist die Ziffer ${nb[0]}. Vergleiche Modul für Modul mit der Zeile ${x} der Tabelle.`,
      fehlercode: "ean-modul-verlesen",
    },
  ];
  const dritter = !falsch.some((o) => o.text === gespiegelt) && gespiegelt !== tabelle[x] ? gespiegelt : tabelle[nb[1] ?? (x + 1) % 10];
  falsch.push(
    dritter === gespiegelt
      ? { text: gespiegelt, anzeige: strichcode(gespiegelt), hinweis: "Dieser Block ist von rechts nach links geschrieben. Die Module stehen von links nach rechts.", fehlercode: "ean-gespiegelt" }
      : { text: dritter, anzeige: strichcode(dritter), hinweis: `Dieser Block gehört zu einer anderen Ziffer. Vergleiche Modul für Modul mit der Zeile ${x} der Tabelle.`, fehlercode: "ean-modul-verlesen" },
  );
  return {
    ...basis,
    auftrag: `Nutrotto kodiert die Ziffer ${x} in der ${seite} Hälfte einer EAN-8. Welcher Block ist richtig?`,
    tipps: [
      `Suche die Zeile ${x} in der Tabelle.`,
      `Die Ziffer steht ${links ? "links" : "rechts"}. Nimm die Spalte ${code}.`,
      `Der richtige Block beginnt mit ${tabelle[x].slice(0, 2)}. Eine 1 ist ein schwarzes Modul.`,
    ],
    reiz: { art: "text", text: `Ziffer ${x}, ${links ? "linke" : "rechte"} Hälfte` },
    ...waehlen(z, [{ text: tabelle[x], anzeige: strichcode(tabelle[x]), richtig: true }, ...falsch]),
    hinweis: `Nimm in der ${seite} Hälfte die Spalte ${code}.`,
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// codier-ean8-dekodieren

/** T: Einen ganzen Strichcode mit 67 Modulen dekodieren */
export function codierEan8Dekodieren(seed: number): AufgabeT {
  const z = zufall(seed);
  const n = zufallsNummer(z);
  const module = ean8Module(n);
  return {
    id: EAN_DEKODIEREN_ID,
    seed,
    format: "T",
    ...kopf(ORT_EAN),
    titel: "Einen EAN-8-Strichcode dekodieren",
    auftrag: "Unter diesem Strichcode fehlen die Ziffern. Dekodiere ihn mit der Tabelle und tippe die acht Ziffern.",
    regel: {
      titel: "So ist eine EAN-8 aufgebaut",
      schritte: [
        "Von links: Start 101, vier Ziffern im L-Code, Mitte 01010, vier Ziffern im R-Code, Ende 101.",
        "Jede Ziffer ist ein Block aus 7 Modulen. Schwarz ist 1, weiß ist 0.",
        "Zusammen sind es 3 + 28 + 5 + 28 + 3 = 67 Module.",
      ],
    },
    tipps: [
      "Die längeren Striche am Anfang, in der Mitte und am Ende sind Start, Mitte und Ende. Dazwischen stehen je vier Blöcke.",
      "Lies jeden Block als 7 Bits. Links suchst du in der Spalte L-Code, rechts in der Spalte R-Code.",
      `Der erste Block ist ${module.slice(3, 10)}. Kontrolliere am Ende mit der Prüfziffer, ob alles zusammenpasst.`,
    ],
    erklaerung: `Die Blöcke:\nlinks ${n.slice(0, 4).map((x) => `${EAN_L[x]} = ${x}`).join(", ")}\nrechts ${n.slice(4).map((x) => `${EAN_R[x]} = ${x}`).join(", ")}\nDie Nummer ist ${ziffernText(n)}. Die Prüfziffer ${n[7]} passt: Die Summe der Produkte ist ${ean8Summe(n)}.`,
    reiz: [strichcode(module)],
    eingabe: { label: "Die acht Ziffern", platzhalter: "8 Ziffern", art: "text" },
    erwartet: [ziffernText(n)],
    ...tafelEan,
    hinweis: "Lies Block für Block, links mit dem L-Code und rechts mit dem R-Code.",
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// codier-ean8-tippfehler

type Fehler = { n: number[]; art: "uebersprung" | "nachbar5" | "einzeln" | "nachbar" | "zwei" };

const tausche = (n: readonly number[], i: number, j: number): number[] => {
  const k = [...n];
  [k[i], k[j]] = [k[j], k[i]];
  return k;
};

/** Fassungen, die die Prüfung bestehen: zwei Ziffern mit einer dazwischen getauscht, oder Nachbarn mit Abstand 5 getauscht */
function unbemerkt(n: readonly number[]): Fehler[] {
  const liste: Fehler[] = [];
  for (let i = 0; i + 2 < 8; i++) if (n[i] !== n[i + 2]) liste.push({ n: tausche(n, i, i + 2), art: "uebersprung" });
  for (let i = 0; i + 1 < 8; i++) if (Math.abs(n[i] - n[i + 1]) === 5) liste.push({ n: tausche(n, i, i + 1), art: "nachbar5" });
  return liste;
}

/** Eine bemerkte Fassung der gewünschten Art (null, wenn es keine gibt) */
function bemerkt(z: Zufall, n: readonly number[], art: "einzeln" | "nachbar" | "zwei"): Fehler | null {
  for (let versuch = 0; versuch < 40; versuch++) {
    let k: number[];
    if (art === "einzeln") {
      k = [...n];
      const i = z.int(0, 7);
      k[i] = (k[i] + z.int(1, 9)) % 10;
    } else if (art === "nachbar") {
      const kandidaten = [...Array(7).keys()].filter((i) => n[i] !== n[i + 1] && Math.abs(n[i] - n[i + 1]) !== 5);
      if (kandidaten.length === 0) return null;
      const i = z.pick(kandidaten);
      k = tausche(n, i, i + 1);
    } else {
      k = [...n];
      const [i, j] = z.auswahl([...Array(8).keys()], 2);
      k[i] = (k[i] + z.int(1, 9)) % 10;
      k[j] = (k[j] + z.int(1, 9)) % 10;
    }
    if (!ean8Gueltig(k)) return { n: k, art };
  }
  return null;
}

const FEHLER_HINWEIS: Record<"einzeln" | "nachbar" | "zwei", string> = {
  einzeln: "Hier ist eine einzelne Ziffer anders. Das bemerkt die Prüfziffer immer: Die Summe der Produkte endet dann nicht mehr auf 0.",
  nachbar: "Hier sind zwei Nachbarn getauscht. Die beiden haben verschiedene Gewichte (3 und 1), darum ändert sich die Summe. Das fällt auf, außer die Ziffern liegen 5 auseinander.",
  zwei: "Hier sind zwei Ziffern anders. Rechne nach: Die Summe der Produkte endet dann nicht mehr auf 0, die Prüfung fällt auf.",
};

/** S: Eine gültige Nummer, vier vertippte Fassungen; genau eine besteht die Prüfung */
export function codierEan8Tippfehler(seed: number): AufgabeS {
  const z = zufall(seed);
  // Eine Nummer, bei der es einen unbemerkten Fehler und genug bemerkte Fehler gibt (fast immer schon die erste)
  let n = zufallsNummer(z);
  let still = unbemerkt(n);
  let falsche: Fehler[] = [];
  for (let versuch = 0; versuch < 50; versuch++) {
    // Nachbartausch mit Abstand 5 ist seltener möglich: Wenn es ihn gibt, kommt er in etwa einem Drittel der Fälle dran
    const mit5 = still.filter((f) => f.art === "nachbar5");
    const wahl = mit5.length > 0 && z.next() < 0.35 ? z.pick(mit5) : z.pick(still.filter((f) => f.art === "uebersprung").length ? still.filter((f) => f.art === "uebersprung") : still);
    still = wahl ? [wahl] : [];
    falsche = (["einzeln", "nachbar", "zwei"] as const).map((art) => bemerkt(z, n, art)).filter((f): f is Fehler => f !== null);
    const texte = new Set([ziffernText(n), ...still.map((f) => ziffernText(f.n)), ...falsche.map((f) => ziffernText(f.n))]);
    if (still.length === 1 && falsche.length === 3 && texte.size === 5) break;
    n = zufallsNummer(z);
    still = unbemerkt(n);
  }
  const richtig = still[0];
  const auchUeber = richtig.art === "uebersprung";
  return {
    id: EAN_TIPPFEHLER_ID,
    seed,
    format: "S",
    ...kopf(ORT_EAN),
    titel: "Welcher Tippfehler fällt nicht auf?",
    auftrag: `Die EAN-8 ${ziffernText(n)} wurde viermal vertippt. Welche Fassung besteht die EAN-Prüfung trotzdem?`,
    regel: {
      titel: "So prüfst du eine EAN-8",
      schritte: [
        "Multipliziere die acht Ziffern von links mit 3, 1, 3, 1, 3, 1, 3, 1.",
        "Addiere alle Produkte.",
        "Endet die Summe auf 0, besteht die Nummer die Prüfung.",
      ],
    },
    tipps: [
      "Vergleiche jede Fassung mit der richtigen Nummer: Welche Ziffern sind anders?",
      "Eine einzelne andere Ziffer fällt immer auf. Achte auf Fassungen, in denen zwei Ziffern getauscht sind.",
      "Werden zwei Ziffern mit demselben Gewicht getauscht, bleibt die Summe gleich. Bei Nachbarn ändert sie sich um 2 mal ihren Abstand.",
    ],
    erklaerung: auchUeber
      ? `In ${ziffernText(richtig.n)} sind zwei Ziffern mit einer Ziffer dazwischen getauscht. Beide haben dasselbe Gewicht, die Summe bleibt gleich. Solche Tauschfehler bemerkt die EAN-Prüfziffer nie.`
      : `In ${ziffernText(richtig.n)} sind zwei Nachbarn getauscht, die 5 auseinanderliegen. Die Summe ändert sich um 2 mal 5 = 10 und endet weiter auf 0. Nur diese Dreher bemerkt die Prüfziffer nicht.`,
    reiz: { art: "text", text: `Richtige Nummer: ${nummerText(n)}` },
    ...waehlen(z, [
      { text: nummerText(richtig.n), richtig: true },
      ...falsche.map((f): Opt => ({ text: nummerText(f.n), hinweis: FEHLER_HINWEIS[f.art as "einzeln" | "nachbar" | "zwei"], fehlercode: `ean-tippfehler-${f.art}` })),
    ]),
    hinweis: "Rechne für jede Fassung die Summe mit den Gewichten 3, 1, 3, 1, 3, 1, 3, 1 nach.",
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Rückmeldung der Eintippübungen

const nein = (fehlercode: string, hinweis: string): Pruefung => ({ richtig: false, fehlercode, hinweis });
const aufzaehlen = (liste: readonly number[]): string => (liste.length === 1 ? String(liste[0]) : `${liste.slice(0, -1).join(", ")} und ${liste[liste.length - 1]}`);

/**
 * Rückmeldung für `codier-ean8-dekodieren` (je Block) und `codier-ean8-berechnen` (Denkfehler bei der Prüfziffer); für alle
 * anderen Übungen `null`. Ob die Antwort richtig ist, entscheidet weiter `pruefeT`.
 */
export function ean8Hinweis(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung | null {
  if (a.id !== EAN_DEKODIEREN_ID && a.id !== EAN_BERECHNEN_ID) return null;
  if (basis.richtig || basis.fehlercode === "leer") return basis;
  const ist = String(eingabe ?? "").replace(/\s+/g, "");
  if (a.id === EAN_BERECHNEN_ID) {
    const reiz = a.reiz[0];
    const d = reiz?.art === "text" ? (reiz.text.match(/\d/g) ?? []).map(Number) : [];
    if (d.length !== 7 || !/^\d+$/.test(ist)) return basis;
    const zahl = Number(ist);
    const s = ean8Summe(d);
    const pz = ean8Pruefziffer(d);
    if (pz === 0 && zahl === 10) return nein("ean-zehn-statt-null", `Die Summe ist schon ein Vielfaches von 10. Dann fehlt nichts, und die Prüfziffer ist 0. Eine Prüfziffer hat immer nur eine Stelle.`);
    if (zahl === s) return nein("ean-summe-statt-pz", "Das ist die Summe der Produkte. Die Prüfziffer ist das, was bis zum nächsten Vielfachen von 10 fehlt.");
    if (zahl === s % 10) return nein("ean-endziffer-statt-ergaenzung", "Das ist die letzte Ziffer der Summe. Die Prüfziffer ergänzt die Summe bis zum nächsten Vielfachen von 10.");
    const quer = summeVon(d);
    if (zahl === (10 - (quer % 10)) % 10) return nein("ean-ohne-gewichte", "Du hast die Ziffern ohne Gewichte addiert. Bei der EAN-8 zählt jede zweite Ziffer dreifach: 3, 1, 3, 1, 3, 1, 3.");
    const mitEins = summeVon(d.map((x, i) => x * (i % 2 === 0 ? 1 : 3)));
    if (zahl === (10 - (mitEins % 10)) % 10) return nein("ean-gewichte-vertauscht", "Du hast links mit dem Gewicht 1 begonnen. Bei der EAN-8 zählt die erste Ziffer dreifach: 3, 1, 3, 1, 3, 1, 3.");
    return basis;
  }
  // Dekodieren
  const soll = String(a.erwartet[0] ?? "");
  if (!/^\d+$/.test(ist)) return nein("ean-nur-ziffern", "Tippe nur die acht Ziffern, ohne Buchstaben oder Zeichen.");
  if (ist.length !== 8) return nein("laenge-falsch", `Eine EAN-8 hat 8 Ziffern, du hast ${ist.length} getippt. Jeder der acht Blöcke ist eine Ziffer.`);
  if ([...ist].reverse().join("") === soll) return nein("ean-rueckwaerts", "Du hast die Ziffern in der falschen Reihenfolge. Lies den Strichcode von links nach rechts.");
  const falsch = [...Array(8).keys()].filter((i) => ist[i] !== soll[i]).map((i) => i + 1);
  const rechtsFalsch = falsch.filter((b) => b > 4);
  const nurRechts = rechtsFalsch.length === 4 && falsch.length === 4;
  const satz = `${8 - falsch.length} von 8 Ziffern stimmen. Sieh dir Block ${aufzaehlen(falsch)} noch einmal an.`;
  if (nurRechts) return nein("ean-rechts-l-code", `${satz} In der rechten Hälfte gilt der R-Code.`);
  const pruef = ean8Gueltig([...ist].map(Number)) ? "" : " Mit der Prüfziffer kannst du selbst kontrollieren, ob deine Ziffern zusammenpassen.";
  return nein("ean-block-falsch", `${satz}${pruef}`);
}
