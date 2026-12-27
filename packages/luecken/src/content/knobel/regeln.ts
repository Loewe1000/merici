// Register der Messungen und Regeln, ihre eingebauten Fassungen und die Prüfung eines Versuchs. Alles rein: Browser, Server und Tests
// rechnen gleich. In der Aufgabe stehen nur Namen und Daten ({ m: "umfang" }, { r: "soll", … }), nie Funktionen.
// Eigene Regeln meldet eine Blockdatei beim Laden an (knobelRegel, knobelMessung), Name mit der Übung davor: "knobel-teil-lampen.muster".
import { formatNumber } from "../check";
import { figurenZellen, type Figur } from "./zellen";
import { oberflaeche, rechtecke, teile, umfang } from "./figuren";
import { eigeneArt } from "./arten";
import { feldBruch, feldZahl, gleicherStand, istFest, istFrei, kartenBruch, kartenWert, plaetzeVon, standPasst, wasFehlt } from "./brett";
import type { Bruch } from "./bruch";
import { genau } from "./genau";
import { rechne, zahlAus } from "./rechnen";
import type { Anzeige, Brett, KnobelRaetsel, Messung, RegelAngabe, Stand, Zelle } from "./typen";

export type Messwert = number | string | null;

/** Ein Versuch, wie ihn Regeln und Messungen sehen. Fragen an ein Brett anderer Art liefern leere Antworten. */
export interface Versuch {
  brett: Brett;
  stand: Stand;
  /** Karten: Text bzw. Zahl auf einem Platz (null = leer bzw. keine Zahl) */
  text(platz: number): string | null;
  wert(platz: number): number | null;
  /** genauer Wert zum Rechnen mit bruch.ts. Karten: Platz (Nummer); Zahlen: Feld (Nummer oder Name). null = leer bzw. keine Zahl */
  genau(stelle: number | string): Bruch | null;
  /** Karten: Zahl der Plätze */
  plaetze: number;
  /** Färben: Farbe eines Kästchens (0 = leer), alle Kästchen einer Farbe (ohne Angabe: alle gefärbten) */
  farbe(x: number, y: number): number;
  gefaerbt(farbe?: number): Zelle[];
  /** Punkte: gesetzte Punkte */
  punkte: readonly Zelle[];
  /** Bauen: Höhe eines Feldes, alle Höhen zeilenweise */
  hoehe(x: number, y: number): number;
  hoehen: readonly number[];
  /** Zahlen: Wert eines Feldes (Nummer oder Name) */
  zahl(feld: number | string): number | null;
  /** Messwert, eingebaut oder angemeldet */
  messe(messung: Messung): Messwert;
}

export type KnobelMessung = (versuch: Versuch, daten: Messung) => Messwert;
/**
 * null = erfüllt, sonst ein sachlicher Satz, was noch nicht passt (nie die Lösung). Mit stellen leuchtet auf, wovon der Satz spricht:
 * Kästchen bzw. Punkte [x, y], Würfel [Spalte, Zeile, Höhe].
 */
export type KnobelRegel = (versuch: Versuch, daten: RegelAngabe) => string | { text: string; stellen: number[][] } | null;

const messungen = new Map<string, KnobelMessung>();
const regeln = new Map<string, KnobelRegel>();
export function knobelMessung(name: string, messung: KnobelMessung): void { messungen.set(name, messung); }
export function knobelRegel(name: string, regel: KnobelRegel): void { regeln.set(name, regel); }

