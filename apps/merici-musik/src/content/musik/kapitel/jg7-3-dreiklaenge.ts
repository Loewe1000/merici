/**
 * Jahrgang 7, Kapitel 3 „Dreiklänge“: Aufbau von Dur und Moll, Dreiklänge bilden, Akkordsymbole und Umkehrungen.
 * Mengen je Stufe (packages/noten/src/akkord.ts): 1 = 6 Dreiklänge (C F G, a d e), 2 = 14 (alle Tonarten bis 3 Vorzeichen und ihre
 * Paralleltonarten), 3 = 23 (Herausforderung; mit Notenbild 22 ohne Fis-Dur). Ablenker sind deterministisch (feste Rangfolge).
 * Übungs-ids stehen als String-Literal in dieser Datei (der Selbsttest ordnet so zu).
 */
import { STAEMME, midi, positionVon, tonAn, type Schluessel, type Ton, type Vorzeichen } from "@schule/noten/src/tonhoehe";

/** Setzbereich des Notensystems (wie in MusikRunde.tsx): von a unter dem System bis c‴ darüber */
const SETZEN_MIN = -5;
const SETZEN_MAX = 13;
import {
  MENGE_1,
  einzeltonAblenker,
  gegenart,
  mengeFuer,
  nachbarTon,
  tonlistenAblenker,
  dreiklangOderNichts,
  type DreiklangId,
  type DreiklangStufe,
  type Stellung,
} from "@schule/noten/src/akkord";
import type { Level } from "../../types";
import type { AufgabeK, AufgabeN, AufgabeS, FalschTaste, FalschTon, Option } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import {
  akkordAnzeige,
  abstandSatz,
  artWort,
  bSatz,
  dk,
  dkName,
  dkSymbol,
  dkToene,
  ausgewogen,
  merkmaleVon,
  moeglicheDreiklaenge,
  ersteTexte,
  gross,
  halbtoeneText,
  halbtoeneVon,
  namenOptionen,
  nm,
  symbolOptionen,
  zwillingAusgleich,
  tastenFenster,
  tastenFensterFrei,
  terzWort,
  tonListe,
  waehleMitLage,
  waehleTonAblenker,
  tonFormVerraet,
  endungenPaarweise,
  ausgewogenOk,
  ausgewogenOderNichts,
  type DkKandidat,
  type Falsch,
  type TonKand,
} from "./dreiklang-hilfen";
import { eintrag, kopf, mischeOptionen, orientierung } from "./hilfen";

export const ORT_AUFBAU = "jg7-3-1";
export const ORT_BILDEN = "jg7-3-2";
export const ORT_SYMBOLE = "jg7-3-3";

const stufeVon = (stufe: Level): DreiklangStufe => stufe;

/** Namen-Ablenker, ausgewogen gewählt (die Lösung ist nicht die „Mitte“ der Optionen) */
function namenFalsche(z: Zufall, d: DreiklangId, stufe: Level, fassung: "noten" | "tonliste" | "tasten", stellung: Stellung = 0): Falsch[] {
  return namenOptionen(z, d, { stufe: stufeVon(stufe), fassung, stellung });
}

/** Menge für Notenbild-Aufgaben: Stufe 3 ohne die sechs Dreiklänge der Stufe 1, damit „schwer“ nicht „leicht“ wiederholt */
export const mengeNeu = (stufe: Level): readonly DreiklangId[] =>
  stufe === 3 ? mengeFuer(3, true).filter((d) => !MENGE_1.some((e) => dkName(e) === dkName(d))) : mengeFuer(stufeVon(stufe), true);

const dkFuer = (z: Zufall, stufe: Level, notenbild = false): DreiklangId => z.pick(mengeFuer(stufeVon(stufe), notenbild));
const schluesselFuer = (z: Zufall, stufe: Level, ersteStufeAuchBass = true): Schluessel => (stufe === 1 && !ersteStufeAuchBass ? "violin" : z.pick(["violin", "bass"] as const));

/** Beschreibung der Stufen (für Katalogeinträge) */
const HERAUSFORDERUNG = "(Herausforderung)";

// ---------------------------------------------------------------- 3.1 Aufbau von Dur und Moll

const AUFBAU_ID = "mu7-dk-aufbau";

const T1 = "Ein Dreiklang ist ein Turm aus zwei Terzen übereinander: Grundton, Terz, Quinte.";
const T2 = "Dur und Moll unterscheiden sich in der Terz. Die große Terz hat 4 Halbtöne, die kleine 3. Dur: große Terz unten, Moll: kleine Terz unten. Die Quinte hat immer 7 Halbtöne.";
const TERZ_DEF = "Eine Terz umfasst drei Buchstaben (zum Beispiel c, d, e).";

/** Terzfrage: Halbtöne zwischen zwei Tönen des Dreiklangs, Optionen 2 bis 5 (Lösung 3 oder 4), Hinweise je nach gewählter Zahl */
function terzfrage(seed: number, z: Zufall, d: DreiklangId): AufgabeS {
  const t = dkToene(d);
  const welche = z.int(0, 1);
  const a = t[welche];
  const b = t[welche + 1];
  const n = halbtoeneVon(a, b);
  // Fenster enthält immer 3 und 4, so ist die Lösung nicht allein an ihrer Lage im Fenster zu erkennen
  const start = z.pick([1, 2, 3, 4].filter((s0) => s0 <= Math.min(n, 7 - n) && Math.max(n, 7 - n) <= s0 + 3));
  const fenster = [start, start + 1, start + 2, start + 3];
  const mitVz = a.vz !== 0 || b.vz !== 0;
  const zusatz = mitVz ? ", und beachte die Vorzeichen" : "";
  const optionen: Option[] = fenster.map((x, i) => {
    const id = `o${i}`;
    if (x === n) return { id, text: String(x) };
    if (x === n + 1) {
      return { id, text: String(x), hinweis: `Du hast die Starttaste ${nm(a)} mitgezählt. Zähle nur die Schritte von ${nm(a)} bis ${nm(b)}${zusatz}.`, fehlercode: "zaehlfehler-zu-viel" };
    }
    if (x === 7 - n) {
      return { id, text: `${x}`, hinweis: `Zähle noch einmal von ${nm(a)} bis ${nm(b)}${zusatz}. Alle Tasten zählen mit, auch die schwarzen.`, fehlercode: "terz-groesse-vertauscht" };
    }
    if (x > n) return { id, text: String(x), hinweis: `Mit ${x} bist du über ${nm(b)} hinausgezählt. Zähle noch einmal Taste für Taste${zusatz}.`, fehlercode: "zaehlfehler-zu-viel" };
    return { id, text: String(x), hinweis: `Mit ${x} bist du schon vor ${nm(b)} angekommen. Zähle weiter, auch über schwarze Tasten${zusatz}.`, fehlercode: "zaehlfehler-zu-wenig" };
  });
  return {
    id: AUFBAU_ID,
    seed,
    format: "S",
    ...kopf(ORT_AUFBAU),
    titel: "Der Bauplan der Dreiklänge",
    auftrag: `Wie viele Halbtöne liegen zwischen dem ${welche + 1}. und dem ${welche + 2}. Ton?`,
    tipps: [
      T1,
      T2,
      mitVz
        ? `Zähle die Halbtöne von ${nm(a)} zu ${nm(b)}. Das Vorzeichen verändert den Abstand, auch die schwarzen Tasten zählen mit.`
        : `Stell dir ${nm(a)} und ${nm(b)} auf der Klaviatur vor und zähle die Tasten von ${nm(a)} bis ${nm(b)}, auch die schwarzen.`,
    ],
    erklaerung: `Von ${nm(a)} bis ${nm(b)} sind es ${halbtoeneText(n)}, das ist eine ${terzWort(n)}. ${TERZ_DEF} Im Dur-Dreiklang liegt die große Terz (4 Halbtöne) unten, darüber die kleine Terz (3 Halbtöne). Im Moll-Dreiklang ist es umgekehrt.`,
    reiz: { art: "text", text: `Dreiklang ${tonListe(t)}` },
    optionen,
    richtig: `o${fenster.indexOf(n)}`,
  };
}

/** Bauplan lesen (Stufe 1): aus der Tonliste den Namen bilden */
function bauplan(seed: number, z: Zufall, d: DreiklangId): AufgabeS {
  const t = dkToene(d);
  const n1 = halbtoeneVon(t[0], t[1]);
  const n2 = halbtoeneVon(t[1], t[2]);
  const { optionen, richtig } = mischeOptionen(z, { text: dkName(d) }, namenFalsche(z, d, 1, "tonliste"));
  return {
    id: AUFBAU_ID,
    seed,
    format: "S",
    ...kopf(ORT_AUFBAU),
    titel: "Der Bauplan der Dreiklänge",
    auftrag: "Welcher Dreiklang ist das?",
    tipps: [
      T1,
      T2,
      `Der erste Ton der Liste ist ${nm(t[0])}. Zähle die Halbtöne zum zweiten Ton: Eine große Terz (4) unten gehört zu Dur, eine kleine Terz (3) unten zu Moll.`,
    ],
    erklaerung: `Der Turm ${tonListe(t)} beginnt auf ${nm(t[0])}. Von ${nm(t[0])} bis ${nm(t[1])} sind es ${halbtoeneText(n1)} (${terzWort(n1)}), von ${nm(t[1])} bis ${nm(t[2])} ${halbtoeneText(n2)} (${terzWort(n2)}). Das ist ein ${artWort(d.art)}-Dreiklang: ${dkName(d)}.${bSatz(d)}`,
    reiz: { art: "text", text: `Dreiklang ${tonListe(t)}` },
    optionen,
    richtig,
  };
}

const alsGrundton = (t: Pick<Ton, "stamm" | "vz">) => ({ stamm: t.stamm, vz: t.vz });
const buchstabeVersetzt = (s: Ton["stamm"], n: number): Ton["stamm"] => STAEMME[(STAEMME.indexOf(s) + n + 7) % 7];

