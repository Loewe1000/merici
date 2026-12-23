/**
 * Prüfung der Sprach-Aufgaben: reine Funktionen ohne Oberfläche (Browser, Selbsttest und Server nutzen sie).
 * Fehlercodes ohne Zahlen, damit „Häufige Fehler“ gleiche Fehler zusammenfasst. Geprüft wird nur deterministisch.
 */
import { pruefeZuordnung } from "@schule/kern/src/zuordnen";
import type { AufgabeAlle, AufgabeC, AufgabeR, AufgabeS, AufgabeW, AufgabeZ, Eingaben, PaarStand, Pruefung, Sprache } from "./aufgaben";
import { schrittAlsAufgabe } from "./kette";

const OK: Pruefung = { richtig: true };

// ---------------------------------------------------------------- S: Auswahl

export function pruefeS(a: AufgabeS, wahl: string | undefined): Pruefung {
  if (!wahl) return { richtig: false, fehlercode: "keine-auswahl", hinweis: "Wähle eine Antwort." };
  if (wahl === a.richtig) return OK;
  const o = a.optionen.find((x) => x.id === wahl);
  if (o?.hinweis) return { richtig: false, fehlercode: o.fehlercode ?? "antwort-falsch", hinweis: o.hinweis };
  return { richtig: false, fehlercode: o?.fehlercode ?? "antwort-falsch", hinweis: a.hinweis ?? "Das stimmt nicht. Lies den Satz noch einmal genau." };
}

// ---------------------------------------------------------------- W: Wort eingeben

/** Satzzeichen am Rand, die beim Vergleich nicht zählen */
const RAND = /^[\s.,;:!?¡¿"„“”«»()]+|[\s.,;:!?¡¿"„“”«»()]+$/gu;

/** Groß- und Kleinschreibung zählt: im Deutschen immer (Substantive), sonst nur mit `gross` */
export const grossZaehlt = (a: Pick<AufgabeW, "sprache" | "gross">): boolean => a.gross ?? a.sprache === "de";
/** Akzente zählen nicht: im Latein (Längenzeichen sind Lesehilfe), sonst nur mit `ohneAkzente` */
export const akzenteEgal = (a: Pick<AufgabeW, "sprache" | "ohneAkzente">): boolean => a.ohneAkzente ?? a.sprache === "la";

/** Ohne Akzente, Längenzeichen, Tilde und Cedille (ß, æ, œ bleiben) */
export const ohneZeichen = (s: string): string => s.normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC");

/** Grundform für jeden Vergleich: Unicode-Form, Leerzeichen, Apostrophe, Satzzeichen am Rand */
export function grundform(s: string): string {
  return s
    .normalize("NFC")
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, " ")
    .replace(RAND, "")
    .replace(/\s*'\s*/g, "'");
}

/** Vergleichsform nach den Regeln der Aufgabe */
export function vergleichsform(a: Pick<AufgabeW, "sprache" | "gross" | "ohneAkzente">, s: string): string {
  let t = grundform(s);
  if (!grossZaehlt(a)) t = t.toLocaleLowerCase(a.sprache);
  if (akzenteEgal(a)) t = ohneZeichen(t);
  return t;
}

/** Abstand nach Levenshtein (Tippfehler: ein Buchstabe zu viel, zu wenig, falsch oder zwei vertauscht zählen je 1) */
export function abstand(x: string, y: string): number {
  const a = [...x];
  const b = [...y];
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const k = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + k);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** Wie viele Tippfehler noch als „fast richtig“ gelten: keiner bei sehr kurzen Wörtern, einer ab 4, zwei ab 9 Zeichen */
const tippGrenze = (laenge: number) => (laenge >= 9 ? 2 : laenge >= 4 ? 1 : 0);

/**
 * Ist die Eingabe nur vertippt? Gleich viele Wörter, der erste Buchstabe stimmt, kurze Wörter (Artikel, Pronomen) sind genau
 * richtig, je Wort höchstens ein Fehler, und das Wortende stimmt (oder zwei Nachbarbuchstaben sind vertauscht). Sonst wäre eine
 * falsche Form (parles statt parle) „fast richtig“.
 */
function istTippfehler(soll: string, ist: string): boolean {
  const s = woerter(soll);
  const i = woerter(ist);
  const fehler = abstand(soll, ist);
  if (s.length !== i.length || fehler === 0 || fehler > tippGrenze([...soll].length)) return false;
  return s.every((wort, k) => {
    const x = [...wort];
    const y = [...i[k]];
    if (wort === i[k]) return true;
    if (x.length <= KURZ || y.length <= KURZ || abstand(wort, i[k]) > 1) return false;
    if (vertauscht(x, y)) return true;
    return x[0] === y[0] && x.slice(-2).join("") === y.slice(-2).join("");
  });
}