export function versuch(brett: Brett, stand: Stand): Versuch {
  const v: Versuch = {
    brett, stand,
    plaetze: brett.art === "karten" ? plaetzeVon(brett).length : 0,
    text: (platz) => { const k = brett.art === "karten" && stand.art === "karten" ? stand.plaetze[platz] : null; return brett.art === "karten" && k !== null && k !== undefined ? brett.karten[k]?.text ?? null : null; },
    wert: (platz) => { const k = brett.art === "karten" && stand.art === "karten" ? stand.plaetze[platz] : null; return brett.art === "karten" && k !== null && k !== undefined ? kartenWert(brett.karten[k]) : null; },
    farbe: (x, y) => (brett.art === "faerben" && stand.art === "faerben" && x >= 0 && y >= 0 && x < brett.spalten && y < brett.zeilen ? stand.farben[y * brett.spalten + x] : 0),
    gefaerbt: (farbe) => (brett.art === "faerben" && stand.art === "faerben" ? figurenZellen(stand.farben, brett.spalten, farbe).filter(([x, y]) => farbe !== 0 || !istFrei(brett, x, y)) : []),
    punkte: stand.art === "punkte" ? stand.punkte : [],
    hoehe: (x, y) => (brett.art === "bauen" && stand.art === "bauen" && x >= 0 && y >= 0 && x < brett.spalten && y < brett.zeilen ? stand.hoehen[y * brett.spalten + x] : 0),
    hoehen: stand.art === "bauen" ? stand.hoehen : [],
    zahl: (feld) => {
      if (brett.art !== "zahlen" || stand.art !== "zahlen") return null;
      const i = typeof feld === "number" ? feld : brett.felder.findIndex((f) => f.name === feld);
      return feldZahl(stand.texte[i]);
    },
    genau: (stelle) => {
      if (brett.art === "karten" && stand.art === "karten") { const k = typeof stelle === "number" ? stand.plaetze[stelle] : null; return k === null || k === undefined ? null : kartenBruch(brett.karten[k]); }
      if (brett.art !== "zahlen" || stand.art !== "zahlen") return null;
      return feldBruch(stand.texte[typeof stelle === "number" ? stelle : brett.felder.findIndex((f) => f.name === stelle)]);
    },
    messe: (messung) => {
      const fn = messungen.get(messung.m);
      if (!fn) throw new Error(`Knobelbrett: Messung „${messung.m}“ ist nicht angemeldet`);
      return fn(v, messung);
    },
  };
  return Object.assign(v, eigeneArt(brett.art)?.versuch?.(brett, stand));
}

// ---------------------------------------------------------------------------
// Eingebaute Messungen

const liste = (wert: unknown): number[] => (Array.isArray(wert) ? wert.filter((x): x is number => typeof x === "number") : []);
const summeVon = (werte: readonly (number | null)[]): number | null => (werte.length && werte.every((w): w is number => w !== null) ? genau(werte.reduce((a, b) => a + b, 0)) : null);
/** Zahl aus Ziffernplätzen (von links nach rechts) */
const zahlVon = (v: Versuch, plaetze: readonly number[]): number | null => {
  const ziffern = plaetze.map((p) => v.wert(p));
  return ziffern.length && ziffern.every((z) => z !== null) ? Number(ziffern.join("")) : null;
};

/** Karten: Summe der Zahlen auf den Plätzen. Daten: plaetze (fehlt = alle) */
knobelMessung("summe", (v, d) => summeVon((d.plaetze ? liste(d.plaetze) : Array.from({ length: v.plaetze }, (_, i) => i)).map((p) => v.wert(p))));
/** Karten: Zahl aus Ziffernplätzen. Daten: plaetze */
knobelMessung("zahl", (v, d) => zahlVon(v, liste(d.plaetze)));
/** Karten: Unterschied zweier Zahlen aus Ziffernplätzen (nie negativ). Daten: a, b (je eine Liste von Plätzen) */
knobelMessung("unterschied", (v, d) => { const a = zahlVon(v, liste(d.a)), b = zahlVon(v, liste(d.b)); return a === null || b === null ? null : Math.abs(a - b); });
/**
 * Ergebnis einer Rechnung. Karten: teile = Folge aus Platznummern (deren Text) und festen Texten, z. B. [0, "+", 1, 2] (Plätze 1 und 2 bilden
 * dann eine zweistellige Zahl). Zahlen: term mit den Namen der Felder, z. B. "a · b · c" oder "2l + b".
 */
