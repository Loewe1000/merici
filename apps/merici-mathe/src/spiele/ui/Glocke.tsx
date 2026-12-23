// Spiel „Glockenkurven-Passer“ (Q Kapitel 10): μ und σ einer Glocke so einstellen, dass sie zum Histogramm passt; in Stufe 3
// gehören manche Daten nicht zu einer Normalverteilung. Logik und Wertung: ../glocke.ts.
import { useMemo, useState } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, Tipp, useRunden, zahl, mischen, type Runden } from "./runden";
import { Regler } from "./q-bausteine";
import { GLOCKE_FEHLER, GLOCKE_RUNDEN, GRUENDE, dichte, gDeck, gRunde, genug, grundHinweis, passung, pruefeGlocke, type GRunde } from "../glocke";
import "./q-spiele.css";

export function GlockenPasser({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: GLOCKE_RUNDEN, fehler: GLOCKE_FEHLER, onFertig, pause: 3200 });
  const deck = useMemo(() => gDeck(stufe, Math.random), [stufe]);
  const runde = useMemo(() => gRunde(stufe, Math.random, deck[r.runde % deck.length]), [stufe, r.runde, deck]);
  return (
    <div className="qs">
      <RundenKopf r={r} />
      <GlockenRunde key={r.runde} runde={runde} r={r} />
    </div>
  );
}

const prozent = (x: number) => Math.round(x * 100) + " %";

function GlockenRunde({ runde, r }: { runde: GRunde; r: Runden }) {
  const [mu, setMu] = useState(runde.start.mu);
  const [sigma, setSigma] = useState(runde.start.sigma);
  const [wahl, setWahl] = useState<"passt" | "keine" | null>(runde.stufe === 3 ? null : "passt");
  const [letzte, setLetzte] = useState<number | null>(null);
  /** Glocke, die zuletzt gezeigt wurde: Stufe 1 live, sonst erst nach „Glocke prüfen“ */
  const [gezeigt, setGezeigt] = useState<{ mu: number; sigma: number } | null>(null);
  const gruende = useMemo(() => mischen(Math.random, GRUENDE), []);
  const gesperrt = r.wartet || r.vorbei;
  const live = passung(runde, mu, sigma);
  const zeigeGlocke = wahl === "passt" && (runde.live || gezeigt != null);
  const anzeige = runde.live ? { mu, sigma } : gezeigt;
  const mu10 = (d: number) => setMu((m) => Math.max(runde.muBereich[0], Math.min(runde.muBereich[1], Math.round((m + d * runde.muSchritt) * 1000) / 1000)));
  const sg10 = (d: number) => setSigma((s) => Math.max(runde.sigmaBereich[0], Math.min(runde.sigmaBereich[1], Math.round((s + d * runde.sigmaSchritt) * 1000) / 1000)));

  const pruefenGlocke = () => {
    if (gesperrt) return;
    if (runde.art !== "normal") { setGezeigt({ mu, sigma }); r.falsch("Schau dir die Form genau an. Passt hier wirklich eine Glocke?"); return; }
    const p = pruefeGlocke(runde, mu, sigma);
    setLetzte(p.wert);
    setGezeigt({ mu, sigma });
    if (p.art === "ok") r.richtig(`Die Glocke passt. Die Daten sind etwa normalverteilt mit μ = ${zahl(mu)} und σ = ${zahl(sigma)}.`);
    else r.falsch(p.text);
  };
  const gruendeWaehlen = (id: (typeof GRUENDE)[number]["id"]) => {
    if (gesperrt) return;
    if (runde.art === "normal") { r.falsch("Diese Daten sind symmetrisch mit einem Gipfel. Probiere erst, ob eine Glocke passt."); setWahl("passt"); return; }
    if (id === runde.art) r.richtig("Richtig: Hier passt keine Glocke, und du hast den Grund genannt. Eine Normalverteilung ist nicht für alle Daten ein gutes Modell.");
    else r.falsch(grundHinweis(runde.art, id));
  };

  return (
    <>
      <Auftrag
        angaben={`${runde.name}, ${runde.n} Messwerte in Klassen.${runde.live ? "" : " Die Glocke erscheint erst nach dem Prüfen."}`}
        kennzahl={wahl === "passt" ? <span aria-live="polite">Passung: <strong>{runde.live ? prozent(live) : letzte == null ? "offen" : prozent(letzte)}</strong> (nötig {prozent(runde.schranke)})</span> : undefined}
      >
        {wahl === "keine" ? "Warum passt keine Glocke? Wähle den Grund." : runde.stufe < 3 ? "Passe die Glocke an die Säulen an." : "Passt eine Glocke zu diesen Daten?"}
      </Auftrag>
      <Rueckmeldung r={r} />
      <Histogramm runde={runde} mu={zeigeGlocke && anzeige ? anzeige.mu : null} sigma={anzeige ? anzeige.sigma : sigma} />
      {runde.stufe === 3 && (
        <div className="qs-wahl" role="radiogroup" aria-label="Passt eine Glocke?">
          <button type="button" role="radio" aria-checked={wahl === "passt"} className={"button qs-knopf-gross" + (wahl === "passt" ? " primary" : "")} disabled={gesperrt} onClick={() => setWahl("passt")}>Eine Glocke passt</button>
          <button type="button" role="radio" aria-checked={wahl === "keine"} className={"button qs-knopf-gross" + (wahl === "keine" ? " primary" : "")} disabled={gesperrt} onClick={() => setWahl("keine")}>Keine Glocke passt</button>
        </div>
      )}
      {wahl === "keine" && (
        <div className="qs-gruende" role="group" aria-label="Warum passt keine Glocke?">
          {gruende.map((g) => <button key={g.id} type="button" className="button qs-grund" disabled={gesperrt} onClick={() => gruendeWaehlen(g.id)}>{g.text}</button>)}
        </div>
      )}
      {wahl === "passt" && (
        <>
          <div className="qs-regler">
            <Regler name="Mitte μ" anzeige={zahl(mu) + " " + runde.einheit} schritte={[-5, -1, 1, 5]} gesperrt={gesperrt} onAendern={mu10} text={(s) => (s < 0 ? "−" : "+") + zahl(Math.abs(s) * runde.muSchritt)} />
            <Regler name="Breite σ" anzeige={zahl(sigma) + " " + runde.einheit} schritte={[-3, -1, 1, 3]} gesperrt={gesperrt} onAendern={sg10} text={(s) => (s < 0 ? "−" : "+") + zahl(Math.abs(s) * runde.sigmaSchritt)} />
          </div>
          <div className="qs-guete" aria-live="polite">
            <span className="qs-balken" role="img" aria-label="Passungsbalken">
              <span className={"qs-balken-fuell" + (genug(runde, runde.live ? live : letzte ?? 0) ? " ok" : "")} style={{ width: `${Math.round(100 * (runde.live ? live : letzte ?? 0))}%` }} />
              <span className="qs-balken-marke" style={{ left: `${Math.round(100 * runde.schranke)}%` }} />
            </span>
          </div>
          <Knopfleiste>
            <button type="button" className="button primary" disabled={gesperrt} onClick={pruefenGlocke}>Glocke prüfen</button>
          </Knopfleiste>
          <Tipp>μ ist der Mittelwert der Daten. Bei einer Glockenform liegt er bei den höchsten Säulen. Zwischen μ − σ und μ + σ (gestrichelt) liegen etwa 68 % der Daten.</Tipp>
        </>
      )}
    </>
  );
}

