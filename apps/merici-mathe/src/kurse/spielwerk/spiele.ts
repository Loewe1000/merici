// Lernspiele, die auf dem Unterbau in diesem Ordner stehen: je Spiel ein Kurs. Nur Daten, denn auch der Server-Katalog liest sie.
import type { KinderKurs } from "@schule/kurse/src/ui/kinderkurs/kurs.ts";
import type { Kapitel, Level } from "./typen";
import { KAPITEL as insel } from "../inselkanone/spiel/level.js";
import { KAPITEL as faehre } from "../zirkusfaehre/spiel/level.js";
import { KAPITEL as aufzug } from "../rechenaufzug/spiel/level.js";
import { KAPITEL as schachtel } from "../schachtelfabrik/spiel/level.js";
import { KAPITEL as netze } from "../fuenf-netze/spiel/level.js";
import { KAPITEL as schaefer } from "../schaeferjahr/spiel/level.js";
import { KAPITEL as flut } from "../containerflut/spiel/level.js";
import { KAPITEL as monster } from "../monsterkueche/spiel/level.js";
import { KAPITEL as blasen } from "../blasenhoehle/spiel/level.js";
import { KAPITEL as floh } from "../flohsprung/spiel/level.js";
import { KAPITEL as krug } from "../randvoll/spiel/level.js";
import { KAPITEL as fleder } from "../fledermausnacht/spiel/level.js";
import { KAPITEL as regen } from "../gartenregen/spiel/level.js";
import { KAPITEL as riese } from "../riese-zwerg/spiel/level.js";
import { KAPITEL as falz } from "../klecks-und-falz/spiel/level.js";
import { KAPITEL as voll } from "../voller-kreis/spiel/level.js";
import { KAPITEL as schleuse } from "../schleusenmeister/spiel/level.js";

const spiel = (id: string, kapitel: readonly Kapitel[], kurs: Pick<KinderKurs, "titel" | "beschreibung" | "jahrgang" | "gebiet" | "thema">): KinderKurs => ({
  id,
  bild: `/kurse/${id}.webp`,
  // Kapitel-ids hängen am Kürzel der Level: insel-1 → insel-kapitel-1
  kapitel: kapitel.map((k, i) => ({
    id: `${k.level[0]!.id.replace(/-[^-]+$/, "")}-kapitel-${i + 1}`, titel: k.name, frage: k.ziel,
    level: k.level.map((l) => ({ id: l.id, titel: l.name, ...(l.zufall ? { zusatz: true } : {}) })),
  })),
  ...kurs,
});

