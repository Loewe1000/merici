// Spiel „Prüfplan-Planer“ (Q Kapitel 9): Stichprobenumfang n und Annahmegrenze c einstellen, Annahmewahrscheinlichkeit
// für gute und schlechte Lieferungen im Blick behalten. Logik und Wertung: ../pruefplan.ts.
import { useMemo, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, type Runden } from "./runden";
import { LOHN, N_MAX, STRAFE, annahme, bewerte, gewinn, pruefHinweis, pruefRunde, pz, vorhersagePasst, type PRunde } from "../pruefplan";
import { Regler } from "./q-bausteine";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { Sterne, useLauf } from "./q-szene";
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
  /** Werkskonto über alle Lieferungen */
  const [konto, setKonto] = useState(0);
  return (
    <div className="qz qs qs-breit">
      <RundenKopf r={r} extra={<span key={konto} className="pp-konto qz-pop" aria-label={`Auf dem Werkskonto sind ${konto} Münzen`}>Konto: {konto}</span>} />
      <PlanRunde key={r.runde} runde={runde} r={r} buche={(m) => setKonto((k) => k + m)} />
    </div>
  );
}

function PlanRunde({ runde, r, buche }: { runde: PRunde; r: Runden; buche: (muenzen: number) => void }) {
  const [n, setN] = useState(runde.startN);
  const [c, setC] = useState(runde.startC);
  const [test, setTest] = useState<{ n: number; c: number } | null>(null);
  const [fertigText, setFertigText] = useState<string | null>(null);
  const [rechnung, setRechnung] = useState("");
  const [rechnung2, setRechnung2] = useState("");
  const [testsUebrig, setTestsUebrig] = useState(runde.tests);
  /** Lieferung am Band: 6 gute und 6 schlechte Kisten, je n Stück gezogen */
  const [kisten, setKisten] = useState<Kiste[] | null>(null);
  const band = useLauf();
  /** Stufe 1: vor dem Einreichen sagt das Kind voraus, wie viele von 100 Kisten durchgehen (an der Kurve abgelesen) */
  const [vorher, setVorher] = useState(["", ""]);
  /** Abrechnung der letzten Lieferung */
  const [abrechnung, setAbrechnung] = useState<{ n: number; falsch: number; summe: number } | null>(null);
  const stumm = runde.live && fertigText == null;
  const gesperrt = r.wartet || r.vorbei || fertigText != null || band.laeuft;
  const setzeN = (neu: number) => { setKisten(null); const m = Math.max(5, Math.min(N_MAX, neu)); setN(m); setC((alt) => Math.min(alt, m)); };
  const setzeC = (neu: number) => { setKisten(null); setC(Math.max(0, Math.min(n, neu))); };
  const zeigen = runde.live ? { n, c } : test;
  const b = zeigen ? bewerte(runde, zeigen.n, zeigen.c) : null;
  const veraltet = !runde.live && test != null && (test.n !== n || test.c !== c);

  const einreichen = () => {
    if (gesperrt) return;
    const bw = bewerte(runde, n, c);
    if (!bw.billigGenug) { r.falsch(pruefHinweis(runde, bw, n, c, runde.zahlen)); return; }
    if (runde.live) {
      const g = leseZahl(vorher[0]), s = leseZahl(vorher[1]);
      if (g == null || s == null) { r.info("Sage zuerst voraus, wie viele von 100 guten und schlechten Kisten durchgehen. Lies es an der Kurve ab."); return; }
      if (!vorhersagePasst(g, bw.gut) || !vorhersagePasst(s, bw.schlecht)) {
        const wo = !vorhersagePasst(g, bw.gut) ? `gut (p = ${pz(runde.pGut)})` : `schlecht (p = ${pz(runde.pSchlecht)})`;
        r.daneben(`Deine Vorhersage für „${wo}“ passt nicht zur Kurve. Geh bei diesem p senkrecht hoch und lies links den Anteil ab.`);
        return;
      }
    }
    const lieferung = liefere(runde, n, c);
    setKisten(lieferung);
    setAbrechnung(null);
    r.info("Das Band läuft. 12 Kisten werden geprüft.");
    klang("plopp");
    band.start(2600, () => {
      const falsch = lieferung.filter((k) => k.gut !== k.an).length;
      const summe = gewinn(n, falsch);
      setAbrechnung({ n, falsch, summe });
      buche(summe);
      if (bw.gutOk && bw.schlechtOk) {
        const opt = n === runde.nMin ? " Kleiner geht es nicht: Das ist der günstigste Plan." : "";
        const t = `Plan bestanden! Gute Kisten: ${pz(bw.gut)} angenommen. Schlechte: ${pz(bw.schlecht)} angenommen.${opt}`;
        setTest({ n, c });
        setFertigText(t);
        r.gut(t);
      } else r.falsch(pruefHinweis(runde, bw, n, c, runde.zahlen));
    });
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
        kennzahl={fertigText ? <Sterne n={n <= runde.nMin * 1.05 ? 3 : n <= runde.nMin * 1.25 ? 2 : 1} text="Sparsamkeit" /> : <>Prüfaufwand <strong>{n}</strong> von {runde.budget}{n > runde.budget ? " (zu teuer)" : ""}</>}
      >Stelle n und c so ein, dass der Plan passt.</Auftrag>
      <Rueckmeldung r={r} />
      <div className="qz-zwei">
      <div className="pp-links">
        <Werk kisten={kisten} t={band.laeuft ? band.t : kisten ? 1 : 0} n={n} c={c} angenommen={fertigText != null} />
        {runde.zahlen && (runde.live || test) && b && zeigen && <Kurve runde={runde} n={zeigen.n} c={zeigen.c} veraltet={veraltet} stumm={stumm} />}
      </div>
      <div className="qz-seite">
      <div className="qs-regler">
        <Regler name="Stichprobe n" anzeige={String(n)} schritte={[-10, -1, 1, 10]} gesperrt={gesperrt} onAendern={(d) => setzeN(n + d)} />
        <Regler name="Annahme bis c" anzeige={String(c)} schritte={[-5, -1, 1, 5]} gesperrt={gesperrt} onAendern={(d) => setzeC(c + d)} />
      </div>
      {!b && !stumm && (
        <ul className="qs-bedingungen">
          <li className="muted">Gute Lieferungen ({pz(runde.pGut)} defekt): mindestens {pz(1 - runde.alpha)} annehmen. Noch nicht getestet.</li>
          <li className="muted">Schlechte Lieferungen ({pz(runde.pSchlecht)} defekt): höchstens {pz(runde.beta)} annehmen. Noch nicht getestet.</li>
        </ul>
      )}
      {b && !stumm && (
        <ul className="qs-bedingungen">
          <li className={b.gutOk ? "ok" : "offen"}>{b.gutOk ? <Check size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />} Gute Lieferungen ({pz(runde.pGut)} defekt) angenommen{runde.zahlen || fertigText ? `: ${pz(b.gut)}` : ""}, nötig mindestens {pz(1 - runde.alpha)}</li>
          <li className={b.schlechtOk ? "ok" : "offen"}>{b.schlechtOk ? <Check size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />} Schlechte Lieferungen ({pz(runde.pSchlecht)} defekt) angenommen{runde.zahlen || fertigText ? `: ${pz(b.schlecht)}` : ""}, erlaubt höchstens {pz(runde.beta)}</li>
        </ul>
      )}
      {stumm && (
        <div className="pp-vorher">
          {["guten", "schlechten"].map((art, i) => (
            <label key={art}>Von 100 {art} Kisten ({pz(i ? runde.pSchlecht : runde.pGut)} defekt) gehen etwa <input inputMode="numeric" autoComplete="off" value={vorher[i]} disabled={gesperrt} aria-label={`Vorhersage: von 100 ${art} Kisten gehen durch`} onChange={(e) => setVorher((v) => v.map((q, k) => (k === i ? e.target.value : q)))} /> durch. <span className="pp-ziel">Ziel: {i ? `höchstens ${Math.round(100 * runde.beta)}` : `mindestens ${Math.round(100 * (1 - runde.alpha))}`}</span></label>
          ))}
        </div>
      )}
      {abrechnung && <p className="pp-abrechnung qz-pop">Lohn {LOHN}, Prüfen −{abrechnung.n}, {abrechnung.falsch} falsch sortiert −{abrechnung.falsch * STRAFE}. <strong>{abrechnung.summe >= 0 ? "Gewinn " : "Verlust "}{Math.abs(abrechnung.summe)} Münzen</strong></p>}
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
      </div>
      </div>
    </>
  );
}

