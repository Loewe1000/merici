/**
 * Rhythmuszeile als SVG: Notenwerte und Pausen auf einer Linie (wie in der Rhythmusschrift für Schlagwerk), wahlweise mit
 * Taktangabe vorn und Taktstrichen. Achtel und Sechzehntel einer Zählzeit werden mit Balken verbunden.
 *
 * Maßeinheit ist der Linienabstand `abstand` (wie im Notensystem); die Glyphen kommen aus Bravura (SMuFL, Schriftgröße
 * vier Linienabstände). Eine Lücke ist ein gestrichelter Kasten mit Fragezeichen, so breit wie ihre Dauer.
 */
import { dauer, taktDauer, type RhythmusElement, type Taktart } from "./rhythmus.ts";

const G = {
  kopfGanz: "",
  kopfHalb: "",
  kopfVoll: "",
  fahne8: "",
  fahne16: "",
  pause: { 1: "", 2: "", 4: "", 8: "", 16: "" } as Record<number, string>,
  punkt: "",
  ziffer: (d: number) => String.fromCharCode(0xe080 + d),
};

/** Breiten in Linienabständen (Bravura metadata.json) */
const KOPF_BREITE = 1.18;
const GANZE_BREITE = 1.688;
const HALS_LAENGE = 3.5;
const HALS_DICKE = 0.12;
const BALKEN_DICKE = 0.5;

export type ZeilenEintrag = RhythmusElement | { luecke: true; dauer: number };
export type ElementArt = "normal" | "richtig" | "falsch" | "leise";

const FARBE: Record<ElementArt, string> = {
  normal: "var(--noten-tinte, #1d1b19)",
  richtig: "var(--noten-richtig, #1f7a3d)",
  falsch: "var(--noten-falsch, #b3261e)",
  leise: "var(--noten-leise, #8a8580)",
};

export interface RhythmusProps {
  elemente: readonly ZeilenEintrag[];
  takt?: Taktart;
  /** Taktangabe vorn zeichnen (Standard: ja, wenn `takt` gesetzt ist) */
  taktartZeigen?: boolean;
  /** ohne Linie (einzelne Zeichen, z. B. in Antwortknöpfen) */
  ohneLinie?: boolean;
  abstand?: number;
  /** Farbe je Element (Index), z. B. nach dem Prüfen */
  arten?: readonly (ElementArt | undefined)[];
  beschreibung?: string;
}

const istLuecke = (e: ZeilenEintrag): e is { luecke: true; dauer: number } => "luecke" in e;
const dauerVon = (e: ZeilenEintrag) => (istLuecke(e) ? e.dauer : dauer(e));

/** Breite eines Elements in Linienabständen: wächst mit der Dauer, damit lange Noten Platz bekommen */
function breiteVon(e: ZeilenEintrag): number {
  // Eine Lücke ist immer gleich breit: Ihre Breite soll nicht verraten, wie lang die fehlende Note ist
  if (istLuecke(e)) return 3.8;
  return 2.4 + dauer(e) * 0.32 + (e.punkt ? 0.8 : 0);
}

/** Gruppen für Balken: Indizes aufeinanderfolgender Achtel (oder Sechzehntel) innerhalb einer Zählzeit */
function balkenGruppen(elemente: readonly ZeilenEintrag[], takt?: Taktart): number[][] {
  // Zählzeit für Balken: im x/8-Takt mit 3 oder 6 Achteln eine punktierte Viertel, sonst eine Viertel
  const schlag = takt && takt.n === 8 && takt.z % 3 === 0 ? 6 : 4;
  const taktLaenge = takt ? taktDauer(takt) : Infinity;
  const gruppen: number[][] = [];
  let aktuell: number[] = [];
  let zeit = 0;
  const schliesse = () => {
    if (aktuell.length > 1) gruppen.push(aktuell);
    aktuell = [];
  };
  elemente.forEach((e, i) => {
    const imTakt = zeit % taktLaenge;
    const schlagNr = Math.floor(imTakt / schlag);
    const balkenfaehig = !istLuecke(e) && !e.pause && !e.punkt && (e.wert === 8 || e.wert === 16);
    if (!balkenfaehig) {
      schliesse();
    } else {
      const erstes = aktuell[0];
      if (erstes !== undefined) {
        const startZeit = elemente.slice(0, erstes).reduce((s, x) => s + dauerVon(x), 0) % taktLaenge;
        const gleicherWert = (elemente[erstes] as RhythmusElement).wert === e.wert;
        if (Math.floor(startZeit / schlag) !== schlagNr || !gleicherWert) schliesse();
      }
      aktuell.push(i);
    }
    zeit += dauerVon(e);
    // am Ende einer Zählzeit schließen
    if ((zeit % taktLaenge) % schlag === 0) schliesse();
  });
  schliesse();
  return gruppen;
}

