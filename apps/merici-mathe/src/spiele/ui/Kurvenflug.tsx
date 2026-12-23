// Kurvenflug: Baustein für Spiele mit Funktionsparametern (Logik: ../kurvenflug.ts, Flugweg: ../kurvenflug-flug.ts, Szenen:
// ./KurvenSzene.tsx). Das Kind stellt die Parameter mit Plus/Minus-Knöpfen oder im Zahlfeld ein und startet; der Flug läuft,
// erst bei der Ankunft wird gewertet. Stufe 1 zeigt beim Regeln in Runde 1 eine Live-Vorschau, sonst nicht. Kein Ziehen
// nötig, alle Knöpfe mindestens 44 px. Je Runde gibt es bis zu 30 Punkte,
// beim ersten Versuch dazu eine Krone. Unter dem Spielfeld sitzt das Publikum (./KurvenPublikum.tsx).
// Spiele: LaserRaetsel (Kl. 8), ParabelTreffer (Kl. 9), Wellenreiter (Kl. 10), ParameterSchuetze (Kl. 11).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Lock, Minus, Plus, Rocket, Waves, Zap, type LucideIcon } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zufall, type Runden } from "./runden";
import {
  STUFEN, baueRunden, bauen, bonusStelle, bonusTrifft, lesePi, piKoeffText, rueckmeldung, schiesse, termTeile, termTex, wert, xText, zahlText,
  type Bonus, type Ergebnis, type KRunde, type KurvenSpiel, type ParamDef, type Werte,
} from "../kurvenflug";
import { rundenPunkte } from "../kurvenflug-flug";
import { FLUGZEIT, Plot, type Schuss, type Show } from "./KurvenSzene";
import { Publikum, type Gewonnen, type Stimmung } from "./KurvenPublikum";
import "./kurvenflug.css";

/** Wie die Spiele ihren Start nennen */
const WORTE: Record<KurvenSpiel, { knopf: string; zeichen: LucideIcon; zahl: string; mehr: (n: number) => string }> = {
  laser: { knopf: "Feuern", zeichen: Zap, zahl: "Schüsse", mehr: (n) => (n === 1 ? "mit dem ersten Schuss" : `mit ${n} Schüssen`) },
  parabel: { knopf: "Spring!", zeichen: Waves, zahl: "Sprünge", mehr: (n) => (n === 1 ? "mit dem ersten Sprung" : `mit ${n} Sprüngen`) },
  welle: { knopf: "Lossurfen", zeichen: Waves, zahl: "Fahrten", mehr: (n) => (n === 1 ? "bei der ersten Fahrt" : `nach ${n} Fahrten`) },
  potenz: { knopf: "Rakete starten", zeichen: Rocket, zahl: "Starts", mehr: (n) => (n === 1 ? "mit dem ersten Start" : `mit ${n} Starts`) },
};
const BONUS_NAME: Record<KurvenSpiel, string> = { laser: "Bonuskristall", parabel: "Bonusfisch", welle: "Bonusmünze", potenz: "Bonuslaterne" };
const BONUS_PUNKTE = 20;

// Bestwert je Spiel und Stufe, nur auf diesem Gerät
const bestKey = (spiel: KurvenSpiel, stufe: number) => `kurvenflug-best:${spiel}:${stufe}`;
function leseBest(spiel: KurvenSpiel, stufe: number): number {
  try { return Number(localStorage.getItem(bestKey(spiel, stufe))) || 0; } catch { return 0; }
}
function merkeBest(spiel: KurvenSpiel, stufe: number, punkte: number) {
  try { if (punkte > leseBest(spiel, stufe)) localStorage.setItem(bestKey(spiel, stufe), String(punkte)); } catch { /* ohne Speicher kein Bestwert */ }
}

/** Term immer ganz zeigen: erst vor dem letzten Summanden umbrechen, reicht das nicht, kleiner setzen */
function Term({ runde, werte }: { runde: KRunde; werte: Werte }) {
  const ref = useRef<HTMLDivElement>(null);
  const [kern, rest] = termTeile(runde, werte);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let gross = 1.45;
    el.style.fontSize = `${gross}rem`;
    while (el.scrollWidth > el.clientWidth + 1 && gross > 0.9) { gross -= 0.05; el.style.fontSize = `${gross}rem`; }
  });
  return (
    <div className="kf-term" aria-live="polite" ref={ref}>
      <span><RichText text={`$${kern}$`} /></span>
      {rest && <span><RichText text={"${}" + rest + "$"} /></span>}
    </div>
  );
}

