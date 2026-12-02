// Physik 7, Abschnitt 1.8, Übung haus-energietraeger „Energieträger zuordnen“: Welche Energieart steckt in Gas, Öl, Holz, Strom, Sonnenstrahlung …?
// Stufe 1 Träger einer Energieart zuordnen, Stufe 2 Speicher und Quelle unterscheiden, Stufe 3 fossil, erneuerbar, Kernenergie sortieren und begründen.
import type { BlockDef, EnergyForm, Level, Rng } from "../types";
import { E, cap } from "./util-energie";
import { aufgabe, block, koerbe, pick, sample, step, wahlC, type FalschC, type Gen, type KorbKarte } from "./phy7-haus-kit";

type Kategorie = "fossil" | "erneuerbar" | "kern";
interface Traeger { text: string; art: EnergyForm; speicher: boolean; kat?: Kategorie; info: string }

const T = (text: string, art: EnergyForm, speicher: boolean, info: string, kat?: Kategorie): Traeger => ({ text, art, speicher, info, ...(kat ? { kat } : {}) });

const TRAEGER: Traeger[] = [
  T("Erdgas", "chemisch", true, "Im Erdgas steckt chemische Energie. Sie wird beim Verbrennen frei.", "fossil"),
  T("Heizöl", "chemisch", true, "Im Heizöl steckt chemische Energie. Sie wird beim Verbrennen frei.", "fossil"),
  T("Steinkohle", "chemisch", true, "In der Kohle steckt chemische Energie. Sie wird beim Verbrennen frei.", "fossil"),
  T("Braunkohle", "chemisch", true, "In der Kohle steckt chemische Energie. Sie wird beim Verbrennen frei.", "fossil"),
  T("Benzin im Tank", "chemisch", true, "Im Benzin steckt chemische Energie. Sie wird im Motor beim Verbrennen frei.", "fossil"),
  T("Holzpellets", "chemisch", true, "Im Holz steckt chemische Energie. Sie wird beim Verbrennen frei.", "erneuerbar"),
  T("Brennholz", "chemisch", true, "Im Holz steckt chemische Energie. Sie wird beim Verbrennen frei.", "erneuerbar"),
  T("Biogas", "chemisch", true, "Im Biogas steckt chemische Energie. Sie wird beim Verbrennen frei.", "erneuerbar"),
  T("Batterie", "chemisch", true, "In einer Batterie steckt chemische Energie. Sie wird in elektrische Energie umgewandelt."),
  T("Strom aus der Steckdose", "elektrisch", false, "Mit dem Strom kommt elektrische Energie zu den Geräten. Sie wird durch Kabel übertragen."),
  T("Strom in der Überlandleitung", "elektrisch", false, "Mit dem Strom kommt elektrische Energie zu den Geräten. Sie wird durch Kabel übertragen."),
  T("Strom im Kabel einer Lampe", "elektrisch", false, "Mit dem Strom kommt elektrische Energie zu den Geräten. Sie wird durch Kabel übertragen."),
  T("Fernwärme aus der Leitung", "thermisch", false, "In der Fernwärme steckt thermische Energie. Sie wird mit heißem Wasser zu den Häusern gebracht."),
  T("heißes Wasser im Warmwasserspeicher", "thermisch", true, "Im heißen Wasser steckt thermische Energie."),
  T("heißes Wasser im Heizkörper", "thermisch", false, "Im heißen Wasser steckt thermische Energie. Der Heizkörper gibt sie an den Raum ab."),
  T("Sonnenstrahlung auf dem Dach", "strahlung", false, "Die Sonne schickt Strahlungsenergie zur Erde.", "erneuerbar"),
  T("Sonnenlicht im Fenster", "strahlung", false, "Das Licht der Sonne ist Strahlungsenergie.", "erneuerbar"),
  T("Sonnenstrahlung auf einem Solarmodul", "strahlung", false, "Die Sonne schickt Strahlungsenergie zur Erde.", "erneuerbar"),
  T("Wind", "bewegung", false, "Die bewegte Luft hat Bewegungsenergie.", "erneuerbar"),
  T("Wind an der Windkraftanlage", "bewegung", false, "Die bewegte Luft hat Bewegungsenergie.", "erneuerbar"),
  T("Wasser, das im Fluss fließt", "bewegung", false, "Das fließende Wasser hat Bewegungsenergie.", "erneuerbar"),
  T("Wasser an der Turbine", "bewegung", false, "Das strömende Wasser hat Bewegungsenergie.", "erneuerbar"),
  T("Wasser im Stausee", "hoehe", true, "Das Wasser im Stausee liegt hoch. In ihm steckt Höhenenergie.", "erneuerbar"),
  T("Uran im Kernkraftwerk", "kern", true, "In den Atomkernen des Urans steckt Kernenergie.", "kern"),
  T("Brennstäbe im Kernkraftwerk", "kern", true, "In den Atomkernen der Brennstäbe steckt Kernenergie.", "kern"),
];

