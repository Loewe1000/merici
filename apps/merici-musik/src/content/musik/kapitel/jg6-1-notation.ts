/**
 * Jahrgang 6, Kapitel 1 „Bassschlüssel und Vorzeichen“: Notennamen im Bassschlüssel, Vorzeichen (Kreuz, b, Auflösungszeichen).
 * Bassschlüssel: unterste Linie G (Position 0), 4. Linie f. Positionen im Violinschlüssel: unterste Linie e′ (Position 0).
 */
import { grundname, istSchwarz, lageText, midi, positionVon, STAEMME, tonAn, tonAusMidi, tonName, type Schluessel, type Stamm, type Ton, type Vorzeichen } from "@schule/noten/src/tonhoehe";
import type { Level } from "../../types";
import type { AufgabeK, AufgabeN, AufgabeS, AufgabeZ, FalschPaar, Option } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { bauePaare, type PaarEntwurf } from "../zuordnen-bau";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf, mischeOptionen, orientierung } from "./hilfen";

const BASS = "jg6-1-1";
const VORZEICHEN = "jg6-1-2";

type Tipps = readonly [string, string, string];

const zwischen = (von: number, bis: number) => Array.from({ length: bis - von + 1 }, (_, i) => von + i);
const schrittText = (n: number, richtung: "oben" | "unten") => `${n} ${n === 1 ? "Schritt" : "Schritte"} nach ${richtung}`;

/** Ablenker mit dem Buchstaben, den sie tragen (ohne Oktave), und einem Abstand zur Note (kleiner = näher) */
interface Kandidat {
  buchstabe: string;
  opt: Omit<Option, "id">;
  kosten?: number;
  /** Lage im Notensystem, für die Prüfung der Lage-Mitte */
  lage?: number;
}

/**
 * Wählt Ablenker so, dass kein Buchstabe die Lösung verrät: Alle Buchstaben der Optionen sind verschieden, oder zwei Buchstaben
 * kommen je zweimal vor (die Lösung steht dann in einem der Paare). Mit der Wahrscheinlichkeit `pPaar` wird ein Paar-Satz bevorzugt.
 * Unter den passenden Sätzen kommen die mit den nächsten Ablenkern (kleinste Kosten) zuerst.
 */
function ohneVerrat(z: Zufall, loesung: string, feste: readonly Kandidat[], pool: readonly Kandidat[], gesamt: number, pPaar: number, gueltig?: (c: Kandidat[]) => boolean): Omit<Option, "id">[] {
  const k = Math.max(0, Math.min(gesamt - feste.length, pool.length));
  const kombis: Kandidat[][] = [];
  const rec = (start: number, akt: Kandidat[]) => {
    if (akt.length === k) {
      kombis.push([...akt]);
      return;
    }
    for (let i = start; i < pool.length; i++) {
      akt.push(pool[i]);
      rec(i + 1, akt);
      akt.pop();
    }
  };
  rec(0, []);
  if (gueltig && kombis.some((c) => gueltig([...feste, ...c]))) kombis.splice(0, kombis.length, ...kombis.filter((c) => gueltig([...feste, ...c])));
  const art = (c: Kandidat[]): "einzel" | "paar" | "schlecht" => {
    const zaehl = new Map<string, number>();
    for (const b of [loesung, ...feste.map((f) => f.buchstabe), ...c.map((x) => x.buchstabe)]) zaehl.set(b, (zaehl.get(b) ?? 0) + 1);
    const w = [...zaehl.values()];
    return w.every((x) => x === 1) ? "einzel" : w.every((x) => x === 2) ? "paar" : "schlecht";
  };
  const einzel = kombis.filter((c) => art(c) === "einzel");
  const paar = kombis.filter((c) => art(c) === "paar");
  // der Lösungsbuchstabe darf nie allein am häufigsten vorkommen
  const mild = kombis.filter((c) => {
    const zaehl = new Map<string, number>();
    for (const b of [loesung, ...feste.map((f) => f.buchstabe), ...c.map((x) => x.buchstabe)]) zaehl.set(b, (zaehl.get(b) ?? 0) + 1);
    const eigen = zaehl.get(loesung) ?? 0;
    return [...zaehl.entries()].some(([b, n]) => b !== loesung && n >= eigen);
  });
  const quelle = z.next() < pPaar && paar.length > 0 ? paar : einzel.length > 0 ? einzel : paar.length > 0 ? paar : mild.length > 0 ? mild : kombis;
  const kosten = (c: Kandidat[]) => c.reduce((a, x) => a + (x.kosten ?? 0), 0);
  const sortiert = [...quelle].sort((a, b) => kosten(a) - kosten(b));
  const wahl = sortiert.length === 0 ? [] : z.pick(sortiert.slice(0, Math.max(1, Math.ceil(sortiert.length / 4))));
  return [...feste, ...wahl].map((x) => x.opt);
}
/** Alle Auswahlen von k Elementen aus einer Liste */
function kombinationen<T>(liste: readonly T[], k: number): T[][] {
  if (k === 0) return [[]];
  return liste.flatMap((x, i) => kombinationen(liste.slice(i + 1), k - 1).map((r) => [x, ...r]));
}

/**
 * Rang der Lösung unter den Lagen aller Optionen (0 = tiefste). Wird ein Rang gleichverteilt verlangt, verrät die Lage nichts:
 * Weder „die mittlere Note“ noch „der Ausreißer weg, dann die Mitte“ trifft öfter als geraten.
 */
const rangVon = (loesung: number, c: readonly Kandidat[]) => c.filter((x) => x.lage !== undefined && x.lage < loesung).length;
/** Trifft „Ausreißer weg, dann die mittlere Lage“ die Lösung? (bei gleich großen Lücken zählt jede der beiden Lesarten) */
function mitteTrifft(loesung: number, c: readonly Kandidat[]): boolean {
  const l = [loesung, ...c.map((x) => x.lage ?? loesung)].sort((a, b) => a - b);
  if (l.length !== 4) return false;
  const links = l[1] - l[0];
  const rechts = l[3] - l[2];
  return (links >= rechts && l[2] === loesung) || (rechts >= links && l[1] === loesung);
}
/**
 * Bedingung an die Lagen der Ablenker: Die Lösung hat einen gleichverteilt gewählten Rang, und die Mitte-Strategie trifft nur
 * in etwa einem Viertel der Aufgaben. Unerreichbare Wünsche fallen weg (erst die Mitte, dann der Rang).
 */
function lagenBedingung(z: Zufall, loesung: number, feste: readonly Kandidat[], pool: readonly Kandidat[], gesamt: number): ((c: Kandidat[]) => boolean) | undefined {
  const k = Math.max(0, Math.min(gesamt - feste.length, pool.length));
  const alle = kombinationen(pool, k).map((c) => [...feste, ...c]);
  const mitte = z.next() < 0.3;
  const mitMitte = alle.filter((c) => mitteTrifft(loesung, c) === mitte);
  const quelle = mitMitte.length > 0 ? mitMitte : alle;
  const raenge = [...new Set(quelle.map((c) => rangVon(loesung, c)))].sort((a, b) => a - b);
  if (raenge.length === 0) return undefined;
  const rang = z.pick(raenge);
  return (c) => rangVon(loesung, c) === rang && (mitMitte.length === 0 || mitteTrifft(loesung, c) === mitte);
}

const bassTon = (pos: number): Ton => tonAn(pos, "bass");
const violinTon = (pos: number): Ton => tonAn(pos, "violin");

/** Häufigster Fehler im Bassschlüssel: wie im Violinschlüssel gelesen oder gesetzt (der Hinweis nennt keinen Buchstaben) */
const VIOLIN_STATT_BASS = "Hier gilt der Bassschlüssel: Zähle von der Linie aus, die seine zwei Punkte umkreisen.";
/** Tasten im Bereich mit dem Buchstaben, den man beim Lesen im Violinschlüssel an Position `pos` sieht */
const violinTasten = (pos: number, von: number, bis: number, ausser: readonly number[]) =>
  zwischen(von, bis).filter((t) => !ausser.includes(t) && t % 12 === midi({ ...violinTon(pos), oktave: 4 }) % 12);

// ---------------------------------------------------------------- 1.1 Notennamen im Bassschlüssel

/** Positionen im Bassschlüssel je Stufe (0 = unterste Linie G; −2 = E, −4 = C, 8 = a, 10 = c′, 12 = e′) */
const BASS_BEREICH: Record<Level, readonly [number, number]> = { 1: [0, 8], 2: [-2, 12], 3: [-4, 12] };
/** Stufe 1 und 2: nur der Buchstabe; Stufe 3: voller Name mit Oktave */
const nameBass = (t: Ton, stufe: Level) => (stufe === 3 ? tonName(t) : grundname(t.stamm, t.vz));

const BASS_TIPPS_ANKER = "Der Bassschlüssel heißt auch F-Schlüssel: Seine zwei Punkte umkreisen die 4. Linie. Dort steht f.";
/** Auf der 4. Linie (Position 6) steht f: Dort darf kein Tipp und kein Hinweis das f nennen */
const BASS_TIPP_PUNKTE = "Die zwei Punkte des Bassschlüssels umkreisen eine Linie. Der Schlüssel hat einen zweiten Namen mit einem Buchstaben, und der gehört zu dieser Linie.";
const bassAnker = (pos: number) => (pos === 6 ? BASS_TIPP_PUNKTE : BASS_TIPPS_ANKER);
/** „Zähle von …“ ohne den Buchstaben zu verraten, wenn die gesuchte Note selbst auf der 4. Linie steht */
const bassZaehle = (pos: number) => (pos === 6 ? "Die zwei Punkte des Schlüssels zeigen dir die Linie der Note." : "Zähle von f auf der 4. Linie aus.");

/** Zweiter Tipp: Zahl der Schritte vom Anker (4. Linie), jede Linie und jeder Zwischenraum ist ein Schritt */
const bassSchritte = (pos: number) =>
  pos === 6
    ? "Die Note steht genau auf dieser Linie. Du musst von hier aus keinen Schritt zählen."
    : `Zähle von der 4. Linie aus: ${schrittText(Math.abs(pos - 6), pos > 6 ? "oben" : "unten")}. Jede Linie und jeder Zwischenraum ist ein Schritt. Die Töne gehen ${pos > 6 ? "aufwärts: f, g, a, h, c, d, e" : "abwärts: f, e, d, c, h, a, g"}, dann wieder f.`;

const BASS_NAME_TIPPS = (stufe: Level, pos: number): Tipps => [
  bassAnker(pos),
  bassSchritte(pos),
  stufe === 3
    ? "Die Linien von unten heißen G, H, d, f, a. Die Zwischenräume von unten heißen A, c, e, g. Darunter und darüber geht es mit den Hilfslinien weiter. Töne unter dem c schreibt man groß, c′ steht auf der Hilfslinie über dem System."
    : "Die Linien von unten heißen g, h, d, f, a. Die Zwischenräume von unten heißen a, c, e, g.".concat(stufe === 2 ? " Darunter und darüber geht es mit den Hilfslinien im selben Rhythmus weiter." : ""),
];

/** Position q im Bereich, deren Note den Buchstaben `stamm` trägt und `pos` am nächsten liegt */
function naechsteLage(stamm: Stamm, pos: number, von: number, bis: number): number | undefined {
  const lagen = zwischen(von, bis).filter((q) => bassTon(q).stamm === stamm);
  return lagen.sort((a, b) => Math.abs(a - pos) - Math.abs(b - pos))[0];
}

const BASS_NAME_ID = "mu6-bass-notenname";

function bassNameAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const [von, bis] = BASS_BEREICH[stufe];
  const pos = z.int(von, bis);
  const ton = bassTon(pos);
  const richtigName = nameBass(ton, stufe);
  const violin = violinTon(pos);
  // Stufe 3 nennt die Oktave: Die Option hat dann nur den Buchstaben aus dem Violinschlüssel, nicht dessen Oktave
  const violinHinweis =
    stufe === 3
      ? `Dieser Buchstabe gehört an diese Stelle im Violinschlüssel. Hier steht ein Bassschlüssel: ${bassZaehle(pos)}`
      : `So heißt die Note im Violinschlüssel. Hier steht ein Bassschlüssel: ${bassZaehle(pos)}`;
  const oktaveHinweis = "Der Buchstabe stimmt, aber nicht die Oktave. Prüfe, wo die Note im Vergleich zum c im 2. Zwischenraum liegt.";
  const qViolin = naechsteLage(violin.stamm, pos, von, bis);
  let falsche: Omit<Option, "id">[] = [];
  if (stufe === 3) {
    // Stufe 3: mit Oktave. Kein Buchstabe darf die Lösung verraten: alle Buchstaben verschieden oder zwei Buchstaben je zweimal
    const pool: Kandidat[] = [];
    for (const q of zwischen(Math.max(von, pos - 10), Math.min(bis, pos + 10))) {
      if (q === pos) continue;
      const t = bassTon(q);
      const versatz = (((q - pos) % 7) + 7) % 7;
      const d = Math.min(versatz, 7 - versatz);
      // „direkt daneben“ nur bei echtem Nachbarn; bei 6 oder 8 Schritten stimmen weder Buchstabe noch Oktave
      const abstand = Math.abs(q - pos);
      const name = nameBass(t, stufe);
      const hinweis =
        d === 0
          ? oktaveHinweis
          : q === qViolin
            ? violinHinweis
            : abstand === 1
              ? `Dieser Buchstabe gehört zur Note direkt daneben. ${bassZaehle(pos)}`
              : d === 1
                ? `Hier stimmen weder der Buchstabe noch die Oktave. Zähle zuerst den Buchstaben ab und prüfe dann die Oktave: ${bassZaehle(pos)}`
                : d === 2
                  ? `Dieser Buchstabe gehört nicht zur Note im Bild. ${bassZaehle(pos)}`
                  : `Dieser Buchstabe liegt ein Stück von der Note entfernt. ${bassZaehle(pos)}`;
      const fehlercode = d === 0 ? "oktave" : q === qViolin ? "violin-gelesen" : abstand === 1 ? "nachbarton" : d === 1 ? "ton-verwechselt" : d === 2 ? "linie-verrutscht" : "ton-verwechselt";
      pool.push({ buchstabe: t.stamm, opt: { text: name, hinweis, fehlercode }, kosten: Math.abs(q - pos) + (q === qViolin ? -2 : 0) });
    }
    // Auch die Schreibform (groß, klein, mit Strich) darf die Lösung nicht verraten: Mindestens zwei Optionen tragen dieselbe Form wie sie
    const form = (t: string) => (/[′″]/.test(t) ? "strich" : /^[A-Z]/.test(t) ? "gross" : "klein");
    falsche = ohneVerrat(z, ton.stamm, [], pool, 3, 0.45, (c) => c.filter((x) => form(x.opt.text) === form(richtigName)).length >= 1);
  } else {
    const gesehen = new Set([richtigName]);
    const nimm = (q: number | undefined, f: (name: string, q: number) => Omit<Option, "id">) => {
      if (q === undefined || q < von || q > bis || falsche.length >= 3) return;
      const name = nameBass(bassTon(q), stufe);
      if (gesehen.has(name)) return;
      gesehen.add(name);
      falsche.push(f(name, q));
    };
    // 1. im Violinschlüssel gelesen: gleiche Stelle, anderer Buchstabe
    nimm(naechsteLage(violin.stamm, pos, von, bis), (name) => ({ text: name, hinweis: violinHinweis, fehlercode: "violin-gelesen" }));
    // 2. eine Linie verrutscht oder Nachbarton
    for (const q of z.mischen([pos + 1, pos - 1, pos + 2, pos - 2, pos + 3, pos - 3])) {
      const d = Math.abs(q - pos);
      nimm(q, (name) =>
        d === 1
          ? { text: name, hinweis: `Dieser Buchstabe gehört zur Note direkt daneben. ${bassZaehle(pos)}`, fehlercode: "nachbarton" }
          : d === 2
            ? { text: name, hinweis: `Dieser Buchstabe gehört nicht zur Note im Bild. ${bassZaehle(pos)}`, fehlercode: "linie-verrutscht" }
            : { text: name, hinweis: `Dieser Buchstabe liegt ein Stück von der Note entfernt. ${bassZaehle(pos)}`, fehlercode: "ton-verwechselt" },
      );
    }
  }
  const { optionen, richtig } = mischeOptionen(z, { text: richtigName }, falsche);
  return {
    id: BASS_NAME_ID,
    seed,
    format: "S",
    ...kopf(BASS),
    titel: "Notennamen im Bassschlüssel",
    auftrag: "Wie heißt die Note?",
    tipps: BASS_NAME_TIPPS(stufe, pos),
    erklaerung: `Die Note steht im Bassschlüssel ${lageText(pos)}. ${stufe === 3 ? `Sie heißt ${tonName(ton)}.` : `Sie heißt ${grundname(ton.stamm, 0)}.`}`,
    reiz: { art: "noten", schluessel: "bass", toene: [ton] },
    optionen,
    richtig,
  };
}