export interface RhythmusMasse {
  breite: number;
  hoehe: number;
}

/** Breite und Höhe der Zeichnung in Pixeln (für Layout ohne Zeichnen) */
export function rhythmusMasse(p: Pick<RhythmusProps, "elemente" | "takt" | "taktartZeigen" | "abstand">): RhythmusMasse {
  const s = p.abstand ?? 12;
  const mitTakt = p.takt && p.taktartZeigen !== false;
  let x = mitTakt ? 3.4 : 0.8;
  const voll = p.takt ? taktDauer(p.takt) : Infinity;
  let zeit = 0;
  for (const e of p.elemente) {
    x += breiteVon(e);
    zeit += dauerVon(e);
    if (zeit % voll === 0) x += 1.8;
  }
  return { breite: Math.ceil((x + 0.6) * s), hoehe: Math.ceil(7.2 * s) };
}

export function Rhythmus(p: RhythmusProps) {
  const s = p.abstand ?? 12;
  const { breite, hoehe } = rhythmusMasse(p);
  const linieY = 4.6 * s;
  const mitTakt = p.takt && p.taktartZeigen !== false;
  const voll = p.takt ? taktDauer(p.takt) : Infinity;

  // Positionen der Elemente und Taktstriche
  const xs: number[] = [];
  const striche: number[] = [];
  let x = (mitTakt ? 3.4 : 0.8) * s;
  let zeit = 0;
  p.elemente.forEach((e, i) => {
    xs.push(x);
    x += breiteVon(e) * s;
    zeit += dauerVon(e);
    if (zeit % voll === 0) {
      striche.push(x + 0.6 * s);
      x += 1.8 * s;
    }
    void i;
  });
  const letzterVoll = p.takt && zeit > 0 && zeit % voll === 0;

  const gruppen = balkenGruppen(p.elemente, p.takt);
  const inGruppe = new Map<number, number[]>();
  for (const g of gruppen) for (const i of g) inGruppe.set(i, g);
  const halsTop = linieY - HALS_LAENGE * s;
  const kopfX = (i: number) => xs[i] + 0.5 * s;
  const halsX = (i: number) => kopfX(i) + (KOPF_BREITE - HALS_DICKE / 2) * s;

  return (
    <svg width={breite} height={hoehe} viewBox={`0 0 ${breite} ${hoehe}`} role="img" aria-label={p.beschreibung} style={{ display: "block", overflow: "visible" }}>
      {!p.ohneLinie && <line x1={0} x2={breite} y1={linieY} y2={linieY} stroke={FARBE.normal} strokeWidth={Math.max(1, 0.13 * s)} />}
      {mitTakt && p.takt && (
        <g fill={FARBE.normal} className="noten-glyph">
          <text x={0.7 * s} y={linieY - s} fontSize={4 * s}>{G.ziffer(p.takt.z)}</text>
          <text x={0.7 * s} y={linieY + s} fontSize={4 * s}>{G.ziffer(p.takt.n)}</text>
        </g>
      )}
      {p.elemente.map((e, i) => {
        const farbe = FARBE[p.arten?.[i] ?? "normal"];
        if (istLuecke(e)) {
          const w = breiteVon(e) * s - 0.6 * s;
          return (
            <g key={i}>
              <rect x={xs[i]} y={linieY - 3.2 * s} width={w} height={4.6 * s} rx={0.4 * s} fill="var(--noten-luecke, rgba(106,63,166,0.08))" stroke={farbe} strokeWidth={1.5} strokeDasharray="5 4" />
              <text x={xs[i] + w / 2} y={linieY - 0.6 * s} fontSize={1.8 * s} textAnchor="middle" dominantBaseline="middle" fill={farbe} fontWeight={700}>?</text>
            </g>
          );
        }
        if (e.pause) {
          return (
            <g key={i} fill={farbe} className="noten-glyph">
              <text x={xs[i] + 0.5 * s} y={linieY} fontSize={4 * s}>{G.pause[e.wert]}</text>
              {e.punkt && <text x={xs[i] + 2.1 * s} y={linieY - 0.5 * s} fontSize={4 * s}>{G.punkt}</text>}
            </g>
          );
        }
        const kopf = e.wert === 1 ? G.kopfGanz : e.wert === 2 ? G.kopfHalb : G.kopfVoll;
        const gruppe = inGruppe.get(i);
        const kopfBreite = e.wert === 1 ? GANZE_BREITE : KOPF_BREITE;
        return (
          <g key={i} fill={farbe}>
            <text x={kopfX(i)} y={linieY} fontSize={4 * s} className="noten-glyph">{kopf}</text>
            {e.wert !== 1 && (
              <rect x={halsX(i) - (HALS_DICKE / 2) * s} y={halsTop} width={Math.max(1.2, HALS_DICKE * s)} height={linieY - 0.17 * s - halsTop} />
            )}
            {!gruppe && (e.wert === 8 || e.wert === 16) && (
              <text x={halsX(i) - (HALS_DICKE / 2) * s} y={halsTop} fontSize={4 * s} className="noten-glyph">{e.wert === 8 ? G.fahne8 : G.fahne16}</text>
            )}
            {e.punkt && <text x={kopfX(i) + (kopfBreite + 0.3) * s} y={linieY - 0.5 * s} fontSize={4 * s} className="noten-glyph">{G.punkt}</text>}
          </g>
        );
      })}
      {gruppen.map((g) => {
        const erstes = g[0];
        const letztes = g[g.length - 1];
        const farbe = FARBE[p.arten?.[erstes] ?? "normal"];
        const x1 = halsX(erstes) - (HALS_DICKE / 2) * s;
        const x2 = halsX(letztes) + (HALS_DICKE / 2) * s;
        const doppelt = (p.elemente[erstes] as RhythmusElement).wert === 16;
        return (
          <g key={`b${erstes}`} fill={farbe}>
            <rect x={x1} y={halsTop} width={x2 - x1} height={BALKEN_DICKE * s} />
            {doppelt && <rect x={x1} y={halsTop + 0.75 * s} width={x2 - x1} height={BALKEN_DICKE * s} />}
          </g>
        );
      })}
      {!p.ohneLinie &&
        striche.map((sx, i) => {
          const schluss = letzterVoll && i === striche.length - 1;
          return schluss ? (
            <g key={i}>
              <rect x={sx - 0.9 * s} y={linieY - 2 * s} width={Math.max(1, 0.16 * s)} height={4 * s} fill={FARBE.normal} />
              <rect x={sx - 0.45 * s} y={linieY - 2 * s} width={0.5 * s} height={4 * s} fill={FARBE.normal} />
            </g>
          ) : (
            <rect key={i} x={sx - 0.08 * s} y={linieY - 2 * s} width={Math.max(1, 0.16 * s)} height={4 * s} fill={FARBE.normal} />
          );
        })}
    </svg>
  );
}

/** Nur die Taktangabe (zwei Ziffern übereinander), z. B. als Antwortknopf */
export function TaktartBild({ takt, abstand = 12, beschreibung }: { takt: Taktart; abstand?: number; beschreibung?: string }) {
  const s = abstand;
  const breite = 2.6 * s;
  const hoehe = 5 * s;
  const mitte = 2.5 * s;
  return (
    <svg width={breite} height={hoehe} viewBox={`0 0 ${breite} ${hoehe}`} role="img" aria-label={beschreibung} style={{ display: "block", overflow: "visible" }}>
      <g fill={FARBE.normal} className="noten-glyph">
        <text x={0.4 * s} y={mitte - s} fontSize={4 * s}>{G.ziffer(takt.z)}</text>
        <text x={0.4 * s} y={mitte + s} fontSize={4 * s}>{G.ziffer(takt.n)}</text>
      </g>
    </svg>
  );
}
