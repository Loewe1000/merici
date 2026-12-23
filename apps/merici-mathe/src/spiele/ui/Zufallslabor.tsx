// Zufallslabor (Baustein der Sigma-Wanderung): Stichproben-Maschine mit Versuchen (1, 10, 100 auf einmal) und Säulen der
// relativen Häufigkeit. Regeln und Wertung: ../zufallslabor.ts. Zufalls-Detektiv und Kugelbahn zeichnen selbst.
// Animation ist kurz und abschaltbar; bei „weniger Bewegung“ im System startet sie ausgeschaltet.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { klassenZahl, ziehe, type Geraet, type Rnd, type Ziehung } from "../zufallslabor";
import "./zufallslabor.css";

// ---------------------------------------------------------------------------------------------------------------
// Animation an/aus
// ---------------------------------------------------------------------------------------------------------------

const ANIM_KEY = "mathe-zufallslabor-animation";

function leseAnimation(): boolean {
  try {
    const gespeichert = window.localStorage.getItem(ANIM_KEY);
    if (gespeichert === "an") return true;
    if (gespeichert === "aus") return false;
  } catch { /* Speicher gesperrt: Standard nehmen */ }
  try {
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch { return true; }
}

export function useAnimation(): [boolean, (an: boolean) => void] {
  const [an, setAn] = useState(leseAnimation);
  const setze = useCallback((v: boolean) => {
    setAn(v);
    try { window.localStorage.setItem(ANIM_KEY, v ? "an" : "aus"); } catch { /* egal */ }
  }, []);
  return [an, setze];
}

// ---------------------------------------------------------------------------------------------------------------
// Versuche durchführen
// ---------------------------------------------------------------------------------------------------------------

export interface Labor {
  geraet: Geraet;
  /** Häufigkeit je Klasse (alle Versuche, auch die freien) */
  haeuf: number[];
  /** Anzahl aller Versuche */
  n: number;
  /** Summe der Klassen (Stichprobe: Summe der Trefferzahlen, für den Mittelwert) */
  summe: number;
  /** Versuche, die vom Budget abgehen */
  verbraucht: number;
  budget: number;
  rest: number;
  /** letzter Versuch (Kugelbahn nur bei Einzelversuch; Säckchen und Stichproben immer) */
  letzte: Ziehung | null;
  /** zählt bei jedem Knopfdruck hoch (Schlüssel für die Animation) */
  zaehler: number;
  laeuft: boolean;
  anim: boolean;
  setAnim: (an: boolean) => void;
  /** k Versuche; `frei` = nicht vom Budget abziehen. Ergebnis: Häufigkeiten dieser Versuche (null = nicht möglich). */
  ziehen: (k: number, opt?: { frei?: boolean }) => number[] | null;
}

export function useLabor(geraet: Geraet, budget: number, rnd: Rnd = Math.random): Labor {
  const klassen = klassenZahl(geraet);
  const [haeuf, setHaeuf] = useState<number[]>(() => new Array(klassen).fill(0));
  const [summe, setSumme] = useState(0);
  const [verbraucht, setVerbraucht] = useState(0);
  const [letzte, setLetzte] = useState<Ziehung | null>(null);
  const [zaehler, setZaehler] = useState(0);
  const [laeuft, setLaeuft] = useState(false);
  const [anim, setAnim] = useAnimation();
  const ref = useRef({ geraet, rnd, anim, verbraucht: 0, laeuft: false, timer: null as ReturnType<typeof setTimeout> | null });
  ref.current.geraet = geraet;
  ref.current.rnd = rnd;
  ref.current.anim = anim;
  useEffect(() => () => { if (ref.current.timer) clearTimeout(ref.current.timer); }, []);

  const ziehen = useCallback((k: number, opt?: { frei?: boolean }) => {
    const r = ref.current;
    if (r.laeuft || k < 1) return null;
    if (!opt?.frei && r.verbraucht + k > budget) return null;
    const res: Ziehung[] = Array.from({ length: k }, () => ziehe(r.geraet, r.rnd));
    const zahlen = new Array(klassen).fill(0);
    for (const z of res) zahlen[z.klasse]++;
    if (!opt?.frei) { r.verbraucht += k; setVerbraucht(r.verbraucht); }
    const dazu = (teil: Ziehung[]) => {
      setHaeuf((h) => { const w = [...h]; for (const z of teil) w[z.klasse]++; return w; });
      setSumme((s) => s + teil.reduce((a, z) => a + z.klasse, 0));
    };
    setLetzte(k === 1 || r.geraet.art !== "bahn" ? res[res.length - 1] : null);
    setZaehler((z) => z + 1);
    if (!r.anim || k < 10) { dazu(res); return zahlen; }
    // kurze Animation: in höchstens acht Schritten einlaufen lassen
    r.laeuft = true;
    setLaeuft(true);
    const schritt = Math.ceil(k / 8);
    let i = 0;
    const tick = () => {
      dazu(res.slice(i, i + schritt));
      i += schritt;
      if (i < k) r.timer = setTimeout(tick, 80);
      else { r.laeuft = false; setLaeuft(false); }
    };
    tick();
    return zahlen;
  }, [budget, klassen]);

  const n = haeuf.reduce((a, b) => a + b, 0);
  return { geraet, haeuf, n, summe, verbraucht, budget, rest: budget - verbraucht, letzte, zaehler, laeuft, anim, setAnim, ziehen };
}

// ---------------------------------------------------------------------------------------------------------------
// Gerätebilder
// ---------------------------------------------------------------------------------------------------------------

function StichprobeBild({ geraet, labor }: { geraet: Extract<Geraet, { art: "stichprobe" }>; labor: Labor }) {
  return (
    <div className="zl-stich" role="img" aria-label="Stichproben-Maschine">
      <div className="zl-stich-kopf">Maschine: je Stichprobe {geraet.n} Versuche</div>
      <div className="zl-stich-letzte" key={labor.zaehler}>
        {labor.letzte ? <>Letzte Stichprobe: <strong>{labor.letzte.klasse}</strong> Treffer</> : "Noch keine Stichprobe"}
      </div>
      {labor.n > 0 && <div className="zl-stich-mittel">Mittelwert aus {labor.n} {labor.n === 1 ? "Stichprobe" : "Stichproben"}: <strong>{(labor.summe / labor.n).toLocaleString("de-DE", { maximumFractionDigits: 1 })}</strong></div>}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Strichliste und Säulen
// ---------------------------------------------------------------------------------------------------------------

interface SaeulenProps {
  geraet: Geraet;
  haeuf: number[];
  /** Stichprobe: Zone [von, bis] hervorheben */
  zone?: [number, number] | null;
  /** Stichprobe: Bereich der Achse [von, bis] */
  bereich?: [number, number];
}

export function Saeulen({ geraet, haeuf, zone, bereich }: SaeulenProps) {
  if (geraet.art !== "stichprobe") return null;
  const n = haeuf.reduce((a, b) => a + b, 0);
  const B = 560, H = 190, links = 56, unten = 34, oben = 16;
  let von: number, bis: number;
  if (bereich) { [von, bis] = bereich; }
  else if (n > 0) {
    const mn = haeuf.findIndex((h) => h > 0);
    const mx = haeuf.length - 1 - [...haeuf].reverse().findIndex((h) => h > 0);
    const mitte = Math.round((mn + mx) / 2);
    von = Math.max(0, Math.min(mn, mitte - 12)) - 2; bis = Math.min(geraet.n, Math.max(mx, mitte + 12)) + 2;
  } else { von = Math.round(geraet.n * 0.2); bis = Math.round(geraet.n * 0.8); }
  von = Math.max(0, Math.floor(von)); bis = Math.min(geraet.n, Math.ceil(bis));
  const breite = Math.max(1, Math.ceil((bis - von + 1) / 36));
  const saeulen: { wert: number; name: string; innen: boolean }[] = [];
  for (let a = von; a <= bis; a += breite) {
    const b = Math.min(bis, a + breite - 1);
    let c = 0;
    for (let k = a; k <= b; k++) c += haeuf[k] ?? 0;
    saeulen.push({ wert: n > 0 ? c / n : 0, name: String(a), innen: !!zone && b >= zone[0] && a <= zone[1] });
  }
  const achsenMax = Math.ceil(Math.max(0.08, ...saeulen.map((s) => s.wert * 1.15)) * 20) / 20;
  const m = saeulen.length;
  const flaecheB = B - links - 8, flaecheH = H - oben - unten;
  const bw = flaecheB / m;
  const dicht = m > 12;
  const schrittLabel = dicht ? Math.ceil(m / 9) : 1;
  const ticks = achsenMax > 0.5 ? [0, 0.25, 0.5, 0.75, 1] : [0, achsenMax / 2, achsenMax];
  return (
    <svg viewBox={`0 0 ${B} ${H}`} className="zl-saeulen" role="img" aria-label="Säulen der relativen Häufigkeit">
      {ticks.filter((t) => t <= achsenMax + 1e-9).map((t) => {
        const y = oben + flaecheH * (1 - t / achsenMax);
        return (
          <g key={t}>
            <line x1={links} x2={B - 8} y1={y} y2={y} className="zl-gitter" />
            <text x={links - 6} y={y + 5} textAnchor="end" className="zl-achse">{Math.round(t * 100)} %</text>
          </g>
        );
      })}
      {saeulen.map((s, i) => {
        const h = flaecheH * Math.min(1, s.wert / achsenMax);
        const x = links + i * bw + (dicht ? 0.5 : bw * 0.14);
        const w = dicht ? Math.max(2, bw - 1) : bw * 0.72;
        return (
          <g key={i}>
            <rect x={x} y={oben + flaecheH - h} width={w} height={h} rx={dicht ? 1 : 4} className={s.innen ? "zl-saeule innen" : "zl-saeule"} />
            {!dicht && n > 0 && <text x={x + w / 2} y={oben + flaecheH - h - 5} textAnchor="middle" className="zl-saeulenzahl">{Math.round(s.wert * 100)} %</text>}
            {(i % schrittLabel === 0) && <text x={x + w / 2} y={H - 12} textAnchor="middle" className="zl-achse">{s.name}</text>}
          </g>
        );
      })}
      <line x1={links} x2={B - 8} y1={oben + flaecheH} y2={oben + flaecheH} className="zl-grund" />
    </svg>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Das Labor als Ganzes
// ---------------------------------------------------------------------------------------------------------------

export interface LaborAnsicht {
  labor: Labor;
  /** Beschriftung der Versuchsknöpfe */
  einheit?: [string, string];
  /** welche Mengen auf einmal (nur solche, die ins Budget passen) */
  schritte?: number[];
  zone?: [number, number] | null;
  bereich?: [number, number];
  /** Knöpfe sperren (Runde zu Ende) */
  gesperrt?: boolean;
  /** Zusatz neben dem Versuchszähler */
  kopf?: ReactNode;
  /** Säulen und Strichliste zeigen (Standard: ja) */
  auswertung?: boolean;
  /** Versuchsknöpfe, Zähler und Animationsknopf mitzeichnen (Standard: ja). Mit `false` setzt das Spiel `LaborKnoepfe` selbst in die
   *  Knopfleiste und zeigt den Stand als Kennzahl in der Auftragskarte. */
  steuerung?: boolean;
}

/** Versuchsknöpfe („1 Versuch“, „10 Versuche“ …) als ruhige Knöpfe für die `Knopfleiste` des Spiels */
export function LaborKnoepfe({ labor, einheit = ["Versuch", "Versuche"], schritte = [1, 10, 100], gesperrt = false }: Pick<LaborAnsicht, "labor" | "einheit" | "schritte" | "gesperrt">) {
  return (
    <>
      {schritte.filter((s) => s <= labor.budget).map((s) => (
        <button key={s} type="button" className="button" disabled={gesperrt || labor.laeuft || s > labor.rest} onClick={() => labor.ziehen(s)}>
          {s} {s === 1 ? einheit[0] : einheit[1]}
        </button>
      ))}
    </>
  );
}

/** Stand der Versuche als Kennzahl für die Auftragskarte */
export function laborKennzahl(labor: Labor, einheit: [string, string] = ["Versuch", "Versuche"]) {
  return <>{einheit[1]} <strong>{labor.verbraucht}</strong> von {labor.budget}</>;
}

export function Zufallslabor({ labor, einheit = ["Versuch", "Versuche"], schritte = [1, 10, 100], zone, bereich, gesperrt = false, kopf, auswertung = true, steuerung = true }: LaborAnsicht) {
  const g = labor.geraet;
  return (
    <div className="zl">
      <div className={"zl-bild zl-bild-" + g.art}>
        {g.art === "stichprobe" && <StichprobeBild geraet={g} labor={labor} />}
      </div>
      {steuerung && <div className="zl-knoepfe">
        {schritte.filter((s) => s <= labor.budget).map((s) => (
          <button key={s} type="button" className="button zl-knopf" disabled={gesperrt || labor.laeuft || s > labor.rest} onClick={() => labor.ziehen(s)}>
            {s} {s === 1 ? einheit[0] : einheit[1]}
          </button>
        ))}
        <span className="zl-zaehler" role="status" aria-live="polite">{einheit[1]}: {labor.verbraucht} von {labor.budget}</span>
        {kopf}
        <button type="button" className="button zl-anim" aria-pressed={labor.anim} onClick={() => labor.setAnim(!labor.anim)}>Animation: {labor.anim ? "an" : "aus"}</button>
      </div>}
      {auswertung && (
        <div className="zl-auswertung">
          <Saeulen geraet={g} haeuf={labor.haeuf} zone={zone} bereich={bereich} />
        </div>
      )}
    </div>
  );
}

/** Zufallszahlen für die Oberfläche (nicht nachvollziehbar nötig) */
export const labZufall: Rnd = Math.random;
