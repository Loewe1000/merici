// Kurs-Schnittstelle (Plan Teil A): Ein Level ist ein JSON-Dokument. Dieser Teil ist nur das Datenformat und die Prüffunktion,
// noch ohne Oberfläche (die steht in src/sim/kursui). Zieltypen: „zustand“ (Bedingungen auf den Zustand der Simulation), „ergebnis“ (eingegebene Zahl,
// z. B. eine Naturkonstante, mit Toleranz), „messreihe“ (mindestens n verschiedene Messwerte in einem Bereich), „vorhersage“ (vor dem Versuch wählen,
// danach begründen), „kontrollreihe“ (Messreihe, bei der bestimmte Größen konstant bleiben müssen) und „fehlersuche“ (Aufbau ist falsch eingestellt, Fehler beheben und benennen).
// Ein Kurs ist eine Folge von Kapiteln mit Leveln (KursDef, wie die Kapitel bei Merici Informatik); jedes Level hat Lernziel, drei Tipps und eine Verständnisfrage.
// Jedes Level hat eine Musterlösung; freigegeben werden darf es nur, wenn die Musterlösung das Ziel erreicht (pruefeMusterloesung).
import { zeileGueltig } from "./messtabelle";
import { auswerten } from "./messtabelle";
import type { AuswertungDef, Messtabelle, SimDef, SimZustand } from "./typen";

/** Bedingung auf eine Kennzahl der Simulation: Zahl mit Toleranz oder genauer Wert (Text, Schalter) */
export type Bedingung = BedingungTexte & (
  | { groesse: string; wert: number; tol: number; beschreibung: string }
  | { groesse: string; ist: string | boolean; beschreibung: string }
  /** Zahl mindestens so groß (z. B. Treffer ≥ 1000) */
  | { groesse: string; mindest: number; beschreibung: string });

/** Eigene Sätze für die Meldung, wenn die Bedingung nicht erfüllt ist (statt „Noch offen: <beschreibung>.“) */
export interface BedingungTexte {
  /** allgemein: was noch fehlt */
  offen?: string;
  /** nur bei Zahlen mit `wert` und `tol`: Zustand liegt darüber */
  zuViel?: string;
  /** bei `wert` und `tol` darunter, bei `mindest` nicht erreicht */
  zuWenig?: string;
}

/** Bedingung auf die Messtabelle (nur `vorhersage.versuch`): mindestens `n` verschiedene Werte der Spalte `spalte`, bei denen die genannten Größen gleich bleiben
 *  (wie beim Ziel „kontrollreihe“). `spanne`: größter und kleinster dieser Werte liegen mindestens so weit auseinander (SI) */
export interface MessBedingung {
  messung: { spalte: string; n: number; von?: number; bis?: number; spanne?: number; konstant?: string[]; konstantEinstellung?: string[]; gueltigBei?: Record<string, number>; tol?: number };
  beschreibung: string;
  offen?: string;
}

/** Frage mit Antworten zur Auswahl (Vorhersage, Begründung, Ursache, Verständnisfrage) */
export interface Auswahl {
  frage: string;
  optionen: string[];
  /** Index der richtigen Antwort */
  richtig: number;
  /** Erklärung, die nach dem Beantworten erscheint */
  erklaerung?: string;
  /** Vorhersage-Level: je Begründung ein kurzer Satz, warum sie nicht passt (null bei der richtigen) */
  rueckmeldungen?: (string | null)[];
}

/** Typischer falscher Wert eines Ergebnis-Ziels (Hebel vergessen, Faktor 2, Durchmesser statt Radius): entweder `wert` (SI, wie das Ziel) oder `faktor` (falscher Wert = richtiger × faktor).
 *  `relTol` wie beim Ziel (Standard: dessen Toleranz). Die Meldung sagt, was schiefging, und nennt nie die richtige Zahl */
export type Fehlwert = ({ wert: number; faktor?: never } | { faktor: number; wert?: never }) & { meldung: string; relTol?: number };

export type Ziel =
  | { typ: "zustand"; bedingungen: Bedingung[] }
  | { typ: "ergebnis"; groesse: string; wert: number; relTol: number; einheit: string; /** Eingabe in anderer Einheit als SI (λ in nm statt m): Anzeigeeinheit und Faktor (Anzeige = SI × faktor) */ anzeige?: { einheit: string; faktor: number }; /** Auswertung (id aus SimDef.auswertungen), aus der die Musterlösung rechnet */ auswertung: string; /** Mindestzahl der Messwerte, die die Aufgabe verlangt (Hinweis und Auswertung in der Tabelle) */ mindest?: number; /** typische falsche Zahlen mit eigener Rückmeldung */ fehlwerte?: Fehlwert[] }
  /** mindestens n verschiedene Messwerte der Spalte `spalte` (Wert in SI) zwischen von und bis in der Messtabelle */
  | { typ: "messreihe"; spalte: string; von: number; bis: number; n: number; beschreibung: string }
  /** wie „messreihe“ (Spalte `spalte` variiert, n verschiedene Werte zwischen von und bis), aber die Größen in `konstant` (Spalten-ids) und `konstantEinstellung` (Regler-ids, aus Zeile.einstellung)
   *  müssen in den gezählten Zeilen gleich bleiben (Toleranz `tol`, relativ, Standard 0,5 %). `gueltigBei`: Regler-id → Sollwert, den die Einstellung der Zeile haben muss (z. B. Widerstand 0). Gezählt wird die größte Gruppe gleicher Zeilen */
  | { typ: "kontrollreihe"; spalte: string; von: number; bis: number; n: number; beschreibung: string; konstant: string[]; konstantEinstellung?: string[]; gueltigBei?: Record<string, number>; tol?: number }
  /** Erst wählen (vorhersage), dann ausprobieren (optional `versuch` muss erreicht sein), dann begründen. Gewertet wird die Begründung; eine falsche Vorhersage ist erlaubt */
  | { typ: "vorhersage"; vorhersage: Auswahl; begruendung: Auswahl; versuch?: (Bedingung | MessBedingung)[] }
  /** Der Aufbau (setup.start) ist falsch eingestellt: Zustand muss die Bedingungen erfüllen und die Ursache richtig benannt sein */
  | { typ: "fehlersuche"; bedingungen: Bedingung[]; ursache: Auswahl };

