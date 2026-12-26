// „Dein Versuch gerade“: was der eigene Versuch ergibt, daneben das Ziel. Sagt nie, ob es richtig ist.
import { zeigZahl, messwerte, type KnobelRaetsel, type Stand } from "../../content/knobel";

/** best = bester Wert je Zeile aus allen gültigen Versuchen („Bestwert 5“) */
export function Messwerte({ raetsel, stand, best }: { raetsel: KnobelRaetsel; stand: Stand; best?: readonly (number | null)[] }) {
  const zeilen = messwerte(raetsel, stand);
  if (!zeilen.length) return null;
  return (
    <dl className={"knobel-werte" + (zeilen.length > 2 ? " eng" : "")} aria-label="Dein Versuch gerade">
      {zeilen.map((zeile, i) => {
        const bisher = best && zeile.bisher ? best[i] ?? null : null;
        return (
          <div key={zeile.name} className={"knobel-wert" + (zeile.breit ? " breit" : "")}>
            <dt>{zeile.name}</dt>
            <dd className={zeile.offen ? "offen" : ""}><span key={zeile.wert} className="knb-zahl">{zeile.wert}</span></dd>
            {zeile.ziel !== null && <dd className="knobel-ziel">Ziel {zeile.ziel}</dd>}
            {best && zeile.bisher && <dd className="knobel-bisher">{bisher === null ? "" : `Bestwert ${zeigZahl(bisher)}${zeile.einheit ? `\u202f${zeile.einheit}` : ""}`}</dd>}
          </div>
        );
      })}
    </dl>
  );
}
