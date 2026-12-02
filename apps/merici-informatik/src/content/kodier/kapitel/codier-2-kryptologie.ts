/**
 * Einführungsphase, Kapitel 2 Kryptologie (Unterkapitel codier-2-1 Transposition, codier-2-2 Substitution, codier-2-3
 * Schlüsselraum und Sicherheit, codier-2-4 Häufigkeitsanalyse, codier-2-5 Verschlüsselte Texte systematisch analysieren,
 * codier-2-6 Vigenère als Erweiterung). Hier darf von Verschlüsselung die Rede sein. Hilfen und ein Beispiel: hilfen.ts.
 *
 * Aufbau jedes Unterkapitels: zuerst eine Erarbeitung (Info-Kasten und eine leichte Frage), danach geführt vor frei.
 * Alles, was sich berechnen lässt (Geheimtexte, Schlüssel, Häufigkeiten, Schlüsselräume), berechnen die Generatoren selbst;
 * nichts davon steht fest im Text. Texte sind deutsche Sätze aus einer eigenen Liste (Großbuchstaben, ohne Umlaute und ß).
 * Personennamen gibt es hier nicht.
 */
import type { Anzeige, AufgabeK, AufgabeO, AufgabeS, AufgabeT, KZelle } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf } from "./hilfen";

const ORT_TRANS = "codier-2-1";
const ORT_SUBST = "codier-2-2";
const ORT_RAUM = "codier-2-3";
const ORT_HAEUF = "codier-2-4";
const ORT_ANALYSE = "codier-2-5";
const ORT_VIG = "codier-2-6";

// ---------------------------------------------------------------------------------------------------------------------
// Buchstabenrechnung

export const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const nr = (c: string): number => c.charCodeAt(0) - 65;
const bst = (n: number): string => ABC[((n % 26) + 26) % 26];

/** Großbuchstaben mit Leerzeichen, Umlaute und ß aufgelöst, alles andere weg */
export function mitLeer(s: string): string {
  return s
    .toUpperCase()
    .replace(/Ä/g, "AE")
    .replace(/Ö/g, "OE")
    .replace(/Ü/g, "UE")
    .replace(/[^A-Z ]/g, "")
    .replace(/ +/g, " ")
    .trim();
}
/** Nur Großbuchstaben */
export const rein = (s: string): string => mitLeer(s).replace(/ /g, "");

/** Jeden Buchstaben um k Plätze verschieben (Caesar), Leerzeichen bleiben */
export const schiebe = (t: string, k: number): string => [...t].map((c) => (c >= "A" && c <= "Z" ? bst(nr(c) + k) : c)).join("");
/** Jeden Buchstaben durch den Buchstaben an derselben Stelle von `geheim` (26 Buchstaben) ersetzen */
export const ersetze = (t: string, geheim: string): string => [...t].map((c) => (c >= "A" && c <= "Z" ? geheim[nr(c)] : c)).join("");

export const gruppen = (t: string, n = 5): string => (t.match(new RegExp(`.{1,${n}}`, "g")) ?? []).join(" ");
export const zaehle = (t: string): number[] => {
  const z = Array<number>(26).fill(0);
  for (const c of t) if (c >= "A" && c <= "Z") z[nr(c)]++;
  return z;
};
export const sortiert = (t: string): string => [...t].sort().join("");

/** Vigenère: jeder Klartextbuchstabe wird um die Stelle des Schlüsselbuchstabens verschoben (A = 0) */
export const vigenere = (t: string, schluessel: string): string => [...t].map((c, i) => bst(nr(c) + nr(schluessel[i % schluessel.length]))).join("");

/** Skytale: Text zeilenweise mit n Buchstaben je Zeile schreiben, spaltenweise lesen (Länge ein Vielfaches von n) */
export function skytale(t: string, n: number): string {
  const zeilen = t.length / n;
  let aus = "";
  for (let s = 0; s < n; s++) for (let r = 0; r < zeilen; r++) aus += t[r * n + s];
  return aus;
}

/** Gartenzaun: in welcher Zeile steht der i-te Buchstabe bei `r` Zeilen (2: 0 1 0 1, 3: 0 1 2 1 0 1 2 1 …) */
const zaunZeile = (i: number, r: number): number => (r === 2 ? i % 2 : [0, 1, 2, 1][i % 4]);
export function zaun(t: string, r: number): string[] {
  const zeilen = Array<string>(r).fill("");
  [...t].forEach((c, i) => (zeilen[zaunZeile(i, r)] += c));
  return zeilen;
}

/** Geheimalphabet aus einem Schlüsselwort: erst die Buchstaben des Worts (jeder einmal), dann die übrigen in Reihenfolge */
export function geheimAlphabet(wort: string): string {
  const erst = [...new Set(wort)].join("");
  return erst + [...ABC].filter((c) => !erst.includes(c)).join("");
}

/** Ist `g` aus `k` durch eine einzige Verschiebung entstanden? */
export function istCaesar(k: string, g: string): boolean {
  if (k.length !== g.length || k.length === 0) return false;
  const d = (nr(g[0]) - nr(k[0]) + 26) % 26;
  return [...k].every((c, i) => (nr(g[i]) - nr(c) + 26) % 26 === d);
}

// ---------------------------------------------------------------------------------------------------------------------
// Texte

const SAETZE_ROH = [
  "Heute treffen wir uns nach der Schule am alten Bahnhof.",
  "Der Schlüssel liegt unter dem dritten Stein neben der Tür.",
  "Morgen schreiben wir eine Arbeit in Informatik.",
  "Die Nachricht muss geheim bleiben, bis der Bus abfährt.",
  "Im Keller der Schule steht ein alter Computer.",
  "Wer den Schlüssel kennt, kann jede Nachricht lesen.",
  "Das Passwort wird nie an andere weitergegeben.",
  "Unser Geheimbund trifft sich jeden Freitag im Garten.",
  "Der Brief wurde im Wald hinter dem See versteckt.",
  "Eine gute Verschlüsselung schützt private Nachrichten.",
  "Die Katze schläft den ganzen Tag auf dem warmen Sofa.",
  "Bring bitte genug Wasser und etwas zu essen mit.",
  "Der Zug nach Hamburg fährt um acht Uhr vom Gleis drei ab.",
  "Im Sommer fahren wir mit dem Fahrrad zum Badesee.",
  "Der Lehrer erklärt uns, wie man Texte entschlüsselt.",
  "Wir haben das Rätsel nach einer Stunde endlich gelöst.",
  "Hinter der Bibliothek wartet eine neue Aufgabe auf euch.",
  "Der Hund bellt laut, wenn jemand an der Tür klingelt.",
  "Gestern haben wir im Unterricht viel über Daten gelernt.",
  "Die Sonne scheint, und der Himmel ist völlig wolkenlos.",
  "Vor dem Spiel treffen wir uns noch kurz auf dem Schulhof.",
  "Der Spion sendet seine Meldung jeden Abend um zehn.",
  "Unter der Brücke liegt ein kleines Boot für die Flucht.",
  "Jede Antwort muss sorgfältig geprüft werden.",
  "Mein Bruder baut aus alten Teilen einen kleinen Roboter.",
  "Bitte lies die Aufgabe noch einmal in Ruhe durch.",
  "Der Wind trägt die Blätter über die leere Straße.",
  "Am Samstag backen wir einen großen Kuchen für die Klasse.",
  "Das Geheimnis steckt in der Reihenfolge der Buchstaben.",
  "Nach dem Regen riecht der Garten besonders frisch.",
  "Die Burg liegt auf einem hohen Berg über dem Fluss.",
  "Wir schicken die Karte mit der Post nach Berlin.",
  "Der Tresor öffnet sich nur mit der richtigen Zahlenfolge.",
  "Ein starkes Passwort besteht aus vielen verschiedenen Zeichen.",
  "Sie trägt den Brief unbemerkt durch die dunkle Gasse.",
  "In der Pause spielen wir gern Schach auf dem Hof.",
  "Wer genau hinsieht, findet auch das versteckte Muster.",
  "Das Schiff verlässt noch vor Mitternacht den kleinen Hafen.",
  "Alle Schüler warten gespannt auf das Ergebnis der Prüfung.",
  "Der alte Turm der Kirche ist von weitem zu sehen.",
  "Ohne den Schlüssel bleibt der Text für alle anderen ein Rätsel.",
  "Die Tasche mit den Karten steht hinter der Tafel.",
  "Wir treffen uns bei Regen in der Turnhalle.",
  "Der Agent wartet am Brunnen auf das vereinbarte Zeichen.",
  "Zum Frühstück gibt es frisches Brot und warmen Tee.",
  "Das Netz der Schule ist heute leider sehr langsam.",
  "Nachts leuchten die Sterne über dem stillen Dorf.",
  "Die Reise beginnt früh am Morgen mit dem ersten Zug.",
  "Hier endet die Nachricht, und niemand darf sie weitergeben.",
  "Der Wetterbericht verspricht für das Wochenende viel Sonne.",
  "Seit Wochen üben wir für das große Konzert der Schule.",
  "Die Antwort steht auf der letzten Seite des Heftes.",
  "Jeden Morgen liest er die Nachrichten auf seinem Tablet.",
  "Der Schatz liegt unter der alten Eiche am Rand des Waldes.",
  "Das Experiment gelingt nur, wenn alle genau arbeiten.",
  "Nach der Stunde räumen wir gemeinsam die Tische auf.",
  "Der Bote reitet bei Nacht durch den dichten Nebel.",
  "Die Mannschaft trainiert zweimal in der Woche in der Halle.",
  "Mit einer Lupe entdeckt man viele winzige Einzelheiten.",
  "Der Code wurde von den Kindern innerhalb einer Woche geknackt.",
  "Eine Karte zeigt den kürzesten Weg zum geheimen Treffpunkt.",
  "Die Ferien beginnen schon in der nächsten Woche.",
  "Wir lernen heute, wie ein Geheimtext Schritt für Schritt entsteht.",
  "Das Muster wiederholt sich nach jedem dritten Buchstaben.",
] as const;

const KURZ_ROH = [
  "Treffpunkt ist der Brunnen",
  "Komm morgen zum Bahnhof",
  "Die Tür ist offen",
  "Der Schatz liegt im Keller",
  "Wir kommen heute Abend",
  "Bring den Schlüssel mit",
  "Der Plan ist geheim",
  "Warte am alten Turm",
  "Alles ist bereit",
  "Der Zug fährt um acht",
  "Sei bitte pünktlich",
  "Geh über die Brücke",
  "Das Boot liegt am Ufer",
  "Der Code ist geknackt",
  "Lies diese Nachricht genau",
  "Heute bleibt alles ruhig",
  "Sende das Zeichen jetzt",
  "Das Fenster bleibt offen",
] as const;

const WOERTER_ROH = [
  "Hallo", "Schule", "Geheim", "Brunnen", "Morgen", "Freitag", "Garten", "Brief", "Turm", "Spion", "Agent", "Karte", "Schatz", "Insel",
  "Nebel", "Hafen", "Fluss", "Wald", "Berg", "Bote", "Rätsel", "Nacht", "Keller", "Tresor", "Zeichen", "Fenster", "Gitter", "Brücke",
  "Bahnhof", "Schiff", "Winter", "Sommer", "Kuchen", "Tafel", "Heft", "Pause", "Musik", "Planet", "Roboter", "Maschine", "Signal", "Funk",
  "Lampe", "Stern", "Komet", "Klasse", "Antwort", "Frage", "Lösung", "Versteck", "Wache", "Gefahr", "Flucht", "Boot", "Segel", "Kompass",
  "Nachricht", "Computer", "Tastatur", "Drucker", "Server", "Browser", "Passwort", "Daten", "Netzwerk", "Zahlen", "Würfel", "Magnet",
  "Pinsel", "Mühle", "Wiese", "Bäcker", "Pilot", "Rakete", "Fahne", "Kissen", "Teppich", "Bibliothek", "Laterne", "Tunnel", "Gewitter",
  "Papier", "Kerze", "Sturm", "Wolke", "Donner", "Blitz", "Strand", "Muschel", "Anker", "Matrose", "Pfeil", "Bogen", "Ritter", "Schloss", "Drache",
  "Zauber", "Rubin", "Kristall", "Gebirge", "Lawine", "Oase", "Wüste", "Kamel", "Zelt", "Karawane", "Fackel", "Höhle", "Pfad", "Vulkan",
] as const;

const SAETZE = SAETZE_ROH.map((s) => ({ lesbar: mitLeer(s), rein: rein(s) }));
const KURZ = KURZ_ROH.map((s) => ({ lesbar: mitLeer(s), rein: rein(s) }));
export const WOERTER: readonly string[] = WOERTER_ROH.map(rein);
const WORTMENGE = new Set<string>([...WOERTER, ...KURZ.flatMap((k) => k.lesbar.split(" "))]);

/** Schlüsselwörter für Vigenère: kurze deutsche Wörter ohne Umlaute */
const SCHLUESSEL3 = ["HUT", "BAD", "TOR", "ZUG", "MAI", "EIS", "NEU", "ROT", "GUT", "TAG", "LOS", "BUS", "ARM", "OHR", "KUH", "SEE", "ZOO", "NUR", "WEG", "FUN"] as const;
const SCHLUESSEL4 = ["HAUS", "ROSE", "TURM", "MOND", "SAND", "WIND", "BROT", "KERN", "WALD", "LIED", "HELD", "SEIL"] as const;

/** „1 Platz“, „2 Plätze“ */
const plaetze = (n: number): string => `${n} ${n === 1 ? "Platz" : "Plätze"}`;

/** Ein Wort mit `min` bis `max` Buchstaben */
function wort(z: Zufall, min: number, max: number, nicht: readonly string[] = []): string {
  return z.pick(WOERTER.filter((w) => w.length >= min && w.length <= max && !nicht.includes(w)));
}

/**
 * Der Anfang eines Satzes aus ganzen Wörtern (nur Buchstaben) mit einer Länge von `min` bis `max`, ein Vielfaches von `teilbar`.
 * Ganze Wörter, damit der Klartext nicht mitten im Wort abbricht und beim Entschlüsseln lesbar ist.
 */
function klartext(z: Zufall, min: number, max: number, teilbar = 1): string {
  for (;;) {
    const woerter = z.pick([...SAETZE, ...KURZ]).lesbar.split(" ");
    const moegliche: string[] = [];
    for (let m = 1; m <= woerter.length; m++) {
      const t = woerter.slice(0, m).join("");
      if (t.length >= min && t.length <= max && t.length % teilbar === 0) moegliche.push(t);
    }
    if (moegliche.length > 0) return z.pick(moegliche);
  }
}

/** Ein langer Text aus mehreren Sätzen (nur Buchstaben), in dem E allein am häufigsten ist (mit Abstand `abstand` zum zweiten) */
function langText(z: Zufall, min: number, max: number, abstand = 1): string {
  for (;;) {
    let t = "";
    for (const s of z.mischen(SAETZE)) {
      t += s.rein;
      if (t.length >= min) break;
    }
    if (t.length > max) continue;
    const c = zaehle(t);
    const rest = Math.max(...c.filter((_, i) => i !== nr("E")));
    if (c[nr("E")] >= rest + abstand) return t;
  }
}

