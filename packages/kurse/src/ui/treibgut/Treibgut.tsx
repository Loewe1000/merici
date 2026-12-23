/**
 * Treibgut: die Spielseite. Links die Welt in 3D, rechts das Programm des gewählten Roboters (Blöcke, Python oder JavaScript).
 * Regeln und Rechnung liegen in src/treibgut, der Ablauf in spiel.ts; hier steht nur die Oberfläche.
 */
import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ChevronDown, ChevronLeft, FlaskConical, Flag, Grab, Hammer, Library, Lightbulb, Pause, Play, Plus, RotateCw, Sailboat, Square, StepForward, Waves, Waypoints, Wrench } from "lucide-react";
import { apiRequest } from "@app/src/api";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { fromCode } from "../../course/code";
import { programFromWorkspace } from "../../course/blockProgram";
import type { Program } from "../../course/engine";
import { useFigur } from "../../course/useFigur";
import { ausbau, ausbauStand, BAUM, ROBOTER_NAME, type Ausbau } from "../../treibgut/baum";
import { ART } from "../../treibgut/programme";
import { SPRACHEN, spracheName, textsprache, type Sprache } from "../../treibgut/sprachen";
import { pruefeStand, type Spielstand } from "../../treibgut/stand";
import { hat, type Gut, type RoboterId } from "../../treibgut/welt";
import type { BlockEditorHandle } from "../course/BlockEditor";
import Splitter from "../course/Splitter";
import { Button, IconButton, Menu, Segmented, useToast } from "../course/ds";
import { BaumFenster, BibliothekFenster, KlasseFenster, naechstesZiel, NeuFenster, TestFenster, WimpelFenster } from "./Fenster";
import { REITER, roboterDa, Spiel, type KaufAntwort, type Tempo, type TestErgebnis } from "./spiel";
import type { Sicht } from "./szene";
import { AusbauBild, Gueter } from "./Zeichen";
import "./treibgut.css";

const BlockEditor = lazy(() => import("../course/BlockEditor"));
const CodeEditor = lazy(() => import("../course/CodeEditor"));

export default function TreibgutSeite({ onBack, lehrkraft = false }: { onBack: () => void; lehrkraft?: boolean }) {
  const [daten, setDaten] = useState<{ stand: Spielstand | null; revision: number } | null>(null);
  const [fehler, setFehler] = useState("");
  const laden = useCallback(() => {
    setFehler("");
    apiRequest<{ stand: unknown; revision: number }>("GET", "/api/treibgut", undefined, { cache: "no-store" })
      .then((r) => setDaten({ stand: r.stand ? pruefeStand(r.stand) : null, revision: r.revision }))
      .catch((e: Error) => setFehler(e.message));
  }, []);
  useEffect(laden, [laden]);
  if (fehler) return <main className="ui-page ui-page--narrow" id="main"><ErrorBox message={fehler} onRetry={laden} /></main>;
  if (!daten) return <main className="ui-page ui-page--narrow" id="main"><Loading text="Der Fluss lädt …" /></main>;
  return <Seite daten={daten} onBack={onBack} lehrkraft={lehrkraft} />;
}

type Fenster = { art: "baum"; id?: string } | { art: "neu"; id: string } | { art: "bib"; id?: string } | { art: "wimpel" } | { art: "klasse" } | { art: "test"; test: TestErgebnis; kauf?: Extract<KaufAntwort, { art: "pruefung" }> } | null;

