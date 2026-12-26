// Das Ende eines Spiels: kurz nach dem letzten Zug eine Karte mitten im sichtbaren Bereich (Sterne, Bilanz, nächster Schritt).
// „Spielfeld ansehen“ klappt sie zu einer Leiste am unteren Rand zusammen, damit man die letzte Rückmeldung lesen kann.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Bilanz } from "../../../spiele/types";
import { Nutrotto, showNutrotto } from "../../Nutrotto";
import { useDialog } from "./dialog";
import { funken } from "./funken";
import { klang } from "./ton";
import "./gefuehl.css";

export function Finale({ geschafft, stufe, bilanz, titel, hinweis, text, extra, knoepfe }: {
  geschafft: boolean;
  /** so viele Sterne fliegen beim Gewinnen ein; ohne Angabe keine Sterne */
  stufe?: number;
  bilanz?: Bilanz;
  titel: string;
  /** ein Satz, der auch in der zugeklappten Leiste steht */
  hinweis?: string;
  text?: ReactNode;
  extra?: ReactNode;
  knoepfe: ReactNode;
}) {
  const [zeige, setZeige] = useState<"noch-nicht" | "karte" | "leiste">("noch-nicht");
  const karte = useRef<HTMLDivElement>(null);
  const decke = useRef<HTMLDivElement>(null);
  const leiste = useRef<HTMLDivElement>(null);
  useDialog(decke, zeige === "karte", () => setZeige("leiste"));
  // zugeklappt: Fokus auf den Hauptknopf der Leiste
  useEffect(() => {
    if (zeige === "leiste") leiste.current?.querySelector<HTMLElement>(".button.primary, .button")?.focus({ preventScroll: true });
  }, [zeige]);
  useEffect(() => {
    // beim Verlieren etwas länger: erst die letzte Rückmeldung sehen
    const t = setTimeout(() => { setZeige("karte"); klang(geschafft ? "fanfare" : "schade"); }, geschafft ? 900 : 1600);
    return () => clearTimeout(t);
  }, [geschafft]);
  useEffect(() => {
    if (zeige !== "karte") return;
    karte.current?.focus();
    if (!geschafft) return;
    const t = setTimeout(() => { if (karte.current) funken(karte.current, { anzahl: 28, weite: 220 }); }, 350);
    return () => clearTimeout(t);
  }, [zeige, geschafft]);

  if (zeige === "noch-nicht") return null;
  if (zeige === "leiste") {
    return (
      <div ref={leiste} className={"spiel-ende sg-endleiste" + (geschafft ? " geschafft" : "")} role="status">
        <p><strong>{titel}</strong>{hinweis && <> {hinweis}</>}</p>
        <div className="spiel-knoepfe">{knoepfe}<button type="button" className="button" onClick={() => setZeige("karte")}>Ergebnis zeigen</button></div>
      </div>
    );
  }
  const mitRunden = !!bilanz?.runden && bilanz.runden > 1 && bilanz.geschafft !== undefined;
  return createPortal(
    <div className="sg-decke" ref={decke}>
      <div ref={karte} className={"sg-finale" + (geschafft ? " geschafft" : "")} role="dialog" aria-modal="true" aria-label={titel} tabIndex={-1}>
        {showNutrotto() && <Nutrotto size={88} mood={geschafft ? "wave" : "calm"} />}
        {geschafft && !!stufe && (
          <p className="sg-sterne" role="img" aria-label={`${stufe} von 3 Sternen`}>
            {[1, 2, 3].map((i) => <span key={i} className={i <= stufe ? "voll" : "leer"} style={{ animationDelay: `${0.15 + i * 0.3}s` }} aria-hidden="true">{i <= stufe ? "★" : "☆"}</span>)}
          </p>
        )}
        <h2>{titel}</h2>
        {!geschafft && mitRunden && <p className="sg-weit">So weit gekommen: <strong>Runde {Math.min(bilanz.geschafft! + 1, bilanz.runden!)} von {bilanz.runden}</strong></p>}
        {hinweis && <p role="status">{hinweis}</p>}
        {text && <div className="sg-finale-text">{text}</div>}
        {bilanz && (
          <dl className="sg-bilanz">
            {geschafft && mitRunden && <div><dt>Runden</dt><dd>{bilanz.geschafft}/{bilanz.runden}</dd></div>}
            <div><dt>Fehler</dt><dd>{bilanz.fehler}</dd></div>
            {bilanz.besteSerie > 1 && <div><dt>Beste Serie</dt><dd>{bilanz.besteSerie}</dd></div>}
          </dl>
        )}
        {extra}
        <div className="spiel-knoepfe">{knoepfe}</div>
        <button type="button" className="sg-ansehen" onClick={() => setZeige("leiste")}>Spielfeld ansehen</button>
      </div>
    </div>,
    document.body,
  );
}
