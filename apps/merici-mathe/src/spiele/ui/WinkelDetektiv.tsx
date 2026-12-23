// Winkel-Detektiv (Oberfläche). Regeln und Skizzen: ../winkel-detektiv.ts.
// Welt: ein Diamantenraub im Museum. Sechs Verdächtige mit sichtbaren Merkmalen (Hut, Brille, Schal, Blume, Tasche). Vor jedem Fall
// liegt eine Zeugenaussage auf dem Tisch: eine Zeile für „α ist spitz“, eine für „α ist 90° oder größer“. Das Kind rechnet α aus, liest
// die passende Zeile und streicht selbst die Person, die nicht dazu passt. Nach fünf Fällen bleibt eine übrig und wird überführt.
// Die Skizze liegt auf der dunklen Ermittlungstafel, Hinweise sind Lupen aus einem Vorrat. Ab Stufe 2 folgt der Winkelsatz als Begründung.
import { useMemo, useRef, useState, type ReactNode } from "react";
import { Search } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { artenFuer, grundMeldung, HINWEIS_MAX, MERKMALE, neuerFall, pruefeAntwort, spurenPlan, zeugenKarte, type Fall, type Merkmal, type Skizze, type SpurenPlan } from "../winkel-detektiv";
import { misch } from "../hilfen-k6";
import { K6_RUNDEN } from "../knobel-k6-spiele";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, useRunden, zufall, type Runden } from "./runden";
import { Ziffernfeld, useSpaeter } from "./a1-teile";
import "./winkel-detektiv.css";

const rad = (g: number) => (g * Math.PI) / 180;
/** Platz für die Beschriftung: bei spitzen Winkeln weiter außen */
const beschrifteRadius = (r: number, fs: number, w: number) => r + fs * (w < 45 ? 1.5 : 0.8);

const PERSONEN = [
  { name: "Gärtnerin", wer: "Die Gärtnerin", ihn: "die Gärtnerin", farbe: "#4c9a4f", haut: "#e8b48a", haar: "#5a3418" },
  { name: "Koch", wer: "Der Koch", ihn: "den Koch", farbe: "#f4f4f4", haut: "#c98d63", haar: "#222222" },
  { name: "Pilotin", wer: "Die Pilotin", ihn: "die Pilotin", farbe: "#2f5f9e", haut: "#a86f4c", haar: "#1c1008" },
  { name: "Maler", wer: "Der Maler", ihn: "den Maler", farbe: "#c2453d", haut: "#f0c09a", haar: "#c98b2c" },
  { name: "Uhrmacher", wer: "Der Uhrmacher", ihn: "den Uhrmacher", farbe: "#6b4a2b", haut: "#e0a87e", haar: "#8d8d8d" },
  { name: "Postbotin", wer: "Die Postbotin", ihn: "die Postbotin", farbe: "#e8b82a", haut: "#d79a6e", haar: "#7a2f16" },
];

function Gesicht({ p, m }: { p: (typeof PERSONEN)[number]; m: Record<Merkmal, boolean> }) {
  return (
    <svg viewBox="0 0 48 52" aria-hidden="true">
      <path d="M7 52 Q8 36 24 36 Q40 36 41 52 Z" fill="#59627a" />
      <circle cx="24" cy="24" r="13" fill={p.haut} />
      <path d="M11 22 Q11 9 24 9 Q37 9 37 22 Q31 15 24 15 Q17 15 11 22 Z" fill={p.haar} />
      <circle cx="19" cy="24" r="1.7" fill="#222" /><circle cx="29" cy="24" r="1.7" fill="#222" />
      <path d="M19 31 Q24 34 29 31" stroke="#222" strokeWidth="1.5" fill="none" />
      {m.brille && <g fill="none" stroke="#111" strokeWidth="1.8"><circle cx="19" cy="24" r="4.6" /><circle cx="29" cy="24" r="4.6" /><path d="M23.6 24 h.8 M14.4 23 L11 22 M33.6 23 L37 22" /></g>}
      {m.hut && <path d="M6 14 H42 M13 14 Q13 2 24 2 Q35 2 35 14 Z" fill={p.farbe} stroke="#2a2a2a" strokeWidth="2" strokeLinejoin="round" />}
      {m.schal && <path d="M13 36 Q24 43 35 36 L36 41 Q30 45 29 44 L31 52 H23 L22 45 Q15 44 12 41 Z" fill="#d8344f" stroke="#7d1130" strokeWidth="1.2" />}
      {m.blume && <g transform="translate(13 46)">{[0, 72, 144, 216, 288].map((w) => <circle key={w} cy="-3.4" r="2.6" fill="#fff" transform={`rotate(${w})`} />)}<circle r="2.2" fill="#ffb400" /></g>}
      {m.tasche && <g transform="translate(34 40)"><path d="M2 3 Q6 -5 10 3" fill="none" stroke="#3b2410" strokeWidth="2" /><rect x="0" y="2" width="12" height="10" rx="2" fill="#a86f38" stroke="#3b2410" strokeWidth="1.5" /></g>}
    </svg>
  );
}