function Seite({ daten, onBack, lehrkraft }: { daten: { stand: Spielstand | null; revision: number }; onBack: () => void; lehrkraft: boolean }) {
  const spiel = useMemo(() => new Spiel(daten.stand, daten.revision), [daten]);
  useSyncExternalStore(spiel.abonniere, spiel.lesen);
  const toast = useToast();
  const [fenster, setFenster] = useState<Fenster>(null);
  const [stufen, setStufen] = useState<{ id: string; name: string }[]>([]);
  const [tab, setTab] = useState<"welt" | "programm">("programm");
  const hochkant = useMedia("(max-width: 900px) and (orientation: portrait)");
  const teilung = useRef<{ set: (value: number | null) => void } | null>(null);
  const [anteil, setAnteil] = useState<number | null>(null);
  spiel.meldung = (text, duration) => toast.show({ text, duration });
  spiel.konflikt = () => toast.show({ text: "Du hast in einem anderen Fenster weitergespielt. Hier geht es jetzt mit dem neueren Stand weiter.", duration: 10_000 });
  // Zeigt ein Fenster die Welt nicht mehr, ruht der Fluss: Beim Lesen soll nichts verloren gehen.
  const liefVorher = useRef(true);
  const oeffne = useCallback((f: Fenster) => setFenster((alt) => { if (!alt && f) { liefVorher.current = spiel.laeuft; spiel.setzeLauf(false); } if (alt && !f && liefVorher.current) spiel.setzeLauf(true); return f; }), [spiel]);

  useEffect(() => {
    spiel.beginne();
    const weg = () => { if (document.visibilityState === "hidden") void spiel.speichere(); };
    document.addEventListener("visibilitychange", weg);
    window.addEventListener("pagehide", weg);
    return () => { document.removeEventListener("visibilitychange", weg); window.removeEventListener("pagehide", weg); spiel.ende(); };
  }, [spiel]);
  useEffect(() => { if (lehrkraft) void import("./vorfuehren").then((m) => setStufen(m.STUFEN.map((id) => ({ id, name: m.stufenName(id) })))); }, [lehrkraft]);

  const { werft } = spiel.stand;
  const kaufbar = BAUM.filter((a) => ausbauStand(a, werft.ab, werft.lager) === "kaufbar").length;
  const kaufe = (id: string) => {
    const antwort = spiel.kaufe(id);
    if (antwort.art === "gekauft") oeffne({ art: "neu", id });
    else if (antwort.art === "pruefung") oeffne({ art: "test", test: antwort.test, kauf: antwort });
    else if (antwort.art === "stapellauf") { setFenster(null); setTab("welt"); spiel.feiere(id, () => { spiel.setzeLauf(true); oeffne({ art: "neu", id }); }); }
  };
  const beispiel = (a: Ausbau) => {
    const r = a.roboter ?? (ART[spiel.roboter] === "greifer" ? spiel.roboter : "steg");
    const ziel: RoboterId = a.ast === "werkstatt" ? "werkbank" : a.ast === "kanal" ? "floss" : r;
    spiel.waehle(ziel);
    const neu = spiel.neuesProgramm(ziel, { name: `Beispiel ${a.name}`.slice(0, 40), code: a.beispiel! });
    oeffne(null);
    if (neu) { setTab("programm"); toast.show({ text: "Das Beispiel liegt jetzt als neues Programm im Editor. Dein altes findest du unter „Programme“.", duration: 8000 }); }
  };
  const vorfuehren = async (id: string) => { const m = await import("./vorfuehren"); await spiel.fuehreVor(m.vorfuehrStand(id)); spiel.starteAlle(); };

  return (
    <main className={`tg tg--${tab}`} id="main">
      <header className="tg-kopf">
        <IconButton label="Zurück zu den Kursen" onClick={onBack}><ChevronLeft size={26} aria-hidden="true" /></IconButton>
        <h1>Treibgut</h1>
        <LagerLeiste spiel={spiel} />
        <div className="tg-kopf__knoepfe">
          <Aufteilung hochkant={hochkant} anteil={anteil} onWahl={(n) => teilung.current?.set(n)} />
          <Button variant={kaufbar ? "primary" : "secondary"} onClick={() => oeffne({ art: "baum" })}><Hammer size={20} aria-hidden="true" /> <span>Ausbau</span>{kaufbar > 0 && <span className="tg-zahl" aria-label={`${kaufbar} möglich`}>{kaufbar}</span>}</Button>
          <Button variant="secondary" onClick={() => oeffne({ art: "bib" })}><Library size={20} aria-hidden="true" /> <span>Programme</span></Button>
          <IconButton label="Wimpel" onClick={() => oeffne({ art: "wimpel" })}><Flag size={22} aria-hidden="true" /></IconButton>
          {lehrkraft && <Menu label="Für Lehrkräfte" button="Lehrkraft" buttonClassName="ui-button ui-button--ghost" items={[{ label: "Stand der Klasse", onSelect: () => oeffne({ art: "klasse" }) }, { kind: "separator" }, { kind: "label", label: "Vorführen, ohne zu speichern" }, ...stufen.map((s) => ({ label: s.name, onSelect: () => void vorfuehren(s.id) }))]} />}
        </div>
      </header>
      {spiel.vorfuehrung && <div className="tg-band"><span>Vorführung mit Beispielprogrammen. Nichts davon wird gespeichert.</span><Button variant="secondary" onClick={() => spiel.beendeVorfuehrung()}>Beenden</Button></div>}
      {spiel.speicher === "fehler" && <div className="tg-band ist-fehler"><span>Gerade kann ich nicht speichern. Ich versuche es gleich noch einmal.</span></div>}
      <div className="tg-umschalter"><Segmented label="Ansicht" value={tab} onChange={setTab} options={[{ id: "welt", label: "Fluss" }, { id: "programm", label: "Programm" }]} /></div>
      <div className="tg-mitte">
      <section className="tg-welt" aria-label="Der Fluss">
        <Buehne spiel={spiel} />
        {!spiel.feier && <Auftrag spiel={spiel} onBaum={(id) => oeffne({ art: "baum", id })} />}
        {!spiel.feier && <Steuerung spiel={spiel} />}
      </section>
      <Splitter key={String(hochkant)} orientation={hochkant ? "horizontal" : "vertical"} label="Platz für Fluss und Programm" storageKey={hochkant ? "treibgut.teilung.y" : "treibgut.teilung.x"} minFirst={hochkant ? 150 : 250} minSecond={hochkant ? 300 : 380} low={0.15} high={0.8} handle={teilung} onRatio={setAnteil} />
      <Werkzeug spiel={spiel} onTest={() => oeffne({ art: "test", test: spiel.teste() })} onBib={(id) => oeffne({ art: "bib", id })} />
      </div>
      {fenster?.art === "baum" && <BaumFenster spiel={spiel} start={fenster.id} onKauf={kaufe} onClose={() => oeffne(null)} />}
      {fenster?.art === "neu" && <NeuFenster key={fenster.id} spiel={spiel} id={fenster.id} onClose={() => { spiel.gelesen(fenster.id); oeffne(null); }} onBeispiel={(a) => { spiel.gelesen(a.id); beispiel(a); }} />}
      {fenster?.art === "bib" && <BibliothekFenster spiel={spiel} start={fenster.id} onClose={() => oeffne(null)} />}
      {fenster?.art === "wimpel" && <WimpelFenster spiel={spiel} onClose={() => oeffne(null)} />}
      {fenster?.art === "klasse" && <KlasseFenster onClose={() => oeffne(null)} />}
      {fenster?.art === "test" && <TestFenster test={fenster.test} pruefung={fenster.kauf?.offen} name={fenster.kauf && ausbau(fenster.kauf.id)!.name} onClose={() => oeffne(null)} />}
    </main>
  );
}