/** Was das Publikum nach einem Fehlschuss ruft */
function pech(runde: KRunde, e: Ergebnis): Stimmung {
  if (!e.wandFrei) return "autsch";
  if (e.abweichung.includes(null)) return "oje";
  const ab = e.abweichung[e.treffer.indexOf(false)] ?? 0;
  return Math.abs(ab) <= 3 * runde.tol ? "fast" : ab > 0 ? "hoch" : "tief";
}

// ---------- Regler ----------

/** Wert zeigen und lesen: Verschiebung c als Vielfaches von π („3π/4“), alles andere als Zahl */
const fmt = (p: ParamDef, v: number) => (p.einheit === "π" ? piKoeffText(v) : zahlText(v));
const lies = (p: ParamDef, t: string) => (p.einheit === "π" ? lesePi(t) : leseZahl(t));


const BESCHREIBUNG: Record<KurvenSpiel, Partial<Record<ParamDef["key"], string>>> = {
  laser: { m: "Steigung", b: "y-Achsenabschnitt" },
  parabel: { a: "Öffnung", d: "Scheitel nach rechts", e: "Scheitel nach oben" },
  welle: { a: "Amplitude", b: "bestimmt die Periode", c: "nach rechts (in der Klammer)", d: "Mittellinie" },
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
      <span className="kf-kopf"><span className="kf-name">{p.key}</span> <span className="kf-beschr">{beschreibung}</span></span>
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

function Flugplatz({ runde, r, stufe, best, gewonnen, onGewonnen }: { runde: KRunde; r: Runden; stufe: number; best: number; gewonnen: Gewonnen[]; onGewonnen: (g: Gewonnen) => void }) {
  const punkte = gewonnen.reduce((a, b) => a + b.punkte, 0);
  const stelle = useMemo<Bonus | null>(() => bonusStelle(runde, zufall()), [runde]);
  const [tipp, setTipp] = useState<number | null>(null);
  const [gefangen, setGefangen] = useState(false);
  const [begleiter, setBegleiter] = useState(0);
  const [show, setShow] = useState<Show | null>(null);
  const [stimmung, setStimmung] = useState<Stimmung>("ruhe");
  const start = useMemo(() => Object.fromEntries(runde.params.map((p) => [p.key, p.start])) as Werte, [runde]);
  const [werte, setWerte] = useState<Werte>(start);
  const [texte, setTexte] = useState<Record<string, string>>(() => Object.fromEntries(runde.params.map((p) => [p.key, fmt(p, p.start)])));
  const [spuren, setSpuren] = useState<Schuss[]>([]);
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const [fliegt, setFliegt] = useState(false);
  const nr = useRef(0);
  const fehl = useRef(0);
  const freiFehler = useRef(false);
  const uhr = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (uhr.current) clearTimeout(uhr.current); }, []);
  // gewertet wird erst bei der Ankunft, dann mit dem neuesten Stand
  const stand = useRef(r);
  stand.current = r;
  const worte = WORTE[runde.spiel];
  const Zeichen = worte.zeichen;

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

  const aus = r.wartet || r.vorbei || fliegt || show !== null;
  const setzeBonus = (y: number) => {
    if (aus) return;
    const f = runde.fenster;
    setTipp(Math.min(f.y1, Math.max(f.y0, y)));
    klang("plopp");
  };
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
    const n = nr.current;
    setSpuren((s) => [...s, { werte: w, nr: n }]);
    setErgebnis(e);
    // Serie: ab dem zweiten ersten Versuch in Folge fliegen Freunde mit
    let reihe = 0;
    for (let i = gewonnen.length - 1; i >= 0 && gewonnen[i].erster; i--) reihe++;
    setBegleiter(e.ok && n === 1 ? Math.min(2, reihe) : 0);
    setFliegt(true);
    setStimmung("flug");
    r.info(runde.spiel === "laser" ? "Der Strahl läuft …" : runde.spiel === "parabel" ? "Der Delfin springt …" : runde.spiel === "welle" ? "Die Welle rollt …" : "Die Rakete fliegt …");
    klang("plopp");
    const werten = () => {
      setFliegt(false);
      const r = stand.current;
      if (e.ok) {
        const bonus = !!stelle && tipp !== null && bonusTrifft(runde, w, stelle, tipp);
        const p = rundenPunkte(n) + (bonus ? BONUS_PUNKTE : 0);
        const g: Gewonnen = { punkte: p, erster: n === 1, bonus, ziele: runde.ziele.length };
        setGefangen(bonus);
        setStimmung(n === 1 ? "volltreffer" : "jubel");
        let zusatz = "";
        if (stelle && tipp !== null) {
          const ist = `f(${xText(runde, stelle.x)}) = ${zahlText(Math.round(wert(runde, w, stelle.x) * 100) / 100)}`;
          zusatz = bonus ? ` ${BONUS_NAME[runde.spiel]} geschnappt, ${ist} stimmt!` : ` ${BONUS_NAME[runde.spiel]} verpasst, denn ${ist}.`;
        }
        const text = `${n === 1 ? `Volltreffer! ${p} Punkte und eine Krone.` : `${p} Punkte.`} Alle Ziele getroffen, ${worte.mehr(n)}.${zusatz} $${termTex(runde, w)}$`;
        if (r.runde + 1 >= r.runden) {
          // letzte Runde: erst das Schlussbild, dann das Ergebnis
          const alle = [...gewonnen, g];
          const summe = punkte + p;
          merkeBest(runde.spiel, stufe, summe);
          onGewonnen(g);
          setShow({ runden: r.runden, kronen: alle.filter((q) => q.erster).length, boni: alle.filter((q) => q.bonus).length, punkte: summe, best: Math.max(best, summe), neu: summe > best, ziele: alle.reduce((a, q) => a + q.ziele, 0) });
          r.info(text);
          klang("treffer");
          uhr.current = setTimeout(() => stand.current.richtig(text), wenigBewegung() ? 1500 : 3200);
        } else {
          onGewonnen(g);
          merkeBest(runde.spiel, stufe, punkte + p);
          r.richtig(text);
        }
      } else if (!freiFehler.current && e.abweichung.includes(null)) {
        // Nicht definiert an einem Ziel: einmal je Runde ohne Herzverlust
        freiFehler.current = true;
        setStimmung("oje");
        r.info(`${rueckmeldung(runde, e, 1)} Das kostet diesmal kein Herz.`);
      } else {
        fehl.current += 1;
        setStimmung(pech(runde, e));
        r.falsch(rueckmeldung(runde, e, fehl.current));
      }
    };
    uhr.current = setTimeout(werten, wenigBewegung() ? 0 : FLUGZEIT + 150);
  };

  // Erster Satz = Auftrag, der Rest = Angaben
  const saetze = runde.aufgabe.split(/(?<=\.) (?=[A-ZÄÖÜ])/);
  // Verloren: eine passende Kurve zeigen
  const aufloesung = r.vorbei && ergebnis && !ergebnis.ok ? runde.loesung : null;

  return (
    <div className={"kf kf-" + runde.spiel}>
      <RundenKopf r={r} extra={<span className="kf-punkte">{show ? show.punkte : punkte} Punkte</span>} />
      <div className="kf-auftrag">
        <Auftrag
          angaben={saetze.length > 1 ? <RichText text={saetze.slice(1).join(" ")} /> : undefined}
          kennzahl={<span>{worte.zahl}: <strong>{nr.current}</strong>{best > 0 && <><br />Bestwert: <strong>{best}</strong></>}</span>}
        ><RichText text={saetze[0]} /></Auftrag>
      </div>
      <div className="kf-melde"><Rueckmeldung r={r} /></div>
      <div className="kf-plot sm-brett">
        <Plot runde={runde} werte={werte} live={runde.vorschau && !aufloesung && !fliegt ? werte : null} loesung={aufloesung} spuren={spuren} ergebnis={ergebnis}
          bonus={stelle && { stelle, y: tipp, gefangen }} onBonus={setzeBonus} begleiter={begleiter} show={show}
          gezuendet={runde.spiel === "potenz" ? gewonnen.reduce((a, g) => a + g.ziele + (g.bonus ? 1 : 0), 0) : 0} />
        <Publikum spiel={runde.spiel} runden={r.runden} gewonnen={gewonnen} stimmung={stimmung} schuss={nr.current} />
      </div>
      <div className="kf-steuer">
        <Term runde={runde} werte={werte} />
        {aufloesung && (
          <p className="kf-aufloesung">
            So hätte es zum Beispiel geklappt (grün gestrichelt):<br />
            <RichText text={`$${termTex(runde, aufloesung)}$`} />
          </p>
        )}
        <div className="kf-regler-liste">
          {runde.params.map((p) => (
            <Regler key={p.key} spiel={runde.spiel} p={p} wert={werte[p.key]} text={texte[p.key]} aus={aus}
              onText={(t) => setzeText(p, t)} onWert={(v) => setzeWert(p.key, v)} onEnter={feuern} />
          ))}
        </div>
        {stelle && (
          <div className="kf-bonus">
            <span className="kf-bonus-text">
              <strong>{BONUS_NAME[runde.spiel]}</strong> (+{BONUS_PUNKTE})<br />
              <span className="muted">Wo ist {runde.spiel === "laser" ? "deine Gerade" : "deine Kurve"} bei x{"\u00a0=\u00a0"}{xText(runde, stelle.x)}?</span>
            </span>
            <div className="kf-stell">
              <button type="button" className="button kf-knopf" disabled={aus} aria-label="Bonus tiefer" onClick={() => setzeBonus((tipp ?? stelle.schritt) - stelle.schritt)}><Minus size={22} aria-hidden="true" /></button>
              <output className="kf-bonus-wert" aria-label="Höhe des Bonus">{tipp === null ? "?" : zahlText(tipp)}</output>
              <button type="button" className="button kf-knopf" disabled={aus} aria-label="Bonus höher" onClick={() => setzeBonus((tipp ?? -stelle.schritt) + stelle.schritt)}><Plus size={22} aria-hidden="true" /></button>
            </div>
          </div>
        )}
        <Knopfleiste>
          <button type="button" className="button primary kf-start" disabled={aus} onClick={feuern}><Zeichen size={24} aria-hidden="true" /> {worte.knopf}</button>
        </Knopfleiste>
      </div>
    </div>
  );
}