/** Zeugenaussage: welche Zeile gilt, entscheidet die Winkelart */
function Karte({ plan, runde, alpha }: { plan: SpurenPlan; runde: number; alpha: number }) {
  const k = zeugenKarte(plan, runde, alpha);
  return (
    <div className="wd-zeuge">
      <p className="wd-zeuge-titel">Zeugenaussage: Die gesuchte Person …</p>
      <p><b>α spitz</b> <span>{k.spitz}</span></p>
      <p><b>α 90° oder größer</b> <span>{k.sonst}</span></p>
    </div>
  );
}

export function WinkelDetektiv({ stufe, onFertig }: SoloProps) {
  const rnd = useRef(zufall());
  const arten = useRef(artenFuer(stufe, rnd.current));
  const plan = useRef(useMemo(() => spurenPlan(rnd.current), []));
  const hinweise = useRef(0);
  const [hinweiseZahl, setHinweiseZahl] = useState(0);
  const [raus, setRaus] = useState<number[]>([]);
  const [finale, setFinale] = useState(false);
  const max = HINWEIS_MAX[stufe];
  const r = useRunden({ runden: K6_RUNDEN.winkel, fehler: 3, onFertig, pause: 2000 });
  const fall = useMemo(() => neuerFall(arten.current[Math.min(r.runde, arten.current.length - 1)], rnd.current), [r.runde]);
  /** die Runde, deren Person gerade gestrichen werden soll (null: erst den Winkel lösen) */
  const [streichen, setStreichen] = useState<string | null>(null);
  const spaeter = useSpaeter();
  /** eine Lupe aus dem Vorrat nehmen; ist er leer, geht nichts mehr */
  const nutze = () => {
    if (hinweise.current >= max) return false;
    hinweise.current += 1; setHinweiseZahl(hinweise.current);
    return true;
  };
  const taeter = plan.current.taeter;

  const streiche = (i: number) => {
    if (streichen === null || r.wartet || r.vorbei || finale) return;
    const { merkmal, raus: ziel } = plan.current.runden[r.runde];
    const p = PERSONEN[i];
    if (i !== ziel) {
      const hat = MERKMALE[merkmal][plan.current.personen[i][merkmal] ? "ja" : "nein"];
      r.daneben(`${p.wer} ${hat} Das passt zur gültigen Zeile. Lies noch einmal: Wie groß ist α?`);
      return;
    }
    setRaus((x) => [...x, i]);
    klang("treffer");
    const letzte = r.runde + 1 >= r.runden;
    const lupen = max - hinweise.current;
    const text = `${streichen} ${p.wer} passt nicht zur Spur und ist raus.${letzte ? ` ${PERSONEN[taeter].wer} war es!${lupen > 0 ? ` Lupen übrig: ${lupen}.` : ""}` : ""}`;
    setStreichen(null);
    if (!letzte) { r.richtig(text); return; }
    r.info(text);
    spaeter(900, () => { setFinale(true); klang("fanfare"); });
    spaeter(4200, () => r.richtig(text));
  };

  return (
    <div className="wd">
      <RundenKopf r={r} />
      <ul className={"wd-verdacht" + (streichen !== null ? " jetzt" : "")} aria-label="Verdächtige">
        {PERSONEN.map((p, i) => (
          <li key={p.name} className={raus.includes(i) ? "raus" : raus.length === 5 ? "taeter" : ""}>
            <button type="button" onClick={() => streiche(i)} disabled={raus.includes(i) || streichen === null} aria-label={`${p.name} ${raus.includes(i) ? "ist gestrichen" : "streichen"}. ${(Object.keys(MERKMALE) as Merkmal[]).map((m) => MERKMALE[m][plan.current.personen[i][m] ? "ja" : "nein"]).join(" ")}`}>
              <Gesicht p={p} m={plan.current.personen[i]} /><span>{p.name}</span>
            </button>
          </li>
        ))}
      </ul>
      <Fallansicht key={r.runde} fall={fall} r={r} nutze={nutze} leer={hinweiseZahl >= max} rnd={rnd.current} streichen={streichen !== null} geloest={(vor) => setStreichen(vor)}
        karte={<Karte plan={plan.current} runde={Math.min(r.runde, 4)} alpha={fall.antwort} />}
        kennzahl={<span className={"wd-zaehler" + (hinweiseZahl >= max ? " ueber" : "")} title="Lupen">
          Lupen <strong>{max - hinweiseZahl}</strong>
        </span>} />
      {finale && (
        <div className="wd-finale" role="img" aria-label={`Überführt: ${PERSONEN[taeter].name}`}>
          <div className="wd-kegel" />
          <div className="wd-ertappt"><Gesicht p={PERSONEN[taeter]} m={plan.current.personen[taeter]} />
            <svg className="wd-diamant" viewBox="-18 -16 36 34" aria-hidden="true"><g stroke="#0b5e75" strokeWidth="2" strokeLinejoin="round"><path d="M-16 -4 L-8 -13 H8 L16 -4 L0 15 Z" fill="#46d0ea" /><path d="M-16 -4 H16 M-8 -13 L-4 -4 L0 15 L4 -4 L8 -13" fill="none" /></g></svg>
          </div>
          <p className="wd-urteil">{PERSONEN[taeter].wer} war es!</p>
          <p>Alle fünf Spuren passen. Der Diamant ist zurück.</p>
        </div>
      )}
    </div>
  );
}

