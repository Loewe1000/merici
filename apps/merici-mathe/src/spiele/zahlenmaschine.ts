// Die Zahlenmaschine (Klasse 6, Kapitel 4, Kommaverschiebung): Aus Bausteinen (mal 10, durch 100, mal 0,1 …) baut das Kind eine
// Kette, die die Eingangszahl in die Zielzahl verwandelt. Jeder Baustein verschiebt das Komma, die Ziffern bleiben gleich.
// Stufe 1: freie Kette, höchstens 2 Bausteine aus mal/durch 10 und 100. Ab der dritten Aufgabe steht ein Baustein in die
// falsche Richtung schon fest, er muss mit zwei weiteren ausgeglichen werden. Stufe 2: auch mal/durch 0,1 und 0,01 (Teilen durch
// 0,1 macht größer!). Stufe 3: Kette mit festen Bausteinen und zwei Lücken, die das Kind füllt, im Wechsel mit „rückwärts“:
// Die Kette ist fertig, die Eingangszahl fehlt und das Kind tippt sie ein.
// Der vierte Auftrag ist besonders: Eine Station klemmt und rechnet ihre Operation zweimal. Das muss man mitdenken.
import { ganz, misch, waehle, type Rnd, type Stufe } from "./hilfen-k6";

/** Dezimalzahl als Ziffernfolge m mal 10 hoch e (exakt, ohne Gleitkomma) */
export interface Dez { m: number; e: number }
export interface Baustein { id: string; text: string; /** Stellen, um die das Komma nach rechts wandert (negativ: nach links) */ stellen: number }

export const dez = (m: number, e: number): Dez => {
  while (m !== 0 && m % 10 === 0) { m /= 10; e += 1; }
  return { m, e };
};
export const dezGleich = (a: Dez, b: Dez) => a.m === b.m && a.e === b.e;
export const mitBaustein = (x: Dez, b: Baustein): Dez => ({ m: x.m, e: x.e + b.stellen });

/** Schreibweise mit Komma, Tausender mit schmalem Abstand */
export function dezText(x: Dez): string {
  let ziffern = String(Math.abs(x.m));
  let ganzTeil: string, rest = "";
  if (x.e >= 0) ganzTeil = ziffern + "0".repeat(x.e);
  else {
    ziffern = ziffern.padStart(-x.e + 1, "0");
    ganzTeil = ziffern.slice(0, ziffern.length + x.e);
    rest = ziffern.slice(ziffern.length + x.e);
  }
  if (ganzTeil.length > 4) ganzTeil = ganzTeil.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return (x.m < 0 ? "−" : "") + ganzTeil + (rest ? "," + rest : "");
}

const B = (id: string, text: string, stellen: number): Baustein => ({ id, text, stellen });
export const BAUSTEINE: Record<string, Baustein> = {
  mal10: B("mal10", "· 10", 1), mal100: B("mal100", "· 100", 2), durch10: B("durch10", ": 10", -1), durch100: B("durch100", ": 100", -2),
  mal01: B("mal01", "· 0,1", -1), mal001: B("mal001", "· 0,01", -2), durch01: B("durch01", ": 0,1", 1), durch001: B("durch001", ": 0,01", 2),
};
export const PALETTE_EINFACH = ["mal10", "durch10", "mal100", "durch100"].map((k) => BAUSTEINE[k]);
export const PALETTE_ALLE = ["mal10", "durch10", "mal01", "durch01", "mal100", "durch100", "mal001", "durch001"].map((k) => BAUSTEINE[k]);

