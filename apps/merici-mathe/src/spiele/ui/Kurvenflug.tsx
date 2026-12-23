// Kurvenflug: Baustein für Spiele mit Funktionsparametern (Logik: ../kurvenflug.ts). Das Kind stellt die Parameter mit
// Plus/Minus-Knöpfen oder im Zahlfeld ein und feuert; die Kurve wird gezeichnet, getroffene Ziele leuchten. Stufe 1 zeigt beim
// Regeln in Runde 1 eine Live-Vorschau, sonst nicht. Kein Ziehen nötig, alle Knöpfe mindestens 44 px.
// Spiele: LaserRaetsel (Kl. 8), ParabelTreffer (Kl. 9), Wellenreiter (Kl. 10), ParameterSchuetze (Kl. 11).
import { useEffect, useMemo, useRef, useState } from "react";
import { Crosshair, Lock, Minus, Plus } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zufall, type Runden } from "./runden";
import {
  STUFEN, baueRunden, bauen, besterPlatz, zielPlaetze, lesePi, piKoeffText, rueckmeldung, schiesse, termTex, wert, xText, zahlText,
  type Ergebnis, type Kasten, type KRunde, type KurvenSpiel, type ParamDef, type Werte,
} from "../kurvenflug";
import "./kurvenflug.css";

// ---------- Zeichnung ----------

const BREITE = 640;
const RAND = { l: 44, r: 18, t: 16, b: 32 };

interface Spur { werte: Werte; nr: number }

/** Wie die Spiele ihren Schuss nennen */
const WORTE: Record<KurvenSpiel, { knopf: string; zahl: string; einmal: string; mehr: (n: number) => string }> = {
  laser: { knopf: "Feuern", zahl: "Schüsse", einmal: "mit einem Schuss", mehr: (n) => `mit ${n} Schüssen` },
  parabel: { knopf: "Werfen", zahl: "Würfe", einmal: "mit einem Wurf", mehr: (n) => `mit ${n} Würfen` },
  welle: { knopf: "Losfliegen", zahl: "Flüge", einmal: "mit einem Flug", mehr: (n) => `mit ${n} Flügen` },
  potenz: { knopf: "Feuern", zahl: "Schüsse", einmal: "mit einem Schuss", mehr: (n) => `mit ${n} Schüssen` },
};

/** Dauer des Fluges in ms, gleich wie die Animation der Linie (kf-flug in kurvenflug.css) */
const FLUGZEIT = 900;
type Punkt = [number, number];

/** Ball oder Gleiter fliegt einmal an der sichtbaren Bahn entlang und bleibt am Ende stehen */
function Flieger({ art, strecken }: { art: "ball" | "gleiter"; strecken: Punkt[][] }) {
  const ref = useRef<SVGGElement>(null);
  const bahn = useRef(strecken);
  useEffect(() => {
    // Weglänge je Punkt; Sprünge zwischen zwei Stücken zählen nicht mit
    const weg: { p: Punkt; l: number; winkel: number }[] = [];
    let l = 0;
    for (const s of bahn.current) s.forEach((p, i) => {
      const vor = s[i - 1] ?? p, nach = s[i + 1] ?? p;
      l += Math.hypot(p[0] - vor[0], p[1] - vor[1]);
      weg.push({ p, l, winkel: (Math.atan2(nach[1] - vor[1], nach[0] - vor[0]) * 180) / Math.PI });
    });
    if (!weg.length) return;
    const setze = (anteil: number) => {
      const q = weg.find((x) => x.l >= anteil * l) ?? weg[weg.length - 1];
      ref.current?.setAttribute("transform", `translate(${q.p[0].toFixed(1)} ${q.p[1].toFixed(1)}) rotate(${q.winkel.toFixed(1)})`);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setze(1); return; }
    let start: number | null = null;
    let bild = 0;
    const lauf = (t: number) => {
      start ??= t;
      const anteil = Math.min(1, (t - start) / FLUGZEIT);
      setze(anteil);
      if (anteil < 1) bild = requestAnimationFrame(lauf);
    };
    setze(0);
    bild = requestAnimationFrame(lauf);
    return () => cancelAnimationFrame(bild);
  }, []);
  if (!strecken.length) return null;
  return (
    <g ref={ref} className="kf-flieger" aria-hidden="true">
      {art === "ball"
        ? <circle r={10} />
        : <path d="M16 0 L-12 -11 L-5 0 L-12 11 Z" />}
    </g>
  );
}

