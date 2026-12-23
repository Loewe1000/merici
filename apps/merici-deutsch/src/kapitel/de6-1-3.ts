/** de6-1-3 Satzglieder bestimmen: umstellen, erkennen, sortieren, Frageprobe. */
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import type { FalschWort } from "@app/src/content/sprache/aufgaben";
import type { Level } from "@app/src/content/types";
import { zufall } from "@app/src/content/sprache/zufall";
import { auswahl, drei, koerbe, reihe, wort } from "@app/src/content/sprache/bau";
import { eintrag, gross, kopfVon, schritt } from "./de6-gemeinsam";
import { ADVERBIALE, GEBEN, SAETZE, UMSTELLUNGEN, type Glied, type Rolle, type Satz } from "./de6-1-3-daten";

const ORT = "de6-1-3";

/** Art des Satzglieds ohne die Unterscheidung von Ort, Richtung, Herkunft und den zwei Prädikatsteilen */
type Typ = "s" | "p" | "a" | "d" | "t" | "o" | "g" | "w";
const typ = (r: Rolle): Typ => (r === "q" ? "p" : r === "r" || r === "h" ? "o" : r);
const NAME: Readonly<Record<Typ, string>> = {
  s: "Subjekt", p: "Prädikat", a: "Akkusativobjekt", d: "Dativobjekt",
  t: "Bestimmung der Zeit", o: "Bestimmung des Ortes", g: "Bestimmung des Grundes", w: "Bestimmung der Art und Weise",
};
const SCHL: Readonly<Record<Typ, string>> = { s: "subjekt", p: "praedikat", a: "akkusativ", d: "dativ", t: "zeit", o: "ort", g: "grund", w: "weise" };
const BENENNUNG: Readonly<Record<Typ, string>> = {
  s: "ist das Subjekt", p: "ist das Prädikat", a: "ist das Akkusativobjekt", d: "ist das Dativobjekt",
  t: "ist eine adverbiale Bestimmung der Zeit", o: "ist eine adverbiale Bestimmung des Ortes",
  g: "ist eine adverbiale Bestimmung des Grundes", w: "ist eine adverbiale Bestimmung der Art und Weise",
};
const PROBE: Readonly<Record<Typ, string>> = {
  s: "Frage „Wer oder was?“ und setze das Verb dazu. Antworten die markierten Wörter darauf?",
  p: "Sagen die markierten Wörter, was jemand tut oder was geschieht? Prüfe, ob sie sich mit der Zeit verändern.",
  a: "Frage „Wen oder was?“ zusammen mit dem Verb. Antworten die markierten Wörter darauf?",
  d: "Frage „Wem?“ zusammen mit dem Verb. Antworten die markierten Wörter darauf?",
  t: "Passt die Frage „Wann?“ oder „Wie lange?“ zu den markierten Wörtern? Probiere es.",
  o: "Passt die Frage „Wo?“, „Wohin?“ oder „Woher?“ zu den markierten Wörtern? Probiere es.",
  g: "Passt die Frage „Warum?“ zu den markierten Wörtern? Probiere es.",
  w: "Passt die Frage „Wie?“ oder „Auf welche Weise?“ zu den markierten Wörtern? Probiere es.",
};
const FRAGE: Readonly<Record<Exclude<Rolle, "p" | "q">, string>> = {
  s: "Wer oder was?", a: "Wen oder was?", d: "Wem?", t: "Wann?", o: "Wo?", r: "Wohin?", h: "Woher?", g: "Warum?", w: "Wie?",
};
const FRAGE_CODE: Readonly<Record<string, string>> = {
  "Wer oder was?": "frage-wer", "Wen oder was?": "frage-wen", "Wem?": "frage-wem", "Wann?": "frage-wann",
  "Wo?": "frage-wo", "Wohin?": "frage-wohin", "Woher?": "frage-woher", "Warum?": "frage-warum", "Wie?": "frage-wie",
};

const satzText = (s: Satz) => `${gross(s.map((g) => g.text).join(" "))}.`;
const markiert = (s: Satz, ziel: (g: Glied) => boolean) => `${s.map((g, i) => {
  const t = i === 0 ? gross(g.text) : g.text;
  return ziel(g) ? `**${t}**` : t;
}).join(" ")}.`;
const wortlaut = (s: Satz, t: Typ) => s.filter((g) => typ(g.rolle) === t).map((g) => g.text).join(" … ");

// ---------------------------------------------------------------- Umstellprobe

