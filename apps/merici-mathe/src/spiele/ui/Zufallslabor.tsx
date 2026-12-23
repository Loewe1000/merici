// Zufallslabor (Baustein): Zufallsgerät mit Versuchen (1, 10, 100 auf einmal), Strichliste und Säulen der relativen
// Häufigkeit. Die Spiele setzen darunter ihre Entscheidung oder Vorhersage. Regeln und Wertung: ../zufallslabor.ts.
// Animation ist kurz und abschaltbar; bei „weniger Bewegung“ im System startet sie ausgeschaltet.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { fachName, klassenZahl, ziehe, type Geraet, type Rnd, type Ziehung } from "../zufallslabor";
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

const FARBKLASSEN: Record<string, string> = { rot: "rot", blau: "blau", gelb: "gelb", "grün": "gruen" };
export const farbKlasse = (name: string) => "zl-f-" + (FARBKLASSEN[name] ?? "grau");

function SaeckchenBild({ geraet, letzte, zaehler }: { geraet: Extract<Geraet, { art: "saeckchen" }>; letzte: Ziehung | null; zaehler: number }) {
  const z = letzte ? geraet.klassen[letzte.klasse] : null;
  return (
    <svg viewBox="0 0 400 170" role="img" aria-label={z ? `Gezogen: ${z.name}` : "Verdecktes Säckchen mit Kugeln"}>
      <path d="M70 52 C 40 80, 20 130, 60 154 L 190 154 C 230 130, 210 80, 180 52 Z" className="zl-sack" />
      <path d="M72 52 L 90 30 L 160 30 L 178 52 Z" className="zl-sack-hals" />
      <rect x="86" y="46" width="78" height="10" rx="5" className="zl-band" />
      <text x="125" y="120" textAnchor="middle" className="zl-frage">?</text>
      {z ? (
        <g key={zaehler} className="zl-ball-gezogen">
          <circle cx="310" cy="86" r="26" className={farbKlasse(z.name)} />
          <text x="310" y="132" textAnchor="middle" className="zl-bildtext">{z.name}</text>
        </g>
      ) : <text x="310" y="92" textAnchor="middle" className="zl-bildtext">Zieh eine Kugel</text>}
    </svg>
  );
}

/** Nägel und Weg einer Kugel: Reihe r hat r + 1 Weichen; Position j = so oft ist die Kugel schon rechts abgebogen */
function bahnPunkt(reihen: number, r: number, j: number, dx: number, cx: number, y0: number, dy: number) {
  return { x: cx + (j - r / 2) * dx, y: y0 + r * dy, reihen };
}