// ---------- Spiel ----------

export function Kurvenflug({ spiel, stufe, onFertig }: SoloProps & { spiel: KurvenSpiel }) {
  const angabe = STUFEN[spiel][stufe];
  const runden = useMemo(() => baueRunden(spiel, stufe, angabe.runden, zufall()), [spiel, stufe, angabe.runden]);
  const r = useRunden({ runden: angabe.runden, fehler: angabe.fehler, onFertig, pause: 2600 });
  const [gewonnen, setGewonnen] = useState<Gewonnen[]>([]);
  // Bestwert vor diesem Durchgang
  const [best] = useState(() => leseBest(spiel, stufe));
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  return <Flugplatz key={r.runde} runde={runde} r={r} stufe={stufe} best={best} gewonnen={gewonnen} onGewonnen={(neu) => setGewonnen((g) => [...g, neu])} />;
}

export const LaserRaetsel = (p: SoloProps) => <Kurvenflug spiel="laser" {...p} />;
export const ParabelTreffer = (p: SoloProps) => <Kurvenflug spiel="parabel" {...p} />;
export const Wellenreiter = (p: SoloProps) => <Kurvenflug spiel="welle" {...p} />;
export const ParameterSchuetze = (p: SoloProps) => <Kurvenflug spiel="potenz" {...p} />;

/** Kleine feste Vorschau (Startbild und „Aufgaben verteilen“): Szene mit Zielen und passendem Flug */
export function KurvenVorschau({ spiel }: { spiel: KurvenSpiel }) {
  const runde = useMemo(() => bauen(spiel, 2, zufall(11)), [spiel]);
  const loesung = useMemo(() => [{ werte: runde.loesung, nr: 1 }], [runde]);
  const e = useMemo(() => schiesse(runde, runde.loesung), [runde]);
  return <div className="kf-vorschau"><Plot runde={runde} werte={runde.loesung} spuren={loesung} ergebnis={e} kompakt /></div>;
}

export const LaserVorschau = () => <KurvenVorschau spiel="laser" />;
export const ParabelVorschau = () => <KurvenVorschau spiel="parabel" />;
export const WelleVorschau = () => <KurvenVorschau spiel="welle" />;
export const PotenzVorschau = () => <KurvenVorschau spiel="potenz" />;