function Plot({ runde, live, loesung, spuren, ergebnis, kompakt }: { runde: KRunde; live?: Werte | null; loesung?: Werte | null; spuren?: Spur[]; ergebnis?: Ergebnis | null; kompakt?: boolean }) {
  const f = runde.fenster;
  const pw = BREITE - RAND.l - RAND.r;
  const sx = pw / (f.x1 - f.x0);
  const ph = f.gleich ? sx * (f.y1 - f.y0) : 330;
  const sy = ph / (f.y1 - f.y0);
  const hoehe = ph + RAND.t + RAND.b;
  const px = (x: number) => RAND.l + (x - f.x0) * sx;
  const py = (y: number) => RAND.t + (f.y1 - y) * sy;
  const klipp = `kf-klipp-${runde.spiel}`;

  const bahn = (w: Werte): string => {
    let d = "";
    let vorher: number | null = null;
    const n = 480;
    for (let i = 0; i <= n; i++) {
      const x = f.x0 + ((f.x1 - f.x0) * i) / n;
      const y = wert(runde, w, x);
      if (!Number.isFinite(y) || Math.abs(y) > 1e3) { vorher = null; continue; }
      const sprung = vorher !== null && Math.abs(y - vorher) > 0.6 * (f.y1 - f.y0);
      d += (vorher === null || sprung ? "M" : "L") + px(x).toFixed(1) + " " + py(y).toFixed(1);
      vorher = y;
    }
    return d;
  };

  // Sichtbare Stücke der Bahn: Linie und Flugobjekt laufen darauf gleich schnell
  const sichtbar = (w: Werte): Punkt[][] => {
    const stuecke: Punkt[][] = [];
    let offen = false;
    const n = 480;
    for (let i = 0; i <= n; i++) {
      const x = f.x0 + ((f.x1 - f.x0) * i) / n;
      const y = wert(runde, w, x);
      if (!Number.isFinite(y) || y < f.y0 - 0.2 || y > f.y1 + 0.2) { offen = false; continue; }
      if (!offen) stuecke.push([]);
      offen = true;
      stuecke[stuecke.length - 1].push([px(x), py(y)]);
    }
    return stuecke;
  };

  const xTicks: number[] = [];
  for (let k = Math.ceil(f.x0 / f.xTeil - 1e-9); k * f.xTeil <= f.x1 + 1e-9; k++) xTicks.push(k * f.xTeil);
  const yTicks: number[] = [];
  for (let k = Math.ceil(f.y0 / f.yTeil - 1e-9); k * f.yTeil <= f.y1 + 1e-9; k++) yTicks.push(k * f.yTeil);
  const nullX = f.x0 <= 0 && f.x1 >= 0;
  const nullY = f.y0 <= 0 && f.y1 >= 0;
  const letzte = spuren && spuren.length ? spuren[spuren.length - 1] : null;
  const ring = Math.max(11, runde.tol * Math.min(sx, sy));
  const stern = runde.spiel === "laser";
  const flug = letzte ? sichtbar(letzte.werte) : [];
  const flieger = runde.spiel === "parabel" ? "ball" : runde.spiel === "welle" ? "gleiter" : null;

  // Beschriftungen so setzen, dass sie sich nicht gegenseitig, keine Ringe, Wände oder Achsenzahlen verdecken
  const rahmen: Kasten = { x: RAND.l, y: RAND.t, w: pw, h: ph };
  const belegt: Kasten[] = [];
  const ringR = ring + (stern ? 3 : 0);
  for (const z of runde.ziele) belegt.push({ x: px(z.x) - ringR, y: py(z.y) - ringR, w: 2 * ringR, h: 2 * ringR });
  for (const w of runde.waende) {
    const von = Math.max(w.von, f.y0), bis = Math.min(w.bis, f.y1);
    belegt.push({ x: px(w.x) - 7, y: py(bis), w: 14, h: py(von) - py(bis) });
  }
  if (!kompakt) {
    for (const x of xTicks) belegt.push({ x: px(x) - 16, y: (nullY ? py(0) : RAND.t + ph) + 3, w: 32, h: 17 });
    for (const y of yTicks) belegt.push({ x: (nullX ? px(0) : RAND.l) - 30, y: py(y) - 8, w: 24, h: 16 });
  }
  const zielTexte = kompakt ? [] : runde.ziele.map((z) => {
    const text = `${z.name}(${xText(runde, z.x)} | ${zahlText(z.y)})`;
    const plaetze = zielPlaetze(px(z.x), py(z.y), ringR, text.length * 9, 19);
    const k = plaetze[besterPlatz(plaetze, belegt, rahmen)];
    belegt.push(k);
    return { text, k };
  });
  const wandTexte = kompakt ? [] : runde.waende.map((w) => {
    const von = Math.max(w.von, f.y0), bis = Math.min(w.bis, f.y1);
    const breit = runde.wandName.length * 9;
    const plaetze = [0.5, 0.75, 0.25, 0.9, 0.1].flatMap((t) => {
      const y = py(bis) + t * (py(von) - py(bis)) - 9;
      return [{ x: px(w.x) + 11, y, w: breit, h: 18 }, { x: px(w.x) - 11 - breit, y, w: breit, h: 18 }];
    });
    const k = plaetze[besterPlatz(plaetze, belegt, rahmen)];
    belegt.push(k);
    return k;
  });

  return (
    <svg viewBox={`0 0 ${BREITE} ${hoehe}`} className={"kf-svg" + (kompakt ? " kompakt" : "")} role="img" aria-label="Koordinatensystem mit Zielen und der geflogenen Kurve">
      <defs><clipPath id={klipp}><rect x={RAND.l} y={RAND.t} width={pw} height={ph} /></clipPath></defs>
      <rect x={RAND.l} y={RAND.t} width={pw} height={ph} className="kf-feld" />
      {xTicks.map((x) => <line key={"gx" + x} x1={px(x)} x2={px(x)} y1={RAND.t} y2={RAND.t + ph} className="kf-gitter" />)}
      {yTicks.map((y) => <line key={"gy" + y} y1={py(y)} y2={py(y)} x1={RAND.l} x2={RAND.l + pw} className="kf-gitter" />)}
      {nullX && <line x1={px(0)} x2={px(0)} y1={RAND.t} y2={RAND.t + ph} className="kf-achse" />}
      {nullY && <line y1={py(0)} y2={py(0)} x1={RAND.l} x2={RAND.l + pw} className="kf-achse" />}
      {!kompakt && xTicks.map((x) => (nullX && Math.abs(x) < 1e-9 ? null : <text key={"tx" + x} x={px(x)} y={(nullY ? py(0) : RAND.t + ph) + 17} textAnchor="middle" className="kf-tick">{f.pi ? xText(runde, x) : zahlText(x)}</text>))}
      {!kompakt && yTicks.map((y) => (nullY && Math.abs(y) < 1e-9 ? null : <text key={"ty" + y} x={(nullX ? px(0) : RAND.l) - 6} y={py(y) + 5} textAnchor="end" className="kf-tick">{zahlText(y)}</text>))}
      <g clipPath={`url(#${klipp})`}>
        {runde.waende.map((w, i) => {
          const getroffen = !!ergebnis?.wandTreffer[i];
          const von = Math.max(w.von, f.y0), bis = Math.min(w.bis, f.y1);
          return <rect key={"w" + i} x={px(w.x) - 6} y={py(bis)} width={12} height={Math.max(2, py(von) - py(bis))} rx={3} className={"kf-wand" + (getroffen ? " getroffen" : "")} />;
        })}
        {spuren?.slice(0, -1).slice(-3).map((s, i, alle) => (
          <path key={"alt" + s.nr} d={bahn(s.werte)} className="kf-bahn alt" style={{ opacity: 0.18 + (0.22 * (i + 1)) / alle.length }} />
        ))}
        {live && <path d={bahn(live)} className="kf-bahn live" />}
        {loesung && <path d={bahn(loesung)} className="kf-bahn loesung" />}
        {letzte && <path key={"flug" + letzte.nr} d={flug.map((s) => "M" + s.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join("L")).join("")} className="kf-bahn flug" pathLength={1} />}
      </g>
      {wandTexte.map((k, i) => <text key={"wt" + i} x={k.x} y={k.y + 14} className="kf-wandtext">{runde.wandName}</text>)}
      {runde.ziele.map((z, i) => {
        const zustand = ergebnis ? (ergebnis.treffer[i] ? " treffer" : " daneben") : "";
        const cx = px(z.x), cy = py(z.y);
        const t = zielTexte[i];
        return (
          <g key={"z" + i} className={"kf-ziel" + zustand}>
            {stern
              ? <polygon points={sternPunkte(cx, cy, ring + 3)} className="kf-form" />
              : <><circle cx={cx} cy={cy} r={ring} className="kf-form" /><circle cx={cx} cy={cy} r={3} className="kf-kern" /></>}
            {t && <text x={t.k.x} y={t.k.y + 15} className="kf-zieltext">{t.text}</text>}
          </g>
        );
      })}
      {letzte && flieger && !kompakt && <Flieger key={"obj" + letzte.nr} art={flieger} strecken={flug} />}
    </svg>
  );
}

