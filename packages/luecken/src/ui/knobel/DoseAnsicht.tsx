// Form „dose“ des Zahlenbretts: Zahl der Kekse eintippen. Nach „Prüfen“ kommen die Kinder nacheinander an die Dose: erst schnappt der Hund, dann
// nimmt das Kind seinen Teil. Geht ein Teil nicht auf, zerbricht ein Keks und der Film hält an.
import type { ZahlenBrett } from "../../content/knobel";
import { keksKette, type KeksKette } from "../../content/knobel/form-dose";
import { Term } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { useFeldwahl, Zeichnung, Zettel, Ziffernpult } from "./ZahlenPult";
import "./dose.css";

function Keks({ x, y, r, bruch }: { x: number; y: number; r: number; bruch?: boolean }) {
  if (bruch) return <g className="keks" transform={`translate(${x} ${y}) scale(${r / 10})`}><path d="M-2 -10A10 10 0 0 0 -2 10L-4 4L1 0L-4 -4Z" transform="translate(-3 0) rotate(-10)" /><path d="M2 -10A10 10 0 0 1 2 10L0 4L5 0L0 -4Z" transform="translate(3 0) rotate(10)" /><circle className="stueck" cx={-7} cy={-2} r={1.5} /><circle className="stueck" cx={8} cy={3} r={1.5} /></g>;
  return <g className="keks" transform={`translate(${x} ${y}) scale(${r / 10})`}><circle r={10} /><circle className="stueck" cx={-3.5} cy={-3} r={1.7} /><circle className="stueck" cx={4} cy={-1} r={1.6} /><circle className="stueck" cx={-1} cy={4.5} r={1.6} /></g>;
}
const HAAR = ["M-13 -2C-14 -16 14 -16 13 -2C9 -8 -6 -9 -13 -2Z", "M-13 3C-17 -17 17 -17 13 3C12 -5 8 -8 0 -8C-8 -8 -12 -5 -13 3Z", "M-12 -4C-16 -8 -12 -17 -5 -14C-1 -19 7 -18 9 -13C15 -12 15 -6 12 -3C8 -8 -6 -9 -12 -4Z"];
/** Kopf eines Kindes; Mitte (x, y), Größe g */
function Kopf({ nr, x, y, g }: { nr: number; x: number; y: number; g: number }) {
  return <g className={`kind k${nr}`} transform={`translate(${x} ${y}) scale(${g / 30})`}><path className="hemd" d="M-15 26C-15 15 -8 12 0 12C8 12 15 15 15 26Z" /><circle className="haut" r={13} /><path className="haar" d={HAAR[nr % 3]} /><circle className="auge" cx={-4.5} cy={0} r={1.5} /><circle className="auge" cx={4.5} cy={0} r={1.5} /><path className="mund" d="M-4 5.5Q0 8.5 4 5.5" /></g>;
}
function Hund({ x, y, g, auf }: { x: number; y: number; g: number; auf: number }) {
  return (
    <g className="hund" transform={`translate(${x} ${y}) scale(${g / 60})`}>
      <path className="fell" d="M-18 0C-24 -18 -14 -30 -2 -30H8L12 0Z" /><path className="schwanz" d="M-19 -4C-30 -8 -32 -18 -27 -22" />
      <g transform="translate(8 -38)"><path className="ohr" d="M-9 -10C-19 -10 -19 6 -13 9L-6 -3Z" /><path className="fell" d="M-10 -11C-4 -17 8 -15 11 -8L25 -5C28 -3 27 1 24 2L10 3C6 11 -8 10 -11 2Z" /><circle className="auge" cx={4} cy={-6} r={1.9} /><circle className="nase" cx={25} cy={-3.5} r={2.8} />{auf > 0 && <path className="maul" d={`M11 3L23 ${3 + 9 * auf}L24 2Z`} />}</g>
    </g>
  );
}
/** Dose mit so vielen Keksen, Zahl auf dem Schild. Passen am Anfang nicht alle hinein, ist sie da voll und leert sich im selben Verhältnis */
function Dose({ x, y, b, h, menge, anfang, text }: { x: number; y: number; b: number; h: number; menge: number; anfang: number; text: string }) {
  const r = b * 0.09, je = Math.floor((b * 0.86) / (r * 2)), reihen = Math.floor((h * 0.72) / (r * 1.5)), platz = je * reihen, zeigt = anfang > platz ? Math.ceil((menge / anfang) * platz) : menge;
  return (
    <g className="dose" transform={`translate(${x} ${y})`}>
      <path className="glas" d={`M${-b * 0.36} ${-h}H${b * 0.36}C${b * 0.36} ${-h * 0.92} ${b * 0.5} ${-h * 0.9} ${b * 0.5} ${-h * 0.78}V${-b * 0.08}Q${b * 0.5} 0 ${b * 0.42} 0H${-b * 0.42}Q${-b * 0.5} 0 ${-b * 0.5} ${-b * 0.08}V${-h * 0.78}C${-b * 0.5} ${-h * 0.9} ${-b * 0.36} ${-h * 0.92} ${-b * 0.36} ${-h}Z`} />
      {Array.from({ length: zeigt }, (_, i) => <Keks key={i} x={((i % je) - (je - 1) / 2) * r * 2 + (Math.floor(i / je) % 2 ? r * 0.5 : -r * 0.4)} y={-r * 1.2 - Math.floor(i / je) * r * 1.5} r={r * 1.02} />)}
      <rect className="schild" x={-b * 0.33} y={-h * 0.52} width={b * 0.66} height={h * 0.3} rx={5} /><text x={0} y={-h * 0.36} fontSize={Math.min(h * 0.24, b * 0.3)} textAnchor="middle" dominantBaseline="central">{text}</text>
    </g>
  );
}

