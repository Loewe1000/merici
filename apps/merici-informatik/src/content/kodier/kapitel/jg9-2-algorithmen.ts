/**
 * Jahrgang 9, Kapitel 2 Algorithmen (Unterkapitel jg9-2-1 Grundbausteine benennen, jg9-2-2 Programme ausführen,
 * jg9-2-3 Programme überprüfen, jg9-2-4 Variablen und Wertzuweisung). Hilfen und ein Beispiel: hilfen.ts.
 *
 * Aufbau: Je Unterkapitel zuerst Erarbeitung (Info-Kasten, leichte Frage), dann geführt vor frei; die Reihenfolge steht in
 * JG9_2_EINTRAEGE am Ende. Programme erscheinen mit der Anzeige „programm“ (Blöcke oder Python, mit oder ohne Welt; Hilfen in
 * programmWelt.ts). Lösungen werden immer mit der Kurs-Engine berechnet (`laufe`, `laufeMitVariablen`), nie festgeschrieben.
 * Falsche Antworten sind echte Denkfehler (kleine Änderungen am richtigen Programm) und tragen Hinweis und Fehlercode.
 * Tests: server/tests/kodier-jg9-2.test.ts und kodier-programm-anzeige.test.ts.
 */
import type { Anzeige, AufgabeK, AufgabeO, AufgabeS, AufgabeT, AufgabeZ, Karte, KZelle } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import {
  aendere,
  blickText,
  feldText,
  gleichesFeld,
  karteFuerProgramm,
  laufe,
  laufeMitVariablen,
  linksDrehen,
  mutationen,
  programmBeschreibung,
  rechne,
  rechtsDrehen,
  sammeln,
  setze,
  setzeFeld,
  solange,
  vor,
  weltText,
  wenn,
  wertVon,
  wiederhole,
  zeichenAn,
  type Blick,
  type Feld,
  type Mutation,
} from "../programmWelt";
import type { Instruction, Program } from "@schule/kurse/src/course/engine.ts";
import { eintrag, kopf } from "./hilfen";

const ORT_BAUSTEINE = "jg9-2-1";
const ORT_AUSFUEHREN = "jg9-2-2";
const ORT_PRUEFEN = "jg9-2-3";
const ORT_VARIABLEN = "jg9-2-4";

type Baustein = "Anweisung" | "Wiederholung" | "Verzweigung";

interface Zeile {
  text: string;
  baustein: Baustein;
}

const BAUSTEIN_ERKLAERUNG: Record<Baustein, string> = {
  Anweisung: "Eine Anweisung ist ein einzelner Befehl. Sie wird einmal ausgeführt, wenn die Zeile an der Reihe ist.",
  Wiederholung: "Eine Wiederholung führt die eingerückten Zeilen darunter mehrfach aus.",
  Verzweigung: "Eine Verzweigung führt Zeilen nur aus, wenn eine Bedingung stimmt. Mit „sonst“ steht daneben, was sonst geschieht.",
};

const BAUSTEIN_TIPP3: Record<Baustein, string> = {
  Anweisung: "Die Zeile sagt nur, was Nutrotto tut. Sie prüft nichts und wiederholt nichts.",
  Wiederholung: "Die Zeile sagt, dass die eingerückten Zeilen darunter mehrfach ablaufen.",
  Verzweigung: "Die Zeile entscheidet, welche Zeilen ablaufen: nur wenn etwas stimmt, sonst nicht oder andere.",
};

/** Hinweis für eine falsch gewählte Antwort: Er stimmt für jede Zeile, die nicht von dieser Art ist */
const FALSCH_HINWEIS: Record<Baustein | "Variable", string> = {
  Anweisung: "Eine Anweisung ist ein einzelner Befehl, der einfach ausgeführt wird. Prüft oder wiederholt die markierte Zeile vielleicht etwas?",
  Wiederholung: "Eine Wiederholung lässt Zeilen mehrfach ablaufen. Die markierte Zeile wiederholt nichts.",
  Verzweigung: "Eine Verzweigung wählt mit einer Bedingung, was abläuft. Die markierte Zeile entscheidet nichts.",
  Variable: "Eine Variable speichert einen Wert unter einem Namen. In diesem Programm wird nichts gespeichert.",
};

const BEDINGUNGEN = ["der Weg frei ist", "vor dir ein Stein liegt", "du am Rand stehst", "eine Wand vor dir ist"] as const;

export const JG9_BAUSTEIN_ID = "jg9-baustein-benennen";

/** Pseudocode mit einer markierten Zeile: Welcher Grundbaustein ist es? */
export function jg9BausteinBenennen(seed: number): AufgabeS {
  const z = zufall(seed);
  const schritte = (): number => z.int(2, 9);
  const bedingung = z.pick(BEDINGUNGEN);
  const zeilen: Zeile[] = [
    { text: `gehe ${schritte()} Schritte`, baustein: "Anweisung" },
    { text: `wiederhole ${z.int(2, 6)} mal`, baustein: "Wiederholung" },
    { text: `  drehe dich nach ${z.pick(["rechts", "links"])}`, baustein: "Anweisung" },
    { text: `  gehe ${schritte()} Schritte`, baustein: "Anweisung" },
    { text: `wenn ${bedingung}`, baustein: "Verzweigung" },
    { text: `  ${z.pick(["hebe den Stein auf", "lege einen Stein ab", `gehe ${schritte()} Schritte`])}`, baustein: "Anweisung" },
    { text: "sonst", baustein: "Verzweigung" },
    { text: `  drehe dich nach ${z.pick(["rechts", "links"])}`, baustein: "Anweisung" },
  ];
  const markiert = z.int(0, zeilen.length - 1);
  const gesucht = zeilen[markiert].baustein;
  const erstesWort = zeilen[markiert].text.trim().split(" ")[0];
  const eingerueckt = zeilen[markiert].text.startsWith("  ");
  const antworten: (Baustein | "Variable")[] = ["Anweisung", "Wiederholung", "Verzweigung", "Variable"];
  const optionen = z.mischen(antworten).map((name, i) => ({ id: `o${i}`, name }));
  return {
    id: JG9_BAUSTEIN_ID,
    seed,
    format: "S",
    ...kopf(ORT_BAUSTEINE),
    titel: "Welcher Baustein ist die markierte Zeile?",
    auftrag: "Das Programm steuert Nutrotto. Eine Zeile ist markiert. Welcher Grundbaustein ist das?",
    info: {
      titel: "Die Grundbausteine von Programmen",
      absaetze: [
        "Eine Anweisung ist ein einzelner Befehl, zum Beispiel „gehe 3 Schritte“. Mehrere Anweisungen nacheinander heißen Sequenz: Sie laufen von oben nach unten.",
        "Eine Wiederholung (auch Schleife genannt) führt die eingerückten Zeilen mehrfach aus. Eine Verzweigung („wenn … sonst …“) wählt mit einer Bedingung, was geschieht.",
      ],
    },
    tipps: [
      "Wiederholungen beginnen mit „wiederhole“, Verzweigungen mit „wenn“. Eine einzelne Anweisung tut einfach etwas.",
      eingerueckt
        ? `Die markierte Zeile beginnt mit „${erstesWort}“ und steht eingerückt. Eingerückte Zeilen gehören zur Wiederholung oder Verzweigung darüber. Was tut die Zeile selbst: wiederholt sie etwas, entscheidet sie etwas, oder ist sie ein einzelner Befehl?`
        : `Die markierte Zeile beginnt mit „${erstesWort}“. Welcher Baustein beginnt so?`,
      BAUSTEIN_TIPP3[gesucht],
    ],
    erklaerung: `Die markierte Zeile gehört zu einer ${gesucht}. ${BAUSTEIN_ERKLAERUNG[gesucht]}${eingerueckt ? " Die Zeile steht in einer Wiederholung oder Verzweigung, wiederholt oder entscheidet selbst aber nichts. Die Zeile mit „wiederhole“ oder „wenn“ darüber ist der Baustein, der den Ablauf steuert." : ""}`,
    reiz: { art: "code", sprache: "pseudocode", text: zeilen.map((x) => x.text).join("\n"), markiert: [markiert + 1] },
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: { art: "text" as const, text: o.name },
      text: o.name,
      ...(o.name === gesucht ? {} : { hinweis: FALSCH_HINWEIS[o.name], fehlercode: "baustein-verwechselt" }),
    })),
    richtig: optionen.find((o) => o.name === gesucht)!.id,
  };
}

// ---------------------------------------------------------------------------
// Programme mit Welt (Anzeige „programm“, Hilfen in programmWelt.ts): Die Lösung wird immer mit der Kurs-Engine berechnet.

type Darstellung = "bloecke" | "python";

/** Blöcke oder Python (nur Darstellung, nicht im Fingerabdruck); Blöcke häufiger, weil das Kind sie aus dem Kurs kennt */
const darstellungWaehlen = (seed: number): Darstellung => zufall(seed ^ 0x5bd1e995).pick(["bloecke", "bloecke", "python"] as const);

/** Ein Weg von n Schritten: bis 2 einzeln, ab 3 als Wiederholung */
const gehe = (n: number): Program => (n >= 3 ? [wiederhole(n, vor())] : Array.from({ length: n }, () => vor()));

/** Ein kleines Programm aus Gehen, Drehen und Wiederholen, immer mit mindestens einer Drehung und einer Wiederholung */
function zufallsProgramm(z: Zufall): Program {
  const dreh = () => (z.next() < 0.5 ? linksDrehen() : rechtsDrehen());
  switch (z.int(0, 3)) {
    case 0:
      return [...gehe(z.int(3, 4)), dreh(), ...gehe(z.int(2, 3)), dreh(), ...gehe(z.int(1, 2))];
    case 1: {
      const d = z.next() < 0.5 ? rechtsDrehen : linksDrehen;
      return [wiederhole(z.int(2, 3), vor(), vor(), d())];
    }
    case 2:
      return [...gehe(z.int(2, 4)), wiederhole(2, dreh(), ...gehe(z.int(2, 3)))];
    default:
      return [dreh(), ...gehe(z.int(2, 3)), wiederhole(z.int(2, 3), vor(), dreh()), ...gehe(z.int(2, 3))];
  }
}

const ENDFELD_ID = "jg9-programm-endfeld";

/** Programm und Welt: Auf welchem Feld steht Nutrotto am Ende? (S mit Feldangaben) */
export function jg9ProgrammEndfeld(seed: number): AufgabeS {
  const z = zufall(seed);
  const blick = z.int(0, 3) as Blick;
  const programm = zufallsProgramm(z);
  const karte = karteFuerProgramm(programm, { blick, rand: 1, karotten: false });
  const lauf = laufe(karte, programm);
  if (lauf.fehler || gleichesFeld(lauf.ende, lauf.weg[0])) throw new Error(`${ENDFELD_ID}: Seed ${seed} ergibt kein brauchbares Programm`);
  // Falsche Antworten sind die Endfelder echter Denkfehler: ein Schritt zu viel oder zu wenig, Drehung vertauscht oder vergessen
  const fehlerFelder = new Map<string, { feld: Feld; mutation: Mutation }>();
  for (const m of z.mischen(mutationen(programm))) {
    const l = laufe(karte, m.programm);
    if (l.fehler || gleichesFeld(l.ende, lauf.ende) || fehlerFelder.has(feldText(l.ende))) continue;
    fehlerFelder.set(feldText(l.ende), { feld: l.ende, mutation: m });
  }
  const falsche = [...fehlerFelder.values()].slice(0, 3);
  // Reicht das nicht, kommen Nachbarfelder dazu (ein Zählfehler um eins)
  const breite = karte[0].length;
  const hoehe = karte.length;
  for (const [ds, dz] of z.mischen([[1, 0], [-1, 0], [0, 1], [0, -1]] as const)) {
    if (falsche.length >= 3) break;
    const f = { spalte: lauf.ende.spalte + ds, zeile: lauf.ende.zeile + dz };
    if (f.spalte < 1 || f.zeile < 1 || f.spalte > breite || f.zeile > hoehe || falsche.some((x) => gleichesFeld(x.feld, f))) continue;
    falsche.push({ feld: f, mutation: { programm, art: "zaehlfehler", hinweis: "Dieses Feld liegt neben dem richtigen. Zähle die Schritte noch einmal Feld für Feld." } });
  }
  const optionen = z.mischen([{ feld: lauf.ende, mutation: undefined }, ...falsche]).map((x, i) => ({ id: `o${i}`, ...x }));
  const richtig = optionen.find((o) => !o.mutation)!;
  return {
    id: ENDFELD_ID,
    seed,
    format: "S",
    ...kopf(ORT_AUSFUEHREN),
    titel: "Wo steht Nutrotto am Ende?",
    auftrag: "Nutrotto startet auf dem Feld mit dem Pfeil und führt das Programm aus. Auf welchem Feld steht er danach?",
    info: {
      titel: "So verfolgst du Nutrotto",
      absaetze: [
        "Ein Feld nennst du mit Spalte und Zeile. Beide zählst du ab 1: die Spalte von links, die Zeile von oben.",
        "„vorwärts“ geht ein Feld in die Richtung, in die Nutrotto schaut. „links drehen“ und „rechts drehen“ ändern nur die Blickrichtung, nicht das Feld.",
      ],
    },
    tipps: [
      "Gehe das Programm Befehl für Befehl durch und verfolge Nutrotto mit dem Finger auf der Welt.",
      "Achte bei jedem „vorwärts“ auf die Blickrichtung. Eine Wiederholung führt alle Befehle darin so oft aus, wie die Zahl sagt.",
      "Schreibe nach jedem Befehl Feld und Blickrichtung auf. Bei einer Wiederholung notierst du, wo Nutrotto nach einem Durchlauf steht, und rechnest dann weiter.",
    ],
    erklaerung: `Nutrotto startet auf ${feldText(lauf.weg[0])} und schaut ${blickText(blick)}. Nach ${lauf.befehle} ausgeführten Befehlen steht er auf ${feldText(lauf.ende)} und schaut ${lauf.blickText}. Drehungen ändern nur die Blickrichtung, die Schritte ändern das Feld.`,
    reiz: { art: "programm", programm, darstellung: darstellungWaehlen(seed), welt: { karte } },
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: { art: "text" as const, text: feldText(o.feld) },
      text: feldText(o.feld),
      ...(o.mutation ? { hinweis: `${o.mutation.hinweis} Verfolge Nutrotto noch einmal Befehl für Befehl.`, fehlercode: o.mutation.art } : {}),
    })),
    richtig: richtig.id,
  };
}

const KAROTTEN_ID = "jg9-programm-karotten";

