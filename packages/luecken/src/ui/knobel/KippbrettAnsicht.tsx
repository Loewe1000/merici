// Ansicht der Brettart „kippbrett“: Stellen des welligen Bretts ziehen, in jede Mulde legt sich sofort eine Murmel. Nach „Prüfen“ kippt das Brett. Gezeichnet
// ist dabei genau f(x) − a · x (Scherung), die Höhen schrumpfen währenddessen, damit das schräge Brett ins Bild passt.
import { gefallen, kippfehler, kipplauf, mulden, type KippbrettBrett } from "../../content/knobel/art-kippbrett";
import { FUSS, MitFuss } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import { Schloss, Spalte, useProfil } from "./ProfilTeile";
import { masse, type BrettProps } from "./typen";
import "./kippbrett.css";

const W = 366, LINKS = 38, RECHTS = 26, H = 268, DICK = 0.62;
const komma = (n: number) => String(Math.abs(n)).replace(".", ",");

export default function KippbrettAnsicht({ brett, stand, onStand, stellen }: BrettProps<KippbrettBrett>) {
  const { stellen: n, hoechstens } = brett, h = stand.hoehen, spielt = !!onStand, t = useAblauf(), { ablauf } = useLage(), V = Math.min(31, 135 / hoechstens);
  const dx = (W - LINKS - RECHTS) / (n - 1), X = (x: number) => LINKS + x * dx, BODEN = 58 + hoechstens * V, m = (n - 1) / 2;
  const fest = (i: number) => brett.fest.some((f) => f[0] === i), fehler = t === null ? null : kippfehler(brett, h), lauf = t === null || fehler?.phase === 0 ? null : kipplauf(brett, h);
  const { svg, griff, wahl, leiste } = useProfil({
    spielt, hoehen: h, fest, von: 0, bis: hoechstens, gib: (neu, mit) => onStand?.({ art: "kippbrett", hoehen: neu as number[] }, mit),
    spalte: (x) => { const i = Math.round((x - LINKS) / dx); return i >= 0 && i < n ? i : -1; }, hoehe: (y) => (BODEN - y) / V, name: (i) => `Stelle ${i}`, anfang: "Zieh das Brett hoch oder runter.",
  });

  // ---- Ablauf: kippen, rollen, kippen, rollen, zurück in die Waage. Zeigt sich ein Fehler schon früher, endet es dort ----
  const phasen = lauf ? fehler?.phase || lauf.kippen.length : 0, zeit = t ?? 0, teile = lauf?.kippen.slice(0, phasen) ?? [];
  const dauer = teile.flatMap(({ a, wege }) => [a ? 1 : 0.8, wege.some((w) => w.length > 1) ? Math.max(1.6, 0.8 * Math.max(...wege.map((w) => w.length))) : 0.5]), summe = dauer.reduce((x, y) => x + y, 0) + 0.8;
  const bis = (k: number) => dauer.slice(0, k).reduce((x, y) => x + y, 0) / summe, weit = (k: number) => teil(zeit, bis(k), bis(k + 1)), roll = teile.map((_, k) => weit(2 * k + 1));
  const a = teile.reduce((da, p, k) => da + (p.a - da) * weit(2 * k), 0) * (1 - teil(zeit, bis(dauer.length), 1));
  const jetzt = teile.reduce((da, p, k) => (p.a !== 0 && zeit >= bis(2 * k) ? k : da), -1), ansage = jetzt >= 0 ? { a: teile[jetzt].a, nr: teile.slice(0, jetzt + 1).filter((p) => p.a !== 0).length, waage: jetzt + 1 < teile.length && zeit >= bis(2 * jetzt + 2) } : null;
  // gekippt braucht das Brett |a| · (n − 1) + Höhe Einheiten; so viele px bleiben für jede
  const v = Math.min(V, 196 / (Math.abs(a) * (n - 1) + hoechstens + DICK)), schief = Math.min(1, Math.abs(a)), my = BODEN - (hoechstens / 2) * V, unten = my + (hoechstens / 2 + 0.12) * V + (138 - my) * schief;
  const Y = (x: number, y: number) => my + (138 - my) * schief - v * (y - (hoechstens / 2) * 1 - a * (x - m));
  const auf = (x: number) => { const i = Math.max(0, Math.min(n - 2, Math.floor(x))); return h[i] + (h[i + 1] - h[i]) * (x - i); };
  const profil = h.map((y, i) => `${X(i).toFixed(1)},${Y(i, y).toFixed(1)}`).join("L"), kante = (y: number) => `${X(n - 1)},${Y(n - 1, y).toFixed(1)}L${X(0)},${Y(0, y).toFixed(1)}`;

  // ---- Murmeln: Ort auf dem Weg; unten im Kasten liegen sie in der Reihenfolge, in der sie gefallen sind ----
  const da = lauf?.start ?? mulden(h), R = 8.5;
  const korb = teile.flatMap((k) => k.wege.flatMap((w, i) => (w.length && gefallen(w.at(-1)!, n) ? [{ i, rechts: w.at(-1)! > 0 }] : [])));
  const orte = da.map((start, i) => {
    let wo = start as number, runter = 0, rechts = true;
    roll.forEach((r, k) => {
      const w = teile[k].wege[i];
      if (!w.length || r === 0) return;
      const faellt = gefallen(w.at(-1)!, n), q = r * (w.length - 1), j = Math.min(w.length - 2, Math.floor(q));
      if (w.length === 1) return;
      wo = w[j] + (w[j + 1] - w[j]) * (q - j);
      if (faellt && q > w.length - 2) { runter = q - (w.length - 2); rechts = w.at(-1)! > 0; wo = rechts ? n - 1 : 0; }
    });
    return { i, wo, runter, rechts };
  });
  const bild = orte.map((o) => {
    // liegen mehrere an derselben Stelle, rücken sie nebeneinander und übereinander
    const mit = orte.filter((p) => !p.runter && !o.runter && Math.abs(p.wo - o.wo) < 0.05), k = mit.findIndex((p) => p.i === o.i), breit = mit.length > 1 ? (k === 2 ? 0 : k ? 7.5 : -7.5) : 0;
    const x0 = X(o.wo) + breit, y0 = Y(o.wo, auf(o.wo)) - R - 1.5 - (mit.length > 1 ? (k === 2 ? 17 : 4) : 0);
    if (!o.runter) return { ...o, x: x0, y: y0 };
    const platz = korb.filter((p) => p.rechts === o.rechts).findIndex((p) => p.i === o.i), xk = o.rechts ? W - 16 - platz * 19 : 16 + platz * 19;
    return { ...o, x: x0 + (xk - x0) * o.runter, y: y0 + (H - 34 - y0) * o.runter ** 2 };
  });
  const markiert = stellen?.flat() ?? [], gut = ablauf?.status === "ok" && t !== null && t > 0.95, kippt = lauf !== null && zeit < 1;
  return (
    <MitFuss
      klasse="knb-kippbrett" spielt={spielt} mehr={leiste}
      feld={
        <div className="knb" style={masse(W / 40, H / 40, FUSS)}>
          <svg ref={svg} {...griff} className="knb-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Welliges Brett mit den Höhen ${h.map((y, i) => `${i}: ${y}`).join(", ")}. Murmeln bei ${mulden(h).join(", ") || "keiner Stelle"}.`}>
            <rect className="wand" x={1} y={1} width={W - 2} height={H - 2} rx={14} />
            <g className="hoehen" opacity={1 - schief}>{Array.from({ length: hoechstens + 1 }, (_, y) => <g key={y}><path d={`M${LINKS - 10},${BODEN - y * V}H${W - 14}`} /><text x={LINKS - 21} y={BODEN - y * V}>{y}</text></g>)}</g>
            {h.map((_, i) => <path key={i} className="lot" d={`M${X(i)},${Y(i, h[i])}V${H - 25}`} />)}
            {wahl !== null && !kippt && <Spalte x={X(wahl)} breite={dx} blatt={W} y={30} hoch={H - 36} />}
            <path className="bock" d={`M${X(m) - 24},${H - 25}L${X(m)},${unten + 8}L${X(m) + 24},${H - 25}Z`} /><path className="tisch" d={`M8,${H - 25}H${W - 8}`} />
            <path className="holz" d={`M${profil}L${kante(-DICK)}Z`} /><path className="kante" d={`M${profil}`} />
            {h.map((y, i) => <g key={i} className={"griffpunkt" + (fest(i) ? " fest" : "") + (wahl === i ? " gewaehlt" : "") + (markiert.includes(i) ? " markiert" : "")} opacity={fest(i) ? 1 : 1 - 0.6 * schief}><circle cx={X(i)} cy={Y(i, y)} r={fest(i) ? 8 : 6.5} />{fest(i) && <Schloss x={X(i)} y={Y(i, y) - 0.6} />}</g>)}
            {bild.map(({ i, x, y }) => <g key={i} className={`murmel m${i}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}><circle r={R} /><path d="M-4,-3.6A5.4,5.4 0 0 1 1,-5.6" /></g>)}
            {kippt && ansage && <g className="ansage"><text x={W / 2} y={18}>{ansage.waage ? "Zurück in die Waage" : `${ansage.nr}. Kippen, nach ${ansage.a > 0 ? "rechts" : "links"} um ${komma(ansage.a)}`}</text></g>}
            {gut && <path className="haken" d={`M${W / 2 - 13},22l9,9l17,-19`} />}
            {h.map((_, i) => <text key={i} className="nummer" x={X(i)} y={H - 12}>{i}</text>)}
          </svg>
        </div>
      }
    />
  );
}