/** Denkanstoß zur Energieart eines Trägers, ohne die Energieart zu nennen (Rückmeldung bei falscher Wahl) */
function frageArt(t: Traeger): string {
  switch (t.art) {
    case "chemisch": return t.text === "Batterie" ? "Was läuft in der Batterie ab, wenn sie Energie abgibt? Dort reagieren Stoffe miteinander." : `Was passiert mit „${t.text}“, wenn man die Energie nutzt? Welche Energieart steckt in Stoffen, die man verbrennt?`;
    case "elektrisch": return "Wie kommt die Energie hier zu den Geräten? Denk an das, was durch das Kabel fließt.";
    case "thermisch": return "Woran merkst du die Energie im heißen Wasser, wenn du es anfasst?";
    case "strahlung": return "Was schickt die Sonne zur Erde? Du siehst es und spürst es auf der Haut.";
    case "bewegung": return /^Wind/.test(t.text) ? "Was tut die Luft, wenn Wind weht? Welche Energieart passt dazu?" : "Was tut das Wasser hier gerade? Welche Energieart passt dazu?";
    case "hoehe": return "Wo liegt das Wasser im Stausee? Was passiert, wenn es durch die Rohre nach unten strömt?";
    default: return "Wo im Uran steckt die Energie? Denk an die kleinsten Bausteine, die Atome.";
  }
}
const karte = (t: Traeger, korb: number): KorbKarte => ({ text: t.text, korb });
/** Gruppe eines Trägers: aus jeder Gruppe kommt höchstens ein Träger in einen Korb (nicht „Wind“ und „Wind am Windrad“ zugleich) */
const gruppe = (t: Traeger): string => /Sonne/.test(t.text) ? "sonne" : /^Wind/.test(t.text) ? "wind" : /^Wasser, das|^Wasser an der/.test(t.text) ? "fluss" : /Strom/.test(t.text) ? "strom" : /Uran|Brennst/.test(t.text) ? "uran" : /kohle/i.test(t.text) ? "kohle" : /Holz/.test(t.text) ? "holz" : t.text;
/** je Gruppe ein zufälliger Träger */
function einerJeGruppe(rng: Rng, liste: Traeger[]): Traeger[] {
  const nach = new Map<string, Traeger[]>();
  for (const t of liste) (nach.get(gruppe(t)) ?? nach.set(gruppe(t), []).get(gruppe(t))!).push(t);
  return [...nach.values()].map((g) => pick(rng, g));
}
const infos = (liste: Traeger[]): Record<string, string> => Object.fromEntries(liste.map((t) => [t.text, frageArt(t)]));

// ---------------------------------------------------------------------------
// Stufe 1: Energieart des Trägers

const ARTEN_SAETZE: EnergyForm[][] = [
  ["chemisch", "elektrisch", "thermisch"], ["chemisch", "strahlung", "bewegung"], ["chemisch", "kern", "thermisch"], ["chemisch", "elektrisch", "strahlung"],
  ["chemisch", "elektrisch", "bewegung"], ["chemisch", "thermisch", "strahlung"], ["chemisch", "thermisch", "bewegung"],
];

function stufe1(rng: Rng): Gen {
  const arten = pick(rng, ARTEN_SAETZE);
  const vorrat = einerJeGruppe(rng, TRAEGER.filter((t) => arten.includes(t.art)));
  const namen = arten.map((a) => cap(E(a)));
  const karten = vorrat.map((t) => karte(t, arten.indexOf(t.art)));
  const korb = koerbe(rng, namen, karten, 6, infos(vorrat));
  return aufgabe(
    "Im Haus und in den Kraftwerken steckt Energie in ganz verschiedenen Dingen. Manche heißen Energieträger, weil sie die Energie zu uns bringen.",
    [step("Sortiere die Energieträger nach der Energieart, die in ihnen steckt.", [korb],
      "Frag dich bei jedem Träger: Was passiert, wenn man seine Energie nutzt? Wird es verbrannt, fließt es durch ein Kabel, scheint es, weht es oder fließt es?",
      "Gas, Öl, Kohle, Holz und Batterien enthalten chemische Energie. Mit dem Strom wird elektrische Energie übertragen. Fernwärme und heißes Wasser enthalten thermische Energie. Die Sonne liefert Strahlungsenergie, Wind und strömendes Wasser Bewegungsenergie, Uran Kernenergie.")],
    `traeger 1 ${namen.join(",")} ${korb.left.join(",")}`,
  );
}

// ---------------------------------------------------------------------------
// Stufe 2: Speicher oder Quelle, dann die Energieart

