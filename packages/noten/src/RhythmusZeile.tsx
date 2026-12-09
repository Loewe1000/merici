/**
 * Rhythmuszeile als SVG: Notenwerte und Pausen auf einer Linie (wie in der Rhythmusschrift für Schlagwerk), wahlweise mit
 * Taktangabe vorn und Taktstrichen (auch mit Auftakt). Achtel und Sechzehntel einer Zählzeit werden mit Balken verbunden,
 * auch gemischt (Logik: balkenGruppen in rhythmus.ts). Elemente können Zeichen tragen (staccato, akzent, fermate).
 *
 * Maßeinheit ist der Linienabstand `abstand` (wie im Notensystem); die Glyphen kommen aus Bravura (SMuFL, Schriftgröße
 * vier Linienabstände). Eine Lücke ist ein gestrichelter Kasten mit Fragezeichen, so breit wie ihre Dauer.
 */
import { auftaktVersatz, balkenGruppen, dauer, taktDauer, type RhythmusElement, type Taktart } from "./rhythmus.ts";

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
/** Länge eines Balkenstummels (einzelnes Sechzehntel in einer Gruppe) in Linienabständen */
const STUMMEL = 1.2;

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
  /** Dauer des Auftakts in Sechzehnteln (Summe der Elemente vor dem ersten Taktstrich); der Schlussstrich steht dann immer am Ende */
  auftakt?: number;
  abstand?: number;
  /** Farbe je Element (Index), z. B. nach dem Prüfen */
  arten?: readonly (ElementArt | undefined)[];
  beschreibung?: string;
  /** Strich am Zeilenende, wenn die Zeile auf einem Taktstrich endet: Schlussstrich (Standard) oder einfacher Strich (Zeile geht weiter) */
  ende?: "schluss" | "strich";
  /** Höhe nur so groß wie nötig (ohne Platz für Hälse, Zeichen oder Taktangabe, die nicht vorkommen), z. B. in Karten und Knöpfen */
  knapp?: boolean;
}

const istLuecke = (e: ZeilenEintrag): e is { luecke: true; dauer: number } => "luecke" in e;
const dauerVon = (e: ZeilenEintrag) => (istLuecke(e) ? e.dauer : dauer(e));

/** Breite eines Elements in Linienabständen: wächst mit der Dauer, damit lange Noten Platz bekommen */
function breiteVon(e: ZeilenEintrag): number {
  // Eine Lücke ist immer gleich breit: Ihre Breite soll nicht verraten, wie lang die fehlende Note ist
  if (istLuecke(e)) return 3.8;
  return 2.4 + dauer(e) * 0.32 + (e.punkt ? 0.8 : 0);
}

const hatFermate = (elemente: readonly ZeilenEintrag[]) => elemente.some((e) => !istLuecke(e) && e.zeichen === "fermate");
/** Zusätzlicher Platz über der Zeile für Fermaten (in Linienabständen) */
const FERMATE_OBEN = 1.2;

interface Anordnung {
  /** x-Anfang jedes Elements in Linienabständen */
  xs: number[];
  /** x-Stellen der Taktstriche in Linienabständen */
  striche: number[];
  /** Der letzte Strich steht am Ende der Zeile (Schlussstrich) */
  schluss: boolean;
  /** Breite der Zeichnung in Linienabständen */
  breite: number;
}

/** Positionen der Elemente und Taktstriche; mit Auftakt rücken die Striche um den Versatz, der Schlussstrich steht immer am Ende */
function anordnung(p: Pick<RhythmusProps, "elemente" | "takt" | "taktartZeigen" | "auftakt">): Anordnung {
  const mitTakt = p.takt && p.taktartZeigen !== false;
  const voll = p.takt ? taktDauer(p.takt) : Infinity;
  const versatz = p.takt && p.auftakt ? auftaktVersatz(p.takt, p.auftakt) : 0;
  const xs: number[] = [];
  const striche: number[] = [];
  let x = mitTakt ? 3.4 : 0.8;
  let zeit = 0;
  for (const e of p.elemente) {
    xs.push(x);
    x += breiteVon(e);
    zeit += dauerVon(e);
    if ((zeit + versatz) % voll === 0) {
      striche.push(x + 0.6);
      x += 1.8;
    }
  }
  let schluss = !!p.takt && zeit > 0 && (zeit + versatz) % voll === 0;
  if (p.takt && p.auftakt && zeit > 0 && !schluss) {
    striche.push(x + 0.6);
    x += 1.8;
    schluss = true;
  }
  return { xs, striche, schluss, breite: x + 0.6 };
}

/** Eine Zeile eines umbrochenen Rhythmus: Elemente ab `start`, Taktangabe nur in der ersten, Schlussstrich nur in der letzten */
export interface RhythmusZeileTeil {
  start: number;
  elemente: readonly ZeilenEintrag[];
  auftakt?: number;
  taktartZeigen?: boolean;
  ende: "schluss" | "strich";
}

