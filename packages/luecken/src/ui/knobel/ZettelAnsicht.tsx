// Ansicht der Brettart „zettel“: Ecke ziehen ändert die Größe, in der Mitte ziehen verschiebt. Der zuletzt berührte Zettel liegt oben. Nach „Prüfen“ wird
// das gemeinsame Stück auf jedem Zettel so oft abgelegt, bis er voll ist: Man sieht, wie oft es hineinpasst, und liest den eigenen Prozentsatz.
import { useId, useRef, useState } from "react";
import type { Punkt } from "../../content/knobel";
import { ueberlappung, type Zettel, type ZettelBrett } from "../../content/knobel/art-zettel";
import { formatNumber } from "../../content/check";
import { Ebene, Gitter, type Griff } from "./Ebene";
import { FUSS, MitFuss } from "./EbenenTeile";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import "./zettel.css";

const ECKEN = ["unten links", "unten rechts", "oben rechts", "oben links"];
const eckenVon = ([x, y, b, h]: Zettel): Punkt[] => [[x, y], [x + b, y], [x + b, y + h], [x, y + h]];
const drin = ([x, y, b, h]: Zettel, [u, v]: Punkt) => u >= x && u <= x + b && v >= y && v <= y + h;
const zellen = ([x, y, b, h]: Zettel): Punkt[] => Array.from({ length: b * h }, (_, i): Punkt => [x + (i % b), y + h - 1 - Math.floor(i / b)]);

