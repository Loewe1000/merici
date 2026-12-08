/**
 * Jahrgang 6, Kapitel 1 „Bassschlüssel und Vorzeichen“: Notennamen im Bassschlüssel, Vorzeichen (Kreuz, b, Auflösungszeichen).
 * Bassschlüssel: unterste Linie G (Position 0), 4. Linie f. Positionen im Violinschlüssel: unterste Linie e′ (Position 0).
 */
import { grundname, istSchwarz, lageText, midi, positionVon, STAEMME, tonAn, tonAusMidi, tonName, type Stamm, type Ton, type Vorzeichen } from "@schule/noten/src/tonhoehe";
import type { Level } from "../../types";
import type { AufgabeK, AufgabeN, AufgabeS, Option } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import { eintrag, kopf, mischeOptionen } from "./hilfen";

const BASS = "jg6-1-1";
const VORZEICHEN = "jg6-1-2";

type Tipps = readonly [string, string, string];

const zwischen = (von: number, bis: number) => Array.from({ length: bis - von + 1 }, (_, i) => von + i);
const bassTon = (pos: number): Ton => tonAn(pos, "bass");
const violinTon = (pos: number): Ton => tonAn(pos, "violin");

// ---------------------------------------------------------------- 1.1 Notennamen im Bassschlüssel

/** Positionen im Bassschlüssel je Stufe (0 = unterste Linie G; −2 = E, −4 = C, 8 = a, 10 = c′, 12 = e′) */
const BASS_BEREICH: Record<Level, readonly [number, number]> = { 1: [0, 8], 2: [-2, 12], 3: [-4, 12] };
/** Stufe 1 und 2: nur der Buchstabe; Stufe 3: voller Name mit Oktave */
const nameBass = (t: Ton, stufe: Level) => (stufe === 3 ? tonName(t) : grundname(t.stamm, t.vz));

const BASS_TIPPS_ANKER = "Der Bassschlüssel heißt auch F-Schlüssel: Seine zwei Punkte umkreisen die 4. Linie. Dort steht f.";

const BASS_NAME_TIPPS = (stufe: Level): Tipps => [
  BASS_TIPPS_ANKER,
  "Zähle von f auf der 4. Linie aus Schritt für Schritt nach oben oder unten, bis du bei der Note bist. Von einer Linie zum nächsten Zwischenraum geht es genau einen Ton weiter: f, g, a, h, c, d, e, dann wieder f.",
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
  const gesehen = new Set([richtigName]);
  const falsche: Omit<Option, "id">[] = [];
  const nimm = (q: number | undefined, f: (name: string) => Omit<Option, "id">) => {
    if (q === undefined || q < von || q > bis || falsche.length >= 3) return;
    const name = nameBass(bassTon(q), stufe);
    if (gesehen.has(name)) return;
    gesehen.add(name);
    falsche.push(f(name));
  };
  // 1. im Violinschlüssel gelesen: gleiche Stelle, anderer Buchstabe (auf Stufe 3 in der nächstgelegenen Oktave des Bereichs)
  const violin = violinTon(pos);
  nimm(naechsteLage(violin.stamm, pos, von, bis), (name) => ({
    text: name,
    hinweis: "So heißt die Note im Violinschlüssel. Hier steht aber ein Bassschlüssel: Seine Punkte umkreisen die 4. Linie.",
    fehlercode: "violin-gelesen",
  }));
  // 2. auf Stufe 3 die Oktave daneben
  if (stufe === 3) {
    nimm(pos + 7 <= bis ? pos + 7 : pos - 7, (name) => ({
      text: name,
      hinweis: "Der Buchstabe stimmt, aber die Note liegt in einer anderen Oktave. Große Buchstaben sind die tiefen Töne, mehr Striche heißt höher.",
      fehlercode: "oktave",
    }));
  }
  // 3. eine Linie verrutscht oder Nachbarton
  for (const q of z.mischen([pos + 1, pos - 1, pos + 2, pos - 2, pos + 3, pos - 3])) {
    const d = Math.abs(q - pos);
    nimm(q, (name) =>
      d === 1
        ? { text: name, hinweis: "Knapp daneben: Das ist der Nachbarton. Steht die Note auf einer Linie oder in einem Zwischenraum?", fehlercode: "nachbarton" }
        : d === 2
          ? { text: name, hinweis: "Du bist eine Linie oder einen Zwischenraum verrutscht. Zähle noch einmal von f auf der 4. Linie aus.", fehlercode: "linie-verrutscht" }
          : { text: name, hinweis: "Das ist eine andere Note. Zähle von f auf der 4. Linie aus.", fehlercode: "ton-verwechselt" },
    );
  }
  const { optionen, richtig } = mischeOptionen(z, { text: richtigName }, falsche);
  return {
    id: BASS_NAME_ID,
    seed,
    format: "S",
    ...kopf(BASS),
    titel: "Notennamen im Bassschlüssel",
    auftrag: "Wie heißt die Note?",
    tipps: BASS_NAME_TIPPS(stufe),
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
    tipps: [
      BASS_TIPPS_ANKER,
      pos === 6
        ? "Hier brauchst du nicht zu zählen: Die Punkte des Schlüssels zeigen dir den Platz."
        : `Welcher Ton liegt direkt ${pos > 6 ? "über" : "unter"} f? Und ${pos > 6 ? "darüber" : "darunter"}? Zähle so weiter, bis du beim gesuchten Ton bist.`,
      nurName
        ? "Zähle von f auf der 4. Linie aus im Alphabet weiter: f, g, a, h, c, d, e … oder rückwärts: f, e, d, c, h, a, g."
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
  };
}

// ---------------------------------------------------------------- Vergleich der Schlüssel

/** Positionen im Violinschlüssel je Stufe (0 = e′, −2 = c′, −4 = a, −6 = f, 2 = g′); im Bassschlüssel liegt derselbe Ton 12 Stufen höher */
const VERGLEICH_BEREICH: Record<Level, readonly [number, number]> = { 1: [-3, -1], 2: [-5, 0], 3: [-6, 2] };
/** Optionen im Bassschlüssel: Stufe 1 höchstens zwei Hilfslinien unter bis über dem System, danach bis zu drei */
const OPTIONEN_BEREICH: Record<Level, readonly [number, number]> = { 1: [-2, 12], 2: [-6, 14], 3: [-6, 14] };

const VERGLEICH_ID = "mu6-schluessel-vergleich";

function vergleichAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const [von, bis] = VERGLEICH_BEREICH[stufe];
  const p = z.int(von, bis);
  const ton = violinTon(p);
  const ziel = positionVon(ton, "bass");
  const gesehen = new Set<number>([ziel]);
  const falsche: Omit<Option, "id">[] = [];
  const nimm = (q: number, f: Omit<Option, "id" | "text" | "anzeige">) => {
    if (falsche.length >= 3 || gesehen.has(q) || q < OPTIONEN_BEREICH[stufe][0] || q > OPTIONEN_BEREICH[stufe][1]) return;
    gesehen.add(q);
    falsche.push({ ...bild(q), ...f });
  };
  nimm(p, {
    hinweis: "Diese Note steht an derselben Stelle im System, klingt aber anders. Der Bassschlüssel legt die Namen der Linien neu fest.",
    fehlercode: "gleiche-stelle",
  });
  // Stufe 1: gleiche Stelle (wenn sie im Bereich liegt) und zwei aus Oktave, Nachbarton und verrutschter Linie; ab Stufe 2 kommt die Oktave (tiefer oder höher) fest dazu
  let oktaveDa = false;
  const oktave = z.mischen([ziel - 7, ziel + 7]);
  const reihe = stufe === 1 ? z.mischen([oktave[0], ziel + 1, ziel - 1, ziel + 2, ziel - 2]) : [...oktave, ...z.mischen(stufe === 3 ? [ziel + 1, ziel - 1, ziel + 2, ziel - 2] : [ziel + 1, ziel - 1])];
  for (const q of reihe) {
    if (Math.abs(q - ziel) === 7) {
      if (oktaveDa) continue;
      oktaveDa = !(q < OPTIONEN_BEREICH[stufe][0] || q > OPTIONEN_BEREICH[stufe][1]);
      nimm(q, {
        hinweis: "Der Buchstabe stimmt, aber die Note liegt in einer anderen Oktave. Vergleiche, wie weit die Note vom c′ entfernt ist.",
        fehlercode: "oktave",
      });
      continue;
    }
    nimm(q, {
      hinweis: Math.abs(q - ziel) === 1
        ? "Knapp daneben: Das ist der Nachbarton. Bestimme zuerst den Namen der Note im Violinschlüssel und suche ihn dann im Bassschlüssel."
        : "Du bist eine Linie oder einen Zwischenraum verrutscht. Bestimme zuerst den Namen der Note im Violinschlüssel und suche ihn dann im Bassschlüssel.",
      fehlercode: Math.abs(q - ziel) === 1 ? "nachbarton" : "linie-verrutscht",
    });
  }
  const { optionen, richtig } = mischeOptionen(z, bild(ziel), falsche);
  return {
    id: VERGLEICH_ID,
    seed,
    format: "S",
    ...kopf(BASS),
    titel: "Violin- und Bassschlüssel",
    auftrag: "Welche Note klingt genauso hoch?",
    tipps: [
      "Lies zuerst den Namen der Note im Violinschlüssel.",
      "Im Bassschlüssel liegt die 4. Linie bei f. Zähle von dort zum gesuchten Namen.",
      "Der Ton c′ verbindet beide Schlüssel: Im Violinschlüssel steht er auf der Hilfslinie unter dem System, im Bassschlüssel auf der Hilfslinie über dem System. Zähle von c′ aus.",
    ],
    erklaerung: `Die Note im Violinschlüssel heißt ${tonName(ton)}. Im Bassschlüssel steht ${tonName(ton)} ${lageText(ziel)}.`,
    reiz: { art: "noten", schluessel: "violin", toene: [ton] },
    optionen,
    richtig,
  };
}

