// Größen: Dinge in Sätze setzen. Vorn steht ein kleines Bild der Anordnung (Reihe, Grundfläche, Raum). Nach „Prüfen“ zählt vor jedem Satz die
// Zehnerpotenz hoch, und das Bild füllt sich mit kleinen Würfeln. In der hinteren Lücke steht das Ding im passenden Fall.
import { DINGE, anzahlen, type GroessenBrett, type GroessenStand, hinten, MITTE, type SatzArt, zehn } from "../../content/knobel/art-groessen";
import { Term } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { usePlaetze } from "./usePlaetze";
import "./groessen.css";

const NAME: Record<SatzArt, string> = { reihe: "Satz Reihe", boden: "Satz Grundfläche", raum: "Satz Raum" };

export default function GroessenAnsicht({ brett, stand, onStand, stellen }: BrettProps<GroessenBrett>) {
  const t = useAblauf(), zahlen = anzahlen(brett, stand), alleGleich = zahlen.every((n) => n !== null && n > 0 && n === zahlen[0]);
  const groesse = (n: number) => (brett.einheiten ? <>{DINGE[n].breite}</> : <Term text={zehn(n)} />);
  const legen = usePlaetze({
    plaetze: stand.plaetze, karten: brett.dinge.length, onPlaetze: onStand && ((plaetze) => onStand({ art: "groessen", plaetze } satisfies GroessenStand)),
    name: (k) => `${DINGE[brett.dinge[k]].name}, ${brett.einheiten ? DINGE[brett.dinge[k]].breite : `10 hoch ${brett.dinge[k]} Meter`}`,
    bild: (k, p) => { const n = brett.dinge[k], d = DINGE[n]; return <span className="gr-ding"><b>{p === null ? d.name : p % 2 ? hinten(brett.saetze[(p - 1) / 2], d) : d.mehrzahl}</b><i>{groesse(n)}{!brett.einheiten && " m"}</i></span>; },
  });
  return (
    <div className={`knb knb-groessen n${brett.saetze.length}`} style={masse(6, 6)}>
      <div className="gr-saetze">
        {brett.saetze.map((art, i) => {
          const n = zahlen[i], da = t !== null && n !== null, zaehlt = da ? Math.round(n * teil(t, 0.04, 0.8)) : 0;
          return (
            <div key={art} className={"gr-satz" + (t === 1 && stellen?.some(([s]) => s === i) ? " gemeldet" : "") + (t === 1 && alleGleich ? " gleich" : "")} role="group" aria-label={NAME[art]}>
              <Bild art={art} voll={da && n > 0 ? teil(t, 0.04, 0.8) : 0} />
              <span className={"gr-zahl" + (da ? " da" : "")}>{da ? <Term text={zehn(zaehlt)} /> : "So viele"}</span>
              {legen.platz(2 * i, `${NAME[art]}, vordere Lücke`, { klasse: "gr-platz vorn" })}
              <span className="gr-mitte">{MITTE[art]}</span>
              {legen.platz(2 * i + 1, `${NAME[art]}, hintere Lücke`, { klasse: "gr-platz hinten" })}
            </div>
          );
        })}
      </div>
      <div className="gr-vorrat" role="group" aria-label="Dinge">{brett.dinge.map((_, k) => legen.vorrat(k, "gr-fach"))}</div>
    </div>
  );
}

/** großer Würfel, davor kleine: eine Reihe, die Grundfläche oder der ganze Raum. voll = Anteil, der schon liegt */
function Bild({ art, voll }: { art: SatzArt; voll: number }) {
  const kleine: [x: number, y: number][] = [];
  // Raster 4 × 4 × 4 in schräger Sicht: x nach rechts, z nach hinten (halbe Schritte), y nach oben
  for (let y = 0; y < (art === "raum" ? 4 : 1); y++) for (let z = art === "reihe" ? 0 : 3; z >= 0; z--) for (let x = 0; x < 4; x++) kleine.push([3 + x * 7 + z * 3, 31 - y * 7 - z * 2.5]);
  const liegen = Math.round(voll * kleine.length);
  return (
    <svg className="gr-bild" viewBox="0 0 44 42" aria-hidden="true">
      <path className="hinten" d="M12 1.5V30.5H40M12 30.5L3 38" />
      {kleine.slice(0, voll > 0 ? liegen : kleine.length).map(([x, y], i) => <path key={i} className={voll > 0 ? "klein da" : "klein"} d={`M${x} ${y}h7v7h-7zM${x} ${y}l3 -2.5h7l-3 2.5M${x + 7} ${y + 7}l3 -2.5v-7`} />)}
      <path className="vorn" d="M3 10H31V38H3ZM3 10L12 1.5H40V30.5L31 38M31 10L40 1.5" />
    </svg>
  );
}
