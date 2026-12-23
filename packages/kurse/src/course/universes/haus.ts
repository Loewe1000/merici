import type { Value } from "../engine.ts";
import { gruppe, UniverseError, type Universe } from "./types.ts";

/**
 * Smarthaus: ein Haus mit Sensoren (Eingabe) und Aktoren (Ausgabe). Die Zeit läuft in Takten, einem Messzeitpunkt
 * nach dem anderen (zum Beispiel eine Stunde). Das Setup enthält je Takt die Messwerte. `warte()` schließt den Takt ab
 * und geht zum nächsten; `tag_laeuft()` ist wahr, solange es noch Takte gibt. Am Ende jedes Taktes müssen die Aktoren
 * so stehen, wie die Regel des Levels es verlangt. Die Welt berechnet die Sollwerte aus der Regel (`regel`) und den
 * Messwerten; das Programm kennt die Regel nicht, es muss sie selbst aus der Aufgabe entwickeln.
 */

export type Sensor = "stunde" | "temp" | "hell" | "bewegung" | "tuer" | "regen";
export type AktorName = "lampe" | "heizung" | "fenster" | "alarm" | "anzeige";

/** Die Messwerte eines Taktes. */
export interface Messwerte {
  /** Uhrzeit in vollen Stunden, 0 bis 23 */
  stunde: number;
  /** Temperatur in Grad Celsius */
  temp: number;
  /** Helligkeit von 0 (dunkel) bis 100 (hell) */
  hell: number;
  bewegung: boolean;
  /** Tür offen */
  tuer: boolean;
  regen: boolean;
}

/** Wie die Aktoren stehen: Lampe, Heizung und Alarm an/aus, Fenster auf/zu, Anzeige zeigt Zahl oder Text (oder nichts). */
export interface Aktoren {
  lampe: boolean;
  heizung: boolean;
  /** true = Fenster auf */
  fenster: boolean;
  alarm: boolean;
  anzeige: number | string | null;
}

export type HausRegelArt =
  | "fest"
  | "anzeige-temp"
  | "anzeige-fahrenheit"
  | "anzeige-regen"
  | "ampel-temp"
  | "heizung-kalt"
  | "licht-dunkel"
  | "fenster-regen"
  | "kombi-licht-heizung"
  | "alarm-tuer"
  | "fenster-regen-kalt"
  | "licht-bewegung"
  | "alarm-nacht"
  | "licht-nachtruhe"
  | "heizung-plan"
  | "kombi-haus"
  | "zaehler-tuer"
  | "hoechst"
  | "nachlauf"
  | "mittel"
  | "aenderung"
  | "spanne"
  | "zaehler-flanke"
  | "besucher-alarm"
  | "merker-tuer"
  | "hysterese"
  | "hysterese-zaehler";

export interface HausRegel {
  art: HausRegelArt;
  /** Schwellen; ihre Bedeutung hängt von der Regel ab (siehe `sollListe`) */
  s1?: number;
  s2?: number;
  s3?: number;
  /** Nur bei `fest`: So sollen die genannten Aktoren in jedem Takt stehen. */
  fest?: Partial<Aktoren>;
}

/** Beschreibung eines Zufallsverlaufs (siehe `vary`). */
export interface HausZufall {
  /** Anzahl der Takte, fest oder als Bereich */
  takte: number | [number, number];
  /** Grenzen der Temperatur (der Verlauf beginnt irgendwo dazwischen) */
  temp: [number, number];
  /** Größter Sprung der Temperatur von Takt zu Takt (Standard 3) */
  tempSchritt?: number;
  /** Bereich der Helligkeit (Standard 0 bis 100) */
  hell?: [number, number];
  /** Bereich der ersten Stunde (Standard 6 bis 12); der Tag endet spätestens um 24 Uhr */
  start?: [number, number];
  /** Wahrscheinlichkeit, dass Bewegung, offene Tür oder Regen anfangen (Standard 0,35) */
  bewegung?: number;
  tuer?: number;
  regen?: number;
}

export interface HausSetup {
  regel: HausRegel;
  /** Die Messwerte je Takt */
  takte: Messwerte[];
  /** So stehen die Aktoren zu Beginn (Standard: Lampe, Heizung, Alarm aus, Fenster zu, Anzeige leer) */
  anfang?: Partial<Aktoren>;
  /** Mit Zufall bekommt jede Runde einen neuen Verlauf der Messwerte */
  zufall?: HausZufall;
  /**
   * Die Heizung wirkt zurück (Regeln statt Steuern): Weicht ihr Zustand vom richtigen Verlauf ab, ist der nächste
   * Messwert um `heizung` Grad je Richtung (an: wärmer, aus: kälter) verschoben. `takte` ist der Verlauf bei richtiger
   * Steuerung, der Rest des Sprungs ist die Störung von außen.
   */
  wirkung?: { heizung: number };
}