/** Option als Bild im Bassschlüssel; der Text beschreibt nur die Lage (für Bildschirmleser), nie den Namen */
function bild(pos: number): Pick<Option, "text" | "anzeige"> {
  return { text: `Note ${lageText(pos)}`, anzeige: { art: "noten", schluessel: "bass", toene: [bassTon(pos)] } };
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
const BASS_TASTEN: Record<Level, readonly [number, number]> = { 1: [41, 60], 2: [36, 64], 3: [36, 64] };

function bassTasteAufgabe(seed: number, stufe: Level): AufgabeK {
  const z = zufall(seed);
  const [pVon, pBis] = BASS_TASTE_BEREICH[stufe];
  const pos = z.int(pVon, pBis);
  const ton = bassTon(pos);
  const [von, bis] = BASS_TASTEN[stufe];
  return {
    id: BASS_TASTE_ID,
    seed,
    format: "K",
    ...kopf(BASS),
    titel: "Taste zur Bassnote",
    auftrag: `Tippe die Taste, die zu dieser Note gehört. Die Klaviatur beginnt links mit ${tonName(tonAusMidi(von))}.`,
    tipps: [
      BASS_TIPPS_ANKER,
      "Zähle von f auf der 4. Linie aus bis zur Note. Die Linien von unten heißen G, H, d, f, a, die Zwischenräume A, c, e, g.",
      stufe === 1
        ? "Suche zuerst die Gruppen der schwarzen Tasten. Links neben der Dreiergruppe liegt f, links neben der Zweiergruppe liegt c. Die Klaviatur beginnt links bei F."
        : "Achte auf die Oktave: Die Klaviatur beginnt links beim großen C. Ab dem c ohne Strich beginnt die kleine Oktave. Von C aus gezählt ist c′ das dritte c.",
    ],
    erklaerung: `Die Note heißt ${tonName(ton)}. Die Taste ${grundname(ton.stamm, 0)} liegt ${TASTEN_LAGE[ton.stamm]}.`,
    reiz: { art: "noten", schluessel: "bass", toene: [ton] },
    von,
    bis,
    ziel: midi(ton),
  };
}

// ---------------------------------------------------------------- 1.2 Vorzeichen

const KREUZ_STAEMME: readonly Stamm[] = ["c", "d", "f", "g", "a"];
const B_STAEMME: readonly Stamm[] = ["d", "e", "g", "a", "h"];
/** Welche Vorzeichen eine Stufe verwendet: 1 nur Kreuz, 2 nur b, 3 beides */
const STUFE_VZ: Record<Level, readonly Vorzeichen[]> = { 1: [1], 2: [-1], 3: [1, -1] };
const OKTAVEN = [4, 5] as const;

/**
 * Töne mit Vorzeichen im Violinschlüssel (c′ bis a″, Positionen −2 bis 10). Kreuz auf c d f g a, b auf d e g a h:
 * so führt das Vorzeichen immer auf eine schwarze Taste (kein eis, his, fes, ces).
 */
function vorzeichenToene(stufe: Level): Ton[] {
  const liste: Ton[] = [];
  for (const vz of STUFE_VZ[stufe]) {
    for (const stamm of vz === 1 ? KREUZ_STAEMME : B_STAEMME) {
      for (const oktave of OKTAVEN) {
        const t: Ton = { stamm, oktave, vz };
        const p = positionVon(t, "violin");
        if (p >= -2 && p <= 10) liste.push(t);
      }
    }
  }
  return liste;
}

const nachbarStamm = (s: Stamm, schritt: number): Stamm => STAEMME[(STAEMME.indexOf(s) + schritt + 7) % 7];

/** Bildung des Namens in einem Satz: Kreuz → -is, b → -es (e und a nur -s, h wird b) */
function endungText(t: Ton): string {
  const basis = grundname(t.stamm, 0);
  if (t.vz === 1) return `Das Kreuz erhöht den Ton um einen Halbton, man hängt -is an: aus ${basis} wird ${grundname(t.stamm, 1)}.`;
  if (t.stamm === "h") return "Das b erniedrigt den Ton um einen Halbton. Das erniedrigte h hat einen eigenen Namen: b.";
  return `Das b erniedrigt den Ton um einen Halbton, man hängt -es an${t.stamm === "e" || t.stamm === "a" ? ` (bei ${basis} nur -s)` : ""}: aus ${basis} wird ${grundname(t.stamm, -1)}.`;
}

const VZ_NAME_ID = "mu6-vorzeichen-name";

const tonklasse = (t: Ton) => ((midi(t) % 12) + 12) % 12;
/** schwarze Taste? (nur Namen von schwarzen Tasten und Stammtönen sind bekannt; eis, his, ces, fes kommen nie als Ablenker vor) */
const aufSchwarz = (t: Ton) => istSchwarz(midi(t));

/**
 * Falsche Namen zu einer Note mit Vorzeichen, jeder mit eigenem Hinweis. Der Name ohne Vorzeichen kommt immer; dazu zwei aus:
 * anderes Vorzeichen am selben Buchstaben (nur wenn das auf eine andere schwarze Taste führt), falsch gebildeter Name (ees, aes, hes),
 * Nachbarnamen mit demselben Vorzeichen (nur wenn sie auf eine schwarze Taste führen, nie gleich klingend wie die Lösung).
 */
function vorzeichenFalsche(z: Zufall, t: Ton): Omit<Option, "id">[] {
  const ziel = grundname(t.stamm, t.vz);
  const kreuz = t.vz === 1;
  const uebersehen: Omit<Option, "id"> =
    !kreuz && t.stamm === "h"
      ? { text: "h", hinweis: "Das ist der Name ohne Vorzeichen. Vor der Note steht aber ein b.", fehlercode: "h-b-verwechselt" }
      : { text: grundname(t.stamm, 0), hinweis: "Das ist der Name ohne Vorzeichen. Vor der Note steht aber ein Zeichen, das den Namen verändert.", fehlercode: "vorzeichen-uebersehen" };
  const kandidaten: Omit<Option, "id">[] = [];
  const anderes: Ton = { ...t, vz: kreuz ? -1 : 1 };
  if (aufSchwarz(anderes)) {
    kandidaten.push({
      text: grundname(t.stamm, anderes.vz),
      hinweis: kreuz ? "Das ist der Name mit b. Vor der Note steht aber ein Kreuz, und das macht den Ton höher." : "Das ist der Name mit Kreuz. Vor der Note steht aber ein b, und das macht den Ton tiefer.",
      fehlercode: "kreuz-b-verwechselt",
    });
  }
  if (!kreuz && ["e", "a", "h"].includes(t.stamm)) {
    kandidaten.push({ text: `${t.stamm}es`, hinweis: "So wird der Name nicht gebildet. Prüfe, wie ein erniedrigter Ton heißt, wenn sein Buchstabe e, a oder h ist.", fehlercode: "namensbildung" });
  }
  for (const s of [1, -1, 2, -2]) {
    const n: Ton = { stamm: nachbarStamm(t.stamm, s), oktave: t.oktave, vz: t.vz };
    if (!aufSchwarz(n) || tonklasse(n) === tonklasse(t)) continue;
    kandidaten.push(
      Math.abs(s) === 1
        ? { text: grundname(n.stamm, n.vz), hinweis: "Knapp daneben: Das ist der Name der Nachbarnote. Lies den Buchstaben der Note noch einmal.", fehlercode: "nachbarton" }
        : { text: grundname(n.stamm, n.vz), hinweis: "Das ist der Name einer anderen Note. Lies den Buchstaben der Note noch einmal.", fehlercode: "ton-verwechselt" },
    );
  }
  const gesehen = new Set([ziel]);
  const aus: Omit<Option, "id">[] = [];
  for (const o of [uebersehen, ...z.mischen(kandidaten)]) {
    if (gesehen.has(o.text) || aus.length === 3) continue;
    gesehen.add(o.text);
    aus.push(o);
  }
  return aus;
}

function vorzeichenNameAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const t = z.pick(vorzeichenToene(stufe));
  const { optionen, richtig } = mischeOptionen(z, { text: grundname(t.stamm, t.vz) }, vorzeichenFalsche(z, t));
  const tipp2 =
    stufe === 1
      ? "Ein Kreuz erhöht den Ton um einen Halbton. Man hängt an den Buchstaben die Silbe -is an."
      : stufe === 2
        ? "Ein b erniedrigt den Ton um einen Halbton. Man hängt an den Buchstaben die Silbe -es an."
        : "Ein Kreuz erhöht den Ton um einen Halbton und hängt -is an. Ein b erniedrigt ihn um einen Halbton und hängt -es an.";
  const tipp3 =
    stufe === 1
      ? "Lies den Buchstaben der Note. Die Linien im Violinschlüssel von unten heißen e′, g′, h′, d″, f″, die Zwischenräume f′, a′, c″, e″. Hänge dann -is an."
      : "Lies den Buchstaben der Note. Die Linien im Violinschlüssel von unten heißen e′, g′, h′, d″, f″, die Zwischenräume f′, a′, c″, e″. Bei e und a heißt es es und as, das erniedrigte h heißt b.";
  return {
    id: VZ_NAME_ID,
    seed,
    format: "S",
    ...kopf(VORZEICHEN),
    titel: "Noten mit Vorzeichen benennen",
    auftrag: "Wie heißt die Note?",
    tipps: ["Schau zuerst, welches Zeichen vor der Note steht und wie die Note ohne dieses Zeichen heißen würde.", tipp2, tipp3],
    erklaerung: `Die Note ist ein ${grundname(t.stamm, 0)} mit ${t.vz === 1 ? "Kreuz" : "b"}. ${endungText(t)} Sie heißt ${grundname(t.stamm, t.vz)}.`,
    reiz: { art: "noten", schluessel: "violin", toene: [t] },
    optionen,
    richtig,
  };
}

