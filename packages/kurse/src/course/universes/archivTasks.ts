import { worldTasks, type WorldTaskSpec } from "./worldTasks.ts";
import type { ArchivSetup } from "./archiv.ts";
import type { Task } from "../engine.ts";

/** Rounds of one task: every round draws a new data set, so a hard-coded answer fails. */
const rounds = (reference: string, ...seeds: number[]): ArchivSetup[] =>
  seeds.map((seed) => ({ seed, reference, random: true }));

const SQL = ["runQuery"];

/** Aufgaben, bei denen viele Zufallsdatenbanken dieselbe feste Antwort zulassen, brauchen mehr versteckte Runden. */
const HIDDEN_ROUNDS: Record<string, number> = {
  "db-gehege-wasser": 6,
  "db-modell-2nf": 6,
};

interface Spec {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  concept: string;
  difficulty: number;
  /** Inhaltsversion; bei inhaltlicher Änderung erhöhen. */
  version?: number;
  role?: "core" | "transfer" | "challenge";
  solution: string;
  starter?: string;
  hint: string;
  tips: [string, string, string];
  check: WorldTaskSpec["check"];
}

const existing: Spec[] = [
  {
    id: "db-erste-abfrage",
    title: "Alle Tiere",
    subtitle: "SELECT * FROM",
    description:
      "Ziel: Zeige alle Tiere. Die Tierärztin ist neu in der Naturstation und will wissen, welche Tiere im Archiv stehen. Die Tabelle tiere hat für jedes Tier eine Zeile und für jede Eigenschaft eine Spalte: id, name, art, geburtsjahr.",
    concept: "SELECT * FROM",
    difficulty: 1,
    version: 2,
    role: "core",
    solution: "SELECT * FROM tiere",
    starter: "SELECT * FROM ...",
    hint: "FROM nennt die Tabelle, SELECT die Spalten.",
    tips: [
      "Eine Abfrage beginnt mit SELECT. Danach nennst du die Spalten, die du sehen willst.",
      "Der Stern * steht für alle Spalten.",
      "Hinter FROM steht der Name der Tabelle. Welche Tabelle enthält die Tiere?",
    ],
    check: {
      prompt: "Was bedeutet der Stern in SELECT * FROM tiere?",
      answer: "Alle Spalten der Tabelle werden ausgegeben.",
      distractors: [
        "Es wird nur die erste Spalte ausgegeben.",
        "Es werden alle Tabellen der Datenbank abgefragt.",
      ],
      explanation:
        "FROM wählt die Tabelle, SELECT die Spalten. Der Stern ist die Kurzform für alle Spalten.",
      misconception: "Der Stern steht für alle Tabellen",
    },
  },
  {
    id: "db-spalten",
    title: "Nur Name und Art",
    subtitle: "Projektion",
    description:
      "Ziel: Zeige nur Name und Art der Tiere. Für das Schild am Eingang brauchen Besucher nicht alle Angaben. Wählst du nur einige Spalten aus, heißt das Projektion. Gib zuerst name, dann art aus.",
    concept: "Projektion",
    difficulty: 2,
    version: 2,
    role: "core",
    solution: "SELECT name, art FROM tiere",
    starter: "SELECT * FROM tiere",
    hint: "Hinter SELECT stehen die Spalten, durch Kommas getrennt.",
    tips: [
      "Ersetze den Stern durch die Namen der Spalten.",
      "Mehrere Spalten trennst du mit einem Komma.",
      "Die Reihenfolge der Spaltennamen hinter SELECT ist die Reihenfolge im Ergebnis.",
    ],
    check: {
      prompt:
        "Was ändert sich, wenn du SELECT art, name statt SELECT name, art schreibst?",
      answer: "Die Spalten erscheinen in der anderen Reihenfolge.",
      distractors: [
        "Nichts, die Reihenfolge legt die Datenbank fest.",
        "Die Zeilen werden nach art sortiert.",
      ],
      explanation:
        "Hinter SELECT bestimmst du, welche Spalten in welcher Reihenfolge erscheinen.",
      misconception: "Die Spaltenreihenfolge ist egal",
    },
  },
  {
    id: "db-filter",
    title: "Nur die Pinguine",
    subtitle: "WHERE mit Vergleich",
    description:
      "Ziel: Zeige nur die Pinguine. Zum Pinguintag braucht die Presse eine Liste mit name und geburtsjahr aller Pinguine. Mit WHERE behältst du nur die Zeilen, die eine Bedingung erfüllen. Hier prüft die Bedingung die Spalte art.",
    concept: "WHERE mit Vergleich",
    difficulty: 3,
    version: 2,
    role: "core",
    solution: "SELECT name, geburtsjahr FROM tiere WHERE art = 'Pinguin'",
    starter: "SELECT name, geburtsjahr FROM tiere",
    hint: "WHERE steht hinter FROM und behält nur passende Zeilen.",
    tips: [
      "WHERE steht hinter FROM.",
      "Texte stehen in einfachen Anführungszeichen: 'Pinguin'. Vergleichen kannst du mit = (gleich), <> (ungleich), <, <=, > und >=.",
      "Die Bedingung vergleicht die Spalte art mit dem Text 'Pinguin'.",
    ],
    check: {
      prompt: "Was liefert WHERE art = 'Pinguin'?",
      answer: "Nur die Zeilen, in denen in art genau Pinguin steht.",
      distractors: [
        "Alle Zeilen der Tabelle, aber nur mit der Spalte art.",
        "Nur die erste Zeile, in der ein Pinguin vorkommt.",
      ],
      explanation:
        "WHERE prüft jede Zeile einzeln und behält nur die, für die die Bedingung stimmt.",
      misconception: "WHERE wählt Spalten statt Zeilen aus",
    },
  },
  {
    id: "db-sortieren",
    title: "Nach Gewicht",
    subtitle: "ORDER BY, LIMIT",
    description:
      "Der Transporter nimmt nur drei Tiere mit. Gesucht sind die drei schwersten Tiere aus tiere(id, name, art, gewicht, …) mit name, art und gewicht, das schwerste zuerst.",
    concept: "ORDER BY, LIMIT",
    difficulty: 4,
    version: 2,
    role: "core",
    solution:
      "SELECT name, art, gewicht FROM tiere ORDER BY gewicht DESC LIMIT 3",
    starter: "SELECT name, art, gewicht FROM tiere",
    hint: "Erst sortieren, dann abschneiden.",
    tips: [
      "ORDER BY spalte sortiert aufsteigend, mit DESC absteigend.",
      "LIMIT 3 behält die ersten drei Zeilen.",
      "ORDER BY … DESC LIMIT …",
    ],
    check: {
      prompt:
        "Du schreibst LIMIT 3 ohne ORDER BY. Welche drei Tiere bekommst du?",
      answer: "Irgendwelche drei Tiere, meist die ersten Zeilen der Tabelle.",
      distractors: [
        "Die drei schwersten Tiere; SQL erkennt, was gemeint ist.",
        "Die drei leichtesten Tiere; kleine Werte kommen zuerst.",
      ],
      explanation:
        "Ohne ORDER BY ist die Reihenfolge nicht festgelegt. Zuerst wird sortiert, dann schneidet LIMIT ab.",
      misconception: "LIMIT wirkt vor dem Sortieren",
    },
  },
  {
    id: "db-und-oder",
    title: "Jung und hungrig",
    subtitle: "AND, OR, NOT, Klammern",
    description:
      "Für das Aufzuchtprogramm gelten drei Bedingungen: Das Tier ist ab 2020 geboren, es ist kein Pinguin, und es bekommt mehr als 600 g Futter am Tag oder es ist ein Uhu (eine der beiden genügt). Gib name, art und tagesration aus (Tabelle tiere).",
    concept: "AND, OR, NOT, Klammern",
    difficulty: 5,
    version: 2,
    role: "core",
    solution:
      "SELECT name, art, tagesration FROM tiere WHERE geburtsjahr >= 2020 AND (tagesration > 600 OR art = 'Uhu') AND NOT art = 'Pinguin'",
    starter:
      "SELECT name, art, tagesration FROM tiere WHERE geburtsjahr >= 2020",
    hint: "Welche Bedingungen müssen immer gelten, und welche beiden genügen alternativ?",
    tips: [
      "Schreibe die drei Bedingungen zuerst einzeln auf: jung, kein Pinguin, hungrig oder Uhu.",
      "AND bindet stärker als OR, wie Punkt vor Strich. Mit Klammern legst du selbst fest, was zusammengehört.",
      "Die beiden Bedingungen „hungrig“ und „Uhu“ gehören in Klammern. Für „kein Pinguin“ brauchst du NOT oder <>.",
    ],
    check: {
      prompt:
        "Was liefert WHERE geburtsjahr >= 2020 AND tagesration > 600 OR art = 'Uhu' ohne Klammern?",
      answer: "Auch ältere Uhus, denn AND wird zuerst ausgewertet.",
      distractors: [
        "Nur junge Tiere, die hungrig oder Uhus sind, denn OR kommt zuerst.",
        "Dasselbe wie mit Klammern, denn Klammern ändern nichts.",
      ],
      explanation:
        "Wie Punkt vor Strich gilt: AND wird vor OR ausgewertet. Klammern erzwingen die gewünschte Gruppierung.",
      misconception: "AND und OR sind gleichrangig",
    },
  },
  {
    id: "db-muster",
    title: "Namen mit P",
    subtitle: "LIKE, IS NULL",
    description:
      "Die Patenaktion braucht eine Liste. Gib name, art und gewicht aller Tiere aus, deren gewicht fehlt (die Tierärztin will sie wiegen), und aller Tiere, deren name mit P beginnt. Ein Tier, auf das beides zutrifft, erscheint nur einmal.",
    concept: "LIKE, IS NULL",
    difficulty: 2,
    version: 2,
    role: "challenge",
    solution:
      "SELECT name, art, gewicht FROM tiere WHERE name LIKE 'P%' OR gewicht IS NULL",
    starter: "SELECT name, art, gewicht FROM tiere WHERE name LIKE 'P%'",
    hint: "Fehlende Werte heißen NULL und werden nicht mit = geprüft.",
    tips: [
      "Mit LIKE vergleichst du einen Text mit einem Muster. Das Zeichen % steht für beliebig viele Zeichen.",
      "Ein fehlender Wert wird mit IS NULL geprüft.",
      "Beide Bedingungen stehen in einem WHERE. Es genügt, wenn eine von beiden gilt.",
    ],
    check: {
      prompt: "Was ist der Unterschied zwischen LIKE 'P%' und LIKE '%P%'?",
      answer:
        "Das zweite findet zusätzlich Namen mit P mitten im Wort oder am Ende, z. B. „Kaspar“.",
      distractors: [
        "Beide liefern dasselbe; LIKE achtet nur auf den Buchstaben P, nicht auf seine Stelle.",
        "Das zweite findet weniger; das P muss dort mitten im Namen und nicht am Anfang stehen.",
      ],
      explanation:
        "Das % steht für beliebig viele Zeichen. Steht es auch vor dem P, darf das P überall im Namen stehen. Fehlende Werte prüft man dagegen mit IS NULL. Hier unterscheidet LIKE nicht zwischen P und p (so arbeitet SQLite); deshalb findet '%P%' auch Kaspar. In SQLite unterscheidet das Gleichheitszeichen dagegen: 'pinguin' ist nicht 'Pinguin' (in MySQL und MariaDB ist auch = standardmäßig unempfindlich).",
      misconception: "LIKE 'P%' und LIKE '%P%' sind gleich",
    },
  },
  {
    id: "db-zaehlen",
    title: "Wie viele Tiere je Gehege?",
    subtitle: "COUNT, GROUP BY",
    description:
      "Die Leitung plant die Gehegereinigung und will wissen, wie viele Tiere in jedem Gehege leben. Gib aus der Tabelle tiere die gehege_id und die Anzahl der Tiere aus (Spaltenname frei wählbar). GROUP BY fasst dafür alle Zeilen mit derselben gehege_id zu einer Gruppe zusammen.",
    concept: "COUNT, GROUP BY",
    difficulty: 3,
    role: "challenge",
    solution:
      "SELECT gehege_id, COUNT(*) AS anzahl FROM tiere GROUP BY gehege_id",
    starter: "SELECT gehege_id, COUNT(*) FROM tiere",
    hint: "GROUP BY macht aus Zeilen mit gleichem Wert eine Gruppe. Eine Spalte, die weder gruppiert noch gezählt wird, hat je Gruppe keinen eindeutigen Wert; auch in HAVING ist sie nicht verlässlich.",
    tips: [
      "Eine Gruppe besteht aus allen Zeilen mit demselben Wert. COUNT(*) zählt die Zeilen jeder Gruppe.",
      "GROUP BY steht hinter FROM und nennt die Spalte, deren Werte die Gruppen bilden.",
      "SELECT gehege_id, COUNT(*) FROM tiere GROUP BY …",
    ],
    check: {
      prompt:
        "Du schreibst SELECT gehege_id, COUNT(*) FROM tiere ohne GROUP BY. Was passiert?",
      answer:
        "Alle Tiere ergeben eine Zeile; in gehege_id steht ein beliebiger Wert.",
      distractors: [
        "Es wird je Gehege gezählt, denn SQL gruppiert von selbst nach gehege_id.",
        "Es erscheint eine Zeile pro Tier, in der Spalte COUNT steht überall 1.",
      ],
      explanation:
        "Ohne GROUP BY bildet die ganze Tabelle eine einzige Gruppe. Erst GROUP BY gehege_id lässt COUNT je Gehege rechnen. (Strenge Systeme wie PostgreSQL lehnen die Abfrage sogar mit einem Fehler ab, weil gehege_id nicht gruppiert ist; SQLite führt sie aus.)",
      misconception: "SQL gruppiert von selbst",
    },
  },
  {
    id: "db-aggregate",
    title: "Futterbedarf",
    subtitle: "SUM, AVG, MIN, MAX",
    description:
      "Aggregatfunktionen (SUM, AVG, MIN, MAX) fassen viele Zeilen zu einem Wert zusammen. Gib aus tiere eine Zeile mit vier Werten aus, in dieser Reihenfolge: Summe, Durchschnitt, kleinste und größte Tagesration. Die Spaltennamen sind frei wählbar.",
    concept: "SUM, AVG, MIN, MAX",
    difficulty: 3,
    version: 2,
    role: "challenge",
    solution:
      "SELECT SUM(tagesration) AS gesamt, AVG(tagesration) AS schnitt, MIN(tagesration) AS kleinste, MAX(tagesration) AS groesste FROM tiere",
    starter: "SELECT SUM(tagesration) AS gesamt FROM tiere",
    hint: "Aggregate fassen viele Zeilen zu einer zusammen.",
    tips: [
      "SUM bildet die Summe, AVG den Durchschnitt, MIN den kleinsten und MAX den größten Wert.",
      "Alle vier Funktionen stehen hinter SELECT, durch Kommas getrennt, und bekommen dieselbe Spalte in Klammern.",
      "SELECT SUM(tagesration), AVG(…), … FROM tiere",
    ],
    check: {
      prompt:
        "Ein Tier hat kein Gewicht (NULL). Wie geht AVG(gewicht) damit um?",
      answer: "Es ignoriert die Zeile mit NULL.",
      distractors: [
        "Es rechnet die Zeile mit NULL wie 0 mit.",
        "Das Ergebnis der ganzen Spalte ist dann NULL.",
      ],
      explanation:
        "Aggregate überspringen NULL. Nur COUNT(*) zählt alle Zeilen.",
      misconception: "NULL zählt wie 0",
    },
  },
  {
    id: "db-having",
    title: "Volle Gehege",
    subtitle: "HAVING",
    description:
      "Ein Gehege gilt als voll, wenn mindestens 5 Tiere darin leben. Gib aus der Tabelle tiere die gehege_id und die Anzahl (Spaltenname frei wählbar) nur für volle Gehege aus.",
    concept: "HAVING",
    difficulty: 4,
    role: "challenge",
    solution:
      "SELECT gehege_id, COUNT(*) AS anzahl FROM tiere GROUP BY gehege_id HAVING COUNT(*) >= 5",
    starter:
      "SELECT gehege_id, COUNT(*) AS anzahl FROM tiere GROUP BY gehege_id",
    hint: "WHERE filtert Zeilen, HAVING filtert Gruppen.",
    tips: [
      "HAVING filtert Gruppen, so wie WHERE Zeilen filtert. Die Anzahl kennt erst die Gruppe.",
      "HAVING steht hinter GROUP BY.",
      "GROUP BY gehege_id HAVING COUNT(*) …",
    ],
    check: {
      prompt:
        "Ein Gehege hat genau 5 Tiere. Taucht es mit HAVING COUNT(*) > 5 auf?",
      answer: "Nein, denn 5 ist nicht größer als 5; dafür bräuchte man >= 5.",
      distractors: [
        "Ja, denn ein Gehege mit 5 Tieren gilt ja schon als voll.",
        "Ja, denn HAVING vergleicht die Anzahl immer einschließlich der Grenze.",
      ],
      explanation:
        "HAVING prüft die Anzahl je Gruppe mit dem Vergleich, den du schreibst. > schließt die Grenze aus, >= nimmt sie mit. Bedingungen an Aggregate gehören in HAVING, nicht in WHERE.",
      misconception: "HAVING schließt die Grenze immer ein",
    },
  },
  {
    id: "db-schluessel",
    title: "Wer zieht um?",
    subtitle: "Schlüssel im Schema erkennen",
    description:
      "Das Gehege mit der Nummer 3 wird saniert: Gib name und art aller Tiere aus, die dort leben. id in gehege ist der Primärschlüssel (eindeutig), gehege_id in tiere verweist als Fremdschlüssel darauf. Du brauchst nur die Tabelle tiere.",
    concept: "Primär- und Fremdschlüssel",
    difficulty: 3,
    version: 2,
    role: "challenge",
    solution: "SELECT name, art FROM tiere WHERE gehege_id = 3",
    hint: "Der Fremdschlüssel gehege_id enthält schon die Nummer des Geheges.",
    tips: [
      "Welche Spalte von tiere enthält die Nummer des Geheges?",
      "Du musst gehege gar nicht abfragen: Die Nummer steht schon in tiere.",
      "Die Nummer 3 prüfst du in einer Bedingung hinter WHERE.",
    ],
    check: {
      prompt:
        "Warum darf gehege_id in tiere mehrfach vorkommen, id in gehege aber nicht?",
      answer:
        "gehege_id ist ein Fremdschlüssel (viele Tiere pro Gehege), id ein Primärschlüssel (eindeutig).",
      distractors: [
        "Die Tabelle tiere hat keinen eigenen Primärschlüssel, deshalb darf dort jeder Wert doppelt sein.",
        "Zahlen dürfen sich in jeder Spalte wiederholen, nur Texte müssen immer eindeutig sein.",
      ],
      explanation:
        "Ein Fremdschlüssel verweist auf den Primärschlüssel einer anderen Tabelle und kann mehrfach vorkommen.",
      misconception: "Ein Schlüssel ist immer eindeutig",
    },
  },
  {
    id: "db-verbund",
    title: "Wer pflegt wen?",
    subtitle: "JOIN … ON",
    description:
      "Im Dienstplan dienste(id, pfleger_id, gehege_id, wochentag) stehen nur Nummern. Verbinde ihn (JOIN) mit pfleger(id, name, seit) und gib den Namen des Pflegers, gehege_id und wochentag aus.",
    concept: "JOIN … ON",
    difficulty: 4,
    version: 2,
    role: "challenge",
    solution:
      "SELECT pfleger.name, dienste.gehege_id, dienste.wochentag FROM dienste JOIN pfleger ON dienste.pfleger_id = pfleger.id",
    starter: "SELECT * FROM dienste",
    hint: "ON sagt, welche Zeilen zusammengehören: Fremdschlüssel gleich Primärschlüssel.",
    tips: [
      "Schreibe tabelle.spalte, zum Beispiel dienste.pfleger_id. Das ist immer erlaubt und verhindert Verwechslungen.",
      "dienste.pfleger_id ist ein Fremdschlüssel: Er verweist auf pfleger.id, den Primärschlüssel, der jeden Pfleger eindeutig kennzeichnet.",
      "Zwei Zeilen gehören zusammen, wenn pfleger_id aus dienste gleich id aus pfleger ist. Das schreibst du hinter ON.",
    ],
    check: {
      prompt:
        "Was passiert, wenn du FROM dienste, pfleger ohne Verbindungsbedingung schreibst?",
      answer:
        "Jeder Dienst wird mit jedem Pfleger kombiniert, es entstehen viel zu viele Zeilen.",
      distractors: [
        "Die Abfrage liefert einen Fehler, weil SQL die Tabellen nicht verbinden kann.",
        "SQL verbindet die Tabellen selbst über gleich benannte Spalten wie id.",
      ],
      explanation:
        "Erst ON dienste.pfleger_id = pfleger.id lässt nur passende Paare übrig: Der Fremdschlüssel zeigt auf den Primärschlüssel.",
      misconception: "Tabellen werden von selbst über gleiche Namen verbunden",
    },
  },
  {
    id: "db-verbund-drei",
    title: "Fütterungsplan",
    subtitle: "Verbund über drei Tabellen",
    description:
      "Erstelle den Fütterungsplan für den 14.05.2025. In der Abfrage schreibst du das Datum als '2025-05-14'. Gib aus fuetterungen das datum und das futter aus, dazu den Namen des Tiers (aus tiere) und den Namen des Pflegers (aus pfleger). Spaltennamen frei wählbar.",
    concept: "Verbund über drei Tabellen",
    difficulty: 5,
    version: 2,
    role: "challenge",
    solution:
      "SELECT f.datum, f.futter, t.name AS tier, p.name AS pfleger FROM fuetterungen AS f JOIN tiere AS t ON f.tier_id = t.id JOIN pfleger AS p ON f.pfleger_id = p.id WHERE f.datum = '2025-05-14'",
    hint: "Zwei JOINs hintereinander, jeder mit eigenem ON.",
    tips: [
      "fuetterungen hat zwei Fremdschlüssel (Spalten, die auf andere Tabellen zeigen): tier_id auf tiere und pfleger_id auf pfleger.",
      "Kurznamen (Alias) wie AS t machen lange Abfragen lesbar.",
      "Zwei JOINs, jeder mit eigenem ON, danach WHERE für das Datum.",
    ],
    check: {
      prompt:
        "Jede Fütterung hat genau ein Tier und einen Pfleger. Wie viele Zeilen hat der Verbund ohne WHERE?",
      answer: "So viele wie fuetterungen.",
      distractors: ["So viele wie tiere mal pfleger.", "So viele wie tiere."],
      explanation:
        "Jede Fütterung findet je Fremdschlüssel genau einen Partner, es entsteht keine zusätzliche Zeile.",
      misconception: "Ein Verbund bildet immer alle Kombinationen",
    },
  },
  {
    id: "db-detektiv",
    title: "Wer hat das Futter vertauscht?",
    subtitle: "Abschlussfall",
    description:
      "Ein Tier bekam falsches Futter. Finde alle Fütterungen, bei denen der Pfleger im Gehege des Tiers keinen Dienst hat (in dienste gibt es keine passende Zeile). Gib die Namen von Pfleger und Tier aus, dazu datum und futter. Nutze einen LEFT JOIN: Er behält jede Fütterung, auch ohne Dienst.",
    concept: "LEFT JOIN, mehrere Tabellen",
    difficulty: 5,
    version: 2,
    role: "challenge",
    solution:
      "SELECT p.name AS pfleger, t.name AS tier, f.datum, f.futter FROM fuetterungen AS f JOIN tiere AS t ON f.tier_id = t.id JOIN pfleger AS p ON f.pfleger_id = p.id LEFT JOIN dienste AS d ON d.pfleger_id = f.pfleger_id AND d.gehege_id = t.gehege_id WHERE d.id IS NULL",
    starter:
      "SELECT p.name AS pfleger, t.name AS tier, f.datum, f.futter FROM fuetterungen AS f JOIN tiere AS t ON f.tier_id = t.id JOIN pfleger AS p ON f.pfleger_id = p.id",
    hint: "Ein LEFT JOIN behält jede Fütterung. Welche Spalte von dienste ist leer, wenn es keinen Dienst gibt?",
    tips: [
      "Das Gehege eines Tiers steht in tiere.gehege_id. Gesucht sind Fütterungen, für die dienste keinen passenden Partner findet.",
      "Hänge dienste per LEFT JOIN an, mit zwei Bedingungen in ON: Pfleger und Gehege des Tiers.",
      "Zwei Bedingungen in ON, danach fragst du in WHERE, ob eine Spalte von dienste leer ist.",
    ],
    check: {
      prompt:
        "Du schiebst die Bedingung d.gehege_id = t.gehege_id aus ON in WHERE. Was ändert sich am LEFT JOIN?",
      answer:
        "Fütterungen ohne Partner fallen weg, der LEFT JOIN wirkt wie ein normaler JOIN.",
      distractors: [
        "Nichts, ON und WHERE liefern beim LEFT JOIN immer dasselbe Ergebnis.",
        "Es entstehen zusätzliche Zeilen, weil der Verbund jetzt erst nach dem Filtern läuft.",
      ],
      explanation:
        "ON entscheidet, wer Partner ist; ohne Partner bekommt die Zeile NULL. WHERE filtert danach und wirft die NULL-Zeilen wieder heraus.",
      misconception: "ON und WHERE sind beim LEFT JOIN gleichwertig",
    },
  },
];