export interface TaktErgebnis {
  ok: boolean;
  fehler: string[];
  /** So standen die Aktoren am Ende des Taktes */
  ist: Aktoren;
}

export interface HausState {
  /** Index des laufenden Taktes; gleich der Zahl der Takte, wenn der Tag vorbei ist */
  takt: number;
  aktoren: Aktoren;
  /** Ergebnis der abgeschlossenen Takte (durch warte()) */
  ergebnis: TaktErgebnis[];
  /** Nur mit `setup.wirkung`: die Temperaturen, wie sie sich durch das Programm wirklich ergeben */
  temps?: number[];
  /** Befehle und Abfragen seit dem letzten warte() (erkennt Takte, die nie enden) */
  aufrufe: number;
}

export const AKTOR_NAMEN: Record<AktorName, string> = {
  lampe: "Lampe",
  heizung: "Heizung",
  fenster: "Fenster",
  alarm: "Alarm",
  anzeige: "Anzeige",
};
const AKTOREN: AktorName[] = ["lampe", "heizung", "fenster", "alarm", "anzeige"];

export const anfangVon = (setup: HausSetup): Aktoren => ({
  lampe: false,
  heizung: false,
  fenster: false,
  alarm: false,
  anzeige: null,
  ...setup.anfang,
});

// ------------------------------------------------------------------ Regeln

export interface RegelInfo {
  /** Welche Messwerte die Regel braucht (die Zeitleiste zeigt nur diese) */
  zeigt: Sensor[];
  /** Regeln mit Gedächtnis: Wessen bisheriger Verlauf in der Fehlermeldung steht */
  verlauf?: Sensor;
  /** Diese Aktoren müssen im Verlauf verschiedene Sollwerte annehmen, sonst ist die Runde zu langweilig */
  variiert: AktorName[];
  /** Zusätzliche Bedingungen an einen Zufallsverlauf (damit Abkürzungen auffallen) */
  gut?: (takte: Messwerte[], soll: Aktoren[], regel: HausRegel) => boolean;
}

const irgendwo = (takte: Messwerte[], test: (m: Messwerte, i: number) => boolean) =>
  takte.some((m, i) => test(m, i));
const verschieden = (soll: Aktoren[], schluessel: AktorName) =>
  new Set(soll.map((s) => JSON.stringify(s[schluessel]))).size;
const nachts = (m: Messwerte, r: HausRegel) => m.stunde < (r.s1 ?? 6) || m.stunde >= (r.s2 ?? 22);
const hintereinander = (takte: Messwerte[], schluessel: "bewegung" | "tuer") =>
  takte.some((m, i) => i > 0 && m[schluessel] && takte[i - 1][schluessel]);
const haltephase = (takte: Messwerte[], soll: Aktoren[], r: HausRegel) => {
  const unten = r.s1 ?? 19;
  const oben = r.s2 ?? 22;
  const mitte = (m: Messwerte) => m.temp >= unten && m.temp <= oben;
  return (
    irgendwo(takte, (m, i) => mitte(m) && soll[i].heizung) &&
    irgendwo(takte, (m, i) => mitte(m) && !soll[i].heizung)
  );
};
const einschaltungen = (soll: Aktoren[], anfang: boolean) =>
  soll.reduce((n, s, i) => n + (s.heizung && !(i ? soll[i - 1].heizung : anfang) ? 1 : 0), 0);