function Fallansicht({ fall, r, nutze, leer, rnd, kennzahl, karte, streichen, geloest }: { fall: Fall; r: Runden; nutze: () => boolean; leer: boolean; rnd: () => number; kennzahl: ReactNode; karte: ReactNode; streichen: boolean; geloest: (vor: string) => void }) {
  const [offen, setOffen] = useState(0);
  const [eingabe, setEingabe] = useState("");
  const [phase, setPhase] = useState<"zahl" | "grund" | "fertig">("zahl");
  const [gefunden, setGefunden] = useState(false);
  const grundFehler = useRef(0);
  const gesperrt = r.wartet || r.vorbei || phase === "fertig";
  const optionen = useMemo(() => (fall.grund ? misch(rnd, [fall.grund.richtig, ...fall.grund.falsch]) : []), [fall, rnd]);

  const decke = () => { if (offen < 2 && !gesperrt && nutze()) { setOffen(offen + 1); klang("plopp"); } };
  /** Winkel fertig: jetzt die passende Person streichen */
  const loese = (vor: string) => {
    setPhase("fertig");
    r.gut(`${vor} Lies die Zeugenaussage und tippe oben die Person an, die nicht passt.`);
    geloest(vor);
  };
  const abgeben = () => {
    if (gesperrt || !eingabe) return;
    const z = Number(eingabe);
    if (z <= 0 || z >= 180) { r.info("Ein Winkel hier ist größer als 0° und kleiner als 180°."); setEingabe(""); return; }
    const fehler = pruefeAntwort(fall, z);
    if (fehler) { r.falsch(fehler); setEingabe(""); return; }
    setGefunden(true);
    if (fall.grund) { setPhase("grund"); r.gut(`Richtig, α ist ${fall.antwort}°. Welcher Satz beweist das?`); return; }
    loese(`Richtig, α ist ${fall.antwort}°.`);
  };
  const waehle = (satz: string) => {
    if (gesperrt) return;
    if (satz === fall.grund?.richtig) loese(`Bewiesen, α ist ${fall.antwort}°.`);
    else if (grundFehler.current === 0) { grundFehler.current = 1; r.falsch(grundMeldung(satz)); }
    else r.info(grundMeldung(satz));
  };

  return (
    <div className="wd-zwei">
      <div className="wd-tafel">
        <Auftrag angaben="Die Skizze ist nicht maßstabsgetreu." kennzahl={kennzahl}>{fall.frage}</Auftrag>
        <Rueckmeldung r={r} />
        <SkizzeAnsicht skizze={fall.skizze} loesung={gefunden ? `${fall.antwort}°` : null} />
        {offen > 0 && (
          <div className="wd-hinweise">
            {fall.tipps.slice(0, offen).map((t, i) => <p key={i} className="wd-karte"><Search size={16} aria-hidden="true" /> {t}</p>)}
          </div>
        )}
      </div>
      <div className="wd-seite">
        {karte}
        {streichen || (phase === "fertig" && r.wartet) ? (
          <p className="wd-auftrag2">α = {fall.antwort}°. Wen streichst du?</p>
        ) : phase === "grund" ? (
          <div className="wd-saetze" role="group" aria-label="Winkelsatz wählen">
            {optionen.map((o) => <button key={o} type="button" className="wd-satz" onClick={() => waehle(o)} disabled={gesperrt}>{o}</button>)}
          </div>
        ) : phase === "zahl" ? (
          <>
            <p className="wd-anzeige">α = <output aria-live="polite">{eingabe || "?"}</output>°</p>
            <Ziffernfeld wert={eingabe} onWert={setEingabe} onFertig={abgeben} gesperrt={gesperrt} max={3} />
          </>
        ) : null}
        {phase !== "fertig" && (
          <Knopfleiste>
            <button type="button" className="button" onClick={decke} disabled={gesperrt || offen >= 2 || leer}>
              <Search size={18} aria-hidden="true" /> {offen >= 2 ? "Keine Hinweise mehr" : leer ? "Keine Lupen mehr" : offen === 0 ? "Hinweis mit der Lupe" : "Noch eine Lupe"}
            </button>
          </Knopfleiste>
        )}
      </div>
    </div>
  );
}

