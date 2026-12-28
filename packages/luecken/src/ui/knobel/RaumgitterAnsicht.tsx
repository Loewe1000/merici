// Ansicht der Brettart „raumgitter“: drehbares Gitter aus 27 Punkten, darunter dieselben Punkte als drei Schichten von oben gesehen. Nach „Prüfen“ leuchtet die
// gefundene Ebene auf, und das Gitter dreht sich, bis sie nur noch ein Strich ist: Man sieht, dass vier Punkte darauf liegen.
import { useMemo } from "react";
import { ersteEbene, geordnet, GITTER, nummer, vierer, type RaumgitterBrett } from "../../content/knobel/art-raumgitter";
import { ebeneDurch, gleich3, ortLaut, ortText, type V, type V3 } from "../../content/knobel/raum";
import { teil, useAblauf, useLage } from "./lage";
import { Achsen, EbeneImKasten, kanteVon, RaumBrett, useRaum, zwischen, type RaumPunkt } from "./raum";
import type { BrettProps } from "./typen";
import "./raumgitter.css";

const START = { dreh: 28.5, kipp: 12.5 }, VON: V3 = [0, 0, 0], BIS: V3 = [2, 2, 2];
const PUNKTE: RaumPunkt[] = GITTER.map((bei) => ({ id: String(nummer(bei)), bei }));
const LINIEN = [0, 1, 2].flatMap((a) => [0, 1, 2].flatMap((b) => [0, 1, 2].map((k): [V3, V3] => { const p = [0, 0, 0], q = [0, 0, 0], [i, j] = [0, 1, 2].filter((x) => x !== k); p[i] = q[i] = a; p[j] = q[j] = b; q[k] = 2; return [p as V3, q as V3]; })));

export default function RaumgitterAnsicht({ brett, stand, onStand }: BrettProps<RaumgitterBrett>) {
  const spielt = !!onStand, t = useAblauf(), { ablauf } = useLage(), gut = ablauf?.status === "ok" && t !== null, falsch = ablauf?.status === "falsch" && t !== null;
  const alle = useMemo(() => [...brett.fest, ...stand.punkte], [brett.fest, stand.punkte]), hat = (l: readonly V[], p: V) => l.some((q) => gleich3(p, q));
  const vier = falsch ? ersteEbene(alle) : null, ebene = useMemo(() => { for (const [a, b, c] of vier ? vierer([...vier]).flatMap(([p, q, r, s]) => [[p, q, r], [p, q, s], [p, r, s], [q, r, s]]) : []) { const e = ebeneDurch(a, b, c); if (e) return e; } return null; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [falsch, alle]);
  const tippe = (id: string) => {
    const p = GITTER[+id];
    if (!onStand || hat(brett.fest, p)) return;
    const da = hat(stand.punkte, p);
    if (da || stand.punkte.length < brett.dazu) onStand({ art: "raumgitter", punkte: da ? stand.punkte.filter((q) => !gleich3(p, q)) : geordnet([...stand.punkte, p]) });
  };
  const raum = useRaum({
    spielt, start: START, mitte: [1, 1, 1.12], radius: 1.4, hoehe: 238, rand: 14, punkte: PUNKTE, onTipp: tippe,
    fahrt: gut ? (u, ab) => ({ ...ab, dreh: ab.dreh + 360 * teil(u, 0, 1) * (u < 1 ? 1 : 0) }) : ebene ? (u, ab) => zwischen(ab, kanteVon(ebene.n, ab), teil(u, 0.22, 0.52) - teil(u, 0.76, 1)) : undefined,
  });
  const gruppen = useMemo(() => (gut ? vierer(alle) : []), [gut, alle]), zahl = gut ? Math.min(gruppen.length, Math.ceil(t! * 1.02 * gruppen.length)) : 0;
  // höchstens etwa drei Tetraeder in der Sekunde zeigen
  const zeigt = gut && t! < 1 ? gruppen[Math.min(gruppen.length - 1, Math.floor(t! * 11) * Math.floor(gruppen.length / 11))] : null;
  const scheibe = ebene && falsch ? teil(t!, 0, 0.2) : 0, noch = brett.dazu - stand.punkte.length;
  const art = (p: V) => (hat(brett.fest, p) ? "fest" : hat(stand.punkte, p) ? "gesetzt" : "leer"), sortiert = [...GITTER].sort((a, b) => raum.fern(b) - raum.fern(a));
  return (
    <RaumBrett
      raum={raum} klasse="knb-raumgitter" name={`Gitter aus 27 Punkten. Fest: ${brett.fest.map(ortLaut).join("; ")}. Gesetzt: ${stand.punkte.map(ortLaut).join("; ") || "noch keiner"}.`} eng={160} weit={164}
      links={gut ? <p className="zahl">{zahl}<small>Vierer-<br />gruppen<br />geprüft</small></p> : <p className="zahl">{noch}<small>{noch === 1 ? "Punkt" : "Punkte"}<br />übrig</small></p>}
      unten={
        <div className="schichten">
          {[0, 1, 2].map((h) => (
            <div key={h} className="schicht" role="group" aria-label={`Schicht x 3 gleich ${h}, von oben gesehen`}>
              <span className="titel" aria-hidden="true">{!h && <small>x<sub>1</sub>↓</small>}<span>x<sub>3</sub> = {h}</span>{!h && <small>x<sub>2</sub>→</small>}</span>
              <div className="platte">{[0, 1, 2].flatMap((a) => [0, 1, 2].map((b) => { const p: V3 = [a, b, h], w = art(p); return <button key={`${a}${b}`} type="button" className={w + (vier && hat(vier, p) ? " vier" : "")} data-keep-enter disabled={!spielt || w === "fest"} aria-pressed={w !== "leer"} aria-label={`Punkt ${ortLaut(p)}${w === "fest" ? ", steht fest" : ""}`} title={ortText(p)} onClick={() => tippe(String(nummer(p)))}><i /></button>; }))}</div>
            </div>
          ))}
        </div>
      }
    >
      <g className="linien">{LINIEN.map((l, i) => <path key={i} className={i % 3 === 2 ? "hoch" : ""} d={`M${raum.weg(l)}`} opacity={0.62 - 0.42 * (raum.fern(l[0]) + raum.fern(l[1])) / 2} />)}</g>
      <Achsen raum={raum} bis={2} dazu={0.2} />
      {ebene && <g opacity={scheibe}><EbeneImKasten raum={raum} ebene={ebene} von={VON} bis={BIS} /></g>}
      {zeigt && <path className="tetraeder" d={vierer(zeigt).flatMap(([a, b, c, d]) => [[a, b], [a, c], [a, d], [b, c], [b, d], [c, d]]).map((l) => `M${raum.weg(l)}`).join("")} />}
      {sortiert.map((p) => {
        const [x, y] = raum.P(p), w = art(p), f = raum.fern(p), gross = 1.12 - 0.3 * f, an = !!vier && hat(vier, p);
        return (
          <g key={nummer(p)} className={`punkt ${w}${an ? " vier" : ""}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${gross.toFixed(3)})`} opacity={w === "leer" ? 0.95 - 0.35 * f : 1}>
            {an && <circle className="ring" r={13.5} opacity={scheibe} />}
            {w === "fest" ? <rect x={-7.6} y={-7.6} width={15.2} height={15.2} rx={3} /> : <circle r={w === "leer" ? 5 : 9} />}
          </g>
        );
      })}
    </RaumBrett>
  );
}
