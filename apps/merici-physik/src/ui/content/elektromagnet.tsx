// Elektromagnet (t: "elektromagnet", Klasse 5): Spule mit Eisenkern, Batterien und Schalter; Büroklammern werden angezogen. Bedienung (iPad, Finger
// oder Maus): Regler für Windungen und Batterien, Antippen von Eisenkern und Schalter (auch in der Zeichnung); mit Tastatur Regler und Knöpfe.
// Modi: „einstellen“ (Lücke: so einstellen, dass ein Ziel eintritt), „ablesen“ (Lücke: hängende Büroklammern zählen und die Zahl angeben),
// ohne draw: Versuch zum Ausprobieren (wird nicht gespeichert). Geprüft wird nie hier (content/physik/elektromagnet.ts).
import { useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { ElektromagnetContent, ElektromagnetGap, ElektromagnetRegler, ElektromagnetSzene, GapInput } from "../../content";
import {
  B_MAX, B_MIN, KLAMMERN_MAX, W_MAX, W_MIN, W_SCHRITT, elektromagnetLeer, elektromagnetSolution, klammern, reglerVon, werte,
} from "../../content/physik/elektromagnet";
import { ErrorFlag, markClass, okFlag, useGap } from "@schule/luecken/src/ui/content/gaps";
import "./kleinformate.css";
import "./strombild.css";

type EmInput = Extract<GapInput, { kind: "elektromagnet" }>;
const LEER_SZENE: ElektromagnetSzene = { windungen: 200, batterien: 1, kern: true, an: true };
const NO_GAP: ElektromagnetGap = { gap: "elektromagnet", modus: "einstellen", szene: LEER_SZENE, ziel: "mindestens", n: 1 };

// Lage in der Zeichnung (viewBox 0 0 520 290)
const SPULE = { x: 100, y: 40, w: 60, h: 90 };
const KERN = { x: 118, y: 30, w: 24, h: 112 };
const MITTE = SPULE.x + SPULE.w / 2;
const DRAHT_OBEN = 55, DRAHT_UNTEN = 125, DRAHT_RECHTS = 392;
const BODEN = 272;

/** Eine Büroklammer um (0|0), nur die Umrisse */
function Klammer({ x, y, dreh = 0, haengt = false }: { x: number; y: number; dreh?: number; haengt?: boolean }) {
  // Lage über CSS-transform, damit sie gleitet: Beim Ausschalten oder Schwächen fallen die Klammern auf den Tisch, beim Verstärken springen sie an den Kern
  return (
    <g className={"em-klammer" + (haengt ? " haengt" : "")} style={{ transform: `translate(${x}px, ${y}px) rotate(${dreh}deg)` }} aria-hidden="true">
      <rect x={-9} y={-4.2} width={18} height={8.4} rx={4.2} />
      <rect x={-5} y={-1.6} width={12} height={3.2} rx={1.6} />
    </g>
  );
}

/** Lage der hängenden Büroklammern: Reihen zu je drei unter der Spitze, jede Reihe mittig */
function haengePlatz(i: number, n: number, spitzeY: number): [number, number, number] {
  const reihe = Math.floor(i / 3), inReihe = Math.min(3, n - reihe * 3), spalte = i - reihe * 3;
  return [MITTE + (spalte - (inReihe - 1) / 2) * 21, spitzeY + 9 + reihe * 12, [-14, 8, -6, 12][(i + reihe) % 4]!];
}
/** Lage der liegenden Büroklammern auf dem Tisch */
const liegePlatz = (j: number): [number, number, number] => [34 + j * 17, BODEN - 6 - (j % 2) * 3, [-12, 88, 20, -70, 6, 80][j % 6]!];

export function ElektromagnetView({ node }: { node: ElektromagnetContent }) {
  const gap = node.draw ?? NO_GAP;
  const view = useGap(gap, elektromagnetLeer() as EmInput);
  const [lokal, setLokal] = useState<EmInput>(elektromagnetLeer());
  const hatLuecke = !!node.draw;
  const szene = node.draw?.szene ?? node.szene ?? LEER_SZENE;
  const ablesen = hatLuecke && gap.modus === "ablesen";
  const editierbar = hatLuecke ? view.editable : true;
  const loesung = hatLuecke && view.mode === "solution" && !view.ownCorrect;
  const input: EmInput = hatLuecke ? (loesung ? elektromagnetSolution(gap) : view.input.kind === "elektromagnet" ? view.input : elektromagnetLeer()) : lokal;
  const fehler = hatLuecke && view.mark === "error" && view.mode === "edit";
  const regler: ElektromagnetRegler[] = hatLuecke ? reglerVon(gap) : node.regler ?? ["windungen", "batterien", "kern", "schalter"];
  const w = werte(szene, input);
  const k = klammern(w.windungen, w.batterien, w.kern, w.an);
  const spitzeY = w.kern ? KERN.y + KERN.h : SPULE.y + SPULE.h;

  const set = (next: Partial<EmInput>) => {
    if (!editierbar) return;
    if (hatLuecke) { view.activate(); view.set({ ...input, ...next }); } else setLokal({ ...input, ...next });
  };
  const kannW = editierbar && regler.includes("windungen"), kannB = editierbar && regler.includes("batterien");
  const kannKern = editierbar && regler.includes("kern"), kannSchalter = editierbar && regler.includes("schalter");
  const schalterUm = () => set({ an: !w.an });
  const kernUm = () => set({ kern: !w.kern });
  const taste = (e: ReactKeyboardEvent<SVGGElement>, tu: () => void) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tu(); } };

  const zeigeZahl = !hatLuecke && regler.length > 0;
  const windungenZahl = w.windungen / 25; // gezeichnete Drahtstücke
  const antwort = input.antwort;
  const hinweis = ablesen
    ? "Zähle die Büroklammern, die am Elektromagneten hängen, und stelle die Zahl ein."
    : hatLuecke ? "Stelle den Elektromagneten mit den Reglern und Knöpfen ein und schau, wie viele Büroklammern hängen." : "Probiere aus: Verändere die Regler und schau, wie viele Büroklammern hängen.";
  const alt = `Elektromagnet: Spule ${w.kern ? "mit" : "ohne"} Eisenkern, ${w.batterien} ${w.batterien === 1 ? "Batterie" : "Batterien"}, Schalter ${w.an ? "geschlossen" : "offen"}.${zeigeZahl ? ` Es ${k === 1 ? "hängt" : "hängen"} ${k} ${k === 1 ? "Büroklammer" : "Büroklammern"}.` : ""}`;
  const staerke = Math.min(1, k / KLAMMERN_MAX);
  // Die Zahl der hängenden Klammern nennt nur der Probierversuch (Regler frei): Bei Vergleichen, Ablesen und Einstellen würde sie die Antwort verraten, dort zählt das Kind selbst

  return (
    <div className={"ct-elektromagnet" + (hatLuecke ? markClass(view) : "")} data-gap={hatLuecke && view.index >= 0 ? view.index : undefined}>
      {editierbar && (hatLuecke || !node.caption) && <p className="pb-caption">{hinweis}</p>}
      {node.caption && <p className="pb-caption">{node.caption}</p>}
      <svg className={"ct-svg em-szene" + (editierbar ? " aktiv" : "")} viewBox="0 0 520 290" role="img" aria-label={alt}>
        {/* Tisch */}
        <line className="em-boden" x1={16} y1={BODEN} x2={504} y2={BODEN} />
        {/* Leitung: Spule, Schalter, Batterien */}
        <path className="em-draht" d={`M${SPULE.x + SPULE.w} ${DRAHT_OBEN} H${DRAHT_RECHTS} V${DRAHT_UNTEN} H${SPULE.x + SPULE.w}`} />
        {w.an && <path className="em-strom" d={`M${SPULE.x + SPULE.w} ${DRAHT_OBEN} H${DRAHT_RECHTS} V${DRAHT_UNTEN} H${SPULE.x + SPULE.w}`} />}
        {/* Batterien, hintereinander in der unteren Leitung */}
        {Array.from({ length: w.batterien }, (_, i) => {
          const bx = 200 + i * 54;
          return (
            <g key={i} aria-hidden="true">
              <rect className="em-batterie" x={bx} y={DRAHT_UNTEN - 14} width={46} height={28} rx={5} />
              <rect className="em-pol" x={bx + 46} y={DRAHT_UNTEN - 6} width={4} height={12} />
              <text className="em-plus" x={bx + 36} y={DRAHT_UNTEN + 5}>+</text>
              <text className="em-plus" x={bx + 10} y={DRAHT_UNTEN + 5}>−</text>
            </g>
          );
        })}
        <text className="em-text" x={200 + (w.batterien * 54) / 2 - 4} y={DRAHT_UNTEN + 36}>{w.batterien === 1 ? "Batterie" : "Batterien"}</text>
        {/* Schalter */}
        <g className={"em-schalter" + (kannSchalter ? " aktiv" : "")} role={kannSchalter ? "switch" : undefined} aria-checked={kannSchalter ? w.an : undefined}
          aria-label={kannSchalter ? `Schalter, ${w.an ? "geschlossen" : "offen"}, antippen zum Umlegen` : undefined} tabIndex={kannSchalter ? 0 : undefined}
          onClick={kannSchalter ? schalterUm : undefined} onKeyDown={kannSchalter ? (e) => taste(e, schalterUm) : undefined}>
          <rect className="em-treffer" x={238} y={18} width={78} height={64} rx={10} />
          <circle className="em-kontakt" cx={250} cy={DRAHT_OBEN} r={4.5} />
          <circle className="em-kontakt" cx={298} cy={DRAHT_OBEN} r={4.5} />
          <line className="em-hebel" x1={250} y1={DRAHT_OBEN} x2={w.an ? 298 : 288} y2={w.an ? DRAHT_OBEN : DRAHT_OBEN - 26} />
        </g>
        <text className="em-text" x={274} y={DRAHT_OBEN - 36}>Schalter {w.an ? "zu" : "offen"}</text>
        {/* Magnetfeld */}
        {w.an && k > 0 && [0, 1].map((i) => (
          <ellipse key={i} className="em-feld" cx={MITTE} cy={(SPULE.y + spitzeY) / 2 + 6} rx={SPULE.w / 2 + 22 + i * 20} ry={(spitzeY - SPULE.y) / 2 + 18 + i * 14} opacity={(0.25 + 0.6 * staerke) / (i + 1)} />
        ))}
        {/* Spule: Hülle, Kern, Windungen */}
        <rect className="em-spule" x={SPULE.x} y={SPULE.y} width={SPULE.w} height={SPULE.h} rx={6} />
        {w.kern
          ? <rect className="em-kern" x={KERN.x} y={KERN.y} width={KERN.w} height={KERN.h} rx={4} />
          : <rect className="em-luft" x={KERN.x} y={SPULE.y + 4} width={KERN.w} height={SPULE.h - 8} rx={4} />}
        {Array.from({ length: windungenZahl }, (_, i) => {
          const y = SPULE.y + 6 + (i * (SPULE.h - 12)) / Math.max(1, windungenZahl - 1);
          return <line key={i} className="em-wicklung" x1={SPULE.x - 2} y1={y + 3} x2={SPULE.x + SPULE.w + 2} y2={y - 3} />;
        })}
        <line className="em-draht" x1={SPULE.x + SPULE.w} y1={DRAHT_OBEN} x2={SPULE.x + SPULE.w} y2={SPULE.y + 8} />
        {/* Eisenkern zum Antippen */}
        {kannKern && (
          <g className="em-kernknopf aktiv" role="switch" aria-checked={w.kern} aria-label={`Eisenkern, ${w.kern ? "in der Spule" : "nicht in der Spule"}, antippen zum Umschalten`} tabIndex={0}
            onClick={kernUm} onKeyDown={(e) => taste(e, kernUm)}>
            <rect className="em-treffer" x={SPULE.x - 6} y={SPULE.y - 12} width={SPULE.w + 12} height={SPULE.h + 24} rx={10} />
          </g>
        )}
        <text className="em-text links" x={SPULE.x - 8} y={SPULE.y + SPULE.h / 2 + 5}>Spule</text>
        <text className="em-text" x={MITTE} y={SPULE.y - 18}>{w.kern ? "mit Eisenkern" : "ohne Eisenkern"}</text>
        {/* Büroklammern: jede hat ihren Platz (hängend oder liegend) und gleitet beim Wechsel dorthin */}
        {Array.from({ length: KLAMMERN_MAX }, (_, i) => {
          const [x, y, d] = i < k ? haengePlatz(i, k, spitzeY) : liegePlatz(i);
          return <Klammer key={i} x={x} y={y} dreh={d} haengt={i < k} />;
        })}
      </svg>
      {zeigeZahl && <p className="em-anzeige" aria-live="polite">{w.an ? (k === 0 ? "Es hängt keine Büroklammer am Elektromagneten." : `Es ${k === 1 ? "hängt" : "hängen"} ${k} ${k === 1 ? "Büroklammer" : "Büroklammern"} am Elektromagneten.`) : "Der Schalter ist offen: kein Strom, nichts hängt."}</p>}
      {ablesen && (
        <div className="em-zaehler" role="group" aria-label="Zahl der Büroklammern, die hängen">
          <button type="button" className="em-plusminus" disabled={!editierbar || (antwort ?? 0) <= 0} aria-label="eine Büroklammer weniger" onClick={() => set({ antwort: Math.max(0, (antwort ?? 1) - 1) })}>−</button>
          <output className="em-zahl" aria-live="polite">{antwort === null ? "?" : antwort}<span className="em-zahl-text"> {antwort === 1 ? "Büroklammer" : "Büroklammern"}</span></output>
          <button type="button" className="em-plusminus" disabled={!editierbar || (antwort ?? 0) >= KLAMMERN_MAX} aria-label="eine Büroklammer mehr" onClick={() => set({ antwort: Math.min(KLAMMERN_MAX, (antwort ?? -1) + 1) })}>+</button>
        </div>
      )}
      {!ablesen && (kannW || kannB || kannKern || kannSchalter || (!editierbar && regler.length > 0)) && (
        <div className="em-reglerzeile">
          {regler.includes("windungen") && (
            <label className="em-regler">
              <span className="em-name">Windungen der Spule: {w.windungen}</span>
              <span className="em-enden" aria-hidden="true"><span>wenige</span><span>viele</span></span>
              <input type="range" min={W_MIN} max={W_MAX} step={W_SCHRITT} value={w.windungen} disabled={!kannW} onChange={(e) => set({ windungen: Number(e.target.value) })}
                aria-label="Windungen der Spule, nach rechts mehr Windungen" aria-valuetext={`${w.windungen} Windungen`} />
            </label>
          )}
          {regler.includes("batterien") && (
            <label className="em-regler">
              <span className="em-name">Batterien: {w.batterien}</span>
              <span className="em-enden" aria-hidden="true"><span>eine</span><span>drei</span></span>
              <input type="range" min={B_MIN} max={B_MAX} step={1} value={w.batterien} disabled={!kannB} onChange={(e) => set({ batterien: Number(e.target.value) })}
                aria-label="Zahl der Batterien, nach rechts mehr Batterien" aria-valuetext={`${w.batterien} ${w.batterien === 1 ? "Batterie" : "Batterien"}`} />
            </label>
          )}
          {(regler.includes("kern") || regler.includes("schalter")) && (
            <div className="em-knoepfe">
              {regler.includes("kern") && <button type="button" className={"em-knopf" + (w.kern ? " an" : "")} aria-pressed={w.kern} disabled={!kannKern} onClick={kernUm}>Eisenkern: {w.kern ? "drin" : "draußen"}</button>}
              {regler.includes("schalter") && <button type="button" className={"em-knopf" + (w.an ? " an" : "")} aria-pressed={w.an} disabled={!kannSchalter} onClick={schalterUm}>Schalter: {w.an ? "zu" : "offen"}</button>}
            </div>
          )}
        </div>
      )}
      {hatLuecke && <ErrorFlag show={fehler} ok={okFlag(view)} className="corner" />}
    </div>
  );
}
