// Schattenlabor als Spiel: Übersicht mit Kapiteln, Level über den ganzen Bildschirm (oben der Auftrag, sonst nur der Tipp-Knopf) und freies Labor.
// Entwurf, nur im Entwicklungsmodus erreichbar (#/dev/schattenlabor, /<Level-id>, /labor). Freigabe und Stand auf dem Server folgen mit dem Eintrag in kurse.ts.
import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowRight, Check, ChevronLeft, FlaskConical, Lamp, Lightbulb, Move, MoveHorizontal, MoveVertical, RotateCw, Box, Eye, Undo2 } from "lucide-react";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import type { LaborWahl } from "./aufbau";
import { KAPITEL, SCHATTEN_LEVEL, achsen, laborGriffe, type Ding, type SchattenLevel, type Werte } from "./level";
import type { Pfeil, Theater } from "./szene";
import "./schattenlabor.css";

const adresse = (id?: string) => `#/dev/schattenlabor${id ? `/${id}` : ""}`;
const SPEICHER = "schattenlabor.entwurf";
const liesStand = (): string[] => { try { const v = JSON.parse(localStorage.getItem(SPEICHER) ?? "[]") as unknown; return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []; } catch { return []; } };

/** **Fachwort** hervorheben, **Fachwort|raum** in der Farbe der Zone */
const Text = ({ children }: { children: string }) => <>{children.split("**").map((t, i) => (i % 2 ? <strong key={i} className={t.includes("|") ? `zone ${t.split("|")[1]}` : undefined}>{t.split("|")[0]}</strong> : <Fragment key={i}>{t}</Fragment>))}</>;

export function SchattenSpiel({ levelId }: { levelId?: string }) {
  const [fertig, setFertig] = useState<readonly string[]>(liesStand);
  const nr = SCHATTEN_LEVEL.findIndex((l) => l.id === levelId), level = SCHATTEN_LEVEL[nr];
  if (levelId === "labor") return <Labor />;
  if (!level) return <Uebersicht fertig={fertig} />;
  const merke = () => setFertig((f) => { const neu = [...new Set([...f, level.id])]; try { localStorage.setItem(SPEICHER, JSON.stringify(neu)); } catch { /* ohne Speicher bis zum Schließen */ } return neu; });
  return <Spiel key={level.id} level={level} nr={nr} onFertig={merke} />;
}

function Uebersicht({ fertig }: { fertig: readonly string[] }) {
  const weiter = SCHATTEN_LEVEL.find((l) => !l.freiwillig && !fertig.includes(l.id));
  const gelernt = SCHATTEN_LEVEL.filter((l) => fertig.includes(l.id));
  let n = 0;
  return (
    <main className="schatten-start">
      <header>
        <h1>Schattenlabor</h1>
        <p>Spiele mit Licht und finde heraus, wie Schatten entstehen.</p>
        <div className="schatten-start-knoepfe">
          {weiter && <a className="schatten-knopf haupt" href={adresse(weiter.id)}>{fertig.length ? "Weiter" : "Los geht’s"} <ArrowRight size={22} aria-hidden="true" /></a>}
          <a className={"schatten-knopf" + (weiter ? "" : " haupt")} href={adresse("labor")}><FlaskConical size={22} aria-hidden="true" /> Freies Labor</a>
        </div>
      </header>
      {KAPITEL.map((k) => (
        <section key={k.id} aria-labelledby={`sk-${k.id}`}>
          <h2 id={`sk-${k.id}`}>{k.titel}</h2>
          <ol>
            {k.level.map((l) => { n++; const f = fertig.includes(l.id); return <li key={l.id}><a href={adresse(l.id)} className={(f ? "fertig" : "") + (weiter === l ? " jetzt" : "")}><span className="nr" aria-hidden="true">{f ? <Check size={22} /> : n}</span><span>{l.titel}{l.freiwillig && <small>freiwillig</small>}{f && <span className="visually-hidden"> (geschafft)</span>}</span></a></li>; })}
          </ol>
        </section>
      ))}
      {gelernt.length > 0 && (
        <section aria-labelledby="sk-heft">
          <h2 id="sk-heft">Dein Forscherheft</h2>
          <ul className="schatten-heft">{gelernt.map((l) => <li key={l.id}><h3>{l.titel}</h3><p><Text>{l.einsicht}</Text></p></li>)}</ul>
        </section>
      )}
    </main>
  );
}

