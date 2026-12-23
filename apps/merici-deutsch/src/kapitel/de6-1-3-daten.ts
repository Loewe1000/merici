/**
 * Eigene Sätze für de6-1-3, in Satzglieder zerlegt. Marke vor dem Doppelpunkt:
 * s Subjekt, p Prädikat, q zweiter Teil des Prädikats, a Akkusativobjekt, d Dativobjekt, t Zeit, o Ort (Wo?),
 * r Richtung (Wohin?), h Herkunft (Woher?), g Grund, w Art und Weise.
 */
export type Rolle = "s" | "p" | "q" | "a" | "d" | "t" | "o" | "r" | "h" | "g" | "w";
export interface Glied { rolle: Rolle; text: string }
export type Satz = readonly Glied[];

const lies = (zeile: string): Satz => zeile.split("/").map((teil) => {
  const [rolle, text] = teil.split(":");
  return { rolle: rolle as Rolle, text };
});

export const SAETZE: readonly Satz[] = [
  "s:Lina/p:füttert/t:am Abend/a:den Hund",
  "t:Am Morgen/p:sucht/s:mein Vater/a:seine Brille",
  "s:Der Gärtner/p:schenkt/d:der Nachbarin/a:eine Rose",
  "a:Den Ball/p:wirft/s:Emre/r:in den Korb",
  "d:Dem Kind/p:gefällt/s:das bunte Zelt",
  "s:Die Katze/p:schläft/o:auf dem Sofa",
  "g:Wegen des Regens/p:bleiben/s:die Kinder/o:im Haus",
  "s:Oma/p:liest/d:den Zwillingen/a:ein Märchen/q:vor",
  "t:Gestern/p:hat/s:Noah/a:ein Vogelnest/q:entdeckt",
  "s:Unsere Klasse/p:fährt/t:im Mai/r:an die Ostsee",
  "w:Mit großer Freude/p:öffnet/s:Sara/a:das Paket",
  "s:Der Koch/p:würzt/a:die Suppe/w:sehr vorsichtig",
  "h:Aus dem Keller/p:holt/s:Ben/a:eine Kiste",
  "s:Die Trainerin/p:erklärt/d:der Mannschaft/a:die Regeln",
  "o:Im Garten/p:hat/s:der Igel/a:ein Versteck/q:gebaut",
  "s:Mira/p:hilft/d:ihrem Bruder/t:nach der Schule",
  "d:Der Lehrerin/p:bringt/s:Jonas/a:die Kreide",
  "s:Das Eichhörnchen/p:klettert/w:blitzschnell/r:auf die Tanne",
  "t:In den Ferien/p:will/s:Yasmin/a:einen Drachen/q:basteln",
  "s:Der Bäcker/p:verkauft/t:heute/a:frische Brezeln",
  "g:Aus Neugier/p:schaut/s:die Ziege/r:in den Eimer",
  "a:Diesen Kuchen/p:hat/s:meine Tante/q:gebacken",
  "s:Die Feuerwehr/p:rettet/a:eine Katze/h:vom Dach",
  "d:Dem Gast/p:schmeckt/s:der Apfelsaft",
  "s:Paul/p:trägt/d:der alten Dame/a:die Tasche",
  "o:Hinter dem Schuppen/p:wachsen/s:wilde Himbeeren",
  "t:Um Mitternacht/p:heult/s:der Wind/w:schaurig",
  "s:Die Zwillinge/p:haben/g:vor Freude/q:getanzt",
  "a:Den Schatz/p:versteckt/s:der Pirat/o:unter einer Palme",
  "s:Ein Fuchs/p:schleicht/t:nachts/w:ganz leise/r:in den Stall",
  "d:Mir/p:leiht/s:Anton/a:sein Fahrrad",
  "s:Meine Schwester/p:spielt/t:jeden Dienstag/a:Handball",
  "h:Aus Japan/p:schickt/s:mein Onkel/d:uns/a:eine Karte",
  "s:Der Hausmeister/p:schließt/t:um sechs Uhr/a:das Tor/q:ab",
  "g:Wegen einer Erkältung/p:fehlt/s:Frau Wagner/t:heute",
  "s:Die Forscherin/p:beobachtet/o:am Teich/a:die Frösche",
  "w:Mit zitternden Händen/p:hält/s:Luis/a:die Urkunde",
  "t:Bald/p:wird/s:der Zirkus/a:sein Zelt/q:aufbauen",
  "s:Die Nachbarn/p:pflanzen/o:vor dem Haus/a:einen Apfelbaum",
  "d:Dem Pony/p:gibt/s:Clara/t:nach dem Ritt/a:eine Möhre",
  "s:Der Briefträger/p:übergibt/d:meinem Opa/a:ein Päckchen",
  "r:Zum Leuchtturm/p:wandern/s:wir/t:am Sonntag",
  "s:Der Imker/p:zeigt/t:heute/d:den Gästen/a:seine Bienen",
  "t:Nach der Probe/p:putzt/s:Selma/a:ihre Geige",
  "o:An der Haltestelle/p:verliert/s:Kian/a:seinen Handschuh",
  "s:Die Malerin/p:streicht/w:mit ruhiger Hand/a:den Fensterrahmen",
  "g:Aus Hunger/p:plündert/s:der Waschbär/a:die Mülltonne",
  "s:Der Kapitän/p:steuert/a:das Schiff/r:in den Hafen",
  "t:Am Nachmittag/p:schreibt/s:Hanna/d:ihrer Brieffreundin",
  "h:Vom Markt/p:bringt/s:Papa/a:frischen Spinat",
].map(lies);