/** Neue Aufgaben der vier Kapitel; die Reihenfolge ergibt sich aus den Kapitellisten unten. */
const added: Spec[] = [
  // ---- Kapitel 1: Abfragen auf einer Tabelle

  {
    id: "db-ordnen",
    title: "Wer frisst am meisten?",
    subtitle: "ORDER BY",
    description:
      "Die Futterkasse will die Tiere nach ihrem Appetit ordnen. Ab jetzt hat die Tabelle tiere mehr Tiere und mehr Spalten (z. B. tagesration). Gib name und tagesration aller Tiere aus, das Tier mit der größten Tagesration zuerst.",
    concept: "ORDER BY",
    difficulty: 3,
    version: 2,
    solution: "SELECT name, tagesration FROM tiere ORDER BY tagesration DESC",
    starter: "SELECT name, tagesration FROM tiere",
    hint: "ORDER BY steht ganz am Ende der Abfrage und nennt die Spalte, nach der sortiert wird.",
    tips: [
      "Mit ORDER BY am Ende der Abfrage sortierst du die Zeilen. Ohne ORDER BY legt die Datenbank die Reihenfolge selbst fest.",
      "ORDER BY spalte sortiert aufsteigend, der kleinste Wert steht oben. Mit DESC kehrst du die Richtung um.",
      "Die Abfrage endet mit ORDER BY … DESC. Nach welcher Spalte soll sortiert werden?",
    ],
    check: {
      prompt:
        "Welches Tier steht bei ORDER BY tagesration (ohne DESC) ganz oben?",
      answer:
        "Das mit der kleinsten Tagesration, denn ohne DESC wird aufsteigend sortiert.",
      distractors: [
        "Das mit der größten Tagesration, denn die Datenbank zeigt das Größte immer zuerst.",
        "Das erste Tier der Tabelle, denn ORDER BY ändert die Reihenfolge der Zeilen nicht.",
      ],
      explanation:
        "ORDER BY sortiert aufsteigend, solange du nichts anderes angibst. DESC dreht die Richtung um, ASC wäre die ausdrückliche Schreibweise für aufsteigend.",
      misconception: "ORDER BY ohne Zusatz sortiert absteigend",
    },
  },
  {
    id: "db-null",
    title: "Noch nicht gewogen",
    subtitle: "IS NULL",
    description:
      "Die Tierärztin will alle Tiere wiegen, bei denen im Archiv noch kein Gewicht steht. Ein fehlender Wert heißt NULL und lässt sich nicht mit = prüfen. Gib name und art dieser Tiere aus.",
    concept: "IS NULL",
    difficulty: 3,
    version: 2,
    solution: "SELECT name, art FROM tiere WHERE gewicht IS NULL",
    starter: "SELECT name, art, gewicht FROM tiere",
    hint: "NULL heißt: kein Wert bekannt. Dafür gibt es einen eigenen Vergleich.",
    tips: [
      "Schau dir zuerst alle Tiere mit ihrem gewicht an: Wie sieht ein fehlendes Gewicht in der Tabelle aus?",
      "gewicht = NULL findet nie eine Zeile, denn NULL ist nicht gleich irgendetwas, auch nicht gleich NULL.",
      "Die Bedingung hat die Form WHERE spalte … NULL. In der Lücke steht kein Gleichheitszeichen, sondern ein kurzes Wort.",
    ],
    check: {
      prompt: "Warum findet WHERE gewicht = NULL keine einzige Zeile?",
      answer:
        "NULL ist kein Wert, sondern „unbekannt“, denn ein Vergleich mit = wird nie wahr.",
      distractors: [
        "NULL bedeutet das Gewicht 0, und kein Tier im Archiv wiegt genau 0 g.",
        "Das Gleichheitszeichen funktioniert nur mit Text, aber nicht mit Zahlenwerten.",
      ],
      explanation:
        "Ein Vergleich mit NULL ist weder wahr noch falsch, sondern unbekannt, und WHERE behält nur Zeilen, für die er wahr ist. Deshalb gibt es IS NULL und IS NOT NULL.",
      misconception: "NULL ist dasselbe wie die Zahl 0",
    },
  },
  {
    id: "db-distinct",
    title: "Welche Futtersorten?",
    subtitle: "DISTINCT",
    description:
      "Der Einkauf will wissen, welche Futtersorten überhaupt verfüttert werden, nicht wie oft. Gib aus fuetterungen(id, tier_id, pfleger_id, datum, futter, menge_g) die Spalte futter aus, ohne dass eine Sorte doppelt erscheint.",
    concept: "DISTINCT",
    difficulty: 3,
    version: 2,
    solution: "SELECT DISTINCT futter FROM fuetterungen",
    starter: "SELECT futter FROM fuetterungen",
    hint: "Ohne Zusatz gibt SELECT für jede Zeile der Tabelle eine Zeile aus.",
    tips: [
      "DISTINCT entfernt doppelte Zeilen aus dem Ergebnis. Ohne DISTINCT bekommst du eine Zeile pro Fütterung.",
      "Gesucht ist eine Zeile pro Sorte. DISTINCT steht direkt hinter SELECT.",
      "SELECT DISTINCT … FROM fuetterungen",
    ],
    check: {
      prompt:
        "Was bewirkt DISTINCT in SELECT DISTINCT futter FROM fuetterungen?",
      answer: "Jeder Wert von futter erscheint im Ergebnis nur einmal.",
      distractors: [
        "Es werden nur Sorten ausgegeben, die selten verfüttert werden.",
        "Die Tabelle fuetterungen verliert dauerhaft ihre doppelten Zeilen.",
      ],
      explanation:
        "DISTINCT wirkt nur auf das Ergebnis der Abfrage und fasst gleiche Ergebniszeilen zusammen. Die Daten in der Tabelle bleiben unverändert.",
      misconception: "DISTINCT löscht Daten aus der Tabelle",
    },
  },
  {
    id: "db-gehege-wasser",
    title: "Gehege im Überblick",
    subtitle: "Andere Tabelle, WHERE mit OR",
    description:
      "Der Bauhof prüft die Gehege (Tabelle gehege mit id, name, typ, flaeche). Gesucht sind alle Gehege, die vom typ 'Wasser' sind oder mehr als 250 Quadratmeter Fläche haben (eine der beiden Bedingungen genügt). Gib name, typ und flaeche aus.",
    concept: "Selektion auf einer anderen Tabelle",
    difficulty: 3,
    version: 2,
    role: "transfer",
    solution:
      "SELECT name, typ, flaeche FROM gehege WHERE typ = 'Wasser' OR flaeche > 250",
    starter: "SELECT name, typ, flaeche FROM gehege",
    hint: "Der Aufbau der Abfrage bleibt gleich, nur Tabelle und Spalten sind andere.",
    tips: [
      "Jetzt fragst du die Tabelle gehege ab, nicht mehr tiere. Ihre Spalten stehen in der Aufgabe.",
      "Zwei Möglichkeiten, von denen eine genügt: Welcher Operator verbindet sie?",
      "Das Wort OR verbindet die beiden Bedingungen.",
    ],
    check: {
      prompt:
        "Du ersetzt in der Abfrage OR durch AND. Was ändert sich am Ergebnis?",
      answer: "Es bleiben nur Gehege übrig, die beide Bedingungen erfüllen.",
      distractors: [
        "Es kommen Gehege hinzu, die keine der beiden Bedingungen erfüllen.",
        "Nichts, denn AND und OR liefern bei Zahlen und Texten dasselbe.",
      ],
      explanation:
        "OR lässt eine Zeile durch, sobald eine der Bedingungen stimmt. AND verlangt beide und liefert deshalb höchstens so viele Zeilen wie OR.",
      misconception: "AND und OR liefern dasselbe Ergebnis",
    },
  },
  {
    id: "db-fehlersuche-bestellung",
    title: "Fehler in der Bestellung",
    subtitle: "Fehlersuche in WHERE",
    description:
      "Die Futterbestellung soll nur junge Tiere enthalten: Jahrgang 2020 oder später und mindestens 600 g Tagesration. Die vorgegebene Abfrage im Editor liefert viel zu viele Tiere. Finde und behebe die Fehler. Ausgegeben werden name, art und tagesration.",
    concept: "Fehlersuche: AND/OR und Vergleichszeichen",
    difficulty: 4,
    version: 2,
    role: "transfer",
    solution:
      "SELECT name, art, tagesration FROM tiere WHERE geburtsjahr >= 2020 AND tagesration >= 600",
    starter:
      "SELECT name, art, tagesration FROM tiere WHERE geburtsjahr >= 2020 OR tagesration > 600",
    hint: "Beide Bedingungen sollen gleichzeitig gelten, und „mindestens“ schließt die Grenze ein.",
    tips: [
      "Vergleiche den Aufgabentext Wort für Wort mit der Abfrage: „und“, „mindestens“.",
      "Ein Fehler steckt im Wort zwischen den Bedingungen, einer im Vergleichszeichen.",
      "WHERE geburtsjahr >= 2020 … tagesration … 600: Welches Wort und welches Vergleichszeichen fehlen?",
    ],
    check: {
      prompt: "Was bedeutet „mindestens 600 g“ als SQL-Vergleich?",
      answer: "tagesration >= 600, denn genau 600 g gehören noch dazu.",
      distractors: [
        "tagesration > 600, denn mehr als 600 g ist immer mindestens 600 g.",
        "tagesration <= 600, denn die Grenze 600 g ist die Untergrenze.",
      ],
      explanation:
        "Mindestens heißt: gleich oder größer. > schließt die Grenze selbst aus, < und <= prüfen in die falsche Richtung.",
      misconception: "„mindestens“ ist dasselbe wie „mehr als“",
    },
  },
  {
    id: "db-rangliste",
    title: "Plätze drei bis fünf",
    subtitle: "ORDER BY, LIMIT, OFFSET, NULL",
    description:
      "Bei der Tierwaage gibt es Urkunden für die Plätze 3 bis 5, geordnet vom leichtesten zum schwersten Tier. Gib name und gewicht der Tiere auf den Plätzen 3, 4 und 5 aus, das leichtere zuerst. Tiere ohne Gewichtsangabe zählen nicht mit. Zwei Tiere wiegen nie gleich viel.",
    concept: "OFFSET, NULL ausschließen",
    difficulty: 5,
    version: 2,
    role: "challenge",
    solution:
      "SELECT name, gewicht FROM tiere WHERE gewicht IS NOT NULL ORDER BY gewicht LIMIT 3 OFFSET 2",
    starter: "SELECT name, gewicht FROM tiere ORDER BY gewicht LIMIT 3",
    hint: "LIMIT schneidet vorn ab. Wie überspringst du die ersten Zeilen?",
    tips: [
      "OFFSET n überspringt die ersten n Zeilen und steht hinter LIMIT. Platz 3 ist die Zeile nach den ersten zwei.",
      "Fehlende Gewichte (NULL) gehören nicht in die Rangliste, stehen beim aufsteigenden Sortieren in SQLite aber vorn. Filtere sie vor dem Sortieren.",
      "Die Reihenfolge der Klauseln: erst WHERE, dann ORDER BY, dann LIMIT mit OFFSET.",
    ],
    check: {
      prompt: "Was liefert LIMIT 3 OFFSET 2 nach dem Sortieren?",
      answer: "Die Zeilen 3, 4 und 5 der sortierten Ergebnisliste.",
      distractors: [
        "Die Zeilen 2, 3 und 4 der sortierten Ergebnisliste.",
        "Die ersten drei Zeilen, nachdem zwei Zeilen gelöscht wurden.",
      ],
      explanation:
        "OFFSET 2 überspringt zwei Zeilen, LIMIT 3 behält dann die nächsten drei. Gelöscht wird nichts, und ohne vorheriges ORDER BY wäre die Reihenfolge nicht festgelegt.",
      misconception: "OFFSET n beginnt bei Zeile n",
    },
  },

  // ---- Kapitel 2: Zählen und Gruppieren
  {
    id: "db-count-null",
    title: "Gewogen oder nicht?",
    subtitle: "COUNT(*) und COUNT(spalte)",
    description:
      "Die Tierärztin will wissen, bei wie vielen Tieren das Gewicht bekannt ist. Gib in einer Zeile aus: die Anzahl aller Tiere und die Anzahl der Tiere mit bekanntem Gewicht, in dieser Reihenfolge (Spaltennamen frei wählbar).",
    concept: "COUNT und NULL",
    difficulty: 2,
    version: 2,
    solution: "SELECT COUNT(*) AS alle, COUNT(gewicht) AS gewogen FROM tiere",
    starter: "SELECT COUNT(*) AS alle FROM tiere",
    hint: "COUNT(*) zählt Zeilen. Was zählt COUNT(spalte)?",
    tips: [
      "Probiere COUNT(*) und COUNT(gewicht) nebeneinander aus und vergleiche die Zahlen.",
      "COUNT(gewicht) überspringt Zeilen, in denen gewicht fehlt (NULL).",
      "Schreibe beide Zählungen hinter SELECT, durch ein Komma getrennt.",
    ],
    check: {
      prompt: "Warum können COUNT(*) und COUNT(gewicht) verschieden sein?",
      answer:
        "COUNT(gewicht) zählt nur Zeilen, in denen gewicht nicht NULL ist.",
      distractors: [
        "COUNT(gewicht) addiert alle Gewichte, COUNT(*) zählt die Tiere.",
        "COUNT(*) zählt nur Zeilen, in denen alle Spalten gefüllt sind.",
      ],
      explanation:
        "COUNT(*) zählt alle Zeilen der Gruppe. COUNT(spalte) zählt die Zeilen, in denen die Spalte einen Wert hat. Addieren würde SUM.",
      misconception: "COUNT(spalte) und COUNT(*) sind immer gleich",
    },
  },
  {
    id: "db-gruppe-avg",
    title: "Ration je Art",
    subtitle: "AVG mit GROUP BY",
    description:
      "Der Futtereinkauf will pro Tierart planen. Gib aus tiere die art und die durchschnittliche Tagesration dieser Art aus (Spaltenname des Durchschnitts frei wählbar).",
    concept: "Aggregat je Gruppe",
    difficulty: 3,
    version: 2,
    solution: "SELECT art, AVG(tagesration) AS schnitt FROM tiere GROUP BY art",
    starter: "SELECT art, AVG(tagesration) AS schnitt FROM tiere",
    hint: "Soll der Durchschnitt für die ganze Tabelle oder für jede Art einzeln gelten?",
    tips: [
      "Eine Gruppe besteht aus allen Zeilen mit demselben Wert in einer Spalte. Nach welcher Spalte sollen die Zeilen zusammengefasst werden?",
      "Die Spalte, nach der du gruppierst, darf neben dem Aggregat in SELECT stehen.",
      "SELECT art, AVG(tagesration) FROM tiere GROUP BY …",
    ],
    check: {
      prompt:
        "In SELECT art, AVG(tagesration) FROM tiere GROUP BY art: Wofür wird AVG berechnet?",
      answer:
        "Für jede Gruppe gleicher Arten einzeln, mit einem Ergebnis je Art.",
      distractors: [
        "Für die ganze Tabelle, der Wert wird in jeder Zeile wiederholt.",
        "Für jedes Tier einzeln, GROUP BY sortiert nur die Ausgabe.",
      ],
      explanation:
        "GROUP BY fasst Zeilen mit gleichem Wert zu einer Gruppe zusammen. Das Aggregat wird einmal pro Gruppe berechnet, und jede Gruppe liefert eine Ergebniszeile.",
      misconception: "GROUP BY sortiert nur",
    },
  },
  {
    id: "db-gruppe-filter",
    title: "Nachwuchs je Gehege",
    subtitle: "WHERE vor GROUP BY",
    description:
      "Die Leitung zählt den Nachwuchs: Gib für jedes Gehege, in dem Tiere mit Geburtsjahr 2020 oder später leben, die gehege_id und die Anzahl dieser jungen Tiere aus (Spaltenname frei wählbar).",
    concept: "WHERE und GROUP BY zusammen",
    difficulty: 4,
    solution:
      "SELECT gehege_id, COUNT(*) AS jung FROM tiere WHERE geburtsjahr >= 2020 GROUP BY gehege_id",
    starter: "SELECT gehege_id, COUNT(*) AS jung FROM tiere GROUP BY gehege_id",
    hint: "Welche Zeilen sollen überhaupt mitgezählt werden?",
    tips: [
      "Erst die Zeilen auswählen, dann zu Gruppen zusammenfassen.",
      "WHERE steht vor GROUP BY.",
      "WHERE geburtsjahr … GROUP BY …",
    ],
    check: {
      prompt: "In welcher Reihenfolge werden WHERE und GROUP BY ausgewertet?",
      answer:
        "Erst filtert WHERE die Zeilen, dann entstehen aus dem Rest die Gruppen.",
      distractors: [
        "Erst entstehen die Gruppen, dann filtert WHERE ganze Gruppen heraus.",
        "Beide arbeiten gleichzeitig, die Reihenfolge im Text entscheidet nichts.",
      ],
      explanation:
        "Die Reihenfolge der Auswertung ist FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY. WHERE sieht nur einzelne Zeilen, HAVING erst die fertigen Gruppen.",
      misconception: "WHERE filtert nach dem Gruppieren",
    },
  },
  {
    id: "db-count-distinct",
    title: "Vielfalt je Gehege",
    subtitle: "COUNT(DISTINCT …)",
    description:
      "Wie bunt sind die Gehege gemischt? Gib die gehege_id und die Zahl der verschiedenen Tierarten aus, die in diesem Gehege leben (Spaltenname frei wählbar).",
    concept: "COUNT(DISTINCT)",
    difficulty: 4,
    solution:
      "SELECT gehege_id, COUNT(DISTINCT art) AS arten FROM tiere GROUP BY gehege_id",
    starter:
      "SELECT gehege_id, COUNT(art) AS arten FROM tiere GROUP BY gehege_id",
    hint: "Die Abfrage unten zählt Tiere. Gezählt werden sollen die verschiedenen Arten.",
    tips: [
      "COUNT(art) zählt jede Zeile, in der art gefüllt ist, auch Wiederholungen.",
      "DISTINCT steht in der Klammer von COUNT.",
      "SELECT gehege_id, COUNT(DISTINCT …) FROM tiere GROUP BY gehege_id",
    ],
    check: {
      prompt: "Was zählt COUNT(DISTINCT art) in einer Gruppe?",
      answer: "Die verschiedenen Werte von art, jeder nur einmal.",
      distractors: [
        "Alle Zeilen der Gruppe, in denen art nicht NULL ist.",
        "Nur die Arten, die in keiner anderen Gruppe vorkommen.",
      ],
      explanation:
        "DISTINCT entfernt vor dem Zählen die Wiederholungen. Ein Gehege mit fünf Uhus ergibt so 1, ein Gehege mit einem Gast einer anderen Art ergibt 2.",
      misconception: "COUNT(DISTINCT x) zählt alle Zeilen",
    },
  },
  {
    id: "db-tage-menge",
    title: "Futter je Tag",
    subtitle: "SUM, GROUP BY, ORDER BY",
    description:
      "Aus fuetterungen(id, tier_id, pfleger_id, datum, futter, menge_g) soll die Futtermenge je Tag hervorgehen: das datum und die Summe von menge_g, der Tag mit dem höchsten Futterverbrauch zuerst (Spaltenname der Summe frei wählbar).",
    concept: "Aggregat auf anderer Tabelle",
    difficulty: 4,
    role: "transfer",
    solution:
      "SELECT datum, SUM(menge_g) AS menge FROM fuetterungen GROUP BY datum ORDER BY SUM(menge_g) DESC",
    starter: "SELECT datum, SUM(menge_g) AS menge FROM fuetterungen",
    hint: "Gruppiere, dann sortiere die Gruppen nach ihrer Summe.",
    tips: [
      "Jeder Tag bildet eine Gruppe.",
      "ORDER BY steht ganz am Ende der Abfrage und darf auch ein Aggregat sortieren. Absteigend heißt DESC.",
      "GROUP BY … ORDER BY SUM(…) …",
    ],
    check: {
      prompt:
        "Was liefert SUM(menge_g), wenn in einer Gruppe alle Mengen NULL sind?",
      answer: "NULL; es gibt keinen Wert, der in die Summe eingeht.",
      distractors: [
        "Die Zahl 0, denn es wird nichts zur Summe addiert.",
        "Eine Fehlermeldung; fehlende Werte lassen sich nicht summieren.",
      ],
      explanation:
        "Aggregate überspringen NULL. Bleibt kein Wert übrig, ist das Ergebnis von SUM, AVG, MIN und MAX selbst NULL. Nur COUNT liefert dann 0.",
      misconception: "SUM über lauter NULL ergibt 0",
    },
  },
  {
    id: "db-dienste-mehrfach",
    title: "Pfleger mit mehreren Diensten",
    subtitle: "HAVING auf dienste",
    description:
      "Wer ist unter der Woche überlastet? Zähle in dienste(id, pfleger_id, gehege_id, wochentag) nur die Dienste von Montag bis Freitag, also ohne 'Sa' und 'So'. Gib pfleger_id und Zahl der Dienste für alle Pfleger aus, die so auf mindestens zwei kommen (Spaltenname frei wählbar).",
    concept: "GROUP BY mit HAVING",
    difficulty: 4,
    role: "transfer",
    solution:
      "SELECT pfleger_id, COUNT(*) AS dienste FROM dienste WHERE wochentag <> 'Sa' AND wochentag <> 'So' GROUP BY pfleger_id HAVING COUNT(*) >= 2",
    starter:
      "SELECT pfleger_id, COUNT(*) AS dienste FROM dienste GROUP BY pfleger_id",
    hint: "Die Bedingung betrifft die Anzahl, also die Gruppe und nicht die einzelne Zeile.",
    tips: [
      "Es gibt zwei Bedingungen: eine an jeden einzelnen Dienst und eine an die Anzahl je Pfleger.",
      "WHERE prüft die Zeilen vor dem Gruppieren, HAVING die fertigen Gruppen danach.",
      "WHERE wochentag <> 'Sa' AND … GROUP BY pfleger_id HAVING COUNT(*) …",
    ],
    check: {
      prompt: "Warum steht die Bedingung COUNT(*) >= 2 nicht hinter WHERE?",
      answer: "WHERE prüft einzelne Zeilen, die Anzahl kennt erst die Gruppe.",
      distractors: [
        "WHERE darf nur Texte vergleichen, keine Zahlen.",
        "WHERE steht grundsätzlich nur in Abfragen mit einem JOIN.",
      ],
      explanation:
        "WHERE wird ausgewertet, bevor Gruppen entstehen. Eine Bedingung an COUNT, SUM oder AVG gehört deshalb hinter GROUP BY in HAVING.",
      misconception: "Aggregate dürfen in WHERE stehen",
    },
  },
  {
    id: "db-bilanz",
    title: "Lücken in der Waage",
    subtitle: "Aggregate verrechnen, HAVING",
    description:
      "Die Tierärztin will wissen, in welchen Gehegen noch Tiere gewogen werden müssen. Gib für jedes Gehege, in dem bei mindestens einem Tier das Gewicht fehlt, die gehege_id, die Zahl aller Tiere und die Zahl der Tiere ohne Gewicht aus (Spaltennamen frei wählbar).",
    concept: "COUNT(*) − COUNT(spalte), HAVING",
    difficulty: 5,
    role: "challenge",
    solution:
      "SELECT gehege_id, COUNT(*) AS tiere, COUNT(*) - COUNT(gewicht) AS ungewogen FROM tiere GROUP BY gehege_id HAVING COUNT(*) > COUNT(gewicht)",
    starter:
      "SELECT gehege_id, COUNT(*) AS tiere FROM tiere GROUP BY gehege_id",
    hint: "Ein Aggregat zählt alle Tiere, ein anderes nur die mit Gewicht.",
    tips: [
      "Die Zahl der Tiere ohne Gewicht ist die Differenz zweier Zählungen.",
      "Mit Aggregaten darf man rechnen, auch in HAVING.",
      "Dritte Spalte: COUNT(*) - COUNT(…). In HAVING vergleichst du COUNT(*) mit COUNT(…).",
    ],
    check: {
      prompt:
        "Du filterst stattdessen mit WHERE gewicht IS NULL und zählst dann. Was geht dabei verloren?",
      answer: "Die Zahl aller Tiere je Gehege; gezählt wird nur noch der Rest.",
      distractors: [
        "Die Gehege selbst; sie sind nach dem Filtern nicht mehr gruppierbar.",
        "Nichts, beide Wege liefern in jeder Spalte dieselben Zahlen.",
      ],
      explanation:
        "WHERE entfernt zuerst alle Zeilen mit bekanntem Gewicht. Danach lässt sich nur noch zählen, wie viele ohne Gewicht übrig sind. Die Gesamtzahl je Gehege kennt erst die Gruppe vor dem Filtern.",
      misconception: "WHERE statt Aggregat verrechnen verliert nichts",
    },
  },

  // ---- Kapitel 3: Tabellen verknüpfen
  {
    id: "db-kreuzprodukt",
    title: "Alle Kombinationen",
    subtitle: "Kreuzprodukt",
    description:
      "Die Leitung will, dass jeder Pfleger einmal in jedem Gehege hospitiert (zuschaut). Gib jede Kombination in einer eigenen Zeile aus, erst den Namen des Pflegers, dann den Namen des Geheges. Nutze die Tabellen pfleger und gehege.",
    concept: "Kreuzprodukt (CROSS JOIN)",
    difficulty: 3,
    version: 2,
    solution: "SELECT pfleger.name AS pfleger, gehege.name AS gehege FROM pfleger CROSS JOIN gehege",
    starter: "SELECT pfleger.name, gehege.name FROM pfleger",
    hint: "Zwischen den Tabellen gibt es keine Bedingung: Jede Zeile trifft jede Zeile.",
    tips: [
      "Beide Tabellen haben eine Spalte name. Mit tabelle.spalte (z. B. pfleger.name) sagst du, welche gemeint ist.",
      "CROSS JOIN verbindet ohne ON alle Zeilen der einen mit allen Zeilen der anderen Tabelle.",
      "Erst die beiden Namen hinter SELECT, dann die beiden Tabellen hinter FROM.",
    ],
    check: {
      prompt:
        "Angenommen, pfleger hat 6 Zeilen und gehege 5 Zeilen. Wie viele Zeilen hat das Kreuzprodukt?",
      answer: "30; jede Zeile der einen Tabelle trifft jede der anderen.",
      distractors: [
        "11; die Zeilen beider Tabellen stehen untereinander.",
        "6; es bleiben nur Zeilen mit gleicher Nummer übrig.",
      ],
      explanation:
        "Das Kreuzprodukt kombiniert jede Zeile der ersten mit jeder Zeile der zweiten Tabelle: 6 · 5 = 30. Ein JOIN mit ON ist ein Kreuzprodukt, aus dem nur die passenden Paare behalten werden.",
      misconception: "Das Kreuzprodukt hängt Tabellen aneinander",
    },
  },
  {
    id: "db-verbund-gehege",
    title: "Tiere im Wasser",
    subtitle: "JOIN mit WHERE",
    description:
      "Für die Wassertour braucht die Führung eine Liste: Name des Tiers und Name seines Geheges für alle Tiere, deren Gehege vom typ 'Wasser' ist (Tabellen tiere und gehege). Der Spaltenname des Geheges ist frei wählbar.",
    concept: "JOIN und WHERE kombinieren",
    difficulty: 4,
    solution:
      "SELECT tiere.name, gehege.name AS gehege FROM tiere JOIN gehege ON tiere.gehege_id = gehege.id WHERE gehege.typ = 'Wasser'",
    starter: "SELECT tiere.name, gehege.name FROM tiere JOIN gehege ON ...",
    hint: "Erst verbinden, dann filtern: Die Spalte typ gibt es nur in gehege.",
    tips: [
      "tiere.gehege_id verweist auf gehege.id.",
      "WHERE steht hinter dem JOIN und darf Spalten beider Tabellen verwenden.",
      "FROM tiere JOIN gehege ON tiere.gehege_id = … WHERE gehege.typ = …",
    ],
    check: {
      prompt: "Warum steht tiere.name statt name vor dem Komma?",
      answer:
        "Beide Tabellen haben eine Spalte name, tiere.name macht sie eindeutig.",
      distractors: [
        "Ohne den Tabellennamen findet SQL die Spalte nie, auch nicht, wenn sie eindeutig ist.",
        "Der Tabellenname sortiert die Ausgabe zuerst nach den Zeilen dieser Tabelle.",
      ],
      explanation:
        "Gibt es eine Spaltenbezeichnung in mehreren Tabellen, fragt SQL nach: Welche ist gemeint? Mit Tabelle.Spalte ist es eindeutig. Sonst ist der Tabellenname nicht nötig.",
      misconception: "Der Tabellenname vor der Spalte ist immer Pflicht",
    },
  },
  {
    id: "db-verbund-gruppe",
    title: "Tiere je Gehege mit Namen",
    subtitle: "JOIN mit GROUP BY",
    description:
      "In der Gehegestatistik stehen bisher nur Nummern. Gib den Namen jedes Geheges (name aus gehege) und die Zahl der Tiere darin aus. Gehege ohne Tiere stehen nicht in der Liste (Spaltennamen frei wählbar).",
    concept: "JOIN mit GROUP BY",
    difficulty: 4,
    version: 2,
    solution:
      "SELECT g.name AS gehege, COUNT(*) AS anzahl FROM gehege AS g JOIN tiere AS t ON t.gehege_id = g.id GROUP BY g.name",
    starter:
      "SELECT gehege_id, COUNT(*) AS anzahl FROM tiere GROUP BY gehege_id",
    hint: "Der Name steht in gehege, die Tiere in tiere. Verbinde, dann gruppiere.",
    tips: [
      "Erst entsteht der Verbund, dann werden seine Zeilen gruppiert.",
      "Gruppiere nach der Spalte, die du ausgibst.",
      "Verbinde gehege mit tiere über gehege_id und id, dann gruppiere nach dem Namen des Geheges.",
    ],
    check: {
      prompt:
        "Wie viele Zeilen hat der Verbund tiere JOIN gehege (vor dem Gruppieren)?",
      answer: "So viele wie tiere, denn jedes Tier hat genau ein Gehege.",
      distractors: [
        "So viele wie gehege, denn jedes Gehege erscheint einmal.",
        "So viele wie tiere mal gehege, denn alle Paare werden gebildet.",
      ],
      explanation:
        "Jedes Tier findet über den Fremdschlüssel genau einen Partner in gehege. Die Zeilenzahl des Verbunds entspricht daher der Seite mit dem Fremdschlüssel. Erst GROUP BY fasst sie je Gehege zusammen.",
      misconception: "Ein Verbund bildet immer alle Paare",
    },
  },
  {
    id: "db-links",
    title: "Tiere ohne Paten",
    subtitle: "LEFT JOIN … IS NULL",
    description:
      "Die Werbeabteilung sucht Tiere, die noch keinen Paten haben, um sie neu zu bewerben. Gib name und art aller Tiere aus, für die es in patenschaften(id, pate, adresse, tier_id, betrag) keine Zeile gibt.",
    concept: "LEFT JOIN",
    difficulty: 5,
    version: 2,
    solution:
      "SELECT t.name, t.art FROM tiere AS t LEFT JOIN patenschaften AS p ON p.tier_id = t.id WHERE p.id IS NULL",
    starter:
      "SELECT t.name, t.art, p.pate FROM tiere AS t LEFT JOIN patenschaften AS p ON p.tier_id = t.id",
    hint: "Ein LEFT JOIN behält jedes Tier. Woran erkennst du, dass kein Pate gefunden wurde?",
    tips: [
      "Hänge patenschaften mit einem LEFT JOIN an tiere an (er behält jedes Tier) und schau dir die Zeilen an: Wo steht NULL?",
      "Ein Tier ohne Pate hat in allen Spalten von patenschaften NULL.",
      "Gib patenschaften mit AS p einen Kurznamen und prüfe in WHERE die Spalte p.id auf NULL.",
    ],
    check: {
      prompt:
        "Was steht nach dem LEFT JOIN in den Spalten von patenschaften bei einem Tier ohne Paten?",
      answer: "NULL in allen Spalten, das Tier bleibt aber im Ergebnis.",
      distractors: [
        "Nichts, das Tier fällt aus dem Ergebnis heraus.",
        "0 in den Zahlenspalten und ein leerer Text in den übrigen.",
      ],
      explanation:
        "Ein LEFT JOIN behält jede Zeile der linken Tabelle. Findet sich kein Partner, werden die Spalten der rechten Tabelle mit NULL gefüllt. Ein normaler JOIN würde das Tier weglassen.",
      misconception: "LEFT JOIN lässt Zeilen ohne Partner weg",
    },
  },
  {
    id: "db-selbstverbund",
    title: "Wer teilt sich ein Gehege?",
    subtitle: "Verbund einer Tabelle mit sich selbst",
    description:
      "In einem Gehege leben Tiere verschiedener Arten zusammen. Die Leitung will alle Paare solcher Mitbewohner sehen: Tiere im selben Gehege mit verschiedener art. Gib name und name des zweiten Tiers aus (Tabelle tiere), jedes Paar nur einmal und kein Tier mit sich selbst.",
    concept: "Selbstverbund",
    difficulty: 5,
    version: 2,
    role: "transfer",
    solution:
      "SELECT a.name AS tier1, b.name AS tier2 FROM tiere AS a JOIN tiere AS b ON a.gehege_id = b.gehege_id AND a.id < b.id WHERE a.art <> b.art",
    starter: "SELECT a.name, b.name FROM tiere AS a JOIN tiere AS b ON ...",
    hint: "Du brauchst tiere zweimal, mit zwei verschiedenen Kurznamen.",
    tips: [
      "Schreibe tiere zweimal hinter FROM, mit zwei verschiedenen Kurznamen (AS a, AS b): So hast du zwei Kopien derselben Tabelle.",
      "Zwei Tiere gehören zusammen, wenn sie dieselbe gehege_id haben. Die Arten müssen sich unterscheiden.",
      "Eine Bedingung auf den ids der beiden Tiere (kleiner als) sorgt dafür, dass jedes Paar nur einmal vorkommt und kein Tier mit sich selbst.",
    ],
    check: {
      prompt: "Warum steht a.id < b.id in der ON-Bedingung?",
      answer:
        "Kein Tier paart sich mit sich selbst, jedes Paar kommt einmal vor.",
      distractors: [
        "Das ältere Tier steht dadurch in jedem Paar links vom jüngeren.",
        "Nur Tiere aus verschiedenen Gehegen werden dadurch miteinander verbunden.",
      ],
      explanation:
        "Ohne diese Bedingung gäbe es Paare wie (Anton, Anton) und beide Reihenfolgen (A, B) und (B, A). a.id < b.id lässt genau eine Reihenfolge je Paar übrig.",
      misconception: "Ein Selbstverbund liefert jedes Paar nur einmal",
    },
  },
  {
    id: "db-patenliste",
    title: "Patenliste für den Jahresbericht",
    subtitle: "Verbund über drei Tabellen",
    description:
      "Der Jahresbericht nennt zu jeder Patenschaft den Paten, den Namen des Tiers und den Namen seines Geheges. Aus patenschaften, tiere und gehege sollen pate, Tiername und Gehegename erscheinen (Spaltennamen frei wählbar).",
    concept: "Verbund über eine Fremdschlüsselkette",
    difficulty: 5,
    version: 2,
    role: "transfer",
    solution:
      "SELECT p.pate, t.name AS tier, g.name AS gehege FROM patenschaften AS p JOIN tiere AS t ON p.tier_id = t.id JOIN gehege AS g ON t.gehege_id = g.id",
    hint: "patenschaften hat keinen Fremdschlüssel auf gehege. Wie kommst du trotzdem dorthin?",
    tips: [
      "Verfolge die Fremdschlüssel: patenschaften.tier_id zeigt auf tiere, tiere.gehege_id zeigt auf gehege.",
      "Der zweite JOIN hängt gehege an die schon verbundene Tabelle tiere. Kurznamen (Alias) wie AS t halten die Abfrage kurz.",
      "Zwei JOINs: erst tiere an patenschaften, dann gehege an tiere.",
    ],
    check: {
      prompt: "Wie führt der Weg von patenschaften zu gehege?",
      answer: "Über tiere: tier_id zeigt auf tiere, gehege_id auf gehege.",
      distractors: [
        "Direkt über die Spalte id, die beide Tabellen besitzen.",
        "Gar nicht, die beiden Tabellen sind nicht verbindbar.",
      ],
      explanation:
        "Verbunden wird immer Fremdschlüssel mit Primärschlüssel. Fehlt der direkte Verweis, folgt man der Kette über eine dritte Tabelle. Zwei Spalten mit gleichem Namen id bedeuten dagegen nichts.",
      misconception: "Gleich benannte Spalten verbinden Tabellen",
    },
  },

  // ---- Kapitel 4: Vom Modell zur Tabelle
  {
    id: "db-modell-1n",
    title: "Gehege und ihre Tiere",
    subtitle: "ER-Diagramm lesen: Kardinalitäten",
    description:
      "Das ER-Modell zeigt, wie die Tabellen zusammenhängen: Lies ab, wie viele Tiere zu einem Gehege gehören können und welche Spalte beide verbindet. Gib den Namen jedes Geheges und die Zahl seiner Tiere aus, nur bei mindestens 5 Tieren (Spaltenname frei wählbar).",
    concept: "Kardinalität 1:n lesen und belegen",
    difficulty: 3,
    version: 2,
    solution:
      "SELECT g.name, COUNT(*) AS tiere FROM gehege AS g JOIN tiere AS t ON t.gehege_id = g.id GROUP BY g.name HAVING COUNT(*) >= 5",
    starter:
      "SELECT g.name, COUNT(*) AS tiere FROM gehege AS g JOIN tiere AS t ON t.gehege_id = g.id GROUP BY g.name",
    hint: "Die n-Seite ist die Tabelle mit dem Fremdschlüssel: tiere.gehege_id zeigt auf gehege.id.",
    tips: [
      "Die Seite mit dem n bekommt den Fremdschlüssel: hier tiere.gehege_id.",
      "Verbinde Gehege und Tier über den Fremdschlüssel, gruppiere dann nach dem Gehege.",
      "Die Bedingung an die Gruppen steht in HAVING.",
    ],
    check: {
      prompt:
        "Neuer Fall: Jedes Gehege hat genau eine Futterstelle, und jede Futterstelle gehört zu genau einem Gehege (1:1). Wie setzt du das um?",
      answer:
        "Eine der Tabellen bekommt einen Fremdschlüssel, der in keiner Zeile doppelt vorkommen darf.",
      distractors: [
        "Es muss eine Zwischentabelle geben, denn ohne sie lassen sich 1:1-Beziehungen nicht speichern.",
        "Beide Tabellen wiederholen jeweils alle Spalten der anderen Tabelle in jeder ihrer Zeilen.",
      ],
      explanation:
        "Bei 1:1 genügt ein Fremdschlüssel auf einer Seite. Weil jeder Wert nur einmal vorkommen darf, bleibt es bei höchstens einem Partner. Ohne diese Regel wäre es 1:n.",
      misconception: "Jede Beziehung braucht eine eigene Tabelle",
    },
  },
  {
    id: "db-modell-kandidat",
    title: "Kein Schlüssel",
    subtitle: "Schlüsselkandidaten prüfen",
    description:
      "Ein Praktikant will die Spalte art als Primärschlüssel der Tabelle tiere nehmen. Ein Primärschlüssel muss in jeder Zeile einen eigenen Wert haben. Widerlege das mit einer Abfrage: Gib jede art aus, die in tiere mehrmals vorkommt, mit ihrer Anzahl (Spaltenname frei wählbar).",
    concept: "Primärschlüssel verlangt Eindeutigkeit",
    difficulty: 3,
    version: 2,
    solution:
      "SELECT art, COUNT(*) AS anzahl FROM tiere GROUP BY art HAVING COUNT(*) >= 2",
    hint: "Ein Primärschlüssel darf in keiner Zeile doppelt vorkommen. Suche Werte, die es doch tun.",
    tips: [
      "Gruppiere nach der verdächtigen Spalte.",
      "Ein Wert, der nur einmal vorkommt, spricht nicht gegen den Schlüssel.",
      "Behalte nur Gruppen mit mehr als einer Zeile (HAVING).",
    ],
    check: {
      prompt:
        "Name und Adresse eines Paten stehen nur in patenschaften. Seine letzte Patenschaft wird gelöscht. Was passiert?",
      answer:
        "Name und Adresse des Paten gehen mit der Zeile verloren.",
      distractors: [
        "Der Pate bleibt gespeichert, nur die tier_id wird leer.",
        "Die Adresse steht danach doppelt und kann sich widersprechen.",
      ],
      explanation:
        "Das heißt Löschanomalie: Mit einer Zeile verschwindet mehr, als gelöscht werden sollte. Eine eigene Tabelle für Paten mit eigenem Primärschlüssel verhindert das.",
      misconception: "Beim Löschen einer Zeile geht nur eine Angabe verloren",
    },
  },
  {
    id: "db-modell-nm",
    title: "Pfleger und Gehege: n:m",
    subtitle: "ER-Diagramm lesen: Zwischentabelle dienste",
    description:
      "Ein Pfleger arbeitet in mehreren Gehegen, und in einem Gehege arbeiten mehrere Pfleger (n:m). Die Verbindung steht in der Zwischentabelle dienste. Gib den Namen jedes Pflegers (aus pfleger) und die Zahl der verschiedenen Gehege aus, in denen er Dienst hat, nur bei mindestens zwei Gehegen (Spaltenname frei wählbar).",
    concept: "n:m und Zwischentabelle",
    difficulty: 4,
    version: 2,
    solution:
      "SELECT p.name, COUNT(DISTINCT d.gehege_id) AS gehege FROM pfleger AS p JOIN dienste AS d ON d.pfleger_id = p.id GROUP BY p.name HAVING COUNT(DISTINCT d.gehege_id) >= 2",
    starter:
      "SELECT p.name, COUNT(DISTINCT d.gehege_id) AS gehege FROM pfleger AS p JOIN dienste AS d ON d.pfleger_id = p.id GROUP BY p.name",
    hint: "Jede Zeile in dienste ist ein Pfleger-Gehege-Paar. Ein Pfleger kann mehrere Dienste im selben Gehege haben.",
    tips: [
      "Zähle je Pfleger die verschiedenen Gehege, nicht die Zeilen von dienste.",
      "COUNT(DISTINCT spalte) zählt jeden Wert nur einmal.",
      "Die Bedingung an die Gruppen steht in HAVING, gezählt wird dieselbe Spalte wie in SELECT.",
    ],
    check: {
      prompt:
        "Warum steht nicht einfach „Otterbach, Uhuturm“ als Liste in einer Spalte von pfleger?",
      answer:
        "Werte müssen unteilbar sein (1. Normalform); n:m braucht eine Zwischentabelle.",
      distractors: [
        "SQL erlaubt in einer Spalte pro Zeile höchstens ein einziges Wort als Text.",
        "Eine Liste spart Platz, lässt sich aber nicht mehr ausdrucken oder sortieren.",
      ],
      explanation:
        "In jeder Zelle steht genau ein unteilbarer (atomarer) Wert, das ist die 1. Normalform. Für viele Partner auf beiden Seiten legt man eine Tabelle an, deren Zeilen die Paare sind, mit je einem Fremdschlüssel auf beide Seiten.",
      misconception: "n:m braucht keine eigene Tabelle",
    },
  },
  {
    id: "db-er-schluessel",
    title: "Vom Diagramm zum Schema",
    subtitle: "n:m umsetzen, Schlüssel der Zwischentabelle",
    description:
      "In dienste(id, pfleger_id, gehege_id, wochentag) hat jeder Dienst eine eigene id. Ein Kollege meint, das Paar (pfleger_id, gehege_id) genüge als Primärschlüssel, also als eindeutige Kennzeichnung jeder Zeile. Widerlege das: Gib pfleger_id, gehege_id und die Zahl der Dienste für alle Paare aus, die mehrmals vorkommen (Spaltenname frei wählbar).",
    concept: "ER-Modell in Schema umsetzen, Schlüssel prüfen",
    difficulty: 4,
    version: 2,
    solution:
      "SELECT pfleger_id, gehege_id, COUNT(*) AS dienste FROM dienste GROUP BY pfleger_id, gehege_id HAVING COUNT(*) > 1",
    starter:
      "SELECT pfleger_id, gehege_id, COUNT(*) AS dienste FROM dienste GROUP BY pfleger_id, gehege_id",
    hint: "Ein Primärschlüssel muss jede Zeile eindeutig bestimmen. Suche Paare, die mehrmals vorkommen.",
    tips: [
      "Gruppiere nach beiden Fremdschlüsseln gleichzeitig.",
      "Ein Paar, das nur einmal vorkommt, spricht nicht gegen den Schlüssel.",
      "Behalte nur Gruppen mit mehr als einer Zeile (HAVING).",
    ],
    check: {
      prompt:
        "Neuer Fall im ER-Diagramm: Ein Gehege hat viele Futterautomaten, jeder Automat steht in genau einem Gehege. Wo steht der Fremdschlüssel?",
      answer:
        "In der Tabelle der Automaten, als Spalte gehege_id.",
      distractors: [
        "In der Tabelle gehege, als Spalte automat_id.",
        "In einer Zwischentabelle mit beiden Nummern.",
      ],
      explanation:
        "Bei 1:n steht der Fremdschlüssel auf der n-Seite: Jeder Automat merkt sich sein Gehege. Eine Zwischentabelle wie dienste braucht erst eine n:m-Beziehung.",
      misconception: "Der Fremdschlüssel steht auf der 1-Seite",
    },
  },
  {
    id: "db-anomalie",
    title: "Die doppelte Adresse",
    subtitle: "Änderungsanomalie aufdecken",
    description:
      "Änderungsanomalie: In patenschaften(id, pate, adresse, tier_id, betrag) steht die Adresse bei jeder Patenschaft erneut. Ein Pate ist umgezogen, aber nicht überall geändert. Finde Paten mit mehr als einer Adresse: pate und die Zahl der Adressen (Spaltenname frei wählbar).",
    concept: "Änderungsanomalie",
    difficulty: 5,
    version: 2,
    solution:
      "SELECT pate, COUNT(DISTINCT adresse) AS adressen FROM patenschaften GROUP BY pate HAVING COUNT(DISTINCT adresse) > 1",
    hint: "Zähle je Pate die verschiedenen Adressen.",
    tips: [
      "Gruppiere nach pate.",
      "COUNT(DISTINCT adresse) zählt jede Adresse nur einmal.",
      "Behalte mit HAVING nur Paten, die mehr als eine verschiedene Adresse haben.",
    ],
    check: {
      prompt:
        "Wie vermeidest du, dass sich die Adressen eines Paten widersprechen?",
      answer:
        "Die Adresse einmal in einer eigenen Tabelle speichern und über einen Schlüssel verweisen.",
      distractors: [
        "Die Zeilen nach pate sortieren, dann fällt jeder Widerspruch beim Durchsehen der Tabelle sofort auf.",
        "Die Adresse in jeder Zeile immer gleich schreiben und beim Ändern darauf achten.",
      ],
      explanation:
        "Redundanz führt zu Änderungsanomalien: Wer eine Kopie vergisst, hinterlässt Widersprüche. Besser steht die Adresse einmal in einer eigenen Tabelle. Zwei weitere Anomalien folgen: die Einfüge- und die Löschanomalie.",
      misconception: "Doppelt gespeicherte Daten schaden nicht",
    },
  },
  {
    id: "db-anomalie-einfuegen",
    title: "Das leere Gehege",
    subtitle: "Einfügeanomalie",
    description:
      "Im alten tierbuch(id, tier, gehege_name, gehege_typ, flaeche) steht ein Gehege nur, solange ein Tier darin lebt. Ein neues, noch leeres Gehege steht in gehege, aber nicht im tierbuch (Einfügeanomalie). Gib name, typ und flaeche aus gehege für alle Gehege aus, deren name im tierbuch (Spalte gehege_name) nicht vorkommt.",
    concept: "Einfügeanomalie",
    difficulty: 5,
    version: 2,
    solution:
      "SELECT g.name, g.typ, g.flaeche FROM gehege AS g LEFT JOIN tierbuch AS b ON b.gehege_name = g.name WHERE b.id IS NULL",
    starter:
      "SELECT g.name, g.typ, g.flaeche, b.id FROM gehege AS g LEFT JOIN tierbuch AS b ON b.gehege_name = g.name",
    hint: "Gesucht sind Gehege ohne Partner im tierbuch. Woran erkennst du das nach einem LEFT JOIN?",
    tips: [
      "Verbinde gehege mit tierbuch über den Gehegenamen und schau dir die Zeilen an: Wo bleibt die Seite des tierbuchs leer (NULL)?",
      "Ein LEFT JOIN behält jedes Gehege; ohne Eintrag im tierbuch steht in dessen Spalten NULL.",
      "Prüfe in WHERE mit IS NULL die id aus tierbuch: Sie ist sonst nie leer.",
    ],
    check: {
      prompt:
        "Das einzige Tier eines Geheges wird aus dem tierbuch gelöscht. Was geschieht?",
      answer:
        "Auch Typ und Fläche des Geheges gehen verloren: eine Löschanomalie.",
      distractors: [
        "Das Gehege lässt sich nur mit einem erfundenen Tier neu eintragen: eine Einfügeanomalie.",
        "Die Fläche steht nun mehrfach und kann sich widersprechen: eine Änderungsanomalie.",
      ],
      explanation:
        "Steckt das Gehege nur im tierbuch, braucht es zum Eintragen ein Tier (Einfügeanomalie, die du eben abgefragt hast). Verschwindet sein letztes Tier, verschwinden mit der Zeile auch Typ und Fläche des Geheges (Löschanomalie). Die Änderungsanomalie betrifft doppelt gespeicherte Werte. Eine eigene Tabelle gehege beseitigt alle drei.",
      misconception:
        "Beim Löschen einer Zeile geht nur diese eine Angabe verloren",
    },
  },
  {
    id: "db-modell-2nf",
    title: "Halber Schlüssel",
    subtitle: "2. Normalform: partielle Abhängigkeit",
    description:
      "dienstplan(pfleger_id, gehege_id, wochentag, pfleger_name, gehege_name) ist eine Kopie von dienste mit Namen. Der Pflegername steht in jeder Zeile des Pflegers erneut, hängt aber nur von pfleger_id ab: Das verletzt die 2. Normalform (Regel für sauberen Tabellenaufbau). Gib pfleger_id und die Zahl der verschiedenen Namen aus, nur bei mehr als einem Namen (Spaltenname frei wählbar).",
    concept: "2. Normalform: partielle Abhängigkeit vom Schlüssel",
    difficulty: 5,
    version: 2,
    solution:
      "SELECT pfleger_id, COUNT(DISTINCT pfleger_name) AS namen FROM dienstplan GROUP BY pfleger_id HAVING COUNT(DISTINCT pfleger_name) > 1",
    starter:
      "SELECT pfleger_id, COUNT(DISTINCT pfleger_name) AS namen FROM dienstplan GROUP BY pfleger_id",
    hint: "Zu einer pfleger_id darf es nur einen Namen geben. Zähle je pfleger_id die verschiedenen Namen.",
    tips: [
      "Gruppiere nach pfleger_id. Mehrere Zeilen mit demselben Namen sind in Ordnung.",
      "COUNT(*) zählt Zeilen, COUNT(DISTINCT pfleger_name) zählt die verschiedenen Namen.",
      "Behalte mit HAVING nur Pfleger, die mehr als einen verschiedenen Namen haben.",
    ],
    check: {
      prompt:
        "Welche Attribute von dienstplan hängen nur von einem Teil des Schlüssels ab, und wohin gehören sie?",
      answer:
        "pfleger_name (nur von pfleger_id) in pfleger, gehege_name (nur von gehege_id) in gehege.",
      distractors: [
        "wochentag, da er sich ständig wiederholt; er gehört in eine eigene Tabelle wochentage.",
        "Keines, denn jedes Attribut hängt vom Schlüssel ab und die Tabelle ist in Ordnung.",
      ],
      explanation:
        "Die 2. Normalform verlangt: Jedes Nicht-Schlüssel-Attribut hängt vom ganzen Schlüssel ab, nicht nur von einem Teil. pfleger_name ist durch pfleger_id allein festgelegt, gehege_name durch gehege_id allein. Diese partiellen Abhängigkeiten erzeugen die Kopien und damit Widersprüche. Man lagert sie in pfleger und gehege aus; dienstplan behält nur die Schlüsselspalten (das ist die Tabelle dienste).",
      misconception:
        "Jedes Attribut gehört in die Tabelle, in der es abgefragt wird",
    },
  },
  {
    id: "db-modell-normal",
    title: "Dieselbe Auskunft, einmal gespeichert",
    subtitle: "Normalisierung begründen",
    description:
      "Die Auskunft aus dem tierbuch soll aus den Tabellen tiere und gehege nachgebaut werden, ohne das tierbuch zu benutzen. Gib den Namen des Tiers, den Namen des Geheges sowie typ und flaeche des Geheges aus, so wie sie in gehege stehen (Spaltennamen frei wählbar).",
    concept: "Normalisierung: Auskunft aus getrennten Tabellen",
    difficulty: 5,
    version: 2,
    role: "transfer",
    solution:
      "SELECT t.name AS tier, g.name AS gehege, g.typ, g.flaeche FROM tiere AS t JOIN gehege AS g ON t.gehege_id = g.id",
    starter: "SELECT tier, gehege_name, gehege_typ, flaeche FROM tierbuch",
    hint: "Alles über ein Gehege steht in gehege. tiere verweist nur mit gehege_id darauf.",
    tips: [
      "Die beiden Namen und die Daten des Geheges stammen aus zwei Tabellen.",
      "tiere.gehege_id verweist auf gehege.id.",
      "Verbinde tiere und gehege über diese beiden Spalten.",
    ],
    check: {
      prompt:
        "Was gewinnst du, wenn Gehegedaten nur in gehege stehen und tiere per gehege_id verweist?",
      answer: "Eine Änderung der Fläche betrifft genau eine Zeile.",
      distractors: [
        "Jede Abfrage wird schneller, weil kein JOIN mehr nötig ist.",
        "Die Tabelle tiere braucht dann keinen Primärschlüssel.",
      ],
      explanation:
        "Jede Tatsache wird einmal gespeichert, Widersprüche sind damit ausgeschlossen (Normalisierung, hier bis zur 3. Normalform). Der Preis: Abfragen über beide Tabellen brauchen einen JOIN. Primärschlüssel brauchen weiterhin alle Tabellen.",
      misconception: "Normalisierung macht jede Abfrage schneller",
    },
  },
  {
    id: "db-modell-betreuung",
    title: "Wer betreut wie viele Tiere?",
    subtitle: "ER-Diagramm lesen: n:m mit Attributen",
    description:
      "Im ER-Modell sind Pfleger und Tier durch füttert verbunden (n:m). Die Tabelle fuetterungen speichert diese Verbindung mit datum, futter und menge_g. Gib für jeden Pfleger, der mindestens einmal gefüttert hat, den Namen und die Zahl der verschiedenen Tiere aus (Spaltenname frei wählbar).",
    concept: "n:m über Zwischentabelle auswerten",
    difficulty: 4,
    version: 2,
    role: "transfer",
    solution:
      "SELECT p.name, COUNT(DISTINCT f.tier_id) AS tiere FROM pfleger AS p JOIN fuetterungen AS f ON f.pfleger_id = p.id GROUP BY p.name",
    hint: "Ein Tier kann mehrfach vom selben Pfleger gefüttert worden sein. Wie zählst du es nur einmal?",
    tips: [
      "Verbinde pfleger mit fuetterungen und gruppiere nach dem Pfleger.",
      "COUNT(*) würde Fütterungen zählen, nicht Tiere.",
      "Zähle je Pfleger die verschiedenen Tiere, nicht die Fütterungen.",
    ],
    check: {
      prompt:
        "Im Diagramm trägt die Beziehung füttert die Attribute datum, futter und menge_g. Wo stehen sie im Schema?",
      answer:
        "In der Zwischentabelle fuetterungen, denn sie beschreiben die Beziehung selbst.",
      distractors: [
        "In der Tabelle tiere, denn jedes Tier hat immer ein ganz bestimmtes Futter.",
        "In der Tabelle pfleger, weil der Pfleger Datum und Menge selbst festlegt.",
      ],
      explanation:
        "Jede Zeile von fuetterungen verbindet ein Tier mit einem Pfleger und beschreibt die Beziehung selbst mit datum, futter und menge_g. Solche Eigenschaften der Beziehung gehören in die Zwischentabelle, nicht in eine der beiden Entitäten.",
      misconception: "Zwischentabellen haben keine eigenen Attribute",
    },
  },
  {
    id: "db-modell-vergleich",
    title: "Kopie gegen Original",
    subtitle: "Abweichung zwischen Kopie und Quelle finden",
    description:
      "Die Tabelle tierbuch(id, tier, gehege_name, gehege_typ, flaeche) enthält die Fläche jedes Geheges als Kopie. Verbinde tierbuch mit gehege über den Gehegenamen. Gib id und tier aus tierbuch aus, dazu beide Flächen (die aus tierbuch und die aus gehege), aber nur, wenn sie sich unterscheiden (Spaltennamen frei wählbar).",
    concept: "Redundanz prüfen: Kopie gegen Original",
    difficulty: 5,
    version: 2,
    role: "challenge",
    solution:
      "SELECT b.id, b.tier, b.flaeche AS im_buch, g.flaeche AS im_gehege FROM tierbuch AS b JOIN gehege AS g ON b.gehege_name = g.name WHERE b.flaeche <> g.flaeche",
    starter:
      "SELECT b.id, b.tier, b.flaeche FROM tierbuch AS b JOIN gehege AS g ON ...",
    hint: "Es gibt keinen Fremdschlüssel. Welche Spalten enthalten denselben Gehegenamen?",
    tips: [
      "Verbinde über gehege_name aus tierbuch und name aus gehege.",
      "Zwei Spalten mit gleichem Namen flaeche brauchen unterschiedliche Kurznamen davor.",
      "Hinter ON stehen die beiden Namen, in WHERE vergleichst du die beiden Flächen auf ungleich.",
    ],
    check: {
      prompt: "Wovon hängt gehege_typ in tierbuch eigentlich ab?",
      answer:
        "Vom Gehege (gehege_name), die Angabe gehört in eine eigene Tabelle.",
      distractors: [
        "Vom Primärschlüssel id, jede einzelne Zeile hat ihren eigenen Typ.",
        "Vom Tier; jedes einzelne Tier bestimmt selbst, welcher Typ gilt.",
      ],
      explanation:
        "Der Typ eines Geheges ist für alle seine Tiere gleich. Er hängt vom Gehege ab, nicht vom Schlüssel id des einzelnen Tiers (eine transitive Abhängigkeit: id → gehege_name → gehege_typ). Solche Angaben legt man in einer eigenen Tabelle ab, das ist die 3. Normalform, und verweist mit einem Fremdschlüssel.",
      misconception: "Alle Spalten hängen vom Primärschlüssel der Zeile ab",
    },
  },
];

