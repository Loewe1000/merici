// Lernspiele, die auf dem Unterbau in diesem Ordner stehen: je Spiel ein Kurs. Nur Daten, denn auch der Server-Katalog liest sie.
import type { KinderKurs } from "@schule/kurse/src/ui/kinderkurs/kurs.ts";
import type { Kapitel, Level } from "./typen";
import { BRUECHE } from "./schreibweise.js";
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
import { KAPITEL as kobold } from "../kobold-am-tor/spiel/level.js";
import { KAPITEL as ballon } from "../ballonfahrt/spiel/level.js";
import { KAPITEL as suppe } from "../feuersuppe/spiel/level.js";
import { KAPITEL as affe } from "../affenbruecke/spiel/level.js";
import { KAPITEL as turm } from "../leuchtturmfahrt/spiel/level.js";
import { KAPITEL as sprung } from "../froschtreffen/spiel/level.js";
import { KAPITEL as lava } from "../x-sprung/spiel/level.js";
import { KAPITEL as fliesen } from "../fliesenraeuber/spiel/level.js";
import { KAPITEL as kristall } from "../kristallfeld/spiel/level.js";
import { KAPITEL as lift } from "../monsterlift/spiel/level.js";
import { KAPITEL as weiche } from "../weichenwerk/spiel/level.js";
import { KAPITEL as schleim } from "../schleimquadrate/spiel/level.js";
import { KAPITEL as domino } from "../maulwurf-domino/spiel/level.js";
import { KAPITEL as strand } from "../strandduell/spiel/level.js";
import { KAPITEL as kaese } from "../kaesezoll/spiel/level.js";
import { KAPITEL as potenz } from "../turmsabotage/spiel/level.js";
import { KAPITEL as rad } from "../klecksrad/spiel/level.js";
import { KAPITEL as hub } from "../hubwerk/spiel/level.js";
import { KAPITEL as bruchdomino } from "../domino-brueche/spiel/level.js";
import { KAPITEL as minusdomino } from "../domino-minuszahlen/spiel/level.js";
import { KAPITEL as termdomino } from "../domino-terme/spiel/level.js";
import { KAPITEL as potenzdomino } from "../domino-potenzen/spiel/level.js";