/** Stufe 2: die Terz verändern und den neuen Dreiklang benennen */
function veraendern(seed: number, z: Zufall): AufgabeS {
  const imPool = (k: DreiklangId) => mengeFuer(2, false).some((e) => dkName(e) === dkName(k));
  const kandG = mengeFuer(2, false).filter((k) => {
    const gg = dreiklangOderNichts(k.grundton, gegenart(k.art));
    return !!gg && imPool({ grundton: k.grundton, art: gegenart(k.art) });
  });
  const g = z.pick(kandG);
  const zuMoll = g.art === "dur";
  const ziel: DreiklangId = { grundton: g.grundton, art: gegenart(g.art) };
  const von = dkToene(g);
  const nach = dkToene(ziel);
  const grund = g.grundton;
  const gleich = (k: DreiklangId) => `${dkName(k)} hat den Grundton ${nm(k.grundton)}. Beim Verändern der Terz bleibt der Grundton ${nm(grund)} gleich.`;
  const mk = (grundton: DreiklangId["grundton"], art: DreiklangId["art"], code: string, hinweis: (k: DreiklangId) => string): DkKandidat => ({ grundton, art, code, hinweis: hinweis({ grundton, art }) });
  const kand: (DkKandidat | undefined)[] = [
    mk(grund, g.art, "veraenderung-nicht-beachtet", (k) => `${dkName(k)} ist der Dreiklang vor der Änderung. Die Terz soll sich ändern, also muss sich auch die Art ändern.`),
    grund.stamm === "h" ? mk({ stamm: "h", vz: grund.vz === 0 ? -1 : 0 }, ziel.art, "b-h-verwechselt", (k) => `${dkName(k)} steht auf ${nm(k.grundton)}, und im Deutschen liegt b einen Halbton unter h. Welcher der beiden Töne steht hier unten?`) : undefined,
    mk(alsGrundton(von[1]), ziel.art, "terz-als-grundton", (k) => `${nm(k.grundton)} ist die Terz des alten Dreiklangs, nicht sein Grundton. Der Grundton ${nm(grund)} bleibt gleich.`),
    ...([1, -1] as const).map((r) => {
      const n = nachbarTon({ ...grund, oktave: 4 }, r);
      return mk(alsGrundton(n), ziel.art, "grundton-verschoben", gleich);
    }),
    ...([1, -1] as const).map((n) => mk({ stamm: buchstabeVersetzt(grund.stamm, n), vz: 0 as const }, ziel.art, "grundton-buchstabe-daneben", gleich)),
    // dieselben Grundtöne in der anderen Art, damit unter den Ablenkern auch ein zweites Dur/Moll-Paar stehen kann
    mk(alsGrundton(von[1]), g.art, "terz-als-grundton", (k) => `${nm(k.grundton)} ist die Terz des alten Dreiklangs, nicht sein Grundton. Der Grundton ${nm(grund)} bleibt gleich.`),
    ...([1, -1] as const).map((n) => mk({ stamm: buchstabeVersetzt(grund.stamm, n), vz: 0 as const }, g.art, "grundton-buchstabe-daneben", gleich)),
  ];
  const alle = moeglicheDreiklaenge(ziel, 2, kand);
  const gewaehlt = ausgewogen(z, ziel, alle, merkmaleVon);
  const gleichGrund = alle.find((k) => k.code === "veraenderung-nicht-beachtet");
  if (gleichGrund && !gewaehlt.includes(gleichGrund)) gewaehlt[z.int(0, gewaehlt.length - 1)] = gleichGrund;
  const falsche: Falsch[] = zwillingAusgleich(z, ziel, gewaehlt, alle).map((k) => ({ text: k.text, hinweis: k.hinweis, fehlercode: k.code }));
  const { optionen, richtig } = mischeOptionen(z, { text: dkName(ziel) }, falsche);
  const richtung = zuMoll ? "tiefer" : "höher";
  return {
    id: AUFBAU_ID,
    seed,
    format: "S",
    ...kopf(ORT_AUFBAU),
    titel: "Der Bauplan der Dreiklänge",
    auftrag: "Welcher Dreiklang entsteht?",
    tipps: [
      T1,
      T2,
      `Die Terz von ${tonListe(von)} ist ${nm(von[1])}. Welcher Ton liegt einen Halbton ${richtung}? Wie heißt der Dreiklang dann?`,
    ],
    erklaerung: `Aus ${dkName(g)} wird ${dkName(ziel)}: Die Terz ${nm(von[1])} rutscht einen Halbton ${richtung} auf ${nm(nach[1])}. Der neue Dreiklang ${tonListe(nach)} hat unten eine ${terzWort(halbtoeneVon(nach[0], nach[1]))} und darüber eine ${terzWort(halbtoeneVon(nach[1], nach[2]))}. Grundton und Quinte bleiben gleich.${bSatz(ziel)}`,
    reiz: { art: "text", text: `Dreiklang ${tonListe(von)}. Die Terz wird einen Halbton ${richtung}.` },
    optionen,
    richtig,
  };
}

/** Terzfolge als Halbtonpaare: Optionen aus großen und kleinen Terzen (3 + 4, 4 + 3, 3 + 3, 4 + 4), die Summe allein entscheidet also nicht */
function terzfolge(seed: number, z: Zufall, d: DreiklangId): AufgabeS {
  const t = dkToene(d);
  const n1 = halbtoeneVon(t[0], t[1]);
  const n2 = halbtoeneVon(t[1], t[2]);
  const text = (a: number, b: number) => `${a} + ${b} Halbtöne`;
  const mitVz = t.some((x) => x.vz !== 0);
  // Ein Hinweis für alle Ablenker: Er darf nicht verraten, welche der zwei Zahlen schon stimmt (sonst bleibt nur eine Option übrig)
  const hinweis = `Mindestens eine der zwei Zahlen passt nicht. Zähle von ${nm(t[0])} bis ${nm(t[1])} und dann von ${nm(t[1])} bis ${nm(t[2])} Taste für Taste, auch die schwarzen${mitVz ? ", und achte auf die Vorzeichen" : ""}.`;
  const paare = ([[3, 4], [4, 3], [3, 3], [4, 4]] as const).filter(([a, b]) => !(a === n1 && b === n2));
  const falsche: Falsch[] = paare.map(([a, b]) => ({
    text: text(a, b),
    hinweis,
    fehlercode:
      a === n2 && b === n1 && a !== b
        ? "terz-reihenfolge-vertauscht"
        : a !== n1
          ? a < n1 ? "zaehlfehler-zu-wenig" : "zaehlfehler-zu-viel"
          : b < n2 ? "zaehlfehler-zu-wenig" : "zaehlfehler-zu-viel",
  }));
  const { optionen, richtig } = mischeOptionen(z, { text: text(n1, n2) }, falsche);
  return {
    id: AUFBAU_ID,
    seed,
    format: "S",
    ...kopf(ORT_AUFBAU),
    titel: "Der Bauplan der Dreiklänge",
    auftrag: "Wie viele Halbtöne liegen von unten nach oben zwischen den drei Tönen?",
    tipps: [T1, T2, `Zähle die Halbtöne von ${nm(t[0])} zu ${nm(t[1])}, dann von ${nm(t[1])} zu ${nm(t[2])}.${mitVz ? " Vorzeichen verändern den Abstand." : ""}`],
    erklaerung: `Von ${nm(t[0])} bis ${nm(t[1])} sind es ${halbtoeneText(n1)}, von ${nm(t[1])} bis ${nm(t[2])} ${halbtoeneText(n2)}. ${TERZ_DEF} Im Dur-Dreiklang liegt die große Terz unten, im Moll-Dreiklang die kleine. Hier ist es ${dkName(d)}.${bSatz(d)}`,
    reiz: { art: "text", text: `Dreiklang ${tonListe(t)}` },
    optionen,
    richtig,
  };
}

function aufbauAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  if (stufe === 1) {
    const art = z.int(0, 2);
    const d = dkFuer(z, 1);
    return art === 0 ? bauplan(seed, z, d) : art === 1 ? terzfrage(seed, z, d) : terzfolge(seed, z, d);
  }
  if (stufe === 2) return veraendern(seed, z);
  const d = dkFuer(z, 3);
  return z.next() < 0.5 ? terzfolge(seed, z, d) : terzfrage(seed, z, d);
}

// ---------------------------------------------------------------- Welcher Dreiklang ist markiert? (Klaviatur)

const TASTEN_ID = "mu7-dk-tasten";

function tastenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const d = dkFuer(z, stufe);
  const oktave = z.pick([3, 4]);
  const toene = dkToene(d, oktave);
  const midis = toene.map(midi);
  const { von, bis } = tastenFenster(z, midis);
  const { optionen, richtig } = mischeOptionen(z, { text: dkName(d) }, namenFalsche(z, d, stufe, "tasten"));
  const n1 = halbtoeneVon(toene[0], toene[1]);
  const n2 = halbtoeneVon(toene[1], toene[2]);
  return {
    id: TASTEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_AUFBAU),
    titel: "Welcher Dreiklang ist markiert?",
    auftrag: "Welcher Dreiklang ist markiert?",
    tipps: [
      "Finde die Namen der markierten Tasten und zähle die Halbtöne zwischen ihnen. Alle Tasten zählen mit, auch die schwarzen.",
      "Entscheidend ist der Abstand vom tiefsten zum mittleren Ton: 4 Halbtöne sind die große Terz (Dur), 3 Halbtöne die kleine Terz (Moll). Der Name entsteht aus dem tiefsten Ton und der Art.",
      `Der tiefste Ton ist ${nm(toene[0])}, der mittlere ${nm(toene[1])}. Zähle von ${nm(toene[0])} aus Taste für Taste bis ${nm(toene[1])}.`,
    ],
    erklaerung: `Zwischen ${nm(toene[0])} und ${nm(toene[1])} liegen ${halbtoeneText(n1)}, das ist eine ${terzWort(n1)}. Von ${nm(toene[1])} bis ${nm(toene[2])} sind es ${halbtoeneText(n2)}. Der Dreiklang ist ${dkName(d)}.${bSatz(d)}`,
    reiz: { art: "klaviatur", von, bis, markiert: midis, namen: orientierung(von, bis, midis) },
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Dreiklänge im Notenbild

