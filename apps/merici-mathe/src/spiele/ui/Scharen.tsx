// Spiel „Scharen-Detektiv“ (Q Kapitel 4): Parameter t einstellen, Suchkurve auf eine Zielkurve legen, zuordnen; in Stufe 3 danach
// die Ortskurve der Extrempunkte wählen. Logik: ../scharen.ts. Alle Knöpfe mindestens 44 px, kein Ziehen.
import { useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zufall, type Runden } from "./runden";
import {
  BUCHSTABEN, SCHAREN_STUFEN, extrempunkte, ortHinweis, passtPunkt, punktHinweis, scharRunden, zahlText, zuordnungHinweis, type Fenster, type Schar, type ScharRunde,
} from "../scharen";
import "./scharen.css";

const B = 520, H = 400, R = { l: 34, r: 12, t: 12, b: 26 };

function bahn(s: Schar, t: number, px: (x: number) => number, py: (y: number) => number): string {
  const F = s.fenster;
  let d = "";
  let offen = false;
  const n = 300;
  for (let i = 0; i <= n; i++) {
    const x = F.x0 + ((F.x1 - F.x0) * i) / n;
    const y = s.f(t, x);
    if (Number.isNaN(y) || Math.abs(y) > 1e3) { offen = false; continue; }
    d += `${offen ? "L" : "M"}${px(x).toFixed(1)},${py(y).toFixed(1)}`;
    offen = true;
  }
  return d;
}

/** Stelle für die Beschriftung einer Kurve: rechts im Fenster, wo sie sichtbar ist */
function beschriftungsStelle(s: Schar, t: number, versatz: number): [number, number] | null {
  const F: Fenster = s.fenster;
  for (let k = 0; k < 40; k++) {
    const x = F.x1 - 0.4 - ((F.x1 - F.x0) * (k + versatz * 3)) / 80;
    const y = s.f(t, x);
    if (!Number.isNaN(y) && y > F.y0 + 0.3 && y < F.y1 - 0.3) return [x, y];
  }
  return null;
}

function Bild({ runde, gefunden, suche, punkte }: { runde: ScharRunde; gefunden: (number | null)[]; suche: number | null; punkte: [number, number][] }) {
  const s = runde.schar, F = s.fenster;
  const sx = (B - R.l - R.r) / (F.x1 - F.x0), sy = (H - R.t - R.b) / (F.y1 - F.y0);
  const px = (x: number) => R.l + (x - F.x0) * sx;
  const py = (y: number) => R.t + (F.y1 - y) * sy;
  const xs = Array.from({ length: Math.floor(F.x1 - F.x0) + 1 }, (_, i) => Math.ceil(F.x0) + i).filter((x) => x <= F.x1);
  const ys = Array.from({ length: Math.floor(F.y1 - F.y0) + 1 }, (_, i) => Math.ceil(F.y0) + i).filter((y) => y <= F.y1);
  return (
    <svg viewBox={`0 0 ${B} ${H}`} className="sd-svg" role="img" aria-label="Zielkurven und deine gestrichelte Suchkurve">
      <defs><clipPath id="sd-klipp"><rect x={R.l} y={R.t} width={B - R.l - R.r} height={H - R.t - R.b} /></clipPath></defs>
      <rect x={R.l} y={R.t} width={B - R.l - R.r} height={H - R.t - R.b} className="sd-feld" />
      {xs.map((x) => <line key={"gx" + x} x1={px(x)} x2={px(x)} y1={R.t} y2={H - R.b} className="sd-gitter" />)}
      {ys.map((y) => <line key={"gy" + y} x1={R.l} x2={B - R.r} y1={py(y)} y2={py(y)} className="sd-gitter" />)}
      <line x1={px(0)} x2={px(0)} y1={R.t} y2={H - R.b} className="sd-achse" />
      <line x1={R.l} x2={B - R.r} y1={py(0)} y2={py(0)} className="sd-achse" />
      {xs.filter((x) => x !== 0 && x % 2 === 0).map((x) => <text key={"tx" + x} x={px(x)} y={H - R.b + 16} textAnchor="middle" className="sd-tick">{zahlText(x)}</text>)}
      {ys.filter((y) => y !== 0 && y % 2 === 0).map((y) => <text key={"ty" + y} x={R.l - 5} y={py(y) + 5} textAnchor="end" className="sd-tick">{zahlText(y)}</text>)}
      <g clipPath="url(#sd-klipp)">
        {runde.ziele.map((t, i) => <path key={i} d={bahn(s, t, px, py)} className={`sd-ziel k${i}` + (gefunden[i] != null ? " fest" : "")} />)}
        {suche !== null && <path d={bahn(s, suche, px, py)} className="sd-suche" />}
        {punkte.map(([x, y], i) => <circle key={i} cx={px(x)} cy={py(y)} r={6} className="sd-extrem" />)}
      </g>
      {runde.ziele.map((t, i) => {
        const st = beschriftungsStelle(s, t, i);
        if (!st) return null;
        return <text key={"b" + i} x={Math.min(B - R.r - 8, px(st[0]))} y={py(st[1]) - 7} textAnchor="end" className={`sd-name k${i}`}>{BUCHSTABEN[i]}{gefunden[i] != null ? ` (t = ${zahlText(gefunden[i]!)})` : ""}</text>;
      })}
    </svg>
  );
}

