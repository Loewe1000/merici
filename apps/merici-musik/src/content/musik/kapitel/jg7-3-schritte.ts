/**
 * Jahrgang 7, Kapitel 3 „Dreiklänge“: Ketten zum Bestimmen eines Dreiklangs im Notenbild, einmal in Grundstellung und einmal
 * umgekehrt. Beide gehen denselben Weg: Töne auf die Klaviatur, Halbtöne messen, Terzen auswerten, benennen. Bei der Umkehrung
 * kommen vorn zwei Schritte dazu (Umkehrung erkennen, in die Grundstellung bringen).
 * Übungs-ids stehen als String-Literal in dieser Datei (der Selbsttest ordnet so zu).
 */
import { midi, type Schluessel, type Ton } from "@schule/noten/src/tonhoehe";
import { grundstellungVon, type DreiklangId, type Stellung } from "@schule/noten/src/akkord";
import type { Level } from "../../types";
import type { Anzeige, AufgabeC, FalschTaste, Option, Schritt } from "../aufgaben";
import type { Katalogeintrag } from "../katalog";
import { zufall, type Zufall } from "../zufall";
import {
  akkordAnzeige,
  artWort,
  bSatz,
  dkName,
  halbtoeneText,
  halbtoeneVon,
  lageLesbar,
  namenOptionen,
  nm,
  tastenFensterFrei,
  terzWort,
  tonListe,
  waehleMitLage,
} from "./dreiklang-hilfen";
import { eintrag, kopf, mischeOptionen, orientierung } from "./hilfen";
import { ORT_AUFBAU, ORT_SYMBOLE, mengeNeu } from "./jg7-3-dreiklaenge";

interface Klaviatur { von: number; bis: number; namen: number[] }

/** Ausschnitt mit zufälligem Rand; er ist schmal genug, dass der Terzturm nur an einer Stelle hineinpasst */
function klaviaturFuer(z: Zufall, turm: readonly Ton[]): Klaviatur {
  const midis = turm.map(midi);
  const { von, bis } = tastenFensterFrei(z, midis);
  return { von, bis, namen: orientierung(von, bis, midis) };
}

const markiert = (turm: readonly Ton[], k: Klaviatur): Anzeige => ({ art: "klaviatur", von: k.von, bis: k.bis, markiert: turm.map(midi), namen: k.namen });

/** Derselbe Ton in einer anderen Oktave: der Name passt, der Turm stünde aber nicht mehr eng */
function oktavFehler(turm: readonly Ton[], k: Klaviatur): FalschTaste[] {
  return turm.flatMap((t, schritt) =>
    [12, -12]
      .map((d) => midi(t) + d)
      .filter((taste) => taste >= k.von && taste <= k.bis)
      .map((taste) => ({ taste, schritt, fehlercode: "oktave", hinweis: "Der Name passt, aber die Taste liegt eine Oktave daneben: Die drei Töne stehen eng beieinander." })),
  );
}

// ---------------------------------------------------------------- gemeinsame Schritte: Terzen und Name

const TERZEN = [[4, 3], [3, 4], [3, 3], [4, 4]] as const;
const terzenText = (unten: number, oben: number) => `unten ${terzWort(unten)}, oben ${terzWort(oben)}`;

function terzenSchritt(z: Zufall, turm: readonly Ton[], k: Klaviatur): Schritt {
  const [a, b, c] = turm;
  const n1 = halbtoeneVon(a, b);
  const n2 = halbtoeneVon(b, c);
  // Ein Hinweis für alle Ablenker: Er verrät nicht, welche der zwei Terzen schon stimmt
  const hinweis = `Mindestens eine der zwei Terzen passt nicht. Zähle von ${nm(a)} bis ${nm(b)} und dann von ${nm(b)} bis ${nm(c)}, die Starttaste zählt nicht mit.`;
  const falsche = TERZEN.filter(([x, y]) => x !== n1 || y !== n2).map(([x, y]) => ({
    text: terzenText(x, y),
    hinweis,
    fehlercode: x === n2 && y === n1 ? "terz-reihenfolge-vertauscht" : "terz-groesse-vertauscht",
  }));
  return {
    format: "S",
    titel: "Messen und auswerten",
    auftrag: "Zähle die Halbtöne zwischen den markierten Tasten. Welche Terzen sind das?",
    reiz: markiert(turm, k),
    tipps: [
      "Zähle zuerst vom unteren zum mittleren Ton, dann vom mittleren zum oberen. Jede Taste ist ein Halbton, auch die schwarzen.",
      "4 Halbtöne sind eine große Terz, 3 Halbtöne eine kleine Terz.",
      `Gehe von ${nm(a)} Taste für Taste bis ${nm(b)}, dann von ${nm(b)} bis ${nm(c)}. Die Starttaste zählt nicht mit.`,
    ],
    erklaerung: `Von ${nm(a)} bis ${nm(b)} sind es ${halbtoeneText(n1)}, eine ${terzWort(n1)}. Von ${nm(b)} bis ${nm(c)} sind es ${halbtoeneText(n2)}, eine ${terzWort(n2)}.`,
    ...mischeOptionen(z, { text: terzenText(n1, n2) }, falsche),
  };
}