export interface LevelSetup {
  /** Startzustand (nur die genannten Größen, der Rest kommt aus dem Standard der Simulation) */
  start?: Partial<SimZustand>;
  /** Regler, die das Kind nicht ändern kann */
  gesperrt?: string[];
  /** Schema (Feldlinien, Pfeile) beim Start an */
  schema?: boolean;
  /** sichtbare Messgeräte und Werkzeuge ("tabelle", "spulendaten") */
  werkzeuge?: string[];
  /** Auswertungen (Ids aus SimDef.auswertungen), die das Level anbietet; ohne Angabe alle */
  auswertungen?: string[];
  /** Die Auswertung zeigt nur Steigung (und Achsenabschnitt), nicht das fertige Ergebnis: Das Kind rechnet selbst weiter */
  ergebnisVerbergen?: boolean;
  /** Auswertung ohne Steigungszeile: für Level, in denen die Steigung selbst das gesuchte Ergebnis ist */
  steigungVerbergen?: boolean;
  /** Den Infokasten des Versuchs (SimDef.erklaerung) in diesem Level nicht zeigen, z. B. weil er ein Ergebnis vorwegnähme */
  ohneErklaerung?: boolean;
  /** Startansicht der Kamera (Id aus SimDef.ansichten) */
  ansicht?: string;
}

/** Ein Schritt der Arbeit am Versuch (KursLevel.ablauf): möglichst ein Regler, ein kurzer Satz */
export interface TunSchritt {
  /** ein bis zwei Wörter für die Schrittleiste („Detektor an“) */
  titel: string;
  /** Was ist zu tun? Höchstens zwei kurze Sätze (Du-Form); ohne Angabe steht der ganze Aufgabentext */
  text?: string;
  /** Regler dieses Schritts (Ids); ohne Angabe alle freien. Freie Regler, die kein Schritt nennt, stehen unter „Mehr“ (ablauf.selftest.ts: die Musterlösung darf sie nicht brauchen) */
  regler?: string[];
  /** Bild, das der Schritt zuerst zeigt: „buehne“, „auswertung“ oder die Id einer Karte (z. B. „eo-bild“) */
  bild?: string;
  /** zweite Karte, die unter `bild` mit zu sehen ist, wenn man beide zugleich braucht (Schirmbild und Zeiger) */
  dazu?: string;
  /** Kameraansicht des Schritts (Id aus SimDef.ansichten) */
  ansicht?: string;
  /** Erst wenn das erfüllt ist, geht es weiter */
  bis?: (Bedingung | MessBedingung)[];
}

export interface KursLevel {
  /** Freiwilliges Level: steht am gewohnten Platz mit dem Wort „freiwillig“, „Weiter“ und „Nächstes Level“ überspringen es, und es zählt für Kinder nicht als Pflicht */
  zusatz?: boolean;
  id: string;
  titel: string;
  sim: string;
  /** Aufgabentext für das Kind (Du-Form) */
  aufgabe: string;
  /** Höchstens zwei kurze Sätze, die aus dem vorigen Schritt folgen; stehen leicht abgesetzt über der Aufgabe (höchstens 220 Zeichen) */
  anknuepfung?: string;
  /** Messauftrag wie im Praktikum: eigener Knopf „Selbst messen“ auf der Übersicht und kleines Symbol in der Levelliste */
  messauftrag?: boolean;
  /** 1 bis 3 Fragen zum Messplan VOR dem Messen: Bis alle richtig beantwortet sind, sind die Regler gesperrt. `erklaerung` erscheint bei falscher Wahl */
  messplan?: Auswahl[];
  setup: LevelSetup;
  ziel: Ziel;
  /** Kurze Sätze und Schritte für die Oberfläche (kern/ablauf.ts). `aufgabe` bleibt die vollständige Fassung und ist in jedem Schritt aufklappbar */
  ablauf?: {
    /** Situation vor der Vorhersage, ein bis zwei Sätze */
    vermuten?: string;
    tun?: TunSchritt[];
    /** Auftrag beim Auswerten: was wird woraus bestimmt? */
    auswerten?: string;
  };
  /** drei Tipps, vom Allgemeinen zum Konkreten */
  tipps: [string, string, string];
  /** Lernziel in einem Satz (Du-Form: „Du erkennst, dass …“) */
  lernziel?: string;
  /** Welche Karten der Anzeige (Ids der Panel-Karten, z. B. „in-u“) das Level braucht: Nur sie sind beim Start an, die übrigen bleiben per Chip einschaltbar.
   *  Gesetzt heißt auch: Das Level braucht die Anzeige, auf dem iPad bekommt sie etwa die Hälfte der Höhe. Leer = braucht keine Anzeige (die Bühne bekommt den Platz). Ohne Angabe sind alle Karten an. */
  anzeigen?: string[];
  /** Überlegung vor dem Messen und danach (freier Text, wird nicht geprüft) */
  fragen?: { vorher?: string; nachher?: string };
  /** Verständnisfrage nach dem geschafften Level (wie `check` bei Merici Informatik); wird nicht gewertet, aber gespeichert */
  verstaendnis?: Auswahl;
  /** Geräteparameter, die je Kind gewürfelt werden (Name → Bereich); folgt mit der Kurs-Oberfläche */
  zufall?: Record<string, [number, number]>;
  /** Hinweis für die Lehrkraft */
  kriterien?: string;
  /** Eindeutigkeitstest im Selbsttest: Das Ziel darf von keinem einzelnen freien Regler allein erreicht werden, außer von den Reglern der Musterlösung.
   *  Standard: bei „fehlersuche“ an, bei „zustand“ aus (mehrere Wege sind dort erlaubt); hier umschaltbar */
  eindeutig?: boolean;
  /** Lösung, mit der die Prüfung getestet wird */
  musterloesung: {
    zustand?: Partial<SimZustand>;
    /** Zustände der Messreihe (Ziele „ergebnis“ und „messreihe“) */
    messreihe?: Partial<SimZustand>[];
    /** Ergebnis-Level mit mehreren angebotenen Auswertungen: eigene Messreihe je weiterer Auswertungs-id, falls `messreihe` dort nicht passt */
    reihen?: Record<string, Partial<SimZustand>[]>;
    /** gewählte Antworten (Ziel „vorhersage“) */
    vorhersage?: { wahl: number; begruendung: number };
    /** Index der benannten Ursache (Ziel „fehlersuche“) */
    ursache?: number;
  };
}

/** Baustein einer Erklärseite, von oben nach unten */
export type ErklaerBlock =
  /** Fließtext (RichText mit $…$) */
  | { typ: "text"; text: string }
  /** Abbildung oder kleines Widget: `bild` ist eine id im Register src/sim/erklaer/register.ts (ohne three.js) */
  | { typ: "bild"; bild: string; unterschrift?: string }
  /** abgesetzte Formel (TeX) mit kurzer Erklärung darunter */
  | { typ: "formel"; tex: string; text?: string }
  /** Merkkasten */
  | { typ: "merke"; text: string };