function Detektei({ runde, r }: { runde: ScharRunde; r: Runden }) {
  const s = runde.schar;
  const [idx, setIdx] = useState(() => { const m = Math.floor(s.tWerte.length / 2); const frei = s.tWerte.map((_, i) => i).filter((i) => !runde.ziele.includes(s.tWerte[i])); return frei.includes(m) ? m : frei[Math.floor(frei.length / 2)]; });
  const [gefunden, setGefunden] = useState<(number | null)[]>(() => runde.ziele.map(() => null));
  const [orteFertig, setOrteFertig] = useState(false);
  const [eingabe, setEingabe] = useState<string[]>(() => runde.ziele.map(() => ""));
  const rechnen = runde.stufe <= 2;
  const [probe, setProbe] = useState<number | null>(null);
  const aus = r.wartet || r.vorbei;
  const t = s.tWerte[idx];
  const alle = gefunden.every((g) => g != null);
  const nachOrt = !!s.extrem && alle && !orteFertig;
  const punkte = alle ? extrempunkte(runde, runde.ziele) : [];

  const zuordnen = (i: number) => {
    if (aus || gefunden[i] != null) return;
    if (rechnen) {
      const z = leseZahl(eingabe[i]);
      if (z == null) { r.info("Trage für t eine Zahl ein."); return; }
      setProbe(z);
      const [px, py] = runde.punkte[i];
      if (!passtPunkt(s, z, px, py)) { r.falsch(punktHinweis(runde, i)); return; }
      const echt = runde.ziele[i];
      // Die Punktgleichung kann eine zweite Lösung haben (z. B. bei (x − t)²): kein Herz weg, aber auch nicht gefunden
      if (Math.abs(z - echt) > 0.3) { r.info(`Dein t passt rechnerisch zum Punkt, die gestrichelte Kurve dazu ist aber nicht Kurve ${BUCHSTABEN[i]}. Suche die andere Lösung und vergleiche mit dem Graphen.`); return; }
      const neu = gefunden.map((g, k) => (k === i ? echt : g));
      setGefunden(neu);
      if (neu.every((g) => g != null)) r.richtig(`Alle Kurven gefunden: ${neu.map((q, k) => `${BUCHSTABEN[k]} mit t = ${zahlText(q as number)}`).join(", ")}.`);
      else r.gut(`Kurve ${BUCHSTABEN[i]} stimmt: t = ${zahlText(echt)}.`);
      return;
    }
    if (gefunden.some((g) => g === t)) { r.info("Diese Kurve hast du schon gefunden."); return; }
    if (runde.ziele[i] === t) {
      const neu = gefunden.map((g, k) => (k === i ? t : g));
      setGefunden(neu);
      if (neu.every((g) => g != null)) {
        if (s.extrem) r.gut(`Kurve ${BUCHSTABEN[i]} stimmt: t = ${zahlText(t)}. Alle gefunden. Die ${s.extrem.art === "Hochpunkt" ? "Hochpunkte" : "Tiefpunkte"} sind markiert.`);
        else r.richtig(`Alle Kurven gefunden: ${runde.ziele.map((z, k) => `${BUCHSTABEN[k]} mit t = ${zahlText(z)}`).join(", ")}.`);
      } else r.gut(`Kurve ${BUCHSTABEN[i]} stimmt: t = ${zahlText(t)}.`);
    } else if (runde.ziele.some((z, k) => z === t && gefunden[k] == null)) r.info("Deine gestrichelte Kurve liegt auf einer anderen Zielkurve. Tippe deren Knopf.");
    else r.falsch(zuordnungHinweis(s, runde.ziele[i], t, BUCHSTABEN[i]));
  };

  const waehleOrt = (k: number) => {
    if (aus) return;
    if (k === runde.ortRichtig) { setOrteFertig(true); r.richtig(`Richtig: Alle ${s.extrem!.art === "Hochpunkt" ? "Hochpunkte" : "Tiefpunkte"} liegen auf $${runde.orte[k].tex}$.`); }
    else r.falsch(ortHinweis(runde, k));
  };

  return (
    <>
      <Auftrag angaben={<>Die Kurven {BUCHSTABEN.slice(0, runde.ziele.length).join(", ").replace(/, ([^,]*)$/, " und $1")} gehören zur Schar <RichText text={`$${s.tex}$`} />.</>}>
        {orteFertig ? "Alle Kurven und die Ortskurve gefunden." : nachOrt ? `Auf welcher Kurve liegen alle markierten ${s.extrem!.art === "Hochpunkt" ? "Hochpunkte" : "Tiefpunkte"}?`
          : rechnen ? "Berechne t für jede Kurve und trage es ein." : "Stelle t ein und ordne die gestrichelte Kurve zu."}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="sd-bereich">
        <div className="sd-plot sm-brett"><Bild runde={runde} gefunden={gefunden} suche={rechnen ? probe : t} punkte={punkte} /></div>
        <div className="sd-steuer">
          {!rechnen && <div className="sd-t" role="group" aria-label="Parameter t">
            <button type="button" className="button sd-knopf" disabled={aus || idx === 0} aria-label="t kleiner" onClick={() => setIdx(idx - 1)}><Minus size={22} aria-hidden="true" /></button>
            <span className="sd-wert">t = {zahlText(t)}</span>
            <button type="button" className="button sd-knopf" disabled={aus || idx === s.tWerte.length - 1} aria-label="t größer" onClick={() => setIdx(idx + 1)}><Plus size={22} aria-hidden="true" /></button>
          </div>}
          <div className="sd-zuordnen" role="group" aria-label="Kurve zuordnen">
            {runde.ziele.map((_, i) => (
              rechnen && gefunden[i] == null ? (
                <div key={i} className={`sd-rechnen k${i}`}>
                  <span className="sd-pkt">Kurve {BUCHSTABEN[i]} geht durch ({zahlText(runde.punkte[i][0])} | {zahlText(runde.punkte[i][1])})</span>
                  <label>t = <input inputMode="decimal" value={eingabe[i]} disabled={aus} aria-label={`t für Kurve ${BUCHSTABEN[i]}`}
                    onChange={(e) => setEingabe((a) => a.map((q, k) => (k === i ? e.target.value : q)))}
                    onKeyDown={(e) => { if (e.key === "Enter") zuordnen(i); }} /></label>
                </div>
              ) : null
            ))}
          </div>
        </div>
      </div>
      <Knopfleiste>
        {nachOrt
          ? runde.orte.map((o, k) => <button key={k} type="button" className="button" disabled={aus} onClick={() => waehleOrt(k)}><RichText text={`$${o.tex}$`} /></button>)
          : runde.ziele.map((_, i) => (rechnen
            ? (gefunden[i] == null
              ? <button key={i} type="button" className="button primary" disabled={aus} onClick={() => zuordnen(i)}>Kurve {BUCHSTABEN[i]} prüfen</button>
              : <button key={i} type="button" className="button" disabled>{BUCHSTABEN[i]}: t = {zahlText(gefunden[i]!)}</button>)
            : <button key={i} type="button" className={"button" + (gefunden[i] != null ? "" : " primary")} disabled={aus || gefunden[i] != null} onClick={() => zuordnen(i)}>
              {gefunden[i] != null ? `${BUCHSTABEN[i]}: t = ${zahlText(gefunden[i]!)}` : `Das ist Kurve ${BUCHSTABEN[i]}`}
            </button>))}
      </Knopfleiste>
    </>
  );
}

export function ScharenDetektiv({ stufe, onFertig }: SoloProps) {
  const cfg = SCHAREN_STUFEN[stufe];
  const runden = useMemo(() => scharRunden(stufe, zufall()), [stufe]);
  const r = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 2600 });
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  return (
    <div className="sd">
      <RundenKopf r={r} />
      <Detektei key={r.runde} runde={runde} r={r} />
    </div>
  );
}