function BahnBild({ reihen, letzte, zaehler, anim, markiert, weichen }: { reihen: number[]; letzte: Ziehung | null; zaehler: number; anim: boolean; markiert?: number[]; weichen: boolean }) {
  const R = reihen.length;
  const dx = R <= 2 ? 90 : 72;
  const dy = 52;
  const cx = 300, y0 = 56;
  const breite = 600;
  const hoehe = y0 + R * dy + 80;
  const fachY = y0 + R * dy + 8;
  const pfadPunkte = (() => {
    if (!letzte?.pfad) return [] as { x: number; y: number }[];
    const pts = [{ x: cx, y: 18 }];
    let j = 0;
    for (let r = 0; r < R; r++) {
      pts.push(bahnPunkt(R, r, j, dx, cx, y0, dy));
      j += letzte.pfad[r];
    }
    pts.push({ x: cx + (j - R / 2) * dx, y: fachY + 20 });
    return pts;
  })();
  // Animation: Kugel läuft den Weg ab (kurz, nur wenn eingeschaltet)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    if (!anim || pfadPunkte.length < 2) { setPos(null); return; }
    let stop = false;
    const dauer = 650;
    const start = performance.now();
    const schritt = (jetzt: number) => {
      if (stop) return;
      const t = Math.min(1, (jetzt - start) / dauer);
      const s = t * (pfadPunkte.length - 1);
      const i = Math.min(pfadPunkte.length - 2, Math.floor(s));
      const f = s - i;
      setPos({ x: pfadPunkte[i].x + (pfadPunkte[i + 1].x - pfadPunkte[i].x) * f, y: pfadPunkte[i].y + (pfadPunkte[i + 1].y - pfadPunkte[i].y) * f });
      if (t < 1) requestAnimationFrame(schritt); else setPos(null);
    };
    requestAnimationFrame(schritt);
    return () => { stop = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zaehler, anim]);
  const nael: ReactNode[] = [];
  for (let r = 0; r < R; r++) for (let j = 0; j <= r; j++) {
    const p = bahnPunkt(R, r, j, dx, cx, y0, dy);
    nael.push(<circle key={`${r}-${j}`} cx={p.x} cy={p.y} r="7" className="zl-nagel" />);
  }
  const faecher: ReactNode[] = [];
  for (let k = 0; k <= R; k++) {
    const x = cx + (k - R / 2) * dx;
    faecher.push(
      <g key={k}>
        <rect x={x - dx / 2 + 4} y={fachY} width={dx - 8} height="46" rx="6" className={"zl-fach" + (markiert?.includes(k) ? " markiert" : "")} />
        <text x={x} y={fachY + 31} textAnchor="middle" className="zl-fachname">{fachName(k)}</text>
      </g>,
    );
  }
  return (
    <svg viewBox={`0 0 ${breite} ${hoehe}`} role="img" aria-label={`Kugelbahn mit ${R} Reihen Weichen und ${R + 1} Fächern`}>
      {nael}
      {weichen && reihen.map((pl, r) => (
        <text key={r} x="8" y={y0 + r * dy + 5} className="zl-weiche">{`Reihe ${r + 1}: ${bruchText(pl)} links`}</text>
      ))}
      {faecher}
      {pfadPunkte.length > 0 && <polyline key={zaehler} points={pfadPunkte.map((p) => `${p.x},${p.y}`).join(" ")} className="zl-pfad" />}
      {pos && <circle cx={pos.x} cy={pos.y} r="9" className="zl-kugel" />}
      {!pos && pfadPunkte.length === 0 && <circle cx={cx} cy="18" r="9" className="zl-kugel" />}
    </svg>
  );
}

/** 1/3, 2/3, 1/2 usw. als Text */
function bruchText(p: number): string {
  for (const nenner of [2, 3, 4, 5, 6, 8, 9, 10]) {
    const z = Math.round(p * nenner);
    if (Math.abs(z / nenner - p) < 1e-9) return `${z}/${nenner}`;
  }
  return String(Math.round(p * 100) / 100).replace(".", ",");
}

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

export function Striche({ anzahl }: { anzahl: number }) {
  const gruppen = Math.floor(anzahl / 5);
  const rest = anzahl % 5;
  return (
    <span className="zl-striche" aria-hidden="true">
      {Array.from({ length: gruppen }, (_, i) => <span key={i} className="zl-fuenf">||||</span>)}
      {rest > 0 && <span className="zl-rest">{"|".repeat(rest)}</span>}
    </span>
  );
}

