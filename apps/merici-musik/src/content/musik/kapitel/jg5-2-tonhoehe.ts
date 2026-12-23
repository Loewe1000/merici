/**
 * Jahrgang 5, Kapitel 2 „Tonhöhe“: Notenlinien, Notennamen im Violinschlüssel, Klaviatur.
 * Stufen der Notennamen: 1 = e′ bis c″, 2 = c′ bis g″ (das ganze System), 3 = a bis c‴ mit Hilfslinien und Oktavstrichen.
 * Stufen der Notenlinien: 1 = Linie oder Zwischenraum, 2 = Nummer im System, 3 = auch Hilfslinien.
 */
import { diatonisch, gleich, grundname, istSchwarz, lageText, midi, STAEMME, tonAn, tonAusMidi, tonName, type Ton } from "@schule/noten/src/tonhoehe";
import type { Level } from "../../types";
import type { Anzeige, AufgabeK, AufgabeN, AufgabeS, AufgabeZ, FalschTaste, FalschTon, Option } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { bauePaare, type PaarEntwurf } from "../zuordnen-bau";
import { eintrag, kopf, mischeOptionen, orientierung } from "./hilfen";

const LINIEN = "jg5-2-1";
const NAMEN = "jg5-2-2";
const KLAVIATUR = "jg5-2-3";

/** Positionen im Violinschlüssel je Stufe (0 = unterste Linie e′; −2 = c′, 5 = c″, 9 = g″, −4 = a, 12 = c‴) */
const BEREICH: Record<Level, readonly [number, number]> = { 1: [-2, 5], 2: [-2, 9], 3: [-4, 12] };
/** Notennamen lesen: Stufe 1 bleibt im System (ohne c′ auf der Hilfslinie) */
const NAMEN_BEREICH: Record<Level, readonly [number, number]> = { 1: [0, 5], 2: [-2, 9], 3: [-4, 12] };

const zwischen = (von: number, bis: number) => Array.from({ length: bis - von + 1 }, (_, i) => von + i);
const tonBei = (pos: number): Ton => tonAn(pos, "violin");
/** Stufe 1 und 2: nur der Buchstabe; Stufe 3: voller Name mit Oktavstrichen */
const nameAuf = (t: Ton, stufe: Level) => (stufe === 3 ? tonName(t) : grundname(t.stamm, t.vz));
/** g auf der 2. Linie, in Stufe 3 mit Strich */
const gAnker = (stufe: Level) => (stufe === 3 ? "g′" : "g");
const schrittText = (n: number) => (n === 1 ? "ein Schritt" : `${n} Schritte`);
const istLinie = (p: number) => p % 2 === 0;
const aussen = (p: number) => p < 0 || p > 8;

/** Lage kurz, für Antwortknöpfe („3. Linie“, „2. Zwischenraum“) */
function kurzLage(p: number): string {
  if (p >= 0 && p <= 8) return istLinie(p) ? `${p / 2 + 1}. Linie` : `${(p + 1) / 2}. Zwischenraum`;
  if (p < 0) {
    if (istLinie(p)) return `${-p / 2}. Hilfslinie unten`;
    return p === -1 ? "Zwischenraum unter dem System" : `Zwischenraum unter ${(-p - 1) / 2}. Hilfslinie`;
  }
  if (istLinie(p)) return `${(p - 8) / 2}. Hilfslinie oben`;
  return p === 9 ? "Zwischenraum über dem System" : `Zwischenraum über ${(p - 9) / 2}. Hilfslinie`;
}

/** Lage im Auftrag („auf die 3. Linie“, „in den 2. Zwischenraum“) */
function auftragLage(p: number): string {
  if (p >= 0 && p <= 8) return istLinie(p) ? `auf die ${p / 2 + 1}. Linie` : `in den ${(p + 1) / 2}. Zwischenraum`;
  if (p < 0) {
    if (istLinie(p)) return `auf die ${-p / 2}. Hilfslinie unter dem System`;
    return p === -1 ? "in den Zwischenraum unter der 1. Linie" : `in den Zwischenraum unter der ${(-p - 1) / 2}. Hilfslinie`;
  }
  if (istLinie(p)) return `auf die ${(p - 8) / 2}. Hilfslinie über dem System`;
  return p === 9 ? "in den Zwischenraum über der 5. Linie" : `in den Zwischenraum über der ${(p - 9) / 2}. Hilfslinie`;
}

/** Erklärung der Lage; bei Hilfslinien mit dem Zählweg vom System aus */
function lageErklaerung(pos: number): string {
  const basis = `Die Note steht ${lageText(pos)}.`;
  if (!aussen(pos)) return `${basis} Man zählt von unten: Die unterste Linie ist die 1. Linie, darüber liegt der 1. Zwischenraum.`;
  return `${basis} Hilfslinien zählst du vom System aus nach außen: Die 1. Hilfslinie ${pos < 0 ? "unten ist die erste Zusatzlinie unter der 1. Linie" : "oben ist die erste Zusatzlinie über der 5. Linie"}, dazwischen liegt ein Zwischenraum.`;
}

const LINIE_PRUEFEN = "müsste eine Linie mitten durch den Notenkopf gehen. Prüfe, ob das hier so ist.";
const RAUM_PRUEFEN = "müsste der Notenkopf frei zwischen den Linien liegen, ohne dass eine Linie durch ihn geht. Prüfe, ob das hier so ist.";

/** Tipps für den Anker g auf der 2. Linie und die Schritte bis zur Note (Notennamen, Note setzen) */
function ankerTipp(pos: number, stufe: Level): string {
  if (pos === 2) return "Die Schnecke des Violinschlüssels umkreist diese Linie. Der Schlüssel heißt darum auch G-Schlüssel.";
  return `Der Violinschlüssel heißt auch G-Schlüssel: Seine Schnecke umkreist die 2. Linie. Dort steht ${gAnker(stufe)}.`;
}
function schritteTipp(pos: number, stufe: Level): string {
  if (pos === 2) return "Hier brauchst du nicht zu zählen: Die Schnecke des Schlüssels zeigt dir den Platz.";
  const n = Math.abs(pos - 2);
  const hoch = pos > 2;
  return `Von ${gAnker(stufe)} aus ${n === 1 ? "ist es" : "sind es"} ${schrittText(n)} nach ${hoch ? "oben" : "unten"}. Jeder Schritt führt einen Buchstaben der Reihe c, d, e, f, g, a, h ${hoch ? "vorwärts" : "rückwärts"}.`;
}
/**
 * Drei Ablenker für Namen mit Oktavstrichen, die weder an Zwillingen noch an Strichzahlen erratbar sind.
 * Zwillinge (gleicher Buchstabe, andere Oktave) kommen gar nicht (Hälfte), als Paar mit der Lösung, als Paar nur aus
 * Ablenkern (beide gleich oft) oder als zwei Paare. Jede Strichzahl steht mindestens zweimal da, auch die der Lösung.
 * `ton` liefert zu einer Stelle den Ton, `zwilling` die Stellen eine Oktave darüber und darunter, `extra` weitere Bedingungen.
 */
function ablenkerAusgewogen(
  z: Zufall,
  ziel: number,
  nahe: readonly number[],
  ton: (x: number) => Ton,
  zwilling: (x: number) => number[],
  extra: (wahl: readonly number[]) => boolean = () => true,
): number[] {
  const stamm = (x: number) => ton(x).stamm;
  const r = z.next();
  const modi = r < 0.5 ? [0] : r < 2 / 3 ? [1, 0] : r < 5 / 6 ? [2, 0] : [3, 0];
  const ok = (wahl: readonly number[], streng: boolean) => {
    if (wahl.length !== 3 || new Set(wahl).size !== 3 || wahl.includes(ziel)) return false;
    const zahl = new Map<number, number>();
    for (const x of [ziel, ...wahl]) zahl.set(ton(x).oktave, (zahl.get(ton(x).oktave) ?? 0) + 1);
    return (streng ? [...zahl.values()].every((n) => n >= 2) : zahl.get(ton(ziel).oktave)! >= 2) && extra(wahl);
  };
  // füllt mit Stellen auf, deren Buchstabe noch nicht vorkommt (so entstehen keine weiteren Zwillinge)
  const auffuellen = (wahl: number[]) => {
    const st = new Set([ziel, ...wahl].map(stamm));
    for (const q of z.mischen(nahe)) {
      if (wahl.length === 3) break;
      if (st.has(stamm(q))) continue;
      st.add(stamm(q));
      wahl.push(q);
    }
    return wahl;
  };
  for (const streng of [true, false]) {
    for (const modus of modi) {
      for (let v = 0; v < 300; v++) {
        const wahl: number[] = [];
        if (modus === 1 || modus === 3) {
          const tw = zwilling(ziel);
          if (!tw.length) break;
          wahl.push(z.pick(tw));
        }
        if (modus === 2 || modus === 3) {
          const q = z.pick(nahe);
          const tw = zwilling(q);
          if (stamm(q) === stamm(ziel) || !tw.length) continue;
          wahl.push(q, z.pick(tw));
        }
        if (ok(auffuellen(wahl), streng)) return wahl;
      }
    }
  }
  return auffuellen([]);
}

const STRICHE_TIPP ="Ohne Strich liegt der Ton unter c′, von c′ bis h′ hat er einen Strich, von c″ bis h″ zwei, c‴ hat drei.";

// ---------------------------------------------------------------- 2.1 Notenlinien

const LAGE_ID = "mu5-linie-zwischenraum";

function lageAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const [von, bis] = stufe === 3 ? [-3, 11] : [0, 8];
  const linie = z.next() < 0.5;
  const pool = zwischen(von, bis).filter((p) => istLinie(p) === linie);
  // Stufe 3: meist außerhalb des Systems
  const draussen = stufe === 3 && z.next() < 0.65;
  const pos = z.pick(pool.filter((p) => aussen(p) === draussen));
  const reiz: Anzeige = { art: "noten", schluessel: "violin", toene: [tonBei(pos)] };

  // Stufe 1, jede zweite Aufgabe: drei Noten, genau eine davon auf einer Linie (oder in einem Zwischenraum)
  if (stufe === 1 && z.next() < 0.5) {
    const andere = z.mischen(zwischen(von, bis).filter((p) => istLinie(p) !== linie)).slice(0, 2);
    const ps = z.mischen([pos, ...andere]);
    const optionen: Option[] = ps.map((p, i) =>
      p === pos
        ? { id: `o${i}`, text: `die ${i + 1}. Note` }
        : {
            id: `o${i}`,
            text: `die ${i + 1}. Note`,
            hinweis: `Bei einer Note ${linie ? "auf einer Linie" : "im Zwischenraum"} ${(linie ? LINIE_PRUEFEN : RAUM_PRUEFEN).replace("das hier", `das bei der ${i + 1}. Note`)}`,
            fehlercode: "linie-zwischenraum",
          },
    );
    return {
      id: LAGE_ID,
      seed,
      format: "S",
      ...kopf(LINIEN),
      titel: "Linie oder Zwischenraum?",
      auftrag: linie ? "Welche Note steht auf einer Linie?" : "Welche Note steht in einem Zwischenraum?",
      tipps: [
        "Schau dir die Noten nacheinander an und prüfe bei jeder, ob eine Linie mitten durch den Notenkopf geht.",
        "Geht eine Linie durch, steht die Note auf einer Linie. Liegt der Kopf frei zwischen zwei Linien, steht sie in einem Zwischenraum.",
        "Die Linien sind die fünf langen Striche. Die Zwischenräume sind die Lücken dazwischen.",
      ],
      erklaerung: `Bei der ${ps.indexOf(pos) + 1}. Note ${linie ? "geht eine Linie mitten durch den Notenkopf. Sie steht auf einer Linie." : "liegt der Notenkopf frei zwischen zwei Linien. Sie steht in einem Zwischenraum."} Bei den anderen Noten ist es umgekehrt.`,
      reiz: { art: "noten", schluessel: "violin", toene: ps.map(tonBei), beschriftung: ps.map((_, i) => String(i + 1)) },
      optionen,
      richtig: `o${ps.indexOf(pos)}`,
    };
  }

  if (stufe === 1) {
    const { optionen, richtig } = mischeOptionen(
      z,
      { text: linie ? "Linie" : "Zwischenraum" },
      [
        {
          text: linie ? "Zwischenraum" : "Linie",
          hinweis: linie ? `Bei einem Zwischenraum ${RAUM_PRUEFEN}` : `Bei einer Linie ${LINIE_PRUEFEN}`,
          fehlercode: "linie-zwischenraum",
        },
      ],
    );
    return {
      id: LAGE_ID,
      seed,
      format: "S",
      ...kopf(LINIEN),
      titel: "Linie oder Zwischenraum?",
      auftrag: "Steht die Note auf einer Linie oder in einem Zwischenraum?",
      tipps: [
        "Schau, ob eine Linie mitten durch den Notenkopf geht.",
        "Geht eine Linie durch, steht die Note auf einer Linie. Liegt der Kopf frei zwischen zwei Linien, steht sie in einem Zwischenraum.",
        "Die Linien sind die fünf langen Striche. Die Zwischenräume sind die Lücken dazwischen.",
      ],
      erklaerung: linie ? "Eine Linie geht mitten durch den Notenkopf. Die Note steht auf einer Linie." : "Der Notenkopf liegt frei zwischen zwei Linien. Die Note steht in einem Zwischenraum.",
      reiz,
      optionen,
      richtig,
    };
  }

  // Drei Ablenker: zufällig zwei der anderen Art und einer derselben Art oder umgekehrt, damit die Mehrheit nichts verrät.
  // Steht nur ein Ablenker derselben Art dabei, bestätigt sein Hinweis die Art nicht (sonst bliebe nur die Lösung übrig).
  const imBereich = (ps: number[]) => z.mischen(ps.filter((p) => p >= von && p <= bis));
  const andereKandidaten = imBereich([pos - 1, pos + 1, pos - 3, pos + 3]);
  const gleicheKandidaten = imBereich([pos - 2, pos + 2, pos - 4, pos + 4]);
  const zweiGleiche = gleicheKandidaten.length >= 2 && (andereKandidaten.length < 2 || z.next() < 0.5);
  const gleicheArt = gleicheKandidaten.slice(0, zweiGleiche ? 2 : 1);
  const andereArt = andereKandidaten.slice(0, 3 - gleicheArt.length);
  const nummer = istLinie(pos) ? "Linien" : "Zwischenräume";
  const falsche: Omit<Option, "id">[] = [...andereArt, ...gleicheArt].map((p) =>
    Math.abs(p - pos) % 2 === 1
      ? { text: kurzLage(p), hinweis: `Bei „${kurzLage(p)}“ ${istLinie(p) ? LINIE_PRUEFEN : RAUM_PRUEFEN}`, fehlercode: "linie-zwischenraum" }
      : {
          text: kurzLage(p),
          hinweis: !zweiGleiche
            ? aussen(p) || aussen(pos)
              ? "Zähle noch einmal: im System von unten, Hilfslinien vom System aus nach außen. Linien und Zwischenräume wechseln sich dabei ab."
              : "Zähle noch einmal von unten: 1. Linie, 1. Zwischenraum, 2. Linie und so weiter."
            : `${istLinie(p) ? "Eine Linie stimmt, aber nicht diese." : "Ein Zwischenraum stimmt, aber nicht dieser."} ${
                aussen(p) !== aussen(pos)
                  ? `Prüfe, ob die Note ${istLinie(p) ? "auf einer der fünf Linien des Systems oder auf einer Hilfslinie" : "zwischen den fünf Linien des Systems oder außerhalb"} steht.`
                  : aussen(pos)
                    ? "Zähle vom System aus nach außen und prüfe, wie viele Hilfslinien zwischen dem System und der Note liegen."
                    : `Zähle die ${nummer} noch einmal von unten${istLinie(p) ? ": 1. Linie, 2. Linie, …" : ": Der 1. liegt zwischen der 1. und 2. Linie."}`
              }`,
          fehlercode: "falsch-gezaehlt",
        },
  );
  const { optionen, richtig } = mischeOptionen(z, { text: kurzLage(pos) }, falsche);
  return {
    id: LAGE_ID,
    seed,
    format: "S",
    ...kopf(LINIEN),
    titel: "Linie oder Zwischenraum?",
    auftrag: "Wo steht die Note?",
    tipps: [
      "Linien und Zwischenräume zählt man immer von unten.",
      stufe === 3 && aussen(pos)
        ? "Hilfslinien sind kurze Zusatzlinien über und unter dem System. Man zählt sie vom System aus nach außen."
        : "Lege den Finger auf die unterste Linie und zähle nach oben: 1. Linie, 1. Zwischenraum, 2. Linie und so weiter.",
      "Prüfe zuerst, ob eine Linie durch den Notenkopf geht. Dann musst du nur noch Linien oder nur noch Zwischenräume zählen.",
    ],
    erklaerung: lageErklaerung(pos),
    reiz,
    optionen,
    richtig,
  };
}

const POSITION_ID = "mu5-note-auf-position";

/** Setze-Aufgabe mit Lage statt Name: falsche Positionen bekommen einen Hinweis, der die gewählte Lage nennt */
function positionFalsch(ziel: number, von: number, bis: number, stufe: Level): FalschTon[] {
  return zwischen(von, bis)
    .filter((q) => q !== ziel)
    .map((q) =>
      istLinie(q) !== istLinie(ziel)
        ? {
            ton: tonBei(q),
            fehlercode: "linie-zwischenraum",
            hinweis: `Deine Note steht ${lageText(q)}. Gesucht ist ${istLinie(ziel) ? "eine Note auf einer Linie: Eine Linie geht mitten durch den Notenkopf" : "eine Note im Zwischenraum: Der Notenkopf liegt frei zwischen zwei Linien"}.`,
          }
        : {
            ton: tonBei(q),
            fehlercode: "falsch-gezaehlt",
            hinweis: `Deine Note steht ${lageText(q)}, ${istLinie(q) ? "eine Linie" : "ein Zwischenraum"} ist also richtig. ${
              stufe === 2 && (aussen(q) || aussen(ziel)) ? "Zähle noch einmal, Hilfslinien vom System aus nach außen." : `Zähle die ${istLinie(q) ? "Linien" : "Zwischenräume"} noch einmal von unten.`
            }`,
          },
    );
}

function positionAufgabe(seed: number, stufe: Level): AufgabeN {
  const z = zufall(seed);
  const [von, bis] = stufe === 1 ? [0, 8] : [-3, 11];
  const linie = z.next() < 0.5;
  const draussen = stufe === 2 && z.next() < 0.6;
  const pos = z.pick(zwischen(von, bis).filter((p) => istLinie(p) === linie && aussen(p) === draussen));
  return {
    id: POSITION_ID,
    seed,
    format: "N",
    ...kopf(LINIEN),
    titel: "Note nach Lage setzen",
    auftrag: `Setze eine Note ${auftragLage(pos)}.`,
    tipps: [
      "Linien und Zwischenräume zählt man immer von unten.",
      stufe === 2 && aussen(pos)
        ? "Hilfslinien sind kurze Zusatzlinien über und unter dem System. Man zählt sie vom System aus nach außen."
        : "Lege den Finger auf die unterste Linie und zähle nach oben: 1. Linie, 1. Zwischenraum, 2. Linie und so weiter.",
      linie ? "Bei einer Note auf einer Linie geht die Linie mitten durch den Notenkopf." : "Eine Note im Zwischenraum liegt frei zwischen zwei Linien.",
    ],
    erklaerung: lageErklaerung(pos),
    schluessel: "violin",
    ziel: tonBei(pos),
    falsch: positionFalsch(pos, -5, 13, stufe),
  };
}

const HOEHE_ID = "mu5-hoeher-tiefer";

/** Verschiedene Positionen im Fenster, nach Abstand sortiert mindestens `abstandMin` auseinander, in zufälliger Reihenfolge */
function verteile(z: Zufall, anzahl: number, von: number, bis: number, abstandMin: number, oktavPaar: boolean, aussenNoetig: boolean): number[] {
  for (let v = 0; v < 600; v++) {
    const ps: number[] = [];
    if (oktavPaar) {
      const tief = z.int(von, bis - 7);
      ps.push(tief, tief + 7);
    }
    while (ps.length < anzahl) ps.push(z.int(von, bis));
    const s = [...ps].sort((a, b) => a - b);
    if (aussenNoetig && !ps.some(aussen)) continue;
    if (s.every((p, i) => i === 0 || p - s[i - 1] >= abstandMin)) return z.mischen(ps);
  }
  return z.mischen(Array.from({ length: anzahl }, (_, i) => von + i * 2));
}

function hoeheAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const anzahl = stufe === 1 ? 2 : stufe === 2 ? 3 : 4;
  // Stufe 1: zwei Noten im System, weit auseinander. Stufe 2: drei Noten mit Abstand. Stufe 3: vier Noten dicht beieinander (höchstens 9 Schritte), mit Hilfslinien
  const [von, bis] = stufe === 1 ? [0, 8] : stufe === 2 ? [-1, 9] : (() => { const w = z.int(-4, 3); return [w, w + 9] as const; })();
  const abstandMin = stufe === 1 ? 5 : stufe === 2 ? 3 : 1;
  // Stufe 3: oft derselbe Buchstabe in zwei Oktaven (nur die Stelle im System zählt)
  const positionen = verteile(z, anzahl, von, bis, abstandMin, stufe === 3 && z.next() < 0.6, stufe === 3);
  const hoch = z.next() < 0.5;
  const ziel = hoch ? Math.max(...positionen) : Math.min(...positionen);
  const wort = anzahl === 2 ? (hoch ? "höher" : "tiefer") : hoch ? "am höchsten" : "am tiefsten";
  const optionen: Option[] = positionen.map((p, i) => {
    if (p === ziel) return { id: `o${i}`, text: `die ${i + 1}. Note` };
    // nennt nur den Denkfehler und die Prüfregel, nie eine andere Note als Vergleich (die könnte die Lösung sein)
    return {
      id: `o${i}`,
      text: `die ${i + 1}. Note`,
      hinweis:
        anzahl === 2
          ? "Je weiter oben eine Note steht, desto höher klingt sie. Vergleiche die Höhe der Notenköpfe, nicht ihre Reihenfolge."
          : hoch
            ? "Über dieser Note steht noch eine andere. Vergleiche die Höhe der Notenköpfe und suche die Note, über der keine andere steht."
            : "Unter dieser Note steht noch eine andere. Vergleiche die Höhe der Notenköpfe und suche die Note, unter der keine andere steht.",
      fehlercode: "hoch-tief",
    };
  });
  return {
    id: HOEHE_ID,
    seed,
    format: "S",
    ...kopf(LINIEN),
    titel: "Höher oder tiefer?",
    auftrag: `Welche Note klingt ${wort}?`,
    tipps: [
      "Im Notensystem gilt: oben = hoch, unten = tief.",
      stufe === 3 ? (positionen.some((p) => p <= -2 || p >= 10) ? "Entscheidend ist nur, wie weit oben der Notenkopf steht. Auch Noten an Hilfslinien zählen mit." : "Entscheidend ist nur, wie weit oben der Notenkopf steht, nicht welchen Namen die Note hat.") : "Vergleiche, wie weit oben die Notenköpfe stehen, nicht wie groß sie sind.",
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

/** Anker für die Zählhinweise: g auf der 2. Linie, außer die Note ist selbst g (dann c im 3. Zwischenraum) */
const zaehlAnker = (pos: number, stufe: Level) => (pos === 2 ? `${stufe === 3 ? "c″" : "c"} im 3. Zwischenraum` : `${gAnker(stufe)} auf der 2. Linie`);

function nameFalsch(pos: number, p: number, stufe: Level): Omit<Option, "id"> {
  const text = nameAuf(tonBei(p), stufe);
  const d = Math.abs(p - pos);
  const g = zaehlAnker(pos, stufe);
  // Oktavzwilling und ferne Ablenker bekommen auf Stufe 3 denselben Text, sonst bestätigt der Hinweis den Buchstaben
  const fern = `Die Note heißt nicht ${text}. Zähle von ${g} aus Linie für Linie und Zwischenraum für Zwischenraum weiter${stufe === 3 ? " und achte auch darauf, wie viele Striche der Name dort hat" : ", mit der Reihe c, d, e, f, g, a, h"}.`;
  if (d === 7) return { text, hinweis: fern, fehlercode: "oktave" };
  if (d === 1) return { text, hinweis: `Die Note heißt nicht ${text}. Zähle von ${g} noch einmal Schritt für Schritt, von einer Linie zum nächsten Zwischenraum geht es genau einen Buchstaben weiter.`, fehlercode: "nachbarton" };
  if (d === 2) return { text, hinweis: `Die Note heißt nicht ${text}. Beim Zählen ist etwas verrutscht, starte bei ${g} und gehe Linie, Zwischenraum, Linie im Wechsel weiter.`, fehlercode: "linie-verrutscht" };
  return { text, hinweis: fern, fehlercode: "ton-verwechselt" };
}

/** Tipp 3: die Reihe, in der die Note liegt (nie beide Reihen) */
function reiheTipp(pos: number, stufe: Level): string {
  if (stufe === 3) return STRICHE_TIPP;
  if (pos >= 0 && pos <= 8 && istLinie(pos)) return `Die Linien von unten heißen ${zwischen(0, 4).map((i) => tonBei(i * 2).stamm).join(", ")}.`;
  if (pos >= 1 && pos <= 7) return `Die Zwischenräume von unten heißen ${zwischen(0, 3).map((i) => tonBei(i * 2 + 1).stamm).join(", ")}.`;
  return "Außerhalb des Systems geht es mit den Hilfslinien weiter: Auf eine Linie folgt ein Zwischenraum, auf einen Zwischenraum eine Linie.";
}

function nameAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const [von, bis] = NAMEN_BEREICH[stufe];
  const pos = z.int(von, bis);
  const ton = tonBei(pos);
  const falsche: Omit<Option, "id">[] = [];
  if (stufe === 3) {
    // Stufe 3: Zwillinge und Strichzahlen verraten nichts (siehe ablenkerAusgewogen); Ablenker auch g unter a und d‴ über c‴
    const [unten, oben] = [von - 1, bis + 1];
    const nahe = [pos + 1, pos - 1, pos + 2, pos - 2, pos + 3, pos - 3].filter((q) => q >= unten && q <= oben);
    const zwilling = (x: number) => [x + 7, x - 7].filter((q) => q >= unten && q <= oben);
    for (const p of ablenkerAusgewogen(z, pos, nahe, tonBei, zwilling)) falsche.push(nameFalsch(pos, p, stufe));
  } else {
    const gesehen = new Set<string>([ton.stamm]);
    for (const p of z.mischen([pos + 1, pos - 1, pos + 2, pos - 2, pos + 3, pos - 3].filter((q) => q >= von && q <= bis))) {
      const t = tonBei(p);
      if (gesehen.has(t.stamm)) continue;
      gesehen.add(t.stamm);
      falsche.push(nameFalsch(pos, p, stufe));
      if (falsche.length === 3) break;
    }
  }
  const { optionen, richtig } = mischeOptionen(z, { text: nameAuf(ton, stufe) }, falsche);
  return {
    id: NAME_ID,
    seed,
    format: "S",
    ...kopf(NAMEN),
    titel: "Notennamen lesen",
    auftrag: stufe === 3 ? "Wie heißt die Note? Achte auf die Oktavstriche." : "Wie heißt die Note?",
    tipps: [ankerTipp(pos, stufe), schritteTipp(pos, stufe), reiheTipp(pos, stufe)],
    erklaerung: `Die Note steht ${lageText(pos)}. ${stufe === 3 ? `Sie heißt ${tonName(ton)}.` : `Sie heißt ${grundname(ton.stamm, 0)}.`}`,
    reiz: { art: "noten", schluessel: "violin", toene: [ton] },
    optionen,
    richtig,
  };
}

const SETZEN_ID = "mu5-note-setzen";

/**
 * Rückmeldung für jede falsche Note: nennt, was gesetzt wurde und was gesucht ist (der Auftrag nennt den Namen), und gibt einen
 * Zählschritt von einem Anker aus, der nie der gesuchte Buchstabe ist.
 */
function setzenFalsch(ziel: Ton, nurName: boolean): FalschTon[] {
  const anker = ziel.stamm !== "g" ? { name: nurName ? "g" : "g′", wo: "auf der 2. Linie" } : { name: nurName ? "e" : "e′", wo: "auf der 1. Linie" };
  const text = (t: Ton) => (nurName ? `ein ${grundname(t.stamm, t.vz)}` : tonName(t));
  const kandidaten: Ton[] = nurName
    ? (["c", "d", "e", "f", "g", "a", "h"] as const).filter((s) => s !== ziel.stamm).map((s) => ({ stamm: s, oktave: 4, vz: 0 }))
    : zwischen(-4, 12).map(tonBei).filter((t) => !gleich(t, ziel));
  const oktavHinweis = ziel.oktave >= 4 ? `Die Striche an ${tonName(ziel)} verraten die Oktave: Je mehr Striche, desto höher.` : `Ein Buchstabe ohne Strich wie ${tonName(ziel)} steht tiefer als c′.`;
  return kandidaten.map((t): FalschTon => {
    let d = diatonisch(t) - diatonisch(ziel);
    if (nurName) {
      d = ((d % 7) + 7) % 7;
      if (d > 3) d -= 7;
    }
    const vor = `Deine Note ist ${text(t)}, gesucht ist ${text(ziel)}.`;
    if (!nurName && t.stamm === ziel.stamm) {
      return { ton: t, fehlercode: "oktave", hinweis: `${vor} ${oktavHinweis}` };
    }
    if (Math.abs(d) === 1) return { ton: t, fehlercode: "eine-stufe", hinweis: `Knapp daneben: ${vor} Zähle noch einmal von ${anker.name} ${anker.wo} aus und nimm Linien und Zwischenräume mit.` };
    if (Math.abs(d) === 2) return { ton: t, fehlercode: "zwei-stufen", hinweis: `${vor} Linie und Zwischenraum wechseln sich ab: Zähle beide mit, von ${anker.name} ${anker.wo} aus.` };
    return {
      ton: t,
      fehlercode: "ton-falsch",
      hinweis: nurName
        ? `${vor} Starte bei ${anker.name} ${anker.wo} und zähle Linie, Zwischenraum, Linie, … bis zum gesuchten Buchstaben.`
        : `Deine Note ${tonName(t)} liegt deutlich zu weit ${d > 0 ? "oben" : "unten"}. Starte bei ${anker.name} ${anker.wo} und zähle Linie, Zwischenraum, Linie, … bis zum gesuchten Buchstaben.`,
    };
  });
}

function setzenAufgabe(seed: number, stufe: Level): AufgabeN {
  const z = zufall(seed);
  const [von, bis] = BEREICH[stufe];
  const pos = z.int(von, bis);
  const ton = tonBei(pos);
  const nurName = stufe === 1;
  const tippStufe: Level = nurName ? 1 : 3;
  return {
    id: SETZEN_ID,
    seed,
    format: "N",
    ...kopf(NAMEN),
    titel: "Setze die Note",
    auftrag: nurName ? `Setze ein ${grundname(ton.stamm, 0)} ins Notensystem, an irgendeiner Stelle.` : `Setze die Note ${tonName(ton)} ins Notensystem.`,
    tipps: [
      ankerTipp(pos, tippStufe),
      schritteTipp(pos, tippStufe),
      nurName ? "Zähle von g auf der 2. Linie aus in der Reihe der Töne weiter: g, a, h, c, d, … oder rückwärts: g, f, e, d, c." : STRICHE_TIPP,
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
    falsch: setzenFalsch(ton, nurName),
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

const NOTENWORT_ID = "mu5-notenwoerter";
/** Wörter nur aus den Tonnamen a, c, d, e, f, g, h */
const WOERTER: Record<Level, readonly string[]> = {
  1: ["ACH", "AHA", "EHE", "GEH", "GAG", "ADE", "FEE"],
  2: ["DACH", "FACH", "CAFE", "CHEF", "GAGE", "HEGE", "FADE", "EGGE", "AFFE", "HEFE"],
  3: ["DACH", "FACH", "CAFE", "CHEF", "GAGE", "HEGE", "FADE", "EGGE", "AFFE", "HEFE", "FEHDE", "GEHEGE", "GAFFE"],
};

/** Wie oft jede Zeile Stelle für Stelle mit den anderen übereinstimmt; die Zeile mit der höchsten Summe ist die „Mehrheitszeile“ */
function mehrheitsPunkte(zeilen: readonly (readonly number[])[]): number[] {
  return zeilen.map((r) => r.reduce((summe, p, i) => summe + zeilen.filter((q) => q[i] === p).length, 0));
}

function notenwortAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const [von, bis] = stufe === 1 ? [0, 9] : stufe === 2 ? [-2, 9] : [-4, 12];
  const wort = z.pick(WOERTER[stufe]);
  const buchstaben = [...wort.toLowerCase()];
  const positionen = buchstaben.map((b) => z.pick(zwischen(von, bis).filter((p) => tonBei(p).stamm === b)));
  const schluessel = (ps: readonly number[]) => ps.join(",");
  // drei Ablenker mit je einer oder zwei verschobenen Noten; keine Zeile darf die Lösung durch Mehrheit an jeder Stelle verraten
  const baue = (): (readonly number[])[] => {
    const aus: (readonly number[])[] = [];
    for (let v = 0; v < 60 && aus.length < 3; v++) {
      const anzahlAenderungen = z.next() < 0.5 ? 1 : 2;
      const stellen = z.auswahl(zwischen(0, buchstaben.length - 1), anzahlAenderungen);
      const ps = positionen.map((p, k) => {
        if (!stellen.includes(k)) return p;
        const moeglich = [-2, -1, 1, 2].map((d) => p + d).filter((q) => q >= von && q <= bis);
        return z.pick(moeglich);
      });
      if (schluessel(ps) === schluessel(positionen) || aus.some((q) => schluessel(q) === schluessel(ps))) continue;
      aus.push(ps);
    }
    return aus;
  };
  let ablenker = baue();
  for (let v = 0; v < 300; v++) {
    const kandidat = baue();
    if (kandidat.length < 3) continue;
    ablenker = kandidat;
    const punkte = mehrheitsPunkte([positionen, ...kandidat]);
    if (punkte[0] <= Math.max(...punkte.slice(1))) break;
  }
  const bild = (ps: readonly number[]): Anzeige => ({ art: "noten", schluessel: "violin", toene: ps.map(tonBei) });
  const alle = z.mischen([
    { ps: positionen, hinweis: undefined as string | undefined, fehlercode: undefined as string | undefined },
    ...ablenker.map((ps) => {
      const i = ps.findIndex((q, k) => q !== positionen[k]);
      const neu = tonBei(ps[i]).stamm;
      return {
        ps,
        hinweis: `In dieser Zeile ist die ${i + 1}. Note ein ${neu}, im Wort steht dort ein ${buchstaben[i]}. Lies die Noten noch einmal einzeln.`,
        fehlercode: Math.abs(ps[i] - positionen[i]) === 1 ? "nachbarton" : "linie-verrutscht",
      };
    }),
  ]);
  const optionen: Option[] = alle.map((a, i) => ({
    id: `o${i}`,
    text: `Notenzeile ${i + 1}`,
    anzeige: bild(a.ps),
    ...(a.hinweis ? { hinweis: a.hinweis, fehlercode: a.fehlercode } : {}),
  }));
  return {
    id: NOTENWORT_ID,
    seed,
    format: "S",
    ...kopf(NAMEN),
    titel: "Notenwörter",
    auftrag: "Jede Note ergibt einen Buchstaben. Welche Notenzeile zeigt dieses Wort?",
    tipps: [
      "Lies jede Note einzeln und schreibe ihren Buchstaben auf.",
      `Das Wort beginnt mit ${wort[0]}: Welche Zeile fängt mit der Note ${buchstaben[0]} an?`,
      "Lies eine Zeile von links nach rechts und vergleiche die Buchstaben mit dem Wort.",
    ],
    erklaerung: `Die Noten heißen ${buchstaben.join(", ")}. Zusammen ergeben sie das Wort ${wort}.`,
    reiz: { art: "text", text: wort },
    optionen,
    richtig: `o${alle.findIndex((a) => !a.hinweis)}`,
  };
}

const NOTEN_ZUORDNEN_ID = "mu5-noten-zuordnen";

function notenZuordnenAufgabe(seed: number, stufe: Level): AufgabeZ {
  const z = zufall(seed);
  const [von, bis] = NAMEN_BEREICH[stufe === 1 ? 1 : stufe];
  const anzahl = stufe === 1 ? 3 : 4;
  // Stufe 1 und 2: jeder Buchstabe nur einmal (die rechten Karten wären sonst gleich); Stufe 3: auch c′ und c″ zusammen
  const positionen: number[] = [];
  for (const p of z.mischen(zwischen(von, bis))) {
    if (positionen.length === anzahl) break;
    if (stufe !== 3 && positionen.some((q) => tonBei(q).stamm === tonBei(p).stamm)) continue;
    positionen.push(p);
  }
  const name = (p: number) => nameAuf(tonBei(p), stufe);
  const ueberzaehlig = stufe === 1 ? [] : (() => {
    const frei = z.mischen(zwischen(von, bis)).filter((p) => !positionen.includes(p) && !positionen.some((q) => name(q) === name(p)));
    return frei.length ? [{ anzeige: { art: "text", text: name(frei[0]) } as const, text: name(frei[0]) }] : [];
  })();
  const paare: PaarEntwurf[] = positionen.map((p) => ({
    links: { anzeige: { art: "noten", schluessel: "violin", toene: [tonBei(p)] }, text: `Note ${lageText(p)}` },
    rechts: { anzeige: { art: "text", text: name(p) }, text: name(p) },
  }));
  const karten = bauePaare(z, paare, ueberzaehlig);
  const hinweise = Object.fromEntries(
    karten.links.map((k, i) => [
      k.id,
      positionen[i] === 2
        ? "Dieser Name stimmt nicht. Die Schnecke des Violinschlüssels umkreist diese Linie."
        : `Dieser Name stimmt nicht. Starte an der Linie, die die Schnecke des Violinschlüssels umkreist, und zähle Schritt für Schritt ${positionen[i] > 2 ? "aufwärts" : "abwärts"} bis zur Note ${lageText(positionen[i])}.`,
    ]),
  );
  return {
    id: NOTEN_ZUORDNEN_ID,
    seed,
    format: "Z",
    ...kopf(NAMEN),
    titel: "Noten und Namen",
    auftrag: "Ordne jeder Note ihren Namen zu.",
    tipps: [ankerTipp(99, stufe), "Bestimme die Namen nacheinander. Eine Karte, die du sicher weißt, kannst du zuerst zuordnen.", stufe === 3 ? STRICHE_TIPP : "Zähle von g aus Linie und Zwischenraum im Wechsel weiter: Jeder Schritt ist ein Buchstabe der Reihe c, d, e, f, g, a, h."],
    erklaerung: `Die Namen der Reihe nach: ${positionen.map(name).join(", ")}. Man zählt von g auf der 2. Linie aus.`,
    ...karten,
    koepfe: ["Note", "Name"],
    hinweise,
  };
}

const NOTE_BILD_ID = "mu5-taste-zu-notenbild";

/**
 * Drei Ablenker für „Taste zum Notenbild“. Die Lösung darf weder mitten in einer Traube von Notenköpfen stehen noch als
 * Ausreißer auffallen. Darum mehrere Formen: ein Block aus vier Noten (lückenlos oder vier aus fünf) mit der Lösung an beliebiger Stelle;
 * ein Dreierblock um die Lösung plus ihre Oktave; die Lösung allein plus ein Dreierblock um ihre Oktave; zwei Paare, bei denen
 * die Oktave einen Ablenker verdoppelt (dann gehört das Oktavpaar nicht zur Lösung).
 */
function notenBildAblenker(z: Zufall, pos: number, pVon: number, pBis: number): number[] {
  const drin = (q: number) => q >= pVon && q <= pBis;
  /** zufälliger lückenloser Block der Länge n, der c enthält, ganz im Bereich und ohne die Töne aus `ohne` */
  const block = (c: number, n: number, ohne: readonly number[] = []): number[] | undefined => {
    const starts = zwischen(c - n + 1, c).filter((s) => zwischen(s, s + n - 1).every((q) => drin(q) && !ohne.includes(q)));
    if (!starts.length) return undefined;
    const s = z.pick(starts);
    return zwischen(s, s + n - 1);
  };
  const oktaven = [pos + 7, pos - 7].filter(drin);
  const r = z.next();
  if (oktaven.length && r < 0.6) {
    const o = z.pick(oktaven);
    if (r < 0.2) {
      // Dreierblock um die Lösung, dazu die Oktave
      const b = block(pos, 3);
      if (b) return [...b.filter((q) => q !== pos), o];
    } else if (r < 0.32) {
      // Lösung allein, Dreierblock um die Oktave
      const b = block(o, 3, [pos]);
      if (b) return b;
    } else {
      // Paar aus Lösung und Nachbar, Paar aus Oktave des Nachbarn und deren Nachbar
      const n = z.pick([pos - 1, pos + 1, pos - 2, pos + 2].filter(drin));
      const no = [n + 7, n - 7].filter((q) => drin(q) && Math.abs(q - pos) > 3);
      if (no.length) {
        const m = z.pick(no);
        const mn = [m - 1, m + 1].filter((q) => drin(q) && q !== pos && q !== n && Math.abs(q - pos) > 3);
        if (mn.length) return [n, m, z.pick(mn)];
      }
    }
  }
  // Block aus vier Noten, in der Hälfte der Fälle mit einer Lücke im Inneren (vier aus fünf), damit die Lösung nicht nur am Rand steht
  const fuenf = z.next() < 0.5 ? block(pos, 5) : undefined;
  if (fuenf) {
    const innen = fuenf.slice(1, 4).filter((q) => q !== pos);
    const weg = z.pick(innen);
    return fuenf.filter((q) => q !== pos && q !== weg);
  }
  return block(pos, 4)!.filter((q) => q !== pos);
}

function noteBildAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  // Hilfslinien erst in Stufe 3: Stufe 1 und 2 bleiben im System (ohne c′)
  const [pVon, pBis] = stufe === 3 ? ([-2, 12] as const) : stufe === 1 ? ([0, 5] as const) : ([0, 9] as const);
  const von = 60;
  const bis = stufe === 1 ? 72 : stufe === 2 ? 83 : 84;
  const weissePos = zwischen(pVon, pBis).filter((p) => !istSchwarz(midi(tonBei(p))));
  const pos = z.pick(weissePos);
  const ziel = midi(tonBei(pos));
  const gewaehlt = notenBildAblenker(z, pos, pVon, pBis);
  const falsche: Omit<Option, "id">[] = gewaehlt.map((q) => ({
    text: lageText(q),
    anzeige: { art: "noten", schluessel: "violin", toene: [tonBei(q)] },
    // Oktavzwilling und ferne Noten bekommen denselben Text, sonst bestätigt der Hinweis den Buchstaben
    ...(Math.abs(q - pos) === 1
      ? { hinweis: `Diese Note heißt ${grundname(tonBei(q).stamm, 0)}. Bestimme noch einmal den Namen der markierten Taste und zähle von g auf der 2. Linie aus Schritt für Schritt zur passenden Note.`, fehlercode: "nachbarton" }
      : {
          hinweis: "Bestimme den Namen der markierten Taste von der Zweier- oder Dreiergruppe der schwarzen Tasten aus. Prüfe dann auch, ob die Höhe deiner Note zur Lage der Taste auf der Klaviatur passt.",
          fehlercode: Math.abs(q - pos) === 7 ? "oktave" : "ton-verwechselt",
        }),
  }));
  const { optionen, richtig } = mischeOptionen(z, { text: lageText(pos), anzeige: { art: "noten", schluessel: "violin", toene: [tonBei(pos)] } }, falsche);
  return {
    id: NOTE_BILD_ID,
    seed,
    format: "S",
    ...kopf(KLAVIATUR),
    titel: "Taste zum Notenbild",
    auftrag: "Welche Note gehört zur markierten Taste?",
    tipps: [
      KLAVIATUR_TIPPS[0],
      "Bestimme den Namen der markierten Taste: Links neben der Zweiergruppe liegt c, links neben der Dreiergruppe f.",
      "Suche dann die Note mit diesem Namen: Von g auf der 2. Linie aus geht es Linie, Zwischenraum, Linie weiter.",
    ],
    erklaerung: `Die markierte Taste heißt ${tonName(tonAusMidi(ziel))}. Die Note steht ${lageText(pos)}.`,
    reiz: { art: "klaviatur", von, bis, markiert: [ziel], ...(stufe === 1 ? {} : { namen: orientierung(von, bis, [ziel]) }) },
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- 2.3 Klaviatur

const KLAVIATUR_TIPPS = [
  "Suche zuerst die Gruppen der schwarzen Tasten. Sie wechseln sich ab: zwei, drei, zwei, drei.",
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
const TASTEN: Record<Level, readonly [number, number]> = { 1: [60, 71], 2: [60, 83], 3: [60, 84] };

const TASTENNAME_ID = "mu5-tastenname";

function tastennameAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const s: Level = stufe === 1 ? 1 : 3; // Stufe 2: Namen mit Oktavstrichen auf zwei Oktaven
  const [von, bis] = stufe === 1 ? TASTEN[1] : TASTEN[2];
  const ziel = z.pick(weisse(von, bis));
  const zielTon = tonAusMidi(ziel);
  const name = nameAuf(zielTon, s);
  // Nachbar ist jeder Nachbarbuchstabe der Reihe (auch h und c und auch in der anderen Oktave), sonst stünde die Lösung in der Mitte einer Dreierfolge
  const zi = STAEMME.indexOf(zielTon.stamm);
  const rang = (m: number) => ([1, 6].includes((STAEMME.indexOf(tonAusMidi(m).stamm) - zi + 7) % 7) ? 1 : 2);
  const hinweisFuer = (m: number): Omit<Option, "id"> => {
    const n = nameAuf(tonAusMidi(m), s);
    // Oktavzwilling und ferne Tasten bekommen denselben Text, sonst bestätigt der Hinweis den Buchstaben
    const fern = `Die Taste heißt nicht ${n}. Links neben jeder Zweiergruppe schwarzer Tasten liegt c, zähle von dort die weißen Tasten nach rechts ab${stufe === 1 ? "" : " und prüfe auch, in welcher Hälfte der Klaviatur die markierte Taste liegt"}.`;
    if (Math.abs(m - ziel) % 12 === 0) return { text: n, hinweis: fern, fehlercode: "oktave" };
    return rang(m) === 1
      ? { text: n, hinweis: `Die Taste heißt nicht ${n}. Suche die Gruppe aus zwei oder drei schwarzen Tasten, an der die markierte Taste liegt, und zähle von c oder f aus die weißen Tasten noch einmal ab.`, fehlercode: "nachbartaste" }
      : { text: n, hinweis: fern, fehlercode: "taste-falsch" };
  };
  const falsche: Omit<Option, "id">[] = [];
  if (stufe === 1) {
    const alle = z.mischen(weisse(von, bis).filter((m) => m !== ziel));
    // höchstens ein Nachbarbuchstabe als Ablenker, in der Hälfte der Aufgaben keiner (sonst steht die Lösung in der Mitte einer Dreierfolge)
    const nahe = alle.filter((m) => rang(m) === 1);
    for (const m of [...nahe.slice(0, z.next() < 0.5 ? 0 : 1), ...alle.filter((m) => rang(m) === 2)].slice(0, 3)) falsche.push(hinweisFuer(m));
  } else {
    // Stufe 2: Zwillinge und Strichzahlen verraten nichts (siehe ablenkerAusgewogen), höchstens ein Nachbarbuchstabe
    const nachbarnMax = z.next() < 0.5 ? 0 : 1;
    const zwilling = (m: number) => [m + 12, m - 12].filter((q) => q >= von && q <= bis);
    const nachbarn = (wahl: readonly number[]) => new Set(wahl.filter((m) => rang(m) === 1).map((m) => tonAusMidi(m).stamm)).size <= nachbarnMax;
    for (const m of ablenkerAusgewogen(z, ziel, weisse(von, bis), tonAusMidi, zwilling, nachbarn)) falsche.push(hinweisFuer(m));
  }
  const { optionen, richtig } = mischeOptionen(z, { text: name }, falsche);
  return {
    id: TASTENNAME_ID,
    seed,
    format: "S",
    ...kopf(KLAVIATUR),
    titel: "Tasten benennen",
    auftrag: "Wie heißt die markierte Taste?",
    tipps: stufe === 1 ? KLAVIATUR_TIPPS : [KLAVIATUR_TIPPS[0], KLAVIATUR_TIPPS[1], `${KLAVIATUR_TIPPS[2]} Links liegen die Töne mit einem Strich (c′ bis h′), rechts die mit zwei (c″ bis h″).`],
    erklaerung: `Die markierte Taste liegt ${tastenLage(ziel)}. ${stufe === 1 ? `Sie heißt ${grundname(zielTon.stamm, 0)} (genauer: ${tonName(zielTon)}).` : `Sie heißt ${tonName(zielTon)}.`}`,
    reiz: { art: "klaviatur", von, bis, markiert: [ziel], ...(stufe === 1 ? {} : { namen: orientierung(von, bis, [ziel]) }) },
    optionen,
    richtig,
  };
}

const TASTE_ID = "mu5-taste-zur-note";

/** In diesem Kapitel gehört jede Note zu einer weißen Taste: Hinweis für jede schwarze Taste im Bereich, ohne das Wort Vorzeichen */
const SCHWARZ_HINWEIS = "Für diese Note brauchst du eine weiße Taste. Such die Zweier- oder Dreiergruppe der schwarzen Tasten und zähle von dort die weißen Tasten ab.";
/** kurz, einsätzig: bei der Melodie steht davor schon „Die N. Taste stimmt nicht.“ */
const SCHWARZ_HINWEIS_FOLGE = "Alle Noten hier gehören zu weißen Tasten, zähle von der Zweier- oder Dreiergruppe aus die weißen Tasten ab.";
function schwarzFalsch(von: number, bis: number, hinweis = SCHWARZ_HINWEIS): FalschTaste[] {
  return zwischen(von, bis)
    .filter((m) => istSchwarz(m))
    .map((m) => ({ taste: m, fehlercode: "schwarze-taste", hinweis }));
}

/** Gezielte Rückmeldungen für die häufigsten falschen Tasten: Nachbartasten, benachbarte schwarze Tasten, andere Oktaven */
function tasteFalsch(ziel: number, von: number, bis: number, namen: readonly number[]): FalschTaste[] {
  const w = weisse(von, bis);
  const i = w.indexOf(ziel);
  const out: FalschTaste[] = [];
  for (const m of [w[i - 1], w[i + 1]]) {
    if (m !== undefined) out.push({ taste: m, fehlercode: "nachbartaste", hinweis: `Deine Taste heißt ${grundname(tonAusMidi(m).stamm, 0)}, die Note aber nicht. Lies den Namen der Note noch einmal ab und zähle vom Schlüssel aus Schritt für Schritt.` });
  }
  out.push(...schwarzFalsch(von, bis));
  // Oktavzwillinge und alle übrigen weißen Tasten bekommen denselben Text, sonst bestätigt der Hinweis den Buchstaben
  const vergleich = namen.length ? `vergleiche mit der beschrifteten Taste ${tonName(tonAusMidi(namen[0]))}, wie hoch die Note im Notensystem steht` : "prüfe, wie hoch die Note im Notensystem steht";
  const hinweis = `Das ist eine andere Taste. Bestimme den Namen der Note und ${vergleich}.`;
  for (const m of w) {
    if (m === ziel || out.some((f) => f.taste === m)) continue;
    out.push({ taste: m, fehlercode: (m - ziel) % 12 === 0 ? "oktave" : "taste-falsch", hinweis });
  }
  return out;
}

function tasteAufgabe(seed: number, stufe: Level): AufgabeK {
  const z = zufall(seed);
  const [pVon, pBis] = stufe === 3 ? ([-2, 12] as const) : BEREICH[stufe];
  const pos = z.int(pVon, pBis);
  const ton = tonBei(pos);
  const [von, bis] = stufe === 1 ? [60, 72] : TASTEN[stufe];
  const namen = orientierung(von, bis, [midi(ton)]);
  return {
    id: TASTE_ID,
    seed,
    format: "K",
    ...kopf(KLAVIATUR),
    titel: "Taste zur Note",
    auftrag: "Tippe die Taste, die zu dieser Note gehört.",
    tipps: [
      "Bestimme zuerst den Namen der Note. Der Violinschlüssel umkreist die 2. Linie: Dort steht g′.",
      KLAVIATUR_TIPPS[1],
      stufe === 1
        ? `${KLAVIATUR_TIPPS[2]} Die Höhe zählt: c′ liegt ganz links, c″ ganz rechts.`
        : stufe === 2
          ? "Achte auf die Oktave: Töne mit einem Strich liegen im linken Teil der Klaviatur, Töne mit zwei Strichen im rechten Teil."
          : "Achte auf die Oktave: Die Klaviatur beginnt links bei c′. Je mehr Striche, desto weiter rechts liegt die Taste.",
    ],
    erklaerung: `Die Note heißt ${stufe === 1 ? `${grundname(ton.stamm, 0)} (genauer: ${tonName(ton)})` : tonName(ton)}. Die Taste ${grundname(ton.stamm, 0)} liegt ${tastenLage(midi(ton))}.`,
    reiz: { art: "noten", schluessel: "violin", toene: [ton] },
    von,
    bis,
    ziel: midi(ton),
    namen,
    falsch: tasteFalsch(midi(ton), von, bis, namen),
  };
}

const OKTAVE_ID = "mu5-oktave";

function oktaveAufgabe(seed: number, stufe: Level): AufgabeK {
  const z = zufall(seed);
  // Stufe 1 aufwärts, Stufe 2 abwärts, Stufe 3 gemischt und ohne markierte Taste
  const hoch = stufe === 1 ? true : stufe === 2 ? false : z.next() < 0.5;
  const pos = hoch ? z.int(-2, 4) : z.int(5, 11);
  const ton = tonBei(pos);
  const m = midi(ton);
  const ziel = hoch ? m + 12 : m - 12;
  const [von, bis] = [z.pick([57, 60]), z.pick([83, 84])];
  const namen = orientierung(von, bis, [ziel]);
  const w = weisse(von, bis);
  const i = w.indexOf(ziel);
  const falsch: FalschTaste[] = [w[i - 1], w[i + 1]]
    .filter((x): x is number => x !== undefined)
    .map((x) => ({ taste: x, fehlercode: "nachbartaste", hinweis: `Deine Taste heißt ${grundname(tonAusMidi(x).stamm, 0)}, gesucht ist der Name ${stufe === 3 ? "der Note" : "der markierten Taste"}. Suche dieselbe Stelle an der nächsten gleich großen Gruppe schwarzer Tasten weiter ${hoch ? "rechts" : "links"}.` }));
  if (stufe === 3) falsch.push({ taste: m, fehlercode: "oktave", hinweis: `Das ist die Taste der gezeigten Note selbst. Gesucht ist dieselbe Taste, eine Oktave ${hoch ? "höher" : "tiefer"}.` });
  falsch.push(...schwarzFalsch(von, bis));
  return {
    id: OKTAVE_ID,
    seed,
    format: "K",
    ...kopf(KLAVIATUR),
    titel: "Eine Oktave weiter",
    auftrag:
      stufe === 3
        ? `Tippe die Taste mit demselben Namen wie diese Note, eine Oktave ${hoch ? "höher" : "tiefer"}.`
        : `Tippe die Taste mit demselben Namen wie die markierte, eine Oktave ${hoch ? "höher" : "tiefer"}.`,
    tipps: [
      stufe === 3 ? "Finde zuerst die Taste, die zur Note gehört." : "Gleicher Name heißt: gleiche Stelle an einer gleich großen Gruppe aus schwarzen Tasten.",
      `Suche die Gruppe aus zwei oder drei schwarzen Tasten, an der ${stufe === 3 ? "die Taste der Note" : "die markierte Taste"} liegt. Gehe zur nächsten Gruppe gleicher Größe nach ${hoch ? "rechts" : "links"}. Dort liegt dieselbe Stelle.`,
      "Von einem c zum nächsten c sind es sieben Schritte über weiße Tasten. Dort beginnt dieselbe Gruppe von vorn.",
    ],
    erklaerung: `Die Note heißt ${tonName(ton)}. Eine Oktave ${hoch ? "höher" : "tiefer"} heißt derselbe Ton ${tonName(tonAusMidi(ziel))}. Seine Taste liegt ${tastenLage(ziel)}.`,
    reiz: { art: "noten", schluessel: "violin", toene: [ton] },
    von,
    bis,
    ziel,
    ...(stufe < 3 ? { vorgabe: [m] } : {}),
    namen,
    falsch,
  };
}

const MELODIE_ID = "mu5-melodie-tippen";
/** für ferne Tasten und Oktavzwillinge gleich, damit der Hinweis den Buchstaben nicht bestätigt */
const MELODIE_HINWEIS = "Bestimme zuerst den Namen dieser Note und prüfe, wie hoch sie im System steht, dann such ihre Taste.";

/** Kleine Melodie aus verschiedenen Tönen in Sekund- und Terzschritten; ab Stufe 2 mit mindestens einem Richtungswechsel */
function melodie(z: Zufall, n: number, von: number, bis: number, wechsel: boolean): number[] {
  for (let v = 0; v < 800; v++) {
    let p = z.int(von, bis);
    let richtung = z.next() < 0.5 ? 1 : -1;
    const ps = [p];
    for (let k = 1; k < n; k++) {
      if (wechsel && k >= 2 && z.next() < 0.45) richtung = -richtung;
      p += richtung * (z.next() < 0.35 ? 2 : 1);
      ps.push(p);
    }
    const d = ps.slice(1).map((q, i) => Math.sign(q - ps[i]));
    const gewechselt = d.some((x, i) => i > 0 && x !== d[i - 1]);
    if (ps.every((q) => q >= von && q <= bis) && new Set(ps).size === n && (!wechsel || gewechselt)) return ps;
  }
  return zwischen(von, von + n - 1);
}

function melodieAufgabe(seed: number, stufe: Level): AufgabeK {
  const z = zufall(seed);
  const n = stufe === 1 ? 3 : stufe === 2 ? 4 : 5;
  const [pVon, pBis] = stufe === 3 ? [-2, 12] : stufe === 2 ? [-2, 9] : [-2, 5];
  const ps = melodie(z, n, pVon, pBis, stufe !== 1);
  const toene = ps.map(tonBei);
  const ziele = toene.map(midi);
  const [von, bis] = stufe === 1 ? [60, 72] : stufe === 2 ? [60, 79] : [60, 84];
  return {
    id: MELODIE_ID,
    seed,
    format: "K",
    ...kopf(KLAVIATUR),
    titel: "Melodie tippen",
    auftrag: "Finde zu jeder Note die passende Taste.",
    tipps: [
      "Schau zuerst, ob die Melodie steigt oder fällt.",
      "Gehe Note für Note vor: Bestimme den Namen, dann die Taste. Jeder Ton klingt, sobald du ihn tippst.",
      "Eine Note weiter nach oben oder unten, also von Linie zu Zwischenraum, ist immer der nächste Buchstabe und damit die nächste weiße Taste.",
    ],
    erklaerung: `Die Noten heißen ${toene.map((t) => tonName(t)).join(", ")}. Du tippst die Tasten in der Reihenfolge der Noten, von links nach rechts im Notenbild.`,
    reiz: { art: "noten", schluessel: "violin", toene },
    von,
    bis,
    ziel: ziele[0],
    ziele,
    namen: orientierung(von, bis, ziele),
    falsch: melodieFalsch(ziele, von, bis),
    hinweis: MELODIE_HINWEIS,
  };
}

/**
 * Gezielte Rückmeldungen für die Melodie. pruefeFolge stellt „Die N. Taste stimmt nicht.“ davor, daher je ein Satz:
 * schwarze Tasten und dieselbe Taste in anderer Oktave (nur an ihrer Stelle und nur, wenn sie nicht selbst zur Melodie gehört).
 */
function melodieFalsch(ziele: readonly number[], von: number, bis: number): FalschTaste[] {
  const out = schwarzFalsch(von, bis, SCHWARZ_HINWEIS_FOLGE);
  ziele.forEach((ziel, schritt) => {
    for (const m of [ziel - 24, ziel - 12, ziel + 12, ziel + 24]) {
      if (m < von || m > bis || ziele.includes(m)) continue;
      out.push({ taste: m, schritt, fehlercode: "oktave", hinweis: MELODIE_HINWEIS });
    }
  });
  return out;
}

const TASTEN_ZUORDNEN_ID = "mu5-tasten-zuordnen";

function tastenZuordnenAufgabe(seed: number, stufe: Level): AufgabeZ {
  const z = zufall(seed);
  const s: Level = stufe === 1 ? 1 : 3;
  // der Ausschnitt beginnt an einer Gruppengrenze (c oder f), damit keine schwarze Gruppe angeschnitten ist
  const von = stufe === 1 ? 60 : z.pick([60, 65, 72]);
  const bis = von + 11;
  const anzahl = stufe === 1 ? 3 : 4;
  const tasten: number[] = [];
  for (const m of z.mischen(weisse(von, bis))) {
    if (tasten.length === anzahl) break;
    if (tasten.some((t) => tonAusMidi(t).stamm === tonAusMidi(m).stamm)) continue;
    tasten.push(m);
  }
  const name = (m: number) => nameAuf(tonAusMidi(m), s);
  const frei = z.mischen(weisse(von, bis)).filter((m) => !tasten.some((t) => tonAusMidi(t).stamm === tonAusMidi(m).stamm) && !tasten.some((t) => name(t) === name(m)));
  const ueberzaehlig = stufe === 1 || !frei.length ? [] : [{ anzeige: { art: "text", text: name(frei[0]) } as const, text: name(frei[0]) }];
  // Stufe 2: auf allen Karten dieselbe beschriftete Taste (möglichst c), sonst ist die Oktave am Bild nicht erkennbar;
  // ihr Buchstabe ist weder gesucht noch der überzählige Name
  const unbeteiligt = weisse(von, bis).filter((m) => !tasten.some((t) => tonAusMidi(t).stamm === tonAusMidi(m).stamm) && !ueberzaehlig.some((u) => u.text === name(m)));
  const orient = unbeteiligt.find((m) => m % 12 === 0) ?? unbeteiligt[0];
  const beschriftet = stufe === 1 || orient === undefined ? {} : { namen: [orient] };
  const paare: PaarEntwurf[] = tasten.map((m) => ({
    links: { anzeige: { art: "klaviatur", von, bis, markiert: [m], ...beschriftet }, text: `Taste ${tastenLage(m)}` },
    rechts: { anzeige: { art: "text", text: name(m) }, text: name(m) },
  }));
  const karten = bauePaare(z, paare, ueberzaehlig);
  const hinweise = Object.fromEntries(karten.links.map((k) => [k.id, "Dieser Name passt nicht zu der markierten Taste. Suche die Gruppe schwarzer Tasten, an der sie liegt, und zähle von c oder f aus nach rechts."]));
  return {
    id: TASTEN_ZUORDNEN_ID,
    seed,
    format: "Z",
    ...kopf(KLAVIATUR),
    titel: "Tasten und Namen",
    auftrag: "Ordne jeder markierten Taste ihren Namen zu.",
    tipps: [KLAVIATUR_TIPPS[0], KLAVIATUR_TIPPS[1], KLAVIATUR_TIPPS[2]],
    erklaerung: `Die Namen der Reihe nach: ${tasten.map(name).join(", ")}. Man findet sie mit den Gruppen der schwarzen Tasten.`,
    ...karten,
    koepfe: ["Taste", "Name"],
    hinweise,
  };
}

const SCHRITT_ID = "mu5-halbton-ganzton";

function schrittAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const von = stufe === 1 ? z.pick([60, 65]) : 60;
  const bis = von + 16;
  let a = 60;
  let b = 62;
  const mitSchwarz = (x: number, y: number) => istSchwarz(x) || istSchwarz(y);
  if (stufe === 1) {
    // zwei benachbarte weiße Tasten, etwa die Hälfte Halbtonschritte (e-f, h-c)
    const w = weisse(von, bis);
    const paare = w.slice(0, -1).map((m, i) => [m, w[i + 1]] as const);
    const halb = z.next() < 0.5;
    [a, b] = z.pick(paare.filter(([x, y]) => (y - x === 1) === halb));
  } else if (stufe === 2) {
    // Halbton oder Ganzton, mindestens eine schwarze Taste im Schritt. Erst die Farben wählen, dann den Abstand, damit die
    // Farben nichts verraten: zwei schwarze Tasten (immer Ganzton) nur in jeder zehnten Aufgabe, bei Weiß und Schwarz halb Halbton, halb Ganzton.
    const zweiSchwarz = z.next() < 0.1;
    const d = zweiSchwarz ? 2 : z.next() < 0.5 ? 1 : 2;
    a = z.pick(zwischen(von, bis - d).filter((m) => (zweiSchwarz ? istSchwarz(m) && istSchwarz(m + d) : mitSchwarz(m, m + d) && !(istSchwarz(m) && istSchwarz(m + d)))));
    b = a + d;
  } else {
    // Erst den Abstand gleich verteilt wählen, dann das Farbmuster der beiden Tasten gleich verteilt unter den möglichen,
    // damit weder „immer 2“ noch die Farben (etwa „zwei weiße, also 2“) die Lösung verraten.
    const d = z.pick([1, 2, 3, 4]);
    const farbe = (m: number) => (istSchwarz(m) ? "s" : "w") + (istSchwarz(m + d) ? "s" : "w");
    const starts = zwischen(von, bis - d);
    const muster = z.pick([...new Set(starts.map(farbe))]);
    a = z.pick(starts.filter((m) => farbe(m) === muster));
    b = a + d;
  }
  const d = b - a;
  const dazwischen = d - 1;
  if (stufe === 3) {
    const optionen: Option[] = [1, 2, 3, 4].map((n) => ({
      id: `o${n - 1}`,
      text: String(n),
      // ohne Richtung (sonst bliebe bei 1 bis 4 oft nur eine Option übrig); nennt die beiden häufigen Zählfehler
      ...(n === d
        ? {}
        : {
            hinweis: "Hast du die schwarzen Tasten mitgezählt und die Starttaste weggelassen? Zeige mit dem Finger auf jede Taste und zähle jeden Schritt zur nächsten Taste.",
            fehlercode: n < d ? "taste-dazwischen" : "halbton-ganzton",
          }),
    }));
    return {
      id: SCHRITT_ID,
      seed,
      format: "S",
      ...kopf(KLAVIATUR),
      titel: "Halbtonschritte zählen",
      auftrag: "Wie viele Halbtonschritte sind es von der linken zur rechten markierten Taste?",
      tipps: [
        "Ein Halbtonschritt führt immer zur nächsten Taste, ob sie weiß oder schwarz ist.",
        "Zähle von der linken Taste aus Schritt für Schritt bis zur rechten.",
        "Ein Ganzton sind zwei Halbtonschritte.",
      ],
      erklaerung: `Von der linken zur rechten Taste ${d === 1 ? "ist es 1 Halbtonschritt" : `sind es ${d} Halbtonschritte`}.`,
      reiz: { art: "klaviatur", von, bis, markiert: [a, b] },
      optionen,
      richtig: `o${d - 1}`,
    };
  }
  const art = d === 1 ? "Halbton" : "Ganzton";
  const optionen: Option[] = ["Halbton", "Ganzton"].map((t, i) => ({
    id: `o${i}`,
    text: t,
    ...(t === art
      ? {}
      : {
          hinweis:
            t === "Halbton"
              ? "Ein Halbton hat gar keine Taste dazwischen, auch keine schwarze. Schau noch einmal genau auf die markierten Tasten und prüfe, ob dazwischen wirklich keine liegt."
              : "Ein Ganzton hat genau eine Taste dazwischen, auch schwarze zählen mit. Prüfe an den markierten Tasten, ob dazwischen wirklich eine liegt.",
          fehlercode: "taste-dazwischen",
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
      stufe === 1 ? "Liegt zwischen den beiden weißen Tasten eine schwarze Taste?" : "Schau, ob zwischen den beiden Tasten noch eine Taste liegt. Schwarze zählen mit.",
      "Keine Taste dazwischen: Halbton. Genau eine Taste dazwischen: Ganzton.",
      stufe === 1 ? "Zwischen e und f und zwischen h und c gibt es keine schwarze Taste." : "Jede Taste zählt, ob weiß oder schwarz: Liegt zwischen zwei Tasten keine andere, auch keine schwarze, ist es ein Halbton.",
    ],
    erklaerung: `Zwischen ${mitSchwarz(a, b) ? "den beiden Tasten" : `${tonName(tonAusMidi(a))} und ${tonName(tonAusMidi(b))}`} ${dazwischen === 0 ? "liegt keine Taste" : "liegt eine Taste"}. Der Schritt ist ${d === 1 ? "ein Halbton" : "ein Ganzton"}.`,
    reiz: { art: "klaviatur", von, bis, markiert: [a, b] },
    optionen,
    richtig: `o${art === "Halbton" ? 0 : 1}`,
  };
}

const ALPHABET_ID = "mu5-tonalphabet";
const REIHE = ["c", "d", "e", "f", "g", "a", "h"] as const;

/** Höchste Trefferquote einer Formstrategie für die Lösung texte[0]: Nachbarn im Tonalphabet (mit und ohne h–c) oder im
 *  gewöhnlichen ABC, unter allen Optionen oder unter den Optionen, die nicht in der gezeigten Reihe stehen. */
function formQuote(texte: readonly string[], gezeigt: readonly string[]): number {
  const quote = (wahl: readonly string[], unter: readonly string[]) =>
    wahl.length === 0 ? 1 / unter.length : wahl.includes(texte[0]) ? 1 / wahl.length : 0;
  const reihen = [[...REIHE, REIHE[0]], [...REIHE], "abcdefgh".split("")];
  const alle: number[] = [];
  for (const r of reihen) {
    const n = (t: string, unter: readonly string[]) =>
      unter.filter((u) => u !== t && r.some((x, j) => x === t && (r[j - 1] === u || r[j + 1] === u))).length;
    const allein = texte.filter((t) => n(t, texte) === 0);
    const rest = texte.filter((t) => !gezeigt.includes(t));
    const restAllein = rest.filter((t) => n(t, rest) === 0);
    const restMit = rest.filter((t) => n(t, rest) > 0);
    alle.push(
      quote(allein.length === 1 ? allein : [], texte),
      quote(texte.filter((t) => n(t, texte) === 1), texte),
      quote(texte.filter((t) => n(t, texte) === 2), texte),
      quote(restAllein.length ? restAllein : rest, texte),
      quote(restMit.length ? restMit : rest, texte),
    );
  }
  // höchste Quote zählt, bei Gleichstand entscheidet der Mittelwert
  return Math.max(...alle) + alle.reduce((a, b) => a + b, 0) / alle.length / 100;
}

function alphabetAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  // Stufe 3: Reihen, bei denen jede Zusammenstellung eine Formstrategie begünstigt (etwa zwei neue Töne, die im ABC
  // nebeneinanderstehen, während die Lösung nach Streichen der gezeigten allein bleibt), werden in jedem zweiten Fall neu gezogen.
  // Immer neu ziehen würde d und e als Lösung selten machen (Reihe c, d, e, f) und damit ein neues Muster schaffen.
  for (let versuch = 0; ; versuch++) {
    const a = alphabetVersuch(z, seed, stufe);
    if (stufe !== 3 || a.guete < 1 || z.next() < 0.5 || versuch >= 12) return a.aufgabe;
  }
}

function alphabetVersuch(z: Zufall, seed: number, stufe: Level): { aufgabe: AufgabeS; guete: number } {
  const start = z.int(0, 6);
  // Stufe 1 vorwärts, Stufe 2 rückwärts, Stufe 3 eine Lücke mitten in der Reihe (beide Richtungen)
  const vor = stufe === 1 ? true : stufe === 2 ? false : z.next() < 0.5;
  const laenge = stufe === 3 ? 4 : z.pick([3, 4]);
  const folge = Array.from({ length: laenge }, (_, k) => REIHE[(((start + (vor ? k : -k)) % 7) + 7) % 7]);
  const luecke = stufe === 3 ? z.int(1, 2) : laenge - 1;
  const richtigBuchstabe = folge[luecke];
  const zeigen = folge.map((b, k) => (k === luecke ? "?" : b)).join(", ");
  // Ablenker aus Denkfehlern, gemessen in Laufrichtung ab der Lösung (o = +1: ein Ton weiter, o = −1: der Ton davor).
  // Je einer steht schon in der gezeigten Reihe (gezeigten Ton wiederholt, Richtung umgedreht), zwei stehen nicht darin.
  // So zeigt weder „einziger neuer Ton“ noch „steht allein“ oder „Ende der Kette“ verlässlich auf die Lösung (Musterprüfung im Selbsttest).
  const d = vor ? 1 : -1;
  const idx = REIHE.indexOf(richtigBuchstabe);
  const ton = (o: number) => REIHE[(((idx + o * d) % 7) + 7) % 7];
  const vorher = folge[luecke - 1];
  const nachher = folge[luecke + 1] as (typeof REIHE)[number] | undefined;
  const inReihe = (o: number) => folge.some((x, k) => k !== luecke && x === ton(o));
  const versatz = [-3, -2, -1, 1, 2, 3];
  const denkfehler = [-1, -2, ...(nachher === undefined ? [] : [1])].filter(inReihe);
  const neue = versatz.filter((o) => !inReihe(o));
  // Unter allen Zusammenstellungen (ein gezeigter Ton, zwei neue) nur die nehmen, bei denen keine Formstrategie
  // (Nachbarn unter den Optionen, auch nach Streichen der gezeigten Töne) besser als reines Raten trifft.
  const gezeigt = folge.filter((_, k) => k !== luecke);
  const kandidaten = denkfehler.flatMap((f) => neue.flatMap((a, i) => neue.slice(i + 1).map((b) => [f, a, b])));
  const bewertet = kandidaten.map((g) => ({ g, q: formQuote([richtigBuchstabe, ...g.map(ton)], gezeigt) }));
  const beste = Math.min(...bewertet.map((b) => b.q));
  const gewaehlt = z.mischen(z.pick(bewertet.filter((b) => b.q <= beste + 1e-6)).g);
  const falsche: Omit<Option, "id">[] = gewaehlt.map((o) => {
    const b = ton(o);
    if (b === vorher) return { text: b, hinweis: `Mit ${b} stünde derselbe Ton zweimal hintereinander. In der Reihe kommt nach jedem Ton ein neuer.`, fehlercode: "buchstabe-doppelt" };
    if (b === nachher) return { text: b, hinweis: `Der Ton ${b} steht schon hinter der Lücke. Welcher Ton liegt in der Reihe zwischen ${vorher} und ${nachher}?`, fehlercode: "buchstabe-doppelt" };
    if (o === -2) return { text: b, hinweis: `Mit ${b} würde die Reihe umkehren. Prüfe an den gezeigten Tönen, ob sie vorwärts oder rückwärts läuft.`, fehlercode: "folge-richtung" };
    if (o === 1) return { text: b, hinweis: `Mit ${b} hättest du einen Ton übersprungen. Sprich die Reihe ab ${vorher} langsam Ton für Ton weiter.`, fehlercode: "nachbarton" };
    const mit = folge.map((x, k) => (k === luecke ? b : x)).join(", ");
    const frage = nachher === undefined ? `Folgt ${b} wirklich auf ${vorher}?` : `Passt ${b} wirklich zwischen ${vorher} und ${nachher}?`;
    return { text: b, hinweis: `Mit ${b} hieße die Reihe ${mit}. Sprich die Reihe laut mit: ${frage}`, fehlercode: "ton-verwechselt" };
  });
  const { optionen, richtig } = mischeOptionen(z, { text: richtigBuchstabe }, falsche);
  const aufgabe: AufgabeS = {
    id: ALPHABET_ID,
    seed,
    format: "S",
    ...kopf(NAMEN),
    titel: "Die Reihe der Töne",
    auftrag: stufe === 3 ? "Welcher Ton gehört in die Lücke?" : "Welcher Ton kommt als Nächster?",
    tipps: [
      "Die Töne heißen der Reihe nach c, d, e, f, g, a, h.",
      "Nach h beginnt die Reihe wieder bei c. Rückwärts folgt auf c das h.",
      "Wird der Buchstabe in der gezeigten Reihe von Ton zu Ton weiter hinten oder weiter vorn im Alphabet der Töne? Vergleiche zwei gezeigte Töne, die direkt nebeneinander stehen.",
    ],
    erklaerung: `Die Reihe läuft ${vor ? "vorwärts" : "rückwärts"}: ${folge.join(", ")}. Gesucht ist ${richtigBuchstabe}.`,
    reiz: { art: "text", text: zeigen },
    optionen,
    richtig,
  };
  return { aufgabe, guete: beste };
}

// ---------------------------------------------------------------- Einträge

const NAMEN_STUFEN = { 1: "Töne von c′ bis c″, nur der Buchstabe.", 2: "Töne im ganzen System von c′ bis g″.", 3: "Töne von a bis c‴ mit Hilfslinien und Oktavstrichen." } as const;

export const JG5_2_EINTRAEGE: readonly Katalogeintrag[] = [
  eintrag(LINIEN, { id: "mu5-linie-zwischenraum", format: "S", titel: "Linie oder Zwischenraum?", beschreibung: "Bestimmen, auf welcher Linie oder in welchem Zwischenraum eine Note steht.", stufen: { 1: "Linie oder Zwischenraum.", 2: "Welche Linie, welcher Zwischenraum im System.", 3: "Auch Noten an Hilfslinien." }, generator: lageAufgabe }),
  eintrag(LINIEN, { id: "mu5-note-auf-position", format: "N", titel: "Note nach Lage setzen", beschreibung: "Eine Note auf eine genannte Linie oder in einen genannten Zwischenraum setzen.", stufen: { 1: "Linien und Zwischenräume im System.", 2: "Auch Hilfslinien." }, generator: positionAufgabe }),
  eintrag(LINIEN, { id: "mu5-hoeher-tiefer", format: "S", titel: "Höher oder tiefer?", beschreibung: "Am Notenbild erkennen, welche Note höher oder tiefer klingt.", stufen: { 1: "Zwei oder drei Noten, weit auseinander.", 2: "Drei Noten, näher beieinander.", 3: "Vier Noten, dicht beieinander, auch mit Hilfslinien." }, generator: hoeheAufgabe }),
  eintrag(NAMEN, { id: "mu5-notenname-waehlen", format: "S", titel: "Notennamen lesen", beschreibung: "Notennamen im Violinschlüssel lesen.", stufen: { 1: "Töne von e′ bis c″, nur der Buchstabe.", 2: NAMEN_STUFEN[2], 3: NAMEN_STUFEN[3] }, generator: nameAufgabe }),
  eintrag(NAMEN, { id: "mu5-note-setzen", format: "N", titel: "Setze die Note", beschreibung: "Eine genannte Note selbst ins Notensystem setzen.", stufen: { 1: NAMEN_STUFEN[1], 2: "Töne von c′ bis g″, die Oktavstriche zählen.", 3: NAMEN_STUFEN[3] }, generator: setzenAufgabe }),
  eintrag(NAMEN, { id: "mu5-tonalphabet", format: "S", titel: "Die Reihe der Töne", beschreibung: "Die Reihe c, d, e, f, g, a, h vorwärts und rückwärts fortsetzen.", stufen: { 1: "Die Reihe vorwärts fortsetzen.", 2: "Die Reihe rückwärts fortsetzen.", 3: "Eine Lücke in der Reihe füllen." }, generator: alphabetAufgabe }),
  eintrag(NAMEN, { id: "mu5-noten-zuordnen", format: "Z", titel: "Noten und Namen", beschreibung: "Noten im Violinschlüssel ihren Namen zuordnen.", stufen: { 1: "Drei Noten im System.", 2: "Vier Noten, ein Name zu viel.", 3: "Vier Noten mit Hilfslinien und Oktavstrichen." }, generator: notenZuordnenAufgabe }),
  eintrag(NAMEN, { id: "mu5-notenwoerter", format: "S", titel: "Notenwörter", beschreibung: "Aus Tonnamen ein Wort lesen und die passende Notenzeile finden.", stufen: { 1: "Wörter mit drei Buchstaben.", 2: "Wörter mit vier Buchstaben.", 3: "Längere Wörter, auch mit Hilfslinien." }, generator: notenwortAufgabe }),
  eintrag(KLAVIATUR, { id: "mu5-tastenname", format: "S", titel: "Tasten benennen", beschreibung: "Weiße Tasten auf der Klaviatur benennen.", stufen: { 1: "Weiße Tasten von c′ bis h′.", 2: "Weiße Tasten über zwei Oktaven, mit Oktavstrichen." }, generator: tastennameAufgabe }),
  eintrag(KLAVIATUR, { id: "mu5-tasten-zuordnen", format: "Z", titel: "Tasten und Namen", beschreibung: "Markierte Tasten ihren Namen zuordnen.", stufen: { 1: "Drei Tasten von c′ bis h′.", 2: "Vier Tasten, ein Name zu viel, mit Oktavstrichen." }, generator: tastenZuordnenAufgabe }),
  eintrag(KLAVIATUR, { id: "mu5-taste-zur-note", format: "K", titel: "Taste zur Note", beschreibung: "Zu einer Note die passende Taste auf der Klaviatur tippen.", stufen: { 1: "Töne von c′ bis c″ auf einer Oktave der Klaviatur, die Höhe zählt.", 2: NAMEN_STUFEN[2], 3: "Töne von c′ bis c‴ mit Hilfslinien und Oktavstrichen." }, generator: tasteAufgabe }),
  eintrag(KLAVIATUR, { id: "mu5-taste-zu-notenbild", format: "S", titel: "Taste zum Notenbild", beschreibung: "Zu einer markierten Taste die passende Note im Notensystem finden.", stufen: { 1: "Tasten von c′ bis c″.", 2: "Tasten über zwei Oktaven.", 3: "Auch Noten an Hilfslinien." }, generator: noteBildAufgabe }),
  eintrag(KLAVIATUR, { id: "mu5-oktave", format: "K", titel: "Eine Oktave weiter", beschreibung: "Dieselbe Taste eine Oktave höher oder tiefer finden.", stufen: { 1: "Eine Oktave höher, die Taste ist markiert.", 2: "Eine Oktave tiefer, die Taste ist markiert.", 3: "Höher oder tiefer, ohne markierte Taste." }, generator: oktaveAufgabe }),
  eintrag(KLAVIATUR, { id: "mu5-melodie-tippen", format: "K", titel: "Melodie tippen", beschreibung: "Eine kleine Melodie vom Notenbild auf der Klaviatur spielen.", stufen: { 1: "Drei Töne in Sekund- und Terzschritten.", 2: "Vier Töne, die auf und ab gehen.", 3: "Fünf Töne, die auf und ab gehen." }, generator: melodieAufgabe }),
  eintrag(KLAVIATUR, { id: "mu5-halbton-ganzton", format: "S", titel: "Halbton oder Ganzton?", beschreibung: "Halbton- und Ganztonschritte auf der Klaviatur unterscheiden.", stufen: { 1: "Zwei benachbarte weiße Tasten.", 2: "Halbton oder Ganzton mit schwarzen Tasten.", 3: "Halbtonschritte zählen." }, generator: schrittAufgabe }),
];
