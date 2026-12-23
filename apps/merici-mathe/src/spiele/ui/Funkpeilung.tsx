// Spiel „Funkpeilung“ (Klasse 9, Kapitel 5): Entfernung zum Schiff in Seenot mit dem Sinussatz berechnen. Logik: ../funkpeilung.ts.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { RichText } from "../../ui/content/richText";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zahl, type Runden } from "./runden";
import { FEHLER_PEILUNG, RUNDEN_PEILUNG, peilRunde, pruefeAntwort, type FRunde } from "../funkpeilung";
import "./spiele-mathe.css";
import "./funkpeilung.css";

const W = 640;
const H = 390;
const RAND = 56;

/** Wer heute in Seenot ist (je Einsatz ein anderes Schiff) */
const SCHIFFE = [
  { name: "der Fischkutter Möwe", leute: 4 }, { name: "die Segeljacht Brise", leute: 2 }, { name: "die kleine Fähre Robbe", leute: 18 },
  { name: "das Forschungsboot Qualle", leute: 7 }, { name: "das Schlauchboot Seestern", leute: 3 },
];

export function Funkpeilung({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: RUNDEN_PEILUNG, fehler: FEHLER_PEILUNG, onFertig, pause: 3400 });
  const runde = useMemo(() => peilRunde(stufe, Math.random), [stufe, r.runde]);
  const [anfang] = useState(() => Math.floor(Math.random() * SCHIFFE.length));
  const [gerettet, setGerettet] = useState(0);
  const [sterne, setSterne] = useState(0);
  const schiff = SCHIFFE[(anfang + r.runde) % SCHIFFE.length];
  return (
    <div className="fp">
      <RundenKopf r={r} />
      <Einsatz key={r.runde} runde={runde} r={r} schiff={schiff} gerettet={gerettet} sterne={sterne}
        onRettung={(genau) => { setGerettet((n) => n + schiff.leute); if (genau) setSterne((n) => n + 1); }} />
    </div>
  );
}

type Einsatzdaten = { runde: FRunde; r: Runden; schiff: (typeof SCHIFFE)[number]; gerettet: number; sterne: number; onRettung: (genau: boolean) => void };