export function Strichliste({ geraet, haeuf }: { geraet: Extract<Geraet, { art: "saeckchen" }>; haeuf: number[] }) {
  const n = haeuf.reduce((a, b) => a + b, 0);
  // Striche in allen Zeilen oder in keiner, sonst sähe eine häufige Farbe nach „nie gezogen“ aus
  const striche = haeuf.every((h) => h <= 40);
  return (
    <table className="zl-liste">
      <caption className="sr-only">Strichliste</caption>
      <tbody>
        {geraet.klassen.map((k, i) => (
          <tr key={k.name}>
            <th scope="row"><span className={"zl-chip " + farbKlasse(k.name)} aria-hidden="true" /> {k.name}</th>
            <td className="zl-striche-zelle">{striche ? <Striche anzahl={haeuf[i]} /> : null}</td>
            <td className="zl-zahl">{haeuf[i]}{n > 0 ? <span className="zl-klein"> von {n}</span> : null}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

interface SaeulenProps {
  geraet: Geraet;
  haeuf: number[];
  /** höchster Wert der Achse (Anteil 0 bis 1) */
  ymax?: number;
  /** Fächer bzw. Klassen hervorheben (Kugelbahn, Säckchen) */
  markiert?: number[];
  /** Stichprobe: Zone [von, bis] hervorheben */
  zone?: [number, number] | null;
  /** Stichprobe: Bereich der Achse [von, bis] */
  bereich?: [number, number];
  /** Säulen mit Anzahlen statt Prozenten beschriften (den Anteil rechnet das Kind selbst) */
  anzahlen?: boolean;
}

export function Saeulen({ geraet, haeuf, ymax = 1, markiert, zone, bereich, anzahlen = false }: SaeulenProps) {
  const n = haeuf.reduce((a, b) => a + b, 0);
  const B = 560, H = 190, links = 50, unten = 34, oben = 16;
  type Saeule = { wert: number; name: string; farbe: string; innen: boolean };
  let saeulen: Saeule[] = [];
  let achsenMax = ymax;
  if (geraet.art === "stichprobe") {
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
    for (let a = von; a <= bis; a += breite) {
      const b = Math.min(bis, a + breite - 1);
      let c = 0;
      for (let k = a; k <= b; k++) c += haeuf[k] ?? 0;
      const innen = !!zone && b >= zone[0] && a <= zone[1];
      saeulen.push({ wert: n > 0 ? c / n : 0, name: breite === 1 ? String(a) : `${a}`, farbe: innen ? "zl-saeule innen" : "zl-saeule", innen });
    }
    achsenMax = Math.max(0.08, ...saeulen.map((s) => s.wert * 1.15));
    achsenMax = Math.ceil(achsenMax * 20) / 20;
  } else {
    saeulen = haeuf.map((c, i) => ({
      wert: n > 0 ? c / n : 0,
      name: geraet.art === "saeckchen" ? geraet.klassen[i].name : fachName(i),
      farbe: geraet.art === "saeckchen" ? "zl-saeule " + farbKlasse(geraet.klassen[i].name) : "zl-saeule" + (markiert?.includes(i) ? " innen" : ""),
      innen: !!markiert?.includes(i),
    }));
    // keine Säule abschneiden: die Achse wächst mit (z. B. wenige Probekugeln)
    achsenMax = Math.max(ymax, ...saeulen.map((s) => s.wert));
  }
  const m = saeulen.length;
  const flaecheB = B - links - 8, flaecheH = H - oben - unten;
  const bw = flaecheB / m;
  const dicht = m > 12;
  const schrittLabel = dicht ? Math.ceil(m / 9) : 1;
  const ticks = anzahlen ? [] : achsenMax > 0.5 ? [0, 0.25, 0.5, 0.75, 1] : [0, achsenMax / 2, achsenMax];
  return (
    <svg viewBox={`0 0 ${B} ${H}`} className="zl-saeulen" role="img" aria-label={anzahlen ? "Säulen der Anzahlen" : "Säulen der relativen Häufigkeit"}>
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
            <rect x={x} y={oben + flaecheH - h} width={w} height={h} rx={dicht ? 1 : 4} className={s.farbe} />
            {!dicht && n > 0 && <text x={x + w / 2} y={oben + flaecheH - h - 5} textAnchor="middle" className="zl-saeulenzahl">{anzahlen ? haeuf[i] : `${Math.round(s.wert * 100)} %`}</text>}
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
  ymax?: number;
  markiert?: number[];
  zone?: [number, number] | null;
  bereich?: [number, number];
  /** Säulen mit Anzahlen statt Prozenten (nur Säckchen) */
  anzahlen?: boolean;
  /** Kugelbahn: Wahrscheinlichkeiten der Weichen am Brett anzeigen */
  weichen?: boolean;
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

export function Zufallslabor({ labor, einheit = ["Versuch", "Versuche"], schritte = [1, 10, 100], ymax, markiert, zone, bereich, weichen = false, gesperrt = false, kopf, auswertung = true, steuerung = true, anzahlen }: LaborAnsicht) {
  const g = labor.geraet;
  return (
    <div className="zl">
      <div className={"zl-bild zl-bild-" + g.art}>
        {g.art === "saeckchen" && <SaeckchenBild geraet={g} letzte={labor.letzte} zaehler={labor.zaehler} />}
        {g.art === "bahn" && <BahnBild reihen={g.reihen} letzte={labor.letzte} zaehler={labor.zaehler} anim={labor.anim} markiert={markiert} weichen={weichen} />}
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
          {g.art === "saeckchen" && <Strichliste geraet={g} haeuf={labor.haeuf} />}
          <Saeulen geraet={g} haeuf={labor.haeuf} ymax={ymax} markiert={markiert} zone={zone} bereich={bereich} anzahlen={anzahlen} />
        </div>
      )}
    </div>
  );
}

/** Zufallszahlen für die Oberfläche (nicht nachvollziehbar nötig) */
export const labZufall: Rnd = Math.random;
