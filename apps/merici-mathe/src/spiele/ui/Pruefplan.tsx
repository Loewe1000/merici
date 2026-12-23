// Spiel „Prüfplan-Planer“ (Q Kapitel 9): Stichprobenumfang n und Annahmegrenze c einstellen, Annahmewahrscheinlichkeit
// für gute und schlechte Lieferungen im Blick behalten. Logik und Wertung: ../pruefplan.ts.
import { useMemo, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, type Runden } from "./runden";
import { N_MAX, annahme, bewerte, pruefHinweis, pruefRunde, pz, type PRunde } from "../pruefplan";
import { Regler } from "./q-bausteine";
import "./q-spiele.css";

export function PruefplanPlaner({ stufe, onFertig }: SoloProps) {
  const [vorlage] = useState(() => pruefRunde(stufe, Math.random));
  const r = useRunden({ runden: vorlage.runden, fehler: vorlage.fehler, onFertig, pause: 500 });
  const benutzt = useRef<number[]>([vorlage.vorlageNr]);
  const runde = useMemo(() => {
    if (r.runde === 0) return vorlage;
    const neu = pruefRunde(stufe, Math.random, benutzt.current);
    benutzt.current = [...benutzt.current, neu.vorlageNr];
    return neu;
  }, [stufe, r.runde, vorlage]);
  return (
    <div className="qs">
      <RundenKopf r={r} />
      <PlanRunde key={r.runde} runde={runde} r={r} />
    </div>
  );
}