/** Ein Satz mit Wortabständen (für das Auszählen von Hand) mit `min` bis `max` Buchstaben */
function lesText(z: Zufall, min: number, max: number): string {
  for (;;) {
    const teile: string[] = [];
    let n = 0;
    for (const s of z.mischen(SAETZE)) {
      teile.push(s.lesbar);
      n += s.rein.length;
      if (n >= min) break;
    }
    if (n <= max) return teile.join(" ");
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Anzeigen und Auswahl

const text = (t: string): Anzeige => ({ art: "text", text: t });
const zahlEingabe = { label: "Zahl", platzhalter: "Zahl", art: "zahl" } as const;
const textEingabe = (label: string) => ({ label, platzhalter: "Buchstaben", art: "text" }) as const;

/** Zwei Zeilen je 13 Buchstaben: Klartext oben, Geheimalphabet darunter */
function alphabetTabelle(geheim: string, unterschrift?: string): Anzeige {
  const hervor: [number, number][] = [];
  for (let s = 0; s <= 13; s++) hervor.push([0, s], [2, s]);
  return {
    art: "tabelle",
    zeilen: [
      ["Klar", ...ABC.slice(0, 13)],
      ["Geheim", ...geheim.slice(0, 13)],
      ["Klar", ...ABC.slice(13)],
      ["Geheim", ...geheim.slice(13)],
    ],
    hervor,
    ...(unterschrift ? { unterschrift } : {}),
  };
}

/** Zahlen zu den Buchstaben A = 0 bis Z = 25 (Vigenère) */
function wertTabelle(): Anzeige {
  const hervor: [number, number][] = [];
  for (let s = 0; s < 13; s++) hervor.push([0, s], [2, s]);
  return {
    art: "tabelle",
    zeilen: [
      [...ABC.slice(0, 13)],
      Array.from({ length: 13 }, (_, i) => String(i)),
      [...ABC.slice(13)],
      Array.from({ length: 13 }, (_, i) => String(i + 13)),
    ],
    hervor,
    unterschrift: "Jedem Buchstaben ist eine Zahl zugeordnet: A ist 0, B ist 1, und so weiter bis Z ist 25.",
  };
}

/** Wie oft jeder Buchstabe vorkommt: A bis M und N bis Z in zwei Blöcken */
function haeufigkeitsTabelle(counts: readonly number[]): Anzeige {
  const hervor: [number, number][] = [];
  for (let s = 0; s < 13; s++) hervor.push([0, s], [2, s]);
  return {
    art: "tabelle",
    zeilen: [[...ABC.slice(0, 13)], counts.slice(0, 13).map(String), [...ABC.slice(13)], counts.slice(13).map(String)],
    hervor,
    unterschrift: "Anzahl der Buchstaben im Geheimtext",
  };
}

type Opt = { text: string; richtig: true } | { text: string; richtig?: false; hinweis: string; fehlercode: string };
const ok = (t: string): Opt => ({ text: t, richtig: true });
const nein = (t: string, hinweis: string, fehlercode: string): Opt => ({ text: t, hinweis, fehlercode });

/** Optionen mischen, ids vergeben; mehrere richtige Optionen ergeben eine Mehrfachauswahl */
function waehlen(z: Zufall, liste: readonly Opt[]): Pick<AufgabeS, "optionen" | "richtig" | "richtigMehrere"> {
  const gemischt = z.mischen(liste);
  const optionen = gemischt.map((o, i) => ({ id: `o${i}`, anzeige: text(o.text), text: o.text, ...(o.richtig ? {} : { hinweis: o.hinweis, fehlercode: o.fehlercode }) }));
  const ids = optionen.filter((_, i) => gemischt[i].richtig).map((o) => o.id);
  return { optionen, richtig: ids[0], ...(ids.length > 1 ? { richtigMehrere: ids } : {}) };
}

/** Elemente gemischt, nie schon in der Ausgangsreihenfolge */
function nichtSortiert<T>(z: Zufall, liste: readonly T[]): T[] {
  let m = z.mischen(liste);
  while (liste.length > 1 && m.every((x, i) => x === liste[i])) m = z.mischen(liste);
  return m;
}

/** Wie `z.auswahl`, aber die Elemente behalten die Reihenfolge der Liste */
const teilmenge = <T,>(z: Zufall, liste: readonly T[], anzahl: number): T[] => {
  const gewaehlt = z.auswahl(liste, anzahl);
  return liste.filter((x) => gewaehlt.includes(x));
};

/** Gemischte Buchstaben, nie gleich dem Text */
function durcheinander(z: Zufall, t: string): string {
  for (;;) {
    const m = z.mischen([...t]).join("");
    if (m !== t) return m;
  }
}

/** Eine Zuordnung des Alphabets, die keine Verschiebung ist und keinen Buchstaben auf sich selbst abbildet */
function zufallsAlphabet(z: Zufall): string {
  for (;;) {
    const g = z.mischen([...ABC]).join("");
    if ([...g].every((c, i) => c !== ABC[i]) && !istCaesar(ABC, g)) return g;
  }
}

const zahlen1bis25 = [...Array(25).keys()].map((i) => i + 1);

// =====================================================================================================================
// 2.1 Transposition

export const KR_TRANS_ERKENNEN_ID = "kr-trans-erkennen";
export const KR_TRANS_SKYTALE_VER_ID = "kr-trans-skytale-ver";
export const KR_TRANS_SKYTALE_ENT_ID = "kr-trans-skytale-ent";
export const KR_TRANS_ZAUN_VER_ID = "kr-trans-zaun-ver";
export const KR_TRANS_ZAUN_ENT_ID = "kr-trans-zaun-ent";
export const KR_TRANS_REIHENFOLGE_ID = "kr-trans-reihenfolge";
export const KR_TRANS_VERTAUSCHT_ID = "kr-trans-vertauscht";

/** Erarbeitung, S: Wurde vertauscht oder ersetzt? */
export function krTransErkennen(seed: number): AufgabeS {
  const z = zufall(seed);
  const trans = z.next() < 0.5;
  const art = z.pick(["zaun2", "zaun3", "skytale"] as const);
  const n = z.int(3, 5);
  const klar = klartext(z, 12, 22, art === "skytale" && trans ? n : 1);
  let geheim: string;
  if (trans) geheim = art === "skytale" ? skytale(klar, n) : zaun(klar, art === "zaun2" ? 2 : 3).join("");
  else geheim = z.next() < 0.6 ? schiebe(klar, z.int(1, 25)) : ersetze(klar, zufallsAlphabet(z));
  if (trans && geheim === klar) return krTransErkennen(seed + 1000003);
  const liste: Opt[] = [
    trans
      ? ok("Transposition: Die Buchstaben sind dieselben, nur ihre Plätze wurden vertauscht.")
      : nein("Transposition: Die Buchstaben sind dieselben, nur ihre Plätze wurden vertauscht.", "Im Geheimtext stehen Buchstaben, die im Klartext gar nicht vorkommen. Dann wurde nichts vertauscht, sondern ersetzt.", "kr-trans-als-subst"),
    trans
      ? nein("Substitution: Die Buchstaben wurden durch andere Buchstaben ersetzt.", "Zähle nach: Der Geheimtext besteht aus genau den Buchstaben des Klartextes. Es wurde nichts ersetzt, nur vertauscht.", "kr-subst-als-trans")
      : ok("Substitution: Die Buchstaben wurden durch andere Buchstaben ersetzt."),
    nein("Beides gleichzeitig: erst vertauscht, dann ersetzt.", "Ein Verfahren dieser Art tut nur eins von beidem. Prüfe, ob die Buchstaben dieselben geblieben sind.", "kr-trans-beides"),
  ];
  return {
    id: KR_TRANS_ERKENNEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_TRANS),
    titel: "Vertauscht oder ersetzt?",
    auftrag: "Vergleiche Klartext und Geheimtext. Welches Verfahren wurde benutzt?",
    info: {
      titel: "Transposition und Substitution",
      absaetze: [
        "Es gibt zwei Grundideen, einen Text zu verschlüsseln. Bei der Transposition werden die Buchstaben nur vertauscht: Sie bleiben dieselben, ihre Plätze ändern sich.",
        "Bei der Substitution werden die Buchstaben durch andere ersetzt: Die Plätze bleiben, die Buchstaben ändern sich.",
      ],
      anzeige: { art: "tabelle", kopf: ["Klartext", "Transposition", "Substitution"], zeilen: [["KATZE", "ZEKAT", "LBUAF"]] },
    },
    tipps: [
      "Sieh dir die Buchstaben an: Kommen im Geheimtext dieselben Buchstaben vor wie im Klartext?",
      "Bei einer Transposition hat der Geheimtext genau die Buchstaben des Klartextes, nur in anderer Reihenfolge.",
      "Suche einen Buchstaben, der im Geheimtext neu ist oder fehlt. Dann wurde ersetzt.",
    ],
    erklaerung: trans
      ? "Der Geheimtext besteht aus genau denselben Buchstaben wie der Klartext, nur ihre Plätze sind vertauscht. Das ist eine Transposition."
      : "Im Geheimtext stehen andere Buchstaben als im Klartext: Jeder Buchstabe wurde durch einen anderen ersetzt. Das ist eine Substitution.",
    reiz: { art: "tabelle", zeilen: [["Klartext", gruppen(klar)], ["Geheimtext", gruppen(geheim)]], hervor: [[0, 0], [1, 0]] },
    ...waehlen(z, liste),
  };
}

/** Geführt, T: Skytale verschlüsseln, der Stab ist als Tabelle gezeigt */
export function krTransSkytaleVer(seed: number): AufgabeT {
  const z = zufall(seed);
  const n = z.int(3, 6);
  const klar = klartext(z, 12, 24, n);
  const geheim = skytale(klar, n);
  const zeilen = Array.from({ length: klar.length / n }, (_, r) => [...klar.slice(r * n, r * n + n)]);
  return {
    id: KR_TRANS_SKYTALE_VER_ID,
    seed,
    format: "T",
    ...kopf(ORT_TRANS),
    titel: "Skytale verschlüsseln",
    auftrag: `Der Klartext steht Zeile für Zeile auf dem Stab, ${n} Buchstaben pro Zeile. Lies Spalte für Spalte ab und tippe den Geheimtext.`,
    regel: { titel: "Skytale lesen", schritte: ["Beginne links oben.", "Lies die erste Spalte von oben nach unten.", "Lies dann die zweite Spalte, und so weiter bis zur letzten."] },
    tipps: [
      "Der Geheimtext entsteht, wenn du den Stab nicht Zeile für Zeile, sondern Spalte für Spalte liest.",
      "Die erste Spalte besteht aus dem ersten Buchstaben jeder Zeile, von oben nach unten.",
      "Wenn eine Spalte zu Ende ist, geht es oben in der nächsten Spalte weiter. Schreibe alle Buchstaben ohne Lücken hintereinander.",
    ],
    erklaerung: `Du liest die ${n} Spalten nacheinander ab. Die Buchstaben bleiben dieselben, nur ihre Reihenfolge ändert sich: Das ist eine Transposition.\nGeheimtext: ${geheim}`,
    reiz: [{ art: "tabelle", zeilen, unterschrift: "Der Klartext auf dem Stab, Zeile für Zeile" }],
    eingabe: textEingabe("Geheimtext"),
    erwartet: [geheim],
    hinweis: "Lies die Spalten von oben nach unten, die linke zuerst.",
  };
}

/** Geführt, K: Skytale entschlüsseln, die erste Spalte ist schon eingetragen */
export function krTransSkytaleEnt(seed: number): AufgabeK {
  const z = zufall(seed);
  const n = z.int(3, 5);
  const r = z.int(3, 4);
  const klar = klartext(z, n * r, n * r);
  const geheim = skytale(klar, n);
  const zeilen: KZelle[][] = Array.from({ length: r }, (_, zeile) =>
    Array.from({ length: n }, (_, spalte): KZelle => (spalte === 0 ? klar[zeile * n] : { erwartet: [klar[zeile * n + spalte]], platzhalter: "?" })),
  );
  return {
    id: KR_TRANS_SKYTALE_ENT_ID,
    seed,
    format: "K",
    ...kopf(ORT_TRANS),
    titel: "Skytale entschlüsseln",
    auftrag: `Der Stab hat ${n} Spalten und ${r} Zeilen. Der Geheimtext wurde spaltenweise abgelesen. Trage ihn in die Tabelle ein.`,
    tipps: [
      "Der Geheimtext wurde Spalte für Spalte abgelesen. Die erste Spalte ist schon eingetragen.",
      "Jede Spalte hat so viele Buchstaben, wie die Tabelle Zeilen hat. Nach der ersten Spalte beginnt die zweite.",
      "Schreibe die nächsten Buchstaben des Geheimtextes von oben nach unten in die zweite Spalte. So geht es weiter bis zur letzten Spalte.",
    ],
    erklaerung: `Jede Spalte hat ${r} Buchstaben. Die Zeilen von oben nach unten gelesen ergeben den Klartext:\n${gruppen(klar, n)}`,
    reiz: text(`Geheimtext: ${gruppen(geheim)}`),
    kopf: Array.from({ length: n }, (_, i) => `Spalte ${i + 1}`),
    zeilen,
    unterschrift: "Der Stab, Zeile für Zeile",
    hinweis: "Prüfe, ob du den Geheimtext Spalte für Spalte in die Tabelle geschrieben hast.",
  };
}

/** Geführt, T: Gartenzaun verschlüsseln, der Zickzack ist gezeigt */
export function krTransZaunVer(seed: number): AufgabeT {
  const z = zufall(seed);
  const r = z.pick([2, 3] as const);
  const klar = klartext(z, 10, 16);
  const zeilen = Array.from({ length: r }, (_, reihe) => [...klar].map((c, i) => (zaunZeile(i, r) === reihe ? c : "")));
  const geheim = zaun(klar, r).join("");
  return {
    id: KR_TRANS_ZAUN_VER_ID,
    seed,
    format: "T",
    ...kopf(ORT_TRANS),
    titel: "Gartenzaun verschlüsseln",
    auftrag: `Der Text steht im Zickzack auf ${r} Zeilen, so wie beim Gartenzaun. Lies Zeile für Zeile ab, oben beginnend, und tippe den Geheimtext.`,
    regel: {
      titel: "Gartenzaun lesen",
      schritte: ["Lies die oberste Zeile von links nach rechts.", r === 2 ? "Lies dann die untere Zeile." : "Lies dann die mittlere und danach die untere Zeile.", "Schreibe alle Buchstaben ohne Lücken hintereinander."],
    },
    tipps: [
      "Die leeren Felder zählen nicht. Du liest nur die Buchstaben.",
      "Der Geheimtext beginnt mit allen Buchstaben der obersten Zeile, von links nach rechts.",
      "Danach folgen die Buchstaben der nächsten Zeile, und so weiter bis zur untersten.",
    ],
    erklaerung: `Du schreibst den Klartext im Zickzack auf ${r} Zeilen und liest die Zeilen nacheinander ab. Die Buchstaben bleiben dieselben, nur die Reihenfolge ändert sich.\nGeheimtext: ${geheim}`,
    reiz: [{ art: "tabelle", zeilen, unterschrift: "Der Klartext im Zickzack" }],
    eingabe: textEingabe("Geheimtext"),
    erwartet: [geheim],
    hinweis: "Lies zuerst die ganze obere Zeile, dann die nächste.",
  };
}

/** Frei, T: Gartenzaun mit zwei Zeilen entschlüsseln */
export function krTransZaunEnt(seed: number): AufgabeT {
  const z = zufall(seed);
  const klar = klartext(z, 10, 17);
  const geheim = zaun(klar, 2).join("");
  return {
    id: KR_TRANS_ZAUN_ENT_ID,
    seed,
    format: "T",
    ...kopf(ORT_TRANS),
    titel: "Gartenzaun entschlüsseln",
    auftrag: "Der Geheimtext wurde mit dem Gartenzaun auf zwei Zeilen erzeugt: erst die obere Zeile, dann die untere. Tippe den Klartext.",
    tipps: [
      "Teile den Geheimtext in zwei Teile: die obere und die untere Zeile des Zauns.",
      "Bei ungerader Länge hat die obere Zeile einen Buchstaben mehr als die untere.",
      "Der Klartext entsteht, wenn du abwechselnd einen Buchstaben von oben und einen von unten nimmst, oben beginnend.",
    ],
    erklaerung: `Die obere Zeile hat ${Math.ceil(geheim.length / 2)} Buchstaben, die untere ${Math.floor(geheim.length / 2)}. Abwechselnd gelesen ergibt das den Klartext.\nKlartext: ${klar}`,
    reiz: [text(`Geheimtext: ${gruppen(geheim)}`)],
    eingabe: textEingabe("Klartext"),
    erwartet: [klar],
    hinweis: "Nimm abwechselnd einen Buchstaben aus der oberen und aus der unteren Hälfte.",
  };
}

/** O: Die Schritte der Skytale in die richtige Reihenfolge bringen (Verschlüsseln oder Entschlüsseln) */
export function krTransReihenfolge(seed: number): AufgabeO {
  const z = zufall(seed);
  const ver = z.next() < 0.5;
  const n = z.int(3, 6);
  const w = wort(z, 5, 9);
  const rest = (n - (w.length % n)) % n;
  const zeilenZahl = Math.ceil(w.length / n);
  const schritte: { id: string; text: string }[] = ver
    ? [
        { id: "s0", text: z.pick([`Eine Spaltenzahl festlegen: ${n} Spalten.`, `Den Stab wählen: Er hat ${n} Buchstaben pro Zeile.`]) },
        { id: "s1", text: z.pick([`Den Klartext ${w} Zeile für Zeile in die Tabelle schreiben.`, `${w} zeilenweise in die Tabelle eintragen.`]) },
        { id: "s2", text: rest > 0 ? `Die ${rest === 1 ? "freie Stelle" : `${rest} freien Stellen`} am Ende mit X füllen.` : "Prüfen, dass die letzte Zeile voll ist." },
        { id: "s3", text: z.pick(["Die Tabelle spaltenweise ablesen, von oben nach unten.", "Die Spalten nacheinander lesen, die linke zuerst."]) },
        { id: "s4", text: z.pick(["Den Geheimtext aufschreiben und weitergeben.", "Den Geheimtext notieren und dem Empfänger geben."]) },
      ]
    : [
        { id: "s0", text: z.pick([`Die Länge des Geheimtextes durch ${n} teilen: So viele Zeilen hat die Tabelle.`, `Die Zeilenzahl ausrechnen: Länge des Geheimtextes geteilt durch ${n}.`]) },
        { id: "s1", text: z.pick(["Den Geheimtext in Stücke so lang wie eine Spalte teilen.", "Den Geheimtext in gleich lange Spaltenstücke schneiden."]) },
        { id: "s2", text: z.pick(["Die Stücke von links nach rechts als Spalten in die Tabelle schreiben.", "Jedes Stück als eigene Spalte nebeneinander eintragen."]) },
        { id: "s3", text: z.pick(["Die Tabelle Zeile für Zeile lesen, von oben nach unten.", "Die Zeilen nacheinander ablesen, die oberste zuerst."]) },
        { id: "s4", text: z.pick(["Die Buchstaben ohne Zwischenräume zum Klartext zusammensetzen.", "Alle Buchstaben hintereinander als Klartext aufschreiben."]) },
      ];
  const gemischt = nichtSortiert(z, schritte);
  const karten = gemischt.map((s, i) => ({ id: `k${i}`, anzeige: text(s.text) }));
  const idVon = (sid: string) => karten[gemischt.findIndex((s) => s.id === sid)].id;
  return {
    id: KR_TRANS_REIHENFOLGE_ID,
    seed,
    format: "O",
    ...kopf(ORT_TRANS),
    titel: ver ? "So verschlüsselt die Skytale" : "So entschlüsselt die Skytale",
    auftrag: ver ? `Du verschlüsselst ${w} mit der Skytale (${n} Spalten). Bringe die Schritte in die richtige Reihenfolge.` : `Du entschlüsselst einen Geheimtext der Skytale (${n} Spalten). Bringe die Schritte in die richtige Reihenfolge.`,
    tipps: [
      ver ? "Überlege, was du zuerst brauchst, bevor du schreiben kannst." : "Überlege, wie du aus der Länge des Geheimtextes erfährst, wie die Tabelle aussieht.",
      ver ? "Erst wird die Tabelle Zeile für Zeile gefüllt, erst danach wird sie spaltenweise gelesen." : "Erst entsteht die Tabelle aus den Spalten, erst danach liest du sie Zeile für Zeile.",
      ver ? "Der letzte Schritt gibt den fertigen Geheimtext weiter." : "Der letzte Schritt macht aus den gelesenen Zeilen den Klartext.",
    ],
    erklaerung: ver
      ? `Beim Verschlüsseln schreibst du zeilenweise und liest spaltenweise. Hier hat die Tabelle ${n} Spalten und ${zeilenZahl} Zeilen.`
      : "Beim Entschlüsseln läuft alles umgekehrt: Du schreibst spaltenweise und liest zeilenweise.",
    karten,
    loesung: ["s0", "s1", "s2", "s3", "s4"].map(idVon),
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: ver ? "Gelesen wird erst, wenn die Tabelle voll ist." : "Die Tabelle muss stehen, bevor du den Klartext liest.",
  };
}

/** S (mehrere richtig): Welche Geheimtexte sind nur vertauscht? Aus dem Vergleich der Buchstaben berechnet. */
export function krTransVertauscht(seed: number): AufgabeS {
  const z = zufall(seed);
  const n = z.int(3, 4);
  const klar = klartext(z, 12, 16, n);
  const richtige = z.int(2, 3);
  const vertauscht = new Set<string>();
  vertauscht.add(skytale(klar, n));
  vertauscht.add(zaun(klar, 2).join(""));
  vertauscht.add(zaun(klar, 3).join(""));
  vertauscht.add(durcheinander(z, klar));
  vertauscht.add([...klar].reverse().join(""));
  const gute = z.auswahl([...vertauscht].filter((g) => g !== klar), richtige);
  const gesperrt = new Set<string>([klar, ...gute]);
  const falsche: Opt[] = [];
  const arten = z.mischen(["caesar", "subst", "aenderung"] as const);
  for (let i = 0; falsche.length < 5 - richtige; i++) {
    const art = arten[i % arten.length];
    let g: string;
    if (art === "caesar") g = schiebe(klar, z.int(1, 25));
    else if (art === "subst") g = ersetze(klar, zufallsAlphabet(z));
    else {
      const stelle = z.int(0, klar.length - 1);
      g = zaun(klar, 2).join("");
      g = g.slice(0, stelle) + bst(nr(g[stelle]) + z.int(1, 25)) + g.slice(stelle + 1);
    }
    if (gesperrt.has(g) || sortiert(g) === sortiert(klar)) continue;
    gesperrt.add(g);
    falsche.push(
      art === "aenderung"
        ? nein(gruppen(g), "Zähle nach: Ein Buchstabe ist neu oder fehlt. Bei einer Transposition bleiben alle Buchstaben dieselben.", "kr-trans-buchstabe-fehlt")
        : nein(gruppen(g), "Hier wurden Buchstaben durch andere ersetzt. Bei einer reinen Transposition bleiben die Buchstaben dieselben.", "kr-trans-buchstaben-ersetzt"),
    );
  }
  return {
    id: KR_TRANS_VERTAUSCHT_ID,
    seed,
    format: "S",
    ...kopf(ORT_TRANS),
    titel: "Nur vertauscht",
    auftrag: "Welche Geheimtexte können durch reines Vertauschen der Buchstaben aus dem Klartext entstanden sein? Wähle alle.",
    tipps: [
      "Bei einer Transposition besteht der Geheimtext aus genau denselben Buchstaben wie der Klartext.",
      "Zähle bei jedem Geheimtext, ob ein Buchstabe fehlt, neu ist oder anders oft vorkommt als im Klartext.",
      "Hake nur die Geheimtexte an, deren Buchstaben (auch ihre Anzahl) mit dem Klartext übereinstimmen.",
    ],
    erklaerung: `Eine Transposition ändert keine Buchstaben. Richtig sind die Geheimtexte, die sortiert dieselben Buchstaben wie der Klartext ergeben: ${gute.map((g) => gruppen(g)).join(" und ")}.`,
    reiz: text(`Klartext: ${gruppen(klar)}`),
    ...waehlen(z, [...gute.map((g) => ok(gruppen(g))), ...falsche]),
  };
}

// =====================================================================================================================
// 2.2 Substitution

export const KR_SUBST_ALPHABET_ID = "kr-subst-alphabet";
export const KR_SUBST_CAESAR_ID = "kr-subst-caesar";
export const KR_SUBST_SCHLUESSEL_ID = "kr-subst-schluessel";
export const KR_SUBST_GEHEIMALPHABET_ID = "kr-subst-geheimalphabet";
export const KR_SUBST_MONO_ID = "kr-subst-monoalphabetisch";
export const KR_SUBST_FREIMAURER_ID = "kr-subst-freimaurer";
export const KR_SUBST_CAESAR_ERKENNEN_ID = "kr-subst-caesar-erkennen";

/** Erarbeitung, S: Wie wird ein Buchstabe mit dem Caesar-Alphabet verschlüsselt? */
export function krSubstAlphabet(seed: number): AufgabeS {
  const z = zufall(seed);
  const k = z.pick(zahlen1bis25.filter((i) => i !== 13));
  const x = z.pick([...ABC]);
  const richtig = bst(nr(x) + k);
  const liste: Opt[] = [
    ok(richtig),
    nein(bst(nr(x) - k), "Du hast in die falsche Richtung geschoben. Beim Verschlüsseln gehst du im Alphabet vorwärts, so wie die Geheimzeile es zeigt.", "kr-richtung-vertauscht"),
    nein(bst(nr(x) + k + 1), "Das liegt einen Platz hinter dem richtigen Geheimbuchstaben. Lies die Geheimzeile direkt unter dem Klartextbuchstaben ab.", "kr-eins-daneben"),
    k === 1
      ? nein(bst(nr(x) + k - 1), "Hier wurde gar nichts verschoben. Lies die Geheimzeile direkt unter dem Klartextbuchstaben ab.", "kr-nicht-verschoben")
      : nein(bst(nr(x) + k - 1), "Das liegt einen Platz vor dem richtigen Geheimbuchstaben. Lies die Geheimzeile direkt unter dem Klartextbuchstaben ab.", "kr-eins-daneben"),
  ];
  return {
    id: KR_SUBST_ALPHABET_ID,
    seed,
    format: "S",
    ...kopf(ORT_SUBST),
    titel: "Mit dem Geheimalphabet",
    auftrag: `Das Caesar-Alphabet dieser Aufgabe steht in der Tabelle. In welchen Buchstaben wird ${x} verschlüsselt?`,
    info: {
      titel: "Caesar: Substitution mit Verschiebung",
      absaetze: [
        "Beim Caesar-Verfahren wird jeder Buchstabe durch den Buchstaben ersetzt, der k Plätze weiter im Alphabet steht. Die Zahl k ist der Schlüssel. Hinter Z geht es wieder bei A weiter.",
        "Die Beispieltabelle zeigt es für den Schlüssel 3: A wird zu D, B wird zu E, und X wird zu A. Ver- und Entschlüsseln liest du in der Tabelle in beide Richtungen.",
      ],
      anzeige: alphabetTabelle(schiebe(ABC, 3), "Beispiel für den Schlüssel 3"),
    },
    tipps: [
      "Suche den Buchstaben in der Zeile „Klar“. Direkt darunter steht sein Geheimbuchstabe.",
      "Verschlüsseln heißt: von „Klar“ nach „Geheim“.",
      "Steht der Buchstabe in der zweiten Tabellenhälfte, liest du dort in der zweiten Geheimzeile.",
    ],
    erklaerung: `Mit dem Schlüssel ${k} wird jeder Buchstabe um ${plaetze(k)} nach vorn geschoben: ${x} wird zu ${richtig}.`,
    reiz: alphabetTabelle(schiebe(ABC, k), "Das Caesar-Alphabet dieser Aufgabe"),
    ...waehlen(z, liste),
  };
}

/** Geführt, T: Caesar mit Schlüssel ver- oder entschlüsseln, mit der Alphabet-Tabelle */
export function krSubstCaesar(seed: number): AufgabeT {
  const z = zufall(seed);
  const ver = z.next() < 0.5;
  const k = z.int(1, 25);
  const w = wort(z, 5, 9);
  const geheim = schiebe(w, k);
  return {
    id: KR_SUBST_CAESAR_ID,
    seed,
    format: "T",
    ...kopf(ORT_SUBST),
    titel: ver ? "Caesar verschlüsseln" : "Caesar entschlüsseln",
    auftrag: ver ? `Verschlüssele das Wort mit dem Caesar-Schlüssel ${k}. Die Tabelle zeigt das Geheimalphabet.` : `Entschlüssele das Wort. Es wurde mit dem Caesar-Schlüssel ${k} verschlüsselt. Die Tabelle hilft dir.`,
    tipps: ver
      ? [
          "Ersetze jeden Buchstaben einzeln. Suche ihn in der Zeile „Klar“.",
          "Der Geheimbuchstabe steht direkt darunter in der Zeile „Geheim“.",
          "Schreibe alle Geheimbuchstaben in derselben Reihenfolge wie die Klartextbuchstaben auf.",
        ]
      : [
          "Ersetze jeden Buchstaben einzeln. Suche ihn jetzt in der Zeile „Geheim“.",
          "Der Klartextbuchstabe steht direkt darüber in der Zeile „Klar“.",
          "Schreibe alle Klartextbuchstaben in derselben Reihenfolge wie die Geheimbuchstaben auf.",
        ],
    erklaerung: ver ? `Jeder Buchstabe wird um ${plaetze(k)} vorgeschoben.\n${w} wird zu ${geheim}.` : `Jeder Buchstabe wird um ${plaetze(k)} zurückgeschoben.\n${geheim} wird zu ${w}.`,
    reiz: [alphabetTabelle(schiebe(ABC, k)), text(ver ? `Klartext: ${w}` : `Geheimtext: ${geheim}`)],
    eingabe: textEingabe(ver ? "Geheimtext" : "Klartext"),
    erwartet: [ver ? geheim : w],
    hinweis: ver ? "Suche jeden Buchstaben oben und lies unten ab." : "Suche jeden Buchstaben unten und lies oben ab.",
  };
}

/** Frei, T (Zahl): Den Caesar-Schlüssel aus einem Klartext-Geheimtext-Paar bestimmen */
export function krSubstSchluessel(seed: number): AufgabeT {
  const z = zufall(seed);
  const k = z.int(1, 25);
  const w = wort(z, 4, 8);
  const geheim = schiebe(w, k);
  return {
    id: KR_SUBST_SCHLUESSEL_ID,
    seed,
    format: "T",
    ...kopf(ORT_SUBST),
    titel: "Den Schlüssel finden",
    auftrag: "Ein Wort wurde mit Caesar verschlüsselt. Du kennst Klartext und Geheimtext. Um wie viele Plätze wurde verschoben?",
    tipps: [
      "Vergleiche den ersten Buchstaben des Klartextes mit dem ersten Buchstaben des Geheimtextes.",
      "Zähle im Alphabet, wie viele Schritte du vom Klartextbuchstaben bis zum Geheimbuchstaben gehst. Geht es über Z hinaus, beginnst du wieder bei A.",
      "Prüfe die Zahl mit dem zweiten Buchstaben: Sie muss für jeden Buchstaben gleich sein.",
    ],
    erklaerung: `${w[0]} wird zu ${geheim[0]}.\nVon ${w[0]} bis ${geheim[0]} geht es ${plaetze(k)} vorwärts im Alphabet. Bei jedem anderen Buchstaben ergibt sich dieselbe Zahl.\nDer Schlüssel ist ${k}.`,
    reiz: [{ art: "tabelle", kopf: ["Klartext", "Geheimtext"], zeilen: [[w, geheim]] }],
    eingabe: zahlEingabe,
    erwartet: [String(k)],
    hinweis: "Zähle vom Klartextbuchstaben zum Geheimbuchstaben vorwärts im Alphabet.",
  };
}

/** Geführt, K: Das Geheimalphabet aus einem Schlüsselwort bauen */
export function krSubstGeheimalphabet(seed: number): AufgabeK {
  const z = zufall(seed);
  const w = wort(z, 4, 8);
  const g = geheimAlphabet(w);
  const anzahl = z.int(10, 13);
  return {
    id: KR_SUBST_GEHEIMALPHABET_ID,
    seed,
    format: "K",
    ...kopf(ORT_SUBST),
    titel: "Geheimalphabet aus einem Schlüsselwort",
    auftrag: `Baue das Geheimalphabet aus dem Schlüsselwort. Trage die ersten ${anzahl} Buchstaben ein.`,
    regel: {
      titel: "Geheimalphabet bauen",
      schritte: [
        "Schreibe das Schlüsselwort auf. Jeder Buchstabe zählt nur beim ersten Mal.",
        "Danach folgen die übrigen Buchstaben des Alphabets in der üblichen Reihenfolge.",
        "Unter A steht der erste Buchstabe, unter B der zweite, und so weiter.",
      ],
    },
    tipps: [
      "Die ersten Felder gehören dem Schlüsselwort. Kommt ein Buchstabe doppelt vor, schreibst du ihn nur einmal.",
      "Wenn das Schlüsselwort zu Ende ist, geht es mit A weiter, B, C, und so fort.",
      "Überspringe dabei jeden Buchstaben, der schon im Schlüsselwort steht.",
    ],
    erklaerung: `Zuerst stehen die Buchstaben des Schlüsselworts ${w}, jeder einmal. Dann folgen die übrigen Buchstaben des Alphabets in der Reihenfolge von A bis Z.\nGeheimalphabet: ${gruppen(g, 13)}`,
    reiz: text(`Schlüsselwort: ${w}`),
    kopf: ["Klartext", ...ABC.slice(0, anzahl)],
    zeilen: [["Geheim", ...Array.from({ length: anzahl }, (_, i): KZelle => ({ erwartet: [g[i]], platzhalter: "?" }))]],
    hinweis: "Das Schlüsselwort steht am Anfang, ohne doppelte Buchstaben.",
  };
}

/** Geführt, T: Mit einem Geheimalphabet aus einem Schlüsselwort ver- oder entschlüsseln */
export function krSubstMonoalphabetisch(seed: number): AufgabeT {
  const z = zufall(seed);
  const ver = z.next() < 0.5;
  const schluessel = wort(z, 4, 8);
  const w = wort(z, 5, 8, [schluessel]);
  const g = geheimAlphabet(schluessel);
  const geheim = ersetze(w, g);
  return {
    id: KR_SUBST_MONO_ID,
    seed,
    format: "T",
    ...kopf(ORT_SUBST),
    titel: ver ? "Monoalphabetisch verschlüsseln" : "Monoalphabetisch entschlüsseln",
    auftrag: ver ? "Das Geheimalphabet kommt aus einem Schlüsselwort. Verschlüssele das Wort damit." : "Das Geheimalphabet kommt aus einem Schlüsselwort. Entschlüssele das Wort damit.",
    tipps: ver
      ? ["Suche jeden Buchstaben in der Zeile „Klar“.", "Der Geheimbuchstabe steht direkt darunter.", "Jeder Klartextbuchstabe hat immer denselben Geheimbuchstaben. Schreibe sie der Reihe nach auf."]
      : ["Suche jeden Buchstaben in der Zeile „Geheim“.", "Der Klartextbuchstabe steht direkt darüber.", "Jeder Geheimbuchstabe gehört zu genau einem Klartextbuchstaben. Schreibe sie der Reihe nach auf."],
    erklaerung: `Das Geheimalphabet beginnt mit dem Schlüsselwort ${schluessel}. Es ersetzt jeden Buchstaben immer durch denselben anderen. Das nennt man monoalphabetisch.\n${ver ? `${w} wird zu ${geheim}.` : `${geheim} wird zu ${w}.`}`,
    reiz: [alphabetTabelle(g), text(`Schlüsselwort: ${schluessel}`), text(ver ? `Klartext: ${w}` : `Geheimtext: ${geheim}`)],
    eingabe: textEingabe(ver ? "Geheimtext" : "Klartext"),
    erwartet: [ver ? geheim : w],
    hinweis: ver ? "Suche jeden Buchstaben oben und lies unten ab." : "Suche jeden Buchstaben unten und lies oben ab.",
  };
}

/**
 * T: Freimaurer-Chiffre lesen. Die Zeichen stehen als echte Zeichnungen da (Anzeige „freimaurer“, Aufbau: ../freimaurer.ts),
 * die Tafel steht offen daneben. Schreiben als Antwort lässt sich nicht tippen und nicht automatisch prüfen, deshalb nur Lesen.
 */
export function krSubstFreimaurer(seed: number): AufgabeT {
  const z = zufall(seed);
  const w = wort(z, 3, 6);
  return {
    id: KR_SUBST_FREIMAURER_ID,
    seed,
    format: "T",
    ...kopf(ORT_SUBST),
    titel: "Freimaurer-Zeichen lesen",
    auftrag: "Das Wort ist im Freimaurer-Code geschrieben. Lies die Zeichen mit der Tafel und tippe das Wort.",
    regel: {
      titel: "So liest du ein Zeichen",
      schritte: [
        "Sieh nach, ob das Zeichen aus Linien eines Gitters oder eines Kreuzes besteht und ob ein Punkt darin steht.",
        "Das wählt eine der vier Zeichnungen der Tafel.",
        "Suche in dieser Zeichnung das Feld mit genau diesen Linien. Sein Buchstabe ist gemeint.",
      ],
    },
    tipps: [
      "Beginne mit dem ersten Zeichen und lies von links nach rechts.",
      "Ein Punkt im Zeichen heißt: Es ist das Gitter mit Punkt oder das Kreuz mit Punkt. Ohne Punkt sind es die beiden anderen Zeichnungen.",
      "Die Linien des Zeichens sind die Linien, die in der Tafel um den Buchstaben liegen. Suche das Feld mit genau diesen Linien.",
    ],
    erklaerung: `Jeder Buchstabe hat genau ein Zeichen: die Linien um sein Feld in der Tafel, mit Punkt oder ohne. Das Wort ${w} ist so geschrieben. Es ist eine Substitution, denn jeder Buchstabe wird durch ein Zeichen ersetzt.`,
    reiz: [{ art: "freimaurer", zeichen: w }],
    tafel: "freimaurer",
    tafelOffen: true,
    eingabe: textEingabe("Wort"),
    erwartet: [w],
    hinweis: "Lies jedes Zeichen einzeln: Gitter oder Kreuz, Punkt oder nicht, dann das Feld.",
  };
}

/** S (mehrere richtig): Welche Geheimtexte sind mit Caesar entstanden? (eine Verschiebung für alle Buchstaben) */
export function krSubstCaesarErkennen(seed: number): AufgabeS {
  const z = zufall(seed);
  const klar = klartext(z, 12, 16);
  const richtige = z.int(2, 3);
  const ks = z.auswahl(zahlen1bis25, richtige);
  const gesperrt = new Set<string>([klar, ...ks.map((k) => schiebe(klar, k))]);
  const falsche: Opt[] = [];
  for (let i = 0; falsche.length < 5 - richtige; i++) {
    const trans = i % 3 === 2;
    const g = trans ? durcheinander(z, klar) : ersetze(klar, zufallsAlphabet(z));
    if (gesperrt.has(g) || istCaesar(klar, g)) continue;
    gesperrt.add(g);
    falsche.push(
      trans
        ? nein(gruppen(g), "Hier sind dieselben Buchstaben nur vertauscht. Das ist eine Transposition und kein Caesar.", "kr-nur-vertauscht")
        : nein(gruppen(g), "Hier ist die Verschiebung nicht überall gleich. Caesar verschiebt jeden Buchstaben um gleich viele Plätze.", "kr-nicht-konstant"),
    );
  }
  return {
    id: KR_SUBST_CAESAR_ERKENNEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_SUBST),
    titel: "Welcher Text ist Caesar?",
    auftrag: "Welche Geheimtexte können mit dem Caesar-Verfahren aus dem Klartext entstanden sein? Wähle alle.",
    tipps: [
      "Bei Caesar wird jeder Buchstabe um gleich viele Plätze verschoben.",
      "Vergleiche den ersten Buchstaben des Klartextes mit dem des Geheimtextes und merke dir den Abstand.",
      "Gilt derselbe Abstand auch für den zweiten und dritten Buchstaben? Wenn nicht, ist es kein Caesar.",
    ],
    erklaerung: `Caesar verschiebt alle Buchstaben gleich weit. Richtig sind ${ks.map((k) => `${gruppen(schiebe(klar, k))} (Schlüssel ${k})`).join(" und ")}. Bei den anderen ändert sich die Verschiebung von Buchstabe zu Buchstabe oder die Buchstaben sind nur vertauscht.`,
    reiz: text(`Klartext: ${gruppen(klar)}`),
    ...waehlen(z, [...ks.map((k) => ok(gruppen(schiebe(klar, k)))), ...falsche]),
  };
}

