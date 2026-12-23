// Die Verfolgung über dem Luftraum: Die Ausreißerin fliegt aufs Funkloch zu, jeder Fehler bringt sie näher. Daneben die
// geretteten Pakete und die Punkte mit dem eigenen Rekord (nur auf diesem Gerät, ohne Namen). Regeln: ../../kollision.ts.
import { Package } from "lucide-react";
import { flucht, type KStufe } from "../../kollision";

const schluessel = (stufe: KStufe) => `merici-kollision-rekord-${stufe}`;
export function liesRekord(stufe: KStufe): number {
  try { return Number(localStorage.getItem(schluessel(stufe))) || 0; } catch { return 0; }
}
export function merkeRekord(stufe: KStufe, punkte: number) {
  try { localStorage.setItem(schluessel(stufe), String(punkte)); } catch { /* ohne Speicher gibt es keinen Rekord */ }
}

export function Flucht({ fehler, erlaubt, pakete, runden, gefangen, punkte, plus, serie, rekord, neu }: {
  fehler: number; erlaubt: number; pakete: number; runden: number; gefangen: boolean;
  punkte: number; plus: number; serie: number; rekord: number; neu: boolean;
}) {
  const weit = flucht(fehler, erlaubt);
  const weg = weit >= 1;
  const spruch = weg ? "Tschüss!" : gefangen ? "Oh nein, erwischt!" : fehler === 0 ? "Fang mich doch!" : fehler >= erlaubt ? "Gleich bin ich weg!" : "Hihi, daneben!";
  return (
    <div className="kk-flucht">
      <div className="kk-strecke" style={{ "--weit": weit } as React.CSSProperties} role="img"
        aria-label={weg ? "Die Ausreißerin ist ins Funkloch entwischt" : `Die Ausreißerin ist noch ${erlaubt + 1 - fehler} Fehler vom Funkloch entfernt`}>
        <span className="kk-loch" />
        <span className={"kk-spruch " + (weit < 0.5 ? "links" : "rechts")}>{spruch}</span>
        <svg key={fehler} className={"kk-fluechtig" + (weg ? " weg" : fehler ? " patzt" : "")} viewBox="-30 -20 60 44" aria-hidden="true">
          <path d="M-20 -7 L20 7 M-20 7 L20 -7" stroke="#c6d2e4" strokeWidth="4" strokeLinecap="round" />
          {[[-20, -7], [20, 7], [-20, 7], [20, -7]].map(([a, b]) => <ellipse key={`${a} ${b}`} cx={a} cy={b - 3} rx="10" ry="3" fill="#fff" opacity="0.8" />)}
          <ellipse rx="14" ry="10" fill="#ff8a1f" />
          <circle cx="-5" cy="-2" r="3" fill="#1c2836" /><circle cx="5" cy="-2" r="3" fill="#1c2836" />
          <path d={gefangen ? "M-5 6 Q0 2 5 6" : "M-5 3 Q0 8 5 3"} stroke="#1c2836" strokeWidth="2" fill="none" strokeLinecap="round" />
          {!gefangen && <rect x="-7" y="11" width="14" height="11" rx="2" fill="#c98a46" />}
        </svg>
      </div>
      <div className="kk-beute" role="img" aria-label={`${pakete} von ${runden} Paketen gerettet`}>
        {Array.from({ length: runden }, (_, i) => <Package key={i} size={22} aria-hidden="true" className={i < pakete ? "da" : ""} />)}
      </div>
      <div className="kk-konto" role="status">
        <b>{plus > 0 && <i key={punkte}>+{plus}</i>}{punkte}</b>
        <small>{neu ? "Neuer Rekord!" : serie > 1 ? `${serie} am Stück` : rekord > 0 ? `Rekord ${rekord}` : "Punkte"}</small>
      </div>
    </div>
  );
}