const BASS_SETZEN_ID = "mu6-bass-note-setzen";

function bassSetzenAufgabe(seed: number, stufe: Level): AufgabeN {
  const z = zufall(seed);
  const [von, bis] = BASS_BEREICH[stufe];
  const pos = z.int(von, bis);
  const ton = bassTon(pos);
  const nurName = stufe !== 3;
  const buchstabe = grundname(ton.stamm, 0);
  const lagen = zwischen(von, bis).filter((q) => bassTon(q).stamm === ton.stamm);
  return {
    id: BASS_SETZEN_ID,
    seed,
    format: "N",
    ...kopf(BASS),
    titel: "Noten im Bassschlüssel setzen",
    auftrag: nurName ? `Setze ein ${buchstabe} ins Notensystem.` : `Setze die Note ${tonName(ton)} ins Notensystem.`,
    // Gesucht ist ein f: Dann wäre der Ankertipp („Dort steht f“) schon die Lösung, also ohne Buchstaben und mit c als zweitem Anker
    tipps:
      ton.stamm === "f"
        ? [
            "Die Punkte des Schlüssels zeigen auf eine Linie. Welchen Buchstaben hat der Schlüssel in seinem zweiten Namen?",
            "Du kannst auch vom c im 2. Zwischenraum aus zählen: Jede Linie und jeder Zwischenraum ist ein Schritt, die Töne gehen c, d, e und so weiter.",
            nurName
              ? "Derselbe Buchstabe kommt sieben Schritte höher oder tiefer noch einmal vor. Eine dieser Stellen reicht."
              : "Die Striche am Namen sagen dir die Oktave: Töne unter dem c schreibt man groß, c ohne Strich steht im 2. Zwischenraum, c′ auf der Hilfslinie über dem System.",
          ]
        : [
            BASS_TIPPS_ANKER,
            `Welcher Ton liegt direkt ${pos > 6 ? "über" : "unter"} f? Und ${pos > 6 ? "darüber" : "darunter"}? Zähle so weiter, bis du beim gesuchten Ton bist.`,
            nurName
              ? "Gehe in der Tonreihe von f auf der 4. Linie aus weiter: f, g, a, h, c, d, e … oder rückwärts: f, e, d, c, h, a, g."
              : "Zähle von f auf der 4. Linie aus. Töne unter dem c schreibt man groß, c ohne Strich steht im 2. Zwischenraum, c′ auf der Hilfslinie über dem System.",
          ],
    erklaerung: nurName
      ? lagen.length > 1
        ? `Du kannst ${buchstabe} an mehreren Stellen setzen: ${lagen.map((q) => `${lageText(q)} (${tonName(bassTon(q))})`).join(" oder ")}.`
        : `Du setzt ${buchstabe} ${lageText(pos)}.`
      : `${tonName(ton)} steht im Bassschlüssel ${lageText(pos)}.`,
    schluessel: "bass",
    ziel: ton,
    ...(nurName ? { nurName: true } : {}),
    // Note an die Stelle gesetzt, an der sie im Violinschlüssel stünde (bei nurName reicht eine Lage, es zählt der Buchstabe)
    falsch: zwischen(-8, 18)
      .filter((q) => violinTon(q).stamm === ton.stamm && (!nurName || q === positionVon({ ...ton, oktave: 4 }, "violin")))
      .map((q) => ({ ton: bassTon(q), fehlercode: "violin-gelesen", hinweis: `So stünde die Note im Violinschlüssel. ${VIOLIN_STATT_BASS}` })),
  };
}

// ---------------------------------------------------------------- Vergleich der Schlüssel

/** Positionen im Violinschlüssel je Stufe (0 = e′, −2 = c′, −4 = a, −6 = f, 2 = g′); im Bassschlüssel liegt derselbe Ton 12 Stufen höher */
const VERGLEICH_BEREICH: Record<Level, readonly [number, number]> = { 1: [-4, 0], 2: [-5, 1], 3: [-6, 2] };
/** Optionen im Bassschlüssel: Stufe 1 höchstens zwei Hilfslinien unter bis über dem System, danach bis zu drei */
const OPTIONEN_BASS: Record<Level, readonly [number, number]> = { 1: [-2, 14], 2: [-6, 14], 3: [-6, 14] };
/** Optionen im Violinschlüssel (Richtung vom Bass- zum Violinschlüssel, ab Stufe 2) */
const OPTIONEN_VIOLIN: Record<Level, readonly [number, number]> = { 1: [-4, 8], 2: [-6, 12], 3: [-6, 14] };

const VERGLEICH_ID = "mu6-schluessel-vergleich";
const schluesselWort = (s: Schluessel) => (s === "bass" ? "Bassschlüssel" : "Violinschlüssel");

function vergleichAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const [von, bis] = VERGLEICH_BEREICH[stufe];
  const p = z.int(von, bis);
  const ton = violinTon(p);
  // ab Stufe 2 in der Hälfte der Aufgaben die Gegenrichtung: Note im Bassschlüssel gezeigt, im Violinschlüssel gesucht
  const umgekehrt = stufe >= 2 && z.next() < 0.5;
  const reizSchl: Schluessel = umgekehrt ? "bass" : "violin";
  const optSchl: Schluessel = umgekehrt ? "violin" : "bass";
  const pBass = positionVon(ton, "bass");
  const ziel = umgekehrt ? p : pBass;
  const reizPos = umgekehrt ? pBass : p;
  const [oVon, oBis] = (umgekehrt ? OPTIONEN_VIOLIN : OPTIONEN_BASS)[stufe];
  const bildIn = (q: number) => ({ text: `Note ${lageText(q)}`, anzeige: { art: "noten" as const, schluessel: optSchl, toene: [tonAn(q, optSchl)] } });
  const imBereich = (q: number) => q >= oVon && q <= oBis && q >= -4 && q <= 14;
  const nameVon = (q: number) => tonName(tonAn(q, optSchl));
  const zielBuchstabe = tonAn(ziel, optSchl).stamm;
  // Ablenker: dieselbe Stelle im anderen Schlüssel (wenn sie im Bereich liegt), dazu Nachbarn, Oktaven und deren Nachbarn.
  // Der Buchstabe der Lösung darf nicht herausstechen: alle Buchstaben verschieden oder zwei Buchstaben je zweimal.
  const feste: Kandidat[] = [];
  if (imBereich(reizPos) && reizPos !== ziel) {
    feste.push({
      buchstabe: tonAn(reizPos, optSchl).stamm,
      lage: reizPos,
      opt: {
        ...bildIn(reizPos),
        hinweis: "Diese Note steht an derselben Stelle im System wie die gezeigte. Jeder Schlüssel legt die Namen der Linien neu fest.",
        fehlercode: "gleiche-stelle",
      },
    });
  }
  const pool: Kandidat[] = [];
  for (const q of zwischen(ziel - 9, ziel + 9)) {
    if (q === ziel || q === reizPos || !imBereich(q)) continue;
    const d = Math.abs(q - ziel);
    if (![1, 2, 6, 7, 8].includes(d)) continue;
    const buchstabe = tonAn(q, optSchl).stamm;
    const gleich = buchstabe === zielBuchstabe;
    pool.push({
      buchstabe,
      lage: q,
      kosten: d === 7 ? 3 : Math.min(d, 3),
      opt: {
        ...bildIn(q),
        hinweis: gleich
          ? "Der Buchstabe stimmt, aber nicht die Oktave. Prüfe, wie weit die Note vom c′ entfernt ist."
          : `Diese Note heißt im ${schluesselWort(optSchl)} ${nameVon(q)}. Beide Namen müssen gleich sein.`,
        fehlercode: gleich ? "oktave" : d === 1 ? "nachbarton" : "linie-verrutscht",
      },
    });
  }
  // Die Lage der Lösung zwischen den Ablenkern ist gleichverteilt, sonst wäre sie oft die Mitte der nahen Nachbarn
  const falsche = ohneVerrat(z, zielBuchstabe, feste, pool, 3, stufe === 1 ? 0.25 : 0.45, lagenBedingung(z, ziel, feste, pool, 3));
  const { optionen, richtig } = mischeOptionen(z, bildIn(ziel), falsche);
  return {
    id: VERGLEICH_ID,
    seed,
    format: "S",
    ...kopf(BASS),
    titel: "Violin- und Bassschlüssel",
    auftrag: `Welche Note im ${schluesselWort(optSchl)} klingt genauso hoch wie diese?`,
    tipps: [
      `Lies zuerst den Namen der gezeigten Note im ${schluesselWort(reizSchl)}${umgekehrt ? ": Seine zwei Punkte umkreisen die 4. Linie, dort steht f." : "."}`,
      `Im ${schluesselWort(optSchl)} liegt ${umgekehrt ? "die 2. Linie bei g′" : "die 4. Linie bei f"}. Zähle von dort zum gesuchten Namen.`,
      "Der Ton c′ verbindet beide Schlüssel: Im Violinschlüssel steht er auf der Hilfslinie unter dem System, im Bassschlüssel auf der Hilfslinie über dem System. Zähle von c′ aus.",
    ],
    erklaerung: `Die gezeigte Note heißt ${tonName(ton)}. Im ${schluesselWort(optSchl)} steht ${tonName(ton)} ${lageText(ziel)}.`,
    reiz: { art: "noten", schluessel: reizSchl, toene: [umgekehrt ? tonAn(pBass, "bass") : ton] },
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Klaviatur

/** Lage einer weißen Taste in Worten */
const TASTEN_LAGE: Record<Stamm, string> = {
  c: "links neben den zwei schwarzen Tasten",
  d: "zwischen den zwei schwarzen Tasten",
  e: "rechts neben den zwei schwarzen Tasten",
  f: "links neben den drei schwarzen Tasten",
  g: "zwischen der 1. und 2. der drei schwarzen Tasten",
  a: "zwischen der 2. und 3. der drei schwarzen Tasten",
  h: "rechts neben den drei schwarzen Tasten",
};

const BASS_TASTE_ID = "mu6-bass-taste";
const BASS_TASTE_BEREICH: Record<Level, readonly [number, number]> = { 1: [0, 8], 2: [-2, 10], 3: [-4, 12] };
/** Stufe 2 und 3: C bis e′; Stufe 1 zeigt nur eine Oktave von c bis h (jeder Buchstabe einmal), siehe unten */
const BASS_TASTEN: Record<Level, readonly [number, number]> = { 1: [36, 47], 2: [36, 64], 3: [36, 64] };

function bassTasteAufgabe(seed: number, stufe: Level): AufgabeK {
  const z = zufall(seed);
  const [pVon, pBis] = BASS_TASTE_BEREICH[stufe];
  const pos = z.int(pVon, pBis);
  const ton = bassTon(pos);
  const m = midi(ton);
  // Stufe 1: die Oktave der Note von c bis h, damit kein Buchstabe doppelt vorkommt und nur der Buchstabe zählt
  const [von, bis] = stufe === 1 ? [Math.floor(m / 12) * 12, Math.floor(m / 12) * 12 + 11] : BASS_TASTEN[stufe];
  return {
    id: BASS_TASTE_ID,
    seed,
    format: "K",
    ...kopf(BASS),
    titel: "Taste zur Bassnote",
    auftrag: "Tippe die Taste, die zu dieser Note gehört.",
    tipps: [
      bassAnker(pos),
      pos === 6
        ? "Hier brauchst du nicht zu zählen: Die Punkte des Schlüssels zeigen dir die Linie. Suche die Taste mit dem Namen dieser Note."
        : `Zähle von der 4. Linie aus: ${schrittText(Math.abs(pos - 6), pos > 6 ? "oben" : "unten")}. Jede Linie und jeder Zwischenraum ist ein Schritt. Die Töne gehen ${pos > 6 ? "aufwärts: f, g, a, h, c, d, e" : "abwärts: f, e, d, c, h, a, g"}, dann wieder f.`,
      stufe === 1
        ? "Suche zuerst die Gruppen der schwarzen Tasten. Links neben der Dreiergruppe liegt f, links neben der Zweiergruppe liegt c. Die Klaviatur zeigt eine Oktave von c bis h."
        : "Achte auf die Oktave: Die Klaviatur beginnt links beim großen C. Großes C klingt eine Oktave tiefer als das kleine c. Von C aus gezählt ist c′ das dritte c.",
    ],
    erklaerung: `Die Note heißt ${tonName(ton)}. Die Taste ${grundname(ton.stamm, 0)} liegt ${TASTEN_LAGE[ton.stamm]}.`,
    reiz: { art: "noten", schluessel: "bass", toene: [ton] },
    von,
    bis,
    ziel: m,
    namen: orientierung(von, bis, [m]),
    falsch: violinTasten(pos, von, bis, [m]).map((taste) => ({ taste, fehlercode: "violin-gelesen", hinweis: `So würdest du die Note im Violinschlüssel lesen. ${VIOLIN_STATT_BASS}` })),
  };
}

// ---------------------------------------------------------------- 1.2 Vorzeichen

const KREUZ_STAEMME: readonly Stamm[] = ["c", "d", "f", "g", "a"];
const B_STAEMME: readonly Stamm[] = ["d", "e", "g", "a", "h"];
/** Welche Vorzeichen eine Stufe verwendet: 1 nur Kreuz, 2 nur b, 3 beides */
const STUFE_VZ: Record<Level, readonly Vorzeichen[]> = { 1: [1], 2: [-1], 3: [1, -1] };
const OKTAVEN = [4, 5] as const;
/** Oktaven im Bassschlüssel (Position −2 bis 10: E bis e′) */
const OKTAVEN_BASS = [2, 3, 4] as const;

const schluesselTon = (pos: number, schl: Schluessel): Ton => tonAn(pos, schl);
/** Anker zum Zählen: Violinschlüssel g′ auf der 2. Linie (Position 2), Bassschlüssel f auf der 4. Linie (Position 6) */
const ANKER: Record<Schluessel, { name: string; pos: number; linie: string }> = {
  violin: { name: "g′", pos: 2, linie: "2. Linie" },
  bass: { name: "f", pos: 6, linie: "4. Linie" },
};

/**
 * Töne mit Vorzeichen (Positionen −2 bis 10). Violinschlüssel: c′ bis a″. Kreuz auf c d f g a, b auf d e g a h:
 * so führt das Vorzeichen immer auf eine schwarze Taste (kein eis, his, fes, ces).
 */
function vorzeichenToene(stufe: Level, schl: Schluessel = "violin"): Ton[] {
  const liste: Ton[] = [];
  for (const vz of STUFE_VZ[stufe]) {
    for (const stamm of vz === 1 ? KREUZ_STAEMME : B_STAEMME) {
      for (const oktave of schl === "violin" ? OKTAVEN : OKTAVEN_BASS) {
        const t: Ton = { stamm, oktave, vz };
        const p = positionVon(t, schl);
        if (p >= -2 && p <= 10) liste.push(t);
      }
    }
  }
  return liste;
}

/** Stammtöne ohne Vorzeichen im selben Bereich (damit das Kind das Zeichen wirklich lesen muss) */
function stammToene(schl: Schluessel): Ton[] {
  return zwischen(-2, 10).map((q) => schluesselTon(q, schl));
}

const nachbarStamm = (s: Stamm, schritt: number): Stamm => STAEMME[(STAEMME.indexOf(s) + schritt + 7) % 7];

/** Bildung des Namens in einem Satz: Kreuz → -is, b → -es (e und a nur -s, h wird b) */
function endungText(t: Ton): string {
  const basis = grundname(t.stamm, 0);
  if (t.vz === 0) return `Vor der Note steht kein Zeichen, der Name hat keine Endung.`;
  if (t.vz === 1) return `Das Kreuz erhöht den Ton um einen Halbton, man hängt -is an: aus ${basis} wird ${grundname(t.stamm, 1)}.`;
  if (t.stamm === "h") return "Das b erniedrigt den Ton um einen Halbton. Das erniedrigte h hat einen eigenen Namen: b.";
  return `Das b erniedrigt den Ton um einen Halbton, man hängt -es an${t.stamm === "e" || t.stamm === "a" ? ` (bei ${basis} nur -s)` : ""}: aus ${basis} wird ${grundname(t.stamm, -1)}.`;
}

const VZ_NAME_ID = "mu6-vorzeichen-name";

const tonklasse = (t: Ton) => ((midi(t) % 12) + 12) % 12;
/** schwarze Taste? (nur Namen von schwarzen Tasten und Stammtönen sind bekannt; eis, his, ces, fes kommen nie als Ablenker vor) */
const aufSchwarz = (t: Ton) => istSchwarz(midi(t));

/** „Zähle von g′ auf der 2. Linie aus“ (für Hinweise, ohne den Buchstaben der gesuchten Note zu nennen, wenn sie selbst der Anker ist) */
function zaehleVon(schl: Schluessel, ton: Ton): string {
  const a = ANKER[schl];
  return positionVon(ton, schl) === a.pos ? "Zähle von der Linie aus, die der Schlüssel umkreist." : `Zähle von ${a.name} auf der ${a.linie} aus.`;
}

/**
 * Falsche Namen zu einer Note mit Vorzeichen, jeder mit eigenem Hinweis. Der Name ohne Vorzeichen kommt immer; dazu zwei aus:
 * anderes Vorzeichen am selben Buchstaben (nur wenn das auf eine andere schwarze Taste führt), falsch gebildeter Name (ees, aes, hes),
 * Nachbarnamen mit demselben Vorzeichen (nur wenn sie auf eine schwarze Taste führen, nie gleich klingend wie die Lösung).
 * Im Bassschlüssel kommt dazu der Name, den die Note im Violinschlüssel an derselben Stelle trüge.
 */
function vorzeichenFalsche(z: Zufall, t: Ton, schl: Schluessel, stufe: Level): Omit<Option, "id">[] {
  const ziel = grundname(t.stamm, t.vz);
  const kreuz = t.vz === 1;
  const zaehle = zaehleVon(schl, t);
  const uebersehen: Omit<Option, "id"> =
    !kreuz && t.stamm === "h"
      ? { text: "h", hinweis: "So heißt die Note ohne Zeichen. Vor der Note steht aber ein b, und der Name ändert sich.", fehlercode: "h-b-verwechselt" }
      : { text: grundname(t.stamm, 0), hinweis: "So würde die Note ohne Zeichen heißen. Vor der Note steht aber ein Zeichen, und es verändert den Namen.", fehlercode: "vorzeichen-uebersehen" };
  const kandidaten: Omit<Option, "id">[] = [];
  const anderes: Ton = { ...t, vz: kreuz ? -1 : 1 };
  // nur Zeichen, die in der Stufe schon dran sind (Stufe 1 nur Kreuz: kein „des“ als Ablenker)
  if (aufSchwarz(anderes) && STUFE_VZ[stufe].includes(anderes.vz)) {
    kandidaten.push({
      text: grundname(t.stamm, anderes.vz),
      hinweis: kreuz ? "Das ist der Name mit b. Vor der Note steht aber ein Kreuz, und das macht den Ton höher." : "Das ist der Name mit Kreuz. Vor der Note steht aber ein b, und das macht den Ton tiefer.",
      fehlercode: "kreuz-b-verwechselt",
    });
  }
  if (!kreuz && ["e", "a", "h"].includes(t.stamm)) {
    kandidaten.push({ text: `${t.stamm}es`, hinweis: "So wird der Name nicht gebildet. Prüfe die Endung bei diesem Buchstaben.", fehlercode: "namensbildung" });
  }
  if (schl === "bass") {
    const v = violinTon(positionVon(t, "bass"));
    const gelesen: Ton = { stamm: v.stamm, oktave: t.oktave, vz: t.vz };
    if (aufSchwarz(gelesen)) {
      kandidaten.unshift({
        text: grundname(gelesen.stamm, gelesen.vz),
        hinweis: `So würde die Note im Violinschlüssel heißen. Hier steht ein Bassschlüssel: ${zaehle}`,
        fehlercode: "violin-gelesen",
      });
    }
  }
  for (const s of [1, -1, 2, -2]) {
    const n: Ton = { stamm: nachbarStamm(t.stamm, s), oktave: t.oktave, vz: t.vz };
    if (!aufSchwarz(n) || tonklasse(n) === tonklasse(t)) continue;
    // das erniedrigte h heißt b: nur bei h-Aufgaben als Ablenker, sonst wirkt „b“ wie ein fremder Buchstabe
    if (n.stamm === "h" && t.stamm !== "h") continue;
    kandidaten.push(
      Math.abs(s) === 1
        ? { text: grundname(n.stamm, n.vz), hinweis: "Dieser Buchstabe gehört zur Note direkt daneben. Lies zuerst nur den Buchstaben, ohne das Zeichen.", fehlercode: "nachbarton" }
        : { text: grundname(n.stamm, n.vz), hinweis: "Dieser Buchstabe liegt ein Stück von der Note entfernt. Lies zuerst nur den Buchstaben, ohne das Zeichen.", fehlercode: "ton-verwechselt" },
    );
  }
  // Buchstaben verteilen: Genau ein Ablenker trägt den Buchstaben der Lösung (zweimal dieser Buchstabe). Ein zweiter Buchstabe kommt
  // ebenfalls zweimal vor (mit Zeichen und ohne), der dritte einmal. So verrät kein Buchstabe die Lösung.
  const gleicherBuchstabe = [uebersehen, ...z.mischen(kandidaten.filter((k) => k.fehlercode === "kreuz-b-verwechselt" || k.fehlercode === "namensbildung"))];
  const gesehen = new Set([ziel]);
  const aus: Omit<Option, "id">[] = [];
  const nimm = (o: Omit<Option, "id">) => {
    if (gesehen.has(o.text) || aus.length >= 3) return false;
    gesehen.add(o.text);
    aus.push(o);
    return true;
  };
  nimm(z.next() < 0.6 ? gleicherBuchstabe[0] : gleicherBuchstabe[Math.min(1, gleicherBuchstabe.length - 1)]) || nimm(gleicherBuchstabe[0]);
  const fremde = [...kandidaten.filter((k) => k.fehlercode === "violin-gelesen"), ...z.mischen(kandidaten.filter((k) => k.fehlercode === "nachbarton" || k.fehlercode === "ton-verwechselt"))];
  const buchstabeVon = (name: string) => (name === "b" ? "h" : name[0]);
  let paarBuchstabe = "";
  for (const o of fremde) {
    if (aus.length >= 3) break;
    if (!paarBuchstabe) {
      if (!nimm(o)) continue;
      paarBuchstabe = buchstabeVon(o.text);
      // derselbe fremde Buchstabe noch einmal in anderer Form (ohne Zeichen)
      const plain = paarBuchstabe;
      if (plain !== t.stamm && !gesehen.has(plain)) nimm({ text: plain, hinweis: "Das ist der Buchstabe einer anderen Note. Lies zuerst nur den Buchstaben, ohne das Zeichen.", fehlercode: "ton-verwechselt" });
    } else if (buchstabeVon(o.text) !== paarBuchstabe && buchstabeVon(o.text) !== t.stamm) {
      nimm(o);
    }
  }
  for (const o of [...gleicherBuchstabe, ...fremde]) nimm(o);
  return aus;
}

/**
 * Falsche Namen zu einer Note ohne Vorzeichen: der Buchstabe der Lösung mit erfundenem Zeichen, Nachbarbuchstaben ohne und mit Zeichen.
 * Kein Buchstabe darf die Lösung verraten (über `ohneVerrat`): alle verschieden oder zwei Buchstaben je zweimal. Nur Zeichen der Stufe
 * und nur Namen schwarzer Tasten (kein eis, his); „b“ nie, weil es wie ein fremder Buchstabe ohne Endung wirkt.
 */
function stammFalsche(z: Zufall, t: Ton, schl: Schluessel, stufe: Level): Omit<Option, "id">[] {
  const zaehle = zaehleVon(schl, t);
  const pool: Kandidat[] = [];
  for (const vz of STUFE_VZ[stufe]) {
    if (aufSchwarz({ ...t, vz })) {
      pool.push({
        buchstabe: t.stamm,
        opt: { text: grundname(t.stamm, vz), hinweis: `Vor der Note steht kein ${vz === 1 ? "Kreuz" : "b"}. Ohne Zeichen hat der Name keine Endung.`, fehlercode: "vorzeichen-zuviel" },
        kosten: 0,
      });
    }
  }
  for (const s of [1, -1, 2, -2]) {
    const n = nachbarStamm(t.stamm, s);
    pool.push({
      buchstabe: n,
      opt:
        Math.abs(s) === 1
          ? { text: grundname(n, 0), hinweis: `Das ist der Buchstabe der Note direkt daneben. ${zaehle}`, fehlercode: "nachbarton" }
          : { text: grundname(n, 0), hinweis: `Dieser Buchstabe liegt ein Stück von der Note entfernt. ${zaehle}`, fehlercode: "ton-verwechselt" },
      kosten: Math.abs(s),
    });
    for (const vz of STUFE_VZ[stufe]) {
      const nt: Ton = { stamm: n, oktave: t.oktave, vz };
      if (!aufSchwarz(nt) || (n === "h" && vz === -1)) continue;
      pool.push({
        buchstabe: n,
        opt: { text: grundname(n, vz), hinweis: `Vor der Note steht kein Zeichen, und der Buchstabe gehört zu einer anderen Note. ${zaehle}`, fehlercode: "ton-verwechselt" },
        kosten: Math.abs(s) + 1,
      });
    }
  }
  // Mindestens ein weiterer Name ohne Endung, damit die Lösung nicht der einzige schlichte Buchstabe ist
  const schlicht = (c: Kandidat[]) => c.filter((x) => x.opt.text.length === 1).length >= 1;
  return ohneVerrat(z, t.stamm, [], pool, 3, 0.6, schlicht);
}

/** Acht Buchstaben der Reihe nach ab einem Anker, aufwärts (g, a, h, c, d, e, f, g) oder abwärts (g, f, e, d, c, h, a, g) */
const reihe = (start: Stamm, richtung: 1 | -1): string =>
  Array.from({ length: 8 }, (_, i) => grundname(nachbarStamm(start, richtung * i), 0)).join(", ");

/** Zweiter und dritter Tipp zum Benennen: Schritte vom Anker, dann die Endung (Ausnahmen nur, wenn sie zur Note passen) */
function nameTipps(t: Ton, schl: Schluessel): [string, string] {
  const a = ANKER[schl];
  const d = positionVon(t, schl) - a.pos;
  const schritte =
    d === 0
      ? `Die Note steht genau auf der ${a.linie}, die der Schlüssel umkreist.`
      : `Zähle von ${a.name} auf der ${a.linie} aus: ${schrittText(Math.abs(d), d > 0 ? "oben" : "unten")}. Jede Linie und jeder Zwischenraum ist ein Schritt. Die Töne gehen ${d > 0 ? "aufwärts" : "abwärts"} der Reihe nach weiter: ${reihe(a.name[0] as Stamm, d > 0 ? 1 : -1)}, dann wieder von vorn.`;
  const endung =
    t.vz === 0
      ? "Ohne Kreuz oder b hat der Name keine Endung. Er besteht nur aus dem Buchstaben."
      : t.vz === 1
        ? "Das Kreuz erhöht den Ton um einen Halbton. Hänge an den Buchstaben die Silbe -is an."
        : `Das b erniedrigt den Ton um einen Halbton. Hänge an den Buchstaben die Silbe -es an${t.stamm === "e" || t.stamm === "a" ? " (bei diesem Buchstaben nur -s)" : t.stamm === "h" ? ". Aber: Das erniedrigte h hat einen eigenen Namen" : ""}.`;
  return [schritte, endung];
}

function vorzeichenNameAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  // Stufe 3 liest auch im Bassschlüssel; in jeder Stufe steht etwa jede vierte Note ganz ohne Zeichen, damit das Zeichen gelesen werden muss
  const schl: Schluessel = stufe === 3 && z.next() < 0.5 ? "bass" : "violin";
  const ohneZeichen = z.next() < 0.25;
  const t = ohneZeichen ? z.pick(stammToene(schl)) : z.pick(vorzeichenToene(stufe, schl));
  const falsche = ohneZeichen ? stammFalsche(z, t, schl, stufe) : vorzeichenFalsche(z, t, schl, stufe);
  const { optionen, richtig } = mischeOptionen(z, { text: grundname(t.stamm, t.vz) }, falsche);
  const [tipp2, tipp3] = nameTipps(t, schl);
  return {
    id: VZ_NAME_ID,
    seed,
    format: "S",
    ...kopf(VORZEICHEN),
    titel: "Noten mit Vorzeichen benennen",
    auftrag: "Wie heißt die Note?",
    tipps: [ohneZeichen ? "Steht vor der Note ein Zeichen? Lies dann den Buchstaben der Note." : "Schau zuerst, welches Zeichen vor der Note steht, und lies dann den Buchstaben der Note.", tipp2, tipp3],
    erklaerung: ohneZeichen
      ? `Vor der Note steht kein Zeichen. Sie heißt ${grundname(t.stamm, 0)}.`
      : `Die Note ist ein ${grundname(t.stamm, 0)} mit ${t.vz === 1 ? "Kreuz" : "b"}. ${endungText(t)} Sie heißt ${grundname(t.stamm, t.vz)}.`,
    reiz: { art: "noten", schluessel: schl, toene: [t] },
    optionen,
    richtig,
  };
}

