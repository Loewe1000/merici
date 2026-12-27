// Form „umfrage“ des Zahlenbretts: je Antwort eine Reihe Leute mit − und +. Oben der Balken aus der Zeitung, der eigene Balken füllt sich erst nach
// „Prüfen“, jeder Abschnitt darin ist eine Person.
import type { ZahlenBrett } from "../../content/knobel";
import { balkenProzent, type UmfrageBalken, umfrageBalken } from "../../content/knobel/form-umfrage";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import { Stufen, useFeldwahl, Zettel } from "./ZahlenPult";
import "./umfrage.css";

/** Leute in höchstens zwei Reihen zu 20, nach zehn eine Lücke */
function Leute({ n, farbe }: { n: number; farbe: number }) {
  return (
    <svg className={`knb-leute f${farbe}`} viewBox="0 0 210 34" preserveAspectRatio="xMinYMid meet" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => { const k = i % 20; return <path key={i} transform={`translate(${5 + k * 10 + (k > 9 ? 5 : 0)} ${(n > 20 ? 0 : 8.5) + Math.floor(i / 20) * 17})`} d="M0 1.2a2.9 2.9 0 1 1 -.01 0zM-4 15.6V10.8A4 3.6 0 0 1 4 10.8V15.6Z" />; })}
    </svg>
  );
}

/** Balken aus Teilen; personen = jede Person ein Abschnitt, texte = Prozente darin, soll = gestrichelte Marke in Prozent */
function Balken({ teile, farben, texte, personen, weit = 1, soll, name, schrift = 1 }: { teile: readonly number[]; farben: readonly number[]; texte: readonly string[]; personen?: boolean; weit?: number; soll?: number; name: string; schrift?: number }) {
  const ganz = teile.reduce((a, b) => a + b, 0), schnitt = { clipPath: `inset(0 ${(1 - weit) * 100}% 0 0)` }, ort = (i: number) => ({ left: `${(teile.slice(0, i).reduce((a, b) => a + b, 0) / ganz) * 100}%`, width: `${(teile[i] / ganz) * 100}%` });
  // die Marke liegt über den Farben, aber unter den Zahlen
  return (
    <span className="knb-prozentbalken" role="img" aria-label={name}>
      {weit > 0 && <span className="innen" style={schnitt}>{teile.map((n, i) => <span key={i} className={`stueck f${farben[i]}`} style={{ ...ort(i), ...(personen && ganz <= 40 ? { backgroundSize: `${100 / n}% 100%` } : {}) }} />)}</span>}
      {soll !== undefined && <i className="marke" style={{ left: `${soll}%` }} />}
      {weit > 0 && schrift > 0 && <span className="innen" style={{ opacity: schrift }}>{teile.map((n, i) => <span key={i} className={`zahl f${farben[i]}`} style={ort(i)}><b>{n / ganz < 0.12 ? texte[i].replace(/\s*%$/, "").replace("etwa ", "") : texte[i].replace("etwa ", "≈ ")}</b></span>)}</span>}
    </span>
  );
}

export default function UmfrageAnsicht({ brett, stand, onStand, imSpiel, zettel, formeln }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), lage = useLage(), wahl = useFeldwahl(brett, stand, onStand), { klassen, prozent } = brett.umfrage!, leute = stand.texte.map(Number), summe = leute.reduce((a, b) => a + b, 0);
  const zeigt = !!onStand || !!imSpiel, aus = !onStand, farbe = (i: number) => (klassen ? i % 2 : i);
  // der eigene Balken gehört zur zuletzt geprüften Umfrage und wird blass, sobald sich etwas ändert
  const geprueft = t === null ? lage.geprueft : stand, alt = t === null && lage.alt, balken = umfrageBalken(brett, geprueft ?? stand);
  const weit = (k: number) => (!geprueft ? 0 : t === null ? 1 : teil(t, (0.3 * k) / balken.length, 0.55 + (0.3 * k) / balken.length)), schrift = t === null ? 1 : teil(t, 0.82, 1);
  const sagt = (b: UmfrageBalken) => (geprueft ? `${b.name}: ${balkenProzent(brett, b).join(", ")}` : `${b.name}: noch nicht geprüft`);
  return (
    <div className={"knb knb-mitpult knb-umfrage" + (klassen ? " mit-klassen" : "")}>
      <div className="knb-antworten">
        {brett.felder.map((f, i) => (
          <div key={i} className={`knb-antwort f${farbe(i)}` + (klassen && i === 2 ? " neu" : "")} role="group" aria-label={`${f.titel}: ${leute[i]} Leute`}>
            <span className="name">{f.titel}</span>
            <Leute n={leute[i]} farbe={farbe(i)} />
            <Stufen name={f.titel ?? f.name} wahl={wahl} feld={i} zeigt={zeigt} aus={aus}><b>{leute[i]}</b></Stufen>
          </div>
        ))}
      </div>
      <p className="knb-gefragt">{klassen ? <>Gefragt: {klassen[0]} <b>{leute[0] + leute[1]}</b>, {klassen[1]} <b>{leute[2] + leute[3]}</b>, zusammen <b>{summe}</b></> : <>Gefragt: <b>{summe}</b></>}</p>
      <div className={"knb-balken" + (alt ? " alt" : "")}>
        {!klassen && <div className="zeile zeitung"><span>Zeitung</span><Balken name={`Zeitung: ${prozent.map((p) => `${p} %`).join(", ")}`} teile={prozent} farben={prozent.map((_, i) => i)} texte={prozent.map((p) => `${p} %`)} /></div>}
        {balken.map((b, k) => (
          <div key={k} className="zeile eigen"><span>{b.name}{klassen && <small>soll {prozent[k]} %</small>}</span><Balken name={sagt(b)} teile={b.teile} farben={b.teile.map((_, i) => i)} texte={balkenProzent(brett, b)} personen weit={weit(k)} schrift={schrift} {...(klassen ? { soll: prozent[k] } : {})} /></div>
        ))}
      </div>
      {zettel && <Zettel zettel={zettel} formeln={formeln} reihen={klassen ? 2 : 3} />}
    </div>
  );
}