/** Programm und Welt: Wie viele Karotten sammelt Nutrotto? (T mit Zahl) */
export function jg9ProgrammKarotten(seed: number): AufgabeT {
  const z = zufall(seed);
  const laenge = z.int(6, 8);
  const durchlaeufe = z.int(laenge - 2, laenge);
  // Karotten in der Reihe vor Nutrotto; mindestens eine liegt innerhalb der Durchläufe, bei weniger Durchläufen auch eine dahinter
  let auf: number[];
  do {
    auf = z.auswahl(Array.from({ length: laenge }, (_, i) => i + 1), z.int(3, 5)).sort((a, b) => a - b);
  } while (!auf.some((p) => p <= durchlaeufe) || (durchlaeufe < laenge && !auf.some((p) => p > durchlaeufe)));
  const startSpalte = z.int(0, 1);
  const breite = startSpalte + laenge + 1 + z.int(0, 1);
  const raster = Array.from({ length: 3 }, () => Array.from({ length: breite }, () => "."));
  for (const p of auf) raster[1][startSpalte + p] = "k";
  raster[1][startSpalte] = ">";
  // Karotten in den anderen Reihen sieht Nutrotto nie vor sich: Sie liegen nur dort und lenken ab
  const ablenker = z.auswahl(Array.from({ length: breite }, (_, i) => i), 2);
  ablenker.forEach((s, i) => (raster[i === 0 ? 0 : 2][s] = "k"));
  // quer oder hoch: ein Wurf entscheidet, ob die Reihe waagerecht oder senkrecht liegt
  const senkrecht = z.next() < 0.4;
  let karte = raster.map((r) => r.join(""));
  if (senkrecht) karte = Array.from({ length: breite }, (_, s) => karte.map((r) => r[s]).join("")).map((r) => r.replace(">", "v"));
  const programm: Program = [wiederhole(durchlaeufe, wenn("carrot", [sammeln()]), vor())];
  const lauf = laufe(karte, programm);
  if (lauf.fehler || lauf.karotten < 1 || lauf.karotten === lauf.karottenInWelt) throw new Error(`${KAROTTEN_ID}: Seed ${seed} ergibt keine brauchbare Welt`);
  return {
    id: KAROTTEN_ID,
    seed,
    format: "T",
    ...kopf(ORT_AUSFUEHREN),
    titel: "Wie viele Karotten sammelt Nutrotto?",
    auftrag: "Nutrotto führt das Programm aus. „wenn Karotte“ prüft das Feld direkt vor ihm. Wie viele Karotten sammelt er insgesamt?",
    tipps: [
      "Gehe das Programm durch. Wie oft läuft die Wiederholung, und was tut Nutrotto in jedem Durchlauf?",
      "In jedem Durchlauf prüft Nutrotto das Feld direkt vor sich. Liegt dort eine Karotte, sammelt er sie. Danach geht er ein Feld weiter. Karotten in anderen Reihen sieht er nicht.",
      `Nutrotto geht in ${durchlaeufe} Durchläufen ${durchlaeufe} Felder weit. Zähle nur die Karotten auf den Feldern, die er dabei vor sich hat.`,
    ],
    erklaerung: `Die Wiederholung läuft ${durchlaeufe} mal. Nutrotto prüft dabei die ${durchlaeufe} Felder vor sich und sammelt jede Karotte, die dort liegt. Das sind ${lauf.karotten}. Von den ${lauf.karottenInWelt} Karotten in der Welt bleiben ${lauf.karottenInWelt - lauf.karotten} liegen: Sie liegen in einer anderen Reihe oder hinter dem letzten Feld.`,
    reiz: [{ art: "programm", programm, darstellung: darstellungWaehlen(seed), welt: { karte } }],
    eingabe: { label: "Gesammelte Karotten", platzhalter: "Anzahl", art: "zahl" },
    erwartet: [String(lauf.karotten)],
    hinweis: "Zähle nur die Karotten, vor denen Nutrotto im Programm wirklich steht.",
  };
}

const SCHLEIFE_ID = "jg9-programm-schleife";

/** Programm und Welt: Wie oft läuft die Schleife? (T mit Zahl; „solange der Weg frei ist“ hängt von der Welt ab) */
export function jg9ProgrammSchleife(seed: number): AufgabeT {
  const z = zufall(seed);
  const wege = z.int(3, 7);
  const startSpalte = z.int(0, 2);
  const breite = startSpalte + wege + 1 + z.int(1, 2);
  const hindernis = z.pick(["#", "~"] as const);
  const raster = Array.from({ length: 3 }, () => Array.from({ length: breite }, () => "."));
  raster[1][startSpalte] = ">";
  raster[1][startSpalte + wege + 1] = hindernis;
  // ein paar Felsen daneben: Nutrotto läuft nur geradeaus, sie verändern die Antwort nicht
  for (const s of z.auswahl(Array.from({ length: breite }, (_, i) => i), 2)) raster[z.next() < 0.5 ? 0 : 2][s] = "#";
  const senkrecht = z.next() < 0.4;
  let karte = raster.map((r) => r.join(""));
  if (senkrecht) karte = Array.from({ length: breite }, (_, s) => karte.map((r) => r[s]).join("")).map((r) => r.replace(">", "v"));
  const programm: Program = [solange("path", [vor()])];
  const lauf = laufe(karte, programm);
  const durchlaeufe = lauf.schleifen[0];
  if (lauf.fehler || durchlaeufe !== wege) throw new Error(`${SCHLEIFE_ID}: Seed ${seed} ergibt keine brauchbare Welt`);
  return {
    id: SCHLEIFE_ID,
    seed,
    format: "T",
    ...kopf(ORT_AUSFUEHREN),
    titel: "Wie oft läuft die Schleife?",
    auftrag: "Nutrotto führt das Programm aus. Wie oft läuft die Schleife, wie oft führt er also „vorwärts“ aus?",
    tipps: [
      "„solange der Weg vor Nutrotto frei ist“ prüft vor jedem Durchlauf, ob das Feld vor ihm frei ist.",
      "Nutrotto geht in jedem Durchlauf ein Feld weiter. Zähle, wie viele freie Felder vor ihm liegen, bis etwas im Weg ist.",
      "Zähle die freien Felder in seiner Blickrichtung ab dem Feld direkt vor ihm bis zum ersten Feld, das nicht frei ist. Das Hindernis selbst zählt nicht mit.",
    ],
    erklaerung: `Vor Nutrotto liegen ${durchlaeufe} freie Felder, danach kommt ${hindernis === "#" ? "ein Fels" : "Wasser"}. Die Schleife läuft solange der Weg frei ist, also ${durchlaeufe} mal. Danach ist der Weg nicht mehr frei und die Schleife endet.`,
    reiz: [{ art: "programm", programm, darstellung: darstellungWaehlen(seed), welt: { karte } }],
    eingabe: { label: "Durchläufe", platzhalter: "Anzahl", art: "zahl" },
    erwartet: [String(durchlaeufe)],
    hinweis: "Das Feld mit dem Hindernis betritt Nutrotto nicht. Zähle nur die freien Felder davor.",
  };
}

const ZIEL_ID = "jg9-programm-fahne";

/** Welt mit Fahne und drei Programmen: Welches bringt Nutrotto zur Fahne? (S mit Programmen als Optionen) */
export function jg9ProgrammZiel(seed: number): AufgabeS {
  const z = zufall(seed);
  const blick = z.int(0, 3) as Blick;
  const richtigesProgramm = zufallsProgramm(z);
  const offen = karteFuerProgramm(richtigesProgramm, { blick, rand: 1, fahne: true, karotten: false });
  const richtigerLauf = laufe(offen, richtigesProgramm);
  if (richtigerLauf.fehler || !richtigerLauf.fahneErreicht) throw new Error(`${ZIEL_ID}: Seed ${seed} erreicht die Fahne nicht`);
  // Falsche Programme: ein Denkfehler im richtigen, läuft bis zum Ende und endet woanders (verschiedene Endfelder)
  const gewaehlt: { mutation: Mutation; ende: Feld; weg: Feld[] }[] = [];
  for (const m of z.mischen(mutationen(richtigesProgramm))) {
    if (gewaehlt.length >= 2) break;
    const l = laufe(offen, m.programm);
    if (l.fehler || l.fahneErreicht || gleichesFeld(l.ende, l.weg[0])) continue;
    if (gewaehlt.some((g) => gleichesFeld(g.ende, l.ende) || programmBeschreibung(g.mutation.programm) === programmBeschreibung(m.programm))) continue;
    gewaehlt.push({ mutation: m, ende: l.ende, weg: l.weg });
  }
  if (gewaehlt.length < 2) throw new Error(`${ZIEL_ID}: Seed ${seed} findet keine zwei falschen Programme`);
  // Felsen und Wasser neben allen drei Wegen: So läuft kein Programm dagegen, und die Welt sieht nach Garten aus
  const belegt = [...richtigerLauf.weg, ...gewaehlt.flatMap((g) => g.weg)];
  let karte = offen;
  karte.forEach((zeile, zi) =>
    [...zeile].forEach((_, si) => {
      const f = { spalte: si + 1, zeile: zi + 1 };
      if (zeichenAn(offen, f) !== "." || belegt.some((b) => gleichesFeld(b, f))) return;
      const w = z.next();
      if (w < 0.2) karte = setzeFeld(karte, f, "#");
      else if (w < 0.3) karte = setzeFeld(karte, f, "~");
    }),
  );
  const nachweis = laufe(karte, richtigesProgramm);
  if (!nachweis.fahneErreicht || nachweis.fehler) throw new Error(`${ZIEL_ID}: Seed ${seed} verbaut den richtigen Weg`);
  const darstellung = darstellungWaehlen(seed);
  const alle = z.mischen([{ programm: richtigesProgramm, mutation: undefined as Mutation | undefined, ende: richtigerLauf.ende }, ...gewaehlt.map((g) => ({ programm: g.mutation.programm, mutation: g.mutation as Mutation | undefined, ende: g.ende }))]);
  const namen = ["A", "B", "C"];
  const optionen = alle.map((o, i) => {
    const anzeige: Anzeige = { art: "programm", programm: o.programm, darstellung, unterschrift: `Programm ${namen[i]}` };
    return {
      id: `o${i}`,
      anzeige,
      text: `Programm ${namen[i]}: ${programmBeschreibung(o.programm)}`,
      mutation: o.mutation,
      ende: o.ende,
    };
  });
  const richtig = optionen.find((o) => !o.mutation)!;
  return {
    id: ZIEL_ID,
    seed,
    format: "S",
    ...kopf(ORT_PRUEFEN),
    titel: "Welches Programm erreicht die Fahne?",
    auftrag: "Nutrotto startet auf dem Feld mit dem Pfeil. Welches der drei Programme bringt ihn genau auf die Fahne?",
    tipps: [
      "Probiere die Programme nacheinander aus. Verfolge Nutrotto mit dem Finger auf der Welt.",
      "Achte auf die Blickrichtung und auf die Zahl in den Wiederholungen. Ein Schritt zu viel oder eine vertauschte Drehung führt ihn am Ziel vorbei.",
      `Die Fahne steht auf ${feldText(richtigerLauf.ende)}. Prüfe bei jedem Programm, ob Nutrotto zuletzt genau dort steht.`,
    ],
    erklaerung: `Nur ${richtig.text.split(":")[0]} endet auf der Fahne, auf ${feldText(richtigerLauf.ende)}. ${optionen
      .filter((o) => o.mutation)
      .map((o) => `${o.text.split(":")[0]} endet auf ${feldText(o.ende)}.`)
      .join(" ")}`,
    reiz: { art: "programm", welt: { karte } },
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: o.anzeige,
      text: o.text,
      ...(o.mutation ? { hinweis: `${o.mutation.hinweis} Dieses Programm endet auf ${feldText(o.ende)}, nicht auf der Fahne.`, fehlercode: o.mutation.art } : {}),
    })),
    richtig: richtig.id,
  };
}

// ---------------------------------------------------------------------------
// Gemeinsame kleine Hilfen für die neuen Übungen

const text = (t: string): Anzeige => ({ art: "text", text: t });
const BUCHSTABEN = ["A", "B", "C", "D", "E"] as const;
const alsProgramm = (programm: Program, darstellung: Darstellung, unterschrift?: string): Anzeige => ({ art: "programm", programm, darstellung, ...(unterschrift ? { unterschrift } : {}) });
const pseudo = (zeilen: readonly string[]): Anzeige => ({ art: "code", sprache: "pseudocode", text: zeilen.join("\n"), zeilennummern: false });
/** Text eines einzelnen Blocks, z. B. „wiederhole 3 mal (vorwärts)“ */
const blockText = (k: Instruction): string => programmBeschreibung([k]);
const istDrehung = (k: Instruction): boolean => k.type === "left" || k.type === "right";
const START_ZEICHEN = ["^", ">", "v", "<"] as const;
/** Die Karte an der Diagonale spiegeln: aus einer waagerechten Reihe wird eine senkrechte, Nutrotto schaut dann nach unten */
const senkrecht = (karte: readonly string[]): string[] =>
  Array.from({ length: karte[0].length }, (_, s) => karte.map((r) => r[s]).join("")).map((r) => r.replace(">", "v"));

/** Eine Reihe mit Karotten für die Übungen mit Zähler: Karotten in der Reihe vor Nutrotto, mindestens eine davor und eine dahinter */
function karottenReihe(z: Zufall): { karte: string[]; durchlaeufe: number } {
  const laenge = z.int(6, 8);
  const durchlaeufe = z.int(laenge - 2, laenge);
  let auf: number[];
  do {
    auf = z.auswahl(Array.from({ length: laenge }, (_, i) => i + 1), z.int(3, 5)).sort((a, b) => a - b);
  } while (!auf.some((p) => p <= durchlaeufe) || (durchlaeufe < laenge && !auf.some((p) => p > durchlaeufe)));
  const startSpalte = z.int(0, 1);
  const breite = startSpalte + laenge + 1 + z.int(0, 1);
  const raster = Array.from({ length: 3 }, () => Array.from({ length: breite }, () => "."));
  for (const p of auf) raster[1][startSpalte + p] = "k";
  raster[1][startSpalte] = ">";
  z.auswahl(Array.from({ length: breite }, (_, i) => i), 2).forEach((s, i) => (raster[i === 0 ? 0 : 2][s] = "k"));
  const karte = raster.map((r) => r.join(""));
  return { karte: z.next() < 0.4 ? senkrecht(karte) : karte, durchlaeufe };
}

// ===========================================================================
// jg9-2-1 Grundbausteine benennen

const IM_PROGRAMM_ID = "jg9-baustein-im-programm";

/** Programm ohne Welt: Welche Bausteine kommen vor? (S, Mehrfachauswahl; Anweisung und Sequenz sind immer dabei) */
export function jg9BausteinImProgramm(seed: number): AufgabeS {
  const z = zufall(seed);
  const art = z.pick(["schleife", "verzweigung", "beides"] as const);
  const dreh = () => (z.next() < 0.5 ? linksDrehen() : rechtsDrehen());
  const einzel = (): Instruction => z.pick([vor(), dreh(), sammeln()]);
  const mitSchleife = art !== "verzweigung";
  const mitVerzweigung = art !== "schleife";
  const teile: Program = [];
  if (mitSchleife) teile.push(z.next() < 0.7 ? wiederhole(z.int(2, 6), vor(), ...(z.next() < 0.5 ? [dreh()] : [])) : solange("path", [vor()]));
  if (mitVerzweigung) teile.push(z.next() < 0.5 ? wenn("path", [vor()], [dreh()]) : wenn("carrot", [sammeln()], [vor()]));
  const programm: Program = [...Array.from({ length: z.int(1, 2) }, einzel), ...z.mischen(teile)];
  if (z.next() < 0.5) programm.push(einzel());
  const namen = ["Anweisung", "Sequenz", "Schleife", "Verzweigung", "Variable"] as const;
  const richtigeNamen: string[] = ["Anweisung", "Sequenz", ...(mitSchleife ? ["Schleife"] : []), ...(mitVerzweigung ? ["Verzweigung"] : [])];
  const hinweisFalsch: Record<string, string> = {
    Schleife: "Eine Schleife wiederholt Befehle mit „wiederhole“ oder „solange“. Ein solcher Block steht in diesem Programm nicht.",
    Verzweigung: "Eine Verzweigung beginnt mit „wenn“ und wählt mit einer Bedingung. Ein solcher Block steht in diesem Programm nicht.",
    Variable: "Eine Variable speichert einen Wert unter einem Namen. In diesem Programm wird nichts gespeichert.",
  };
  const optionen = z.mischen(namen).map((name, i) => ({ id: `o${i}`, name, richtig: richtigeNamen.includes(name) }));
  const richtigMehrere = optionen.filter((o) => o.richtig).map((o) => o.id);
  return {
    id: IM_PROGRAMM_ID,
    seed,
    format: "S",
    ...kopf(ORT_BAUSTEINE),
    titel: "Welche Bausteine stecken im Programm?",
    auftrag: "Sieh dir das Programm an. Welche Grundbausteine kommen darin vor? Wähle alle, die stimmen.",
    tipps: [
      "Gehe das Programm von oben nach unten durch. Suche Blöcke mit „wiederhole“, „solange“ oder „wenn“.",
      "Jeder Baustein hat ein Kennzeichen: Anweisung ist ein einzelner Befehl, Sequenz sind Befehle nacheinander, Schleife ist „wiederhole“ oder „solange“, Verzweigung ist „wenn“.",
      "Prüfe jeden Baustein einzeln: Gibt es im Programm einen Block, der Befehle wiederholt? Einen, der mit einer Bedingung entscheidet? Wird irgendwo ein Wert gespeichert?",
    ],
    erklaerung: `Das Programm besteht aus einzelnen Befehlen, die nacheinander laufen (Anweisungen in einer Sequenz).${mitSchleife ? " Dazu kommt eine Schleife: Sie wiederholt Befehle." : " Eine Schleife gibt es nicht."}${mitVerzweigung ? " Außerdem steht eine Verzweigung darin: Sie entscheidet mit „wenn“, was geschieht." : " Eine Verzweigung gibt es nicht."} Eine Variable kommt nicht vor, denn nichts wird gespeichert.`,
    reiz: alsProgramm(programm, darstellungWaehlen(seed)),
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: text(o.name),
      text: o.name,
      ...(o.richtig ? {} : { hinweis: hinweisFalsch[o.name], fehlercode: "baustein-verwechselt" }),
    })),
    richtig: richtigMehrere[0],
    richtigMehrere,
  };
}

