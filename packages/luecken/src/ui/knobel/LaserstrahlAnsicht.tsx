// Ansicht der Brettart „laserstrahl“: dunkles Pult mit Gitter und Diagonale, je Spalte ein Punkt. Nach „Prüfen“ laufen die Strahlen: senkrecht zum Graphen,
// waagerecht zur Diagonalen. Jeder Kreis von Spalten hat seine eigene Farbe, am Ende bleibt das Muster stehen.
import { laufzeit, strahlweg, zuSteil, type LaserstrahlBrett } from "../../content/knobel/art-laserstrahl";
import { FUSS, MitFuss } from "./EbenenTeile";
import { useAblauf, useLage } from "./lage";
import { Schloss, useProfil } from "./ProfilTeile";
import { masse, type BrettProps } from "./typen";
import "./laserstrahl.css";

const W = 366;

export default function LaserstrahlAnsicht({ brett, stand, onStand, stellen }: BrettProps<LaserstrahlBrett>) {
  const { spalten: n, runden } = brett, h = stand.hoehen, spielt = !!onStand, t = useAblauf(), { ablauf } = useLage();
  // Gitter: Mitte der Spalte 1 bei LINKS; quadratische Felder
  const F = Math.min(44, 308 / n), LINKS = (W - n * F - 10) / 2 + 22 + F / 2 - 6, OBEN = 12, H = OBEN + n * F + 28, X = (a: number) => LINKS + (a - 1) * F, Y = (b: number) => OBEN + (n - b + 0.5) * F, UNTEN = OBEN + n * F;
  const fest = (i: number) => brett.naegel.some((f) => f[0] === i + 1);
  const { svg, griff, wahl, leiste } = useProfil({
    spielt, hoehen: h, fest, von: 1, bis: n, gib: (hoehen, mit) => onStand?.({ art: "laserstrahl", hoehen }, mit),
    spalte: (x) => { const i = Math.round((x - LINKS) / F); return i >= 0 && i < n ? i : -1; }, hoehe: (y) => n + 0.5 - (y - OBEN) / F, name: (i) => `Spalte ${i + 1}`, anfang: "Tippe in jede Spalte einen Punkt.",
  });
  const steil = zuSteil(brett, h), voll = !h.includes(null), laeuft = t !== null && !steil && voll, dauer = laufzeit(brett, h), wo = laeuft ? t * dauer : 0;

  // ---- Strahlen: eine Runde = senkrecht zum Punkt, dann waagerecht zur Diagonalen ----
  const starts = runden === "alle" ? [1] : h.map((_, i) => i + 1);
  const falsch = laeuft && runden !== "alle" ? starts.filter((a) => strahlweg(h, a, runden).at(-1) !== a) : [];
  /** Kreis, zu dem eine Spalte gehört: seine kleinste Spalte bestimmt die Farbe */
  const farbe = (a: number) => { if (runden === "alle") return 0; const kreis = Math.min(...strahlweg(h, a, runden)); return [...new Set(starts.map((s) => Math.min(...strahlweg(h, s, runden))))].indexOf(kreis) % 6; };
  const strahl = (a: number) => {
    const weg = strahlweg(h, a, dauer), p: [number, number][] = [[X(a), Y(a)]];
    if (runden === "alle") p[0] = [X(1), UNTEN];
    for (let k = 0; k < weg.length - 1; k++) p.push([X(weg[k]), Y(weg[k + 1])], [X(weg[k + 1]), Y(weg[k + 1])]);
    const teile = p.slice(1).map((q, i) => Math.abs(q[0] - p[i][0]) + Math.abs(q[1] - p[i][1])), bis = Math.min(wo, weg.length - 1), k = Math.floor(bis), rest = bis - k;
    // innerhalb einer Runde gleichmäßig über beide Stücke
    const runde = (i: number) => (teile[2 * i] ?? 0) + (teile[2 * i + 1] ?? 0);
    let laenge = 0; for (let i = 0; i < k; i++) laenge += runde(i); laenge += runde(k) * rest;
    const gezeichnet: [number, number][] = [p[0]]; let kopf = p[0], uebrig = laenge;
    for (let i = 0; i < teile.length && uebrig > 0; i++) { const q = teile[i] ? Math.min(1, uebrig / teile[i]) : 1; kopf = [p[i][0] + (p[i + 1][0] - p[i][0]) * q, p[i][1] + (p[i + 1][1] - p[i][1]) * q]; gezeichnet.push(kopf); uebrig -= teile[i]; }
    return { a, weg, d: `M${gezeichnet.map((q) => q.map((c) => c.toFixed(1)).join(",")).join("L")}`, kopf, da: weg.slice(0, k + 1) };
  };
  const strahlen = laeuft ? starts.map(strahl) : [], besucht = new Set(strahlen.flatMap((s) => s.da)), markiert = stellen?.flat() ?? [], gut = ablauf?.status === "ok" && t === 1;
  const stuecke = h.slice(1).flatMap((y, i) => (y === null || h[i] === null ? [] : [{ i, d: `M${X(i + 1)},${Y(h[i]!)}L${X(i + 2)},${Y(y)}`, steil: Math.abs(y - h[i]!) > brett.schritt }]));
  return (
    <MitFuss
      klasse="knb-laserstrahl" spielt={spielt} mehr={leiste}
      feld={
        <div className="knb" style={masse(W / 40, H / 40, FUSS)}>
          <svg ref={svg} {...griff} className="knb-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Gitter mit Diagonale. ${h.map((y, i) => `Spalte ${i + 1}: ${y === null ? "leer" : `Höhe ${y}${fest(i) ? ", fest" : ""}`}`).join("; ")}.`}>
            <rect className="pult" x={1} y={1} width={W - 2} height={H - 2} rx={14} />
            {wahl !== null && <rect className="spalte" x={X(wahl + 1) - F / 2} y={OBEN} width={F} height={n * F} rx={6} />}
            <path className="gitter" d={Array.from({ length: n + 1 }, (_, i) => `M${LINKS - F / 2},${OBEN + i * F}h${n * F}M${LINKS - F / 2 + i * F},${OBEN}v${n * F}`).join("")} />
            <path className="diagonale" d={`M${LINKS - F / 2},${UNTEN}L${LINKS + (n - 0.5) * F},${OBEN}`} />
            {stuecke.map((s) => <path key={s.i} className={"graph" + (s.steil ? " steil" : "")} d={s.d} />)}
            {strahlen.map((s) => <g key={s.a} className={`strahl s${farbe(s.a)}` + (falsch.includes(s.a) && t! >= 1 ? (s.a === falsch[0] ? " falsch" : " aus") : falsch.length && t! >= 1 ? " aus" : "")}><path className="schein" d={s.d} /><path d={s.d} />{t! < 1 && <circle cx={s.kopf[0]} cy={s.kopf[1]} r={5} />}{falsch[0] === s.a && t! >= 1 && <path className="ziel" d={`M${s.kopf[0] - 7},${s.kopf[1] - 7}l14,14m0,-14l-14,14`} />}</g>)}
            {h.map((y, i) => y !== null && <g key={i} className={"punkt" + (fest(i) ? " fest" : "") + (wahl === i ? " gewaehlt" : "")}><circle cx={X(i + 1)} cy={Y(y)} r={fest(i) ? 9 : 8} />{fest(i) && <Schloss x={X(i + 1)} y={Y(y) - 0.6} />}</g>)}
            {h.map((_, i) => <g key={i} className={"spaltennr" + (besucht.has(i + 1) ? " da" : "") + (markiert.includes(i + 1) ? " markiert" : "")}><rect x={X(i + 1) - 13} y={UNTEN + 4} width={26} height={20} rx={7} /><text x={X(i + 1)} y={UNTEN + 14.5}>{i + 1}</text></g>)}
            {h.map((_, i) => <text key={i} className="hoehe" x={LINKS - F / 2 - 11} y={Y(i + 1)}>{i + 1}</text>)}
            {gut && <rect className="rahmen" x={3} y={3} width={W - 6} height={H - 6} rx={12} />}
          </svg>
        </div>
      }
    />
  );
}