function umstellen(seed: number, stufe: Level) {
  const rng = zufall(seed);
  const u = rng.pick(UMSTELLUNGEN);
  const ausgang = stufe === 1 ? `${gross(u.wer)} ${u.verb} ${klein(u.vorn)} ${u.was}.` : `${gross(u.wer)} ${u.hilf} ${klein(u.vorn)} ${u.was} ${u.part}.`;
  let karten: string[];
  if (stufe === 1) karten = [u.vorn, u.verb, u.wer, u.was];
  else if (stufe === 2) karten = [u.vorn, u.hilf, u.wer, u.was, u.part];
  else karten = [...u.vorn.split(" "), u.hilf, u.wer, ...u.was.split(" "), u.part];
  const verb = stufe === 1 ? u.verb : u.hilf;
  const vornTeile = stufe === 3 ? u.vorn.split(" ") : [u.vorn];
  const ohne = karten.slice(vornTeile.length).filter((k) => k !== verb && k !== u.wer);
  const falsch = [
    { reihe: [...vornTeile, u.wer, verb, ...ohne], fehlercode: "verb-nicht-zweites-glied", hinweis: "Im Aussagesatz steht das gebeugte Verb an zweiter Stelle. Zähle die Satzglieder, nicht die Wörter." },
    ...(stufe > 1
      ? [{ reihe: [...vornTeile, verb, u.wer, u.part, ...ohne.filter((k) => k !== u.part)], fehlercode: "satzklammer-offen", hinweis: "Der zweite Teil des Prädikats bildet mit dem ersten eine Klammer um den Rest. Prüfe, wo er stehen muss." }]
      : []),
  ];
  const kopf = kopfVon("de6-satzglied-umstellen", ORT, seed, {
    titel: "Umstellprobe",
    auftrag: `Stelle den Satz um. Beginne mit „${u.vorn}“.`,
    tipps: drei(
      "Wörter, die beim Umstellen zusammenbleiben, gehören zu einem Satzglied.",
      "Nach dem ersten Satzglied folgt im Aussagesatz sofort das gebeugte Verb.",
      `Nach „${u.vorn}“ kommt das Verb. Überlege dann, wer handelt.`,
    ),
    erklaerung: `Beim Umstellen bleibt „${u.vorn}“ zusammen, es ist ein Satzglied. Das gebeugte Verb „${verb}“ steht an zweiter Stelle.`,
  });
  return reihe(rng, kopf, karten, { sprache: "de", reiz: { art: "text", text: ausgang, sprache: "de" }, falsch });
}

const klein = (t: string) => t.charAt(0).toLocaleLowerCase("de") + t.slice(1);

// ---------------------------------------------------------------- Satzglied erkennen

const ALLE: readonly Satz[] = [...SAETZE, ...GEBEN];
const STELLEN = ALLE.flatMap((s) => [...new Set(s.map((g) => typ(g.rolle)))].map((t) => ({ satz: s, t, anfang: typ(s[0].rolle) })));

function bestimmen(seed: number, stufe: Level) {
  const rng = zufall(seed);
  const typen: Typ[] = stufe === 1 ? ["s", "p", "a", "t", "o"] : stufe === 2 ? ["s", "p", "a", "d", "t", "o", "g", "w"] : ["s", "p", "a", "d"];
  const t = stufe === 3 ? rng.pick(["s", "p", "a", "d"] as const) : rng.pick(typen);
  const passend = STELLEN.filter((x) => x.t === t && (
    stufe === 1 ? !x.satz.some((g) => g.rolle === "q")
      : stufe === 2 ? true
        : t === "p" ? x.satz.some((g) => g.rolle === "q") : x.anfang !== "s"
  ));
  const s = rng.pick(passend).satz;
  const ablenker = rng.auswahl(typen.filter((x) => x !== t), stufe === 1 ? 2 : 3).map((x) => ({ text: NAME[x], fehlercode: `${SCHL[x]}-gewaehlt`, hinweis: PROBE[x] }));
  const teile = wortlaut(s, t);
  const kopf = kopfVon("de6-satzglied-bestimmen", ORT, seed, {
    titel: "Welches Satzglied?",
    auftrag: "Welches Satzglied ist fett gedruckt?",
    tipps: t === "p" ? drei(
      "Überlege, was die markierten Wörter im Satz leisten: Nennen sie jemanden, einen Umstand oder das Geschehen?",
      "Setze den Satz in eine andere Zeit und beobachte, ob sich die markierten Wörter verändern.",
      `Kannst du nach „${teile}“ mit einem Fragewort fragen, oder sagen die Wörter selbst, was geschieht?`,
    ) : drei(
      "Suche zuerst das Verb: Was tut jemand, was passiert?",
      "Stelle mit dem Verb eine Frage, auf die genau die markierten Wörter antworten.",
      `Probiere nacheinander „Wer?“, „Wen?“, „Wem?“, „Wann?“, „Wo?“, „Warum?“ und „Wie?“ mit „${teile}“.`,
    ),
    erklaerung: t === "p"
      ? `„${teile}“ ist das Prädikat. Es sagt, was geschieht, und kann aus zwei Teilen bestehen.`
      : `„${teile}“ ${BENENNUNG[t]}. Du findest es mit der Frage „${FRAGE[s.find((g) => typ(g.rolle) === t)!.rolle as Exclude<Rolle, "p" | "q">]}“.`,
  });
  return auswahl(rng, kopf, NAME[t], ablenker, { reiz: { art: "text", text: markiert(s, (g) => typ(g.rolle) === t), sprache: "de" } });
}