const byId = new Map([...existing, ...added].map((s) => [s.id, s]));

/** Kapitel in Lernreihenfolge: id und Rolle (7 Pflicht, 2 Transfer, 1 Challenge). */
type Role = "core" | "transfer" | "challenge";
const chapters: { id: string; items: [string, Role][] }[] = [
  {
    id: "welt-archiv",
    items: [
      ["db-erste-abfrage", "core"],
      ["db-spalten", "core"],
      ["db-filter", "core"],
      ["db-ordnen", "core"],
      ["db-null", "core"],
      ["db-sortieren", "core"],
      ["db-distinct", "core"],
      ["db-und-oder", "core"],
      ["db-muster", "core"],
      ["db-gehege-wasser", "transfer"],
      ["db-fehlersuche-bestellung", "transfer"],
      ["db-rangliste", "challenge"],
    ],
  },
  {
    id: "welt-archiv-gruppen",
    items: [
      ["db-aggregate", "core"],
      ["db-count-null", "core"],
      ["db-zaehlen", "core"],
      ["db-gruppe-avg", "core"],
      ["db-gruppe-filter", "core"],
      ["db-having", "core"],
      ["db-count-distinct", "core"],
      ["db-tage-menge", "transfer"],
      ["db-dienste-mehrfach", "transfer"],
      ["db-bilanz", "challenge"],
    ],
  },
  {
    id: "welt-archiv-verbund",
    items: [
      ["db-schluessel", "core"],
      ["db-kreuzprodukt", "core"],
      ["db-verbund", "core"],
      ["db-verbund-gehege", "core"],
      ["db-verbund-gruppe", "core"],
      ["db-verbund-drei", "core"],
      ["db-links", "core"],
      ["db-selbstverbund", "transfer"],
      ["db-patenliste", "transfer"],
      ["db-detektiv", "challenge"],
    ],
  },
  {
    id: "welt-archiv-modell",
    items: [
      ["db-modell-1n", "core"],
      ["db-modell-kandidat", "core"],
      ["db-modell-nm", "core"],
      ["db-er-schluessel", "core"],
      ["db-anomalie", "core"],
      ["db-modell-2nf", "core"],
      ["db-modell-vergleich", "core"],
      ["db-modell-normal", "transfer"],
      ["db-modell-betreuung", "transfer"],
      ["db-anomalie-einfuegen", "challenge"],
    ],
  },
];

