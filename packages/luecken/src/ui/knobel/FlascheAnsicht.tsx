// Flasche stapeln: Teile auf Plätze übereinander, Kegelstümpfe lassen sich umdrehen, Spitzen gehen nur ganz unten oder ganz oben. Nach „Prüfen“ läuft das
// Wasser ein, die Flasche dreht sich auf den Kopf und zurück; beide Wasserstände bleiben als Klammern stehen.
import { useId, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { cm, darfHin, FLASCHENTEILE, istSpitz, istStumpf, schichten, staende, type FlaschenBrett, type Flaschenteil, type Schicht } from "../../content/knobel/art-flasche";
import { useGreifen, type Stelle } from "./greifen";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { useZiel } from "./useZiel";
import "./flasche.css";

const E = 44, B = 40, CX = 200, r2 = (x: number) => Math.round(x * 100) / 100;
/** Schnittbild eines Teils bis zur Höhe x: unterer Rand bei y = 0, e = px für 1 cm Radius, h = px für die Höhe */
function schnitt(unten: number, oben: number, rund: boolean, e: number, h: number, x = 1): string {
  // Halbkugel in gleichen Winkeln abtasten, sonst wird sie am Pol eckig
  const n = rund ? 24 : 1, kugel = (i: number) => { const w = ((unten === 0 ? Math.acos(1 - x) : Math.asin(x)) * i) / n; return unten === 0 ? [Math.sin(w), 1 - Math.cos(w)] : [Math.cos(w), Math.sin(w)]; };
  const halb = Array.from({ length: n + 1 }, (_, i) => { const [r, t] = rund ? kugel(i) : [unten + ((oben - unten) * x * i) / n, (x * i) / n]; return [r * e, -t * h]; });
  return `M${halb.map(([a, b]) => `${r2(-a)},${r2(b)}`).join("L")}L${halb.reverse().map(([a, b]) => `${r2(a)},${r2(b)}`).join("L")}Z`;
}
const bildVon = (s: Pick<Schicht, "unten" | "oben" | "rund">, e: number, h: number, x = 1) => schnitt(s.unten, s.oben, s.rund, e, h, x);
const karteVon = (t: Flaschenteil) => { const [a, b] = FLASCHENTEILE[t].radien; return { unten: a, oben: b, rund: t[0] === "H" }; };

/** Radius einer Schicht auf der Höhe x (0 bis 1) */
const radius = (s: Schicht, x: number) => (s.rund ? Math.sqrt(Math.max(0, 1 - (s.unten === 0 ? 1 - x : x) ** 2)) : s.unten + (s.oben - s.unten) * x);
/** So hoch (px über der Mitte) steht das Wasser, wenn die Flasche um w (Bogenmaß) gekippt ist: Scheiben, von jeder zählt der Teil unter der waagerechten Oberfläche */
function pegelSchief(da: readonly Schicht[], anteil: number, w: number): number {
  const J = 12, c = Math.cos(w), s = Math.max(1e-6, Math.abs(Math.sin(w))), scheiben = da.flatMap((x, i) => Array.from({ length: J }, (_, j) => ({ z: (i + (j + 0.5) / J - da.length / 2) * E, r: radius(x, (j + 0.5) / J) * B })));
  const unter = (h: number) => scheiben.reduce((v, { z, r }) => { const l = Math.max(-r, Math.min(r, (h - z * c) / s)); return r ? v + (r * r * Math.PI) / 2 + l * Math.sqrt(r * r - l * l) + r * r * Math.asin(l / r) : v; }, 0), soll = anteil * unter(9999);
  let [u, o] = [-300, 300];
  for (let k = 0; k < 24; k++) { const m = (u + o) / 2; if (unter(m) < soll) u = m; else o = m; }
  return (u + o) / 2;
}

export default function FlascheAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<FlaschenBrett>) {
  const n = brett.teile.length, spielt = !!onStand, svg = useRef<SVGSVGElement>(null), ziel = useZiel(svg), t = useAblauf(), { plaetze, weit } = stand, BODEN = n * E + 12, VY = BODEN + 14, je = 366 / n;
  const setze = (neu: (number | null)[], w = weit) => onStand?.({ art: "flasche", plaetze: neu, weit: w.filter((k) => neu.includes(k)) });
  const lege = (k: number, i: number) => {
    // Spitzen rutschen an das nähere freie Ende
    let hin = i;
    if (!darfHin(brett, k, i)) { const enden = i < n / 2 ? [0, n - 1] : [n - 1, 0]; hin = enden.find((p) => plaetze[p] === null) ?? enden[0]; }
    setze(plaetze.map((q, j) => (j === hin ? k : q === k ? null : q)));
  };
  const geht = (k: number | null, i: number) => k === null || darfHin(brett, k, i);
  const platz = (x: number, y: number) => { const i = Math.floor((BODEN - y) / E); return i >= 0 && i < n && Math.abs(x - CX) < 124 ? i : null; };
  const vorrat = (k: number) => !plaetze.includes(k);
  // Antippen im Vorrat legt auf den untersten freien Platz; für Spitzen, die noch im Vorrat liegen, bleibt ein Ende frei
  const gleich = (k: number): number | null => {
    const frei = plaetze.flatMap((q, i) => (q === null && darfHin(brett, k, i) ? [i] : [])), spitzen = brett.teile.filter((x, j) => j !== k && istSpitz(x) && vorrat(j)).length;
    return frei.find((i) => [0, n - 1].filter((p) => plaetze[p] === null && p !== i).length >= spitzen) ?? frei[0] ?? null;
  };
  const griff = useGreifen({
    spielt, ziel, platz, gleich,
    was: (x, y): Stelle | null => { const i = platz(x, y); if (i !== null) return { von: "platz", nr: i }; const k = Math.floor(x / je); return y > VY - 2 && k >= 0 && k < n && vorrat(k) ? { von: "vorrat", sorte: k } : null; },
    belegt: (i) => plaetze[i] !== null, lege, nimm: (i) => setze(plaetze.map((q, j) => (j === i ? null : q))),
    tausche: (a, b) => { if (geht(plaetze[a], b) && geht(plaetze[b], a)) setze(plaetze.map((q, j) => (j === a ? plaetze[b] : j === b ? plaetze[a] : q))); },
  });
  const drehe = (k: number) => setze(plaetze, weit.includes(k) ? weit.filter((q) => q !== k) : [...weit, k]);
  const zeigt = imSpiel || spielt || plaetze.every((k) => k === null);
  const da = schichten(brett, stand), hoehen = t === null ? null : staende(brett, stand), g = griff.gewaehlt, zug = griff.zug, zugKarte = zug ? (zug.stelle.von === "vorrat" ? zug.stelle.sorte : plaetze[zug.stelle.nr]) : null;
  // Film: füllen, Strich, umdrehen, Strich, zurück
  const lauf = t ?? 0, voll = teil(lauf, 0.02, 0.28), dreh = t === null || t >= 1 ? 0 : 180 * (teil(lauf, 0.36, 0.58) - teil(lauf, 0.8, 0.98)), kopf = dreh > 150, still = dreh === 0 || dreh === 180;
  const pegel = hoehen ? (kopf ? hoehen[1] : hoehen[0] * voll) : 0, M = 12 + (n * E) / 2, klammer = { auf: hoehen && lauf > 0.28 && dreh === 0, kopf: hoehen && (lauf >= 0.98 || (lauf > 0.58 && dreh === 180)) };
  const nass = `fls${useId().replace(/\W/g, "")}`, schief = hoehen && !still ? r2(M - pegelSchief(da as Schicht[], brett.wasser / brett.teile.reduce((s, x) => s + FLASCHENTEILE[x].inhalt, 0), (dreh * Math.PI) / 180)) : null;
  // beim Umdrehen kleiner und etwas tiefer, sonst ragt die Flasche aus dem Bild
  const quer = Math.sin((dreh * Math.PI) / 180), kipp = still ? undefined : `translate(${r2(CX * 0.22 * quer)} ${r2(M * 0.22 * quer + 24 * quer)}) scale(${r2(1 - 0.22 * quer)})`;
  const name = (i: number) => { const k = plaetze[i]; return `Platz ${i + 1} von unten: ${k === null ? "leer" : `${FLASCHENTEILE[brett.teile[k]].name}${istStumpf(brett.teile[k]) ? (weit.includes(k) ? ", weites Ende unten" : ", weites Ende oben") : ""}`}`; };
  const Klammer = ({ x, von, bis, text, klasse, tiefer = 0 }: { x: number; von: number; bis: number; text: string; klasse: string; tiefer?: number }) => <g className={`fls-klammer ${klasse}`}><path d={`M${x},${r2(von)}h6M${x},${r2(bis)}h6M${x},${r2(von)}V${r2(bis)}`} /><path className="fls-spiegel" d={`M${x + 6},${r2(bis)}H${CX + 122}`} /><text x={x - 4} y={r2((von + bis) / 2 + tiefer)}>{text}</text></g>;
  return (
    <div className="knb knb-flasche">
      <svg ref={svg} viewBox={`0 0 366 ${zeigt ? VY + 88 : VY}`} role="group" aria-label={`Flasche aus ${n} Teilen, von unten nach oben.${hoehen && t === 1 ? ` Aufrecht steht das Wasser ${cm(hoehen[0])} cm hoch, auf dem Kopf ${cm(hoehen[1])} cm.` : ""}`} {...(spielt ? griff.zeiger : {})}>
        {plaetze.map((k, i) => { const gew = g?.von === "platz" && g.nr === i, ueber = zug?.ueber === i && zugKarte !== null, y = BODEN - (i + 1) * E; return <g key={i} {...griff.knopf({ von: "platz", nr: i }, name(i))} className={"fls-platz" + (k === null ? " leer" : "") + (gew || ueber ? " gewaehlt" : "")}><rect x={CX - 120} y={y + 1.5} width="240" height={E - 3} rx="7" />{k === null && <text x={CX} y={y + E / 2}>{i + 1}</text>}</g>; })}
        <path fill="none" d={`M0,${BODEN + 4}H1`} data-unten />
        <g transform={kipp}>
        <g transform={dreh ? `rotate(${r2(dreh)} ${CX} ${M})` : undefined}>
          {da.map((s, i) => s && !(zug?.stelle.von === "platz" && zug.stelle.nr === i) && <path key={i} className="fls-glas" transform={`translate(${CX} ${BODEN - i * E})`} d={bildVon(s, B, E)} />)}
          {hoehen && pegel > 0 && (still ? 1 : 0) > 0 && (kopf ? [...da].reverse().map((s) => ({ ...s!, unten: s!.oben, oben: s!.unten })) : (da as Schicht[])).map((s, i) => { const x = Math.min(1, pegel - i); return x > 0 ? <path key={i} className="fls-wasser" transform={kopf ? `rotate(180 ${CX} ${M}) translate(${CX} ${BODEN - i * E})` : `translate(${CX} ${BODEN - i * E})`} d={bildVon(s, B, E, x)} /> : null; })}
        </g>
        {schief !== null && <><clipPath id={nass}>{(da as Schicht[]).map((s, i) => <path key={i} transform={`rotate(${r2(dreh)} ${CX} ${M}) translate(${CX} ${BODEN - i * E})`} d={bildVon(s, B, E)} />)}</clipPath><rect className="fls-wasser" clipPath={`url(#${nass})`} x="0" y={schief} width="366" height="400" /></>}
        <g transform={dreh ? `rotate(${r2(dreh)} ${CX} ${M})` : undefined}>
          {da.map((s, i) => s && !(zug?.stelle.von === "platz" && zug.stelle.nr === i) && <path key={i} className={"fls-rand" + (g?.von === "platz" && g.nr === i ? " gewaehlt" : "")} transform={`translate(${CX} ${BODEN - i * E})`} d={bildVon(s, B, E)} />)}
        </g>
        </g>
        {spielt && !zug && (t === null || t === 1) && plaetze.map((k, i) => k !== null && istStumpf(brett.teile[k]) && <g key={k} className="fls-dreh" role="button" tabIndex={0} aria-label={`${FLASCHENTEILE[brett.teile[k]].name} umdrehen`} transform={`translate(${CX + 143} ${BODEN - (i + 0.5) * E})`} onPointerDown={(e: PointerEvent) => e.stopPropagation()} onPointerUp={(e: PointerEvent) => e.stopPropagation()} onClick={() => drehe(k)} onKeyDown={(e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); drehe(k); } }}><rect x="-22" y="-22" width="44" height="44" /><circle r="17" /><path d="M-5,-8.5V8M-9,4l4,4.5 4,-4.5M5,8.5V-8M1,-4l4,-4.5 4,4.5" /></g>)}
        {klammer.kopf && (dreh === 180 ? <Klammer klasse="kopf" x={36} von={BODEN} bis={BODEN - hoehen![1] * E} text={cm(hoehen![1])} /> : <Klammer klasse="kopf" x={36} von={12} bis={12 + hoehen![1] * E} text={cm(hoehen![1])} />)}
        {klammer.auf && <Klammer klasse="auf" x={79} von={BODEN} bis={BODEN - hoehen![0] * E} text={cm(hoehen![0])} tiefer={klammer.kopf && Math.abs(BODEN - (hoehen![0] * E) / 2 - 12 - hoehen![1] * E) < 13 ? 15 : 0} />}
        {zeigt && brett.teile.map((art, k) => { const weg = !vorrat(k) || (zug?.stelle.von === "vorrat" && zug.stelle.sorte === k), F = FLASCHENTEILE[art], worte = F.name.split(" "); return <g key={k} className={"fls-karte" + (weg ? " weg" : "") + (g?.von === "vorrat" && g.sorte === k ? " gewaehlt" : "")} {...(still ? {} : { opacity: 1 - quer })} {...(weg ? {} : griff.knopf({ von: "vorrat", sorte: k }, `${F.name}, ${F.r}`))} transform={`translate(${r2(je * (k + 0.5))} ${VY})`}><rect x={r2(-je / 2 + 2)} y="0" width={r2(je - 4)} height="84" rx="10" />{!weg && <><path d={bildVon(karteVon(art), 10.4, 11.5)} transform="translate(0 23)" />{worte.flatMap((w) => (n > 4 && w === "Kegelstumpf" ? ["Kegel-", "stumpf"] : [w])).map((w, i) => <text key={i} y={36 + 11.5 * i}>{w}</text>)}<text className="fls-r" y={n > 4 ? 73 : 67}>{F.r}</text></>}</g>; })}
        {zug && zugKarte !== null && <path className="fls-rand zug" transform={`translate(${r2(zug.x)} ${r2(zug.y + 18)})`} d={bildVon(da[plaetze.indexOf(zugKarte)] ?? (istSpitz(brett.teile[zugKarte]) && (zug.ueber ?? 0) > 0 ? { ...karteVon(brett.teile[zugKarte]), unten: karteVon(brett.teile[zugKarte]).oben, oben: karteVon(brett.teile[zugKarte]).unten } : karteVon(brett.teile[zugKarte])), B, E)} />}
      </svg>
    </div>
  );
}
