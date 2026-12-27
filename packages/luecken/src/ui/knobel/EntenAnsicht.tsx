// Zwei Enten: Gefäße auf zwei Seiten, je Seite unten verbunden und mit einem Glasrohr, in dem eine Ente schwimmt. Nach „Prüfen“ fließt auf beiden Seiten gleich
// viel Wasser ein. Bleiben die Enten nicht gleichauf, geht das Bild zurück zu dem Augenblick, in dem der Abstand am größten war.
import { useMemo, type ReactNode } from "react";
import { flaecheVon, gleichHoch, groessterAbstand, GEFAESSE, menge, pegel, seiten, type EntenBrett, type Gefaess } from "../../content/knobel/art-enten";
import { teil, useAblauf } from "./lage";
import type { BrettProps } from "./typen";
import { useTasten, useZiehen } from "./useZiehen";
import "./enten.css";

const HOCH = 104, BODEN = 134, ROHR = 11, SEITE = 138, LUECKE = 7, r2 = (x: number) => Math.round(x * 100) / 100;
const groesste = (g: Gefaess) => Math.max(...[0, 0.25, 0.5, 0.75, 1].map((t) => GEFAESSE[g].radius(t)));
/** Umriss bis zur Höhe h; u = px für 5 cm Radius, H = px für die ganze Höhe */
function umriss(g: Gefaess, u: number, H: number, h = 1): string {
  const n = 26, halb = Array.from({ length: n + 1 }, (_, i) => { const t = (h * i) / n; return [GEFAESSE[g].radius(t) * u, -t * H]; });
  return `M${halb.map(([x, y]) => `${r2(-x)},${r2(y)}`).join("L")}L${halb.reverse().map(([x, y]) => `${r2(x)},${r2(y)}`).join("L")}Z`;
}
const Ente = () => <g className="ent-ente"><path d="M-10,-3C-10,5 8,5 10,-4L5,-3.4C3,-5 1,-5.5 -1,-5.2C1.6,-8 .4,-13.4 -4,-13.4S-9.4,-9 -7.4,-6.2C-9,-5.6 -10,-4.6 -10,-3Z" /><path className="ent-schnabel" d="M-8.8,-10.6l-4.6,1.4 4.4,1.6Z" /><circle cx="-4.6" cy="-10" r="1.1" /></g>;