const ZUORDNEN_ID = "jg9-baustein-zuordnen";

/** Vier Ausschnitte aus Programmen, vier Bausteine: Zuordnen (Z) */
export function jg9BausteinZuordnen(seed: number): AufgabeZ {
  const z = zufall(seed);
  const befehle = ["gehe 3 Schritte", "gehe 5 Schritte", "drehe dich nach rechts", "drehe dich nach links", "hebe die Karotte auf", "lege einen Stein ab", "hebe den Stein auf", "gehe 1 Schritt"];
  const [einzeln, ...rest] = z.mischen(befehle);
  const bedingung = z.pick(["vor dir eine Karotte liegt", "der Weg frei ist", "eine Wand vor dir ist"]);
  const karten: { name: string; zeilen: string[] }[] = [
    { name: "Anweisung", zeilen: [einzeln] },
    { name: "Sequenz", zeilen: rest.slice(0, 3) },
    { name: "Schleife", zeilen: z.next() < 0.5 ? [`wiederhole ${z.int(2, 6)} mal`, `  ${rest[3]}`] : ["solange der Weg frei ist", "  gehe 1 Schritt"] },
    { name: "Verzweigung", zeilen: [`wenn ${bedingung}`, `  ${rest[4]}`, "sonst", `  ${rest[5]}`] },
  ];
  const links = z.mischen(karten).map((k, i) => ({ ...k, id: `l${i}` }));
  const rechts = z.mischen(karten).map((k, i) => ({ name: k.name, id: `r${i}` }));
  const linkeKarten: Karte[] = links.map((k) => ({ id: k.id, anzeige: pseudo(k.zeilen) }));
  const rechteKarten: Karte[] = rechts.map((k) => ({ id: k.id, anzeige: text(k.name) }));
  return {
    id: ZUORDNEN_ID,
    seed,
    format: "Z",
    ...kopf(ORT_BAUSTEINE),
    titel: "Programmausschnitte und ihre Bausteine",
    auftrag: "Jede Karte links zeigt einen Ausschnitt aus einem Programm. Ordne ihm den passenden Grundbaustein zu.",
    tipps: [
      "Lies jede Karte und frage dich: Wird etwas einmal getan, mehrmals oder nur manchmal?",
      "Eine Anweisung ist eine einzelne Zeile. Bei einer Sequenz stehen mehrere Zeilen untereinander und laufen einfach nacheinander.",
      "Schleife und Verzweigung haben eingerückte Zeilen. Bei der einen wird wiederholt, bei der anderen entscheidet eine Bedingung.",
    ],
    erklaerung: "Eine Anweisung ist ein einzelner Befehl. Eine Sequenz sind mehrere Anweisungen nacheinander. Eine Schleife wiederholt Zeilen. Eine Verzweigung wählt mit „wenn“ und „sonst“, welche Zeilen laufen.",
    links: linkeKarten,
    rechts: rechteKarten,
    loesung: Object.fromEntries(links.map((k) => [k.id, rechts.find((r) => r.name === k.name)!.id])),
    hinweis: "Frage dich bei jeder Karte: Ist es ein Befehl, mehrere Befehle nacheinander, eine Wiederholung oder eine Entscheidung?",
  };
}

const ALLTAG_ID = "jg9-baustein-alltag";

interface Alltag {
  titel: string;
  schritte: readonly string[];
  schleifen: readonly { kopf: string; rumpf: string }[];
  verzweigungen: readonly { wenn: string; dann: string; sonst: string }[];
  ende: string;
}

const ALLTAGE: readonly Alltag[] = [
  {
    titel: "Pfannkuchen backen",
    schritte: ["rühre Mehl, Milch und Eier zu einem Teig", "erhitze etwas Öl in der Pfanne", "gieße eine Kelle Teig in die Pfanne", "stelle die Herdplatte auf mittlere Hitze"],
    schleifen: [{ kopf: "solange die Unterseite noch hell ist", rumpf: "warte zehn Sekunden" }, { kopf: "wiederhole 3 mal", rumpf: "schwenke die Pfanne" }],
    verzweigungen: [
      { wenn: "der Pfannkuchen klebt", dann: "gib etwas Öl dazu", sonst: "wende den Pfannkuchen" },
      { wenn: "der Rand braun ist", dann: "wende den Pfannkuchen", sonst: "warte noch etwas" },
    ],
    ende: "lege den Pfannkuchen auf einen Teller",
  },
  {
    titel: "Weg zur Schule",
    schritte: ["verlasse das Haus", "gehe bis zur Straßenecke", "biege nach links ab", "gehe am Park vorbei"],
    schleifen: [{ kopf: "solange die Ampel rot ist", rumpf: "bleibe stehen" }, { kopf: "wiederhole 3 mal", rumpf: "gehe bis zur nächsten Laterne" }],
    verzweigungen: [
      { wenn: "die Ampel grün ist", dann: "gehe über die Straße", sonst: "bleibe stehen" },
      { wenn: "es regnet", dann: "spanne den Schirm auf", sonst: "lass den Schirm zu" },
    ],
    ende: "gehe durch das Schultor",
  },
  {
    titel: "Fahrrad aufpumpen",
    schritte: ["stelle das Fahrrad auf den Ständer", "schraube die Ventilkappe ab", "stecke die Pumpe auf das Ventil", "klemme die Pumpe fest"],
    schleifen: [{ kopf: "wiederhole 20 mal", rumpf: "drücke den Pumpenkolben" }, { kopf: "solange der Reifen noch weich ist", rumpf: "pumpe weiter" }],
    verzweigungen: [
      { wenn: "der Reifen hart genug ist", dann: "höre auf zu pumpen", sonst: "pumpe weiter" },
      { wenn: "die Luft entweicht", dann: "drücke die Pumpe fester auf", sonst: "pumpe einfach weiter" },
    ],
    ende: "schraube die Ventilkappe wieder auf",
  },
  {
    titel: "Zähneputzen",
    schritte: ["nimm die Zahnbürste", "gib Zahnpasta auf die Bürste", "putze die Außenseiten", "putze die Innenseiten"],
    schleifen: [{ kopf: "wiederhole 2 mal", rumpf: "putze die Kauflächen" }, { kopf: "solange noch keine zwei Minuten vergangen sind", rumpf: "putze weiter" }],
    verzweigungen: [
      { wenn: "noch Zahnpasta im Mund ist", dann: "spüle den Mund aus", sonst: "lege die Bürste weg" },
      { wenn: "die Bürste nass ist", dann: "schüttle sie aus", sonst: "lege sie ab" },
    ],
    ende: "stelle die Zahnbürste in den Becher",
  },
];

const ALLTAG_HINWEIS: Record<string, Record<string, string>> = {
  Anweisung: {
    Sequenz: "Markiert sind mehrere Zeilen. Ein einzelner Befehl ist nur eine Zeile.",
    Schleife: "Die markierten Zeilen gehören zusammen und tun mehr als einen einzelnen Befehl.",
    Verzweigung: "Die markierten Zeilen gehören zusammen und tun mehr als einen einzelnen Befehl.",
  },
  Sequenz: {
    Anweisung: "Markiert ist nur eine Zeile, also ein einzelner Befehl.",
    Schleife: "Hier laufen die Zeilen nicht einfach nacheinander: Eine Zeile sagt, dass die eingerückte Zeile mehrfach abläuft.",
    Verzweigung: "Hier laufen nicht alle Zeilen: Eine Bedingung entscheidet, welche davon dran sind.",
  },
  Schleife: { "*": "Eine Schleife wiederholt Zeilen. In den markierten Zeilen wird nichts mehrfach ausgeführt." },
  Verzweigung: { "*": "Eine Verzweigung entscheidet mit „wenn“ und „sonst“, welcher Zweig abläuft. In den markierten Zeilen gibt es keine wenn-sonst-Entscheidung." },
};

/** Eine Alltagsanleitung wie ein Programm aufgeschrieben, einige Zeilen markiert: Welcher Baustein ist das? (S) */
export function jg9BausteinAlltag(seed: number): AufgabeS {
  const z = zufall(seed);
  const a = z.pick(ALLTAGE);
  const plain = z.auswahl(a.schritte.map((s, i) => ({ s, i })), 3).sort((x, y) => x.i - y.i).map((x) => x.s);
  const schleife = z.pick(a.schleifen);
  const verz = z.pick(a.verzweigungen);
  const zeilen = [...plain, schleife.kopf, `  ${schleife.rumpf}`, `wenn ${verz.wenn}`, `  ${verz.dann}`, "sonst", `  ${verz.sonst}`, a.ende];
  const ziel = z.pick(["Anweisung", "Sequenz", "Schleife", "Verzweigung"] as const);
  const markiert = ziel === "Anweisung" ? [z.pick([1, 2, 3, 10])] : ziel === "Sequenz" ? [1, 2, 3] : ziel === "Schleife" ? [4, 5] : [6, 7, 8, 9];
  const namen = ["Anweisung", "Sequenz", "Schleife", "Verzweigung"] as const;
  const optionen = z.mischen(namen).map((name, i) => ({ id: `o${i}`, name }));
  const erklaerungen: Record<(typeof namen)[number], string> = {
    Anweisung: "Die markierte Zeile ist ein einzelner Befehl, der einmal ausgeführt wird: eine Anweisung.",
    Sequenz: "Die markierten Zeilen sind mehrere Anweisungen, die der Reihe nach von oben nach unten ausgeführt werden: eine Sequenz.",
    Schleife: "Die markierten Zeilen lassen den eingerückten Schritt mehrfach ablaufen: eine Schleife.",
    Verzweigung: "Die markierten Zeilen entscheiden mit „wenn“ und „sonst“, welcher Schritt abläuft: eine Verzweigung.",
  };
  return {
    id: ALLTAG_ID,
    seed,
    format: "S",
    ...kopf(ORT_BAUSTEINE),
    titel: "Bausteine im Alltag",
    auftrag: `Die Anleitung „${a.titel}“ ist wie ein Programm aufgeschrieben. Welcher Grundbaustein sind die markierten Zeilen?`,
    tipps: [
      "Stell dir vor, du führst die Anleitung aus. Welche markierten Zeilen laufen immer, welche nur manchmal, welche mehrfach?",
      "Ein einzelner Befehl ist eine Zeile. Mehrere Zeilen nacheinander ohne Besonderheit bilden eine Folge. Wörter wie „solange“ und „wiederhole“ oder „wenn“ zeigen etwas anderes.",
      "Schaue, ob die markierten Zeilen mit „wiederhole“, „solange“ oder „wenn“ beginnen. Wenn nicht, zähle die Zeilen: eine oder mehrere?",
    ],
    erklaerung: erklaerungen[ziel],
    reiz: { art: "code", sprache: "pseudocode", text: zeilen.join("\n"), markiert },
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: text(o.name),
      text: o.name,
      ...(o.name === ziel ? {} : { hinweis: ALLTAG_HINWEIS[o.name][ziel] ?? ALLTAG_HINWEIS[o.name]["*"], fehlercode: "baustein-verwechselt" }),
    })),
    richtig: optionen.find((o) => o.name === ziel)!.id,
  };
}

const STRUKTO_ID = "jg9-baustein-struktogramm";

interface StruktoModell {
  a: string;
  n: number;
  b: string;
  bedingung: string;
  ja: string;
  nein: string;
  /** Die Verzweigung steht (fälschlich) in der Schleife */
  schachtel?: boolean;
}

const pseudoVon = (m: StruktoModell): string[] => {
  const verz = [`wenn ${m.bedingung}`, `  ${m.ja}`, "sonst", `  ${m.nein}`];
  return [m.a, `wiederhole ${m.n} mal`, `  ${m.b}`, ...(m.schachtel ? verz.map((x) => `  ${x}`) : verz)];
};

/** Ein Struktogramm, drei Pseudocodes: Welcher gehört dazu? (S; Algorithmus grafisch darstellen und lesen) */
export function jg9BausteinStruktogramm(seed: number): AufgabeS {
  const z = zufall(seed);
  const [a, b, ja, nein] = z.auswahl(["gehe 2 Schritte", "gehe 3 Schritte", "gehe 1 Schritt", "drehe dich nach rechts", "drehe dich nach links", "hebe die Karotte auf", "lege einen Stein ab"], 4);
  const m: StruktoModell = { a, n: z.int(2, 5), b, bedingung: z.pick(["eine Wand vor dir ist", "vor dir eine Karotte liegt", "der Weg frei ist"]), ja, nein };
  const baum = {
    typ: "sequenz" as const,
    schritte: [
      { typ: "anweisung" as const, text: m.a },
      { typ: "zaehlschleife" as const, kopf: `wiederhole ${m.n} mal`, rumpf: { typ: "anweisung" as const, text: m.b } },
      { typ: "verzweigung" as const, bedingung: m.bedingung, ja: { typ: "anweisung" as const, text: m.ja }, nein: { typ: "anweisung" as const, text: m.nein } },
    ],
  };
  const falsche = z.auswahl(
    [
      { art: "zaehlfehler", modell: { ...m, n: m.n + 1 }, hinweis: "Hier läuft die Schleife öfter oder seltener, als das Struktogramm es zeigt. Vergleiche die Zahl im Kopf der Schleife." },
      { art: "ja-nein-vertauscht", modell: { ...m, ja: m.nein, nein: m.ja }, hinweis: "Hier sind die Zweige der Verzweigung vertauscht. Im Struktogramm steht der Ja-Zweig links und der Nein-Zweig rechts." },
      { art: "schachtelung-falsch", modell: { ...m, schachtel: true }, hinweis: "Hier steht die Verzweigung innerhalb der Schleife. Im Struktogramm kommt sie erst danach, außerhalb der Schleife." },
    ],
    2,
  );
  const alle = z.mischen([{ art: "", modell: m, hinweis: "" }, ...falsche]);
  const optionen = alle.map((o, i) => ({ id: `o${i}`, ...o, zeilen: pseudoVon(o.modell) }));
  return {
    id: STRUKTO_ID,
    seed,
    format: "S",
    ...kopf(ORT_BAUSTEINE),
    titel: "Struktogramm und Pseudocode",
    auftrag: "Das Struktogramm stellt einen Ablauf grafisch dar. Welcher Pseudocode beschreibt genau diesen Ablauf?",
    tipps: [
      "Lies das Struktogramm von oben nach unten. Jeder Kasten ist ein Schritt, und die Kästen laufen der Reihe nach.",
      "Der Kopf einer Schleife nennt, wie oft wiederholt wird. Eine Verzweigung hat zwei Spalten: links ja, rechts nein.",
      "Vergleiche bei jedem Pseudocode drei Dinge: die Zahl in der Wiederholung, welcher Befehl in welchem Zweig steht und was zur Schleife gehört.",
    ],
    erklaerung: `Der Ablauf: Zuerst „${m.a}“. Danach läuft eine Schleife, die ${m.n} mal „${m.b}“ wiederholt. Zuletzt entscheidet eine Verzweigung: Wenn ${m.bedingung}, dann „${m.ja}“, sonst „${m.nein}“. Die Schleife enthält nur den einen Befehl, die Verzweigung steht danach.`,
    reiz: { art: "struktogramm", baum },
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: pseudo(o.zeilen),
      text: o.zeilen.join("; "),
      ...(o.art ? { hinweis: o.hinweis, fehlercode: o.art } : {}),
    })),
    richtig: optionen.find((o) => !o.art)!.id,
  };
}

const REIHENFOLGE_ID = "jg9-baustein-reihenfolge";