const NOTEN_ID = "mu7-dk-noten";

function notenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const schluessel = schluesselFuer(z, stufe);
  const { dk: d, toene } = waehleMitLage(z, mengeNeu(stufe), schluessel);
  const { optionen, richtig } = mischeOptionen(z, { text: dkName(d) }, namenFalsche(z, d, stufe, "noten"));
  const n1 = halbtoeneVon(toene[0], toene[1]);
  return {
    id: NOTEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_AUFBAU),
    titel: "Dreiklänge im Notenbild",
    auftrag: "Welcher Dreiklang ist abgebildet?",
    tipps: [
      "Die drei Noten stehen im Turm übereinander, entweder auf drei Linien oder in drei Zwischenräumen. Die unterste ist der Grundton.",
      "Bestimme den Namen des Grundtons, dann die Halbtöne bis zur mittleren Note: 4 sind Dur, 3 sind Moll. Vorzeichen verändern die Abstände.",
      `Der Grundton ist ${nm(toene[0])}, die mittlere Note ${nm(toene[1])}. Zähle von ${nm(toene[0])} Halbton für Halbton bis ${nm(toene[1])}.`,
    ],
    erklaerung: `Der unterste Ton ist ${nm(toene[0])}. Bis zur mittleren Note sind es ${halbtoeneText(n1)}, eine ${terzWort(n1)}, darüber folgt eine ${terzWort(halbtoeneVon(toene[1], toene[2]))}. Das ist ein ${artWort(d.art)}-Dreiklang: ${dkName(d)}.${bSatz(d)}`,
    reiz: akkordAnzeige(toene, schluessel),
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- 3.2 Dreiklänge bilden

type Rolle = 0 | 1 | 2;
/** Eine Zählweise für alle Texte der Gruppe: Der Ausgangston zählt als 1 (wie bei „Eine Terz umfasst drei Buchstaben“) */
const STUFEN_REGEL = "Die Terz ist der 3. Buchstabe ab dem Grundton, die Quinte der 5., der Grundton zählt als 1.";
/** Der wievielte Buchstabe ist `t` ab `von` (aufwärts, `von` zählt als 1)? */
const buchstabeNr = (von: Pick<Ton, "stamm">, t: Pick<Ton, "stamm">) => ((STAEMME.indexOf(t.stamm) - STAEMME.indexOf(von.stamm) + 7) % 7) + 1;
const ROLLEN = ["der Grundton", "die Terz", "die Quinte"] as const;
const ROLLEN_AKK = ["den Grundton", "die Terz", "die Quinte"] as const;

/** Der Ton, der denselben Buchstaben wie `ton` hat, mit einem anderen Vorzeichen (gleiche Oktave, Vorzeichen aus der Tonhöhe) */
function mitHoehe(stamm: Ton["stamm"], oktave: number, hoehe: number): Ton | undefined {
  const ohne: Ton = { stamm, oktave, vz: 0 };
  const vz = hoehe - midi(ohne);
  return vz >= -1 && vz <= 1 ? { ...ohne, vz: vz as -1 | 0 | 1 } : undefined;
}

const gebraeuchlichText = (t: Ton | undefined): t is Ton => !!t && !["ces", "his", "eis", "fes"].includes(nm(t));

const FEHLT_ID = "mu7-dk-fehlender-ton";

/** Dieselbe Taste anders geschrieben (cis zu des); undefined, wenn so kein gebräuchlicher Name entsteht */
function mitHoeheAnders(t: Ton): Ton | undefined {
  const m = midi(t);
  for (const stamm of STAEMME) {
    if (stamm === t.stamm) continue;
    for (const oktave of [t.oktave - 1, t.oktave, t.oktave + 1]) {
      const k = mitHoehe(stamm, oktave, m);
      if (gebraeuchlichText(k)) return k;
    }
  }
  return undefined;
}

/** Ein Ton mit Buchstabe `stamm` und Tonhöhe `hoehe` in irgendeiner Oktave (undefined, wenn dafür ein Doppelvorzeichen nötig wäre) */
function tonAufHoehe(stamm: Ton["stamm"], hoehe: number): Ton | undefined {
  for (let oktave = 1; oktave <= 7; oktave++) {
    const t = mitHoehe(stamm, oktave, hoehe);
    if (t) return t;
  }
  return undefined;
}

const HALBTON = "quinte-halbton-falsch";

/**
 * Kandidaten für den fehlenden oder gesuchten Ton: `alt` ist die frühere Rangfolge (bleibt, wenn ihre Form nichts verrät),
 * `neu` sind weitere Denkfehler (Quarte, Quinte von der Terz aus, Buchstabe daneben mit Vorzeichen), damit die Lösung nie die
 * Mitte zweier Halbton-Nachbarn oder die einzige Option mit ihrer Endung ist.
 * `benannt`: Der Grundton darf in Hinweisen genannt werden (Stufe 1 und 2, oder der Dreiklang ist mit Namen gegeben).
 * `mitRolle`: Auch Terz statt Quinte (und umgekehrt) anbieten, wenn dieser Ton nicht schon im Bild steht.
 */
function tonKandidaten(d: DreiklangId, toene: readonly Ton[], rolle: Rolle, benannt: boolean, mitRolle = false, natuerlich = false): { alt: (TonKand | undefined)[]; neu: (TonKand | undefined)[] } {
  const ziel = toene[rolle];
  const g = nm(toene[0]);
  const artBez = benannt ? dkName(d) : `einem ${artWort(d.art)}-Dreiklang`;
  const alt: (TonKand | undefined)[] = [];
  const neu: (TonKand | undefined)[] = [];
  const text = (t: Ton | undefined, hinweis: (t: Ton) => string, code: string): TonKand | undefined => (gebraeuchlichText(t) ? { text: nm(t), hinweis: hinweis(t), fehlercode: code, ton: t } : undefined);
  const buchstabe = (t: Ton, n: number, vz: Ton["vz"] = 0): Ton => ({ ...t, stamm: buchstabeVersetzt(t.stamm, n), vz });
  const halbHinweis = (t: Ton) => {
    const n = (((midi(t) - midi(toene[0])) % 12) + 12) % 12;
    return benannt ? `${abstandSatz(toene[0], t, n)} Passt das zu ${artBez}?` : `Vom Grundton bis ${nm(t)} sind es ${halbtoeneText(n)}. Passt das zu ${artBez}?`;
  };
  const nr = rolle === 2 ? 5 : 3;
  const rolleWort = rolle === 2 ? "Die Quinte" : "Die Terz";
  const buchHinweis = (t: Ton) => {
    const k = buchstabeNr(toene[0], t);
    if (!benannt) return `${nm(t)} ist nicht der ${nr}. Buchstabe ab dem Grundton. Bestimme zuerst, welcher der beiden Töne der Grundton ist, und zähle von dort, er zählt als 1.`;
    return k === 1 ? `${nm(t)} hat denselben Buchstaben wie ${g}. ${rolleWort} ist der ${nr}. Buchstabe, ${g} zählt als 1.` : `${nm(t)} ist der ${k}. Buchstabe ab ${g}, ${g} zählt als 1. ${rolleWort} ist der ${nr}.`;
  };
  const terz = toene[1];
  if (rolle === 1) {
    const gegen = dreiklangOderNichts(d.grundton, gegenart(d.art));
    alt.push(text(gegen?.[1], halbHinweis, "dur-moll-vertauscht"));
    alt.push(text(mitHoeheAnders(ziel), buchHinweis, "schreibweise-falsch"));
    for (const n of [1, -1]) alt.push(text(buchstabe(ziel, n), buchHinweis, "buchstabe-daneben"));
    for (const n of [1, -1]) neu.push(text(buchstabe(ziel, n, ziel.vz), buchHinweis, "buchstabe-daneben"));
    if (mitRolle) neu.push(text(toene[2], (t) => `${nm(t)} ist der 5. Buchstabe ab ${g}, also die Quinte. Prüfe, welcher Ton gesucht ist.`, "rolle-falsch"));
    if (gegen) neu.push(text(mitHoeheAnders(gegen[1]), buchHinweis, "schreibweise-falsch"));
    if (natuerlich) {
      // Denkfehler ohne Vorzeichen: Terz über der Quinte statt über dem Grundton, Terz unter dem Grundton
      const quinte = toene[2];
      neu.push(text(buchstabe(ziel, 4), (t) => `${nm(t)} ist die Terz über der Quinte ${nm(quinte)}. ${rolleWort} zählst du vom Grundton ${g} aus, ${g} zählt als 1.`, "rolle-falsch"));
      neu.push(text(buchstabe(ziel, 3), (t) => `${nm(t)} liegt eine Terz unter ${g}. ${rolleWort} zählst du von ${g} aus aufwärts, ${g} zählt als 1.`, "buchstabe-daneben"));
    }
  } else if (rolle === 2) {
    for (const r of [1, -1] as const) alt.push(text(nachbarTon(ziel, r), halbHinweis, HALBTON));
    alt.push(text(buchstabe(ziel, -1), buchHinweis, "buchstabe-daneben"));
    alt.push(text(mitHoeheAnders(ziel), buchHinweis, "schreibweise-falsch"));
    alt.push(text(buchstabe(ziel, 1), buchHinweis, "buchstabe-daneben"));
    neu.push(text(tonAufHoehe(buchstabeVersetzt(toene[0].stamm, 3), midi(toene[0]) + 5), buchHinweis, "buchstabe-daneben"));
    neu.push(
      text(
        tonAufHoehe(buchstabeVersetzt(terz.stamm, 4), midi(terz) + 7),
        (t) =>
          benannt
            ? `${nm(t)} liegt sieben Halbtöne über der Terz ${nm(terz)}. Die Quinte zählst du vom Grundton ${g} aus.`
            : `${nm(t)} liegt sieben Halbtöne über dem oberen der beiden Töne. Bestimme zuerst, welcher der beiden Töne der Grundton ist, und zähle von dort aus.`,
        "rolle-falsch",
      ),
    );
    if (mitRolle) neu.push(text(terz, (t) => `${nm(t)} ist der 3. Buchstabe ab ${g}, also die Terz. Prüfe, welcher Ton gesucht ist.`, "rolle-falsch"));
    for (const n of [1, -1]) neu.push(text(buchstabe(ziel, n, ziel.vz), buchHinweis, "buchstabe-daneben"));
    if (natuerlich) {
      // Denkfehler ohne Vorzeichen: Quinte von der Terz aus gezählt, nur einen Buchstaben weiter
      neu.push(text(buchstabe(ziel, 2), (t) => `${nm(t)} ist der 5. Buchstabe ab der Terz ${nm(terz)}. ${rolleWort} zählst du vom Grundton ${g} aus, ${g} zählt als 1.`, "rolle-falsch"));
      neu.push(text(buchstabe(ziel, -3), buchHinweis, "buchstabe-daneben"));
    }
  } else {
    // Grundton fehlt: gezeigt sind Terz und Quinte
    const falschGezaehlt = d.art === "dur" ? 3 : 4;
    const abwaerts = (t: Ton) =>
      benannt
        ? `${nm(t)} ist von der Terz ${nm(terz)} abwärts der ${buchstabeNr(t, terz)}. Buchstabe, ${nm(terz)} zählt als 1. Der Grundton ist der 3.`
        : `${nm(t)} ist von der Terz abwärts nicht der 3. Buchstabe, die Terz zählt als 1. Bestimme zuerst, welcher der beiden Töne die Terz ist.`;
    const rolleHinweis = (t: Ton) =>
      benannt
        ? `${nm(t)} läge sieben Halbtöne über der Terz ${nm(terz)}. Prüfe, welche Rolle die zwei gezeigten Töne im Dreiklang haben.`
        : `${nm(t)} läge sieben Halbtöne über dem unteren der beiden Töne. Prüfe, welche Rolle die zwei gezeigten Töne im Dreiklang haben.`;
    const halbRueck = (t: Ton) => `${abstandSatz(t, terz, midi(terz) - midi(t))} Passt das zu ${artBez}?`;
    alt.push(text(mitHoehe(ziel.stamm, ziel.oktave, midi(terz) - falschGezaehlt), halbRueck, "dur-moll-vertauscht"));
    alt.push(text(buchstabe(ziel, 1), abwaerts, "grundton-stufe-falsch"));
    alt.push(text(mitHoehe(buchstabeVersetzt(terz.stamm, 4), terz.oktave, midi(terz) + 7), rolleHinweis, "rolle-falsch"));
    alt.push(text(buchstabe(ziel, -1), abwaerts, "grundton-stufe-falsch"));
    for (const vz of [0, 1, -1] as const) {
      if (vz !== ziel.vz) alt.push(text({ ...ziel, vz }, (t) => `${abstandSatz(t, terz, midi(terz) - midi(t))} Prüfe, ob der Grundton ein Vorzeichen braucht.`, "vorzeichen-falsch"));
    }
    for (const n of [1, -1]) neu.push(text(buchstabe(ziel, n, ziel.vz), abwaerts, "grundton-stufe-falsch"));
    neu.push(text(buchstabe(ziel, -2), abwaerts, "grundton-stufe-falsch"));
    neu.push(text(tonAufHoehe(buchstabeVersetzt(terz.stamm, 4), midi(terz) + 7), rolleHinweis, "rolle-falsch"));
  }
  if (!natuerlich && rolle !== 0) {
    // Nachbarbuchstaben mit anderem Vorzeichen (gis, ges neben a): weitere Endungen, damit keine Endung allein steht
    for (const n of [1, -1]) for (const vz of [1, -1] as const) if (vz !== ziel.vz) neu.push(text(buchstabe(ziel, n, vz), buchHinweis, "buchstabe-daneben"));
  }
  return { alt, neu };
}

