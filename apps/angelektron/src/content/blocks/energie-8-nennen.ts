// Kapitel „Energie“ (Physik Klasse 7), Übung N2 „Nenne ein Gerät“ (Abschnitt 1.2, Freitext mit KI-Prüfung), nach NEUE-AUFGABENTYPEN.md:
//   Stufe 1  ein Gerät zu einer Umwandlung (elektrische Energie hinein, die gesuchte Energieart ist das Ziel)
//   Stufe 2  zwei verschiedene Geräte zur selben Umwandlung (zwei Felder, nach Gerätekennung verschieden)
//   Stufe 3  einen Speicher für eine vorgegebene Energieart, oder ein Gerät mit anderer Aufnahme (Gas, Bewegung, Sonne …) und vorgegebenem Ziel
// Die Prüfung liest nur das Urteil der Eingabe (Liste auf dem Gerät, Server, Auswahl-Rückfall; siehe content/physik/freitext.ts). Die Tabelle
// der Geräte steht in physik/geraete-wissen.ts (eine Quelle für Browser und Server); die Liste der richtigen und falschen Geräte wird beim
// Erzeugen in die Aufgabe geschrieben, damit alte Protokolle gleich bewertet bleiben.
import { energyName } from "../physik/energie";
import { baueFreitext } from "../physik/freitext";
import { GERAETE, SCHWACHE_BEISPIELE, pruefeFrage, type Frage, type Geraet } from "../physik/geraete-wissen";
import type { BlockDef, Content, EnergyForm, Level, Rng } from "../types";
import { line, listWords, pick, step } from "./util-energie";

type Gen = ReturnType<BlockDef["generate"]>;

/** Die ersten Zufallszahlen aufeinanderfolgender Startwerte hängen zusammen: einige verwerfen (wie energie-zufall.ts) */
const WARM = 13;

const E = (form: EnergyForm) => energyName(form);

/** Stufe 1 und 2: elektrische Energie hinein, das Ziel wechselt */
const ELEKTRISCH_ZIELE: readonly EnergyForm[] = ["thermisch", "strahlung", "bewegung", "schall"];

/** Stufe 3: Speicher für diese Energiearten */
const SPEICHER_ARTEN: readonly EnergyForm[] = ["chemisch", "spann", "hoehe", "thermisch"];
/** Stufe 3: Geräte mit anderer Aufnahme (jeweils mindestens ein Gerät der Tabelle, das passt) */
const ANDERE_UMWANDLUNGEN: readonly { eingang: EnergyForm; ziel: EnergyForm }[] = [
  { eingang: "chemisch", ziel: "thermisch" },
  { eingang: "chemisch", ziel: "bewegung" },
  { eingang: "bewegung", ziel: "elektrisch" },
  { eingang: "strahlung", ziel: "elektrisch" },
  { eingang: "bewegung", ziel: "schall" },
  { eingang: "elektrisch", ziel: "hoehe" },
];

export const FRAGEN_STUFE_3: readonly Frage[] = [
  ...SPEICHER_ARTEN.map((energie): Frage => ({ art: "speicher", energie })),
  ...ANDERE_UMWANDLUNGEN.map((u): Frage => ({ art: "umwandlung", ...u })),
];
export const FRAGEN_STUFE_1_2: readonly Frage[] = ELEKTRISCH_ZIELE.map((ziel): Frage => ({ art: "umwandlung", eingang: "elektrisch", ziel }));

/** Aufgabenstellung (ein Satz) */
function auftrag(frage: Frage, zwei: boolean): string {
  if (frage.art === "speicher") return `Nenne einen Speicher, in dem ${E(frage.energie)} gespeichert wird.`;
  if (zwei) return `Nenne zwei verschiedene Geräte, die ${E(frage.eingang)} bekommen und bei denen ${E(frage.ziel)} das Ziel ist.`;
  return `Nenne ein Gerät, das ${E(frage.eingang)} bekommt und bei dem ${E(frage.ziel)} das Ziel ist.`;
}

/** Tipp: sagt, worauf es ankommt, nennt aber kein passendes Gerät */
function tipp(frage: Frage, zwei: boolean): string {
  if (frage.art === "speicher") return "Ein Speicher bewahrt Energie auf und gibt sie später wieder ab. Überlege, in welchem Gegenstand diese Energieart steckt, ohne dass etwas passiert.";
  return `Denk an ${zwei ? "Geräte" : "ein Gerät"} aus dem Alltag. Es zählt das Ziel, nicht das, was nebenbei an die Umgebung strömt.`;
}

const beispiele = (frage: Frage, n: number): Geraet[] =>
  GERAETE.filter((g) => pruefeFrage(frage, g.id).richtig && !SCHWACHE_BEISPIELE.includes(g.id)).sort((a, b) => Number(!!b.bild) - Number(!!a.bild)).slice(0, n);

function erzeuge(level: Level, rng: Rng): Gen {
  for (let i = 0; i < WARM; i++) rng();
  const zwei = level === 2;
  const frage = pick(rng, level === 3 ? FRAGEN_STUFE_3 : FRAGEN_STUFE_1_2);
  const erster = baueFreitext(frage, rng, zwei ? { label: "Gerät 1" } : {});
  const inhalt: Content[] = [{ t: "freitext", draw: erster }];
  if (zwei) {
    // die Auswahl-Rückfälle beider Felder haben verschiedene richtige Geräte (sonst ließe sich der Rückfall nicht lösen)
    const richtigerErster = erster.auswahl.find((k) => erster.liste.richtig.includes(k))!;
    inhalt.push({ t: "freitext", draw: baueFreitext(frage, rng, { label: "Gerät 2", verschieden: 0 }, [richtigerErster]) });
  }
  const fall = beispiele(frage, 3);
  const namen = fall.map((g) => g.name);
  const erste = pruefeFrage(frage, fall[0].id);
  const beispielText = `Mögliche Antworten sind ${listWords(namen)}.`;
  const aufgabe = step(
    auftrag(frage, zwei),
    inhalt,
    tipp(frage, zwei),
    `${beispielText} ${erste.text}`,
    {
      worked: [
        line("Was gesucht ist", frage.art === "speicher" ? `Ein Speicher, in dem ${E(frage.energie)} steckt.` : `Ein Gerät, das ${E(frage.eingang)} bekommt. Sein Ziel ist ${E(frage.ziel)}.`),
        line("Beispiel", erste.text),
        line("Weitere Antworten", beispielText),
      ],
    },
  );
  return {
    context: `geraet-nennen: ${frage.art === "speicher" ? "Speicher " + frage.energie : frage.eingang + " zu " + frage.ziel}${zwei ? " (zwei)" : ""}`,
    steps: [aufgabe],
  };
}

export const geraetNennenBlock: BlockDef = { id: "geraet-nennen", levels: [1, 2, 3], generate: (level, rng) => erzeuge(level, rng) };
export const energie8NennenBlocks: BlockDef[] = [geraetNennenBlock];