/** Anleitungen, in denen jeder Schritt auf dem vorigen aufbaut (die Reihenfolge ist eindeutig) */
const ANLEITUNGEN: readonly { titel: string; schritte: readonly string[] }[] = [
  { titel: "Tee kochen", schritte: ["Wasser in den Kocher füllen", "Kocher einschalten", "warten, bis das Wasser kocht", "Wasser in die Tasse gießen", "Teebeutel ins heiße Wasser hängen", "drei Minuten ziehen lassen", "Teebeutel herausnehmen"] },
  { titel: "Zähne putzen", schritte: ["Zahnpasta auf die Bürste geben", "Zähne zwei Minuten putzen", "Zahnpasta ausspucken", "Mund mit Wasser ausspülen", "Bürste ausspülen und in den Becher stellen"] },
  { titel: "Fahrrad aufpumpen", schritte: ["Ventilkappe abschrauben", "Pumpe auf das Ventil stecken", "Pumpe festklemmen", "Luft hineinpumpen", "Pumpe abziehen", "Ventilkappe wieder aufschrauben"] },
  { titel: "Brot belegen", schritte: ["Brot aus dem Schrank holen", "Brot aufs Brett legen", "eine Scheibe abschneiden", "Butter auf die Scheibe streichen", "Belag auf die Butter legen", "Scheibe in der Mitte durchschneiden"] },
  { titel: "Pflanze gießen", schritte: ["Gießkanne füllen", "Gießkanne zur Pflanze tragen", "Wasser langsam in die Erde gießen", "warten, bis das Wasser versickert ist", "Gießkanne wegstellen"] },
];

/** Eine Anleitung als durcheinandergeratene Karten: in die richtige Reihenfolge bringen (O; die Sequenz) */
export function jg9BausteinReihenfolge(seed: number): AufgabeO {
  const z = zufall(seed);
  const a = z.pick(ANLEITUNGEN);
  const anzahl = Math.min(5, a.schritte.length);
  const schritte = z.auswahl(a.schritte.map((s, i) => ({ s, i })), anzahl).sort((x, y) => x.i - y.i).map((x) => x.s);
  const ids = schritte.map((_, i) => `k${i}`);
  let ordnung = z.mischen(ids);
  while (ordnung.every((id, i) => id === ids[i])) ordnung = z.mischen(ids);
  return {
    id: REIHENFOLGE_ID,
    seed,
    format: "O",
    ...kopf(ORT_BAUSTEINE),
    titel: "Die Sequenz bringen",
    auftrag: `Die Schritte für „${a.titel}“ sind durcheinander. Bringe sie in die Reihenfolge, in der du sie ausführst.`,
    tipps: [
      "In einer Sequenz laufen die Befehle der Reihe nach, genau so, wie sie untereinander stehen. Wenn du die Reihenfolge änderst, ändert sich das Ergebnis.",
      "Suche zuerst den Schritt, mit dem alles anfängt, und den, mit dem alles endet.",
      "Frage dich bei jedem Schritt: Was muss schon erledigt sein, damit ich das tun kann?",
    ],
    erklaerung: `Eine Sequenz ist eine Folge von Anweisungen, die nacheinander ausgeführt werden. Bei „${a.titel}“ baut jeder Schritt auf dem vorigen auf: ${schritte.join(", dann ")}.`,
    karten: ordnung.map((id) => ({ id, anzeige: text(schritte[ids.indexOf(id)]) })),
    loesung: ids,
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Überlege, welcher Schritt vor welchem passieren muss.",
  };
}

// ===========================================================================
// jg9-2-2 Programme ausführen

const BLICK_ID = "jg9-programm-blick";

/** Hinweise für falsche Richtungen: Hier geht es nur um Drehungen (Schritte ändern die Blickrichtung nicht) */
const BLICK_HINWEIS: Partial<Record<Mutation["art"], string>> = {
  drehrichtung: "Hier sind links und rechts bei einer Drehung verwechselt worden.",
  "drehung-vergessen": "Hier wurde eine Drehung übersehen.",
  zaehlfehler: "Hier wurde eine Wiederholung einmal zu oft oder zu selten gezählt.",
};

/** Programm mit Drehungen: In welche Richtung schaut Nutrotto am Ende? (S; Erarbeitung mit Info-Kasten) */
export function jg9ProgrammBlick(seed: number): AufgabeS {
  const z = zufall(seed);
  const blick = z.int(0, 3) as Blick;
  const dreh = () => (z.next() < 0.5 ? linksDrehen() : rechtsDrehen());
  const programm: Program = [vor()];
  for (let i = z.int(3, 4); i > 0; i--) programm.push(dreh(), ...(z.next() < 0.5 ? [vor()] : []));
  if (z.next() < 0.4) programm.push(wiederhole(z.int(2, 3), dreh()));
  const karte = karteFuerProgramm(programm, { blick, rand: 1, karotten: false });
  const lauf = laufe(karte, programm);
  if (lauf.fehler) throw new Error(`${BLICK_ID}: Seed ${seed} ergibt kein brauchbares Programm`);
  // Falsche Richtungen: Jede wird mit einem echten Denkfehler begründet, wenn einer sie ergibt
  const fehler = new Map<number, Mutation>();
  for (const m of z.mischen(mutationen(programm))) {
    const l = laufe(karte, m.programm);
    if (l.fehler || l.blick === lauf.blick || fehler.has(l.blick)) continue;
    fehler.set(l.blick, m);
  }
  const optionen = z.mischen([0, 1, 2, 3] as Blick[]).map((b, i) => ({ id: `o${i}`, blick: b }));
  return {
    id: BLICK_ID,
    seed,
    format: "S",
    ...kopf(ORT_AUSFUEHREN),
    titel: "Wohin schaut Nutrotto am Ende?",
    auftrag: "Nutrotto startet auf dem Feld mit dem Pfeil und führt das Programm aus. In welche Richtung schaut er danach?",
    info: {
      titel: "Programme Befehl für Befehl ausführen",
      absaetze: [
        "Nutrotto schaut immer in eine von vier Richtungen: nach oben, rechts, unten oder links. „links drehen“ und „rechts drehen“ drehen ihn um eine Vierteldrehung, ohne dass er das Feld wechselt.",
        "„vorwärts“ ändert die Blickrichtung nicht. Ein Programm führst du aus, indem du die Befehle von oben nach unten durchgehst und dir nach jedem Befehl merkst, wo Nutrotto steht und wohin er schaut.",
      ],
    },
    tipps: [
      "Nur die Drehbefehle ändern die Blickrichtung. Schritte vorwärts ändern sie nicht.",
      "Gehe die Befehle von oben nach unten durch und schreibe nach jeder Drehung die neue Blickrichtung auf. Eine Wiederholung führt ihre Befehle so oft aus, wie die Zahl sagt.",
      `Nutrotto startet mit Blick ${blickText(blick)}. Drehe ihn Befehl für Befehl weiter und halte dabei jede neue Blickrichtung fest.`,
    ],
    erklaerung: `Nutrotto startet mit Blick ${blickText(blick)}. Jede Drehung ist eine Vierteldrehung nach links oder rechts. Nach allen Befehlen schaut er ${lauf.blickText}. Die Schritte vorwärts ändern die Richtung nicht.`,
    reiz: { art: "programm", programm, darstellung: darstellungWaehlen(seed), welt: { karte } },
    optionen: optionen.map((o) => {
      const m = fehler.get(o.blick);
      return {
        id: o.id,
        anzeige: text(blickText(o.blick)),
        text: blickText(o.blick),
        ...(o.blick === lauf.blick
          ? {}
          : { hinweis: `${m ? BLICK_HINWEIS[m.art] ?? m.hinweis : "Zähle die Vierteldrehungen noch einmal."} Gehe die Drehbefehle der Reihe nach durch.`, fehlercode: m ? m.art : "blick-falsch" }),
      };
    }),
    richtig: optionen.find((o) => o.blick === lauf.blick)!.id,
  };
}

const SCHRITTE_ID = "jg9-programm-schritte";

/** Verschachtelte Wiederholungen: Wie viele Felder geht Nutrotto insgesamt? (T) */
export function jg9ProgrammSchritte(seed: number): AufgabeT {
  const z = zufall(seed);
  const blick = z.int(0, 3) as Blick;
  const aussen = z.int(2, 4);
  const innen = z.int(2, 4);
  const rest = z.int(0, 2);
  const dreh = z.next() < 0.5 ? linksDrehen : rechtsDrehen;
  const programm: Program = [wiederhole(aussen, wiederhole(innen, vor()), dreh()), ...gehe(rest)];
  const karte = karteFuerProgramm(programm, { blick, rand: 1, karotten: false });
  const lauf = laufe(karte, programm);
  if (lauf.fehler) throw new Error(`${SCHRITTE_ID}: Seed ${seed} ergibt keine brauchbare Welt`);
  const schritte = lauf.weg.length - 1;
  return {
    id: SCHRITTE_ID,
    seed,
    format: "T",
    ...kopf(ORT_AUSFUEHREN),
    titel: "Wie viele Felder geht Nutrotto?",
    auftrag: "Nutrotto führt das Programm aus. Wie viele Felder geht er dabei insgesamt vorwärts? Drehungen zählen nicht.",
    tipps: [
      "Die innere Wiederholung läuft bei jedem Durchlauf der äußeren ganz von vorn.",
      `Wie viele Felder geht Nutrotto in einem Durchlauf der äußeren Wiederholung? Die innere Wiederholung läuft ${innen} mal.`,
      `Ein Durchlauf der äußeren Wiederholung bringt Nutrotto ${innen} Felder weiter. Die äußere Wiederholung läuft ${aussen} mal.${rest ? " Danach folgen noch einzelne Schritte am Ende." : ""}`,
    ],
    erklaerung: `Die innere Wiederholung geht ${innen} Felder, und sie läuft in jedem der ${aussen} Durchläufe der äußeren Wiederholung neu: ${aussen} mal ${innen} sind ${aussen * innen} Felder.${rest ? ` Dazu kommen ${rest === 1 ? "ein einzelner Schritt" : `${rest} einzelne Schritte`} am Ende, zusammen ${schritte} Felder.` : ""} Die Drehungen sind keine Schritte.`,
    reiz: [{ art: "programm", programm, darstellung: darstellungWaehlen(seed), welt: { karte } }],
    eingabe: { label: "Felder insgesamt", platzhalter: "Anzahl", art: "zahl" },
    erwartet: [String(schritte)],
    hinweis: "Die innere Wiederholung läuft in jedem Durchlauf der äußeren neu ab. Drehungen zählen nicht als Schritte.",
  };
}

const TRACE_ID = "jg9-programm-tabelle";

/** Tracetabelle: Wo steht Nutrotto nach jedem Durchlauf der Wiederholung? (K) */
export function jg9ProgrammTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const blick = z.int(0, 3) as Blick;
  const dreh = z.next() < 0.5 ? rechtsDrehen : linksDrehen;
  const drehName = dreh === rechtsDrehen ? "rechts" : "links";
  const schritteImDurchlauf = z.int(1, 2);
  const rumpf: Instruction[] = [...Array.from({ length: schritteImDurchlauf }, () => vor()), dreh()];
  const vorlauf = gehe(z.int(0, 2));
  const durchlaeufe = z.int(3, 4);
  const programm: Program = [...vorlauf, wiederhole(durchlaeufe, ...rumpf)];
  const karte = karteFuerProgramm(programm, { blick, rand: 1, karotten: false });
  const zeilen: (readonly KZelle[])[] = [];
  for (let k = 0; k <= durchlaeufe; k++) {
    const lauf = laufe(karte, [...vorlauf, ...(k ? [wiederhole(k, ...rumpf)] : [])]);
    if (lauf.fehler) throw new Error(`${TRACE_ID}: Seed ${seed} ergibt keine brauchbare Welt`);
    zeilen.push(k === 0 ? ["Vor der Wiederholung", String(lauf.ende.spalte), String(lauf.ende.zeile)] : [`Nach Durchlauf ${k}`, { erwartet: [String(lauf.ende.spalte)], platzhalter: "Spalte" }, { erwartet: [String(lauf.ende.zeile)], platzhalter: "Zeile" }]);
  }
  return {
    id: TRACE_ID,
    seed,
    format: "K",
    ...kopf(ORT_AUSFUEHREN),
    titel: "Nutrotto nach jedem Durchlauf",
    auftrag: "Trage ein, auf welchem Feld Nutrotto nach jedem Durchlauf der Wiederholung steht. Die erste Zeile ist schon ausgefüllt.",
    tipps: [
      "Starte in der ersten Zeile. Von dort aus machst du einen Durchlauf nach dem anderen.",
      `In jedem Durchlauf geht Nutrotto ${schritteImDurchlauf === 1 ? "ein Feld" : "zwei Felder"} vorwärts und dreht sich dann nach ${drehName}. Seine Blickrichtung ändert sich dabei.`,
      `Nutrotto schaut zu Beginn ${blickText(blick)}${vorlauf.length ? " (die Schritte vor der Wiederholung ändern das nicht)" : ""}. Nach jedem Durchlauf schaut er in eine neue Richtung. Welche Richtung gilt am Anfang des nächsten Durchlaufs?`,
    ],
    erklaerung: `Ein Durchlauf besteht aus ${schritteImDurchlauf === 1 ? "einem Schritt" : "zwei Schritten"} und einer Drehung nach ${drehName}. Weil sich die Blickrichtung ändert, geht Nutrotto in jedem Durchlauf in eine andere Richtung. Jede Zeile der Tabelle geht vom Feld der Zeile darüber aus.`,
    kopf: ["Zeitpunkt", "Spalte", "Zeile"],
    zeilen,
    reiz: { art: "programm", programm, darstellung: darstellungWaehlen(seed), welt: { karte } },
    hinweis: "Beginne jede Zeile beim Feld der Zeile darüber und beachte die Blickrichtung.",
  };
}

const AUSWEICHEN_ID = "jg9-programm-ausweichen";

/** Verzweigung in der Wiederholung: Nutrotto geht, solange der Weg frei ist, sonst dreht er sich. Endfeld bestimmen (S) */
export function jg9ProgrammAusweichen(seed: number): AufgabeS {
  const z = zufall(seed);
  const breite = z.int(5, 6);
  const hoehe = z.int(4, 5);
  const blick = z.int(0, 3) as Blick;
  let gefunden: { karte: string[]; programm: Program; lauf: ReturnType<typeof laufe>; n: number; schritte: number } | undefined;
  for (let versuch = 0; versuch < 80 && !gefunden; versuch++) {
    const raster = Array.from({ length: hoehe }, () => Array.from({ length: breite }, () => "."));
    const sx = z.int(0, breite - 1);
    const sy = z.int(0, hoehe - 1);
    for (const f of z.auswahl(Array.from({ length: breite * hoehe }, (_, i) => i), z.int(3, 5))) raster[Math.floor(f / breite)][f % breite] = "#";
    raster[sy][sx] = START_ZEICHEN[blick];
    const karte = raster.map((r) => r.join(""));
    const n = z.int(6, 9);
    const programm: Program = [wiederhole(n, wenn("path", [vor()], [rechtsDrehen()]))];
    const lauf = laufe(karte, programm);
    const schritte = lauf.weg.length - 1;
    if (!lauf.fehler && schritte >= 3 && n - schritte >= 1 && n - schritte <= n - 3) gefunden = { karte, programm, lauf, n, schritte };
  }
  if (!gefunden) throw new Error(`${AUSWEICHEN_ID}: Seed ${seed} ergibt keine brauchbare Welt`);
  const { karte, programm, lauf, n, schritte } = gefunden;
  // Falsche Antworten: die Verzweigung ignoriert, dazu kleine Änderungen am Programm
  const falsche: { feld: Feld; art: string; hinweis: string }[] = [];
  const ohneBedingung = laufe(karte, [wiederhole(n, vor())]);
  if (!gleichesFeld(ohneBedingung.ende, lauf.ende)) {
    falsche.push({ feld: ohneBedingung.ende, art: "verzweigung-ignoriert", hinweis: "Hier wurde so gerechnet, als gäbe es die Verzweigung nicht. Prüfe bei jedem Durchlauf, ob der Weg vor Nutrotto frei ist." });
  }
  for (const m of z.mischen(mutationen(programm))) {
    if (falsche.length >= 3) break;
    const l = laufe(karte, m.programm);
    if (l.fehler || gleichesFeld(l.ende, lauf.ende) || falsche.some((f) => gleichesFeld(f.feld, l.ende))) continue;
    falsche.push({ feld: l.ende, art: m.art, hinweis: m.hinweis });
  }
  for (const [ds, dz] of z.mischen([[1, 0], [-1, 0], [0, 1], [0, -1]] as const)) {
    if (falsche.length >= 3) break;
    const f = { spalte: lauf.ende.spalte + ds, zeile: lauf.ende.zeile + dz };
    if (f.spalte < 1 || f.zeile < 1 || f.spalte > breite || f.zeile > hoehe || gleichesFeld(f, lauf.ende) || falsche.some((x) => gleichesFeld(x.feld, f))) continue;
    falsche.push({ feld: f, art: "zaehlfehler", hinweis: "Dieses Feld liegt neben dem richtigen. Zähle die Felder noch einmal." });
  }
  const optionen = z.mischen([{ feld: lauf.ende, art: "", hinweis: "" }, ...falsche.slice(0, 3)]).map((x, i) => ({ id: `o${i}`, ...x }));
  // Zwischenstand für den dritten Tipp: nach so vielen Durchläufen, dass er nicht schon das Endfeld verrät
  let haelfte = Math.ceil(n / 2);
  while (haelfte > 1 && gleichesFeld(laufe(karte, [wiederhole(haelfte, wenn("path", [vor()], [rechtsDrehen()]))]).ende, lauf.ende)) haelfte--;
  const halb = laufe(karte, [wiederhole(haelfte, wenn("path", [vor()], [rechtsDrehen()]))]);
  return {
    id: AUSWEICHEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_AUSFUEHREN),
    titel: "Nutrotto weicht aus",
    auftrag: "Nutrotto führt das Programm aus. Auf welchem Feld steht er danach? Achte auf die Verzweigung in der Wiederholung.",
    tipps: [
      "Nutrotto prüft in jedem Durchlauf, ob das Feld vor ihm frei ist. Felsen und der Rand der Welt sind nicht frei.",
      "Ist der Weg frei, geht er ein Feld vorwärts. Sonst dreht er sich nur und bleibt auf seinem Feld. Jeder Durchlauf tut genau eins von beiden.",
      `Nach ${haelfte} Durchläufen steht Nutrotto auf ${feldText(halb.ende)} und schaut ${halb.blickText}. Mache von dort aus weiter.`,
    ],
    erklaerung: `Die Wiederholung läuft ${n} mal. Nutrotto ist dabei ${schritte} mal vorwärts gegangen, weil der Weg frei war, und hat sich ${n - schritte} mal gedreht, weil etwas im Weg war. Er steht auf ${feldText(lauf.ende)} und schaut ${lauf.blickText}.`,
    reiz: { art: "programm", programm, darstellung: darstellungWaehlen(seed), welt: { karte } },
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: text(feldText(o.feld)),
      text: feldText(o.feld),
      ...(o.art ? { hinweis: `${o.hinweis} Verfolge Nutrotto noch einmal Durchlauf für Durchlauf.`, fehlercode: o.art } : {}),
    })),
    richtig: optionen.find((o) => !o.art)!.id,
  };
}