// ---------------------------------------------------------------- Sortieren

/** Hinweis zum falsch gewählten Korb; er nennt das Kärtchen, damit bei mehreren klar ist, welches gemeint ist */
const KORB_HINWEIS: Readonly<Record<string, (k: string) => string>> = {
  Subjekt: (k) => `Antwortet „${k}“ auf „Wer oder was?“ zusammen mit dem Verb?`,
  "Prädikat": (k) => `Sagt „${k}“, was jemand tut oder was passiert?`,
  Objekt: (k) => `Ergänzt „${k}“ das Verb auf die Frage „Wen?“ oder „Wem?“?`,
  Akkusativobjekt: (k) => `Antwortet „${k}“ im Satz auf „Wen oder was?“?`,
  Dativobjekt: (k) => `Antwortet „${k}“ im Satz auf „Wem?“?`,
  Zeit: (k) => `Kannst du nach „${k}“ mit „Wann?“ oder „Wie lange?“ fragen?`,
  Ort: (k) => `Kannst du nach „${k}“ mit „Wo?“ fragen?`,
  Grund: (k) => `Kannst du nach „${k}“ mit „Warum?“ fragen?`,
  "Art und Weise": (k) => `Kannst du nach „${k}“ mit „Wie?“ fragen?`,
  Umstand: (k) => `Nennt „${k}“ Zeit, Ort, Grund oder Art und Weise?`,
};
const KORB_CODE: Readonly<Record<string, string>> = {
  Subjekt: "korb-subjekt", "Prädikat": "korb-praedikat", Objekt: "korb-objekt", Akkusativobjekt: "korb-akkusativ",
  Dativobjekt: "korb-dativ", Umstand: "korb-umstand", Zeit: "korb-zeit", Ort: "korb-ort", Grund: "korb-grund", "Art und Weise": "korb-weise",
};

const EINS = SAETZE.filter((s) => ["s", "p"].every((r) => s.some((g) => g.rolle === r)) && s.some((g) => g.rolle === "a" || g.rolle === "d") && s.some((g) => "torhgw".includes(g.rolle)));
const korbEins = (r: Rolle) => (r === "s" ? "Subjekt" : r === "p" || r === "q" ? "Prädikat" : r === "a" || r === "d" ? "Objekt" : "Umstand");
const korbZwei = (r: Rolle) => (r === "s" ? "Subjekt" : r === "p" || r === "q" ? "Prädikat" : r === "a" ? "Akkusativobjekt" : "Dativobjekt");
const ADV_NAME = { t: "Zeit", o: "Ort", g: "Grund", w: "Art und Weise" } as const;

