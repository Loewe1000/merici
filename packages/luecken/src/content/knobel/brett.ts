// Stand eines Bretts und die Züge darauf: rein, ohne Oberfläche. Jeder Zug liefert einen neuen Stand (oder denselben, wenn er nichts ändert).
import { KREUZ } from "./zellen";
import { zahlAus } from "./rechnen";
import type { BauenBrett, Brett, FaerbenBrett, Karte, KartenBrett, PunkteBrett, Stand, StandVon, Teil, ZahlenBrett, ZahlFeld, Zelle } from "./typen";

export type Platz = Extract<Teil, { k: "platz" }>;
export const plaetzeVon = (brett: KartenBrett): Platz[] => brett.teile.filter((teil): teil is Platz => teil.k === "platz");
export const kartenWert = (karte: Karte | undefined): number | null => (karte ? karte.wert ?? zahlAus(karte.text) : null);
export const stellenVon = (brett: ZahlenBrett, feld: number): number => brett.felder[feld]?.stellen ?? 3;
/** Feld, das man nur mit Knöpfen verstellt: Es ist nie leer und beginnt bei 0 */
export const nurKnoepfe = (feld: ZahlFeld | undefined): boolean => feld?.stell === "stufen" || feld?.stell === "schalter";
/** Zahl in einem Feld („−1“ nur bei Feldern mit Knöpfen); null = leer oder keine Zahl */
export const feldZahl = (text: string | undefined): number | null => (text === undefined ? null : text.startsWith("-") ? (zahlAus(text.slice(1)) === null ? null : -zahlAus(text.slice(1))!) : zahlAus(text));

export function leererStand<B extends Brett>(brett: B): StandVon<B> {
  const stand = ((): Stand => {
    switch (brett.art) {
      case "karten": return { art: "karten", plaetze: plaetzeVon(brett).map((platz, i) => platz.fest ?? brett.start?.[i] ?? null) };
      case "faerben": {
        const farben = Array.from({ length: brett.spalten * brett.zeilen }, () => 0);
        for (const [x, y, farbe] of brett.fest ?? []) farben[y * brett.spalten + x] = farbe;
        return { art: "faerben", farben };
      }
      case "punkte": return { art: "punkte", punkte: [] };
      case "bauen": {
        const hoehen = Array.from({ length: brett.spalten * brett.zeilen }, () => 0);
        for (const [x, y, h] of brett.fest ?? []) hoehen[y * brett.spalten + x] = h;
        return { art: "bauen", hoehen };
      }
      case "zahlen": return { art: "zahlen", texte: brett.felder.map((feld, i) => brett.start?.[i] ?? (nurKnoepfe(feld) ? "0" : "")) };
    }
  })();
  return stand as StandVon<B>;
}

const ganz = (wert: unknown, von: number, bis: number): wert is number => typeof wert === "number" && Number.isInteger(wert) && wert >= von && wert <= bis;