export const SPIELE: readonly KinderKurs[] = [
  spiel("inselkanone", insel, {
    titel: "Inselkanone", beschreibung: "Leg Ziffern in die Stellenwerttafel und triff das Schiff auf dem Zahlenstrahl.",
    jahrgang: 5, gebiet: "Zahlen und Größen", thema: "kapitel-1",
  }),
  spiel("zirkusfaehre", faehre, {
    titel: "Zirkusfähre", beschreibung: "Bring die Zirkustiere über den Fluss. Rechne in Tonnen und Kilogramm, sonst kippt die Fähre.",
    jahrgang: 5, gebiet: "Zahlen und Größen", thema: "kapitel-1",
  }),
  spiel("rechenaufzug", aufzug, {
    titel: "Rechenaufzug", beschreibung: "Der Aufzug hält bei jedem Zwischenergebnis deines Terms. Hol alle Gäste mit wenigen Fahrten ab.",
    jahrgang: 5, gebiet: "Zahlen und Größen", thema: "kapitel-2",
  }),
  spiel("schachtelfabrik", schachtel, {
    titel: "Schachtelfabrik", beschreibung: "Schneide Würfelnetze aus einem Bogen Pappe. Wie viele Schachteln passen hinein?",
    jahrgang: 5, gebiet: "Geometrie", thema: "kapitel-3",
  }),
  spiel("fuenf-netze", netze, {
    titel: "Fünf Netze", beschreibung: "Fang Glühwürmchen im Koordinatensystem. Deine Netze sind besondere Vierecke, vom Quadrat bis zum Drachen.",
    jahrgang: 5, gebiet: "Geometrie", thema: "kapitel-3",
  }),
  spiel("schaeferjahr", schaefer, {
    titel: "Schäferjahr", beschreibung: "Zaun kostet Geld, Gras macht satt. Finde die Weide, mit der deine Herde wächst.",
    jahrgang: 5, gebiet: "Geometrie", thema: "kapitel-4",
  }),
  spiel("containerflut", flut, {
    titel: "Containerflut", beschreibung: "Von jedem Paket kennst du nur das Volumen. Wähl die Maße so, dass das Schiff voll wird.",
    jahrgang: 5, gebiet: "Geometrie", thema: "kapitel-5",
  }),
  spiel("monsterkueche", monster, {
    titel: "Was frisst das Monster?", beschreibung: "Jedes Monster frisst nur Zahlen mit einem bestimmten Teiler. Finde mit wenigen Portionen heraus, welchen.",
    jahrgang: 5, gebiet: "Zahlen und Größen", thema: "kapitel-6",
  }),
  spiel("blasenhoehle", blasen, {
    titel: "Blasenhöhle", beschreibung: "Erweitere und kürze, ziele und lass gleich große Zahlen platzen.",
    jahrgang: 5, gebiet: "Zahlen und Größen", thema: "kapitel-7",
  }),
  spiel("flohsprung", floh, {
    titel: "Flohsprung", beschreibung: "Zwei Flöhe springen immer gleich weit. Wähl ihre Sprungweiten so, dass sie auf allen Fliegen landen.",
    jahrgang: 6, gebiet: "Zahlen und Größen", thema: "f6-kapitel-1",
  }),
  spiel("randvoll", krug, {
    titel: "Randvoll", beschreibung: "Brüche in Krüge gießen, bis genau 1 Liter darin ist. Ein Tropfen zu viel, und der Krug platzt.",
    jahrgang: 6, gebiet: "Zahlen und Größen", thema: "f6-kapitel-2",
  }),
  spiel("fledermausnacht", fleder, {
    titel: "Fledermausnacht", beschreibung: "Flieg mit Frieda durch die Nacht und fang Falter. Reicht die Kraft noch für den Heimweg?",
    jahrgang: 6, gebiet: "Zahlen und Größen", thema: "f6-kapitel-2",
  }),
  spiel("gartenregen", regen, {
    titel: "Gartenregen", beschreibung: "Stell Winkel und Radius der Rasensprenger ein. Alle Blumen sollen nass werden, die Katzen nicht.",
    jahrgang: 6, gebiet: "Geometrie", thema: "f6-kapitel-3",
  }),
  spiel("riese-zwerg", riese, {
    titel: "Riese, Zwerg, Riese", beschreibung: "Zauberbögen machen den Wichtel größer oder kleiner. Bring ihn durch alle Hindernisse.",
    jahrgang: 6, gebiet: "Zahlen und Größen", thema: "f6-kapitel-4",
  }),
  spiel("klecks-und-falz", falz, {
    titel: "Klecks und Falz", beschreibung: "Falte das Papier und loch die Kleckse weg. Jeder Druck geht durch alle Lagen.",
    jahrgang: 6, gebiet: "Geometrie", thema: "f6-kapitel-5",
  }),
  spiel("voller-kreis", voll, {
    titel: "Voller Kreis", beschreibung: "Leg Ecken aneinander, bis 360° voll sind. Der Rabe Rudi hat es auf dieselben Blüten abgesehen.",
    jahrgang: 6, gebiet: "Geometrie", thema: "f6-kapitel-6",
  }),
  spiel("schleusenmeister", schleuse, {
    titel: "Schleusenmeister", beschreibung: "Öffne die Tore in der richtigen Reihenfolge. Das Wasser gleicht sich immer auf den Mittelwert aus.",
    jahrgang: 6, gebiet: "Daten und Zufall", thema: "f6-kapitel-7",
  }),
];
const LEVEL = new Map<string, Level>([
  insel, faehre, aufzug, schachtel, netze, schaefer, flut, monster, blasen,
  floh, krug, fleder, regen, riese, falz, voll, schleuse,
].flat().flatMap((k) => k.level.map((l) => [l.id, l] as const)));
/** Level eines Lernspiels zur id im Kurs */
export const lernspielLevel = (levelId: string): Level | undefined => LEVEL.get(levelId);