/** Sätze mit Dativ- und Akkusativobjekt (Stufe 2 beim Sortieren) */
export const GEBEN: readonly Satz[] = [
  "s:Lea/p:gibt/d:ihrem Freund/a:einen Stift",
  "s:Der Opa/p:erzählt/d:den Enkeln/a:eine Geschichte",
  "d:Der Siegerin/p:überreicht/s:der Schiedsrichter/a:den Pokal",
  "a:Den Schlüssel/p:gibt/s:Frau Demir/d:dem Hausmeister",
  "s:Ali/p:zeigt/d:der Besucherin/a:den Weg",
  "s:Die Ärztin/p:verschreibt/d:dem Jungen/a:einen Hustensaft",
  "d:Dem Hund/p:wirft/s:Greta/a:einen Stock",
  "s:Mein Cousin/p:schickt/d:seiner Mutter/a:ein Foto",
  "s:Die Bäckerin/p:reicht/d:dem Kunden/a:die Tüte",
  "a:Ein Lied/p:singt/s:der Chor/d:dem Geburtstagskind",
  "s:Jule/p:leiht/d:der Banknachbarin/a:ihr Lineal",
  "s:Der Kellner/p:bringt/d:den Gästen/a:die Speisekarte",
  "d:Den Fischen/p:streut/s:Mats/a:etwas Futter",
  "s:Die Trainerin/p:hat/d:dem Torwart/a:neue Handschuhe/q:geschenkt",
  "s:Tante Rosa/p:näht/d:der Puppe/a:ein Kleid",
  "s:Der Förster/p:erklärt/d:der Gruppe/a:die Tierspuren",
  "d:Dem Baby/p:schenkt/s:die Nachbarin/a:eine Rassel",
  "s:Karim/p:hat/d:seinem Vater/a:das Spiel/q:erklärt",
  "s:Die Verkäuferin/p:gibt/d:dem Mädchen/a:das Wechselgeld",
  "a:Die Nachricht/p:überbringt/s:ein Bote/d:dem König",
  "s:Der Zauberer/p:zeigt/d:dem Publikum/a:einen Trick",
  "s:Nele/p:backt/d:ihrer Freundin/a:einen Muffin",
  "d:Der Reporterin/p:beantwortet/s:der Kapitän/a:drei Fragen",
  "s:Onkel Sami/p:kauft/d:den Kindern/a:ein Eis",
  "s:Die Lehrerin/p:wird/d:der Klasse/a:das Ergebnis/q:verraten",
  "s:Finn/p:schreibt/d:dem Brieffreund/a:eine Karte",
].map(lies);