function nameSchritt(z: Zufall, d: DreiklangId, turm: readonly Ton[], k: Klaviatur, stufe: Level): Schritt {
  const unten = terzWort(halbtoeneVon(turm[0], turm[1]));
  return {
    format: "S",
    titel: "Benennen",
    // Die Schreibweise der Töne (es oder dis) steht nicht auf der Klaviatur, darum stehen die Namen dabei
    auftrag: `Wie heißt der Dreiklang ${tonListe(turm)}?`,
    reiz: markiert(turm, k),
    tipps: [
      "Der Name besteht aus dem Grundton und der Art, Dur oder Moll.",
      "Liegt die große Terz unten, ist es Dur. Liegt die kleine Terz unten, ist es Moll.",
      `Der Grundton ist der unterste Ton im Terzturm, hier ${nm(turm[0])}. Welche Terz liegt darüber?`,
    ],
    erklaerung: `Der Grundton ist ${nm(turm[0])}, und unten liegt die ${unten}. Das ist ein ${artWort(d.art)}-Dreiklang: ${dkName(d)}.${bSatz(d)}`,
    // Gezeigt ist der geordnete Turm auf der Klaviatur, darum gelten die Hinweise für Tasten in Grundstellung
    ...mischeOptionen(z, { text: dkName(d) }, namenOptionen(z, d, { stufe, fassung: "tasten", stellung: 0 })),
  };
}

const schluesselFuer = (z: Zufall, stufe: Level): Schluessel => (stufe === 1 ? "violin" : z.pick(["violin", "bass"] as const));

// ---------------------------------------------------------------- Grundstellung: drei Schritte

const SCHRITTE_ID = "mu7-dk-schritte";

function schritteAufgabe(seed: number, stufe: Level): AufgabeC {
  const z = zufall(seed);
  const schluessel = schluesselFuer(z, stufe);
  const { dk: d, toene } = waehleMitLage(z, mengeNeu(stufe), schluessel);
  const k = klaviaturFuer(z, toene);
  const mitVz = toene.some((t) => t.vz !== 0);
  const ziele = toene.map(midi);
  return {
    id: SCHRITTE_ID,
    seed,
    format: "C",
    ...kopf(ORT_AUFBAU),
    titel: "Dreiklang bestimmen in drei Schritten",
    auftrag: "Bestimme den Dreiklang in drei Schritten.",
    tipps: [
      "Übertrage die Töne auf die Klaviatur, miss die Terzen und lies daraus den Namen ab.",
      "4 Halbtöne sind eine große Terz, 3 eine kleine. Dur hat die große Terz unten, Moll die kleine.",
      "Der unterste Ton ist der Grundton. Er gibt dem Dreiklang den Namen.",
    ],
    erklaerung: `Der Dreiklang ${tonListe(toene)} hat unten eine ${terzWort(halbtoeneVon(toene[0], toene[1]))} und oben eine ${terzWort(halbtoeneVon(toene[1], toene[2]))}. Er heißt ${dkName(d)}.`,
    reiz: akkordAnzeige(toene, schluessel),
    schritte: [
      {
        format: "K",
        titel: "Töne übertragen",
        auftrag: "Tippe die drei Töne auf der Klaviatur, von unten nach oben.",
        tipps: [
          "Lies zuerst die unterste Note, dann die mittlere und die oberste.",
          `Die Noten stehen im Terzabstand, also ist es jeder zweite Buchstabe.${mitVz ? " Achte auf die Vorzeichen." : ""}`,
          `Die unterste Note heißt ${nm(toene[0])}. Suche die Taste und gehe von dort nach rechts weiter.`,
        ],
        erklaerung: `Die Noten heißen von unten nach oben ${tonListe(toene)}.`,
        von: k.von,
        bis: k.bis,
        namen: k.namen,
        ziel: ziele[0],
        ziele,
        zielToene: toene,
        falsch: oktavFehler(toene, k),
        hinweis: "Lies die Note noch einmal ab und suche dann ihre Taste.",
      },
      terzenSchritt(z, toene, k),
      nameSchritt(z, d, toene, k, stufe),
    ],
    inhalt: dkName(d),
  };
}