knobelMessung("rechnung", (v, d) => {
  if (v.brett.art === "zahlen") return rechne(String(d.term ?? ""), Object.fromEntries(v.brett.felder.map((f) => [f.name, v.zahl(f.name)])));
  const teileListe = Array.isArray(d.teile) ? d.teile : [];
  const texte = teileListe.map((t) => (typeof t === "number" ? v.text(t) : String(t)));
  if (texte.some((t) => t === null)) return null;
  return rechne(texte.join(""));
});
/** Karten: Stein einer Zahlenmauer. Daten: unten = Plätze (Zahl) oder feste Zahlen als Text, reihe (0 = unten), stelle; ohne reihe = Spitze */
knobelMessung("mauer", (v, d) => {
  let reihe: (number | null)[] = (Array.isArray(d.unten) ? d.unten : []).map((p) => (typeof p === "number" ? v.wert(p) : zahlAus(String(p))));
  const bis = typeof d.reihe === "number" ? d.reihe : reihe.length - 1;
  for (let r = 0; r < bis; r++) reihe = reihe.slice(1).map((rechts, i) => { const links = reihe[i]; return links === null || rechts === null ? null : links + rechts; });
  return reihe[typeof d.stelle === "number" ? d.stelle : 0] ?? null;
});

/** Färben: Zahl der gefärbten Kästchen. Daten: farbe (fehlt = alle Farben, 0 = ungefärbt), zeile oder spalte (nur dort), neu: true = ohne die festen */
knobelMessung("kaestchen", (v, d) => v.gefaerbt(d.farbe as Figur).filter(([x, y]) => (d.zeile === undefined || y === d.zeile) && (d.spalte === undefined || x === d.spalte) && !(d.neu && v.brett.art === "faerben" && istFest(v.brett, x, y))).length);
/** Färben: Umfang der Figur in Kästchenlängen. Daten: farbe, start: true = Umfang der festen Figur vom Anfang */
knobelMessung("umfang", (v, d) => umfang(d.start && v.brett.art === "faerben" ? (v.brett.fest ?? []).map(([x, y]): Zelle => [x, y]) : v.gefaerbt(d.farbe as Figur)));
/** Färben: Zahl der getrennten Teile. Daten: farbe */
knobelMessung("teile", (v, d) => teile(v.gefaerbt(d.farbe as Figur)));
/** Färben: Zahl aller Rechtecke in der Figur. Daten: farbe */
knobelMessung("rechtecke", (v, d) => rechtecke(v.gefaerbt(d.farbe as Figur)));

/** Punkte: Zahl der gesetzten Punkte. Daten: alle: true = die gegebenen zählen mit */
knobelMessung("punkte", (v, d) => v.punkte.length + (d.alle && v.brett.art === "punkte" ? v.brett.fest?.length ?? 0 : 0));

/** Bauen: Zahl der Würfel, sichtbare Kästchen rundum (auch unten), Zahl der Türme, höchster Turm */
knobelMessung("wuerfel", (v) => v.hoehen.reduce((a, b) => a + b, 0));
knobelMessung("oberflaeche", (v) => (v.brett.art === "bauen" ? oberflaeche(v.hoehen, v.brett.spalten) : 0));
knobelMessung("tuerme", (v) => v.hoehen.filter((h) => h > 0).length);
knobelMessung("hoechster", (v) => Math.max(0, ...v.hoehen));

/** Zahlen: Zahl der Teiler des Feldes. Daten: feld (Standard 0) */
knobelMessung("teiler", (v, d) => { const n = v.zahl((d.feld as number | undefined) ?? 0); if (n === null || n < 1) return null; let t = 0; for (let i = 1; i <= n; i++) if (n % i === 0) t++; return t; });

// ---------------------------------------------------------------------------
// Eingebaute Regeln