/** Stand des Films: welches Kind ist dran, wie weit, wie viele Kekse sind in der Dose */
function film(kette: KeksKette, kinder: number, t: number) {
  const g = kette.grund, schritte = g ? g.kind + 1 : kinder, k = Math.min(schritte - 1, Math.floor((t * schritte) / 0.96)), p = t >= 1 ? 1 : Math.min(1, (t * schritte) / 0.96 - k);
  if (k >= kinder) return { k, p, menge: kette.staende.at(-1)!, morgen: true };
  const vor = kette.staende[2 * k], hund = kette.staende[2 * k + 1] ?? vor, nach = kette.staende[2 * k + 2] ?? hund;
  return { k, p, menge: p < 0.38 ? vor : p < 0.78 ? hund : nach, morgen: false };
}

export default function DoseAnsicht({ brett, stand, onStand, imSpiel, zettel }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), wahl = useFeldwahl(brett, stand, onStand), { hund, teile, morgen } = brett.dose!, zahl = Number(stand.texte[0]) || 0, spielt = !!onStand;
  const kette = keksKette(zahl, brett.dose!), f = t === null ? null : film(kette, teile.length, t), { grund } = kette;
  const zeilen = [...teile.map((_, k) => k), ...(morgen ? [teile.length] : [])];
  return (
    <div className="knb knb-mitpult knb-dose">
      <Zeichnung lesen={150} start={{ b: 366, h: 120 }} klasse="szene" name={f ? `In der Dose sind ${f.menge} Kekse.` : `Keksdose mit ${zahl || "unbekannt vielen"} Keksen, daneben der Hund.`}>
        {({ b, h }) => {
          const m = b / 2, u = Math.min(h, b * 0.37), boden = h - 4, dose = { b: u * 0.72, h: u * 0.88 }, oben = boden - dose.h, hx = m - dose.b * 0.5 - u * 0.52, kx = m + dose.b * 0.5 + u * 0.46;
          const p = f?.p ?? 0, scheitert = !!grund && f?.k === grund.kind, nimmt = f && !f.morgen && !scheitert ? Math.min(5, Math.round((kette.staende[2 * f.k + 1] ?? 0) / teile[f.k])) : 0, leer = scheitert && grund!.art === "leer";
          return (
            <>
              <line className="boden" x1={0} x2={b} y1={boden} y2={boden} />
              <Hund x={hx} y={boden} g={u * 0.72} auf={f && !f.morgen ? teil(p, 0.18, 0.3) * (1 - teil(p, 0.38, 0.46)) : 0} />
              <Dose x={m} y={boden} b={dose.b} h={dose.h} menge={f ? f.menge : zahl} anfang={zahl} text={f ? String(f.menge) : zahl ? String(zahl) : "?"} />
              {f && !f.morgen && <g opacity={teil(p, 0, 0.12)}><Kopf nr={f.k} x={kx + (1 - teil(p, 0, 0.14)) * Math.min(u * 0.6, b - kx - u * 0.24)} y={boden - u * 0.42} g={u * 0.42} /></g>}
              {f?.morgen && <><circle className="sonne" cx={kx + u * 0.5} cy={h * 0.2} r={u * 0.1} />{teile.map((_, k) => <Kopf key={k} nr={k} x={kx - u * 0.12 + k * u * 0.4} y={boden - u * 0.3} g={u * 0.3} />)}</>}
              {f && !f.morgen && !leer && p > 0.12 && p < 0.42 && Array.from({ length: hund }, (_, i) => { const q = teil(p, 0.14 + i * 0.03, 0.34 + i * 0.03); return <Keks key={i} x={m + (hx + u * 0.42 - m) * q} y={oben + (boden - u * 0.44 - oben) * q - Math.sin(q * Math.PI) * u * 0.14} r={u * 0.055} />; })}
              {nimmt > 0 && p > 0.5 && p < 0.96 && Array.from({ length: nimmt }, (_, i) => { const q = teil(p, 0.52 + i * 0.04, 0.72 + i * 0.04); return <Keks key={i} x={m + (kx - m) * q} y={oben + (boden - u * 0.14 - oben) * q - Math.sin(q * Math.PI) * u * 0.16} r={u * 0.055} />; })}
              {scheitert && !leer && p > 0.55 && <Keks x={m} y={oben - u * 0.02} r={u * 0.13 * teil(p, 0.55, 0.75)} bruch />}
            </>
          );
        }}
      </Zeichnung>
      <ol className={"knb-kinder" + (zeilen.length > 3 ? " viele" : "")}>
        {zeilen.map((k) => {
          const amMorgen = k === teile.length, war = f && (f.k > k || (f.k === k && f.p > 0.38)), fertig = f && (f.k > k || (f.k === k && f.p > 0.78)), hier = !!grund && grund.kind === k, menge = kette.staende;
          return (
            <li key={k} className={(f?.k === k && f.p < 1 ? "dran" : "") + (fertig && hier ? " daneben" : "")}>
              {amMorgen ? <svg viewBox="-14 -14 28 28" aria-hidden="true"><circle className="sonne" r={7} /><path className="strahlen" d="M0 -10V-13M0 10V13M-10 0H-13M10 0H13M-7 -7L-9 -9M7 7L9 9M-7 7L-9 9M7 -7L9 -9" /></svg> : <svg viewBox="-16 -17 32 34" aria-hidden="true"><Kopf nr={k} x={0} y={0} g={30} /></svg>}
              <span className="was">{amMorgen ? <><span className="lang">Am Morgen: </span>Rest durch {morgen}</> : <><b>{k + 1}.</b> Hund {hund}, dann <Term text={`1/${teile[k]}`} /></>}</span>
              <span className="spur" aria-live="off">{amMorgen ? (fertig ? `${menge.at(-1)} : ${morgen} ${hier ? "geht nicht" : `= ${menge.at(-1)! / morgen!}`}` : "") : war ? <>{menge[2 * k]} → {menge[2 * k + 1]}{fertig ? (hier ? (grund!.art === "leer" ? " leer" : " ✗") : ` → ${menge[2 * k + 2]}`) : ""}</> : ""}</span>
            </li>
          );
        })}
      </ol>
      <div className="knb-kekszeile">
      {zettel && <Zettel zettel={zettel} spalten={2} reihen={2} />}
      <div className="knb-keksfeld"><span>{brett.felder[0].titel}</span><output className={"knb-eingabe" + (spielt ? " aktiv" : "")} aria-label={`${brett.felder[0].titel}: ${stand.texte[0] || "leer"}`}>{stand.texte[0]}</output></div>
      </div>
      {(spielt || imSpiel) && <Ziffernpult wahl={wahl} aus={!spielt} name={brett.felder[0].titel ?? "die Zahl"} />}
    </div>
  );
}
