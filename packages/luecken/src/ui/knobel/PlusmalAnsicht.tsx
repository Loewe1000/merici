// Form „plusmal“ des Zahlenbretts: oben und unten dieselben Zahlen, einmal plus und einmal mal (bzw. minus und geteilt). Eingetippt wird oben, unten
// steht es noch einmal. Dazwischen zwei Balken in der Länge der Ergebnisse und das Zeichen <, = oder >.
import type { ReactNode } from "react";
import type { ZahlenBrett } from "../../content/knobel";
import { alsText, gliedZahl, rechneBeide, type Glied } from "../../content/knobel/form-plusmal";
import { alsZahl } from "../../content/knobel/bruch";
import { Term } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { useFeldwahl, Ziffernpult } from "./ZahlenPult";
import "./plusmal.css";

export default function PlusmalAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), wahl = useFeldwahl(brett, stand, onStand), { glieder, minus } = brett.plusmal!, b = rechneBeide(brett, stand), spielt = !!onStand;
  const zeichen = minus ? ["−", ":"] : ["+", "·"], laengen = b ? [alsZahl(b.oben), alsZahl(b.unten)].map((x) => Math.max(0, x)) : [0, 0], groesste = Math.max(...laengen, 1e-9), zusammen = t === null ? 0 : teil(t, 0.1, 0.8);
  const kasten = (name: string) => {
    const i = brett.felder.findIndex((f) => f.name === name), sagt = `${brett.felder[i].titel ?? name}: ${stand.texte[i] || "leer"}`;
    return spielt ? <button type="button" className={"knb-kasten" + (wahl.aktiv === i ? " aktiv" : "")} aria-pressed={wahl.aktiv === i} aria-label={sagt} onClick={() => wahl.waehle(i)} data-keep-enter>{stand.texte[i]}</button> : <span className="knb-kasten" role="img" aria-label={sagt}>{stand.texte[i]}</span>;
  };
  const oben = (g: Glied): ReactNode => ("fest" in g ? <Term text={g.fest} /> : "feld" in g ? kasten(g.feld) : <span className="knb-bruchkasten">{kasten("bruch" in g ? g.bruch[0] : g.zaehler)}<i />{"bruch" in g ? kasten(g.bruch[1]) : <span className="nenner">{g.nenner}</span>}</span>);
  const unten = (g: Glied): ReactNode => { const z = "fest" in g ? null : gliedZahl(brett, stand, g); return "fest" in g ? <Term text={g.fest} /> : z ? <Term text={alsText(z)} /> : <span className="knb-leerkasten" />; };
  const zeile = (r: 0 | 1, zeige: (g: Glied) => ReactNode) => (
    <div className={`knb-rechenzeile r${r}`}>{glieder.map((g, i) => <span key={i} className="glied">{i > 0 && <span className="op">{zeichen[r]}</span>}{zeige(g)}</span>)}<span className="op">=</span><span className="ergebnis">{b ? <Term key={b.texte[r]} text={b.texte[r]} /> : <span className="offen">?</span>}</span></div>
  );
  return (
    <div className="knb knb-mitpult knb-plusmal">
      <div className="knb-zweizeilen">
        {zeile(0, oben)}
        <div className="knb-vergleich" role="img" aria-label={b ? `Das obere Ergebnis ist ${b.zeichen < 0 ? "kleiner als das" : b.zeichen > 0 ? "größer als das" : "gleich dem"} untere${b.zeichen ? "" : "n"}.` : "Noch kein Ergebnis"}>
          <div className="balken"><i className="b0" style={{ width: `${(laengen[0] / groesste) * 100}%`, transform: `translateY(${2.5 * zusammen}px)` }} /><i className="b1" style={{ width: `${(laengen[1] / groesste) * 100}%`, transform: `translateY(${-2.5 * zusammen}px)` }} /></div>
          <span className={"gross" + (b?.zeichen === 0 ? " gleich" : "")} key={b?.zeichen ?? "x"}>{b ? (b.zeichen < 0 ? "<" : b.zeichen > 0 ? ">" : "=") : ""}</span>
        </div>
        {zeile(1, unten)}
      </div>
      {(spielt || imSpiel) && <Ziffernpult wahl={wahl} aus={!spielt} name={brett.felder[wahl.aktiv].titel ?? "die Zahl"} />}
    </div>
  );
}