/** Erklär-Level: eine ruhige Lese-Seite mit kurzer Abschlussfrage statt Simulation und Aufgabe. Zählt wie ein Level (Haken, Lehrkraft-Stand), steht dort aber als „Erklären“ */
export interface ErklaerLevel {
  art: "erklaeren";
  /** wie KursLevel.zusatz */
  zusatz?: boolean;
  id: string;
  titel: string;
  lernziel?: string;
  /** wie KursLevel.anknuepfung: erster Satz der Seite */
  anknuepfung?: string;
  bloecke: ErklaerBlock[];
  /** 1 bis 2 Abschlussfragen; alle richtig = geschafft */
  fragen: Auswahl[];
  /** Hinweis für die Lehrkraft */
  kriterien?: string;
}

/** Spiel-Level: ein Level eines Lernspiels, das Aufgabe und Prüfung selbst mitbringt (Oberfläche: kursui/SpielAnsicht.tsx). Zählt wie jedes Level (Haken, Lehrkraft-Stand) */
export interface SpielLevel {
  art: "spiel";
  /** wie KursLevel.zusatz */
  zusatz?: boolean;
  id: string;
  titel: string;
  lernziel?: string;
  /** wie KursLevel.anknuepfung; das Spiel zeigt sie nicht */
  anknuepfung?: string;
  /** Id des Levels im Spiel */
  spielLevel: string;
  /** Gehört die Umgebung dazu (Energie, die unterwegs abgegeben wird)? */
  umgebung: boolean;
  /** Hinweis für die Lehrkraft */
  kriterien?: string;
}

/** Ein Schritt im Kapitel: Simulations-Level, Erklär-Level oder Spiel-Level */
export type KursSchritt = KursLevel | ErklaerLevel | SpielLevel;
export const istErklaer = (l: KursSchritt): l is ErklaerLevel => (l as ErklaerLevel).art === "erklaeren";
export const istSpiel = (l: KursSchritt): l is SpielLevel => (l as SpielLevel).art === "spiel";
/** Level mit Simulation und Aufgabe */
export const istVersuch = (l: KursSchritt): l is KursLevel => !istErklaer(l) && !istSpiel(l);

/** Die Level, die zählen (ohne freiwillige); besteht eine Liste nur aus freiwilligen, alle */
export const pflichtLevel = <T extends KursSchritt>(level: T[]): T[] => {
  const p = level.filter((l) => !l.zusatz);
  return p.length ? p : level;
};

export interface KursKapitel {
  id: string;
  titel: string;
  /** Lernziel des Kapitels in einem Satz */
  lernziel: string;
  /** Teilfrage auf dem Weg zur Leitfrage */
  frage?: string;
  /** 1 bis 2 Sätze: was jetzt geklärt ist und was offen bleibt; erscheint nach dem geschafften Kapitel */
  fazit?: string;
  /** „eA“: Kapitel nur für erhöhtes Niveau (kleines Schild). Ohne Angabe oder „gA“: für alle */
  niveau?: "gA" | "eA";
  /** Passender Abschnitt im Aufgaben-Katalog (Id, im Kapitel `thema` des Kurses): „Dazu üben“ am Kapitelende, und der Kurs steht bei diesem Abschnitt */
  uebung?: string;
  level: KursSchritt[];
}

/** Inhalt eines Kurses: geordnete Kapitel mit Leveln. Der Titel steht im Register (src/sim/kurse.ts), der Inhalt in <sim>/kurs.ts als `KURS` */
export interface KursDef {
  beschreibung?: string;
  /** Die Frage, die der Kurs beantwortet; steht groß auf der Übersicht. Mit ihr müssen Antwort, Kapitelfragen, Fazite, Anknüpfungen und ein Messauftrag vorhanden sein (kurse.selftest.ts) */
  leitfrage?: string;
  /** Antwort auf die Leitfrage in 2 bis 4 Sätzen */
  antwort?: string;
  kapitel: KursKapitel[];
}

/** Was das Kind eingegeben oder gewählt hat; welche Felder gelten, hängt vom Zieltyp ab */
export interface Eingabe {
  zustand?: Partial<SimZustand>;
  ergebnis?: number;
  tabelle?: Messtabelle;
  /** Vorhersage (Index) */
  wahl?: number;
  /** Begründung (Index) */
  begruendung?: number;
  /** Ursache (Index) */
  ursache?: number;
}

export interface Pruefung {
  ok: boolean;
  meldung: string;
  teile: { text: string; ok: boolean; /** eigener Satz für die Meldung (Bedingung.offen, zuViel, zuWenig) */ meldung?: string }[];
  /** nur eine Erinnerung (z. B. es fehlen Messwerte): zählt nicht als Versuch */
  zaehltNicht?: boolean;
}

const de = (v: number) => String(Number(v.toPrecision(4))).replace(".", ",");

/** Startzustand eines Levels (Standard der Simulation, überlagert mit setup.start) */
export const levelStart = (def: SimDef, level: KursLevel): SimZustand => def.normalisiere({ ...def.start, ...level.setup.start });

/** Gesperrte Regler müssen unverändert sein; liefert die Meldung, falls nicht */
function gesperrtVerstellt(level: KursLevel, def: SimDef, z: SimZustand): Pruefung | null {
  const start = levelStart(def, level);
  for (const id of level.setup.gesperrt ?? []) {
    if (z[id] !== start[id]) {
      // Anzeigename des Reglers (wie auf dem Bildschirm), nicht die Kennung
      const name = def.regler.find((r) => r.id === id)?.name ?? id;
      return { ok: false, meldung: "Du hast einen gesperrten Regler verstellt. Setze ihn zurück.", teile: [{ text: `Der Regler „${name}“ ist gesperrt`, ok: false }] };
    }
  }
  return null;
}

export function bedingungsTeile(def: SimDef, z: SimZustand, liste: Bedingung[]): Pruefung["teile"] {
  const kenn = def.kennzahlen(z);
  return liste.map((b) => {
    const ist = kenn[b.groesse];
    const ok = "ist" in b ? ist === b.ist : "mindest" in b ? typeof ist === "number" && ist >= b.mindest : typeof ist === "number" && Math.abs(ist - b.wert) <= b.tol;
    const eigen = ok ? undefined : typeof ist === "number" && "wert" in b ? (ist > b.wert ? b.zuViel : b.zuWenig) : "mindest" in b ? b.zuWenig : undefined;
    const meldung = ok ? undefined : eigen ?? b.offen;
    return { text: b.beschreibung, ok, ...(meldung ? { meldung } : {}) };
  });
}

/** Stand einer Bedingung auf die Messtabelle */
export function messBedingungErfuellt(b: MessBedingung, tabelle: Messtabelle): boolean {
  const m = b.messung;
  const { n, werte } = kontrollStand({ typ: "kontrollreihe", spalte: m.spalte, n: m.n, von: m.von ?? -Infinity, bis: m.bis ?? Infinity, beschreibung: b.beschreibung, konstant: m.konstant ?? [], konstantEinstellung: m.konstantEinstellung, gueltigBei: m.gueltigBei, tol: m.tol }, tabelle);
  return n >= m.n && (m.spanne === undefined || Math.max(...werte) - Math.min(...werte) >= m.spanne * (1 - 1e-9));
}

