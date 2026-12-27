// Ansicht der Brettart „gleis“: oben das Streckenbild (beide Achsen im gleichen Maßstab), darunter Plätze und Karten. Bei fester Höhe wächst das Bild beim Legen
// mit, sonst erscheint es erst nach „Prüfen“ bis zum ersten Knick. Dann fährt der Zug los und kippt dort sanft zur Seite.
import { useEffect, useId, useState, type CSSProperties } from "react";
import { endhoehe, gleisTerm, knick, strecken, summanden, type GleisBrett, type GleisStand } from "../../content/knobel/art-gleis";
import { MathView } from "../content/MathView";
import { gesprochen, Term, termTex } from "./Gesetzt";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { usePlaetze } from "./usePlaetze";
import "./gleis.css";

const WEIT = 366, em = (px: number) => `calc(var(--u) * ${px / 40})`, BAHNSTEIG = 0.8, REIHE = 54, FACH = 48;
type Strecke = ReturnType<typeof strecken>[number];
const wert = (k: readonly number[], x: number) => ((k[0] * x + k[1]) * x + k[2]) * x, steigung = (k: readonly number[], x: number) => (3 * k[0] * x + 2 * k[1]) * x + k[2];

export default function GleisAnsicht({ brett, stand, onStand, stellen }: BrettProps<GleisBrett>) {
  const { karten, form, ziel } = brett, kappe = useId(), t = useAblauf(), { ablauf, geprueft, alt } = useLage(), live = form === "ziel", zwei = form === "paar", plaetze = live ? 4 : 8, steig = zwei ? 1.7 : BAHNSTEIG, bildHoch = live ? 214 : 146;
  // was gezeichnet wird: der eigene Stand, bei den anderen nur ein geprüfter (danach grau, sobald etwas anders liegt)
  const grau = !live && t === null && alt && geprueft?.art === "gleis", bild = live || t !== null ? stand : grau ? (geprueft as GleisStand) : null, alle = bild ? strecken(brett, bild) : [], knicke = alle.map((s) => knick(brett, s)), geprueftJetzt = t !== null || grau;
  const sichtbar = alle.map((s, i) => (geprueftJetzt && knicke[i] ? s.slice(0, knicke[i]!.nr + (live ? 9 : 1)) : s));
  // ---- Ausschnitt: so groß wie möglich, mindestens die geplante Länge ----
  const laenge = live || zwei ? 4 : Math.max(4, sichtbar[0]?.length ?? 0), punkte = [0, ...(ziel === undefined ? [] : [ziel]), ...sichtbar.flatMap((s) => hoehen(brett, s))], kurz = !live && geprueftJetzt && knicke.some(Boolean), tief = Math.min(kurz ? -0.5 : -1, ...punkte), hoch = Math.max(live ? 1.4 : kurz ? 0.9 : 2, ...punkte);
  // Höhen stehen an den Bahnsteigen, solange die Strecken nicht zum selben Bahnhof führen
  const an = zwei && geprueftJetzt ? alle.flatMap((s, i) => (s.length && !knicke[i] ? [{ x: s.length, y: endhoehe(brett, s) }] : [])) : [], getrennt = an.length === 1 || (an.length === 2 && an[0].y !== an[1].y);
  const oben = live ? 30 : getrennt ? 40 : kurz ? 38 : 26, leer = oben + (live ? 18 : getrennt ? 24 : 14), S = Math.min((WEIT - 8) / (laenge + BAHNSTEIG + steig + 0.2), (bildHoch - leer) / (hoch - tief)), links = (WEIT - (laenge + steig - BAHNSTEIG) * S) / 2, X = (x: number) => links + x * S, Y = (y: number) => oben + (bildHoch - leer - (hoch - tief) * S) / 2 + (hoch - y) * S;
  const enden = sichtbar.map((s) => ({ x: s.length, y: endhoehe(brett, s) })), gut = ablauf?.status === "ok" && t === 1;
  // ---- Zug: fährt bis zum ersten Knick, bei zwei Strecken nacheinander ----
  const fahrt = (i: number) => { if (t === null) return null; const vor = zwei && i === 1 && !!knicke[0], n = knicke[i] ? knicke[i]!.nr : alle[i].length, ganz = n + (knicke[i] ? 0 : (!zwei ? 0.4 : i ? 0.42 : 1.28)) + BAHNSTEIG * 0.45, u = zwei ? (i ? teil(t, 0.46, 0.88) : teil(t, 0.02, 0.44)) : teil(t, 0.02, 0.86); return { x: vor ? -BAHNSTEIG * 0.45 : -BAHNSTEIG * 0.45 + ganz * u, kippt: knicke[i] && !vor ? (zwei ? (i ? teil(t, 0.88, 1) : teil(t, 0.44, 0.56)) : teil(t, 0.86, 1)) : 0, da: !vor }; };
  const markiert = new Set(t === 1 ? stellen?.map((s) => s[0]) : []);
  const legen = usePlaetze({
    plaetze: stand.plaetze, karten: karten.length, onPlaetze: onStand && ((neu) => onStand({ art: "gleis", plaetze: neu } satisfies GleisStand)),
    name: (k) => gesprochen(gleisTerm(karten[k])), bild: (k, p) => <Aufdruck k={karten[k]} eng={p !== null} />,
  });
  const reihen = plaetze / 4, name = (p: number) => (zwei ? `Strecke ${Math.floor(p / 4) + 1}, Gleis ${(p % 4) + 1}` : `Platz ${p + 1}`);
  const start = `M${X(-BAHNSTEIG)},${Y(0)}H${X(0)}`, fertig = !live && geprueftJetzt && alle.every((q, i) => q.length > 0 && !knicke[i]), bahnhofY = live ? ziel! : fertig && (!zwei || enden[0].y === enden[1].y) ? enden[0].y : null, bahnhofX = live || zwei ? 4 : bahnhofY === null ? laenge : enden[0].x;
  // „so hoch wie möglich“: der höchste Bahnhof bisher bleibt stehen
  const [rekord, setRekord] = useState<number | null>(null), jetzt = form === "frei" && t === 1 ? bahnhofY : null, hoehe = (n: number) => `Höhe ${String(n).replace("-", "−")}`;
  useEffect(() => { if (jetzt !== null) setRekord((r) => (r === null ? jetzt : Math.max(r, jetzt))); }, [jetzt]);
  return (
    <div className={"knb knb-gleis" + (zwei ? " zwei" : "")} style={masse(WEIT / 40, (bildHoch + reihen * REIHE + 8 + Math.ceil(karten.length / 3) * FACH) / 40)}>
      <svg className="knb-svg" viewBox={`0 0 ${WEIT} ${bildHoch}`} style={{ width: em(WEIT), height: em(bildHoch) }} role="img" aria-label={beschreibung(brett, alle, geprueftJetzt)}>
        <rect className="grund" x={1} y={1} width={WEIT - 2} height={bildHoch - 2} rx={12} />
        <clipPath id={kappe}><rect x={2} y={2} width={WEIT - 4} height={bildHoch - 4} rx={11} /></clipPath>
        <g clipPath={`url(#${kappe})`}>
          <g className="gitter">{Array.from({ length: Math.ceil(WEIT / S) + 2 }, (_, i) => Math.floor(-links / S) + i).map((x) => <path key={`x${x}`} d={`M${X(x)},0V${bildHoch}`} />)}{Array.from({ length: Math.ceil(bildHoch / S) + 2 }, (_, i) => Math.ceil(hoch) + 2 - i).map((y) => <path key={`y${y}`} className={y === 0 ? "null" : ""} d={`M0,${Y(y)}H${WEIT}`} />)}</g>
          <path className="steig" d={start} />
          {live && sichtbar[0].length < 4 && <path className="steig leer" d={`M${X(4)},${Y(ziel!)}H${X(4 + steig)}`} />}
          {sichtbar.map((s, i) => <path key={i} className={`schwelle g${i}` + (grau ? " grau" : "")} d={gleise(brett, s, X, Y)} strokeDasharray={`2 ${Math.max(3.4, S * 0.1)}`} />)}
          {sichtbar.map((s, i) => <path key={i} className={`schiene g${i}` + (grau ? " grau" : gut && !zwei ? " gut" : "")} d={gleise(brett, s, X, Y)} />)}
          {bahnhofY !== null && <path className="steig" d={`M${X(bahnhofX)},${Y(bahnhofY)}H${X(bahnhofX + steig)}`} />}
          {!live && geprueftJetzt && enden.map((e, i) => e.x > 0 && !knicke[i] && bahnhofY === null && <path key={i} className="steig" d={`M${X(e.x)},${Y(e.y)}H${X(e.x + steig)}`} />)}
        </g>
        <text className="ort" x={X(-BAHNSTEIG / 2)} y={Y(0) + 15}>Start</text>
        {getrennt
          ? an.map((e, i) => <text key={i} className="ort" x={X(e.x + steig / 2)} y={Y(e.y) + (an.every((q) => q.y <= e.y) ? -9 - 20 * Math.min(1, S / 34) : 14)}>{hoehe(e.y)}</text>)
          : <Bahnhof x={X(bahnhofX + steig / 2)} y={bahnhofY === null ? 30 : Y(bahnhofY)} text={bahnhofY === null ? "?" : undefined} wort={fertig ? hoehe(bahnhofY!) : "Bahnhof"} S={S} unten={bahnhofY !== null && Y(bahnhofY) > bildHoch - 24} />}
        {rekord !== null && !gut && <text className="ort rekord" x={10} y={14}>{`bisher am höchsten: ${String(rekord).replace("-", "−")}`}</text>}
        {t !== null && alle.map((s, i) => { const f = fahrt(i)!; return f.da && s.length > 0 && <Zug key={i} nr={zwei ? i + 1 : 0} {...ortAuf(brett, s, f.x)} X={X} Y={Y} kippt={f.kippt} gross={Math.min(1, S / 34)} />; })}
        {geprueftJetzt && !grau && t === 1 && knicke.map((k, i) => k && (i === 0 || !knicke[0]) && <circle key={i} className="knick" cx={X(k.nr)} cy={Y(endhoehe(brett, alle[i].slice(0, k.nr)))} r={15} />)}
        {t === null && !grau && <Zug nr={0} x={-BAHNSTEIG * 0.45} y={0} m={0} X={X} Y={Y} kippt={0} gross={Math.min(1, S / 34)} />}
      </svg>
      <div className="gg-plaetze" style={{ width: em(WEIT) }}>
        {Array.from({ length: reihen }, (_, z) => (
          <div key={z} className={`gg-reihe g${zwei ? z : 0}`} style={{ height: em(REIHE) }}>
            {stand.plaetze.slice(z * 4, z * 4 + 4).map((_, i) => legen.platz(z * 4 + i, name(z * 4 + i), { klasse: "gg-platz" + (markiert.has(z * 4 + i) ? " gemeldet" : ""), leerBild: <span className="gg-nr" aria-hidden="true">{zwei ? i + 1 : z * 4 + i + 1}</span> }))}
          </div>
        ))}
      </div>
      <div className="pl-vorrat gg-vorrat" role="group" aria-label="Gleise" style={{ width: em(WEIT), gridAutoRows: em(FACH) } as CSSProperties}>{karten.map((_, k) => legen.vorrat(k, "gg-fach"))}</div>
    </div>
  );
}
/** Term auf der Karte; eng = auf dem Platz, bricht nach dem zweiten Summanden um; {} hält das Zeichen vorn in der zweiten Zeile als Rechenzeichen */
function Aufdruck({ k, eng }: { k: readonly number[]; eng: boolean }) {
  const s = summanden(k), zeilen = eng && s.length > 2 ? [s.slice(0, 2).join(" "), s.slice(2).join(" ")] : [s.join(" ")];
  return <span className={"gg-term" + (eng ? " eng" : "")}>{zeilen.map((z, i) => (i ? <span key={z} className="knb-term"><MathView tex={`{}${termTex(z)}`} inline big label={gesprochen(z)} /></span> : <Term key={z} text={z} />))}</span>;
}
/** kleinste und größte Höhe unterwegs */
function hoehen(b: GleisBrett, s: Strecke): number[] {
  let y = 0;
  return s.flatMap(({ karte }) => { const k = b.karten[karte], von = y; y += k[0] + k[1] + k[2]; return Array.from({ length: 11 }, (_, i) => von + wert(k, i / 10)); });
}
/** Gleise als Bézierkurven, genau (Grad 3) */
function gleise(b: GleisBrett, s: Strecke, X: (x: number) => number, Y: (y: number) => number): string {
  let y = 0;
  return s.map(({ karte }, i) => { const k = b.karten[karte], e = y + k[0] + k[1] + k[2], d = `M${X(i)},${Y(y)}C${X(i + 1 / 3)},${Y(y + k[2] / 3)} ${X(i + 2 / 3)},${Y(e - steigung(k, 1) / 3)} ${X(i + 1)},${Y(e)}`; y = e; return d; }).join("");
}
/** Höhe und Steigung bei x; vor dem Start und hinter dem Ende waagerecht */
function ortAuf(b: GleisBrett, s: Strecke, x: number): { x: number; y: number; m: number } {
  if (x <= 0) return { x, y: 0, m: 0 };
  const n = Math.min(s.length, Math.floor(x)), y = endhoehe(b, s.slice(0, n));
  // genau am Gleisende: Steigung des Gleises davor
  if (n > 0 && x - n < 1e-6 && x <= s.length) return { x, y, m: steigung(b.karten[s[n - 1].karte], 1) };
  return n === s.length ? { x, y, m: 0 } : { x, y: y + wert(b.karten[s[n].karte], x - n), m: steigung(b.karten[s[n].karte], x - n) };
}
function Zug({ x, y, m, X, Y, kippt, gross, nr }: { x: number; y: number; m: number; X: (x: number) => number; Y: (y: number) => number; kippt: number; gross: number; nr: number }) {
  return (
    <g className={`zug z${nr}`} transform={`translate(${X(x)} ${Y(y)}) rotate(${(-Math.atan(m) * 180) / Math.PI + kippt * 38}) translate(${kippt * 9} ${-kippt * 5}) scale(${gross})`}>
      <path className="wagen" d="M-15,-4.5V-17H1V-11H13Q15,-11 15,-8V-4.5Z" /><path className="fenster" d="M-11.5,-14H-6.5V-9.5H-11.5ZM-4,-14H-1V-9.5H-4Z" /><path className="wagen" d="M7,-11V-17H11V-11Z" />
      <circle cx={-9.5} cy={-3.4} r={3.4} /><circle cx={0} cy={-3.4} r={3.4} /><circle cx={9.5} cy={-3.4} r={3.4} />{nr > 0 && <text x={5} y={-7.6}>{nr}</text>}
    </g>
  );
}
function Bahnhof({ x, y, text, wort, S, unten }: { x: number; y: number; text?: string; wort: string; S: number; unten: boolean }) {
  const g = Math.min(1, S / 36);
  return <g className="bahnhof" transform={`translate(${Math.min(x, WEIT - 26)} ${y - (text ? 0 : 3)})`}><path transform={`scale(${g})`} d="M-14,0V-13H14V0ZM-17,-13L0,-24L17,-13Z" />{text ? <text y={-5}>{text}</text> : <path className="tuer" transform={`scale(${g})`} d="M-4,0V-8H4V0Z" />}<text className="ort" y={unten ? -24 * g - 9 : text ? 12 : 18}>{wort}</text></g>;
}
const beschreibung = (b: GleisBrett, alle: Strecke[], geprueft: boolean) => (alle.some((s) => s.length) ? `${geprueft ? "Geprüfte Strecke" : "Strecke"}: ${alle.map((s) => `${s.length} ${s.length === 1 ? "Gleis" : "Gleise"}, Ende auf Höhe ${String(endhoehe(b, s)).replace("-", "−")}`).join("; ")}.` : "Start auf Höhe 0, noch keine Strecke.");