// ===========================================================================
// jg9-2-3 Programme überprüfen

const ZIEL_PRUEFEN_ID = "jg9-pruefen-ziel";

type Ausgang = "erreicht" | "vorbei" | "verfehlt" | "absturz";

const AUSGANG_TEXT: Record<Ausgang, string> = {
  erreicht: "Nutrotto steht am Ende auf der Fahne.",
  vorbei: "Nutrotto läuft über die Fahne hinaus und steht am Ende woanders.",
  verfehlt: "Nutrotto betritt die Fahne nie und steht am Ende woanders.",
  absturz: "Das Programm stürzt ab, weil Nutrotto gegen etwas läuft.",
};

const AUSGANG_HINWEIS: Record<Ausgang, { hinweis: string; code: string }> = {
  erreicht: { hinweis: "Prüfe nach dem letzten Befehl genau, auf welchem Feld Nutrotto steht. Steht er wirklich auf der Fahne?", code: "ziel-ungeprueft" },
  vorbei: { hinweis: "Läuft Nutrotto über die Fahne hinaus? Verfolge seinen Weg und achte darauf, ob er danach noch weitergeht.", code: "vorbei-verwechselt" },
  verfehlt: { hinweis: "Prüfe, ob Nutrotto die Fahne unterwegs vielleicht doch betritt oder ob er schon vorher abstürzt.", code: "verfehlt-verwechselt" },
  absturz: { hinweis: "Stürzt Nutrotto wirklich ab? Das passiert nur, wenn er auf einen Fels, auf Wasser oder aus der Welt läuft.", code: "absturz-verwechselt" },
};

const ausgangVon = (l: ReturnType<typeof laufe>, fahne: Feld): Ausgang =>
  l.fehler ? "absturz" : l.fahneErreicht ? "erreicht" : l.weg.some((f) => gleichesFeld(f, fahne)) ? "vorbei" : "verfehlt";

/** Das Ergebnis eines Programms überprüfen: Ziel erreicht, verfehlt oder Absturz? (S; Erarbeitung mit Info-Kasten) */
export function jg9PruefenZiel(seed: number): AufgabeS {
  const z = zufall(seed);
  const blick = z.int(0, 3) as Blick;
  const basis = zufallsProgramm(z);
  const offen = karteFuerProgramm(basis, { blick, rand: 1, fahne: true, karotten: false });
  const soll = laufe(offen, basis);
  if (soll.fehler || !soll.fahneErreicht) throw new Error(`${ZIEL_PRUEFEN_ID}: Seed ${seed} erreicht die Fahne nicht`);
  const fahne = soll.ende;
  // ein paar Felsen neben dem Weg, damit auch ein Absturz gegen einen Fels vorkommt
  let karte = offen;
  for (const f of z.mischen(offen.flatMap((zeile, zi) => [...zeile].map((_, si) => ({ spalte: si + 1, zeile: zi + 1 }))))) {
    if (karte.filter((r) => r.includes("#")).length >= 3 || zeichenAn(offen, f) !== "." || soll.weg.some((w) => gleichesFeld(w, f))) continue;
    if (z.next() < 0.25) karte = setzeFeld(karte, f, "#");
  }
  const kandidaten = [basis, ...mutationen(basis).map((m) => m.programm)].map((p) => ({ programm: p, lauf: laufe(karte, p) })).map((k) => ({ ...k, ausgang: ausgangVon(k.lauf, fahne) }));
  const wunsch = z.mischen(["erreicht", "vorbei", "verfehlt", "absturz"] as Ausgang[]);
  const gemischt = z.mischen(kandidaten);
  let gewaehlt = gemischt[0];
  for (const w of wunsch) {
    const k = gemischt.find((x) => x.ausgang === w);
    if (k) {
      gewaehlt = k;
      break;
    }
  }
  const { programm, lauf, ausgang } = gewaehlt;
  const optionen = z.mischen(["erreicht", "vorbei", "verfehlt", "absturz"] as Ausgang[]).map((a, i) => ({ id: `o${i}`, ausgang: a }));
  const satz: Record<Ausgang, string> = {
    erreicht: `Nutrotto steht am Ende auf ${feldText(lauf.ende)}, genau auf der Fahne.`,
    vorbei: `Nutrotto läuft über die Fahne auf ${feldText(fahne)} hinaus und steht am Ende auf ${feldText(lauf.ende)}.`,
    verfehlt: `Nutrotto steht am Ende auf ${feldText(lauf.ende)}, die Fahne liegt auf ${feldText(fahne)}. Er betritt sie nie.`,
    absturz: "Nutrotto stürzt ab, weil er gegen einen Fels, ins Wasser oder aus der Welt läuft.",
  };
  return {
    id: ZIEL_PRUEFEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_PRUEFEN),
    titel: "Löst das Programm die Aufgabe?",
    auftrag: "Die Aufgabe: Nutrotto soll am Ende auf der Fahne stehen. Führe das Programm aus. Was passiert?",
    info: {
      titel: "Ein Programm überprüfen",
      absaetze: [
        "Ein Programm überprüfen heißt: ausführen und das Ergebnis mit der Aufgabe vergleichen. Hier lautet die Aufgabe: Nutrotto soll auf der Fahne stehen.",
        "Es gibt drei Grundfälle: Das Programm erreicht das Ziel, es verfehlt das Ziel (Nutrotto betritt die Fahne nie oder läuft über sie hinaus), oder es stürzt ab, weil Nutrotto gegen einen Fels, ins Wasser oder aus der Welt läuft.",
      ],
    },
    tipps: [
      "Führe das Programm mit dem Finger aus. Schreibe nach jedem Befehl auf, auf welchem Feld Nutrotto steht.",
      "Vergleiche am Ende das Feld, auf dem Nutrotto steht, mit dem Feld der Fahne. Achte auch darauf, ob er unterwegs irgendwo anstößt.",
      `Die Fahne steht auf ${feldText(fahne)}. Achte darauf, ob Nutrotto dieses Feld unterwegs betritt und ob er dort stehen bleibt.`,
    ],
    erklaerung: `${satz[ausgang]} ${ausgang === "erreicht" ? "Das Programm löst die Aufgabe." : "Das Programm löst die Aufgabe nicht."}`,
    reiz: { art: "programm", programm, darstellung: darstellungWaehlen(seed), welt: { karte } },
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: text(AUSGANG_TEXT[o.ausgang]),
      text: AUSGANG_TEXT[o.ausgang],
      ...(o.ausgang === ausgang ? {} : { hinweis: AUSGANG_HINWEIS[o.ausgang].hinweis, fehlercode: AUSGANG_HINWEIS[o.ausgang].code }),
    })),
    richtig: optionen.find((o) => o.ausgang === ausgang)!.id,
  };
}

// ---------------------------------------------------------------------------
// Programme mit einem Fehler: Hilfen

/** Ein Weg aus drei Wegstücken und zwei Drehungen: genau fünf Blöcke auf oberster Ebene */
function fuenfBloecke(z: Zufall): Program {
  const dreh = () => (z.next() < 0.5 ? linksDrehen() : rechtsDrehen());
  return [wiederhole(z.int(2, 4), vor()), dreh(), wiederhole(z.int(2, 4), vor()), dreh(), wiederhole(z.int(2, 4), vor())];
}

/** Alle Programme, die durch eine Änderung nur am Block `i` entstehen (andere Zahl, andere oder keine Drehung, Block weg) */
function aenderungenAn(programm: Program, i: number): Program[] {
  const k = programm[i];
  const mit = (b: Instruction | undefined): Program => (b ? programm.map((x, j) => (j === i ? b : x)) : programm.filter((_, j) => j !== i));
  if (k.type === "repeat") return [undefined, ...[1, 2, 3, 4, 5, 6].map((n) => wiederhole(n, vor()))].map(mit);
  return [undefined, linksDrehen(), rechtsDrehen(), vor()].map(mit);
}

const FEHLER_ID = "jg9-pruefen-fehler";

/** Ein Programm mit genau einem falschen Block: Welcher Block muss geändert werden? (S) */
export function jg9PruefenFehler(seed: number): AufgabeS {
  const z = zufall(seed);
  const blick = z.int(0, 3) as Blick;
  const richtig = fuenfBloecke(z);
  const karte = karteFuerProgramm(richtig, { blick, rand: 1, fahne: true, karotten: false });
  const soll = laufe(karte, richtig);
  if (soll.fehler || !soll.fahneErreicht) throw new Error(`${FEHLER_ID}: Seed ${seed} erreicht die Fahne nicht`);
  const loest = (p: Program): boolean => {
    const l = laufe(karte, p);
    return !l.fehler && l.fahneErreicht;
  };
  // Ein Fehler, der nur in einem Block behoben werden kann: Mit jeder Änderung an einem anderen Block bleibt das Ziel verfehlt
  const kandidaten = richtig.flatMap((k, i) =>
    k.type === "repeat" && typeof k.count === "number"
      ? [k.count + 1, k.count - 1].filter((n) => n >= 1).map((n) => ({ i, programm: richtig.map((x, j) => (j === i ? wiederhole(n, vor()) : x)) }))
      : [{ i, programm: richtig.map((x, j) => (j === i ? (k.type === "left" ? rechtsDrehen() : linksDrehen()) : x)) }],
  );
  const wahl = z.mischen(kandidaten).find((c) => {
    const l = laufe(karte, c.programm);
    if (l.fehler || l.fahneErreicht) return false;
    return richtig.every((_, j) => j === c.i || !aenderungenAn(c.programm, j).some(loest));
  });
  if (!wahl) throw new Error(`${FEHLER_ID}: Seed ${seed} findet keinen eindeutigen Fehler`);
  const falsch = wahl.programm;
  const optionen = falsch.map((b, i) => ({ id: `o${i}`, nummer: i + 1, text: `Der ${i + 1}. Block von oben: ${blockText(b)}`, istFehler: i === wahl.i }));
  return {
    id: FEHLER_ID,
    seed,
    format: "S",
    ...kopf(ORT_PRUEFEN),
    titel: "Wo steckt der Fehler?",
    auftrag: "Das Programm soll Nutrotto zur Fahne bringen, aber es hat genau einen Fehler. Welcher Block muss geändert werden?",
    tipps: [
      "Führe das Programm aus und vergleiche, wo Nutrotto endet, mit der Fahne. Das Programm hat genau einen Fehler.",
      "Der Fehler ist eine falsche Zahl in einer Wiederholung oder eine falsche Drehrichtung. Ein Block fehlt nicht und es steht auch keiner zu viel da.",
      `Verfolge den Weg Block für Block und schreibe nach jedem Block Feld und Blickrichtung auf. Vergleiche mit dem Weg zur Fahne auf ${feldText(soll.ende)}: Ab welchem Block läuft Nutrotto nicht mehr zur Fahne?`,
    ],
    erklaerung: `Im ${wahl.i + 1}. Block steht „${blockText(falsch[wahl.i])}“. Richtig ist „${blockText(richtig[wahl.i])}“. Mit dieser Änderung endet Nutrotto auf der Fahne, auf ${feldText(soll.ende)}. Eine Änderung an einem anderen Block bringt ihn nicht dorthin.`,
    reiz: { art: "programm", programm: falsch, darstellung: darstellungWaehlen(seed), welt: { karte } },
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: text(o.text),
      text: o.text,
      ...(o.istFehler ? {} : { hinweis: `Am ${o.nummer}. Block liegt es nicht. Auch mit einer anderen Zahl oder Drehrichtung dort kommt Nutrotto nicht zur Fahne.`, fehlercode: "falscher-block" }),
    })),
    richtig: optionen.find((o) => o.istFehler)!.id,
  };
}

const LUECKE_ID = "jg9-pruefen-luecke";

/** Dem Programm fehlt ein Block: Welcher Block gehört an welche Stelle? (S) */
export function jg9PruefenLuecke(seed: number): AufgabeS {
  const z = zufall(seed);
  const blick = z.int(0, 3) as Blick;
  const voll = fuenfBloecke(z);
  const karte = karteFuerProgramm(voll, { blick, rand: 1, fahne: true, karotten: false });
  const soll = laufe(karte, voll);
  if (soll.fehler || !soll.fahneErreicht) throw new Error(`${LUECKE_ID}: Seed ${seed} erreicht die Fahne nicht`);
  const fehlt = z.int(0, voll.length - 1);
  const zeigen = voll.filter((_, i) => i !== fehlt);
  const einfuegen = (stelle: number, block: Instruction): Program => [...zeigen.slice(0, stelle), block, ...zeigen.slice(stelle)];
  const loest = (stelle: number, block: Instruction): boolean => {
    const l = laufe(karte, einfuegen(stelle, block));
    return !l.fehler && l.fahneErreicht;
  };
  const gesucht = voll[fehlt];
  const stelleText = (s: number) => (s === 0 ? "Ganz oben" : `Nach dem ${s}. Block`);
  const andere = (b: Instruction): Instruction[] =>
    b.type === "repeat" && typeof b.count === "number"
      ? [b.count + 1, b.count - 1].filter((n) => n >= 1).map((n) => wiederhole(n, vor()))
      : [b.type === "left" ? rechtsDrehen() : linksDrehen()];
  const stellen = Array.from({ length: zeigen.length + 1 }, (_, s) => s);
  const wege: { stelle: number; block: Instruction; art: string; hinweis: string }[] = [];
  const kandidaten = [
    ...andere(gesucht).map((b) => ({ stelle: fehlt, block: b, art: "falscher-block", hinweis: "Diese Stelle ist richtig, aber der Block nicht: Mit ihm erreicht Nutrotto die Fahne nicht." })),
    ...stellen.filter((s) => s !== fehlt).map((s) => ({ stelle: s, block: gesucht, art: "falsche-stelle", hinweis: "Dieser Block ist richtig, steht aber an der falschen Stelle: Mit ihm erreicht Nutrotto die Fahne nicht." })),
    ...stellen.filter((s) => s !== fehlt).flatMap((s) => andere(gesucht).map((b) => ({ stelle: s, block: b, art: "falscher-block", hinweis: "Weder die Stelle noch der Block passen: Mit ihm erreicht Nutrotto die Fahne nicht." }))),
  ];
  const gemischt = z.mischen(kandidaten);
  for (const art of ["falscher-block", "falsche-stelle", "falscher-block"]) {
    const k = gemischt.find((c) => c.art === art && !loest(c.stelle, c.block) && !wege.some((w) => w.stelle === c.stelle && blockText(w.block) === blockText(c.block)));
    if (k) wege.push(k);
  }
  if (wege.length < 3 || !loest(fehlt, gesucht)) throw new Error(`${LUECKE_ID}: Seed ${seed} findet keine drei falschen Möglichkeiten`);
  const optionen = z.mischen([{ stelle: fehlt, block: gesucht, art: "", hinweis: "" }, ...wege]).map((o, i) => ({ id: `o${i}`, ...o, text: `${stelleText(o.stelle)}: ${blockText(o.block)}` }));
  const jetzt = laufe(karte, zeigen);
  return {
    id: LUECKE_ID,
    seed,
    format: "S",
    ...kopf(ORT_PRUEFEN),
    titel: "Welcher Block fehlt?",
    auftrag: "Dem Programm fehlt ein Block, damit Nutrotto die Fahne erreicht. Welcher Block gehört an welche Stelle?",
    tipps: [
      "Führe das Programm so aus, wie es dasteht, und sieh nach, wo Nutrotto stehen bleibt und wo er stattdessen hin müsste.",
      "Der fehlende Block ist ein Stück Weg oder eine Drehung. Probiere die Möglichkeiten im Kopf aus: Ändert sich der Weg richtig?",
      `Die Fahne steht auf ${feldText(soll.ende)}. Ohne den fehlenden Block ${jetzt.fehler ? "stürzt Nutrotto ab" : `endet Nutrotto auf ${feldText(jetzt.ende)}`}. Welcher Block bringt ihn an der richtigen Stelle auf den richtigen Weg?`,
    ],
    erklaerung: `Es fehlt „${blockText(gesucht)}“, ${stelleText(fehlt).toLowerCase()}. Mit diesem Block läuft Nutrotto den ganzen Weg und endet auf der Fahne, auf ${feldText(soll.ende)}.`,
    reiz: { art: "programm", programm: zeigen, darstellung: darstellungWaehlen(seed), welt: { karte } },
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: text(o.text),
      text: o.text,
      ...(o.art ? { hinweis: o.hinweis, fehlercode: o.art } : {}),
    })),
    richtig: optionen.find((o) => !o.art)!.id,
  };
}

