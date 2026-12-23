// Spiel „Verpackungs-Designer“ (Kl. 10, Kap. 5): Maße einstellen, Volumen und Material selbst rechnen, abgeben.
// Schlanke Fassung ohne drehbares 3D: Vorderansicht mit Perspektive. Logik: ../verpackung.ts.
import { useMemo, useState, type ReactElement } from "react";
import { Minus, Plus } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zahl, type Runden } from "./runden";
import {
  FORMEN, V_TOLERANZ, VP_FEHLER, VP_RUNDEN, bewerte, oberflaeche, rund, verpackungHinweis, verpackungLob, verpackungRunden,
  type FormInfo, type VerpackungRunde,
} from "../verpackung";
import "./verpackung.css";

export function Verpackung({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: VP_RUNDEN, fehler: VP_FEHLER, onFertig, pause: 3600 });
  const runden = useMemo(() => verpackungRunden(stufe), [stufe]);
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  return (
    <div className="vp">
      <RundenKopf r={r} />
      <RundeAnsicht key={r.runde} runde={runde} r={r} />
    </div>
  );
}

function RundeAnsicht({ runde, r }: { runde: VerpackungRunde; r: Runden }) {
  const f = FORMEN[runde.form];
  const [p1, setP1] = useState(f.p1.start);
  const [p2, setP2] = useState(f.p2.start);
  const [vText, setVText] = useState("");
  const [oText, setOText] = useState("");
  /** Volumen der Füllprobe: erst wenn der Körper zum Auftrag passt, wird die Oberfläche gerechnet (null = noch nicht) */
  const [vGefuellt, setVGefuellt] = useState<number | null>(null);
  const gesperrt = r.wartet || r.vorbei;
  const reglerAus = gesperrt || vGefuellt != null;

  const fuellen = () => {
    if (gesperrt) return;
    const vEin = leseZahl(vText);
    if (vEin == null || vEin <= 0) { r.info("Tippe zuerst dein Volumen ein."); return; }
    const e = bewerte(runde, p1, p2, vEin, oberflaeche(runde.form, p1, p2));
    if (e.ok) { setVGefuellt(vEin); r.gut("Die Füllprobe passt. Rechne jetzt die Oberfläche aus."); }
    else if (e.vRichtig) r.info(verpackungHinweis(runde, e, p1, p2, vEin, e.o));
    else r.falsch(verpackungHinweis(runde, e, p1, p2, vEin, e.o));
  };

  const abgeben = () => {
    if (gesperrt) return;
    const vEin = vGefuellt, oEin = leseZahl(oText);
    if (vEin == null || oEin == null || oEin <= 0) { r.info("Tippe die Oberfläche ein."); return; }
    const e = bewerte(runde, p1, p2, vEin, oEin);
    if (e.ok) r.richtig(verpackungLob(runde, e));
    else r.falsch(verpackungHinweis(runde, e, p1, p2, vEin, oEin));
  };

  return (
    <>
      <Auftrag angaben={f.maße} kennzahl={<>Toleranz <strong>{Math.round(V_TOLERANZ * 100)} %</strong></>}>
        {vGefuellt == null
          ? <>Baue {f.titel} für <strong>{zahl(runde.v)} ml</strong>. Stelle die Maße ein und rechne das Volumen aus.</>
          : <>Der Körper passt. Wie groß ist seine Oberfläche?</>}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="vp-bereich">
        <Ansicht form={f} p1={p1} p2={p2} />
        <div className="vp-regler">
          <Regler def={f.p1} wert={p1} onWert={setP1} aus={reglerAus} />
          <Regler def={f.p2} wert={p2} onWert={setP2} aus={reglerAus} />
          <div className="sm-eingabe vp-felder">
            <label>Volumen in ml <input inputMode="decimal" value={vText} disabled={reglerAus} onChange={(e) => setVText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") fuellen(); }} aria-label="Volumen in Milliliter" /></label>
            {vGefuellt != null && <label>Oberfläche in cm² <input inputMode="decimal" value={oText} disabled={gesperrt} onChange={(e) => setOText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") abgeben(); }} aria-label="Oberfläche in Quadratzentimeter" /></label>}
          </div>
        </div>
      </div>
      <Knopfleiste>
        {vGefuellt == null
          ? <button type="button" className="button primary" disabled={gesperrt} onClick={fuellen}>Füllprobe</button>
          : (
            <>
              <button type="button" className="button" disabled={gesperrt} onClick={() => { setVGefuellt(null); setOText(""); }}>Maße ändern</button>
              <button type="button" className="button primary" disabled={gesperrt} onClick={abgeben}>Abgeben</button>
            </>
          )}
      </Knopfleiste>
    </>
  );
}

function Regler({ def, wert, onWert, aus }: { def: FormInfo["p1"]; wert: number; onWert: (w: number) => void; aus: boolean }) {
  const setze = (w: number) => onWert(Math.min(def.max, Math.max(def.min, rund(w))));
  return (
    <div className="vp-zeile">
      <div className="vp-beschr"><span>{def.name} {def.kurz}</span><strong>{zahl(wert, 1)} cm</strong></div>
      <div className="vp-steuerung">
        <button type="button" className="button secondary vp-pm" disabled={aus} aria-label={`${def.name} kleiner`} onClick={() => setze(wert - 0.1)}><Minus size={20} aria-hidden="true" /></button>
        <input type="range" min={def.min} max={def.max} step={0.1} value={wert} disabled={aus} aria-label={`${def.name} ${def.kurz} in cm`} onChange={(e) => setze(Number(e.target.value))} />
        <button type="button" className="button secondary vp-pm" disabled={aus} aria-label={`${def.name} größer`} onClick={() => setze(wert + 0.1)}><Plus size={20} aria-hidden="true" /></button>
      </div>
    </div>
  );
}

const BW = 340, BH = 320;

function Ansicht({ form, p1, p2 }: { form: FormInfo; p1: number; p2: number }) {
  const art = form.form;
  const rund3 = art !== "quader" && art !== "pyramide";
  const breite = rund3 ? 2 * p1 : p1 * 1.45;
  const ellipse = rund3 ? p1 * 0.32 : p1 * 0.3;
  const extra = art === "kapsel" ? p1 : art === "silo" ? p1 : art === "eistuete" ? p1 : 0;
  const gesamtH = p2 + extra + ellipse * 1.6;
  const s = Math.min((BW - 80) / breite, (BH - 70) / gesamtH);
  const cx = BW / 2, grund = BH - 38 - ellipse * s * 0.2;
  const hp = p2 * s, rp = p1 * s, ry = ellipse * s;
  const marke = nett(60 / s);
  const links = cx - rp, rechts = cx + rp;
  const T = (x: number, y: number, t: string, an: "start" | "middle" | "end" = "start") => <text x={x} y={y} textAnchor={an} className="vp-mt">{t}</text>;

  let koerper: ReactElement;
  if (art === "zylinder" || art === "eimer") {
    const y1 = grund - hp;
    koerper = (
      <g className={"vp-koerper " + art}>
        <path d={`M${links} ${y1} L${links} ${grund} A${rp} ${ry} 0 0 0 ${rechts} ${grund} L${rechts} ${y1}`} className="mantel" />
        <ellipse cx={cx} cy={y1} rx={rp} ry={ry} className={art === "eimer" ? "deckel offen" : "deckel"} />
        <line x1={cx} x2={rechts} y1={y1} y2={y1} className="mass" />{T(cx + rp / 2, y1 - 6, form.p1.kurz, "middle")}
        <line x1={rechts + 12} x2={rechts + 12} y1={y1} y2={grund} className="mass" />{T(rechts + 22, (y1 + grund) / 2 + 5, form.p2.kurz)}
      </g>
    );
  } else if (art === "kegel") {
    const y1 = grund - hp;
    koerper = (
      <g className="vp-koerper kegel">
        <path d={`M${links} ${grund} L${cx} ${y1} L${rechts} ${grund} A${rp} ${ry} 0 0 1 ${links} ${grund}`} className="mantel" />
        <ellipse cx={cx} cy={grund} rx={rp} ry={ry} className="deckel" />
        <line x1={cx} x2={cx} y1={y1} y2={grund} className="mass" />{T(cx + 8, (y1 + grund) / 2, form.p2.kurz)}
        <line x1={cx} x2={rechts} y1={grund} y2={grund} className="mass" />{T(cx + rp / 2, grund + 16, form.p1.kurz, "middle")}
        {T((cx + rechts) / 2 + 8, (y1 + grund) / 2 - 4, "s")}
      </g>
    );
  } else if (art === "kapsel" || art === "silo") {
    const dach = p1 * s;
    const y1 = grund - hp;
    koerper = (
      <g className={"vp-koerper " + art}>
        <path d={`M${links} ${y1} L${links} ${grund} A${rp} ${ry} 0 0 0 ${rechts} ${grund} L${rechts} ${y1}`} className="mantel" />
        {art === "kapsel"
          ? <path d={`M${links} ${y1} A${rp} ${dach} 0 0 1 ${rechts} ${y1} A${rp} ${ry} 0 0 1 ${links} ${y1}`} className="seite" />
          : <path d={`M${links} ${y1} L${cx} ${y1 - dach} L${rechts} ${y1} A${rp} ${ry} 0 0 1 ${links} ${y1}`} className="seite" />}
        <line x1={cx} x2={rechts} y1={y1} y2={y1} className="mass" />{T(cx + rp / 2, y1 + 16, form.p1.kurz, "middle")}
        <line x1={rechts + 12} x2={rechts + 12} y1={y1} y2={grund} className="mass" />{T(rechts + 22, (y1 + grund) / 2 + 5, form.p2.kurz)}
        {art === "silo" && T((cx + rechts) / 2 + 6, y1 - dach / 2 - 4, "s")}
      </g>
    );
  } else if (art === "eistuete") {
    const spitze = grund;
    const yb = grund - hp; // Unterkante der Halbkugel (Kegelrand)
    koerper = (
      <g className="vp-koerper eistuete">
        <path d={`M${links} ${yb} L${cx} ${spitze} L${rechts} ${yb} Z`} className="mantel" />
        <path d={`M${links} ${yb} A${rp} ${rp} 0 0 1 ${rechts} ${yb} A${rp} ${ry} 0 0 1 ${links} ${yb}`} className="seite" />
        <line x1={cx} x2={cx} y1={yb} y2={spitze} className="mass" />{T(cx + 8, (yb + spitze) / 2 + 4, form.p2.kurz)}
        <line x1={cx} x2={rechts} y1={yb} y2={yb} className="mass" />{T(cx + rp / 2, yb + 16, form.p1.kurz, "middle")}
        {T(rechts - rp / 4 + 6, (yb + spitze) / 2 - 2, "s")}
      </g>
    );
  } else {
    const tx = rp * 0.45, ty = ry * 1.1;
    const x0 = cx - (rp + tx) / 2, y0 = grund - hp;
    if (art === "pyramide") {
      const yb = grund; // Boden als flaches Parallelogramm
      const spitzeX = x0 + (rp + tx) / 2, spitzeY = yb - hp - ty / 2;
      koerper = (
        <g className="vp-koerper pyramide">
          <path d={`M${x0} ${yb} L${x0 + rp} ${yb} L${spitzeX} ${spitzeY} Z`} className="mantel" />
          <path d={`M${x0 + rp} ${yb} L${x0 + rp + tx} ${yb - ty} L${spitzeX} ${spitzeY} Z`} className="seite" />
          <path d={`M${x0} ${yb} L${x0 + tx} ${yb - ty} L${x0 + rp + tx} ${yb - ty} L${x0 + rp} ${yb}`} className="deckel offen" />
          <line x1={spitzeX} x2={spitzeX} y1={spitzeY} y2={yb - ty / 2} className="mass" />{T(spitzeX + 8, (spitzeY + yb) / 2, form.p2.kurz)}
          <line x1={x0} x2={x0 + rp} y1={yb + 12} y2={yb + 12} className="mass" />{T(x0 + rp / 2, yb + 28, form.p1.kurz, "middle")}
          {T(x0 + rp / 4, (spitzeY + yb) / 2 + 4, "s", "end")}
        </g>
      );
    } else {
      const offen = false;
      koerper = (
        <g className={"vp-koerper " + art}>
          <rect x={x0} y={y0} width={rp} height={hp} className="mantel" />
          <path d={`M${x0 + rp} ${y0} L${x0 + rp + tx} ${y0 - ty} L${x0 + rp + tx} ${y0 - ty + hp} L${x0 + rp} ${y0 + hp} Z`} className="seite" />
          <path d={`M${x0} ${y0} L${x0 + tx} ${y0 - ty} L${x0 + rp + tx} ${y0 - ty} L${x0 + rp} ${y0} Z`} className={offen ? "deckel offen" : "deckel"} />
          <line x1={x0} x2={x0 + rp} y1={grund + 12} y2={grund + 12} className="mass" />{T(x0 + rp / 2, grund + 28, form.p1.kurz, "middle")}
          <line x1={x0 - 12} x2={x0 - 12} y1={y0} y2={grund} className="mass" />{T(x0 - 22, (y0 + grund) / 2 + 5, form.p2.kurz, "end")}
        </g>
      );
    }
  }
  return (
    <svg viewBox={`0 0 ${BW} ${BH}`} className="vp-svg" role="img" aria-label={`Vorderansicht: ${form.p1.name} ${zahl(p1, 1)} cm, ${form.p2.name} ${zahl(p2, 1)} cm`}>
      {koerper}
      <g className="vp-massstab">
        <line x1={14} x2={14 + marke * s} y1={BH - 12} y2={BH - 12} />
        <line x1={14} x2={14} y1={BH - 17} y2={BH - 7} /><line x1={14 + marke * s} x2={14 + marke * s} y1={BH - 17} y2={BH - 7} />
        <text x={14 + (marke * s) / 2} y={BH - 18} textAnchor="middle">{marke} cm</text>
      </g>
    </svg>
  );
}

/** Maßstabsstrecke auf eine glatte Länge runden (1, 2, 5, 10 …) */
function nett(x: number): number {
  const e = Math.pow(10, Math.floor(Math.log10(Math.max(x, 0.1))));
  const m = x / e;
  return (m >= 5 ? 5 : m >= 2 ? 2 : 1) * e;
}