const satz = (t: string) => (/[.!?]$/.test(t) ? t : t + ".");
/** „Noch offen: A. B.“ Nur was fehlt wird aufgezählt, nie zusammen mit dem, was schon passt; Teile mit eigener Meldung stehen als eigene Sätze */
const offeneZiele = (teile: Pruefung["teile"]) => {
  const fehlt = teile.filter((t) => !t.ok);
  const eigene = fehlt.flatMap((t) => (t.meldung ? [satz(t.meldung)] : []));
  const rest = fehlt.filter((t) => !t.meldung).map((t) => satz(t.text));
  return [...eigene, ...(rest.length ? ["Noch offen: " + rest.join(" ")] : [])].join(" ");
};

const fertig = (teile: Pruefung["teile"], gut = "Geschafft."): Pruefung => {
  const ok = teile.every((t) => t.ok);
  return { ok, meldung: ok ? gut : offeneZiele(teile), teile };
};

/** Zustand gegen die Bedingungen des Levels prüfen; gesperrte Regler müssen unverändert sein */
export function pruefeZustand(level: KursLevel, def: SimDef, zustand: Partial<SimZustand>): Pruefung {
  if (level.ziel.typ !== "zustand") return { ok: false, meldung: "Dieses Level verlangt ein Ergebnis, keinen Zustand.", teile: [] };
  const z = def.normalisiere(zustand);
  return gesperrtVerstellt(level, def, z) ?? fertig(bedingungsTeile(def, z, level.ziel.bedingungen));
}

/** Eingegebene Zahl (in der Einheit des Ziels) gegen das Ergebnis des Levels prüfen */
export function pruefeErgebnis(level: KursLevel, wert: number): Pruefung {
  const z = level.ziel;
  if (z.typ !== "ergebnis") return { ok: false, meldung: "Dieses Level verlangt einen Zustand, kein Ergebnis.", teile: [] };
  if (!Number.isFinite(wert)) return { ok: false, meldung: "Gib eine Zahl ein.", teile: [] };
  const abw = Math.abs(wert - z.wert) / Math.abs(z.wert);
  const ok = abw <= z.relTol;
  // Typische Fehlwerte zuerst: ein vergessener Hebel 1 : 10 sähe sonst wie ein Einheitenfehler aus
  const typisch = ok ? undefined : z.fehlwerte?.find((f) => {
    const falsch = f.wert ?? z.wert * f.faktor!;
    return Math.abs(wert - falsch) <= (f.relTol ?? z.relTol) * Math.abs(falsch);
  });
  if (typisch) return { ok, meldung: typisch.meldung, teile: [{ text: `${z.groesse} auf ${de(z.relTol * 100)} % genau`, ok }] };
  // Weicht der Wert etwa um eine Zehnerpotenz ab (mH statt H, nm statt m), ist es meist die Einheit: Das sagt der Hinweis, ohne die Lösung zu verraten
  const lg = Math.log10(Math.abs(wert / z.wert));
  const potenz = Math.round(lg);
  const einheitsFehler = !ok && Number.isFinite(lg) && wert * z.wert > 0 && Math.abs(potenz) >= 1 && Math.abs(lg - potenz) < 0.1;
  const faktor = Math.abs(potenz) <= 3 ? String(10 ** Math.abs(potenz)) : `$10^{${Math.abs(potenz)}}$`;
  const einheitMeldung = einheitsFehler ? `Prüfe die Einheit: Dein Wert ist ungefähr um den Faktor ${faktor} ${potenz > 0 ? "zu groß" : "zu klein"}. Gefragt ist die Einheit am Eingabefeld${(z.anzeige?.einheit ?? z.einheit) ? ` (${z.anzeige?.einheit ?? z.einheit})` : ""}.` : null;
  return { ok, meldung: ok ? "Das passt innerhalb der Toleranz." : einheitMeldung ?? `Dein Ergebnis ist noch zu ${wert > z.wert ? "groß" : "klein"} (mehr als ${de(z.relTol * 100)} % daneben). Prüfe deine Messwerte und die Rechnung.`, teile: [{ text: `${z.groesse} auf ${de(z.relTol * 100)} % genau`, ok }] };
}

/** Verschiedene eigene Messungen, die in die Auswertung eingehen: gültige Zeilen mit verschiedenem x-Wert (und, wenn gespeichert, verschiedener Einstellung) */
export function ergebnisMesswerte(aus: AuswertungDef, tabelle: Messtabelle): number {
  const zeilen = tabelle.zeilen.filter((z) => zeileGueltig(z));
  const x = new Set(aus.punkte(zeilen).filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1])).map((p) => p[0].toPrecision(3)));
  const gespeichert = zeilen.every((z) => z.einstellung);
  // Zeitreihen: Bei fester Einstellung ist jede Messzeit (Spalte t) ein eigener Messwert
  return gespeichert ? Math.min(x.size, new Set(zeilen.map((z) => JSON.stringify([z.einstellung, z.werte.t?.toPrecision(3) ?? null]))).size) : x.size;
}

/** Auswertungen, die das Level anbietet (die des Ziels zuerst): jede Messreihe, die zu einer davon passt, zählt */
export function angeboteneAuswertungen(level: KursLevel, def: SimDef): AuswertungDef[] {
  if (level.ziel.typ !== "ergebnis") return [];
  const ziel = level.ziel.auswertung;
  const z = levelStart(def, level);
  const liste = def.auswertungen.filter((a) => a.id === ziel || ((level.setup.auswertungen?.includes(a.id) ?? true) && (def.auswertungGilt?.(a.id, z) ?? true)));
  return [...liste.filter((a) => a.id === ziel), ...liste.filter((a) => a.id !== ziel)];
}

/** Ergebnis-Level prüfen. Mit `mindest` zählt die Eingabe erst, wenn so viele eigene, verschiedene Messwerte in der Tabelle stehen (gezählt
 *  je angebotener Auswertung), und sie muss zur eigenen Ausgleichsgeraden passen (sonst eine Nachfrage statt „Geschafft“) */