const SEEDS = [
  [101, 3, 17],
  [202, 5, 29],
  [303, 8, 41],
];
/** Seeds hängen an der Position in der Gesamtliste, so bleiben die Startrunden der alten Aufgaben stabil. */
const seedIndex = new Map(
  [...existing, ...added].map((s, i) => [s.id, i] as const),
);

/** Die ersten Aufgaben spielen auf einer kleinen Einstiegstabelle (nur tiere, 4 Spalten, 8 Zeilen). */
const INTRO = new Set(["db-erste-abfrage", "db-spalten", "db-filter"]);

/** Klauseln, die ein Kapitel noch nicht kennt (Engine-unabhängige Prüfung in archiv.ts). */
const GATES: Record<string, Pick<ArchivSetup, "forbidden">> = {
  "welt-archiv": { forbidden: ["JOIN", "GROUP BY", "HAVING"] },
  "welt-archiv-gruppen": { forbidden: ["JOIN"] },
};

/** Zusätzliche Regeln einzelner Aufgaben. */
const EXTRA: Record<string, Partial<ArchivSetup>> = {
  "db-verbund-drei": { anyColumnOrder: true },
  "db-selbstverbund": { unorderedPair: true },
  "db-modell-normal": {
    forbidTable: {
      table: "tierbuch",
      message:
        "Hier soll die Auskunft ohne das tierbuch entstehen. Baue sie aus tiere und gehege nach.",
    },
  },
  "db-anomalie-einfuegen": {
    requireTable: {
      table: "tierbuch",
      message:
        "Die Zeilen passen, aber deine Abfrage schaut nicht ins tierbuch. Prüfe dort mit einem LEFT JOIN, welches Gehege fehlt.",
    },
  },
};

