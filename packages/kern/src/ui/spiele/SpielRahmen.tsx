// Rahmen eines laufenden Spiels, gleich für Einzel- und Zugspiele: EINE Kopfzeile (← zurück · Chip · „So geht’s“ · Ton · Serie ·
// Platz rechts für die Kennzahlen des Spiels), darunter das Spielfeld in seiner Welt. Die Anleitung liegt als Überlagerung
// darüber (beim ersten Besuch des Spiels offen). Der Rahmen macht Treffer spürbar (gefuehl/kontext.ts: Spiele melden Ereignisse).
// Die Beschreibung der Übung über dem Spiel blendet spiele.css aus, solange `.spiel-laeuft` auf der Seite ist.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, CircleHelp, Volume2, VolumeX } from "lucide-react";
import { SpielKopfSlot } from "./kopfSlot";
import { weltVon } from "./registry";
import { useDialog } from "./gefuehl/dialog";
import { useEinpassen } from "./gefuehl/einpassen";
import { funken } from "./gefuehl/funken";
import { GefuehlKontext, neueStatistik, type Ereignis, type Statistik } from "./gefuehl/kontext";
import { klang, useTon, weckeTon } from "./gefuehl/ton";
import { profil } from "../../shared/profil";
import "./gefuehl/gefuehl.css";

/** Mit Fachpräfix: unter einer Domain mit Pfaden sehen alle Fächer denselben Speicher */
export const gesehenKey = (spiel: string) => `${profil.storage.dot}.spiel-anleitung:${spiel}`;
/** früherer Schlüssel ohne Fachpräfix: gilt weiter als „gesehen“, damit die Anleitung nicht noch einmal aufgeht */
const alterGesehenKey = (spiel: string) => `spiel-anleitung:${spiel}`;
function schonGesehen(spiel: string): boolean {
  try { return localStorage.getItem(gesehenKey(spiel)) === "1" || localStorage.getItem(alterGesehenKey(spiel)) === "1"; } catch { return false; }
}
function merkeGesehen(spiel: string) {
  try { localStorage.setItem(gesehenKey(spiel), "1"); } catch { /* ohne Speicher: beim nächsten Mal wieder offen */ }
}

const DAUER: Record<Ereignis, number> = { richtig: 700, falsch: 600, daneben: 400, teil: 450, runde: 300, sieg: 700 };

