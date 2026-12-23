// Spiel „Scharen-Detektiv“ (Q Kapitel 4): t aus einem Punkt jeder Kurve berechnen, die Suchkurve zeigt das Ergebnis. Danach Kettenschuss:
// die Höhe eines zweiten, verdeckten Kristalls vorhersagen. In Stufe 3 die Ortskurve der Extrempunkte wählen. Logik: ../scharen.ts. Alle Knöpfe mindestens 44 px, kein Ziehen.
import { useMemo, useState } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { RichText } from "../../ui/content/richText";
import { Sterne, Wolke, sanft, useLauf } from "./q-szene";
import { funken } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zufall, type Runden } from "./runden";
import {
  BUCHSTABEN, SCHAREN_STUFEN, extrempunkte, getroffene, kettenStelle, ortHinweis, punktHinweis, punktTol, scharRunden, zahlText, zweitesT, type Fenster, type Schar, type ScharRunde,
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

/** Stelle für die Beschriftung einer Kurve: rechts im Fenster, wo sie sichtbar ist und kein anderer Name steht */
function beschriftungsStelle(s: Schar, t: number, versatz: number, belegt: [number, number][]): [number, number] | null {
  const F: Fenster = s.fenster;
  const bx = F.x1 - F.x0, by = F.y1 - F.y0;
  for (let k = 0; k < 60; k++) {
    const x = F.x1 - 0.4 - (bx * (k + versatz * 3)) / 80;
    const y = s.f(t, x);
    if (!(y > F.y0 + 0.3 && y < F.y1 - by * 0.09)) continue;
    if (belegt.some(([u, v]) => Math.abs(u - x) < bx * 0.2 && Math.abs(v - y) < by * 0.08)) continue;
    return [x, y];
  }
  return null;
}

function Bild({ runde, gefunden, ketten, suche, punkte, strahl, spur }: { runde: ScharRunde; gefunden: (number | null)[]; ketten: Kette[]; suche: number | null; punkte: [number, number][]; /** Anteil des Laserstrahls, der schon gezeichnet ist */ strahl: number; /** Ortskurve als Leuchtspur: richtige Wahl und gezeichneter Anteil */ spur: number | null }) {
  const s = runde.schar, F = s.fenster;
  const sx = (B - R.l - R.r) / (F.x1 - F.x0), sy = (H - R.t - R.b) / (F.y1 - F.y0);
  const px = (x: number) => R.l + (x - F.x0) * sx;
  const py = (y: number) => R.t + (F.y1 - y) * sy;
  const xs = Array.from({ length: Math.floor(F.x1 - F.x0) + 1 }, (_, i) => Math.ceil(F.x0) + i).filter((x) => x <= F.x1);
  const ys = Array.from({ length: Math.floor(F.y1 - F.y0) + 1 }, (_, i) => Math.ceil(F.y0) + i).filter((y) => y <= F.y1);
  // Platz der Kettenkristalle (unten) freihalten, damit kein Kurvenname darauf steht
  const belegt: [number, number][] = ketten.flatMap((k, i): [number, number][] => (k && !k.getroffen ? [[k.x, F.y1 - (H - R.b - 18 - i * 34 - R.t) / sy]] : []));
  return (
    <svg viewBox={`0 0 ${B} ${H}`} className="sd-svg nacht" role="img" aria-label="Kristalle und dein Laserstrahl; eine Kurve leuchtet auf, sobald ihr Kristall gesprengt ist">
      <defs><clipPath id="sd-klipp"><rect x={R.l} y={R.t} width={B - R.l - R.r} height={H - R.t - R.b} /></clipPath></defs>
      <rect x={R.l} y={R.t} width={B - R.l - R.r} height={H - R.t - R.b} className="sd-feld" />
      {xs.map((x) => <line key={"gx" + x} x1={px(x)} x2={px(x)} y1={R.t} y2={H - R.b} className="sd-gitter" />)}
      {ys.map((y) => <line key={"gy" + y} x1={R.l} x2={B - R.r} y1={py(y)} y2={py(y)} className="sd-gitter" />)}
      <line x1={px(0)} x2={px(0)} y1={R.t} y2={H - R.b} className="sd-achse" />
      <line x1={R.l} x2={B - R.r} y1={py(0)} y2={py(0)} className="sd-achse" />
      {xs.filter((x) => x !== 0 && x % 2 === 0).map((x) => <text key={"tx" + x} x={px(x)} y={H - R.b + 16} textAnchor="middle" className="sd-tick">{zahlText(x)}</text>)}
      {ys.filter((y) => y !== 0 && y % 2 === 0).map((y) => <text key={"ty" + y} x={R.l - 5} y={py(y) + 5} textAnchor="end" className="sd-tick">{zahlText(y)}</text>)}
      <g clipPath="url(#sd-klipp)">
        {/* Die gesuchten Kurven bleiben verdeckt, sonst ließe sich t ablesen; erst der Treffer bringt sie zum Leuchten */}
        {runde.ziele.map((t, i) => gefunden[i] != null && <path key={i} d={bahn(s, t, px, py)} pathLength={1} className={`sd-ziel fest k${i}`} />)}
        {suche !== null && <path d={bahn(s, suche, px, py)} pathLength={1} strokeDasharray={strahl >= 1 ? undefined : `${strahl} 2`} className={"sd-suche" + (strahl >= 1 ? "" : " feuer")} />}
        {spur != null && runde.ortRichtig >= 0 && (() => {
          let d = "", offen = false;
          for (let i = 0; i <= 200 * spur; i++) {
            const x = F.x0 + ((F.x1 - F.x0) * i) / 200, y = runde.orte[runde.ortRichtig].g(x);
            if (Math.abs(y) > 1e3) { offen = false; continue; }
            d += `${offen ? "L" : "M"}${px(x).toFixed(1)},${py(y).toFixed(1)}`;
            offen = true;
          }
          return <path d={d} className="sd-spur" />;
        })()}
        {punkte.map(([x, y], i) => <circle key={i} cx={px(x)} cy={py(y)} r={6} className="sd-extrem" />)}
        {ketten.map((k, i) => {
          if (!k || gefunden[i] == null) return null;
          if (!k.getroffen) return <g key={"k" + i} className={`sd-nebel k${i}`}><line x1={px(k.x)} x2={px(k.x)} y1={R.t} y2={H - R.b} /><circle cx={px(k.x)} cy={H - R.b - 18 - i * 34} r={15} /><text x={px(k.x)} y={H - R.b - 12 - i * 34} textAnchor="middle">{BUCHSTABEN[i]}?</text></g>;
          const y = s.f(gefunden[i]!, k.x);
          return <g key={"k" + i} className={`sd-kristall k${i}`}><path className="qz-pop" d={`M${px(k.x)},${py(y) - 10}L${px(k.x) + 7},${py(y)}L${px(k.x)},${py(y) + 10}L${px(k.x) - 7},${py(y)}Z`} /><Wolke x={px(k.x)} y={py(y)} farbe="var(--star)" r={40} /></g>;
        })}
      </g>
      {runde.punkte.slice(0, runde.ziele.length).map(([x, y], i) => {
        const cx = px(x), cy = py(y);
        return gefunden[i] != null ? <Wolke key={i} x={cx} y={cy} farbe="#9ffcff" /> : (
          <g key={i} className={`sd-kristall k${i}`}>
            <g className="qz-schweben" style={{ animationDelay: `${i * 0.4}s` }}>
              <circle cx={cx} cy={cy} r={19} className="sd-schein qz-glimmen" />
              <path d={`M${cx},${cy - 15}L${cx + 11},${cy}L${cx},${cy + 15}L${cx - 11},${cy}Z`} />
              <text x={cx + 13} y={cy - 9}>{BUCHSTABEN[i]}</text>
            </g>
          </g>
        );
      })}
      {runde.ziele.map((t, i) => {
        if (gefunden[i] == null) return null;
        const st = beschriftungsStelle(s, t, i, belegt);
        if (!st) return null;
        belegt.push(st);
        return <text key={"b" + i} x={Math.min(B - R.r - 8, px(st[0]))} y={py(st[1]) - 7} textAnchor="end" className={`sd-name k${i}`}>{BUCHSTABEN[i]} (t = {zahlText(gefunden[i]!)})</text>;
      })}
    </svg>
  );
}

/** Kettenschuss einer Kurve: Stelle des zweiten Kristalls und ob er schon gesprengt ist */
type Kette = { x: number; getroffen: boolean; versuche: number } | null;

function Detektei({ runde, r, punktePlus }: { runde: ScharRunde; r: Runden; punktePlus: (n: number) => void }) {
  const s = runde.schar;
  const [gefunden, setGefunden] = useState<(number | null)[]>(() => runde.ziele.map(() => null));
  const [ketten, setKetten] = useState<Kette[]>(() => runde.ziele.map(() => null));
  const [orteFertig, setOrteFertig] = useState(false);
  const [eingabe, setEingabe] = useState<string[]>(() => runde.ziele.map(() => ""));
  const [hoehe, setHoehe] = useState<string[]>(() => runde.ziele.map(() => ""));
  const [probe, setProbe] = useState<number | null>(null);
  const [schuesse, setSchuesse] = useState(0);
  const [fehlte, setFehlte] = useState(false);
  const [ortText, setOrtText] = useState<string | null>(null);
  const schuss = useLauf();
  const spurLauf = useLauf();
  const aus = r.wartet || r.vorbei || schuss.laeuft || spurLauf.laeuft;
  const alle = gefunden.every((g) => g != null);
  const nachOrt = !!s.extrem && alle && !orteFertig;
  const fertigBereit = alle && (!s.extrem || orteFertig);
  const punkte = alle ? extrempunkte(runde, gefunden as number[]) : [];
  const namen = (idx: number[]) => idx.map((i) => BUCHSTABEN[i]).join(" und ");

  const zuordnen = (i: number) => {
    if (aus || gefunden[i] != null) return;
    const z = leseZahl(eingabe[i]);
    if (z == null) { r.info("Trage für t eine Zahl ein."); return; }
    setProbe(z);
    setSchuesse((n) => n + 1);
    r.info("Der Laser feuert.");
    klang("plopp");
    schuss.start(800, () => werte(i, z));
  };
  const werte = (i: number, z: number) => {
    const hit = getroffene(runde, z, gefunden.map((g) => g == null));
    if (hit.length === 0) { setFehlte(true); r.falsch(punktHinweis(runde, i)); return; }
    const neu = gefunden.map((g, k) => (hit.includes(k) ? z : g));
    setGefunden(neu);
    setKetten((alt) => alt.map((k, j) => {
      if (!hit.includes(j)) return k;
      const x = kettenStelle(s, z, runde.punkte[j][0]);
      return x == null ? null : { x, getroffen: false, versuche: 0 };
    }));
    punktePlus(10 * hit.length + (hit.length > 1 ? 10 : 0));
    const [px, py] = runde.punkte[hit[0]];
    const u = zweitesT(s, z, px, py);
    const extra = u != null ? ` Auch t = ${zahlText(u)} geht durch diesen Punkt.` : "";
    const kopf = hit.length > 1 ? `Doppeltreffer! Ein Schuss sprengt ${namen(hit)}.` : `Treffer! Kurve ${BUCHSTABEN[hit[0]]} hat t = ${zahlText(z)}.`;
    r.gut(`${kopf}${extra}${neu.every((g) => g != null) && s.extrem ? ` Die ${s.extrem.art === "Hochpunkt" ? "Hochpunkte" : "Tiefpunkte"} sind markiert.` : ""}`);
  };

  const kette = (i: number) => {
    const k = ketten[i], t = gefunden[i];
    if (aus || !k || k.getroffen || t == null) return;
    const v = leseZahl(hoehe[i]);
    if (v == null) { r.info("Trage die Höhe als Zahl ein."); return; }
    const soll = s.f(t, k.x);
    if (Math.abs(v - soll) > punktTol(soll)) {
      setKetten((alt) => alt.map((q, j) => (j === i && q ? { ...q, versuche: q.versuche + 1 } : q)));
      r.daneben(`Daneben. Setze x = ${zahlText(k.x)} und t = ${zahlText(t)} in $f_t(x)$ ein. Das kostet kein Herz.`);
      return;
    }
    setKetten((alt) => alt.map((q, j) => (j === i && q ? { ...q, getroffen: true } : q)));
    punktePlus(k.versuche === 0 ? 15 : 5);
    klang("treffer");
    const el = document.querySelector(".sd-svg");
    if (el) funken(el, { anzahl: 10, weite: 110 });
    r.gut(`Kettentreffer! $f_{${String(t).replace(".", "{,}")}}(${String(k.x).replace(".", "{,}")}) = ${String(Math.round(soll * 100) / 100).replace(".", "{,}")}$`);
  };

  const waehleOrt = (k: number) => {
    if (aus) return;
    if (k !== runde.ortRichtig) { setFehlte(true); r.falsch(ortHinweis(runde, k)); return; }
    setOrteFertig(true);
    r.info("Die Leuchtspur läuft.");
    spurLauf.start(1200, () => { const t = `Richtig: Alle ${s.extrem!.art === "Hochpunkt" ? "Hochpunkte" : "Tiefpunkte"} liegen auf $${runde.orte[k].tex}$.`; setOrtText(t); r.gut(t); });
  };
  const weiter = () => r.richtig(ortText ?? `Alle Kurven gefunden: ${gefunden.map((q, k) => `${BUCHSTABEN[k]} mit t = ${zahlText(q as number)}`).join(", ")}.`);
  const offeneKetten = ketten.some((k) => k && !k.getroffen);

  return (
    <>
      <Auftrag
        kennzahl={fertigBereit ? <Sterne n={!fehlte && schuesse <= runde.ziele.length ? 3 : schuesse <= runde.ziele.length + 2 ? 2 : 1} /> : <>Schüsse: <strong>{schuesse}</strong></>}
        angaben={<>Die Kurven {BUCHSTABEN.slice(0, runde.ziele.length).join(", ").replace(/, ([^,]*)$/, " und $1")} gehören zur Schar <RichText text={`$${s.tex}$`} />.</>}>
        {fertigBereit ? (offeneKetten ? "Alles gefunden. Hole noch die Kettenpunkte oder gehe weiter." : "Alles gesprengt!") : nachOrt ? `Auf welcher Kurve liegen alle markierten ${s.extrem!.art === "Hochpunkt" ? "Hochpunkte" : "Tiefpunkte"}?`
          : "Jeder Kristall sitzt auf einer verdeckten Kurve. Berechne ihr t und sprenge ihn."}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="qz-zwei">
        <div className="sd-plot sm-brett"><Bild runde={runde} gefunden={gefunden} ketten={ketten} suche={probe} punkte={punkte} strahl={schuss.laeuft ? sanft(schuss.t) : 1} spur={orteFertig ? (spurLauf.laeuft ? spurLauf.t : 1) : null} /></div>
        <div className="sd-steuer">
          <div className="sd-zuordnen" role="group" aria-label="Kurven">
            {runde.ziele.map((_, i) => {
              const t = gefunden[i], k = ketten[i];
              return (
                <div key={i} className={`sd-rechnen k${i}` + (t != null ? " da" : "")}>
                  <span className="sd-pkt">Kurve {BUCHSTABEN[i]} geht durch ({zahlText(runde.punkte[i][0])} | {zahlText(runde.punkte[i][1])}){t != null ? `, t = ${zahlText(t)}` : ""}</span>
                  {t == null ? (
                    <>
                      <label>t = <input inputMode="text" autoComplete="off" value={eingabe[i]} disabled={aus} aria-label={`t für Kurve ${BUCHSTABEN[i]}`}
                        onChange={(e) => setEingabe((a) => a.map((q, j) => (j === i ? e.target.value : q)))}
                        onKeyDown={(e) => { if (e.key === "Enter") zuordnen(i); }} /></label>
                      <button type="button" className="button primary sd-feuer" disabled={aus} onClick={() => zuordnen(i)}>Laser auf {BUCHSTABEN[i]}</button>
                    </>
                  ) : k && !k.getroffen ? (
                    <>
                      <label>Kette: bei x = {zahlText(k.x)} ist y = <input inputMode="text" autoComplete="off" value={hoehe[i]} disabled={aus} aria-label={`Höhe von Kurve ${BUCHSTABEN[i]} bei x gleich ${zahlText(k.x)}`}
                        onChange={(e) => setHoehe((a) => a.map((q, j) => (j === i ? e.target.value : q)))}
                        onKeyDown={(e) => { if (e.key === "Enter") kette(i); }} /></label>
                      <button type="button" className="button sd-feuer" disabled={aus} onClick={() => kette(i)}>Feuern</button>
                    </>
                  ) : <span className="sd-ok">{k ? "Kette gesprengt" : "Gesprengt"}</span>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {(nachOrt || (fertigBereit && !r.vorbei)) && (
        <Knopfleiste>
          {nachOrt
            ? runde.orte.map((o, k) => <button key={k} type="button" className="button" disabled={aus} onClick={() => waehleOrt(k)}><RichText text={`$${o.tex}$`} /></button>)
            : <button type="button" className="button primary" disabled={aus} onClick={weiter}>Weiter</button>}
        </Knopfleiste>
      )}
    </>
  );
}

export function ScharenDetektiv({ stufe, onFertig }: SoloProps) {
  const cfg = SCHAREN_STUFEN[stufe];
  const runden = useMemo(() => scharRunden(stufe, zufall()), [stufe]);
  const r = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 1200 });
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  const [punkte, setPunkte] = useState(0);
  return (
    <div className="qz sd">
      <RundenKopf r={r} extra={<span key={punkte} className="sd-punkte qz-pop">{punkte} Punkte</span>} />
      <Detektei key={r.runde} runde={runde} r={r} punktePlus={(n) => setPunkte((p) => p + n)} />
    </div>
  );
}
