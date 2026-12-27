// Billardtisch mit Kästchen: Stoßrichtung unten einstellen oder auf dem Tisch auf einen Gitterpunkt zeigen. Vor „Prüfen“ gibt es nur einen kurzen
// Zielstrich. Danach rollt die Kugel, die Banden werden gezählt; nach dem Treffer klappt der Tisch auf und der Zickzack wird gerade.
import { useRef, type PointerEvent } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Minus, Plus } from "lucide-react";
import { BIS, type BillardBrett, type BillardStand, billardPasst, lauf, stossText, zurueck } from "../../content/knobel/art-billard";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import { Halteknopf, useMasse } from "./ZahlenPult";
import "./billard.css";

const folge = (n: number, um: number) => { const m = n + um; return m === 0 ? um : Math.max(-BIS, Math.min(BIS, m)); };

export default function BillardAnsicht({ brett, stand, onStand }: BrettProps<BillardBrett>) {
  const spielt = !!onStand, t = useAblauf(), lage = useLage(), [ref, { b, h }] = useMasse<HTMLDivElement>(366, 210), [B, H] = brett.tisch, { hoch, rechts } = stand, zieht = useRef(false);
  const stelle = (neu: Partial<BillardStand>) => { const s = { ...stand, ...neu }; if (s.hoch !== hoch || s.rechts !== rechts) onStand?.(s); };
  useTasten(spielt, (taste) => { const um = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowRight: [0, 1], ArrowLeft: [0, -1] }[taste]; if (!um) return false; stelle(um[0] ? { hoch: folge(hoch, um[0]) } : { rechts: folge(rechts, um[1]) }); return true; });
  const rand = Math.min(b, h) > 420 ? 34 : 24, alt = t === null && lage.alt && lage.geprueft?.art === "billard" ? lage.geprueft : null, l = t !== null ? lauf(brett, stand) : alt ? lauf(brett, alt) : null, gut = t !== null && billardPasst(brett, stand);
  // Ausschnitt: der Tisch, nach dem Lösen alle Tische bis zum Bild der roten Kugel
  const k = gut ? teil(t!, 0.6, 0.86) : 0, [ex, ey] = l?.ende ?? [0, 0], tx = [Math.min(0, Math.floor(ex / B)), Math.max(0, Math.floor(ex / B))], ty = [Math.min(0, Math.floor(ey / H)), Math.max(0, Math.floor(ey / H))];
  const passe = (x0: number, x1: number, y0: number, y1: number) => { const u = Math.min((b - 2 * rand) / (x1 - x0), (h - 2 * rand) / (y1 - y0), 96); return [u, b / 2 - ((x0 + x1) / 2) * u, h / 2 + ((y0 + y1) / 2) * u]; };
  const klein = passe(0, B, 0, H), gross = passe(tx[0] * B, (tx[1] + 1) * B, ty[0] * H, (ty[1] + 1) * H), [u, ox, oy] = klein.map((x, i) => x + ((gut ? gross[i] : x) - x) * k), X = (x: number) => ox + x * u, Y = (y: number) => oy - y * u;
  const rollt = t === null || !l ? 1 : teil(t, 0, 0) || Math.min(1, t / (gut ? 0.56 : 0.94)), [sx, sy] = brett.start, hier = [sx + (ex - sx) * rollt, sy + (ey - sy) * rollt], weit = (o: readonly number[]) => (Math.abs(ex - sx) > 0 ? (o[0] - sx) / (ex - sx) : 0), falte = ([x, y]: readonly number[]) => [zurueck(x, B), zurueck(y, H)];
  const linie = (punkte: readonly (readonly number[])[]) => punkte.map(([x, y], i) => `${i ? "L" : "M"}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join("");
  const weg = l ? [[sx, sy], ...l.stoesse.filter((o) => weit(o) < rollt), hier].map(falte) : [], kugel = t !== null ? falte(hier) : brett.start, r = Math.max(5, Math.min(u * 0.2, 16)), bandebreite = Math.min(14, rand * 0.55) * (1 - k * 0.55);
  const n = Math.hypot(hoch, rechts), strich = Math.min(0.95, n), zeige = (e: PointerEvent<HTMLDivElement>) => { const f = e.currentTarget.getBoundingClientRect(), dx = Math.round((e.clientX - f.left - ox) / u) - sx, dy = Math.round((oy - (e.clientY - f.top)) / u) - sy; if (dx && dy && Math.abs(dx) <= BIS && Math.abs(dy) <= BIS) stelle({ hoch: dy, rechts: dx }); };
  const tische = k > 0 ? Array.from({ length: ty[1] - ty[0] + 1 }, (_, j) => ty[0] + j).flatMap((j) => Array.from({ length: tx[1] - tx[0] + 1 }, (_, i) => [tx[0] + i, j])).filter(([i, j]) => i || j) : [], bild = ([x, y]: readonly number[], i: number, j: number): [number, number] => [i % 2 ? (i + 1) * B - x : i * B + x, j % 2 ? (j + 1) * H - y : j * H + y];
  const gitter = (i: number, j: number) => `${Array.from({ length: B - 1 }, (_, q) => `M${X(i * B + q + 1)} ${Y(j * H)}V${Y((j + 1) * H)}`).join("")}${Array.from({ length: H - 1 }, (_, q) => `M${X(i * B)} ${Y(j * H + q + 1)}H${X((i + 1) * B)}`).join("")}`;
  const Muenze = ({ x, y, blass }: { x: number; y: number; blass?: boolean }) => <g className={"muenze" + (blass ? " weg" : "")} transform={`translate(${X(x)} ${Y(y)})`}><circle r={r} /><circle className="innen" r={r * 0.62} /></g>;
  const Rot = ({ x, y }: { x: number; y: number }) => <g className="rot" transform={`translate(${X(x)} ${Y(y)})`}><circle r={r} /><circle className="mitte" r={r * 0.25} /></g>;
  const eingestellt = (was: "hoch" | "rechts") => {
    const w = stand[was], wort = was === "hoch" ? (w < 0 ? "runter" : "hoch") : w < 0 ? "links" : "rechts", Pfeil = was === "hoch" ? (w < 0 ? ArrowDown : ArrowUp) : w < 0 ? ArrowLeft : ArrowRight, um = (s: 1 | -1) => stelle({ [was]: Math.sign(w) * Math.max(1, Math.min(BIS, Math.abs(w) + s)) });
    return (
      <div className={"bi-wert" + (spielt ? "" : " aus")} role="group" aria-label={`${Math.abs(w)} ${wort}`}>
        <Halteknopf name={`${wort} weniger`} aus={!spielt || Math.abs(w) === 1} tun={() => um(-1)}><Minus size={20} strokeWidth={2.6} aria-hidden="true" /></Halteknopf>
        <b>{Math.abs(w)}</b>
        <Halteknopf name={`${wort} mehr`} aus={!spielt || Math.abs(w) === BIS} tun={() => um(1)}><Plus size={20} strokeWidth={2.6} aria-hidden="true" /></Halteknopf>
        {spielt ? <button type="button" className="bi-wort" data-keep-enter aria-label={`${wort}, umdrehen`} onClick={() => stelle({ [was]: -w })}><Pfeil size={20} aria-hidden="true" />{wort}</button> : <span className="bi-wort"><Pfeil size={20} aria-hidden="true" />{wort}</span>}
      </div>
    );
  };
  return (
    <div className="knb knb-billard">
      <div ref={ref} className={"bi-tisch" + (spielt ? " offen" : "")} {...(spielt ? { onPointerDown: (e: PointerEvent<HTMLDivElement>) => { if (e.button) return; zieht.current = true; e.currentTarget.setPointerCapture(e.pointerId); zeige(e); }, onPointerMove: (e: PointerEvent<HTMLDivElement>) => { if (zieht.current) zeige(e); }, onPointerUp: () => { zieht.current = false; }, onPointerCancel: () => { zieht.current = false; } } : {})}>
        <svg width={b} height={h} viewBox={`0 0 ${b} ${h}`} role="img" aria-label={`Billardtisch ${B} mal ${H} Kästchen. Weiße Kugel ${sx} von links und ${sy} von unten, rote ${brett.rot[0]} von links und ${brett.rot[1]} von unten. Stoß ${stossText(stand)}.`}>
          {tische.map(([i, j]) => <g key={`${i},${j}`} opacity={k * 0.75}><rect className="tuch klapp" x={X(i * B)} y={Y((j + 1) * H)} width={B * u} height={H * u} /><path className="gitter" d={gitter(i, j)} /><Rot {...ort(bild(brett.rot, i, j))} />{brett.muenzen?.map((m, q) => <Muenze key={q} {...ort(bild(m, i, j))} />)}</g>)}
          <rect className="bande" x={X(0) - bandebreite / 2} y={Y(H) - bandebreite / 2} width={B * u + bandebreite} height={H * u + bandebreite} rx={bandebreite * 0.7} strokeWidth={bandebreite} opacity={1 - k * 0.5} />
          <rect className="tuch" x={X(0)} y={Y(H)} width={B * u} height={H * u} /><path className="gitter" d={gitter(0, 0)} />
          {weg.length > 1 && <path className={"bahn" + (alt ? " alt" : "")} d={linie(weg)} opacity={1 - k * 0.45} />}
          {k > 0 && l && <path className="gerade" d={linie([[sx, sy], [sx + (ex - sx) * teil(t!, 0.8, 0.98), sy + (ey - sy) * teil(t!, 0.8, 0.98)]])} />}
          {brett.muenzen?.map((m, i) => <Muenze key={i} x={m[0]} y={m[1]} blass={t !== null && !!l?.muenzen.some((q) => q.nr === i && weit(q.ort) <= rollt)} />)}
          <Rot x={brett.rot[0]} y={brett.rot[1]} />
          {t === null && <path className="ziel" d={linie([[sx, sy], [sx + (rechts / n) * strich, sy + (hoch / n) * strich]])} />}
          {t !== null && <circle className="weiss los" cx={X(sx)} cy={Y(sy)} r={r} />}
          <circle className="weiss" cx={X(kugel[0])} cy={Y(kugel[1])} r={r} />
          {l && k < 1 && l.stoesse.filter((o) => weit(o) <= rollt).map((o, i) => { const [x, y] = falte(o), a = x === 0 || Math.abs(x) < 1e-6 ? -1 : Math.abs(x - B) < 1e-6 ? 1 : 0, c = a ? 0 : Math.abs(y) < 1e-6 ? 1 : -1, f = rand > 30 ? 15 : 10.5; return <g key={i} className={"stoss" + (alt ? " alt" : "")} opacity={1 - k} transform={`translate(${X(x) + a * (f + 2)} ${Y(y) + c * (f + 2)})`}><circle r={f} /><text y={f * 0.4} fontSize={f * 1.25} textAnchor="middle">{i + 1}</text></g>; })}
        </svg>
      </div>
      <div className="bi-stoss">{eingestellt("hoch")}{eingestellt("rechts")}</div>
    </div>
  );
}
const ort = ([x, y]: [number, number]) => ({ x, y });
