/**
 * Jahrgang 5, Kapitel 2 „Tonhöhe“: Notenlinien, Notennamen im Violinschlüssel, Klaviatur.
 * Stufen der Notennamen: 1 = c′ bis c″, 2 = c′ bis g″ (das ganze System), 3 = a bis c‴ mit Hilfslinien und Oktavstrichen.
 */
import { grundname, istSchwarz, lageText, midi, tonAn, tonAusMidi, tonName, type Ton } from "@schule/noten/src/tonhoehe";
import type { Level } from "../../types";
import type { AufgabeK, AufgabeN, AufgabeS, Option } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall } from "../zufall";
import { eintrag, kopf, mischeOptionen } from "./hilfen";

const LINIEN = "jg5-2-1";
const NAMEN = "jg5-2-2";
const KLAVIATUR = "jg5-2-3";

/** Positionen im Violinschlüssel je Stufe (0 = unterste Linie e′; −2 = c′, 5 = c″, 9 = g″, −4 = a, 12 = c‴) */
const BEREICH: Record<Level, readonly [number, number]> = { 1: [-2, 5], 2: [-2, 9], 3: [-4, 12] };

const zwischen = (von: number, bis: number) => Array.from({ length: bis - von + 1 }, (_, i) => von + i);
const tonBei = (pos: number): Ton => tonAn(pos, "violin");
/** Stufe 1 und 2: nur der Buchstabe; Stufe 3: voller Name mit Oktavstrichen */
const nameAuf = (t: Ton, stufe: Level) => (stufe === 3 ? tonName(t) : grundname(t.stamm, t.vz));

const NAMEN_TIPPS = [
  "Der Violinschlüssel heißt auch G-Schlüssel: Seine Schnecke umkreist die 2. Linie. Dort steht g′.",
  "Zähle von g′ auf der 2. Linie aus Schritt für Schritt nach oben oder unten, bis du bei der Note bist. Von einer Linie zum nächsten Zwischenraum geht es genau einen Ton weiter: c, d, e, f, g, a, h, dann wieder c.",
  "Die Linien von unten heißen e′, g′, h′, d″, f″. Die Zwischenräume von unten heißen f′, a′, c″, e″.",
] as const;

// ---------------------------------------------------------------- 2.1 Notenlinien

const LAGE_ID = "mu5-linie-zwischenraum";

function lageAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const [von, bis] = stufe === 1 ? [0, 8] : [-3, 11];
  const pos = z.int(von, bis);
  // Ablenker nur im Bereich der Stufe (Stufe 1: nur Positionen im System)
  const nachbarn = z.mischen([pos - 1, pos + 1, pos - 2, pos + 2, pos - 3, pos + 3].filter((p) => p >= von && p <= bis));
  // je eine Option der anderen Art (Linie/Zwischenraum) und eine verzählte derselben Art
  const andereArt = nachbarn.filter((p) => Math.abs(p - pos) % 2 === 1).slice(0, 2);
  const gleicheArt = nachbarn.filter((p) => Math.abs(p - pos) % 2 === 0).slice(0, 3 - andereArt.length);
  const falsche: Omit<Option, "id">[] = [...andereArt, ...gleicheArt].map((p) =>
    Math.abs(p - pos) % 2 === 1
      ? {
          text: lageText(p),
          hinweis: "Schau genau: Geht die Linie mitten durch den Notenkopf, steht die Note auf einer Linie. Liegt der Kopf zwischen zwei Linien, steht sie in einem Zwischenraum.",
          fehlercode: "linie-zwischenraum",
        }
      : { text: lageText(p), hinweis: `Linie oder Zwischenraum stimmt, aber du hast dich verzählt. Zähle von unten: Die unterste Linie ist die 1. Linie.${stufe === 2 ? " Hilfslinien zählt man vom System aus nach außen." : ""}`, fehlercode: "falsch-gezaehlt" },
  );
  const { optionen, richtig } = mischeOptionen(z, { text: lageText(pos) }, falsche);
  return {
    id: LAGE_ID,
    seed,
    format: "S",
    ...kopf(LINIEN),
    titel: "Linie oder Zwischenraum?",
    auftrag: "Wo steht die Note?",
    tipps: [
      "Linien und Zwischenräume zählt man immer von unten.",
      "Geht die Linie mitten durch den Notenkopf? Dann steht die Note auf einer Linie.",
      "Lege den Finger auf die unterste Linie und zähle nach oben: 1. Linie, 1. Zwischenraum, 2. Linie und so weiter.",
    ],
    erklaerung: `Die Note steht ${lageText(pos)}. Man zählt von unten: Die unterste Linie ist die 1. Linie, darüber liegt der 1. Zwischenraum.`,
    reiz: { art: "noten", schluessel: "violin", toene: [tonBei(pos)] },
    optionen,
    richtig,
  };
}

