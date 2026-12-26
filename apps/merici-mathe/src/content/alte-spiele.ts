// Spiele standen früher als Übungen „spiel-…“ in den Kapiteln. Heute sind Spiele Kurse (src/kurse). Die ids können noch in
// gespeicherten Daten und Links vorkommen: Der Server führt sie als zurückgezogene Übungen (server/blocks.ts), Links auf ein Spiel,
// das ein Kurs geworden ist, führen dorthin (ui/router.ts). Diese ids nie neu vergeben.

/** Kapitel → frühere Übung → Titel */
const JE_KAPITEL: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "kapitel-1": { "spiel-zahlenstrahl-zielschuss": "Zahlenstrahl-Zielschuss", "spiel-groessen-domino": "Einheiten-Domino" },
  "kapitel-2": { "spiel-wer-sagt-20": "Wer sagt 20?", "spiel-rechenpfad": "Rechenpfad" },
  "kapitel-3": { "spiel-faltwerkstatt": "Faltwerkstatt", "spiel-eckenjaeger": "Eckenjäger" },
  "kapitel-4": { "spiel-zaunbauer": "Zaunbauer", "spiel-flaechen-domino": "Inselbauer" },
  "kapitel-5": { "spiel-bauplan-baumeister": "Würfelstadt" },
  "kapitel-6": { "spiel-teilerjagd": "Teilerjagd", "spiel-teiler-bingo": "Teiler-Bingo" },
  "kapitel-7": { "spiel-bruch-memory": "Bruch-Memory" },
  "f6-kapitel-1": { "spiel-bruch-zielschuss": "Bruch-Zielschuss" },
  "f6-kapitel-2": { "spiel-bruch-bingo": "Bruch-Bingo", "spiel-dezimal-domino": "Frachthafen" },
  "f6-kapitel-3": { "spiel-winkel-schaetzmeister": "Winkel-Schätzmeister" },
  "f6-kapitel-4": { "spiel-bruch-labyrinth": "Bruch-Labyrinth", "spiel-zahlenmaschine": "Die Zahlenmaschine" },
  "f6-kapitel-5": { "spiel-mandala-maler": "Mandala-Maler" },
  "f6-kapitel-6": { "spiel-winkel-detektiv": "Winkel-Detektiv" },
  "f6-kapitel-7": { "spiel-kennwert-jaeger": "Kennwert-Jäger" },
  "f7-kapitel-1": { "spiel-zuordnung-memory": "Darstellungs-Memory" },
  "f7-kapitel-2": { "spiel-prozent-bingo": "Schnäppchenjagd" },
  "f7-kapitel-3": { "spiel-rat-nim": "Nim auf dem Zahlenstrahl", "spiel-rat-schiffe": "Schiffe versenken mit vier Quadranten" },
  "f7-kapitel-4": { "spiel-staebe-baukasten": "Stäbe-Baukasten" },
  "f7-kapitel-5": { "spiel-schatzkarte": "Schatzkarten-Rallye", "spiel-konstruktions-werkstatt": "Konstruktions-Werkstatt" },
  "f7-kapitel-6": { "spiel-zufalls-detektiv": "Zufalls-Detektiv" },
  "f7-kapitel-7": { "spiel-waagenmeister": "Waagenmeister" },
  "k8-kapitel-1": { "spiel-gleichung-memory": "Gleichungs-Memory" },
  "k8-kapitel-2": { "spiel-dreiecks-landnahme": "Dreiecks-Landnahme" },
  "k8-kapitel-3": { "spiel-term-domino": "Term-Domino" },
  "k8-kapitel-4": { "spiel-lin-laser": "Laser-Rätsel" },
  "k8-kapitel-5": { "spiel-piratenkarte": "Piratenkarte" },
  "k8-kapitel-6": { "spiel-kugelbahn-prognose": "Kugelbahn-Prognose" },
  "k9-kapitel-1": { "spiel-wurzel-zielschuss": "Wurzel-Zielschuss", "spiel-wurzel-domino": "Wurzel-Domino" },
  "k9-kapitel-2": { "spiel-schraege-quadrate": "Schräge Quadrate" },
  "k9-kapitel-3": { "spiel-par-treffer": "Parabel-Treffer" },
  "k9-kapitel-4": { "spiel-schattenwerfer": "Schattenwerfer" },
  "k9-kapitel-5": { "spiel-funkpeilung": "Funkpeilung" },
  "k10-kapitel-1": { "spiel-kommissar-vierfeld": "Kommissar Vierfeld" },
  "k10-kapitel-2": { "spiel-potenz-duell": "Potenz-Duell" },
  "k10-kapitel-3": { "spiel-exp-algenbluete": "Algenblüte", "spiel-exp-mal-tausend": "Mal-Tausend" },
  "k10-kapitel-4": { "spiel-kreis-rad-rennen": "Rad-Rennen" },
  "k10-kapitel-5": { "spiel-koerper-verpackung": "Verpackungs-Designer" },
  "k10-kapitel-6": { "spiel-per-wellenreiter": "Wellenreiter" },
  "k10-kapitel-7": { "spiel-zahl-zwischen-duell": "Zwischen-Duell", "spiel-zahl-folgenfaenger": "Folgenfänger" },
  "k11-kapitel-1": { "spiel-kennwert-schmiede": "Kennwert-Schmiede" },
  "k11-kapitel-2": { "spiel-fkt-schuetze": "Parameter-Schütze" },
  "k11-kapitel-3": { "spiel-faktor-falle": "Faktor-Falle" },
  "k11-kapitel-4": { "spiel-tangenten-jagd": "Tangenten-Jagd" },
  "k11-kapitel-5": { "spiel-extremwert-werkstatt": "Extremwert-Werkstatt" },
  "k12-kapitel-1": { "spiel-gauss-werkstatt": "Gauß-Werkstatt" },
  "k12-kapitel-2": { "spiel-funktionsbaukasten": "Funktionsbaukasten" },
  "k12-kapitel-3": { "spiel-stausee-manager": "Stausee-Manager" },
  "k12-kapitel-4": { "spiel-scharen-detektiv": "Scharen-Detektiv" },
  "k12-kapitel-5": { "spiel-uboot-jagd": "U-Boot-Jagd", "spiel-kollisionskurs": "Kollisionskurs" },
  "k12-kapitel-6": { "spiel-ebenen-baumeister": "Ebenen-Baumeister" },
  "k12-kapitel-7": { "spiel-lotsen": "Lotsen-Spiel" },
  "k12-kapitel-8": { "spiel-fairness-labor": "Fairness-Labor" },
  "k12-kapitel-9": { "spiel-sigma-wanderung": "Sigma-Wanderung", "spiel-pruefplan": "Prüfplan-Planer" },
  "k12-kapitel-10": { "spiel-glocken-passer": "Glockenkurven-Passer", "spiel-konfidenz-faenger": "Konfidenz-Fänger" },
};