const VZ_TASTE_ID = "mu6-vorzeichen-taste";

function vorzeichenTasteAufgabe(seed: number, stufe: Level): AufgabeK {
  const z = zufall(seed);
  // Stufe 1: eine Oktave, mal c′ bis h′, mal c″ bis h″; Stufe 2 und 3: zwei Oktaven
  const oktave = stufe === 1 ? z.pick(OKTAVEN) : undefined;
  const pool = vorzeichenToene(stufe).filter((t) => oktave === undefined || t.oktave === oktave);
  const ton = z.pick(pool);
  const von = oktave === undefined ? 60 : 12 * (oktave + 1);
  const bis = oktave === undefined ? 83 : von + 11;
  const richtung = ton.vz === 1 ? "rechts" : "links";
  return {
    id: VZ_TASTE_ID,
    seed,
    format: "K",
    ...kopf(VORZEICHEN),
    titel: "Taste zur Note mit Vorzeichen",
    auftrag: `Tippe die Taste, die zu dieser Note gehört. Die Klaviatur beginnt links mit ${tonName(tonAusMidi(von))}.`,
    tipps: [
      "Lies zuerst den Namen der Note ohne Vorzeichen. Der Violinschlüssel umkreist die 2. Linie: Dort steht g′.",
      "Suche die weiße Taste mit diesem Namen. Links neben der Zweiergruppe liegt c, links neben der Dreiergruppe liegt f.",
      stufe === 3
        ? "Ein Kreuz erhöht die Note um einen Halbton: Gesucht ist die Taste direkt rechts neben der weißen Taste. Ein b erniedrigt sie um einen Halbton: Gesucht ist die Taste direkt links daneben."
        : `Ein ${ton.vz === 1 ? "Kreuz erhöht" : "b erniedrigt"} die Note um einen Halbton: Gesucht ist die Taste direkt ${richtung} neben der weißen Taste.`,
    ],
    erklaerung: `Die Note heißt ${tonName(ton)}. Die weiße Taste ${grundname(ton.stamm, 0)} liegt ${TASTEN_LAGE[ton.stamm]}. ${ton.vz === 1 ? "Das Kreuz erhöht sie" : "Das b erniedrigt sie"} um einen Halbton: Gesucht ist die schwarze Taste direkt ${richtung} daneben.`,
    reiz: { art: "noten", schluessel: "violin", toene: [ton] },
    von,
    bis,
    ziel: midi(ton),
    zielTon: ton,
  };
}

