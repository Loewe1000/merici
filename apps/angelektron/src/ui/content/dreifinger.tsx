// Dreifinger-Regel (t: "dreifinger"): Bewegung bzw. Strom, Magnetfeld und Kraft; zwei sind gegeben, die gesuchten wählt das Kind
// aus sechs Raumrichtungen (oben, unten, links, rechts, in die Ebene hinein ⊗, heraus ⊙). Je Zeile sechs große Tasten (mindestens 44 px),
// daneben das Pfeilkreuz mit den gegebenen und den gewählten Richtungen (zwei liegen immer in der Ebene, eine steht senkrecht darauf).
// Geprüft wird nie hier (content/physik/dreifinger.ts); die Lösung erscheint nur in der Lösungsansicht.
import type { DreifingerContent, DreifingerGroesse, GapInput } from "../../content";
import { RAUM_RICHTUNGEN } from "../../content";
import { dreifingerLeer, dreifingerLoesung, GROESSE_NAME, GROESSE_ZEICHEN, RAUM_NAME, RAUM_VEKTOR, RAUM_ZEICHEN } from "../../content/physik/dreifinger";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import { PfeilForm, PfeilName } from "./pfeilBrett";
import "./zeichnen.css";

type DfInput = Extract<GapInput, { kind: "dreifinger" }>;
const ALLE: DreifingerGroesse[] = ["strom", "feld", "kraft"];
const KLASSE: Record<DreifingerGroesse, string> = { strom: "v", feld: "b", kraft: "f" };
const KURZ = ["oben", "unten", "links", "rechts", "hinein", "heraus"];

function Rose({ richtungen }: { richtungen: Partial<Record<DreifingerGroesse, number>> }) {
  const cx = 160, cy = 120, L = 84;
  const aus = ALLE.filter((g) => richtungen[g] !== undefined && RAUM_VEKTOR[richtungen[g]!]![2] !== 0);
  return (
    <svg className="ct-svg df-rose" viewBox="0 0 320 240" role="img" aria-label="Pfeilkreuz mit den Richtungen von Bewegung, Magnetfeld und Kraft">
      <line className="df-achse" x1={cx - 112} y1={cy} x2={cx + 112} y2={cy} />
      <line className="df-achse" x1={cx} y1={cy - 100} x2={cx} y2={cy + 100} />
      <text className="df-rose-ecke" x={cx} y={12}>oben</text>
      <text className="df-rose-ecke" x={cx} y={232}>unten</text>
      <text className="df-rose-ecke" x={cx - 138} y={cy}>links</text>
      <text className="df-rose-ecke" x={cx + 138} y={cy}>rechts</text>
      {ALLE.map((g) => {
        const r = richtungen[g];
        if (r === undefined) return null;
        const v = RAUM_VEKTOR[r]!;
        if (v[2] !== 0) return null;
        const b: [number, number] = [cx + v[0] * L, cy - v[1] * L];
        const lp: [number, number] = v[0] ? [b[0] - v[0] * 4, b[1] - 28] : [b[0] + 28, b[1] + v[1] * 4];
        return (
          <g key={g}>
            <PfeilForm a={[cx, cy]} b={b} className={"df-pfeil " + KLASSE[g]} kopf={18} />
            <g className={"df-text " + KLASSE[g]}><PfeilName name={GROESSE_ZEICHEN[g]} x={lp[0]} y={lp[1]} size={24} /></g>
          </g>
        );
      })}
      {aus.map((g, i) => {
        const v = RAUM_VEKTOR[richtungen[g]!]!;
        const dx = aus.length > 1 ? (i === 0 ? -22 : 22) : 0, dy = aus.length > 1 ? 22 : 0;
        return (
          <g key={g}>
            <circle className={"df-punkt " + KLASSE[g]} cx={cx + dx} cy={cy + dy} r={17} />
            {v[2] > 0
              ? <circle cx={cx + dx} cy={cy + dy} r={5} className={"df-fuell " + KLASSE[g]} style={{ fill: "currentColor" }} />
              : <path d={`M ${cx + dx - 8} ${cy + dy - 8} L ${cx + dx + 8} ${cy + dy + 8} M ${cx + dx - 8} ${cy + dy + 8} L ${cx + dx + 8} ${cy + dy - 8}`} className={"df-kreuz " + KLASSE[g]} style={{ stroke: "currentColor", strokeWidth: 3.2, strokeLinecap: "round", fill: "none" }} />}
            <g className={"df-text " + KLASSE[g]}><PfeilName name={GROESSE_ZEICHEN[g]} x={cx + dx + 30} y={cy + dy - 22} size={24} /></g>
          </g>
        );
      })}
    </svg>
  );
}