/** Passt ein gespeicherter Stand zu diesem Brett? (Pause, Protokoll, Meldung) */
export function standPasst(brett: Brett, stand: unknown): stand is Stand {
  const s = stand as Partial<Record<string, unknown>> | null;
  if (!s || typeof s !== "object" || s.art !== brett.art) return false;
  switch (brett.art) {
    case "karten": {
      const plaetze = plaetzeVon(brett), n = plaetze.length, p = s.plaetze;
      return Array.isArray(p) && p.length === n && plaetze.every((platz, i) => platz.fest === undefined || p[i] === platz.fest) && (!brett.schalter || p.every((k, i) => k === null || k === i)) && p.every((k) => k === null || ganz(k, 0, brett.karten.length - 1))
        && (!!brett.mehrfach || new Set(p.filter((k) => k !== null)).size === p.filter((k) => k !== null).length);
    }
    case "faerben": return Array.isArray(s.farben) && s.farben.length === brett.spalten * brett.zeilen && s.farben.every((f, i) => (ganz(f, 0, brett.farben) || (!!brett.kreuz && f === KREUZ)) && (f === 0 || !istFrei(brett, i % brett.spalten, Math.floor(i / brett.spalten))))
      && (brett.fest ?? []).every(([x, y, farbe]) => (s.farben as number[])[y * brett.spalten + x] === farbe);
    case "punkte": return Array.isArray(s.punkte) && s.punkte.length <= (brett.hoechstens ?? 40) && s.punkte.every((p) => Array.isArray(p) && p.length === 2 && ganz(p[0], 0, brett.xMax) && ganz(p[1], 0, brett.yMax) && !(brett.fest ?? []).some((f) => f.bei[0] === p[0] && f.bei[1] === p[1]))
      && new Set(s.punkte.map(String)).size === s.punkte.length
      && (s.gestrichen === undefined || (Array.isArray(s.gestrichen) && s.gestrichen.every((i) => ganz(i, 0, (brett.fest?.length ?? 0) - 1))));
    case "bauen": return Array.isArray(s.hoehen) && s.hoehen.length === brett.spalten * brett.zeilen && s.hoehen.every((h, i) => ganz(h, 0, brett.hoch) && (h === 0 || !istBaum(brett, i % brett.spalten, Math.floor(i / brett.spalten))))
      && (brett.fest ?? []).every(([x, y, h]) => (s.hoehen as number[])[y * brett.spalten + x] === h);
    case "zahlen": return Array.isArray(s.texte) && s.texte.length === brett.felder.length && s.texte.every((t) => typeof t === "string" && t.length <= 12)
      && s.texte.every((t, i) => !nurKnoepfe(brett.felder[i]) || imBereich(brett.felder[i], feldZahl(t as string)));
  }
}

/** Ist die Zahl für dieses Feld erlaubt? */
export const imBereich = (feld: ZahlFeld | undefined, zahl: number | null): boolean => zahl !== null && zahl >= (feld?.von ?? 0) && zahl <= (feld?.bis ?? Infinity);

export const gleicherStand = (a: Stand, b: Stand): boolean => JSON.stringify(a) === JSON.stringify(b);
export const istLeer = (brett: Brett, stand: Stand): boolean => gleicherStand(stand, leererStand(brett));

const ZAHLWORT = ["null", "eine", "zwei", "drei", "vier", "fünf", "sechs"];

/** Was fehlt, bevor sich Prüfen lohnt? null = vollständig. Zählt nie als Fehlversuch. */
export function wasFehlt(brett: Brett, stand: Stand): string | null {
  if (brett.art === "karten" && stand.art === "karten") {
    const uebrig = brett.karten.length - new Set(stand.plaetze.filter((k) => k !== null)).size;
    if (brett.fertig === "karten" && !brett.mehrfach) return uebrig === 0 ? null : brett.fehlt ?? (uebrig === 1 ? "Eine Karte liegt noch nicht." : `${uebrig} Karten liegen noch nicht.`);
    if (brett.fertig) return brett.schalter || !istLeer(brett, stand) ? null : brett.fehlt ?? "Leg zuerst eine Karte.";
    const leer = stand.plaetze.filter((k) => k === null).length;
    if (leer && brett.fehlt) return brett.fehlt;
    return leer === 0 ? null : leer === 1 ? "Ein Platz ist noch frei." : `${leer} Plätze sind noch frei.`;
  }
  if (brett.art === "zahlen" && stand.art === "zahlen") {
    const zahlen = stand.texte.map(feldZahl), leer = zahlen.filter((z) => z === null).length;
    if (!leer) {
      const kurz = brett.felder.findIndex((feld, i) => feld.genau && stand.texte[i].length < stellenVon(brett, i));
      if (kurz >= 0) return `Die Zahl braucht ${ZAHLWORT[stellenVon(brett, kurz)] ?? stellenVon(brett, kurz)} Ziffern.`;
      const fremd = brett.felder.find((feld, i) => !imBereich(feld, zahlen[i]));
      if (fremd) return fremd.bis === undefined ? `${fremd.titel ?? fremd.name}: Die Zahl muss mindestens ${fremd.von ?? 0} sein.` : `${fremd.titel ?? fremd.name}: Erlaubt sind Zahlen von ${fremd.von ?? 0} bis ${fremd.bis}.`;
      if (brett.felder.every(nurKnoepfe) && istLeer(brett, stand)) return "Stelle zuerst etwas ein.";
      const rest = brett.vorrat ? brett.vorrat.summe - zahlen.reduce<number>((a, z) => a + (z ?? 0), 0) : 0;
      return rest > 0 ? `Es ${rest === 1 ? "ist" : "sind"} noch ${rest} ${brett.vorrat!.name} übrig. Alle sollen verwendet werden.` : null;
    }
    return leer === 0 ? null : brett.felder.length === 1 ? "Trag zuerst eine Zahl ein." : leer === 1 ? "Ein Feld ist noch leer." : `${leer} Felder sind noch leer.`;
  }
  // Merkzeichen (Kreuz, durchgestrichene Zeile) sind noch kein Versuch
  const nurGemerkt = (brett.art === "faerben" && stand.art === "faerben" && !istLeer(brett, stand) && gleicherStand({ art: "faerben", farben: stand.farben.map((f) => (f === 3 ? 0 : f)) }, leererStand(brett))) || (stand.art === "punkte" && stand.punkte.length === 0);
  if (!nurGemerkt && !istLeer(brett, stand)) return null;
  if (brett.art === "faerben" && brett.lampen) return "Es hat noch kein Kind gedrückt.";
  return brett.art === "punkte" ? "Setz zuerst einen Punkt." : brett.art === "bauen" ? "Setz zuerst einen Würfel." : brett.art === "faerben" && brett.form === "paket" ? "Färbe zuerst ein Päckchen." : "Färbe zuerst ein Kästchen.";
}

