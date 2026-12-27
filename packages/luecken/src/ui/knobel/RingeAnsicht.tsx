// Ansicht der Brettart „ringe“: Nullstellen auf die Achse setzen, der Term darüber wächst mit. Nach „Prüfen“ zeichnet sich der Graph, an jeder Ringstelle bleibt
// ein Punkt mit seiner Höhe. Sind alle gleich, rutscht die Stange dorthin, ein Ball fliegt hindurch, und der Graph gleitet mit der Stange auf die x-Achse.
import { useId } from "react";
import { gross, klammer, produkt } from "../../content/knobel/nullstellen";
import { alleStellen, frei, ringHoehen, type RingeBrett } from "../../content/knobel/art-ringe";
import { zahl } from "../../content/knobel/profil";
import { Achse, achseX, AW, kurvenPfad, Steckkoepfe, useAchse, Achszahlen } from "./AchseTeile";
import { FUSS, MitFuss } from "./EbenenTeile";
import { Term } from "./Gesetzt";
import { teil, useAblauf, useLage } from "./lage";
import { Schloss } from "./ProfilTeile";
import { masse, type BrettProps } from "./typen";
import "./ringe.css";

const H = 272, Y0 = 138, HALB = 92, OBEN = 26, WORT = ["", "eine", "zwei", "drei", "vier"];