const REGELN: Record<HausRegelArt, RegelInfo> = {
  fest: { zeigt: [], variiert: [] },
  "anzeige-temp": { zeigt: ["temp"], variiert: ["anzeige"] },
  "anzeige-fahrenheit": { zeigt: ["temp"], variiert: ["anzeige"] },
  "anzeige-regen": { zeigt: ["regen"], variiert: ["anzeige"] },
  "ampel-temp": {
    zeigt: ["temp"],
    variiert: ["anzeige"],
    gut: (_t, soll) => verschieden(soll, "anzeige") >= 3,
  },
  "heizung-kalt": { zeigt: ["temp"], variiert: ["heizung"] },
  "licht-dunkel": { zeigt: ["hell"], variiert: ["lampe"] },
  "fenster-regen": { zeigt: ["regen"], variiert: ["fenster"] },
  "kombi-licht-heizung": { zeigt: ["hell", "temp"], variiert: ["lampe", "heizung"] },
  "alarm-tuer": { zeigt: ["tuer"], variiert: ["alarm"] },
  "fenster-regen-kalt": {
    zeigt: ["regen", "temp"],
    variiert: ["fenster"],
    gut: (t, _s, r) =>
      irgendwo(t, (m) => m.regen && m.temp >= (r.s1 ?? 10)) &&
      irgendwo(t, (m) => !m.regen && m.temp < (r.s1 ?? 10)),
  },
  "licht-bewegung": {
    zeigt: ["bewegung", "hell"],
    variiert: ["lampe"],
    gut: (t, _s, r) =>
      irgendwo(t, (m) => m.bewegung && m.hell >= (r.s1 ?? 40)) &&
      irgendwo(t, (m) => !m.bewegung && m.hell < (r.s1 ?? 40)),
  },
  "alarm-nacht": {
    zeigt: ["tuer", "stunde"],
    variiert: ["alarm"],
    gut: (t, _s, r) =>
      irgendwo(t, (m) => m.tuer && !nachts(m, r)) &&
      irgendwo(t, (m) => !m.tuer && nachts(m, r)),
  },
  "licht-nachtruhe": {
    zeigt: ["hell", "stunde"],
    variiert: ["lampe"],
    gut: (t, _s, r) =>
      irgendwo(t, (m) => m.hell < (r.s1 ?? 40) && m.stunde >= (r.s2 ?? 21)) &&
      irgendwo(t, (m) => m.hell < (r.s1 ?? 40) && m.stunde < (r.s2 ?? 21)),
  },
  "heizung-plan": {
    zeigt: ["temp", "stunde"],
    variiert: ["heizung"],
    gut: (t, _s, r) => {
      const tag = (m: Messwerte) => m.stunde >= 6 && m.stunde < 22;
      const mitte = (m: Messwerte) => m.temp >= (r.s2 ?? 16) && m.temp < (r.s1 ?? 19);
      return irgendwo(t, (m) => tag(m) && mitte(m)) && irgendwo(t, (m) => !tag(m) && mitte(m));
    },
  },
  "kombi-haus": {
    zeigt: ["bewegung", "hell", "regen", "temp"],
    variiert: ["lampe", "fenster", "heizung"],
  },
  "zaehler-tuer": { zeigt: ["tuer"], verlauf: "tuer", variiert: ["anzeige"] },
  hoechst: {
    zeigt: ["temp"],
    verlauf: "temp",
    variiert: ["anzeige"],
    gut: (_t, soll) => verschieden(soll, "anzeige") >= 3,
  },
  nachlauf: {
    zeigt: ["bewegung"],
    verlauf: "bewegung",
    variiert: ["lampe"],
    gut: (t) => {
      // Längen der Pausen nach einer Bewegung; „zu“: danach kommt wieder jemand.
      const pausen: { lang: number; zu: boolean }[] = [];
      let lang = -1;
      for (const m of t) {
        if (m.bewegung) {
          if (lang > 0) pausen.push({ lang, zu: true });
          lang = 0;
        } else if (lang >= 0) lang++;
      }
      if (lang > 0) pausen.push({ lang, zu: false });
      return (
        pausen.some((p) => p.lang === 1 && p.zu) &&
        pausen.some((p) => p.lang === 2 && p.zu) &&
        pausen.some((p) => p.lang >= 3)
      );
    },
  },
  mittel: {
    zeigt: ["temp"],
    verlauf: "temp",
    variiert: ["anzeige"],
    gut: (_t, soll) => verschieden(soll, "anzeige") >= 4,
  },
  aenderung: { zeigt: ["temp"], verlauf: "temp", variiert: ["anzeige"] },
  spanne: {
    zeigt: ["temp"],
    verlauf: "temp",
    variiert: ["anzeige"],
    gut: (_t, soll) => verschieden(soll, "anzeige") >= 3,
  },
  "zaehler-flanke": {
    zeigt: ["bewegung"],
    verlauf: "bewegung",
    variiert: ["anzeige"],
    gut: (t, soll) =>
      hintereinander(t, "bewegung") && Number(soll[soll.length - 1].anzeige) >= 3,
  },
  "besucher-alarm": {
    zeigt: ["bewegung"],
    verlauf: "bewegung",
    variiert: ["alarm", "anzeige"],
    gut: (t) => hintereinander(t, "bewegung"),
  },
  "merker-tuer": {
    zeigt: ["tuer"],
    verlauf: "tuer",
    variiert: ["alarm"],
    gut: (t, soll) => {
      const erster = soll.findIndex((s) => s.alarm);
      return erster >= 0 && t.slice(erster + 1).some((m) => !m.tuer);
    },
  },
  hysterese: { zeigt: ["temp"], verlauf: "temp", variiert: ["heizung"], gut: haltephase },
  "hysterese-zaehler": {
    zeigt: ["temp"],
    verlauf: "temp",
    variiert: ["heizung", "anzeige"],
    gut: (t, soll, r) => haltephase(t, soll, r) && einschaltungen(soll, false) >= 2,
  },
};