const VZ_TASTE_ID = "mu6-vorzeichen-taste";

/** alle c-Tasten im Bereich: ihre Namen stehen zur Orientierung auf der Klaviatur (die gesuchte Taste ist immer schwarz) */
const cTasten = (von: number, bis: number) => zwischen(von, bis).filter((m) => m % 12 === 0);

function vorzeichenTasteAufgabe(seed: number, stufe: Level): AufgabeK {
  const z = zufall(seed);
  // Stufe 1: eine Oktave, mal c′ bis h′, mal c″ bis h″; Stufe 2 und 3: zwei Oktaven
  const oktave = stufe === 1 ? z.pick(OKTAVEN) : undefined;
  const pool = vorzeichenToene(stufe).filter((t) => oktave === undefined || t.oktave === oktave);
  const ton = z.pick(pool);
  const von = oktave === undefined ? 60 : 12 * (oktave + 1);
  const bis = oktave === undefined ? 83 : von + 11;
  const richtung = ton.vz === 1 ? "rechts" : "links";
  const gleich = tonAusMidi(midi(ton), ton.vz === 1 ? -1 : 1);
  return {
    id: VZ_TASTE_ID,
    seed,
    format: "K",
    ...kopf(VORZEICHEN),
    titel: "Taste zur Note mit Vorzeichen",
    auftrag: "Tippe die Taste, die zu dieser Note gehört.",
    tipps: [
      "Lies zuerst den Namen der Note ohne Vorzeichen. Der Violinschlüssel umkreist die 2. Linie: Dort steht g′.",
      stufe === 1
        ? "Suche die weiße Taste mit diesem Namen. Links neben der Zweiergruppe liegt c, links neben der Dreiergruppe liegt f."
        : "Suche die weiße Taste mit diesem Namen. Links neben der Zweiergruppe liegt c, links neben der Dreiergruppe liegt f. Die Klaviatur hat zwei Oktaven: Die beschrifteten c-Tasten zeigen dir, wo c′ und c″ liegen.",
      stufe === 3
        ? "Ein Kreuz erhöht die Note um einen Halbton: Gesucht ist die Taste direkt rechts neben der weißen Taste. Ein b erniedrigt sie um einen Halbton: Gesucht ist die Taste direkt links daneben."
        : `Ein ${ton.vz === 1 ? "Kreuz erhöht" : "b erniedrigt"} die Note um einen Halbton: Gesucht ist die Taste direkt ${richtung} neben der weißen Taste.`,
    ],
    erklaerung: `Die Note heißt ${tonName(ton)}. Die weiße Taste ${grundname(ton.stamm, 0)} liegt ${TASTEN_LAGE[ton.stamm]}. ${ton.vz === 1 ? "Das Kreuz erhöht sie" : "Das b erniedrigt sie"} um einen Halbton: Gesucht ist die schwarze Taste direkt ${richtung} daneben. Dieselbe Taste heißt auch ${tonName(gleich)}.`,
    reiz: { art: "noten", schluessel: "violin", toene: [ton] },
    von,
    bis,
    ziel: midi(ton),
    namen: cTasten(von, bis),
    zielTon: ton,
  };
}

const VZ_SETZEN_ID = "mu6-vorzeichen-setzen";

function vorzeichenSetzenAufgabe(seed: number, stufe: Level): AufgabeN {
  const z = zufall(seed);
  // Stufe 3 setzt auch im Bassschlüssel
  const schl: Schluessel = stufe === 3 && z.next() < 0.5 ? "bass" : "violin";
  const ton = z.pick(vorzeichenToene(stufe, schl));
  const nurName = stufe !== 3;
  const name = grundname(ton.stamm, ton.vz);
  const istB = ton.stamm === "h" && ton.vz === -1;
  const lagen = zwischen(-2, 10).filter((q) => schluesselTon(q, schl).stamm === ton.stamm);
  return {
    id: VZ_SETZEN_ID,
    seed,
    format: "N",
    ...kopf(VORZEICHEN),
    titel: "Noten mit Vorzeichen setzen",
    auftrag: nurName ? `Setze ein ${name} ins Notensystem.` : `Setze die Note ${tonName(ton)} ins Notensystem.`,
    tipps: [
      istB
        ? "Das erniedrigte h hat einen eigenen Namen. Aus welchem Buchstaben ist es entstanden? Setze zuerst diesen Buchstaben."
        : "Der Name beginnt mit dem Buchstaben der Note, danach kommt die Endung. Setze zuerst den Buchstaben.",
      // Ist der Buchstabe selbst der Anker (g im Violin-, f im Bassschlüssel), zählt der Tipp vom c aus, sonst stünde die Lösung im Tipp
      (schl === "violin"
        ? ton.stamm === "g"
          ? "Das c′ steht auf der Hilfslinie unter dem System. Zähle von dort zum Buchstaben."
          : "Der Violinschlüssel umkreist die 2. Linie: Dort steht g′. Zähle von dort zum Buchstaben."
        : ton.stamm === "f"
          ? "Das c ohne Strich steht im 2. Zwischenraum. Zähle von dort zum Buchstaben."
          : "Die zwei Punkte des Bassschlüssels umkreisen die 4. Linie: Dort steht f. Zähle von dort zum Buchstaben."
      ).concat(
        nurName
          ? ""
          : schl === "violin"
            ? " Die Striche am Namen sagen dir die Oktave: c′ steht auf der Hilfslinie unter dem System, c″ im 3. Zwischenraum."
            : " Die Striche am Namen sagen dir die Oktave: Ein c ohne Strich steht im 2. Zwischenraum, ein c′ auf der Hilfslinie über dem System. Töne unter dem c schreibt man groß.",
      ),
      stufe === 1
        ? "Die Endung -is zeigt ein Kreuz an. Wähle das Zeichen ♯ mit dem Knopf und setze es vor die Note."
        : stufe === 2
          ? "Die Endung -es oder -s zeigt ein b-Zeichen vor der Note an (des, es, as). Das erniedrigte h hat einen eigenen Namen: b. Wähle das Zeichen ♭ mit dem Knopf und setze es vor die Note."
          : "Die Endung -is zeigt ein Kreuz an (fis). Die Endung -es oder -s zeigt ein b-Zeichen an (des, es, as). Das erniedrigte h hat einen eigenen Namen: b. Wähle das Zeichen ♯ oder ♭ mit dem Knopf und setze es vor die Note.",
    ],
    erklaerung: nurName
      ? `Die Note ${name} ist ein ${grundname(ton.stamm, 0)} mit ${ton.vz === 1 ? "Kreuz" : "b"}. ${lagen.length > 1 ? `Du kannst sie an mehreren Stellen setzen: ${lagen.map((q) => `${lageText(q)} (${tonName({ ...schluesselTon(q, schl), vz: ton.vz })})`).join(" oder ")}.` : `Sie steht ${lageText(lagen[0])}.`}`
      : `${tonName(ton)} hat den Buchstaben ${grundname(ton.stamm, 0)} und ${ton.vz === 1 ? "ein Kreuz" : "ein b"}. Die Note steht ${lageText(positionVon(ton, schl))}, das Zeichen steht davor.`,
    schluessel: schl,
    ziel: ton,
    vorzeichen: true,
    ...(nurName ? { nurName: true } : {}),
    // Bassschlüssel: Note an die Stelle gesetzt, an der sie im Violinschlüssel stünde (mit dem Vorzeichen des Ziels)
    ...(schl === "bass"
      ? {
          falsch: zwischen(-8, 18)
            .filter((q) => violinTon(q).stamm === ton.stamm)
            .map((q) => ({ ton: { ...bassTon(q), vz: ton.vz }, fehlercode: "violin-gelesen", hinweis: `So stünde die Note im Violinschlüssel. ${VIOLIN_STATT_BASS}` })),
        }
      : {}),
  };
}

const SCHWARZ_ID = "mu6-schwarze-taste-name";
/** Anteil der Aufgaben ohne Nachbar-Bedingung und Anteil mit Lösung zwischen den anderen Tasten (gemessen über 300 Seeds je Stufe) */
const PNACHBAR = 0.4;
const PZWISCHEN = 0.6;

function schwarzeTasteAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  // Stufe 1 und 2: eine Oktave Ausschnitt, der bei c, f oder g beginnen kann (mehr verschiedene Bilder bei nur fünf schwarzen Tasten)
  const von = stufe === 3 ? 60 : z.pick([53, 55, 60, 65, 67, 72]);
  const bis = stufe === 3 ? 83 : von + 11;
  const m = z.pick(zwischen(von, bis).filter(istSchwarz));
  const vz: Vorzeichen = stufe === 1 ? 1 : z.pick<Vorzeichen>([1, -1]);
  const kreuz = vz === 1;
  const ziel = tonAusMidi(m, vz);
  const anders = tonAusMidi(m, kreuz ? -1 : 1);
  const mitOktave = stufe === 3;
  const nm = (t: Ton) => (mitOktave ? tonName(t) : grundname(t.stamm, t.vz));
  const links = tonAusMidi(m - 1);
  const rechts = tonAusMidi(m + 1);

  const andere: Omit<Option, "id"> = {
    text: nm(anders),
    hinweis: kreuz
      ? "Das ist der zweite Name dieser Taste, mit b geschrieben. Gesucht ist der Name mit Kreuz: Von welcher weißen Taste geht er aus?"
      : "Das ist der zweite Name dieser Taste, mit Kreuz geschrieben. Gesucht ist der Name mit b: Von welcher weißen Taste geht er aus?",
    fehlercode: "andere-schreibweise",
  };
  // Ablenker mit ihrem Buchstaben: kein Buchstabe darf die Lösung verraten (alle verschieden oder zwei Buchstaben je zweimal).
  // Zwillinge (zwei Namen derselben Taste) dürfen die Lösung auch nicht verraten: Entweder steht gar kein Zwilling unter den
  // Optionen, oder alle vier Optionen bilden zwei Zwillingspaare (Lösung mit zweitem Namen, eine andere Taste mit ihren zwei Namen).
  const pool: Kandidat[] = [];
  const tasteVon = new Map<string, number>([[nm(ziel), m], [andere.text, m]]);
  const gesehen = new Set([nm(ziel)]);
  const lege = (buchstabe: Stamm, opt: Omit<Option, "id">, kosten = 0, taste?: number) => {
    if (gesehen.has(opt.text)) return;
    gesehen.add(opt.text);
    if (taste !== undefined) tasteVon.set(opt.text, taste);
    pool.push({ buchstabe, opt, kosten });
  };
  lege(anders.stamm, andere, 0, m);
  // Nachbartasten: die nächste schwarze Taste links und rechts, im Bereich der Klaviatur, mit beiden Namen
  for (const richtung of [1, -1]) {
    let n = m + richtung;
    while (n >= von && n <= bis && !istSchwarz(n)) n += richtung;
    if (n >= von && n <= bis) {
      for (const v of [vz, -vz as Vorzeichen]) {
        const t = tonAusMidi(n, v);
        lege(t.stamm, { text: nm(t), hinweis: "Das ist der Name einer anderen schwarzen Taste. Suche die Zweiergruppe und die Dreiergruppe der schwarzen Tasten und prüfe, zwischen welchen weißen Tasten die markierte liegt.", fehlercode: "nachbartaste" }, 0, n);
      }
    }
  }
  // weiter entfernte schwarze Tasten mit dem gefragten Zeichen, damit am Rand der Klaviatur genug Namen mit der gefragten Endung da sind
  for (const n of zwischen(von, bis).filter(istSchwarz)) {
    if (n === m || tasteVon.has(nm(tonAusMidi(n, vz)))) continue;
    const t = tonAusMidi(n, vz);
    lege(t.stamm, { text: nm(t), hinweis: "Das ist der Name einer anderen schwarzen Taste. Suche die Zweiergruppe und die Dreiergruppe der schwarzen Tasten und prüfe, zwischen welchen weißen Tasten die markierte liegt.", fehlercode: "taste-falsch" }, 1, n);
  }
  // gleicher Buchstabe mit dem Vorzeichen der anderen Art, nur wenn auch das eine schwarze Taste ist (gis und ges, nie fes oder eis)
  const gleicherBuchstabe: Ton = { stamm: ziel.stamm, oktave: ziel.oktave, vz: kreuz ? -1 : 1 };
  if (aufSchwarz(gleicherBuchstabe)) {
    lege(ziel.stamm, {
      text: nm(gleicherBuchstabe),
      hinweis: kreuz
        ? "Dieser Name gehört zu einer anderen schwarzen Taste. Überlege, ob ein Kreuz einen Ton erhöht oder erniedrigt, und von welcher weißen Taste der Name dann ausgeht."
        : "Dieser Name gehört zu einer anderen schwarzen Taste. Überlege, ob ein b einen Ton erhöht oder erniedrigt, und von welcher weißen Taste der Name dann ausgeht.",
      fehlercode: "kreuz-b-verwechselt",
    }, 0, midi(gleicherBuchstabe));
  }
  // der Name einer weißen Taste: neben der markierten oder neben einer anderen schwarzen Taste. Läge sie immer neben der
  // markierten, wäre die Lösung die Option mit den meisten Nachbarn in der Tonreihe.
  for (const n of zwischen(von, bis).filter(istSchwarz)) {
    for (const w of [n - 1, n + 1]) {
      if (w < von || w > bis) continue;
      const t = tonAusMidi(w);
      lege(t.stamm, {
        text: nm(t),
        hinweis: "Das ist der Name einer weißen Taste, markiert ist aber eine schwarze. Gesucht ist der Name der schwarzen Taste mit dem Zeichen.",
        fehlercode: "weisse-taste",
      }, 0, w);
    }
  }
  if (!mitOktave && !kreuz && ["e", "a", "h"].includes(ziel.stamm)) {
    lege(ziel.stamm, { text: `${ziel.stamm}es`, hinweis: "So wird der Name nicht gebildet. Prüfe die Endung bei diesem Buchstaben.", fehlercode: "namensbildung" });
  }
  if (mitOktave) {
    // Oktave daneben: für die Lösung und für die andere Schreibweise (damit die Lösung nicht allein doppelt vorkommt)
    for (const [ton, wert] of [[ziel, m], [anders, m]] as const) {
      const m2 = wert + (wert + 12 <= bis ? 12 : -12);
      lege(ton.stamm, {
        text: nm(tonAusMidi(m2, ton.vz)),
        hinweis: ton === ziel
          ? "Der Buchstabe stimmt, aber die Oktave nicht. Die beschrifteten c-Tasten zeigen es: Die Töne mit einem Strich liegen im linken Teil, die mit zwei Strichen im rechten."
          : "Dieser Name gehört zu einer anderen Taste. Die beschrifteten c-Tasten zeigen, in welchem Teil der Klaviatur die markierte liegt.",
        fehlercode: ton === ziel ? "oktave" : "ton-verwechselt",
      }, 1, m2);
    }
  }
  // Die Endung darf die Lösung nicht verraten: Mindestens zwei Optionen (die Lösung und eine weitere) tragen die gefragte Endung
  const passtEndung = (text: string) => {
    const t = text.replace(/[′″,]/g, "");
    return kreuz ? t.endsWith("is") : !t.endsWith("is") && (t === "b" || t.endsWith("s"));
  };
  // Zwillingspaare unter den Optionen (Lösung eingeschlossen): Namen derselben Taste
  const paare = (c: Kandidat[]) => {
    const zaehl = new Map<number, number>();
    for (const t of [nm(ziel), ...c.map((x) => x.opt.text)]) {
      const taste = tasteVon.get(t);
      if (taste !== undefined) zaehl.set(taste, (zaehl.get(taste) ?? 0) + 1);
    }
    return [...zaehl.values()].filter((n) => n >= 2).length;
  };
  // Ohne Zwillingspaare tragen möglichst drei Optionen die gefragte Endung, mit zwei Paaren sind es immer zwei: So trifft
  // „eine Option mit der gefragten Endung“ selten öfter als in einem Drittel der Aufgaben.
  const grund = (c: Kandidat[], endungen: number) => {
    // Die Lösung in einer anderen Oktave nur zusammen mit der anderen Schreibweise in einer anderen Oktave
    const zahl = (code: string) => c.filter((x) => x.opt.fehlercode === code).length;
    return c.filter((x) => passtEndung(x.opt.text)).length >= endungen && zahl("oktave") === zahl("ton-verwechselt");
  };
  const mitPaaren = z.next() < 0.2;
  const passt = (c: Kandidat[], zwei: boolean, endungen: number) => grund(c, endungen) && paare(c) === (zwei ? 2 : 0);
  const moeglich = (zwei: boolean, endungen = 1) => kombinationen(pool, 3).some((c) => passt(c, zwei, endungen));
  const zwei = moeglich(mitPaaren) ? mitPaaren : !mitPaaren;
  const endungen = !zwei && moeglich(false, 2) ? 2 : 1;
  // Die Reihenfolge der Tasten darf die Lösung auch nicht verraten. „Zwischen den anderen“ ist nur ein Hinweis, wenn die Lösung dort häufiger liegt als ein Ablenker mit Endung: Ob sie zwischen
  // den anderen liegt, wird je Aufgabe ausgelost. Die Nachbar-Strategien treffen höchstens wie Raten (Ausnahme: ein Teil der
  // Aufgaben, sonst wäre die Gegenstrategie im Vorteil).
  const mitteFrei = z.next() < PNACHBAR;
  const mitteGewollt = z.next() < PZWISCHEN;
  const lage = (c: Kandidat[]) => {
    const tasten = [m, ...c.flatMap((x) => (tasteVon.get(x.opt.text) === undefined ? [] : [tasteVon.get(x.opt.text)!]))];
    return tasten.some((t) => t < m) && tasten.some((t) => t > m);
  };
  const nachbarVerrat = (c: Kandidat[]) => {
    const opts = [{ text: nm(ziel), taste: m, loesung: true }, ...c.map((x) => ({ text: x.opt.text, taste: tasteVon.get(x.opt.text), loesung: false }))];
    const mitEndung = opts.filter((o) => passtEndung(o.text) && o.taste !== undefined);
    const treffer = (liste: typeof opts) => (liste.some((o) => o.loesung) ? 1 / liste.length : 0);
    // Nachbarn in der Tonreihe: andere Optionen höchstens d Halbtöne entfernt (der zweite Name derselben Taste zählt mit)
    const nachbarn = (o: (typeof opts)[number], d: number) => opts.filter((p) => p !== o && p.taste !== undefined && Math.abs(p.taste - o.taste!) <= d).length;
    const meiste = (d: number) => {
      const best = Math.max(...mitEndung.map((o) => nachbarn(o, d)));
      return treffer(mitEndung.filter((o) => nachbarn(o, d) === best));
    };
    return Math.max(meiste(1), meiste(2), meiste(3));
  };
  const stufen = [
    (c: Kandidat[]) => passt(c, zwei, endungen) && lage(c) === mitteGewollt && (mitteFrei || nachbarVerrat(c) <= 1 / 3),
    (c: Kandidat[]) => passt(c, zwei, endungen) && lage(c) === mitteGewollt,
    (c: Kandidat[]) => passt(c, zwei, endungen),
  ];
  const alleKombis = kombinationen(pool, 3);
  const gueltig = stufen.find((f) => alleKombis.some(f)) ?? stufen[2];
  const falsche = ohneVerrat(z, ziel.stamm, [], pool, 3, 0.45, gueltig);
  const { optionen, richtig } = mischeOptionen(z, { text: nm(ziel) }, falsche);
  const l = grundname(links.stamm, 0);
  const r = grundname(rechts.stamm, 0);
  return {
    id: SCHWARZ_ID,
    seed,
    format: "S",
    ...kopf(VORZEICHEN),
    titel: "Schwarze Tasten benennen",
    auftrag: `Die markierte Taste hat zwei Namen. Wie heißt sie mit ${kreuz ? "Kreuz" : "b"}?`,
    tipps: [
      "Suche die weißen Tasten links und rechts neben der markierten schwarzen Taste. Wie heißen sie?",
      kreuz
        ? "Mit Kreuz benennst du die schwarze Taste nach der weißen Taste links daneben: Sie wird um einen Halbton erhöht, man hängt -is an."
        : "Mit b benennst du die schwarze Taste nach der weißen Taste rechts daneben: Sie wird um einen Halbton erniedrigt, man hängt -es an (bei e und a nur -s, aus h wird b).",
      mitOktave
        ? "Die schwarzen Tasten liegen von links zwischen c und d, d und e, f und g, g und a, a und h. Die linke Hälfte der Klaviatur sind die Töne mit einem Strich, die rechte die mit zwei."
        : "Die schwarzen Tasten liegen von links zwischen c und d, d und e, f und g, g und a, a und h.",
    ],
    erklaerung: `Die markierte Taste liegt zwischen ${l} und ${r}. Mit Kreuz heißt sie ${nm(tonAusMidi(m, 1))} (${l} erhöht), mit b heißt sie ${nm(tonAusMidi(m, -1))} (${r} erniedrigt). Gesucht war der Name mit ${kreuz ? "Kreuz" : "b"}: ${nm(ziel)}.`,
    reiz: { art: "klaviatur", von, bis, markiert: [m], namen: cTasten(von, bis) },
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Wirkung der Zeichen

const REGELN_ID = "mu6-vorzeichen-regeln";

interface Antwort {
  text: string;
  hinweis: string;
  fehlercode: string;
}

/** Wirkung eines Kreuzes oder b am Notenbild: Antworten und typische Fehlvorstellungen */
function wirkungAufgabe(seed: number, z: Zufall): AufgabeS {
  const kreuz = z.next() < 0.5;
  const vz: Vorzeichen = kreuz ? 1 : -1;
  const stamm = z.pick(kreuz ? KREUZ_STAEMME : B_STAEMME);
  const ton: Ton = { stamm, oktave: z.pick(OKTAVEN), vz };
  const basis = grundname(stamm, 0);
  const richtung = kreuz ? "höher" : "tiefer";
  const andere = kreuz ? "tiefer" : "höher";
  const falsch: Antwort[] = [
    { text: `Der Ton wird um einen Ganzton ${richtung}.`, hinweis: "Prüfe die Größe des Schritts: Ein Halbton geht von einer Taste zur nächsten, ein Ganzton sind zwei Tasten.", fehlercode: "halbton-ganzton" },
    { text: `Der Ton wird um einen Halbton ${andere}.`, hinweis: "Hier sind Kreuz und b vertauscht. Die beiden Zeichen wirken in entgegengesetzte Richtungen.", fehlercode: "kreuz-b-verwechselt" },
    { text: `Der Ton wird um einen Ganzton ${andere}.`, hinweis: "Hier sind Richtung und Größe des Schritts falsch. Prüfe beides: Ein Vorzeichen rückt den Ton nur auf die nächste Taste.", fehlercode: "halbton-ganzton" },
  ];
  // Immer alle vier Kombinationen aus Halbton/Ganzton und höher/tiefer: So verrät keine Mehrheit die Lösung
  const ausgewaehlt = falsch.slice(0, 3);
  const { optionen, richtig } = mischeOptionen(z, { text: `Der Ton wird um einen Halbton ${richtung}.` }, ausgewaehlt);
  return {
    id: REGELN_ID,
    seed,
    format: "S",
    ...kopf(VORZEICHEN),
    titel: "Kreuz, b und Auflösungszeichen",
    auftrag: "Was bewirkt das Zeichen vor dieser Note?",
    tipps: [
      `Erkenne zuerst das Zeichen: ein Kreuz oder ein b? Stell dir die Taste ${basis} auf der Klaviatur vor.`,
      "Gefragt sind die Richtung (höher oder tiefer) und die Größe des Schritts (Halbton oder Ganzton). Beides muss stimmen.",
      `Die Taste direkt neben ${basis} liegt ${kreuz ? "rechts" : "links"} davon. Es liegt keine Taste dazwischen. Wie weit ist dieser Schritt?`,
    ],
    erklaerung: `${kreuz ? "Ein Kreuz rückt den Ton auf die nächste Taste nach rechts" : "Ein b rückt den Ton auf die nächste Taste nach links"}: Aus ${basis} wird ${grundname(stamm, vz)}. Das ist ein Halbton ${richtung}.`,
    reiz: { art: "noten", schluessel: "violin", toene: [ton] },
    optionen,
    richtig,
  };
}

/** Wirkung des Auflösungszeichens (das Zeichen selbst lässt sich im Notenbild nicht zeigen, deshalb als Text) */
function aufloesungAufgabe(seed: number, z: Zufall): AufgabeS {
  const falsch: Antwort[] = [
    { text: "Der Ton wird um einen Halbton höher.", hinweis: "Das macht ein Kreuz. Das Auflösungszeichen löst etwas auf: Was kann das sein?", fehlercode: "kreuz-b-verwechselt" },
    { text: "Alle Vorzeichen im Stück gelten nicht mehr.", hinweis: "Das geht zu weit. Überlege, ob das Zeichen nur eine Note betrifft oder das ganze Stück.", fehlercode: "aufloesung-alle" },
    { text: "Der Ton wird um einen Halbton tiefer.", hinweis: "Das macht ein b. Das Auflösungszeichen löst etwas auf: Was kann das sein?", fehlercode: "kreuz-b-verwechselt" },
    { text: "Aus dem Kreuz wird ein b.", hinweis: "Das Zeichen tauscht nichts aus. Denk an den Namen: Etwas wird aufgelöst.", fehlercode: "aufloesung-tauscht" },
  ];
  const { optionen, richtig } = mischeOptionen(z, { text: "Der Ton klingt wieder ohne Vorzeichen." }, z.mischen(falsch).slice(0, 3));
  return {
    id: REGELN_ID,
    seed,
    format: "S",
    ...kopf(VORZEICHEN),
    titel: "Kreuz, b und Auflösungszeichen",
    auftrag: z.pick(["Was bewirkt ein Auflösungszeichen (♮) vor einer Note?", "Was macht ein Auflösungszeichen (♮) mit einer Note?"]),
    tipps: [
      "Das Wort steckt im Namen: Was wird bei einer „Auflösung“ aufgelöst?",
      "Das Zeichen sagt nichts über höher oder tiefer. Es betrifft ein Vorzeichen, das vorher galt.",
      "Denk an ein Kreuz oder b, das vor der Note galt. Was geschieht mit diesem Vorzeichen? Prüfe, welche Antwort dazu passt.",
    ],
    erklaerung: "Das Auflösungszeichen hebt ein Kreuz oder b auf, das vorher galt. Der Ton klingt dann wieder ohne Vorzeichen, zum Beispiel f statt fis.",
    optionen,
    richtig,
  };
}

/** Wie lange ein Vorzeichen gilt */
function geltungAufgabe(seed: number, z: Zufall): AufgabeS {
  const falsch: Antwort[] = [
    { text: "Nur für diese eine Note.", hinweis: "Das Vorzeichen wirkt weiter: Auch die nächsten Noten an derselben Stelle im System sind betroffen.", fehlercode: "geltung-note" },
    { text: "Bis zum Ende des Stücks.", hinweis: "So lange nicht: Vorher endet die Wirkung. Überlege, wo im Notenbild ein Abschnitt endet.", fehlercode: "geltung-stueck" },
    { text: "Bis zur nächsten Pause.", hinweis: "Eine Pause beendet die Wirkung nicht. Überlege, was im Notenbild einen Abschnitt abschließt.", fehlercode: "geltung-pause" },
    { text: "Bis zur nächsten Note mit einem anderen Namen.", hinweis: "Der Name der nächsten Note beendet die Wirkung nicht. Überlege, was im Notenbild einen Abschnitt abschließt.", fehlercode: "geltung-note" },
    { text: "Bis zum Ende der Zeile.", hinweis: "Eine Zeile umfasst mehrere Abschnitte. Das Vorzeichen endet früher.", fehlercode: "geltung-stueck" },
  ];
  const { optionen, richtig } = mischeOptionen(z, { text: "Bis zum Taktstrich." }, z.mischen(falsch).slice(0, 3));
  return {
    id: REGELN_ID,
    seed,
    format: "S",
    ...kopf(VORZEICHEN),
    titel: "Kreuz, b und Auflösungszeichen",
    auftrag: z.pick(["Wie lange gilt ein Vorzeichen, das vor einer Note steht?", "Bis wohin wirkt ein Vorzeichen, das vor einer Note steht?", "Wie weit reicht die Wirkung eines Vorzeichens vor einer Note?"]),
    tipps: [
      "Ein Vorzeichen gilt nicht nur für die Note, vor der es steht. Irgendwann endet seine Wirkung. Wo könnte das sein?",
      "Ein Vorzeichen gilt auch für die nächsten Noten an derselben Stelle im System. Die Frage ist, wie lange.",
      "Das Notenbild ist in Takte eingeteilt. Was steht zwischen zwei Takten? Dort endet die Wirkung.",
    ],
    erklaerung: "Ein Vorzeichen vor einer Note gilt bis zum Taktstrich für alle Noten an derselben Stelle im Notensystem. Im nächsten Takt gilt es nicht mehr.",
    optionen,
    richtig,
  };
}

/** Name eines Tons mit Kreuz oder b: Wie heißt ein ${Buchstabe} mit Zeichen? */
function nameBildenAufgabe(seed: number, z: Zufall): AufgabeS {
  const kreuz = z.next() < 0.5;
  const vz: Vorzeichen = kreuz ? 1 : -1;
  const stamm = z.pick(kreuz ? KREUZ_STAEMME : B_STAEMME);
  const ziel = grundname(stamm, vz);
  const basis = grundname(stamm, 0);
  // Ablenker mit dem gefragten Buchstaben, damit Endung und Zeichen wirklich gewählt werden müssen: mindestens zwei Optionen
  // beginnen mit dem Buchstaben und tragen eine Endung.
  const ohne: Omit<Option, "id"> = { text: basis, hinweis: "So heißt die Note ohne Zeichen. Gefragt ist der Name mit Zeichen, und er ändert sich.", fehlercode: "vorzeichen-uebersehen" };
  const anderesZeichen: Omit<Option, "id"> = {
    text: grundname(stamm, kreuz ? -1 : 1),
    hinweis: kreuz ? "Das ist der Name mit b. Gefragt ist ein Kreuz, und es macht den Ton höher." : "Das ist der Name mit Kreuz. Gefragt ist ein b, und es macht den Ton tiefer.",
    fehlercode: "kreuz-b-verwechselt",
  };
  const falschGebildet: Omit<Option, "id"> = {
    text: `${stamm}es`,
    hinweis: stamm === "h" ? "So wird der Name nicht gebildet. Beim erniedrigten h gilt eine Ausnahme." : "So wird der Name nicht gebildet. Prüfe, ob bei diesem Buchstaben die ganze Endung angehängt wird.",
    fehlercode: "namensbildung",
  };
  // Fremder Buchstabe nur so, dass kein Merkmal heraussticht: entweder beide Namen eines fremden Buchstabens (jede Endung und
  // jeder Anfang kommt dann genau zweimal vor) oder der fremde Buchstabe ohne Zeichen (Xis und Xes stehen gleich da).
  const fremdHinweis = "Das ist der Name mit einem anderen Buchstaben. Lies den Buchstaben in der Frage noch einmal.";
  const y = z.pick((["d", "g", "a"] as const).filter((n) => n !== stamm));
  const fremdMit = (v: Vorzeichen): Omit<Option, "id"> => ({ text: grundname(y, v), hinweis: fremdHinweis, fehlercode: "nachbarton" });
  const fremdOhne: Omit<Option, "id"> = { text: grundname(y, 0), hinweis: "Das ist ein anderer Ton ohne Zeichen. Lies die Frage noch einmal: Welcher Buchstabe bekommt ein Zeichen?", fehlercode: "nachbarton" };
  const falsche: Omit<Option, "id">[] =
    !kreuz && (stamm === "e" || stamm === "a")
      ? [ohne, anderesZeichen, falschGebildet]
      : !kreuz && stamm === "h"
        ? // b, h, hes, as: je zwei ohne Endung, mit Endung, mit h, mit fremdem Buchstaben
          [ohne, falschGebildet, { text: "as", hinweis: fremdHinweis, fehlercode: "nachbarton" }]
        : z.next() < 0.5
          ? [anderesZeichen, fremdMit(1), fremdMit(-1)]
          : [ohne, anderesZeichen, fremdOhne];
  const { optionen, richtig } = mischeOptionen(z, { text: ziel }, falsche);
  return {
    id: REGELN_ID,
    seed,
    format: "S",
    ...kopf(VORZEICHEN),
    titel: "Kreuz, b und Auflösungszeichen",
    auftrag: `Wie heißt ein ${basis} mit ${kreuz ? "Kreuz" : "b"}?`,
    tipps: [
      `Das ${kreuz ? "Kreuz erhöht" : "b erniedrigt"} den Ton um einen Halbton. Der Name bekommt dafür eine Endung.`,
      kreuz ? "Die Endung für ein Kreuz ist -is." : "Die Endung für ein b ist -es, bei e und a nur -s.",
      stamm === "h" ? "Beim erniedrigten h gibt es keine Endung: Es hat einen eigenen Namen." : `Hänge die Endung an den Buchstaben ${basis}${!kreuz && (stamm === "e" || stamm === "a") ? ": Bei diesem Buchstaben fällt ein e weg" : ""}.`,
    ],
    erklaerung: `${kreuz ? "Ein Kreuz hängt -is an" : stamm === "h" ? "Das erniedrigte h hat einen eigenen Namen" : "Ein b hängt -es an"}: ${basis} mit ${kreuz ? "Kreuz" : "b"} heißt ${ziel}.`,
    optionen,
    richtig,
  };
}

function regelnAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  // Stufe 1: Wirkung von Kreuz und b, dazu das Auflösungszeichen; Stufe 2: Namen bilden und Geltung
  const wahl = stufe === 1 ? z.pick(["wirkung", "wirkung", "aufloesung"] as const) : z.pick(["name", "name", "geltung"] as const);
  return wahl === "wirkung" ? wirkungAufgabe(seed, z) : wahl === "aufloesung" ? aufloesungAufgabe(seed, z) : wahl === "name" ? nameBildenAufgabe(seed, z) : geltungAufgabe(seed, z);
}