export default function RingeAnsicht({ brett, stand, onStand }: BrettProps<RingeBrett>) {
  const { ringe, anzahl, fest } = brett, spielt = !!onStand, id = useId(), t = useAblauf(), { ablauf, geprueft, alt } = useLage();
  const achse = useAchse({ spielt, eigene: stand.nullstellen, hoechstens: frei(brett), gib: (nullstellen, mit) => onStand?.({ art: "ringe", nullstellen }, mit), voll: `Es sollen nur ${WORT[anzahl]} sein. Zieh eine davon.` });
  const alle = alleStellen(brett, stand), voll = alle.length === anzahl, gut = ablauf?.status === "ok" && t !== null;

  // y-Maßstab: größter Betrag an den Ringstellen, sonst der größte Ausschlag dazwischen
  const massstab = (s: typeof stand) => { const h = ringHoehen(brett, s).map(Math.abs), l = alleStellen(brett, s), m = Math.max(...h); return HALB / (1.3 * (m || Math.max(1, ...Array.from({ length: 65 }, (_, i) => Math.abs(produkt(l, Math.min(...l) + ((Math.max(...l) - Math.min(...l)) * i) / 64)))))); };
  const s = voll ? massstab(stand) : 1, hoehen = voll ? ringHoehen(brett, stand) : [], zeit = t ?? 0, bis = -8.75 + 17.5 * teil(zeit, 0, gut ? 0.4 : 0.62);
  const rutscht = gut ? teil(zeit, 0.4, 0.5) : 0, flug = gut ? teil(zeit, 0.52, 0.8) : 0, gleitet = gut ? teil(zeit, 0.84, 1) : 0, ziel = hoehen[0] * s || 0;
  const stange = Y0 - ziel * (1 - gleitet), stangeY = OBEN + (stange - OBEN) * rutscht;
  // letzter Versuch: bleibt grau stehen, bis neu geprüft wird
  const alter = t === null && alt && geprueft?.art === "ringe" && geprueft.nullstellen.length === frei(brett) ? geprueft : null, s2 = alter ? massstab(alter) : 1;
  // Pfeil in der breitesten Lücke zwischen zwei Ringen, neben der y-Achse
  const luecke = ringe.slice(1).map((x, i) => [ringe[i], x]).sort((a, b) => b[1] - b[0] - a[1] + a[0])[0], mitte = (luecke[0] + luecke[1]) / 2, pfeilX = achseX(Math.abs(mitte) < 0.4 ? mitte + 0.6 : mitte);
  const ball = -8.75 + 17.5 * flug, ordnung = ringe.map((x, i) => ({ x, i }));
  const term = `f(x) = ${[...alle].sort((a, b) => a - b).map(klammer).concat(Array.from({ length: anzahl - alle.length }, () => "(x − ?)")).join(" · ")}`;
  return (
    <MitFuss
      klasse="knb-ringe" spielt={spielt} hinweis={achse.hinweis} mehr={achse.leiste} noch={frei(brett) - stand.nullstellen.length} von={frei(brett)} wort={["Nullstelle", "Nullstellen"]}
      oben={<p className={`ri-term n${anzahl}`}><Term text={term} /></p>}
      feld={
        <div className="knb" style={masse(AW / 40, H / 40, FUSS + 42)}>
          <svg ref={achse.svg} {...achse.griff} className="knb-svg" viewBox={`0 0 ${AW} ${H}`} role="group" aria-label={`x-Achse von −8 bis 8. Ringe bei ${ringe.map(zahl).join(", ")}. Nullstellen: ${alle.map(zahl).join(", ") || "noch keine"}.`}>
            <clipPath id={id}><rect x={2} y={2} width={AW - 4} height={H - 4} rx={13} /></clipPath>
            <rect className="blatt" x={1} y={1} width={AW - 2} height={H - 2} rx={14} />
            <Achse y0={Y0} oben={10} unten={Y0 + HALB + 12} />
            {ringe.map((x) => <path key={x} className="lot" d={`M${achseX(x)},${stangeY}V${Y0}`} />)}
            <g clipPath={`url(#${id})`}>
              {alter && <path className="alt" d={kurvenPfad((x) => produkt(alleStellen(brett, alter), x) * s2, Y0)} />}
              {gleitet > 0 && <path className="alt" d={kurvenPfad((x) => produkt(alle, x) * s, Y0)} />}
              {t !== null && voll && <path className="graph" d={kurvenPfad((x) => produkt(alle, x) * s - ziel * gleitet, Y0, bis)} />}
            </g>
            <Achszahlen y0={Y0} />
            {/* Stange mit Ringen: bis zum Lösen hängt sie irgendwo oben, die Pfeile zeigen, dass sie rutschen kann */}
            <g className={"stange" + (rutscht === 1 ? " fest" : "") + (t !== null && !gut ? " blass" : "")} transform={`translate(0 ${stangeY})`}>
              <path className="rohr" d={`M12,0H${AW - 12}`} />{rutscht === 0 && <path className="pfeil" d={`M${pfeilX},-13v26m-4,-5l4,5l4,-5m-8,-16l4,-5l4,5`} />}
              {ringe.map((x) => <path key={x} className="hinten" d={`M${achseX(x)},-13A5,13 0 0 0 ${achseX(x)},13`} />)}
            </g>
            {flug > 0 && flug < 1 && <circle className="ball" cx={achseX(ball)} cy={Y0 - Math.max(-HALB * 1.6, Math.min(HALB * 1.6, produkt(alle, ball) * s))} r={7} />}
            <g className={"stange" + (t !== null && !gut ? " blass" : "")} transform={`translate(0 ${stangeY})`}>{ringe.map((x) => <path key={x} className="vorn" d={`M${achseX(x)},-13A5,13 0 0 1 ${achseX(x)},13`} />)}</g>
            {fest !== undefined && <g className="nagel"><circle cx={achseX(fest)} cy={Y0} r={8.5} /><Schloss x={achseX(fest)} y={Y0 - 0.6} /></g>}
            <Steckkoepfe eigene={stand.nullstellen} schon={fest === undefined ? [] : [fest]} y0={Y0} wahl={achse.wahl} zieht={achse.zieht} />
            {t !== null && voll && ordnung.map(({ x, i }) => {
              if (bis < x) return null;
              const y = Y0 - hoehen[i] * s, unten = H - (i % 2 ? 14 : 35), tx = Math.max(24, Math.min(AW - 24, achseX(x)));
              return <g key={x} className={"treffer" + (gut ? " gut" : "")} opacity={1 - gleitet}><path d={y < Y0 ? `M${achseX(x)},${y}V${Y0 + 5}M${achseX(x)},${Y0 + 26}V${unten - 10}` : `M${achseX(x)},${y}V${unten - 10}`} /><circle cx={achseX(x)} cy={y} r={5.5} /><rect x={tx - 5 - gross(hoehen[i]).length * 4.1} y={unten - 10} width={10 + gross(hoehen[i]).length * 8.2} height={20} rx={6} /><text x={tx} y={unten}>{gross(hoehen[i])}</text></g>;
            })}
          </svg>
        </div>
      }
    />
  );
}
