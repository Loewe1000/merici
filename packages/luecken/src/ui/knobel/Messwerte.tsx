// „Dein Versuch gerade“: was der eigene Versuch ergibt, daneben das Ziel. Sagt nie, ob es richtig ist.
import { zeigZahl, messwerte, type KnobelRaetsel, type Stand } from "../../content/knobel";
import { Messzahl } from "./Gesetzt";

/** best = bester Wert je Zeile aus allen gültigen Versuchen („Bestwert 5“); geprueft = zuletzt geprüfter Versuch im Spiel (Zeilen mit erst: "geprueft") */
export function Messwerte({ raetsel, stand, best, geprueft }: { raetsel: KnobelRaetsel; stand: Stand; best?: readonly (number | null)[]; geprueft?: Stand | null }) {
  const zeilen = messwerte(raetsel, stand, geprueft);
  if (!zeilen.length) return null;
  const { formeln } = raetsel;
  return (
    <dl className={"knobel-werte" + (zeilen.length > 2 ? " eng" : "")} aria-label="Dein Versuch gerade">
      {zeilen.map((zeile, i) => {
        const bisher = best && zeile.bisher ? best[i] ?? null : null;
        return (
          <div key={zeile.name} className={"knobel-wert" + (zeile.breit ? " breit" : "") + (zeile.alt ? " alt" : "")}>
            <dt>{zeile.name}{zeile.alt && <span className="knobel-zuletzt"> (zuletzt)</span>}</dt>
            <dd className={zeile.offen ? "offen" : ""}><span key={zeile.wert} className="knb-zahl"><Messzahl text={zeile.wert} einheit={zeile.einheit} formeln={formeln} /></span></dd>
            {zeile.ziel !== null && <dd className="knobel-ziel">Ziel <Messzahl text={zeile.ziel} einheit={zeile.einheit} formeln={formeln} /></dd>}
            {best && zeile.bisher && <dd className="knobel-bisher">{bisher === null ? "" : `Bestwert ${zeigZahl(bisher)}${zeile.einheit ? `\u202f${zeile.einheit}` : ""}`}</dd>}
          </div>
        );
      })}
    </dl>
  );
}