/** adverbiale Bestimmungen, jede nur auf eine Weise zu verstehen */
export const ADVERBIALE: Readonly<Record<"t" | "o" | "g" | "w", readonly string[]>> = {
  t: ["am frühen Morgen", "seit drei Tagen", "nach dem Essen", "jeden Freitag", "um halb acht", "im letzten Winter", "bis zum Abend", "während der Pause", "vorgestern", "in zwei Wochen", "kurz vor Mitternacht", "stundenlang"],
  o: ["auf dem Dachboden", "hinter der Turnhalle", "in der Küche", "unter der Brücke", "neben dem Brunnen", "am Waldrand", "zwischen den Regalen", "vor dem Bahnhof", "im Baumhaus", "auf der Wiese", "bei den Ziegen", "dort drüben"],
  g: ["wegen des Gewitters", "aus Angst", "vor lauter Aufregung", "dank seiner Hilfe", "aus Langeweile", "wegen der Hitze", "aufgrund eines Staus", "vor Kälte", "aus Dankbarkeit", "deshalb", "aus Mitleid", "wegen ihrer Allergie"],
  w: ["mit großer Sorgfalt", "auf Zehenspitzen", "sehr gründlich", "ohne ein Wort", "laut jubelnd", "mit leiser Stimme", "Hals über Kopf", "gut gelaunt", "im Schneckentempo", "mit viel Geduld", "barfuß", "kichernd"],
};

/** Umstellprobe: Zeitangabe nach vorn. Subjekt ist immer ein Fürwort, so gibt es nur eine richtige Reihenfolge. */
export interface Umstellung { vorn: string; verb: string; wer: string; was: string; hilf: string; part: string }
const u = (zeile: string): Umstellung => {
  const [vorn, verb, wer, was, hilf, part] = zeile.split("/");
  return { vorn, verb, wer, was, hilf, part };
};
export const UMSTELLUNGEN: readonly Umstellung[] = [
  "Am Abend/füttert/er/den Hund/hat/gefüttert",
  "Nach dem Essen/spült/sie/das Geschirr/hat/gespült",
  "Am Morgen/gießt/er/die Blumen/hat/gegossen",
  "Jeden Freitag/besucht/sie/ihre Oma/hat/besucht",
  "Im Sommer/pflückt/er/reife Kirschen/hat/gepflückt",
  "Vor dem Frühstück/putzt/sie/ihre Zähne/hat/geputzt",
  "In der Pause/isst/er/einen Apfel/hat/gegessen",
  "Am Sonntag/backen/wir/einen Kuchen/haben/gebacken",
  "Nach der Schule/trifft/sie/ihre Freunde/hat/getroffen",
  "Um acht Uhr/öffnet/er/den Laden/hat/geöffnet",
  "Im Winter/bauen/wir/eine Schneeburg/haben/gebaut",
  "Am Nachmittag/repariert/sie/ihr Fahrrad/hat/repariert",
  "Vor dem Schlafen/liest/er/ein Kapitel/hat/gelesen",
  "Heute/kocht/sie/eine Suppe/hat/gekocht",
  "Im Herbst/sammeln/wir/bunte Blätter/haben/gesammelt",
  "Am Dienstag/übt/er/seine Vokabeln/hat/geübt",
  "Zum Geburtstag/bekommt/sie/einen Roller/hat/bekommen",
  "Nach dem Sport/trinkt/er/kaltes Wasser/hat/getrunken",
  "Am Wochenende/streichen/wir/den Zaun/haben/gestrichen",
  "In der Nacht/hört/sie/seltsame Geräusche/hat/gehört",
  "Kurz darauf/findet/er/den Schlüssel/hat/gefunden",
  "Gegen Mittag/packt/sie/den Koffer/hat/gepackt",
  "Im Urlaub/schreiben/wir/viele Karten/haben/geschrieben",
  "Am Ende/gewinnt/er/das Rennen/hat/gewonnen",
  "Am Montag/trägt/sie/eine neue Brille/hat/getragen",
  "Am Teich/beobachtet/er/die Enten/hat/beobachtet",
  "Plötzlich/sieht/sie/einen Fuchs/hat/gesehen",
  "Am Lagerfeuer/singen/wir/alte Lieder/haben/gesungen",
].map(u);
