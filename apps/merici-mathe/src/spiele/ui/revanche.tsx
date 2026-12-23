// Revanche nach dem Spielende: eine zweite Partie gegen die stärkste App direkt unter dem Spielfeld, ohne Sterne und ohne
// den Rahmen zu verlassen. Das Kind wählt, wer anfängt, und kann das eben Entdeckte gleich anwenden.
import { useCallback, useState, type ReactNode } from "react";
import { useAppPartie, type Partie } from "@schule/kern/src/ui/spiele/partie";
import type { Sitz } from "@schule/kern/src/spiele/types";
import "./revanche.css";

interface Angaben<S, Z> {
  spiel: string;
  variante: string;
  /** Name des starken Gegners, klein geschrieben, z. B. „der Yeti“ */
  gegner: string;
  titel: string;
  text: ReactNode;
  brett: (partie: Partie<S, Z>) => ReactNode;
  onEnde?: (gewonnen: boolean) => void;
}

export function Revanche<S, Z>(a: Angaben<S, Z>) {
  const [lauf, setLauf] = useState<{ beginnt: Sitz; nr: number } | null>(null);
  const starte = (beginnt: Sitz) => setLauf({ beginnt, nr: (lauf?.nr ?? 0) + 1 });
  const gross = a.gegner.charAt(0).toUpperCase() + a.gegner.slice(1);
  return (
    <section className="rv" aria-label={a.titel}>
      <h3>{a.titel}</h3>
      <p>{a.text}</p>
      <div className="rv-knoepfe">
        <button type="button" className="button primary" onClick={() => starte(0)}>Ich fange an</button>
        <button type="button" className="button secondary" onClick={() => starte(1)}>{gross} fängt an</button>
      </div>
      {lauf && <Lauf key={lauf.nr} {...a} beginnt={lauf.beginnt} />}
    </section>
  );
}

function Lauf<S, Z>({ spiel, variante, gegner, brett, onEnde, beginnt }: Angaben<S, Z> & { beginnt: Sitz }) {
  const ende = useCallback((g: boolean) => onEnde?.(g), [onEnde]);
  const partie = useAppPartie<S, Z>(spiel, variante, 3, beginnt, ende);
  return <div className="rv-lauf" ref={(el) => el?.scrollIntoView({ block: "nearest" })}>{brett({ ...partie, gegner })}</div>;
}