// =====================================================================================================================
// 2.3 Schlüsselraum und Sicherheit

export const KR_RAUM_CAESAR_ID = "kr-raum-caesar";
export const KR_RAUM_BRUTE_ID = "kr-raum-brute-force";
export const KR_RAUM_ZUORDNUNG_ID = "kr-raum-zuordnung";
export const KR_RAUM_VERGLEICH_ID = "kr-raum-vergleich";
export const KR_RAUM_ZEIT_ID = "kr-raum-zeit";
export const KR_RAUM_SICHER_ID = "kr-raum-sicher";

export const fak = (n: number): number => (n <= 1 ? 1 : n * fak(n - 1));

/** Erarbeitung, S: Wie viele Caesar-Schlüssel gibt es bei einem Alphabet mit n Buchstaben? */
export function krRaumCaesar(seed: number): AufgabeS {
  const z = zufall(seed);
  const n = z.int(8, 26);
  const start = z.int(0, 26 - n);
  const alphabet = ABC.slice(start, start + n);
  const liste: Opt[] = [
    ok(`${n - 1} Schlüssel`),
    nein(`${n} Schlüssel`, "Der Schlüssel 0 lässt den Text unverändert. Er ist kein sinnvoller Schlüssel und zählt nicht mit.", "kr-raum-null-mitgezaehlt"),
    nein(`${n - 2} Schlüssel`, "Das ist einer zu wenig. Es gibt jede Verschiebung von 1 bis zur Alphabetlänge minus 1.", "kr-raum-zu-wenig"),
    nein(`${Math.floor(n / 2)} Schlüssel`, "Auch die Verschiebungen in die zweite Alphabethälfte sind eigene Schlüssel. Du darfst nicht nur die halbe Zahl zählen.", "kr-raum-haelfte"),
  ];
  return {
    id: KR_RAUM_CAESAR_ID,
    seed,
    format: "S",
    ...kopf(ORT_RAUM),
    titel: "Wie viele Caesar-Schlüssel?",
    auftrag: "Ein Geheimbund nutzt Caesar mit einem kleinen Alphabet. Wie viele Schlüssel muss ein Spion höchstens ausprobieren?",
    info: {
      titel: "Der Schlüsselraum",
      absaetze: [
        "Der Schlüsselraum ist die Menge aller Schlüssel, die ein Verfahren erlaubt. Wer den Schlüssel nicht kennt, kann alle durchprobieren. Das heißt Brute Force.",
        "Je größer der Schlüsselraum, desto länger dauert das. Bei Caesar mit 26 Buchstaben gibt es die Verschiebungen 1 bis 25. Die Verschiebung 0 (oder 26) lässt den Text unverändert und zählt nicht.",
      ],
      anzeige: { art: "tabelle", kopf: ["Verfahren", "Schlüssel"], zeilen: [["Caesar mit 26 Buchstaben", "25"], ["Skytale mit 2 bis 10 Spalten", "9"]] },
    },
    tipps: [
      "Überlege: Welche Verschiebungen gibt es überhaupt, und welche davon ändert nichts?",
      "Ein Alphabet mit n Buchstaben erlaubt die Verschiebungen 1 bis n minus 1. Mit n Plätzen wäre man wieder am Anfang.",
      "Zähle die Buchstaben des Alphabets in der Tabelle und ziehe eins ab.",
    ],
    erklaerung: `Das Alphabet hat ${n} Buchstaben. Verschiebt man um ${n}, steht jeder Buchstabe wieder an seinem Platz. Sinnvoll sind also die Schlüssel 1 bis ${n - 1}.\nDer Spion muss höchstens ${n - 1} Schlüssel probieren.`,
    reiz: { art: "tabelle", kopf: ["Alphabet"], zeilen: [[[...alphabet].join(" ")]] },
    ...waehlen(z, liste),
  };
}

