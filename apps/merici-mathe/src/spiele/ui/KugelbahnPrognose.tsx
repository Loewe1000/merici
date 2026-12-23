// Spiel „Kugelbahn-Prognose“ (Klasse 8, Kapitel 6): Mit den Pfadregeln vorhersagen, wie viele Kugeln in ein Fach fallen,
// dann einen Fangkorb um die Prognose wählen und dem Kugelregen zusehen. Gewertet wird die Rechnung; der Korb bringt
// Punkte dafür, wie gut der Zufall zur Rechnung passt (enger Korb = mehr Risiko). Logik: ../kugelbahn.ts.
import { useEffect, useMemo, useRef, useState } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { funken, wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, type Runden } from "./runden";
import { bruchVon, fachName, ziehe } from "../zufallslabor";
import {
  BAHN_FEHLER, BAHN_PROBE, BAHN_RUNDEN, POKALE, alleWege, bahnFolge, bahnGeraet, bahnHinweis, bahnOk, erwartet, faecherText, imKorb, koerbe, pokale,
  rechnung, wegRechnung, wegText, type BahnRunde, type Korb,
} from "../kugelbahn";
import { leseBest, merkeBest, useHochzaehlen } from "./zufalls-bestwert";
import "./kugelbahn.css";

export function KugelbahnPrognose({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: BAHN_RUNDEN, fehler: BAHN_FEHLER, onFertig, pause: 150 });
  const [punkte, setPunkte] = useState(0);
  const [abschluss, setAbschluss] = useState(false);
  const bestKey = `kugelbahn-${stufe}`;
  const [rekord] = useState(() => leseBest(bestKey));
  const runden = useMemo(() => bahnFolge(stufe, Math.random), [stufe]);
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  const naechster = POKALE[pokale(punkte)];
  return (
    <div className="kb">
      <RundenKopf r={r} extra={<span className="kb-punkte" aria-label={`${punkte} Punkte`}>Punkte <strong key={punkte}>{punkte}</strong>{naechster && <span className="kb-ziel"> / {naechster.ab}</span>}</span>} />
      {abschluss
        ? <Siegerehrung punkte={punkte} rekord={rekord} bestKey={bestKey} fertig={r.vorbei} onFertig={() => r.richtig("Weiter geht es.")} />
        : <Runde key={r.runde} runde={runde} gold={r.runde === BAHN_RUNDEN - 1} r={r} rekord={r.runde === 0 ? rekord : null} onPunkte={(p) => setPunkte((x) => x + p)} onAbschluss={() => setAbschluss(true)} />}
    </div>
  );
}

function Pokal({ name, ab, da, nr }: { name: string; ab: number; da: boolean; nr: number }) {
  return (
    <figure className={`kb-pokal kb-pokal-${nr}${da ? " da" : ""}`} style={{ animationDelay: `${0.2 + nr * 0.3}s` }}>
      <svg viewBox="0 0 60 66" aria-hidden="true">
        <path d="M14 12 H4 q0 18 16 20 M46 12 H56 q0 18 -16 20" className="kb-pokal-henkel" />
        <path d="M14 6 H46 V24 q0 17 -16 18 q-16 -1 -16 -18 Z" />
        <path d="M26 40 h8 v10 h-8 Z M16 50 h28 v10 h-28 Z" />
      </svg>
      <figcaption><strong>{name}</strong><span>ab {ab}</span></figcaption>
    </figure>
  );
}