/** Bühne mit three.js; `lade` füllt sie, sobald sie bereit ist */
function useTheater(lade: (t: Theater) => void, rueckrufe: { onEtappe?: (n: number) => void; onGeschafft?: () => void } = {}) {
  const platz = useRef<HTMLDivElement>(null), theater = useRef<Theater | null>(null);
  const [bereit, setBereit] = useState(false), [fehler, setFehler] = useState(false), [anlauf, setAnlauf] = useState(0);
  const [werte, setWerte] = useState<Werte>({}), [pfeile, setPfeile] = useState<Pfeil[] | null>(null), [an, setAn] = useState<readonly boolean[]>([]), [probe, setProbe] = useState(false), [verstellt, setVerstellt] = useState(false);
  const ruf = useRef({ lade, ...rueckrufe });
  ruf.current = { lade, ...rueckrufe };
  useEffect(() => {
    let weg = false;
    import("./szene").then(({ baueTheater }) => {
      if (weg || !platz.current) return;
      theater.current = baueTheater(platz.current, { onWerte: setWerte, onLampen: setAn, onProbe: setProbe, onKamera: setVerstellt, onGriffe: setPfeile, onEtappe: (n) => ruf.current.onEtappe?.(n), onGeschafft: () => ruf.current.onGeschafft?.(), onVerloren: () => setFehler(true) });
      ruf.current.lade(theater.current);
      setBereit(true);
    }).catch((e: unknown) => { console.error(e); if (!weg) setFehler(true); });
    return () => { weg = true; theater.current?.dispose(); theater.current = null; };
  }, [anlauf]);
  const buehne = (
    <>
      <div ref={platz} className="schatten-buehne" />
      {!bereit && !fehler && <div className="schatten-mitte"><Loading /></div>}
      {fehler && <div className="schatten-mitte"><ErrorBox message="Die Bühne konnte nicht geladen werden." onRetry={() => { setFehler(false); setBereit(false); setAnlauf((n) => n + 1); }} /></div>}
      {pfeile?.map((g) => { const klein = g.art === "ring" || g.art === "kippen", Zeichen = g.art === "ring" ? RotateCw : g.art === "kippen" ? MoveVertical : g.art === "flaeche" || g.art === "frei" ? Move : MoveHorizontal; return <span key={g.id} className={"schatten-pfeil" + (g.art === "drehen" || g.art === "frei" ? "" : klein ? " klein" : " daneben")} aria-hidden="true" style={{ left: g.x, top: g.y }}><Zeichen size={klein ? 24 : 36} strokeWidth={2.6} style={{ rotate: `${g.winkel}deg` }} /></span>; })}
      {verstellt && <button type="button" className="schatten-knopf schatten-zurueckblick" onClick={() => theater.current?.schaue()}><Undo2 size={20} aria-hidden="true" /> Kamera zurück</button>}
    </>
  );
  return { theater, bereit, werte, an, probe, buehne };
}

/** Dieselben Griffe für Tastatur und Bildschirmleser; sichtbar, sobald sie den Fokus haben */
function Tasten({ griffe, werte, theater }: { griffe: Pick<SchattenLevel, "griffe">; werte: Werte; theater: { current: Theater | null } }) {
  return (
    <div className="schatten-tasten">
      {achsen(griffe).map((a) => <label key={a.key}>{a.name}<input type="range" min={a.min} max={a.max} step={a.schritt} value={werte[a.key] ?? a.start} onChange={(e) => theater.current?.setze(a.key, Number(e.target.value))} /></label>)}
    </div>
  );
}