export const zeig = (wert: Messwert): string => (typeof wert === "number" ? formatNumber(wert) : wert ?? "?");
/** {ist} und {soll} in einem eigenen Satz einsetzen; {Kind|Kinder} = Einzahl, wenn ist 1 ist, sonst Mehrzahl */
export const satz = (vorlage: unknown, ist: Messwert, soll: Messwert, sonst: string): string => (typeof vorlage === "string" ? vorlage : sonst).replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, eins: string, mehr: string) => (ist === 1 ? eins : mehr)).replaceAll("{ist}", zeig(ist)).replaceAll("{soll}", zeig(soll));
export const messungAus = (d: RegelAngabe): Messung => d.wert as Messung;
/** Meldung zu einem Wert neben dem Ziel: {ist}, {soll}, {d} = Abstand. Daten: zuviel, zuwenig, unterNull */
export const danebenSatz = (d: RegelAngabe, ist: number, soll: number, name = "Der Wert"): string => {
  const vorlage = ist < 0 && typeof d.unterNull === "string" ? d.unterNull : ist > soll ? d.zuviel ?? `${name} ist {ist}. Das sind {d} zu viel.` : d.zuwenig ?? `${name} ist {ist}. Das sind {d} zu wenig.`;
  const d2 = genau(Math.abs(ist - soll));
  return satz(d2 === 1 ? String(vorlage).replaceAll("Das sind {d}", "Das ist {d}").replaceAll("Es fehlen {d}", "Es fehlt {d}") : vorlage, ist, soll, "").replaceAll("{d}", zeig(d2));
};
const nameAus = (d: RegelAngabe): string => (typeof d.name === "string" ? d.name : "Der Wert");

/** Messwert genau gleich ziel. Daten: wert (Messung), ziel, name („Die Spitze“), satz (eigener Satz mit {ist} und {soll}) */
knobelRegel("soll", (v, d) => { const ist = v.messe(messungAus(d)); return ist === d.ziel ? null : satz(d.satz, ist, d.ziel as Messwert, ist === null ? `${nameAus(d)} ist noch offen.` : `${nameAus(d)} ist {ist}, gesucht ist {soll}.`); });
/** Messwert mindestens bzw. höchstens ziel. Daten wie bei soll */
knobelRegel("mindestens", (v, d) => { const ist = v.messe(messungAus(d)); return typeof ist === "number" && ist >= Number(d.ziel) ? null : satz(d.satz, ist, d.ziel as Messwert, `${nameAus(d)} ist {ist}, nötig sind mindestens {soll}.`); });
knobelRegel("hoechstens", (v, d) => { const ist = v.messe(messungAus(d)); return typeof ist === "number" && ist <= Number(d.ziel) ? null : satz(d.satz, ist, d.ziel as Messwert, `${nameAus(d)} ist {ist}, erlaubt sind höchstens {soll}.`); });
/**
 * „So groß (klein) wie möglich“: ziel ist der beste Wert, die Meldung nennt ihn nicht. Daten: wert, ziel, richtung ("gross" | "klein"), name.
 */
knobelRegel("bestes", (v, d) => {
  const ist = v.messe(messungAus(d));
  if (typeof ist === "number" && (d.richtung === "klein" ? ist <= Number(d.ziel) : ist >= Number(d.ziel))) return null;
  return satz(d.satz, ist, null, `${nameAus(d)} ist {ist}. Es geht noch ${d.richtung === "klein" ? "kleiner" : "größer"}.`);
});
/** Karten bzw. Zahlen: keine Zahl doppelt. Daten: plaetze (fehlt = alle Plätze bzw. Felder) */
knobelRegel("verschieden", (v, d) => {
  const alle = v.brett.art === "zahlen" ? v.brett.felder.map((_, i) => v.zahl(i)) : (d.plaetze ? liste(d.plaetze) : Array.from({ length: v.plaetze }, (_, i) => i)).map((p) => v.text(p));
  const da = alle.filter((x) => x !== null);
  const doppelt = da.find((x, i) => da.indexOf(x) !== i);
  return doppelt === undefined ? null : `${zeig(doppelt)} kommt doppelt vor.`;
});
/**
 * Karten in mehreren Zeilen: jede Zeile ist eine andere Lösung. Daten: zeilen (je eine Liste von Plätzen), spiegel: true = eine rückwärts
 * gelesene Zeile gilt als gleich, egal: true = gleiche Karten in anderer Reihenfolge gelten als gleich.
 */
