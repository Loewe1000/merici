// Strombilder (t: "strombild", Klasse 5): Daten der Bilder und ihre Beschreibung als Text (Vorlesehilfe, MCP, Aufgabenprotokoll).
// Rein qualitativ: Spannungsangaben werden nur gezeigt und zugeordnet, nie gerechnet.
import type { StromBild, StromBildContent, StromQuelleArt } from "../types";

/** Stoff für den Leitfähigkeitstester. form bestimmt die Zeichnung, schwach = Lampe glimmt nur schwach (Flüssigkeiten) */
export interface StoffDef { id: string; name: string; leitet: boolean; schwach?: boolean; form: "draht" | "stab" | "folie" | "muenze" | "klammer" | "nagel" | "glas" | "stueck" | "band"; farbe: string }

export const STOFFE: StoffDef[] = [
  { id: "kupfer", name: "Kupferdraht", leitet: true, form: "draht", farbe: "#c8743c" },
  { id: "nagel", name: "Eisennagel", leitet: true, form: "nagel", farbe: "#8d949c" },
  { id: "alufolie", name: "Alufolie", leitet: true, form: "folie", farbe: "#c9ced4" },
  { id: "klammer", name: "Büroklammer", leitet: true, form: "klammer", farbe: "#a9b0b8" },
  { id: "muenze", name: "Münze", leitet: true, form: "muenze", farbe: "#d4a63a" },
  { id: "graphit", name: "Bleistiftmine", leitet: true, form: "stab", farbe: "#3d4046" },
  // Salzwasser leitet deutlich besser als Leitungswasser: Die Lampe leuchtet (Kritik 19.11.2026)
  { id: "salzwasser", name: "Salzwasser", leitet: true, form: "glas", farbe: "#7fb9e0" },
  { id: "leitungswasser", name: "Leitungswasser", leitet: true, schwach: true, form: "glas", farbe: "#a6d0ea" },
  { id: "zitronensaft", name: "Zitronensaft", leitet: true, schwach: true, form: "glas", farbe: "#e8d65a" },
  { id: "plastik", name: "Plastiklineal", leitet: false, form: "stab", farbe: "#59b6a0" },
  { id: "holz", name: "Holzstab", leitet: false, form: "stab", farbe: "#b98a55" },
  { id: "gummi", name: "Gummiband", leitet: false, form: "band", farbe: "#d9695f" },
  { id: "glas", name: "Glasmurmel", leitet: false, form: "muenze", farbe: "#9fd6e8" },
  { id: "papier", name: "trockenes Papier", leitet: false, form: "folie", farbe: "#f1ecdc" },
  { id: "destwasser", name: "destilliertes Wasser", leitet: false, form: "glas", farbe: "#d6ecf7" },
  { id: "zucker", name: "Zucker", leitet: false, form: "stueck", farbe: "#efefef" },
  { id: "oel", name: "Speiseöl", leitet: false, form: "glas", farbe: "#e6c34a" },
  { id: "radierer", name: "Radiergummi", leitet: false, form: "stueck", farbe: "#e68aa0" },
];
export const stoffVon = (id: string): StoffDef | undefined => STOFFE.find((s) => s.id === id);

/** Quellen mit Spannungsangabe (nur zum Ablesen und Zuordnen) */
export const QUELLEN: Record<StromQuelleArt, { name: string; wert: string }> = {
  mignon: { name: "Batterie (Mignonzelle)", wert: "1,5 V" },
  flach: { name: "Flachbatterie", wert: "4,5 V" },
  block: { name: "9-V-Blockbatterie", wert: "9 V" },
  knopf: { name: "Knopfzelle", wert: "3 V" },
  steckdose: { name: "Steckdose", wert: "230 V" },
  dynamo: { name: "Fahrraddynamo", wert: "6 V" },
};

export function strombildText(c: StromBildContent): string {
  const b: StromBild = c.bild;
  switch (b.art) {
    case "tester": return `Leitfähigkeitstester (Bild zum Ausprobieren): Stoffe zwischen die Klemmen legen, die Lampe leuchtet oder nicht. Stoffe: ${b.stoffe.map((id) => stoffVon(id)?.name ?? id).join(", ")}.`;
    case "kreis": return b.modell === "auto" ? "Bild des Autobahnmodells: Autos fahren im Kreis, ein Antrieb schiebt sie an, eine Schranke lässt sich öffnen und schließen." : "Bild des Wassermodells: Wasser fließt im Kreis, eine Pumpe treibt es an, ein Hahn lässt sich öffnen und schließen.";
    case "schalter": return b.typ === "beide" ? "Bild zum Ausprobieren: ein Schalter und ein Taster mit je einer Lampe." : `Bild zum Ausprobieren: ${b.typ === "taster" ? "Taster" : "Schalter"} mit Lampe.`;
    case "sicherung": return "Bild zum Ausprobieren: Steckdosenleiste mit Geräten und eine Schmelzsicherung mit dünnem Draht, der bei zu vielen Geräten durchbrennt.";
    case "quelle": return `Bild: ${QUELLEN[b.quelle].name}${b.wert === false ? "" : `, Angabe ${QUELLEN[b.quelle].wert}`}.`;
    case "foto": return b.aufbau === "lampe" ? `Bild wie ein Foto: eine Glühlampe in der Fassung, eine gelbe Flachbatterie, ein roter Kippschalter (${b.offen ? "offen" : "geschlossen"}) und drei Kabel in Rot, Blau und Schwarz liegen auf dem Tisch.`
      : b.aufbau === "kabel" ? "Bild wie ein Foto: links eine Lampe, rechts die Batterie. Ein kurzes gerades Kabel und ein langes, geschwungenes Kabel verbinden sie."
      : `Bild wie ein Foto: ein Motor mit grauem Gehäuse und drehender Achse, eine Batterie und ein Schalter aus Plastik (${b.offen ? "offen" : "geschlossen"}), mit Kabeln verbunden.`;
    case "klingel": return "Bildfolge der elektrischen Klingel in fünf Bildern: Taster, Batterie, Spule mit Eisenkern, Anker mit Klöppel, Glocke, Feder und Kontakt. Mit Weiter und Zurück gehst du die Bilder durch.";
    case "bauteile": return b.fehlt === undefined ? "Bild eines Stromkreises mit Quelle, Verbraucher, Schalter und Leitung." : "Bild eines unvollständigen Stromkreises: Es zeigt nur die Bauteile, die vorhanden sind.";
    case "wirkung": return b.versuch === "draht" ? "Bild zum Ausprobieren: ein dünner und ein dicker Draht im selben Stromkreis. Nach dem Einschalten glüht der dünne Draht, der dicke bleibt kalt."
      : `Bild zum Ausprobieren: Eine Kompassnadel liegt neben ${b.spule ? "einer Spule" : "einem Draht"}. Beim Einschalten des Stroms dreht sich die Nadel.`;
    case "schild": return `Typenschild „${b.titel}“: ${b.zeilen.map(([k, v]) => `${k} ${v}`).join(", ")}.`;
  }
}
