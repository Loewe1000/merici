// Spiel „Glockenkurven-Passer“ (Q Kapitel 10): μ und σ einer Glocke so einstellen, dass sie zum Histogramm passt; in Stufe 3
// gehören manche Daten nicht zu einer Normalverteilung. Logik und Wertung: ../glocke.ts.
import { useMemo, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, Tipp, useRunden, zahl, mischen, type Runden } from "./runden";
import { Regler } from "./q-bausteine";
import { GLOCKE_FEHLER, GLOCKE_RUNDEN, GRUENDE, anteilImBereich, dichte, gDeck, gRunde, genug, grundHinweis, pruefeGlocke, type GRunde } from "../glocke";
import { Sterne, Wolke } from "./q-szene";
import "./q-spiele.css";

export function GlockenPasser({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: GLOCKE_RUNDEN, fehler: GLOCKE_FEHLER, onFertig, pause: 3200 });
  const deck = useMemo(() => gDeck(stufe, Math.random), [stufe]);
  const runde = useMemo(() => gRunde(stufe, Math.random, deck[r.runde % deck.length]), [stufe, r.runde, deck]);
  /** Glockensammlung: je Runde die Sterne, die die Glocke wert war */
  const [glocken, setGlocken] = useState<number[]>([]);
  return (
    <div className="qz qs qs-breit">
      <RundenKopf r={r} extra={glocken.length > 0 ? <span className="gl-sammlung" aria-label={`${glocken.reduce((a, b) => a + b, 0)} Sterne gesammelt`}>{glocken.reduce((a, b) => a + b, 0)} ★</span> : undefined} />
      <GlockenRunde key={r.runde} runde={runde} r={r} sammle={(n) => setGlocken((g) => [...g, n])} />
    </div>
  );
}

const prozent = (x: number) => Math.round(x * 100) + " %";