knobelRegel("zeilenVerschieden", (v, d) => {
  const zeilen = (Array.isArray(d.zeilen) ? d.zeilen : []).map((z) => liste(z).map((p) => v.text(p) ?? ""));
  const form = (z: string[]) => { const vor = z.join("|"), rueck = [...z].reverse().join("|"); return d.egal ? [...z].sort().join("|") : d.spiegel && rueck < vor ? rueck : vor; };
  const formen = zeilen.map(form);
  const i = formen.findIndex((f, k) => formen.indexOf(f) !== k);
  if (i < 0) return null;
  const erste = formen.indexOf(formen[i]);
  if (zeilen[i].join("|") === zeilen[erste].join("|")) return "Zwei Zeilen sind gleich.";
  return d.egal ? "In zwei Zeilen stehen dieselben Karten." : "Eine Zeile ist das Spiegelbild einer anderen.";
});
/** Färben: alles hängt über Seiten zusammen. Daten: farbe */
knobelRegel("zusammenhaengend", (v, d) => (teile(v.gefaerbt(d.farbe as Figur)) <= 1 ? null : "Deine Figur besteht aus mehreren Teilen. Alle Kästchen sollen an einer Seite zusammenhängen."));
/** Färben: spiegelbildlich. Daten: achse ("senkrecht" = links und rechts gleich, "waagerecht" = oben und unten gleich) */
knobelRegel("spiegelbildlich", (v, d) => {
  if (v.brett.art !== "faerben") return null;
  const { spalten, zeilen } = v.brett;
  for (let y = 0; y < zeilen; y++) for (let x = 0; x < spalten; x++) {
    const gegenueber = d.achse === "waagerecht" ? v.farbe(x, zeilen - 1 - y) : v.farbe(spalten - 1 - x, y);
    if (v.farbe(x, y) !== gegenueber) return d.achse === "waagerecht" ? "Oben und unten passen noch nicht zusammen." : "Links und rechts passen noch nicht zusammen.";
  }
  return null;
});
/** Färben: in jeder Zeile und Spalte (je = "zeile" | "spalte" | "beide") genau anzahl Kästchen. Daten: anzahl, farbe, je */
knobelRegel("jeReihe", (v, d) => {
  if (v.brett.art !== "faerben") return null;
  const zellen = v.gefaerbt(d.farbe as Figur), je = d.je ?? "beide";
  const { spalten, zeilen } = v.brett;
  const pruefe = (n: number, wo: 0 | 1, wort: string) => {
    for (let i = 0; i < n; i++) {
      const ist = zellen.filter((z) => z[wo] === i).length;
      if (ist !== d.anzahl) return { text: `In ${wort} ${i + 1} ${ist === 1 ? "ist" : "sind"} ${ist} gefärbt, gesucht ${d.anzahl === 1 ? "ist" : "sind"} ${zeig(d.anzahl as number)}.`, stellen: Array.from({ length: wo ? spalten : zeilen }, (_, k) => (wo ? [k, i] : [i, k])) };
    }
    return null;
  };
  return (je !== "spalte" ? pruefe(v.brett.zeilen, 1, "Zeile") : null) ?? (je !== "zeile" ? pruefe(v.brett.spalten, 0, "Spalte") : null);
});
/** Färben: genau diese Kästchen (Nummern zeilenweise ab 0). Daten: felder, farbe. Die Meldung zählt nur, sie zeigt keine Stelle. */
knobelRegel("genauFelder", (v, d) => {
  if (v.brett.art !== "faerben") return null;
  const breit = v.brett.spalten, soll = new Set(liste(d.felder)), ist = v.gefaerbt(d.farbe as Figur).map(([x, y]) => y * breit + x);
  const zuviel = ist.filter((i) => !soll.has(i)).length;
  if (zuviel) return zuviel === 1 ? "Ein gefärbtes Feld passt nicht." : `${zuviel} gefärbte Felder passen nicht.`;
  return ist.length < soll.size ? "Alle gefärbten Felder passen. Es gibt noch mehr." : null;
});
/** Punkte: genau diese Punkte, Reihenfolge egal. Daten: menge ([[x, y], …]). Die Zahl der Lösungen steht in keiner Meldung. */
knobelRegel("genauPunkte", (v, d) => {
  const soll = new Set((Array.isArray(d.menge) ? d.menge : []).map(String));
  const falsch = v.punkte.filter((p) => !soll.has(String(p)));
  if (falsch.length) return falsch.length === 1 ? `Der Punkt (${falsch[0].join(" | ")}) passt nicht.` : `Diese Punkte passen nicht: ${falsch.map((p) => `(${p.join(" | ")})`).join(", ")}.`;
  return v.punkte.length < soll.size ? `${v.punkte.length === 1 ? "Dein Punkt passt" : "Deine Punkte passen"}. Es gibt noch mehr.` : null;
});