const AUFGABE_ID = "jg9-pruefen-aufgabe";

/** Die drei Programme dieser Übung in Worten, ohne verschachtelte Klammern: „wiederhole 6 mal (sammeln, wenn vor Nutrotto eine Karotte liegt, und danach vorwärts)“ */
function aufgabeText(programm: Program): string {
  const k = programm[0];
  if (k.type !== "repeat") return programmBeschreibung(programm);
  const teile = k.body.map((b) => (b.type === "if" ? "sammeln, wenn vor Nutrotto eine Karotte liegt" : b.type === "move" ? "vorwärts" : "sammeln"));
  const text = teile.map((t, i) => (i === 0 ? t : t.includes(",") || teile[i - 1].includes(",") ? `, und danach ${t}` : ` und danach ${t}`)).join("");
  return `wiederhole ${typeof k.count === "number" ? k.count : "…"} mal (${text})`;
}

/** Eine Aufgabe in Worten und drei Programme: Welches löst sie wirklich (alle Karotten, dann Fahne)? (S) */
export function jg9PruefenAufgabe(seed: number): AufgabeS {
  const z = zufall(seed);
  const laenge = z.int(5, 7);
  const karotten = z.auswahl(Array.from({ length: laenge - 1 }, (_, i) => i + 1), z.int(2, 3));
  const startSpalte = z.int(0, 1);
  const breite = startSpalte + laenge + 1 + z.int(0, 1);
  const raster = Array.from({ length: 3 }, () => Array.from({ length: breite }, () => "."));
  for (const p of karotten) raster[1][startSpalte + p] = "k";
  raster[1][startSpalte] = ">";
  raster[1][startSpalte + laenge] = "F";
  for (const s of z.auswahl(Array.from({ length: breite }, (_, i) => i), 2)) raster[z.next() < 0.5 ? 0 : 2][s] = "#";
  const waagerecht = raster.map((r) => r.join(""));
  const karte = z.next() < 0.4 ? senkrecht(waagerecht) : waagerecht;
  const sammelnUndGehen = [wenn("carrot", [sammeln()]), vor()];
  const richtig: Program = [wiederhole(laenge, ...sammelnUndGehen)];
  const ok = laufe(karte, richtig);
  if (ok.fehler || !ok.erfolg) throw new Error(`${AUFGABE_ID}: Seed ${seed} gelingt nicht`);
  const fallen: { art: string; programm: Program }[] = [
    { art: "zaehlfehler", programm: [wiederhole(laenge - 1, ...sammelnUndGehen)] },
    { art: "karotte-ausgelassen", programm: [wiederhole(laenge, vor())] },
    { art: "reihenfolge-vertauscht", programm: [wiederhole(laenge, vor(), wenn("carrot", [sammeln()]))] },
    { art: "sammeln-ohne-pruefen", programm: [wiederhole(laenge, sammeln(), vor())] },
  ];
  const falsche = z
    .mischen(fallen)
    .map((f) => ({ ...f, lauf: laufe(karte, f.programm) }))
    .filter((f) => !f.lauf.erfolg)
    .slice(0, 2);
  if (falsche.length < 2) throw new Error(`${AUFGABE_ID}: Seed ${seed} findet keine zwei falschen Programme`);
  const darstellung = darstellungWaehlen(seed);
  const alle = z.mischen([{ art: "", programm: richtig, lauf: ok }, ...falsche]).map((o, i) => ({ ...o, id: `o${i}`, name: `Programm ${BUCHSTABEN[i]}` }));
  const wie = (l: ReturnType<typeof laufe>): string =>
    `${l.karotten} von ${l.karottenInWelt} Karotten gesammelt, ${l.fehler ? "danach stürzt es ab" : l.fahneErreicht ? "am Ende steht Nutrotto auf der Fahne" : "am Ende steht Nutrotto nicht auf der Fahne"}`;
  return {
    id: AUFGABE_ID,
    seed,
    format: "S",
    ...kopf(ORT_PRUEFEN),
    titel: "Welches Programm löst die Aufgabe?",
    auftrag: "Nutrotto soll alle Karotten einsammeln und am Ende auf der Fahne stehen. Welches Programm schafft das?",
    tipps: [
      "Probiere jedes Programm aus. Es muss zwei Dinge schaffen: alle Karotten sammeln und auf der Fahne enden.",
      "Nutrotto sammelt nur die Karotte direkt vor ihm. Betritt er ihr Feld, ohne sie zu sammeln, ist sie verloren.",
      "Prüfe bei jedem Programm zwei Dinge einzeln: Wie viele Schritte macht es, und in welcher Reihenfolge prüft und sammelt es?",
    ],
    erklaerung: `Nur ${alle.find((o) => !o.art)!.name} schafft beides: Es prüft vor jedem Schritt, ob eine Karotte vor Nutrotto liegt, sammelt sie dann ein und geht erst danach weiter. Mit ${laenge} Durchläufen kommt er genau auf die Fahne. ${alle
      .filter((o) => o.art)
      .map((o) => `${o.name}: ${wie(o.lauf)}.`)
      .join(" ")}`,
    reiz: { art: "programm", welt: { karte } },
    optionen: alle.map((o) => ({
      id: o.id,
      anzeige: alsProgramm(o.programm, darstellung, o.name),
      text: `${o.name}: ${aufgabeText(o.programm)}`,
      ...(o.art ? { hinweis: `Bei diesem Programm hat Nutrotto ${wie(o.lauf)}. Die Aufgabe verlangt beides.`, fehlercode: o.art } : {}),
    })),
    richtig: alle.find((o) => !o.art)!.id,
  };
}

const BESCHREIBUNG_ID = "jg9-pruefen-beschreibung";

/** Ein Programm (Wegstücke und Drehungen) in Worten, wie man es erzählen würde */
function inWorten(programm: Program): string {
  const teile: { art: "s" | "d"; n: number; rechts?: boolean }[] = [];
  const felder = (n: number) => `${n} ${n === 1 ? "Feld" : "Felder"}`;
  for (const k of programm) {
    const n = k.type === "move" ? 1 : k.type === "repeat" && typeof k.count === "number" && k.body.every((b) => b.type === "move") ? k.count * k.body.length : 0;
    const letzte = teile[teile.length - 1];
    if (n && letzte?.art === "s") letzte.n += n;
    else if (n) teile.push({ art: "s", n });
    else if (istDrehung(k)) teile.push({ art: "d", n: 1, rechts: k.type === "right" });
    else throw new Error("inWorten kennt nur Schritte und Drehungen");
  }
  const saetze = teile.map((t) => (t.art === "s" ? `geht ${felder(t.n)} vor` : `dreht sich nach ${t.rechts ? "rechts" : "links"}`));
  return saetze.length > 1 ? `${saetze.slice(0, -1).join(", ")} und ${saetze[saetze.length - 1]}` : saetze[0];
}

/** Drei Programme, drei Beschreibungen: Welche passt zu welchem Programm? (Z; Algorithmus in eigenen Worten) */
export function jg9PruefenBeschreibung(seed: number): AufgabeZ {
  const z = zufall(seed);
  const a = z.int(2, 4);
  let b = z.int(2, 4);
  while (b === a) b = z.int(2, 4);
  const richtungen = z.next() < 0.5 ? [rechtsDrehen, linksDrehen] : [linksDrehen, rechtsDrehen];
  const folgen: Program[] = [
    [...gehe(a), richtungen[0](), ...gehe(b)],
    [...gehe(a), richtungen[1](), ...gehe(b)],
    [...gehe(b), richtungen[0](), ...gehe(a)],
  ];
  const darstellung = darstellungWaehlen(seed);
  const links = z.mischen(folgen).map((p, i) => ({ id: `l${i}`, programm: p, wort: `Nutrotto ${inWorten(p)}.` }));
  const rechts = z.mischen(links).map((l, i) => ({ id: `r${i}`, wort: l.wort }));
  if (new Set(rechts.map((r) => r.wort)).size !== 3) throw new Error(`${BESCHREIBUNG_ID}: Seed ${seed} ergibt gleiche Beschreibungen`);
  return {
    id: BESCHREIBUNG_ID,
    seed,
    format: "Z",
    ...kopf(ORT_PRUEFEN),
    titel: "Beschreibung und Programm",
    auftrag: "Jedes Programm lässt sich in eigenen Worten beschreiben. Ordne jedem Programm die Beschreibung zu, die genau dazu passt.",
    tipps: [
      "Lies zuerst eine Beschreibung und suche dann das Programm, das genau das tut.",
      "Die drei Programme sind fast gleich. Sie unterscheiden sich in der Zahl der Schritte, in der Drehrichtung oder in der Reihenfolge.",
      "Gehe jedes Programm Befehl für Befehl durch und sprich mit: „Nutrotto geht … Felder vor, dreht sich …“. Dann vergleichst du mit den Beschreibungen.",
    ],
    erklaerung: `Eine Beschreibung in Worten passt nur zu einem Programm, wenn Zahl der Schritte, Drehrichtung und Reihenfolge übereinstimmen. Zum Beispiel beschreibt „Nutrotto geht 5 Felder vor.“ nur ein einziges Wegstück und passt zu keinem der drei Programme.`,
    links: links.map((l) => ({ id: l.id, anzeige: alsProgramm(l.programm, darstellung) })),
    rechts: rechts.map((r) => ({ id: r.id, anzeige: text(r.wort) })),
    loesung: Object.fromEntries(links.map((l) => [l.id, rechts.find((r) => r.wort === l.wort)!.id])),
    hinweis: "Vergleiche bei jedem Programm die Zahl der Schritte, die Drehrichtung und die Reihenfolge.",
  };
}

const WELTEN_ID = "jg9-pruefen-welten";

/** Dasselbe Programm in mehreren Welten: In welchen steht Nutrotto am Ende auf der Fahne? (S, Mehrfachauswahl) */
export function jg9PruefenWelten(seed: number): AufgabeS {
  const z = zufall(seed);
  const blick = z.int(0, 3) as Blick;
  const dreh = z.next() < 0.5 ? rechtsDrehen : linksDrehen;
  const programm: Program = [...gehe(z.int(2, 4)), dreh(), ...gehe(z.int(2, 3))];
  const basis = karteFuerProgramm(programm, { blick, rand: 1, fahne: true, karotten: false });
  const soll = laufe(basis, programm);
  if (soll.fehler || !soll.fahneErreicht) throw new Error(`${WELTEN_ID}: Seed ${seed} erreicht die Fahne nicht`);
  const fahne = soll.ende;
  const frei = (karte: readonly string[]): Feld[] =>
    karte.flatMap((zeile, zi) => [...zeile].map((c, si) => ({ c, f: { spalte: si + 1, zeile: zi + 1 } }))).filter((x) => x.c === "." && !soll.weg.some((w) => gleichesFeld(w, x.f))).map((x) => x.f);
  const mitFels = (karte: string[]): string[] => {
    const f = z.pick(frei(karte));
    return setzeFeld(karte, f, "#");
  };
  const naechster: Feld = { spalte: fahne.spalte + [0, 1, 0, -1][soll.blick], zeile: fahne.zeile + [-1, 0, 1, 0][soll.blick] };
  const davor = soll.weg[soll.weg.length - 2];
  const arten: Record<string, () => string[]> = {
    passt: () => mitFels(basis),
    "fahne-weiter": () => (gleichesFeld(naechster, soll.weg[0]) ? basis : setzeFeld(setzeFeld(basis, fahne, "."), naechster, "F")),
    "fahne-davor": () => setzeFeld(setzeFeld(basis, fahne, "."), davor, "F"),
    "fels-im-weg": () => setzeFeld(basis, z.pick(soll.weg.slice(1, -1)), "#"),
    "anderer-blick": () => {
      const b = ((blick + z.pick([1, 3])) % 4) as Blick;
      return setzeFeld(basis, soll.weg[0], START_ZEICHEN[b]);
    },
  };
  const anzahlRichtig = z.int(2, 3);
  const folge = [...Array.from({ length: anzahlRichtig }, () => "passt"), ...z.auswahl(["fahne-weiter", "fahne-davor", "fels-im-weg", "anderer-blick"], 5 - anzahlRichtig)];
  const welten: { karte: string[]; lauf: ReturnType<typeof laufe>; richtig: boolean }[] = [];
  for (const art of z.mischen(folge)) {
    let karte = arten[art]();
    for (let i = 0; i < 20 && welten.some((w) => w.karte.join("/") === karte.join("/")); i++) karte = art === "passt" ? mitFels(karte) : karte;
    const lauf = laufe(karte, programm);
    const richtig = !lauf.fehler && lauf.fahneErreicht;
    if (richtig !== (art === "passt") || welten.some((w) => w.karte.join("/") === karte.join("/"))) throw new Error(`${WELTEN_ID}: Seed ${seed} ergibt widersprüchliche Welten (${art})`);
    welten.push({ karte, lauf, richtig });
  }
  const optionen = welten.map((w, i) => ({ id: `o${i}`, name: `Welt ${BUCHSTABEN[i]}`, ...w }));
  const richtigMehrere = optionen.filter((o) => o.richtig).map((o) => o.id);
  return {
    id: WELTEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_PRUEFEN),
    titel: "In welchen Welten klappt es?",
    auftrag: "Nutrotto führt das Programm in fünf Welten aus. In welchen steht er am Ende auf der Fahne? Wähle alle.",
    tipps: [
      "Führe das Programm in jeder Welt einzeln aus. Nutrotto startet immer auf dem Feld mit dem Pfeil.",
      "Achte in jeder Welt auf die Blickrichtung am Start, auf Felsen im Weg und darauf, wo die Fahne steht.",
      "Das Programm legt immer denselben Weg zurück, wenn nichts im Weg ist. Vergleiche, ob die Fahne genau am Ende dieses Weges liegt.",
    ],
    erklaerung: `Das Programm führt Nutrotto immer denselben Weg. Es klappt nur dort, wo die Fahne genau am Ende dieses Weges liegt, Nutrotto in dieselbe Richtung startet und nichts im Weg ist. Das sind ${optionen.filter((o) => o.richtig).map((o) => o.name).join(", ")}.`,
    reiz: { art: "programm", programm, darstellung: darstellungWaehlen(seed) },
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: { art: "programm", welt: { karte: o.karte }, unterschrift: o.name },
      text: `${o.name}: ${weltText(o.karte)}`,
      ...(o.richtig ? {} : { hinweis: o.lauf.fehler ? "In dieser Welt stürzt das Programm ab." : `In dieser Welt steht Nutrotto am Ende auf ${feldText(o.lauf.ende)}, nicht auf der Fahne.`, fehlercode: "welt-nicht-geprueft" }),
    })),
    richtig: richtigMehrere[0],
    richtigMehrere,
  };
}

