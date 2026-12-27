// Bausteine für Bretter auf der Ebene: Zeile unter dem Feld (was noch übrig ist, warum ein Zug nicht geht) und die kurze Bewegung eines Zugs.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { wenigerBewegung } from "./lage";
import "./ebenenteile.css";

/** Bewegung eines Zugs: geht von 0 bis 1, sobald sich schluessel ändert (nur wenn an); beim ersten Zeichnen, sonst und bei „weniger Bewegung“ sofort 1 */
export function useZug(schluessel: string, sekunden: number, an = true): number {
  const [stand, setStand] = useState({ schluessel, t: 1 }), vorher = useRef(schluessel);
  const neu = vorher.current !== schluessel;
  useEffect(() => {
    if (vorher.current === schluessel) return;
    vorher.current = schluessel;
    if (!an || wenigerBewegung()) { setStand({ schluessel, t: 1 }); return; }
    setStand({ schluessel, t: 0 });
    const start = performance.now();
    let bild = requestAnimationFrame(function weiter(jetzt) {
      const t = Math.max(0, Math.min(1, (jetzt - start) / (sekunden * 1000)));
      setStand({ schluessel, t });
      if (t < 1) bild = requestAnimationFrame(weiter);
    });
    return () => cancelAnimationFrame(bild);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schluessel]);
  return stand.schluessel === schluessel ? stand.t : neu && an && !wenigerBewegung() ? 0 : 1;
}

/** Satz, warum ein Zug nicht geht; verschwindet mit dem nächsten Zug (schluessel) */
export function useHinweis(schluessel: string): [{ text: string; n: number } | null, (text: string) => void] {
  const [hinweis, setHinweis] = useState<{ text: string; n: number; zu: string } | null>(null);
  return [hinweis?.zu === schluessel ? hinweis : null, (text) => setHinweis((alt) => ({ text, n: (alt?.n ?? 0) + 1, zu: schluessel }))];
}

/** Höhe der Zeile unter dem Feld in px (für fuss der Ebene) */
export const FUSS = 52;

/**
 * Feld mit einer festen Zeile darunter. noch/von = so viele Züge sind übrig bzw. waren es: ein Punkt je Zug, verbrauchte leer. hinweis steht statt des
 * Zählers da; mehr = eigene Bedienteile statt des Zählers.
 */
export function MitFuss({ klasse, feld, noch, von, wort, hinweis, mehr, spielt, oben }: {
  klasse: string; feld: ReactNode; oben?: ReactNode; noch?: number; von?: number; /** [Einzahl, Mehrzahl] */ wort?: [string, string]; hinweis?: { text: string; n: number } | null; mehr?: ReactNode; spielt: boolean;
}) {
  return (
    <div className={`knb-mitfuss ${klasse}`}>
      {oben}
      {feld}
      <div className={"knb-ebenenfuss" + (spielt ? "" : " aus")}>
        {hinweis ? <p key={hinweis.n} className="knb-einwand" role="status">{hinweis.text}</p> : mehr ?? (noch !== undefined && von !== undefined && wort && (
          <p className="knb-noch"><span aria-hidden="true">{Array.from({ length: von }, (_, i) => <i key={i} className={i < noch ? "da" : ""} />)}</span>noch {noch} {noch === 1 ? wort[0] : wort[1]}</p>
        ))}
      </div>
    </div>
  );
}
