// Hauptfläche der Energiekonten: die Szene (Zeichnung aus dem Bewegungslabor) mit Abspielen, Stellen und Wärmebild, darunter die Säulen der Simulation
// und die eigenen Säulen des Kindes. Rechnet nur mit physik.ts; die Lage steht als Schrittnummer im Zustand, sobald die Szene steht.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Minus, Pause, Play, Plus, RotateCcw, SkipForward, Snail, StepForward, Thermometer } from "lucide-react";
import { KONTEN, KONTO_IDS, kaestchenText, kontenLive, kontenSumme, type KontoId } from "../../content/physik/konten";
import type { Sim } from "../../content/physik/sims";
import { markenOrte, zeichneSzene } from "../../ui/content/bewegung/draw";
import type { PanelProps } from "../ui/panelTyp";
import { useVorhersage } from "../ui/vorhersage";
import { lageText } from "./def";
import { PLAETZE, S, SCHRITT, SZENEN_LISTE, aufAnfang, baueSim, eigeneSaeulen, fahrt, fahrtKennung, haltBei, kontenVon, naechsterHalt, normalisiere, platzInfo, saeulenId, verdeckt, type EkZustand, type Platz } from "./physik";
import { Saeulen } from "./Saeulen";
import "./energiekonten.css";

const GANZ = { x0: 0, y0: 0, x1: 1200, y1: 700 };

