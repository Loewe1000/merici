// Ansicht der Brettart „rechtecke“: Fotos an einer Kästchenwand. Aufziehen oder zwei Eckkästchen antippen hängt ein Foto auf, Antippen nimmt es ab,
// Ziehen verschiebt es. Nach „Prüfen“ zeichnet jedes Foto seine Diagonale (gleiches Format = gleiche Schräge), am Ende sind die Bilder zu sehen.
import { useMemo, useState } from "react";
import type { Punkt } from "../../content/knobel";
import { groesse, passtHin, ueberEck, type Rechteck, type RechteckeBrett } from "../../content/knobel/art-rechtecke";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { Ebene, Gitter } from "./Ebene";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import "./rechtecke.css";

const zelle = (p: Punkt): [number, number] => [Math.floor(p[0]), Math.floor(p[1])];
const drin = ([x, y, b, h]: Rechteck, [u, v]: [number, number]) => u >= x && u < x + b && v >= y && v < y + h;

/** Bild im Foto: Berge, Schiff oder Baum. Himmel und Boden strecken sich mit dem Format, Schiff, Baum und Sonne behalten ihre Form */
const Motiv = ({ b, h, art, zeigt }: { b: number; h: number; art: number; zeigt: number }) => {
  const m = art % 3, breit = b - 0.32, hoch = h - 0.32, klein = Math.min(breit, hoch), flach = { x: 0, y: 0, width: breit, height: hoch, viewBox: "0 0 20 12", preserveAspectRatio: "none" };
  return (
    <svg className={`motiv m${m}`} x={0.16} y={-h + 0.16} width={breit} height={hoch} style={{ opacity: zeigt }} aria-hidden="true">
      <svg {...flach}>
        <rect className="himmel" width="20" height="12" />
        {m === 0 ? <><path className="fern" d="M0 9L5 3L9 8L13 4L20 10V12H0Z" /><path className="nah" d="M0 10Q6 7 11 10T20 9V12H0Z" /></> : m === 1 ? <path className="fern" d="M0 8H20V12H0Z" /> : <path className="nah" d="M0 9.5Q10 6.5 20 9.5V12H0Z" />}
      </svg>
      {m > 0 && <svg x={(breit - 0.8 * klein) / 2} y={0.72 * hoch - 0.62 * klein} width={0.8 * klein} height={0.8 * klein} viewBox="0 0 10 10">{m === 1 ? <path className="nah" d="M1 7L4.6 1V7ZM5.2 7V2L8.6 7ZM0 7.4H10L8.4 9.4H1.6Z" /> : <path className="fern" d="M4.4 9.4V7H2.4L5 .8L7.6 7H5.6V9.4Z" />}</svg>}
      <circle className="sonne" cx={breit - 0.2 * klein} cy={0.2 * klein} r={0.1 * klein} style={{ strokeWidth: 0.025 * klein }} />
    </svg>
  );
};