function sternPunkte(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const w = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push(`${(cx + rr * Math.cos(w)).toFixed(1)},${(cy + rr * Math.sin(w)).toFixed(1)}`);
  }
  return pts.join(" ");
}

// ---------- Regler ----------

/** Wert zeigen und lesen: Verschiebung c als Vielfaches von π („3π/4“), alles andere als Zahl */
const fmt = (p: ParamDef, v: number) => (p.einheit === "π" ? piKoeffText(v) : zahlText(v));
const lies = (p: ParamDef, t: string) => (p.einheit === "π" ? lesePi(t) : leseZahl(t));


const BESCHREIBUNG: Record<KurvenSpiel, Partial<Record<ParamDef["key"], string>>> = {
  laser: { m: "Steigung", b: "y-Achsenabschnitt" },
  parabel: { a: "Öffnung", d: "Scheitel nach rechts", e: "Scheitel nach oben" },
  welle: { a: "Amplitude", b: "Streckung in x-Richtung", c: "Verschiebung nach rechts, in der Klammer", d: "Mittellinie" },
  potenz: { n: "Hochzahl", a: "Streckung", d: "nach rechts", e: "nach oben" },
};

function begrenzen(p: ParamDef, v: number): number {
  if (p.werte) return p.werte.reduce((best, w) => (Math.abs(w - v) < Math.abs(best - v) ? w : best), p.werte[0]);
  return Math.min(p.max, Math.max(p.min, Math.round(v * 1e6) / 1e6));
}
function schritt(p: ParamDef, v: number, richtung: 1 | -1): number {
  if (p.werte) {
    const i = p.werte.findIndex((w) => Math.abs(w - v) < 1e-9);
    return p.werte[Math.min(p.werte.length - 1, Math.max(0, (i < 0 ? 0 : i) + richtung))];
  }
  return begrenzen(p, Math.round((v + richtung * p.schritt) / p.schritt) * p.schritt);
}