/** Ende des Spiels: Punkte zählen hoch, Pokale, eigener Rekord */
function Siegerehrung({ punkte, rekord, bestKey, fertig, onFertig }: { punkte: number; rekord: number | null; bestKey: string; fertig: boolean; onFertig: () => void }) {
  const stand = useHochzaehlen(punkte);
  const n = pokale(punkte);
  const neu = rekord === null || punkte > rekord;
  const da = useRef<HTMLDivElement>(null);
  useEffect(() => { merkeBest(bestKey, punkte); }, [bestKey, punkte]);
  useEffect(() => {
    if (stand !== punkte || !da.current) return;
    klang("fanfare");
    funken(da.current, { anzahl: 30, weite: 140 });
  }, [stand, punkte]);
  return (
    <div className="kb-ehrung">
      <p className="kb-ehrung-titel">Alle {BAHN_RUNDEN} Prognosen stimmen. Deine Korbpunkte:</p>
      <div className="kb-ehrung-zahl" ref={da} aria-label={`${punkte} Punkte`}>{stand}</div>
      <div className="kb-pokale" role="img" aria-label={n === 0 ? "noch kein Pokal" : `Pokal in ${POKALE[n - 1].name}`}>
        {POKALE.map((p, i) => <Pokal key={p.name} name={p.name} ab={p.ab} nr={i} da={i < n} />)}
      </div>
      <p>{n === POKALE.length ? "Alle drei Pokale!" : `Bis ${POKALE[n].name} fehlen ${POKALE[n].ab - punkte} Punkte. Engere Körbe bringen mehr.`}</p>
      <p className={"kb-ehrung-rekord" + (neu ? " neu" : "")}>{neu ? (rekord === null ? "Dein erster Rekord!" : `Neuer Rekord! Vorher waren es ${rekord}.`) : `Dein Rekord: ${rekord} Punkte. Schaffst du mehr?`}</p>
      {!fertig && <button type="button" className="button primary" onClick={onFertig}>Fertig</button>}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Brett-Geometrie
// ---------------------------------------------------------------------------------------------------------------

const B = 520, H = 466;
const MITTE = 260;
const ROHR_OBEN = 300, ROHR_UNTEN = 416;
/** ein volles Rohr = dieser Anteil aller Kugeln (für jede Frage gleich, verrät also nichts) */
const ROHR_VOLL = 0.65;

interface Punkt { x: number; y: number }

function masse(R: number) {
  const dx = R <= 2 ? 150 : 118;
  const dy = R <= 2 ? 90 : 68;
  const y0 = R <= 2 ? 108 : 96;
  /** Weiche der Reihe r, nachdem die Kugel j-mal rechts abgebogen ist */
  const nagel = (r: number, j: number): Punkt => ({ x: MITTE + (j - r / 2) * dx, y: y0 + r * dy });
  const fachX = (k: number) => MITTE + (k - R / 2) * dx;
  return { dx, dy, y0, nagel, fachX, breite: Math.min(96, dx - 20) };
}

/** Punkte eines Weges: Trichter, Weichen, (bei vollem Weg) Öffnung des Rohrs */
function wegPunkte(R: number, pfad: readonly (0 | 1)[]): Punkt[] {
  const m = masse(R);
  const pts: Punkt[] = [{ x: MITTE, y: 48 }, m.nagel(0, 0)];
  let j = 0;
  pfad.forEach((b, r) => {
    j += b;
    pts.push(r + 1 < R ? m.nagel(r + 1, j) : { x: m.fachX(j), y: ROHR_OBEN });
  });
  return pts;
}

const punkteText = (p: Punkt[]) => p.map((q) => `${q.x},${q.y}`).join(" ");

// ---------------------------------------------------------------------------------------------------------------
// Kugelregen
// ---------------------------------------------------------------------------------------------------------------

interface Regenkugel { start: number; pfad: (0 | 1)[]; fach: number; gold: boolean }

const FLUG = 1100;

interface Regen {
  /** gelandete Kugeln je Fach */
  zahl: number[];
  /** Kugeln, die gerade unterwegs sind */
  luft: { x: number; y: number; id: number; gold: boolean }[];
  laeuft: boolean;
  wirf: (k: number, dauer: number, gold?: boolean) => number[];
  abkuerzen: () => void;
}

function useRegen(runde: BahnRunde): Regen {
  const R = runde.reihen.length;
  const [bild, setBild] = useState<{ zahl: number[]; luft: Regen["luft"]; laeuft: boolean }>(() => ({ zahl: new Array(R + 1).fill(0), luft: [], laeuft: false }));
  const s = useRef({ kugeln: [] as Regenkugel[], fertig: new Array(R + 1).fill(0) as number[], uhr: 0, ton: 0, naechste: 0 });

  const male = useRef((jetzt: number) => {
    const z = s.current;
    const luft: Regen["luft"] = [];
    let gelandet = 0;
    const offen: Regenkugel[] = [];
    for (const k of z.kugeln) {
      const t = (jetzt - k.start) / FLUG;
      if (t >= 1) { z.fertig[k.fach]++; gelandet++; continue; }
      offen.push(k);
      if (t < 0) continue;
      const pts = wegPunkte(R, k.pfad);
      pts.push({ x: pts[pts.length - 1].x, y: ROHR_UNTEN - 14 });
      // beschleunigt wie beim Fallen, an jeder Weiche ein kleiner Hüpfer
      const u = t * t * 0.45 + t * 0.55;
      const p = u * (pts.length - 1);
      const i = Math.min(pts.length - 2, Math.floor(p));
      const f = p - i;
      const hupf = i < R ? Math.sin(f * Math.PI) * 14 : 0;
      luft.push({ x: pts[i].x + (pts[i + 1].x - pts[i].x) * f, y: pts[i].y + (pts[i + 1].y - pts[i].y) * f - hupf - 8, id: k.start, gold: k.gold });
    }
    z.kugeln = offen;
    if (gelandet > 0 && jetzt - z.ton > 140) { z.ton = jetzt; klang("plopp"); }
    setBild({ zahl: [...z.fertig], luft, laeuft: offen.length > 0 });
    z.uhr = offen.length > 0 ? requestAnimationFrame(male.current) : 0;
  });
  useEffect(() => () => cancelAnimationFrame(s.current.uhr), []);

  const wirf = (k: number, dauer: number, gold = false) => {
    const g = bahnGeraet(runde);
    const z = s.current;
    const jetzt = performance.now();
    const neu = Array.from({ length: k }, (_, i) => {
      const zug = ziehe(g, Math.random);
      // start ist zugleich die Kennung: jede Kugel bekommt einen eigenen Zeitpunkt
      return { start: jetzt + (k > 1 ? (i / k) * dauer : 0) + (z.naechste++ % 1000) / 1e4, pfad: zug.pfad!, fach: zug.klasse, gold };
    });
    const zahlen = new Array(R + 1).fill(0);
    for (const n of neu) zahlen[n.fach]++;
    if (wenigBewegung()) {
      for (const n of neu) z.fertig[n.fach]++;
      setBild({ zahl: [...z.fertig], luft: [], laeuft: false });
    } else {
      z.kugeln.push(...neu);
      setBild((b) => ({ ...b, laeuft: true }));
      if (!z.uhr) z.uhr = requestAnimationFrame(male.current);
    }
    return zahlen;
  };

  const abkuerzen = () => {
    const z = s.current;
    cancelAnimationFrame(z.uhr);
    z.uhr = 0;
    for (const k of z.kugeln) z.fertig[k.fach]++;
    z.kugeln = [];
    setBild({ zahl: [...z.fertig], luft: [], laeuft: false });
  };

  return { ...bild, wirf, abkuerzen };
}

// ---------------------------------------------------------------------------------------------------------------
// Brett
// ---------------------------------------------------------------------------------------------------------------

interface BrettProps {
  runde: BahnRunde;
  gold: boolean;
  zahl: number[];
  luft: Regen["luft"];
  /** Anzahl der Kugeln, auf die sich die Rohrfüllung bezieht */
  bezug: number;
  /** vom Kind oder von der Auflösung beleuchteter Weg */
  weg: (0 | 1)[];
  onWeg: ((w: (0 | 1)[]) => void) | null;
}

function Brett({ runde, gold, zahl, luft, bezug, weg, onWeg }: BrettProps) {
  const R = runde.reihen.length;
  const m = masse(R);
  const weichen: Punkt[][] = [];
  for (let r = 0; r < R; r++) weichen.push(Array.from({ length: r + 1 }, (_, j) => m.nagel(r, j)));
  const ende = weg.reduce<number>((a, b) => a + b, 0);
  const spitze = weg.length < R ? m.nagel(weg.length, ende) : null;
  return (
    <svg className="kb-brett" viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`Kugelbahn mit ${R} Reihen Weichen und ${R + 1} Fächern. Gefragt: ${faecherText(runde.faecher)}.`}>
      <rect x="0" y="0" width={B} height={H} rx="18" className="kb-holz" />
      <path d="M205 8 H315 L272 44 V58 H248 V44 Z" className="kb-trichter" />
      <text x={MITTE} y="28" textAnchor="middle" className="kb-trichtertext">{gold ? "Gold!" : "Start"}</text>
      {/* Bahnen */}
      <line x1={MITTE} y1="56" x2={MITTE} y2={m.y0} className="kb-bahn" />
      {weichen.map((reihe, r) => reihe.map((p, j) => {
        const links = r + 1 < R ? m.nagel(r + 1, j) : { x: m.fachX(j), y: ROHR_OBEN };
        const rechts = r + 1 < R ? m.nagel(r + 1, j + 1) : { x: m.fachX(j + 1), y: ROHR_OBEN };
        return (
          <g key={`${r}-${j}`}>
            <line x1={p.x} y1={p.y} x2={links.x} y2={links.y} className="kb-bahn" />
            <line x1={p.x} y1={p.y} x2={rechts.x} y2={rechts.y} className="kb-bahn" />
          </g>
        );
      }))}
      {weg.length > 0 && <polyline key={weg.join("")} points={punkteText(wegPunkte(R, weg))} className="kb-weg" pathLength={1} />}
      {/* Weichen mit ihren Wahrscheinlichkeiten */}
      {weichen.map((reihe, r) => reihe.map((p, j) => (
        <g key={`${r}-${j}`}>
          <path d={`M${p.x} ${p.y - 13} L${p.x + 14} ${p.y + 9} L${p.x - 14} ${p.y + 9} Z`} className="kb-weiche" />
          <text x={p.x - 17} y={p.y - 3} textAnchor="end" className="kb-anteil">{bruchVon(runde.reihen[r])}</text>
          <text x={p.x + 17} y={p.y - 3} textAnchor="start" className="kb-anteil">{bruchVon(1 - runde.reihen[r])}</text>
        </g>
      )))}
      {/* Rohre */}
      {Array.from({ length: R + 1 }, (_, k) => {
        const x = m.fachX(k), w = m.breite;
        const gefragt = runde.faecher.includes(k);
        const h = Math.min(1, zahl[k] / (ROHR_VOLL * bezug)) * (ROHR_UNTEN - ROHR_OBEN - 6);
        return (
          <g key={k}>
            <rect x={x - w / 2} y={ROHR_OBEN} width={w} height={ROHR_UNTEN - ROHR_OBEN} rx="10" className={"kb-rohr" + (gefragt ? " gefragt" : "")} />
            <rect x={x - w / 2 + 4} y={ROHR_UNTEN - 3 - h} width={w - 8} height={h} rx="6" className={"kb-fuellung" + (gold ? " gold" : "")} />
            {h > 8 && <rect x={x - w / 2 + 4} y={ROHR_UNTEN - 3 - h} width={w - 8} height={h} rx="6" fill="url(#kb-kugeln)" />}
            {zahl[k] > 0 && <text x={x} y={ROHR_UNTEN - 10 - h < ROHR_OBEN + 22 ? ROHR_OBEN + 24 : ROHR_UNTEN - 10 - h} textAnchor="middle" className="kb-anzahl">{zahl[k]}</text>}
            <rect x={x - 22} y={ROHR_UNTEN + 8} width="44" height="34" rx="8" className={"kb-schild" + (gefragt ? " gefragt" : "")} />
            <text x={x} y={ROHR_UNTEN + 33} textAnchor="middle" className={"kb-fach" + (gefragt ? " gefragt" : "")}>{fachName(k)}</text>
          </g>
        );
      })}
      <defs>
        <pattern id="kb-kugeln" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="7" cy="7" r="5.6" fill="none" stroke="#000" strokeOpacity=".22" strokeWidth="1.2" />
          <circle cx="5" cy="5" r="1.8" fill="#fff" fillOpacity=".55" />
        </pattern>
      </defs>
      {luft.map((k) => <circle key={k.id} cx={k.x} cy={k.y} r="7" className={"kb-kugel" + (k.gold ? " gold" : "")} />)}
      {/* eigenen Weg legen: an der Spitze zwei große Pfeile */}
      {onWeg && spitze && [0, 1].map((b) => {
        const x = spitze.x + (b === 0 ? -40 : 40), y = spitze.y + 28;
        const zug = () => onWeg([...weg, b as 0 | 1]);
        return (
          <g key={b} role="button" tabIndex={0} className="kb-pfeil" aria-label={`Weg legen: ${b === 0 ? "links" : "rechts"} abbiegen`}
            onClick={zug} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); zug(); } }}>
            <circle cx={x} cy={y} r="26" />
            <path d={b === 0 ? `M${x + 7} ${y - 9} L${x - 9} ${y} L${x + 7} ${y + 9} Z` : `M${x - 7} ${y - 9} L${x + 9} ${y} L${x - 7} ${y + 9} Z`} />
          </g>
        );
      })}
    </svg>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Eine Runde