export function pruefeErgebnisMitMessung(level: KursLevel, def: SimDef, wert: number, tabelle: Messtabelle): Pruefung {
  const z = level.ziel;
  if (z.typ !== "ergebnis" || !z.mindest) return pruefeErgebnis(level, wert);
  const staende = angeboteneAuswertungen(level, def).map((aus) => ({ aus, n: ergebnisMesswerte(aus, tabelle) }));
  if (!staende.length) return pruefeErgebnis(level, wert);
  const offen = (meldung: string): Pruefung => ({ ok: false, meldung, teile: [], zaehltNicht: true });
  const best = staende.reduce((a, b) => (b.n > a.n ? b : a));
  const mindest = z.mindest;
  if (best.n < mindest) {
    const fehlt = mindest - best.n;
    return offen(`Erst messen, dann rechnen: Dir ${fehlt === 1 ? "fehlt noch 1 Messwert" : `fehlen noch ${fehlt} Messwerte`} ${best.aus.x.symbol === "t" ? "zu verschiedenen Zeiten" : "mit verschiedenen Einstellungen"} (${best.n} von ${mindest}).`);
  }
  const p = pruefeErgebnis(level, wert);
  if (!p.ok) return p;
  const namen = Object.fromEntries(def.spalten.map((s) => [s.id, `$${s.tex ?? s.symbol}$`]));
  const gerechnet = staende.filter((s) => s.n >= mindest).map((s) => auswerten(s.aus, tabelle, mindest, namen));
  const laeufe = gerechnet.map((l) => l.ergebnis);
  const eigene = laeufe.flatMap((e) => ("fehler" in e ? [] : [e.wert]));
  // „nur Punkte“: Das Ergebnis liest das Kind selbst ab, es gibt keine eigene Gerade zum Vergleichen
  if (!eigene.length && gerechnet.some((l) => l.nurPunkte)) return p;
  if (!eigene.length) return offen(laeufe.flatMap((e) => ("fehler" in e ? [e.fehler] : []))[0]!);
  // „deutlich außerhalb“: mehr als die Toleranz des Levels (mindestens 5 %, so viel können Ablesen an der Geraden und Runden ausmachen)
  if (!eigene.some((eigen) => Math.abs(wert - eigen) <= Math.max(z.relTol, 0.05) * Math.abs(eigen))) {
    return { ok: false, meldung: "Deine Zahl passt nicht zu deiner eigenen Ausgleichsgeraden. Rechne noch einmal mit deiner Steigung. Liegt ein Messpunkt weit daneben, miss ihn neu.", teile: [] };
  }
  return p;
}

/** Anzahl verschiedener Messwerte der Spalte im Bereich (gleiche Werte auf 4 Stellen zählen einmal) */
export function messwerteImBereich(ziel: Extract<Ziel, { typ: "messreihe" }>, tabelle: Messtabelle): number {
  const gesehen = new Set<string>();
  // Zeilen, die noch auf eine Ablesung warten, zählen nicht
  for (const zeile of tabelle.zeilen.filter((z) => zeileGueltig(z))) {
    const v = zeile.werte[ziel.spalte];
    if (typeof v === "number" && v >= ziel.von && v <= ziel.bis) gesehen.add(v.toPrecision(4));
  }
  return gesehen.size;
}

type ZeileMitEinstellung = Messtabelle["zeilen"][number] & { einstellung?: Record<string, number | boolean> };
const einstellungVon = (z: Messtabelle["zeilen"][number]) => (z as ZeileMitEinstellung).einstellung;
const gleichWert = (a: number | boolean, b: number | boolean, tol: number) =>
  typeof a === "boolean" || typeof b === "boolean" ? a === b : a === b || Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b));

export interface KontrollStand {
  /** verschiedene Werte der variierten Größe in der größten Gruppe (das zählt für das Ziel) */
  n: number;
  /** Zeilen im Bereich mit gültiger Einstellung (alle Gruppen) */
  imBereich: number;
  /** Zeilen im Bereich, deren Einstellung nicht zu `gueltigBei` passt */
  ungueltig: number;
  /** Ids der konstant zu haltenden Größen, die in den Zeilen im Bereich nicht überall gleich waren */
  gewechselt: string[];
  /** die verschiedenen Werte der variierten Spalte in der größten Gruppe */
  werte: number[];
}

/** Größte Gruppe von Zeilen mit gleichen `konstant`-Größen; zählt dort die verschiedenen Werte der variierten Spalte */
export function kontrollStand(ziel: Extract<Ziel, { typ: "kontrollreihe" }>, tabelle: Messtabelle): KontrollStand {
  const tol = ziel.tol ?? 0.005;
  const ids = [...ziel.konstant.map((id) => ({ id, ein: false })), ...(ziel.konstantEinstellung ?? []).map((id) => ({ id, ein: true }))];
  const lies = (z: Messtabelle["zeilen"][number], g: { id: string; ein: boolean }): number | boolean | undefined => g.ein ? einstellungVon(z)?.[g.id] : z.werte[g.id];
  const bereich = tabelle.zeilen.filter((z) => zeileGueltig(z)).filter((z) => typeof z.werte[ziel.spalte] === "number" && z.werte[ziel.spalte]! >= ziel.von && z.werte[ziel.spalte]! <= ziel.bis);
  const gueltigBei = Object.entries(ziel.gueltigBei ?? {});
  const passt = (z: Messtabelle["zeilen"][number]) => gueltigBei.every(([id, soll]) => { const v = einstellungVon(z)?.[id]; return typeof v === "number" && gleichWert(v, soll, tol) || v === soll; });
  const gueltig = bereich.filter(passt);
  // Zeilen, bei denen eine konstant zu haltende Größe fehlt (Einstellung nicht gespeichert), können keiner Gruppe angehören
  const lesbar = gueltig.filter((z) => ids.every((g) => lies(z, g) !== undefined));
  let beste: Messtabelle["zeilen"] = [];
  let besteN = 0;
  for (const ref of lesbar) {
    const gruppe = lesbar.filter((z) => ids.every((g) => gleichWert(lies(ref, g)!, lies(z, g)!, tol)));
    const werte = new Set(gruppe.map((z) => z.werte[ziel.spalte]!.toPrecision(4)));
    if (werte.size > besteN) { besteN = werte.size; beste = gruppe; }
  }
  const ref = beste[0];
  const gewechselt = ref ? ids.filter((g) => gueltig.some((z) => { const v = lies(z, g); return v === undefined || !gleichWert(lies(ref, g)!, v, tol); })).map((g) => g.id) : [];
  return { n: besteN, werte: beste.map((z) => z.werte[ziel.spalte]!), imBereich: gueltig.length, ungueltig: bereich.length - gueltig.length, gewechselt };
}

/** Anzahl der Messwerte, die für das Ziel zählen (messreihe: alle im Bereich, kontrollreihe: die größte Gruppe mit gleichen konstanten Größen) */
export const messwerteFuerZiel = (ziel: Extract<Ziel, { typ: "messreihe" | "kontrollreihe" }>, tabelle: Messtabelle): number =>
  ziel.typ === "messreihe" ? messwerteImBereich(ziel, tabelle) : kontrollStand(ziel, tabelle).n;