function stufe2(rng: Rng): Gen {
  const speicher = einerJeGruppe(rng, TRAEGER.filter((t) => t.speicher && !t.text.startsWith("Batterie")));
  const quellen = einerJeGruppe(rng, TRAEGER.filter((t) => ["Sonnenstrahlung auf dem Dach", "Sonnenstrahlung auf einem Solarmodul", "Wind", "Wind an der Windkraftanlage", "Wasser, das im Fluss fließt", "Wasser an der Turbine"].includes(t.text)));
  const vorrat = [...speicher.map((t) => karte(t, 0)), ...quellen.map((t) => karte(t, 1))];
  const fehler: Record<string, string> = {};
  for (const t of [...speicher, ...quellen]) fehler[t.text] = `Ist „${t.text}“ morgen noch da, wenn du die Energie heute nicht nutzt?`;
  const korb = koerbe(rng, ["Energiespeicher", "Energiequelle"], vorrat, 6, fehler);
  // „Batterie“ (auch elektrische Energie vertretbar) und fließendes Wasser (auch Höhenenergie vertretbar) bleiben ohne zweideutige Optionen
  const gefragt = pick(rng, TRAEGER.filter((t) => t.art !== "elektrisch" && t.text !== "Batterie"));
  const fliessend = /^Wasser, das|^Wasser an der/.test(gefragt.text);
  const andere = (["chemisch", "elektrisch", "thermisch", "strahlung", "bewegung", "hoehe", "spann", "kern"] as EnergyForm[]).filter((a) => a !== gefragt.art && !(fliessend && a === "hoehe"));
  const falsche: FalschC[] = sample(rng, andere, 3).map((a) => ({
    text: cap(E(a)), grund: frageArt(gefragt),
    code: "haus.traeger-art", tag: "andere Energieart",
  }));
  const frage = step(`Welche Energieart steckt in diesem Energieträger: ${gefragt.text}?`, [wahlC(rng, cap(E(gefragt.art)), falsche)],
    "Überlege, wie man die Energie nutzt: verbrennen, durch ein Kabel schicken, einfangen oder bewegen lassen.", gefragt.info);
  return aufgabe(
    "Ein Energiespeicher ist ein Stoff oder Körper, in dem Energie steckt und der sich lagern lässt. Eine Energiequelle liefert die Energie laufend und lässt sich nicht lagern.",
    [step("Sortiere in Energiespeicher und Energiequelle.", [korb],
      "Frag dich: Kannst du es in einen Tank, ein Lager oder einen See füllen und später nutzen? Oder kommt es von allein und ist weg, wenn du es nicht nutzt?",
      "Gas, Öl, Kohle, Holz, Uran, heißes Wasser im Warmwasserspeicher und das Wasser im Stausee sind Energiespeicher. Sonnenstrahlung, Wind und fließendes Wasser sind Quellen."), frage],
    `traeger 2 ${korb.left.join(",")} ${gefragt.text}`,
  );
}

// ---------------------------------------------------------------------------
// Stufe 3: fossil, erneuerbar, Kernenergie, mit Begründung