/**
 * Umbruch eines langen Rhythmus in Zeilen aus ganzen Takten (wie im Notensatz), so dass keine Zeile breiter als `maxBreite` Pixel
 * wird, wenn das geht; die Zeilen sind möglichst gleich breit. Ohne Taktart, mit nur einem Takt oder wenn alles passt: eine Zeile.
 * Ein Auftakt bleibt mit dem ersten vollen Takt in einer Zeile.
 */
export function rhythmusZeilen(p: Pick<RhythmusProps, "elemente" | "takt" | "taktartZeigen" | "abstand" | "auftakt">, maxBreite: number): RhythmusZeileTeil[] {
  const ganz: RhythmusZeileTeil[] = [{ start: 0, elemente: p.elemente, auftakt: p.auftakt, taktartZeigen: p.taktartZeigen, ende: "schluss" }];
  const s = p.abstand ?? 12;
  if (!p.takt || rhythmusMasse(p).breite <= maxBreite) return ganz;
  // Takte als Abschnitte [von, bis) der Elemente; ein Auftakt gehört zum ersten vollen Takt
  const voll = taktDauer(p.takt);
  const versatz = p.auftakt ? auftaktVersatz(p.takt, p.auftakt) : 0;
  const grenzen: number[] = [];
  let zeit = 0;
  p.elemente.forEach((e, i) => {
    zeit += dauerVon(e);
    if ((zeit + versatz) % voll === 0) grenzen.push(i + 1);
  });
  if (p.auftakt && grenzen.length > 1) grenzen.shift();
  if (grenzen[grenzen.length - 1] !== p.elemente.length) grenzen.push(p.elemente.length);
  if (grenzen.length < 2) return ganz;
  const takte = grenzen.map((bis, k) => ({ von: k === 0 ? 0 : grenzen[k - 1], bis }));
  const breite = (von: number, bis: number, erste: boolean) =>
    rhythmusMasse({ elemente: p.elemente.slice(von, bis), takt: p.takt, taktartZeigen: erste ? p.taktartZeigen : false, abstand: s, auftakt: erste ? p.auftakt : undefined }).breite;
  // kleinste Zeilenzahl, bei der alle Zeilen passen; je Zeilenzahl die Aufteilung mit der schmalsten breitesten Zeile (wenige Takte: alle Möglichkeiten)
  let beste: number[] | null = null;
  let besteMax = Infinity;
  for (let n = 2; n <= takte.length && !beste; n++) {
    const suche = (ab: number, rest: number, schnitte: number[]) => {
      if (rest === 1) {
        const alle = [...schnitte, takte.length];
        let max = 0;
        alle.forEach((bis, z) => (max = Math.max(max, breite(takte[z === 0 ? 0 : alle[z - 1]].von, takte[bis - 1].bis, z === 0))));
        if (max < besteMax) [besteMax, beste] = [max, alle];
        return;
      }
      for (let k = ab + 1; k <= takte.length - rest + 1; k++) suche(k, rest - 1, [...schnitte, k]);
    };
    suche(0, n, []);
    if (besteMax > maxBreite && n < takte.length) beste = null, besteMax = Infinity;
  }
  if (!beste) return ganz;
  const schnitte: number[] = beste;
  return schnitte.map((bis, z) => {
    const von = takte[z === 0 ? 0 : schnitte[z - 1]].von;
    const ende = takte[bis - 1].bis;
    return { start: von, elemente: p.elemente.slice(von, ende), auftakt: z === 0 ? p.auftakt : undefined, taktartZeigen: z === 0 ? p.taktartZeigen : false, ende: z === schnitte.length - 1 ? "schluss" : "strich" };
  });
}

export interface RhythmusMasse {
  breite: number;
  hoehe: number;
}

/**
 * Platz über und unter der Linie in Linienabständen. Standard: immer gleich (4,6 und 2,6), damit Zeilen gleich hoch sind.
 * Knapp: oben Platz für Hälse nur, wenn eine Note mit Hals vorkommt, unten für Staccato und Akzent nur, wenn eines vorkommt.
 */
function hoehen(p: Pick<RhythmusProps, "elemente" | "takt" | "taktartZeigen" | "ohneLinie" | "knapp">): { oben: number; unten: number } {
  const fermate = hatFermate(p.elemente) ? FERMATE_OBEN : 0;
  if (!p.knapp) return { oben: 4.6 + fermate, unten: 2.6 };
  const noten = p.elemente.filter((e): e is RhythmusElement => !istLuecke(e) && !e.pause);
  const hals = noten.some((e) => e.wert !== 1);
  const zeichenUnten = noten.some((e) => e.zeichen === "staccato" || e.zeichen === "akzent");
  const takt = p.takt && p.taktartZeigen !== false;
  const lueckeDa = p.elemente.some(istLuecke);
  const oben = Math.max(hals ? HALS_LAENGE + 0.5 : 0, takt || !p.ohneLinie ? 2.2 : 0, lueckeDa ? 3.4 : 0, 1.8) + fermate;
  const unten = Math.max(zeichenUnten ? 2.3 : 0, takt || !p.ohneLinie ? 2.2 : 0, lueckeDa ? 1.6 : 0, 1.6);
  return { oben, unten };
}