export function DreifingerView({ node }: { node: DreifingerContent }) {
  const gap = node.draw;
  const view = useGap(gap, dreifingerLeer(gap) as DfInput);
  const editierbar = view.editable;
  const loesung = view.mode === "solution" && !view.ownCorrect;
  const richtig = dreifingerLoesung(gap);
  const eingabe = view.input.wahl.length === gap.gesucht.length ? view.input.wahl : gap.gesucht.map(() => null);
  const fehler = view.mark === "error" && view.mode === "edit";
  const gewaehlt: Partial<Record<DreifingerGroesse, number>> = { ...gap.gegeben };
  gap.gesucht.forEach((g, i) => { const w = loesung ? richtig[g] : eingabe[i]; if (w !== null && w !== undefined) gewaehlt[g] = w; });
  const wahl = (i: number, r: number) => {
    if (!editierbar) return;
    view.activate();
    const next = [...eingabe];
    next[i] = next[i] === r ? null : r;
    view.set({ kind: "dreifinger", wahl: next });
  };
  const ladungText = gap.ladung === "positiv" ? "positive Ladung (oder technische Stromrichtung)" : "negative Ladung (Elektron)";
  const stromName = node.stromName ?? "Bewegung der Ladung";
  return (
    <div className={"ct-dreifinger" + markClass(view)} data-gap={view.index >= 0 ? view.index : undefined}>
      <p className="pb-caption">Die Ladung ist eine {ladungText}. Wähle die gesuchte Richtung aus den sechs Raumrichtungen.</p>
      <Rose richtungen={gewaehlt} />
      <div className="df-karte" role="group" aria-label="Richtungen von Bewegung, Magnetfeld und Kraft">
        {ALLE.map((g) => {
          const i = gap.gesucht.indexOf(g);
          const name = g === "strom" ? stromName : GROESSE_NAME[g];
          if (i < 0) {
            const r = gap.gegeben[g]!;
            return (
              <div key={g} className="df-zeile">
                <span className="df-name">{name}<small>gegeben</small></span>
                <span className="df-gegeben"><span className="df-zeichen" aria-hidden="true">{RAUM_ZEICHEN[r]}</span>{RAUM_NAME[RAUM_RICHTUNGEN[r]!]}</span>
              </div>
            );
          }
          const gew = eingabe[i];
          const zeileKlasse = view.mode === "done" ? " is-ok" : loesung ? " is-solution" : fehler && gew !== null && gew !== richtig[g] ? " is-error" : "";
          return (
            <div key={g} className={"df-zeile gesucht" + zeileKlasse} data-gap={i === 0 && view.index >= 0 ? view.index : undefined}>
              <span className="df-name">{name}<small>gesucht</small></span>
              <div className="df-wahl" role="radiogroup" aria-label={`Richtung: ${name}`}>
                {RAUM_RICHTUNGEN.map((r, k) => (
                  <button key={r} type="button" role="radio" aria-checked={gew === k} disabled={!editierbar} aria-label={RAUM_NAME[r]}
                    className={"df-taste" + (gew === k ? " gewaehlt" : "") + (loesung && richtig[g] === k ? " richtig" : "")}
                    onClick={() => wahl(i, k)}>
                    <span aria-hidden="true">{RAUM_ZEICHEN[k]}</span><small>{KURZ[k]}</small>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <ErrorFlag show={fehler} ok={okFlag(view)} className="corner" />
    </div>
  );
}