/** Geführt, K: Brute Force: Schlüssel 1 bis 6 durchprobieren und das sinnvolle Wort erkennen */
export function krRaumBruteForce(seed: number): AufgabeK {
  const z = zufall(seed);
  for (;;) {
    const w = wort(z, 4, 6);
    const k = z.int(2, 6);
    const geheim = schiebe(w, k);
    const treffer = zahlen1bis25.filter((j) => WORTMENGE.has(schiebe(geheim, -j)));
    if (treffer.length !== 1) continue;
    const ja = (b: boolean): KZelle => ({ erwartet: [b ? "ja" : "nein"], platzhalter: "ja oder nein" });
    return {
      id: KR_RAUM_BRUTE_ID,
      seed,
      format: "K",
      ...kopf(ORT_RAUM),
      titel: "Alle Schlüssel durchprobieren",
      auftrag: "Du kennst den Schlüssel nicht. Probiere die Schlüssel 1 bis 6 aus. Entsteht ein deutsches Wort?",
      tipps: [
        "Probiere die Schlüssel der Reihe nach, mit 1 beginnend. Entschlüssele jedes Mal das ganze Wort.",
        "Entschlüsseln heißt: jeden Buchstaben um den Schlüssel im Alphabet zurückschieben.",
        "Ein deutsches Wort erkennst du daran, dass du es aussprechen kannst und es etwas bedeutet. Bei genau einem Schlüssel klappt das.",
      ],
      erklaerung: `Nur beim Schlüssel ${k} entsteht ein deutsches Wort: ${w}. Alle anderen Versuche ergeben Buchstabenwirrwarr.\nDas Durchprobieren aller Schlüssel heißt Brute Force. Bei Caesar sind es höchstens 25 Versuche.`,
      reiz: text(`Geheimtext: ${geheim}`),
      kopf: ["Schlüssel", "Entschlüsselt", "Deutsches Wort?"],
      zeilen: [1, 2, 3, 4, 5, 6].map((j): KZelle[] => [String(j), { erwartet: [schiebe(geheim, -j)], platzhalter: "Wort" }, ja(j === k)]),
      hinweis: "Schiebe jeden Buchstaben um den Schlüssel zurück und schreibe das ganze Wort auf.",
    };
  }
}

/** T (Zahl): Wie viele Zuordnungen gibt es bei einem kleinen Alphabet? */
export function krRaumZuordnung(seed: number): AufgabeT {
  const z = zufall(seed);
  const n = z.int(3, 6);
  const buchstaben = teilmenge(z, [...ABC], n);
  const zahl = fak(n);
  return {
    id: KR_RAUM_ZUORDNUNG_ID,
    seed,
    format: "T",
    ...kopf(ORT_RAUM),
    titel: "Zuordnungen zählen",
    auftrag: `Ein Alphabet hat nur ${buchstaben.join(", ")}. Jeder wird durch genau einen davon ersetzt, keiner doppelt. Gleichbleiben ist erlaubt. Wie viele Schlüssel gibt es?`,
    tipps: [
      `Überlege für den ersten der ${n} Buchstaben: Aus wie vielen Ersatzbuchstaben kannst du wählen?`,
      "Wie viele Ersatzbuchstaben sind für den zweiten Buchstaben noch frei, wenn jeder Ersatz nur einmal vorkommen darf?",
      "Jede Wahl für den ersten Buchstaben lässt sich mit jeder Wahl für den zweiten verbinden, und so weiter. Wie verknüpfst du die Anzahlen aller Buchstaben?",
    ],
    erklaerung: `Für den ersten Buchstaben gibt es ${n} Möglichkeiten, für den zweiten ${n - 1}, und so weiter bis 1.\nRechnung:\n${Array.from({ length: n }, (_, i) => n - i).join(" · ")} = ${zahl}\nDas schreibt man ${n}! und sagt „${n} Fakultät“. Bei 26 Buchstaben ist 26! schon eine riesige Zahl.`,
    reiz: [text(`Alphabet: ${buchstaben.join(" ")}`)],
    eingabe: zahlEingabe,
    erwartet: [String(zahl)],
    hinweis: "Die Möglichkeiten werden mit jedem Buchstaben weniger. Multipliziere sie.",
  };
}

