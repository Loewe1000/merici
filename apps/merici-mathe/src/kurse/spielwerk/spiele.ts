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
];
const LEVEL = new Map<string, Level>([insel, faehre, aufzug, schachtel, netze, schaefer, flut, monster, blasen].flat().flatMap((k) => k.level.map((l) => [l.id, l] as const)));
/** Level eines Lernspiels zur id im Kurs */
export const lernspielLevel = (levelId: string): Level | undefined => LEVEL.get(levelId);