export const regelInfo = (setup: HausSetup): RegelInfo => REGELN[setup.regel.art];

/** Die Sollwerte der Aktoren am Ende jedes Taktes. */
export function sollListe(setup: HausSetup): Aktoren[] {
  const a0 = anfangVon(setup);
  const r = setup.regel;
  const s1 = r.s1 ?? 0;
  const s2 = r.s2 ?? 0;
  const s3 = r.s3 ?? 0;
  let zaehler = 0;
  let hoch = -Infinity;
  let tief = Infinity;
  let ruhe = Infinity;
  let summe = 0;
  let merker = false;
  let heizt = a0.heizung;
  let einschalt = 0;
  let letzteBewegung = false;
  return setup.takte.map((m, i) => {
    const s: Aktoren = { ...a0 };
    hoch = Math.max(hoch, m.temp);
    tief = Math.min(tief, m.temp);
    summe += m.temp;
    switch (r.art) {
      case "fest":
        Object.assign(s, r.fest);
        break;
      case "anzeige-temp":
        s.anzeige = m.temp;
        break;
      case "anzeige-fahrenheit":
        s.anzeige = (m.temp * 9) / 5 + 32;
        break;
      case "anzeige-regen":
        s.anzeige = m.regen ? "Regen" : "trocken";
        break;
      case "ampel-temp":
        s.anzeige = m.temp < s1 ? "kalt" : m.temp < s2 ? "warm" : "heiß";
        break;
      case "heizung-kalt":
        s.heizung = m.temp < s1;
        break;
      case "licht-dunkel":
        s.lampe = m.hell < s1;
        break;
      case "fenster-regen":
        s.fenster = !m.regen;
        break;
      case "kombi-licht-heizung":
        s.lampe = m.hell < s1;
        s.heizung = m.temp < s2;
        break;
      case "alarm-tuer":
        s.alarm = m.tuer;
        break;
      case "fenster-regen-kalt":
        s.fenster = !(m.regen || m.temp < s1);
        break;
      case "licht-bewegung":
        s.lampe = m.bewegung && m.hell < s1;
        break;
      case "alarm-nacht":
        s.alarm = m.tuer && (m.stunde < s1 || m.stunde >= s2);
        break;
      case "licht-nachtruhe":
        s.lampe = m.hell < s1 && m.stunde < s2;
        break;
      case "heizung-plan": {
        const tag = m.stunde >= 6 && m.stunde < 22;
        s.heizung = tag ? m.temp < s1 : m.temp < s2;
        break;
      }
      case "kombi-haus":
        s.lampe = m.bewegung && m.hell < s1;
        s.fenster = !(m.regen || m.temp < s2);
        s.heizung = m.temp < s3;
        break;
      case "zaehler-tuer":
        if (m.tuer) zaehler++;
        s.anzeige = zaehler;
        break;
      case "hoechst":
        s.anzeige = hoch;
        break;
      case "nachlauf":
        ruhe = m.bewegung ? 0 : ruhe + 1;
        s.lampe = ruhe <= 2;
        break;
      case "mittel":
        s.anzeige = summe / (i + 1);
        break;
      case "aenderung":
        s.anzeige = i ? m.temp - setup.takte[i - 1].temp : 0;
        break;
      case "spanne":
        s.anzeige = hoch - tief;
        break;
      case "zaehler-flanke":
        if (m.bewegung && !letzteBewegung) zaehler++;
        s.anzeige = zaehler;
        break;
      case "besucher-alarm":
        if (m.bewegung && !letzteBewegung) zaehler++;
        s.anzeige = zaehler;
        s.alarm = zaehler >= s1;
        break;
      case "merker-tuer":
        if (m.tuer) merker = true;
        s.alarm = merker;
        break;
      case "hysterese":
      case "hysterese-zaehler":
        if (m.temp < s1) {
          if (!heizt) einschalt++;
          heizt = true;
        } else if (m.temp > s2) heizt = false;
        s.heizung = heizt;
        if (r.art === "hysterese-zaehler") s.anzeige = einschalt;
        break;
    }
    letzteBewegung = m.bewegung;
    return s;
  });
}

