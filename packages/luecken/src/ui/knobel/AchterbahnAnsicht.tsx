// Ansicht der Brettart „achterbahn“: Stützen ziehen, die Schienen folgen. Oben hängt ein Schild, wie der Zug stehen soll. Nach „Prüfen“ fährt er los, eine
// Linie verbindet hinten und vorn; an der ersten falschen Stelle wird sie rot und er hält.
import { fahrt, type AchterbahnBrett, type Lage2 } from "../../content/knobel/art-achterbahn";
import { FUSS, MitFuss } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import { Schloss, Spalte, useProfil } from "./ProfilTeile";
import { masse, type BrettProps } from "./typen";
import "./achterbahn.css";

const W = 366, LINKS = 34, RECHTS = 20, OBEN = 66;

export default function AchterbahnAnsicht({ brett, stand, onStand, stellen }: BrettProps<AchterbahnBrett>) {
  const { stuetzen: n, hoechstens, zuege } = brett, h = stand.hoehen, spielt = !!onStand, t = useAblauf(), { ablauf } = useLage();
  const dx = (W - LINKS - RECHTS) / (n - 1), S = Math.min(34, 212 / hoechstens), BODEN = OBEN + hoechstens * S, H = BODEN + 34, X = (i: number) => LINKS + i * dx, Y = (y: number) => BODEN - y * S;
  const fest = (i: number) => brett.fest.some((f) => f[0] === i);
  const { svg, griff, wahl, leiste } = useProfil({
    spielt, hoehen: h, fest, von: 0, bis: hoechstens, gib: (neu, mit) => onStand?.({ art: "achterbahn", hoehen: neu as number[] }, mit),
    spalte: (x) => { const i = Math.round((x - LINKS) / dx); return i >= 0 && i < n ? i : -1; }, hoehe: (y) => (BODEN - y) / S, name: (i) => `Stütze ${i}`, anfang: "Zieh die Stützen hoch oder runter.",
  });
  const f = fahrt(brett, h), auf = (x: number) => { const i = Math.min(n - 2, Math.floor(x)); return h[i] + (h[i + 1] - h[i]) * (x - i); };

  // ---- Fahrt: die Züge nacheinander, jeder bis zu seinem Halt ----
  const steht = f.steil >= 0, fahrten = zuege.length, k = t === null || steht ? 0 : f.zuege[0].halt >= 0 ? 0 : Math.min(fahrten - 1, Math.floor(t * fahrten)), z = f.zuege[k], bis = z.halt >= 0 ? z.halt : n - 1 - z.laenge;
  // hält ein Zug vorzeitig, ist der Rest der Zeit Stille
  const t1 = t === null ? 0 : t * fahrten - k, weg = bis === 0 ? 0 : teil(t1, 0.08, 0.08 + 0.8 * Math.max(0.25, bis / (n - 1 - z.laenge))), hinten = steht ? 0 : bis * weg, vorn = hinten + z.laenge;
  const falsch = t !== null && !steht && (z.vorn === "tiefer" ? auf(vorn) >= auf(hinten) - 1e-9 : auf(vorn) <= auf(hinten) + 1e-9), faehrt = t !== null && !steht, gut = ablauf?.status === "ok" && t === 1;
  const linie = (a: number, b: number) => { const p = [a]; for (let i = Math.floor(a) + 1; i < b; i++) p.push(i); p.push(b); return `M${p.map((x) => `${X(x).toFixed(1)},${(Y(auf(x)) - 7).toFixed(1)}`).join("L")}`; };
  const schienen = h.map((y, i) => `${X(i)},${Y(y)}`).join("L"), schwellen = h.slice(1).flatMap((y, i) => { const l = Math.hypot(dx, (y - h[i]) * S), m = Math.round(l / 11); return Array.from({ length: m }, (_, j) => { const q = (j + 0.5) / m, a = X(i + q), b = Y(h[i] + (y - h[i]) * q), nx = ((y - h[i]) * S) / l, ny = dx / l; return `M${(a - nx * 4).toFixed(1)},${(b - ny * 4).toFixed(1)}L${(a + nx * 4).toFixed(1)},${(b + ny * 4).toFixed(1)}`; }); }).join("");
  const markiert = stellen?.[0], endeZeigen = brett.ende && t !== null && f.steil < 0 && f.zuege.every((q) => q.halt < 0) && t > 0.9, endeGut = !f.endeFalsch;
  /** Schild: so soll der Zug stehen */
  const schild = (laenge: number, wie: Lage2, i: number) => {
    const breite = zuege.length > 1 ? 160 : 190, x = zuege.length > 1 ? 14 + i * 178 : (W - breite) / 2, d = wie === "tiefer" ? 1 : -1, aktiv = faehrt && i === k;
    return (
      <g key={i} transform={`translate(${x} 8)`} className={`schild z${i}` + (aktiv ? " an" : "")}>
        <rect width={breite} height={40} rx={10} />
        <path className="zug" d={`M14,${20 - d * 8}L54,${20 + d * 8}`} /><circle className="nase" cx={54} cy={20 + d * 8} r={4.6} />
        <text x={70} y={14}>{laenge} Felder lang,</text><text x={70} y={29}>vorn {wie}</text>
      </g>
    );
  };
  return (
    <MitFuss
      klasse="knb-achterbahn" spielt={spielt} mehr={leiste}
      feld={
        <div className="knb" style={masse(W / 40, H / 40, FUSS)}>
          <svg ref={svg} {...griff} className="knb-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Achterbahn mit den Höhen ${h.map((y, i) => `Stütze ${i}: ${y}`).join(", ")}.`}>
            <rect className="himmel" x={1} y={1} width={W - 2} height={H - 2} rx={14} />
            <path className="wolke" d="M58 86a9 9 0 0 1 17-4a7 7 0 0 1 10 6a5 5 0 0 1-1 10H56a6 6 0 0 1 2-12zM268 74a7 7 0 0 1 13-3a6 6 0 0 1 9 5a4 4 0 0 1-1 8h-23a5 5 0 0 1 2-10z" />
            <path className="gras" d={`M1,${BODEN + 1}H${W - 1}V${H - 15}a14,14 0 0 1 -14,14H15a14,14 0 0 1 -14,-14Z`} />
            {f.zuege.map((q, i) => schild(q.laenge, q.vorn, i))}
            <g className="hoehen">{Array.from({ length: hoechstens + 1 }, (_, y) => <g key={y}><path d={`M${LINKS - 9},${Y(y)}H${W - 10}`} />{(S > 24 || y % 2 === 0) && <text x={LINKS - 18} y={Y(y)}>{y}</text>}</g>)}</g>
            {wahl !== null && <Spalte x={X(wahl)} breite={dx} blatt={W} y={OBEN - 8} hoch={BODEN - OBEN + 38} />}
            {h.map((y, i) => <path key={i} className={"stuetze" + (fest(i) ? " fest" : "")} d={`M${X(i) - 5},${BODEN}L${X(i) - 2.5},${Y(y)}M${X(i) + 5},${BODEN}L${X(i) + 2.5},${Y(y)}${Array.from({ length: Math.floor((y * S) / 15) }, (_, j) => `M${X(i) - 4.4},${BODEN - j * 15 - 2}L${X(i) + 4},${BODEN - j * 15 - 14}`).join("")}`} />)}
            <path className="schwellen" d={schwellen} /><path className="schiene" d={`M${schienen}`} />
            {h.map((y, i) => <g key={i} className={"kopf" + (fest(i) ? " fest" : "") + (wahl === i ? " gewaehlt" : "") + (markiert?.includes(i) ? " markiert" : "")}><circle cx={X(i)} cy={Y(y)} r={fest(i) ? 8.5 : 8} />{fest(i) && <Schloss x={X(i)} y={Y(y) - 0.6} />}</g>)}
            {/* vor dem Prüfen steht der (kurze) Zug am Anfang und zeigt seine Länge */}
            <g className={`fahrzeug z${k}` + (faehrt ? " faehrt" : "")}>
              <path className="wagen" d={linie(hinten, vorn)} /><path className="fugen" d={linie(hinten, vorn)} />
              <circle className="nase" cx={X(vorn)} cy={Y(auf(vorn)) - 7} r={6.4} /><circle className="lampe" cx={X(vorn) + 1.6} cy={Y(auf(vorn)) - 8} r={2} />
            </g>
            {f.steil >= 0 && <path className="steil" d={`M${X(f.steil)},${Y(h[f.steil])}L${X(f.steil + 1)},${Y(h[f.steil + 1])}`} />}
            {faehrt && <g className={"neigung" + (falsch ? " falsch" : "")}><path d={`M${X(hinten)},${Y(auf(hinten)) - 7}L${X(vorn)},${Y(auf(vorn)) - 7}`} />{falsch && <path className="kreuz" d={`M${(X(hinten) + X(vorn)) / 2 - 7},${(Y(auf(hinten)) + Y(auf(vorn))) / 2 - 14}l14,14m0,-14l-14,14`} />}</g>}
            {endeZeigen && <g className={"ende" + (endeGut ? " gut" : "")}><path d={`M${X(0)},${Y(h[0])}H${X(n - 1)}`} /><path className="pfeil" d={`M${X(n - 1)},${Y(h[0])}V${Y(h[n - 1])}`} /></g>}
            {gut && <g className="konfetti">{Array.from({ length: 16 }, (_, i) => <rect key={i} className={`c${i % 3}`} x={24 + ((i * 97) % 320)} y={58 + ((i * 53) % 60)} width={5} height={8} rx={1} transform={`rotate(${i * 41} ${26 + ((i * 97) % 320)} ${62 + ((i * 53) % 60)})`} />)}</g>}
            {h.map((_, i) => <text key={i} className="nummer" x={X(i)} y={BODEN + 18}>{i}</text>)}
          </svg>
        </div>
      }
    />
  );
}