function Regler({ spiel, p, wert: v, text, aus, onText, onWert, onEnter }: {
  spiel: KurvenSpiel; p: ParamDef; wert: number; text: string; aus: boolean;
  onText: (t: string) => void; onWert: (v: number) => void; onEnter: () => void;
}) {
  const beschreibung = BESCHREIBUNG[spiel][p.key];
  if (p.gesperrt) {
    return (
      <div className="kf-regler gesperrt">
        <span className="kf-name">{p.key}</span>
        <span className="kf-beschr">{beschreibung}</span>
        <span className="kf-fest"><Lock size={16} aria-hidden="true" /> {fmt(p, p.start)} <span className="muted">(gesperrt)</span></span>
      </div>
    );
  }
  return (
    <div className="kf-regler">
      <span className="kf-name">{p.key}</span>
      <span className="kf-beschr">{beschreibung}</span>
      <div className="kf-stell">
        <button type="button" className="button kf-knopf" disabled={aus} aria-label={`${p.key} kleiner`} onClick={() => onWert(schritt(p, v, -1))}><Minus size={22} aria-hidden="true" /></button>
        <input
          className="kf-zahl" type="text" inputMode={p.einheit === "π" ? "text" : "decimal"} autoComplete="off" disabled={aus} value={text} aria-label={`Wert für ${p.key}`}
          onChange={(e) => onText(e.target.value)}
          onBlur={() => { const z = lies(p, text); onWert(begrenzen(p, z ?? v)); }}
          onKeyDown={(e) => { if (e.key === "Enter") onEnter(); }}
        />
        <button type="button" className="button kf-knopf" disabled={aus} aria-label={`${p.key} größer`} onClick={() => onWert(schritt(p, v, 1))}><Plus size={22} aria-hidden="true" /></button>
        {!p.werte && p.min < 0 && <button type="button" className="button kf-knopf kf-vz" disabled={aus} aria-label={`Vorzeichen von ${p.key} wechseln`} onClick={() => onWert(begrenzen(p, -v))}>±</button>}
      </div>
    </div>
  );
}

