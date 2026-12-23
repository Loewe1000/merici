// React-Hülle der 3D-Bühne: lädt three.js und die Szene erst, wenn der Knoten sichtbar ist, gibt beides beim
// Verlassen wieder frei, baut bei Kontextverlust oder Farbwechsel neu auf und zeigt ohne WebGL die 2D-Fassung.
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Welt } from "@schule/kern/src/ui/spiele/gefuehl/welten";
import type { Ansicht, Blick, BuehneIntern, Drehen, Treffer } from "./buehne";
import type { SzeneAufbau, SzeneUpdate } from "./typen";
import "./buehne3d.css";

export interface Buehne3DProps<D> {
  /** () => import("./meineSzene") */
  szene: () => Promise<{ default: SzeneAufbau<D> }>;
  /** Spielstand; bei jeder Änderung (neue Referenz) läuft die Aktualisierung der Szene */
  daten: D;
  /** Beschreibung für Vorlesegeräte */
  label: string;
  /** 2D-Fassung, wenn 3D nicht geht */
  ersatz: ReactNode;
  onKein3D?: () => void;
  onTipp?: (t: Treffer) => void;
  welt?: Welt;
  /** CSS-Höhe der Bühne */
  hoehe?: string;
  projektion?: "perspektive" | "parallel";
  drehen?: Drehen;
  zoom?: boolean;
  /** Richtung vom Ziel zur Kamera beim Start */
  blick?: Blick;
  rand?: number;
  schatten?: boolean;
  /** neuer Wert = Bühne neu aufbauen (z. B. neue Runde mit anderem Feld) */
  neu?: string | number;
  /** HTML über der Bühne (Anzeigen, Knöpfe); eigene Elemente positionieren */
  children?: ReactNode;
}

function istDunkel(): boolean {
  if (typeof document === "undefined") return false;
  const t = document.documentElement.dataset.theme;
  return t === "dark" || (t !== "light" && !!window.matchMedia?.("(prefers-color-scheme: dark)").matches);
}

function useDunkel() {
  const [dunkel, setDunkel] = useState(istDunkel);
  useEffect(() => {
    const lies = () => setDunkel(istDunkel());
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    mq?.addEventListener?.("change", lies);
    const mo = new MutationObserver(lies);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    lies();
    return () => { mq?.removeEventListener?.("change", lies); mo.disconnect(); };
  }, []);
  return dunkel;
}

export function Buehne3D<D>(p: Buehne3DProps<D>) {
  const rahmen = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const lebt = useRef<{ b: BuehneIntern; update: SzeneUpdate<D> | void; stand: D } | null>(null);
  const gemerkt = useRef<Ansicht | null>(null);
  const aktuell = useRef(p);
  aktuell.current = p;
  const [sichtbar, setSichtbar] = useState(false);
  const [verloren, setVerloren] = useState(0);
  const [kein, setKein] = useState(false);
  const [bereit, setBereit] = useState(false);
  const [bewegt, setBewegt] = useState(false);
  const dunkel = useDunkel();

  useEffect(() => {
    const el = rahmen.current;
    if (!el || kein) return;
    if (typeof IntersectionObserver === "undefined") { setSichtbar(true); return; }
    const io = new IntersectionObserver((es) => { const e = es[es.length - 1]; if (e) setSichtbar(e.isIntersecting); }, { rootMargin: "160px" });
    io.observe(el);
    return () => io.disconnect();
  }, [kein]);

  const aufgeben = () => {
    setKein(true);
    aktuell.current.onKein3D?.();
  };

  useEffect(() => {
    if (!sichtbar || kein) return;
    if (verloren > 3) { aufgeben(); return; }
    let abgebrochen = false;
    let b: BuehneIntern | null = null;
    (async () => {
      try {
        const [motor, modul] = await Promise.all([import("./buehne"), aktuell.current.szene()]);
        if (abgebrochen || !host.current) return;
        const q = aktuell.current;
        b = motor.createBuehne(host.current, {
          label: q.label, projektion: q.projektion, drehen: q.drehen, zoom: q.zoom, blick: q.blick, rand: q.rand, schatten: q.schatten, dunkel,
          onTipp: (t) => aktuell.current.onTipp?.(t),
          onBewegt: setBewegt,
          onVerloren: () => { if (!abgebrochen) setVerloren((n) => n + 1); },
        });
        if (!b) { aufgeben(); return; }
        const update = modul.default(b);
        const stand = aktuell.current.daten;
        if (update) update(stand, undefined);
        if (!b.istEingepasst()) b.einpassen();
        if (gemerkt.current) b.setzeAnsicht(gemerkt.current);
        lebt.current = { b, update, stand };
        b.rendern();
        setBereit(true);
      } catch (e) {
        console.error(e);
        if (!abgebrochen) aufgeben();
      }
    })();
    return () => {
      abgebrochen = true;
      lebt.current = null;
      if (b) { gemerkt.current = b.ansicht(); b.entsorgen(); }
      setBereit(false);
      setBewegt(false);
    };
    // Szene, Label und Kamera werden beim Aufbau gelesen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sichtbar, kein, verloren, dunkel, p.neu]);

  // neuer Aufbau mit anderem Feld: die alte Ansicht passt nicht mehr
  useEffect(() => () => { gemerkt.current = null; }, [p.neu]);

  useEffect(() => {
    const l = lebt.current;
    if (!l || Object.is(l.stand, p.daten)) return;
    const vorher = l.stand;
    l.stand = p.daten;
    try {
      if (l.update) l.update(p.daten, vorher);
      l.b.rendern();
    } catch (e) {
      console.error(e);
      aufgeben();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.daten]);

  if (kein) return <>{p.ersatz}</>;
  return (
    <div ref={rahmen} className="b3d" data-b3d-welt={p.welt ?? "insel"} style={p.hoehe ? { height: p.hoehe } : undefined}>
      <div ref={host} className="b3d-flaeche" />
      {!bereit && <p className="b3d-laden">3D wird geladen …</p>}
      {bereit && bewegt && (
        <button type="button" className="b3d-zurueck" onClick={() => lebt.current?.b.zuruecksetzen()}>Ansicht zurück</button>
      )}
      {p.children}
    </div>
  );
}