const ohneTon = ({ ton: _t, ...f }: TonKand): Falsch => f;
const halbtonZahl = (f: readonly Falsch[]) => f.filter((x) => x.fehlercode === HALBTON).length;

/**
 * Drei Ablenker für einen einzelnen Ton: die frühere Auswahl, wenn ihre Form nichts verrät und höchstens ein Halbton-Nachbar der
 * Quinte dabei ist; sonst neu gewählt (ein Halbton-Nachbar mit zufälliger Richtung, dazu andere Denkfehler).
 */
function einzeltonAuswahl(z: Zufall, ziel: Ton, alt: readonly TonKand[], k: { alt: (TonKand | undefined)[]; neu: (TonKand | undefined)[] }, natuerlich = false): Falsch[] {
  if (natuerlich) {
    // Stufe 1: Die Lösung hat nie ein Vorzeichen, also auch die Ablenker nicht (sonst wäre sie an der Form zu erkennen)
    const ohne = (l: (TonKand | undefined)[]) => l.filter((x) => x && x.ton.vz === 0 && x.fehlercode !== HALBTON);
    return waehleTonAblenker(z, ziel, [...ohne(k.neu), ...ohne(k.alt)]);
  }
  if (alt.length === 3 && halbtonZahl(alt) <= 1 && !tonFormVerraet(ziel, alt.map((a) => a.ton)) && endungenPaarweise(ziel, alt.map((a) => a.ton))) return alt.map(ohneTon);
  const halb = z.mischen(k.alt.filter((x) => x?.fehlercode === HALBTON));
  const rest = k.alt.filter((x) => x?.fehlercode !== HALBTON);
  // Reihenfolge der Rangliste: ein Halbton-Nachbar zuerst, dann die übrigen alten und die neuen Denkfehler im Wechsel
  const neuListe = [...k.neu];
  const gemischt: (TonKand | undefined)[] = [halb[0]];
  while (rest.length || neuListe.length) {
    if (neuListe.length) gemischt.push(neuListe.shift());
    if (rest.length) gemischt.push(rest.shift());
  }
  gemischt.push(...halb.slice(1));
  return waehleTonAblenker(z, ziel, gemischt, { einmal: [HALBTON], endungPaarweise: true });
}

/** Ablenker für den fehlenden Ton im Notenbild, Hinweise aus der gewählten Option */
function fehlenderTonAblenker(z: Zufall, d: DreiklangId, toene: readonly Ton[], rolle: Rolle, stufe: Level): Falsch[] {
  const k = tonKandidaten(d, toene, rolle, stufe !== 3, false, stufe === 1);
  const alt = ersteTexte(nm(toene[rolle]), k.alt) as TonKand[];
  return einzeltonAuswahl(z, toene[rolle], alt, k, stufe === 1);
}

function fehlenderTonAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const schluessel = stufe === 1 ? "violin" : z.pick(["violin", "bass"] as const);
  const rolle = (stufe === 3 ? z.int(0, 2) : z.int(1, 2)) as Rolle;
  const { dk: d, toene } = waehleMitLage(z, mengeNeu(stufe), schluessel);
  const ziel = toene[rolle];
  const gezeigt = toene.filter((_, i) => i !== rolle);
  const falsche = fehlenderTonAblenker(z, d, toene, rolle, stufe);
  const { optionen, richtig } = mischeOptionen(z, { text: nm(ziel) }, falsche);
  const name = stufe === 3 ? `ein ${artWort(d.art)}-Dreiklang` : dkName(d);
  const t = dkToene(d);
  const halb = rolle === 0 ? halbtoeneVon(toene[0], toene[1]) : halbtoeneVon(toene[0], ziel);
  const anders = mitHoeheAnders(ziel);
  const zaehlauftrag = rolle === 1 ? "bis zum 3. Buchstaben" : "bis zum 5. Buchstaben";
  return {
    id: FEHLT_ID,
    seed,
    format: "S",
    ...kopf(ORT_BILDEN),
    titel: "Der fehlende Ton im Dreiklang",
    auftrag: "Welcher Ton fehlt?",
    tipps: [
      "Ein Dreiklang steht im Terzturm: Grundton, Terz, Quinte. Du nimmst vom Grundton aus jeden zweiten Buchstaben.",
      stufe === 3
        ? "Bestimme zuerst die Rolle der zwei Töne über ihren Abstand: Dur: 4 Halbtöne sind Grundton und Terz, 3 Terz und Quinte, 7 Grundton und Quinte. Moll: 3 Grundton und Terz, 4 Terz und Quinte, 7 Grundton und Quinte. Dann zählst du Buchstaben und Halbtöne."
        : "Bestimme zuerst den Buchstaben (jeder zweite), dann das Vorzeichen: Die Terz liegt 4 Halbtöne (Dur) oder 3 (Moll) über dem Grundton, die Quinte 7.",
      rolle === 0
        ? "Gesucht ist der Grundton. Zähle von der Terz aus abwärts bis zum 3. Buchstaben, die Terz zählt als 1. Prüfe dann das Vorzeichen."
        : `Gesucht ist ${ROLLEN[rolle]}. ${stufe === 3 ? "Vom Grundton" : `Von ${nm(toene[0])}`} aus zählst du ${zaehlauftrag}, ${stufe === 3 ? "der Grundton" : nm(toene[0])} zählt als 1. Prüfe dann das Vorzeichen.`,
    ],
    erklaerung: `${dkName(d)} besteht aus ${nm(t[0])}, ${nm(t[1])} und ${nm(t[2])}. Der fehlende Ton ist ${nm(ziel)}, er liegt ${halbtoeneText(halb)} ${rolle === 0 ? "unter" : "über"} ${rolle === 0 ? `der Terz ${nm(toene[1])}` : `dem Grundton ${nm(toene[0])}`}. Weil der Dreiklang jeden zweiten Buchstaben nimmt, heißt er ${nm(ziel)}${anders ? ` und nicht ${nm(anders)}` : ""}.${bSatz(d)}`,
    reiz: akkordAnzeige(gezeigt, schluessel, name),
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- Die fehlende Taste im Dreiklang (K)

const TASTE_ID = "mu7-dk-taste";

/** Gezielte Rückmeldungen für die Taste (Terz groß/klein, Quinte, Rolle, Oktave), Hinweise nennen den Abstand der gewählten Taste */
function tastenFalsch(d: DreiklangId, toene: readonly Ton[], rolle: Rolle, von: number, bis: number, vorgabe: readonly number[], stufe: Level): FalschTaste[] {
  const ziel = midi(toene[rolle]);
  const liste: FalschTaste[] = [];
  const art = stufe === 3 ? `einem ${artWort(d.art)}-Dreiklang` : dkName(d);
  const dazu = (taste: number, fehlercode: string, hinweis: string) => {
    if (taste < von || taste > bis || taste === ziel || vorgabe.includes(taste) || liste.some((f) => f.taste === taste)) return;
    liste.push({ taste, fehlercode, hinweis });
  };
  const abstand = (taste: number) => {
    const n = rolle === 0 ? midi(toene[1]) - taste : taste - midi(toene[0]);
    return rolle === 0
      ? `Von deiner Taste bis ${nm(toene[1])} sind es ${halbtoeneText(n)}. Passt das zu ${art}?`
      : `Von ${nm(toene[0])} bis zu deiner Taste sind es ${halbtoeneText(n)}. Passt das zu ${art}?`;
  };
  if (rolle === 1) dazu(ziel + (d.art === "dur" ? -1 : 1), "dur-moll-vertauscht", abstand(ziel + (d.art === "dur" ? -1 : 1)));
  if (rolle === 0) dazu(ziel + (d.art === "dur" ? 1 : -1), "dur-moll-vertauscht", abstand(ziel + (d.art === "dur" ? 1 : -1)));
  if (rolle === 2) for (const r of [1, -1]) dazu(ziel + r, "quinte-halbton-falsch", abstand(ziel + r));
  if (rolle === 0) dazu(midi(toene[1]) + 7, "rolle-falsch", "Diese Taste liegt über den markierten Tönen. Bestimme zuerst, welche Rolle die markierten Tasten im Dreiklang haben.");
  // Nachbartasten: eigener Halbton-Hinweis statt der allgemeinen Rückmeldung, die die Lage der gesuchten Taste beschreibt
  for (const r of [1, -1, 2, -2]) dazu(ziel + r, "nachbar-halbton-falsch", abstand(ziel + r));
  for (const r of [12, -12]) dazu(ziel + r, "oktave", "Der Dreiklang steht eng in Grundstellung. Deine Taste liegt eine Oktave von dem Platz entfernt, an den sie gehört.");
  return liste;
}

function tasteAufgabe(seed: number, stufe: Level): AufgabeK {
  const z = zufall(seed);
  const rolle = (stufe >= 2 ? z.int(0, 2) : z.int(1, 2)) as Rolle;
  const d = stufe === 3 ? z.pick(mengeNeu(3)) : dkFuer(z, stufe);
  const oktave = z.pick([3, 4]);
  const toene = dkToene(d, oktave);
  const ziel = toene[rolle];
  const vorgabe = toene.filter((_, i) => i !== rolle).map(midi);
  const { von, bis } = tastenFensterFrei(z, toene.map(midi));
  const name = stufe === 3 ? `ein ${artWort(d.art)}-Dreiklang` : dkName(d);
  const t = dkToene(d);
  const halb = rolle === 0 ? halbtoeneVon(toene[0], toene[1]) : halbtoeneVon(toene[0], ziel);
  return {
    id: TASTE_ID,
    seed,
    format: "K",
    ...kopf(ORT_BILDEN),
    titel: "Die fehlende Taste im Dreiklang",
    auftrag: "Tippe die fehlende Taste. Der Dreiklang steht eng in Grundstellung.",
    tipps: [
      "Ein Dreiklang hat Grundton, Terz und Quinte. Die Terz liegt 4 Halbtöne (Dur) oder 3 (Moll) über dem Grundton, die Quinte 7.",
      stufe === 3
        ? "Zähle die Halbtöne von der markierten Taste aus. Jede Taste zählt, auch die schwarzen. Bestimme zuerst die Rolle der markierten Tasten über ihren Abstand."
        : "Zähle die Halbtöne von der markierten Taste aus. Jede Taste zählt, auch die schwarzen.",
      rolle === 0
        ? "Gesucht ist der Grundton. Zähle von der tieferen markierten Taste aus Taste für Taste nach links, bis die Zahl der Halbtöne der Terz erreicht ist."
        : `Gesucht ist ${ROLLEN[rolle]}. Zähle von ${stufe === 3 ? "dem Grundton" : nm(toene[0])} aus Taste für Taste nach rechts, bis die Zahl der Halbtöne ${rolle === 1 ? "der Terz" : "der Quinte"} erreicht ist.`,
    ],
    erklaerung: `${dkName(d)} besteht aus ${nm(t[0])}, ${nm(t[1])} und ${nm(t[2])}. Die gesuchte Taste ist ${nm(ziel)}. ${rolle === 0 ? `Von ${nm(ziel)} aus liegen ${halbtoeneText(halb)} bis ${nm(toene[1])}.` : `Von ${nm(toene[0])} aus liegt sie ${halbtoeneText(halb)} oberhalb.`}${bSatz(d)}`,
    reiz: { art: "text", text: name },
    von,
    bis,
    ziel: midi(ziel),
    zielTon: ziel,
    vorgabe,
    namen: orientierung(von, bis, [midi(ziel), ...vorgabe]),
    falsch: tastenFalsch(d, toene, rolle, von, bis, vorgabe, stufe),
  };
}

// ---------------------------------------------------------------- Den Dreiklang ergänzen: Note setzen (N)

const SETZEN_ID = "mu7-dk-note-setzen";

function setzenFalsch(d: DreiklangId, toene: readonly Ton[], rolle: Rolle, stufe: Level, schluessel: Schluessel): FalschTon[] {
  const ziel = toene[rolle];
  const liste: FalschTon[] = [];
  const art = stufe === 3 ? `einem ${artWort(d.art)}-Dreiklang` : dkName(d);
  const mit = (vz: number, fehlercode: string) => {
    if (vz < -1 || vz > 1 || vz === ziel.vz) return;
    if (liste.some((f) => f.ton.vz === vz)) return;
    const ton: Ton = { ...ziel, vz: vz as -1 | 0 | 1 };
    const heisst = vz === 0 ? `Ohne Vorzeichen heißt der Ton ${nm(ton)}` : `Mit diesem Vorzeichen heißt der Ton ${nm(ton)}`;
    const hinweis =
      rolle === 0
        ? `${heisst}, von ${nm(ton)} bis ${nm(toene[1])} sind es ${halbtoeneText(midi(toene[1]) - midi(ton))}. Passt das zu ${art}?`
        : `${heisst}, von ${nm(toene[0])} bis ${nm(ton)} sind es ${halbtoeneText(midi(ton) - midi(toene[0]))}. Passt das zu ${art}?`;
    liste.push({ ton, fehlercode, hinweis });
  };
  if (rolle === 1) mit(ziel.vz + (d.art === "dur" ? -1 : 1), "dur-moll-vertauscht");
  if (rolle === 2) for (const r of [1, -1]) mit(ziel.vz + r, "quinte-halbton-falsch");
  if (rolle === 0) mit(ziel.vz + (d.art === "dur" ? 1 : -1), "dur-moll-vertauscht");
  // übrige Vorzeichen an der richtigen Stelle: Halbtöne nachzählen (die allgemeine Meldung spräche vom Namen, der hier nicht steht)
  for (const vz of [-1, 0, 1]) mit(vz, "vorzeichen-falsch");
  return [...liste, ...setzenStellenFalsch(toene, rolle, schluessel, stufe)];
}

/** Eng gefasster Dreiklang: wo die gesuchte Note hingehört (ohne sie zu nennen) */
const ENG = ["Der Grundton gehört direkt unter die Terz.", "Die Terz gehört direkt über den Grundton.", "Die Quinte gehört direkt über die Terz."] as const;

/**
 * Falsche Stelle im Notensystem: Hinweise zum Terzturm für jede setzbare Stelle (Buchstaben ab dem Grundton zählen,
 * andere Oktave, unter dem Grundton). Die allgemeinen Meldungen zum Notenlesen nennen den Denkfehler sonst nicht.
 */
function setzenStellenFalsch(toene: readonly Ton[], rolle: Rolle, schluessel: Schluessel, stufe: Level): FalschTon[] {
  const ziel = toene[rolle];
  const zielPos = positionVon(ziel, schluessel);
  const grund = toene[0];
  const terz = toene[1];
  const zahl = rolle === 1 ? 3 : 5;
  const buchstabe = (t: Ton) => nm({ stamm: t.stamm, vz: 0 });
  const vzListe: Vorzeichen[] = stufe >= 2 ? [-1, 0, 1] : [0];
  const liste: FalschTon[] = [];
  for (let pos = SETZEN_MIN; pos <= SETZEN_MAX; pos++) {
    if (pos === zielPos) continue;
    const besetzt = toene.some((t, i) => i !== rolle && positionVon(t, schluessel) === pos);
    for (const vz of vzListe) {
      const ton = tonAn(pos, schluessel, vz);
      if (besetzt) {
        // genau die gegebene Note meldet pruefen.ts selbst („steht schon im System“)
        if (toene.some((t, i) => i !== rolle && t.stamm === ton.stamm && t.oktave === ton.oktave && t.vz === ton.vz)) continue;
        liste.push({ ton, fehlercode: "schon-gegeben", hinweis: "An dieser Stelle steht schon ein Ton des Dreiklangs. Gesucht ist der Ton, der noch fehlt." });
        continue;
      }
      const L = buchstabe(ton);
      let fehlercode: string;
      let hinweis: string;
      if (ton.stamm === ziel.stamm) {
        fehlercode = "oktave";
        hinweis = `Der Buchstabe passt, aber die Note steht zu ${pos > zielPos ? "hoch" : "tief"}. Der Dreiklang steht eng: ${ENG[rolle]}`;
      } else if (rolle === 0) {
        const k = positionVon(terz, schluessel) - pos + 1;
        const T = nm(terz);
        if (k < 1) {
          fehlercode = "nicht-eng";
          hinweis = `Der Grundton ist der tiefste Ton des Dreiklangs. Er gehört unter die Terz ${T}.`;
        } else if (k === 4) {
          fehlercode = "schritte-gezaehlt";
          hinweis = `Du hast erst unter ${T} zu zählen begonnen, so landest du einen Buchstaben zu tief. ${T} selbst zählt als 1., der Grundton ist der 3. Buchstabe abwärts.`;
        } else if (k <= 7) {
          fehlercode = "buchstabe-daneben";
          hinweis = `Von ${T} abwärts ist ${L} schon der ${k}. Buchstabe, ${T} mitgezählt. Der Grundton ist der 3. Buchstabe.`;
        } else {
          fehlercode = "nicht-eng";
          hinweis = `Deine Note steht zu tief. Der Dreiklang steht eng: ${ENG[0]}`;
        }
      } else {
        const k = pos - positionVon(grund, schluessel) + 1;
        const G = nm(grund);
        const R = gross(ROLLEN[rolle]);
        if (k < 1) {
          fehlercode = "nicht-eng";
          hinweis = `Deine Note steht unter dem Grundton ${G}. ${R} liegt darüber: Zähle die Buchstaben ab ${G} aufwärts.`;
        } else if (k === zahl + 1) {
          fehlercode = "schritte-gezaehlt";
          hinweis = `Du hast erst über ${G} zu zählen begonnen, so landest du einen Buchstaben zu hoch. ${G} selbst zählt als 1., ${ROLLEN[rolle]} ist der ${zahl}. Buchstabe.`;
        } else if (k <= 7) {
          fehlercode = "buchstabe-daneben";
          hinweis = `Von ${G} aus ist ${L} der ${k}. Buchstabe, ${G} mitgezählt. ${R} ist der ${zahl}. Buchstabe.`;
        } else {
          fehlercode = "nicht-eng";
          hinweis = `Deine Note steht zu hoch. Der Dreiklang steht eng: ${ENG[rolle]}`;
        }
      }
      liste.push({ ton, fehlercode, hinweis });
    }
  }
  return liste;
}

function setzenAufgabe(seed: number, stufe: Level): AufgabeN {
  const z = zufall(seed);
  const schluessel = stufe === 1 ? "violin" : z.pick(["violin", "bass"] as const);
  const rolle = (stufe >= 2 ? z.int(0, 2) : z.int(1, 2)) as Rolle;
  const { dk: d, toene } = waehleMitLage(z, mengeNeu(stufe), schluessel);
  const ziel = toene[rolle];
  const gegeben = toene.filter((_, i) => i !== rolle);
  const t = dkToene(d);
  const braucht = ziel.vz === 0 ? "kein Vorzeichen" : ziel.vz === 1 ? "ein Kreuz" : "ein b";
  const halb = rolle === 0 ? halbtoeneVon(toene[0], toene[1]) : halbtoeneVon(toene[0], ziel);
  return {
    id: SETZEN_ID,
    seed,
    format: "N",
    ...kopf(ORT_BILDEN),
    titel: "Den Dreiklang ergänzen: Note setzen",
    auftrag:
      stufe === 3
        ? z.pick([
            `Setze ${ROLLEN_AKK[rolle]}. Die anderen zwei Töne stehen schon da. Der Dreiklang ist ein ${artWort(d.art)}-Dreiklang.`,
            `Ein ${artWort(d.art)}-Dreiklang ist unvollständig. Setze ${ROLLEN_AKK[rolle]}.`,
            `Zwei Töne eines ${artWort(d.art)}-Dreiklangs stehen schon da. Setze ${ROLLEN_AKK[rolle]}.`,
          ])
        : `Setze ${ROLLEN_AKK[rolle]} von ${dkName(d)}. Die anderen zwei Töne stehen schon da.`,
    tipps: [
      "Tippe auf „höher“ oder „tiefer“, dann erscheint die Note. Die Töne eines Dreiklangs liegen auf drei Linien oder in drei Zwischenräumen übereinander.",
      `Setze zuerst den Buchstaben: ${STUFEN_REGEL} Danach prüfst du das Vorzeichen: Terz 4 Halbtöne (Dur) oder 3 (Moll), Quinte 7.`,
      rolle === 0
        ? `Der Grundton hat den Buchstaben ${nm({ stamm: ziel.stamm, vz: 0 })}. Prüfe, ob er ein Vorzeichen braucht.`
        : `${gross(ROLLEN[rolle])} hat den Buchstaben ${nm({ stamm: ziel.stamm, vz: 0 })}. Prüfe, ob sie ein Vorzeichen braucht.`,
    ],
    erklaerung: `${dkName(d)}: ${nm(t[0])}, ${nm(t[1])}, ${nm(t[2])}. Der Ton ${nm(ziel)} ist ${rolle === 0 ? "von der Terz abwärts der 3. Buchstabe" : rolle === 1 ? "der 3. Buchstabe ab dem Grundton" : "der 5. Buchstabe ab dem Grundton"}. Er braucht ${braucht}, weil der Abstand ${rolle === 0 ? "zur Terz" : "zum Grundton"} ${halbtoeneText(halb)} sein muss.${bSatz(d)}`,
    schluessel,
    ziel,
    gegeben,
    ...(stufe >= 2 ? { vorzeichen: true } : {}),
    falsch: setzenFalsch(d, toene, rolle, stufe, schluessel),
    hinweis: "Die Töne eines Dreiklangs stehen eng wie ein Turm aus Terzen: auf drei Linien oder in drei Zwischenräumen direkt übereinander. Zähle die Buchstaben vom Grundton aus.",
  };
}

// ---------------------------------------------------------------- Den Dreiklang aus dem Namen bilden

const BILDEN_ID = "mu7-dk-bilden";


function bildenAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const d = dkFuer(z, stufe);
  const t = dkToene(d);
  const typ = z.int(0, 2) as Rolle;
  let richtigText: string;
  let falsche: Falsch[];
  if (typ === 0) {
    richtigText = tonListe(t);
    const hinweisZu = (a: { text: string; toene: Ton[]; code: string; hinweis: string }): string => {
      const [x, y, w] = a.toene;
      return a.code === "b-h-verwechselt" || a.code === "terz-als-grundton" || a.code === "grundton-buchstabe-daneben"
        ? a.hinweis
        : a.code === "schreibweise-falsch" || a.code === "buchstabe-daneben"
          ? `In ${a.text} folgen die Buchstaben nicht im Terzabstand. Nimm vom Grundton aus jeden zweiten Buchstaben.`
          : a.code === "vorzeichen-vergessen"
            ? `Bei ${a.text} steht kein Vorzeichen. Prüfe, ob ${dkName(d)} Töne mit Vorzeichen enthält.`
            : `Bei ${a.text} sind es von ${nm(x)} bis ${nm(y)} ${halbtoeneText(halbtoeneVon(x, y))} und von ${nm(y)} bis ${nm(w)} ${halbtoeneText(halbtoeneVon(y, w))}. Passt das zu ${dkName(d)}?`;
    };
    // Jeder alte Ablenker weicht nur an einer Stelle ab: Dann ergäbe die Mehrheit je Stelle die Lösung. Darum auch Tonlisten
    // mit anderem Grundton (Terz oder Nachbarbuchstabe als Grundton), die an allen Stellen abweichen.
    const stellen = (x: { text: string }) => x.text.split(", ").map((e, i) => `${i}:${e}`);
    const alt = tonlistenAblenker(d);
    const andererGrund = (grundton: DreiklangId["grundton"], code: string, hinweis: (text: string) => string) => {
      const l = dreiklangOderNichts(grundton, d.art);
      if (!l || l.some((x) => !gebraeuchlichText(x))) return undefined;
      const text = tonListe(l);
      return { text, toene: l, code, hinweis: hinweis(text) };
    };
    const neu = [
      andererGrund({ stamm: t[1].stamm, vz: t[1].vz }, "terz-als-grundton", (x) => `${x} beginnt nicht mit dem Grundton aus dem Namen. Der Name nennt den Ton, mit dem der Terzturm beginnt.`),
      ...([1, -1] as const).map((n) =>
        andererGrund({ stamm: buchstabeVersetzt(t[0].stamm, n), vz: 0 }, "grundton-buchstabe-daneben", (x) => `${x} beginnt nicht mit dem Grundton aus dem Namen. Lies den Namen noch einmal genau.`),
      ),
    ];
    const kand = [...tonlistenAblenker(d, { anzahl: 8 }), ...neu].filter((a, i, l): a is NonNullable<typeof a> => !!a && a.text !== richtigText && l.findIndex((b) => b?.text === a.text) === i);
    // Je Stelle darf der Ton der Lösung nicht zwischen zwei Halbton-Nachbarn der Ablenker stehen (c, cis, d an der Quinte)
    const keineMitte = (g: readonly { toene: Ton[] }[]) => [0, 1, 2].every((i) => !tonFormVerraet(t[i], g.map((a) => a.toene[i]), { endung: false }));
    // Stufe 1: Die Lösung hat nie ein Vorzeichen, also muss auch ein Ablenker ohne Vorzeichen dabei sein (sonst Form-Hinweis)
    const formOk = (g: readonly { toene: Ton[] }[]) => keineMitte(g) && (stufe !== 1 || g.some((a) => a.toene.every((x) => x.vz === 0)));
    // Überschneidung über alle Stellen: Wer die Option nimmt, die mit den anderen die meisten Tonnamen teilt, darf höchstens
    // jedes dritte Mal treffen. Die Lösung liegt darum unter dem Höchstwert oder teilt ihn mit mindestens zwei Ablenkern.
    // Am liebsten steht die Lösung im Gleichstand mit mindestens zwei Ablenkern ganz oben (dann verrät auch der Rang nichts).
    const tonnamenOk = (ganzOben: boolean) => (g: readonly { text: string; toene: Ton[] }[]) => {
      if (!formOk(g)) return false;
      const mengen = [richtigText, ...g.map((a) => a.text)].map((x) => x.split(", "));
      const sim = mengen.map((a, i) => mengen.reduce((s, b, j) => (i === j ? s : s + a.filter((x) => b.includes(x)).length), 0));
      const max = Math.max(...sim);
      const gleichOben = sim[0] === max && sim.filter((v) => v === max).length >= 3;
      return ganzOben ? gleichOben : gleichOben || sim[0] < max;
    };
    const wahl =
      ausgewogenOk({ text: richtigText }, alt, stellen) && tonnamenOk(true)(alt)
        ? alt
        : (ausgewogenOderNichts(z, { text: richtigText }, kand, stellen, 3, tonnamenOk(true)) ??
          ausgewogenOderNichts(z, { text: richtigText }, kand, stellen, 3, tonnamenOk(false)) ??
          ausgewogen(z, { text: richtigText }, kand, stellen, 3, formOk));
    falsche = wahl.map((a) => ({ text: a.text, hinweis: hinweisZu(a), fehlercode: a.code }));
  } else {
    richtigText = nm(t[typ]);
    const altAbl = einzeltonAblenker(d, typ === 1 ? "terz" : "quinte").map((a) => ({
      text: a.text,
      ton: a.ton,
      hinweis:
        a.code === "buchstabe-daneben" || a.code === "schreibweise-falsch"
          ? buchstabeNr(t[0], a.ton) === 1
            ? `${a.text} hat denselben Buchstaben wie ${nm(t[0])}. ${typ === 1 ? "Die Terz ist der 3." : "Die Quinte ist der 5."} Buchstabe, ${nm(t[0])} zählt als 1.`
            : `${a.text} ist der ${buchstabeNr(t[0], a.ton)}. Buchstabe ab ${nm(t[0])}, ${nm(t[0])} zählt als 1. ${typ === 1 ? "Die Terz ist der 3." : "Die Quinte ist der 5."}`
          : `Von ${nm(t[0])} bis ${a.text} sind es ${halbtoeneText(halbtoeneVon(t[0], a.ton))}. Passt das zu ${dkName(d)}?`,
      fehlercode: a.code,
    }));
    falsche = einzeltonAuswahl(z, t[typ], altAbl, tonKandidaten(d, t, typ, true, true, stufe === 1), stufe === 1);
  }
  const { optionen, richtig } = mischeOptionen(z, { text: richtigText }, falsche);
  const g = nm(t[0]);
  const gesucht =
    typ === 0 ? "Gesucht ist die Tonliste." : typ === 1 ? `Gesucht ist die Terz, der 3. Buchstabe ab ${g}.` : `Gesucht ist die Quinte, der 5. Buchstabe ab ${g}.`;
  const anders = typ === 0 ? undefined : mitHoeheAnders(t[typ]);
  return {
    id: BILDEN_ID,
    seed,
    format: "S",
    ...kopf(ORT_BILDEN),
    titel: "Den Dreiklang aus dem Namen bilden",
    auftrag: typ === 0 ? "Aus welchen Tönen besteht der Dreiklang?" : typ === 1 ? "Welcher Ton ist die Terz?" : "Welcher Ton ist die Quinte?",
    tipps: [
      "Ein Dreiklang steht im Terzturm: Grundton, Terz, Quinte. Du nimmst vom Grundton aus jeden zweiten Buchstaben.",
      "Bestimme zuerst die Buchstaben (jeder zweite), dann die Vorzeichen: die Terz liegt 4 Halbtöne (Dur) oder 3 (Moll) über dem Grundton, die Quinte immer 7.",
      `Der Grundton heißt ${g}. ${gesucht} Prüfe die Vorzeichen.`,
    ],
    erklaerung: `${dkName(d)} besteht aus ${nm(t[0])}, ${nm(t[1])} und ${nm(t[2])}. Die Terz liegt ${halbtoeneText(halbtoeneVon(t[0], t[1]))} über ${g}, die Quinte 7. Die Buchstaben sind jeder zweite${anders ? `, deshalb heißt ${typ === 1 ? "die Terz" : "die Quinte"} ${nm(t[typ])} und nicht ${nm(anders)}` : ""}.${bSatz(d)}`,
    reiz: { art: "text", text: dkName(d) },
    optionen,
    richtig,
  };
}

