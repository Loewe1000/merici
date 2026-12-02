// Spiel „Funkpeilung“ (Klasse 9, Kapitel 5): Entfernung zum Schiff in Seenot mit dem Sinussatz berechnen. Logik: ../funkpeilung.ts.
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zahl, type Runden } from "./runden";
import { FEHLER_PEILUNG, RUNDEN_PEILUNG, dreieck, peilRunde, pruefeAntwort, type FRunde } from "../funkpeilung";
import "./spiele-mathe.css";
import "./funkpeilung.css";

const W = 640;
const H = 380;
const RAND = 44;

export function Funkpeilung({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: RUNDEN_PEILUNG, fehler: FEHLER_PEILUNG, onFertig, pause: 3400 });
  const runde = useMemo(() => peilRunde(stufe, Math.random), [stufe, r.runde]);
  return (
    <div className="fp">
      <RundenKopf r={r} />
      <Einsatz key={r.runde} runde={runde} r={r} />
    </div>
  );
}

function Einsatz({ runde, r }: { runde: FRunde; r: Runden }) {
  const [text, setText] = useState("");
  const [fahrt, setFahrt] = useState<{ anteil: number; ok: boolean } | null>(null);
  const [fortschritt, setFortschritt] = useState(1);
  const [laeuft, setLaeuft] = useState(false);
  const fehler = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const frame = useRef<number | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    if (frame.current != null) cancelAnimationFrame(frame.current);
  }, []);

  const gesperrt = r.wartet || r.vorbei || laeuft;

  const senden = (e: FormEvent) => {
    e.preventDefault();
    if (gesperrt) return;
    const n = leseZahl(text);
    if (n == null || n <= 0) { r.info("Gib die Entfernung als Zahl in km ein, zum Beispiel 7,5."); return; }
    const urteil = pruefeAntwort(runde, n, fehler.current);
    setFahrt({ anteil: urteil.ok ? 1 : n < runde.loesung ? 0.55 : 1.15, ok: urteil.ok });
    setLaeuft(true);
    const start = performance.now();
    const dauer = 1000;
    const schritt = (jetzt: number) => {
      const t = Math.min(1, (jetzt - start) / dauer);
      setFortschritt(t);
      if (t < 1) frame.current = requestAnimationFrame(schritt);
    };
    setFortschritt(0);
    frame.current = requestAnimationFrame(schritt);
    timer.current = setTimeout(() => {
      setLaeuft(false);
      if (urteil.ok) r.richtig(`Geborgen! Das Schiff war ${zahl(runde.loesung, 1)} km von Turm ${runde.von} entfernt. Du hast es auf ${zahl(Math.abs(n - runde.loesung), 1)} km genau getroffen.`);
      else { fehler.current += 1; r.falsch(urteil.hinweis); }
    }, dauer + 150);
  };

  return (
    <>
      <Auftrag>Wie weit ist das Schiff von Turm {runde.von} entfernt? (km, eine Stelle nach dem Komma)</Auftrag>
      <Rueckmeldung r={r} />
      <Karte runde={runde} fahrt={fahrt} fortschritt={fortschritt} />
      <form className="fp-form" onSubmit={senden}>
       <Knopfleiste>
        <input
          id="fp-weg" inputMode="decimal" autoComplete="off" placeholder="Entfernung" value={text} readOnly={gesperrt}
          onChange={(e) => setText(e.target.value)} aria-label={`Entfernung von Turm ${runde.von} in Kilometern`}
        />
        <span>km</span>
        <button type="submit" className="button primary" disabled={gesperrt || text.trim() === ""}>Boot losschicken</button>
       </Knopfleiste>
      </form>
    </>
  );
}

