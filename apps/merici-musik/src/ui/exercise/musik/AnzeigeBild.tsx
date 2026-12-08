// Bilder der Musik-Aufgaben: Notensystem, Rhythmuszeile, Taktangabe, Klaviatur oder Text (content/musik/aufgaben.ts, Anzeige).
// Die Bausteine kommen aus packages/noten; hier nur Maße und Beschreibung für Bildschirmleser.
import { geometrie, Notensystem, type NotenKopf } from "@schule/noten/src/Notensystem";
import { Rhythmus, TaktartBild } from "@schule/noten/src/RhythmusZeile";
import { Klaviatur, type TastenMarke } from "@schule/noten/src/Klaviatur";
import { lageText, positionVon, type Schluessel, type Ton } from "@schule/noten/src/tonhoehe";
import { taktName, wertName } from "@schule/noten/src/rhythmus";
import type { Anzeige } from "../../../content/musik/aufgaben";

/** Linienabstand in Pixeln: groß genug zum Lesen auf dem iPad und am Beamer */
export const ABSTAND = 14;
export const RHYTHMUS_ABSTAND = 16;
const WEISS_BREITE = 34;

/** Notensystem mit mehreren Noten nebeneinander; `noten` erlaubt Farben und Versatz (Rückmeldung) */
export function NotenBild({ schluessel, noten, beschreibung, minPos, maxPos }: { schluessel: Schluessel; noten: NotenKopf[]; beschreibung: string; minPos?: number; maxPos?: number }) {
  const s = ABSTAND;
  const positionen = noten.map((k) => positionVon(k.ton, schluessel));
  // Mehrere Noten (Vergleich) stehen nebeneinander, je vier Linienabstände; eine Note (auch mit Lösungsnote daneben) in der Mitte
  const mehrere = noten.length > 1 && noten.every((k) => k.dx === undefined);
  const g = geometrie({ abstand: s, schluessel, minPos: Math.min(minPos ?? 0, ...positionen), maxPos: Math.max(maxPos ?? 8, ...positionen), breiteInAbstaenden: mehrere ? 7 + noten.length * 4 : 14 });
  // Notensystem.tsx setzt alle Noten auf notenX + dx: für mehrere Noten die Spalten ab 7 Linienabständen
  const verteilt = mehrere ? noten.map((k, i) => ({ ...k, dx: 7 + 4 * i - g.notenX / s })) : noten;
  return (
    <div className="mu-bild">
      <Notensystem g={g} schluessel={schluessel} noten={verteilt} beschreibung={beschreibung} />
    </div>
  );
}

const schluesselName = (s: Schluessel) => (s === "violin" ? "Violinschlüssel" : "Bassschlüssel");

/** Beschreibung einer Note für Bildschirmleser: nur die Lage, nie der Name (der wäre oft die Lösung) */
export const notenBeschreibung = (schluessel: Schluessel, toene: readonly Ton[], beschriftung?: readonly string[]) =>
  `Notensystem mit ${schluesselName(schluessel)}: ${toene.map((t, i) => `${beschriftung?.[i] ? `Note ${beschriftung[i]} ` : "Note "}${lageText(positionVon(t, schluessel))}`).join(", ")}`;

export function KlaviaturBild({ von, bis, marken, onTaste, deaktiviert, beschreibung }: { von: number; bis: number; marken: Record<number, TastenMarke>; onTaste?: (m: number) => void; deaktiviert?: boolean; beschreibung?: string }) {
  return (
    <div className="mu-klaviatur" role={onTaste ? "group" : "img"} aria-label={beschreibung ?? "Klaviatur"}>
      <Klaviatur von={von} bis={bis} weissBreite={WEISS_BREITE} hoehe={150} marken={marken} deaktiviert={deaktiviert ?? !onTaste} onTaste={onTaste} />
    </div>
  );
}

export default function AnzeigeBild({ anzeige, klein }: { anzeige: Anzeige; klein?: boolean }) {
  switch (anzeige.art) {
    case "text":
      return <p className="mu-anzeige-text">{anzeige.text}</p>;
    case "noten":
      return (
        <NotenBild
          schluessel={anzeige.schluessel}
          noten={anzeige.toene.map((ton, i) => ({ ton, beschriftung: anzeige.beschriftung?.[i] }))}
          beschreibung={notenBeschreibung(anzeige.schluessel, anzeige.toene, anzeige.beschriftung)}
        />
      );
    case "rhythmus": {
      const teile = anzeige.elemente.map((e) => ("luecke" in e ? "Lücke" : wertName(e)));
      const beschreibung = `${anzeige.takt && anzeige.taktartZeigen !== false ? `${taktName(anzeige.takt)}: ` : "Rhythmus: "}${teile.join(", ")}`;
      return (
        <div className="mu-bild">
          <Rhythmus elemente={anzeige.elemente} takt={anzeige.takt} taktartZeigen={anzeige.taktartZeigen} ohneLinie={anzeige.ohneLinie} abstand={klein ? 12 : RHYTHMUS_ABSTAND} beschreibung={beschreibung} />
        </div>
      );
    }
    case "taktart":
      return (
        <div className="mu-bild">
          <TaktartBild takt={anzeige.takt} abstand={klein ? 12 : RHYTHMUS_ABSTAND} beschreibung={taktName(anzeige.takt)} />
        </div>
      );
    case "klaviatur":
      return (
        <KlaviaturBild
          von={anzeige.von}
          bis={anzeige.bis}
          marken={Object.fromEntries(anzeige.markiert.map((m) => [m, "aktiv" as const]))}
          beschreibung={`Klaviatur mit ${anzeige.markiert.length === 1 ? "einer markierten Taste" : `${anzeige.markiert.length} markierten Tasten`}`}
        />
      );
  }
}
