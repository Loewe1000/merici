// Gemeinsamer Baustein von „Mein Konto“ für Einstellungen, die für alle Fächer gelten und je Fach abweichen dürfen (Mitteilungen, Paket 16;
// Einstellungen, Paket 17.5): je Zeile eine Karte mit Titel und EINER Wahl für alle Fächer (rechts). Die Abweichungen je Fach („wie alle Fächer“
// oder ein eigener Wert) stehen eingeklappt unter „Für einzelne Fächer anders einstellen“ und nur, wenn es die Zeile in mehr als einem Fach gibt;
// aufgeklappt, sobald ein Fach abweicht. Welche Wahl (Schalter, Auswahl) in den Zellen steht, bestimmt der Aufrufer.
import type { ReactNode } from "react";

/** „Physik“, „Physik und Musik“, „Physik, Informatik und Musik“ */
export const aufzaehlung = (namen: readonly string[]) => (namen.length <= 1 ? (namen[0] ?? "") : `${namen.slice(0, -1).join(", ")} und ${namen[namen.length - 1]}`);

export interface FachTabellenZeile {
  key: string;
  titel: string;
  /** Nebentext unter dem Titel (etwa „Gibt es nur in Physik.“) */
  hinweis?: ReactNode;
  /** Wahl für alle Fächer; `titelId` beschriftet sie */
  alle: (titelId: string) => ReactNode;
  /** Fächer, in denen es die Zeile gibt; aufklappbar nur bei mehr als einem */
  faecher: { fach: string; name: string; abweichend: boolean; wahl: (labelledBy: string) => ReactNode }[];
}

export function KontoFachTabelle({ zeilen, idPraefix }: { zeilen: readonly FachTabellenZeile[]; idPraefix: string }) {
  return (
    <ul className="konto-mitteilungen-liste">
      {zeilen.map((z) => {
        const titelId = `${idPraefix}-${z.key}`;
        const abweichend = z.faecher.filter((f) => f.abweichend);
        return (
          <li key={z.key} className="konto-mitteilung">
            <div className="konto-mitteilung-kopf">
              <span className="konto-mitteilung-text">
                <h3 id={titelId} className="konto-mitteilung-art">{z.titel}</h3>
                {z.hinweis && <span className="konto-nebentext">{z.hinweis}</span>}
              </span>
              {z.alle(titelId)}
            </div>
            {z.faecher.length > 1 && (
              <details className="ka-sogehts konto-abweichen" open={abweichend.length > 0}>
                <summary>
                  Für einzelne Fächer anders einstellen
                  {abweichend.length > 0 && <span className="konto-nebentext"> ({aufzaehlung(abweichend.map((f) => f.name))} {abweichend.length > 1 ? "weichen" : "weicht"} ab)</span>}
                </summary>
                <div className="konto-mitteilung-tabelle">
                  {z.faecher.map((f) => {
                    const id = `${titelId}-${f.fach}`;
                    return (
                      <div key={f.fach} className="konto-mitteilung-zeile">
                        <span id={id} className="konto-mitteilung-name">{f.name}</span>
                        {f.wahl(`${titelId} ${id}`)}
                      </div>
                    );
                  })}
                </div>
              </details>
            )}
          </li>
        );
      })}
    </ul>
  );
}