export default function EnergiekontenPanel({ zustand, gesperrt, onAendern }: PanelProps) {
  const z = normalisiere(zustand);
  const vorher = useVorhersage();
  const kennung = fahrtKennung(z);
  const f = fahrt(z);
  const [spielt, setSpielt] = useState(false);
  const [lupe, setLupe] = useState(false);
  const [waerme, setWaerme] = useState(false);
  /** Lage, die gerade zu sehen ist; steht die Szene, ist es z.tick */
  const [lage, setLage] = useState(z.tick);
  const lageRef = useRef(lage);
  const ziel = useRef<number | null>(null);
  const aendern = useRef(onAendern);
  aendern.current = onAendern;
  const zRef = useRef<EkZustand>(z);
  zRef.current = z;

  const setzeLage = useCallback((n: number) => { lageRef.current = n; setLage(n); }, []);
  /** Szene steht: Lage in den Zustand schreiben (erst dann zählt sie für die Prüfung) */
  const halte = useCallback((n: number) => {
    setSpielt(false);
    ziel.current = null;
    setzeLage(n);
    aendern.current("tick", n);
    aendern.current("laeuft", false);
  }, [setzeLage]);
  const spiele = (bis: number | null) => {
    if (!f.schleife && lageRef.current >= f.ende) setzeLage(0);
    ziel.current = bis;
    setSpielt(true);
    onAendern("laeuft", true);
  };

  // Andere Szene, Starthöhe oder Umgebung: zurück an den Start. Beim ersten Aufbau bleibt die gesicherte Lage
  const kennungVorher = useRef(kennung);
  useEffect(() => {
    if (kennungVorher.current === kennung) { if (zRef.current.laeuft) aendern.current("laeuft", false); return; }
    kennungVorher.current = kennung;
    halte(0);
  }, [kennung, halte]);
  useEffect(() => { if (!z.umgebung) setWaerme(false); }, [z.umgebung]);

  useEffect(() => {
    if (!spielt || vorher) return;
    let raf = 0, letzte = 0, genau = lageRef.current;
    const bild = (ts: number) => {
      raf = requestAnimationFrame(bild);
      if (document.hidden) { letzte = 0; return; }
      const dt = letzte ? Math.min(0.05, (ts - letzte) / 1000) : 0;
      letzte = ts;
      genau += (dt / SCHRITT) * (lupe ? 0.2 : 0.8);
      const bis = ziel.current;
      if (bis !== null && bis > lageRef.current && genau >= bis) { halte(bis); return; }
      if (genau >= f.ende) {
        if (!f.schleife) { halte(f.ende); return; }
        if (bis === 0) { halte(0); return; }
        genau -= f.ende;
      }
      setzeLage(Math.floor(genau));
    };
    raf = requestAnimationFrame(bild);
    return () => cancelAnimationFrame(raf);
  }, [spielt, lupe, vorher, f, halte, setzeLage]);

  const jetzt = vorher || (!spielt && kennungVorher.current !== kennung) ? 0 : Math.min(lage, f.ende);
  const zJetzt = { ...z, tick: jetzt };
  const konten = kontenVon(zJetzt);
  const w = f.werte(jetzt);
  const zu = new Set<KontoId>(konten.filter((k) => vorher || (z.verdeckt & verdeckt(k)) !== 0));
  const zeigeLive = konten.some((k) => !zu.has(k));
  const plaetze = vorher ? [] : PLAETZE.map((p) => platzInfo(z, p)).filter((p) => p !== null);
  const halt = haltBei(f, jetzt);
  const kontenDa = zeigeLive || plaetze.length > 0;
  const gefallen = f.absturz !== null && jetzt >= f.absturz;

  return (
    <div className={"sim-panel ek" + (kontenDa ? "" : " nur-szene") + (plaetze.length > 1 ? " viele" : "")}>
      <section className="sp-karte ek-szene" aria-labelledby="ek-szene">
        <h3 id="ek-szene">Szene</h3>
        <Buehne z={z} kennung={kennung} tick={jetzt} aktiv={halt && halt.stelle >= 0 && !spielt ? halt.stelle : -1} waerme={waerme && !vorher} still={vorher} onStelle={(i) => { const h = f.halte.find((x) => x.stelle === i); if (h) halte(h.tick); }} erreichbar={(i) => f.halte.some((h) => h.stelle === i)} />
        {!vorher && (
          <>
            <div className="ek-leiste" role="group" aria-label="Szene steuern">
              <button type="button" className="ek-knopf haupt" aria-label={spielt ? "Anhalten" : "Start"} onClick={() => (spielt ? halte(lageRef.current) : spiele(null))}>{spielt ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}<span>{spielt ? "Anhalten" : "Start"}</span></button>
              <button type="button" className="ek-knopf" aria-label="Zurück" title="Zurück" onClick={() => halte(0)}><RotateCcw size={20} aria-hidden="true" /><span>Zurück</span></button>
              <button type="button" className="ek-knopf" aria-label="Nächste Stelle" title="Nächste Stelle" onClick={() => spiele(naechsterHalt(f, !f.schleife && jetzt >= f.ende ? 0 : jetzt))}><StepForward size={20} aria-hidden="true" /><span>Nächste Stelle</span></button>
              {f.ruht && <button type="button" className="ek-knopf" aria-label="Zum Ende" title="Zum Ende" onClick={() => halte(f.ende)}><SkipForward size={20} aria-hidden="true" /><span>Zum Ende</span></button>}
              <button type="button" className={"ek-knopf" + (lupe ? " an" : "")} aria-pressed={lupe} aria-label="Zeitlupe" title="Zeitlupe" onClick={() => setLupe(!lupe)}><Snail size={20} aria-hidden="true" /><span>Zeitlupe</span></button>
              {z.umgebung && <button type="button" className={"ek-knopf" + (waerme ? " an" : "")} aria-pressed={waerme} aria-label="Wärmebild" title="Wärmebild" onClick={() => setWaerme(!waerme)}><Thermometer size={20} aria-hidden="true" /><span>Wärmebild</span></button>}
            </div>
            <div className="ek-zeit">
              <input type="range" min={0} max={f.ende} step={1} value={jetzt} aria-label="Lage der Szene" aria-valuetext={lageText(zJetzt)} onChange={(e) => halte(Number(e.target.value))} />
              <span role="status" aria-live="polite">{spielt ? "läuft" : gefallen ? "Der Wagen ist herausgefallen." : lageText(zJetzt)}</span>
            </div>
            {waerme && <p className="ek-hinweis">Wärmebild: Hell ist warm. Hier wird die Umgebung wärmer: {SZENEN_LISTE[z.szene]!.umgebung}.</p>}
          </>
        )}
      </section>
      {kontenDa && (
        <section className="sp-karte ek-konten" aria-labelledby="ek-konten">
          <h3 id="ek-konten">Energiekonten</h3>
          <Konten z={z} gesperrt={gesperrt} onAendern={onAendern} plaetze={plaetze} live={zeigeLive && (
            <Saeulen titel={plaetze.length ? "Gerade jetzt" : "Energie gerade jetzt"} konten={konten} werte={kontenLive({ hoehe: w.H, bewegung: w.B, spann: w.S, chemisch: w.C, thermisch: w.T }, konten)} skala={f.skala} verdeckt={zu}
              fuss={zu.size || (z.szene === S.murmelbahn && !z.sockel) ? undefined : `zusammen ${kaestchenText(kontenSumme({ ...w }))}`} />
          )} />
          <p className="ek-legende">{konten.map((k) => <span key={k}><b style={{ background: KONTEN[k].hell, borderColor: KONTEN[k].farbe }}>{k}</b> {KONTEN[k].name}</span>)}</p>
        </section>
      )}
    </div>
  );
}