const HOEHE_ID = "mu5-hoeher-tiefer";

function hoeheAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const anzahl = stufe === 1 ? 2 : 3;
  const abstandMin = stufe === 1 ? 3 : stufe === 2 ? 2 : 1;
  let positionen: number[] = [];
  for (let versuch = 0; versuch < 200; versuch++) {
    positionen = Array.from({ length: anzahl }, () => z.int(-2, 10));
    const sortiert = [...positionen].sort((a, b) => a - b);
    if (sortiert.every((p, i) => i === 0 || p - sortiert[i - 1] >= abstandMin)) break;
  }
  const hoch = z.next() < 0.5;
  const ziel = hoch ? Math.max(...positionen) : Math.min(...positionen);
  const gegenteil = hoch ? Math.min(...positionen) : Math.max(...positionen);
  const wort = anzahl === 2 ? (hoch ? "höher" : "tiefer") : hoch ? "am höchsten" : "am tiefsten";
  const optionen: Option[] = positionen.map((p, i) => ({
    id: `o${i}`,
    text: `die ${i + 1}. Note`,
    ...(p === ziel
      ? {}
      : p === gegenteil
        ? {
            hinweis: `Diese Note klingt ${hoch ? "tiefer" : "höher"}. Je weiter oben eine Note im Notensystem steht, desto höher klingt sie.`,
            fehlercode: "hoch-tief",
          }
        : { hinweis: "Vergleiche noch einmal: Welche Note steht im Notensystem am weitesten oben oder unten?", fehlercode: "hoch-tief" }),
  }));
  return {
    id: HOEHE_ID,
    seed,
    format: "S",
    ...kopf(LINIEN),
    titel: "Höher oder tiefer?",
    auftrag: `Welche Note klingt ${wort}?`,
    tipps: [
      "Im Notensystem gilt: oben = hoch, unten = tief.",
      "Vergleiche, wie weit oben die Notenköpfe stehen, nicht wie groß sie sind.",
      hoch ? "Suche den Notenkopf, der am weitesten oben steht." : "Suche den Notenkopf, der am weitesten unten steht.",
    ],
    erklaerung: `Die ${positionen.indexOf(ziel) + 1}. Note steht ${hoch ? "am weitesten oben" : "am weitesten unten"}. Darum klingt sie ${wort}.`,
    reiz: { art: "noten", schluessel: "violin", toene: positionen.map(tonBei), beschriftung: positionen.map((_, i) => String(i + 1)) },
    optionen,
    richtig: `o${positionen.indexOf(ziel)}`,
  };
}

// ---------------------------------------------------------------- 2.2 Notennamen

const NAME_ID = "mu5-notenname-waehlen";

function nameFalsch(pos: number, p: number, stufe: Level): Omit<Option, "id"> {
  const t = tonBei(p);
  const d = Math.abs(p - pos);
  if (d === 7) return { text: nameAuf(t, stufe), hinweis: "Der Buchstabe stimmt, aber die Note liegt in einer anderen Oktave. Mehr Striche heißt höher.", fehlercode: "oktave" };
  if (d === 1) return { text: nameAuf(t, stufe), hinweis: "Knapp daneben: Das ist der Nachbarton. Steht die Note auf einer Linie oder in einem Zwischenraum?", fehlercode: "nachbarton" };
  if (d === 2) return { text: nameAuf(t, stufe), hinweis: "Du bist eine Linie oder einen Zwischenraum verrutscht. Zähle noch einmal von einer Note aus, die du sicher kennst.", fehlercode: "linie-verrutscht" };
  return { text: nameAuf(t, stufe), hinweis: "Das ist eine andere Note. Zähle von g′ auf der 2. Linie aus.", fehlercode: "ton-verwechselt" };
}

function nameAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const [von, bis] = BEREICH[stufe];
  const pos = z.int(von, bis);
  const ton = tonBei(pos);
  // Kandidaten: Nachbarn, verrutschte Linien, auf Stufe 3 die Oktave; nie derselbe Name zweimal
  const kandidaten = z.mischen([pos + 1, pos - 1, pos + 2, pos - 2, pos + 3, pos - 3].filter((p) => p >= von && p <= bis));
  if (stufe === 3) kandidaten.unshift(pos + 7 <= bis ? pos + 7 : pos - 7);
  const gesehen = new Set([nameAuf(ton, stufe)]);
  const falsche: Omit<Option, "id">[] = [];
  for (const p of kandidaten) {
    const n = nameAuf(tonBei(p), stufe);
    if (gesehen.has(n)) continue;
    gesehen.add(n);
    falsche.push(nameFalsch(pos, p, stufe));
    if (falsche.length === 3) break;
  }
  const { optionen, richtig } = mischeOptionen(z, { text: nameAuf(ton, stufe) }, falsche);
  return {
    id: NAME_ID,
    seed,
    format: "S",
    ...kopf(NAMEN),
    titel: "Notennamen lesen",
    auftrag: stufe === 3 ? "Wie heißt die Note? Achte auf die Oktavstriche." : "Wie heißt die Note?",
    tipps: stufe === 3 ? [NAMEN_TIPPS[0], `${NAMEN_TIPPS[1]} Mehr Striche heißt höher: c′ steht auf der Hilfslinie unten, c″ im 3. Zwischenraum.`, `${NAMEN_TIPPS[2]} Darüber und darunter geht es mit den Hilfslinien im selben Rhythmus weiter.`] : NAMEN_TIPPS,
    erklaerung: `Die Note steht ${lageText(pos)}. ${stufe === 3 ? `Sie heißt ${tonName(ton)}.` : `Sie heißt ${grundname(ton.stamm, 0)} (genauer: ${tonName(ton)}).`}`,
    reiz: { art: "noten", schluessel: "violin", toene: [ton] },
    optionen,
    richtig,
  };
}

const SETZEN_ID = "mu5-note-setzen";

function setzenAufgabe(seed: number, stufe: Level): AufgabeN {
  const z = zufall(seed);
  const [von, bis] = BEREICH[stufe];
  const pos = z.int(von, bis);
  const ton = tonBei(pos);
  const nurName = stufe !== 3;
  return {
    id: SETZEN_ID,
    seed,
    format: "N",
    ...kopf(NAMEN),
    titel: "Setze die Note",
    auftrag: nurName ? `Setze ein ${grundname(ton.stamm, 0)} ins Notensystem.` : `Setze die Note ${tonName(ton)} ins Notensystem.`,
    tipps: [
      NAMEN_TIPPS[0],
      pos === 2
        ? "Hier brauchst du nicht zu zählen: Die Schnecke des Schlüssels zeigt dir den Platz."
        : `Welcher Ton liegt direkt ${pos > 2 ? "über" : "unter"} g′? Und ${pos > 2 ? "darüber" : "darunter"}? Zähle so weiter, bis du beim gesuchten Ton bist.`,
      nurName
        ? "Zähle von g′ auf der 2. Linie aus im Alphabet weiter: g, a, h, c, d … oder rückwärts: g, f, e, d, c."
        : "Zähle von g′ auf der 2. Linie aus. Mehr Striche heißt höher, ein Ton ohne Strich liegt tiefer als c′.",
    ],
    erklaerung: nurName
      ? (() => {
          const lagen = oktavLagen(pos).map((p) => `${lageText(p)} (${tonName(tonBei(p))})`);
          const g = grundname(ton.stamm, 0);
          return lagen.length > 1 ? `Du kannst ${g} an mehreren Stellen setzen: ${lagen.join(" oder ")}.` : `Du setzt ${g} ${lagen[0]}.`;
        })()
      : `${tonName(ton)} steht ${lageText(pos)}.`,
    schluessel: "violin",
    ziel: ton,
    ...(nurName ? { nurName: true } : {}),
  };
}