export function SpielRahmen({ spiel, zurueck, onZurueck, chip, anleitung, lauf, statistik, onMelden, children }: {
  /** Kennung des Spiels (merkt sich, ob die Anleitung schon einmal gezeigt wurde) */
  spiel: string;
  zurueck: string;
  onZurueck: () => void;
  chip: ReactNode;
  /** Text für „So geht’s“ (kurz, 1 bis 3 Sätze) */
  anleitung?: ReactNode;
  /** ändert sich bei jedem neuen Versuch: Serie und Zähler beginnen von vorn */
  lauf?: string | number;
  /** hier zählt der Rahmen mit (für das Finale) */
  statistik?: RefObject<Statistik>;
  /** „Fehler melden“ unter der Anleitung, öffnet den Dialog; feld ist das Spielfeld (für den Spielstand) */
  onMelden?: (feld: HTMLElement | null) => void;
  children: ReactNode;
}) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [offen, setOffen] = useState(() => !!anleitung && !schonGesehen(spiel));
  const [serie, setSerie] = useState(0);
  const [ton, setTon] = useTon();
  const kopf = useRef<HTMLDivElement>(null);
  const feld = useRef<HTMLDivElement>(null);
  const eigene = useRef<Statistik>(neueStatistik());
  const zaehler = statistik ?? eigene;
  const tipp = useRef<{ x: number; y: number } | null>(null);
  const uhren = useRef(new Map<Ereignis, ReturnType<typeof setTimeout>>());
  useEinpassen(feld);
  const decke = useRef<HTMLDivElement>(null);
  const hilfe = useRef<HTMLButtonElement>(null);
  const vomKnopf = useRef(false);
  useDialog(decke, offen && !!anleitung, () => setOffen(false), () => (vomKnopf.current ? hilfe.current : feld.current));
  // Spielfeld beim Start nach oben holen (iPad hoch: Titel der Übung braucht sonst den Platz)
  useEffect(() => { kopf.current?.scrollIntoView({ block: "start", behavior: "smooth" }); }, []);
  useEffect(() => { if (anleitung) merkeGesehen(spiel); }, [spiel, anleitung]);
  useEffect(() => { zaehler.current = neueStatistik(); setSerie(0); }, [lauf, zaehler]);
  useEffect(() => { const u = uhren.current; return () => u.forEach(clearTimeout); }, []);

  const melde = useCallback((e: Ereignis, ohneZaehlen?: boolean) => {
    const z = zaehler.current;
    if ((e === "richtig" || e === "teil") && !ohneZaehlen) { z.richtig += 1; z.serie += 1; z.besteSerie = Math.max(z.besteSerie, z.serie); setSerie(z.serie); }
    if (e === "falsch") z.fehler += 1;
    if (e === "falsch" || e === "daneben") { z.serie = 0; setSerie(0); }
    const el = feld.current;
    if (!el) return;
    const klasse = "sg-" + e;
    el.classList.remove(klasse);
    void el.offsetWidth; // Animation von vorn
    el.classList.add(klasse);
    clearTimeout(uhren.current.get(e));
    uhren.current.set(e, setTimeout(() => el.classList.remove(klasse), DAUER[e]));
    if (e === "richtig" || e === "sieg" || e === "teil") {
      const r = el.getBoundingClientRect();
      const wo = tipp.current ?? { x: r.left + r.width / 2, y: Math.min(window.innerHeight / 2, r.top + r.height / 2) };
      funken(wo, e === "teil" ? { anzahl: 7, weite: 40 } : undefined);
    }
    if (e === "richtig") klang("treffer");
    if (e === "falsch" || e === "daneben") klang("daneben");
    if (e === "teil") klang("plopp");
  }, [zaehler]);
  const gefuehl = useMemo(() => ({ melde }), [melde]);

  return (
    <section className="spiel-bereich spiel-laeuft" data-welt={weltVon(spiel.split(":")[0])}>
      <div className="spiel-kopfzeile" ref={kopf}>
        <button type="button" className="spiel-zurueck" onClick={onZurueck}><ArrowLeft size={18} aria-hidden="true" /> {zurueck}</button>
        <span className="spiel-chip">{chip}</span>
        {anleitung && (
          <button type="button" className={"spiel-hilfe" + (offen ? " offen" : "")} aria-expanded={offen} ref={hilfe} onClick={() => { vomKnopf.current = true; setOffen(!offen); }}>
            <CircleHelp size={18} aria-hidden="true" /> <span>So geht’s</span>
          </button>
        )}
        <button type="button" className="sg-ton" aria-pressed={ton} aria-label={ton ? "Ton ausschalten" : "Ton einschalten"} title={ton ? "Ton ist an" : "Ton ist aus"} onClick={() => setTon(!ton)}>
          {ton ? <Volume2 size={20} aria-hidden="true" /> : <VolumeX size={20} aria-hidden="true" />}
        </button>
        {serie >= 3 && <span className="sg-serie" key={serie} role="status">{serie} in Folge!</span>}
        <span className="spiel-kopf-rechts" ref={setSlot} />
      </div>
      {anleitung && offen && createPortal(
        <div className="sg-decke" ref={decke} onClick={() => setOffen(false)}>
          <div className="sg-anleitung" role="dialog" aria-modal="true" aria-label="So geht’s" onClick={(e) => e.stopPropagation()}>
            <h2>So geht’s</h2>
            <div className="spiel-anleitung">{anleitung}</div>
            <div className="sg-anleitung-fuss">
              {onMelden && <button type="button" className="sg-melden" onClick={() => { vomKnopf.current = true; setOffen(false); setTimeout(() => onMelden(feld.current)); }}>Fehler melden</button>}
              <button type="button" className="button primary" autoFocus onClick={() => { weckeTon(); setOffen(false); }}>Alles klar, los!</button>
            </div>
          </div>
        </div>,
        document.body,
      )}
      <div className="sg-feld" ref={feld} tabIndex={-1}
        onPointerDownCapture={(e) => { tipp.current = { x: e.clientX, y: e.clientY }; weckeTon(); }}
        onKeyDownCapture={() => { tipp.current = null; }}>
        <GefuehlKontext.Provider value={gefuehl}>
          <SpielKopfSlot.Provider value={slot}>{children}</SpielKopfSlot.Provider>
        </GefuehlKontext.Provider>
      </div>
    </section>
  );
}