/** frühere Übung → Kurs, der sie ersetzt */
export const KURS_STATT_UEBUNG: Readonly<Record<string, string>> = {
  "spiel-rat-nim": "nim",
  "spiel-rat-schiffe": "schiffe-versenken",
  "spiel-wer-sagt-20": "wer-sagt-20",
  "spiel-teilerjagd": "teilerjagd",
  "spiel-konstruktions-werkstatt": "konstruktions-werkstatt",
  "spiel-zufalls-detektiv": "zufalls-detektiv",
  "spiel-dreiecks-landnahme": "dreiecks-landnahme",
  "spiel-schraege-quadrate": "schraege-quadrate",
  "spiel-exp-mal-tausend": "mal-tausend",
  "spiel-zahl-zwischen-duell": "zwischen-duell",
  "spiel-uboot-jagd": "uboot-jagd",
};

export interface AltesSpiel { id: string; titel: string; kapitel: string }
export const ALTE_SPIELE: readonly AltesSpiel[] = Object.entries(JE_KAPITEL).flatMap(([kapitel, spiele]) =>
  Object.entries(spiele).map(([id, titel]) => ({ id, titel: `${titel} (zurückgezogen)`, kapitel })));

const titel = new Map(ALTE_SPIELE.map((s) => [s.id, s.titel]));
export const alterSpielTitel = (id: string): string | undefined => titel.get(id);
