// Ansicht der Brettart „taxi“: links die Straße mit Kilometern und Fähnchen, rechts im selben Maßstab das Weg-Zeit-Diagramm. Fähnchen ziehen oder mit
// − und + stellen. Nach „Prüfen“ fahren alle los: auf der Straße bewegen sich die Gruppen, im Diagramm wachsen ihre Linien mit. Die vorige Fahrt
// bleibt grau stehen.
import { useRef, useState, type PointerEvent } from "react";
import { Flag, Minus, Plus } from "lucide-react";
import { fahre, gehzeit, gruppenName, reihenfolge, type TaxiBrett, type TaxiStand } from "../../content/knobel/art-taxi";
import { useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import { Halteknopf, Zeichnung } from "./ZahlenPult";
import "./taxi.css";

type Ort = readonly [minute: number, km: number];
/** Weg bis zur Zeit z abschneiden */
const bisZeit = (weg: readonly Ort[], z: number): Ort[] => { const out: Ort[] = []; for (const [i, p] of weg.entries()) { if (p[0] <= z) { out.push(p); continue; } const v = weg[i - 1]; if (v && v[0] < z) out.push([z, v[1] + ((p[1] - v[1]) * (z - v[0])) / (p[0] - v[0])]); break; } return out; };
const kmBei = (weg: readonly Ort[], z: number) => bisZeit(weg, z).at(-1)?.[1] ?? 0;
interface Weg { gruppe: number; ganz: Ort[]; faehrt: [Ort, Ort] | null }
/** alle Wege eines Plans; ist er nicht fahrbar, enden sie dort, wo das Taxi nicht mehr weiterweiß */
function wege(b: TaxiBrett, s: TaxiStand) {
  const v = fahre(b, s), schluss = v.vorbei !== null ? v.taxi.at(-1)![0] : Math.max(...v.fahrten.map((f) => f.ankunft));
  const gruppen = reihenfolge(b, s).map((gruppe): Weg => {
    const f = v.fahrten.find((x) => x.gruppe === gruppe), a = gehzeit(b, gruppe);
    if (!f) return { gruppe, ganz: [[0, 0], [schluss, schluss / a]], faehrt: null };
    const ganz: Ort[] = [[0, 0], f.einstieg, f.ausstieg, [f.ankunft, b.strecke]];
    return { gruppe, ganz: v.vorbei !== null ? bisZeit(ganz, schluss) : ganz, faehrt: [f.einstieg, f.ausstieg] };
  });
  return { gruppen, taxi: v.taxi as Ort[], schluss, vorbei: v.vorbei };
}
/** Zeichen einer Gruppe: Kreis A, Quadrat B, Dreieck C */
const Gruppe = ({ nr, x, y, r = 9 }: { nr: number; x: number; y: number; r?: number }) => (
  <g className={`gruppe g${nr}`} transform={`translate(${x} ${y}) scale(${r / 9})`}>
    {nr === 0 ? <circle r={9} /> : nr === 1 ? <rect x={-8.5} y={-8.5} width={17} height={17} rx={2.5} /> : <path d="M0 -11L11 8.5H-11Z" />}
    <text y={nr === 2 ? 2.6 : 0.4} fontSize={11.5}>{gruppenName(nr)}</text>
  </g>
);
const Knopfbild = ({ nr }: { nr: number }) => <svg className="zeichen" width={26} height={26} viewBox="-12 -12 24 24" aria-hidden="true"><Gruppe nr={nr} x={0} y={0} /></svg>;

export default function TaxiAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<TaxiBrett>) {
  const t = useAblauf(), { geprueft } = useLage(), spielt = !!onStand, { strecke: S, zeit } = brett, folge = reihenfolge(brett, stand), knoepfe = spielt || !!imSpiel;
  const [zieht, setZieht] = useState<number | null>(null), mit = useRef(false);
  const stelle = (i: number, km: number, zusammen?: boolean) => { const neu = Math.max(1, Math.min(S, km)); if (neu === stand.halte[i]) return false; onStand?.({ ...stand, halte: stand.halte.map((h, k) => (k === i ? neu : h)) }, zusammen); return true; };
  // Zeitachse: Platz für den Plan, bei dem jede Gruppe ganz gefahren wird
  const leer = fahre(brett, { art: "taxi", halte: stand.halte.map(() => S), ...(stand.platz ? { platz: brett.gruppen } : {}) }), T = Math.max(zeit, ...leer.fahrten.map((f) => f.ankunft)) * 1.16;
  const jetzt = t === null ? null : wege(brett, stand), alt = geprueft?.art === "taxi" && JSON.stringify(geprueft) !== JSON.stringify(stand) ? wege(brett, geprueft as TaxiStand) : null;
  const uhr = jetzt ? (t! >= 1 ? jetzt.schluss : (t! / 0.96) * jetzt.schluss) : 0;
  return (
    <div className="knb knb-mitpult knb-taxi">
      {brett.langsam && (
        <div className={"fahrten" + (spielt ? "" : " aus")} role="radiogroup" aria-label={`Fahrt der langsamen Gruppe ${gruppenName(brett.gruppen - 1)}`}>
          {folge.map((g, i) => <button key={i} type="button" role="radio" aria-checked={stand.platz === i + 1} disabled={!spielt} className={stand.platz === i + 1 ? "an" : ""} onClick={() => stand.platz !== i + 1 && onStand?.({ ...stand, platz: i + 1 })}><span>{i + 1}. Fahrt</span><Knopfbild nr={g} /></button>)}
        </div>
      )}
      <Zeichnung lesen={300} rolle="img" start={{ b: 366, h: 330 }} klasse="taxibild" name={`Straße mit ${S} Kilometern. Fähnchen bei ${stand.halte.map((h, i) => `Kilometer ${h} für Gruppe ${gruppenName(folge[i])}`).join(", ")}. Der Zug fährt nach ${zeit} Minuten.`}>
        {({ b, h }) => {
          const f = Math.max(1, Math.min(1.5, h / 430)), oben = 34 * f, unten = 24 * f, H = h - oben - unten, y = (km: number) => oben + H * (1 - km / S), geh = 32 * f, str = 62 * f, spur = (g: number) => geh + (brett.gruppen > 2 ? [0, -7, 7][folge.indexOf(g)] * f : 0), fahne = (i: number) => str + 21 * f + i * 27 * f, x0 = fahne(stand.halte.length) + 8 * f, x = (min: number) => x0 + ((b - x0 - 6) * Math.min(min, T)) / T;
          const zz = [5, 10, 15, 20, 30, 60].find((s) => (T / s) * 34 * f <= b - x0) ?? 60, kk = H / S < 17 * f ? 2 : 1, linie = (w: readonly Ort[]) => w.map((p, i) => `${i ? "L" : "M"}${x(p[0])} ${y(p[1])}`).join("");
          const kmVon = (e: PointerEvent<SVGElement>) => Math.round(((oben + H - (e.clientY - e.currentTarget.ownerSVGElement!.getBoundingClientRect().top)) / H) * S);
          const taxiKm = jetzt ? kmBei(jetzt.taxi, uhr) : 0, drin = (w: Weg) => !!w.faehrt && uhr >= w.faehrt[0][0] - 1e-9 && uhr < w.faehrt[1][0];
          return (
            <>
              <rect className="spaet" x={x(zeit)} y={oben} width={Math.max(0, x(T) - x(zeit))} height={H} />
              {Array.from({ length: S + 1 }, (_, k) => <g key={k} className="km"><line x1={str + 13 * f} x2={x(T)} y1={y(k)} y2={y(k)} />{k % kk === 0 && k < S && k > 0 && <text x={9 * f} y={y(k)} fontSize={12 * f}>{k}</text>}</g>)}
              {Array.from({ length: Math.floor(T / zz) + 1 }, (_, k) => <g key={k} className="min"><line x1={x(k * zz)} x2={x(k * zz)} y1={y(0)} y2={y(0) + 4} /><text x={x(k * zz)} y={y(0) + 14 * f} fontSize={12 * f}>{k * zz}</text></g>)}
              <text className="einheit" x={b - 4} y={y(0) - 8 * f} fontSize={12 * f} textAnchor="end">min</text>
              <line className="achse" x1={x0} x2={x(T)} y1={y(0)} y2={y(0)} /><line className="achse" x1={x0} x2={x0} y1={y(S)} y2={y(0)} />
              <rect className="gehweg" x={geh - 14 * f} y={y(S)} width={28 * f} height={H + 10 * f} rx={6 * f} /><rect className="strasse" x={str - 13 * f} y={y(S)} width={26 * f} height={H + 10 * f} rx={5 * f} /><line className="mitte" x1={str} x2={str} y1={y(S) + 6} y2={y(0)} />
              <g className="bahnhof"><rect x={2} y={4 * f} width={str + 13 * f} height={oben - 6 * f} rx={6 * f} /><text x={(str + 17 * f) / 2} y={oben / 2 + 1 * f} fontSize={13 * f}>Bahnhof</text></g>
              <g className="zug"><line x1={x(zeit)} x2={x(zeit)} y1={oben - 4 * f} y2={y(0)} /><g transform={`translate(${Math.min(b - 62 * f, x(zeit) - 12 * f)} ${5 * f}) scale(${f})`}><path className="wagen" d="M0 16V6Q0 0 6 0H18Q24 0 24 6V16Q24 20 20 20H4Q0 20 0 16Z" /><path className="scheibe" d="M4 5H20V11H4Z" /><circle cx={6} cy={15.4} r={1.8} /><circle cx={18} cy={15.4} r={1.8} /><text x={28} y={11} fontSize={14}>{zeit}</text></g></g>
              {alt && <g className="alt">{alt.gruppen.map((w) => <path key={w.gruppe} d={linie(w.ganz)} />)}{alt.taxi.length > 1 && <path className="leerfahrt" d={linie(alt.taxi)} />}</g>}
              {stand.halte.map((km, i) => <line key={i} className={`hilfslinie g${folge[i]}`} x1={fahne(i)} x2={x(T)} y1={y(km)} y2={y(km)} />)}
              {jetzt && <path className="leerfahrt" d={linie(bisZeit(jetzt.taxi, uhr))} />}
              {jetzt?.gruppen.map((w) => { const ganz = bisZeit(w.ganz, uhr), fz = w.faehrt, da = uhr >= w.ganz.at(-1)![0] - 1e-6 && jetzt.vorbei === null, spaet = w.ganz.at(-1)![0] > zeit + 1e-6; return (
                <g key={w.gruppe} className={`linie g${w.gruppe}`}>
                  <path className="gang" d={linie(ganz)} />{fz && uhr > fz[0][0] && <path className="fahrt" d={linie(bisZeit(fz, uhr))} />}
                  {da && <><circle className="ankunft" cx={x(w.ganz.at(-1)![0])} cy={y(S)} r={4.5 * f} />{spaet && <path className="zuspaet" d={`M${x(w.ganz.at(-1)![0]) - 5 * f} ${y(S) - 5 * f}l${10 * f} ${10 * f}m0 ${-10 * f}l${-10 * f} ${10 * f}`} />}</>}
                </g>
              ); })}
              {stand.halte.map((km, i) => (
                <g key={i} className={`faehnchen g${folge[i]}` + (zieht === i ? " zieht" : "") + (spielt ? " frei" : "")} transform={`translate(${fahne(i)} ${y(km)}) scale(${f})`}>
                  <path className="stange" d="M0 0V-26" /><path className="tuch" d="M0 -27H22L17 -19L22 -11H0Z" /><text x={8.5} y={-18.6} fontSize={12.5}>{gruppenName(folge[i])}</text><circle r={3.5} />
                  {spielt && <rect className="fang" x={-9} y={-34} width={33} height={48} onPointerDown={(e) => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); mit.current = false; setZieht(i); }} onPointerMove={(e) => { if (zieht === i && stelle(i, kmVon(e), mit.current)) mit.current = true; }} onPointerUp={() => setZieht(null)} onPointerCancel={() => setZieht(null)} />}
                </g>
              ))}
              {(jetzt?.gruppen ?? folge.map((gruppe): Weg => ({ gruppe, ganz: [[0, 0]], faehrt: null }))).map((w, i) => { const sitzt = jetzt ? drin(w) : i === 0; return !sitzt && <Gruppe key={w.gruppe} nr={w.gruppe} x={spur(w.gruppe)} y={Math.max(oben + 9 * f, y(jetzt ? kmBei(w.ganz, uhr) : 0) - 2)} r={8 * f} />; })}
              <g className="taxi" transform={`translate(${str} ${Math.max(oben + 20 * f, y(taxiKm) - 2)}) scale(${f})`}><path className="blech" d="M-11 -13Q-11 -19 -5 -19H5Q11 -19 11 -13V13Q11 18 6 18H-6Q-11 18 -11 13Z" /><path className="glas" d="M-8 -9Q0 -14 8 -9L7 -5H-7Z" />{(jetzt?.gruppen ?? [{ gruppe: folge[0], ganz: [], faehrt: null } as Weg]).map((w) => (!jetzt || drin(w)) && <Gruppe key={w.gruppe} nr={w.gruppe} x={0} y={5} r={8} />)}</g>
            </>
          );
        }}
      </Zeichnung>
      {knoepfe && (
        <div className={"halte" + (spielt ? "" : " aus")}>
          {stand.halte.map((km, i) => (
            <div key={i} className="halt" role="group" aria-label={`Fähnchen der Gruppe ${gruppenName(folge[i])}`}>
              <Halteknopf name="1 km zurück" aus={!spielt || km <= 1} tun={() => stelle(i, km - 1)}><Minus size={20} strokeWidth={2.6} aria-hidden="true" /></Halteknopf>
              <span className={`g${folge[i]}`}><Flag size={18} aria-hidden="true" /><b>{gruppenName(folge[i])}</b><output>{km} km</output></span>
              <Halteknopf name="1 km weiter" aus={!spielt || km >= S} tun={() => stelle(i, km + 1)}><Plus size={20} strokeWidth={2.6} aria-hidden="true" /></Halteknopf>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