// ---------------------------------------------------------------- 3.3 Akkordsymbole und Umkehrungen

const SYMBOL_TOENE_ID = "mu7-dk-symbol-toene";

/** Gemischte Reihenfolgen (Grundton nie zuerst), damit der Grundton gesucht werden muss */
const MISCH_REIHENFOLGE: readonly (readonly [number, number, number])[] = [
  [2, 0, 1],
  [1, 2, 0],
  [2, 1, 0],
  [1, 0, 2],
];

function symbolToeneAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const d = stufe === 3 ? z.pick(mengeNeu(3)) : dkFuer(z, stufe);
  const t = dkToene(d);
  const gemischt = z.next() < 0.5;
  const reihenfolge = gemischt ? z.pick(MISCH_REIHENFOLGE) : ([0, 1, 2] as const);
  const falsche = symbolOptionen(z, d, { stufe: stufeVon(stufe), tonliste: true });
  const { optionen, richtig } = mischeOptionen(z, { text: dkSymbol(d) }, falsche);
  return {
    id: SYMBOL_TOENE_ID,
    seed,
    format: "S",
    ...kopf(ORT_SYMBOLE),
    titel: "Von den Tönen zum Akkordsymbol",
    auftrag: "Wie heißt das Akkordsymbol?",
    tipps: [
      `Der Buchstabe im Symbol nennt den Grundton. Ohne Zusatz ist der Akkord Dur, mit m Moll. ${isBeispiel(d)}`,
      "Ordne die Töne zum Terzturm und suche den Grundton. Die Terz über dem Grundton hat 4 Halbtöne (Dur) oder 3 (Moll), die Quinte 7.",
      `Der Terzturm beginnt auf ${nm(t[0])}. Prüfe, wie viele Halbtöne die Terz über ${nm(t[0])} hat.`,
    ],
    erklaerung: `${dkSymbol(d)} steht für ${dkName(d)}: Grundton ${nm(t[0])}, Terz ${nm(t[1])}, Quinte ${nm(t[2])}.${bSatz(d)}`,
    reiz: { art: "text", text: `Töne: ${reihenfolge.map((i) => nm(t[i])).join(", ")}` },
    optionen,
    richtig,
  };
}