function useMedia(frage: string): boolean {
  const mq = useMemo(() => window.matchMedia(frage), [frage]);
  return useSyncExternalStore((f) => { mq.addEventListener("change", f); return () => mq.removeEventListener("change", f); }, () => mq.matches);
}

/** Feste Aufteilungen zum Antippen; dazwischen hilft die Leiste zum Ziehen. Zahl = Anteil der Welt. */
const TEILUNG = [
  { id: "planen", name: "Planen: viel Platz für das Programm", quer: 0.26, hoch: 0.2 },
  { id: "beides", name: "Beides gleich groß", quer: 0.5, hoch: 0.42 },
  { id: "zusehen", name: "Zusehen: viel Platz für den Fluss", quer: 0.68, hoch: 0.62 },
] as const;
function Aufteilung({ hochkant, anteil, onWahl }: { hochkant: boolean; anteil: number | null; onWahl: (n: number) => void }) {
  const wert = (t: (typeof TEILUNG)[number]) => (hochkant ? t.hoch : t.quer);
  const jetzt = anteil ?? wert(TEILUNG[1]);
  const nah = TEILUNG.reduce((a, b) => (Math.abs(wert(b) - jetzt) < Math.abs(wert(a) - jetzt) ? b : a));
  return (
    <div className="tg-teilung" role="group" aria-label="Aufteilung">
      {TEILUNG.map((t) => {
        const n = 3 + wert(t) * (hochkant ? 14 : 20);
        return (
          <button key={t.id} type="button" title={t.name} aria-label={t.name} aria-pressed={nah === t} onClick={() => onWahl(wert(t))}>
            <svg width="26" height="20" viewBox="0 0 26 20" aria-hidden="true">
              {hochkant ? <rect x="2" y={n} width="22" height={18 - n} rx="2" fill="currentColor" /> : <rect x={n} y="2" width={24 - n} height="16" rx="2" fill="currentColor" />}
              <rect x="2" y="2" width="22" height="16" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>
        );
      })}
    </div>
  );
}