// ---------------------------------------------------------------------------
// Karten

type KartenStand = StandVon<KartenBrett>;

/** Liegt dort eine Karte mit Schloss? */
export const istGesperrt = (brett: KartenBrett, platz: number): boolean => plaetzeVon(brett)[platz]?.fest !== undefined;
/** Karte mit Schloss? Sie gehört nicht in den Vorrat. */
const festeKarte = (brett: KartenBrett, karte: number): boolean => plaetzeVon(brett).some((platz) => platz.fest === karte);

/** Nimmt der Platz diese Karte? (nur Zahlen bzw. nur Rechenzeichen, nie ein Platz mit Schloss, beim Wegnehmen nur die eigene) */
export function passtAuf(brett: KartenBrett, karte: number, platz: number): boolean {
  if (istGesperrt(brett, platz) || festeKarte(brett, karte) || (brett.schalter && karte !== platz)) return false;
  const nimmt = plaetzeVon(brett)[platz]?.nimmt;
  if (!nimmt) return platz >= 0 && platz < plaetzeVon(brett).length;
  return (kartenWert(brett.karten[karte]) !== null) === (nimmt === "zahl");
}

/** Karten, die noch im Vorrat liegen */
export const imVorrat = (brett: KartenBrett, stand: KartenStand): boolean[] => brett.karten.map((_, i) => !!brett.mehrfach || !stand.plaetze.includes(i));

/** erster freier Platz, der die Karte nimmt; -1 = keiner */
export const freierPlatz = (brett: KartenBrett, stand: KartenStand, karte?: number): number => stand.plaetze.findIndex((k, i) => k === null && (karte === undefined || passtAuf(brett, karte, i)));

/** Karte aus dem Vorrat auf einen Platz; was dort lag, geht zurück in den Vorrat */
export function legeKarte(brett: KartenBrett, stand: KartenStand, karte: number, platz: number): KartenStand {
  if (!passtAuf(brett, karte, platz) || stand.plaetze[platz] === karte) return stand;
  return { art: "karten", plaetze: stand.plaetze.map((k, i) => (i === platz ? karte : !brett.mehrfach && k === karte ? null : k)) };
}

export function nimmKarte(stand: KartenStand, platz: number, brett?: KartenBrett): KartenStand {
  if (stand.plaetze[platz] === null || stand.plaetze[platz] === undefined || (brett && istGesperrt(brett, platz))) return stand;
  return { art: "karten", plaetze: stand.plaetze.map((k, i) => (i === platz ? null : k)) };
}

/** zwei Plätze tauschen (einer darf leer sein) */
export function tausche(brett: KartenBrett, stand: KartenStand, a: number, b: number): KartenStand {
  const ka = stand.plaetze[a], kb = stand.plaetze[b];
  if (a === b || ka === undefined || kb === undefined || ka === kb || istGesperrt(brett, a) || istGesperrt(brett, b)) return stand;
  if ((ka !== null && !passtAuf(brett, ka, b)) || (kb !== null && !passtAuf(brett, kb, a))) return stand;
  return { art: "karten", plaetze: stand.plaetze.map((k, i) => (i === a ? kb : i === b ? ka : k)) };
}

