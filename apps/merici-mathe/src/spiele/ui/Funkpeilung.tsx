// Spiel „Funkpeilung“ (Klasse 9, Kapitel 5): Entfernung zum Schiff in Seenot mit dem Sinussatz berechnen. Logik: ../funkpeilung.ts.
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zahl, type Runden } from "./runden";
import { FEHLER_PEILUNG, RUNDEN_PEILUNG, peilRunde, pruefeAntwort, type FRunde } from "../funkpeilung";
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
  const [fahrt, setFahrt] = useState<{ km: number; ok: boolean } | null>(null);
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
    setFahrt({ km: n, ok: urteil.ok });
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

function Karte({ runde, fahrt, fortschritt }: { runde: FRunde; fahrt: { km: number; ok: boolean } | null; fortschritt: number }) {
  // Winkel und Entfernungen sind echt, sonst würde die Skizze lügen. Gegen das Abmessen: nur kurze Strahlstummel, die Nebelbank
  // ist immer gleich groß und liegt nicht mittig über dem Schiff, der Maßstab wechselt von Runde zu Runde.
  const [streu] = useState(() => ({ s: 0.82 + Math.random() * 0.18, nx: (Math.random() - 0.5) * 36, ny: (Math.random() - 0.5) * 24 }));
  const rad = (g: number) => (g * Math.PI) / 180;
  const einheit = (g: number) => ({ x: Math.cos(rad(g)), y: Math.sin(rad(g)) });
  const turm = { A: { x: 0, y: 0 }, B: { x: runde.d, y: 0 } };
  const richtung = { A: runde.alpha, B: 180 - runde.beta };
  const weite = { A: runde.rA, B: runde.rB };
  // Platz für eine zu weite Fahrt: auch die 1,2-fachen Peilstrahlen gehören ins Bild
  const pts = [turm.A, turm.B, runde.ort, ...(["A", "B"] as const).map((n) => {
    const e = einheit(richtung[n]);
    return { x: turm[n].x + e.x * weite[n] * 1.2, y: e.y * weite[n] * 1.2 };
  })];
  const x0 = Math.min(...pts.map((p) => p.x));
  const x1 = Math.max(...pts.map((p) => p.x));
  const y1 = Math.max(...pts.map((p) => p.y));
  const s = Math.min((W - 2 * RAND) / (x1 - x0 || 1), (H - 2 * RAND) / (y1 || 1)) * streu.s;
  const ox = (W - s * (x1 - x0)) / 2 - s * x0;
  const oy = H - RAND - (H - 2 * RAND - s * y1) / 2;
  const px = (x: number) => ox + s * x;
  const py = (y: number) => oy - s * y;
  const stummel = 68 / s;
  const von = runde.von;
  const start = turm[von];
  const u = einheit(richtung[von]);
  const ziel = { x: px(runde.ort.x), y: py(runde.ort.y) };

  // Das Boot fährt die eingegebene Strecke, höchstens bis zum Kartenrand
  let km = fahrt ? fahrt.km : 0;
  if (fahrt) {
    const sx = px(start.x), sy = py(start.y);
    km = Math.min(
      km,
      u.x > 1e-9 ? (W - 20 - sx) / (u.x * s) : u.x < -1e-9 ? (20 - sx) / (u.x * s) : Infinity,
      u.y > 1e-9 ? (sy - 24) / (u.y * s) : Infinity,
    );
  }
  const boot = fahrt ? { x: start.x + u.x * km * fortschritt, y: start.y + u.y * km * fortschritt } : null;
  const fertig = fahrt != null && fortschritt >= 1;
  const gefunden = fahrt?.ok && fertig;
  const rechtsAmRand = boot != null && px(boot.x) > W - 110;

  const stub = (name: "A" | "B") => {
    const t = turm[name];
    const e = einheit(richtung[name]);
    return <line key={name} className="fp-strahl" x1={px(t.x)} y1={py(t.y)} x2={px(t.x + e.x * stummel)} y2={py(t.y + e.y * stummel)} />;
  };
  /** Winkelbogen mit Beschriftung: Stufe 1 und 2 zur Grundlinie, Stufe 3 von Norden im Uhrzeigersinn */
  const bogen = (name: "A" | "B") => {
    const cx = px(turm[name].x), cy = py(0);
    const peil = (name === "A" ? runde.peilA : runde.peilB) ?? 0;
    const winkel = name === "A" ? runde.alpha : runde.beta;
    const von0 = runde.stufe === 3 ? 90 : name === "A" ? 0 : 180;
    const bis = runde.stufe === 3 ? 90 - peil : name === "A" ? winkel : 180 - winkel;
    const r = runde.stufe === 3 && name === "B" ? 36 : 30;
    const punkt = (g: number, l: number) => ({ x: cx + Math.cos(rad(g)) * l, y: cy - Math.sin(rad(g)) * l });
    const d = Array.from({ length: 41 }, (_, i) => punkt(von0 + ((bis - von0) * i) / 40, r)).map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    const mitte = punkt((von0 + bis) / 2, r + 22);
    return (
      <g key={"w" + name}>
        {runde.stufe === 3 && (
          <>
            <line className="fp-nordlinie" x1={cx} y1={cy} x2={cx} y2={cy - 62} />
            <text className="fp-nordzeichen" x={cx} y={cy - 67} textAnchor="middle">N</text>
          </>
        )}
        <path className="fp-bogen" d={d} />
        <text className="fp-winkel" x={mitte.x} y={Math.min(mitte.y + 6, H - 6)} textAnchor="middle">{runde.stufe === 3 ? peil : winkel}°</text>
      </g>
    );
  };

  return (
    <svg className="fp-karte" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Skizze mit zwei Leuchttürmen, Peilstrahlen und einer Nebelbank, in der das Schiff liegt">
      <rect className="fp-meer" x={0} y={0} width={W} height={H} rx={14} />
      <line className="fp-grundlinie" x1={px(0)} y1={py(0)} x2={px(runde.d)} y2={py(0)} />
      <text className="fp-masz" x={px(runde.d / 2)} y={py(0) + 22} textAnchor="middle">{zahl(runde.d)} km</text>
      {stub("A")}{stub("B")}
      {boot && <line className="fp-weg" x1={px(start.x)} y1={py(start.y)} x2={px(boot.x)} y2={py(boot.y)} />}
      {gefunden && <line className="fp-strahl ganz" x1={px(turm[von === "A" ? "B" : "A"].x)} y1={py(0)} x2={ziel.x} y2={ziel.y} />}
      {!gefunden && (
        <g className="fp-nebel" aria-hidden="true">
          <circle cx={ziel.x + streu.nx - 22} cy={ziel.y + streu.ny + 5} r={34} />
          <circle cx={ziel.x + streu.nx + 22} cy={ziel.y + streu.ny + 3} r={36} />
          <circle cx={ziel.x + streu.nx} cy={ziel.y + streu.ny - 9} r={44} />
          <text x={ziel.x + streu.nx} y={ziel.y + streu.ny + 6} textAnchor="middle">?</text>
        </g>
      )}
      {bogen("A")}{bogen("B")}
      {gefunden && (
        <g className="fp-schiff">
          <circle cx={ziel.x} cy={ziel.y} r={18} />
          <polygon points={`${ziel.x - 11},${ziel.y + 3} ${ziel.x + 11},${ziel.y + 3} ${ziel.x + 6},${ziel.y + 11} ${ziel.x - 6},${ziel.y + 11}`} />
          <line x1={ziel.x} y1={ziel.y + 3} x2={ziel.x} y2={ziel.y - 10} />
        </g>
      )}
      {(["A", "B"] as const).map((n) => (
        <g key={n} className="fp-turm">
          <polygon points={`${px(turm[n].x) - 11},${py(0) + 2} ${px(turm[n].x) + 11},${py(0) + 2} ${px(turm[n].x) + 6},${py(0) - 24} ${px(turm[n].x) - 6},${py(0) - 24}`} />
          <text x={px(turm[n].x)} y={py(0) + 20} textAnchor="middle">{n}</text>
        </g>
      ))}
      {boot && fahrt && (
        <g className={"fp-boot" + (gefunden ? " ok" : "")} transform={`translate(${px(boot.x)} ${py(boot.y)})`}>
          <path d="M-14 -3 L14 -3 L8 7 L-8 7 Z" /><line x1={0} y1={-3} x2={0} y2={-17} /><polygon points="0,-17 10,-8 0,-8" />
          {fertig && !gefunden && <text className="fp-winkel" x={rechtsAmRand ? -18 : 18} y={2} textAnchor={rechtsAmRand ? "end" : "start"}>{zahl(fahrt.km)} km</text>}
        </g>
      )}
    </svg>
  );
}