function LagerLeiste({ spiel }: { spiel: Spiel }) {
  const { lager, ab } = spiel.stand.werft;
  const da = (Object.keys(lager) as Gut[]).filter((g) => g === "holz" || lager[g] > 0 || (g === "flasche" && ab.kescher !== undefined) || (g === "fass" && ab.haken !== undefined) || (g === "messing" && ab.werkbank !== undefined));
  return <div className="tg-lager" aria-label="Lager"><Gueter alle gut={Object.fromEntries(da.map((g) => [g, lager[g]]))} soll={undefined} /></div>;
}

/** Die 3D-Welt: wird erst nach dem Aufbau der Seite geladen. */
const Buehne = memo(function Buehne({ spiel }: { spiel: Spiel }) {
  const ref = useRef<HTMLDivElement>(null);
  const figur = useFigur();
  const [zustand, setZustand] = useState<"laedt" | "da" | "ohne">("laedt");
  useEffect(() => {
    let weg = false;
    let ende: (() => void) | undefined;
    void import("./szene").then(({ baueSzene }) => {
      if (weg || !ref.current) return;
      const szene = baueSzene(ref.current, figur);
      if (!szene) { setZustand("ohne"); return; }
      spiel.verbinde(szene);
      setZustand("da");
      let bald = 0;
      const beobachter = new ResizeObserver(() => { cancelAnimationFrame(bald); bald = requestAnimationFrame(() => szene.sicht(spiel.sicht, true)); });
      beobachter.observe(ref.current);
      ende = () => { cancelAnimationFrame(bald); beobachter.disconnect(); spiel.verbinde(null); szene.dispose(); };
    }).catch(() => setZustand("ohne"));
    return () => { weg = true; ende?.(); };
  }, [spiel, figur]);
  return <><div className="tg-buehne" ref={ref} />{zustand === "laedt" && <div className="tg-laedt"><Loading text="Der Fluss lädt …" /></div>}{zustand === "ohne" && <p className="tg-laedt">Dein Gerät kann die 3D-Welt gerade nicht zeigen. Deine Programme laufen trotzdem.</p>}</>;
});