/** Beispiel zum -is im Symbolnamen: nie mit dem Buchstaben des Grundtons der Aufgabe, damit es nicht die Lösung verrät */
function isBeispiel(d: DreiklangId): string {
  const st = ["c", "g", "f", "d"].find((x) => x !== d.grundton.stamm) as Ton["stamm"];
  return `Ein -is gehört mit in den Namen: ${nm({ stamm: st, vz: 1 })}-Moll heißt ${dkSymbol(dk(st, 1, "moll"))}.`;
}

const SYMBOL_ID = "mu7-dk-symbol";

function symbolAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const schluessel = schluesselFuer(z, stufe);
  const { dk: d, toene } = waehleMitLage(z, mengeNeu(stufe), schluessel);
  const falsche = symbolOptionen(z, d, { stufe: stufeVon(stufe) });
  const { optionen, richtig } = mischeOptionen(z, { text: dkSymbol(d) }, falsche);
  const t = dkToene(d);
  return {
    id: SYMBOL_ID,
    seed,
    format: "S",
    ...kopf(ORT_SYMBOLE),
    titel: "Vom Notenbild zum Akkordsymbol",
    auftrag: "Welches Akkordsymbol gehört zum Dreiklang?",
    tipps: [
      `Das Symbol sagt: Buchstabe = Grundton, ohne Zusatz Dur, mit m Moll. ${isBeispiel(d)}`,
      "Bestimme zuerst den Grundton, dann Dur oder Moll über die Halbtöne zwischen unterster und mittlerer Note.",
      `Der Grundton ist ${nm(toene[0])}. Der Abstand zur mittleren Note beträgt ${halbtoeneText(halbtoeneVon(toene[0], toene[1]))}.`,
    ],
    erklaerung: `${dkSymbol(d)} bedeutet ${dkName(d)}: Grundton ${nm(t[0])}, Terz ${nm(t[1])}, Quinte ${nm(t[2])}.${bSatz(d)}`,
    reiz: akkordAnzeige(toene, schluessel),
    optionen,
    richtig,
  };
}

const UMKEHRUNG_ID = "mu7-dk-umkehrung";
const STELLUNG_TEXT = ["Grundstellung", "1. Umkehrung", "2. Umkehrung"] as const;
const STELLUNG_GRUND = ["der Grundton", "die Terz", "die Quinte"] as const;
const QUARTE = "Eine Quarte umfasst vier Buchstaben, zum Beispiel c bis f.";

