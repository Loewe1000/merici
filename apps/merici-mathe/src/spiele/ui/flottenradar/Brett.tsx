// Flottenradar: 3D-Brett für Schiffe versenken (Regeln und Partie bleiben wie beim alten SchiffeBrett, das ohne WebGL
// einspringt). Links das Meer (Gegnermeer oder eigenes), rechts Meldung, Kartenumschalter und die Koordinaten zum Zielen.
// Geschossen wird mit (x | y); den Schuss des Gegners sucht das Kind auf dem eigenen Meer und tippt den Punkt an.
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Buehne3D } from "@schule/luecken/src/ui/spiele3d";
import { SchiffeBrett } from "@schule/kern/src/ui/spiele/SchiffeBrett";
import type { Partie } from "@schule/kern/src/ui/spiele/partie";
import { useGefuehl } from "@schule/kern/src/ui/spiele/gefuehl/kontext";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { flotteFehler, punktText, zufallsFlotte, type Pt, type SchiffeStand, type SchiffeZug, type Schuss } from "@schule/kern/src/spiele/schiffe";
import { anderer } from "@schule/kern/src/spiele/types";
import { ergebnisText, fehltippText, gedreht, gitterpunkt, insMeer, konflikte, schiffAn, serie, versetzt } from "../../flottenradar";
import type { MeerDaten, SchiffDaten } from "./meerSzene";
import "./flottenradar.css";

const szene = () => import("./meerSzene");
type Meer = "eigen" | "gegner";
type P = Partie<SchiffeStand, SchiffeZug>;

export function FlottenradarBrett({ partie }: { partie: P }) {
  const [kein3D, setKein3D] = useState(false);
  if (kein3D) return <SchiffeBrett partie={partie} />;
  const meine = partie.stand.flotte[partie.sitz];
  return meine
    ? <Gefecht partie={partie} meine={meine} onKein3D={() => setKein3D(true)} />
    : <Aufstellen partie={partie} onKein3D={() => setKein3D(true)} />;
}

/** daten nur bei echter Änderung neu (die Partie liefert bei jedem Zeichnen neue Objekte) */
function useStabil<T>(wert: T): T {
  const key = JSON.stringify(wert);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => wert, [key]);
}