function PlanRunde({ runde, r }: { runde: PRunde; r: Runden }) {
  const [n, setN] = useState(runde.startN);
  const [c, setC] = useState(runde.startC);
  const [test, setTest] = useState<{ n: number; c: number } | null>(null);
  const [fertigText, setFertigText] = useState<string | null>(null);
  const [rechnung, setRechnung] = useState("");
  const [rechnung2, setRechnung2] = useState("");
  const [testsUebrig, setTestsUebrig] = useState(runde.tests);
  const gesperrt = r.wartet || r.vorbei || fertigText != null;
  const setzeN = (neu: number) => { const m = Math.max(5, Math.min(N_MAX, neu)); setN(m); setC((alt) => Math.min(alt, m)); };
  const setzeC = (neu: number) => setC(Math.max(0, Math.min(n, neu)));
  const zeigen = runde.live ? { n, c } : test;
  const b = zeigen ? bewerte(runde, zeigen.n, zeigen.c) : null;
  const veraltet = !runde.live && test != null && (test.n !== n || test.c !== c);

  const einreichen = () => {
    if (gesperrt) return;
    const bw = bewerte(runde, n, c);
    if (bw.gutOk && bw.schlechtOk && bw.billigGenug) {
      const opt = n === runde.nMin ? " Kleiner geht es nicht: Das ist der günstigste Plan." : "";
      const t = `Plan angenommen! Gute Lieferungen: ${pz(bw.gut)} angenommen. Schlechte: ${pz(bw.schlecht)} angenommen.${opt}`;
      setFertigText(t);
      r.gut(t);
    } else r.falsch(pruefHinweis(runde, bw, n, c, runde.zahlen));
  };

  const testen = () => {
    if (gesperrt) return;
    if (runde.tests > 0 && testsUebrig <= 0) { r.info("Keine Tests mehr in dieser Runde. Reiche deinen besten Plan ein."); return; }
    if (runde.stufe === 3) {
      const g = leseZahl(rechnung), sc = leseZahl(rechnung2);
      if (g == null || sc == null) { r.info("Rechne zuerst beide Annahmewahrscheinlichkeiten aus und trage sie in Prozent ein."); return; }
      if (Math.abs(g - 100 * annahme(n, c, runde.pGut)) > 1.5 || Math.abs(sc - 100 * annahme(n, c, runde.pSchlecht)) > 1.5) { r.info("Eine Rechnung stimmt noch nicht. Prüfe n, p und c."); return; }
    } else if (runde.zahlen) {
      const eigene = leseZahl(rechnung);
      if (eigene == null) { r.info("Rechne zuerst P(X ≤ c) für gute Lieferungen aus und trage es in Prozent ein."); return; }
      if (Math.abs(eigene - 100 * annahme(n, c, runde.pGut)) > 1.5) { r.info("Noch nicht ganz. Prüfe n, p und c. Es zählt auf 1 Prozentpunkt genau."); return; }
    }
    setTest({ n, c });
    if (runde.tests > 0) setTestsUebrig((t) => t - 1);
  };

  return (
    <>
      <Auftrag
        angaben={<><RichText text={runde.szenario} /></>}
        kennzahl={<>Prüfaufwand <strong>{n}</strong> von {runde.budget}{n > runde.budget ? " (zu teuer)" : ""}</>}
      >Stelle n und c so ein, dass der Plan passt.</Auftrag>
      <Rueckmeldung r={r} />
      <div className="qs-regler">
        <Regler name="Stichprobe n" anzeige={String(n)} schritte={[-10, -1, 1, 10]} gesperrt={gesperrt} onAendern={(d) => setzeN(n + d)} />
        <Regler name="Annahme bis c" anzeige={String(c)} schritte={[-5, -1, 1, 5]} gesperrt={gesperrt} onAendern={(d) => setzeC(c + d)} />
      </div>
      {runde.zahlen && (runde.live || test) && b && zeigen && <Kurve runde={runde} n={zeigen.n} c={zeigen.c} veraltet={veraltet} />}
      {!b && (
        <ul className="qs-bedingungen">
          <li className="muted">Gute Lieferungen ({pz(runde.pGut)} defekt): mindestens {pz(1 - runde.alpha)} annehmen. Noch nicht getestet.</li>
          <li className="muted">Schlechte Lieferungen ({pz(runde.pSchlecht)} defekt): höchstens {pz(runde.beta)} annehmen. Noch nicht getestet.</li>
        </ul>
      )}
      {b && (
        <ul className="qs-bedingungen">
          <li className={b.gutOk ? "ok" : "offen"}>{b.gutOk ? <Check size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />} Gute Lieferungen ({pz(runde.pGut)} defekt) angenommen{runde.zahlen ? `: ${pz(b.gut)}` : ""}, nötig mindestens {pz(1 - runde.alpha)}</li>
          <li className={b.schlechtOk ? "ok" : "offen"}>{b.schlechtOk ? <Check size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />} Schlechte Lieferungen ({pz(runde.pSchlecht)} defekt) angenommen{runde.zahlen ? `: ${pz(b.schlecht)}` : ""}, erlaubt höchstens {pz(runde.beta)}</li>
        </ul>
      )}
      {((runde.zahlen && !runde.live) || runde.stufe === 3) && <div className="qs-eingabe">
        {runde.zahlen && !runde.live && (
          <label className="qs-term"><span className="qs-op">P(X ≤ c) bei guten Lieferungen</span><input value={rechnung} autoComplete="off" inputMode="decimal" disabled={gesperrt} placeholder="%" aria-label="Deine Rechnung: Annahmewahrscheinlichkeit guter Lieferungen in Prozent" onChange={(e) => setRechnung(e.target.value)} /></label>
        )}
        {runde.stufe === 3 && (
          <>
            <label className="qs-term"><span className="qs-op">P(X ≤ c) gut</span><input value={rechnung} autoComplete="off" inputMode="decimal" disabled={gesperrt} placeholder="%" aria-label="Deine Rechnung: Annahmewahrscheinlichkeit guter Lieferungen in Prozent" onChange={(e) => setRechnung(e.target.value)} /></label>
            <label className="qs-term"><span className="qs-op">P(X ≤ c) schlecht</span><input value={rechnung2} autoComplete="off" inputMode="decimal" disabled={gesperrt} placeholder="%" aria-label="Deine Rechnung: Annahmewahrscheinlichkeit schlechter Lieferungen in Prozent" onChange={(e) => setRechnung2(e.target.value)} /></label>
          </>
        )}
      </div>}
      <Knopfleiste>
        {!runde.live && <button type="button" className="button" disabled={gesperrt} onClick={testen}>Plan testen{runde.tests > 0 ? ` (noch ${testsUebrig})` : ""}</button>}
        {r.vorbei ? null : fertigText
          ? <button type="button" className="button primary" onClick={() => r.richtig(fertigText)}>Weiter</button>
          : <button type="button" className="button primary" disabled={gesperrt} onClick={einreichen}>Plan einreichen</button>}
      </Knopfleiste>
    </>
  );
}

