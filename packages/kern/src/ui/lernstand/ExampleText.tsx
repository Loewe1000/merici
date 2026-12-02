// Beispielaufgabe eines häufigen Fehlers (Generator-Beispiel), lesbar gesetzt: Kapitelliste, Übungsseite, „Häufige Fehler“.

/**
 * Beispielaufgabe lesbar: „| Tier | Anzahl | | Hund | 1 |“ (Tabelle aus dem Aufgabentext) als kleine Tabelle, eine
 * Liste „| Fisch | Pferd | …“ als umbrechende Kästchen; der Rest als Text.
 */
export function ExampleText({ text }: { text: string }) {
  const start = text.indexOf("|");
  if (start < 0) return <p className="ls-example-task">{text}</p>;
  const end = text.lastIndexOf("|");
  const before = text.slice(0, start).trim();
  const after = text.slice(end + 1).trim();
  const rows = text.slice(start, end + 1).split(/\|\s*\|/).map((row) => row.split("|").map((cell) => cell.trim()).filter(Boolean)).filter((row) => row.length);
  const table = rows.length > 1 && rows.every((row) => row.length === rows[0].length && row.length <= 4);
  return (
    <div className="ls-example-task">
      {before && <p>{before}</p>}
      {table ? (
        <table className="ls-example-table"><tbody>{rows.slice(0, 6).map((row, i) => <tr key={i}>{row.map((cell, j) => (i === 0 ? <th key={j}>{cell}</th> : <td key={j}>{cell}</td>))}</tr>)}</tbody></table>
      ) : (
        <p className="ls-example-chips">{rows.flat().slice(0, 24).map((cell, i) => <span key={i}>{cell}</span>)}</p>
      )}
      {after && <p>{after.replace(/…$/, "")}</p>}
    </div>
  );
}