// ---------------------------------------------------------------- Zuordnen: Zeichen, Namen, Notenbilder

const zeichenKarte = (t: string): PaarEntwurf["links"]["anzeige"] => ({ art: "text", text: t });

/** Gezielte Rückmeldungen für alle Fehlpaarungen, die `urteil` mit Code und Hinweis beschreibt (nach der Lösung gefiltert) */
function falschPaare(karten: ReturnType<typeof bauePaare>, urteil: (l: number, r: number) => { fehlercode: string; hinweis: string } | null): FalschPaar[] {
  const out: FalschPaar[] = [];
  karten.links.forEach((l, li) => {
    karten.rechts.forEach((r, ri) => {
      if (karten.loesung[l.id] === r.id) return;
      const u = urteil(li, ri);
      if (u) out.push({ links: l.id, rechts: r.id, ...u });
    });
  });
  return out;
}

const ZEICHEN_ID = "mu6-zeichen-zuordnen";

interface Zeichen {
  art: "kreuz" | "b" | "auf";
  anzeige: string;
  text: string;
}
const ZEICHEN: readonly Zeichen[] = [
  { art: "kreuz", anzeige: "♯", text: "Kreuz" },
  { art: "b", anzeige: "♭", text: "b-Zeichen" },
  { art: "auf", anzeige: "♮", text: "Auflösungszeichen" },
];

/** Zwei Formulierungen der Wirkung je Zeichen */
const WIRKUNG_TEXT: Record<Zeichen["art"], readonly string[]> = {
  kreuz: ["macht den Ton einen Halbton höher", "erhöht den Ton um einen Halbton"],
  b: ["macht den Ton einen Halbton tiefer", "erniedrigt den Ton um einen Halbton"],
  auf: ["hebt ein Kreuz oder b wieder auf", "nimmt das Vorzeichen zurück"],
};

/** Namen für die Zuordnung Name und Zeichen: je Art ein Pool */
const NAMEN_KREUZ = ["cis", "dis", "fis", "gis", "ais"] as const;
const NAMEN_B = ["des", "es", "ges", "as", "b"] as const;
const NAMEN_OHNE = ["c", "d", "e", "f", "g", "a", "h"] as const;
/** Was zu einem Namen gehört: Buchstabe und Zeichen in Worten (rechte Karte der Stufe 3) */
const buchstabeMitZeichen = (name: string): string => {
  if (name === "b") return "h mit b";
  if (name === "es" || name === "as") return `${name[0]} mit b`;
  return `${name[0]} mit ${name.endsWith("is") ? "Kreuz" : "b"}`;
};

function zeichenZuordnenAufgabe(seed: number, stufe: Level): AufgabeZ {
  const z = zufall(seed);
  const basis = { id: ZEICHEN_ID, seed, format: "Z" as const, ...kopf(VORZEICHEN), titel: "Zeichen und Namen zuordnen" };
  if (stufe === 1) {
    // Zeichen ↔ Wirkung; alle drei Zeichen gleich als Symbol mit Namen; dazu eine überzählige Wirkung
    const paare: PaarEntwurf[] = [];
    const arten: Zeichen["art"][] = [];
    const wirkungArt = new Map<string, "hoch" | "tief" | "auf" | "extra-ganz" | "extra-oktave">();
    for (const k of z.mischen([...ZEICHEN])) {
      const wirkung = z.pick(WIRKUNG_TEXT[k.art]);
      wirkungArt.set(wirkung, k.art === "kreuz" ? "hoch" : k.art === "b" ? "tief" : "auf");
      const links: PaarEntwurf["links"] = { anzeige: zeichenKarte(`${k.anzeige} ${k.text}`), text: k.text };
      paare.push({ links, rechts: { anzeige: { art: "text", text: wirkung }, text: wirkung } });
      arten.push(k.art);
    }
    const extras = [
      { text: "macht den Ton einen Ganzton höher", art: "extra-ganz" as const },
      { text: "macht den Ton einen Ganzton tiefer", art: "extra-ganz" as const },
      { text: "macht den Ton eine Oktave höher", art: "extra-oktave" as const },
    ];
    const extra = z.pick(extras);
    wirkungArt.set(extra.text, extra.art);
    const k = bauePaare(z, paare, [{ anzeige: { art: "text", text: extra.text }, text: extra.text }]);
    return {
      ...basis,
      auftrag: "Ordne jedem Zeichen zu, was es bewirkt.",
      tipps: [
        "Denk an die Klaviatur: Das Kreuz und das b rücken den Ton auf die nächste Taste. Eines geht nach rechts, eines nach links.",
        "Ein Halbton ist der Schritt von einer Taste zur nächsten. Ein Ganzton sind zwei Tasten.",
        "Das Auflösungszeichen sagt nichts über höher oder tiefer. Es hebt etwas auf, das vorher galt.",
      ],
      erklaerung: "Das Kreuz macht den Ton einen Halbton höher, das b einen Halbton tiefer. Das Auflösungszeichen hebt ein Kreuz oder b wieder auf.",
      koepfe: ["Zeichen", "Wirkung"],
      ...k,
      falsch: falschPaare(k, (li, ri) => {
        const l = arten[li];
        const r = wirkungArt.get(k.rechts[ri].text);
        if (l === "auf" && r !== "auf") return { fehlercode: "begriff-verwechselt", hinweis: "Diese Wirkung gehört zu einem Zeichen, das selbst erhöht oder erniedrigt. Was wird bei einer „Auflösung“ aufgelöst?" };
        if (r === "extra-ganz") return { fehlercode: "halbton-ganzton", hinweis: "Prüfe die Größe des Schritts: Ein Vorzeichen rückt den Ton nur eine Taste weiter, das ist ein Halbton." };
        if (r === "extra-oktave") return { fehlercode: "oktave", hinweis: "Eine Oktave sind zwölf Halbtöne. Das ist viel mehr, als ein Vorzeichen bewirkt." };
        if (l === "auf" || r === "auf") return { fehlercode: "begriff-verwechselt", hinweis: "Diese Wirkung hebt ein anderes Zeichen auf. Prüfe, ob dein Zeichen selbst den Ton erhöht oder erniedrigt." };
        return { fehlercode: "kreuz-b-verwechselt", hinweis: "Diese Wirkung geht in die andere Richtung. Prüfe, ob dein Zeichen den Ton höher oder tiefer macht." };
      }),
      hinweise: Object.fromEntries(k.links.map((l, i) => [l.id, arten[i] === "kreuz" ? "Das Kreuz rückt den Ton auf die nächste Taste. Stell dir f und fis auf der Klaviatur vor: In welche Richtung geht es?" : arten[i] === "b" ? "Das b rückt den Ton auf die nächste Taste. Stell dir d und des auf der Klaviatur vor: In welche Richtung geht es?" : "Das Wort steckt im Namen: Was wird bei einer „Auflösung“ aufgelöst?"])),
    };
  }
  if (stufe === 2) {
    // Name ↔ Zeichen (Kreuz, b, kein Zeichen), dazu überzählig das Auflösungszeichen
    const namen = [z.pick(NAMEN_KREUZ), z.pick(NAMEN_B.filter((n) => n !== "b")), z.pick(NAMEN_OHNE)] as const;
    const rechtsText = ["Kreuz", "b-Zeichen", "kein Zeichen"] as const;
    const reihenfolge = z.mischen([0, 1, 2]);
    const paare: PaarEntwurf[] = reihenfolge.map((i) => ({ links: { anzeige: { art: "text", text: namen[i] }, text: namen[i] }, rechts: { anzeige: { art: "text", text: rechtsText[i] }, text: rechtsText[i] } }));
    const k = bauePaare(z, paare, [{ anzeige: { art: "text", text: "Auflösungszeichen" }, text: "Auflösungszeichen" }]);
    const gruppeLinks = reihenfolge;
    const gruppeRechts = (ri: number) => rechtsText.findIndex((t) => t === k.rechts[ri].text);
    return {
      ...basis,
      auftrag: "Welches Zeichen steht bei diesem Namen vor der Note?",
      tipps: [
        "Schau auf das Ende jedes Namens. Welche Namen haben eine Endung, welcher nicht?",
        "Die Endung -is gehört zu einem Zeichen, die Endung -es oder -s zu dem anderen. Ein Name ohne Endung hat kein Zeichen.",
        "Das Auflösungszeichen steht nicht für einen eigenen Namen. Es macht aus einem Ton mit Zeichen wieder den Ton ohne Zeichen.",
      ],
      erklaerung: "Die Endung -is zeigt ein Kreuz an, die Endung -es oder -s ein b. Ein Name ohne Endung gehört zu einer Note ohne Zeichen. Das Auflösungszeichen hat keinen eigenen Namen.",
      koepfe: ["Name", "Zeichen vor der Note"],
      ...k,
      falsch: falschPaare(k, (li, ri) => {
        const l = gruppeLinks[li];
        const r = gruppeRechts(ri);
        if (r === -1)
          return {
            fehlercode: "begriff-verwechselt",
            hinweis: l === 2 ? "Zum Auflösungszeichen gehört kein eigener Name. Überlege, ob vor einer Note mit diesem Namen überhaupt ein Zeichen stehen muss." : "Zum Auflösungszeichen gehört kein eigener Name. Prüfe, welches Zeichen die Endung dieses Namens anzeigt.",
          };
        if (l === 2 || r === 2) return { fehlercode: "vorzeichen-uebersehen", hinweis: l === 2 ? "Dieser Name hat keine Endung. Braucht die Note dann überhaupt ein Vorzeichen?" : "Dieser Name hat eine Endung. Dann steht vor der Note ein Zeichen." };
        return { fehlercode: "kreuz-b-verwechselt", hinweis: "Diese Endung gehört zum anderen Vorzeichen. Prüfe, welche Endung erhöht und welche erniedrigt." };
      }),
      hinweise: Object.fromEntries(k.links.map((l, i) => [l.id, gruppeLinks[i] === 2 ? "Dieser Name hat keine Endung. Was heißt das für das Zeichen?" : gruppeLinks[i] === 0 ? "Lies die Endung des Namens. Zu welchem Zeichen gehört sie?" : "Lies die Endung des Namens. Zu welchem der beiden Zeichen gehört sie?"])),
    };
  }
  // Stufe 3: Name ↔ Buchstabe mit Zeichen, zwei Namen mit Kreuz, zwei mit b (b selbst in der Hälfte der Aufgaben)
  // Mindestens ein Paar mit gleichem Buchstaben (dis und des), damit die Endung entscheidet; in der Hälfte der Aufgaben zwei Paare, sonst ein Paar plus b und ein Kreuz-Name
  const paarBuchstaben = z.mischen(["d", "g", "a"] as const);
  const paarNamen = (b: string): string[] => (b === "d" ? ["dis", "des"] : b === "g" ? ["gis", "ges"] : ["ais", "as"]);
  const zweiPaare = z.next() < 0.5;
  const rest = zweiPaare ? paarNamen(paarBuchstaben[1]) : [z.pick(["b", "es"]), z.pick(["cis", "fis"])];
  const namen = z.mischen([...paarNamen(paarBuchstaben[0]), ...rest]);
  const paare: PaarEntwurf[] = namen.map((n) => ({ links: { anzeige: { art: "text", text: n }, text: n }, rechts: { anzeige: { art: "text", text: buchstabeMitZeichen(n) }, text: buchstabeMitZeichen(n) } }));
  const k = bauePaare(z, paare);
  const nameDe = (li: number) => namen[li];
  return {
    ...basis,
    auftrag: "Welcher Buchstabe mit welchem Zeichen steckt in jedem Namen?",
    tipps: [
      "Trenne den Namen in Buchstabe und Endung. Die Endung zeigt das Zeichen an.",
      "Die Endung -is gehört zum Kreuz, die Endung -es oder -s zum b. Bei e und a heißt es nur es und as.",
      namen.includes("b") ? "Ein Name hat einen Sonderfall: Das erniedrigte h hat keine Endung, sondern einen eigenen Namen." : "Bei e und a fällt das e der Endung weg: Aus e mit b wird es, aus a mit b wird as.",
    ],
    erklaerung: "Der Name zeigt Buchstabe und Zeichen: -is heißt Kreuz, -es oder -s heißt b. Das erniedrigte h hat einen eigenen Namen: b.",
    koepfe: ["Name", "Buchstabe und Zeichen"],
    ...k,
    falsch: falschPaare(k, (li, ri) => {
      const n = nameDe(li);
      const r = k.rechts[ri].text;
      const gleicherBuchstabe = r[0] === n[0] && n !== "b";
      if (gleicherBuchstabe) return { fehlercode: "kreuz-b-verwechselt", hinweis: "Der Buchstabe stimmt, aber das Zeichen nicht. Überlege, welches Zeichen die Endung dieses Namens anzeigt." };
      if (n === "b") return { fehlercode: "ton-verwechselt", hinweis: "Das erniedrigte h hat einen eigenen Namen, der nicht mit dem Buchstaben beginnt. Welcher Buchstabe wird erniedrigt?" };
      return { fehlercode: "ton-verwechselt", hinweis: "Der Buchstabe passt nicht zum Anfang des Namens. Lies den ersten Buchstaben und dann die Endung." };
    }),
    hinweise: Object.fromEntries(k.links.map((l, i) => [l.id, nameDe(i) === "b" ? "Dieser Name hat keine Endung und steht doch für einen Ton mit Zeichen. Welcher Buchstabe wird erniedrigt?" : "Trenne den Namen in Buchstabe und Endung. Welches Zeichen zeigt die Endung an?"])),
  };
}