// ---------------------------------------------------------------------------------------------------------------

type Phase = "frage" | "korb" | "regen" | "ergebnis";

function Runde({ runde, gold, r, rekord, onPunkte, onAbschluss }: { runde: BahnRunde; gold: boolean; r: Runden; rekord: number | null; onPunkte: (p: number) => void; onAbschluss: () => void }) {
  const [phase, setPhase] = useState<Phase>("frage");
  const [text, setText] = useState("");
  const [prognose, setPrognose] = useState(0);
  const [korb, setKorb] = useState<Korb | null>(null);
  const [ergebnis, setErgebnis] = useState(0);
  const [proben, setProben] = useState(0);
  const [weg, setWeg] = useState<(0 | 1)[]>([]);
  const [zeigeWeg, setZeigeWeg] = useState(0);
  const [treffer, setTreffer] = useState(false);
  const regen = useRegen(runde);
  const probe = useRegen(runde);
  const messRef = useRef<HTMLDivElement>(null);
  const gesperrt = r.wartet || r.vorbei;
  const ort = faecherText(runde.faecher);
  const wege = useMemo(() => alleWege(runde.reihen).filter((w) => runde.faecher.includes(w.fach)), [runde]);
  const auflosung = phase === "ergebnis" || r.vorbei;
  const inBahn = phase === "regen" || (phase === "ergebnis");
  const aktiv = inBahn ? regen : probe;
  const summe = runde.faecher.reduce((a, k) => a + regen.zahl[k], 0);

  const tippe = (z: string) => setText((t) => (z === "⌫" ? t.slice(0, -1) : (t + z).replace(/^0+(?=\d)/, "").slice(0, 3)));

  const abgeben = () => {
    if (gesperrt || phase !== "frage") return;
    const a = leseZahl(text);
    if (a == null || a < 0 || !Number.isInteger(a)) { r.info("Tippe eine ganze Zahl ein."); return; }
    if (bahnOk(runde, a)) {
      probe.abkuerzen();
      setPrognose(a);
      setWeg([]);
      setPhase("korb");
      r.gut(`Richtig gerechnet. ${rechnung(runde)}. Jetzt kommt der Zufall. Wie nah kommt er an deine ${a}?`);
      return;
    }
    const h = bahnHinweis(runde, a);
    if (h.art === "info") r.info(h.text); else { r.falsch(h.text); setText(""); }
  };

  const starte = (k: Korb) => {
    if (phase !== "korb") return;
    setKorb(k);
    setPhase("regen");
    const zahlen = regen.wirf(runde.n, Math.min(3800, runde.n * 24), gold);
    setErgebnis(runde.faecher.reduce((a, i) => a + zahlen[i], 0));
    r.info(`Es regnet ${runde.n} Kugeln. Bleibt die Anzahl in deinem Korb?`);
  };

  // Ende des Regens: Korb auswerten
  useEffect(() => {
    if (phase !== "regen" || regen.laeuft || !korb) return;
    const t = setTimeout(() => {
      setPhase("ergebnis");
      const diff = Math.abs(ergebnis - prognose);
      const abweichung = diff === 0 ? "genau wie gerechnet" : `${diff} neben der Rechnung`;
      if (imKorb(prognose, ergebnis, korb)) {
        onPunkte(korb.punkte);
        // kein zweites r.gut: die Runde zählt in der Serie nur einmal (für die Rechnung)
        r.info(`Im Korb! Gefallen sind ${ergebnis}, ${abweichung}. Das bringt ${korb.punkte} Punkte.`);
        setTreffer(true);
        if (messRef.current) funken(messRef.current, { anzahl: 20, weite: 100 });
        klang("treffer");
      } else {
        r.info(`Nicht im Korb. Gefallen sind ${ergebnis}, ${abweichung}. Deine Rechnung stimmt trotzdem, der Zufall schwankt.`);
        klang("daneben");
      }
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, regen.laeuft, korb]);

  // Auflösung: die Wege zum gefragten Fach leuchten nacheinander auf
  useEffect(() => {
    if (!auflosung || wenigBewegung()) return;
    const t = setInterval(() => setZeigeWeg((i) => (i + 1) % wege.length), 1400);
    return () => clearInterval(t);
  }, [auflosung, wege.length]);

  const wirfProbe = (k: number) => {
    if (gesperrt || proben + k > BAHN_PROBE) return;
    setProben(proben + k);
    probe.wirf(k, k > 1 ? 1200 : 0);
  };

  const skala = Math.ceil((prognose + 3 * (koerbe(runde)[2].breite / 2) + 4) / 10) * 10;
  const proz = (x: number) => `${Math.max(0, Math.min(100, (x / Math.max(skala, 10)) * 100))}%`;
  const eigenes = weg.length === runde.reihen.length;

  return (
    <>
      <Auftrag angaben={gold ? "Goldene Kugeln: Diese Runde zählt doppelte Punkte." : `Rechne mit den Pfadregeln. An jeder Weiche stehen die Wahrscheinlichkeiten für links und rechts.${rekord !== null ? ` Dein Rekord: ${rekord} Punkte.` : ""}`}>
        Wie viele von {runde.n} Kugeln landen in Fach {ort}?
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="kb-raum">
        <Brett
          runde={runde}
          gold={gold}
          zahl={aktiv.zahl}
          luft={aktiv.luft}
          bezug={inBahn ? runde.n : BAHN_PROBE}
          weg={auflosung ? wege[zeigeWeg % wege.length].pfad : weg}
          onWeg={phase === "frage" && !gesperrt ? setWeg : null}
        />
        <div className="kb-pult">
          {phase === "frage" && !r.vorbei && (
            <>
              <div className="kb-eingabe">
                <label htmlFor="kb-zahl">Meine Prognose</label>
                <input id="kb-zahl" inputMode="none" autoComplete="off" value={text} placeholder="?" disabled={gesperrt}
                  onChange={(e) => setText(e.target.value.replace(/\D/g, "").slice(0, 3))} onKeyDown={(e) => { if (e.key === "Enter") abgeben(); }} />
                <span>Kugeln</span>
              </div>
              <div className="kb-tasten" role="group" aria-label="Zahlentasten">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0"].map((z) => (
                  <button key={z} type="button" className="button" disabled={gesperrt} aria-label={z === "⌫" ? "letzte Ziffer löschen" : z} onClick={() => tippe(z)}>{z}</button>
                ))}
              </div>
              <p className="kb-hilfe">
                {weg.length === 0
                  ? "Tippe die Pfeile im Brett an, um einen Weg zu legen."
                  : <span>Dein Weg: <strong>{wegText(weg)}</strong>{eigenes ? <> führt in Fach <strong>{fachName(weg.reduce<number>((a, b) => a + b, 0))}</strong>.</> : "."}</span>}
                {weg.length > 0 && <button type="button" className="button kb-neu" onClick={() => setWeg([])}>Weg neu</button>}
              </p>
            </>
          )}
          {phase === "korb" && !r.vorbei && (
            <div className="kb-koerbe" role="group" aria-label="Fangkorb wählen">
              <p>Wähle einen Fangkorb um deine <strong>{prognose}</strong>. Je enger, desto mehr Punkte.</p>
              {koerbe(runde, gold).map((k) => (
                <button key={k.id} type="button" className={`button kb-korb kb-korb-${k.id}`} onClick={() => starte(k)}>
                  <span className="kb-korb-name">{k.name}</span>
                  <span>{Math.max(0, prognose - k.breite)} bis {prognose + k.breite} Kugeln</span>
                  <strong>{k.punkte} Punkte</strong>
                </button>
              ))}
            </div>
          )}
          {inBahn && korb && (
            <div className="kb-mess" ref={messRef}>
              <div className="kb-mess-kopf">In Fach {ort}: <strong>{summe}</strong>{treffer && <em className="kb-treffer">Im Korb! +{korb.punkte}</em>}</div>
              <div className="kb-balken" aria-hidden="true">
                <i className="kb-korbzone" style={{ left: proz(prognose - korb.breite), width: `calc(${proz(prognose + korb.breite)} - ${proz(prognose - korb.breite)})` }} />
                <i className={"kb-stand" + (gold ? " gold" : "")} style={{ width: proz(summe) }} />
                <i className="kb-marke" style={{ left: proz(prognose) }} />
              </div>
              <div className="kb-mess-fuss">
                <span>Prognose {prognose}</span>
                <span>Korb {Math.max(0, prognose - korb.breite)} bis {prognose + korb.breite}</span>
              </div>
            </div>
          )}
          {auflosung && (
            <div className="kb-wege">
              <p>Alle Wege nach {ort}:</p>
              <ol>
                {wege.map((w, i) => (
                  <li key={w.pfad.join("")}>
                    <button type="button" aria-pressed={i === zeigeWeg % wege.length} onClick={() => setZeigeWeg(i)}>
                      <span>{wegText(w.pfad)}</span>
                      <span>{wegRechnung(runde.reihen, w.pfad)}</span>
                    </button>
                  </li>
                ))}
              </ol>
              <p className="kb-summe">
                Zusammen:
                <br />
                {wege.length > 1 ? `${wege.map((w) => bruchVon(w.p)).join(" + ")} = ` : ""}{bruchVon(runde.p)}
                <br />
                {runde.n} · {bruchVon(runde.p)} = {erwartet(runde)}
              </p>
            </div>
          )}
        </div>
      </div>
      {phase !== "korb" && !(r.vorbei && phase === "frage") && <Knopfleiste>
        {phase === "frage" && !r.vorbei && (
          <>
            <button type="button" className="button kb-probe" disabled={gesperrt || proben + 1 > BAHN_PROBE} onClick={() => wirfProbe(1)}>1 Probekugel</button>
            <button type="button" className="button kb-probe" disabled={gesperrt || proben + 10 > BAHN_PROBE} onClick={() => wirfProbe(10)}>10 Probekugeln</button>
            <span className="kb-stand-probe">{proben} von {BAHN_PROBE}</span>
            <button type="button" className="button primary" disabled={gesperrt} onClick={abgeben}>Prognose abgeben</button>
          </>
        )}
        {phase === "regen" && <button type="button" className="button" onClick={regen.abkuerzen}>Regen abkürzen</button>}
        {phase === "ergebnis" && !r.vorbei && <button type="button" className="button primary" onClick={() => (gold ? onAbschluss() : r.richtig("Weiter geht es."))}>{gold ? "Zur Siegerehrung" : "Nächste Runde"}</button>}
      </Knopfleiste>}
    </>
  );
}

export function KugelbahnVorschau() {
  const m = [[165, 30], [135, 62], [195, 62]];
  return (
    <svg className="spiel-vorschau kb-vorschau" viewBox="0 0 330 130" role="img" aria-label="Vorschau: Kugelbahn mit Weichen und drei Röhren voller Kugeln">
      <path d="M165 8 L165 30 L135 62 L105 92 M165 30 L195 62 L225 92 M135 62 L165 92 L195 62" className="kb-bahn" />
      {m.map(([x, y]) => <path key={x + "-" + y} d={`M${x} ${y - 9} L${x + 10} ${y + 7} L${x - 10} ${y + 7} Z`} className="kb-weiche" />)}
      {[[105, 10], [165, 24], [225, 13]].map(([x, h]) => (
        <g key={x}>
          <rect x={x - 22} y="92" width="44" height="34" rx="7" className="kb-rohr" />
          <rect x={x - 18} y={123 - h} width="36" height={h} rx="4" className="kb-fuellung" />
        </g>
      ))}
      <circle cx="165" cy="12" r="7" className="kb-kugel" />
      <circle cx="148" cy="42" r="7" className="kb-kugel" />
      <circle cx="213" cy="76" r="7" className="kb-kugel gold" />
    </svg>
  );
}