const START = {
  auftrag: "Hol sechs Stück Holz aus dem Fluss. Dafür reicht ein einziger Befehl, mehrmals untereinander.",
  tipps: ["Ziehe den Block mit der Zange unter „Start“ und drücke auf „Starten“.", "Ein Block holt ein Stück Holz. Hänge mehrere davon untereinander.", "Mit sechs gleichen Blöcken hast du genug Holz. Danach öffne „Ausbau“."],
};
function Auftrag({ spiel, onBaum }: { spiel: Spiel; onBaum: (id: string) => void }) {
  const { ab, lager } = spiel.stand.werft;
  // Der jüngste Ausbau, der zum gewählten Roboter passt
  const passt = spiel.roboter === "werkbank" ? ["werkstatt"] : spiel.roboter === "floss" ? ["kanal"] : ["fluss", "schiff"];
  const letzter = BAUM.filter((a) => ab[a.id] !== undefined && a.tipps.length > 0 && passt.includes(a.ast)).sort((a, b) => ab[b.id] - ab[a.id] || BAUM.indexOf(b) - BAUM.indexOf(a))[0];
  const { auftrag, tipps } = letzter ?? START;
  const id = letzter?.id ?? "start";
  // Ist die Welt schmal, macht die Karte von selbst Platz. Wer sie öffnet oder schließt, entscheidet bis zum nächsten Wechsel.
  const karte = useRef<HTMLElement>(null);
  const [schmal, setSchmal] = useState(() => window.innerWidth <= 600);
  const [wunsch, setOffen] = useState<boolean | null>(null);
  useEffect(() => {
    const welt = karte.current?.parentElement;
    if (!welt) return;
    const messe = () => setSchmal(welt.clientWidth < 440 || welt.clientHeight < 330);
    const beobachter = new ResizeObserver(messe);
    beobachter.observe(welt);
    return () => beobachter.disconnect();
  }, []);
  useEffect(() => setOffen(null), [schmal]);
  const offen = wunsch ?? !schmal;
  const [tipp, setTipp] = useState<{ id: string; n: number }>({ id, n: 0 });
  const n = tipp.id === id ? tipp.n : 0;
  const ziel = naechstesZiel(ab, lager);
  return (
    <aside ref={karte} className={"tg-auftrag" + (offen ? "" : " ist-zu")}>
      <button type="button" className="tg-auftrag__kopf" aria-expanded={offen} onClick={() => setOffen(!offen)}>{offen ? "Auftrag" : "Auftrag zeigen"}</button>
      {offen && (
        <>
          <p>{auftrag}</p>
          {n > 0 && <ol className="tg-tipps">{tipps.slice(0, n).map((t) => <li key={t}>{t}</li>)}</ol>}
          {n < tipps.length && <button type="button" className="tg-tipp" onClick={() => setTipp({ id, n: n + 1 })}><Lightbulb size={18} aria-hidden="true" /> {n === 0 ? "Tipp" : "Noch ein Tipp"}</button>}
          {ziel && <button type="button" className="tg-ziel" onClick={() => onBaum(ziel.id)}><AusbauBild id={ziel.id} size={22} /><span><strong>{ziel.name}</strong><Gueter gut={lager} soll={ziel.preis} size={18} /></span></button>}
        </>
      )}
    </aside>
  );
}

function Steuerung({ spiel }: { spiel: Spiel }) {
  const w = spiel.stand.werft;
  const tempi: Tempo[] = hat(w, "zeitraffer") ? [1, 4, 16, 64] : [1, 4, 16];
  const sichten: { id: Sicht; name: string; bild: React.ReactNode; da: boolean }[] = [
    { id: "fluss", name: "Fluss", bild: <Waves size={22} aria-hidden="true" />, da: true },
    { id: "werkbank", name: "Werkbank", bild: <Wrench size={22} aria-hidden="true" />, da: hat(w, "werkbank") },
    { id: "kanal", name: "Kanäle", bild: <Waypoints size={22} aria-hidden="true" />, da: hat(w, "floss") },
    { id: "schiff", name: "Schiff", bild: <Sailboat size={22} aria-hidden="true" />, da: true },
  ];
  return (
    <div className="tg-steuer">
      <div className="tg-steuer__gruppe">
        <IconButton label={spiel.laeuft ? "Fluss anhalten" : "Fluss weiterlaufen lassen"} onClick={() => spiel.setzeLauf(!spiel.laeuft)}>{spiel.laeuft ? <Pause size={24} aria-hidden="true" /> : <Play size={24} aria-hidden="true" />}</IconButton>
        <IconButton label="Einen Takt weiter" onClick={() => spiel.schrittWeiter()}><StepForward size={24} aria-hidden="true" /></IconButton>
        <div className="tg-tempo" role="group" aria-label="Tempo">{tempi.map((t) => <button key={t} type="button" aria-pressed={spiel.tempo === t} aria-label={`${t}-faches Tempo`} onClick={() => spiel.setzeTempo(t)}>{t}×</button>)}</div>
        <span className="tg-takt"><span>Takt</span> {w.uhr}</span>
      </div>
      <div className="tg-steuer__gruppe">{sichten.filter((s) => s.da).map((s) => <button key={s.id} type="button" className="tg-sicht" title={s.name} aria-label={`Ansicht ${s.name}`} aria-pressed={spiel.sicht === s.id} onClick={() => spiel.setzeSicht(s.id)}>{s.bild}</button>)}</div>
    </div>
  );
}

// ------------------------------------------------------------------ Programmseite