function GlockenRunde({ runde, r, sammle }: { runde: GRunde; r: Runden; sammle: (sterne: number) => void }) {
  const [mu, setMu] = useState(runde.start.mu);
  const [sigma, setSigma] = useState(runde.start.sigma);
  const [wahl, setWahl] = useState<"passt" | "keine" | null>(runde.stufe === 3 ? null : "passt");
  const [letzte, setLetzte] = useState<number | null>(null);
  /** Glocke, die zuletzt geprüft wurde (Stufe 1 zeigt die Form schon beim Einstellen, die Passung aber nie) */
  const [gezeigt, setGezeigt] = useState<{ mu: number; sigma: number } | null>(null);
  const gruende = useMemo(() => mischen(Math.random, GRUENDE), []);
  const [versuche, setVersuche] = useState(0);
  const [getroffen, setGetroffen] = useState(false);
  const gesperrt = r.wartet || r.vorbei || getroffen;
  const zeigeGlocke = wahl === "passt" && (runde.live || gezeigt != null);
  const anzeige = runde.live ? { mu, sigma } : gezeigt;
  /** Passung gibt es erst nach dem Prüfen und nur für die geprüfte Glocke: sonst ließe sich nach „warm, wärmer“ raten */
  const aktuell = gezeigt != null && gezeigt.mu === mu && gezeigt.sigma === sigma;
  const mu10 = (d: number) => setMu((m) => Math.max(runde.muBereich[0], Math.min(runde.muBereich[1], Math.round((m + d * runde.muSchritt) * 1000) / 1000)));
  const sg10 = (d: number) => setSigma((s) => Math.max(runde.sigmaBereich[0], Math.min(runde.sigmaBereich[1], Math.round((s + d * runde.sigmaSchritt) * 1000) / 1000)));
  /** Ziehen am Gipfel (μ) oder an der Flanke (σ), gerastet auf die Schrittweite */
  const zieheMu = (v: number) => setMu(rastern(v, runde.muSchritt, runde.muBereich));
  const zieheSigma = (v: number) => setSigma(rastern(Math.abs(v - mu), runde.sigmaSchritt, runde.sigmaBereich));

  const pruefenGlocke = () => {
    if (gesperrt) return;
    setVersuche((v) => v + 1);
    if (runde.art !== "normal") { setGezeigt({ mu, sigma }); r.falsch("Schau dir die Form genau an. Passt hier wirklich eine Glocke?"); return; }
    const p = pruefeGlocke(runde, mu, sigma);
    setLetzte(p.wert);
    setGezeigt({ mu, sigma });
    const drin = prozent(anteilImBereich(runde, mu - sigma, mu + sigma));
    if (p.art === "ok") {
      setGetroffen(true);
      sammle(versuche === 0 ? 3 : versuche === 1 ? 2 : 1);
      r.richtig(`Die Glocke passt. Die Daten sind etwa normalverteilt mit μ = ${zahl(mu)} und σ = ${zahl(sigma)}. Zwischen μ − σ und μ + σ liegen ${drin} der Kugeln.`);
    } else r.falsch(`${p.text} In deinem Bereich von μ − σ bis μ + σ liegen ${drin} der Kugeln, bei einer passenden Glocke sind es etwa 68 %.`);
  };
  const gruendeWaehlen = (id: (typeof GRUENDE)[number]["id"]) => {
    if (gesperrt) return;
    if (runde.art === "normal") { r.falsch("Diese Daten sind symmetrisch mit einem Gipfel. Probiere erst, ob eine Glocke passt."); setWahl("passt"); return; }
    if (id === runde.art) setGetroffen(true);
    if (id === runde.art) r.richtig("Richtig: Hier passt keine Glocke, und du hast den Grund genannt. Eine Normalverteilung ist nicht für alle Daten ein gutes Modell.");
    else r.falsch(grundHinweis(runde.art, id));
  };

  return (
    <>
      <Auftrag
        angaben={`${runde.name}, ${runde.n} Messwerte in Klassen.${runde.live ? "" : " Die Glocke erscheint erst nach dem Prüfen."}`}
        kennzahl={getroffen && wahl === "passt" ? <Sterne n={versuche <= 1 ? 3 : versuche === 2 ? 2 : 1} /> : wahl === "passt" ? <span aria-live="polite">Passung: <strong>{letzte == null ? "erst nach dem Prüfen" : prozent(letzte)}</strong> (nötig {prozent(runde.schranke)}){letzte != null && !aktuell && " vorher"}</span> : undefined}
      >
        {wahl === "keine" ? "Warum passt keine Glocke? Wähle den Grund." : runde.stufe < 3 ? "Stülpe die Glocke über die Kugelsäulen." : "Passt eine Glocke zu diesen Daten?"}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="qz-zwei">
        <Histogramm runde={runde} mu={zeigeGlocke && anzeige ? anzeige.mu : null} sigma={anzeige ? anzeige.sigma : sigma} griff={wahl === "passt" && !gesperrt ? { mu, sigma } : null} onMu={zieheMu} onSigma={zieheSigma} treffer={getroffen && wahl === "passt"} heiss={wahl === "passt" && aktuell && (letzte ?? 0) >= runde.schranke - 0.12} stuelpen={versuche} />
        <div className="qz-seite">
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
              <p className="qz-hinweis">Ziehe den gelben Punkt für die Mitte μ und den blauen für die Breite σ. Oder nutze die Knöpfe.</p>
              <div className="qs-regler">
                <Regler name="Mitte μ" anzeige={zahl(mu) + " " + runde.einheit} schritte={[-1, 1]} gesperrt={gesperrt} onAendern={mu10} />
                <Regler name="Breite σ" anzeige={zahl(sigma) + " " + runde.einheit} schritte={[-1, 1]} gesperrt={gesperrt} onAendern={sg10} />
              </div>
              <div className="qs-guete" aria-live="polite">
                <span className="qs-balken" role="img" aria-label="Passungsbalken">
                  <span className={"qs-balken-fuell" + (genug(runde, letzte ?? 0) ? " ok" : "")} style={{ width: `${Math.round(100 * (letzte ?? 0))}%` }} />
                  <span className="qs-balken-marke" style={{ left: `${Math.round(100 * runde.schranke)}%` }} />
                </span>
              </div>
              <Knopfleiste>
                <button type="button" className="button primary" disabled={gesperrt} onClick={pruefenGlocke}>Glocke prüfen</button>
              </Knopfleiste>
              <Tipp>μ ist der Mittelwert der Daten. Bei einer Glockenform liegt er bei den höchsten Säulen. Zwischen μ − σ und μ + σ (gestrichelt) liegen etwa 68 % der Daten.</Tipp>
            </>
          )}
        </div>
      </div>
    </>
  );
}