function sortieren(seed: number, stufe: Level) {
  const rng = zufall(seed);
  let namen: string[];
  let karten: { text: string; korb: string }[];
  let satz: string | null = null;
  if (stufe === 3) {
    namen = Object.values(ADV_NAME);
    karten = (Object.keys(ADV_NAME) as (keyof typeof ADV_NAME)[]).flatMap((k) => rng.auswahl(ADVERBIALE[k], 2).map((text) => ({ text, korb: ADV_NAME[k] })));
  } else {
    const s = rng.pick(stufe === 1 ? EINS : GEBEN);
    namen = stufe === 1 ? ["Subjekt", "Prädikat", "Objekt", "Umstand"] : ["Subjekt", "Prädikat", "Akkusativobjekt", "Dativobjekt"];
    karten = s.map((g) => ({ text: g.text, korb: stufe === 1 ? korbEins(g.rolle) : korbZwei(g.rolle) }));
    satz = satzText(s);
  }
  const falsch = karten.flatMap((k) => namen.filter((n) => n !== k.korb).map((n) => ({ text: k.text, korb: n, fehlercode: KORB_CODE[n], hinweis: KORB_HINWEIS[n](k.text) })));
  const kopf = kopfVon("de6-satzglied-sortieren", ORT, seed, {
    titel: "Satzglieder sortieren",
    auftrag: stufe === 3 ? "Sortiere die adverbialen Bestimmungen: Zeit, Ort, Grund oder Art und Weise?" : "Sortiere die Teile des Satzes in die Körbe.",
    tipps: stufe === 3
      ? drei("Zu jeder Gruppe gehört ein eigenes Fragewort.", "Probiere „Wann?“, „Wo?“, „Warum?“ und „Wie?“ aus.", `Beginne mit „${karten[0].text}“ und antworte damit auf eine der vier Fragen.`)
      : drei("Suche zuerst, was getan wird. Das kann aus zwei Teilen bestehen.", "Frage dann mit dem Verb nach den anderen Teilen.", `Stelle zu „${karten.find((k) => k.korb !== "Prädikat")!.text}“ eine Frage, in der das Verb vorkommt.`),
    erklaerung: namen.map((n) => `${n}: ${karten.filter((k) => k.korb === n).map((k) => `„${k.text}“`).join(", ")}`).join("; ") + ".",
  });
  return koerbe(rng, kopf, namen, karten, { sprache: "de", falsch, ...(satz ? { reiz: { art: "text" as const, text: satz, sprache: "de" as const } } : {}) });
}

// ---------------------------------------------------------------- Frageprobe als Kette

type Fragbar = Exclude<Rolle, "p" | "q">;
const FRAGBAR = ALLE.flatMap((s) => s.flatMap((g) => {
  if (g.rolle === "p" || g.rolle === "q") return [];
  return [{ satz: s, glied: g, rolle: g.rolle as Fragbar }];
}));

/** Welche Fragen dürfen nicht als Ablenker dienen, weil sie auch passen könnten? */
const AEHNLICH: Readonly<Partial<Record<Fragbar, readonly Fragbar[]>>> = { o: ["r", "h"], r: ["o", "h"], h: ["o", "r"] };

function frageprobe(seed: number, stufe: Level) {
  const rng = zufall(seed);
  const rollen: Fragbar[] = stufe === 1 ? ["s", "a", "t", "o", "r"] : ["s", "a", "d", "t", "o", "r", "h", "g", "w"];
  const rolle = rng.pick(stufe === 3 ? (["s", "a", "d"] as const) : rollen);
  const f = rng.pick(FRAGBAR.filter((x) => x.rolle === rolle && (stufe !== 3 || x.satz[0] !== x.glied)));
  const s = f.satz;
  const t = typ(rolle);
  const frage = FRAGE[rolle];
  const teil = f.glied.text;
  const verb = wortlaut(s, "p");
  const k = (titel: string, auftrag: string, tipps: readonly [string, string, string], erklaerung: string) => kopfVon("de6-satzglied-frageprobe", ORT, seed, { titel, auftrag, tipps, erklaerung });

  let erster;
  if (stufe < 3) {
    const andere = (Object.keys(FRAGE) as Fragbar[]).filter((r) => r !== rolle && !(AEHNLICH[rolle] ?? []).includes(r) && (stufe > 1 || rollen.includes(r)));
    const ablenker = rng.auswahl(andere, 3).map((r) => ({ text: FRAGE[r], fehlercode: FRAGE_CODE[FRAGE[r]], hinweis: `Stelle die Frage „${FRAGE[r]}“ mit dem Verb laut. Passen die markierten Wörter wirklich als Antwort?` }));
    erster = schritt(auswahl(rng, k("Die Frage", "Mit welcher Frage findest du die markierten Wörter?",
      drei("Die markierten Wörter sollen die Antwort sein.", `Baue die Frage mit dem Verb „${verb}“.`, `Überlege, ob „${teil}“ eine Person, eine Sache oder einen Umstand nennt.`),
      `Auf die Frage „${frage}“ antwortet „${teil}“.`), frage, ablenker));
  } else {
    const falsch: FalschWort[] = s.filter((g) => g !== f.glied).map((g) => ({ eingabe: g.text, fehlercode: `${SCHL[typ(g.rolle)]}-abgeschrieben`, hinweis: `Setze „${g.text}“ als Antwort auf „${frage}“ ein. Passt das zum Satz?` }));
    erster = schritt(wort(k("Frageprobe", `Frage „${frage}“ und schreibe das Satzglied ab, das antwortet.`,
      drei("Suche zuerst das Verb.", `Bilde die Frage „${frage}“ mit dem Verb „${verb}“.`, "Schreibe die ganze Wortgruppe ab, die beim Umstellen zusammenbleibt."),
      `Auf die Frage „${frage}“ antwortet „${teil}“.`), "de", [teil], { gross: false, falsch }));
  }
  const typen: Typ[] = stufe === 1 ? ["s", "a", "t", "o"] : ["s", "a", "d", "t", "o", "g", "w"];
  const zweite = rng.auswahl(typen.filter((x) => x !== t), 3).map((x) => ({ text: NAME[x], fehlercode: `${SCHL[x]}-gewaehlt`, hinweis: PROBE[x].replace("die markierten Wörter", "diese Wörter").replace("den markierten Wörtern", "diesen Wörtern") }));
  const zweiter = schritt(auswahl(rng, k("Das Satzglied", `Welches Satzglied ist „${teil}“?`,
    drei("Das Fragewort verrät viel über das Satzglied.", "Überlege: Handelt jemand, ist jemand oder etwas betroffen, oder geht es um Umstände?", `Denke an die Frage „${frage}“ und an die Merkfragen aus dem Unterricht.`),
    `Mit „${frage}“ findest du hier: ${NAME[t]}.`), NAME[t], zweite));
  return {
    ...kopfVon("de6-satzglied-frageprobe", ORT, seed, {
      titel: "Frageprobe",
      auftrag: "Finde mit der Frageprobe heraus, welches Satzglied es ist.",
      tipps: drei("Gehe Schritt für Schritt vor: erst die Frage, dann der Name.", "Das Verb gehört in jede Frage.", "Die Antwort auf die Frage ist immer ein ganzes Satzglied."),
      erklaerung: `Im Satz „${satzText(s)}“ antwortet „${teil}“ auf „${frage}“. Gesucht ist damit: ${NAME[t]}.`,
    }),
    format: "C" as const,
    reiz: { art: "text" as const, text: stufe < 3 ? markiert(s, (g) => g === f.glied) : satzText(s), sprache: "de" as const },
    schritte: [erster, zweiter],
    inhalt: `${satzText(s)} ${teil}`,
  };
}

