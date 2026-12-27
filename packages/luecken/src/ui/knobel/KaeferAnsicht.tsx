// Käfer ohne Ende: Anlauf und Schleife als Karten, darüber der Weg. Auf dem Strahl steht jeder Schritt in einer eigenen Zeile, im Gitter bleibt die Spur liegen.
// Der Punkt, dem er sich nähert, erscheint erst am Ende des Ablaufs.
import { useId } from "react";
import type { KaeferBrett, KaeferStand } from "../../content/knobel/art-kaefer";
import { etwa, KAEFER_RICHTUNG, kaeferEnde, kaeferLauf } from "../../content/knobel/art-kaefer";
import { teil, useAblauf, useLage } from "./lage";
import { Steckreihe, useReihen } from "./Steckreihe";
import type { BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./kaefer.css";

const NAME = ["nach rechts", "nach links", "aussetzen", "nach oben", "nach unten"], DREH = [0, 180, 0, -90, 90], SCHRITTE = 16, ZEILEN = 8;
const r2 = (x: number) => Math.round(x * 100) / 100, komma = (x: number) => String(x).replace(".", ",").replace("-", "−");
const Karte = ({ k }: { k: number }) => <svg viewBox="0 0 24 24" className="kfr-zeichen" aria-hidden="true">{k === 2 ? <circle cx="12" cy="12" r="6.5" /> : <path transform={`rotate(${DREH[k]} 12 12)`} d="M4,12H20M13.5,5.5 20,12 13.5,18.5" />}</svg>;
const Kaefer = ({ dreh }: { dreh: number }) => (
  <g className="kfr-kaefer" transform={`rotate(${dreh})`}><path className="kfr-glied" d="M-5,-7l-3,-4M2,-8l1,-4M-5,7l-3,4M2,8l1,4" /><circle className="kfr-kopf" cx="8.6" r="4.6" /><ellipse rx="10" ry="8.2" cx="-1" /><path d="M9,-0H-11" /><path className="kfr-dunkel" d="M-6,-4m-1.7,0a1.7,1.7 0 1 0 3.4,0a1.7,1.7 0 1 0 -3.4,0M-6,4m-1.7,0a1.7,1.7 0 1 0 3.4,0a1.7,1.7 0 1 0 -3.4,0M2,-4m-1.7,0a1.7,1.7 0 1 0 3.4,0a1.7,1.7 0 1 0 -3.4,0M2,4m-1.7,0a1.7,1.7 0 1 0 3.4,0a1.7,1.7 0 1 0 -3.4,0" /></g>
);
const Blatt = () => <g className="kfr-blatt"><path d="M0,0C-13,-6 -13,-19 0,-27C13,-19 13,-6 0,0Z" /><path d="M0,0V-20" /></g>;

/** Bild bekommt den Lauf bis zur Stelle bis (Schritt und Bruchteil) */
interface BildProps { brett: KaeferBrett; lauf: [number, number][] | null; bis: number; alt: [number, number][] | null; ende: [number, number] | null; richtung: number; /** Schritte der Schleife */ runde: number }
const amOrt = (lauf: [number, number][], bis: number): [number, number] => { const i = Math.min(lauf.length - 1, Math.floor(bis)), j = Math.min(lauf.length - 1, i + 1), f = bis - i; return [lauf[i][0] + (lauf[j][0] - lauf[i][0]) * f, lauf[i][1] + (lauf[j][1] - lauf[i][1]) * f]; };

function Strahl({ brett, lauf, bis, alt, ende, richtung }: BildProps) {
  const [von, zu] = brett.strahl!, X = (x: number) => 20 + ((x - von) / (zu - von)) * 326, zehn = [5, 10, 20, 25, 50].find((s) => (zu - von) / s <= 9) ?? 50, ort = lauf ? amOrt(lauf, bis) : brett.start, y0 = 62, zeile = (i: number) => y0 + 26 + Math.min(i, ZEILEN - 1) * 13;
  const treppe = (l: [number, number][], weit: number) => l.slice(1).flatMap((p, i) => { if (i > weit || i >= ZEILEN) return []; const e = i + 1 > weit ? amOrt(l, weit) : p; return [<path key={i} d={`M${r2(X(l[i][0]))},${zeile(i)}H${r2(X(e[0]))}${i + 1 <= weit && i + 1 < ZEILEN ? `V${zeile(i + 1)}` : ""}`} />]; });
  return (
    <svg viewBox="0 0 366 212" role="img" aria-label={`Zahlenstrahl von ${von} bis ${zu}, Käfer bei ${brett.start[0]}, Blatt bei ${brett.ziel[0]}, erster Schritt ${komma(brett.schritt)}${ende ? `. Der Käfer nähert sich ${etwa(ende[0])}` : ""}.`}>
      <path className="kfr-hilfe" d={`M${r2(X(brett.ziel[0]))},${y0 + 24}V188`} />
      <path className="kfr-achse" d={`M8,${y0}H358`} />
      {Array.from({ length: Math.floor((zu - von) / zehn) + 1 }, (_, i) => von + i * zehn).map((z) => <g key={z}><path className="kfr-achse" d={`M${r2(X(z))},${y0 - 5}v10`} /><text className="kfr-zahl" x={r2(X(z))} y={y0 + 14}>{z}</text></g>)}
      <g transform={`translate(${r2(X(brett.ziel[0]))} ${y0 - 1})`}><Blatt /></g>
      <text className="kfr-zielzahl" x={r2(X(brett.ziel[0]))} y={y0 - 40}>{brett.ziel[0]}</text>
      {alt && <g className="kfr-spur alt">{treppe(alt, 99)}</g>}
      {lauf && <g className="kfr-spur">{treppe(lauf, bis)}</g>}
      {!lauf && !alt && <g className="kfr-mass"><path d={`M${r2(X(brett.start[0]))},${y0 + 38}H${r2(X(brett.start[0] + brett.schritt))}m0,-6v12M${r2(X(brett.start[0]))},${y0 + 32}v12`} /><text x={r2(X(brett.start[0] + brett.schritt / 2))} y={y0 + 54}>1. Schritt</text></g>}
      {ende && <><path className="kfr-endlinie" d={`M${r2(X(ende[0]))},${y0 + 24}V190`} /><text className="kfr-endzahl" x={r2(Math.max(38, Math.min(328, X(ende[0]))))} y="202">{etwa(ende[0])}</text></>}
      <g transform={`translate(${r2(X(ort[0]))} ${y0 - 9})`}><Kaefer dreh={richtung} /></g>
    </svg>
  );
}
function Gitter({ brett, lauf, bis, alt, ende, richtung, runde }: BildProps) {
  const W = 15, u = 10.6, X = (x: number) => r2(x * u), Y = (y: number) => r2(-y * u), ort = lauf ? amOrt(lauf, bis) : brett.start, [zx, zy] = brett.ziel, linien = Array.from({ length: 2 * W + 1 }, (_, i) => i - W), id = useId();
  const weg = (l: [number, number][], weit: number) => { const n = Math.floor(weit); return `M${l.slice(0, n + 1).map(([x, y]) => `${X(x)},${Y(y)}`).join("L")}${n < l.length - 1 ? `L${amOrt(l, weit).map((v, i) => (i ? Y(v) : X(v))).join()}` : ""}`; };
  const teile = [zx ? `${Math.abs(zx)} ${zx > 0 ? "rechts" : "links"}` : "", zy ? `${Math.abs(zy)} ${zy > 0 ? "hoch" : "runter"}` : ""].filter(Boolean).join(", ");
  // Lupe am Ende: so stark vergrößert, wie eine Runde die Schritte verkleinert; rechts, auf der freien Seite
  const mal = 2 ** Math.max(2, runde), ecke = ende ? ([98, ende[1] > 0 ? 98 : -98] as const) : null, nah = lauf?.slice(Math.max(0, lauf.length - 1 - 13));
  return (
    <svg viewBox="-166 -166 332 332" role="img" aria-label={`Gitter mit dem Käfer in der Mitte. Das Blatt liegt ${teile}. Der erste Schritt ist ${komma(brett.schritt)} Kästchen lang.`}>
      <rect className="kfr-feld" x="-162" y="-162" width="324" height="324" rx="8" />
      <path className="kfr-gitter" d={linien.map((i) => `M${X(i)},${Y(W)}V${Y(-W)}M${X(-W)},${Y(i)}H${X(W)}`).join("")} />
      <path className="kfr-gitter fuenf" d={linien.filter((i) => i % 5 === 0).map((i) => `M${X(i)},${Y(W)}V${Y(-W)}M${X(-W)},${Y(i)}H${X(W)}`).join("")} />
      <path className="kfr-hilfe" d={`M0,0H${X(zx)}V${Y(zy)}`} />
      {alt && <path className="kfr-spur alt" d={weg(alt, 99)} />}
      {lauf && <path className="kfr-spur" d={weg(lauf, bis)} />}
      <g transform={`translate(${X(zx)} ${Y(zy)})`}><Blatt /><circle className="kfr-punkt" r="3" /></g>
<g className="kfr-schild"><rect x="-159" y="-159" width={26 + teile.length * 7.4} height="25" rx="6" /><g transform="translate(-147 -138) scale(.68)"><Blatt /></g><text className="kfr-wo" x="-136" y="-146">{teile}</text></g>
      <g className="kfr-mass" transform="translate(-156 150)"><path d={`M0,0H${r2(brett.schritt * u)}m0,-5v10M0,-5v10`} /><text x={r2((brett.schritt * u) / 2)} y={-12}>1. Schritt</text></g>
      <g transform={`translate(${X(ort[0])} ${Y(ort[1])}) scale(${lauf ? r2(Math.max(0.62, 1 - bis * 0.06)) : 1})`}><Kaefer dreh={richtung} /></g>
      {ende && ecke && nah && <g transform={`translate(${ecke.join(" ")})`}>
        <clipPath id={id}><circle r="56" /></clipPath><circle className="kfr-lupe" r="58" />
        <g clipPath={`url(#${id})`}><path className="kfr-spur" d={`M${nah.map(([x, y]) => `${r2((x - ende[0]) * u * mal)},${r2(-(y - ende[1]) * u * mal)}`).join("L")}`} />{Math.hypot(zx - ende[0], zy - ende[1]) * u * mal < 50 && <circle className="kfr-zielpunkt" cx={r2((zx - ende[0]) * u * mal)} cy={r2(-(zy - ende[1]) * u * mal)} r="6" />}</g>
        <text className="kfr-endzahl klein" y="44">{mal}-fach</text>
      </g>}
    </svg>
  );
}

export default function KaeferAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<KaeferBrett>) {
  const spielt = !!onStand, t = useAblauf(), { geprueft, alt } = useLage(), arten = brett.strahl ? 3 : 5, [an, schleife] = stand.faecher, mitAnlauf = brett.plaetze[0] > 0;
  // ohne Anlauf kennt die Steckreihe nur die Schleife
  const steck = useReihen({ spielt, reihen: mitAnlauf ? stand.faecher : [schleife], hoechstens: mitAnlauf ? brett.plaetze : [brett.plaetze[1]], setze: (r) => onStand?.({ art: "kaefer", faecher: mitAnlauf ? r : [[], r[0]] }) });
  useTasten(spielt, (taste) => {
    if (taste === "Backspace" || taste === "Delete") return steck.zurueck();
    const k = ["ArrowRight", "ArrowLeft", "o", "ArrowUp", "ArrowDown"].indexOf(taste);
    if (k < 0 || k >= arten) return false;
    steck.druecke(k);
    return true;
  });
  const laeuft = t !== null && schleife.length > 0, lauf = laeuft ? kaeferLauf(brett, stand.faecher, SCHRITTE) : null;
  // jeder Schritt schneller als der vorige
  const zeiten = Array.from({ length: SCHRITTE }, (_, i) => 0.78 ** i), summe = zeiten.reduce((a, b) => a + b, 0);
  let bis = SCHRITTE;
  if (laeuft && t < 1) { let rest = Math.min(1, t / 0.94) * summe, i = 0; while (i < SCHRITTE && rest >= zeiten[i]) rest -= zeiten[i++]; bis = i < SCHRITTE ? i + teil(rest / zeiten[i], 0, 1) : i; }
  const s = Math.min(SCHRITTE - 1, Math.floor(bis)), karte = s < an.length ? an[s] : schleife.length ? schleife[(s - an.length) % schleife.length] : 2, erste = an[0] ?? schleife[0];
  const alteFaecher = t === null && alt && geprueft?.art === "kaefer" ? (geprueft as KaeferStand).faecher : null, dran = (nr: number, i: number) => laeuft && t < 1 && (nr === 0 ? s === i : s >= an.length && (s - an.length) % schleife.length === i);
  const richtung = !laeuft ? (erste !== undefined && erste !== 2 && KAEFER_RICHTUNG[erste] ? DREH[erste] : 0) : karte === 2 ? 0 : DREH[karte];
  const bild: BildProps = { brett, lauf, bis, alt: alteFaecher ? kaeferLauf(brett, alteFaecher, SCHRITTE) : null, ende: t === 1 ? kaeferEnde(brett, stand.faecher) : null, richtung, runde: schleife.length };
  const reihe = (nr: number, was: string) => <Steckreihe steck={steck} nr={mitAnlauf ? nr : 0} reihe={stand.faecher[nr]} spielt={spielt} was={was} inhalt={(k) => <Karte k={k} />} name={(k) => NAME[k]} klasse={(_, i) => (dran(nr, i) ? "jetzt" : "")} />;
  return (
    <div className={"knb knb-kaefer" + (brett.strahl ? " strahl" : " gitter")}>
      <div className="kfr-bild">{brett.strahl ? <Strahl {...bild} /> : <Gitter {...bild} />}</div>
      <div className="kfr-programm" style={{ "--an": brett.plaetze[0], "--sch": brett.plaetze[1] } as React.CSSProperties}>
        {mitAnlauf && <div className="kfr-anlauf"><span className="kfr-titel">Anlauf</span>{reihe(0, "Anlauf, Karte")}</div>}
        <div className="kfr-schleife"><span className="kfr-titel"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16.5,9.5A6.6,6.6 0 1 1 13.6,4.6M14.4,1.2V5.4H10" /></svg>Schleife, immer wieder</span>{reihe(1, "Schleife, Karte")}</div>
      </div>
      {(imSpiel || spielt) && (
        <div className={"kfr-knoepfe" + (spielt ? "" : " aus")} role="group" aria-label="Karten">
          {NAME.slice(0, arten).map((name, k) => <button key={k} type="button" className="knb-karte kfr-knopf" data-keep-enter disabled={!spielt || steck.voll} aria-label={name} onClick={() => steck.druecke(k)}><Karte k={k} /></button>)}
        </div>
      )}
    </div>
  );
}
