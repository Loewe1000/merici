import "./kodier.css";
import "./bausteine.css";

/** Eine Tabelle mit Kopfzeile. Hervorgehobene Zellen haben einen dicken Rahmen und fette Schrift, Screenreader hören „markiert“. */
export default function TabelleAnzeige({
  kopf,
  zeilen,
  hervor,
  unterschrift,
}: {
  kopf?: readonly string[];
  zeilen: readonly (readonly string[])[];
  /** [Zeile, Spalte], beide ab 0 (die Kopfzeile zählt nicht) */
  hervor?: readonly (readonly [number, number])[];
  unterschrift?: string;
}) {
  const markiert = new Set((hervor ?? []).map(([z, s]) => `${z}-${s}`));
  return (
    <div className="kd-comp kd-tab-rahmen">
      <table className="kd-tab">
        {unterschrift && <caption>{unterschrift}</caption>}
        {kopf && (
          <thead>
            <tr>
              {kopf.map((k, i) => (
                <th key={i} scope="col">
                  {k}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {zeilen.map((zeile, z) => (
            <tr key={z}>
              {zeile.map((zelle, s) => {
                const an = markiert.has(`${z}-${s}`);
                return (
                  <td key={s} data-hervor={an ? "ja" : undefined}>
                    {an && <span className="kd-visually-hidden">markiert: </span>}
                    {zelle}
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
