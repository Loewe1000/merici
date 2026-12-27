// Bedienteile für eigene Formen des Zahlenbretts (und andere neue Bretter): Feld wählen, Ziffern mit − und + für das gewählte Feld, Zettel,
// Zeichenfläche in echten Pixeln. Regeln für Eingaben kommen wie beim Grundbrett aus content/knobel/brett.ts.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { Delete, Minus, Plus } from "lucide-react";
import { feldZahl, kannStellen, naechsterWert, nurKnoepfe, stelleZahl, tippe, type Stand, type ZahlenBrett, type StandVon } from "../../content/knobel";
import { Satz } from "./Gesetzt";
import type { BrettProps } from "./typen";
import "./zahlenpult.css";

/** Knopf, der beim Halten weiterzählt */
export function Halteknopf({ tun, aus, name, klasse = "knb-stufe", children }: { tun: () => void; aus: boolean; name: string; klasse?: string; children: ReactNode }) {
  const jetzt = useRef(tun), uhr = useRef<number | undefined>(undefined), gehalten = useRef(false);
  jetzt.current = tun;
  const stopp = () => { window.clearTimeout(uhr.current); uhr.current = undefined; };
  useEffect(() => stopp, []);
  useEffect(() => { if (aus) stopp(); }, [aus]);
  const weiter = () => { gehalten.current = true; jetzt.current(); uhr.current = window.setTimeout(weiter, 110); };
  return (
    <button
      type="button" className={klasse} aria-label={name} disabled={aus} data-keep-enter
      onPointerDown={(e) => { if (e.button !== 0) return; gehalten.current = false; stopp(); uhr.current = window.setTimeout(weiter, 450); }}
      onPointerUp={stopp} onPointerLeave={stopp} onPointerCancel={stopp} onContextMenu={(e) => e.preventDefault()}
      onClick={() => { if (gehalten.current) gehalten.current = false; else jetzt.current(); }}
    >{children}</button>
  );
}

/** Tasten der Tastatur, solange gespielt wird und kein Dialog offen ist; true = verbraucht */
export function useTastatur(spielt: boolean, hoere: (e: KeyboardEvent) => boolean): void {
  const jetzt = useRef(hoere);
  jetzt.current = hoere;
  useEffect(() => {
    if (!spielt) return;
    const taste = (e: KeyboardEvent) => { if (!e.metaKey && !e.ctrlKey && !e.altKey && !document.querySelector("[role=dialog]") && jetzt.current(e)) e.preventDefault(); };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  }, [spielt]);
}

export interface Feldwahl {
  aktiv: number;
  waehle(i: number): void;
  /** Ziffer, „weg“ oder „leer“ für das gewählte Feld */
  druecke(taste: string): void;
  /** − und + für ein Feld (Standard: das gewählte) */
  schritt(um: 1 | -1, i?: number): void;
  kann(um: 1 | -1, i?: number): boolean;
  stelle(i: number, wert: number, mit?: boolean): void;
}
/** Welches Feld ist gewählt, und was tun Tasten damit? Felder mit Schloss lassen sich nicht wählen. */
export function useFeldwahl(brett: ZahlenBrett, stand: StandVon<ZahlenBrett>, onStand: BrettProps<ZahlenBrett>["onStand"]): Feldwahl {
  const { felder } = brett, frei = (i: number) => felder[i]?.fest === undefined;
  const [aktiv, setAktiv] = useState(() => Math.max(0, felder.findIndex((_, i) => frei(i))));
  /** neu gewähltes Feld: die nächste Ziffer ersetzt die alte Zahl */
  const frisch = useRef(true);
  const waehle = (i: number) => { if (!frei(i)) return; setAktiv(i); frisch.current = true; };
  const gib = (neu: Stand, mit?: boolean) => { if (neu !== stand) onStand?.(neu, mit); };
  const stelle = (i: number, wert: number, mit?: boolean) => { if (!onStand || !frei(i)) return; if (i !== aktiv) setAktiv(i); frisch.current = true; gib(stelleZahl(brett, stand, i, wert), mit); };
  const naechster = (um: 1 | -1, i: number) => naechsterWert(felder[i], stand.texte[i], um);
  const druecke = (taste: string) => {
    if (!onStand || !frei(aktiv)) return;
    const ziffer = /^\d$/.test(taste), neu = frisch.current;
    frisch.current = false;
    // Felder nur mit Knöpfen: zwei Ziffern kurz hintereinander ergeben eine Zahl, soweit sie erlaubt ist
    if (nurKnoepfe(felder[aktiv])) {
      if (!ziffer) { stelle(aktiv, felder[aktiv].von ?? 0); return; }
      const lang = (feldZahl(stand.texte[aktiv]) ?? 0) * 10 + Number(taste), wert = !neu && kannStellen(brett, stand, aktiv, lang) ? lang : Number(taste);
      gib(stelleZahl(brett, stand, aktiv, wert));
      return;
    }
    gib(tippe(brett, neu && ziffer ? tippe(brett, stand, aktiv, "leer") : stand, aktiv, taste));
  };
  const kann = (um: 1 | -1, i = aktiv) => !!onStand && frei(i) && kannStellen(brett, stand, i, naechster(um, i));
  const schritt = (um: 1 | -1, i = aktiv) => { if (kann(um, i)) stelle(i, naechster(um, i)); };
  const weiter = (um: 1 | -1) => { for (let k = 1; k <= felder.length; k++) { const i = (aktiv + um * k + felder.length * k) % felder.length; if (frei(i)) { waehle(i); return; } } };
  useTastatur(!!onStand, (e) => {
    if (/^\d$/.test(e.key)) druecke(e.key);
    else if (e.key === "Backspace") druecke("weg");
    else if (["+", "ArrowUp"].includes(e.key)) schritt(1);
    else if (["-", "ArrowDown"].includes(e.key)) schritt(-1);
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") weiter(e.key === "ArrowRight" ? 1 : -1);
    else return false;
    return true;
  });
  return { aktiv, waehle, druecke, schritt, kann, stelle };
}