/** Lampen einzeln schalten; auf der Bühne geht es auch durch Antippen der Lampe */
function Schalter({ level, an, theater }: { level: SchattenLevel; an: readonly boolean[]; theater: { current: Theater | null } }) {
  return (
    <div className="schatten-schalter" role="group" aria-label="Lampen">
      {level.schalter!.map((s, i) => <button key={s.name} type="button" aria-pressed={!!an[i]} onClick={() => theater.current?.schalte(i)}><i style={{ background: an[i] ? s.farbe : "transparent", borderColor: s.farbe }} />{s.name} {an[i] ? "an" : "aus"}</button>)}
    </div>
  );
}

function Spiel({ level, nr, onFertig }: { level: SchattenLevel; nr: number; onFertig: () => void }) {
  const [etappe, setEtappe] = useState(0), [tipps, setTipps] = useState(0), [geschafft, setGeschafft] = useState(false);
  const karte = useRef<HTMLElement>(null);
  const { theater, bereit, werte, an, probe, buehne } = useTheater((t) => t.ladeLevel(level), { onEtappe: setEtappe, onGeschafft: () => { setGeschafft(true); onFertig(); } });
  useEffect(() => { if (geschafft) karte.current?.focus({ preventScroll: true }); }, [geschafft]);
  const neu = () => { setEtappe(0); setTipps(0); setGeschafft(false); theater.current?.ladeLevel(level); };
  const kapitel = KAPITEL.find((k) => k.level.includes(level))!, folge = SCHATTEN_LEVEL[nr + 1];
  const nebenbild = level.id === "mond" || level.id === "finsternis";
  return (
    <main className="schatten">
      {buehne}
      {nebenbild && bereit && <div className="schatten-nebenbild" aria-hidden="true"><span>Von der Erde aus</span></div>}
      <header className="schatten-kopf">
        <nav className="schatten-punkte" aria-label="Kurs">
          <a className="zurueck" href={adresse()} aria-label="Zur Übersicht"><span><ChevronLeft size={24} aria-hidden="true" /></span></a>
          <span className="schatten-stand">Level {nr + 1}<small>{kapitel.titel}</small></span>
        </nav>
        {!geschafft && (
          <div className="schatten-auftrag" role="status">
            <h1>{level.titel}{level.etappen.length > 1 && <span className="schatten-etappen" aria-label={`Aufgabe ${etappe + 1} von ${level.etappen.length}`}>{level.etappen.map((_, i) => <i key={i} className={i < etappe ? "fertig" : i === etappe ? "jetzt" : ""}>{i < etappe && <Check size={13} strokeWidth={4} />}</i>)}</span>}</h1>
            <p key={etappe}>{level.etappen[etappe]!.auftrag}</p>
          </div>
        )}
      </header>
      {!geschafft && (
        <footer className="schatten-fuss">
          <Tasten griffe={level} werte={werte} theater={theater} />
          {level.schalter && <Schalter level={level} an={an} theater={theater} />}
          <div className="schatten-hilfe">
            {(probe || tipps > 0) && <p role="status">{probe ? level.probe : level.tipps[tipps - 1]}</p>}
            {tipps < level.tipps.length && <button type="button" className="schatten-knopf" onClick={() => setTipps(tipps + 1)}><Lightbulb size={22} aria-hidden="true" /> {tipps ? "Noch ein Tipp" : "Tipp"}</button>}
            {level.probe && <button type="button" className="schatten-knopf haupt" disabled={probe || achsen(level).some((a) => (werte[a.key] ?? a.start) === a.start)} onClick={() => theater.current?.pruefe()}><Lamp size={22} aria-hidden="true" /> Licht an</button>}
          </div>
        </footer>
      )}
      {geschafft && (
        <section ref={karte} tabIndex={-1} className="schatten-karte" aria-labelledby="schatten-jubel">
          <div><h2 id="schatten-jubel">{level.jubel}</h2><p><Text>{level.einsicht}</Text></p>{level.schalter && <p className="schatten-probier">Schalte einzelne Lampen aus. Was ändert sich?</p>}{level.probier && <p className="schatten-probier">{level.probier}</p>}{level.schalter && <Schalter level={level} an={an} theater={theater} />}</div>
          <div className="schatten-karte-knoepfe">
            <button type="button" className="schatten-knopf" onClick={neu}><RotateCw size={20} aria-hidden="true" /> Nochmal</button>
            <a className="schatten-knopf haupt" href={adresse(folge?.id)}>{folge ? "Weiter" : "Fertig"} <ArrowRight size={22} aria-hidden="true" /></a>
          </div>
        </section>
      )}
    </main>
  );
}