/** Histogramm (relative Häufigkeit je Klasse) mit Glocke, die auf Klassenbreite umgerechnet ist */
function Histogramm({ runde, mu, sigma }: { runde: GRunde; mu: number | null; sigma: number }) {
  const B = 640, H = 250, L = 46, R = 14, T = 16, U = 40;
  const g = runde.grenzen, k = runde.haeufig.length;
  const x0 = g[0], x1 = g[k];
  const breite = (x1 - x0) / k;
  const maxH = Math.max(...runde.haeufig, mu != null ? dichte(mu, sigma, mu) * breite : 0) * 1.12;
  const obere = Math.ceil(maxH * 25) / 25;
  const x = (v: number) => L + ((B - L - R) * (v - x0)) / (x1 - x0);
  const y = (h: number) => T + (H - T - U) * (1 - Math.min(1, h / obere));
  const kurve = useMemo(() => {
    if (mu == null) return "";
    const n = 160;
    return Array.from({ length: n + 1 }, (_, i) => { const v = x0 + ((x1 - x0) * i) / n; return `${i === 0 ? "M" : "L"}${x(v).toFixed(1)} ${y(dichte(mu, sigma, v) * breite).toFixed(1)}`; }).join(" ");
  }, [mu, sigma, runde]);
  const teile = Math.max(1, Math.round(k / 6));
  const beschriftet = g.filter((_, i) => i % teile === 0);
  return (
    <div className="qs-karte">
      <svg viewBox={`0 0 ${B} ${H}`} className="qs-svg" role="img" aria-label={`Histogramm ${runde.name}`}>
        {[0, 0.25, 0.5, 0.75, 1].map((a) => <g key={a}><line x1={L} x2={B - R} y1={y(obere * a)} y2={y(obere * a)} className="qs-gitter" /><text x={L - 6} y={y(obere * a) + 5} textAnchor="end" className="qs-tick">{Math.round(obere * a * 100)} %</text></g>)}
        {runde.haeufig.map((h, i) => <rect key={i} x={x(g[i]) + 1} y={y(h)} width={Math.max(1, x(g[i + 1]) - x(g[i]) - 2)} height={Math.max(0, y(0) - y(h))} className="qs-saeule" />)}
        {beschriftet.map((v) => <text key={v} x={x(v)} y={H - 20} textAnchor="middle" className="qs-tick">{zahl(v)}</text>)}
        <text x={(L + B - R) / 2} y={H - 3} textAnchor="middle" className="qs-tick">{runde.einheit}</text>
        {mu != null && <><line x1={x(mu - sigma)} x2={x(mu - sigma)} y1={T} y2={y(0)} className="qs-sigma" /><line x1={x(mu + sigma)} x2={x(mu + sigma)} y1={T} y2={y(0)} className="qs-sigma" /><line x1={x(mu)} x2={x(mu)} y1={y(dichte(mu, sigma, mu) * breite)} y2={y(0)} className="qs-mitte" /><path d={kurve} className="qs-kurve" /></>}
      </svg>
    </div>
  );
}