// ---------- Eine Runde ----------

function Flugplatz({ runde, r }: { runde: KRunde; r: Runden }) {
  const start = useMemo(() => Object.fromEntries(runde.params.map((p) => [p.key, p.start])) as Werte, [runde]);
  const [werte, setWerte] = useState<Werte>(start);
  const [texte, setTexte] = useState<Record<string, string>>(() => Object.fromEntries(runde.params.map((p) => [p.key, fmt(p, p.start)])));
  const [spuren, setSpuren] = useState<Spur[]>([]);
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const nr = useRef(0);
  const fehl = useRef(0);
  const freiFehler = useRef(false);
  const worte = WORTE[runde.spiel];

  const setzeWert = (key: string, v: number) => {
    setWerte((w) => ({ ...w, [key]: v }));
    const p = runde.params.find((q) => q.key === key);
    setTexte((t) => ({ ...t, [key]: p ? fmt(p, v) : zahlText(v) }));
  };
  const setzeText = (p: ParamDef, t: string) => {
    setTexte((x) => ({ ...x, [p.key]: t }));
    const z = lies(p, t);
    if (z !== null) setWerte((w) => ({ ...w, [p.key]: begrenzen(p, z) }));
  };

  const aus = r.wartet || r.vorbei;
  const feuern = () => {
    if (aus) return;
    const w: Werte = { ...werte };
    for (const p of runde.params) {
      if (p.gesperrt) continue;
      const z = lies(p, texte[p.key]);
      if (z === null) {
        r.info(p.einheit === "π" ? `Bei ${p.key} fehlt ein Wert wie π/4 oder 3π/4. Tippe ihn ein oder nutze + und −.` : `Bei ${p.key} fehlt eine Zahl. Tippe sie ein oder nutze + und −.`);
        return;
      }
      if (!p.werte && (z < p.min - 1e-9 || z > p.max + 1e-9)) {
        const v = begrenzen(p, z);
        setzeWert(p.key, v);
        r.info(`${p.key} geht nur von ${fmt(p, p.min)} bis ${fmt(p, p.max)}. Ich habe den Wert angepasst, probiere es noch einmal.`);
        return;
      }
      if (p.werte && !p.werte.some((q) => Math.abs(q - z) < 1e-9)) {
        r.info(`${p.key} kann ${p.werte.map((q) => zahlText(q)).join(", ").replace(/, ([^,]*)$/, " oder $1")} sein.`);
        return;
      }
      if (!p.werte && Math.abs((z - p.min) / p.schritt - Math.round((z - p.min) / p.schritt)) > 1e-6) {
        r.info(`${p.key} geht in Schritten von ${fmt(p, p.schritt)}.`);
        return;
      }
      w[p.key] = begrenzen(p, z);
    }
    const e = schiesse(runde, w);
    nr.current += 1;
    setSpuren((s) => [...s, { werte: w, nr: nr.current }]);
    setErgebnis(e);
    if (e.ok) {
      const n = nr.current;
      r.richtig(`Alle Ziele getroffen, ${n === 1 ? worte.einmal : worte.mehr(n)}. $${termTex(runde, w)}$`);
    } else if (!freiFehler.current && e.abweichung.includes(null)) {
      // Nicht definiert an einem Ring: einmal je Runde ohne Herzverlust
      freiFehler.current = true;
      r.info(`${rueckmeldung(runde, e, 1)} Das kostet diesmal kein Herz.`);
    } else {
      fehl.current += 1;
      r.falsch(rueckmeldung(runde, e, fehl.current));
    }
  };

  // Erster Satz = Auftrag, der Rest = Angaben
  const saetze = runde.aufgabe.split(/(?<=\.) (?=[A-ZÄÖÜ])/);
  // Verloren: eine passende Kurve zeigen
  const aufloesung = r.vorbei && ergebnis && !ergebnis.ok ? runde.loesung : null;

  return (
    <div className="kf">
      <RundenKopf r={r} />
      <Auftrag
        angaben={saetze.length > 1 ? <RichText text={saetze.slice(1).join(" ")} /> : undefined}
        kennzahl={<span>{worte.zahl}: <strong>{nr.current}</strong></span>}
      ><RichText text={saetze[0]} /></Auftrag>
      <Rueckmeldung r={r} />
      <div className="kf-bereich">
        <div className="kf-plot sm-brett">
          <Plot runde={runde} live={runde.vorschau && !aufloesung ? werte : null} loesung={aufloesung} spuren={spuren} ergebnis={ergebnis} />
        </div>
        <div className="kf-steuer">
          <div className="kf-term" aria-live="polite"><RichText text={`$${termTex(runde, werte)}$`} /></div>
          {aufloesung && (
            <p className="kf-aufloesung">
              So hätte es zum Beispiel geklappt (grün gestrichelt):<br />
              <RichText text={`$${termTex(runde, aufloesung)}$`} />
            </p>
          )}
          {runde.params.map((p) => (
            <Regler key={p.key} spiel={runde.spiel} p={p} wert={werte[p.key]} text={texte[p.key]} aus={aus}
              onText={(t) => setzeText(p, t)} onWert={(v) => setzeWert(p.key, v)} onEnter={feuern} />
          ))}
        </div>
      </div>
      <Knopfleiste>
        <button type="button" className="button primary" disabled={aus} onClick={feuern}><Crosshair size={22} aria-hidden="true" /> {worte.knopf}</button>
      </Knopfleiste>
    </div>
  );
}