function Konten({ z, gesperrt, onAendern, plaetze, live }: { z: EkZustand; gesperrt: readonly string[]; onAendern: PanelProps["onAendern"]; plaetze: NonNullable<ReturnType<typeof platzInfo>>[]; live: React.ReactNode }) {
  const [wahl, setWahl] = useState<{ platz: Platz; konto: KontoId } | null>(null);
  const konten = kontenVon(z);
  const f = fahrt(z);
  const titel = (p: (typeof plaetze)[number]) => `Stelle ${p.name}` + (plaetze.some((x) => x.stelle === p.stelle && x.durchgang !== p.durchgang) ? `, ${p.durchgang}. Mal` : "");
  const fest = (platz: Platz) => new Set(KONTO_IDS.filter((k) => gesperrt.includes(saeulenId(k, platz))));
  const w = wahl && plaetze.find((p) => p.platz === wahl.platz) && konten.includes(wahl.konto) ? wahl : null;
  const wert = w ? (z[saeulenId(w.konto, w.platz)] as number) : 0;
  const stelle = (d: number) => { if (w) onAendern(saeulenId(w.konto, w.platz), Math.min(f.skala, Math.max(0, wert + d))); };
  return (
    <>
      <div className="ek-reihe">
        {live}
        {plaetze.map((p) => {
          const werte = eigeneSaeulen(z, p.platz);
          return <Saeulen key={p.platz} titel={titel(p)} konten={konten} werte={werte} skala={f.skala} fest={fest(p.platz)} gewaehlt={w?.platz === p.platz ? w.konto : null}
            onWaehlen={(k) => setWahl({ platz: p.platz, konto: k })} onWert={(k, v) => onAendern(saeulenId(k, p.platz), v)} fuss={z.summe ? `zusammen ${kaestchenText(kontenSumme(werte))}` : undefined} />;
        })}
      </div>
      {plaetze.length > 0 && (
        <div className="ek-fein">
          <button type="button" className="ek-rund" onClick={() => stelle(-0.5)} disabled={!w || wert <= 0} aria-label="Ein halbes Kästchen weniger"><Minus size={20} /></button>
          <span role="status">{w ? <>{KONTEN[w.konto].name} bei {titel(plaetze.find((p) => p.platz === w.platz)!)}: <b>{kaestchenText(wert)}</b></> : "Ziehe die Säulen hoch."}</span>
          <button type="button" className="ek-rund" onClick={() => stelle(0.5)} disabled={!w || wert >= f.skala} aria-label="Ein halbes Kästchen mehr"><Plus size={20} /></button>
        </div>
      )}
    </>
  );
}

/** Zeichenfläche: führt eine eigene Szene bis zur gewünschten Lage nach (rückwärts: neu vom Start) und zeichnet sie eingepasst */
function Buehne({ z, kennung, tick, aktiv, waerme, still, onStelle, erreichbar }: { z: EkZustand; kennung: string; tick: number; aktiv: number; waerme: boolean; still: boolean; onStelle: (i: number) => void; erreichbar: (i: number) => boolean }) {
  const rahmenEl = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [groesse, setGroesse] = useState({ b: 0, h: 0 });
  const stand = useRef<{ sim: Sim; n: number } | null>(null);
  // Der Kasten der Murmelbahn ändert nur das Bild, nicht die Fahrt
  const sim = useMemo(() => { const s = baueSim(z); s.heizAn = z.umgebung; stand.current = { sim: s, n: 0 }; return s; }, [kennung, z.sockel]); // eslint-disable-line react-hooks/exhaustive-deps
  const r = sim.rahmen ?? GANZ;
  const orte = useMemo(() => markenOrte(sim), [sim]);
  useLayoutEffect(() => {
    const el = rahmenEl.current;
    if (!el) return;
    const mess = () => {
      const verh = (r.x1 - r.x0) / (r.y1 - r.y0);
      const b = Math.min(el.clientWidth, el.clientHeight * verh);
      setGroesse({ b: Math.floor(b), h: Math.floor(b / verh) });
    };
    mess();
    const ro = new ResizeObserver(mess);
    ro.observe(el);
    return () => ro.disconnect();
  }, [r]);
  useLayoutEffect(() => {
    const c = canvas.current, s = stand.current;
    if (!c || !s || groesse.b < 2) return;
    const schritte = tick - s.n;
    if (tick < s.n) { aufAnfang(s.sim); s.n = 0; }
    while (s.n < tick) { s.sim.schritt(SCHRITT, true); s.n++; }
    // Wärme breitet sich nur beim Abspielen aus, nicht beim Springen
    if (z.umgebung && schritte > 0 && schritte < 30) s.sim.waerme.schritt(schritte * SCHRITT);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const b = Math.round(groesse.b * dpr), h = Math.round(groesse.h * dpr);
    if (c.width !== b || c.height !== h) { c.width = b; c.height = h; }
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const k = b / (r.x1 - r.x0);
    ctx.setTransform(k, 0, 0, k, -r.x0 * k, -r.y0 * k);
    zeichneSzene(ctx, s.sim, { aktiv, waermebild: waerme, bahn: !still, legende: false, rahmen: r });
  }, [sim, tick, groesse, aktiv, waerme, still, r, z.umgebung]);
  return (
    <div className="ek-buehne" ref={rahmenEl}>
      <div className="ek-bild" style={{ width: groesse.b, height: groesse.h }}>
        <canvas ref={canvas} role="img" aria-label={`${SZENEN_LISTE[z.szene]!.name}, ${lageText({ ...z, tick })}`} />
        {!still && orte.map((o, i) => erreichbar(i) && (
          <button key={i} type="button" className="ek-stelle" aria-label={`Zu Stelle ${sim.marken[i]!.name}`} title={`Zu Stelle ${sim.marken[i]!.name}`} style={{ left: `${((o.x - r.x0) / (r.x1 - r.x0)) * 100}%`, top: `${((o.y - r.y0) / (r.y1 - r.y0)) * 100}%` }} onClick={() => onStelle(i)} />
        ))}
      </div>
    </div>
  );
}