/** Zeichen der Roboter: die Greifer in der Farbe ihres Krans, sonst wie die Ansicht in der Welt */
const ROBOTER_BILD: Record<RoboterId, React.ReactNode> = {
  steg: <Grab className="ist-rot" size={20} aria-hidden="true" />, steg2: <Grab className="ist-blau" size={20} aria-hidden="true" />,
  werkbank: <Wrench size={20} aria-hidden="true" />, floss: <Waypoints size={20} aria-hidden="true" />,
};

function Werkzeug({ spiel, onTest, onBib }: { spiel: Spiel; onTest: () => void; onBib: (id?: string) => void }) {
  const r = spiel.roboter;
  const p = spiel.programm(r);
  const da = REITER.filter((x) => roboterDa(spiel.stand, x));
  const lauf = spiel.laeufe[r];
  const motor = spiel.betrieb.motoren[r];
  const laeuft = motor?.stand === "laeuft";
  const veraendert = !!lauf && !!p && (lauf.programm !== p.id || lauf.code !== p.code);
  const fehler = spiel.fehler[r];
  const zeigt = !!lauf && !!p && !veraendert && spiel.tempo <= 4 && lauf.sprache === p.sprache ? motor?.aktiv : undefined;
  const abZahl = Object.keys(spiel.stand.werft.ab).length;
  if (!p) return null;
  return (
    <section className="tg-werkzeug" aria-label="Programm">
      <div className="tg-programm-kopf">
      {da.length > 1 && (
        <div className="tg-roboter" role="group" aria-label="Roboter">
          {da.map((x) => {
            const m = spiel.betrieb.motoren[x]?.stand;
            const text = spiel.fehler[x] ? "Fehler" : m === "laeuft" ? "arbeitet" : m === "fertig" ? "fertig" : "ruht";
            return <button key={x} type="button" title={ROBOTER_NAME[x]} aria-pressed={x === r} onClick={() => spiel.waehle(x)}><i className={`tg-licht ist-${spiel.fehler[x] ? "fehler" : (m ?? "aus")}`} aria-hidden="true" />{ROBOTER_BILD[x]}<span className="tg-roboter__name">{ROBOTER_NAME[x]}</span><span className="tg-vorlesen">, {text}</span></button>;
          })}
        </div>
      )}
        <button type="button" className="tg-programmname" onClick={() => onBib(p.id)} title="In der Bibliothek ansehen"><Library size={18} aria-hidden="true" /><span>{p.name}</span></button>
        <IconButton label="Neues Programm" onClick={() => spiel.neuesProgramm(r)}><Plus size={22} aria-hidden="true" /></IconButton>
        <Menu label={`Sprache: ${spracheName(p.sprache)}`} button={<>{spracheName(p.sprache)} <ChevronDown size={18} aria-hidden="true" /></>} buttonClassName="tg-sprache" items={SPRACHEN.map((s) => ({ label: s.label, current: s.id === p.sprache, onSelect: () => spiel.wechsleSprache(p.id, s.id) }))} />
      </div>
      <div className="tg-editor">
        <Editor key={`${p.id}:${p.sprache}:${r}:${abZahl}:${spiel.ladung}`} spiel={spiel} r={r} id={p.id} code={p.code} sprache={p.sprache} aktiv={zeigt} fehlerId={fehler?.nodeId} fehlerZeile={fehler?.zeile} fehlerText={fehler?.text} />
      </div>
      <Meldung spiel={spiel} r={r} />
      <div className="tg-start">
        <Button variant="primary" onClick={() => spiel.starte(r)}>{laeuft ? <RotateCw size={22} aria-hidden="true" /> : <Play size={22} aria-hidden="true" />} {laeuft ? "Neu starten" : "Starten"}</Button>
        {laeuft && <Button variant="secondary" className="tg-knapp" aria-label="Anhalten" title="Anhalten" onClick={() => spiel.halte(r)}><Square size={18} aria-hidden="true" /></Button>}
        {da.length > 1 && !spiel.betrieb.laeuft() && <Button variant="secondary" onClick={() => spiel.starteAlle()}>Alle starten</Button>}
        <Button variant="ghost" className="tg-test" title="Testbecken" onClick={onTest}><FlaskConical size={20} aria-hidden="true" /> <span>Testbecken</span></Button>
        <Ergebnis spiel={spiel} r={r} veraendert={veraendert && laeuft} />
      </div>
    </section>
  );
}