function See({ partie, daten, onKein3D, onPunkt, children }: {
  partie: P; daten: MeerDaten; onKein3D: () => void; onPunkt?: (p: Pt) => void; children?: ReactNode;
}) {
  return (
    <div className="fr-see">
      <Buehne3D<MeerDaten> szene={szene} daten={daten} welt="meer" drehen="nein" zoom={false} hoehe="var(--fr-hoehe)" onKein3D={onKein3D}
        label={`${daten.meer === "eigen" ? "Dein Meer" : "Meer des Gegners"} als Koordinatensystem von −${daten.g} bis ${daten.g}`}
        ersatz={<SchiffeBrett partie={partie} />}
        onTipp={(t) => {
          const p = t.boden && gitterpunkt(t.boden.x, -t.boden.z, daten.g);
          if (p) onPunkt?.(p);
        }}>
        {children}
      </Buehne3D>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Aufstellen: Schiff antippen, freien Punkt antippen versetzt es, nochmal antippen dreht es

function Aufstellen({ partie, onKein3D }: { partie: P; onKein3D: () => void }) {
  const { stand } = partie;
  const g = stand.g;
  const [flotte, setFlotte] = useState<Pt[][]>(() => zufallsFlotte(stand, Math.random));
  const [wahl, setWahl] = useState<number | null>(null);
  const [oben, setOben] = useState(false);
  const [sendet, setSendet] = useState(false);
  const [meldung, setMeldung] = useState<string | null>(null);
  const fehler = flotteFehler(stand, flotte);
  const beruehrt = konflikte(flotte);

  const finde = useRef<((x: number, y: number) => Pt | null) | null>(null);
  const zug = useRef<{ x: number; y: number; start: Pt; i: number; original: Pt[]; bewegt: boolean; warGewaehlt: boolean } | null>(null);

  const aendere = (i: number, schiff: Pt[]) => { setMeldung(null); setFlotte((f) => f.map((s, k) => (k === i ? schiff : s))); };
  const drehen = (i: number) => { klang("plopp"); aendere(i, gedreht(flotte[i], stand.schraeg, g)); };

  // Ziehen: Schiff festhalten und schieben. Kurz tippen: wählen, freien Punkt antippen versetzt, nochmal antippen dreht.
  const runter = (e: ReactPointerEvent) => {
    zug.current = null;
    if (!(e.target instanceof HTMLCanvasElement) || !e.isPrimary) return;
    const p = finde.current?.(e.clientX, e.clientY);
    if (!p) return;
    const i = schiffAn(flotte, p);
    zug.current = { x: e.clientX, y: e.clientY, start: p, i, original: flotte[i] ?? [], bewegt: false, warGewaehlt: wahl === i };
    if (i >= 0) { setWahl(i); e.currentTarget.setPointerCapture?.(e.pointerId); }
  };
  const ziehen = (e: ReactPointerEvent) => {
    const z = zug.current;
    if (!z || (!z.bewegt && Math.hypot(e.clientX - z.x, e.clientY - z.y) < 12)) return;
    z.bewegt = true;
    const p = z.i >= 0 && finde.current?.(e.clientX, e.clientY);
    if (p) aendere(z.i, insMeer(z.original.map((q) => [q[0] + p[0] - z.start[0], q[1] + p[1] - z.start[1]] as Pt), g));
  };
  const hoch = () => {
    const z = zug.current;
    zug.current = null;
    if (!z) return;
    if (z.bewegt) { if (z.i >= 0) klang("plopp"); return; }
    if (z.i >= 0) { if (z.warGewaehlt) drehen(z.i); else klang("plopp"); }
    else if (wahl !== null) { klang("plopp"); aendere(wahl, versetzt(flotte[wahl], z.start, g)); }
  };
  const sucher = useCallback((f: (x: number, y: number) => Pt | null) => { finde.current = f; }, []);
  const daten = useStabil<MeerDaten>({
    meer: "eigen", g, oben, fehltipp: null, markiert: null, schuesse: [], sucher,
    schiffe: flotte.map((pts, i) => ({ pts, gewaehlt: wahl === i, konflikt: beruehrt.has(i) })),
  });
  const fertig = async () => {
    setSendet(true);
    const f = await partie.zug({ t: "flotte", schiffe: flotte });
    setSendet(false);
    setMeldung(f);
  };
  const text = meldung ?? fehler ?? (wahl === null
    ? "Zieh die Schiffe an ihren Platz."
    : "Zieh das Schiff oder tippe einen freien Punkt an. Nochmal tippen dreht es.");

  return (
    <div className="spiel-schiffe fr">
      <div className="fr-ziehen" onPointerDown={runter} onPointerMove={ziehen} onPointerUp={hoch} onPointerCancel={() => { zug.current = null; }}>
        <See partie={partie} daten={daten} onKein3D={onKein3D}>
          <AnsichtKnopf oben={oben} onWechsel={setOben} />
        </See>
      </div>
      <div className="fr-seite">
        <h2 className="fr-titel">Stell deine Flotte auf</h2>
        <p className={"spiel-status " + (meldung || fehler ? "falsch" : "info")} role="status" aria-live="polite">{text}</p>
        <div className="fr-knoepfe">
          <button type="button" className="button" disabled={wahl === null} onClick={() => wahl !== null && drehen(wahl)}>⟳ Drehen</button>
          <button type="button" className="button" onClick={() => { setFlotte(zufallsFlotte(stand, Math.random)); setWahl(null); setMeldung(null); klang("plopp"); }}>Zufällig verteilen</button>
        </div>
        <button type="button" className="button primary fr-gross" disabled={sendet || !!fehler} onClick={() => void fertig()}>Flotte fertig</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Gefecht

function Gefecht({ partie, meine, onKein3D }: { partie: P; meine: Pt[][]; onKein3D: () => void }) {
  const { stand, sitz, amZug, sieger, gegner } = partie;
  const { melde } = useGefuehl();
  const fremde = stand.schuesse[anderer(sitz)];
  const eigene = stand.schuesse[sitz];
  // so viele Schüsse des Gegners sind auf dem eigenen Meer schon gefunden (nach Neuladen: alle bis auf den letzten)
  const [gefunden, setGefunden] = useState(() => Math.max(0, fremde.length - 1));
  const [fehltipps, setFehltipps] = useState<{ anzahl: number; p: Pt | null }>({ anzahl: 0, p: null });
  const [meldung, setMeldung] = useState<string | null>(null);
  const [x, setX] = useState<number | null>(null);
  const [y, setY] = useState<number | null>(null);
  const [sendet, setSendet] = useState(false);
  const [meer, setMeer] = useState<Meer>("gegner");
  const [oben, setOben] = useState(false);
  const uhr = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toene = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => { if (uhr.current) clearTimeout(uhr.current); toene.current.forEach(clearTimeout); }, []);
  // erst wenn die Granate eingeschlagen ist, zählen Meldung, Seekarten und Punktestand den Schuss mit
  const [gelandet, setGelandet] = useState(eigene.length);
  const [gelandetFremd, setGelandetFremd] = useState(gefunden);
  const flug = eigene.length > gelandet || gefunden > gelandetFremd;
  const [sinkt, setSinkt] = useState(false);
  const [ruf, setRuf] = useState<{ text: string; art: "treffer" | "daneben" | "schade"; nr: number } | null>(null);
  const [abgelesen, setAbgelesen] = useState({ erste: 0, alle: 0 });
  const [wartet, setWartet] = useState<Meer | null>(null);

  const suchen: Schuss | null = fremde.length > gefunden && sieger === null ? fremde[fremde.length - 1] : null;
  const gegnerFlotte = stand.flotte[anderer(sitz)];
  const gegnerBereit = !!gegnerFlotte;
  const ichDran = amZug === sitz && !sendet;

  /** Meer nach einer Pause wechseln (ein neuer Wunsch ersetzt den alten); „Weiter“ überspringt die Pause */
  const gleich = useCallback((ziel: Meer, ms: number) => {
    if (uhr.current) clearTimeout(uhr.current);
    setWartet(ziel);
    uhr.current = setTimeout(() => { setWartet(null); setMeer(ziel); }, ms);
  }, []);
  const wechsle = (ziel: Meer) => { if (uhr.current) clearTimeout(uhr.current); setWartet(null); setMeer(ziel); };

  const rufe = (text: string, art: "treffer" | "daneben" | "schade") => {
    setRuf((r) => ({ text, art, nr: (r?.nr ?? 0) + 1 }));
  };
  useEffect(() => {
    if (!ruf) return;
    const t = setTimeout(() => setRuf(null), 1500);
    return () => clearTimeout(t);
  }, [ruf]);
  const einschlag = (s: Schuss, meiner: boolean, reihe: number) => {
    klang(s.treffer ? "treffer" : "daneben");
    if (s.versenkt) toene.current.push(setTimeout(() => klang("fanfare"), 450));
    if (meiner) rufe(s.versenkt ? "Versenkt!" : !s.treffer ? "Daneben" : reihe > 1 ? `${reihe} Treffer in Folge!` : "Treffer!", s.treffer ? "treffer" : "daneben");
    else rufe(s.versenkt ? "Dein Schiff sinkt!" : s.treffer ? "Getroffen!" : "Daneben!", s.treffer ? "schade" : "daneben");
  };
  /** Flugzeit abwarten, dann den Schuss zählen; bei versenkt läuft danach noch das Sinken */
  const lande = (s: Schuss, fertig: () => void) => {
    const still = wenigBewegung();
    setSinkt(!still);
    const t = setTimeout(() => {
      fertig();
      toene.current.push(setTimeout(() => setSinkt(false), s.versenkt ? 1400 : 250));
    }, still ? 0 : 820);
    return () => clearTimeout(t);
  };
  useEffect(() => {
    if (eigene.length <= gelandet) return;
    return lande(eigene[eigene.length - 1], () => { setGelandet(eigene.length); einschlag(eigene[eigene.length - 1], true, serie(eigene)); });
  }, [eigene.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (gefunden <= gelandetFremd) return;
    const s = fremde[gefunden - 1];
    return lande(s, () => {
      setGelandetFremd(gefunden);
      einschlag(s, false, 0);
      if (amZug === sitz && sieger === null) gleich("gegner", s.versenkt ? 1700 : 1100);
    });
  }, [gefunden]); // eslint-disable-line react-hooks/exhaustive-deps

  // Der Gegner hat geschossen: erst den eigenen Einschlag ansehen, dann aufs eigene Meer
  useEffect(() => { if (suchen && !flug) gleich("eigen", eigene[eigene.length - 1]?.versenkt ? 1700 : 1000); }, [!!suchen, fremde.length, flug]); // eslint-disable-line react-hooks/exhaustive-deps
  // letzter Schuss des Gegners entscheidet: auf dem eigenen Meer einschlagen lassen
  useEffect(() => {
    if (sieger === null || sieger === sitz || gefunden >= fremde.length) return;
    wechsle("eigen");
    setSinkt(!wenigBewegung());
    const t = setTimeout(() => setGefunden(fremde.length), 200);
    return () => clearTimeout(t);
  }, [sieger]); // eslint-disable-line react-hooks/exhaustive-deps

  const schiessen = async () => {
    if (x === null || y === null) return;
    wechsle("gegner");
    setRuf(null);
    setSendet(true);
    const fehler = await partie.zug({ t: "schuss", x, y });
    setSendet(false);
    setMeldung(fehler);
    if (!fehler) { setX(null); setY(null); }
    else melde("daneben");
  };

  const tippeEigenes = (p: Pt) => {
    if (!suchen || flug) return;
    if (p[0] === suchen.x && p[1] === suchen.y) {
      wechsle("eigen");
      setAbgelesen((a) => ({ erste: a.erste + (fehltipps.anzahl ? 0 : 1), alle: a.alle + 1 }));
      setGefunden(fremde.length);
      setFehltipps({ anzahl: 0, p: null });
      setMeldung(null);
      return;
    }
    const n = fehltipps.anzahl + 1;
    setFehltipps({ anzahl: n, p });
    setMeldung(fehltippText(p, [suchen.x, suchen.y], n));
    melde("daneben");
  };

  const sichtbareFremde = fremde.slice(0, gefunden);
  const versenktDurch = (pts: Pt[], schuesse: Schuss[]) => pts.every((p) => schuesse.some((t) => t.treffer && t.x === p[0] && t.y === p[1]));
  const eigeneSchiffe: SchiffDaten[] = meine.map((pts) => ({ pts, versenkt: versenktDurch(pts, sichtbareFremde) }));
  // vom Gegner sehen wir nur versenkte Schiffe (am Ende alle)
  const gegnerSchiffe: SchiffDaten[] = (gegnerFlotte ?? []).map((pts) => ({ pts, versenkt: versenktDurch(pts, eigene) }));

  const daten = useStabil<MeerDaten>(meer === "eigen"
    ? { meer, g: stand.g, oben, schiffe: eigeneSchiffe, schuesse: sichtbareFremde, fehltipp: suchen ? fehltipps.p : null, markiert: suchen && fehltipps.anzahl >= 3 ? [suchen.x, suchen.y] : null }
    : { meer, g: stand.g, oben, schiffe: gegnerSchiffe, schuesse: eigene, fehltipp: null, markiert: null });

  const gegnerMeer = gegner === "die App" ? "Meer der App" : `Meer von ${gegner}`;
  const Gegner = gegner.charAt(0).toUpperCase() + gegner.slice(1);
  // Anzeige: nur was schon eingeschlagen ist
  const meineDa = eigene.slice(0, gelandet);
  const fremdeDa = fremde.slice(0, gelandetFremd);
  const ende = sieger !== null && !flug && (sieger === sitz || gelandetFremd >= fremde.length);
  const letzter = meineDa[meineDa.length - 1];
  const vorweg = letzter && sieger === null && (suchen || amZug !== sitz) ? ergebnisText(letzter) + " " : "";
  const nah = letzter?.treffer && !letzter.versenkt ? "Such direkt daneben weiter. " : "";
  const status: { art: string; text: string } = flug || (sieger !== null && !ende)
    ? { art: "info", text: "Die Granate fliegt …" }
    : sieger !== null
      ? (sieger === sitz ? { art: "gut", text: "Gewonnen! Du hast alle Schiffe versenkt." } : { art: "info", text: `${Gegner} hat alle deine Schiffe versenkt.` })
      : meldung ? { art: "falsch", text: meldung }
        : !gegnerBereit ? { art: "info", text: `Warte, bis ${gegner} die Flotte aufgestellt hat …` }
          : suchen ? { art: "dran", text: `${vorweg}${Gegner} schießt auf ${punktText(suchen.x, suchen.y)}. Tippe den Punkt auf deinem Meer an.` }
            : amZug === sitz ? { art: letzter?.treffer ? "gut" : "dran", text: `${letzter ? ergebnisText(letzter) + " " : ""}${nah}Du bist dran. Wohin schießt du?` }
              : { art: "info", text: `${vorweg}${Gegner} zielt …` };

  const felder = stand.laengen.reduce((n, l) => n + l, 0);
  const treffer = (s: Schuss[]) => s.filter((t) => t.treffer).length;
  const karte = (flotte: Pt[][], s: Schuss[]) => {
    const schiffe = flotte.map((pts) => ({ pts, versenkt: versenktDurch(pts, s) }));
    return { schiffe, schuesse: s, treffer: treffer(s), uebrig: stand.laengen.length - schiffe.filter((b) => b.versenkt).length, felder, g: stand.g };
  };
  const weiter = () => { if (wartet) wechsle(wartet); };

  return (
    <div className={"spiel-schiffe fr" + (sinkt ? " fr-laeuft" : "")}>
      <div className={"fr-buehne" + (ruf && ruf.art !== "daneben" ? " wackelt" + (ruf.nr % 2) : "")} onClick={(e) => { if (e.target instanceof HTMLCanvasElement && wartet && wartet !== meer) weiter(); }}>
      <See partie={partie} daten={daten} onKein3D={onKein3D} onPunkt={meer === "eigen" ? tippeEigenes : undefined}>
        {ruf && <span key={ruf.nr} className={"fr-ruf " + ruf.art} role="status">{ruf.text}</span>}
        <span className={"fr-schild " + meer} aria-hidden="true">{meer === "eigen" ? "Dein Meer" : gegnerMeer}</span>
        <AnsichtKnopf oben={oben} onWechsel={setOben} />
        {wartet && wartet !== meer && !flug && sieger === null && <button type="button" className="fr-weiter" onClick={weiter}>Weiter ›</button>}
      </See>
      </div>
      <div className="fr-seite">
        <p className={"spiel-status " + status.art} role="status" aria-live="polite">{zusammen(status.text)}</p>
        <div className="fr-karten" role="group" aria-label="Welches Meer zeigen?">
          <Karte titel={gegnerMeer} farbe="gegner" aktiv={meer === "gegner"} onClick={() => wechsle("gegner")} {...karte(gegnerFlotte ?? [], meineDa)} />
          <Karte titel="Dein Meer" farbe="eigen" aktiv={meer === "eigen"} ruf={!!suchen && !flug && meer !== "eigen"} onClick={() => wechsle("eigen")} {...karte(meine, fremdeDa)} />
        </div>
        {abgelesen.alle > 0 && !ende && <p className="fr-ablesen">Beim ersten Versuch abgelesen: <strong>{abgelesen.erste} von {abgelesen.alle}</strong></p>}
        {ende && (
          <dl className="fr-bilanz">
            <div><dt>Deine Treffer</dt><dd>{treffer(meineDa)} von {meineDa.length} Schüssen</dd></div>
            {abgelesen.alle > 0 && <div><dt>Beim ersten Versuch abgelesen</dt><dd>{abgelesen.erste} von {abgelesen.alle}</dd></div>}
          </dl>
        )}
        {sieger === null && gegnerBereit && (
          <div className={"fr-zielen" + (ichDran && !suchen ? "" : " aus")}>
            <div className="fr-ziel" aria-live="polite" aria-label={`Ziel x ${x ?? "leer"}, y ${y ?? "leer"}`}>
              ( <b className={x === null ? "leer" : ""}>{x === null ? "x" : anzeige(x)}</b> | <b className={y === null ? "leer" : ""}>{y === null ? "y" : anzeige(y)}</b> )
            </div>
            <Zahlen achse="x" g={stand.g} wert={x} onWahl={(v) => { setX(v); setMeldung(null); if (!suchen) wechsle("gegner"); }} />
            <Zahlen achse="y" g={stand.g} wert={y} onWahl={(v) => { setY(v); setMeldung(null); if (!suchen) wechsle("gegner"); }} />
            <button type="button" className="button primary fr-gross schiessen" disabled={!ichDran || !!suchen || x === null || y === null} onClick={() => void schiessen()}>Feuer!</button>
          </div>
        )}
      </div>
    </div>
  );
}

/** „(1 | −4)“ nicht mitten in der Klammer umbrechen */
const zusammen = (t: string) => t.split(/(\([^()|]+\|[^()|]+\))/).map((teil, i) => (i % 2 ? <span key={i} className="fr-punkt">{teil}</span> : teil));
const anzeige = (n: number) => (n < 0 ? "−" + -n : String(n));

/** eine Zahlenreihe je Achse: ein Tipp wählt Zahl samt Vorzeichen */
function Zahlen({ achse, g, wert, onWahl }: { achse: "x" | "y"; g: number; wert: number | null; onWahl: (v: number) => void }) {
  const knopf = (v: number) => (
    <button key={v} type="button" className={"fr-zahl" + (wert === v ? " gewaehlt" : "")} aria-pressed={wert === v} aria-label={`${achse} gleich ${v}`} onClick={() => onWahl(v)}>{anzeige(v)}</button>
  );
  return (
    <div className="fr-reihe" role="group" aria-label={`${achse}-Koordinate`}>
      <span className="fr-achse" aria-hidden="true">{achse}</span>
      <div className="fr-zahlen">
        <div>{Array.from({ length: g }, (_, i) => knopf(i - g))}</div>
        <div>{Array.from({ length: g + 1 }, (_, i) => knopf(i))}</div>
      </div>
    </div>
  );
}

/** kleine Seekarte als Umschalter */
function Karte({ titel, farbe, aktiv, ruf, onClick, g, schiffe, schuesse, uebrig, felder, treffer }: {
  titel: string; farbe: Meer; aktiv: boolean; ruf?: boolean; onClick: () => void; g: number; schiffe: SchiffDaten[]; schuesse: Schuss[]; uebrig: number; felder: number; treffer: number;
}) {
  const w = 2 * g + 1;
  return (
    <button type="button" className={`fr-karte ${farbe}${aktiv ? " aktiv" : ""}${ruf ? " ruf" : ""}`} aria-pressed={aktiv} onClick={onClick}>
      <svg viewBox={`${-g - 0.5} ${-g - 0.5} ${w} ${w}`} aria-hidden="true">
        <rect x={-g - 0.5} y={-g - 0.5} width={w} height={w} rx={0.5} className="wasser" />
        <path d={`M ${-g} 0 H ${g} M 0 ${-g} V ${g}`} className="achse" />
        {schiffe.map((s, i) => <line key={i} x1={s.pts[0][0]} y1={-s.pts[0][1]} x2={s.pts[s.pts.length - 1][0]} y2={-s.pts[s.pts.length - 1][1]} className={"boot" + (s.versenkt ? " weg" : "")} />)}
        {schuesse.map((s, i) => <circle key={i} cx={s.x} cy={-s.y} r={0.3} className={s.treffer ? "treffer" : "daneben"} />)}
      </svg>
      <span><strong>{titel}</strong><small>Schiffe übrig: {uebrig}</small>
        <span className="fr-pips" role="img" aria-label={`${treffer} von ${felder} Feldern getroffen`}>
          {Array.from({ length: felder }, (_, i) => <i key={i} className={i < treffer ? "voll" : ""} />)}
        </span>
      </span>
    </button>
  );
}

function AnsichtKnopf({ oben, onWechsel }: { oben: boolean; onWechsel: (v: boolean) => void }) {
  return <button type="button" className="fr-ansicht" aria-pressed={oben} onClick={() => onWechsel(!oben)}>{oben ? "Schräg sehen" : "Von oben"}</button>;
}