const sollCache = new WeakMap<object, Aktoren[]>();
const sollVon = (setup: HausSetup): Aktoren[] => {
  let liste = sollCache.get(setup);
  if (!liste) {
    liste = sollListe(setup);
    sollCache.set(setup, liste);
  }
  return liste;
};

/** Das Setup mit den Temperaturen, die sich wirklich ergeben haben (nur mit `wirkung` verschieden). */
export function mitTemps(setup: HausSetup, temps?: number[]): HausSetup {
  if (!setup.wirkung || !temps) return setup;
  if (setup.takte.every((m, i) => temps[i] === m.temp)) return setup;
  return { ...setup, takte: setup.takte.map((m, i) => ({ ...m, temp: temps[i] ?? m.temp })) };
}

// ------------------------------------------------------------------ Texte

const rund = (zahl: number) => String(Math.round(zahl * 100) / 100).replace(".", ",");
const zeigeWert = (wert: number | string | null) =>
  wert === null ? "leer" : typeof wert === "number" ? rund(wert) : `„${wert}“`;
const jaNein = (wert: boolean) => (wert ? "ja" : "nein");
export const SENSOR_TEXT: Record<Sensor, (m: Messwerte) => string> = {
  stunde: (m) => `Uhrzeit ${m.stunde} Uhr`,
  temp: (m) => `Temperatur ${m.temp} °C`,
  hell: (m) => `Helligkeit ${m.hell}`,
  bewegung: (m) => `Bewegung ${jaNein(m.bewegung)}`,
  tuer: (m) => `Tür ${m.tuer ? "offen" : "zu"}`,
  regen: (m) => `Regen ${jaNein(m.regen)}`,
};
const VERLAUF_TEXT: Record<Sensor, (m: Messwerte) => string> = {
  stunde: (m) => String(m.stunde),
  temp: (m) => String(m.temp),
  hell: (m) => String(m.hell),
  bewegung: (m) => jaNein(m.bewegung),
  tuer: (m) => (m.tuer ? "offen" : "zu"),
  regen: (m) => jaNein(m.regen),
};

function aktorSatz(name: AktorName, ist: Aktoren, soll: Aktoren): string {
  switch (name) {
    case "lampe":
      return `die Lampe ist ${ist.lampe ? "an" : "aus"}, sie sollte ${soll.lampe ? "an" : "aus"} sein`;
    case "heizung":
      return `die Heizung ist ${ist.heizung ? "an" : "aus"}, sie sollte ${soll.heizung ? "an" : "aus"} sein`;
    case "fenster":
      return `das Fenster ist ${ist.fenster ? "auf" : "zu"}, es sollte ${soll.fenster ? "auf" : "zu"} sein`;
    case "alarm":
      return `der Alarm ist ${ist.alarm ? "an" : "aus"}, er sollte ${soll.alarm ? "an" : "aus"} sein`;
    case "anzeige":
      if (soll.anzeige === null)
        return `die Anzeige zeigt ${zeigeWert(ist.anzeige)}, sie sollte leer bleiben`;
      return ist.anzeige === null
        ? `die Anzeige ist leer, sie sollte ${zeigeWert(soll.anzeige)} zeigen`
        : `die Anzeige zeigt ${zeigeWert(ist.anzeige)}, sie sollte ${zeigeWert(soll.anzeige)} zeigen`;
  }
}

const gleich = (a: Aktoren[AktorName], b: Aktoren[AktorName]) =>
  typeof a === "number" && typeof b === "number" ? Math.abs(a - b) < 0.051 : a === b;

/** Die Fehler eines Taktes (leer: alles richtig). */
export function pruefeTakt(setup: HausSetup, takt: number, ist: Aktoren): string[] {
  const soll = sollVon(setup)[takt];
  const m = setup.takte[takt];
  if (!soll || !m) return [];
  const info = regelInfo(setup);
  const falsch = AKTOREN.filter((name) => !gleich(ist[name], soll[name]));
  if (!falsch.length) return [];
  const gemessen = [
    ...info.zeigt.filter((s) => s !== "stunde"),
    ...info.zeigt.filter((s) => s === "stunde"),
  ]
    .map((s) => SENSOR_TEXT[s](m))
    .join(", ");
  const verlauf = info.verlauf
    ? ` Bisher gemessen: ${setup.takte
        .slice(0, takt + 1)
        .map((x) => VERLAUF_TEXT[info.verlauf!](x))
        .join(", ")}.`
    : "";
  const anfang =
    setup.takte.length > 1
      ? `Takt ${takt + 1} von ${setup.takte.length} (${m.stunde} Uhr)`
      : "Am Ende";
  return falsch.map(
    (name) =>
      `${anfang}: ${aktorSatz(name, ist, soll)}.${gemessen ? ` Gemessen: ${gemessen}.` : ""}${verlauf}`,
  );
}