/** Breite und Höhe der Zeichnung in Pixeln (für Layout ohne Zeichnen) */
export function rhythmusMasse(p: Pick<RhythmusProps, "elemente" | "takt" | "taktartZeigen" | "abstand" | "auftakt" | "ohneLinie" | "knapp">): RhythmusMasse {
  const s = p.abstand ?? 12;
  const h = hoehen(p);
  return { breite: Math.ceil(anordnung(p).breite * s), hoehe: Math.ceil((h.oben + h.unten) * s) };
}

export function Rhythmus(p: RhythmusProps) {
  const s = p.abstand ?? 12;
  const { breite, hoehe } = rhythmusMasse(p);
  const linieY = hoehen(p).oben * s;
  const mitTakt = p.takt && p.taktartZeigen !== false;
  const lage = anordnung(p);
  const xs = lage.xs.map((v) => v * s);
  const striche = lage.striche.map((v) => v * s);
  const letzterVoll = lage.schluss && p.ende !== "strich";

  const gruppen = balkenGruppen(p.elemente, p.takt, p.auftakt ?? 0);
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
              {e.zeichen === "fermate" && <Fermate cx={xs[i] + 1.05 * s} y={linieY - 2.7 * s} s={s} farbe={farbe} />}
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
            {e.zeichen === "staccato" && <circle cx={kopfX(i) + (kopfBreite / 2) * s} cy={linieY + 1.25 * s} r={Math.max(1.8, 0.24 * s)} />}
            {e.zeichen === "akzent" && (
              <polyline
                points={`${kopfX(i) + (kopfBreite / 2 - 0.8) * s},${linieY + 0.85 * s} ${kopfX(i) + (kopfBreite / 2 + 0.8) * s},${linieY + 1.35 * s} ${kopfX(i) + (kopfBreite / 2 - 0.8) * s},${linieY + 1.85 * s}`}
                fill="none"
                stroke={farbe}
                strokeWidth={Math.max(1.5, 0.17 * s)}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {e.zeichen === "fermate" && <Fermate cx={kopfX(i) + (kopfBreite / 2) * s} y={e.wert === 1 ? linieY - 1.6 * s : halsTop - 0.7 * s} s={s} farbe={farbe} />}
          </g>
        );
      })}
      {gruppen.map((g) => {
        const erstes = g[0];
        const letztes = g[g.length - 1];
        const farbe = FARBE[p.arten?.[erstes] ?? "normal"];
        const x1 = halsX(erstes) - (HALS_DICKE / 2) * s;
        const x2 = halsX(letztes) + (HALS_DICKE / 2) * s;
        const istSechzehntel = (i: number) => (p.elemente[i] as RhythmusElement).wert === 16;
        // zweiter Balken über jede Folge benachbarter Sechzehntel; ein einzelnes Sechzehntel bekommt einen Stummel zur Gruppenmitte hin
        const zweite: { von: number; bis: number }[] = [];
        let k = 0;
        while (k < g.length) {
          if (!istSechzehntel(g[k])) {
            k++;
            continue;
          }
          let m = k;
          while (m + 1 < g.length && istSechzehntel(g[m + 1])) m++;
          if (m > k) zweite.push({ von: halsX(g[k]) - (HALS_DICKE / 2) * s, bis: halsX(g[m]) + (HALS_DICKE / 2) * s });
          else {
            const x = halsX(g[k]);
            const nachRechts = k === 0;
            zweite.push({ von: nachRechts ? x - (HALS_DICKE / 2) * s : x - STUMMEL * s, bis: nachRechts ? x + STUMMEL * s : x + (HALS_DICKE / 2) * s });
          }
          k = m + 1;
        }
        return (
          <g key={`b${erstes}`} fill={farbe}>
            <rect x={x1} y={halsTop} width={x2 - x1} height={BALKEN_DICKE * s} />
            {zweite.map((z, j) => (
              <rect key={j} x={z.von} y={halsTop + 0.75 * s} width={z.bis - z.von} height={BALKEN_DICKE * s} />
            ))}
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

/** Fermate: Halbbogen mit Punkt darunter; `y` ist die Grundlinie des Bogens, `cx` seine Mitte */
function Fermate({ cx, y, s, farbe }: { cx: number; y: number; s: number; farbe: string }) {
  const rx = 1.2 * s;
  const ry = 1.1 * s;
  return (
    <g>
      <path d={`M ${cx - rx} ${y} A ${rx} ${ry} 0 0 1 ${cx + rx} ${y}`} fill="none" stroke={farbe} strokeWidth={Math.max(1.5, 0.17 * s)} strokeLinecap="round" />
      <circle cx={cx} cy={y - 0.3 * s} r={Math.max(1.6, 0.22 * s)} fill={farbe} />
    </g>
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
