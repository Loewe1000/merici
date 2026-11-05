// Nur Entwicklung (#/dev/galerie): BISHERIGE Darstellungen aus echten Übungen des Katalogs – je Knotentyp einige Blöcke
// (verschiedene Klassenstufen/Niveaus), fest erzeugt über taskFromSeed. Auswahl: scratchpad-Skript, siehe BESTAND.md.
import { getBlockDef, locateBlock, taskFromSeed, type Level, type Task } from "../content";

/** [Block-ID, Niveau, Seed, Knotentyp, Gruppe] */
type Spec = [blockId: string, level: Level, seed: number, node: string, group?: string];
export interface BestandCard { key: string; name: string; blockId: string; task: Task | null; error?: string }
export interface BestandSection { id: string; title: string; cards: BestandCard[] }

const SPECS: { id: string; title: string; specs: Spec[] }[] = [
  { id: "bestand-graphen", title: "Bestand: Koordinatensystem und Graphen", specs: [
    ["ableitung-aussagen-f-fstrich", 2, 1, "coord", "Funktionsgraph"],
    ["asymptote-verhalten", 1, 1, "coord", "Funktionsgraph"],
    ["efgraph-diskussion-vollstaendig", 3, 1, "coord", "Funktionsgraph"],
    ["ableitung-lokale-aenderungsrate", 2, 1, "coord", "Graph mit Punkten/Asymptoten"],
    ["abschn-ansatz-bedingungen", 1, 1, "coord", "Graph mit Punkten/Asymptoten"],
    ["antiprop-graph", 3, 1, "coord", "Punkte/Koordinaten"],
    ["fktbegriff-wertetabelle", 1, 1, "coord", "Punkte/Koordinaten"],
    ["koord-figur-zeichnen", 2, 1, "coord", "Punkte/Koordinaten"],
    ["ableitung-regel-begruenden", 1, 1, "coord", "Geraden/Steigung/Linienzug"],
    ["bestand-verlauf-zuordnen", 2, 1, "coord", "Geraden/Steigung/Linienzug"],
    ["fktbegriff-graph-pruefen", 3, 1, "coord", "Geraden/Steigung/Linienzug"],
    ["flinhalt-achse-intervall", 1, 1, "coord", "Flächen unter Graphen"],
    ["flinhalt-achse-nullstellen", 2, 1, "coord", "Flächen unter Graphen"],
    ["ableitung-graph-skizzieren", 1, 1, "coord", "Graph ziehen/Regler"],
    ["ausgleich-zeichnen", 2, 1, "coord", "Graph ziehen/Regler"],
    ["ausgleich-linear-erkennen", 1, 1, "coord", "Punktwolke"],
    ["expreg-anpassen", 2, 1, "coord", "Punktwolke"],
    ["achsenspiegelung-koordinaten", 1, 1, "coord", "Vielecke im Koordinatensystem"],
    ["binkenn-histogramm-parameter", 3, 1, "coord", "Vielecke im Koordinatensystem"],
    ["einheitskreis-ablesen", 1, 1, "unitcircle"],
    ["trig-einheitskreis", 3, 1, "unitcircle"],
    ["einheitskreis-gleiche-werte", 1, 1, "unitcircle"],
  ] },
  { id: "bestand-zahlen", title: "Bestand: Zahlenstrahl, Stellenwerttafel, schriftlich rechnen, Uhr, Karte", specs: [
    ["anteil-strecke", 1, 1, "numberline"],
    ["binkum-ereignis-schreibweise", 2, 2, "numberline"],
    ["f6-bruch-zahlenstrahl-eintragen", 3, 1, "numberline"],
    ["rat-add-pfeile", 1, 1, "numberline"],
    ["dezimal-runden-fehler", 3, 1, "placevalue"],
    ["einheit-gemischt", 1, 1, "placevalue"],
    ["dezimal-stellenwerttafel", 2, 1, "placevalue"],
    ["dezimal-runden-stelle", 1, 1, "placevalue"],
    ["dezimal-add-schriftlich", 1, 1, "column"],
    ["schriftl-add-fehler", 2, 1, "column"],
    ["dezimal-add-ziffernluecken", 3, 1, "column"],
    ["schriftl-add-mehrere", 1, 1, "column"],
    ["winkel-uhr", 1, 1, "clock"],
    ["winkel-uhr", 3, 1, "clock"],
    ["massstab-karte-zu-wirklichkeit", 2, 1, "map"],
  ] },
  { id: "bestand-diagramme", title: "Bestand: Diagramme und Tabellen", specs: [
    ["daten-diagramm-ablesen", 1, 1, "bars"],
    ["stat-saeulen-lesen", 2, 1, "bars"],
    ["zgroesse-verteilung-saeulen", 3, 1, "bars"],
    ["diagramm-passend-waehlen", 1, 1, "bars"],
    ["daten-kreisdiagramm-schablone", 1, 1, "pie"],
    ["kreisdiagramm-zeichnen", 1, 1, "pie"],
    ["kreisdiagramm-zeichnen", 2, 1, "pie"],
    ["kreisdiagramm-zeichnen", 3, 1, "pie"],
    ["kreisel-gestalten", 3, 1, "pie"],
    ["zuord-darstellung-wechseln", 3, 1, "pie"],
    ["pgrund-begriffe", 1, 2, "strip"],
    ["streifendiagramm", 2, 1, "strip"],
    ["pveraend-neuer-wert", 1, 1, "strip"],
    ["daten-haeufigkeitstabelle", 1, 1, "tally"],
    ["daten-strichliste-ablesen", 2, 1, "tally"],
    ["daten-urliste-strichliste", 3, 1, "tally"],
    ["klassdat-darstellung-beurteilen", 1, 1, "hist"],
    ["klassdat-flaeche", 2, 1, "hist"],
    ["klassdat-histogramm-zeichnen", 3, 1, "hist"],
    ["boxplot-lesen", 1, 1, "boxplot"],
    ["boxplot-zeichnen", 2, 1, "boxplot"],
    ["boxplot-vergleichen", 3, 1, "boxplot"],
    ["ableitung-sekanten-naeherung", 1, 1, "table"],
    ["antiprop-produkt-pruefen", 2, 1, "table"],
    ["ausgleich-gleichung", 3, 1, "table"],
    ["bruch-add-mauer-quadrat", 1, 1, "table"],
  ] },
  { id: "bestand-geometrie", title: "Bestand: Geometrische Figuren und Kästchengitter", specs: [
    ["achsensym-achsen-anzahl", 2, 1, "figure", "Vieleck"],
    ["aehnlich-seiten-berechnen", 1, 1, "figure", "Vieleck"],
    ["aehnlich-hoehe-messen", 1, 1, "figure", "rechter Winkel/Strecken"],
    ["beweis-gegenbeispiel", 2, 2, "figure", "rechter Winkel/Strecken"],
    ["aehnlichkeitssatz-seiten-zuordnen", 1, 1, "figure", "Winkel"],
    ["basiswinkel-berechnen", 2, 1, "figure", "Winkel"],
    ["bogenmass-bogenlaenge", 1, 1, "figure", "Kreis/Bogen"],
    ["bruchdez-rechenbaum", 2, 1, "figure", "Kreis/Bogen"],
    ["dreieckfl-messen", 1, 1, "figure", "Geodreieck/Winkel zeichnen"],
    ["inkreis-mittelpunkt", 3, 1, "figure", "Geodreieck/Winkel zeichnen"],
    ["extremwert-oberflaeche-koerper", 1, 1, "figure", "Körper (Schrägbild/Netz/Würfel)"],
    ["kegel-begriffe", 2, 1, "figure", "Körper (Schrägbild/Netz/Würfel)"],
    ["trig-koerper", 3, 1, "figure", "Körper (Schrägbild/Netz/Würfel)"],
    ["abbildung-erkennen", 1, 1, "grid"],
    ["aehnlich-erkennen", 2, 1, "grid"],
    ["bruch-anteil-faerben", 3, 1, "grid"],
    ["dreieckfl-gitter", 1, 1, "grid"],
  ] },
  { id: "bestand-stochastik", title: "Bestand: Baumdiagramm, Vierfeldertafel, Glücksrad", specs: [
    ["bayes-gesamtwahrscheinlichkeit", 1, 1, "tree"],
    ["mstufig-fehler", 2, 1, "tree"],
    ["vierfeld-baum-absolut", 3, 1, "tree"],
    ["mstufig-pfadaddition", 2, 1, "tree"],
    ["bayes-posteriori", 3, 1, "fourfold"],
    ["vierfeld-absolut-eintragen", 1, 1, "fourfold"],
    ["bedingt-test-kenngroessen", 2, 1, "fourfold"],
    ["vierfeld-absolut-ergaenzen", 1, 1, "fourfold"],
    ["erwwert-deuten", 2, 1, "wheel"],
    ["kreisel-winkel-wkt", 1, 1, "wheel"],
    ["laplace-summenregel", 3, 1, "wheel"],
    ["mstufig-aeste-beschriften", 1, 1, "wheel"],
  ] },
  { id: "bestand-algebra", title: "Bestand: Formeln, Umformungsketten, Lösungsmenge, Waage, Kreuzzahl", specs: [
    ["ableitung-an-stelle-regeln", 1, 1, "math"],
    ["abschn-funktionswerte", 2, 1, "math"],
    ["bananen-differenzen", 3, 1, "math"],
    ["erweitern-mit-zahl", 1, 1, "math"],
    ["gleichung-brueche", 1, 1, "eqchain"],
    ["wdh-modell-deuten", 2, 1, "eqchain"],
    ["wdh-verhaeltnis-kreuz", 3, 1, "eqchain"],
    ["gleichung-rueckwaerts", 1, 1, "opchain"],
    ["wdh-gleichung-rueckwaerts", 2, 1, "opchain"],
    ["ableitung-f-f-strich-ablesen", 3, 1, "solset"],
    ["bogenmass-gleichung-loesen", 1, 1, "solset"],
    ["lgs-addition-direkt", 2, 1, "solset"],
    ["gleichung-waage", 1, 1, "balance"],
    ["gleichung-waage", 3, 1, "balance"],
    ["rechenspiel-kreuzzahl", 1, 1, "crossnumber"],
    ["rechenspiel-kreuzzahl", 3, 1, "crossnumber"],
  ] },
  { id: "bestand-eingabe", title: "Bestand: Auswahl, Sortieren, Zuordnen, Lückentext", specs: [
    ["ableitung-faktor-summe", 2, 1, "choice"],
    ["abschn-parameter-bestimmen", 3, 1, "choice"],
    ["achsensym-achse-waehlen", 1, 1, "choice"],
    ["ableitung-vorzeichen", 3, 1, "sort"],
    ["aehnlichkeitssatz-begruenden", 2, 1, "sort"],
    ["expreg-schritte-ordnen", 1, 1, "sort"],
    ["ableitung-begriffe-zuordnen", 1, 1, "match"],
    ["begrw-graph-zuordnen", 2, 1, "match"],
    ["bogenmass-paare", 3, 1, "match"],
    ["ableitung-fehler-finden", 2, 1, "text"],
    ["abschn-graph-begriffe", 1, 1, "text"],
    ["achsenspiegelung-punkt", 3, 1, "text"],
  ] },
];

let cache: BestandSection[] | null = null;
/** Abschnitte der Galerie (Aufgaben werden beim ersten Aufruf erzeugt; ein kaputter Block zeigt nur eine Fehlerkarte) */
export function bestandSections(): BestandSection[] {
  if (cache) return cache;
  cache = SPECS.map(({ id, title, specs }) => ({
    id,
    title,
    cards: specs.map(([blockId, level, seed, node, group], index) => {
      const block = getBlockDef(blockId);
      const name = `${locateBlock(blockId)?.block.title ?? blockId} · Niveau ${level} · ${node}${group ? ` (${group})` : ""}`;
      const key = `${id}-${index + 1}`;
      if (!block) return { key, name, blockId, task: null, error: "Block nicht gefunden" };
      try {
        return { key, name, blockId, task: { ...taskFromSeed(block, level, seed), key: "galerie-" + key } };
      } catch (error) {
        return { key, name, blockId, task: null, error: (error as Error).message };
      }
    }),
  }));
  return cache;
}
