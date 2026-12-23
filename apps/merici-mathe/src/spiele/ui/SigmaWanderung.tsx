// Spiel „Sigma-Wanderung“ (Q Kapitel 9): Zone nach den Sigma-Regeln setzen, Stichproben als Test. Logik: ../sigmawanderung.ts.
import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, Tipp, RundenKopf, Rueckmeldung, leseZahl, useRunden, zahl, type Runden } from "./runden";
import { LaborKnoepfe, Zufallslabor, laborKennzahl, useLabor } from "./Zufallslabor";
import {
  SCHMAL_BONUS, SIGMA_FEHLER, SIGMA_MIN_PROBEN, SIGMA_RUNDEN, SIGMA_SIMULATION, schmalerKorb, tippPunkte, sigmaBereich, sigmaFolge, sigmaGeraet, sigmaHinweis, sigmaOk, zoneP,
  type SigmaRunde,
} from "../sigmawanderung";
import { Sterne, Steller, useLauf } from "./q-szene";

export function SigmaWanderung({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: SIGMA_RUNDEN, fehler: SIGMA_FEHLER, onFertig, pause: 3600 });
  const runden = useMemo(() => sigmaFolge(stufe, Math.random), [stufe]);
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  const [punkte, setPunkte] = useState(0);
  return (
    <div className="qz sw">
      <RundenKopf r={r} extra={<span key={punkte} className="sw-punkte qz-pop">{punkte} Punkte</span>} />
      <SigmaRundeAnsicht key={r.runde} runde={runde} r={r} punktePlus={(n) => setPunkte((p) => p + n)} />
    </div>
  );
}

