// Ansicht der Brettart „flugbahn“: oben Boden, Höhenlinien, Start, Sterne und Plattform, darunter je Sekunde ein Schalter genau unter seinem Stück Flug. Die Bahn
// erscheint erst nach „Prüfen“, der vorige Flug bleibt grau stehen. Unter den Schaltern steht das Tempo nach jeder Sekunde (laufend oder nach dem Prüfen).
import { useId } from "react";
import { flug, schubWort, type FlugbahnBrett, type FlugbahnStand } from "../../content/knobel/art-flugbahn";
import { useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./flugbahn.css";

const WEIT = 366, OBEN = 238, SCHALTER = 56, TEMPO = 42, BODEN = 24, minus = (n: number) => String(n).replace("-", "−"), em = (px: number) => `calc(var(--u) * ${px / 40})`;

export default function FlugbahnAnsicht({ brett, stand, onStand }: BrettProps<FlugbahnBrett>) {
  const { sekunden: T, sterne, plattform } = brett, spielt = !!onStand, kappe = useId(), t = useAblauf(), { geprueft, ablauf } = useLage(), schub = stand.schub;
  const breit = Math.min(47, 352 / T), links = (WEIT - T * breit) / 2, X = (s: number) => links + s * breit;
  const jetzt = flug(brett, schub), zeigt = t !== null, frueher = geprueft?.art === "flugbahn" && !(zeigt && t === 1) ? (geprueft as FlugbahnStand).schub : null, grau = frueher && frueher.join() !== schub.join() ? flug(brett, frueher) : null;
  // 0 bis 160 m; fliegt ein Versuch höher, wird das Bild kleiner
  const hoechste = Math.max(158, brett.hoehe, plattform, ...(zeigt ? bisBoden(jetzt) : []), ...(grau ? bisBoden(grau) : [])), oben = Math.ceil((hoechste * 1.13) / 10) * 10, P = (OBEN - BODEN - 8) / oben, Y = (h: number) => OBEN - BODEN - h * P;
  // ---- Flug: gleichmäßig nach rechts, bis zum Ende oder bis zum Aufschlag ----
  const ende = jetzt.aufschlag ? aufprall(jetzt.tempo[jetzt.aufschlag - 1], jetzt.hoehe[jetzt.aufschlag - 1], jetzt.tempo[jetzt.aufschlag]) + jetzt.aufschlag - 1 : T;
  const zeit = !zeigt ? 0 : t < 1 ? Math.min(ende, (t / 0.94) * ende) : ende, s = Math.min(T - 1, Math.floor(zeit)), hoehe = zeigt ? hoeheBei(jetzt, zeit) : brett.hoehe, gut = ablauf?.status === "ok" && t === 1;
  const daneben = zeigt ? sterne.map(([n, h]) => zeit >= n && jetzt.hoehe[n] !== h) : [], hat = zeigt ? sterne.map(([n, h]) => zeit >= n && jetzt.hoehe[n] === h) : [];
  const schalte = (i: number, um = 1) => { onStand?.({ art: "flugbahn", schub: schub.map((x, k) => (k === i ? (x + um + brett.stufen) % brett.stufen : x)) } satisfies FlugbahnStand); };
  useTasten(spielt, (taste) => { const i = Number(taste) - 1; if (!/^[1-9]$/.test(taste) || i >= T) return false; schalte(i); return true; });
  const abstand = oben > 240 ? 80 : 40, fein = abstand / 4, werte = brett.tacho || t === 1 ? jetzt.tempo.slice(1) : !zeigt && grau ? grau.tempo.slice(1) : null, alt = !brett.tacho && t !== 1, letzte = (alt ? grau : jetzt)?.aufschlag || T;
  const flamme = zeigt && t < 1 ? schub[s] / (brett.stufen - 1) : 0, liegt = zeigt && t === 1 && !!jetzt.aufschlag;
  // läuft die Bahn zuletzt durch das Schild der Plattform, weicht es nach oben oder unten aus
  const vorher = jetzt.hoehe[T - 1], amSchild = vorher === undefined || jetzt.hoehe[T] === undefined ? Infinity : (vorher + jetzt.hoehe[T]) / 2 - plattform, schildAb = zeigt && Math.abs(amSchild * P) < 16 ? (amSchild > 0 ? 19 : -9) : 4;
  return (
    <div className="knb knb-flugbahn" style={masse(WEIT / 40, (OBEN + SCHALTER + TEMPO) / 40)}>
      <svg className="knb-svg" viewBox={`0 0 ${WEIT} ${OBEN}`} style={{ width: em(WEIT), height: em(OBEN) }} role="img" aria-label={`Start auf ${brett.hoehe} m mit ${minus(brett.tempo)} m/s.${sterne.map(([n, h], i) => ` Stern nach ${n} Sekunden auf ${h} m${hat[i] ? ", eingesammelt" : ""}.`).join("")} Plattform auf ${plattform} m.${t === 1 ? ` Höhen nach jeder Sekunde: ${jetzt.hoehe.slice(1, (jetzt.aufschlag || T + 1)).join(", ")} m.` : ""}`}>
        <rect className="himmel" x={1} y={1} width={WEIT - 2} height={OBEN - 2} rx={12} />
        <clipPath id={kappe}><rect x={2} y={2} width={WEIT - 4} height={OBEN - 4} rx={11} /></clipPath>
        <g clipPath={`url(#${kappe})`}>
          {Array.from({ length: Math.floor(oben / fein) }, (_, i) => (i + 1) * fein).map((h) => <path key={h} className={h % abstand ? "linie" : "linie dick"} d={`M0,${Y(h)}H${WEIT}`} />)}
          {Array.from({ length: T + 1 }, (_, i) => <path key={i} className="takt" d={`M${X(i)},${Y(oben)}V${Y(0)}`} />)}
          <rect className="boden" x={0} y={Y(0)} width={WEIT} height={BODEN + 2} />
          {sterne.map(([n, h]) => <path key={n} className="lot" d={`M${X(n)},${Y(h) + 11}V${Y(0)}`} />)}
          {grau && <path className="bahn alt" d={bahn(grau, X, Y)} />}
          {zeigt && <path className="bahn" d={bahn(jetzt, X, Y, zeit)} />}
        </g>
        <g className="hoehen" aria-hidden="true">{Array.from({ length: Math.floor(oben / abstand) }, (_, i) => (i + 1) * abstand).filter((h) => zeigt || Y(h) - 6 < Y(brett.hoehe) - 38 || Y(h) - 6 > Y(brett.hoehe) + 8).map((h) => <text key={h} x={links > 24 ? 5 : 6} y={Y(h) - 6}>{h} m</text>)}</g>
        <g className="sekunden" aria-hidden="true">{sterne.map(([n]) => <text key={n} x={X(n)} y={OBEN - 9}>nach {n} s</text>)}<text x={X(T) - 4} y={OBEN - 9} className="ende">nach {T} s</text></g>
        <g className={"platte" + (gut ? " da" : "")}><path d={`M${X(T) - 0.3 * breit},${Y(plattform) + 3}H${WEIT - 2}`} />{plattform > 0 && <path className="stuetze" d={`M${X(T) - 0.12 * breit},${Y(plattform) + 5}V${Y(0)}`} />}{!gut && <text x={X(T) - 0.3 * breit - 4} y={Math.min(Y(0) - 7, Y(plattform) + schildAb)}>{plattform} m</text>}</g>
        {sterne.map(([n, h], i) => <g key={n} className={"stern" + (hat[i] ? " hat" : daneben[i] ? " weg" : "")} transform={`translate(${X(n)} ${Y(h)})`}><path d={STERN} />{daneben[i] && <path className="kreuz" d="M-5,-5L5,5M-5,5L5,-5" />}{!hat[i] && <text x={n >= T - 2 ? -11 : 12} y={h > oben - 14 ? 14 : -9} className={n >= T - 2 ? "vor" : ""}>{h} m</text>}</g>)}
        {!zeigt && <Tempo x={X(0)} y={Y(brett.hoehe)} v={brett.tempo} hoehe={brett.hoehe} P={P} />}
        <g className={"rakete" + (liegt ? " liegt" : "")} transform={`translate(${X(zeit)} ${Y(Math.max(0, hoehe))})${liegt ? " rotate(68)" : ""}`}>
          {flamme > 0 && <path className="feuer" d={`M-4,-1Q0,${10 + 16 * flamme + 3 * Math.sin(zeit * 40)} 4,-1Z`} />}
          <path className="flosse" d="M-5,-8L-8,1H-3.5ZM5,-8L8,1H3.5Z" /><path className="rumpf" d="M-5,-1V-15Q-5,-23 0,-28Q5,-23 5,-15V-1Z" /><circle cx={0} cy={-15.5} r={2.6} />
        </g>
      </svg>
      <div className="fb-schalter" role="group" aria-label="Triebwerk je Sekunde" style={{ height: em(SCHALTER), width: em(T * breit), gridTemplateColumns: `repeat(${T}, 1fr)` }}>
        {schub.map((x, i) => {
          const bild = <><small aria-hidden="true">{i + 1}</small><svg viewBox="-12 -15 24 30" aria-hidden="true"><path className="duese" d="M-5,-14H5L7,-7H-7Z" />{x > 0 && <path className="feuer" d={x === brett.stufen - 1 ? "M-6.5,-5Q-8,4 0,15Q8,4 6.5,-5Z" : "M-4,-5Q-4.6,0 0,5.5Q4.6,0 4,-5Z"} />}</svg><b>{schubWort(brett, x)}</b></>, klasse = `fb-feld s${x === 0 ? 0 : x === brett.stufen - 1 ? 2 : 1}` + (zeigt && t < 1 && i === s ? " laeuft" : "");
          return spielt ? <button key={i} type="button" className={`knb-karte ${klasse}`} data-keep-enter aria-label={`Sekunde ${i + 1}: Triebwerk ${schubWort(brett, x)}`} onClick={() => schalte(i)}>{bild}</button> : <span key={i} className={`knb-karte ${klasse}`} role="img" aria-label={`Sekunde ${i + 1}: Triebwerk ${schubWort(brett, x)}`}>{bild}</span>;
        })}
      </div>
      <div className={"fb-tempo" + (alt ? " alt" : "")} style={{ height: em(TEMPO) }}>
        {werte && <><p style={{ width: em(T * breit), gridTemplateColumns: `repeat(${T}, 1fr)` }}>{werte.map((v, i) => <span key={i}>{i < letzte ? minus(v) : ""}</span>)}</p><small>{alt ? "Voriger Flug: " : ""}Tempo nach jeder Sekunde in m/s</small></>}
      </div>
    </div>
  );
}
type Flug = ReturnType<typeof flug>;
const bisBoden = (f: Flug) => f.hoehe.slice(0, f.aufschlag || undefined);
const hoeheBei = (f: Flug, z: number) => { const i = Math.min(f.hoehe.length - 2, Math.floor(z)), u = z - i; return f.hoehe[i] + f.tempo[i] * u + ((f.tempo[i + 1] - f.tempo[i]) * u * u) / 2; };
/** Bruchteil der Sekunde, nach dem die Höhe 0 ist */
const aufprall = (v: number, h: number, nach: number) => { const a = (nach - v) / 2; return a ? (-v - Math.sqrt(v * v - 4 * a * h)) / (2 * a) : -h / v; };
/** Bahn aus Parabelstücken bis zur Zeit bis (fehlt = ganz bzw. bis zum Aufschlag) */
function bahn(f: Flug, X: (s: number) => number, Y: (h: number) => number, bis = Infinity): string {
  const n = f.hoehe.length - 1, schluss = Math.min(bis, f.aufschlag ? f.aufschlag - 1 + aufprall(f.tempo[f.aufschlag - 1], f.hoehe[f.aufschlag - 1], f.tempo[f.aufschlag]) : n);
  let d = `M${X(0)},${Y(f.hoehe[0])}`;
  for (let i = 0; i < n && i < schluss; i++) { const u = Math.min(1, schluss - i); d += `Q${X(i + u / 2).toFixed(1)},${Y(f.hoehe[i] + (f.tempo[i] * u) / 2).toFixed(1)} ${X(i + u).toFixed(1)},${Y(hoeheBei(f, i + u - 1e-9)).toFixed(1)}`; }
  return d;
}
const STERN = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 4.4 : 10.5, w = (i * Math.PI) / 5; return `${i ? "L" : "M"}${(r * Math.sin(w)).toFixed(1)},${(-r * Math.cos(w)).toFixed(1)}`; }).join("") + "Z";
/** Starttempo als Pfeil mit Zahl neben der Rakete, dazu die Starthöhe */
function Tempo({ x, y, v, hoehe }: { x: number; y: number; v: number; hoehe: number; P: number }) {
  const lang = Math.sign(v) * (16 + Math.abs(v) * 0.7), ab = y - 12 + lang / 2;
  return <g className="starttempo">{v !== 0 && <path d={`M${x + 17},${ab}V${ab - lang}m-4.5,${Math.sign(v) * 6.5}l4.5,${-Math.sign(v) * 6.5}l4.5,${Math.sign(v) * 6.5}`} />}<text x={x + (v ? 26 : 13)} y={y - 18}>{v ? `${Math.abs(v)} m/s` : "steht"}</text><text x={x + (v ? 26 : 13)} y={y - 4} className="hoch">{hoehe} m</text></g>;
}