// ---------------------------------------------------------------------------
// Prüfen

export interface Befund {
  /** offen = noch nicht vollständig (kein Versuch), mehr = stimmt schon, aber es geht noch besser (kein Fehlversuch) */
  status: "ok" | "falsch" | "offen" | "mehr";
  meldung: string | null;
  /** wovon die Meldung spricht (leuchtet im Brett auf) */
  stellen?: number[][];
}

/** Prüft einen Versuch. Unbekannte Regeln werfen: der Aufrufer macht die Aufgabe dann unprüfbar statt sie falsch zu werten. */
export function pruefeVersuch(raetsel: Pick<KnobelRaetsel, "brett" | "regeln">, stand: Stand): Befund {
  if (!standPasst(raetsel.brett, stand)) return { status: "offen", meldung: null };
  const fehlt = wasFehlt(raetsel.brett, stand);
  if (fehlt) return { status: "offen", meldung: fehlt };
  const v = versuch(raetsel.brett, stand);
  let mehr: Befund | null = null;
  for (const angabe of raetsel.regeln) {
    const regel = regeln.get(angabe.r);
    if (!regel) throw new Error(`Knobelbrett: Regel „${angabe.r}“ ist nicht angemeldet`);
    const meldung = regel(v, angabe);
    if (meldung === null) continue;
    const weiter = angabe.weiter ?? angabe.r === "bestes";
    const befund: Befund = { status: weiter ? "mehr" : "falsch", meldung: angabe.sonst ?? (typeof meldung === "string" ? meldung : meldung.text), ...(typeof meldung === "string" ? {} : { stellen: meldung.stellen }) };
    if (!weiter) return befund;
    mehr ??= befund;
  }
  return mehr ?? { status: "ok", meldung: null };
}

/** Gelten alle diese Bedingungen? (Sätze nach dem Lösen) */
export const gilt = (brett: Brett, stand: Stand, bedingungen: readonly RegelAngabe[]): boolean => {
  const v = versuch(brett, stand);
  return bedingungen.every((angabe) => regeln.get(angabe.r)?.(v, angabe) === null);
};

/** {1}, {2} … durch Messwerte ersetzen */
export const mitWerten = (text: string, v: Versuch, werte: readonly Messung[] = []): string => text.replace(/\{(\d+)\}/g, (_, n) => { const m = werte[Number(n) - 1]; return m ? zeig(v.messe(m)) : "?"; });

/** Satz nach dem Lösen, passend zum gelösten Versuch */
export function ueberraschungVon(raetsel: Pick<KnobelRaetsel, "brett" | "ueberraschung" | "ueberraschungen">, stand: Stand): string | null {
  try {
    const passend = raetsel.ueberraschungen?.find((satz) => gilt(raetsel.brett, stand, satz.wenn ?? []));
    if (passend) return mitWerten(passend.text, versuch(raetsel.brett, stand), passend.werte);
  } catch { /* unbekannte Messung: fester Satz */ }
  return raetsel.ueberraschung ?? null;
}