export default function EntenAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<EntenBrett>) {
  const spielt = !!onStand, t = useAblauf(), beide = !brett.links, [links, rechts] = seiten(brett, stand), wo = (k: number) => stand.faecher.findIndex((f) => f.includes(k));
  const setze = (k: number, seite: number) => { const ohne = stand.faecher.map((f) => f.filter((x) => x !== k)); if (seite >= 0) ohne[seite].push(k); onStand?.({ art: "enten", faecher: ohne }); };
  // Antippen: auf die rechte Seite und zurück; sind beide Seiten frei, erst links, dann rechts, dann zurück
  const tippe = (k: number) => setze(k, beide ? [0, 1, -1][wo(k) + 1] : wo(k) < 0 ? 1 : -1);
  const ziehen = useZiehen(spielt, ({ stueck, fach }) => { if (fach === null || fach === 0 ? beide || fach === null : true) setze(stueck, fach ?? -1); });
  useTasten(spielt, (taste) => { const k = Number(taste) - 1; if (!/^[1-9]$/.test(taste) || k >= brett.vorrat.length) return false; tippe(k); return true; });
  const [fl, fr] = [flaecheVon(links), flaecheVon(rechts)], schluessel = `${fl}|${fr}`;
  const film = useMemo(() => ({ bis: Math.min(menge(fl, 1), menge(fr, 1)), weit: groessterAbstand(fl, fr), gleich: gleichHoch(fl, fr) }), [schluessel]); // eslint-disable-line react-hooks/exhaustive-deps
  const v = t === null ? 0 : film.gleich ? film.bis * Math.min(1, t / 0.95) : t < 0.66 ? (film.bis * t) / 0.66 : film.bis + (film.weit.v - film.bis) * teil(t, 0.7, 0.96), hoch = t === null ? [0, 0] : [pegel(fl, v), pegel(fr, v)], strich = t !== null && !film.gleich && t > 0.96;
  // alle Gefäße im selben Maßstab, so groß, dass die vollere Seite passt
  const breit = (g: Gefaess[]) => g.reduce((s, x) => s + 2 * groesste(x), 0), u = Math.min(21, ...[links, rechts].map((g) => (g.length ? (SEITE - LUECKE * (g.length - 1)) / breit(g) : 99)), links.length > 1 && brett.links?.some((g) => groesste(g) > 1.5) ? 17 : 21);
  const Y = (h: number) => BODEN - h * HOCH;
  const seite = (g: Gefaess[], nr: number, h: number) => {
    const rohr = nr ? 200 : 166, mitte = nr ? 366 - 6 - SEITE / 2 : 6 + SEITE / 2, ganz = breit(g) * u + LUECKE * Math.max(0, g.length - 1), nass = t !== null && t > 0, teile: ReactNode[] = [];
    let x = mitte - ganz / 2;
    g.forEach((k, i) => {
      const r = groesste(k) * u, fest = !nr && !!brett.links && g.length < 3, cx = fest ? mitte + (i - (g.length - 1) / 2) * 70 : r2(x + r), nummer = nr || !brett.links ? stand.faecher[nr][i] : null;
      teile.push(<g key={i} transform={`translate(${cx} ${BODEN})`} onClick={spielt && nummer !== null ? () => setze(nummer, -1) : undefined}><path className={"ent-hals" + (nass ? " nass" : "")} d={`M0,-1V${ROHR}`} /><path className="ent-glas" d={umriss(k, u, HOCH)} />{h > 0.002 && <path className="ent-wasser" d={umriss(k, u, HOCH, h)} />}<path className="ent-rand" d={umriss(k, u, HOCH)} />{fest && <text className="ent-mass" y={-HOCH - 9}>{GEFAESSE[k].r}</text>}</g>);
      x += 2 * r + LUECKE;
    });
    return (
      <g key={nr}>
        <rect className={"ent-zone" + (ziehen.zug?.fach === nr && (nr || beide) ? " ueber" : "")} data-fach={nr || beide ? nr : undefined} x={nr ? 222 : 0} y="12" width="144" height={BODEN + ROHR + 2} rx="10" />
        <path className={"ent-leitung" + (nass ? " nass" : "")} d={nr ? `M${rohr - 1},${BODEN + ROHR}H362` : `M4,${BODEN + ROHR}H${rohr + 1}`} />
        <g className="ent-hahn" transform={`translate(${nr ? 350 : 16} ${BODEN + ROHR})`}><path d="M0,2V9M-8,9H8" />{t !== null && t < 0.66 && <path className="ent-pfeil" d={nr ? "M12,0H2m5,-4.5l-5,4.5 5,4.5" : "M-12,0H-2m-5,-4.5l5,4.5 -5,4.5"} />}</g>
        {teile}
        <rect className="ent-glas" x={rohr - 13} y={BODEN - HOCH - 26} width="26" height={HOCH + 26 + ROHR} />
        {nass && <rect className="ent-wasser" x={rohr - 13} y={r2(Y(h))} width="26" height={r2(BODEN + ROHR - Y(h))} />}
        <path className="ent-rand" d={`M${rohr - 13},${BODEN - HOCH - 26}V${BODEN + ROHR}H${rohr + 13}V${BODEN - HOCH - 26}`} />
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} className="ent-skala" d={`M${nr ? rohr + 13 : rohr - 13},${r2(Y(i / 5))}h${nr ? -5 : 5}`} />)}
        <g transform={`translate(${rohr} ${r2(Y(h))}) scale(${nr ? -1 : 1} 1)`}><Ente /></g>
        <text className="ent-seite" x={mitte} y="6">{nr ? "rechts" : "links"}</text>
        {!g.length && <text className="ent-leer" x={mitte} y={BODEN - 50}>noch leer</text>}
      </g>
    );
  };
  const oben = Math.max(...hoch), unten = Math.min(...hoch);
  return (
    <div className="knb knb-enten">
      <div className="ent-bild">
        <svg viewBox="0 -4 366 164" role="img" aria-label={`Links stehen: ${links.map((g) => GEFAESSE[g].der.replace(/^(der|die|das) /, "")).join(", ") || "nichts"}. Rechts stehen: ${rechts.map((g) => GEFAESSE[g].der.replace(/^(der|die|das) /, "")).join(", ") || "nichts"}. Alle Gefäße sind 10 cm hoch.`}>
          {seite(links, 0, hoch[0])}{seite(rechts, 1, hoch[1])}
          {strich && <g className="ent-strich"><path d={`M152,${r2(Y(hoch[0]))}H214M152,${r2(Y(hoch[1]))}H214`} />{oben - unten > 0.06 && <path className="ent-abstand" d={`M183,${r2(Y(oben) + 2)}V${r2(Y(unten) - 2)}`} />}</g>}
        </svg>
      </div>
      {(imSpiel || spielt || !stand.faecher.flat().length) && (
        <div className={"ent-vorrat" + (spielt || !imSpiel ? "" : " aus")} style={{ "--je": Math.ceil(brett.vorrat.length / 2), "--viele": brett.vorrat.length } as React.CSSProperties} role="group" aria-label="Gefäße">
          {brett.vorrat.map((g, k) => { const s = wo(k), art = GEFAESSE[g]; return (
            <button key={k} type="button" className={"knb-karte ent-karte" + (s >= 0 ? " steht" : "")} data-keep-enter disabled={!spielt} aria-pressed={s >= 0} aria-label={`${art.der.replace(/^(der|die|das) /, "")}, ${art.r}${s < 0 ? "" : s ? ", steht rechts" : ", steht links"}`} {...ziehen.greife(k)} style={ziehen.stil(k)} onClick={ziehen.klick(() => tippe(k))}>
              <svg viewBox="-28 -28 56 30" aria-hidden="true"><path d={umriss(g, 12.8, 25.6)} /></svg><span className="ent-name">{art.name}</span><span className="ent-r">{art.r}</span>{s >= 0 && <span className={"ent-marke" + (s ? " re" : "")}><svg viewBox="0 0 16 16" aria-hidden="true"><path d={s ? "M2,8H13M8.5,3.5L13,8 8.5,12.5" : "M14,8H3M7.5,3.5L3,8 7.5,12.5"} /></svg></span>}
            </button>); })}
        </div>
      )}
    </div>
  );
}