// ---------- Spiel ----------

export function Kurvenflug({ spiel, stufe, onFertig }: SoloProps & { spiel: KurvenSpiel }) {
  const angabe = STUFEN[spiel][stufe];
  const runden = useMemo(() => baueRunden(spiel, stufe, angabe.runden, zufall()), [spiel, stufe, angabe.runden]);
  const r = useRunden({ runden: angabe.runden, fehler: angabe.fehler, onFertig, pause: 2400 });
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  return <Flugplatz key={r.runde} runde={runde} r={r} />;
}

export const LaserRaetsel = (p: SoloProps) => <Kurvenflug spiel="laser" {...p} />;
export const ParabelTreffer = (p: SoloProps) => <Kurvenflug spiel="parabel" {...p} />;
export const Wellenreiter = (p: SoloProps) => <Kurvenflug spiel="welle" {...p} />;
export const ParameterSchuetze = (p: SoloProps) => <Kurvenflug spiel="potenz" {...p} />;

/** Kleine feste Vorschau (Karte in „Aufgaben verteilen“): Ziele und die Lösungskurve */
export function KurvenVorschau({ spiel }: { spiel: KurvenSpiel }) {
  const runde = useMemo(() => bauen(spiel, 2, zufall(11)), [spiel]);
  const loesung = useMemo(() => [{ werte: runde.loesung, nr: 1 }], [runde]);
  const e = useMemo(() => schiesse(runde, runde.loesung), [runde]);
  return <Plot runde={{ ...runde, waende: [] }} spuren={loesung} ergebnis={e} kompakt />;
}

export const LaserVorschau = () => <KurvenVorschau spiel="laser" />;
export const ParabelVorschau = () => <KurvenVorschau spiel="parabel" />;
export const WelleVorschau = () => <KurvenVorschau spiel="welle" />;
export const PotenzVorschau = () => <KurvenVorschau spiel="potenz" />;