// ------------------------------------------------------------------ Welt

const MAX_AUFRUFE = 150;
const zaehleAufruf = (state: HausState) => {
  if (++state.aufrufe > MAX_AUFRUFE)
    throw new UniverseError(
      "Der Takt endet nie. Rufe am Ende jedes Durchlaufs warte() auf.",
      "takt-endlos",
    );
};

const vorbei = (befehl: string) =>
  new UniverseError(
    `Der Tag ist schon vorbei, „${befehl}()“ geht nicht mehr. Nach dem letzten warte() gibt es keinen Takt mehr. Prüfe mit tag_laeuft(), ob der Tag noch läuft.`,
    "tag-vorbei",
  );

const aktorBefehl = (
  state: HausState,
  setup: HausSetup,
  befehl: string,
  aendere: (a: Aktoren) => void,
  text: string,
) => {
  if (state.takt >= setup.takte.length) throw vorbei(befehl);
  aendere(state.aktoren);
  return text;
};

export const haus: Universe<HausState, HausSetup> = {
  id: "haus",
  title: "Smarthaus",
  tagline: "Sensoren messen, Aktoren schalten: Programmiere die Steuerung eines Hauses.",
  colour: "#3a7d44",
  gruppen: [
    gruppe("Schalten", "action", "lampOn", "lampOff", "heaterOn", "heaterOff", "windowOpen", "windowClose", "alarmOn", "alarmOff"),
    gruppe("Anzeigen", "extra", "showValue", "displayText"),
    gruppe("Warten", "wait", "nextTick"),
  ],
  commands: [
    { name: "lampOn", block: "Lampe einschalten", tooltip: "Aktor: Schaltet die Lampe an. Sie bleibt an, bis du sie ausschaltest." },
    { name: "lampOff", block: "Lampe ausschalten", tooltip: "Aktor: Schaltet die Lampe aus." },
    { name: "heaterOn", block: "Heizung einschalten", tooltip: "Aktor: Schaltet die Heizung an. Sie bleibt an, bis du sie ausschaltest." },
    { name: "heaterOff", block: "Heizung ausschalten", tooltip: "Aktor: Schaltet die Heizung aus." },
    { name: "windowOpen", block: "Fenster öffnen", tooltip: "Aktor: Öffnet das Fenster." },
    { name: "windowClose", block: "Fenster schließen", tooltip: "Aktor: Schließt das Fenster." },
    { name: "alarmOn", block: "Alarm einschalten", tooltip: "Aktor: Schaltet den Alarm an. Er bleibt an, bis du ihn ausschaltest." },
    { name: "alarmOff", block: "Alarm ausschalten", tooltip: "Aktor: Schaltet den Alarm aus." },
    {
      name: "showValue",
      block: "Anzeige zeigt Zahl %1",
      params: [{ label: "Zahl", type: "number", default: 0 }],
      tooltip: "Aktor: Die Anzeige im Flur zeigt diese Zahl, bis du etwas anderes anzeigst.",
    },
    {
      name: "displayText",
      block: "Anzeige zeigt Text %1",
      params: [{ label: "Text", type: "string", default: "Hallo" }],
      tooltip: "Aktor: Die Anzeige im Flur zeigt diesen Text, bis du etwas anderes anzeigst.",
    },
    {
      name: "nextTick",
      block: "warten bis zum nächsten Takt",
      tooltip: "Beendet den aktuellen Takt und geht zum nächsten Messzeitpunkt. Die Sensoren zeigen danach neue Werte, die Aktoren bleiben, wie sie sind.",
    },
  ],
  queries: [
    { name: "temperature", block: "Temperatur", returns: "number", tooltip: "Sensor: Die gemessene Temperatur in Grad Celsius." },
    { name: "brightness", block: "Helligkeit", returns: "number", tooltip: "Sensor: Die gemessene Helligkeit von 0 (dunkel) bis 100 (hell)." },
    { name: "motion", block: "Bewegung erkannt", returns: "boolean", tooltip: "Sensor: Wahr, wenn der Bewegungsmelder in diesem Takt eine Bewegung erkennt." },
    { name: "doorOpen", block: "Tür ist offen", returns: "boolean", tooltip: "Sensor: Wahr, wenn der Türkontakt meldet, dass die Tür offen ist." },
    { name: "raining", block: "Es regnet", returns: "boolean", tooltip: "Sensor: Wahr, wenn der Regensensor Regen meldet." },
    { name: "hour", block: "Uhrzeit (Stunde)", returns: "number", tooltip: "Sensor: Die Uhrzeit in vollen Stunden, 0 bis 23." },
    { name: "dayRunning", block: "Tag läuft noch", returns: "boolean", tooltip: "Wahr, solange es noch Takte gibt. Nach dem letzten warten ist der Tag vorbei." },
  ],
  create(setup) {
    return {
      takt: 0,
      aktoren: anfangVon(setup),
      ergebnis: [],
      aufrufe: 0,
      ...(setup.wirkung ? { temps: setup.takte.map((m) => m.temp) } : {}),
    };
  },
  run(state, name, args, setup) {
    const n = setup.takte.length;
    if (name !== "nextTick") zaehleAufruf(state);
    switch (name) {
      case "lampOn":
        return aktorBefehl(state, setup, "lampe_an", (a) => (a.lampe = true), "Die Lampe ist jetzt an.");
      case "lampOff":
        return aktorBefehl(state, setup, "lampe_aus", (a) => (a.lampe = false), "Die Lampe ist jetzt aus.");
      case "heaterOn":
        return aktorBefehl(state, setup, "heizung_an", (a) => (a.heizung = true), "Die Heizung ist jetzt an.");
      case "heaterOff":
        return aktorBefehl(state, setup, "heizung_aus", (a) => (a.heizung = false), "Die Heizung ist jetzt aus.");
      case "windowOpen":
        return aktorBefehl(state, setup, "fenster_auf", (a) => (a.fenster = true), "Das Fenster ist jetzt auf.");
      case "windowClose":
        return aktorBefehl(state, setup, "fenster_zu", (a) => (a.fenster = false), "Das Fenster ist jetzt zu.");
      case "alarmOn":
        return aktorBefehl(state, setup, "alarm_an", (a) => (a.alarm = true), "Der Alarm ist jetzt an.");
      case "alarmOff":
        return aktorBefehl(state, setup, "alarm_aus", (a) => (a.alarm = false), "Der Alarm ist jetzt aus.");
      case "showValue": {
        const wert = args[0];
        if (typeof wert !== "number" || !Number.isFinite(wert))
          throw new UniverseError(
            "Die Anzeige braucht hier eine Zahl. Für einen Text gibt es „Anzeige zeigt Text“ (zeige_text()).",
            "anzeige",
          );
        return aktorBefehl(state, setup, "zeige", (a) => (a.anzeige = wert), `Die Anzeige zeigt ${rund(wert)}.`);
      }
      case "displayText": {
        const wert = args[0];
        if (typeof wert !== "string")
          throw new UniverseError(
            "Die Anzeige braucht hier einen Text in Anführungszeichen. Für eine Zahl gibt es „Anzeige zeigt Zahl“ (zeige()).",
            "anzeige",
          );
        return aktorBefehl(state, setup, "zeige_text", (a) => (a.anzeige = wert), `Die Anzeige zeigt „${wert}“.`);
      }
      case "nextTick": {
        if (state.takt >= n) throw vorbei("warte");
        const fehler = pruefeTakt(mitTemps(setup, state.temps), state.takt, state.aktoren);
        state.ergebnis.push({ ok: !fehler.length, fehler, ist: { ...state.aktoren } });
        const t = state.takt;
        if (setup.wirkung && state.temps && t + 1 < n) {
          const richtung = (an: boolean) => (an ? 1 : -1);
          state.temps[t + 1] =
            state.temps[t] +
            setup.takte[t + 1].temp -
            setup.takte[t].temp +
            setup.wirkung.heizung * (richtung(state.aktoren.heizung) - richtung(sollVon(setup)[t].heizung));
        }
        state.aufrufe = 0;
        state.takt++;
        return state.takt >= n
          ? "Der Tag ist vorbei."
          : `Takt ${state.takt + 1} von ${n} beginnt (${setup.takte[state.takt].stunde} Uhr).`;
      }
    }
    throw new UniverseError(`Den Befehl „${name}“ gibt es in dieser Welt nicht.`);
  },
  ask(state, name, _args, setup): Value {
    zaehleAufruf(state);
    if (name === "dayRunning") return state.takt < setup.takte.length;
    const m = mitTemps(setup, state.temps).takte[state.takt];
    if (!m)
      throw new UniverseError(
        "Der Tag ist schon vorbei, es gibt keine Messwerte mehr. Frage mit tag_laeuft() ab, ob noch Takte kommen, bevor du einen Sensor liest.",
        "tag-vorbei",
      );
    switch (name) {
      case "temperature":
        return m.temp;
      case "brightness":
        return m.hell;
      case "motion":
        return m.bewegung;
      case "doorOpen":
        return m.tuer;
      case "raining":
        return m.regen;
      case "hour":
        return m.stunde;
    }
    throw new UniverseError(`Den Sensor „${name}“ gibt es in dieser Welt nicht.`);
  },
  goal(state, setup) {
    const n = setup.takte.length;
    const fehlerListen = state.ergebnis.map((e) => e.fehler);
    // Endet das Programm mitten im letzten Takt (ohne letztes warte()), zählt der Zustand dieses Taktes.
    if (state.takt === n - 1)
      fehlerListen.push(pruefeTakt(mitTemps(setup, state.temps), state.takt, state.aktoren));
    const meldungen: string[] = [];
    const schlecht = fehlerListen.filter((liste) => liste.length);
    if (schlecht.length)
      meldungen.push(
        n > 1 ? `${schlecht.length} von ${n} Takten stimmen nicht. ${schlecht[0][0]}` : schlecht[0][0],
      );
    if (state.takt < n - 1)
      meldungen.push(
        `Dein Programm endete schon in Takt ${state.takt + 1}, der Tag hat aber ${n} Takte. Wiederhole mit einer Schleife, solange tag_laeuft() wahr ist, und rufe am Ende jedes Durchlaufs warte() auf.`,
      );
    return meldungen;
  },
  vary(setup, random) {
    const z = setup.zufall;
    if (!z) return setup;
    const ganz = (von: number, bis: number) => von + Math.floor(random() * (bis - von + 1));
    const klemme = (x: number, von: number, bis: number) => Math.max(von, Math.min(bis, x));
    const info = REGELN[setup.regel.art];
    let kandidat = setup;
    for (let versuch = 0; versuch < 400; versuch++) {
      const n = typeof z.takte === "number" ? z.takte : ganz(z.takte[0], z.takte[1]);
      const [a, b] = z.start ?? [6, 12];
      const start = klemme(ganz(a, b), 0, 24 - n);
      const [hellVon, hellBis] = z.hell ?? [0, 100];
      const schritt = z.tempSchritt ?? 3;
      let temp = ganz(z.temp[0], z.temp[1]);
      let hell = ganz(hellVon, hellBis);
      let bewegung = random() < (z.bewegung ?? 0.35);
      let tuer = random() < (z.tuer ?? 0.35);
      let regen = random() < (z.regen ?? 0.35);
      // Nachts ist es dunkel.
      const licht = (stunde: number) =>
        stunde < 6 || stunde >= 20 ? klemme(ganz(0, 15), hellVon, hellBis) : hell;
      let heizt = anfangVon(setup).heizung;
      // Bewegung, offene Tür und Regen dauern meist ein paar Takte an.
      const weiter = (jetzt: boolean, anfang: number) => (jetzt ? random() < 0.55 : random() < anfang);
      const takte: Messwerte[] = Array.from({ length: n }, (_, i) => {
        if (i) {
          if (setup.wirkung) {
            const h = setup.wirkung.heizung;
            temp = klemme(temp + (heizt ? h : -h) + ganz(-1, 1), z.temp[0], z.temp[1]);
          } else temp = klemme(temp + ganz(-schritt, schritt), z.temp[0], z.temp[1]);
          hell = klemme(hell + ganz(-35, 35), hellVon, hellBis);
          bewegung = weiter(bewegung, z.bewegung ?? 0.35);
          tuer = weiter(tuer, z.tuer ?? 0.35);
          regen = weiter(regen, z.regen ?? 0.35);
        }
        if (temp < (setup.regel.s1 ?? 0)) heizt = true;
        else if (temp > (setup.regel.s2 ?? 0)) heizt = false;
        return { stunde: start + i, temp, hell: licht(start + i), bewegung, tuer, regen };
      });
      kandidat = { ...setup, takte };
      const soll = sollListe(kandidat);
      const bewegt = info.variiert.every((schluessel) => verschieden(soll, schluessel) >= 2);
      if (bewegt && (info.gut?.(takte, soll, setup.regel) ?? true)) return kandidat;
    }
    return kandidat;
  },
  stats(state, setup) {
    const n = setup.takte.length;
    if (n === 1) return [];
    const m = setup.takte[Math.min(state.takt, n - 1)];
    return [
      { label: "Takt", value: `${Math.min(state.takt + 1, n)}/${n}` },
      { label: "Zeit", value: `${m.stunde} Uhr` },
      { label: "Richtig", value: `${state.ergebnis.filter((e) => e.ok).length}` },
    ];
  },
};