function Karte({ runde, fahrt, fortschritt }: { runde: FRunde; fahrt: { anteil: number; ok: boolean } | null; fortschritt: number }) {
  // Skizze, nicht maßstabsgetreu: feste, unechte Winkel (spitz oder stumpf wie in der Aufgabe), damit man nicht messen kann
  const [aS, bS] = runde.alpha > 90 ? [105, 32] : runde.beta > 90 ? [32, 105] : [56, 62];
  const sk = dreieck(10, aS, bS);
  const rd = { ...runde, d: 10, rA: sk.rA, rB: sk.rB, ort: sk.ort, alpha: aS, beta: bS };
  const pts = [{ x: 0, y: 0 }, { x: rd.d, y: 0 }, rd.ort];
  const x0 = Math.min(...pts.map((p) => p.x));
  const x1 = Math.max(...pts.map((p) => p.x));
  const y1 = Math.max(...pts.map((p) => p.y));
  const s = Math.min((W - 2 * RAND) / (x1 - x0 || 1), (H - 2 * RAND) / (y1 || 1));
  const ox = (W - s * (x1 - x0)) / 2 - s * x0;
  const oy = H - RAND - (H - 2 * RAND - s * y1) / 2;
  const px = (x: number) => ox + s * x;
  const py = (y: number) => oy - s * y;
  const turm = { A: { x: 0, y: 0 }, B: { x: rd.d, y: 0 } };
  const richtungsWinkel = { A: rd.alpha, B: 180 - rd.beta };
  const einheit = (g: number) => ({ x: Math.cos((g * Math.PI) / 180), y: Math.sin((g * Math.PI) / 180) });
  const stumpf = 0.3 * Math.min(rd.rA, rd.rB);
  const nebelR = Math.max(0.1 * Math.min(rd.rA, rd.rB), 0.9);
  const von = runde.von;
  const start = turm[von];
  const u = einheit(richtungsWinkel[von]);
  const boot = fahrt ? { x: start.x + u.x * fahrt.anteil * (von === "A" ? rd.rA : rd.rB) * fortschritt, y: start.y + u.y * fahrt.anteil * (von === "A" ? rd.rA : rd.rB) * fortschritt } : null;
  const fertig = fahrt != null && fortschritt >= 1;
  const gefunden = fahrt?.ok && fertig;

  const stub = (name: "A" | "B") => {
    const t = turm[name];
    const e = einheit(richtungsWinkel[name]);
    return <line key={name} className="fp-strahl" x1={px(t.x)} y1={py(t.y)} x2={px(t.x + e.x * stumpf)} y2={py(t.y + e.y * stumpf)} />;
  };
  const beschriftung = (name: "A" | "B") => {
    const t = turm[name];
    const e = einheit(richtungsWinkel[name]);
    const l = Math.min(stumpf * 0.55, 4);
    const text = runde.stufe === 3
      ? `${name === "A" ? runde.peilA : runde.peilB}°`
      : `${name === "A" ? runde.alpha : runde.beta}°`;
    const links = name === "B" ? 1 : 0;
    return <text key={"b" + name} className="fp-winkel" x={px(t.x + e.x * l) + (links ? -8 : 8)} y={py(t.y + e.y * l)} textAnchor={links ? "end" : "start"}>{text}</text>;
  };

  return (
    <svg className="fp-karte" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Skizze mit zwei Leuchttürmen, Peilstrahlen und einer Nebelbank, in der das Schiff liegt">
      <rect className="fp-meer" x={0} y={0} width={W} height={H} rx={14} />
      <line className="fp-grundlinie" x1={px(0)} y1={py(0)} x2={px(rd.d)} y2={py(0)} />
      <text className="fp-masz" x={px(rd.d / 2)} y={py(0) + 22} textAnchor="middle">{zahl(runde.d)} km (Skizze, nicht maßstabsgetreu)</text>
      {runde.stufe === 3 && (
        <g className="fp-nord" transform={`translate(${W - 34} 44)`}>
          <line x1={0} y1={22} x2={0} y2={-18} /><polygon points="0,-26 -7,-12 7,-12" /><text x={0} y={42} textAnchor="middle">N</text>
        </g>
      )}
      {stub("A")}{stub("B")}
      {beschriftung("A")}{beschriftung("B")}
      {fahrt && (
        <line className="fp-weg" x1={px(start.x)} y1={py(start.y)} x2={px(boot!.x)} y2={py(boot!.y)} />
      )}
      {gefunden && <line className="fp-strahl ganz" x1={px(turm[von === "A" ? "B" : "A"].x)} y1={py(0)} x2={px(rd.ort.x)} y2={py(rd.ort.y)} />}
      {!gefunden && (
        <g className="fp-nebel" aria-hidden="true">
          <circle cx={px(rd.ort.x) - 12} cy={py(rd.ort.y) + 4} r={s * nebelR * 0.8} />
          <circle cx={px(rd.ort.x) + 12} cy={py(rd.ort.y) + 2} r={s * nebelR * 0.85} />
          <circle cx={px(rd.ort.x)} cy={py(rd.ort.y) - 8} r={s * nebelR} />
          <text x={px(rd.ort.x)} y={py(rd.ort.y) + 8} textAnchor="middle">?</text>
        </g>
      )}
      {gefunden && (
        <g className="fp-schiff">
          <circle cx={px(rd.ort.x)} cy={py(rd.ort.y)} r={18} />
          <polygon points={`${px(rd.ort.x) - 11},${py(rd.ort.y) + 3} ${px(rd.ort.x) + 11},${py(rd.ort.y) + 3} ${px(rd.ort.x) + 6},${py(rd.ort.y) + 11} ${px(rd.ort.x) - 6},${py(rd.ort.y) + 11}`} />
          <line x1={px(rd.ort.x)} y1={py(rd.ort.y) + 3} x2={px(rd.ort.x)} y2={py(rd.ort.y) - 10} />
        </g>
      )}
      {(["A", "B"] as const).map((n) => (
        <g key={n} className="fp-turm">
          <polygon points={`${px(turm[n].x) - 11},${py(0) + 2} ${px(turm[n].x) + 11},${py(0) + 2} ${px(turm[n].x) + 6},${py(0) - 24} ${px(turm[n].x) - 6},${py(0) - 24}`} />
          <text x={px(turm[n].x)} y={py(0) + 20} textAnchor="middle">{n}</text>
        </g>
      ))}
      {boot && (
        <g className={"fp-boot" + (gefunden ? " ok" : "")} transform={`translate(${px(boot.x)} ${py(boot.y)})`}>
          <path d="M-14 -3 L14 -3 L8 7 L-8 7 Z" /><line x1={0} y1={-3} x2={0} y2={-17} /><polygon points="0,-17 10,-8 0,-8" />
        </g>
      )}
    </svg>
  );
}
