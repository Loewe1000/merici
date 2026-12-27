// Ansicht der Brettart „bergpaar“: Berg aus geraden Hängen, zwei oder drei Leute auf gleicher Höhe. Die Pfeile liegen in der Zeile darunter, je Person eine
// Gruppe in ihrer Farbe. Ein Tipp legt fest, ob es hinauf oder hinunter geht; wer dann nur einen Weg hat, geht mit, wer zwei hat, dessen Pfeile blinken.
import { useId, useState } from "react";
import { amZiel, aufPunkt, geht, halte, ortX, wege, type BergpaarBrett, type Ort, type Richtung } from "../../content/knobel/art-bergpaar";
import { FUSS, MitFuss, useHinweis, useZug } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import "./bergpaar.css";

const W = 366, RAND = 20, OBEN = 62;

export default function BergpaarAnsicht({ brett, stand, onStand }: BrettProps<BergpaarBrett>) {
  const { hoehen: f, leute } = brett, { zuege } = stand, spielt = !!onStand, id = useId(), t = useAblauf(), { ablauf } = useLage(), schluessel = zuege.join(" ");
  const alle = halte(brett, zuege) ?? [], orte = alle.at(-1)!, vorher = alle.at(-2) ?? orte, [hinweis, sag] = useHinweis(schluessel);
  const [plan, setPlan] = useState<{ zu: string; auf: 1 | -1; wahl: (Richtung | null)[] } | null>(null), offen = plan?.zu === schluessel ? plan : null;
  const [letzte, setLetzte] = useState(schluessel), vor = zuege.length > 0 && letzte === zuege.slice(0, -1).join(" "), lauf = useZug(schluessel, 0.55, vor);
  const hoch = Math.max(...f), dx = (W - 2 * RAND) / (f.length - 1), S = Math.min(38, 192 / hoch), BODEN = OBEN + hoch * S, H = BODEN + 34, X = (x: number) => RAND + x * dx, Y = (h: number) => BODEN - h * S;

  const tippe = (i: number, r: Richtung) => {
    const auf = geht(f, orte[i], r);
    if (!auf) return;
    if (offen?.wahl[i] === null) { gehe(offen.auf, offen.wahl.map((w, k) => (k === i ? r : w))); return; }
    const wahl = orte.map((o, k): Richtung | null | undefined => { if (k === i) return r; const l = wege(f, o, auf); return l.length === 1 ? l[0] : l.length ? null : undefined; }), kann = wahl.indexOf(undefined);
    if (kann >= 0) { setPlan(null); sag(`${leute[kann].name} kann hier nicht ${auf > 0 ? "hinauf" : "hinunter"}.`); return; }
    gehe(auf, wahl as (Richtung | null)[]);
  };
  const gehe = (auf: 1 | -1, wahl: (Richtung | null)[]) => {
    if (wahl.includes(null)) { setPlan({ zu: schluessel, auf, wahl }); return; }
    setPlan(null); setLetzte(schluessel); onStand?.({ art: "bergpaar", zuege: [...zuege, wahl.join("")] });
  };

  const jetzt = orte.map((o, i) => { const a = ortX(f, vorher[i]), b = ortX(f, o), x = a + (b - a) * lauf, s = Math.max(0, Math.min(f.length - 2, Math.floor(x + 1e-9))); return { x, h: f[s] + (f[s + 1] - f[s]) * (x - s) }; });
  // wer an derselben Stelle steht, rückt auseinander
  const neben = jetzt.map((p, i) => { const mit = jetzt.flatMap((q, k) => (Math.abs(q.x - p.x) * dx < 17 ? [k] : [])); return mit.length < 2 ? 0 : (mit.indexOf(i) - (mit.length - 1) / 2) * 21; });
  const da = amZiel(brett, orte), gipfel = leute.every((p) => p.ziel === leute[0].ziel), gut = ablauf?.status === "ok" && t !== null, hupf = gut ? Math.abs(Math.sin(teil(t, 0.35, 1) * Math.PI * 3)) * 9 : 0;
  const fahnen = gipfel ? [{ x: leute[0].ziel, text: "", k: -1 }] : leute.map((p, k) => ({ x: p.ziel, text: p.name[0], k }));
  const linie = jetzt[0].h, berg = `M${X(0)},${Y(f[0])}L${f.map((h, i) => `${X(i)},${Y(h)}`).join("L")}L${X(f.length - 1)},${BODEN + 12}H${X(0)}Z`;
  const pfeile = (i: number) => {
    const p = leute[i], o: Ort = orte[i], blinkt = offen?.wahl[i] === null;
    const knopf = (r: Richtung) => { const auf = geht(f, o, r), an = auf !== 0 && (!offen || !blinkt || auf === offen.auf); return <button key={r} type="button" data-keep-enter disabled={!an} aria-label={`${p.name} nach ${r === "l" ? "links" : "rechts"}${auf ? (auf > 0 ? " hinauf" : " hinunter") : ""}`} onClick={() => tippe(i, r)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={r === "l" ? "M15 5L8 12L15 19" : "M9 5L16 12L9 19"} /></svg></button>; };
    return <div key={i} className={`bp-gruppe p${i}` + (blinkt ? " blinkt" : "")} role="group" aria-label={p.name}>{knopf("l")}<span>{p.name}</span>{knopf("r")}</div>;
  };
  return (
    <MitFuss
      klasse="knb-bergpaar" spielt={spielt}
      mehr={<div className={`bp-leiste n${leute.length}`}>{leute.map((_, i) => pfeile(i))}</div>}
      oben={<p className={"bp-satz" + (hinweis || offen ? " da" : "")} role="status">{hinweis ? hinweis.text : offen ? `${leute[offen.wahl.indexOf(null)].name} hat zwei Wege ${offen.auf > 0 ? "hinauf" : "hinunter"}. Welcher?` : zuege.length ? `Züge: ${zuege.length}` : "\u00a0"}</p>}
      feld={
        <div className="knb" style={masse(W / 40, H / 40, FUSS + 34)}>
          <svg className="knb-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Berg mit den Höhen ${f.map((h, i) => `${i}: ${h}`).join(", ")}. ${leute.map((p, i) => `${p.name} steht ${aufPunkt(f, orte[i]) ? `bei ${orte[i].s}` : `zwischen ${orte[i].s} und ${orte[i].s + 1}`}`).join(", ")}, Höhe ${orte[0].h}.`}>
            <clipPath id={id}><path d={berg} /></clipPath>
            <rect className="himmel" x={1} y={1} width={W - 2} height={H - 2} rx={14} /><circle className="sonne" cx={f.indexOf(hoch) < f.length / 2 ? W - 40 : 40} cy={36} r={15} />
            <path className="fern" d={`M1,${BODEN - 30}L60,${BODEN - 92}L104,${BODEN - 54}L168,${BODEN - 118}L236,${BODEN - 48}L290,${BODEN - 100}L${W - 1},${BODEN - 40}V${BODEN + 12}H1Z`} />
            <path className="berg" d={berg} />
            <g clipPath={`url(#${id})`} className="schichten">{Array.from({ length: hoch }, (_, h) => <path key={h} d={`M0,${Y(h)}H${W}`} />)}</g>
            <path className="kamm" d={`M${f.map((h, i) => `${X(i)},${Y(h)}`).join("L")}`} />
            <path className="grund" d={`M1,${BODEN + 11}H${W - 1}V${H - 15}a14,14 0 0 1 -14,14H15a14,14 0 0 1 -14,-14Z`} />
            {f.map((h, i) => <g key={i} className="ecke"><circle cx={X(i)} cy={Y(h)} r={3.6} /><text x={X(i)} y={BODEN + 23}>{i}</text></g>)}
            {fahnen.map((q) => <g key={q.x} className={`fahne p${q.k}` + ((q.k < 0 ? da.every(Boolean) : da[q.k]) ? " da" : "")} transform={`translate(${X(q.x)} ${Y(f[q.x])})`}><path className="stange" d="M0,0V-50" /><path className="tuch" d="M0,-50L22,-43L0,-34Z" />{q.text && <text x={7.5} y={-42}>{q.text}</text>}</g>)}
            <path className="gleich" d={`M6,${Y(linie)}H${W - 6}`} />
            {jetzt.map((p, i) => (
              <g key={i} className={`person p${i}` + (offen?.wahl[i] === null ? " fragt" : "")} transform={`translate(${X(p.x) + neben[i]} ${Y(p.h) - (da.every(Boolean) ? hupf : 0)})`}>
                <path className="bein" d="M-3.6,-8L-5,0M3.6,-8L5,0" /><path className="rumpf" d="M-6.5,-8Q-6,-18 0,-18Q6,-18 6.5,-8Z" /><circle cy={-25} r={10.5} /><text y={-24.6}>{leute[i].name[0]}</text>
              </g>
            ))}
          </svg>
        </div>
      }
    />
  );
}