/** S: Welches Verfahren hat den größten Schlüsselraum? Die Anzahlen werden berechnet. */
export function krRaumVergleich(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const a = z.int(20, 60);
    const b = z.int(10, 99);
    const c = z.int(3, 6);
    const anzahl = { caesar: a - 1, skytale: b - 1, zuordnung: fak(c) };
    const schluessel = ["caesar", "skytale", "zuordnung"] as const;
    const max = Math.max(...schluessel.map((k) => anzahl[k]));
    if (schluessel.filter((k) => anzahl[k] === max).length !== 1) continue;
    const sieger = schluessel.find((k) => anzahl[k] === max)!;
    const texte = {
      caesar: `Caesar mit einem Alphabet aus ${a} Zeichen`,
      skytale: `Skytale mit 2 bis ${b} Spalten`,
      zuordnung: `Beliebige Zuordnung bei ${c} Buchstaben`,
    };
    const fehler = {
      caesar: ["kr-raum-caesar-gewaehlt", "Caesar hat nur eine Verschiebung weniger, als das Alphabet Zeichen hat"],
      skytale: ["kr-raum-skytale-gewaehlt", "Die Skytale hat so viele Schlüssel, wie Spaltenzahlen von 2 bis zum Höchstwert erlaubt sind"],
      zuordnung: ["kr-raum-zuordnung-gewaehlt", `Bei ${c} Buchstaben gibt es nur ${c}! Zuordnungen, das ist hier nicht die größte Zahl`],
    } as const;
    const liste = schluessel.map((k) => (k === sieger ? ok(texte[k]) : nein(texte[k], `${fehler[k][1]}. Rechne alle drei Schlüsselräume aus und vergleiche.`, fehler[k][0])));
    return {
      id: KR_RAUM_VERGLEICH_ID,
      seed,
      format: "S",
      ...kopf(ORT_RAUM),
      titel: "Der größte Schlüsselraum",
      auftrag: "Welches Verfahren hat den größten Schlüsselraum? Rechne die Zahl der Schlüssel jeweils aus.",
      tipps: [
        "Berechne für jedes Verfahren, wie viele Schlüssel es gibt. Notiere die drei Zahlen.",
        `Caesar hat eine Verschiebung weniger, als das Alphabet Zeichen hat. Bei der Skytale zählst du die möglichen Spaltenzahlen. Bei der Zuordnung: Wie viele Möglichkeiten gibt es für ${c} Buchstaben?`,
        "Vergleiche die drei Zahlen. Die größte gewinnt.",
      ],
      erklaerung: `Caesar: ${a - 1} Schlüssel.\nSkytale: ${b - 1} Schlüssel.\nZuordnung:\n${c}! = ${fak(c)} Schlüssel\nDen größten Schlüsselraum hat ${{ caesar: `Caesar mit einem Alphabet aus ${a} Zeichen`, skytale: `die Skytale mit 2 bis ${b} Spalten`, zuordnung: `die beliebige Zuordnung bei ${c} Buchstaben` }[sieger]}.`,
      reiz: { art: "tabelle", kopf: ["Verfahren"], zeilen: schluessel.map((k) => [texte[k]]) },
      ...waehlen(z, liste),
    };
  }
}

/** T (Zahl): Wie lange dauert Brute Force bei einer Zuordnung? */
export function krRaumZeit(seed: number): AufgabeT {
  const z = zufall(seed);
  const n = z.int(5, 9);
  const gesamt = fak(n);
  const rate = z.pick(Array.from({ length: 1000 }, (_, i) => i + 2).filter((d) => gesamt % d === 0 && gesamt / d >= 2));
  const sekunden = gesamt / rate;
  return {
    id: KR_RAUM_ZEIT_ID,
    seed,
    format: "T",
    ...kopf(ORT_RAUM),
    titel: "Wie lange dauert Brute Force?",
    auftrag: `Ein Alphabet hat ${n} Buchstaben. Ein Rechner probiert alle Zuordnungen dieses Alphabets durch. Wie viele Sekunden braucht er höchstens?`,
    tipps: [
      `Rechne zuerst aus, wie viele Schlüssel es insgesamt gibt: Wie viele Zuordnungen gibt es bei ${n} Buchstaben? Denke an die Übung „Zuordnungen zählen“.`,
      "Der Rechner schafft jede Sekunde eine feste Zahl von Versuchen.",
      "Teile die Zahl aller Schlüssel durch die Zahl der Versuche pro Sekunde.",
    ],
    erklaerung: `Es gibt ${n}! = ${gesamt} Schlüssel. Bei ${rate} Versuchen pro Sekunde braucht der Rechner höchstens:\n${gesamt} : ${rate} = ${sekunden} Sekunden`,
    reiz: [{ art: "tabelle", kopf: ["Buchstaben im Alphabet", "Versuche pro Sekunde"], zeilen: [[String(n), String(rate)]] }],
    eingabe: { label: "Sekunden", platzhalter: "Zahl", art: "zahl" },
    erwartet: [String(sekunden)],
    hinweis: "Alle Schlüssel geteilt durch die Versuche pro Sekunde.",
  };
}

const SICHER_RICHTIG: readonly string[] = [
  "Caesar ist unsicher, weil man alle 25 Schlüssel in kurzer Zeit durchprobieren kann.",
  "Ein großer Schlüsselraum allein macht ein Verfahren noch nicht sicher.",
  "Bei einer monoalphabetischen Verschlüsselung bleibt jeder Buchstabe immer derselbe Geheimbuchstabe. Das verrät Muster im Text.",
  "Je mehr Schlüssel es gibt, desto länger dauert das Durchprobieren aller Schlüssel.",
  "Auch bei sehr vielen Schlüsseln kann man einen monoalphabetisch verschlüsselten Text oft knacken, ohne alle Schlüssel auszuprobieren.",
  "Ein Verfahren ist gut, wenn niemand ohne den Schlüssel entschlüsseln kann, obwohl das Verfahren bekannt ist.",
];
const SICHER_FALSCH: readonly (readonly [string, string, string])[] = [
  ["Caesar ist sicher, solange niemand die Verschiebung erraten kann.", "Es gibt nur 25 Schlüssel, die jemand schnell alle ausprobiert. Erraten muss man nichts.", "kr-sicher-caesar-sicher"],
  ["Ein längerer Text macht Caesar sicherer.", "Ein längerer Text verrät dem Angreifer mehr, denn man sieht das Muster der Häufigkeiten deutlicher.", "kr-sicher-lang"],
  ["Brute Force funktioniert nur bei der Transposition.", "Brute Force heißt, alle Schlüssel auszuprobieren. Das geht bei jedem Verfahren mit endlich vielen Schlüsseln.", "kr-sicher-nur-trans"],
  ["Ein Verfahren ist sicher, sobald der Schlüssel länger als ein Wort ist.", "Die Länge allein sagt nichts. Entscheidend ist, wie viele Schlüssel es gibt und ob der Text Muster verrät.", "kr-sicher-schluessellaenge"],
  ["Bei Caesar muss ein Angreifer 26! Schlüssel ausprobieren.", "26! gehört zur freien Zuordnung der Buchstaben. Bei Caesar gibt es nur 25 Verschiebungen.", "kr-sicher-fakultaet-verwechselt"],
  ["Der Schlüsselraum wird größer, wenn man einen längeren Text verschlüsselt.", "Der Schlüsselraum gehört zum Verfahren, nicht zum Text. Ein längerer Text ändert ihn nicht.", "kr-sicher-textlaenge"],
];

/** S (mehrere richtig): Welche Aussagen zur Sicherheit stimmen? */
export function krRaumSicher(seed: number): AufgabeS {
  const z = zufall(seed);
  const richtige = z.auswahl(SICHER_RICHTIG, z.int(2, 3));
  const falsche = z.auswahl(SICHER_FALSCH, z.int(2, 3));
  return {
    id: KR_RAUM_SICHER_ID,
    seed,
    format: "S",
    ...kopf(ORT_RAUM),
    titel: "Wie sicher ist das Verfahren?",
    auftrag: "Welche Aussagen über die Sicherheit einfacher Verfahren stimmen? Wähle alle.",
    tipps: [
      "Denke an Brute Force: Wie viele Schlüssel muss ein Angreifer höchstens probieren?",
      "Frage dich bei jeder Aussage: Hängt das vom Verfahren, vom Schlüssel oder vom Text ab?",
      "Ein Verfahren mit vielen Schlüsseln kann trotzdem schwach sein, wenn der Text Muster verrät.",
    ],
    erklaerung: `Richtig sind:\n${richtige.join("\n")}`,
    reiz: text("Sicherheit hängt vom Schlüsselraum ab und davon, wie viel der Geheimtext verrät."),
    ohneBuehne: true,
    ...waehlen(z, [...richtige.map(ok), ...falsche.map(([t, h, c]) => nein(t, h, c))]),
  };
}

// =====================================================================================================================
// 2.4 Häufigkeitsanalyse

export const KR_HAEUF_E_ID = "kr-haeuf-erstes-e";
export const KR_HAEUF_ZAEHLEN_ID = "kr-haeuf-zaehlen";
export const KR_HAEUF_SORTIEREN_ID = "kr-haeuf-sortieren";
export const KR_HAEUF_SCHLUESSEL_ID = "kr-haeuf-schluessel";
export const KR_HAEUF_ENTSCHLUESSELN_ID = "kr-haeuf-entschluesseln";
export const KR_HAEUF_FREI_ID = "kr-haeuf-frei";
export const KR_HAEUF_AUSSAGEN_ID = "kr-haeuf-aussagen";

/** Die häufigsten deutschen Buchstaben, von oben nach unten */
const DEUTSCH_REIHE = ["E", "N", "I", "S", "R", "A", "T"] as const;
const RANGWORT = ["häufigste", "zweithäufigste", "dritthäufigste"] as const;

/** Erarbeitung, S: Welcher Klartextbuchstabe steckt hinter dem häufigsten Geheimbuchstaben? */
export function krHaeufErstesE(seed: number): AufgabeS {
  const z = zufall(seed);
  const rang = z.int(0, 2);
  const richtig = DEUTSCH_REIHE[rang];
  const x = z.pick([...ABC].filter((c) => c !== richtig));
  const andere = z.auswahl(DEUTSCH_REIHE.filter((c) => c !== richtig), 3);
  const liste: Opt[] = [
    ok(richtig),
    ...andere.map((c) => {
      const platz = DEUTSCH_REIHE.indexOf(c);
      return platz <= 2
        ? nein(c, `${c} ist im Deutschen der ${platz + 1}. häufigste Buchstabe, hier ist aber der Buchstabe auf Platz ${rang + 1} gefragt. Sieh in die Tabelle.`, "kr-haeuf-rang-verwechselt")
        : nein(c, `${c} steht im Deutschen erst auf Platz ${platz + 1}, hier ist aber Platz ${rang + 1} gefragt. Sieh in die Tabelle.`, "kr-haeuf-selten");
    }),
  ];
  return {
    id: KR_HAEUF_E_ID,
    seed,
    format: "S",
    ...kopf(ORT_HAEUF),
    titel: "Wer steckt dahinter?",
    auftrag: "Ein Geheimtext wurde mit Caesar verschlüsselt und ausgezählt. Welcher Klartextbuchstabe steckt vermutlich hinter dem Buchstaben der Tabelle?",
    info: {
      titel: "Häufigkeitsanalyse",
      absaetze: [
        "In deutschen Texten kommen die Buchstaben unterschiedlich oft vor. Am häufigsten ist das E, danach folgen N und I.",
        "Bei Verfahren wie Caesar bleibt ein Buchstabe immer derselbe Geheimbuchstabe. Der häufigste Geheimbuchstabe steht dann vermutlich für E. So kann man einen Text knacken, ohne den Schlüssel zu kennen.",
      ],
      anzeige: {
        art: "tabelle",
        kopf: ["Buchstabe", "E", "N", "I", "S", "R", "A", "T"],
        zeilen: [["Anteil in Prozent", "17,4", "9,8", "7,6", "7,3", "7,0", "6,5", "6,2"]],
        unterschrift: "Häufigkeit der Buchstaben in deutschen Texten (gerundet)",
      },
    },
    tipps: [
      "Sieh in der Tabelle der Info nach, welcher Buchstabe im Deutschen am häufigsten ist, welcher am zweithäufigsten und so weiter.",
      "Der Rang bleibt gleich: Caesar ändert nur die Buchstaben, nicht wie oft sie vorkommen.",
      "Achte darauf, welcher Platz gefragt ist: Der häufigste Geheimbuchstabe steht für den häufigsten Klartextbuchstaben.",
    ],
    erklaerung: `Der ${RANGWORT[rang]} Buchstabe im Geheimtext steht vermutlich für den ${RANGWORT[rang]}n Buchstaben im Deutschen: ${richtig}. Caesar ersetzt jeden Buchstaben immer durch denselben Geheimbuchstaben, die Rangfolge der Häufigkeit bleibt also erhalten.`,
    reiz: { art: "tabelle", kopf: ["Buchstabe im Geheimtext", "Platz der Häufigkeit"], zeilen: [[x, `${rang + 1}.`]] },
    ...waehlen(z, liste),
  };
}

/** Geführt, K: Buchstaben in einem Geheimtext auszählen */
export function krHaeufZaehlen(seed: number): AufgabeK {
  const z = zufall(seed);
  for (;;) {
    const k = z.int(1, 25);
    const klar = langText(z, 40, 70, 0);
    const geheim = schiebe(klar, k);
    const c = zaehle(geheim);
    const kandidaten = [...ABC].filter((b) => c[nr(b)] >= 2 && c[nr(b)] <= 9);
    if (kandidaten.length < 5) continue;
    const gewaehlt = teilmenge(z, kandidaten, 5);
    return {
      id: KR_HAEUF_ZAEHLEN_ID,
      seed,
      format: "K",
      ...kopf(ORT_HAEUF),
      titel: "Buchstaben auszählen",
      auftrag: "Zähle, wie oft diese Buchstaben im Geheimtext vorkommen.",
      tipps: [
        "Gehe den Text einmal pro Buchstabe durch und mache bei jedem Treffer einen Strich.",
        "Die Gruppen aus fünf Buchstaben helfen dir beim Überblick. Gehe Gruppe für Gruppe vor, damit du keine auslässt.",
        "Zähle zur Kontrolle: Alle Buchstaben zusammen ergeben die Länge des Textes.",
      ],
      erklaerung: `Der Geheimtext hat ${geheim.length} Buchstaben. Ausgezählt: ${gewaehlt.map((b) => `${b} kommt ${c[nr(b)]}-mal vor`).join(", ")}.`,
      reiz: text(`Geheimtext: ${gruppen(geheim)}`),
      kopf: ["Buchstabe", "Anzahl"],
      zeilen: gewaehlt.map((b): KZelle[] => [b, { erwartet: [String(c[nr(b)])], platzhalter: "Anzahl" }]),
      hinweis: "Zähle den Buchstaben noch einmal im ganzen Text.",
    };
  }
}

/** Geführt, O: Fünf Buchstaben nach Häufigkeit im Text ordnen (die Anzahlen werden berechnet) */
export function krHaeufSortieren(seed: number): AufgabeO {
  const z = zufall(seed);
  for (;;) {
    const t = lesText(z, 40, 54);
    const c = zaehle(t.replace(/ /g, ""));
    const nachAnzahl = new Map<number, string[]>();
    for (const b of ABC) if (c[nr(b)] >= 1) nachAnzahl.set(c[nr(b)], [...(nachAnzahl.get(c[nr(b)]) ?? []), b]);
    const stufen = [...nachAnzahl.keys()];
    if (stufen.length < 5) continue;
    const gewaehlt = z.auswahl(stufen, 5).map((s) => z.pick(nachAnzahl.get(s)!));
    const richtig = [...gewaehlt].sort((a, b) => c[nr(b)] - c[nr(a)]);
    const gemischt = nichtSortiert(z, gewaehlt);
    const karten = gemischt.map((b, i) => ({ id: `k${i}`, anzeige: text(b) }));
    const idVon = (b: string) => karten[gemischt.indexOf(b)].id;
    return {
      id: KR_HAEUF_SORTIEREN_ID,
      seed,
      format: "O",
      ...kopf(ORT_HAEUF),
      titel: "Nach Häufigkeit ordnen",
      auftrag: `Ordne die Buchstaben ${[...gewaehlt].sort().join(", ")} nach ihrer Häufigkeit im gegebenen Text, den häufigsten zuerst.`,
      tipps: [
        "Zähle jeden der fünf Buchstaben im Text. Notiere dir die Anzahlen.",
        "Vergleiche die Anzahlen. Die größte Zahl gehört nach oben.",
        "Keine zwei der Buchstaben kommen gleich oft vor. Die Reihenfolge ist eindeutig.",
      ],
      erklaerung: `Die Anzahlen im Text: ${richtig.map((b) => `${b} ${c[nr(b)]}-mal`).join(", ")}.`,
      reiz: text(t),
      karten,
      loesung: richtig.map(idVon),
      markeAnfang: "am häufigsten",
      markeEnde: "am seltensten",
      hinweis: "Zähle noch einmal nach: Welcher Buchstabe kommt öfter vor?",
    };
  }
}