// ---------------------------------------------------------------------------
// Färben, Punkte, Bauen, Zahlen

export const istFest = (brett: FaerbenBrett | BauenBrett, x: number, y: number): boolean => (brett.fest ?? []).some(([a, b]) => a === x && b === y) || (brett.art === "bauen" && istBaum(brett, x, y));
export const istBaum = (brett: BauenBrett, x: number, y: number): boolean => (brett.baeume ?? []).some(([a, b]) => a === x && b === y);
export const istFrei = (brett: FaerbenBrett, x: number, y: number): boolean => (brett.frei ?? []).some(([a, b]) => a === x && b === y);

export function faerbe(brett: FaerbenBrett, stand: StandVon<FaerbenBrett>, x: number, y: number, farbe: number): StandVon<FaerbenBrett> {
  const i = y * brett.spalten + x;
  if (x < 0 || y < 0 || x >= brett.spalten || y >= brett.zeilen || istFest(brett, x, y) || istFrei(brett, x, y) || stand.farben[i] === farbe) return stand;
  return { art: "faerben", farben: stand.farben.map((f, k) => (k === i ? farbe : f)) };
}

/** Punkt setzen; liegt dort schon einer, wird er weggenommen. Auf gegebenen Punkten liegt nie ein zweiter. */
export function setzePunkt(brett: PunkteBrett, stand: StandVon<PunkteBrett>, [x, y]: Zelle): StandVon<PunkteBrett> {
  if (x < 0 || y < 0 || x > brett.xMax || y > brett.yMax || (brett.fest ?? []).some((p) => p.bei[0] === x && p.bei[1] === y)) return stand;
  if (stand.punkte.some((p) => p[0] === x && p[1] === y)) return { ...stand, punkte: stand.punkte.filter((p) => p[0] !== x || p[1] !== y) };
  if (brett.hoechstens === 1) return { ...stand, punkte: [[x, y]] };
  if (stand.punkte.length >= (brett.hoechstens ?? 40)) return stand;
  return { ...stand, punkte: [...stand.punkte, [x, y]] };
}

/** Punkt auf eine andere Kreuzung ziehen; ist dort schon einer, bleibt alles, wie es ist */
export function verschiebePunkt(brett: PunkteBrett, stand: StandVon<PunkteBrett>, von: Zelle, nach: Zelle): StandVon<PunkteBrett> {
  const belegt = [...(brett.fest ?? []).map((p) => p.bei), ...stand.punkte].some((p) => p[0] === nach[0] && p[1] === nach[1]);
  if (belegt || nach[0] < 0 || nach[1] < 0 || nach[0] > brett.xMax || nach[1] > brett.yMax) return stand;
  return { ...stand, punkte: stand.punkte.map((p) => (p[0] === von[0] && p[1] === von[1] ? nach : p)) };
}

/** Zeile eines Ortes durchstreichen oder wieder gelten lassen (Merkhilfe) */
export function streiche(stand: StandVon<PunkteBrett>, ort: number): StandVon<PunkteBrett> {
  const alt = stand.gestrichen ?? [], neu = alt.includes(ort) ? alt.filter((i) => i !== ort) : [...alt, ort].sort((a, b) => a - b);
  return { art: "punkte", punkte: stand.punkte, ...(neu.length ? { gestrichen: neu } : {}) };
}

/** was beim Tippen auf ein Kästchen als Nächstes kommt (wechsel, kreuz): leer, Farben, Kreuz, wieder leer */
export function naechsteFarbe(brett: FaerbenBrett, farbe: number): number {
  const folge = [0, 1, ...(brett.farben === 2 ? [2] : []), ...(brett.kreuz ? [3] : [])];
  return folge[(folge.indexOf(farbe) + 1) % folge.length];
}