function SigmaRundeAnsicht({ runde, r, punktePlus }: { runde: SigmaRunde; r: Runden; punktePlus: (n: number) => void }) {
  const geraet = useMemo(() => sigmaGeraet(runde), [runde]);
  const probe = useLabor(geraet, runde.budget);
  const lauf = useLabor(geraet, SIGMA_SIMULATION);
  const [phase, setPhase] = useState<"probe" | "tipp" | "lauf">("probe");
  /** vor dem Regen: Wie viele Bälle landen im Korb? */
  const [tipp, setTipp] = useState("");
  const [vonText, setVonText] = useState("");
  const [bisText, setBisText] = useState("");
  const gesperrt = r.wartet || r.vorbei || phase !== "probe";
  const prozent = Math.round(runde.ziel * 100);
  const von = leseZahl(vonText), bis = leseZahl(bisText);
  const gueltig = von != null && bis != null && Number.isInteger(von) && Number.isInteger(bis) && von >= 0 && bis <= runde.n && von <= bis;
  const bereich = useMemo(() => sigmaBereich(runde), [runde]);
  const regen = useLauf();
  const [zahlen, setZahlen] = useState<readonly number[] | null>(null);
  const [fehler, setFehler] = useState(0);
  /** nach einem falschen Korb: Probewurf, der zeigt, wie viel er wirklich fängt (nur bei bekanntem p) */
  const [wurf, setWurf] = useState<{ zahlen: number[]; von: number; bis: number; nr: number } | null>(null);

  const pruefen = () => {
    if (gesperrt) return;
    if (!gueltig || von == null || bis == null) { r.info(`Gib zwei ganze Zahlen von 0 bis ${runde.n} ein, die untere zuerst.`); return; }
    if (runde.verdeckt && probe.verbraucht < SIGMA_MIN_PROBEN) { r.info(`Ziehe erst mindestens ${SIGMA_MIN_PROBEN} Stichproben. Du kennst p noch nicht.`); return; }
    if (sigmaOk(runde, von, bis)) {
      setPhase("tipp");
      r.gut(`Der Korb steht richtig. Tippe jetzt, wie viele der ${SIGMA_SIMULATION} Bälle darin landen.`);
      return;
    }
    setFehler((f) => f + 1);
    if (!runde.verdeckt) {
      const z = new Array<number>(runde.n + 1).fill(0);
      for (let i = 0; i < SIGMA_SIMULATION; i++) {
        let k = 0;
        for (let v = 0; v < runde.n; v++) if (Math.random() < runde.p) k++;
        z[k]++;
      }
      setWurf({ zahlen: z, von, bis, nr: fehler });
      regen.start(1800);
    }
    r.falsch(sigmaHinweis(runde, von, bis));
  };

  const regnen = () => {
    if (r.wartet || r.vorbei || phase !== "tipp" || von == null || bis == null) return;
    const schaetzung = leseZahl(tipp);
    if (schaetzung == null || !Number.isInteger(schaetzung) || schaetzung < 0 || schaetzung > SIGMA_SIMULATION) { r.info(`Tippe eine ganze Zahl von 0 bis ${SIGMA_SIMULATION}.`); return; }
    setPhase("lauf");
    const z = lauf.ziehen(SIGMA_SIMULATION) ?? [];
    setZahlen(z);
    let drin = 0;
    for (let k = von; k <= bis; k++) drin += z[k] ?? 0;
    const echt = Math.round(zoneP(runde, von, bis) * 100);
    r.info(`${SIGMA_SIMULATION} Bälle regnen herunter.`);
    regen.start(3600, () => {
      const nah = tippPunkte(schaetzung, drin);
      const bonus = schmalerKorb(runde, von, bis) ? SCHMAL_BONUS : 0;
      punktePlus(nah + bonus);
      r.richtig(`Dein Korb fängt ${drin} Bälle, getippt hast du ${schaetzung}: +${nah} Punkte.${bonus ? ` Schmaler Korb: +${bonus}.` : ""} Rechnerisch liegen etwa ${echt} % darin.${runde.verdeckt ? ` Die Maschine hatte p = ${zahl(runde.p)}.` : ""}`);
    });
  };

  return (
    <>
      <Auftrag
        kennzahl={phase === "lauf" && !regen.laeuft ? <Sterne n={fehler === 0 ? 3 : fehler === 1 ? 2 : 1} /> : runde.verdeckt && phase === "probe" ? laborKennzahl(probe, ["Stichprobe", "Stichproben"]) : undefined}
        angaben={runde.verdeckt
          ? `n = ${runde.n} Versuche, p unbekannt.`
          : `n = ${runde.n} Versuche, p = ${zahl(runde.p)}.`}
      >
        {phase === "tipp"
          ? `Korb von ${vonText} bis ${bisText}. Wie viele der ${SIGMA_SIMULATION} Bälle fängt er?`
          : runde.verdeckt
          ? `Finde p mit Stichproben. Stelle dann einen Korb auf, der etwa ${prozent} % der Ergebnisse fängt.`
          : `Stelle den Korb so auf, dass er etwa ${prozent} % der Ergebnisse fängt.`}
      </Auftrag>
      <Rueckmeldung r={r} />
      {phase === "lauf" && zahlen && von != null && bis != null
        ? <Regen zahlen={zahlen} n={runde.n} von={von} bis={bis} ziel={prozent} t={regen.laeuft ? regen.t : 1} />
        : phase === "tipp" ? null
        : !runde.verdeckt ? wurf && <Regen key={wurf.nr} zahlen={wurf.zahlen} n={runde.n} von={wurf.von} bis={wurf.bis} ziel={prozent} probe t={regen.laeuft ? regen.t : 1} />
        : <Zufallslabor
          labor={probe}
          einheit={["Stichprobe", "Stichproben"]}
          schritte={[1, 10]}
          bereich={bereich}
          zone={gueltig && von != null && bis != null ? [von, bis] : null}
          gesperrt={gesperrt}
          steuerung={false}
        />}
      {phase === "tipp" && (
        <div className="sw-tipp">
          <label>Ich tippe: <input inputMode="numeric" autoComplete="off" autoFocus value={tipp} aria-label="Wie viele Bälle landen im Korb" onChange={(e) => setTipp(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") regnen(); }} /> von {SIGMA_SIMULATION}</label>
          <button type="button" className="button primary" disabled={r.wartet || r.vorbei} onClick={regnen}>Bälle fallen lassen</button>
        </div>
      )}
      {phase === "probe" && <>
      <Strahl n={runde.n} von={von} bis={bis} aus={gesperrt} onVon={setVonText} onBis={setBisText} />
      <div className="qz-gleichung sw-grenzen">
        <span className="sw-grenze">Korb von <Steller wert={vonText} onWert={setVonText} name="untere Grenze der Zone" min={0} max={runde.n} aus={gesperrt} onEnter={pruefen} /></span>
        <span className="sw-grenze">bis <Steller wert={bisText} onWert={setBisText} name="obere Grenze der Zone" min={0} max={runde.n} aus={gesperrt} onEnter={pruefen} /></span>
      </div>
      <Knopfleiste>
        {runde.verdeckt && <LaborKnoepfe labor={probe} einheit={["Stichprobe", "Stichproben"]} schritte={[1, 10]} gesperrt={gesperrt} />}
        <button type="button" className="button primary" disabled={gesperrt} onClick={pruefen}>Korb aufstellen</button>
      </Knopfleiste>
      <Tipp titel="Sigma-Regeln">
        μ ± 1σ ≈ 68 %, μ ± 2σ ≈ 95 %, μ ± 3σ ≈ 99,7 %<br />
        μ = n · p<br />
        σ = √(n · p · (1 − p))<br />
        Taschenrechner erlaubt.
      </Tipp>
      </>}
    </>
  );
}

const B = 640, L = 24;
const xAuf = (k: number, n: number) => L + ((B - 2 * L) * k) / n;

/** Zahlenstrahl von 0 bis n mit dem Korb: beide Ränder lassen sich ziehen */
function Strahl({ n, von, bis, aus, onVon, onBis }: { n: number; von: number | null; bis: number | null; aus: boolean; onVon: (t: string) => void; onBis: (t: string) => void }) {
  const svg = useRef<SVGSVGElement>(null);
  const zahlBei = (e: ReactPointerEvent) => {
    const m = svg.current?.getScreenCTM();
    if (!svg.current || !m) return 0;
    const pt = svg.current.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    return Math.max(0, Math.min(n, Math.round(((pt.matrixTransform(m.inverse()).x - L) / (B - 2 * L)) * n)));
  };
  const a = von != null && von >= 0 && von <= n ? von : 0;
  const b = bis != null && bis >= 0 && bis <= n ? bis : n;
  const griff = (wert: number, setze: (t: string) => void, name: string, zeichen: string, grenze: (k: number) => number) => (
    <g className="sw-griff"
      onPointerDown={(e) => { if (!aus) e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { if (!aus && e.currentTarget.hasPointerCapture(e.pointerId)) setze(String(grenze(zahlBei(e)))); }}>
      <circle cx={xAuf(wert, n)} cy={30} r={28} fill="transparent" />
      <path d={zeichen === "[" ? `M${xAuf(wert, n) + 6},6h-14v48h14` : `M${xAuf(wert, n) - 6},6h14v48h-14`} fill="none" stroke="var(--accent)" strokeWidth={7} strokeLinejoin="round" />
      <title>{name}</title>
    </g>
  );
  const schritt = n <= 50 ? 5 : n <= 100 ? 10 : n <= 200 ? 25 : n <= 500 ? 50 : 100;
  return (
    <svg ref={svg} viewBox={`0 0 ${B} 82`} className="sw-strahl" role="img" aria-label={`Zahlenstrahl von 0 bis ${n}${von != null && bis != null ? `, Korb von ${von} bis ${bis}` : ""}`}>
      {von != null && bis != null && a <= b && <rect x={xAuf(a, n)} y={12} width={Math.max(2, xAuf(b, n) - xAuf(a, n))} height={36} className="sw-korb" />}
      <line x1={L} x2={B - L} y1={48} y2={48} stroke="var(--ink)" strokeWidth={2.5} />
      {Array.from({ length: Math.floor(n / schritt) + 1 }, (_, i) => i * schritt).map((k) => <g key={k}><line x1={xAuf(k, n)} x2={xAuf(k, n)} y1={44} y2={56} stroke="var(--ink)" /><text x={xAuf(k, n)} y={75} textAnchor="middle" className="sw-tick">{k}</text></g>)}
      {griff(a, onVon, "linker Korbrand", "[", (k) => Math.min(k, b))}
      {griff(b, onBis, "rechter Korbrand", "]", (k) => Math.max(k, a))}
    </svg>
  );
}

/** Die Simulation: Bälle fallen in Säulen, je Ergebnis eine; grün im Korb, rot daneben */
function Regen({ zahlen, n, von, bis, t, ziel, probe }: { zahlen: readonly number[]; n: number; von: number; bis: number; t: number; /** verlangter Anteil in Prozent */ ziel: number; probe?: boolean }) {
  const da = zahlen.map((z, k) => ({ k, z: z ?? 0 })).filter((e) => e.z > 0);
  const lo = Math.max(0, Math.min(von, ...da.map((e) => e.k)) - 1), hi = Math.min(n, Math.max(bis, ...da.map((e) => e.k)) + 1);
  const H = 270, U = 30, bw = (B - 2 * L) / (hi - lo + 1), max = Math.max(1, ...da.map((e) => e.z));
  const x = (k: number) => L + (k - lo) * bw;
  const hoehe = Math.min(12, (H - U - 40) / max);
  // Jeder Ball hat seinen eigenen Startzeitpunkt (bunt durchmischt), fällt beschleunigt und bleibt auf seiner Säule liegen
  const alleBaelle = da.flatMap((e) => Array.from({ length: e.z }, (_, j) => ({ k: e.k, j })));
  let drin = 0, alle = 0;
  const baelle = alleBaelle.map((ball, i) => {
    const start = (((i * 73) % alleBaelle.length) / alleBaelle.length) * 0.72 + ball.j * 0.003;
    const f = Math.max(0, Math.min(1, (t - start) / 0.22));
    const im = ball.k >= von && ball.k <= bis;
    if (f >= 1) { alle++; if (im) drin++; }
    if (f <= 0) return null;
    const ziel = H - U - (ball.j + 0.5) * hoehe;
    return <ellipse key={i} cx={x(ball.k) + bw / 2} cy={32 + (ziel - 32) * f * f} rx={Math.max(2, Math.min(8, bw / 2 - 0.4))} ry={Math.max(1.6, hoehe / 2 - 0.2)} fill={im ? "#3ee08f" : "#ff7b6b"} />;
  });
  const quote = alle ? Math.round((100 * drin) / alle) : 0;
  return (
    <div className="sw-wurf">
    <svg viewBox={`0 0 ${B} ${H}`} className="qz-buehne qz-nacht sw-regen" role="img" aria-label={`${alle} Bälle gefallen, ${drin} im Korb`}>
      <rect width={B} height={H} fill="#101a33" />
      <rect x={x(von)} y={30} width={x(bis + 1) - x(von)} height={H - U - 30} fill="#3ee08f" opacity={0.16} />
      <path d={`M${x(von)},30V${H - U}H${x(bis + 1)}V30`} fill="none" stroke="#3ee08f" strokeWidth={3} />
      {baelle}
      <text x={12} y={21} fontSize={17} fontWeight={800} fill="#8ef0b4">im Korb: {drin}</text>
      <text x={B - 12} y={21} textAnchor="end" fontSize={17} fontWeight={800} fill="#ffb3a8">daneben: {alle - drin}</text>
      {[von, bis, lo, hi].filter((k, i, a) => a.slice(0, i).every((j) => Math.abs(x(j) - x(k)) > 36)).map((k) => <text key={k} x={x(k) + bw / 2} y={H - 9} textAnchor="middle" fontSize={15} fill="#d6e2ff">{k}</text>)}
    </svg>
    <div className="sw-tacho" aria-live="polite">
      <span className="sw-tacho-balken"><span className={probe ? "daneben" : ""} style={{ width: `${quote}%` }} /><i style={{ left: `${ziel}%` }} /></span>
      <span><strong>{quote} %</strong> gefangen, Ziel etwa {ziel} %{probe ? " (Probewurf)" : ""}</span>
    </div>
    </div>
  );
}