export interface MaschinenRunde {
  eingang: Dez;
  ziel: Dez;
  palette: Baustein[];
  /** Plätze der Kette; null = frei zu füllen */
  plaetze: (Baustein | null)[];
  /** höchstens so viele Bausteine (nur Stufe 1 und 2, sonst Zahl der Plätze) */
  max: number;
  luecken: boolean;
  /** Kette ist fertig, das Kind tippt die Eingangszahl (Stufe 3, jede zweite Runde) */
  rueckwaerts: boolean;
  /** Platz, der klemmt: Sein Baustein rechnet zweimal */
  klemmt?: number;
}
/** die Rechnungen, die wirklich passieren: der Baustein auf dem klemmenden Platz zweimal */
export const wirksam = (plaetze: readonly (Baustein | null)[], klemmt?: number): Baustein[] => plaetze.flatMap((b, i) => (!b ? [] : i === klemmt ? [b, b] : [b]));
/** der Auftrag (0 gezählt), in dem eine Station klemmt */
export const KLEMM_AUFTRAG = 3;

/** Zahl am Ende der Kette */
export function laufe(eingang: Dez, kette: Baustein[]): Dez[] {
  const werte = [eingang];
  for (const b of kette) werte.push(mitBaustein(werte[werte.length - 1], b));
  return werte;
}

const EINGAENGE: Record<Stufe, Dez[]> = {
  1: [dez(45, -1), dez(7, 0), dez(36, 0), dez(125, -1), dez(8, 1), dez(23, -1), dez(6, 1), dez(25, 1), dez(4, 2)],
  2: [dez(45, -1), dez(36, -3), dez(72, -2), dez(305, -2), dez(9, -1), dez(48, -3), dez(125, -2), dez(6, -1)],
  3: [dez(36, -3), dez(45, -1), dez(72, -2), dez(305, -2), dez(9, -1), dez(48, -2), dez(125, -1), dez(7, 0)],
};

/** Die Kette, mit der die Runde gebaut wurde (nur für den Test und Rückmeldungen) */
export function maschinenRunde(stufe: Stufe, rnd: Rnd, nr = 0): MaschinenRunde {
  const r = baueRunde(stufe, rnd, nr);
  if (nr !== KLEMM_AUFTRAG) return r;
  // Stufe 1 ab hier mit fester Station: es klemmt die erste freie dahinter; rückwärts klemmt eine feste Station
  const klemmt = r.rueckwaerts ? 1 : r.plaetze.findIndex((p) => p === null);
  let ziel = r.ziel;
  if (r.rueckwaerts) ziel = { m: r.eingang.m, e: r.ziel.e + r.plaetze[klemmt]!.stellen };
  const neu: MaschinenRunde = { ...r, ziel, klemmt };
  // das Ziel soll sich vom Eingang unterscheiden und nicht mit einer einzigen Station ohne die klemmende erledigt sein
  // Zahl und Zwischenzahlen bleiben in der Stellenwerttafel (höchstens 6 Nachkommastellen)
  const zuLang = dezText(ziel).length > 9 || (r.rueckwaerts && laufe(r.eingang, wirksam(r.plaetze, klemmt)).some((w) => w.e < -6 || dezText(w).length > 9));
  if (zuLang || ziel.e === r.eingang.e || (!r.rueckwaerts && (Math.abs(ziel.e - r.eingang.e) < 2 || !loesbar(neu)))) return maschinenRunde(stufe, rnd, nr);
  return neu;
}
function baueRunde(stufe: Stufe, rnd: Rnd, nr: number): MaschinenRunde {
  const eingang = waehle(rnd, EINGAENGE[stufe]);
  if (stufe < 3) {
    const palette = stufe === 1 ? PALETTE_EINFACH : PALETTE_ALLE;
    // Stufe 1: Verschiebung 2 oder 3 (3 braucht zwei Bausteine), Stufe 2: 1 bis 4, in beide Richtungen
    const s = (stufe === 1 ? waehle(rnd, [2, 3, 3]) : ganz(rnd, 1, 4)) * (rnd() < 0.5 ? -1 : 1);
    const ziel = { m: eingang.m, e: eingang.e + s };
    if (stufe === 1 && nr >= 2) {
      const gegen = BAUSTEINE[s > 0 ? "durch10" : "mal10"];
      return { eingang, ziel, palette, plaetze: [gegen, null, null], max: 3, luecken: false, rueckwaerts: false };
    }
    return { eingang, ziel, palette, plaetze: [null, null], max: 2, luecken: false, rueckwaerts: false };
  }
  if (nr % 2 === 1) {
    // rückwärts: drei feste Bausteine, die Eingangszahl ist gesucht
    const kette = misch(rnd, PALETTE_ALLE).slice(0, 3);
    const s = kette.reduce((a, b) => a + b.stellen, 0);
    if (s === 0) return baueRunde(stufe, rnd, nr);
    return { eingang, ziel: { m: eingang.m, e: eingang.e + s }, palette: PALETTE_ALLE, plaetze: kette, max: 3, luecken: false, rueckwaerts: true };
  }
  // Stufe 3: vier Plätze, zwei feste Bausteine, zwei Lücken
  const feste = misch(rnd, PALETTE_ALLE).slice(0, 2);
  const luecken = misch(rnd, [0, 1, 2, 3]).slice(0, 2).sort();
  const gesamt = ganz(rnd, 1, 4) * (rnd() < 0.5 ? -1 : 1);
  const plaetze: (Baustein | null)[] = [null, null, null, null];
  let fi = 0;
  for (let i = 0; i < 4; i++) if (!luecken.includes(i)) plaetze[i] = feste[fi++];
  const festSumme = plaetze.reduce((a, b) => a + (b ? b.stellen : 0), 0);
  // das Ziel liegt „gesamt“ Stellen neben der Eingangszahl, die Lücken müssen also gesamt − festSumme leisten (höchstens ±4)
  const fehlt = gesamt - festSumme;
  if (Math.abs(fehlt) > 4 || fehlt === 0 && rnd() < 0.7) return baueRunde(stufe, rnd, nr);
  return { eingang, ziel: { m: eingang.m, e: eingang.e + gesamt }, palette: PALETTE_ALLE, plaetze, max: 4, luecken: true, rueckwaerts: false };
}