/** Anzeigename einer Größe in der Meldung: Formelzeichen (als $…$, die Oberfläche setzt es) der Spalte oder des Reglers, sonst Name oder id */
const groessenName = (def: SimDef, id: string) => {
  const spalte = def.spalten.find((s) => s.id === id);
  const regler = def.regler.find((r) => r.id === id);
  const zeichen = spalte?.tex ?? spalte?.symbol ?? regler?.symbol;
  return zeichen ? `$${zeichen}$` : regler?.name ?? id;
};
const aufzaehlung = (xs: string[]) => xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " und " + xs.at(-1);

export function pruefeKontrollreihe(level: KursLevel, def: SimDef, tabelle: Messtabelle): Pruefung {
  const z = level.ziel;
  if (z.typ !== "kontrollreihe") return { ok: false, meldung: "Dieses Level verlangt keine Kontrollreihe.", teile: [] };
  const st = kontrollStand(z, tabelle);
  const ok = st.n >= z.n;
  const zaehl = { text: `${z.beschreibung} (${st.n < z.n ? `${st.n} von ${z.n}` : `${st.n} Messwerte, ${z.n} nötig`})`, ok };
  if (ok) return { ok, meldung: "Die Messreihe reicht, und du hast die Bedingungen konstant gehalten.", teile: [zaehl] };
  const teile = [zaehl];
  let meldung = `Bisher ${st.n} von ${z.n} Messwerten: ${z.beschreibung}.`;
  const namen = aufzaehlung(st.gewechselt.map((id) => groessenName(def, id)));
  if (st.gewechselt.length) {
    meldung = `Du hast zwischendurch ${namen} verändert. Von deinen ${st.imBereich} Zeilen haben nur ${st.n} Messwerte dieselbe Einstellung, du brauchst ${z.n}. Dann weißt du nicht, welche Größe die Wirkung verursacht hat.`;
    teile.push({ text: `${namen} konstant halten`, ok: false });
  } else if (st.ungueltig > 0) {
    const sollNamen = aufzaehlung(Object.keys(z.gueltigBei ?? {}).map((id) => groessenName(def, id)));
    meldung = `${st.ungueltig === 1 ? "Eine Zeile gilt" : `${st.ungueltig} Zeilen gelten`} nicht: Bei dieser Messung war ${sollNamen} nicht so eingestellt, dass die Reihe aussagekräftig ist. Prüfe die Einstellung und miss neu.`;
    teile.push({ text: `${sollNamen} passend einstellen`, ok: false });
  }
  return { ok, meldung, teile };
}

export function pruefeMessreihe(level: KursLevel, tabelle: Messtabelle): Pruefung {
  const z = level.ziel;
  if (z.typ !== "messreihe") return { ok: false, meldung: "Dieses Level verlangt keine Messreihe.", teile: [] };
  const n = messwerteImBereich(z, tabelle);
  const ok = n >= z.n;
  return { ok, meldung: ok ? "Die Messreihe reicht." : `Bisher ${n} von ${z.n} Messwerten: ${z.beschreibung}.`, teile: [{ text: `${z.beschreibung} (${n < z.n ? `${n} von ${z.n}` : `${n} Messwerte, ${z.n} nötig`})`, ok }] };
}

/** Sind alle Fragen des Messplans richtig beantwortet? */
export const messplanStimmt = (messplan: Auswahl[], wahl: (number | null)[]): boolean => messplan.every((a, i) => wahl[i] === a.richtig);

const gueltig = (a: Auswahl, i: number | undefined): i is number => typeof i === "number" && Number.isInteger(i) && i >= 0 && i < a.optionen.length;

/** Meldung zu einer falschen Begründung: die Rückmeldung der gewählten Antwort, sonst die Erklärung. Nennt nie die richtige Antwort im Wortlaut. */
export function falscheBegruendung(a: Auswahl, wahl: number | undefined): string {
  const richtig = a.optionen[a.richtig];
  const grund = [gueltig(a, wahl) ? a.rueckmeldungen?.[wahl] : null, a.erklaerung].find((t) => t && !(richtig && t.includes(richtig.replace(/\.$/, ""))));
  return grund ? `Die Begründung passt noch nicht. ${grund}` : "Die Begründung passt noch nicht zu dem, was der Versuch zeigt. Probiere es aus und lies die Antworten noch einmal.";
}

export function pruefeVorhersage(level: KursLevel, def: SimDef, e: Eingabe): Pruefung {
  const z = level.ziel;
  if (z.typ !== "vorhersage") return { ok: false, meldung: "Dieses Level verlangt keine Vorhersage.", teile: [] };
  if (!gueltig(z.vorhersage, e.wahl)) return { ok: false, meldung: "Wähle zuerst, was du erwartest.", teile: [{ text: "Vorhersage gewählt", ok: false }] };
  const zs = def.normalisiere(e.zustand ?? {});
  const verstellt = gesperrtVerstellt(level, def, zs);
  if (verstellt) return verstellt;
  const teile: Pruefung["teile"] = [{ text: "Vorhersage gewählt", ok: true }];
  for (const b of z.versuch ?? []) {
    if (!("messung" in b)) { teile.push(...bedingungsTeile(def, zs, [b])); continue; }
    const ok = messBedingungErfuellt(b, e.tabelle ?? { zeilen: [] });
    teile.push({ text: b.beschreibung, ok, ...(!ok && b.offen ? { meldung: b.offen } : {}) });
  }
  teile.push({ text: "Begründung stimmt", ok: gueltig(z.begruendung, e.begruendung) && e.begruendung === z.begruendung.richtig });
  const p = fertig(teile);
  if (!p.ok) {
    // Versuch und Begründung in getrennten Sätzen: „…; Begründung stimmt“ las sich, als wäre sie richtig
    const versuch = teile.slice(0, -1);
    p.meldung = versuch.every((t) => t.ok) ? falscheBegruendung(z.begruendung, e.begruendung)
      : `${offeneZiele(versuch)} ${teile.at(-1)!.ok ? "Deine Begründung passt schon." : "Auch die Begründung passt noch nicht."}`;
  }
  if (p.ok) p.meldung = e.wahl === z.vorhersage.richtig ? "Richtig vorhergesagt und richtig begründet." : "Deine Vorhersage war anders. Das ist normal, du hast es ausprobiert und richtig begründet.";
  return p;
}