function umkehrungAufgabe(seed: number, stufe: Level): AufgabeS {
  const z = zufall(seed);
  const stellung: Stellung = stufe === 1 ? (z.next() < 0.25 ? 0 : z.next() < 0.5 ? 1 : 2) : (z.int(0, 2) as Stellung);
  const schluessel = stufe === 1 ? "violin" : z.pick(["violin", "bass"] as const);
  const { dk: d, toene } = waehleMitLage(z, mengeFuer(stufeVon(stufe), true), schluessel, stellung);
  const t = dkToene(d);
  // Lücke (Quarte) im Turm der gezeigten Töne
  const luecke = [0, 1].find((i) => diatonischAbstand(toene[i], toene[i + 1]) === 3);
  const tipp3 = luecke === undefined
    ? "Hier liegen alle Töne im Terzabstand."
    : `Zwischen ${nm(toene[luecke])} und ${nm(toene[luecke + 1])} liegt eine Quarte, das ist die Lücke im Turm. Der Ton über der Lücke gehört im Turm nach unten.`;
  const grundIdx = stellung === 0 ? 0 : stellung === 1 ? 2 : 1;
  const erk = `Im Terzturm (${tonListe(t)}) ist ${nm(t[0])} der Grundton. Der Dreiklang steht in der ${stellung === 0 ? "Grundstellung" : stellung === 1 ? "1. Umkehrung (auch Sextakkord)" : "2. Umkehrung (auch Quartsextakkord)"}, weil ${STELLUNG_GRUND[stellung]} unten liegt.${stellung === 0 ? "" : ` Der Akkord heißt in jeder Lage ${dkName(d)}.`}${bSatz(d)}`;
  const tipps = [
    "Ordne die drei Töne im Kopf neu: Der Grundton ist der Ton, auf dem ein Turm aus Terzen aufbaut.",
    `Suche die Töne, die eine Terz auseinanderliegen: Buchstabe, ein Buchstabe frei, Buchstabe. Der unterste Ton dieses Turms ist der Grundton. Liegt zwischen zwei Tönen eine Quarte, ist das die Lücke im Turm. ${QUARTE}`,
    tipp3,
  ] as const;
  const basis = { id: UMKEHRUNG_ID, seed, format: "S" as const, ...kopf(ORT_SYMBOLE), titel: "Umkehrungen (Zusatz)", tipps, reiz: akkordAnzeige(toene, schluessel) };

  if (stufe === 1) {
    const ort = ["tiefster", "mittlerer", "oberster"] as const;
    const hinweise = [
      (n: string) => `${n} ist der tiefste Ton im Notenbild. Der Grundton ist aber der unterste Ton im Terzturm, und der muss im Bild nicht unten stehen.`,
      (n: string) => `${n} steht in der Mitte des Notenbilds. Baue den Terzturm und prüfe, ob ${n} wirklich unten im Turm steht.`,
      (n: string) => `${n} ist der oberste Ton im Notenbild. Baue den Terzturm und prüfe, ob ${n} wirklich unten im Turm steht.`,
    ];
    const falsche: Falsch[] = toene.map((x, i) => ({ x, i })).filter(({ i }) => i !== grundIdx).map(({ x, i }) => ({ text: nm(x), hinweis: hinweise[i](nm(x)), fehlercode: `${ort[i]}-ton-als-grundton` }));
    const { optionen, richtig } = mischeOptionen(z, { text: nm(toene[grundIdx]) }, falsche);
    return { ...basis, auftrag: "Welcher Ton ist der Grundton?", erklaerung: erk, optionen, richtig };
  }
  if (stufe === 2) {
    const falsche: Falsch[] = [];
    for (const s of [0, 1, 2] as const) {
      if (s === stellung) continue;
      const lage = `Bei der ${STELLUNG_TEXT[s]} läge ${STELLUNG_GRUND[s]} unten.`;
      if (stellung === 0) falsche.push({ text: STELLUNG_TEXT[s], hinweis: `${lage} Prüfe, ob die drei Töne so, wie sie stehen, schon ein Terzturm sind.`, fehlercode: "umkehrung-statt-grundstellung" });
      else if (s === 0) falsche.push({ text: STELLUNG_TEXT[s], hinweis: `${lage} Ordne die Töne zum Terzturm und prüfe, ob der Grundton im Notenbild unten liegt.`, fehlercode: "grundstellung-statt-umkehrung" });
      else falsche.push({ text: STELLUNG_TEXT[s], hinweis: `${lage} Prüfe, welcher Ton des Terzturms im Notenbild unten liegt.`, fehlercode: "umkehrung-vertauscht" });
    }
    const { optionen, richtig } = mischeOptionen(z, { text: STELLUNG_TEXT[stellung] }, falsche);
    return { ...basis, auftrag: "In welcher Stellung steht der Dreiklang?", erklaerung: erk, optionen, richtig };
  }
  const { optionen, richtig } = mischeOptionen(z, { text: dkName(d) }, namenFalsche(z, d, 3, "noten", stellung));
  return { ...basis, auftrag: "Wie heißt der Dreiklang?", erklaerung: erk, optionen, richtig };
}

/** Buchstabenabstand zweier Töne (Terz = 2, Quarte = 3) */
const diatonischAbstand = (a: Ton, b: Ton) => STAEMME.indexOf(b.stamm) + 7 * b.oktave - (STAEMME.indexOf(a.stamm) + 7 * a.oktave);

// ---------------------------------------------------------------- Einträge

const D_STUFEN_1 = "Die 6 Dreiklänge C, F, G, a, d, e.";
const D_STUFEN_2 = "Die 14 Dreiklänge der Tonarten bis drei Vorzeichen und ihrer Paralleltonarten.";

export const JG7_3_EINTRAEGE: Katalogeintrag[] = [
  eintrag(ORT_AUFBAU, {
    id: "mu7-dk-aufbau",
    format: "S",
    titel: "Der Bauplan der Dreiklänge",
    beschreibung: "Aus welchen Terzen ein Dur- und ein Moll-Dreiklang gebaut ist, an konkreten Dreiklängen erkennen.",
    stufen: {
      1: "Halbtöne der Terzen zählen und aus dem Terzbau den Namen bilden.",
      2: "Einen Dreiklang durch Verändern der Terz in den anderen verwandeln.",
      3: `${HERAUSFORDERUNG} Terzfolge und Halbtöne bei Dreiklängen mit vielen Vorzeichen.`,
    },
    generator: aufbauAufgabe,
  }),
  eintrag(ORT_AUFBAU, {
    id: "mu7-dk-tasten",
    format: "S",
    titel: "Welcher Dreiklang ist markiert?",
    beschreibung: "Einen markierten Dreiklang auf der Klaviatur bestimmen und mit Namen benennen.",
    stufen: { 1: `Weiße Dreiklänge. ${D_STUFEN_1}`, 2: `Auch schwarze Tasten. ${D_STUFEN_2}`, 3: `${HERAUSFORDERUNG} Alle 23 Dreiklänge mit Randfällen.` },
    generator: tastenAufgabe,
  }),
  eintrag(ORT_AUFBAU, {
    id: "mu7-dk-noten",
    format: "S",
    titel: "Dreiklänge im Notenbild",
    beschreibung: "Einen Dreiklang im Notensystem erkennen und mit Namen und Art nennen.",
    stufen: { 1: `${D_STUFEN_1} Violin- und Bassschlüssel.`, 2: `${D_STUFEN_2} Beide Schlüssel.`, 3: `${HERAUSFORDERUNG} 22 Dreiklänge, beide Schlüssel.` },
    generator: notenAufgabe,
  }),
  eintrag(ORT_BILDEN, {
    id: "mu7-dk-fehlender-ton",
    format: "S",
    titel: "Der fehlende Ton im Dreiklang",
    beschreibung: "Den fehlenden Ton eines Dreiklangs im Notenbild mit richtiger Schreibweise finden.",
    stufen: { 1: "Weiße Dreiklänge, Terz oder Quinte fehlt, der Name steht dabei.", 2: "14 Dreiklänge, Terz oder Quinte fehlt, beide Schlüssel.", 3: `${HERAUSFORDERUNG} Jeder Ton kann fehlen, nur Dur oder Moll steht dabei.` },
    generator: fehlenderTonAufgabe,
  }),
  eintrag(ORT_BILDEN, {
    id: "mu7-dk-taste",
    format: "K",
    titel: "Die fehlende Taste im Dreiklang",
    beschreibung: "Die fehlende Taste eines Dreiklangs auf der Klaviatur tippen.",
    stufen: { 1: "Weiße Dreiklänge, Terz oder Quinte fehlt, der Name steht dabei.", 2: "14 Dreiklänge, Terz oder Quinte fehlt.", 3: `${HERAUSFORDERUNG} Jeder Ton kann fehlen, nur Dur oder Moll steht dabei.` },
    generator: tasteAufgabe,
  }),
  eintrag(ORT_BILDEN, {
    id: "mu7-dk-note-setzen",
    format: "N",
    titel: "Den Dreiklang ergänzen: Note setzen",
    beschreibung: "Den fehlenden Ton eines Dreiklangs ins Notensystem setzen.",
    stufen: { 1: "Weiße Dreiklänge, Terz oder Quinte, ohne Vorzeichenknöpfe.", 2: "14 Dreiklänge, beide Schlüssel, mit Vorzeichen.", 3: `${HERAUSFORDERUNG} Auch der Grundton fehlt, 22 Dreiklänge.` },
    generator: setzenAufgabe,
  }),
  eintrag(ORT_BILDEN, {
    id: "mu7-dk-bilden",
    format: "S",
    titel: "Den Dreiklang aus dem Namen bilden",
    beschreibung: "Aus dem Namen eines Dur- oder Moll-Dreiklangs seine Töne, seine Terz oder seine Quinte mit richtiger Schreibweise bestimmen.",
    stufen: { 1: D_STUFEN_1, 2: D_STUFEN_2, 3: `${HERAUSFORDERUNG} Alle 23 Dreiklänge.` },
    generator: bildenAufgabe,
  }),
  eintrag(ORT_SYMBOLE, {
    id: "mu7-dk-symbol-toene",
    format: "S",
    titel: "Von den Tönen zum Akkordsymbol",
    beschreibung: "Aus drei Tönen den Dreiklang erkennen und sein Akkordsymbol schreiben, auch wenn die Töne nicht von unten nach oben stehen.",
    stufen: { 1: "Die 6 weißen Dreiklänge (C, F, G, Am, Dm, Em).", 2: "14 Dreiklänge, auch Symbole mit Vorzeichen.", 3: `${HERAUSFORDERUNG} Alle 23 Symbole.` },
    generator: symbolToeneAufgabe,
  }),
  eintrag(ORT_SYMBOLE, {
    id: "mu7-dk-symbol",
    format: "S",
    titel: "Vom Notenbild zum Akkordsymbol",
    beschreibung: "Zu einem Dreiklang im Notenbild das passende Akkordsymbol finden.",
    stufen: { 1: `${D_STUFEN_1} Violin- und Bassschlüssel.`, 2: `${D_STUFEN_2} Beide Schlüssel.`, 3: `${HERAUSFORDERUNG} 22 Dreiklänge, beide Schlüssel.` },
    generator: symbolAufgabe,
  }),
  eintrag(ORT_SYMBOLE, {
    id: "mu7-dk-umkehrung",
    format: "S",
    titel: "Umkehrungen (Zusatz)",
    beschreibung: "Grundton, Stellung und Namen eines Dreiklangs erkennen, auch wenn er umgekehrt ist. Zusatz über das Kerncurriculum hinaus.",
    stufen: { 1: "Weiße Dreiklänge: Welcher Ton ist der Grundton?", 2: "14 Dreiklänge: In welcher Stellung steht der Dreiklang?", 3: `${HERAUSFORDERUNG} Wie heißt der umgekehrte Dreiklang?` },
    generator: umkehrungAufgabe,
  }),
];