// ===========================================================================
// jg9-2-4 Variablen und Wertzuweisung (Werte immer mit der Kurs-Engine nachgerechnet)

const NAMENSPAARE = [
  ["a", "b"],
  ["x", "y"],
  ["punkte", "bonus"],
  ["alt", "neu"],
] as const;

/** Der Wert einer Variablen nach dem Lauf als Zahl (wirft, wenn sie fehlt oder keine Zahl ist) */
function zahlVon(l: ReturnType<typeof laufeMitVariablen>, name: string): number {
  const w = l.variablen[name];
  if (typeof w !== "number") throw new Error(`Variable ${name} hat keinen Zahlenwert`);
  return w;
}

const VARIABLE_WERT_ID = "jg9-variable-wert";

/** Wertzuweisungen von oben nach unten: Welchen Wert hat die Variable am Ende? (T; Erarbeitung mit Info-Kasten) */
export function jg9VariableWert(seed: number): AufgabeT {
  const z = zufall(seed);
  const [a, b] = z.pick(NAMENSPAARE);
  const v1 = z.int(2, 9);
  const v2 = z.int(2, 9);
  // Die letzte Zeile ändert immer die gefragte Variable, sonst stünde die Lösung schon im Programm
  const vierte: { zeile: Program; ziel: string }[] = [
    { zeile: [aendere(a, 3)], ziel: a },
    { zeile: [setze(b, rechne("+", wertVon(b), 1))], ziel: b },
    { zeile: [setze(b, rechne("*", wertVon(a), 2))], ziel: b },
    { zeile: [setze(a, rechne("-", wertVon(a), wertVon(b)))], ziel: a },
  ];
  let gefragt: string = a;
  let programm: Program = [];
  let lauf = laufeMitVariablen([]);
  for (const v of z.mischen(vierte)) {
    gefragt = v.ziel;
    programm = [setze(a, v1), setze(b, v2), setze(a, rechne("+", wertVon(a), wertVon(b))), ...v.zeile];
    lauf = laufeMitVariablen(programm);
    if (!lauf.fehler && [a, b].every((n) => typeof lauf.variablen[n] === "number" && (lauf.variablen[n] as number) >= 1 && (lauf.variablen[n] as number) <= 99)) break;
    programm = [];
  }
  if (!programm.length) throw new Error(`${VARIABLE_WERT_ID}: Seed ${seed} findet kein brauchbares Programm`);
  const wert = zahlVon(lauf, gefragt);
  const nachDrei = laufeMitVariablen(programm.slice(0, 3));
  return {
    id: VARIABLE_WERT_ID,
    seed,
    format: "T",
    ...kopf(ORT_VARIABLEN),
    titel: "Welchen Wert hat die Variable?",
    auftrag: `Das Programm setzt und ändert Variablen. Welchen Wert hat ${gefragt} nach dem Programm?`,
    info: {
      titel: "Variable und Wertzuweisung",
      absaetze: [
        "Eine Variable ist ein Platz im Speicher mit einem Namen. Sie speichert einen Wert, zum Beispiel eine Zahl.",
        "Mit einer Wertzuweisung wie „punkte = 5“ bekommt die Variable einen Wert. Hatte sie schon einen, wird er überschrieben.",
        "Bei „punkte = punkte + 2“ wird zuerst die rechte Seite mit dem alten Wert von punkte ausgerechnet. Danach steht das Ergebnis in punkte.",
      ],
    },
    tipps: [
      "Gehe die Zeilen von oben nach unten durch und schreibe nach jeder Zeile die Werte aller Variablen auf.",
      `Bei „${a} = ${a} + ${b}“ rechnest du zuerst rechts, mit den Werten, die ${a} und ${b} in diesem Moment haben. Das Ergebnis kommt in ${a}.`,
      `Die letzte Zeile ändert ${gefragt}. Rechne zuerst die Zeilen davor der Reihe nach durch, halte nach jeder Zeile die neuen Werte fest und führe erst dann die letzte Zeile mit genau diesen Werten aus.`,
    ],
    erklaerung: `Nach den ersten beiden Zeilen ist ${a} = ${v1} und ${b} = ${v2}. In der dritten Zeile steht rechts ${v1} + ${v2}, das Ergebnis ${zahlVon(nachDrei, a)} kommt in ${a}. Die letzte Zeile ändert noch einen Wert. Am Ende gilt ${a} = ${zahlVon(lauf, a)} und ${b} = ${zahlVon(lauf, b)}.`,
    reiz: [alsProgramm(programm, darstellungWaehlen(seed))],
    eingabe: { label: `Wert von ${gefragt}`, platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(wert)],
    hinweis: "Rechne Zeile für Zeile und benutze immer die Werte, die die Variablen in dieser Zeile gerade haben.",
  };
}

const TABELLE_ID = "jg9-variable-tabelle";

/** Tracetabelle: Werte zweier Variablen nach jedem Durchlauf einer Wiederholung (K) */
export function jg9VariableTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const [a, b] = z.pick(NAMENSPAARE);
  const a0 = z.int(2, 6);
  const b0 = z.int(1, 5);
  const c = z.int(2, 3);
  const rumpf: Instruction[] = z.pick([
    [aendere(a, c), setze(b, rechne("+", wertVon(a), wertVon(b)))],
    [setze(a, rechne("+", wertVon(a), wertVon(b))), aendere(b, 1)],
    [setze(b, rechne("*", wertVon(a), 2)), aendere(a, 1)],
    [aendere(a, wertVon(b)), aendere(b, 1)],
  ]);
  const durchlaeufe = z.int(3, 4);
  const start: Program = [setze(a, a0), setze(b, b0)];
  const programm: Program = [...start, wiederhole(durchlaeufe, ...rumpf)];
  const zeilen: (readonly KZelle[])[] = [];
  for (let k = 0; k <= durchlaeufe; k++) {
    const lauf = laufeMitVariablen([...start, ...(k ? [wiederhole(k, ...rumpf)] : [])]);
    if (lauf.fehler) throw new Error(`${TABELLE_ID}: Seed ${seed} läuft nicht (${lauf.fehler.text})`);
    const [wa, wb] = [zahlVon(lauf, a), zahlVon(lauf, b)];
    if (wa > 999 || wb > 999) throw new Error(`${TABELLE_ID}: Seed ${seed} ergibt zu große Werte`);
    zeilen.push(k === 0 ? ["Start", String(wa), String(wb)] : [`Nach Durchlauf ${k}`, { erwartet: [String(wa)], platzhalter: a }, { erwartet: [String(wb)], platzhalter: b }]);
  }
  return {
    id: TABELLE_ID,
    seed,
    format: "K",
    ...kopf(ORT_VARIABLEN),
    titel: "Variablen Schritt für Schritt",
    auftrag: `Trage die Werte von ${a} und ${b} nach jedem Durchlauf der Wiederholung ein. Die Startwerte stehen schon da.`,
    tipps: [
      "Fülle die Tabelle Zeile für Zeile aus. Jede Zeile beginnt mit den Werten aus der Zeile darüber.",
      "In einem Durchlauf rechnest du die Zeilen der Wiederholung von oben nach unten. Eine Zeile rechnet mit den Werten, die in diesem Moment gelten: Hat eine Zeile davor einen Wert geändert, den die nächste braucht, gilt für sie der neue Wert.",
      `Beginne mit Durchlauf 1: Nimm die Startwerte, führe die erste Zeile der Wiederholung aus und schreibe den neuen Wert auf. Dann kommt die zweite Zeile.`,
    ],
    erklaerung: `Die Wiederholung läuft ${durchlaeufe} mal. In jedem Durchlauf werden die beiden Zeilen nacheinander ausgeführt, und die neuen Werte sind der Ausgangspunkt für den nächsten Durchlauf.`,
    kopf: ["Zeitpunkt", a, b],
    zeilen,
    reiz: alsProgramm(programm, darstellungWaehlen(seed)),
    hinweis: "Rechne jeden Durchlauf mit den Werten aus der Zeile darüber und beachte die Reihenfolge der beiden Zeilen.",
  };
}

const ZAEHLER_ID = "jg9-variable-zaehler";

/** Karotten zählen: Welchen Wert hat der Zähler (oder die Punkte) am Ende? (T) */
export function jg9VariableZaehler(seed: number): AufgabeT {
  const z = zufall(seed);
  const { karte, durchlaeufe } = karottenReihe(z);
  const zaehler = z.pick(["karotten", "zaehler"]);
  const faktor = z.int(2, 5);
  const mitPunkten = z.next() < 0.5;
  const programm: Program = [
    setze(zaehler, 0),
    wiederhole(durchlaeufe, wenn("carrot", [sammeln(), aendere(zaehler, 1)]), vor()),
    ...(mitPunkten ? [setze("punkte", rechne("*", wertVon(zaehler), faktor))] : []),
  ];
  const lauf = laufeMitVariablen(programm, karte);
  if (lauf.fehler || lauf.karotten < 1 || lauf.karotten === lauf.karottenInWelt || zahlVon(lauf, zaehler) !== lauf.karotten) throw new Error(`${ZAEHLER_ID}: Seed ${seed} ergibt keine brauchbare Welt`);
  const gefragt = mitPunkten ? "punkte" : zaehler;
  const wert = zahlVon(lauf, gefragt);
  return {
    id: ZAEHLER_ID,
    seed,
    format: "T",
    ...kopf(ORT_VARIABLEN),
    titel: "Karotten in einer Variablen zählen",
    auftrag: `Nutrotto führt das Programm aus. „wenn Karotte“ prüft das Feld direkt vor ihm. Welchen Wert hat die Variable ${gefragt} am Ende?`,
    tipps: [
      "Gehe das Programm durch. Wie oft läuft die Wiederholung, und was tut Nutrotto in jedem Durchlauf?",
      `Die Variable ${zaehler} wird nur um 1 erhöht, wenn Nutrotto wirklich eine Karotte sammelt. Sie zählt also die gesammelten Karotten.`,
      mitPunkten
        ? `Finde zuerst heraus, wie viele Karotten Nutrotto in den ${durchlaeufe} Durchläufen vor sich findet. Dann rechnest du die letzte Zeile aus.`
        : `Nutrotto prüft in ${durchlaeufe} Durchläufen ${durchlaeufe} Felder vor sich. Zähle die Karotten auf diesen Feldern.`,
    ],
    erklaerung: `Die Variable ${zaehler} startet bei 0 und wird bei jeder gesammelten Karotte um 1 erhöht. Nutrotto sammelt ${lauf.karotten} Karotten, also gilt am Ende ${zaehler} = ${lauf.karotten}.${mitPunkten ? ` Danach wird punkte auf ${lauf.karotten} mal ${faktor} gesetzt: ${wert}.` : ""}`,
    reiz: [{ art: "programm", programm, darstellung: darstellungWaehlen(seed), welt: { karte } }],
    eingabe: { label: `Wert von ${gefragt}`, platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(wert)],
    hinweis: "Die Variable wird nur erhöht, wenn Nutrotto eine Karotte sammelt. Karotten in anderen Reihen sieht er nicht.",
  };
}

const TAUSCH_ID = "jg9-variable-tausch";

/** Zwei Werte tauschen: Welches Programm tauscht wirklich? (S; die Wertzuweisung überschreibt) */
export function jg9VariableTausch(seed: number): AufgabeS {
  const z = zufall(seed);
  const [a, b] = z.pick([["a", "b"], ["x", "y"], ["links", "rechts"]] as const);
  const h = "hilf";
  const wa = z.int(2, 6);
  const wb = z.int(wa + 1, 9);
  const start: Program = [setze(a, wa), setze(b, wb)];
  const kopieren = (nach: string, von: string): Instruction => setze(nach, wertVon(von));
  const richtige: Program[] = [
    [kopieren(h, a), kopieren(a, b), kopieren(b, h)],
    [kopieren(h, b), kopieren(b, a), kopieren(a, h)],
  ];
  const startwert = (v: string): number => (v === a ? wa : wb);
  // Rückmeldung: welche Zuweisung welchen Wert überschreibt (x wird zuerst überschrieben, y danach falsch gesetzt)
  const ueberschreibt = (x: string, y: string): string =>
    `Die erste Zuweisung setzt ${x} auf den Wert von ${y}. Dabei wird der alte Wert ${startwert(x)} von ${x} überschrieben und ist weg. Die zweite Zuweisung setzt ${y} auf den Wert von ${x}, und der ist jetzt ${startwert(y)}.`;
  const ohneHilf = (x: string, y: string): string =>
    `Die erste Zuweisung speichert den Wert ${startwert(x)} von ${x} in ${h}. Die zweite setzt ${x} auf den Wert von ${y} und überschreibt so den alten Wert ${startwert(x)} von ${x}. Die dritte setzt ${y} auf den Wert von ${x}, also auf ${startwert(y)}, statt auf den Wert von ${h}.`;
  const falsche: { programm: Program; art: string; text: string }[] = [
    { programm: [kopieren(a, b), kopieren(b, a)], art: "zuweisung-ueberschreibt", text: ueberschreibt(a, b) },
    { programm: [kopieren(b, a), kopieren(a, b)], art: "zuweisung-ueberschreibt", text: ueberschreibt(b, a) },
    { programm: [kopieren(h, a), kopieren(a, b), kopieren(b, a)], art: "hilfsvariable-nicht-benutzt", text: ohneHilf(a, b) },
    { programm: [kopieren(h, b), kopieren(b, a), kopieren(a, b)], art: "hilfsvariable-nicht-benutzt", text: ohneHilf(b, a) },
  ];
  const ergebnis = (p: Program) => {
    const l = laufeMitVariablen([...start, ...p]);
    if (l.fehler) throw new Error(`${TAUSCH_ID}: Seed ${seed} läuft nicht (${l.fehler.text})`);
    return { a: zahlVon(l, a), b: zahlVon(l, b) };
  };
  const richtig = z.pick(richtige);
  const rErg = ergebnis(richtig);
  if (rErg.a !== wb || rErg.b !== wa) throw new Error(`${TAUSCH_ID}: Seed ${seed} tauscht nicht`);
  const zwei = z.auswahl(falsche, 2).map((f) => ({ ...f, erg: ergebnis(f.programm) }));
  if (zwei.some((f) => f.erg.a === wb && f.erg.b === wa)) throw new Error(`${TAUSCH_ID}: Seed ${seed} hat ein falsches Programm, das doch tauscht`);
  const alle = z.mischen([{ programm: richtig, art: "", text: "", erg: rErg }, ...zwei]).map((o, i) => ({ ...o, id: `o${i}`, name: `Programm ${BUCHSTABEN[i]}` }));
  const darstellung = darstellungWaehlen(seed);
  return {
    id: TAUSCH_ID,
    seed,
    format: "S",
    ...kopf(ORT_VARIABLEN),
    titel: "Werte tauschen",
    auftrag: `Am Anfang gilt ${a} = ${wa} und ${b} = ${wb}. Am Ende soll ${a} = ${wb} und ${b} = ${wa} gelten. Welches Programm tauscht die Werte?`,
    tipps: [
      "Führe jedes Programm mit den Startwerten aus und schreibe nach jeder Zeile die Werte aller Variablen auf.",
      "Eine Wertzuweisung überschreibt den alten Wert. Ist er einmal weg, kommt er nicht zurück, wenn du ihn dir nicht vorher woanders merkst.",
      `Die Variable ${h} dient als Zwischenspeicher. Prüfe, ob der alte Wert von ${a} oder ${b} dort gespeichert wird, bevor er überschrieben wird.`,
    ],
    erklaerung: `Beim Tauschen muss ein Wert zuerst in ${h} gerettet werden, bevor ihn die nächste Zuweisung überschreibt. ${alle.find((o) => !o.art)!.name} tut das und endet mit ${a} = ${wb}, ${b} = ${wa}. ${alle
      .filter((o) => o.art)
      .map((o) => `${o.name} endet mit ${a} = ${o.erg.a}, ${b} = ${o.erg.b}.`)
      .join(" ")}`,
    reiz: { art: "text", text: `Startwerte: ${a} = ${wa}, ${b} = ${wb}` },
    optionen: alle.map((o) => ({
      id: o.id,
      anzeige: alsProgramm(o.programm, darstellung, o.name),
      text: `${o.name}: ${programmBeschreibung(o.programm)}`,
      ...(o.art ? { hinweis: `${o.text} Am Ende gilt ${a} = ${o.erg.a} und ${b} = ${o.erg.b}.`, fehlercode: o.art } : {}),
    })),
    richtig: alle.find((o) => !o.art)!.id,
    ohneBuehne: true,
  };
}