/** Geführt, T (Zahl): Den Caesar-Schlüssel aus dem häufigsten Buchstaben berechnen (mit Häufigkeitstabelle) */
export function krHaeufSchluessel(seed: number): AufgabeT {
  const z = zufall(seed);
  const k = z.int(1, 25);
  const klar = langText(z, 100, 140);
  const geheim = schiebe(klar, k);
  const c = zaehle(geheim);
  const h = ABC[c.indexOf(Math.max(...c))];
  return {
    id: KR_HAEUF_SCHLUESSEL_ID,
    seed,
    format: "T",
    ...kopf(ORT_HAEUF),
    titel: "Schlüssel aus der Häufigkeit",
    auftrag: "Der Text wurde mit Caesar verschlüsselt. Der häufigste Buchstabe steht vermutlich für E. Wie lautet der Schlüssel?",
    tipps: [
      "Suche in der Tabelle den Buchstaben mit der größten Zahl. Er steht vermutlich für E.",
      "Zähle im Alphabet, wie viele Plätze du von E bis zu diesem Buchstaben gehst.",
      "Geht es über Z hinaus, beginnst du wieder bei A. Die Zahl der Plätze ist der Schlüssel.",
    ],
    erklaerung: `${h} kommt am häufigsten vor, also steht ${h} für E. Von E bis ${h} geht es ${plaetze(k)} vorwärts.\nDer Schlüssel ist ${k}.`,
    reiz: [text(`Geheimtext: ${gruppen(geheim)}`), haeufigkeitsTabelle(c)],
    eingabe: zahlEingabe,
    erwartet: [String(k)],
    hinweis: "Zähle von E bis zum häufigsten Buchstaben im Alphabet.",
  };
}

/** Geführt, T: Mit dem gefundenen Schlüssel den Anfang entschlüsseln */
export function krHaeufEntschluesseln(seed: number): AufgabeT {
  const z = zufall(seed);
  const k = z.int(1, 25);
  const klar = langText(z, 100, 140);
  const geheim = schiebe(klar, k);
  const c = zaehle(geheim);
  return {
    id: KR_HAEUF_ENTSCHLUESSELN_ID,
    seed,
    format: "T",
    ...kopf(ORT_HAEUF),
    titel: "Den Anfang entschlüsseln",
    auftrag: "Der häufigste Buchstabe steht vermutlich für E. Finde so den Schlüssel und entschlüssele die ersten acht Buchstaben.",
    tipps: [
      "Suche den häufigsten Buchstaben der Tabelle und bestimme, um wie viele Plätze er von E entfernt ist.",
      "Schiebe jeden der ersten acht Buchstaben um diese Zahl im Alphabet zurück.",
      "Ergibt der Anfang ein deutsches Wort, stimmt dein Schlüssel.",
    ],
    erklaerung: `Der häufigste Buchstabe ${ABC[c.indexOf(Math.max(...c))]} steht für E, der Schlüssel ist also ${k}. Die ersten acht Buchstaben des Klartextes:\n${klar.slice(0, 8)}`,
    reiz: [text(`Geheimtext: ${gruppen(geheim)}`), haeufigkeitsTabelle(c)],
    eingabe: textEingabe("Klartext"),
    erwartet: [klar.slice(0, 8)],
    hinweis: "Schiebe jeden Buchstaben um den Schlüssel zurück.",
  };
}

/** Frei, T (Zahl): Den Schlüssel ohne Tabelle durch eigenes Auszählen bestimmen */
export function krHaeufFrei(seed: number): AufgabeT {
  const z = zufall(seed);
  const k = z.int(1, 25);
  const klar = langText(z, 85, 115, 2);
  const geheim = schiebe(klar, k);
  const c = zaehle(geheim);
  const h = ABC[c.indexOf(Math.max(...c))];
  return {
    id: KR_HAEUF_FREI_ID,
    seed,
    format: "T",
    ...kopf(ORT_HAEUF),
    titel: "Selbst auszählen",
    auftrag: "Der Text wurde mit Caesar verschlüsselt. Zähle selbst aus und finde den Schlüssel.",
    tipps: [
      "Zähle die Buchstaben des Geheimtextes. Ein Buchstabe kommt deutlich öfter vor als alle anderen.",
      "Dieser Buchstabe steht vermutlich für E. Wie viele Plätze liegen zwischen E und ihm?",
      "Zähle im Alphabet vorwärts von E bis zu diesem Buchstaben. Hinter Z geht es bei A weiter.",
    ],
    erklaerung: `${h} kommt ${c[nr(h)]}-mal vor, öfter als jeder andere Buchstabe. Er steht für E, und von E bis ${h} geht es ${plaetze(k)} vorwärts.\nDer Schlüssel ist ${k}.`,
    reiz: [text(`Geheimtext: ${gruppen(geheim)}`)],
    eingabe: zahlEingabe,
    erwartet: [String(k)],
    hinweis: "Zähle jeden Buchstaben aus und suche den häufigsten.",
  };
}

const HAEUF_RICHTIG: readonly string[] = [
  "Im Deutschen ist E der häufigste Buchstabe.",
  "Bei einem langen Text zeigt sich die Verteilung der Buchstaben deutlicher als bei einem kurzen.",
  "Bei Caesar verrät der häufigste Geheimbuchstabe den Schlüssel, wenn man annimmt, dass er für E steht.",
  "Eine Transposition ändert die Häufigkeit der Buchstaben nicht. Der häufigste Buchstabe bleibt das E und liefert keinen Schlüssel.",
  "Bei einer monoalphabetischen Verschlüsselung bleibt die Rangfolge der Häufigkeiten erhalten, nur die Buchstaben tragen andere Namen.",
];
const HAEUF_FALSCH: readonly (readonly [string, string, string])[] = [
  ["Der häufigste Buchstabe im Geheimtext ist immer ein E.", "Das E steht im Klartext oben. Im Geheimtext ist der häufigste Buchstabe meist ein anderer, denn das E wurde ersetzt.", "kr-haeuf-immer-e"],
  ["Die Häufigkeitsanalyse klappt bei 10 Buchstaben genauso gut wie bei 1000.", "Bei wenigen Buchstaben entscheidet der Zufall. Erst ein langer Text zeigt die typische Verteilung.", "kr-haeuf-kurz"],
  ["Bei einer Transposition verrät der häufigste Buchstabe den Schlüssel.", "Bei einer Transposition bleiben die Buchstaben dieselben. Der häufigste ist dann einfach das E, ein Schlüssel ist daraus nicht abzulesen.", "kr-haeuf-trans"],
  ["Man braucht den Schlüssel, um die Häufigkeiten auszuzählen.", "Gezählt wird im Geheimtext, ohne Schlüssel. Genau deshalb ist das Verfahren für Angreifer so nützlich.", "kr-haeuf-schluessel-noetig"],
  ["Q ist im Deutschen der zweithäufigste Buchstabe.", "Q ist einer der seltensten Buchstaben. Nach E folgen N und I.", "kr-haeuf-selten-q"],
];

/** S (mehrere richtig): Was gilt für die Häufigkeitsanalyse? */
export function krHaeufAussagen(seed: number): AufgabeS {
  const z = zufall(seed);
  const richtige = z.auswahl(HAEUF_RICHTIG, z.int(2, 3));
  const falsche = z.auswahl(HAEUF_FALSCH, z.int(2, 3));
  return {
    id: KR_HAEUF_AUSSAGEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_HAEUF),
    titel: "Was gilt für die Analyse?",
    auftrag: "Welche Aussagen zur Häufigkeitsanalyse stimmen? Wähle alle.",
    tipps: [
      "Die Analyse zählt Buchstaben im Geheimtext. Sie braucht dazu keinen Schlüssel.",
      "Überlege bei jeder Aussage, ob das Verfahren die Häufigkeiten verändert oder nur umbenennt.",
      "Je länger der Text, desto verlässlicher sind die Häufigkeiten.",
    ],
    erklaerung: `Richtig sind:\n${richtige.join("\n")}`,
    reiz: text("Aussagen über die Häufigkeitsanalyse"),
    ohneBuehne: true,
    ...waehlen(z, [...richtige.map(ok), ...falsche.map(([t, h, c]) => nein(t, h, c))]),
  };
}

// =====================================================================================================================
// 2.5 Verschlüsselte Texte systematisch analysieren

export const KR_ANALYSE_SCHRITTE_ID = "kr-analyse-schritte";
export const KR_ANALYSE_ART_ID = "kr-analyse-art";
export const KR_ANALYSE_PROTOKOLL_ID = "kr-analyse-protokoll";
export const KR_ANALYSE_PROBE_ID = "kr-analyse-probe";
export const KR_ANALYSE_FEHLER_ID = "kr-analyse-fehler";
export const KR_ANALYSE_FREI_ID = "kr-analyse-frei";

/** Erarbeitung, O: Die Schritte einer Analyse in die richtige Reihenfolge bringen */
export function krAnalyseSchritte(seed: number): AufgabeO {
  const z = zufall(seed);
  const schritte: readonly (readonly [string, string])[] = [
    ["Den Geheimtext genau ansehen: Wie lang ist er, welche Zeichen kommen vor?", "Den Geheimtext lesen und Auffälligkeiten notieren: Länge, Leerzeichen, Zeichen."],
    ["Die Buchstaben auszählen und die Häufigkeiten notieren.", "Eine Häufigkeitstabelle des Geheimtextes anlegen."],
    ["Die Häufigkeiten mit dem Deutschen vergleichen: Steht E vorn oder ein anderer Buchstabe?", "Prüfen, ob die Verteilung zu deutschem Text passt oder verschoben ist."],
    ["Das Verfahren vermuten: Transposition oder Substitution?", "Entscheiden, ob vertauscht oder ersetzt wurde."],
    ["Den häufigsten Buchstaben dem E zuordnen und daraus den Schlüssel berechnen.", "Annehmen, dass der häufigste Geheimbuchstabe für E steht, und den Schlüssel bestimmen."],
    ["Ein Stück des Textes mit dem Schlüssel entschlüsseln.", "Mit dem vermuteten Schlüssel den Anfang des Textes entschlüsseln."],
    ["Prüfen, ob ein sinnvoller deutscher Text entsteht. Wenn nicht, einen anderen Schlüssel probieren.", "Den entschlüsselten Anfang lesen: Ergibt er Sinn? Sonst die Annahme ändern."],
  ];
  const dabei = [0, 1, 2, 3, 4, 5, 6];
  const reihe = dabei.map((i) => ({ i, text: schritte[i][z.int(0, 1)] }));
  const gemischt = nichtSortiert(z, reihe);
  const karten = gemischt.map((s, i) => ({ id: `k${i}`, anzeige: text(s.text) }));
  const idVon = (i: number) => karten[gemischt.findIndex((s) => s.i === i)].id;
  return {
    id: KR_ANALYSE_SCHRITTE_ID,
    seed,
    format: "O",
    ...kopf(ORT_ANALYSE),
    titel: "Schritte der Analyse",
    auftrag: "Du hast einen unbekannten Geheimtext. In welcher Reihenfolge gehst du vor?",
    info: {
      titel: "Systematisch analysieren",
      absaetze: [
        "Einen Geheimtext ohne Schlüssel knackst du am besten in festen Schritten: ansehen, auszählen, mit dem Deutschen vergleichen, Verfahren vermuten, Schlüssel bestimmen, entschlüsseln und prüfen.",
        "Wenn die Prüfung scheitert, gehst du einen Schritt zurück und änderst deine Annahme.",
      ],
      anzeige: {
        art: "tabelle",
        kopf: ["Schritt", "Frage"],
        zeilen: [
          ["1 Ansehen", "Wie sieht der Text aus?"],
          ["2 Zählen", "Wie oft kommt jeder Buchstabe vor?"],
          ["3 Vergleichen", "Passt die Verteilung zum Deutschen?"],
          ["4 Verfahren vermuten", "Vertauscht oder ersetzt?"],
          ["5 Schlüssel bestimmen", "Welcher Buchstabe steht für E?"],
          ["6 Entschlüsseln", "Wie beginnt der Klartext?"],
          ["7 Prüfen", "Ergibt der Klartext Sinn?"],
        ],
      },
    },
    tipps: [
      "Zuerst brauchst du Informationen, danach kannst du Vermutungen anstellen.",
      "Gezählt wird, bevor du vergleichst. Verglichen wird, bevor du den Schlüssel bestimmst.",
      "Entschlüsselt wird erst, wenn der Schlüssel feststeht. Zum Schluss prüfst du das Ergebnis.",
    ],
    erklaerung: `Die Reihenfolge:\n${reihe.map((s, n) => `${n + 1}. ${s.text}`).join("\n")}`,
    karten,
    loesung: dabei.map(idVon),
    markeAnfang: "zuerst",
    markeEnde: "zuletzt",
    hinweis: "Welche Information brauchst du, bevor du diesen Schritt tun kannst?",
  };
}

/** S: Transposition oder Substitution? Aus der Häufigkeitstabelle des Geheimtextes entscheiden. */
export function krAnalyseArt(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const trans = z.next() < 0.5;
    const klar = langText(z, 100, 150);
    const geheim = trans ? (z.next() < 0.5 ? zaun(klar, 2).join("") : skytale(klar.slice(0, klar.length - (klar.length % 5)), 5)) : schiebe(klar, z.int(1, 25));
    const c = zaehle(geheim);
    const hoch = Math.max(...c);
    if (c.filter((x) => x === hoch).length !== 1) continue;
    const h = ABC[c.indexOf(hoch)];
    if (trans !== (h === "E")) continue;
    const liste: Opt[] = [
      trans
        ? ok("Transposition: Der häufigste Buchstabe ist E, die Verteilung passt zu deutschem Text.")
        : nein("Transposition: Der häufigste Buchstabe ist E, die Verteilung passt zu deutschem Text.", `Hier ist ${h} der häufigste Buchstabe, nicht E. Die Buchstaben wurden also ersetzt.`, "kr-trans-als-subst"),
      trans
        ? nein("Substitution: Der häufigste Buchstabe ist nicht E, die Verteilung ist verschoben.", "Hier ist E der häufigste Buchstabe. Die Buchstaben sind dieselben geblieben, es wurde nur vertauscht.", "kr-subst-als-trans")
        : ok("Substitution: Der häufigste Buchstabe ist nicht E, die Verteilung ist verschoben."),
      nein("Das lässt sich aus der Häufigkeitstabelle nicht entscheiden.", "Die Tabelle verrät es: Prüfe, ob der häufigste Buchstabe das E ist.", "kr-analyse-unentschieden"),
    ];
    return {
      id: KR_ANALYSE_ART_ID,
      seed,
      format: "S",
      ...kopf(ORT_ANALYSE),
      titel: "Welches Verfahren steckt dahinter?",
      auftrag: "Die Tabelle zeigt die Buchstaben eines langen Geheimtextes. Wurde der Text vertauscht oder ersetzt?",
      tipps: [
        "Suche in der Tabelle den Buchstaben mit der größten Zahl.",
        "Bei einer Transposition bleiben die Häufigkeiten wie im Deutschen: Das E steht vorn.",
        "Steht ein anderer Buchstabe vorn, wurden die Buchstaben ersetzt.",
      ],
      erklaerung: trans
        ? `${h} ist der häufigste Buchstabe, also bleibt E vorn. Das passt zu deutschem Text: Es wurde nur vertauscht (Transposition).`
        : `Der häufigste Buchstabe ist ${h}, nicht E. Die Verteilung ist verschoben, also wurden die Buchstaben ersetzt (Substitution).`,
      reiz: haeufigkeitsTabelle(c),
      ...waehlen(z, liste),
    };
  }
}

/** Geführt, K: Analyseprotokoll für einen Caesar-Text ausfüllen (mit Häufigkeitstabelle) */
export function krAnalyseProtokoll(seed: number): AufgabeK {
  const z = zufall(seed);
  const k = z.int(1, 25);
  const klar = langText(z, 100, 140);
  const geheim = schiebe(klar, k);
  const c = zaehle(geheim);
  const hoch = Math.max(...c);
  const h = ABC[c.indexOf(hoch)];
  return {
    id: KR_ANALYSE_PROTOKOLL_ID,
    seed,
    format: "K",
    ...kopf(ORT_ANALYSE),
    titel: "Analyseprotokoll",
    auftrag: "Fülle das Protokoll der Analyse aus. Die Häufigkeitstabelle des Geheimtextes ist gegeben.",
    tipps: [
      "Suche in der Tabelle die größte Zahl. Sie gehört zum häufigsten Buchstaben.",
      "Im Deutschen ist E der häufigste Buchstabe. Das ist deine Vermutung für den Klartext.",
      "Der Schlüssel ist der Abstand von E bis zum häufigsten Geheimbuchstaben im Alphabet.",
    ],
    erklaerung: `Am häufigsten kommt ${h} vor, ${hoch}-mal. Es steht vermutlich für E. Von E bis ${h} geht es ${plaetze(k)} vorwärts.\nDer Schlüssel ist ${k}.`,
    reiz: haeufigkeitsTabelle(c),
    kopf: ["Schritt", "Ergebnis"],
    zeilen: [
      ["Häufigster Buchstabe im Geheimtext", { erwartet: [h], platzhalter: "Buchstabe" }],
      ["Wie oft kommt er vor?", { erwartet: [String(hoch)], platzhalter: "Anzahl" }],
      ["Vermuteter Klartextbuchstabe", { erwartet: ["E"], platzhalter: "Buchstabe" }],
      ["Schlüssel (Verschiebung)", { erwartet: [String(k)], platzhalter: "Zahl" }],
    ],
    hinweis: "Die Tabelle nennt die Anzahlen. Der Schlüssel ist der Abstand von E zum häufigsten Buchstaben.",
  };
}

