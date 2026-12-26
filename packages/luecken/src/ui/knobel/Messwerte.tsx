// „Dein Versuch gerade“: was der eigene Versuch ergibt, daneben das Ziel. Sagt nie, ob es richtig ist.
import { messwerte, type KnobelRaetsel, type Stand } from "../../content/knobel";

export function Messwerte({ raetsel, stand }: { raetsel: KnobelRaetsel; stand: Stand }) {
  const zeilen = messwerte(raetsel, stand);
  if (!zeilen.length) return null;
  return (
    <dl className="knobel-werte" aria-label="Dein Versuch gerade">
      {zeilen.map((zeile) => (
        <div key={zeile.name} className="knobel-wert">
          <dt>{zeile.name}</dt>
          <dd className={zeile.offen ? "offen" : ""}><span key={zeile.wert} className="knb-zahl">{zeile.wert}</span></dd>
          {zeile.ziel !== null && <dd className="knobel-ziel">Ziel {zeile.ziel}</dd>}
        </div>
      ))}
    </dl>
  );
}