function Einsatz({ runde, r, schiff, gerettet, sterne, onRettung }: Einsatzdaten) {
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
    klang("plopp");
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
      if (urteil.ok) {
        const genau = Math.abs(n - runde.loesung) <= 0.1;
        onRettung(genau);
        r.richtig(`Gerettet: ${schiff.name} mit ${schiff.leute} Menschen an Bord.${genau ? " Punktlandung!" : ""}`);
      }
      else { fehler.current += 1; r.falsch(urteil.hinweis); }
    }, dauer + 150);
  };

  return (
    <>
      <Auftrag angaben={<>Seenot: {schiff.name} liegt im Nebel. {runde.stufe === 3 ? `Peilung von A ${runde.peilA}°, von B ${runde.peilB}°.` : `Winkel bei A ${runde.alpha}°, bei B ${runde.beta}°.`} Von A nach B sind es {zahl(runde.d)} km.</>} kennzahl={<>Gerettet <strong>{gerettet}</strong>{sterne > 0 && <> · <span className="fp-stern">{"★".repeat(sterne)}</span></>}</>}>
        Wie weit ist das Schiff von Turm {runde.von} entfernt? (km, eine Stelle nach dem Komma)
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="fp-see">
        <Karte runde={runde} fahrt={fahrt} fortschritt={fortschritt} />
        {fahrt?.ok && !laeuft && <Rechnung runde={runde} />}
      </div>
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

/** Nach der Rettung: die Sinussatzzeile mit den Zahlen dieses Dreiecks */
function Rechnung({ runde }: { runde: FRunde }) {
  const gamma = 180 - runde.alpha - runde.beta;
  const gegen = runde.von === "A" ? runde.beta : runde.alpha;
  const tex = `\\dfrac{${zahl(runde.d).replace(",", "{,}")}\\,\\text{km} \\cdot \\sin(${gegen}°)}{\\sin(${gamma}°)} \\approx ${zahl(runde.loesung, 1).replace(",", "{,}")}\\,\\text{km}`;
  return (
    <div className="fp-rechnung">
      <span>Sinussatz, Winkel am Schiff {gamma}°:</span>
      <RichText text={`$${tex}$`} />
    </div>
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
  const [schwenk] = useState(() => ({ A: 25 + Math.random() * 50, B: -25 - Math.random() * 50 }));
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
    let mitte = punkt((von0 + bis) / 2, r + 22);
    // Peilungen über 180° hätten ihre Bogenmitte unten beim Turm: dann steht die Zahl außen über der Grundlinie, neben dem Strahl
    if (runde.stufe === 3 && Math.sin(rad((von0 + bis) / 2)) < 0.45) {
      const w = name === "A" ? (richtung.A > 115 ? 62 : 145) : (richtung.B < 65 ? 118 : 35);
      mitte = punkt(w, r + 30);
    }
    return (
      <g key={"w" + name}>
        {runde.stufe === 3 && (
          <>
            <line className="fp-nordlinie" x1={cx} y1={cy} x2={cx} y2={cy - 62} />
            <text className="fp-nordzeichen" x={cx} y={cy - 67} textAnchor="middle">N</text>
          </>
        )}
        <path className="fp-bogen" d={d} />
        <text className="fp-winkel" x={Math.min(W - 26, Math.max(26, mitte.x))} y={Math.min(mitte.y + 6, H - 6)} textAnchor="middle">{runde.stufe === 3 ? peil : winkel}°</text>
      </g>
    );
  };

  /** Lichtkegel des Leuchtturms: schwenkt zu Beginn auf die Peilrichtung ein (kurz und weich auslaufend, zum Messen untauglich) */
  const kegel = (name: "A" | "B") => {
    const cx = px(turm[name].x), cy = py(0), w = rad(richtung[name]), halb = rad(7), l = 118;
    const p = (a: number) => `${(cx + Math.cos(a) * l).toFixed(1)},${(cy - Math.sin(a) * l).toFixed(1)}`;
    return (
      <g key={"k" + name} className="fp-kegel" style={{ transformOrigin: `${cx}px ${cy}px`, "--von": `${schwenk[name]}deg` } as CSSProperties}>
        <polygon points={`${cx},${cy} ${p(w + halb)} ${p(w - halb)}`} fill={`url(#fp-licht-${name})`} />
      </g>
    );
  };
  const schiffX = ziel.x, schiffY = ziel.y;
  const winkelBoot = Math.atan2(-u.y, u.x) * (180 / Math.PI);

  return (
    <svg className="fp-karte" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Nachtmeer mit zwei Leuchttürmen, Peilstrahlen und einer Nebelbank, in der das Schiff liegt">
      <defs>
        <linearGradient id="fp-meer" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a1a33" /><stop offset="1" stopColor="#12406a" />
        </linearGradient>
        {(["A", "B"] as const).map((n) => (
          <radialGradient key={n} id={`fp-licht-${n}`} gradientUnits="userSpaceOnUse" cx={px(turm[n].x)} cy={py(0)} r={118}>
            <stop offset="0" stopColor="#ffe9a3" stopOpacity=".85" /><stop offset="1" stopColor="#ffe9a3" stopOpacity="0" />
          </radialGradient>
        ))}
        <clipPath id="fp-rahmen"><rect x={0} y={0} width={W} height={H} rx={14} /></clipPath>
      </defs>
      <g clipPath="url(#fp-rahmen)">
        <rect x={0} y={0} width={W} height={H} fill="url(#fp-meer)" />
        <g className="fp-wellen" aria-hidden="true">
          {Array.from({ length: 7 }, (_, i) => (
            <path key={i} style={{ animationDelay: `${-i * 0.9}s` }} d={`M-60 ${34 + i * 54}` + " q15 -7 30 0 t30 0".repeat(13)} />
          ))}
        </g>
        <g className="fp-sterne" aria-hidden="true">{[[40, 22], [118, 48], [230, 18], [352, 34], [466, 16], [590, 40], [530, 72], [88, 92]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.6} style={{ animationDelay: `${i * 0.4}s` }} />)}</g>
        {kegel("A")}{kegel("B")}
        <line className="fp-grundlinie" x1={px(0)} y1={py(0)} x2={px(runde.d)} y2={py(0)} />
        <text className="fp-masz" x={px(runde.d / 2)} y={py(0) + 22} textAnchor="middle">{zahl(runde.d)} km</text>
        {stub("A")}{stub("B")}
        {boot && <line className="fp-weg" x1={px(start.x)} y1={py(start.y)} x2={px(boot.x)} y2={py(boot.y)} />}
        {gefunden && <line className="fp-strahl ganz" x1={px(turm[von === "A" ? "B" : "A"].x)} y1={py(0)} x2={ziel.x} y2={ziel.y} />}
        {gefunden && (
          <>
            <circle className="fp-ring" cx={schiffX} cy={schiffY} r={24} />
            <g className="fp-schiff" transform={`translate(${schiffX} ${schiffY})`}>
              <path d="M-22 2 L22 2 L13 13 L-14 13 Z" className="rumpf" />
              <rect x={-9} y={-7} width={15} height={9} rx={1.5} className="deck" />
              <line x1={-1} y1={-7} x2={-1} y2={-20} /><path d="M-1 -20 l11 4 l-11 4 Z" className="wimpel" />
            </g>
            <g className="fp-rakete" transform={`translate(${schiffX + 14} ${schiffY - 10})`} aria-hidden="true">
              <line x1={0} y1={0} x2={10} y2={-52} />
              <g transform="translate(11 -58)"><g className="fp-knall">{Array.from({ length: 8 }, (_, i) => <line key={i} x1={0} y1={5} x2={0} y2={17} transform={`rotate(${i * 45})`} />)}</g></g>
            </g>
          </>
        )}
        <g className={"fp-nebel" + (gefunden ? " weg" : "")} aria-hidden="true">
          <circle cx={ziel.x + streu.nx - 22} cy={ziel.y + streu.ny + 5} r={34} />
          <circle cx={ziel.x + streu.nx + 22} cy={ziel.y + streu.ny + 3} r={36} />
          <circle cx={ziel.x + streu.nx} cy={ziel.y + streu.ny - 9} r={44} />
          {!gefunden && <text x={ziel.x + streu.nx} y={ziel.y + streu.ny + 6} textAnchor="middle">?</text>}
        </g>
        {(["A", "B"] as const).map((n) => {
          const x = px(turm[n].x), y = py(0);
          return (
            <g key={n} className="fp-turm">
              <path d={`M${x - 22} ${y + 48} q6 -13 15 -10 q7 -9 15 0 q10 -3 14 10 Z`} className="fels" />
              <path d={`M${x - 11} ${y + 40} L${x - 6} ${y + 5} L${x + 6} ${y + 5} L${x + 11} ${y + 40} Z`} className="mauer" />
              <path d={`M${x - 9.4} ${y + 29} L${x + 9.4} ${y + 29} L${x + 8} ${y + 19} L${x - 8} ${y + 19} Z`} className="band" />
              <circle cx={x} cy={y} r={7} className="lampe" />
              <text x={x + (n === "A" ? -24 : 24)} y={y + 30} textAnchor="middle">{n}</text>
            </g>
          );
        })}
        {/* nach den Türmen, damit keine Zahl verdeckt wird */}
        {bogen("A")}{bogen("B")}
        {boot && fahrt && !gefunden && fertig && (
          <g transform={`translate(${px(boot.x)} ${py(boot.y)})`} aria-hidden="true"><g className="fp-suche"><path d="M0 -10 L70 -36 L70 10 Z" /></g></g>
        )}
        {boot && fahrt && (
          <g className={"fp-boot" + (gefunden ? " ok" : "")} transform={`translate(${px(boot.x) - (gefunden ? u.x * 34 : 0)} ${py(boot.y) + (gefunden ? u.y * 34 : 0)})`}>
            {!fertig && <g transform={`rotate(${winkelBoot})`}><path className="kiel" d="M-12 -4 L-46 -13 M-12 4 L-46 13 M-14 0 L-34 0" /></g>}
            <g className="schaukel">
              <path d="M-15 -3 L15 -3 L9 8 L-9 8 Z" className="rumpf" /><rect x={-6} y={-11} width={11} height={8} rx={1.5} className="deck" />
              <circle cx={0} cy={-15} r={3.5} className="blink" />
            </g>
            {fertig && !gefunden && <text className="fp-winkel" x={rechtsAmRand ? -18 : 18} y={22} textAnchor={rechtsAmRand ? "end" : "start"}>{zahl(fahrt.km)} km</text>}
          </g>
        )}
      </g>
    </svg>
  );
}