/** Lagen derselben Note in allen Oktaven von c′ bis a″ (Lösung bei „nur der Name zählt“) */
export const OKTAV_BEREICH = [-2, 10] as const;
export const oktavLagen = (pos: number): number[] => {
  const r = ((pos - OKTAV_BEREICH[0]) % 7 + 7) % 7 + OKTAV_BEREICH[0];
  const lagen: number[] = [];
  for (let p = r; p <= OKTAV_BEREICH[1]; p += 7) lagen.push(p);
  return lagen;
};

// ---------------------------------------------------------------- 2.3 Klaviatur

const KLAVIATUR_TIPPS = [
  "Suche zuerst die Gruppen der schwarzen Tasten.",
  "Links neben der Zweiergruppe liegt c, links neben der Dreiergruppe liegt f.",
  "Zähle von c oder f aus die weißen Tasten nach rechts: c, d, e, f, g, a, h.",
] as const;

/** Lage einer weißen Taste in Worten, für Erklärungen */
function tastenLage(m: number): string {
  const stamm = tonAusMidi(m).stamm;
  const lage: Record<string, string> = {
    c: "links neben den zwei schwarzen Tasten",
    d: "zwischen den zwei schwarzen Tasten",
    e: "rechts neben den zwei schwarzen Tasten",
    f: "links neben den drei schwarzen Tasten",
    g: "zwischen der 1. und 2. der drei schwarzen Tasten",
    a: "zwischen der 2. und 3. der drei schwarzen Tasten",
    h: "rechts neben den drei schwarzen Tasten",
  };
  return lage[stamm];
}

const weisse = (von: number, bis: number) => zwischen(von, bis).filter((m) => !istSchwarz(m));
const TASTEN: Record<Level, readonly [number, number]> = { 1: [60, 71], 2: [60, 83], 3: [57, 84] };

const TASTENNAME_ID = "mu5-tastenname";

function tastennameAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const s: Level = stufe === 1 ? 1 : 3; // Stufe 2: Namen mit Oktavstrichen auf zwei Oktaven
  const [von, bis] = stufe === 1 ? TASTEN[1] : TASTEN[2];
  const ziel = z.pick(weisse(von, bis));
  const zielTon = tonAusMidi(ziel);
  const name = nameAuf(zielTon, s);
  const kandidaten = z.mischen(weisse(von, bis).filter((m) => m !== ziel));
  // Nachbartasten und (auf Stufe 2) die Oktave zuerst
  kandidaten.sort((a, b) => rang(a) - rang(b));
  function rang(m: number) {
    if (stufe !== 1 && Math.abs(m - ziel) === 12) return 0;
    return Math.abs(m - ziel) <= 2 ? 1 : 2;
  }
  const gesehen = new Set([name]);
  const falsche: Omit<Option, "id">[] = [];
  for (const m of kandidaten) {
    const n = nameAuf(tonAusMidi(m), s);
    if (gesehen.has(n)) continue;
    gesehen.add(n);
    falsche.push(
      Math.abs(m - ziel) === 12
        ? { text: n, hinweis: "Der Buchstabe stimmt, aber die Oktave nicht. Die linke Hälfte der Klaviatur sind die Töne mit einem Strich, die rechte die mit zwei.", fehlercode: "oktave" }
        : Math.abs(m - ziel) <= 2
          ? { text: n, hinweis: "Knapp daneben, das ist der Name der Nachbartaste. Orientiere dich an den schwarzen Tasten.", fehlercode: "nachbartaste" }
          : { text: n, hinweis: "Das ist eine andere Taste. Suche zuerst c links neben den zwei schwarzen Tasten.", fehlercode: "taste-falsch" },
    );
    if (falsche.length === 3) break;
  }
  const { optionen, richtig } = mischeOptionen(z, { text: name }, falsche);
  return {
    id: TASTENNAME_ID,
    seed,
    format: "S",
    ...kopf(KLAVIATUR),
    titel: "Tasten benennen",
    auftrag: stufe === 1 ? "Wie heißt die markierte Taste?" : "Wie heißt die markierte Taste? Links beginnt c′.",
    tipps: stufe === 1 ? KLAVIATUR_TIPPS : [KLAVIATUR_TIPPS[0], KLAVIATUR_TIPPS[1], `${KLAVIATUR_TIPPS[2]} Links liegen die Töne mit einem Strich (c′ bis h′), rechts die mit zwei (c″ bis h″).`],
    erklaerung: `Die markierte Taste liegt ${tastenLage(ziel)}. ${stufe === 1 ? `Sie heißt ${grundname(zielTon.stamm, 0)} (genauer: ${tonName(zielTon)}).` : `Sie heißt ${tonName(zielTon)}.`}`,
    reiz: { art: "klaviatur", von, bis, markiert: [ziel] },
    optionen,
    richtig,
  };
}