const rastern = (v: number, schritt: number, [lo, hi]: [number, number]) => Math.max(lo, Math.min(hi, Math.round(Math.round(v / schritt) * schritt * 1000) / 1000));

/** Histogramm (relative Häufigkeit je Klasse) mit Glocke, die auf Klassenbreite umgerechnet ist */
function Histogramm({ runde, mu, sigma, griff, onMu, onSigma, treffer, heiss, stuelpen }: { runde: GRunde; mu: number | null; sigma: number; griff: { mu: number; sigma: number } | null; onMu: (v: number) => void; onSigma: (v: number) => void; treffer: boolean; heiss: boolean; /** zählt die Prüfungen: die Glocke wird jedes Mal neu über die Säulen gestülpt */ stuelpen: number }) {
  const B = 640, H = 440, L = 58, R = 30, T = 40, U = 50;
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
  /** Messwert unter dem Finger */
  const wertBei = (e: ReactPointerEvent<SVGGElement>) => {
    const svg = e.currentTarget.ownerSVGElement;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    return x0 + ((pt.matrixTransform(m.inverse()).x - L) / (B - L - R)) * (x1 - x0);
  };
  const ziehbar = (setze: (v: number) => void) => ({
    onPointerDown: (e: ReactPointerEvent<SVGGElement>) => { e.currentTarget.setPointerCapture(e.pointerId); },
    onPointerMove: (e: ReactPointerEvent<SVGGElement>) => { if (!e.currentTarget.hasPointerCapture(e.pointerId)) return; const v = wertBei(e); if (v != null) setze(v); },
    className: "gl-griff",
  });
  // Stufe 1: Griffe sitzen auf der Glocke (Gipfel und Wendestelle). Sonst bleiben Höhe und Form verdeckt.
  const gy = (v: number) => (griff && runde.live ? Math.max(T, y(dichte(griff.mu, griff.sigma, v) * breite)) : null);
  const yMu = griff ? gy(griff.mu) ?? T + 10 : 0;
  const ySg = griff ? gy(griff.mu + griff.sigma) ?? (T + y(0)) / 2 : 0;
  return (
    <div className="gl-karte">
      <svg viewBox={`0 0 ${B} ${H}`} className="qz-buehne qz-hell gl-svg" role="img" aria-label={`Histogramm ${runde.name}`}>
        {[0, 0.25, 0.5, 0.75, 1].map((a) => <g key={a}><line x1={L} x2={B - R} y1={y(obere * a)} y2={y(obere * a)} className="qs-gitter" /><text x={L - 6} y={y(obere * a) + 5} textAnchor="end" className="qs-tick">{Math.round(obere * a * 100)} %</text></g>)}
        {mu != null && treffer && <path d={`${kurve} L${x(x1)} ${y(0)} L${x(x0)} ${y(0)} Z`} className="gl-flaeche" />}
        {runde.haeufig.map((h, i) => {
          const bx = x(g[i]) + 1, bw = Math.max(1, x(g[i + 1]) - x(g[i]) - 2), hoch = Math.max(0, y(0) - y(h));
          return (
            <g key={i} className="gl-saeule" style={{ animationDelay: `${(i * 47) % 600}ms` }}>
              <rect x={bx} y={y(h)} width={bw} height={hoch} className="qs-saeule" />
              {hoch > 4 && <circle cx={bx + bw / 2} cy={y(h)} r={Math.min(8, bw / 2)} className="gl-kugel" />}
            </g>
          );
        })}
        {mu != null && (() => {
          // Fläche der Glocke zwischen μ − σ und μ + σ: ihr Anteil ist immer etwa 68 %
          const von = Math.max(x0, mu - sigma), bis = Math.min(x1, mu + sigma);
          if (bis <= von) return null;
          const teil = Array.from({ length: 41 }, (_, i) => { const v = von + ((bis - von) * i) / 40; return `${x(v).toFixed(1)} ${y(dichte(mu, sigma, v) * breite).toFixed(1)}`; }).join(" L");
          return (
            <g className="gl-mittelteil" aria-hidden="true">
              <path d={`M${x(von)} ${y(0)} L${teil} L${x(bis)} ${y(0)} Z`} />
              <text x={x(mu)} y={y(0) - 10} textAnchor="middle">68 %</text>
            </g>
          );
        })()}
        {beschriftet.map((v) => <text key={v} x={x(v)} y={H - 20} textAnchor="middle" className="qs-tick">{zahl(v)}</text>)}
        <text x={(L + B - R) / 2} y={H - 3} textAnchor="middle" className="qs-tick">{runde.einheit}</text>
        {mu != null && <><line x1={x(mu - sigma)} x2={x(mu - sigma)} y1={T} y2={y(0)} className="qs-sigma" /><line x1={x(mu + sigma)} x2={x(mu + sigma)} y1={T} y2={y(0)} className="qs-sigma" /><line x1={x(mu)} x2={x(mu)} y1={y(dichte(mu, sigma, mu) * breite)} y2={y(0)} className="qs-mitte" /><g key={stuelpen} className={stuelpen > 0 ? "gl-stuelpen" : ""}><path d={kurve} className={"qs-kurve" + (treffer ? " gl-gruen" : heiss ? " gl-heiss" : "")} /></g></>}
        {treffer && mu != null && [-1, 0, 1].map((k) => <Wolke key={k} x={x(mu + k * sigma)} y={y(dichte(mu, sigma, mu + k * sigma) * breite)} farbe="var(--star)" />)}
        {treffer && (
          <g className="gl-glocke" aria-hidden="true">
            <path d="M320 4v8M298 44c8-4 6-16 8-22c3-12 25-12 28 0c2 6 0 18 8 22z" fill="#ffd35c" stroke="#7a5600" strokeWidth={3} strokeLinejoin="round" />
            <circle cx={320} cy={50} r={6} fill="#7a5600" />
          </g>
        )}
        {griff && (
          <>
            {!runde.live && <><line x1={x(griff.mu)} x2={x(griff.mu)} y1={yMu} y2={y(0)} className="gl-hilfe" /><line x1={x(griff.mu)} x2={x(griff.mu + griff.sigma)} y1={ySg} y2={ySg} className="gl-hilfe blau" /></>}
            <g {...ziehbar(onSigma)}><circle cx={x(griff.mu + griff.sigma)} cy={ySg} r={27} fill="transparent" /><circle cx={x(griff.mu + griff.sigma)} cy={ySg} r={15} className="gl-punkt blau" /><text x={x(griff.mu + griff.sigma)} y={ySg + 6} textAnchor="middle" className="gl-zeichen">σ</text></g>
            <g {...ziehbar(onMu)}><circle cx={x(griff.mu)} cy={yMu} r={27} fill="transparent" /><circle cx={x(griff.mu)} cy={yMu} r={15} className="gl-punkt" /><text x={x(griff.mu)} y={yMu + 6} textAnchor="middle" className="gl-zeichen">μ</text></g>
          </>
        )}
      </svg>
    </div>
  );
}