/** Verteilt die richtige Antwort gleichmäßig auf die drei Positionen (Reihenfolge der Distraktoren bleibt). */
function placeAnswer(task: Task, position: number): Task {
  const check = task.check;
  if (!check) return task;
  const right = check.options.find((o) => o.id === check.correct)!;
  const wrong = check.options.filter((o) => o.id !== check.correct);
  const labels = [...wrong.map((o) => o.label)];
  labels.splice(position, 0, right.label);
  return {
    ...task,
    check: {
      ...check,
      options: labels.map((label, i) => ({ id: String(i), label })),
      correct: String(position),
    },
  };
}

function chapterTasks(chapter: (typeof chapters)[number], offset: number) {
  return worldTasks(
    "archiv",
    chapter.id,
    chapter.items.map(([id, role]): WorldTaskSpec => {
      const { solution, ...s } = byId.get(id)!;
      const i = seedIndex.get(id)!;
      return {
        ...s,
        role,
        language: "sql",
        solution,
        available: SQL,
        // Die Welt ist für alle gleich; versteckte Zufallsdatenbanken verhindern fest verdrahtete Antworten.
        requirements: { extraRounds: HIDDEN_ROUNDS[id] ?? 2 },
        setups: rounds(
          solution,
          ...SEEDS[i % SEEDS.length].map((x) => x + i),
        ).map((setup) => ({
          ...setup,
          ...(INTRO.has(id) ? { intro: true } : {}),
          ...GATES[chapter.id],
          ...EXTRA[id],
        })),
      };
    }),
  ).map((task, k) => placeAnswer(task, (offset + k) % 3));
}

export const archivAbfragenTasks = chapterTasks(chapters[0], 0);
export const archivGruppenTasks = chapterTasks(chapters[1], 10);
export const archivVerbundTasks = chapterTasks(chapters[2], 20);
export const archivModellTasks = chapterTasks(chapters[3], 30);
export const archivTasks = [
  ...archivAbfragenTasks,
  ...archivGruppenTasks,
  ...archivVerbundTasks,
  ...archivModellTasks,
];