/**
 * Bestwert bisher je Zeile der Anzeige: zählt jeder vollständige Versuch, an dem nichts falsch ist (Status ok oder mehr). Liefert die neue Liste
 * oder dieselbe, wenn sich nichts ändert. geprueft: false = noch nicht geprüft: Zeilen mit erst: "geprueft" bleiben, wie sie sind.
 */
export function bestwerte(raetsel: Pick<KnobelRaetsel, "brett" | "regeln" | "anzeige">, stand: Stand, bisher: readonly (number | null)[], geprueft = true): (number | null)[] {
  const zeilen = raetsel.anzeige ?? [];
  const alt = zeilen.map((_, i) => bisher[i] ?? null);
  if (!zeilen.some((z) => z.bisher)) return bisher as (number | null)[];
  try {
    const status = pruefeVersuch(raetsel, stand).status;
    if (status !== "ok" && status !== "mehr") return bisher as (number | null)[];
    const v = versuch(raetsel.brett, stand);
    const neu = zeilen.map((zeile, i) => {
      const wert = zeile.bisher && (geprueft || !zeile.erst) ? v.messe(zeile.wert) : null;
      if (typeof wert !== "number") return alt[i];
      return alt[i] === null ? wert : zeile.bisher === "klein" ? Math.min(alt[i], wert) : Math.max(alt[i], wert);
    });
    return neu.some((w, i) => w !== alt[i]) ? neu : (bisher as (number | null)[]);
  } catch { return bisher as (number | null)[]; }
}

/** Zeile für den Zettel mit den letzten Versuchen; null = noch nicht vollständig */
export function zettelZeile(raetsel: Pick<KnobelRaetsel, "brett" | "verlauf">, stand: Stand): string | null {
  if (!raetsel.verlauf || wasFehlt(raetsel.brett, stand)) return null;
  try { const wert = versuch(raetsel.brett, stand).messe(raetsel.verlauf.zeile); return wert === null ? null : zeig(wert); } catch { return null; }
}

export interface MesswertZeile { name: string; wert: string; ziel: string | null; offen: boolean; bisher?: "klein" | "gross"; breit?: true; einheit?: string; /** Wert des vorigen Prüfens, das Brett ist inzwischen anders */ alt?: true }
/**
 * Werte der Zeile „Dein Versuch gerade“. geprueft = zuletzt geprüfter Stand im Spiel (null = noch keiner), für Zeilen mit erst: "geprueft";
 * fehlt er, gilt der Stand selbst als geprüft (Musterlösung, Verlauf, Tests).
 */
export function messwerte(raetsel: Pick<KnobelRaetsel, "brett" | "anzeige">, stand: Stand, geprueft: Stand | null = stand): MesswertZeile[] {
  const jetzt = versuch(raetsel.brett, stand);
  return (raetsel.anzeige ?? []).map((zeile: Anzeige) => {
    const vorher = zeile.erst === "geprueft" ? geprueft : stand, alt = !!vorher && !gleicherStand(vorher, stand);
    const v = vorher === stand ? jetzt : vorher ? versuch(raetsel.brett, vorher) : { messe: () => null };
    let wert: Messwert = null;
    try { wert = v.messe(zeile.wert); } catch { /* unbekannte Messung: offen */ }
    const mit = (text: string) => text + (zeile.einheit ? "\u202f" + zeile.einheit : "");
    return { name: zeile.name, wert: wert === null ? "?" : mit(zeig(wert)), ziel: zeile.ziel === undefined ? null : mit(zeig(zeile.ziel)), offen: wert === null, ...(zeile.bisher ? { bisher: zeile.bisher } : {}), ...(zeile.breit ? { breit: true as const } : {}), ...(zeile.einheit ? { einheit: zeile.einheit } : {}), ...(alt ? { alt: true as const } : {}) };
  });
}