export default function RechteckeAnsicht({ brett, stand, onStand, stellen }: BrettProps<RechteckeBrett>) {
  const { spalten, zeilen, fenster = [] } = brett, flaeche = { xMin: 0, xMax: spalten, yMin: 0, yMax: zeilen, rand: 0.16 }, liste = stand.rechtecke;
  const mitten = useMemo(() => Array.from({ length: spalten * zeilen }, (_, i): Punkt => [(i % spalten) + 0.5, Math.floor(i / spalten) + 0.5]), [spalten, zeilen]);
  const stelle = JSON.stringify(liste), [hinweis, sag] = useHinweis(stelle);
  const [anfang, setAnfang] = useState<{ bei: [number, number]; zu: string } | null>(null);
  /** entsteht gerade beim Ziehen; alt = Nummer des Fotos, das verschoben wird */
  const [entwurf, setEntwurf] = useState<{ r: Rechteck; alt: number } | null>(null);
  const t = useAblauf(), { ablauf } = useLage(), hier = anfang?.zu === stelle ? anfang.bei : null;
  const viele = brett.name?.viele ?? "Fotos", eins = brett.name?.eins ?? "Foto";

  const nummer = (z: [number, number]) => liste.findIndex((r) => drin(r, z));
  const haenge = (r: Rechteck, alt: number) => {
    setAnfang(null);
    if (!passtHin(brett, liste, r, alt)) { sag(fenster.some((f) => !passtHin({ ...brett, fenster: [f] }, [], r)) ? "Dort ist das Fenster." : `Dort hängt schon ein ${eins}.`); return; }
    onStand?.({ art: "rechtecke", rechtecke: alt < 0 ? [...liste, r] : liste.map((q, i) => (i === alt ? r : q)) });
  };
  const tippe = (p: Punkt) => {
    const z = zelle(p), i = nummer(z);
    if (hier) { if (hier[0] === z[0] && hier[1] === z[1]) setAnfang(null); else haenge(ueberEck(hier, z), -1); return; }
    if (i >= 0) { onStand?.({ art: "rechtecke", rechtecke: liste.filter((_, k) => k !== i) }); return; }
    if (fenster.some((f) => drin(f, z))) { sag("Dort ist das Fenster."); return; }
    setAnfang({ bei: z, zu: stelle });
  };
  const ziehe = (von: Punkt, nach: Punkt, fertig: boolean) => {
    const a = zelle(von), b = zelle(nach), alt = nummer(a);
    if (fertig) setEntwurf(null);
    if (a[0] === b[0] && a[1] === b[1]) { if (fertig) tippe(nach); else setEntwurf(null); return; }
    const q = liste[alt], r: Rechteck = alt < 0 ? ueberEck(a, b) : [Math.max(0, Math.min(spalten - q[2], q[0] + b[0] - a[0])), Math.max(0, Math.min(zeilen - q[3], q[1] + b[1] - a[1])), q[2], q[3]];
    if (fertig) haenge(r, alt); else setEntwurf({ r, alt });
  };
  const markiert = (r: Rechteck) => stellen?.some((s) => s.join() === r.join());
  return (
    <MitFuss
      klasse="knb-rechtecke" spielt={!!onStand} hinweis={hinweis}
      mehr={<p className="knb-noch">{hier ? "Jetzt das Kästchen in der Ecke gegenüber antippen." : entwurf ? <span className="mass">{groesse(entwurf.r)}</span> : liste.length ? `${eins} antippen nimmt es ab.` : "Von Ecke zu Ecke ziehen."}</p>}
      feld={
        <Ebene
          klasse="knb-wand" flaeche={flaeche} erlaubt={mitten} spielt={!!onStand} fuss={FUSS} sag={(p) => `Spalte ${zelle(p)[0] + 1}, Zeile ${zelle(p)[1] + 1}`}
          name={`Wand mit ${spalten} mal ${zeilen} Kästchen${fenster.length ? " und einem Fenster" : ""}. ${liste.length ? `${viele}: ${liste.map(groesse).join(", ")}.` : "Noch leer."}`}
          onTipp={tippe} onAufziehen={ziehe}
        >
          {({ px }) => (
            <>
              <Gitter flaeche={flaeche} />
              <rect className="wandrand" x={0} y={-zeilen} width={spalten} height={zeilen} strokeWidth={2.5 / px} />
              {fenster.map(([x, y, b, h], i) => (
                <g key={i} className="fenster" strokeWidth={3 / px}><rect x={x + 0.08} y={-y - h + 0.08} width={b - 0.16} height={h - 0.16} /><path d={`M${x + b / 2} ${-y - h + 0.08}v${h - 0.16}M${x + 0.08} ${-y - h / 2}h${b - 0.16}`} /></g>
              ))}
              {liste.map((r, i) => {
                const [x, y, b, h] = r, weit = t === null ? 0 : teil(t, (0.6 * i) / Math.max(1, liste.length), 0.4 + (0.6 * i) / Math.max(1, liste.length)), dl = Math.hypot(b, h) - 0.4, k = Math.max(1, px / 80), mw = Math.min(46 * k, (b - 0.24) * px);
                return (
                  <g key={r.join()} className={"foto" + (markiert(r) ? " markiert" : "") + (entwurf?.alt === i ? " blass" : "")} transform={`translate(${x} ${-y})`}>
                    <rect className="rahmen" x={0.05} y={-h + 0.05} width={b - 0.1} height={h - 0.1} rx={0.06} strokeWidth={(markiert(r) ? 3.5 : 1.5) / px} />
                    <rect className="bild" x={0.16} y={-h + 0.16} width={b - 0.32} height={h - 0.32} />
                    {ablauf?.status === "ok" && t !== null && <Motiv b={b} h={h} art={i} zeigt={teil(t, 0.7, 1)} />}
                    {weit > 0 && <line className="schraege" x1={0.16} y1={-0.16} x2={b - 0.16} y2={-h + 0.16} strokeWidth={2.5 / px} strokeDasharray={`${dl * weit} ${dl * 2}`} style={{ opacity: ablauf?.status === "ok" ? 1 - teil(t!, 0.7, 1) : 1 }} />}
                    <g className="mass" style={{ opacity: ablauf?.status === "ok" && t !== null ? 1 - teil(t, 0.7, 1) : 1 }}><rect x={b / 2 - (0.5 * mw) / px} y={-h / 2 - (11 * k) / px} width={mw / px} height={(22 * k) / px} rx={(11 * k) / px} /><text x={b / 2} y={-h / 2} fontSize={((mw < 46 * k ? 12.5 : 15) * k) / px}>{groesse(r)}</text></g>
                  </g>
                );
              })}
              {hier && <rect className="anfang" x={hier[0] + 0.06} y={-hier[1] - 0.94} width={0.88} height={0.88} rx={0.1} strokeWidth={3 / px} />}
              {entwurf && <rect className={"entwurf" + (passtHin(brett, liste, entwurf.r, entwurf.alt) ? "" : " nein")} x={entwurf.r[0] + 0.05} y={-entwurf.r[1] - entwurf.r[3] + 0.05} width={entwurf.r[2] - 0.1} height={entwurf.r[3] - 0.1} rx={0.06} strokeWidth={3 / px} />}
            </>
          )}
        </Ebene>
      }
    />
  );
}