interface Kiste { gut: boolean; defekt: number; an: boolean }

function liefere(r: PRunde, n: number, c: number): Kiste[] {
  const kisten = Array.from({ length: 12 }, (_, i) => {
    const gut = i % 2 === 0;
    let defekt = 0;
    for (let k = 0; k < n; k++) if (Math.random() < (gut ? r.pGut : r.pSchlecht)) defekt++;
    return { gut, defekt, an: defekt <= c };
  });
  return kisten.sort(() => Math.random() - 0.5);
}

/** Eine Kiste: heil mit Haken, schlecht mit Riss (groß genug für den Beamer) */
function Kasten({ x, y, k, s = 1, falsch = false }: { x: number; y: number; k: Kiste; s?: number; falsch?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-22} y={-20} width={44} height={40} rx={5} fill={k.gut ? "#e0a557" : "#b98448"} stroke={falsch ? "#ffef5c" : "#3a2712"} strokeWidth={falsch ? 5 : 2.5} />
      <path d="M-22 -9H22M-22 9H22" stroke="#8a5a2c" strokeWidth={2} />
      {k.gut
        ? <path d="M-9 0l7 8 13 -16" fill="none" stroke="#0f5c34" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
        : <path d="M2 -20L-7 -7L6 0L-6 9L1 20" fill="none" stroke="#3a0d0d" strokeWidth={5} strokeLinejoin="round" />}
    </g>
  );
}