export default function ZettelAnsicht({ brett, stand, onStand }: BrettProps<ZettelBrett>) {
  const t = useAblauf(), id = useId().replace(/[^\w-]/g, ""), spielt = !!onStand, { spalten: B, zeilen: H } = brett, flaeche = { xMin: 0, xMax: B, yMin: 0, yMax: H, rand: 0.35 }, zettel = stand.zettel;
  const [oben, setOben] = useState(1), [schiebt, setSchiebt] = useState<number | null>(null), zug = useRef<{ i: number; z: Zettel; mit: boolean } | null>(null), folge = oben ? [0, 1] : [1, 0];
  const stelle = (i: number, z: Zettel, mit?: boolean) => { if (z.join() !== zettel[i].join()) { onStand?.({ art: "zettel", zettel: zettel.map((q, k) => (k === i ? z : q)) as [Zettel, Zettel] }, mit); return true; } return false; };
  // Liegen zwei Ecken aufeinander, ist erst beim Ziehen klar, welche gemeint ist: der Zettel, der dadurch größer wird. Dann tauschen die beiden Griffe ihre Kennung.
  const [tausch, setTausch] = useState<[string, string] | null>(null), echt = (g: string) => (tausch && tausch.includes(g) ? tausch[g === tausch[0] ? 1 : 0] : g);
  /** Zettel, wenn die Ecke e (Zettel, Eckennummer) nach p kommt; null: nicht auf ihrer Seite der Ecke gegenüber */
  const gezogen = (e: string, [x, y]: Punkt): Zettel | null => {
    const k = Number(e[1]), [gx, gy] = eckenVon(zettel[Number(e[0])])[(k + 2) % 4];
    return (k === 0 || k === 3 ? x < gx : x > gx) && (k < 2 ? y < gy : y > gy) ? [Math.min(gx, x), Math.min(gy, y), Math.abs(gx - x), Math.abs(gy - y)] : null;
  };
  const ecken = folge.flatMap((i) => eckenVon(zettel[i]).map((bei, k) => ({ e: `${i}${k}`, bei }))), partner = (e: string) => { const p = ecken.find((q) => q.e === e)?.bei; return p && ecken.find((q) => q.e[0] !== e[0] && q.bei.join() === p.join())?.e; };
  const griffe: Griff[] = ecken.map(({ e, bei }) => { const p = partner(e); return { id: echt(e), bei, name: `Zettel ${"AB"[Number(e[0])]}, Ecke ${ECKEN[Number(e[1])]}`, erlaubt: { gitter: 1, ausser: (q) => !gezogen(e, q) && !(p && gezogen(p, q)) } }; });
  const zieheEcke = (gid: string, nach: Punkt, mit: boolean) => {
    const groesse = (z: Zettel | null) => (z ? z[2] * z[3] : 0), waechst = (e: string) => groesse(gezogen(e, nach)) - groesse(zettel[Number(e[0])]);
    let e = echt(gid);
    const p = mit ? undefined : partner(e);
    if (p && waechst(e) < 0 && waechst(p) > 0) { e = p; setTausch(gid === p ? null : [gid, p]); }
    const z = gezogen(e, nach);
    if (!z) return;
    setOben(Number(e[0]));
    stelle(Number(e[0]), z, mit);
  };
  const welcher = (p: Punkt) => [...folge].reverse().find((i) => drin(zettel[i], p));
  const verschiebe = (von: Punkt, nach: Punkt, fertig: boolean) => {
    if (!zug.current) { const i = welcher(von); if (i === undefined) return; zug.current = { i, z: zettel[i], mit: false }; setOben(i); setSchiebt(i); }
    const { i, z, mit } = zug.current, x = Math.max(0, Math.min(B - z[2], z[0] + Math.round(nach[0] - von[0]))), y = Math.max(0, Math.min(H - z[3], z[1] + Math.round(nach[1] - von[1])));
    if (stelle(i, [x, y, z[2], z[3]], mit)) zug.current.mit = true;
    if (fertig) { zug.current = null; setSchiebt(null); }
  };
  const s = ueberlappung(zettel), n = s ? s[2] * s[3] : 0;
  /** Kästchen eines Zettels, geordnet: erst das gemeinsame Stück, dann der Rest; je n gehören zusammen */
  const gelegt = (i: number) => { const alle = zellen(zettel[i]), innen = (p: Punkt) => !!s && p[0] >= s[0] && p[0] < s[0] + s[2] && p[1] >= s[1] && p[1] < s[1] + s[3]; return [...alle.filter(innen), ...alle.filter((p) => !innen(p))]; };
  /** Platz für den Namen: Mitte des größten Streifens, den der andere Zettel frei lässt */
  const feldFuer = (i: number): Punkt => {
    const [x, y, b, h] = zettel[i], streifen: Zettel[] = s ? [[x, y, s[0] - x, h], [s[0] + s[2], y, x + b - s[0] - s[2], h], [x, y, b, s[1] - y], [x, s[1] + s[3], b, y + h - s[1] - s[3]]] : [];
    const [u, v, c, k] = streifen.filter((q) => q[2] > 0 && q[3] > 0).sort((p, q) => q[2] * q[3] - p[2] * p[3])[0] ?? zettel[i];
    return [u + c / 2, v + k / 2];
  };
  return (
    <MitFuss
      klasse="knb-zweizettel" spielt={spielt} mehr={<p className="knb-noch">Ecke: Größe ändern. Mitte: verschieben.</p>}
      feld={
        <Ebene
          klasse="knb-tisch" flaeche={flaeche} erlaubt={{ gitter: 0.5 }} griffe={griffe} spielt={spielt} fuss={FUSS} zeigeGriffe={false} onGriff={zieheEcke} onAufziehen={verschiebe} onTipp={(p) => { const i = welcher(p); if (i !== undefined) setOben(i); }}
          name={`Tisch mit ${B} mal ${H} Kästchen. ${zettel.map((z, i) => `Zettel ${"AB"[i]}: ${z[2]} mal ${z[3]}`).join(", ")}, gemeinsam ${n} Kästchen.`}
        >
          {({ px, gewaehlt, zieht, ring }) => { const f = Math.max(1, px / 62) / px, handn = ring && !zieht; return (
            <>
              <defs><pattern id={`${id}-s`} width={0.25} height={0.25} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line className="schraege" x1={0} x2={0} y1={0} y2={0.25} strokeWidth={0.06} /></pattern></defs>
              <rect className="tisch" x={0} y={-H} width={B} height={H} strokeWidth={2.5 / px} />
              <Gitter flaeche={flaeche} />
              {folge.map((i) => { const [x, y, b, h] = zettel[i]; return <rect key={i} className={`zettel z${i}` + (schiebt === i ? " schiebt" : "")} x={x} y={-y - h} width={b} height={h} strokeWidth={3 / px} />; })}
              {s && <rect className="stueck" x={s[0]} y={-s[1] - s[3]} width={s[2]} height={s[3]} fill={`url(#${id}-s)`} strokeWidth={3 / px} />}
              {t !== null && n > 0 && [0, 1].map((i) => { const ab = i ? 0.52 : 0.04, alle = gelegt(i), mal = Math.ceil(alle.length / n); return <g key={i} className={`gelegt z${i}`} style={{ opacity: i === 0 ? 1 - teil(t, 0.46, 0.52) : t >= 1 ? 0 : 1 }}>{alle.map((p, k) => { const st = Math.floor(k / n), da = teil(t, ab + (0.34 * st) / mal, ab + (0.34 * (st + 1)) / mal); return da > 0 && <rect key={k} className={st % 2 ? "ungerade" : "gerade"} x={p[0] + 0.08} y={-p[1] - 0.92} width={0.84} height={0.84} rx={0.1} style={{ opacity: da }} />; })}</g>; })}
              {spielt && griffe.map((g) => { const an = gewaehlt === g.id || zieht === g.id; return <circle key={g.id} className={`ecke z${echt(g.id)[0]}` + (an ? " an" : "")} cx={g.bei[0]} cy={-g.bei[1]} r={(an ? 10 : handn ? 7.5 : 7) * f} strokeWidth={2.4 * f} />; })}
              {[0, 1].map((i) => { const p = feldFuer(i), da = t !== null && n > 0 ? teil(t, i ? 0.86 : 0.38, i ? 0.94 : 0.46) : 0, z = zettel[i][2] * zettel[i][3], pro = (100 * n) / z, text = `${Number.isInteger(pro) ? "" : "≈ "}${formatNumber(Math.round(pro))} %`, w = 62 * f; return (
                <g key={i} className={`schild z${i}`} transform={`translate(${Math.max(da > 0 ? w / 2 : 0, Math.min(B - (da > 0 ? w / 2 : 0), p[0]))} ${-p[1]})`}>
                  {da > 0 && <rect x={-w / 2} y={-13 * f} width={w} height={42 * f} rx={8 * f} strokeWidth={1.8 * f} style={{ opacity: da }} />}
                  <text className="name" fontSize={22 * f} strokeWidth={5 * f}>{"AB"[i]}</text>
                  {da > 0 && <text className="prozent" y={18 * f} fontSize={16 * f} style={{ opacity: da }}>{text}</text>}
                </g>
              ); })}
            </>
          ); }}
        </Ebene>
      }
    />
  );
}
