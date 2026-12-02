/**
 * Texte zu den Anzeigen Programmtext, Struktogramm, Tabelle und Graph (reine Funktionen, ohne Oberfläche): für
 * Screenreader, Lehrkraft-Ansicht und Kurzfassungen. Die Darstellung selbst steht in src/ui/exercise/kodier/.
 */
import type { Anzeige, GraphKante, GraphKnoten, StruktoKnoten } from "./aufgaben";

/** Ein Struktogramm als eingerückte Zeilen, so wie man es vorlesen würde */
export function struktoZeilen(knoten: StruktoKnoten, einzug = 0): string[] {
  const vor = "  ".repeat(einzug);
  switch (knoten.typ) {
    case "anweisung":
      return [`${vor}${knoten.aufruf ? "Aufruf: " : ""}${knoten.text}`];
    case "sequenz":
      return knoten.schritte.flatMap((s) => struktoZeilen(s, einzug));
    case "verzweigung":
      return [
        `${vor}Wenn ${knoten.bedingung}`,
        `${vor}ja:`,
        ...struktoZeilen(knoten.ja, einzug + 1),
        ...(knoten.nein ? [`${vor}nein:`, ...struktoZeilen(knoten.nein, einzug + 1)] : []),
      ];
    case "zaehlschleife":
      return [`${vor}Wiederhole (${knoten.kopf}):`, ...struktoZeilen(knoten.rumpf, einzug + 1)];
    case "schleife":
      return knoten.pruefung === "hinten"
        ? [`${vor}Wiederhole:`, ...struktoZeilen(knoten.rumpf, einzug + 1), `${vor}bis ${knoten.bedingung}`]
        : [`${vor}Solange ${knoten.bedingung}:`, ...struktoZeilen(knoten.rumpf, einzug + 1)];
  }
}

export const struktoText = (baum: StruktoKnoten): string => struktoZeilen(baum).join("; ");

/** Eine Tabelle zeilenweise: „Kopf: Wert“ je Zelle */
export function tabelleText(kopf: readonly string[] | undefined, zeilen: readonly (readonly string[])[]): string {
  const zeile = (z: readonly string[]) => z.map((zelle, i) => (kopf?.[i] ? `${kopf[i]}: ${zelle}` : zelle)).join(", ");
  return `Tabelle${kopf ? ` mit den Spalten ${kopf.join(", ")}` : ""}. ${zeilen.map((z, i) => `Zeile ${i + 1}: ${zeile(z)}`).join("; ")}`;
}

/** Ein Graph als Liste seiner Knoten und Kanten */
export function graphText(knoten: readonly GraphKnoten[], kanten: readonly GraphKante[]): string {
  const name = (id: string) => knoten.find((k) => k.id === id)?.text || id;
  const kn = knoten.map((k) => `${k.text}${k.start ? " (Start)" : ""}${k.ende ? " (Ende)" : ""}${k.aus ? " (ausgefallen, durchgestrichen)" : ""}`).join(", ");
  const ka = kanten
    .map((k) => `${name(k.von)} ${k.gerichtet ? "nach" : "verbunden mit"} ${name(k.nach)}${k.text ? ` (${k.text})` : ""}`)
    .join("; ");
  return `Graph mit den Knoten ${kn}. Kanten: ${ka || "keine"}`;
}

type Diagramm = Extract<Anzeige, { art: "diagramm" }>;

/** Ein Diagramm als Text: Art und alle Werte (für Screenreader, Lehrkraft-Ansicht und Kurzfassungen) */
export function diagrammText(d: Pick<Diagramm, "typ" | "daten" | "einheit" | "min" | "unterschrift">): string {
  const art = d.typ === "saeulen" ? "Säulendiagramm" : d.typ === "linie" ? "Liniendiagramm" : "Kreisdiagramm";
  const einheit = d.einheit ? ` ${d.einheit}` : "";
  const werte = d.daten.map((p) => `${p.rubrik}: ${p.wert}${einheit}`).join("; ");
  const achse = d.typ !== "kreis" && d.min ? ` Die Werteachse beginnt bei ${d.min}.` : "";
  return `${art}${d.unterschrift ? ` ${d.unterschrift}` : ""}. ${werte}.${achse}`;
}

/**
 * Die Anzeigen einer Aufgabe: `reiz` (eine Anzeige, eine Liste oder keine) als Liste. Für Format O (optionales `reiz`) und überall,
 * wo Anzeigen als Liste durchlaufen werden.
 */
export function alsAnzeigeListe(reiz: Anzeige | readonly Anzeige[] | undefined): readonly Anzeige[] {
  return reiz === undefined ? [] : Array.isArray(reiz) ? (reiz as readonly Anzeige[]) : [reiz as Anzeige];
}
