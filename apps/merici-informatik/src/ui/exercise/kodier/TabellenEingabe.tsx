import { useRef, type KeyboardEvent } from "react";
import type { KZelle } from "../../../content/kodier/aufgaben";
import { istEingabeZelle, zellenSchluessel } from "../../../content/kodier/pruefen";
import "./kodier.css";
import "./bausteine.css";

/**
 * Tabelle mit festen Zellen und Eingabezellen (z. B. Tracetabelle). Enter springt zur nächsten leeren Eingabezelle.
 * Nach dem Prüfen sind falsche Zellen mit rotem Rahmen und „✗“ markiert, richtige (nach dem Lösen) grün mit „✓“.
 */
export default function TabellenEingabe({
  kopf,
  zeilen,
  werte,
  onChange,
  gesperrt,
  falsch,
  richtig,
  unterschrift,
}: {
  kopf: readonly string[];
  zeilen: readonly (readonly KZelle[])[];
  /** Eingaben je Zelle, Schlüssel „Zeile-Spalte“ */
  werte: Readonly<Record<string, string>>;
  onChange: (werte: Record<string, string>) => void;
  gesperrt?: boolean;
  /** Schlüssel der Zellen, die nicht stimmen */
  falsch?: readonly string[];
  /** Schlüssel der Zellen, die stimmen (nur nach dem Prüfen oder Lösen) */
  richtig?: readonly string[];
  unterschrift?: string;
}) {
  const felder = useRef(new Map<string, HTMLInputElement>());
  const reihenfolge = zeilen.flatMap((z, r) => z.flatMap((c, s) => (istEingabeZelle(c) ? [zellenSchluessel(r, s)] : [])));

  const enter = (e: KeyboardEvent<HTMLInputElement>, schluessel: string) => {
    if (e.key !== "Enter") return;
    // zur nächsten leeren Zelle (danach zur nächsten überhaupt); gibt es keine mehr, prüft die Aufgabe
    const ab = reihenfolge.indexOf(schluessel);
    const danach = [...reihenfolge.slice(ab + 1), ...reihenfolge.slice(0, ab)];
    const ziel = danach.find((k) => !(werte[k] ?? "").trim());
    if (ziel) {
      e.preventDefault();
      felder.current.get(ziel)?.focus();
    }
  };

  return (
    <div className="kd-comp kd-tab-rahmen">
      <table className="kd-tab">
        {unterschrift && <caption>{unterschrift}</caption>}
        <thead>
          <tr>
            {kopf.map((k, i) => (
              <th key={i} scope="col">
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {zeilen.map((zeile, r) => (
            <tr key={r}>
              {zeile.map((zelle, s) => {
                if (!istEingabeZelle(zelle)) return <td key={s}>{zelle}</td>;
                const schluessel = zellenSchluessel(r, s);
                const stand = falsch?.includes(schluessel) ? "falsch" : richtig?.includes(schluessel) ? "richtig" : undefined;
                return (
                  <td key={s} data-eingabe="ja" data-stand={stand}>
                    <input
                      ref={(el) => {
                        if (el) felder.current.set(schluessel, el);
                        else felder.current.delete(schluessel);
                      }}
                      className="kd-tab__eingabe"
                      value={werte[schluessel] ?? ""}
                      disabled={gesperrt}
                      placeholder={zelle.platzhalter ?? "?"}
                      autoComplete="off"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      maxLength={30}
                      aria-label={`Zeile ${r + 1}, ${kopf[s] ?? `Spalte ${s + 1}`}${stand === "falsch" ? ", stimmt noch nicht" : stand === "richtig" ? ", stimmt" : ""}`}
                      onChange={(e) => onChange({ ...werte, [schluessel]: e.target.value })}
                      onKeyDown={(e) => enter(e, schluessel)}
                    />
                    {stand && (
                      <span className="kd-tab__zeichen" aria-hidden="true">
                        {stand === "falsch" ? "✗" : "✓"}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