export function baue(brett: BauenBrett, stand: StandVon<BauenBrett>, x: number, y: number, um: 1 | -1): StandVon<BauenBrett> {
  const i = y * brett.spalten + x, hoehe = (stand.hoehen[i] ?? 0) + um;
  if (x < 0 || y < 0 || x >= brett.spalten || y >= brett.zeilen || istFest(brett, x, y) || hoehe < 0 || hoehe > brett.hoch) return stand;
  return { art: "bauen", hoehen: stand.hoehen.map((h, k) => (k === i ? hoehe : h)) };
}

/** Turm auf eine Höhe stellen */
export function stelleTurm(brett: BauenBrett, stand: StandVon<BauenBrett>, x: number, y: number, hoehe: number): StandVon<BauenBrett> {
  const i = y * brett.spalten + x;
  if (x < 0 || y < 0 || x >= brett.spalten || y >= brett.zeilen || istFest(brett, x, y) || hoehe < 0 || hoehe > brett.hoch || stand.hoehen[i] === hoehe) return stand;
  return { art: "bauen", hoehen: stand.hoehen.map((h, k) => (k === i ? hoehe : h)) };
}

/** Karte wegnehmen bzw. wieder hinlegen (brett.schalter) */
export function schalteKarte(brett: KartenBrett, stand: KartenStand, platz: number): KartenStand {
  if (!brett.schalter || istGesperrt(brett, platz) || stand.plaetze[platz] === undefined) return stand;
  return { art: "karten", plaetze: stand.plaetze.map((k, i) => (i === platz ? (k === null ? platz : null) : k)) };
}

/** Taste des Ziffernblocks: Ziffer anhängen, „weg“ = letzte löschen, „leer“ = Feld leeren. Eine Null vorn gibt es nur in Feldern mit fester Länge. */
export function tippe(brett: ZahlenBrett, stand: StandVon<ZahlenBrett>, feld: number, taste: string): StandVon<ZahlenBrett> {
  const alt = stand.texte[feld];
  if (alt === undefined || nurKnoepfe(brett.felder[feld])) return stand;
  const neu = taste === "weg" ? alt.slice(0, -1) : taste === "leer" ? "" : /^\d$/.test(taste) ? (alt === "0" && !brett.felder[feld].genau ? taste : alt + taste) : alt;
  if (neu === alt || neu.length > stellenVon(brett, feld)) return stand;
  return { art: "zahlen", texte: stand.texte.map((t, i) => (i === feld ? neu : t)) };
}

/** Geht dieser Wert in diesem Feld gerade? (Bereich, gemeinsamer Vorrat, aus einem leeren Teich lässt sich nichts abschneiden) */
export function kannStellen(brett: ZahlenBrett, stand: StandVon<ZahlenBrett>, feld: number, wert: number): boolean {
  if (!imBereich(brett.felder[feld], wert)) return false;
  const werte = stand.texte.map((t, i) => (i === feld ? wert : feldZahl(t) ?? 0));
  if (brett.vorrat && wert > (feldZahl(stand.texte[feld]) ?? 0) && werte.reduce((a, b) => a + b, 0) > brett.vorrat.summe) return false;
  const bild = brett.bild;
  if (bild?.art === "teich" && wert < 0) {
    let blaetter = 0;
    for (let i = 0; i < feld; i++) blaetter = blaetter * bild.faktor + werte[i];
    return blaetter * bild.faktor + wert >= 0;
  }
  return true;
}

/** Feld auf eine Zahl stellen (− und +, Schalter); geht es nicht, bleibt alles, wie es ist */
export function stelleZahl(brett: ZahlenBrett, stand: StandVon<ZahlenBrett>, feld: number, wert: number): StandVon<ZahlenBrett> {
  if (stand.texte[feld] === undefined || !kannStellen(brett, stand, feld, wert) || stand.texte[feld] === String(wert)) return stand;
  const texte = stand.texte.map((t, i) => (i === feld ? String(wert) : t));
  // Teich: Wird ein früher Tag kleiner, kann ein späteres Abschneiden ins Leere gehen. Dieser Tag steht dann wieder auf 0.
  if (brett.bild?.art === "teich") {
    let blaetter = 0;
    texte.forEach((t, i) => {
      blaetter = blaetter * (brett.bild as { faktor: number }).faktor + Number(t);
      if (blaetter < 0) { texte[i] = "0"; blaetter -= Number(t); }
    });
  }
  return { art: "zahlen", texte };
}