// ---------------------------------------------------------------- Umkehrung: vier Schritte

const UMKEHRUNG_ID = "mu7-dk-umkehrung-schritte";

const STELLUNG = ["Grundstellung", "1. Umkehrung", "2. Umkehrung"] as const;
const LUECKE = [
  "Bei der Grundstellung gibt es keine Lücke, alle Noten stehen im Terzabstand.",
  "Bei der 1. Umkehrung ist die Lücke zwischen den oberen zwei Noten.",
  "Bei der 2. Umkehrung ist die Lücke zwischen den unteren zwei Noten.",
] as const;
/** Anteil der Aufgaben, die schon in Grundstellung stehen (sonst wäre die Option „Grundstellung“ nie richtig) */
const ANTEIL_GRUNDSTELLUNG = 0.15;

function stellungFehler(gewaehlt: Stellung, richtig: Stellung): string {
  if (richtig === 0) return "umkehrung-statt-grundstellung";
  return gewaehlt === 0 ? "grundstellung-statt-umkehrung" : "umkehrung-vertauscht";
}

function umkehrungAufgabe(seed: number, stufe: Level): AufgabeC {
  const z = zufall(seed);
  const stellung: Stellung = z.next() < ANTEIL_GRUNDSTELLUNG ? 0 : z.pick([1, 2] as const);
  const schluessel = schluesselFuer(z, stufe);
  const { dk: d, toene } = waehleMitLage(z, mengeNeu(stufe), schluessel, stellung);
  const unten = grundstellungVon(toene);
  if (!unten) throw new Error("umkehrung-schritte: kein Terzturm");
  // Wie im zweiten Tipp: Der Grundton bleibt stehen, die Töne unter der Lücke wandern eine Oktave nach oben
  const turm = stellung === 0 ? unten : unten.map((t) => ({ ...t, oktave: t.oktave + 1 }));
  const k = klaviaturFuer(z, turm);
  const ziele = turm.map(midi);
  const tiefster = nm(toene[0]);
  const grund = nm(turm[0]);

  // Feste Reihenfolge (Grundstellung, 1., 2. Umkehrung): Gemischt liest sich „2. Umkehrung“ vor „1. Umkehrung“ wie eine Nummerierung
  const stellungen: Option[] = ([0, 1, 2] as const).map((s) => ({
    id: `o${s}`,
    text: STELLUNG[s],
    ...(s === stellung ? {} : { hinweis: `${LUECKE[s]} Vergleiche das mit dem Notenbild.`, fehlercode: stellungFehler(s, stellung) }),
  }));

  // Terz oder Quinte zuerst getippt: Der Ton gehört zum Dreiklang, ist aber nicht der Grundton
  const rollen: FalschTaste[] = [1, 2].map((i) => ({
    taste: ziele[i],
    schritt: 0,
    fehlercode: nm(turm[i]) === tiefster ? "tiefster-ton-als-grundton" : i === 1 ? "terz-als-grundton" : "rolle-falsch",
    hinweis: stellung === 0 ? "Hier stehen die Noten schon im Terzabstand, beginne also mit der untersten." : "Der Grundton ist die Note direkt über der Lücke im Notenbild.",
  }));

  // Grundstellung im selben Schlüssel für den Lösungsweg, in einer gut lesbaren Oktave
  const lesbar = [0, -1].map((o) => turm.map((t) => ({ ...t, oktave: t.oktave + o }))).find((t) => lageLesbar(t, schluessel));
  const geordnet = tonListe(turm);

  return {
    id: UMKEHRUNG_ID,
    seed,
    format: "C",
    ...kopf(ORT_SYMBOLE),
    titel: "Umkehrung bestimmen in vier Schritten",
    auftrag: "Bestimme den Dreiklang in vier Schritten. Er kann umgekehrt sein.",
    tipps: [
      "Erkenne die Umkehrung, bringe den Dreiklang in Grundstellung, miss die Terzen und lies daraus den Namen ab.",
      "Die Lücke im Notenbild ist eine Quarte. Die Note direkt darüber ist der Grundton.",
      "4 Halbtöne sind eine große Terz, 3 eine kleine. Dur hat die große Terz unten, Moll die kleine.",
    ],
    erklaerung: `In Grundstellung heißen die Töne ${geordnet}. Der Dreiklang ist ${dkName(d)}, hier in der ${STELLUNG[stellung]}.`,
    reiz: akkordAnzeige(toene, schluessel),
    schritte: [
      {
        format: "S",
        titel: "Umkehrung erkennen",
        auftrag: "In welcher Stellung steht der Dreiklang?",
        tipps: [
          "Sieh dir die Abstände zwischen den Noten an. Gibt es eine Stelle mit einer größeren Lücke?",
          "Ohne Lücke ist es die Grundstellung. Lücke oben: 1. Umkehrung, Lücke unten: 2. Umkehrung.",
          `Vergleiche den Abstand von ${nm(toene[0])} zu ${nm(toene[1])} mit dem von ${nm(toene[1])} zu ${nm(toene[2])}. Eine Terz umfasst drei Buchstaben, eine Quarte vier.`,
        ],
        erklaerung: stellung === 0 ? `Alle Noten stehen im Terzabstand, der Grundton ${grund} liegt unten. Das ist die Grundstellung.` : `Zwischen ${nm(toene[stellung === 1 ? 1 : 0])} und ${grund} liegt eine Quarte, die Lücke ist also ${stellung === 1 ? "oben" : "unten"}. Das ist die ${STELLUNG[stellung]}.`,
        optionen: stellungen,
        richtig: `o${stellung}`,
      },
      {
        format: "K",
        titel: "In die Grundstellung bringen",
        auftrag: "Tippe den Dreiklang in Grundstellung: zuerst den Grundton, dann die Terz, dann die Quinte.",
        // Das Notenbild der Kette ist hier schon aus dem Blick gerollt
        reiz: akkordAnzeige(toene, schluessel),
        tipps: [
          "In der Grundstellung stehen die Töne als Turm aus Terzen, der Grundton liegt unten.",
          stellung === 0 ? "Hier gibt es keine Lücke. Die Noten stehen schon richtig." : "Der Grundton ist die Note direkt über der Lücke. Die Noten unter der Lücke wandern eine Oktave nach oben.",
          `Der Grundton ist ${grund}. Vom Grundton aus nimmst du jeden zweiten Buchstaben.`,
        ],
        erklaerung: `In Grundstellung heißen die Töne von unten nach oben ${geordnet}.`,
        von: k.von,
        bis: k.bis,
        namen: k.namen,
        ziel: ziele[0],
        ziele,
        zielToene: turm,
        falsch: [...rollen, ...oktavFehler(turm, k)],
        hinweis: "Nimm nur die drei Töne aus dem Notenbild und ordne sie zum Terzturm.",
      },
      terzenSchritt(z, turm, k),
      nameSchritt(z, d, turm, k, stufe),
    ],
    ...(lesbar && stellung !== 0 ? { loesungsbild: akkordAnzeige(lesbar, schluessel, "Grundstellung") } : {}),
    inhalt: `${dkName(d)} ${stellung}`,
  };
}

