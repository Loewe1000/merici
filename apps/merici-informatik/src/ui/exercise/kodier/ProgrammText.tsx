import type { CSSProperties, ReactNode } from "react";
import type { CodeSprache } from "../../../content/kodier/aufgaben";
import "./kodier.css";
import "./bausteine.css";

const SPRACHE_NAME: Readonly<Record<CodeSprache, string>> = { python: "Python", pseudocode: "Pseudocode", sql: "SQL" };

const SCHLUESSELWOERTER: Readonly<Record<CodeSprache, string>> = {
  python: "def|return|if|elif|else|for|while|in|range|print|and|or|not|True|False|None|import|from|class|break|continue|pass|len|input|int|str|float|self",
  pseudocode: "wiederhole|mal|solange|wenn|dann|sonst|ende|für|von|bis|gib|aus|setze|auf|Funktion|Rückgabe|und|oder|nicht|wahr|falsch",
  sql: "SELECT|FROM|WHERE|AND|OR|NOT|ORDER|BY|GROUP|INSERT|INTO|VALUES|UPDATE|SET|DELETE|JOIN|ON|AS|COUNT|SUM|AVG|MIN|MAX|HAVING|LIMIT|DISTINCT|ASC|DESC|LIKE|IN|NULL|CREATE|TABLE|PRIMARY|KEY|INNER|LEFT|RIGHT",
};

/** Ein Muster je Sprache: Kommentar, Zeichenkette, Zahl, Schlüsselwort (in dieser Reihenfolge der Gruppen) */
function muster(sprache: CodeSprache): RegExp {
  const kommentar = sprache === "python" ? "#.*" : sprache === "sql" ? "--.*" : "//.*";
  return new RegExp(`(${kommentar})|('[^']*'|"[^"]*"|„[^“]*“)|(\\b\\d+(?:[.,]\\d+)?\\b)|(\\b(?:${SCHLUESSELWOERTER[sprache]})\\b)`, sprache === "python" ? "g" : "gi");
}
const MUSTER: Readonly<Record<CodeSprache, RegExp>> = { python: muster("python"), pseudocode: muster("pseudocode"), sql: muster("sql") };
const KLASSEN = ["kd-code__komm", "kd-code__str", "kd-code__num", "kd-code__kw"] as const;

/** Eine Zeile Programmtext, einfach eingefärbt (nur Schlüsselwörter, Zeichenketten, Zahlen, Kommentare) */
function faerbe(zeile: string, sprache: CodeSprache): ReactNode[] {
  const teile: ReactNode[] = [];
  let ende = 0;
  for (const treffer of zeile.matchAll(MUSTER[sprache])) {
    const von = treffer.index ?? 0;
    if (von > ende) teile.push(zeile.slice(ende, von));
    const gruppe = treffer.slice(1, 5).findIndex((g) => g !== undefined);
    teile.push(
      <span key={von} className={KLASSEN[gruppe]}>
        {treffer[0]}
      </span>,
    );
    ende = von + treffer[0].length;
  }
  if (ende < zeile.length) teile.push(zeile.slice(ende));
  return teile;
}

/**
 * Programmtext (Python, Pseudocode, SQL) in Schreibmaschinenschrift mit Zeilennummern. Markierte Zeilen haben einen
 * dicken Balken links und einen Hintergrund; Screenreader hören „markiert“. Lange Zeilen scrollen waagerecht.
 */
export default function ProgrammText({
  text,
  sprache,
  markiert,
  zeilennummern = true,
  ersteZeile = 1,
}: {
  text: string;
  sprache: CodeSprache;
  /** Zeilen (ab 1 oder ab `ersteZeile`), die hervorgehoben sind */
  markiert?: readonly number[];
  zeilennummern?: boolean;
  ersteZeile?: number;
}) {
  const zeilen = text.split("\n");
  const hervor = new Set(markiert ?? []);
  return (
    <div
      className={`kd-comp kd-code${zeilennummern ? " kd-code--nummern" : ""}${zeilen.length === 1 && !zeilennummern ? " kd-code--einzeilig" : ""}`}
      role="group"
      aria-label={`Programmtext in ${SPRACHE_NAME[sprache]}, ${zeilen.length} ${zeilen.length === 1 ? "Zeile" : "Zeilen"}`}
      style={{ "--kd-vor": ersteZeile - 1 } as CSSProperties}
    >
      <pre className="kd-code__pre">
        {zeilen.map((zeile, i) => {
          const nummer = ersteZeile + i;
          const istMarkiert = hervor.has(nummer);
          return (
            <span key={i} className="kd-code__zeile" data-markiert={istMarkiert ? "ja" : undefined}>
              {istMarkiert && <span className="kd-visually-hidden">markiert: </span>}
              {faerbe(zeile, sprache)}
            </span>
          );
        })}
      </pre>
    </div>
  );
}