/** Eigene Zeile über den Knöpfen, nur wenn es etwas zu lesen gibt: Fehler oder Ausgaben */
function Meldung({ spiel, r }: { spiel: Spiel; r: RoboterId }) {
  const fehler = spiel.fehler[r];
  const ausgaben = spiel.betrieb.motoren[r]?.ausgaben.slice(-5) ?? [];
  if (fehler) return <div className="tg-meldung ist-fehler" role="alert"><strong>Das klappt noch nicht.</strong> {fehler.text}</div>;
  if (!ausgaben.length) return null;
  return <div className="tg-meldung"><span className="muted">Ausgabe:</span> {ausgaben.map((a, i) => <code key={i}>{Array.isArray(a) ? `[${a.join(", ")}]` : a === true ? "wahr" : a === false ? "falsch" : String(a)}</code>)}</div>;
}

function Ergebnis({ spiel, r, veraendert }: { spiel: Spiel; r: RoboterId; veraendert: boolean }) {
  const e = spiel.ergebnis[r];
  const motor = spiel.betrieb.motoren[r];
  if (spiel.fehler[r] || (!e && !motor)) return null;
  return (
    <div className="tg-ergebnis" aria-live="polite">
      {motor?.stand === "fertig" && <span>Das Programm ist zu Ende.</span>}
      {veraendert && <span className="muted">Es läuft noch die alte Fassung.</span>}
      {e && <span className="tg-zeile"><span>In 100 Takten:</span>{Object.values(e.gut).some((n) => n > 0) ? <Gueter gut={Object.fromEntries(Object.entries(e.gut).map(([g, n]) => [g, Math.max(0, n)]))} size={20} /> : <strong>nichts</strong>}{e.pannen > 0 && <span className="tg-schlecht">{e.pannen} Pannen</span>}</span>}
      {e?.vorher?.werte && <span className="tg-zeile tg-vorher muted"><span>Vorher:</span><Gueter gut={e.vorher.werte} size={18} /></span>}
    </div>
  );
}

const Editor = memo(function Editor({ spiel, r, id, code, sprache, aktiv, fehlerId, fehlerZeile, fehlerText }: { spiel: Spiel; r: RoboterId; id: string; code: string; sprache: Sprache; aktiv?: string; fehlerId?: string; fehlerZeile?: number; fehlerText?: string }) {
  const blocks = sprache === "blocks";
  const task = useMemo(() => spiel.aufgabe(r), [spiel, r]);
  const griff = useRef<BlockEditorHandle>(null);
  const anfang = useRef<{ program: Program; workspace: never | null } | null>(null);
  if (!anfang.current && blocks) {
    let program: Program = [];
    try { program = fromCode(code, "python", task); } catch { /* unfertiger Text: leere Fläche, der Text bleibt in Python */ }
    anfang.current = { program, workspace: (spiel.programm(r)?.bloecke ?? null) as never };
  }
  const [bereit, setBereit] = useState(false);
  useEffect(() => { if (bereit) griff.current?.highlight(aktiv); }, [aktiv, bereit]);
  useEffect(() => { if (bereit) { griff.current?.markError(fehlerId, fehlerText); if (fehlerId) griff.current?.reveal(fehlerId); } }, [fehlerId, fehlerText, bereit]);
  const geaendert = useCallback((ws: unknown) => { try { spiel.ausBloecken(id, programFromWorkspace(ws, { allowLoose: true }), ws); } catch { /* mitten im Ziehen */ } }, [spiel, id]);
  const zeile = aktiv?.startsWith("line:") ? Number(aktiv.slice(5)) : null;
  return (
    <Suspense fallback={<Loading text={blocks ? "Blöcke laden …" : "Editor lädt …"} />}>
      {blocks
        ? <BlockEditor ref={griff} task={task} initial={anfang.current!.program} initialWorkspace={anfang.current!.workspace} allowLoose onChange={() => {}} onWorkspaceChange={geaendert} onReady={setBereit} disabled={false} />
        : <CodeEditor task={task} language={textsprache(sprache)} value={code} disabled={false} activeLine={zeile} errorLine={fehlerZeile ?? null} onChange={(text) => spiel.aendereProgramm(id, { code: text, bloecke: undefined })} />}
    </Suspense>
  );
});