/** S: Welche Entschlüsselung ergibt einen sinnvollen Text? (Probe) */
export function krAnalyseProbe(seed: number): AufgabeS {
  const z = zufall(seed);
  const s = z.pick([...KURZ, ...SAETZE].filter((x) => x.rein.length >= 18 && x.rein.length <= 38));
  const k = z.int(1, 25);
  const geheim = schiebe(s.lesbar, k);
  const andere = z.auswahl(zahlen1bis25.filter((j) => j !== k), z.int(2, 3));
  const versuch = (j: number) => `Schlüssel ${j}: ${schiebe(geheim, -j)}`;
  const liste: Opt[] = [
    ok(versuch(k)),
    ...andere.map((j) => nein(versuch(j), "Dieser Text ergibt keinen deutschen Satz, die Wörter sind Buchstabenwirrwarr. Der Schlüssel passt nicht.", "kr-probe-sinnlos")),
  ];
  return {
    id: KR_ANALYSE_PROBE_ID,
    seed,
    format: "S",
    ...kopf(ORT_ANALYSE),
    titel: "Die Probe",
    auftrag: "Jemand hat mehrere Schlüssel ausprobiert. Welcher Versuch ergibt einen sinnvollen Text?",
    tipps: [
      "Lies jeden Versuch laut vor. Wie klingt ein deutscher Satz?",
      "Ein richtiger Schlüssel liefert Wörter, die du kennst, und einen Satz, der Sinn ergibt.",
      "Bei falschen Schlüsseln stehen seltsame Buchstabenfolgen ohne Vokale oder mit zu vielen davon.",
    ],
    erklaerung: `Nur mit dem Schlüssel ${k} entsteht ein sinnvoller deutscher Satz: ${s.lesbar}. Das ist die Probe: Wenn der Klartext Sinn ergibt, stimmt die Annahme über den Schlüssel.`,
    reiz: text(`Geheimtext: ${geheim}`),
    ...waehlen(z, liste),
  };
}

/** S: Welcher Fehler steckt in der Analyse eines Mitschülers? Aus Schlüssel und Klartext des Mitschülers berechnet. */
export function krAnalyseFehler(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const k = z.pick(zahlen1bis25.filter((i) => i !== 13));
    const klar = langText(z, 100, 140);
    const geheim = schiebe(klar, k);
    const c = zaehle(geheim);
    const sortC = [...c].sort((a, b) => b - a);
    if (sortC[0] === sortC[1] || sortC[1] === sortC[2]) continue;
    const x = ABC[c.indexOf(sortC[0])];
    const y = ABC[c.indexOf(sortC[1])];
    const abstand = (nr(y) - nr(x) + 26) % 26;
    if (abstand === 1 || abstand === 25) continue;
    const ursache = z.pick(["richtung", "zweiter", "verzaehlt"] as const);
    const kMS = ursache === "richtung" ? k : ursache === "zweiter" ? (nr(y) - nr("E") + 26) % 26 : k < 25 ? k + 1 : k - 1;
    if (kMS === 0) continue;
    const anfang = geheim.slice(0, 10);
    const antwortMS = ursache === "richtung" ? schiebe(anfang, k) : schiebe(anfang, -kMS);
    if (antwortMS === klar.slice(0, 10)) continue;
    const texte = {
      richtung: "Er hat zwar den richtigen Schlüssel, aber in die falsche Richtung geschoben.",
      zweiter: "Er hat den zweithäufigsten statt den häufigsten Buchstaben dem E zugeordnet.",
      verzaehlt: "Er hat sich beim Zählen der Plätze zwischen E und dem häufigsten Buchstaben um eins verzählt.",
      verfahren: "Der Text ist gar nicht mit Caesar verschlüsselt.",
    } as const;
    const hinweise = {
      richtung: "Prüfe den Schlüssel: Er stimmt hier mit dem Abstand zwischen E und dem häufigsten Buchstaben nicht überein.",
      zweiter: "Der Schlüssel passt nicht zum häufigsten Buchstaben der Tabelle. Zu welchem Buchstaben passt er?",
      verzaehlt: "Der Schlüssel liegt nicht nur einen Platz daneben. Rechne den Abstand von E zum häufigsten Buchstaben selbst aus.",
      verfahren: "Der häufigste Buchstabe verrät einen Schlüssel. Mit dem richtigen Schlüssel entsteht Klartext, also ist es Caesar.",
    } as const;
    const liste: Opt[] = (["richtung", "zweiter", "verzaehlt", "verfahren"] as const).map((a) => (a === ursache ? ok(texte[a]) : nein(texte[a], hinweise[a], "kr-fehlerursache-falsch")));
    return {
      id: KR_ANALYSE_FEHLER_ID,
      seed,
      format: "S",
      ...kopf(ORT_ANALYSE),
      titel: "Wo steckt der Fehler?",
      auftrag: "Ein Mitschüler hat einen Caesar-Text analysiert, aber sein Klartext ergibt keinen Sinn. Was ist schiefgelaufen?",
      tipps: [
        "Bestimme selbst den richtigen Schlüssel: Der häufigste Buchstabe steht für E.",
        "Vergleiche deinen Schlüssel mit dem Schlüssel in der Tabelle. Ist er gleich, liegt der Fehler später.",
        "Ist der Schlüssel gleich, prüfe die Richtung: Beim Entschlüsseln schiebst du zurück.",
      ],
      erklaerung:
        ursache === "richtung"
          ? `Der richtige Schlüssel ist ${k}. Der Mitschüler hat ihn richtig gefunden, aber beim Entschlüsseln vorwärts statt zurück geschoben.`
          : ursache === "zweiter"
            ? `Der häufigste Buchstabe ist ${x}. Der Mitschüler hat aber ${y} dem E zugeordnet und kam so auf den Schlüssel ${kMS}. Richtig ist ${k}.`
            : `Der richtige Schlüssel ist ${k}. Der Mitschüler hat ${kMS} berechnet und sich beim Zählen um einen Platz vertan.`,
      reiz: {
        art: "tabelle",
        zeilen: [
          ["Geheimtext, Anfang", gruppen(anfang)],
          ["Häufigster Buchstabe", x],
          ["Zweithäufigster Buchstabe", y],
          ["Schlüssel des Mitschülers", String(kMS)],
          ["Klartext des Mitschülers", gruppen(antwortMS)],
        ],
        hervor: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]],
      },
      ...waehlen(z, liste),
    };
  }
}

/** Frei, T: Einen Caesar-Text ohne Hilfen komplett analysieren und den Anfang des Klartextes tippen */
export function krAnalyseFrei(seed: number): AufgabeT {
  const z = zufall(seed);
  const k = z.int(1, 25);
  const klar = langText(z, 85, 115, 2);
  const geheim = schiebe(klar, k);
  return {
    id: KR_ANALYSE_FREI_ID,
    seed,
    format: "T",
    ...kopf(ORT_ANALYSE),
    titel: "Den Text knacken",
    auftrag: "Dieser Text wurde mit Caesar verschlüsselt, den Schlüssel kennst du nicht. Knacke ihn und tippe die ersten zwölf Buchstaben des Klartextes.",
    tipps: [
      "Zähle die Buchstaben und finde den häufigsten. Er steht vermutlich für E.",
      "Bestimme den Abstand von E zu diesem Buchstaben. Das ist dein Schlüssel.",
      "Schiebe die ersten zwölf Buchstaben um den Schlüssel zurück. Ergibt das deutsche Wörter, stimmt es.",
    ],
    erklaerung: `Der Schlüssel ist ${k}. Die ersten zwölf Buchstaben des Klartextes:\n${klar.slice(0, 12)}`,
    reiz: [text(`Geheimtext: ${gruppen(geheim)}`)],
    eingabe: textEingabe("Klartext"),
    erwartet: [klar.slice(0, 12)],
    hinweis: "Prüfe zuerst den häufigsten Buchstaben und den Schlüssel, dann das Zurückschieben.",
  };
}

// =====================================================================================================================
// 2.6 Vigenère

export const KR_VIG_INFO_ID = "kr-vig-schluesselbuchstabe";
export const KR_VIG_VER_ID = "kr-vig-verschluesseln";
export const KR_VIG_ENT_ID = "kr-vig-tabelle";
export const KR_VIG_FREI_ID = "kr-vig-entschluesseln";
export const KR_VIG_WARUM_ID = "kr-vig-warum";
export const KR_VIG_SCHLUESSEL_ID = "kr-vig-schluessel";
export const KR_VIG_HAEUF_ID = "kr-vig-haeufigkeit";

/** Erarbeitung, T (ein Buchstabe): Ein Klartextbuchstabe mit einem Schlüsselbuchstaben verschlüsseln */
export function krVigInfo(seed: number): AufgabeT {
  const z = zufall(seed);
  const p = z.pick([...ABC]);
  const s = z.pick([...ABC].filter((c) => c !== "A"));
  const g = bst(nr(p) + nr(s));
  const beispiel = "TREFF";
  const schl = "BAD";
  const bsp = vigenere(beispiel, schl);
  return {
    id: KR_VIG_INFO_ID,
    seed,
    format: "T",
    ...kopf(ORT_VIG),
    titel: "Ein Buchstabe mit Vigenère",
    auftrag: "Verschlüssele den Klartextbuchstaben mit dem Schlüsselbuchstaben. Welcher Geheimbuchstabe entsteht?",
    info: {
      titel: "Vigenère: ein Schlüsselwort",
      absaetze: [
        "Beim Vigenère-Verfahren gibt es kein einzelnes k, sondern ein Schlüsselwort. Jeder Schlüsselbuchstabe steht für eine Verschiebung: A bedeutet 0 Plätze, B bedeutet 1 Platz, C bedeutet 2 Plätze, und so weiter.",
        "Das Schlüsselwort wird unter den Klartext geschrieben und so oft wiederholt, bis es reicht. Jeder Klartextbuchstabe wird um die Verschiebung des Buchstabens darunter nach vorn geschoben.",
      ],
      anzeige: {
        art: "tabelle",
        zeilen: [["Klartext", ...beispiel], ["Schlüssel", ...[...beispiel].map((_, i) => schl[i % schl.length])], ["Geheimtext", ...bsp]],
        hervor: [[0, 0], [1, 0], [2, 0]],
        unterschrift: "Beispiel mit dem Schlüsselwort BAD",
      },
    },
    tipps: [
      "Der Schlüsselbuchstabe nennt die Verschiebung: A ist 0, B ist 1, C ist 2. Die Tabelle zeigt alle Zahlen.",
      "Gehe vom Klartextbuchstaben im Alphabet so viele Plätze vorwärts.",
      "Geht es über Z hinaus, beginnst du wieder bei A.",
    ],
    erklaerung: `Der Schlüsselbuchstabe ${s} bedeutet ${plaetze(nr(s))}. ${p} wird um ${plaetze(nr(s))} nach vorn geschoben und ergibt ${g}.`,
    reiz: [wertTabelle(), { art: "tabelle", kopf: ["Klartextbuchstabe", "Schlüsselbuchstabe"], zeilen: [[p, s]] }],
    eingabe: { label: "Geheimbuchstabe", platzhalter: "Buchstabe", art: "text" },
    erwartet: [g],
    hinweis: "Schiebe den Klartextbuchstaben um die Zahl des Schlüsselbuchstabens nach vorn.",
  };
}

/** Geführt, T: Ein Wort mit einem Schlüsselwort verschlüsseln, die Tabelle gibt die Schlüsselbuchstaben und Verschiebungen */
export function krVigVerschluesseln(seed: number): AufgabeT {
  const z = zufall(seed);
  const w = wort(z, 5, 8);
  const schl = z.pick(SCHLUESSEL3);
  const geheim = vigenere(w, schl);
  return {
    id: KR_VIG_VER_ID,
    seed,
    format: "T",
    ...kopf(ORT_VIG),
    titel: "Vigenère verschlüsseln",
    auftrag: "Verschlüssele das Wort mit dem Schlüsselwort. Die Tabelle zeigt, welcher Schlüsselbuchstabe zu welchem Buchstaben gehört.",
    tipps: [
      "Verschlüssele jeden Buchstaben einzeln. Der Schlüsselbuchstabe nennt die Verschiebung, die Zahlentabelle zeigt sie dir.",
      "Gehe vom Klartextbuchstaben so viele Plätze im Alphabet vorwärts. Hinter Z geht es bei A weiter.",
      "Der Schlüssel wechselt von Buchstabe zu Buchstabe. Schreibe die Geheimbuchstaben der Reihe nach auf.",
    ],
    erklaerung: `Das Schlüsselwort ${schl} wird wiederholt. Jeder Buchstabe wird um die Verschiebung seines Schlüsselbuchstabens geschoben.\n${w} wird zu ${geheim}.`,
    reiz: [
      wertTabelle(),
      {
        art: "tabelle",
        zeilen: [["Klartext", ...w], ["Schlüssel", ...[...w].map((_, i) => schl[i % schl.length])]],
        hervor: [[0, 0], [1, 0]],
      },
    ],
    eingabe: textEingabe("Geheimtext"),
    erwartet: [geheim],
    hinweis: "Jeder Buchstabe hat seine eigene Verschiebung.",
  };
}

/** Geführt, K: Ein Vigenère-Geheimtext Buchstabe für Buchstabe entschlüsseln */
export function krVigTabelle(seed: number): AufgabeK {
  const z = zufall(seed);
  const w = wort(z, 5, 7);
  const schl = z.pick(SCHLUESSEL3);
  const geheim = vigenere(w, schl);
  return {
    id: KR_VIG_ENT_ID,
    seed,
    format: "K",
    ...kopf(ORT_VIG),
    titel: "Vigenère Buchstabe für Buchstabe",
    auftrag: "Entschlüssele den Geheimtext. Trage in jede Zeile den Klartextbuchstaben ein.",
    tipps: [
      "Schiebe jeden Geheimbuchstaben um die Verschiebung seines Schlüsselbuchstabens zurück.",
      "Die Zahlen zu den Schlüsselbuchstaben stehen in der Tabelle: A ist 0, B ist 1, und so weiter.",
      "Vor A geht es bei Z weiter, wenn du über den Anfang des Alphabets hinaus schiebst.",
    ],
    erklaerung: `Beim Entschlüsseln schiebst du zurück statt vor. Mit dem Schlüsselwort ${schl} ergibt sich das Wort ${w}.`,
    reiz: wertTabelle(),
    kopf: ["Geheimbuchstabe", "Schlüsselbuchstabe", "Klartextbuchstabe"],
    zeilen: [...geheim].map((g, i): KZelle[] => [g, schl[i % schl.length], { erwartet: [w[i]], platzhalter: "?" }]),
    hinweis: "Zurückschieben: Geheimbuchstabe minus Verschiebung des Schlüsselbuchstabens.",
  };
}

/** Frei, T: Vigenère entschlüsseln, nur mit dem Schlüsselwort */
export function krVigEntschluesseln(seed: number): AufgabeT {
  const z = zufall(seed);
  const w = wort(z, 7, 10);
  const schl = z.pick([...SCHLUESSEL3, ...SCHLUESSEL4]);
  const geheim = vigenere(w, schl);
  return {
    id: KR_VIG_FREI_ID,
    seed,
    format: "T",
    ...kopf(ORT_VIG),
    titel: "Vigenère entschlüsseln",
    auftrag: `Entschlüssele den Geheimtext. Das Schlüsselwort lautet ${schl}.`,
    tipps: [
      "Schreibe das Schlüsselwort unter den Geheimtext und wiederhole es, bis es reicht.",
      "A bedeutet 0 Plätze, B bedeutet 1 Platz, und so weiter. Schiebe jeden Geheimbuchstaben um diese Zahl zurück.",
      "Wenn du über A hinaus zurückschiebst, geht es bei Z weiter.",
    ],
    erklaerung: `Das Schlüsselwort ${schl} wird wiederholt unter den Geheimtext geschrieben. Jeder Buchstabe wird um die Verschiebung seines Schlüsselbuchstabens zurückgeschoben.\nKlartext: ${w}`,
    reiz: [text(`Geheimtext: ${geheim}`), text(`Schlüsselwort: ${schl}`)],
    eingabe: textEingabe("Klartext"),
    erwartet: [w],
    hinweis: "Beim Entschlüsseln schiebst du zurück.",
  };
}