export const EINTRAEGE: readonly Katalogeintrag[] = [
  eintrag("de6-satzglied-umstellen", "R", ORT, "Umstellprobe", "Einen Satz umstellen und dabei Satzglieder zusammenhalten.",
    { 1: "vier Satzglieder", 2: "mit zweiteiligem Prädikat", 3: "Wort für Wort legen" }, umstellen),
  eintrag("de6-satzglied-bestimmen", "S", ORT, "Welches Satzglied?", "Das markierte Satzglied benennen.",
    { 1: "Subjekt, Prädikat, Akkusativobjekt, Zeit, Ort", 2: "alle Satzglieder", 3: "ungewohnte Stellung und zweiteiliges Prädikat" }, bestimmen),
  eintrag("de6-satzglied-sortieren", "Z", ORT, "Satzglieder sortieren", "Teile eines Satzes in Körbe sortieren.",
    { 1: "Subjekt, Prädikat, Objekt, Umstand", 2: "Akkusativ- und Dativobjekt unterscheiden", 3: "vier Arten adverbialer Bestimmungen" }, sortieren),
  eintrag("de6-satzglied-frageprobe", "C", ORT, "Frageprobe", "Nach einem Satzglied fragen und es benennen.",
    { 1: "Frage wählen und Satzglied benennen", 2: "alle Fragen", 3: "Satzglied zur Frage selbst finden" }, frageprobe),
];

export const TAGS: Readonly<Record<string, string>> = {
  ...Object.fromEntries((Object.keys(SCHL) as Typ[]).flatMap((t) => [[`${SCHL[t]}-gewaehlt`, `${t === "w" ? "Art und Weise" : NAME[t]} gewählt`], [`${SCHL[t]}-abgeschrieben`, `${t === "w" ? "Art und Weise" : NAME[t]} abgeschrieben`]])),
  ...Object.fromEntries(Object.entries(FRAGE_CODE).map(([f, c]) => [c, `Frage „${f}“ gewählt`])),
  ...Object.fromEntries(Object.entries(KORB_CODE).map(([n, c]) => [c, `falsch als ${n} sortiert`])),
  "verb-nicht-zweites-glied": "Verb nicht an zweiter Stelle",
  "satzklammer-offen": "Satzklammer nicht beachtet",
};