const VZ_SETZEN_ID = "mu6-vorzeichen-setzen";

function vorzeichenSetzenAufgabe(seed: number, stufe: Level): AufgabeN {
  const z = zufall(seed);
  const ton = z.pick(vorzeichenToene(stufe));
  const nurName = stufe !== 3;
  const name = grundname(ton.stamm, ton.vz);
  const lagen = zwischen(-2, 10).filter((q) => violinTon(q).stamm === ton.stamm);
  return {
    id: VZ_SETZEN_ID,
    seed,
    format: "N",
    ...kopf(VORZEICHEN),
    titel: "Noten mit Vorzeichen setzen",
    auftrag: nurName ? `Setze ein ${name} ins Notensystem.` : `Setze die Note ${tonName(ton)} ins Notensystem.`,
    tipps: [
      "Der Name beginnt mit dem Buchstaben der Note, danach kommt die Endung. Setze zuerst den Buchstaben.",
      "Der Violinschlüssel umkreist die 2. Linie: Dort steht g′. Zähle von dort zum Buchstaben.".concat(nurName ? "" : " Die Striche am Namen sagen dir die Oktave: c′ steht auf der Hilfslinie unter dem System, c″ im 3. Zwischenraum."),
      stufe === 1
        ? "Die Endung -is zeigt ein Kreuz an. Wähle das Zeichen ♯ mit dem Knopf und setze es vor die Note."
        : stufe === 2
          ? "Die Endung -es oder -s zeigt ein b-Zeichen vor der Note an (des, es, as). Das erniedrigte h hat einen eigenen Namen: b. Wähle das Zeichen ♭ mit dem Knopf und setze es vor die Note."
          : "Die Endung -is zeigt ein Kreuz an (fis). Die Endung -es oder -s zeigt ein b-Zeichen an (des, es, as). Das erniedrigte h hat einen eigenen Namen: b. Wähle das Zeichen ♯ oder ♭ mit dem Knopf und setze es vor die Note.",
    ],
    erklaerung: nurName
      ? `${name} hat den Buchstaben ${grundname(ton.stamm, 0)} und ${ton.vz === 1 ? "ein Kreuz" : "ein b"}. Du kannst die Note an mehreren Stellen setzen: ${lagen.map((q) => `${lageText(q)} (${tonName({ ...violinTon(q), vz: ton.vz })})`).join(" oder ")}.`
      : `${tonName(ton)} hat den Buchstaben ${grundname(ton.stamm, 0)} und ${ton.vz === 1 ? "ein Kreuz" : "ein b"}. Die Note steht ${lageText(positionVon(ton, "violin"))}, das Zeichen steht davor.`,
    schluessel: "violin",
    ziel: ton,
    vorzeichen: true,
    ...(nurName ? { nurName: true } : {}),
  };
}

const SCHWARZ_ID = "mu6-schwarze-taste-name";

function schwarzeTasteAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const von = stufe === 3 ? 60 : z.pick([60, 72]);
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
    hinweis: kreuz ? "So heißt die Taste mit b. Gesucht ist der Name mit Kreuz." : "So heißt die Taste mit Kreuz. Gesucht ist der Name mit b.",
    fehlercode: "andere-schreibweise",
  };
  const pool: Omit<Option, "id">[] = [];
  // Nachbartasten: die nächste schwarze Taste links und rechts, im Bereich der Klaviatur
  for (const richtung of [1, -1]) {
    let n = m + richtung;
    while (n >= von && n <= bis && !istSchwarz(n)) n += richtung;
    if (n >= von && n <= bis) {
      pool.push({ text: nm(tonAusMidi(n, vz)), hinweis: "Das ist der Name einer Nachbartaste. Suche die Zweiergruppe und die Dreiergruppe der schwarzen Tasten und zähle von dort.", fehlercode: "nachbartaste" });
    }
  }
  // gleicher Buchstabe mit dem Vorzeichen der anderen Art, nur wenn auch das eine schwarze Taste ist (gis und ges, nie fes oder eis)
  const gleicherBuchstabe: Ton = { stamm: ziel.stamm, oktave: ziel.oktave, vz: kreuz ? -1 : 1 };
  if (aufSchwarz(gleicherBuchstabe)) {
    pool.push({
      text: nm(gleicherBuchstabe),
      hinweis: "Dieser Name gehört zu einer anderen Taste: Ein Kreuz erhöht die weiße Taste links davon, ein b erniedrigt die weiße Taste rechts davon.",
      fehlercode: "kreuz-b-verwechselt",
    });
  }
  // der Name der weißen Taste neben der markierten
  pool.push({
    text: nm({ stamm: ziel.stamm, oktave: ziel.oktave, vz: 0 }),
    hinweis: "Das ist der Name einer weißen Taste. Gesucht ist die markierte schwarze Taste.",
    fehlercode: "weisse-taste",
  });
  if (!mitOktave && !kreuz && ["e", "a", "h"].includes(ziel.stamm)) {
    pool.push({ text: `${ziel.stamm}es`, hinweis: "So wird der Name nicht gebildet. Prüfe, wie ein erniedrigter Ton heißt, wenn sein Buchstabe e, a oder h ist.", fehlercode: "namensbildung" });
  }
  if (mitOktave) {
    const m2 = m + (m + 12 <= bis ? 12 : -12);
    pool.unshift({
      text: nm(tonAusMidi(m2, vz)),
      hinweis: "Der Name stimmt, aber die Oktave nicht. Links beginnt c′, die Töne mit einem Strich liegen im linken Teil, die mit zwei Strichen im rechten.",
      fehlercode: "oktave",
    });
  }
  const gesehen = new Set([nm(ziel), andere.text]);
  const falsche: Omit<Option, "id">[] = [andere];
  for (const o of mitOktave ? [pool[0], ...z.mischen(pool.slice(1))] : z.mischen(pool)) {
    if (gesehen.has(o.text) || falsche.length === 3) continue;
    gesehen.add(o.text);
    falsche.push(o);
  }
  const { optionen, richtig } = mischeOptionen(z, { text: nm(ziel) }, falsche);
  const l = grundname(links.stamm, 0);
  const r = grundname(rechts.stamm, 0);
  return {
    id: SCHWARZ_ID,
    seed,
    format: "S",
    ...kopf(VORZEICHEN),
    titel: "Schwarze Tasten benennen",
    auftrag: `Wie heißt die markierte Taste mit ${kreuz ? "Kreuz" : "b"}?${mitOktave ? " Links beginnt c′." : ""}`,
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
    reiz: { art: "klaviatur", von, bis, markiert: [m] },
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Wissen: Kreuz, b, Auflösungszeichen

interface Antwort {
  text: string;
  hinweis: string;
  fehlercode: string;
}

/** Ein Begriff für die Frage „Was passt zur Beschreibung?“: Optionen sind zwei Zeichen und zwei Endungen, nie ein anderer Wortbau */
interface Begriff {
  text: string;
  art: "zeichen" | "endung";
  gruppe: "kreuz" | "b" | "aufloesung";
  /** Beschreibung als Satzglied (Reiz der Frage nach dem Begriff) */
  beschreibung: string;
  /** dritter Tipp in dieser Richtung */
  hilfe: string;
}

interface Regel {
  frage: string;
  antwort: string;
  /** typische falsche Antworten auf genau diese Frage, gleich gebaut wie die Antwort; die ersten `fest` kommen immer vor, der Rest wird gelost */
  falsch: readonly Antwort[];
  fest: number;
  tipps: Tipps;
  erklaerung: string;
  begriff?: Begriff;
}

const REGELN: readonly Regel[] = [
  {
    frage: "Was bewirkt ein Kreuz vor einer Note?",
    antwort: "Der Ton wird um einen Halbton höher.",
    falsch: [
      { text: "Der Ton wird um einen Ganzton höher.", hinweis: "Prüfe die Größe des Schritts: Ein Halbton geht von einer Taste zur nächsten, ein Ganzton sind zwei Tasten.", fehlercode: "halbton-ganzton" },
      { text: "Der Ton wird um einen Halbton tiefer.", hinweis: "Hier sind Kreuz und b vertauscht. Die beiden Zeichen wirken in entgegengesetzte Richtungen.", fehlercode: "kreuz-b-verwechselt" },
      { text: "Der Ton wird um eine Oktave höher.", hinweis: "Eine Oktave sind zwölf Halbtöne. Das ist viel mehr, als ein Vorzeichen bewirkt.", fehlercode: "oktave" },
      { text: "Der Ton wird nicht verändert.", hinweis: "Ein Vorzeichen verändert den Ton. Auf der Klaviatur klingen f und fis verschieden.", fehlercode: "vorzeichen-ohne-wirkung" },
    ],
    fest: 2,
    tipps: [
      "Stell dir die Klaviatur vor. Du spielst f und rückst dann zur nächsten Taste nach rechts.",
      "Gefragt ist die Richtung (höher oder tiefer) und die Größe des Schritts (Halbton oder Ganzton). Beides muss stimmen.",
      "Die nächste Taste neben f heißt fis. Es liegt keine Taste dazwischen. Überlege, wie weit dieser Schritt ist und in welche Richtung er geht.",
    ],
    erklaerung: "Ein Kreuz rückt den Ton auf die nächste Taste nach rechts: Aus f wird fis. Das ist ein Halbton höher.",
    begriff: {
      text: "Kreuz",
      art: "zeichen",
      gruppe: "kreuz",
      beschreibung: "Ein Zeichen vor der Note, das den Ton um einen Halbton erhöht.",
      hilfe: "Denk an die Klaviatur: Von f ist die nächste Taste rechts fis. Welches Zeichen gehört dazu?",
    },
  },
  {
    frage: "Was bewirkt ein b vor einer Note?",
    antwort: "Der Ton wird um einen Halbton tiefer.",
    falsch: [
      { text: "Der Ton wird um einen Ganzton tiefer.", hinweis: "Prüfe die Größe des Schritts: Ein Halbton geht von einer Taste zur nächsten, ein Ganzton sind zwei Tasten.", fehlercode: "halbton-ganzton" },
      { text: "Der Ton wird um einen Halbton höher.", hinweis: "Hier sind Kreuz und b vertauscht. Die beiden Zeichen wirken in entgegengesetzte Richtungen.", fehlercode: "kreuz-b-verwechselt" },
      { text: "Der Ton wird um eine Oktave tiefer.", hinweis: "Eine Oktave sind zwölf Halbtöne. Das ist viel mehr, als ein Vorzeichen bewirkt.", fehlercode: "oktave" },
      { text: "Der Ton wird nicht verändert.", hinweis: "Ein Vorzeichen verändert den Ton. Auf der Klaviatur klingen h und b verschieden.", fehlercode: "vorzeichen-ohne-wirkung" },
    ],
    fest: 2,
    tipps: [
      "Stell dir die Klaviatur vor. Du spielst d und rückst dann zur nächsten Taste nach links.",
      "Gefragt ist die Richtung (höher oder tiefer) und die Größe des Schritts (Halbton oder Ganzton). Beides muss stimmen.",
      "Die nächste Taste neben d heißt des. Es liegt keine Taste dazwischen. Überlege, wie weit dieser Schritt ist und in welche Richtung er geht.",
    ],
    erklaerung: "Ein b rückt den Ton auf die nächste Taste nach links: Aus d wird des. Das ist ein Halbton tiefer.",
    begriff: {
      text: "b-Zeichen",
      art: "zeichen",
      gruppe: "b",
      beschreibung: "Ein Zeichen vor der Note, das den Ton um einen Halbton erniedrigt.",
      hilfe: "Denk an die Klaviatur: Von d ist die nächste Taste links des. Welches Zeichen gehört dazu?",
    },
  },
  {
    frage: "Was bewirkt ein Auflösungszeichen vor einer Note?",
    antwort: "Der Ton klingt wieder ohne Vorzeichen.",
    falsch: [
      { text: "Der Ton wird um einen Halbton höher.", hinweis: "Das macht ein Kreuz. Denk an den Namen des Auflösungszeichens.", fehlercode: "kreuz-b-verwechselt" },
      { text: "Alle Vorzeichen im Stück gelten nicht mehr.", hinweis: "So weit reicht die Wirkung nicht. Das Auflösungszeichen betrifft nur den Ton, vor dem es steht.", fehlercode: "aufloesung-alle" },
      { text: "Der Ton wird um einen Halbton tiefer.", hinweis: "Das macht ein b. Denk an den Namen des Auflösungszeichens.", fehlercode: "kreuz-b-verwechselt" },
      { text: "Aus dem Kreuz wird ein b.", hinweis: "Das Zeichen tauscht nichts aus. Denk an den Namen des Auflösungszeichens.", fehlercode: "aufloesung-tauscht" },
    ],
    fest: 2,
    tipps: [
      "Das Wort steckt im Namen: Was wird bei einer „Auflösung“ aufgelöst?",
      "Das Zeichen sagt nichts über höher oder tiefer. Es betrifft ein Vorzeichen, das vorher galt.",
      "Nach einem fis mit Auflösungszeichen steht dort wieder f. Prüfe, welche Antwort dazu passt.",
    ],
    erklaerung: "Das Auflösungszeichen hebt ein Kreuz oder b auf, das vorher galt. Der Ton klingt dann wieder ohne Vorzeichen.",
    begriff: {
      text: "Auflösungszeichen",
      art: "zeichen",
      gruppe: "aufloesung",
      beschreibung: "Ein Zeichen vor der Note, das ein Kreuz oder ein b wieder aufhebt.",
      hilfe: "Das Wort sagt es: Das Zeichen löst ein anderes Zeichen wieder auf. Welche Antwort passt dazu?",
    },
  },
  {
    frage: "Was zeigt die Endung -is am Tonnamen an?",
    antwort: "Der Ton hat ein Kreuz, zum Beispiel fis.",
    falsch: [
      { text: "Der Ton hat ein b, zum Beispiel des.", hinweis: "Die Endung -es oder -s steht für ein b. Prüfe, welches Zeichen zu -is gehört.", fehlercode: "kreuz-b-verwechselt" },
      { text: "Der Ton hat ein Auflösungszeichen, zum Beispiel f.", hinweis: "Ein Ton mit Auflösungszeichen hat keine Endung. Er heißt wie der Ton ohne Vorzeichen.", fehlercode: "begriff-verwechselt" },
      { text: "Der Ton hat kein Vorzeichen, zum Beispiel g.", hinweis: "Ein Ton ohne Vorzeichen hat keine Endung. Hier ist der Name verändert.", fehlercode: "vorzeichen-uebersehen" },
    ],
    fest: 3,
    tipps: [
      "Denk an Namen wie fis, cis und gis. Was haben sie gemeinsam?",
      "Die Endung gehört zu einem der Zeichen vor der Note: Kreuz, b oder Auflösungszeichen.",
      "Aus f wird mit der Endung -is der Name fis. Welches Zeichen steht dann vor der Note f?",
    ],
    erklaerung: "Die Endung -is gehört zum Kreuz: Aus f wird fis, aus c wird cis.",
    begriff: {
      text: "Endung -is",
      art: "endung",
      gruppe: "kreuz",
      beschreibung: "Eine Silbe am Buchstaben, die zeigt: Die Note hat ein Kreuz. Aus f wird fis.",
      hilfe: "Denk an fis, cis und gis. Welche Silbe steht am Ende?",
    },
  },
  {
    frage: "Was zeigt die Endung -es am Tonnamen an?",
    antwort: "Der Ton hat ein b, zum Beispiel des.",
    falsch: [
      { text: "Der Ton hat ein Kreuz, zum Beispiel fis.", hinweis: "Das Kreuz hängt die Endung -is an. Prüfe, welches Zeichen zu -es gehört.", fehlercode: "kreuz-b-verwechselt" },
      { text: "Der Ton hat ein Auflösungszeichen, zum Beispiel e.", hinweis: "Ein Ton mit Auflösungszeichen hat keine Endung. Er heißt wie der Ton ohne Vorzeichen.", fehlercode: "begriff-verwechselt" },
      { text: "Der Ton hat kein Vorzeichen, zum Beispiel g.", hinweis: "Ein Ton ohne Vorzeichen hat keine Endung. Hier ist der Name verändert.", fehlercode: "vorzeichen-uebersehen" },
    ],
    fest: 3,
    tipps: [
      "Denk an Namen wie des, ges und as. Was haben sie gemeinsam?",
      "Die Endung gehört zu einem der Zeichen vor der Note: Kreuz, b oder Auflösungszeichen.",
      "Aus d wird mit der Endung -es der Name des. Welches Zeichen steht dann vor der Note d?",
    ],
    erklaerung: "Die Endung -es gehört zum b: Aus d wird des, aus g wird ges. Bei e und a heißt es nur es und as.",
    begriff: {
      text: "Endung -es",
      art: "endung",
      gruppe: "b",
      beschreibung: "Eine Silbe am Buchstaben, die zeigt: Die Note hat ein b. Aus d wird des.",
      hilfe: "Denk an des, ges und as. Welche Silbe steht am Ende?",
    },
  },
  {
    frage: "Welcher Ton heißt „b“?",
    antwort: "Das erniedrigte h.",
    falsch: [
      { text: "Das h ohne Vorzeichen.", hinweis: "Der Ton ohne Vorzeichen heißt h. Gesucht ist ein Ton mit Vorzeichen.", fehlercode: "h-b-verwechselt" },
      { text: "Das erniedrigte a.", hinweis: "Das erniedrigte a hat einen eigenen Namen, den du mit der Endung bilden kannst.", fehlercode: "namensbildung" },
      { text: "Das erniedrigte e.", hinweis: "Das erniedrigte e hat einen eigenen Namen, den du mit der Endung bilden kannst.", fehlercode: "namensbildung" },
      { text: "Das erniedrigte g.", hinweis: "Das erniedrigte g hat einen eigenen Namen, den du mit der Endung bilden kannst.", fehlercode: "namensbildung" },
      { text: "Das erniedrigte d.", hinweis: "Das erniedrigte d hat einen eigenen Namen, den du mit der Endung bilden kannst.", fehlercode: "namensbildung" },
    ],
    fest: 1,
    tipps: [
      "Die Reihe der Töne ohne Vorzeichen heißt c, d, e, f, g, a, h. Der Name b steht dort nicht.",
      "b ist der Name eines Tons mit b-Zeichen. Bei den meisten Tönen hängt man dafür eine Endung an: des, es, ges, as.",
      "Bei einem Buchstaben der Reihe geht das nicht, dort heißt der erniedrigte Ton einfach b. Welcher Buchstabe ist das?",
    ],
    erklaerung: "Das erniedrigte h hat einen eigenen Namen: b. Bei den anderen Tönen hängt man -es oder -s an.",
  },
  {
    frage: "Wie lange gilt ein Vorzeichen vor einer Note?",
    antwort: "Bis zum Ende des Takts, für Noten an derselben Stelle.",
    falsch: [
      { text: "Nur für die eine Note, vor der es steht.", hinweis: "Das Vorzeichen wirkt weiter: Auch die nächsten Noten an derselben Stelle sind betroffen.", fehlercode: "geltung-note" },
      { text: "Bis zum Ende des Stücks, für Noten an derselben Stelle.", hinweis: "So lange nicht: Vorher endet die Wirkung eines Vorzeichens vor einer Note.", fehlercode: "geltung-stueck" },
      { text: "Bis zum Ende der Zeile, für Noten an derselben Stelle.", hinweis: "Die Zeile ist nicht entscheidend. Denk an die Striche, die die Noten in Gruppen teilen.", fehlercode: "geltung-zeile" },
      { text: "Bis zur nächsten Pause, für Noten an derselben Stelle.", hinweis: "Eine Pause beendet die Wirkung nicht. Denk an die Striche, die die Noten in Gruppen teilen.", fehlercode: "geltung-pause" },
    ],
    fest: 2,
    tipps: [
      "Denk an einen Takt: Er endet mit einem Taktstrich. Was könnte dort geschehen?",
      "Zur Wahl stehen eine einzelne Note, ein Takt, eine Zeile, eine Pause oder das ganze Stück.",
      "Ein Vorzeichen gilt auch für die nächsten Noten an derselben Stelle. Überlege, welcher Strich dem ein Ende setzt.",
    ],
    erklaerung: "Ein Vorzeichen vor einer Note gilt bis zum Taktstrich für alle Noten an derselben Stelle im Notensystem. Im nächsten Takt gilt es nicht mehr.",
  },
  {
    frage: "Wie klingt fis im Vergleich zu f?",
    antwort: "fis klingt einen Halbton höher.",
    falsch: [
      { text: "fis klingt einen Ganzton höher.", hinweis: "Prüfe die Größe des Schritts: Ein Halbton geht von einer Taste zur nächsten, ein Ganzton sind zwei Tasten.", fehlercode: "halbton-ganzton" },
      { text: "fis klingt einen Halbton tiefer.", hinweis: "Hier sind Kreuz und b vertauscht. Schau auf die Endung von fis.", fehlercode: "kreuz-b-verwechselt" },
      { text: "fis klingt eine Oktave höher.", hinweis: "Eine Oktave sind zwölf Halbtöne. Das ist viel mehr, als ein Vorzeichen bewirkt.", fehlercode: "oktave" },
      { text: "fis klingt genauso hoch.", hinweis: "Ein Vorzeichen verändert den Ton. Auf der Klaviatur klingen f und fis verschieden.", fehlercode: "vorzeichen-ohne-wirkung" },
    ],
    fest: 2,
    tipps: [
      "Vergleiche die Namen: Welche Endung hat fis? Zu welchem Zeichen gehört sie?",
      "Gefragt ist die Richtung (höher oder tiefer) und die Größe des Schritts (Halbton oder Ganzton). Beides muss stimmen.",
      "Die nächste Taste neben f heißt fis. Es liegt keine Taste dazwischen. Prüfe, welche Antwort das beschreibt.",
    ],
    erklaerung: "fis ist f mit Kreuz. Das Kreuz rückt den Ton auf die nächste Taste nach rechts, einen Halbton höher.",
  },
  {
    frage: "Wie klingt des im Vergleich zu d?",
    antwort: "des klingt einen Halbton tiefer.",
    falsch: [
      { text: "des klingt einen Ganzton tiefer.", hinweis: "Prüfe die Größe des Schritts: Ein Halbton geht von einer Taste zur nächsten, ein Ganzton sind zwei Tasten.", fehlercode: "halbton-ganzton" },
      { text: "des klingt einen Halbton höher.", hinweis: "Hier sind Kreuz und b vertauscht. Schau auf die Endung von des.", fehlercode: "kreuz-b-verwechselt" },
      { text: "des klingt eine Oktave tiefer.", hinweis: "Eine Oktave sind zwölf Halbtöne. Das ist viel mehr, als ein Vorzeichen bewirkt.", fehlercode: "oktave" },
      { text: "des klingt genauso hoch.", hinweis: "Ein Vorzeichen verändert den Ton. Auf der Klaviatur klingen d und des verschieden.", fehlercode: "vorzeichen-ohne-wirkung" },
    ],
    fest: 2,
    tipps: [
      "Vergleiche die Namen: Welche Endung hat des? Zu welchem Zeichen gehört sie?",
      "Gefragt ist die Richtung (höher oder tiefer) und die Größe des Schritts (Halbton oder Ganzton). Beides muss stimmen.",
      "Die nächste Taste neben d heißt des. Es liegt keine Taste dazwischen. Prüfe, welche Antwort das beschreibt.",
    ],
    erklaerung: "des ist d mit b. Das b rückt den Ton auf die nächste Taste nach links, einen Halbton tiefer.",
  },
];

const BEGRIFFE = REGELN.filter((r) => r.begriff);
const REGELN_ID = "mu6-vorzeichen-regeln";

function regelnAufgabe(seed: number): AufgabeS {
  const z = zufall(seed);
  const begriffGesucht = z.next() < 0.5;
  return begriffGesucht ? regelnBegriff(seed, z) : regelnFrage(seed, z);
}

/** Frage nach der Bedeutung: die Antwort und drei typische Fehlvorstellungen zu genau dieser Frage */
function regelnFrage(seed: number, z: Zufall): AufgabeS {
  const ziel = z.pick(REGELN);
  const rest = z.mischen(ziel.falsch.slice(ziel.fest));
  const falsche = [...ziel.falsch.slice(0, ziel.fest), ...rest].slice(0, 3).map(({ text, hinweis, fehlercode }) => ({ text, hinweis, fehlercode }));
  const { optionen, richtig } = mischeOptionen(z, { text: ziel.antwort }, falsche);
  return {
    id: REGELN_ID,
    seed,
    format: "S",
    ...kopf(VORZEICHEN),
    titel: "Kreuz, b und Auflösungszeichen",
    auftrag: ziel.frage,
    tipps: ziel.tipps,
    erklaerung: ziel.erklaerung,
    optionen,
    richtig,
  };
}

/** Frage nach dem Begriff zu einer Beschreibung: zwei Zeichen und zwei Endungen, gleich gebaut */
function regelnBegriff(seed: number, z: Zufall): AufgabeS {
  const ziel = z.pick(BEGRIFFE);
  const b = ziel.begriff as Begriff;
  const gleich = z.pick(BEGRIFFE.filter((r) => r !== ziel && r.begriff?.art === b.art));
  const anderer = z.mischen(BEGRIFFE.filter((r) => r.begriff?.art !== b.art)).slice(0, 2);
  const falsche = [gleich, ...anderer].map((r) => {
    const x = r.begriff as Begriff;
    return {
      text: x.text,
      hinweis: `Das ist „${x.text}“: ${x.beschreibung} Gesucht ist etwas anderes.`,
      fehlercode: x.art !== b.art && x.gruppe === b.gruppe ? "zeichen-endung-verwechselt" : x.gruppe !== "aufloesung" && b.gruppe !== "aufloesung" ? "kreuz-b-verwechselt" : "begriff-verwechselt",
    };
  });
  const { optionen, richtig } = mischeOptionen(z, { text: b.text }, falsche);
  return {
    id: REGELN_ID,
    seed,
    format: "S",
    ...kopf(VORZEICHEN),
    titel: "Kreuz, b und Auflösungszeichen",
    auftrag: "Was passt zur Beschreibung?",
    tipps: [
      "Lies die Beschreibung genau: Geht es um ein Zeichen vor der Note oder um eine Silbe im Namen?",
      b.art === "zeichen" ? "Gesucht ist ein Zeichen vor der Note. Überlege, ob es den Ton höher, tiefer oder wieder normal macht." : "Gesucht ist eine Endung am Tonnamen. Überlege, zu welchem Zeichen vor der Note sie gehört.",
      b.hilfe,
    ],
    erklaerung: `Gemeint ist „${b.text}“: ${b.beschreibung}`,
    reiz: { art: "text", text: b.beschreibung },
    optionen,
    richtig,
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
    stufen: { 1: "Töne von h bis d′, nah am c′.", 2: "Töne von g bis e′.", 3: "Töne von f bis g′ mit mehr Hilfslinien." },
    generator: vergleichAufgabe,
  }),
  eintrag(BASS, {
    id: "mu6-bass-taste",
    format: "K",
    titel: "Taste zur Bassnote",
    beschreibung: "Zu einer Note im Bassschlüssel die passende Taste auf der Klaviatur tippen.",
    stufen: { 1: "Töne im System von G bis a, Klaviatur von F bis c′.", 2: "Auch Hilfslinien, Klaviatur von C bis e′.", 3: "Töne von C bis e′, Klaviatur von C bis e′." },
    generator: bassTasteAufgabe,
  }),
  eintrag(VORZEICHEN, {
    id: "mu6-vorzeichen-name",
    format: "S",
    titel: "Noten mit Vorzeichen benennen",
    beschreibung: "Den Namen einer Note mit Kreuz oder b bestimmen.",
    stufen: { 1: "Noten mit Kreuz: cis, dis, fis, gis, ais.", 2: "Noten mit b: des, es, ges, as, b.", 3: "Noten mit Kreuz oder b gemischt." },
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
    stufen: { 1: "Noten mit Kreuz, nur der Name zählt.", 2: "Noten mit b, nur der Name zählt.", 3: "Noten mit Kreuz oder b, die Oktave muss stimmen." },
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
    beschreibung: "Wirkung von Kreuz, b und Auflösungszeichen und die Namen mit -is und -es.",
    stufen: { 1: "Zeichen, Endungen und Gültigkeit im Takt." },
    generator: regelnAufgabe,
  }),
];