/** Ziffernblock in einer oder zwei Reihen, mit − und + für das gewählte Feld. name = „1. Vogel“, zum Vorlesen */
export function Ziffernpult({ wahl, aus, name, ohneStufen }: { wahl: Feldwahl; aus: boolean; name: string; ohneStufen?: boolean }) {
  return (
    <div className={"knb-pult" + (aus ? " aus" : "") + (ohneStufen ? " ohne-stufen" : "")} role="group" aria-label={`Tasten für ${name}`}>
      {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map((z) => <button key={z} type="button" className={`knb-taste z${z}`} onClick={() => wahl.druecke(z)} data-keep-enter>{z}</button>)}
      <button type="button" className="knb-taste weg" aria-label="Letzte Ziffer löschen" onClick={() => wahl.druecke("weg")} data-keep-enter><Delete size={24} aria-hidden="true" /></button>
      {!ohneStufen && <Halteknopf klasse="knb-taste minus" name={`${name} minus`} aus={!aus && !wahl.kann(-1)} tun={() => wahl.schritt(-1)}><Minus size={22} strokeWidth={2.6} aria-hidden="true" /></Halteknopf>}
      {!ohneStufen && <Halteknopf klasse="knb-taste plus" name={`${name} plus`} aus={!aus && !wahl.kann(1)} tun={() => wahl.schritt(1)}><Plus size={22} strokeWidth={2.6} aria-hidden="true" /></Halteknopf>}
    </div>
  );
}

/** − und + links und rechts von einem Wert, der Platz bleibt auch nach dem Lösen */
export function Stufen({ name, wahl, feld, zeigt, aus, children }: { name: string; wahl: Feldwahl; feld: number; zeigt: boolean; aus: boolean; children: ReactNode }) {
  return (
    <div className={"knb-stufen" + (zeigt ? "" : " ohne") + (aus ? " aus" : "")}>
      <Halteknopf name={`${name} weniger`} aus={!wahl.kann(-1, feld)} tun={() => wahl.schritt(-1, feld)}><Minus size={20} strokeWidth={2.6} aria-hidden="true" /></Halteknopf>
      {children}
      <Halteknopf name={`${name} mehr`} aus={!wahl.kann(1, feld)} tun={() => wahl.schritt(1, feld)}><Plus size={20} strokeWidth={2.6} aria-hidden="true" /></Halteknopf>
    </div>
  );
}

/** Zettel mit den letzten Versuchen, neueste zuerst, feste Höhe; spalten = so viele nebeneinander */
export function Zettel({ zettel, formeln, spalten = 1, reihen }: { zettel: NonNullable<BrettProps<ZahlenBrett>["zettel"]>; formeln?: boolean; spalten?: number; reihen: number }) {
  return (
    <div className="knb-zettel6" role="group" aria-label={zettel.titel} style={{ "--spalten": spalten, "--reihen": reihen } as CSSProperties}>
      <span className="knb-notiztitel">{zettel.titel}</span>
      <ol>{[...zettel.zeilen].reverse().slice(0, spalten * reihen).map((zeile, i) => <li key={zettel.zeilen.length - i}><Satz text={zeile} formeln={formeln} /></li>)}</ol>
    </div>
  );
}

/** Größe eines Elements in px; bis zur ersten Messung (und auf dem Server) der angegebene Anfangswert */
export function useMasse<E extends HTMLElement>(b = 360, h = 220): [RefObject<E | null>, { b: number; h: number }] {
  const ref = useRef<E>(null), [masse, setMasse] = useState({ b, h });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const miss = () => { if (el.clientWidth && el.clientHeight) setMasse((m) => (m.b === el.clientWidth && m.h === el.clientHeight ? m : { b: el.clientWidth, h: el.clientHeight })); };
    miss();
    const beobachter = new ResizeObserver(miss);
    beobachter.observe(el);
    return () => beobachter.disconnect();
  }, []);
  return [ref, masse];
}
/** Zeichenfläche, die den freien Platz füllt; gezeichnet wird in px. lesen = Höhe in der Vorschau und im Verlauf */
export function Zeichnung({ klasse = "", lesen = 220, name, rolle = "img", start, children, ueber }: { klasse?: string; lesen?: number; name: string; rolle?: "img" | "group"; start?: { b: number; h: number }; children: (m: { b: number; h: number }) => ReactNode; /** HTML über der Zeichnung */ ueber?: (m: { b: number; h: number }) => ReactNode }) {
  const [ref, m] = useMasse<HTMLDivElement>(start?.b, start?.h ?? lesen);
  return (
    <div ref={ref} className={`knb-zeichnung ${klasse}`} style={{ "--lesen": `${lesen}px` } as CSSProperties}>
      <svg width={m.b} height={m.h} viewBox={`0 0 ${m.b} ${m.h}`} role={rolle} aria-label={name}>{children(m)}</svg>
      {ueber?.(m)}
    </div>
  );
}