const ZEHNTEL = (x: number) => Math.round(x * 100) / 100;

function SkizzeAnsicht({ skizze, loesung }: { skizze: Skizze; loesung: string | null }) {
  // Zeichenfläche: Zeichnungseinheiten, y nach oben (hier y gespiegelt)
  const pts: [number, number][] = [];
  for (const t of skizze.strecken) pts.push(t.a, t.b);
  for (const b of skizze.boegen) { pts.push([b.m[0] - b.r - 10, b.m[1] - b.r - 10], [b.m[0] + b.r + 10, b.m[1] + b.r + 10]); }
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => -p[1]);
  const pad = 8;
  const minX = Math.min(...xs) - pad, maxX = Math.max(...xs) + pad, minY = Math.min(...ys) - pad, maxY = Math.max(...ys) + pad;
  const W = Math.max(maxX - minX, 150), H = Math.max(maxY - minY, 110);
  const vx = (minX + maxX) / 2 - W / 2, vy = (minY + maxY) / 2 - H / 2;
  const fs = W / 19;
  const bogen = (b: Skizze["boegen"][number]) => {
    const p = (w: number, rr: number) => `${ZEHNTEL(b.m[0] + rr * Math.cos(rad(w)))} ${ZEHNTEL(-(b.m[1] + rr * Math.sin(rad(w))))}`;
    const mitteW = (b.von + b.bis) / 2;
    return {
      d: `M ${ZEHNTEL(b.m[0])} ${ZEHNTEL(-b.m[1])} L ${p(b.von, b.r)} A ${b.r} ${b.r} 0 0 0 ${p(b.bis, b.r)} Z`,
      tx: b.m[0] + beschrifteRadius(b.r, fs, b.bis - b.von) * Math.cos(rad(mitteW)), ty: -(b.m[1] + beschrifteRadius(b.r, fs, b.bis - b.von) * Math.sin(rad(mitteW))),
    };
  };
  const chevron = (m: Skizze["marken"][number], versatz: number) => {
    const d: [number, number] = [Math.cos(rad(m.richtung)), Math.sin(rad(m.richtung))], n: [number, number] = [-d[1], d[0]];
    const f = (a: number, q: number) => `${ZEHNTEL(m.p[0] + a * d[0] + q * n[0])},${ZEHNTEL(-(m.p[1] + a * d[1] + q * n[1]))}`;
    return `${f(versatz - 3.5, 3.5)} ${f(versatz, 0)} ${f(versatz - 3.5, -3.5)}`;
  };
  return (
    <svg className="wd-skizze" viewBox={`${vx} ${vy} ${W} ${H}`} role="img" aria-label="Skizze mit Winkeln. Nicht maßstäblich." style={{ ["--wd-fs" as string]: `${fs}px`, ["--wd-sw" as string]: `${W / 110}px` }}>
      {skizze.boegen.map((b, i) => { const g = bogen(b); return <path key={"s" + i} d={g.d} className={"wd-sektor" + (b.gesucht ? " gesucht" + (loesung ? " gefunden" : "") : "")} />; })}
      {skizze.strecken.map((t, i) => <line key={i} x1={t.a[0]} y1={-t.a[1]} x2={t.b[0]} y2={-t.b[1]} className="wd-strecke" />)}
      {skizze.marken.map((m, i) => (
        m.typ === "gleich"
          ? <line key={"m" + i} className="wd-marke" x1={m.p[0] - 3.5 * -Math.sin(rad(m.richtung))} y1={-(m.p[1] - 3.5 * Math.cos(rad(m.richtung)))} x2={m.p[0] + 3.5 * -Math.sin(rad(m.richtung))} y2={-(m.p[1] + 3.5 * Math.cos(rad(m.richtung)))} />
          : <g key={"m" + i} className="wd-marke">
            {m.typ === "parallel1" ? <polyline points={chevron(m, 0)} /> : <><polyline points={chevron(m, -2.5)} /><polyline points={chevron(m, 2.5)} /></>}
          </g>
      ))}
      {skizze.boegen.map((b, i) => { const g = bogen(b); return <text key={"t" + i} x={g.tx} y={g.ty} className={"wd-text" + (b.gesucht ? " gesucht" + (loesung ? " gefunden" : "") : "")} textAnchor="middle" dominantBaseline="central">{b.gesucht && loesung ? loesung : b.text}</text>; })}
    </svg>
  );
}