/** Das Werk: Kisten fahren unter dem Prüfer durch und landen im Lager oder in der Rücksendung */
function Werk({ kisten, t, n, c, angenommen }: { kisten: Kiste[] | null; t: number; n: number; c: number; angenommen: boolean }) {
  const B = 640, H = 300, anzahl = kisten?.length ?? 12;
  const fertig = kisten ? Math.min(anzahl, Math.floor(t * anzahl + 1e-9)) : 0;
  const da = kisten?.slice(0, fertig) ?? [];
  const aktuell = kisten && fertig < anzahl ? kisten[fertig] : null;
  const rest = kisten ? t * anzahl - fertig : 0;
  const zaehl = (gut: boolean, an: boolean) => da.filter((k) => k.gut === gut && k.an === an).length;
  return (
    <svg viewBox={`0 0 ${B} ${H}`} className="qz-buehne pp-werk" role="img" aria-label={kisten ? `${fertig} Kisten geprüft` : "Förderband mit Prüfstation"}>
      <rect width={B} height={H} rx={14} fill="#232c44" />
      <rect x={0} y={96} width={B} height={16} fill="#5a647f" />
      {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={20 + i * 40} cy={104} r={6} fill="#2b3350" />)}
      {aktuell && <Kasten x={60 + rest * 260} y={74} k={aktuell} s={1.15} />}
      {!kisten && <><Kasten x={70} y={74} k={{ gut: true, defekt: 0, an: true }} /><Kasten x={130} y={74} k={{ gut: false, defekt: 9, an: false }} /></>}
      <path d="M282 0h76v30h-24v14h-28V30h-24Z" fill="#8894b8" />
      {/* Ampel: zeigt für die letzte Kiste, ob der Plan sie richtig sortiert hat */}
      <circle cx={320} cy={54} r={10} fill={aktuell && da.length ? (da[da.length - 1].an === da[da.length - 1].gut ? "#3ee08f" : "#ff6b5c") : aktuell ? "#7cf7ff" : "#ffd35c"} />
      <text x={372} y={26} fontSize={20} fontWeight={800} fill="#fff">n = {n}, bis c = {c}</text>
      <rect x={8} y={122} width={306} height={146} rx={10} fill="#12402c" stroke="#3ee08f" strokeWidth={2} />
      <rect x={326} y={122} width={306} height={146} rx={10} fill="#4a1b22" stroke="#ff7b6b" strokeWidth={2} />
      <text x={20} y={146} fontSize={20} fontWeight={800} fill="#bff5d8">Ins Lager: {zaehl(true, true) + zaehl(false, true)}</text>
      <text x={338} y={146} fontSize={20} fontWeight={800} fill="#ffd2cc">Zurück: {zaehl(true, false) + zaehl(false, false)}</text>
      {[true, false].map((an) => da.filter((k) => k.an === an).map((k, i) => <Kasten key={`${an}${i}`} x={(an ? 36 : 354) + (i % 6) * 50} y={180 + Math.floor(i / 6) * 50} k={k} falsch={k.gut !== k.an} />))}
      {kisten && <text x={12} y={292} fontSize={19} fontWeight={800} fill="#fff">Richtig sortiert: {zaehl(true, true) + zaehl(false, false)} von {fertig} (gelb umrandet: falsch)</text>}
      {angenommen && (
        <g className="pp-stempel">
          <g transform="rotate(-9 150 62)">
            <rect x={20} y={38} width={260} height={48} rx={10} fill="#fff" stroke="#177a48" strokeWidth={5} />
            <text x={150} y={71} textAnchor="middle" fontSize={26} fontWeight={900} fill="#177a48">BESTANDEN</text>
          </g>
        </g>
      )}
    </svg>
  );
}