export function pruefeFehlersuche(level: KursLevel, def: SimDef, e: Eingabe): Pruefung {
  const z = level.ziel;
  if (z.typ !== "fehlersuche") return { ok: false, meldung: "Dieses Level ist keine Fehlersuche.", teile: [] };
  const zs = def.normalisiere(e.zustand ?? {});
  const verstellt = gesperrtVerstellt(level, def, zs);
  if (verstellt) return verstellt;
  const teile = bedingungsTeile(def, zs, z.bedingungen);
  const benannt = gueltig(z.ursache, e.ursache) && e.ursache === z.ursache.richtig;
  const aufbau = teile.every((t) => t.ok);
  teile.push({ text: "Ursache richtig benannt", ok: benannt });
  const p = fertig(teile);
  if (!p.ok) {
    p.meldung = aufbau ? "Der Aufbau stimmt jetzt. Die Ursache hast du noch nicht richtig benannt."
      : `${offeneZiele(teile.slice(0, -1))} ${benannt ? "Die Ursache hast du schon richtig benannt." : "Auch die Ursache stimmt noch nicht."}`;
  }
  return p;
}

export function pruefeLevel(level: KursLevel, def: SimDef, eingabe: Eingabe): Pruefung {
  switch (level.ziel.typ) {
    case "zustand": return pruefeZustand(level, def, eingabe.zustand ?? {});
    case "ergebnis": return pruefeErgebnisMitMessung(level, def, eingabe.ergebnis ?? NaN, eingabe.tabelle ?? { zeilen: [] });
    case "messreihe": return pruefeMessreihe(level, eingabe.tabelle ?? { zeilen: [] });
    case "kontrollreihe": return pruefeKontrollreihe(level, def, eingabe.tabelle ?? { zeilen: [] });
    case "vorhersage": return pruefeVorhersage(level, def, eingabe);
    case "fehlersuche": return pruefeFehlersuche(level, def, eingabe);
  }
}

/** Tabelle aus den Zuständen der Musterlösung (Messreihe) */
export function musterTabelle(level: KursLevel, def: SimDef): Messtabelle | { fehler: string } {
  const tab: Messtabelle = { zeilen: [] };
  for (const teil of level.musterloesung.messreihe ?? []) {
    // Simulationen mit Uhr lesen den Zeitpunkt der Messung aus teil.t
    const m = def.messen(def.normalisiere({ ...levelStart(def, level), ...teil }), typeof teil.t === "number" ? teil.t : undefined);
    if (!m.ok) return { fehler: `Messung nicht möglich: ${m.grund}` };
    // Kontrollreihe: wie in der Oberfläche den ganzen Zustand der Zeile mitspeichern
    const zeile: ZeileMitEinstellung = { werte: m.werte };
    if (level.ziel.typ === "kontrollreihe" || level.ziel.typ === "vorhersage") zeile.einstellung = { ...def.normalisiere({ ...levelStart(def, level), ...teil }) };
    tab.zeilen.push(zeile);
  }
  return tab;
}

/** Ergebnis, das die Musterlösung (Messreihe des Levels) in der Auswertung des Ziels liefert */
export function musterErgebnis(level: KursLevel, def: SimDef): number | { fehler: string } {
  if (level.ziel.typ !== "ergebnis") return { fehler: "kein Ergebnis-Level" };
  const aus = def.auswertungen.find((a) => a.id === (level.ziel as { auswertung: string }).auswertung);
  if (!aus) return { fehler: `Auswertung ${(level.ziel as { auswertung: string }).auswertung} fehlt` };
  const tab = musterTabelle(level, def);
  if ("fehler" in tab) return tab;
  const lauf = auswerten(aus, tab);
  return "fehler" in lauf.ergebnis ? { fehler: lauf.ergebnis.fehler } : lauf.ergebnis.wert;
}

/** Hinweise (keine Fehler) zu einem Auswahl-Block: richtige Antwort mehr als 1,5-mal so lang wie der längste Ablenker (verrät die Lösung) */
export function auswahlHinweise(a: Auswahl | undefined, name: string): string[] {
  if (!a || a.optionen.length < 2 || !Number.isInteger(a.richtig) || a.richtig < 0 || a.richtig >= a.optionen.length) return [];
  const richtig = a.optionen[a.richtig]!.length;
  const ablenker = Math.max(...a.optionen.filter((_, i) => i !== a.richtig).map((o) => o.length));
  return richtig > 1.5 * ablenker ? [`${name}: richtige Antwort (${richtig} Zeichen) mehr als 1,5-mal so lang wie der längste Ablenker (${ablenker})`] : [];
}

/** Hinweise zu allen Auswahlfragen eines Levels (leer = nichts aufgefallen) */
export function levelHinweise(level: KursLevel): string[] {
  const z = level.ziel;
  return [
    ...auswahlHinweise(level.verstaendnis, "Verständnisfrage"),
    ...(level.messplan ?? []).flatMap((a, i) => auswahlHinweise(a, `Messplan ${i + 1}`)),
    ...(z.typ === "vorhersage" ? [...auswahlHinweise(z.vorhersage, "Vorhersage"), ...auswahlHinweise(z.begruendung, "Begründung")] : []),
    ...(z.typ === "fehlersuche" ? auswahlHinweise(z.ursache, "Ursache") : []),
  ];
}

/** Formfehler eines Auswahl-Blocks (leer = in Ordnung) */
export function auswahlFehler(a: Auswahl | undefined, name: string): string[] {
  if (!a) return [];
  const f: string[] = [];
  if (!a.frage.trim()) f.push(`${name}: Frage fehlt`);
  if (a.optionen.length < 2 || a.optionen.some((o) => !o.trim())) f.push(`${name}: mindestens zwei Antworten, keine leer`);
  if (!Number.isInteger(a.richtig) || a.richtig < 0 || a.richtig >= a.optionen.length) f.push(`${name}: richtige Antwort liegt nicht in der Liste`);
  return f;
}