const TASTE_ID = "mu5-taste-zur-note";

function tasteAufgabe(seed: number, stufe: Level): AufgabeK {
  const z = zufall(seed);
  const [pVon, pBis] = BEREICH[stufe];
  const pos = z.int(pVon, pBis);
  const ton = tonBei(pos);
  const [von, bis] = stufe === 1 ? [60, 72] : TASTEN[stufe];
  return {
    id: TASTE_ID,
    seed,
    format: "K",
    ...kopf(KLAVIATUR),
    titel: "Taste zur Note",
    auftrag: stufe === 1 ? "Tippe die Taste, die zu dieser Note gehört." : `Tippe die Taste, die zu dieser Note gehört. Die Klaviatur beginnt links mit ${tonName(tonAusMidi(von))}.`,
    tipps: [
      "Bestimme zuerst den Namen der Note. Der Violinschlüssel umkreist die 2. Linie: Dort steht g′.",
      KLAVIATUR_TIPPS[1],
      stufe === 1
        ? KLAVIATUR_TIPPS[2]
        : stufe === 2
          ? "Achte auf die Oktave: Töne mit einem Strich liegen im linken Teil der Klaviatur, Töne mit zwei Strichen im rechten Teil."
          : "Achte auf die Oktave: Die Klaviatur beginnt links bei a ohne Strich. Je mehr Striche, desto weiter rechts liegt die Taste.",
    ],
    erklaerung: `Die Note heißt ${stufe === 1 ? `${grundname(ton.stamm, 0)} (genauer: ${tonName(ton)})` : tonName(ton)}. Die Taste ${grundname(ton.stamm, 0)} liegt ${tastenLage(midi(ton))}.`,
    reiz: { art: "noten", schluessel: "violin", toene: [ton] },
    von,
    bis,
    ziel: midi(ton),
  };
}

const SCHRITT_ID = "mu5-halbton-ganzton";

/** Hinweis je Ablenker: zu klein oder zu groß gezählt */
function schrittHinweis(gewaehlt: string, d: number): string {
  if (gewaehlt === "Halbton") return "Zu klein gezählt: Zwischen den beiden Tasten liegt mindestens eine Taste, auch schwarze zählen mit. Ein Halbton hat keine Taste dazwischen.";
  if (gewaehlt === "Ganzton")
    return d === 1
      ? "Zu groß gezählt: Zwischen den beiden Tasten liegt keine andere Taste. Ein Ganzton hat genau eine Taste dazwischen."
      : "Zu klein gezählt: Zwischen den beiden Tasten liegt mehr als eine Taste, auch schwarze zählen mit. Ein Ganzton hat genau eine Taste dazwischen.";
  return d === 1
    ? "Zu groß gezählt: Zwischen den beiden Tasten liegt keine andere Taste, der Schritt ist der kleinste, ein Halbton."
    : "Zu groß gezählt: Zwischen den beiden Tasten liegt nur eine Taste. Das ist genau ein Ganzton, nicht mehr.";
}

function schrittAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const [von, bis] = [60, 76];
  let a = 60;
  let b = 62;
  if (stufe === 1) {
    // zwei benachbarte weiße Tasten
    const w = weisse(von, bis);
    const i = z.int(0, w.length - 2);
    [a, b] = [w[i], w[i + 1]];
  } else {
    const abstand = z.pick([1, 1, 2, 2, 3, 4]);
    a = z.int(von, bis - abstand);
    b = a + abstand;
  }
  const d = b - a;
  const grosse = stufe !== 1;
  const art = d === 1 ? "Halbton" : d === 2 ? "Ganzton" : "mehr als ein Ganzton";
  const texte = grosse ? ["Halbton", "Ganzton", "mehr als ein Ganzton"] : ["Halbton", "Ganzton"];
  const dazwischen = d - 1;
  const optionen: Option[] = texte.map((t, i) => ({
    id: `o${i}`,
    text: t,
    ...(t === art
      ? {}
      : {
          hinweis: schrittHinweis(t, d),
          fehlercode: dazwischen === 0 || t === "Halbton" ? "taste-dazwischen" : "halbton-ganzton",
        }),
  }));
  return {
    id: SCHRITT_ID,
    seed,
    format: "S",
    ...kopf(KLAVIATUR),
    titel: "Halbton oder Ganzton?",
    auftrag: "Wie groß ist der Schritt zwischen den beiden markierten Tasten?",
    tipps: [
      "Schau, ob zwischen den beiden Tasten noch eine Taste liegt. Zähle die schwarzen Tasten mit.",
      "Keine Taste dazwischen: Halbton. Genau eine Taste dazwischen: Ganzton.",
      "Zwischen e und f und zwischen h und c gibt es keine schwarze Taste.",
    ],
    erklaerung: `Zwischen ${istSchwarz(a) || istSchwarz(b) ? "den beiden Tasten" : `${tonName(tonAusMidi(a))} und ${tonName(tonAusMidi(b))}`} ${dazwischen === 0 ? "liegt keine Taste" : dazwischen === 1 ? "liegt eine Taste" : `liegen ${["zwei", "drei", "vier"][dazwischen - 2] ?? dazwischen} Tasten`}. Der Schritt ist ${d === 1 ? "ein Halbton" : d === 2 ? "ein Ganzton" : "mehr als ein Ganzton"}.`,
    reiz: { art: "klaviatur", von, bis, markiert: [a, b] },
    optionen,
    richtig: `o${texte.indexOf(art)}`,
  };
}

// ---------------------------------------------------------------- Einträge

const NAMEN_STUFEN = { 1: "Töne von c′ bis c″, nur der Buchstabe.", 2: "Töne im ganzen System von c′ bis g″.", 3: "Töne von a bis c‴ mit Hilfslinien und Oktavstrichen." } as const;

export const JG5_2_EINTRAEGE: readonly Katalogeintrag[] = [
  eintrag(LINIEN, { id: "mu5-linie-zwischenraum", format: "S", titel: "Linie oder Zwischenraum?", beschreibung: "Bestimmen, auf welcher Linie oder in welchem Zwischenraum eine Note steht.", stufen: { 1: "Noten auf den fünf Linien und in den Zwischenräumen.", 2: "Auch Noten auf und an Hilfslinien." }, generator: lageAufgabe }),
  eintrag(LINIEN, { id: "mu5-hoeher-tiefer", format: "S", titel: "Höher oder tiefer?", beschreibung: "Am Notenbild erkennen, welche Note höher oder tiefer klingt.", stufen: { 1: "Zwei Noten, weit auseinander.", 2: "Drei Noten.", 3: "Drei Noten, auch dicht beieinander." }, generator: hoeheAufgabe }),
  eintrag(NAMEN, { id: "mu5-notenname-waehlen", format: "S", titel: "Notennamen lesen", beschreibung: "Notennamen im Violinschlüssel lesen.", stufen: NAMEN_STUFEN, generator: nameAufgabe }),
  eintrag(NAMEN, { id: "mu5-note-setzen", format: "N", titel: "Setze die Note", beschreibung: "Eine genannte Note selbst ins Notensystem setzen.", stufen: NAMEN_STUFEN, generator: setzenAufgabe }),
  eintrag(KLAVIATUR, { id: "mu5-tastenname", format: "S", titel: "Tasten benennen", beschreibung: "Weiße Tasten auf der Klaviatur benennen.", stufen: { 1: "Weiße Tasten von c′ bis h′.", 2: "Weiße Tasten über zwei Oktaven, mit Oktavstrichen." }, generator: tastennameAufgabe }),
  eintrag(KLAVIATUR, { id: "mu5-taste-zur-note", format: "K", titel: "Taste zur Note", beschreibung: "Zu einer Note die passende Taste auf der Klaviatur tippen.", stufen: NAMEN_STUFEN, generator: tasteAufgabe }),
  eintrag(KLAVIATUR, { id: "mu5-halbton-ganzton", format: "S", titel: "Halbton oder Ganzton?", beschreibung: "Halbton- und Ganztonschritte auf der Klaviatur unterscheiden.", stufen: { 1: "Zwei benachbarte weiße Tasten.", 2: "Auch schwarze Tasten und größere Schritte." }, generator: schrittAufgabe }),
];