const LUECKE_VAR_ID = "jg9-variable-luecke";

/** Eine Zahl im Programm fehlt: Welche Zahl führt zum Zielwert der Variablen? (S; Startwert, Schrittweite oder Durchläufe) */
export function jg9VariableLuecke(seed: number): AufgabeS {
  const z = zufall(seed);
  const name = z.pick(["zaehler", "summe", "punkte"]);
  const art = z.pick(["start", "schritt", "anzahl"] as const);
  let s0 = z.int(1, 9);
  const n = z.int(3, 6);
  let c = z.int(2, 5);
  // Startwert, Durchläufe und Schrittweite sind verschieden, damit die gesuchte Zahl nicht einfach eine andere im Programm ist
  while (c === n) c = z.int(2, 5);
  while (s0 === n || s0 === c) s0 = z.int(1, 9);
  const ziel = s0 + n * c;
  const [richtigerWert, hinweis3] =
    art === "start"
      ? [s0, `Wie oft läuft die Wiederholung, und was addiert sie jedes Mal? Wie viel muss ${name} am Anfang haben, damit am Ende ${ziel} herauskommt?`]
      : art === "schritt"
        ? [c, `${name} startet bei ${s0} und soll ${ziel} erreichen. Wie viel muss die Wiederholung insgesamt dazutun, und wie oft läuft sie?`]
        : [n, `${name} startet bei ${s0}, jeder Durchlauf bringt ${c} dazu, und das Ziel ist ${ziel}. Wie viel muss insgesamt dazukommen?`];
  const fuelle = (v: number): Program => {
    const startWert = art === "start" ? v : s0;
    const anzahl = art === "anzahl" ? v : n;
    const schritt = art === "schritt" ? v : c;
    return [setze(name, startWert), wiederhole(anzahl, aendere(name, schritt))];
  };
  const wirkung = (v: number): number => {
    const l = laufeMitVariablen(fuelle(v));
    if (l.fehler) throw new Error(`${LUECKE_VAR_ID}: Seed ${seed} läuft nicht (${l.fehler.text})`);
    return zahlVon(l, name);
  };
  if (wirkung(richtigerWert) !== ziel) throw new Error(`${LUECKE_VAR_ID}: Seed ${seed} stimmt nicht`);
  const wunsch = [richtigerWert + 1, richtigerWert - 1, ziel, ziel - n * c + 1, richtigerWert * 2, richtigerWert + 2].filter((v) => v >= 1 && v !== richtigerWert);
  const falsche = [...new Set(z.mischen([...new Set(wunsch)]))].filter((v) => wirkung(v) !== ziel).slice(0, 3);
  if (falsche.length < 3) throw new Error(`${LUECKE_VAR_ID}: Seed ${seed} findet keine drei falschen Zahlen`);
  const optionen = z.mischen([richtigerWert, ...falsche]).map((v, i) => ({ id: `o${i}`, wert: v }));
  const luecke = "???";
  const zeilen =
    art === "start"
      ? [`${name} = ${luecke}`, `wiederhole ${n} mal`, `  ${name} = ${name} + ${c}`]
      : art === "schritt"
        ? [`${name} = ${s0}`, `wiederhole ${n} mal`, `  ${name} = ${name} + ${luecke}`]
        : [`${name} = ${s0}`, `wiederhole ${luecke} mal`, `  ${name} = ${name} + ${c}`];
  const markiert = art === "start" ? 1 : art === "schritt" ? 3 : 2;
  return {
    id: LUECKE_VAR_ID,
    seed,
    format: "S",
    ...kopf(ORT_VARIABLEN),
    titel: "Welche Zahl fehlt?",
    auftrag: `Am Ende soll ${name} den Wert ${ziel} haben. Welche Zahl gehört an die Stelle mit den Fragezeichen?`,
    tipps: [
      "Probiere eine der Zahlen aus und führe das Programm im Kopf aus. Welchen Wert hat die Variable am Ende?",
      "Die Wiederholung zählt Durchlauf für Durchlauf immer wieder denselben Wert dazu. Rechne aus, wie viel sie insgesamt dazutut.",
      hinweis3,
    ],
    erklaerung: `Mit ${richtigerWert} an der markierten Stelle ${art === "start" ? `startet ${name} bei ${richtigerWert}, und die Wiederholung bringt ${n} mal ${c} dazu. Die Rechnung:\n${richtigerWert} + ${n * c} = ${ziel}` : art === "schritt" ? `bringt jeder der ${n} Durchläufe ${c} dazu. Die Rechnung:\n${s0} + ${n} mal ${c} = ${ziel}` : `bringen ${richtigerWert} Durchläufe zu je ${c} zusammen ${richtigerWert * c} dazu. Die Rechnung:\n${s0} + ${richtigerWert * c} = ${ziel}`}`,
    reiz: { art: "code", sprache: "pseudocode", text: zeilen.join("\n"), markiert: [markiert] },
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: text(String(o.wert)),
      text: String(o.wert),
      ...(o.wert === richtigerWert ? {} : { hinweis: `Mit ${o.wert} hat ${name} am Ende den Wert ${wirkung(o.wert)}, nicht ${ziel}.`, fehlercode: "wert-falsch-gerechnet" }),
    })),
    richtig: optionen.find((o) => o.wert === richtigerWert)!.id,
  };
}

const ZAEHLFEHLER_ID = "jg9-variable-fehler";

type VarFehler = "zuruecksetzen" | "immer-zaehlen" | "sonst-zweig" | "falscher-start";

const VAR_FEHLER_TEXT: Record<VarFehler, string> = {
  zuruecksetzen: "Der Zähler wird in jedem Durchlauf wieder auf 0 gesetzt.",
  "immer-zaehlen": "Der Zähler wird bei jedem Feld erhöht, auch wenn keine Karotte da ist.",
  "sonst-zweig": "Der Zähler wird im „sonst“-Zweig erhöht, also wenn keine Karotte da ist.",
  "falscher-start": "Der Zähler beginnt mit einem falschen Startwert.",
};

/** Ein Zähler zählt falsch: Wo liegt der Fehler? (S; Fehlersuche bei Variablen) */
export function jg9VariableFehler(seed: number): AufgabeS {
  const z = zufall(seed);
  const { karte, durchlaeufe } = karottenReihe(z);
  const zaehler = z.pick(["karotten", "zaehler"]);
  const arten: VarFehler[] = ["zuruecksetzen", "immer-zaehlen", "sonst-zweig", "falscher-start"];
  const zaehlen = (): Instruction => aendere(zaehler, 1);
  const bau = (a: VarFehler | "richtig"): Program => {
    const start = setze(zaehler, a === "falscher-start" ? 2 : 0);
    switch (a) {
      case "zuruecksetzen":
        return [start, wiederhole(durchlaeufe, setze(zaehler, 0), wenn("carrot", [sammeln(), zaehlen()]), vor())];
      case "immer-zaehlen":
        return [start, wiederhole(durchlaeufe, wenn("carrot", [sammeln()]), zaehlen(), vor())];
      case "sonst-zweig":
        return [start, wiederhole(durchlaeufe, wenn("carrot", [sammeln()], [zaehlen()]), vor())];
      default:
        return [start, wiederhole(durchlaeufe, wenn("carrot", [sammeln(), zaehlen()]), vor())];
    }
  };
  const gut = laufeMitVariablen(bau("richtig"), karte);
  if (gut.fehler || gut.karotten < 1 || zahlVon(gut, zaehler) !== gut.karotten) throw new Error(`${ZAEHLFEHLER_ID}: Seed ${seed} ergibt keine brauchbare Welt`);
  // Ein Fehler, der in dieser Welt wirklich einen falschen Wert ergibt (nicht zufällig den richtigen)
  const art = z.mischen(arten).find((a) => {
    const l = laufeMitVariablen(bau(a), karte);
    return !l.fehler && zahlVon(l, zaehler) !== gut.karotten;
  });
  if (!art) throw new Error(`${ZAEHLFEHLER_ID}: Seed ${seed} findet keinen Fehler mit falschem Wert`);
  const schlecht = laufeMitVariablen(bau(art), karte);
  const ist = zahlVon(schlecht, zaehler);
  const optionen = z.mischen(arten).map((a, i) => ({ id: `o${i}`, art: a }));
  const hinweisFalsch: Record<VarFehler, string> = {
    zuruecksetzen: "Wird der Zähler im Programm wirklich in jedem Durchlauf auf 0 gesetzt? Sieh dir die Zeilen in der Wiederholung an.",
    "immer-zaehlen": "Steht die Zeile, die den Zähler erhöht, wirklich außerhalb der Bedingung? Sieh genau hin, wo sie steht.",
    "sonst-zweig": "Wird der Zähler im Programm wirklich im „sonst“-Zweig erhöht? Sieh dir an, in welchem Zweig die Zeile steht.",
    "falscher-start": "Beginnt der Zähler im Programm wirklich mit einem falschen Wert? Sieh dir die erste Zeile an.",
  };
  return {
    id: ZAEHLFEHLER_ID,
    seed,
    format: "S",
    ...kopf(ORT_VARIABLEN),
    titel: "Der Zähler zählt falsch",
    auftrag: `${zaehler} soll die gesammelten Karotten zählen. „wenn Karotte“ prüft das Feld vor Nutrotto. Am Ende steht dort ${ist}, richtig wäre ${gut.karotten}. Was ist der Fehler?`,
    tipps: [
      "Führe das Programm Durchlauf für Durchlauf aus und verfolge die Variable. Wann ändert sie sich anders, als sie sollte?",
      "Kontrolliere bei einem Zähler, wann er seinen Startwert bekommt und wann er steigt.",
      `Der Zähler soll genau dann um 1 steigen, wenn Nutrotto eine Karotte sammelt. Vergleiche das mit der Stelle, an der ${zaehler} im Programm geändert wird.`,
    ],
    erklaerung: `${VAR_FEHLER_TEXT[art]} Dadurch steht am Ende ${ist} in ${zaehler} statt ${gut.karotten}. Richtig ist: einmal am Anfang auf 0 setzen und nur zusammen mit dem Sammeln um 1 erhöhen.`,
    reiz: { art: "programm", programm: bau(art), darstellung: darstellungWaehlen(seed), welt: { karte } },
    optionen: optionen.map((o) => ({
      id: o.id,
      anzeige: text(VAR_FEHLER_TEXT[o.art]),
      text: VAR_FEHLER_TEXT[o.art],
      ...(o.art === art ? {} : { hinweis: hinweisFalsch[o.art], fehlercode: `zaehler-${o.art}` }),
    })),
    richtig: optionen.find((o) => o.art === art)!.id,
  };
}

// ---------------------------------------------------------------------------
// Katalog: Reihenfolge im Unterkapitel = Erarbeitung zuerst, geführt vor frei

export const JG9_2_EINTRAEGE: readonly Katalogeintrag[] = [
  // jg9-2-1 Grundbausteine benennen
  eintrag(ORT_BAUSTEINE, { id: JG9_BAUSTEIN_ID, format: "S", titel: "Welcher Baustein ist die markierte Zeile?", generator: jg9BausteinBenennen }),
  eintrag(ORT_BAUSTEINE, { id: ZUORDNEN_ID, format: "Z", titel: "Programmausschnitte und ihre Bausteine", generator: jg9BausteinZuordnen }),
  eintrag(ORT_BAUSTEINE, { id: REIHENFOLGE_ID, format: "O", titel: "Die Sequenz bringen", generator: jg9BausteinReihenfolge }),
  eintrag(ORT_BAUSTEINE, { id: ALLTAG_ID, format: "S", titel: "Bausteine im Alltag", generator: jg9BausteinAlltag }),
  eintrag(ORT_BAUSTEINE, { id: IM_PROGRAMM_ID, format: "S", titel: "Welche Bausteine stecken im Programm?", generator: jg9BausteinImProgramm }),
  eintrag(ORT_BAUSTEINE, { id: STRUKTO_ID, format: "S", titel: "Struktogramm und Pseudocode", generator: jg9BausteinStruktogramm }),
  // jg9-2-2 Programme ausführen
  eintrag(ORT_AUSFUEHREN, { id: BLICK_ID, format: "S", titel: "Wohin schaut Nutrotto am Ende?", generator: jg9ProgrammBlick }),
  eintrag(ORT_AUSFUEHREN, { id: ENDFELD_ID, format: "S", titel: "Wo steht Nutrotto am Ende?", generator: jg9ProgrammEndfeld }),
  eintrag(ORT_AUSFUEHREN, { id: KAROTTEN_ID, format: "T", titel: "Wie viele Karotten sammelt Nutrotto?", generator: jg9ProgrammKarotten }),
  eintrag(ORT_AUSFUEHREN, { id: SCHLEIFE_ID, format: "T", titel: "Wie oft läuft die Schleife?", generator: jg9ProgrammSchleife }),
  eintrag(ORT_AUSFUEHREN, { id: SCHRITTE_ID, format: "T", titel: "Wie viele Felder geht Nutrotto?", generator: jg9ProgrammSchritte }),
  eintrag(ORT_AUSFUEHREN, { id: TRACE_ID, format: "K", titel: "Nutrotto nach jedem Durchlauf", generator: jg9ProgrammTabelle }),
  eintrag(ORT_AUSFUEHREN, { id: AUSWEICHEN_ID, format: "S", titel: "Nutrotto weicht aus", generator: jg9ProgrammAusweichen }),
  // jg9-2-3 Programme überprüfen
  eintrag(ORT_PRUEFEN, { id: ZIEL_PRUEFEN_ID, format: "S", titel: "Löst das Programm die Aufgabe?", generator: jg9PruefenZiel }),
  eintrag(ORT_PRUEFEN, { id: ZIEL_ID, format: "S", titel: "Welches Programm erreicht die Fahne?", generator: jg9ProgrammZiel }),
  eintrag(ORT_PRUEFEN, { id: BESCHREIBUNG_ID, format: "Z", titel: "Beschreibung und Programm", generator: jg9PruefenBeschreibung }),
  eintrag(ORT_PRUEFEN, { id: FEHLER_ID, format: "S", titel: "Wo steckt der Fehler?", generator: jg9PruefenFehler }),
  eintrag(ORT_PRUEFEN, { id: LUECKE_ID, format: "S", titel: "Welcher Block fehlt?", generator: jg9PruefenLuecke }),
  eintrag(ORT_PRUEFEN, { id: AUFGABE_ID, format: "S", titel: "Welches Programm löst die Aufgabe?", generator: jg9PruefenAufgabe }),
  eintrag(ORT_PRUEFEN, { id: WELTEN_ID, format: "S", titel: "In welchen Welten klappt es?", generator: jg9PruefenWelten }),
  // jg9-2-4 Variablen und Wertzuweisung
  eintrag(ORT_VARIABLEN, { id: VARIABLE_WERT_ID, format: "T", titel: "Welchen Wert hat die Variable?", generator: jg9VariableWert }),
  eintrag(ORT_VARIABLEN, { id: TABELLE_ID, format: "K", titel: "Variablen Schritt für Schritt", generator: jg9VariableTabelle }),
  eintrag(ORT_VARIABLEN, { id: ZAEHLER_ID, format: "T", titel: "Karotten in einer Variablen zählen", generator: jg9VariableZaehler }),
  eintrag(ORT_VARIABLEN, { id: TAUSCH_ID, format: "S", titel: "Werte tauschen", generator: jg9VariableTausch }),
  eintrag(ORT_VARIABLEN, { id: LUECKE_VAR_ID, format: "S", titel: "Welche Zahl fehlt?", generator: jg9VariableLuecke }),
  eintrag(ORT_VARIABLEN, { id: ZAEHLFEHLER_ID, format: "S", titel: "Der Zähler zählt falsch", generator: jg9VariableFehler }),
];