/** Annahmewahrscheinlichkeit A(p) = P(X ≤ c) über dem Ausschussanteil p, mit Zielzonen bei p gut und p schlecht */
function Kurve({ runde, n, c, veraltet }: { runde: PRunde; n: number; c: number; veraltet: boolean }) {
  const B = 640, H = 264, L = 52, R = 16, T = 14, U = 50;
  const pMax = Math.max(0.25, Math.ceil(runde.pSchlecht * 2 * 20) / 20);
  const x = (p: number) => L + ((B - L - R) * p) / pMax;
  const y = (a: number) => T + (H - T - U) * (1 - a);
  const punkte = useMemo(() => Array.from({ length: 101 }, (_, i) => { const p = (pMax * i) / 100; return `${i === 0 ? "M" : "L"}${x(p).toFixed(1)} ${y(annahme(n, c, p)).toFixed(1)}`; }).join(" "), [n, c, pMax]);
  const g = annahme(n, c, runde.pGut), s = annahme(n, c, runde.pSchlecht);
  const gOk = g >= 1 - runde.alpha - 1e-12, sOk = s <= runde.beta + 1e-12;
  const abstand = pMax > 0.25 + 1e-9 ? 0.1 : 0.05;
  const teiler = Array.from({ length: Math.floor(pMax / abstand + 1e-9) + 1 }, (_, i) => Math.round(i * abstand * 100) / 100);
  return (
    <div className={"qs-karte" + (veraltet ? " veraltet" : "")}>
      <svg viewBox={`0 0 ${B} ${H}`} className="qs-svg" role="img" aria-label={`Annahmewahrscheinlichkeit für n gleich ${n} und c gleich ${c}: gute Lieferungen ${pz(g)}, schlechte ${pz(s)}`}>
        {[0, 0.25, 0.5, 0.75, 1].map((a) => <g key={a}><line x1={L} x2={B - R} y1={y(a)} y2={y(a)} className="qs-gitter" /><text x={L - 6} y={y(a) + 5} textAnchor="end" className="qs-tick">{Math.round(a * 100)} %</text></g>)}
        {teiler.map((p) => <text key={p} x={x(p)} y={H - 28} textAnchor="middle" className="qs-tick">{Math.round(p * 100)} %</text>)}
        <text x={(L + B - R) / 2} y={H - 6} textAnchor="middle" className="qs-tick">Anteil defekter Stücke p in der Lieferung</text>
        <rect x={x(runde.pGut) - 9} y={y(1)} width={18} height={y(1 - runde.alpha) - y(1)} className="qs-zone gut" />
        <rect x={x(runde.pSchlecht) - 9} y={y(runde.beta)} width={18} height={y(0) - y(runde.beta)} className="qs-zone schlecht" />
        <path d={punkte} className="qs-kurve" />
        <circle cx={x(runde.pGut)} cy={y(g)} r={7} className={"qs-punkt" + (gOk ? " ok" : " offen")} />
        <circle cx={x(runde.pSchlecht)} cy={y(s)} r={7} className={"qs-punkt" + (sOk ? " ok" : " offen")} />
        <text x={x(runde.pGut) + 12} y={y(g) + (g > 0.8 ? 18 : -8)} className="qs-tick fett">{pz(g)}</text>
        <text x={x(runde.pSchlecht) + 12} y={y(s) - 8} className="qs-tick fett">{pz(s)}</text>
      </svg>
      {veraltet && <p className="qs-klein">Deine Einstellung hat sich seit dem Test geändert.</p>}
    </div>
  );
}