/** Gibt es eine Belegung der freien Plätze, die das Ziel trifft (und nicht mehr als max Bausteine)? */
export function loesbar(r: MaschinenRunde): boolean {
  if (r.rueckwaerts) return true;
  const frei = r.plaetze.map((p, i) => (p ? -1 : i)).filter((i) => i >= 0);
  const probiere = (k: number, kette: (Baustein | null)[]): boolean => {
    if (k === frei.length) {
      const bs = kette.filter((b): b is Baustein => !!b);
      if (!r.luecken && bs.length === 0) return false;
      return bs.length <= r.max && dezGleich(laufe(r.eingang, wirksam(kette, r.klemmt)).slice(-1)[0], r.ziel);
    }
    const optionen: (Baustein | null)[] = r.luecken ? r.palette : [null, ...r.palette];
    for (const o of optionen) { kette[frei[k]] = o; if (probiere(k + 1, kette)) return true; }
    kette[frei[k]] = null;
    return false;
  };
  return probiere(0, [...r.plaetze]);
}

/** Rückmeldung, wenn die Kette nicht trifft: wohin das Komma noch muss, ohne die Bausteine zu verraten */
export function maschinenRueckmeldung(r: MaschinenRunde, kette: Baustein[], eingabeZahl = false): string {
  const werte = laufe(r.eingang, kette);
  const ende = werte[werte.length - 1];
  const noch = (r.ziel.e - ende.e);
  const lauf = werte.map(dezText).join(" → ");
  const richtung = noch > 0 ? "weiter nach rechts" : "weiter nach links";
  return `In deiner Maschine entstehen ${lauf}. Gesucht ist ${dezText(r.ziel)}. ${eingabeZahl ? "Das Komma deiner Eingangszahl" : "Das Komma"} muss noch ${richtung}.`;
}

/** Eingabe des Kindes als Dezimalzahl lesen („0,36“, „4.5“, „360“); null = keine Zahl */
export function leseDez(text: string): Dez | null {
  const t = text.trim().replace(/[\s\u202f\u00a0]/g, "").replace(".", ",");
  if (!/^\d+(,\d+)?$/.test(t) || t.length > 12) return null;
  const [g, k = ""] = t.split(",");
  return dez(Number(g + k), -k.length);
}