/** Aufbau des Levels prüfen (alle Zieltypen): Auswahlfragen wohlgeformt, Messspalte vorhanden. Leere Liste = in Ordnung */
export function levelFehler(level: KursLevel, def: SimDef): string[] {
  const f: string[] = [];
  const z = level.ziel;
  f.push(...auswahlFehler(level.verstaendnis, "Verständnisfrage"));
  if (level.messplan) {
    if (level.messplan.length < 1 || level.messplan.length > 3) f.push("Messplan: 1 bis 3 Fragen");
    level.messplan.forEach((a, i) => f.push(...auswahlFehler(a, `Messplan ${i + 1}`)));
  }
  if (z.typ === "vorhersage") f.push(...auswahlFehler(z.vorhersage, "Vorhersage"), ...auswahlFehler(z.begruendung, "Begründung"));
  if (z.typ === "vorhersage") {
    for (const b of z.versuch ?? []) {
      if (!("messung" in b)) continue;
      if (!level.setup.werkzeuge?.includes("tabelle")) f.push("Versuch mit Messbedingung braucht das Werkzeug „tabelle“");
      for (const id of [b.messung.spalte, ...(b.messung.konstant ?? [])]) if (!def.spalten.some((s) => s.id === id)) f.push(`Versuch: Messspalte ${id} gibt es nicht`);
      for (const id of b.messung.konstantEinstellung ?? []) if (!def.regler.some((r) => r.id === id)) f.push(`Versuch: Regler ${id} gibt es nicht`);
    }
  }
  if (z.typ === "ergebnis") {
    for (const x of z.fehlwerte ?? []) {
      const falsch = x.wert ?? z.wert * x.faktor!;
      if (Math.abs(falsch - z.wert) <= (z.relTol + (x.relTol ?? z.relTol)) * Math.abs(z.wert)) f.push(`Fehlwert ${falsch} liegt zu nah am Ergebnis`);
    }
  }
  if (z.typ === "fehlersuche") f.push(...auswahlFehler(z.ursache, "Ursache"));
  if (z.typ === "messreihe" || z.typ === "kontrollreihe") {
    if (!def.spalten.some((s) => s.id === z.spalte)) f.push(`Messspalte ${z.spalte} gibt es nicht`);
    if (!(z.von < z.bis) || z.n < 2) f.push("Messreihe: Bereich oder Anzahl unsinnig");
  }
  if (z.typ === "kontrollreihe") {
    for (const id of z.konstant) if (!def.spalten.some((s) => s.id === id)) f.push(`Kontrollreihe: konstante Spalte ${id} gibt es nicht`);
    if (z.konstant.includes(z.spalte)) f.push("Kontrollreihe: die variierte Spalte kann nicht konstant sein");
    for (const id of [...(z.konstantEinstellung ?? []), ...Object.keys(z.gueltigBei ?? {})]) if (!def.regler.some((r) => r.id === id)) f.push(`Kontrollreihe: Regler ${id} gibt es nicht`);
    if (!z.konstant.length && !z.konstantEinstellung?.length) f.push("Kontrollreihe: nichts als konstant angegeben");
  }
  return f;
}

/** Musterlösung des Levels gegen sein Ziel prüfen (Freigabe-Bedingung), für alle Zieltypen */
export function pruefeMusterloesung(level: KursLevel, def: SimDef): Pruefung {
  const m = level.musterloesung;
  const start = { ...levelStart(def, level), ...m.zustand };
  const z = level.ziel;
  const form = levelFehler(level, def);
  if (form.length) return { ok: false, meldung: form.join("; "), teile: [] };
  switch (z.typ) {
    case "zustand": return pruefeZustand(level, def, start);
    case "ergebnis": {
      const w = musterErgebnis(level, def);
      const tab = musterTabelle(level, def);
      if ("fehler" in tab) return { ok: false, meldung: tab.fehler, teile: [] };
      return typeof w === "number" ? pruefeErgebnisMitMessung(level, def, w, tab) : { ok: false, meldung: w.fehler, teile: [] };
    }
    case "messreihe": {
      const tab = musterTabelle(level, def);
      return "fehler" in tab ? { ok: false, meldung: tab.fehler, teile: [] } : pruefeMessreihe(level, tab);
    }
    case "kontrollreihe": {
      const tab = musterTabelle(level, def);
      return "fehler" in tab ? { ok: false, meldung: tab.fehler, teile: [] } : pruefeKontrollreihe(level, def, tab);
    }
    case "vorhersage": {
      if (!m.vorhersage) return { ok: false, meldung: "Musterlösung ohne Vorhersage und Begründung.", teile: [] };
      if (m.vorhersage.wahl !== z.vorhersage.richtig) return { ok: false, meldung: "Die Musterlösung wählt nicht die richtige Vorhersage.", teile: [] };
      const tab = musterTabelle(level, def);
      if ("fehler" in tab) return { ok: false, meldung: tab.fehler, teile: [] };
      return pruefeVorhersage(level, def, { zustand: start, wahl: m.vorhersage.wahl, begruendung: m.vorhersage.begruendung, tabelle: tab });
    }
    case "fehlersuche": {
      if (m.ursache === undefined) return { ok: false, meldung: "Musterlösung ohne Ursache.", teile: [] };
      return pruefeFehlersuche(level, def, { zustand: start, ursache: m.ursache });
    }
  }
}

/** Werte, die ein Regler im Eindeutigkeitstest durchläuft: Schalter beide Stellungen, Wahl alle Optionen, Regler linear und (bei Minimum über 0) logarithmisch gerastert */
function reglerRaster(r: SimDef["regler"][number]): (number | boolean)[] {
  if (r.art === "schalter") return [false, true];
  if (r.art === "wahl") return (r.optionen ?? []).map((o) => o.wert);
  if (typeof r.min !== "number" || typeof r.max !== "number" || !(r.min < r.max)) return [];
  const werte: number[] = [];
  const N = 48;
  for (let i = 0; i <= N; i++) {
    werte.push(r.min + ((r.max - r.min) * i) / N);
    if (r.min > 0) werte.push(r.min * (r.max / r.min) ** (i / N));
  }
  return werte;
}

/** Eindeutigkeitstest (Fehlersuche und Zustand): Jeder freie (nicht gesperrte) Regler wird einzeln über ein Raster seiner Werte vom Level-Start aus geändert.
 *  Liefert die Regler, die das Ziel allein erreichen, obwohl die Musterlösung sie nicht ändert oder noch andere Regler ändert (= anderer Weg). Leer = eindeutig. */
export function anderePfade(level: KursLevel, def: SimDef): string[] {
  const z = level.ziel;
  if (z.typ !== "zustand" && z.typ !== "fehlersuche") return [];
  const start = levelStart(def, level);
  const muster = def.normalisiere({ ...start, ...level.musterloesung.zustand });
  // Regler, die die Musterlösung gegenüber dem Start ändert
  const geaendert = Object.keys(muster).filter((id) => !gleichWert(muster[id]!, start[id]!, 1e-9));
  const gesperrt = new Set(level.setup.gesperrt ?? []);
  const treffer: string[] = [];
  for (const r of def.regler) {
    if (gesperrt.has(r.id) || (geaendert.length === 1 && geaendert[0] === r.id) || (geaendert.length === 0)) continue;
    for (const v of reglerRaster(r)) {
      const probe = def.normalisiere({ ...start, [r.id]: v });
      if (probe[r.id] === start[r.id]) continue;
      const p = z.typ === "zustand" ? pruefeZustand(level, def, probe) : pruefeFehlersuche(level, def, { zustand: probe, ursache: level.musterloesung.ursache });
      if (p.ok) { treffer.push(r.id); break; }
    }
  }
  return treffer;
}

/** Soll das Level eindeutig lösbar sein? Standard: Fehlersuche ja, Zustand nein (dort sind mehrere Wege erlaubt) */
export const sollEindeutigSein = (level: KursLevel): boolean => level.eindeutig ?? level.ziel.typ === "fehlersuche";