/** S: Warum steht für dasselbe E zweimal ein anderer Geheimbuchstabe? */
export function krVigWarum(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const w = wort(z, 6, 9);
    const schl = z.pick([...SCHLUESSEL3, ...SCHLUESSEL4]);
    const geheim = vigenere(w, schl);
    // ein Buchstabe, der zweimal vorkommt und zweimal verschieden verschlüsselt wird
    const paar = [...w].flatMap((c, i) => [...w].map((d, j) => [i, j, c, d] as const)).find(([i, j, c, d]) => i < j && c === d && geheim[i] !== geheim[j]);
    if (!paar) continue;
    const [i, j, c] = paar;
    const liste: Opt[] = [
      ok("Die beiden Buchstaben stehen an Stellen, an denen verschiedene Schlüsselbuchstaben gelten."),
      nein("Beim Verschlüsseln ist ein Fehler passiert.", "Es ist kein Fehler: Verschiedene Schlüsselbuchstaben verschieben verschieden weit.", "kr-vig-fehler-vermutet"),
      nein("Das Verfahren ist monoalphabetisch.", "Bei einem monoalphabetischen Verfahren hätte derselbe Buchstabe immer denselben Geheimbuchstaben.", "kr-vig-monoalph"),
      nein("Mitten im Text wurde der Schlüssel gegen einen anderen ausgetauscht.", "Der Schlüssel wird nicht ausgetauscht, sondern Buchstabe für Buchstabe wiederholt. Die Schlüsselbuchstaben wechseln aber.", "kr-vig-schluesselwechsel"),
    ];
    return {
      id: KR_VIG_WARUM_ID,
      seed,
      format: "S",
      ...kopf(ORT_VIG),
      titel: "Derselbe Buchstabe, zwei Geheimbuchstaben",
      auftrag: `Der Klartextbuchstabe ${c} kommt zweimal vor, der Geheimtext zeigt aber zwei verschiedene Buchstaben. Warum?`,
      tipps: [
        "Sieh dir in der Tabelle an, welcher Schlüsselbuchstabe unter jedem der beiden Buchstaben steht.",
        "Jeder Schlüsselbuchstabe verschiebt verschieden weit.",
        "Derselbe Klartextbuchstabe mit verschiedenen Verschiebungen ergibt verschiedene Geheimbuchstaben.",
      ],
      erklaerung: `Unter dem ${i + 1}. Buchstaben steht ${schl[i % schl.length]}, unter dem ${j + 1}. steht ${schl[j % schl.length]}. Die Verschiebungen sind verschieden, deshalb wird aus ${c} einmal ${geheim[i]} und einmal ${geheim[j]}.\nDarum ist Vigenère schwerer zu knacken als Caesar: Dieselbe Buchstabenzählung funktioniert nicht mehr einfach.`,
      reiz: {
        art: "tabelle",
        zeilen: [["Klartext", ...w], ["Schlüssel", ...[...w].map((_, n) => schl[n % schl.length])], ["Geheimtext", ...geheim]],
        hervor: [[0, i + 1], [0, j + 1], [2, i + 1], [2, j + 1]],
      },
      ...waehlen(z, liste),
    };
  }
}

/** T: Das Schlüsselwort aus einem Klartext-Geheimtext-Paar bestimmen */
export function krVigSchluessel(seed: number): AufgabeT {
  const z = zufall(seed);
  const w = wort(z, 6, 9);
  const schl = z.pick([...SCHLUESSEL3, ...SCHLUESSEL4]);
  const geheim = vigenere(w, schl);
  return {
    id: KR_VIG_SCHLUESSEL_ID,
    seed,
    format: "T",
    ...kopf(ORT_VIG),
    titel: "Das Schlüsselwort finden",
    auftrag: `Du kennst Klartext und Geheimtext. Der Text wurde mit Vigenère verschlüsselt, das Schlüsselwort hat ${schl.length} Buchstaben. Wie lautet es?`,
    tipps: [
      "Vergleiche den ersten Klartextbuchstaben mit dem ersten Geheimbuchstaben: Wie viele Plätze liegen dazwischen?",
      "Diese Zahl nennt den ersten Schlüsselbuchstaben: 0 ist A, 1 ist B, und so weiter.",
      "Mache dasselbe mit den nächsten Buchstaben, so viele wie das Schlüsselwort lang ist. Danach wiederholt sich das Wort.",
    ],
    erklaerung: `Für jede Stelle gilt: Verschiebung = Geheimbuchstabe minus Klartextbuchstabe. Die ersten ${schl.length} Verschiebungen ergeben das Schlüsselwort ${schl}.`,
    reiz: [{ art: "tabelle", zeilen: [["Klartext", ...w], ["Geheimtext", ...geheim]], hervor: [[0, 0], [1, 0]] }],
    eingabe: textEingabe("Schlüsselwort"),
    erwartet: [schl],
    hinweis: "Zähle bei jedem Buchstaben, um wie viele Plätze er verschoben wurde.",
  };
}

/** S: Welcher Text ist mit Vigenère verschlüsselt? Die Häufigkeiten der drei Texte werden berechnet. */
export function krVigHaeufigkeit(seed: number): AufgabeS {
  const z = zufall(seed);
  for (;;) {
    const klar = langText(z, 120, 160, 2);
    const caesar = schiebe(klar, z.int(1, 25));
    const trans = zaun(klar, 2).join("");
    const vig = vigenere(klar, z.pick(SCHLUESSEL4));
    const kenn = (t: string) => {
      const c = zaehle(t);
      const m = Math.max(...c);
      return { h: ABC[c.indexOf(m)], anteil: Math.round((100 * m) / t.length), eindeutig: c.filter((x) => x === m).length === 1 };
    };
    const texte = { caesar, trans, vig };
    const werte = { caesar: kenn(caesar), trans: kenn(trans), vig: kenn(vig) };
    if (!werte.caesar.eindeutig || !werte.trans.eindeutig || !werte.vig.eindeutig) continue;
    if (werte.vig.anteil > Math.min(werte.caesar.anteil, werte.trans.anteil) - 4) continue;
    const arten = ["caesar", "trans", "vig"] as const;
    const reihe = z.mischen(arten);
    const name = (a: (typeof arten)[number]) => `Text ${"ABC"[reihe.indexOf(a)]}`;
    const liste: Opt[] = arten.map((a) =>
      a === "vig"
        ? ok(name(a))
        : a === "caesar"
          ? nein(name(a), "Hier sticht ein Buchstabe deutlich heraus. So sieht ein Caesar-Text aus, denn jeder Buchstabe wird immer gleich ersetzt.", "kr-vig-haeuf-caesar")
          : nein(name(a), "Hier sticht das E deutlich heraus. So sieht ein vertauschter Text aus, denn die Buchstaben bleiben dieselben.", "kr-vig-haeuf-trans"),
    );
    return {
      id: KR_VIG_HAEUF_ID,
      seed,
      format: "S",
      ...kopf(ORT_VIG),
      titel: "Vigenère glättet die Häufigkeiten",
      auftrag: "Drei lange Geheimtexte: einer mit Caesar, einer durch Vertauschen, einer mit Vigenère. Welcher ist mit Vigenère verschlüsselt?",
      tipps: [
        "Vergleiche den Anteil des häufigsten Buchstabens in jeder Zeile.",
        "Bei Caesar und bei einer Transposition ändert sich die Verteilung nicht, sie bleibt wie im Deutschen: Ein Buchstabe sticht heraus.",
        "Vigenère verschlüsselt denselben Klartextbuchstaben mal so, mal so. Die Häufigkeiten gleichen sich aus.",
      ],
      erklaerung: `Beim Vigenère-Text macht der häufigste Buchstabe nur ${werte.vig.anteil} Prozent aus. Bei den anderen sind es ${werte.caesar.anteil} Prozent. Weil der Schlüssel wechselt, verteilt sich ein häufiger Klartextbuchstabe auf mehrere Geheimbuchstaben. Das erschwert die Häufigkeitsanalyse.`,
      reiz: {
        art: "tabelle",
        kopf: ["Text", "Länge", "Häufigster Buchstabe", "Anteil in Prozent"],
        zeilen: reihe.map((a) => [name(a), String(texte[a].length), werte[a].h, String(werte[a].anteil)]),
      },
      ...waehlen(z, liste),
    };
  }
}

// =====================================================================================================================
// Katalog

export const CODIER_2_EINTRAEGE: readonly Katalogeintrag[] = [
  eintrag(ORT_TRANS, { id: KR_TRANS_ERKENNEN_ID, format: "S", titel: "Vertauscht oder ersetzt?", generator: krTransErkennen }),
  eintrag(ORT_TRANS, { id: KR_TRANS_SKYTALE_VER_ID, format: "T", titel: "Skytale verschlüsseln", generator: krTransSkytaleVer }),
  eintrag(ORT_TRANS, { id: KR_TRANS_SKYTALE_ENT_ID, format: "K", titel: "Skytale entschlüsseln", generator: krTransSkytaleEnt }),
  eintrag(ORT_TRANS, { id: KR_TRANS_ZAUN_VER_ID, format: "T", titel: "Gartenzaun verschlüsseln", generator: krTransZaunVer }),
  eintrag(ORT_TRANS, { id: KR_TRANS_REIHENFOLGE_ID, format: "O", titel: "So arbeitet die Skytale", generator: krTransReihenfolge }),
  eintrag(ORT_TRANS, { id: KR_TRANS_ZAUN_ENT_ID, format: "T", titel: "Gartenzaun entschlüsseln", generator: krTransZaunEnt }),
  eintrag(ORT_TRANS, { id: KR_TRANS_VERTAUSCHT_ID, format: "S", titel: "Nur vertauscht", generator: krTransVertauscht }),

  eintrag(ORT_SUBST, { id: KR_SUBST_ALPHABET_ID, format: "S", titel: "Mit dem Geheimalphabet", generator: krSubstAlphabet }),
  eintrag(ORT_SUBST, { id: KR_SUBST_CAESAR_ID, format: "T", titel: "Caesar mit Schlüssel", generator: krSubstCaesar }),
  eintrag(ORT_SUBST, { id: KR_SUBST_SCHLUESSEL_ID, format: "T", titel: "Den Schlüssel finden", generator: krSubstSchluessel }),
  eintrag(ORT_SUBST, { id: KR_SUBST_GEHEIMALPHABET_ID, format: "K", titel: "Geheimalphabet aus einem Schlüsselwort", generator: krSubstGeheimalphabet }),
  eintrag(ORT_SUBST, { id: KR_SUBST_MONO_ID, format: "T", titel: "Monoalphabetisch ver- und entschlüsseln", generator: krSubstMonoalphabetisch }),
  eintrag(ORT_SUBST, { id: KR_SUBST_FREIMAURER_ID, format: "T", titel: "Freimaurer-Zeichen", generator: krSubstFreimaurer }),
  eintrag(ORT_SUBST, { id: KR_SUBST_CAESAR_ERKENNEN_ID, format: "S", titel: "Welcher Text ist Caesar?", generator: krSubstCaesarErkennen }),

  eintrag(ORT_RAUM, { id: KR_RAUM_CAESAR_ID, format: "S", titel: "Wie viele Caesar-Schlüssel?", generator: krRaumCaesar }),
  eintrag(ORT_RAUM, { id: KR_RAUM_BRUTE_ID, format: "K", titel: "Alle Schlüssel durchprobieren", generator: krRaumBruteForce }),
  eintrag(ORT_RAUM, { id: KR_RAUM_ZUORDNUNG_ID, format: "T", titel: "Zuordnungen zählen", generator: krRaumZuordnung }),
  eintrag(ORT_RAUM, { id: KR_RAUM_VERGLEICH_ID, format: "S", titel: "Der größte Schlüsselraum", generator: krRaumVergleich }),
  eintrag(ORT_RAUM, { id: KR_RAUM_ZEIT_ID, format: "T", titel: "Wie lange dauert Brute Force?", generator: krRaumZeit }),
  eintrag(ORT_RAUM, { id: KR_RAUM_SICHER_ID, format: "S", titel: "Wie sicher ist das Verfahren?", generator: krRaumSicher }),

  eintrag(ORT_HAEUF, { id: KR_HAEUF_E_ID, format: "S", titel: "Wer steckt dahinter?", generator: krHaeufErstesE }),
  eintrag(ORT_HAEUF, { id: KR_HAEUF_ZAEHLEN_ID, format: "K", titel: "Buchstaben auszählen", generator: krHaeufZaehlen }),
  eintrag(ORT_HAEUF, { id: KR_HAEUF_SORTIEREN_ID, format: "O", titel: "Nach Häufigkeit ordnen", generator: krHaeufSortieren }),
  eintrag(ORT_HAEUF, { id: KR_HAEUF_SCHLUESSEL_ID, format: "T", titel: "Schlüssel aus der Häufigkeit", generator: krHaeufSchluessel }),
  eintrag(ORT_HAEUF, { id: KR_HAEUF_ENTSCHLUESSELN_ID, format: "T", titel: "Den Anfang entschlüsseln", generator: krHaeufEntschluesseln }),
  eintrag(ORT_HAEUF, { id: KR_HAEUF_FREI_ID, format: "T", titel: "Selbst auszählen", generator: krHaeufFrei }),
  eintrag(ORT_HAEUF, { id: KR_HAEUF_AUSSAGEN_ID, format: "S", titel: "Was gilt für die Analyse?", generator: krHaeufAussagen }),

  eintrag(ORT_ANALYSE, { id: KR_ANALYSE_SCHRITTE_ID, format: "O", titel: "Schritte der Analyse", generator: krAnalyseSchritte }),
  eintrag(ORT_ANALYSE, { id: KR_ANALYSE_ART_ID, format: "S", titel: "Welches Verfahren steckt dahinter?", generator: krAnalyseArt }),
  eintrag(ORT_ANALYSE, { id: KR_ANALYSE_PROTOKOLL_ID, format: "K", titel: "Analyseprotokoll", generator: krAnalyseProtokoll }),
  eintrag(ORT_ANALYSE, { id: KR_ANALYSE_PROBE_ID, format: "S", titel: "Die Probe", generator: krAnalyseProbe }),
  eintrag(ORT_ANALYSE, { id: KR_ANALYSE_FEHLER_ID, format: "S", titel: "Wo steckt der Fehler?", generator: krAnalyseFehler }),
  eintrag(ORT_ANALYSE, { id: KR_ANALYSE_FREI_ID, format: "T", titel: "Den Text knacken", generator: krAnalyseFrei }),

  eintrag(ORT_VIG, { id: KR_VIG_INFO_ID, format: "T", titel: "Ein Buchstabe mit Vigenère", generator: krVigInfo }),
  eintrag(ORT_VIG, { id: KR_VIG_VER_ID, format: "T", titel: "Vigenère verschlüsseln", generator: krVigVerschluesseln }),
  eintrag(ORT_VIG, { id: KR_VIG_ENT_ID, format: "K", titel: "Vigenère Buchstabe für Buchstabe", generator: krVigTabelle }),
  eintrag(ORT_VIG, { id: KR_VIG_FREI_ID, format: "T", titel: "Vigenère entschlüsseln", generator: krVigEntschluesseln }),
  eintrag(ORT_VIG, { id: KR_VIG_WARUM_ID, format: "S", titel: "Derselbe Buchstabe, zwei Geheimbuchstaben", generator: krVigWarum }),
  eintrag(ORT_VIG, { id: KR_VIG_SCHLUESSEL_ID, format: "T", titel: "Das Schlüsselwort finden", generator: krVigSchluessel }),
  eintrag(ORT_VIG, { id: KR_VIG_HAEUF_ID, format: "S", titel: "Vigenère glättet die Häufigkeiten", generator: krVigHaeufigkeit }),
];