const spiel = (id: string, kapitel: readonly Kapitel[], kurs: Pick<KinderKurs, "titel" | "beschreibung" | "jahrgang" | "gebiet" | "thema" | "einstellungen">): KinderKurs => ({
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
    jahrgang: 6, gebiet: "Zahlen und Größen", thema: "f6-kapitel-1", einstellungen: [BRUECHE],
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
    jahrgang: 6, gebiet: "Zahlen und Größen", thema: "f6-kapitel-4", einstellungen: [BRUECHE],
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
  spiel("kobold-am-tor", kobold, {
    titel: "Kobold am Tor", beschreibung: "Zieh den Steinling über Platten mit Mal und Geteilt. Nur wenn seine Zahl groß genug ist, geht das Tor auf.",
    jahrgang: 6, gebiet: "Zahlen und Größen", thema: "f6-kapitel-4", einstellungen: [BRUECHE],
  }),
  spiel("domino-brueche", bruchdomino, {
    titel: "Maulwurf-Domino: Brüche", beschreibung: "Lege Brüche, Dezimalzahlen und Prozente mit gleichem Wert aneinander. Sei vor dem Maulwurf fertig.",
    jahrgang: 6, gebiet: "Zahlen und Größen", thema: "f6-kapitel-1", einstellungen: [BRUECHE],
  }),
  spiel("ballonfahrt", ballon, {
    titel: "Ballonfahrt", beschreibung: "Zeichne die Fahrt als Graph. Der Ballon fliegt genau danach: Hol die Sterne und weich den Krähen aus.",
    jahrgang: 7, gebiet: "Funktionen", thema: "f7-kapitel-1",
  }),
  spiel("feuersuppe", suppe, {
    titel: "Feuersuppe", beschreibung: "Misch Suppen, bis der Chilianteil zum Gast passt. Zu scharf, und er speit Feuer.",
    jahrgang: 7, gebiet: "Zahlen und Größen", thema: "f7-kapitel-2",
  }),
  spiel("affenbruecke", affe, {
    titel: "Affenbrücke", beschreibung: "Schwenk zwei Stäbe wie Zirkel aufeinander zu. Aus Dreiecken wird eine Brücke für den Affen.",
    jahrgang: 7, gebiet: "Geometrie", thema: "f7-kapitel-4",
  }),
  spiel("leuchtturmfahrt", turm, {
    titel: "Leuchtturmfahrt", beschreibung: "Stell zwei Leuchttürme auf. Das Boot bleibt immer gleich weit von beiden entfernt und fischt Flaschenpost.",
    jahrgang: 7, gebiet: "Geometrie", thema: "f7-kapitel-5",
  }),
  spiel("froschtreffen", sprung, {
    titel: "Kängurutreffen", beschreibung: "Stell Start und Sprungweite im Term ein. Nach gleich vielen Sprüngen sollen sich die Kängurus treffen.",
    jahrgang: 7, gebiet: "Terme und Gleichungen", thema: "f7-kapitel-7",
  }),
  spiel("domino-minuszahlen", minusdomino, {
    titel: "Maulwurf-Domino: Minuszahlen", beschreibung: "Rechne über die Null hinweg und lege an, was den gleichen Wert hat. Sei vor dem Maulwurf fertig.",
    jahrgang: 7, gebiet: "Zahlen und Größen", thema: "f7-kapitel-3",
  }),
  spiel("x-sprung", lava, {
    titel: "x ist dein Sprung", beschreibung: "Bau eine Gleichung aus deinen Karten. Ihre Lösung ist dein Sprung über die Lava.",
    jahrgang: 8, gebiet: "Terme und Gleichungen", thema: "k8-kapitel-1",
  }),
  spiel("fliesenraeuber", fliesen, {
    titel: "Fliesenräuber", beschreibung: "Leg Rechtecke aus x²-Fliesen, Streifen und Einern. Wer keines mehr legen kann, verliert den Saal.",
    jahrgang: 8, gebiet: "Terme und Gleichungen", thema: "k8-kapitel-3",
  }),
  spiel("kristallfeld", kristall, {
    titel: "Kristallfeld", beschreibung: "Stell m und b ein und feuere. Der Strahl trifft jeden Kristall auf der Geraden.",
    jahrgang: 8, gebiet: "Funktionen", thema: "k8-kapitel-4",
  }),
  spiel("monsterlift", lift, {
    titel: "Monsterlift", beschreibung: "Kein Monster verrät, wie schwer es ist. Finde es mit zwei Gleichungen heraus und lass den Korb genau beim Gold halten.",
    jahrgang: 8, gebiet: "Terme und Gleichungen", thema: "k8-kapitel-5",
  }),
  spiel("weichenwerk", weiche, {
    titel: "Weichenwerk", beschreibung: "Hunderte Kugeln rollen durch dein Brett. Stell die Weichen so, dass jeder Vogel genug abbekommt.",
    jahrgang: 8, gebiet: "Daten und Zufall", thema: "k8-kapitel-6",
  }),
  spiel("domino-terme", termdomino, {
    titel: "Maulwurf-Domino: Terme", beschreibung: "Aneinander passt, was für jedes x gleich ist, von Klammern bis zu den binomischen Formeln.",
    jahrgang: 8, gebiet: "Terme und Gleichungen", thema: "k8-kapitel-3",
  }),
  spiel("schleimquadrate", schleim, {
    titel: "Schleimquadrate", beschreibung: "Jeder Schleim ist ein Quadrat. Finde mit Wurzeln heraus, durch welchen Spalt er passt, und bring ihn ins Freie.",
    jahrgang: 9, gebiet: "Zahlen und Größen", thema: "k9-kapitel-1",
  }),
  spiel("maulwurf-domino", domino, {
    titel: "Maulwurf-Domino: Wurzeln", beschreibung: "Domino mit Wurzeln: Aneinander passt, was den gleichen Wert hat. Sei vor dem Maulwurf fertig.",
    jahrgang: 9, gebiet: "Zahlen und Größen", thema: "k9-kapitel-1",
  }),
  spiel("strandduell", strand, {
    titel: "Strandduell", beschreibung: "Schlag den Ball mit einer Parabel übers Netz. Die Nullstellen sagen dir, wo er landet.",
    jahrgang: 9, gebiet: "Funktionen", thema: "k9-kapitel-3",
  }),
  spiel("kaesezoll", kaese, {
    titel: "Käsezoll", beschreibung: "Schnüffelhunde suchen Schmuggelkäse in 1000 Koffern. Die Vierfeldertafel verrät dir, bei welchem Bellen sich das Öffnen lohnt.",
    jahrgang: 10, gebiet: "Daten und Zufall", thema: "k10-kapitel-1",
  }),
  spiel("turmsabotage", potenz, {
    titel: "Turmsabotage", beschreibung: "Bau Potenzen als Türme und verdirb dem Marder seine. Auch negative Zahlen und Brüche wollen in die Hochzahl.",
    jahrgang: 10, gebiet: "Terme und Gleichungen", thema: "k10-kapitel-2",
  }),
  spiel("klecksrad", rad, {
    titel: "Klecksrad", beschreibung: "Ein Klecks am Rad druckt bei jeder Umdrehung einmal. Stell Radius und Winkel so ein, dass er alle Steine trifft.",
    jahrgang: 10, gebiet: "Geometrie", thema: "k10-kapitel-4",
  }),
  spiel("hubwerk", hub, {
    titel: "Hubwerk", beschreibung: "Eine Sinusfunktion hebt und senkt die Schiene. Stell sie so ein, dass die Roboter viele Zahnräder holen.",
    jahrgang: 10, gebiet: "Funktionen", thema: "k10-kapitel-6",
  }),
  spiel("domino-potenzen", potenzdomino, {
    titel: "Maulwurf-Domino: Potenzen", beschreibung: "Lege Potenzen und Wurzeln mit gleichem Wert aneinander, erst mit Zahlen, dann mit a.",
    jahrgang: 10, gebiet: "Terme und Gleichungen", thema: "k10-kapitel-2",
  }),
];
const LEVEL = new Map<string, Level>([
  insel, faehre, aufzug, schachtel, netze, schaefer, flut, monster, blasen,
  floh, krug, fleder, regen, riese, falz, voll, schleuse, kobold,
  ballon, suppe, affe, turm, sprung, lava, fliesen, kristall, lift, weiche, schleim, domino, strand,
  kaese, potenz, rad, hub, bruchdomino, minusdomino, termdomino, potenzdomino,
].flat().flatMap((k) => k.level.map((l) => [l.id, l] as const)));
/** Level eines Lernspiels zur id im Kurs */
export const lernspielLevel = (levelId: string): Level | undefined => LEVEL.get(levelId);