/** Annahmewahrscheinlichkeit A(p) = P(X ≤ c) über dem Ausschussanteil p, mit Zielzonen bei p gut und p schlecht */
function Kurve({ runde, n, c, veraltet, stumm }: { runde: PRunde; n: number; c: number; veraltet: boolean; /** ohne Zahlen und Färbung an den zwei Punkten: erst selbst ablesen */ stumm: boolean }) {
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
      <svg viewBox={`0 0 ${B} ${H}`} className="qs-svg" role="img" aria-label={`Annahmewahrscheinlichkeit für n gleich ${n} und c gleich ${c}${stumm ? "" : `: gute Lieferungen ${pz(g)}, schlechte ${pz(s)}`}`}>
        {[0, 0.25, 0.5, 0.75, 1].map((a) => <g key={a}><line x1={L} x2={B - R} y1={y(a)} y2={y(a)} className="qs-gitter" /><text x={L - 6} y={y(a) + 5} textAnchor="end" className="qs-tick">{Math.round(a * 100)} %</text></g>)}
        {teiler.map((p) => <text key={p} x={x(p)} y={H - 28} textAnchor="middle" className="qs-tick">{Math.round(p * 100)} %</text>)}
        <text x={(L + B - R) / 2} y={H - 6} textAnchor="middle" className="qs-tick">Anteil defekter Stücke p in der Lieferung</text>
        <rect x={x(runde.pGut) - 9} y={y(1)} width={18} height={y(1 - runde.alpha) - y(1)} className="qs-zone gut" />
        <rect x={x(runde.pSchlecht) - 9} y={y(runde.beta)} width={18} height={y(0) - y(runde.beta)} className="qs-zone schlecht" />
        <path d={punkte} className="qs-kurve" />
        <circle cx={x(runde.pGut)} cy={y(g)} r={7} className={"qs-punkt" + (stumm ? "" : gOk ? " ok" : " offen")} />
        <circle cx={x(runde.pSchlecht)} cy={y(s)} r={7} className={"qs-punkt" + (stumm ? "" : sOk ? " ok" : " offen")} />
        {stumm
          ? <><text x={x(runde.pGut) + 12} y={y(g) + (g > 0.8 ? 18 : -8)} className="qs-tick fett">gut</text><text x={x(runde.pSchlecht) + 12} y={y(s) - 8} className="qs-tick fett">schlecht</text></>
          : <><text x={x(runde.pGut) + 12} y={y(g) + (g > 0.8 ? 18 : -8)} className="qs-tick fett">{pz(g)}</text><text x={x(runde.pSchlecht) + 12} y={y(s) - 8} className="qs-tick fett">{pz(s)}</text></>}
      </svg>
      {veraltet && <p className="qs-klein">Deine Einstellung hat sich seit dem Test geändert.</p>}
    </div>
  );
}