const DINGE: { id: Ding; name: string }[] = [{ id: "koerper", name: "Klotz" }, { id: "haus", name: "Haus" }, { id: "kugel", name: "Kugel" }, { id: "dose", name: "Dose" }, { id: "maus", name: "Maus" }, { id: "ballon", name: "Ballon" }, { id: "katze", name: "Gerümpel 1" }, { id: "ente", name: "Gerümpel 2" }];
const BLICKE: { name: string; richtung?: readonly [number, number] }[] = [{ name: "Schräg" }, { name: "Von vorn", richtung: [0, 10] }, { name: "Von links", richtung: [-62, 14] }, { name: "Von rechts", richtung: [62, 14] }, { name: "Von oben", richtung: [0, 78] }];

function Labor() {
  const [wahl, setWahl] = useState<LaborWahl>({ ding: "koerper", lampen: 1, bunt: false, strahlen: false }), [offen, setOffen] = useState<"ding" | "licht" | "blick" | null>(null);
  const { theater, werte, buehne } = useTheater((t) => t.ladeLabor(wahl));
  const aendere = (teil: Partial<LaborWahl>) => { const neu = { ...wahl, ...teil }; setWahl(neu); theater.current?.ladeLabor(neu); };
  const wahlknopf = (name: string, an: boolean | undefined, klick: () => void) => <button key={name} type="button" aria-pressed={an} className={an ? "an" : ""} onClick={klick}>{name}</button>;
  const reiter = (id: "ding" | "licht" | "blick", Zeichen: typeof Box, name: string) => <button type="button" className="schatten-knopf" aria-expanded={offen === id} onClick={() => setOffen(offen === id ? null : id)}><Zeichen size={22} aria-hidden="true" /> {name}</button>;
  return (
    <main className="schatten labor" onKeyDown={(e) => { if (e.key === "Escape") setOffen(null); }}>
      <div onPointerDownCapture={(e) => { if (e.target instanceof HTMLCanvasElement) setOffen(null); }}>{buehne}</div>
      <header className="schatten-kopf">
        <nav className="schatten-punkte" aria-label="Kurs"><a className="zurueck" href={adresse()} aria-label="Zur Übersicht"><span><ChevronLeft size={24} aria-hidden="true" /></span></a><h1 className="schatten-stand">Freies Labor</h1></nav>
      </header>
      <footer className="schatten-leiste">
        <Tasten griffe={{ griffe: laborGriffe(wahl.lampen, wahl.ding) }} werte={werte} theater={theater} />
        {offen && (
          <div className="schatten-fach">
            {offen === "ding" && DINGE.map((d) => wahlknopf(d.name, wahl.ding === d.id, () => aendere({ ding: d.id })))}
            {offen === "licht" && <>{([1, 2, 3] as const).map((n) => wahlknopf(n === 1 ? "1 Lampe" : `${n} Lampen`, wahl.lampen === n, () => aendere({ lampen: n })))}{wahlknopf("Lichterkette", wahl.lampen === 32, () => aendere({ lampen: 32 }))}{wahl.lampen !== 32 && wahlknopf("Bunt", wahl.bunt, () => aendere({ bunt: !wahl.bunt }))}{wahlknopf("Randstrahlen", wahl.strahlen, () => aendere({ strahlen: !wahl.strahlen }))}</>}
            {offen === "blick" && BLICKE.map((b) => wahlknopf(b.name, undefined, () => theater.current?.schaue(b.richtung)))}
          </div>
        )}
        <div className="schatten-reiter">{reiter("ding", Box, DINGE.find((d) => d.id === wahl.ding)!.name)}{reiter("licht", Lamp, "Licht")}{reiter("blick", Eye, "Blick")}</div>
      </footer>
    </main>
  );
}