const KAT_DAT: Record<Kategorie, string> = { fossil: "zu den fossilen Energieträgern", erneuerbar: "zu den erneuerbaren Energiequellen", kern: "zur Kernenergie" };
const KAT_GRUND: Record<Kategorie, string> = {
  fossil: "Weil dieser Träger vor Millionen von Jahren aus Lebewesen entstanden ist.",
  erneuerbar: "Weil dieser Energieträger laufend nachgeliefert wird oder in kurzer Zeit nachwächst.",
  kern: "Weil die Energie in den Atomkernen von Uran steckt.",
};
/** Begründung je Träger für die Rückmeldung im Sortierkorb */
function detail(t: Traeger): string {
  if (/Erdgas|Heizöl|kohle|Benzin/i.test(t.text)) return "Woraus und vor wie langer Zeit sind Erdgas, Erdöl und Kohle entstanden? Entsteht heute schnell genug neues?";
  if (/holz/i.test(t.text)) return "Wie lange dauert es, bis neues Holz nachgewachsen ist: Jahrzehnte oder Millionen von Jahren?";
  if (/Biogas/.test(t.text)) return "Woraus entsteht Biogas, und fallen diese Pflanzenreste immer wieder neu an?";
  if (/Sonne/.test(t.text)) return "Scheint die Sonne morgen wieder, auch wenn wir heute ihre Strahlung nutzen?";
  if (/^Wind/.test(t.text)) return "Weht der Wind immer wieder neu, auch wenn wir ihn heute nutzen?";
  if (/Stausee/.test(t.text)) return "Woher kommt das Wasser im Stausee? Füllt der Regen ihn immer wieder auf?";
  if (/^Wasser/.test(t.text)) return "Fließt im Fluss morgen wieder Wasser? Denk an den Wasserkreislauf.";
  return "Wo steckt die Energie im Uran, und wächst Uran im Boden nach?";
}
const KAT_FALSCH: Record<Kategorie, Record<Kategorie, string>> = {
  fossil: { fossil: "", erneuerbar: "Weil dieser Energieträger innerhalb weniger Jahre wieder nachwächst.", kern: "Weil die Energie in den Atomkernen von Uran steckt." },
  erneuerbar: { erneuerbar: "", fossil: "Weil dieser Energieträger vor Millionen von Jahren entstanden ist und nicht mehr neu gebildet wird.", kern: "Weil die Energie in den Atomkernen von Uran steckt." },
  kern: { kern: "", fossil: "Weil Uran vor Millionen von Jahren aus Resten von Lebewesen entstanden ist.", erneuerbar: "Weil Uran laufend von der Sonne oder vom Wind nachgeliefert wird." },
};
/** Rückmeldung passend zum gewählten falschen Grund (gewählt k, richtig kat) */
const KAT_MELDUNG: Record<Kategorie, Record<Kategorie, string>> = {
  fossil: {
    fossil: "",
    erneuerbar: "Fossile Energieträger wachsen nicht in wenigen Jahren nach. Sie sind vor Millionen von Jahren entstanden, und neue entstehen viel zu langsam.",
    kern: "Die Energie fossiler Energieträger steckt nicht in Atomkernen, sondern als chemische Energie in Stoffen, die aus Lebewesen entstanden sind.",
  },
  erneuerbar: {
    erneuerbar: "",
    fossil: "Erneuerbare Energiequellen sind nicht vor Millionen von Jahren entstanden. Sonne, Wind, Wasser und Pflanzen liefern sie immer wieder neu.",
    kern: "In Atomkernen von Uran steckt Kernenergie. Hier geht es um Sonne, Wind, Wasser oder Pflanzen, die laufend Energie liefern.",
  },
  kern: {
    kern: "",
    fossil: "Uran ist nicht aus Lebewesen entstanden. Es ist ein Metall, das im Boden vorkommt.",
    erneuerbar: "Uran wird nicht von Sonne oder Wind nachgeliefert. Es steckt im Boden und muss abgebaut werden.",
  },
};

function stufe3(rng: Rng): Gen {
  const mitKat = TRAEGER.filter((t) => t.kat);
  const vorrat = einerJeGruppe(rng, mitKat).map((t) => karte(t, (["fossil", "erneuerbar", "kern"] as Kategorie[]).indexOf(t.kat!)));
  const fehler: Record<string, string> = {};
  for (const t of mitKat) fehler[t.text] = detail(t);
  const korb = koerbe(rng, ["fossile Energieträger", "erneuerbare Energiequellen", "Kernenergie"], vorrat, 7, fehler);
  const gefragt = pick(rng, mitKat.filter((t) => !["Benzin im Tank", "Biogas", "Brennstäbe im Kernkraftwerk"].includes(t.text)));
  const kat = gefragt.kat!;
  const falsche: FalschC[] = (["fossil", "erneuerbar", "kern"] as Kategorie[]).filter((k) => k !== kat).map((k) => ({
    text: KAT_FALSCH[kat][k], grund: KAT_MELDUNG[kat][k], code: "haus.kategorie-grund", tag: "Grund passt nicht",
  }));
  const begruendung = step(`Warum zählt „${gefragt.text}“ ${KAT_DAT[kat]}? Wähle den Grund.`, [wahlC(rng, KAT_GRUND[kat], falsche)],
    "Denk daran, woher der Energieträger kommt und ob er schnell nachkommt.", KAT_GRUND[kat].replace(/^Weil/, `„${gefragt.text}“ gehört dazu, weil`));
  return aufgabe(
    "Beim Heizen und beim Strom für das Haus nutzen wir Energieträger aus verschiedenen Quellen. Fossile Energieträger sind vor sehr langer Zeit entstanden, erneuerbare Energiequellen stehen immer wieder zur Verfügung.",
    [step("Sortiere die Energieträger in die drei Kategorien.", [korb],
      "Frag dich: Ist es vor Millionen Jahren aus Lebewesen entstanden? Liefert es die Sonne oder die Natur immer wieder neu? Oder steckt die Energie in Atomkernen?",
      "Erdgas, Heizöl, Kohle und Benzin sind fossil. Holz, Sonnenstrahlung, Wind, fließendes Wasser, Biogas und das Wasser im Stausee gehören zu den erneuerbaren Quellen. Uran liefert Kernenergie.", { keyInstruction: "Sortiere die Energieträger in die drei Körbe." }), begruendung],
    `traeger 3 ${korb.left.join(",")} ${gefragt.text}`,
  );
}

export const hausEnergietraeger: BlockDef = block("haus-energietraeger", (level: Level, rng) => (level === 1 ? stufe1(rng) : level === 2 ? stufe2(rng) : stufe3(rng)));