// ---------------------------------------------------------------- Einträge

export const JG7_3_SCHRITTE_EINTRAEGE: Katalogeintrag[] = [
  eintrag(ORT_AUFBAU, {
    id: "mu7-dk-schritte",
    format: "C",
    titel: "Dreiklang bestimmen in drei Schritten",
    beschreibung: "Einen Dreiklang in Grundstellung Schritt für Schritt bestimmen: Töne übertragen, Terzen messen, benennen.",
    stufen: { 1: "Die 6 Dreiklänge C, F, G, a, d, e im Violinschlüssel.", 2: "14 Dreiklänge mit Vorzeichen, beide Schlüssel.", 3: "(Herausforderung) Dreiklänge mit vielen Vorzeichen, beide Schlüssel." },
    generator: schritteAufgabe,
  }),
  eintrag(ORT_SYMBOLE, {
    id: "mu7-dk-umkehrung-schritte",
    format: "C",
    titel: "Umkehrung bestimmen in vier Schritten",
    beschreibung: "Einen umgekehrten Dreiklang bestimmen: Umkehrung erkennen, in Grundstellung bringen, Terzen messen, benennen.",
    stufen: { 1: "Die 6 Dreiklänge C, F, G, a, d, e im Violinschlüssel.", 2: "14 Dreiklänge mit Vorzeichen, beide Schlüssel.", 3: "(Herausforderung) Dreiklänge mit vielen Vorzeichen, beide Schlüssel." },
    generator: umkehrungAufgabe,
  }),
];