const NOTEN_ZUORDNEN_ID = "mu6-noten-zuordnen";

function notenZuordnenAufgabe(seed: number, stufe: Level): AufgabeZ {
  const z = zufall(seed);
  const schl: Schluessel = stufe === 3 && z.next() < 0.5 ? "bass" : "violin";
  const pool = vorzeichenToene(stufe, schl);
  // vier Noten mit verschiedenen Buchstaben, bei Stufe 3 zwei mit Kreuz und zwei mit b
  const toene: Ton[] = [];
  for (const t of z.mischen(pool)) {
    if (toene.some((x) => x.stamm === t.stamm || positionVon(x, schl) === positionVon(t, schl))) continue;
    if (stufe === 3 && toene.filter((x) => x.vz === t.vz).length >= 2) continue;
    toene.push(t);
    if (toene.length === 4) break;
  }
  const paare: PaarEntwurf[] = toene.map((t) => ({
    links: { anzeige: { art: "noten", schluessel: schl, toene: [t] }, text: `Note ${lageText(positionVon(t, schl))} mit ${t.vz === 1 ? "Kreuz" : "b"}` },
    rechts: { anzeige: { art: "text", text: grundname(t.stamm, t.vz) }, text: grundname(t.stamm, t.vz) },
  }));
  // überzählig: Stufe 1 und 2 der Name mit Nachbarbuchstaben und gleichem Zeichen (dis neben fis, gis), Stufe 3 der Name mit dem anderen Zeichen (ges neben gis)
  const rechtsTexte = new Set(paare.map((p) => p.rechts.text));
  let extraText: string | undefined;
  for (const t of z.mischen(toene)) {
    const kandidaten: Ton[] =
      stufe === 3
        ? [{ ...t, vz: (t.vz === 1 ? -1 : 1) as Vorzeichen }]
        : [1, -1, 2, -2].map((sch) => ({ stamm: nachbarStamm(t.stamm, sch), oktave: t.oktave, vz: t.vz }));
    const passend = z.mischen(kandidaten).find((c) => aufSchwarz(c) && !rechtsTexte.has(grundname(c.stamm, c.vz)));
    if (passend) {
      extraText = grundname(passend.stamm, passend.vz);
      break;
    }
  }
  const extra = extraText ? { anzeige: { art: "text" as const, text: extraText }, text: extraText } : undefined;
  const k = bauePaare(z, paare, extra ? [extra] : []);
  const gleicheBuchstaben = (li: number, ri: number) => k.rechts[ri].text.startsWith(grundname(toene[li].stamm, 0)[0]);
  return {
    id: NOTEN_ZUORDNEN_ID,
    seed,
    format: "Z",
    ...kopf(VORZEICHEN),
    titel: "Noten und Namen zuordnen",
    auftrag: "Ordne jeder Note ihren Namen zu.",
    tipps: [
      `Lies bei jeder Note zuerst den Buchstaben. ${schl === "violin" ? "Der Violinschlüssel umkreist die 2. Linie: Dort steht g′." : "Die zwei Punkte des Bassschlüssels umkreisen die 4. Linie: Dort steht f."}`,
      "Das Zeichen vor der Note verändert den Namen: Ein Kreuz hängt -is an, ein b hängt -es oder -s an.",
      "Nimm zuerst die Noten, bei denen du sicher bist. Die übrigen Namen bleiben für den Rest.",
    ],
    erklaerung: `Jede Note hat einen Buchstaben und ein Zeichen. ${toene.map((t) => `${grundname(t.stamm, 0)} mit ${t.vz === 1 ? "Kreuz" : "b"} heißt ${grundname(t.stamm, t.vz)}`).join(", ")}.`,
    koepfe: ["Note", "Name"],
    ...k,
    falsch: falschPaare(k, (li, ri) => {
      if (!gleicheBuchstaben(li, ri)) return { fehlercode: "ton-verwechselt", hinweis: schl === "bass" ? "Dieser Name beginnt mit einem anderen Buchstaben. Zähle noch einmal von den zwei Punkten des Schlüssels aus." : "Dieser Name beginnt mit einem anderen Buchstaben. Zähle noch einmal vom Schlüssel aus." };
      const r = k.rechts[ri].text;
      return r === grundname(toene[li].stamm, 0)
        ? { fehlercode: "vorzeichen-uebersehen", hinweis: "Dieser Name gehört zu einer Note ohne Zeichen. Vor der Note steht aber ein Zeichen." }
        : { fehlercode: "kreuz-b-verwechselt", hinweis: "Der Buchstabe stimmt. Prüfe noch das Zeichen vor der Note." };
    }),
    hinweise: Object.fromEntries(
      k.links.map((l, i) => {
        const t = toene[i];
        const a = ANKER[schl];
        const d = positionVon(t, schl) - a.pos;
        const zaehl = d === 0 ? "Die Note steht auf der Linie, die der Schlüssel umkreist." : `Zähle von ${a.name} auf der ${a.linie} aus: ${schrittText(Math.abs(d), d > 0 ? "oben" : "unten")}.`;
        const regel = t.vz === 1 ? "Ein Kreuz hängt -is an den Buchstaben." : t.stamm === "h" ? "Das erniedrigte h hat einen eigenen Namen." : "Ein b hängt -es an den Buchstaben (bei e und a nur -s).";
        return [l.id, `${zaehl} ${regel}`];
      }),
    ),
  };
}

// ---------------------------------------------------------------- Zwei Namen für eine Taste

const ZWEI_NAMEN_ID = "mu6-zwei-namen";

function zweiNamenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  // Stufe 1: Note mit Kreuz, gesucht die Note mit b. Stufe 2: Note mit b, gesucht die mit Kreuz. Stufe 3: markierte Taste, gesucht eine Note (Kreuz oder b)
  const beideImSystem = (mm: number) => [1, -1].every((v) => { const p = positionVon(tonAusMidi(mm, v as Vorzeichen), "violin"); return p >= -2 && p <= 10; });
  const zeigeKreuzFest = stufe === 1 ? true : stufe === 2 ? false : undefined;
  const bildPos = (t: Ton) => positionVon(t, "violin");
  /** Stufe 1 und 2: die Note einen Schritt neben der gezeigten auf der anderen Seite als die Lösung, mit dem gesuchten Zeichen.
   *  Sie steht genauso nah an der gezeigten Note wie die Lösung, damit „nimm die Note direkt daneben“ nicht reicht. */
  const gegenseiteVon = (mm: number, kreuz: boolean): Ton => {
    const gz = tonAusMidi(mm, kreuz ? 1 : -1);
    const gs = tonAusMidi(mm, kreuz ? -1 : 1);
    return { ...tonAn(2 * bildPos(gz) - bildPos(gs), "violin"), vz: gs.vz };
  };
  const schwarz = zwischen(60, 83).filter((mm) => istSchwarz(mm) && beideImSystem(mm));
  const schwarzStart = zeigeKreuzFest === undefined ? schwarz : schwarz.filter((mm) => { const p = bildPos(gegenseiteVon(mm, zeigeKreuzFest)); return p >= -2 && p <= 10; });
  const m = z.pick(schwarzStart);
  const zeigeKreuz = zeigeKreuzFest ?? z.next() < 0.5;
  const gezeigt = tonAusMidi(m, zeigeKreuz ? 1 : -1);
  const gesucht = tonAusMidi(m, stufe === 3 ? (zeigeKreuz ? 1 : -1) : zeigeKreuz ? -1 : 1);
  const optVz = gesucht.vz;
  const gegenseite = stufe === 3 ? undefined : gegenseiteVon(m, zeigeKreuz);
  const inBereich = (mm: number) => {
    const t = tonAusMidi(mm, optVz);
    const p = bildPos(t);
    return p >= -2 && p <= 10;
  };
  const bild = (t: Ton): Pick<Option, "text" | "anzeige"> => ({ text: `Note ${lageText(bildPos(t))} mit ${t.vz === 1 ? "Kreuz" : "b"}`, anzeige: { art: "noten", schluessel: "violin", toene: [t] } });
  // Ablenker: andere schwarze Tasten. Kein Buchstabe darf die Lösung verraten: Die Oktave derselben Taste kommt nur in Stufe 3 vor,
  // und dann zusammen mit einem zweiten Paar (alle Buchstaben verschieden oder zwei Buchstaben je zweimal).
  const nachbarn = new Set<number>();
  for (const richtung of [1, -1]) {
    let n = m + richtung;
    while (n >= 60 && n <= 83 && !istSchwarz(n)) n += richtung;
    nachbarn.add(n);
  }
  const loesungBuchstabe = gesucht.stamm;
  const pool: Kandidat[] = [];
  for (const mm of schwarz) {
    if (mm === m || !inBereich(mm) || (gegenseite && mm === midi(gegenseite))) continue;
    const oktave = (mm - m) % 12 === 0;
    if (oktave && stufe !== 3) continue;
    const t = tonAusMidi(mm, optVz);
    // Stufe 1 und 2: der Buchstabe der gezeigten Note mit dem gesuchten Zeichen (Richtung verwechselt)
    const richtungFalsch = stufe !== 3 && t.stamm === gezeigt.stamm && t.oktave === gezeigt.oktave;
    pool.push({
      buchstabe: t.stamm,
      lage: bildPos(t),
      kosten: oktave ? 3 : nachbarn.has(mm) ? 0 : 2,
      opt: {
        ...bild(t),
        hinweis: oktave
          ? "Das ist dieselbe Taste in einer anderen Oktave. Vergleiche die Höhe im Notensystem."
          : richtungFalsch
            ? `Diese Note geht vom Buchstaben der gezeigten Note aus. Überlege, von welcher weißen Taste der Name mit ${optVz === 1 ? "Kreuz" : "b"} ausgeht.`
            : "Diese Note gehört zu einer anderen schwarzen Taste. Prüfe, zwischen welchen weißen Tasten die gemeinte Taste liegt.",
        fehlercode: oktave ? "oktave" : richtungFalsch ? "kreuz-b-verwechselt" : nachbarn.has(mm) ? "nachbartaste" : "taste-falsch",
      },
    });
  }
  // Stufe 1: ces oder fes (Buchstabe der gezeigten Note mit b) liegt auf einer weißen Taste und fehlt sonst im Pool
  if (stufe !== 3) {
    const t: Ton = { stamm: gezeigt.stamm, oktave: gezeigt.oktave, vz: optVz };
    const p = bildPos(t);
    if (!istSchwarz(midi(t)) && p >= -2 && p <= 10) {
      pool.push({
        buchstabe: t.stamm,
        lage: p,
        kosten: 1,
        opt: { ...bild(t), hinweis: `Diese Note geht vom Buchstaben der gezeigten Note aus. Überlege, von welcher weißen Taste der Name mit ${optVz === 1 ? "Kreuz" : "b"} ausgeht.`, fehlercode: "kreuz-b-verwechselt" },
      });
    }
  }
  const feste: Kandidat[] = gegenseite
    ? [
        {
          buchstabe: gegenseite.stamm,
          lage: bildPos(gegenseite),
          opt: {
            ...bild(gegenseite),
            hinweis: optVz === 1 ? "Mit Kreuz kommst du von diesem Buchstaben nicht auf die Taste der gezeigten Note. Ein Kreuz erhöht: Welche weiße Taste liegt links von dieser Taste?" : "Mit b kommst du von diesem Buchstaben nicht auf die Taste der gezeigten Note. Ein b erniedrigt: Welche weiße Taste liegt rechts von dieser Taste?",
            fehlercode: "kreuz-b-verwechselt",
          },
        },
      ]
    : [];
  const lageZiel = bildPos(gesucht);
  const falsche = ohneVerrat(z, loesungBuchstabe, feste, pool, 3, stufe === 3 ? 0.4 : 0, lagenBedingung(z, lageZiel, feste, pool, 3));
  const { optionen, richtig } = mischeOptionen(z, bild(gesucht), falsche);
  const gezeigtName = grundname(gezeigt.stamm, gezeigt.vz);
  const gesuchtName = grundname(gesucht.stamm, gesucht.vz);
  return {
    id: ZWEI_NAMEN_ID,
    seed,
    format: "S",
    ...kopf(VORZEICHEN),
    titel: "Zwei Namen für eine Taste",
    auftrag: stufe === 3 ? `Die markierte Taste hat zwei Namen. Welche Note mit ${optVz === 1 ? "Kreuz" : "b"} gehört dazu?` : `Welche Note mit ${optVz === 1 ? "Kreuz" : "b"} klingt genauso wie diese?`,
    tipps: [
      stufe === 3 ? "Suche die weißen Tasten links und rechts der markierten Taste. Wie heißen sie?" : `Lies den Namen der gezeigten Note und finde ihre Taste auf der Klaviatur. ${zeigeKreuz ? "Das Kreuz erhöht die weiße Taste links davon." : "Das b erniedrigt die weiße Taste rechts davon."}`,
      "Eine schwarze Taste hat zwei Namen: Mit Kreuz geht der Name von der weißen Taste links aus, mit b von der weißen Taste rechts.",
      `Gesucht ist ${optVz === 1 ? "der Name mit Kreuz" : "der Name mit b"}: Nimm ${optVz === 1 ? "die weiße Taste links" : "die weiße Taste rechts"} der schwarzen Taste und achte auf das Zeichen.`,
    ],
    erklaerung: stufe === 3 ? `Die markierte Taste heißt ${tonName(tonAusMidi(m, 1))} oder ${tonName(tonAusMidi(m, -1))}. Gesucht war ${tonName(gesucht)}.` : `${gezeigtName} und ${gesuchtName} sind dieselbe Taste: ${grundname(tonAusMidi(m, 1).stamm, 0)} erhöht oder ${grundname(tonAusMidi(m, -1).stamm, 0)} erniedrigt.`,
    reiz: stufe === 3 ? { art: "klaviatur", von: 60, bis: 83, markiert: [m], namen: cTasten(60, 83) } : { art: "noten", schluessel: "violin", toene: [gezeigt] },
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Melodie im Bassschlüssel tippen (Folge)

const BASS_FOLGE_ID = "mu6-bass-folge";
/** Anzahl der Töne und größter Schritt (in Positionen) je Stufe */
const FOLGE_PLAN: Record<Level, { n: number; schritt: number }> = { 1: { n: 3, schritt: 2 }, 2: { n: 4, schritt: 2 }, 3: { n: 5, schritt: 3 } };

function bassFolgeAufgabe(seed: number, stufe: Level): AufgabeK {
  const z = zufall(seed);
  const [pVon, pBis] = stufe === 1 ? [3, 9] : stufe === 2 ? [0, 8] : [-4, 12];
  const { n, schritt } = FOLGE_PLAN[stufe];
  // Folge: kleine Schritte, keine Position doppelt, höchstens ein Richtungswechsel (Stufe 1: nur eine Richtung)
  let positionen: number[] = [];
  for (let versuch = 0; versuch < 200; versuch++) {
    const start = z.int(pVon, pBis);
    const rs = [start];
    let richtung = z.pick([1, -1]);
    let wechsel = 0;
    let sprung = 0;
    for (let i = 1; i < n; i++) {
      if (stufe > 1 && i >= 2 && wechsel === 0 && z.next() < 0.4) {
        richtung = -richtung;
        wechsel++;
      }
      // singbar: meist Schritte zu Nachbarlinien, höchstens ein größerer Sprung (Stufe 3: bis zur Quarte)
      const gross = sprung === 0 && z.next() < 0.4;
      if (gross) sprung++;
      rs.push(rs[i - 1] + richtung * (gross ? z.int(2, schritt) : 1));
    }
    if (rs.every((q) => q >= pVon && q <= pBis) && new Set(rs).size === n) {
      positionen = rs;
      break;
    }
  }
  if (positionen.length === 0) positionen = Array.from({ length: n }, (_, i) => pVon + i);
  const toene = positionen.map(bassTon);
  const ziele = toene.map(midi);
  const [von, bis] = stufe === 1 ? [36, 47] : [36, 64];
  // Stufe 1: die Töne liegen alle in c bis h; sonst die ganze Klaviatur C bis e′
  const vonT = stufe === 1 ? Math.floor(Math.min(...ziele) / 12) * 12 : von;
  const bisT = stufe === 1 ? vonT + 11 : bis;
  return {
    id: BASS_FOLGE_ID,
    seed,
    format: "K",
    ...kopf(BASS),
    titel: "Eine Melodie im Bassschlüssel tippen",
    auftrag: "Tippe die Tasten für diese Melodie der Reihe nach.",
    tipps: [
      "Lies die Noten von links nach rechts und tippe die Tasten in dieser Reihenfolge. Jede Taste klingt.",
      "Der Bassschlüssel heißt auch F-Schlüssel: Seine zwei Punkte umkreisen die 4. Linie. Dort steht f. Zähle von dort zu jeder Note.",
      stufe === 1
        ? "Die Klaviatur zeigt eine Oktave von c bis h. Links neben der Zweiergruppe der schwarzen Tasten liegt c, links neben der Dreiergruppe liegt f."
        : "Achte auf die Oktave: Die Klaviatur beginnt links beim großen C. Großes C klingt eine Oktave tiefer als das kleine c.",
    ],
    erklaerung: `Die Melodie heißt ${toene.map((t) => tonName(t)).join(", ")}. Lies jede Note im Bassschlüssel einzeln und tippe die Tasten in dieser Reihenfolge.`,
    reiz: { art: "noten", schluessel: "bass", toene },
    von: vonT,
    bis: bisT,
    ziel: ziele[0],
    ziele,
    namen: orientierung(vonT, bisT, ziele),
    falsch: positionen.flatMap((q, schritt) =>
      violinTasten(q, vonT, bisT, [ziele[schritt]]).map((taste) => ({ taste, schritt, fehlercode: "violin-gelesen", hinweis: `So würdest du diese Note im Violinschlüssel lesen. ${VIOLIN_STATT_BASS}` })),
    ),
  };
}

// ---------------------------------------------------------------- Einträge

export const JG6_1_EINTRAEGE: Katalogeintrag[] = [
  eintrag(BASS, {
    id: "mu6-bass-notenname",
    format: "S",
    titel: "Notennamen im Bassschlüssel",
    beschreibung: "Notennamen im Bassschlüssel lesen.",
    stufen: { 1: "Töne im System von G bis a, nur der Buchstabe.", 2: "Auch Töne an Hilfslinien von E bis e′, nur der Buchstabe.", 3: "Töne von C bis e′ mit großen und kleinen Buchstaben und Oktavstrichen." },
    generator: bassNameAufgabe,
  }),
  eintrag(BASS, {
    id: "mu6-bass-note-setzen",
    format: "N",
    titel: "Noten im Bassschlüssel setzen",
    beschreibung: "Eine genannte Note selbst in ein Notensystem mit Bassschlüssel setzen.",
    stufen: { 1: "Töne im System von G bis a, nur der Buchstabe zählt.", 2: "Auch Töne an Hilfslinien von E bis e′, nur der Buchstabe zählt.", 3: "Töne von C bis e′, die Oktave muss stimmen." },
    generator: bassSetzenAufgabe,
  }),
  eintrag(BASS, {
    id: "mu6-schluessel-vergleich",
    format: "S",
    titel: "Violin- und Bassschlüssel",
    beschreibung: "Eine Note im Violinschlüssel im Bassschlüssel wiederfinden.",
    stufen: { 1: "Töne von a bis e′ im Violinschlüssel, gesucht im Bassschlüssel.", 2: "Töne von g bis f′, auch vom Bass- zum Violinschlüssel.", 3: "Töne von f bis g′ mit mehr Hilfslinien, in beide Richtungen." },
    generator: vergleichAufgabe,
  }),
  eintrag(BASS, {
    id: "mu6-bass-taste",
    format: "K",
    titel: "Taste zur Bassnote",
    beschreibung: "Zu einer Note im Bassschlüssel die passende Taste auf der Klaviatur tippen.",
    stufen: { 1: "Töne im System von G bis a, Klaviatur mit einer Oktave von c bis h.", 2: "Auch Hilfslinien, Klaviatur von C bis e′.", 3: "Töne von C bis e′, Klaviatur von C bis e′." },
    generator: bassTasteAufgabe,
  }),
  eintrag(VORZEICHEN, {
    id: "mu6-vorzeichen-name",
    format: "S",
    titel: "Noten mit Vorzeichen benennen",
    beschreibung: "Den Namen einer Note mit Kreuz oder b bestimmen.",
    stufen: { 1: "Noten mit Kreuz (cis, dis, fis, gis, ais), dazwischen Noten ohne Zeichen.", 2: "Noten mit b (des, es, ges, as, b), dazwischen Noten ohne Zeichen.", 3: "Kreuz, b und ohne Zeichen gemischt, im Violin- und im Bassschlüssel." },
    generator: vorzeichenNameAufgabe,
  }),
  eintrag(VORZEICHEN, {
    id: "mu6-vorzeichen-taste",
    format: "K",
    titel: "Taste zur Note mit Vorzeichen",
    beschreibung: "Zu einer Note mit Kreuz oder b die passende schwarze Taste tippen.",
    stufen: { 1: "Noten mit Kreuz, Klaviatur mit einer Oktave.", 2: "Noten mit b, Klaviatur mit zwei Oktaven.", 3: "Noten mit Kreuz oder b gemischt, zwei Oktaven." },
    generator: vorzeichenTasteAufgabe,
  }),
  eintrag(VORZEICHEN, {
    id: "mu6-vorzeichen-setzen",
    format: "N",
    titel: "Noten mit Vorzeichen setzen",
    beschreibung: "Eine Note mit Kreuz oder b ins Notensystem setzen.",
    stufen: { 1: "Noten mit Kreuz, nur der Name zählt.", 2: "Noten mit b, nur der Name zählt.", 3: "Noten mit Kreuz oder b im Violin- oder Bassschlüssel, die Oktave muss stimmen." },
    generator: vorzeichenSetzenAufgabe,
  }),
  eintrag(VORZEICHEN, {
    id: "mu6-schwarze-taste-name",
    format: "S",
    titel: "Schwarze Tasten benennen",
    beschreibung: "Schwarze Tasten mit Kreuz oder mit b benennen.",
    stufen: { 1: "Eine Oktave, gesucht ist der Name mit Kreuz.", 2: "Eine Oktave, gesucht ist der Name mit Kreuz oder mit b.", 3: "Zwei Oktaven, mit Oktavstrichen." },
    generator: schwarzeTasteAufgabe,
  }),
  eintrag(VORZEICHEN, {
    id: "mu6-vorzeichen-regeln",
    format: "S",
    titel: "Kreuz, b und Auflösungszeichen",
    beschreibung: "Was Kreuz, b und Auflösungszeichen bewirken und wie lange ein Vorzeichen gilt.",
    stufen: { 1: "Wirkung von Kreuz und b an einer Note, dazu das Auflösungszeichen.", 2: "Namen mit Kreuz und b bilden, Auflösungszeichen und Geltung bis zum Taktstrich." },
    generator: regelnAufgabe,
  }),
  eintrag(VORZEICHEN, {
    id: "mu6-zeichen-zuordnen",
    format: "Z",
    titel: "Zeichen und Namen zuordnen",
    beschreibung: "Zeichen und ihre Wirkung, Namen und Vorzeichen einander zuordnen.",
    stufen: { 1: "Kreuz, b und Auflösungszeichen ihrer Wirkung zuordnen.", 2: "Namen wie fis, des und g dem Zeichen vor der Note zuordnen.", 3: "Namen dem Buchstaben mit Zeichen zuordnen, auch den Namen b." },
    generator: zeichenZuordnenAufgabe,
  }),
  eintrag(VORZEICHEN, {
    id: "mu6-noten-zuordnen",
    format: "Z",
    titel: "Noten und Namen zuordnen",
    beschreibung: "Vier Noten mit Kreuz oder b ihren Namen zuordnen.",
    stufen: { 1: "Noten mit Kreuz im Violinschlüssel.", 2: "Noten mit b im Violinschlüssel.", 3: "Kreuz und b gemischt, im Violin- oder im Bassschlüssel." },
    generator: notenZuordnenAufgabe,
  }),
  eintrag(VORZEICHEN, {
    id: "mu6-zwei-namen",
    format: "S",
    titel: "Zwei Namen für eine Taste",
    beschreibung: "Dieselbe schwarze Taste mit Kreuz und mit b schreiben.",
    stufen: { 1: "Eine Note mit Kreuz: Welche Note mit b klingt genauso?", 2: "Eine Note mit b: Welche Note mit Kreuz klingt genauso?", 3: "Eine markierte Taste: Welche Note gehört dazu?" },
    generator: zweiNamenAufgabe,
  }),
  eintrag(BASS, {
    id: "mu6-bass-folge",
    format: "K",
    titel: "Eine Melodie im Bassschlüssel tippen",
    beschreibung: "Eine kurze Melodie im Bassschlüssel lesen und auf der Klaviatur nachspielen.",
    stufen: { 1: "Drei Töne in Schritten und kleinen Sprüngen, eine Oktave von c bis h.", 2: "Vier Töne im System, kleine Sprünge.", 3: "Fünf Töne mit Hilfslinien, größere Sprünge." },
    generator: bassFolgeAufgabe,
  }),
];