/** Wörter bis zu dieser Länge müssen genau stimmen */
const KURZ = 3;
const woerter = (s: string) => s.split(/[\s']+/);
/** zwei Nachbarbuchstaben vertauscht, sonst gleich */
function vertauscht(x: readonly string[], y: readonly string[]): boolean {
  if (x.length !== y.length) return false;
  const k = x.findIndex((z, n) => z !== y[n]);
  return k >= 0 && x[k] === y[k + 1] && x[k + 1] === y[k] && x.slice(k + 2).join("") === y.slice(k + 2).join("");
}

/** Stimmt der Stamm und weicht nur die Endung ab (amas statt amat, Kindern statt Kinder)? */
function istEndung(soll: string, ist: string): boolean {
  const s = woerter(soll);
  const i = woerter(ist);
  if (s.length !== i.length) return false;
  let abweichend = false;
  const passt = s.every((wort, k) => {
    if (wort === i[k]) return true;
    abweichend = true;
    const x = [...wort];
    const y = [...i[k]];
    let stamm = 0;
    while (stamm < x.length && x[stamm] === y[stamm]) stamm++;
    return x.length > KURZ && stamm >= Math.max(2, x.length - 2) && y.length - stamm <= 3;
  });
  return abweichend && passt;
}

const ligaturen = (s: string) => s.replace(/œ/g, "oe").replace(/æ/g, "ae");
const scharf = (s: string) => s.replace(/ß/g, "ss");
const umlaute = (s: string) => scharf(s.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue"));

/** Ersatzschreibung für ein Zeichen, das auf der Tastatur fehlt (oe statt œ, ae statt ä, ss statt ß): der Hinweis oder null */
function ersatzHinweis(sprache: Sprache, soll: string, ist: string): string | null {
  if (ligaturen(soll) === ligaturen(ist)) {
    const zeichen = soll.match(/[œæ]/)?.[0];
    return zeichen ? `Fast richtig. Nutze die Taste ${zeichen}.` : "Fast richtig. Schreibe die beiden Buchstaben einzeln.";
  }
  if (sprache !== "de") return null;
  if (scharf(soll) === scharf(ist)) return "Fast richtig. ß oder ss?";
  // nur in einer Richtung: getippt ist die Umschreibung, verlangt ist der Umlaut
  if (umlaute(soll) !== scharf(ist)) return null;
  const tasten = [...new Set(soll.match(/[äöüß]/g) ?? [])];
  return `Fast richtig. Nutze die ${tasten.length > 1 ? "Tasten" : "Taste"} ${tasten.join(", ")}.`;
}

const AKZENT_WORT: Record<Sprache, string> = {
  de: "Prüfe die Umlaute.",
  en: "Prüfe die Schreibweise.",
  fr: "Prüfe die Akzente (é, è, ê, à, ç …).",
  es: "Prüfe die Akzente und das ñ.",
  la: "Prüfe die Schreibweise.",
};

/** Prüfregeln einer Wortlücke (die Texte der Aufgabe braucht die Prüfung nicht) */
export type WortRegeln = Pick<AufgabeW, "sprache" | "gross" | "ohneAkzente" | "loesungen" | "falsch" | "hinweis">;

export function pruefeW(a: WortRegeln, text: string | undefined): Pruefung {
  const roh = grundform(text ?? "");
  if (!roh) return { richtig: false, fehlercode: "leer", hinweis: "Tippe zuerst deine Antwort ein." };
  const ist = vergleichsform(a, roh);
  const soll = a.loesungen.map((l) => vergleichsform(a, l));
  if (soll.includes(ist)) return OK;
  // gezielte Rückmeldung der Aufgabe vor den allgemeinen Regeln
  const gezielt = a.falsch?.find((f) => vergleichsform(a, f.eingabe) === ist);
  if (gezielt) return { richtig: false, fehlercode: gezielt.fehlercode, hinweis: gezielt.hinweis };
  // nur die Großschreibung weicht ab
  const klein = (s: string) => s.toLocaleLowerCase(a.sprache);
  if (grossZaehlt(a) && soll.some((s) => klein(s) === klein(ist))) {
    return {
      richtig: false,
      fehlercode: "gross-klein",
      hinweis: a.sprache === "de" ? "Das Wort stimmt, aber prüfe die Groß- und Kleinschreibung." : "Das Wort stimmt, aber prüfe den ersten Buchstaben: groß oder klein?",
    };
  }
  // nur Akzente oder Umlaute weichen ab
  if (!akzenteEgal(a) && soll.some((s) => ohneZeichen(klein(s)) === ohneZeichen(klein(ist)))) {
    const fehlt = soll.some((s) => ohneZeichen(s) === s) ? false : ohneZeichen(ist) === ist;
    return { richtig: false, fehlercode: fehlt ? "akzent-fehlt" : "akzent-falsch", hinweis: `Fast richtig. ${AKZENT_WORT[a.sprache]}` };
  }
  // Umschreibung eines Sonderzeichens
  for (const sollText of soll) {
    const hinweis = ersatzHinweis(a.sprache, klein(sollText), klein(ist));
    if (hinweis) return { richtig: false, fehlercode: "sonderzeichen", hinweis };
  }
  // Tippfehler
  if (soll.some((s) => istTippfehler(klein(s), klein(ist)))) {
    return { richtig: false, fehlercode: "schreibfehler", hinweis: "Fast richtig. Prüfe die Schreibweise Buchstabe für Buchstabe." };
  }
  // falsche Form: kein „Fast richtig“
  if (soll.some((s) => istEndung(klein(s), klein(ist)))) {
    return { richtig: false, fehlercode: "endung", hinweis: a.hinweis ?? "Das stimmt noch nicht. Prüfe die Endung." };
  }
  return { richtig: false, fehlercode: "antwort-falsch", hinweis: a.hinweis ?? "Das stimmt noch nicht. Lies die Aufgabe noch einmal genau." };
}

// ---------------------------------------------------------------- R: Reihenfolge

const ORDNUNG = ["1.", "2.", "3.", "4.", "5.", "6.", "7.", "8.", "9.", "10."];

/**
 * Erster falscher Platz gegenüber den richtigen Reihenfolgen (`loesung` und `auchRichtig`): -1 = richtig, sonst der späteste erste
 * Fehler. Verglichen wird der Text: gleiche Wörter (zweimal „the“) sind austauschbar.
 */
export function ersterFehler(teile: readonly string[], richtige: readonly (readonly number[])[], reihe: readonly number[]): number {
  const stellen = richtige.map((l) => (reihe.length === l.length ? reihe.findIndex((idx, i) => teile[idx] !== teile[l[i]]) : 0));
  return stellen.includes(-1) ? -1 : Math.max(...stellen);
}

export const richtigeReihen = (a: Pick<AufgabeR, "loesung" | "auchRichtig">): readonly (readonly number[])[] => [a.loesung, ...(a.auchRichtig ?? [])];

export function pruefeR(a: AufgabeR, reihe: readonly number[] | undefined): Pruefung {
  const n = a.teile.length;
  const r = reihe ?? [];
  if (r.length === 0) return { richtig: false, fehlercode: "leer", hinweis: "Lege zuerst die Kärtchen in eine Reihenfolge." };
  if (r.length < n || new Set(r).size < n) return { richtig: false, fehlercode: "unvollstaendig", hinweis: "Lege alle Kärtchen, bevor du prüfst." };
  const text = (i: number) => a.teile[i];
  const stelle = ersterFehler(a.teile, richtigeReihen(a), r);
  if (stelle < 0) return OK;
  const gezielt = a.falsch?.find((f) => f.reihe.length === n && f.reihe.every((idx, i) => text(idx) === text(r[i])));
  if (gezielt) return { richtig: false, fehlercode: gezielt.fehlercode, hinweis: gezielt.hinweis, stelle };
  return {
    richtig: false,
    fehlercode: "reihenfolge-falsch",
    hinweis: a.hinweis ?? (stelle === 0
      ? "Schon das 1. Kärtchen steht nicht an der richtigen Stelle. Womit beginnt der Satz?"
      : `Bis zum ${ORDNUNG[stelle - 1] ?? `${stelle}.`} Kärtchen stimmt es. Ab dem ${ORDNUNG[stelle] ?? `${stelle + 1}.`} Kärtchen passt die Reihenfolge nicht.`),
    stelle,
  };
}

// ---------------------------------------------------------------- Z: Zuordnen

/** Kurze Kartentexte, die zugleich gewöhnliche Wörter sind: im Hinweis nicht als Karte gezählt */
const KURZ_GEWOEHNLICH = new Set(["der", "die", "das", "ein", "eine", "es", "le", "la", "les", "el", "un", "une", "the", "a", "an"]);
const alsWort = (text: string, flags: string) => {
  const esc = text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^\\p{L}\\p{N}])${esc}(?=$|[^\\p{L}\\p{N}])`, flags);
};
/** Kartentext ohne Hervorhebung (**fett**) */
const ohneFett = (s: string) => s.replace(/\*\*/g, "").trim();
function nenntKarte(hinweis: string, text: string): boolean {
  const t = ohneFett(text);
  if (t.length < 2 || KURZ_GEWOEHNLICH.has(t.toLowerCase())) return false;
  return alsWort(t, t.length <= 3 ? "u" : "iu").test(hinweis);
}

/**
 * Nennt der Hinweis zum Paar (links, rechts) eine Karte, die nicht zu diesem Paar gehört? Dann verriete er die Lösung. Bei Körben
 * dürfen die Namen der Körbe vorkommen (sie sind keine Lösung einer anderen Zeile), nur nicht der richtige Korb der Karte.
 */
export function hinweisNenntFremdeKarte(a: AufgabeZ, hinweis: string, links: string, rechts: string): boolean {
  let rest = ohneFett(hinweis);
  for (const k of [...a.links, ...a.rechts]) {
    if ((k.id === links || k.id === rechts) && ohneFett(k.text).length >= 2) rest = rest.replace(new RegExp(alsWort(ohneFett(k.text), "giu").source, "giu"), "$1 ");
  }
  if (a.koerbe) {
    const richtigerKorb = a.rechts.find((k) => k.id === a.loesung[links]);
    return a.links.filter((k) => k.id !== links).some((k) => nenntKarte(rest, k.text)) || (!!richtigerKorb && richtigerKorb.id !== rechts && nenntKarte(rest, richtigerKorb.text));
  }
  return [...a.links.filter((k) => k.id !== links), ...a.rechts.filter((k) => k.id !== rechts)].some((k) => nenntKarte(rest, k.text));
}

export function pruefeZ(a: AufgabeZ, paare: Readonly<Record<string, string>> | undefined): Pruefung {
  const gewaehlt = paare ?? {};
  if (Object.keys(gewaehlt).length === 0) return { richtig: false, fehlercode: "leer", hinweis: a.koerbe ? "Sortiere zuerst die Kärtchen in die Körbe." : "Ordne zuerst die Karten zu." };
  const e = pruefeZuordnung(a.links.map((k) => k.id), a.loesung, gewaehlt);
  if (!e.vollstaendig) return { richtig: false, fehlercode: "unvollstaendig", hinweis: a.koerbe ? "Sortiere zuerst alle Kärtchen." : "Ordne zuerst alle Karten zu." };
  if (e.richtig) return OK;
  const karte = (id: string) => a.links.find((k) => k.id === id);
  const rechtsKarte = (id: string) => a.rechts.find((k) => k.id === id);
  const stand: PaarStand[] = e.stand.map((s) => {
    if (s.richtig) return { links: s.links, richtig: true };
    const rechts = gewaehlt[s.links];
    const sauber = (h: string | undefined): h is string => !!h && !hinweisNenntFremdeKarte(a, h, s.links, rechts);
    const gezielt = a.falsch?.find((f) => f.links === s.links && f.rechts === rechts);
    if (gezielt && sauber(gezielt.hinweis)) return { links: s.links, richtig: false, fehlercode: gezielt.fehlercode, hinweis: gezielt.hinweis };
    const kandidaten = [a.hinweiseRechts?.[rechts], a.hinweise?.[s.links]];
    const allgemein = a.koerbe
      ? `„${karte(s.links)?.text ?? ""}“ gehört nicht in den Korb „${rechtsKarte(rechts)?.text ?? ""}“.`
      : `„${karte(s.links)?.text ?? ""}“ gehört nicht zu „${rechtsKarte(rechts)?.text ?? ""}“. Lies beide Karten noch einmal genau.`;
    return { links: s.links, richtig: false, fehlercode: gezielt?.fehlercode ?? "paar-falsch", hinweis: kandidaten.find(sauber) ?? allgemein };
  });
  const falsche = stand.filter((s) => !s.richtig);
  const n = falsche.length;
  const erster = falsche[0];
  const wort = a.koerbe ? "Kärtchen liegen" : "Paaren passen";
  return {
    richtig: false,
    fehlercode: erster.fehlercode,
    fehlercodes: falsche.map((s) => s.fehlercode ?? "paar-falsch"),
    hinweis: n === 1 ? erster.hinweis : `${n} von ${a.links.length} ${wort} nicht richtig. ${erster.hinweis}`,
    paare: stand,
  };
}

// ---------------------------------------------------------------- C: Kette

export function pruefeSchritt(a: AufgabeC, i: number, e: Eingaben | undefined): Pruefung {
  const p = pruefeAufgabe(schrittAlsAufgabe(a, i), e ?? {});
  return p.richtig ? p : { ...p, schritt: i };
}

export function pruefeKette(a: AufgabeC, schritte: readonly (Eingaben | undefined)[] | undefined): Pruefung {
  for (let i = 0; i < a.schritte.length; i++) {
    const p = pruefeSchritt(a, i, schritte?.[i]);
    if (!p.richtig) return p;
  }
  return OK;
}

export function pruefeAufgabe(a: AufgabeAlle, e: Eingaben): Pruefung {
  switch (a.format) {
    case "S":
      return pruefeS(a, e.wahl);
    case "W":
      return pruefeW(a, e.text);
    case "R":
      return pruefeR(a, e.reihe);
    case "Z":
      return pruefeZ(a, e.paare);
    case "C":
      return pruefeKette(a, e.schritte);
  }
}
