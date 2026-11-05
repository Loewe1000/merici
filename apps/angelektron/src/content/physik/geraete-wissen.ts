// Geräte- und Speicherwissen für die Übung „Nenne ein Gerät“ (Freitext). Läuft im Browser und auf dem Server.
// Festes Modell der Lehrkraft: Batterie/Akku speichern chemische Energie; Föhn: elektrisch → thermisch + Bewegung;
// Ventilator: elektrisch → Bewegung, Umgebung thermisch + Schall; Glühlampe: Ziel Strahlung, Umgebung thermisch;
// Pumpe: Bewegung → Höhe, auch elektrisch → Höhe (Lehrkraft); Gong, Glocke und Türklingel geben nichts Nennenswertes an die Umgebung ab.
// „ziel“ ist die erwünschte Energie, „umgebung“ das, was zusätzlich an die Umgebung strömt (Nebenprodukt).
import type { EnergyForm } from "../types";
import { ENERGIEN } from "./energie";

export type Genus = "m" | "f" | "n";

export interface Geraet {
  /** kanonische Kennung (ASCII, klein, mit Bindestrich) */
  id: string;
  /** Name wie im Unterricht („Föhn“) */
  name: string;
  genus: Genus;
  /** Schreibvarianten und Synonyme (ohne den Namen selbst) */
  varianten: string[];
  /** aufgenommene Energieart; null bei Speichern */
  eingang: EnergyForm | null;
  /** erwünschte Energiearten */
  ziel: EnergyForm[];
  /** Energiearten, die zusätzlich an die Umgebung strömen */
  umgebung: EnergyForm[];
  /** gesetzt, wenn das Ding ein Speicher ist: die gespeicherte Energieart */
  speicher?: EnergyForm;
  /** Ort im Alltag (Küche, Bad …) */
  ort: string;
  /** Name des vorhandenen Bildes (ohne Endung), wenn es eins gibt */
  bild?: string;
  /** Sonderhinweis für Fälle, in denen das Modell „Eingang/Ziel“ nicht passt (z. B. Kühlschrank) */
  besonderheit?: string;
  /** Speicher, der beim Laden und Entladen auch umwandelt (Akku: Lehrkraft „beides“): bei der Wandler-Frage keine harte Abweisung */
  beides?: boolean;
  /** Bei mehreren Zielen das wichtigste: in Sätzen genügt es, das Hauptziel zu nennen, das Nebenziel ist freiwillig (Föhn: Wärme, Wind ist Nebenziel) */
  hauptziel?: EnergyForm;
  /** Weitere zulässige Eingangsarten in Sätzen und Gerätefragen (Pumpe: Bewegung, aber auch elektrische Energie, Kette Solarzelle → Pumpe) */
  eingangAuch?: EnergyForm[];
}

const E: EnergyForm = "elektrisch", B: EnergyForm = "bewegung", T: EnergyForm = "thermisch", S: EnergyForm = "strahlung";
const C: EnergyForm = "chemisch", SCH: EnergyForm = "schall", H: EnergyForm = "hoehe", SP: EnergyForm = "spann";

const wandler = (id: string, name: string, genus: Genus, varianten: string[], eingang: EnergyForm, ziel: EnergyForm[], umgebung: EnergyForm[], ort: string, bild?: string, besonderheit?: string): Geraet =>
  ({ id, name, genus, varianten, eingang, ziel, umgebung, ort, bild, besonderheit });

const speicher = (id: string, name: string, genus: Genus, varianten: string[], art: EnergyForm, ort: string, beides = false): Geraet =>
  ({ id, name, genus, varianten, eingang: null, ziel: [], umgebung: [], speicher: art, ort, ...(beides ? { beides } : {}) });

/** Geräte, die als Beispiel oder als Karte der Auswahl nicht taugen (das Ziel ist hier nicht auf den ersten Blick die gesuchte Energieart); als Antwort bleiben sie richtig */
export const SCHWACHE_BEISPIELE: readonly string[] = ["geschirrspueler", "waschmaschine"];

const TABELLE: readonly Geraet[] = [
  // Wärme als Ziel
  wandler("foehn", "Föhn", "m", ["fön", "foen", "fohn", "haartrockner", "haarfön", "haarfoehn"], E, [T, B], [SCH], "Bad", "foehn"),
  wandler("wasserkocher", "Wasserkocher", "m", ["teekocher", "wasserkessel", "elektrischer wasserkocher"], E, [T], [], "Küche", "wasserkocher"),
  wandler("buegeleisen", "Bügeleisen", "n", ["bügeleisen", "bügler", "dampfbügeleisen", "dampfbügler", "buegler"], E, [T], [], "Wohnung", "buegeleisen"),
  wandler("toaster", "Toaster", "m", ["brotröster", "brotroester"], E, [T], [], "Küche", "toaster"),
  // Heizstrahler: Wärmestrahlung, also thermische Energie und Strahlungsenergie als Ziel (Lehrkraft, vorher offener Grenzfall)
  wandler("heizstrahler", "Heizstrahler", "m", ["heizpilz", "terrassenstrahler", "infrarotstrahler", "wärmestrahler", "waermestrahler", "infrarotheizung", "rotlichtlampe"], E, [T, S], [], "Terrasse"),
  wandler("heizluefter", "Heizlüfter", "m", ["heizlüfter", "heizgebläse", "heizgeblaese", "elektroheizer", "lüfterheizung"], E, [T], [B, SCH], "Wohnung", "heizluefter"),
  wandler("heizdecke", "Heizdecke", "f", ["wärmedecke", "waermedecke", "elektrische decke", "heizkissen", "wärmekissen"], E, [T], [], "Schlafzimmer"),
  wandler("fritteuse", "Fritteuse", "f", ["friteuse", "heißluftfritteuse", "heissluftfritteuse", "airfryer", "heißluftfriteuse"], E, [T], [], "Küche"),
  wandler("sandwichmaker", "Sandwichmaker", "m", ["sandwichtoaster", "sandwichgrill", "sandwich maker", "sandwich-toaster", "sandwichautomat"], E, [T], [], "Küche"),
  wandler("tauchsieder", "Tauchsieder", "m", ["tauchheizer"], E, [T], [], "Küche"),
  wandler("waffeleisen", "Waffeleisen", "n", ["waffelautomat", "waffelmaschine"], E, [T], [], "Küche"),
  wandler("elektroherd", "Elektroherd", "m", ["herd", "ceranfeld", "induktionsherd", "kochplatte", "kochfeld", "elektrischer herd"], E, [T], [], "Küche"),
  wandler("backofen", "Backofen", "m", ["ofen", "elektroofen", "elektrischer backofen", "heißluftofen"], E, [T], [], "Küche"),
  wandler("mikrowelle", "Mikrowelle", "f", ["mikrowellenherd", "mikrowellenofen"], E, [T], [], "Küche"),
  wandler("kaffeemaschine", "Kaffeemaschine", "f", ["kaffeeautomat", "filterkaffeemaschine", "kaffeemaschiene", "espressomaschine"], E, [T], [], "Küche"),
  wandler("glaetteisen", "Glätteisen", "n", ["glätteisen", "haarglätter", "haarglaetter", "lockenstab", "glättzange"], E, [T], [], "Bad"),
  wandler("heizung-gas", "Gasheizung", "f", ["heizung", "heizkörper", "heizkoerper", "zentralheizung", "radiator", "gasofen", "ölheizung"], C, [T], [], "Wohnung"),
  wandler("gasherd", "Gasherd", "m", ["gaskocher", "gasflamme", "gasbrenner", "campingkocher", "bunsenbrenner"], C, [T], [S], "Küche", "gasherd"),
  wandler("lagerfeuer", "Lagerfeuer", "n", ["feuer", "kamin", "kaminofen", "holzofen", "kachelofen"], C, [T, S], [], "Garten"),
  wandler("solarkollektor", "Solarkollektor", "m", ["sonnenkollektor", "solarthermie", "solarthermieanlage"], S, [T], [], "Dach"),
  // Strahlung als Ziel
  wandler("gluehlampe", "Glühlampe", "f", ["glühbirne", "gluehbirne", "birne", "gluhbirne", "lampe"], E, [S], [T], "Wohnung"),
  wandler("led", "LED", "f", ["led-lampe", "led lampe", "ledlampe", "leuchtdiode", "led-leuchte", "led leuchte"], E, [S], [T], "Wohnung", "led"),
  wandler("leuchtstoffroehre", "Leuchtstoffröhre", "f", ["neonröhre", "neonroehre", "neonlampe", "energiesparlampe", "leuchtröhre"], E, [S], [T], "Schule"),
  wandler("taschenlampe", "Taschenlampe", "f", ["handlampe", "stablampe", "taschenlamp"], E, [S], [T], "Unterwegs", "taschenlampe"),
  wandler("kurbeltaschenlampe", "Kurbeltaschenlampe", "f", ["kurbellampe", "dynamolampe", "taschenlampe mit kurbel"], B, [S], [T], "Unterwegs", "kurbeltaschenlampe"),
  wandler("kerze", "Kerze", "f", ["kerzenlicht", "teelicht", "wachskerze", "adventskerze"], C, [S], [T], "Wohnung", "kerze-ab"),
  wandler("strassenlaterne", "Straßenlaterne", "f", ["laterne", "straßenlampe", "strassenlampe"], E, [S], [T], "Straße"),
  wandler("beamer", "Beamer", "m", ["projektor", "videoprojektor"], E, [S], [T, B, SCH], "Schule", undefined, "Beim Beamer ist das Bild das Wichtigste."),
  wandler("bildschirm", "Bildschirm", "m", ["monitor", "display", "computerbildschirm"], E, [S], [T], "Büro"),
  // Fernseher und Laptop: Ziel ist das Bild, der Ton ist nur Nebenziel (Modell der Lehrkraft)
  wandler("fernseher", "Fernseher", "m", ["tv", "fernsehgerät", "fernsehgeraet", "flachbildfernseher", "glotze"], E, [S], [T, SCH], "Wohnzimmer", "fernseher", "Beim Fernseher ist das Bild das Wichtigste."),
  wandler("laptop", "Laptop", "m", ["notebook", "computer", "pc", "rechner", "tablet", "ipad", "macbook"], E, [S], [T, SCH], "Büro", undefined, "Beim Laptop ist das Bild das Wichtigste."),
  // Name „Handy“ wie in den Aufgaben und in der Kindersprache (die Rückmeldung nennt das Wort, das das Kind getippt hat); die Kennung „smartphone“ bleibt (alte Protokolle)
  wandler("smartphone", "Handy", "n", ["smartphone", "mobiltelefon", "iphone", "telefon"], E, [S], [T, SCH], "Tasche", undefined, "Beim Handy ist das Bild das Wichtigste."),
  // Bewegung als Ziel
  wandler("ventilator", "Ventilator", "m", ["lüfter", "luefter", "standventilator", "tischventilator"], E, [B], [T, SCH], "Wohnung"),
  wandler("elektromotor", "Elektromotor", "m", ["e-motor", "emotor", "motor", "elektrischer motor"], E, [B], [T], "Werkstatt"),
  wandler("mixer", "Mixer", "m", ["handmixer", "rührgerät", "ruehrgeraet", "pürierstab", "standmixer", "rührer"], E, [B], [T, SCH], "Küche", "mixer"),
  wandler("akkuschrauber", "Akkuschrauber", "m", ["akkubohrer", "schrauber", "akkubohrmaschine"], E, [B], [T, SCH], "Werkstatt", "akkuschrauber"),
  wandler("bohrmaschine", "Bohrmaschine", "f", ["bohrer", "schlagbohrmaschine", "schlagbohrer"], E, [B], [T, SCH], "Werkstatt"),
  wandler("staubsauger", "Staubsauger", "m", ["sauger", "handstaubsauger", "saugroboter"], E, [B], [SCH, T], "Wohnung"),
  wandler("rasierer", "Rasierer", "m", ["rasierapparat", "elektrorasierer", "trockenrasierer"], E, [B], [SCH, T], "Bad"),
  wandler("zahnbuerste", "Zahnbürste", "f", ["elektrische zahnbürste", "elektrozahnbürste", "schallzahnbürste", "zahnbuerste"], E, [B], [SCH, T], "Bad"),
  wandler("waschmaschine", "Waschmaschine", "f", ["waschautomat", "waschmaschiene"], E, [B, T], [SCH], "Waschküche"),
  wandler("geschirrspueler", "Geschirrspüler", "m", ["spülmaschine", "spuelmaschine", "geschirrspülmaschine"], E, [B, T], [SCH], "Küche"),
  wandler("elektroauto", "Elektroauto", "n", ["e-auto", "eauto", "elektrofahrzeug", "elektrisches auto", "tesla", "e-fahrzeug"], E, [B], [T, SCH], "Straße", "elektroauto"),
  wandler("aufzug", "Aufzug", "m", ["fahrstuhl", "lift", "personenaufzug"], E, [H], [T, SCH], "Gebäude"),
  wandler("kran", "Kran", "m", ["baukran", "turmdrehkran", "hebekran"], E, [H], [T, SCH], "Baustelle"),
  // Geräte, die sich oder etwas heben (Aufzug, Kran, Drohne), haben Höhenenergie als Ziel
  wandler("drohne", "Drohne", "f", ["quadrocopter", "multicopter", "kopter", "flugdrohne", "kameradrohne"], E, [H], [T, SCH], "Garten"),
  wandler("pumpe", "Pumpe", "f", ["wasserpumpe", "kreiselpumpe"], B, [H], [T, SCH], "Keller"),
  wandler("automotor", "Automotor", "m", ["verbrennungsmotor", "benzinmotor", "dieselmotor", "auto", "benziner", "ottomotor"], C, [B], [T, SCH], "Straße", "automotor"),
  wandler("rakete", "Rakete", "f", ["raumrakete", "trägerrakete", "traegerrakete"], C, [B], [T, S, SCH], "Weltall"),
  wandler("dampflok", "Dampflok", "f", ["dampflokomotive", "lokomotive", "dampfmaschine", "dampfzug"], C, [B], [T, SCH], "Bahnhof"),
  wandler("turbine", "Dampfturbine", "f", ["turbine", "wasserturbine", "gasturbine"], T, [B], [SCH], "Kraftwerk", "turbine"),
  wandler("mensch", "Mensch", "m", ["muskel", "muskeln", "körper", "sportler", "läufer", "radfahrer"], C, [B], [T], "Überall"),
  wandler("pflanze", "Pflanze", "f", ["blume", "baum", "gras", "blatt", "gemüsepflanze"], S, [C], [T], "Garten", "pflanze"),
  // Schall als Ziel
  wandler("lautsprecher", "Lautsprecher", "m", ["box", "boxen", "bluetoothbox", "musikbox", "soundbox", "bluetooth-box"], E, [SCH], [T], "Wohnzimmer", "lautsprecher-ab"),
  wandler("radio", "Radio", "n", ["radiogerät", "radiogeraet", "radioapparat", "musikanlage", "stereoanlage"], E, [SCH], [T], "Küche", "radio"),
  wandler("kopfhoerer", "Kopfhörer", "m", ["ohrhörer", "ohrhoerer", "airpods"], E, [SCH], [T], "Unterwegs"),
  wandler("tuerklingel", "Türklingel", "f", ["klingel", "haustürklingel", "tuerglocke", "haustuerklingel", "schulglocke", "pausenglocke", "schulklingel"], E, [SCH], [], "Haustür", "tuerklingel"),
  wandler("wecker", "Wecker", "m", ["radiowecker", "digitalwecker", "weckerradio"], E, [SCH], [], "Schlafzimmer"),
  wandler("sirene", "Sirene", "f", ["alarmanlage", "feueralarm", "alarm", "martinshorn"], E, [SCH], [T], "Straße"),
  wandler("hupe", "Hupe", "f", ["autohupe", "fahrradhupe", "horn"], E, [SCH], [], "Straße"),
  wandler("gong", "Gong", "m", ["schlaggong", "tamtam"], B, [SCH], [], "Schule"),
  // Glocke = Handglocke, Kirchenglocke: ein Klöppel schlägt an (Bewegung → Schall). Elektrische Klingeln (Tür, Schule) stehen bei der Türklingel.
  wandler("glocke", "Handglocke", "f", ["glocke", "kirchenglocke", "schiffsglocke", "kuhglocke"], B, [SCH], [], "Kirche"),
  wandler("gitarre", "Gitarre", "f", ["akustikgitarre", "konzertgitarre", "geige", "harfe", "klavier"], B, [SCH], [], "Musikraum"),
  // Strom erzeugen
  wandler("fahrraddynamo", "Fahrraddynamo", "m", ["dynamo", "nabendynamo", "fahrradlichtmaschine", "seitenläuferdynamo"], B, [E], [T], "Fahrrad", "fahrraddynamo"),
  wandler("generator", "Generator", "m", ["stromgenerator", "stromerzeuger", "lichtmaschine", "notstromaggregat"], B, [E], [T], "Kraftwerk"),
  wandler("windrad", "Windrad", "n", ["windkraftanlage", "windturbine", "windkraftwerk", "windmühle", "windkraftrad"], B, [E], [SCH, T], "Küste"),
  wandler("wasserkraftwerk", "Wasserkraftwerk", "n", ["laufwasserkraftwerk", "staudamm", "wasserkraft", "pumpspeicherkraftwerk"], H, [E], [T], "Fluss"),
  wandler("solarzelle", "Solarzelle", "f", ["photovoltaik", "solarpanel", "solarmodul", "pv-anlage", "photovoltaikanlage", "solaranlage", "solarzellen"], S, [E], [T], "Dach"),
  wandler("kohlekraftwerk", "Kohlekraftwerk", "n", ["kraftwerk", "gaskraftwerk", "braunkohlekraftwerk", "atomkraftwerk", "heizkraftwerk"], C, [E], [T], "Kraftwerk"),
  wandler("brennstoffzelle", "Brennstoffzelle", "f", ["wasserstoffzelle", "brennstoffzellen"], C, [E], [T], "Labor"),
  wandler("mikrofon", "Mikrofon", "n", ["mikro", "mikrophon", "headset", "mikrofone"], SCH, [E], [], "Bühne", "mikrofon"),
  // Sonderfall: das Modell „Eingang, Ziel“ passt nur halb
  wandler("kuehlschrank", "Kühlschrank", "m", ["kühlschrank", "kühlgerät", "gefrierschrank", "kühltruhe", "eisschrank", "gefriertruhe", "kuehlgeraet"], E, [], [T, SCH], "Küche", "kuehlschrank",
    "Beim Kühlschrank ist thermische Energie nicht das Ziel. Er bringt sie aus dem Innenraum nach außen."),
  // Speicher
  speicher("batterie", "Batterie", "f", ["batterien", "knopfzelle"], C, "Taschenlampe"),
  speicher("akku", "Akku", "m", ["akkumulator", "powerbank", "handyakku", "akkus", "laptopakku", "autobatterie"], C, "Handy", true),
  speicher("tank", "Benzintank", "m", ["tank", "dieseltank", "autotank", "benzin", "diesel", "kanister"], C, "Auto"),
  speicher("kohle", "Kohle", "f", ["steinkohle", "braunkohle", "holzkohle", "brikett", "briketts"], C, "Kraftwerk"),
  speicher("holz", "Holz", "n", ["brennholz", "pellets", "holzpellets", "scheitholz"], C, "Garten"),
  speicher("erdgas", "Erdgas", "n", ["gas", "gasflasche", "gaskartusche", "propan", "propangas", "butangas"], C, "Küche"),
  speicher("feder", "Feder", "f", ["spannfeder", "sprungfeder", "metallfeder", "uhrfeder", "stahlfeder", "schraubenfeder", "drehfeder"], SP, "Werkstatt"),
  speicher("gummiband", "Gummiband", "n", ["gummi", "expander", "gummiseil", "schleuder", "zwille", "steinschleuder"], SP, "Schule"),
  speicher("bogen", "Bogen", "m", ["gespannter bogen", "pfeil und bogen", "armbrust", "spannbogen"], SP, "Sport"),
  speicher("stausee", "Stausee", "m", ["speichersee", "hochbehälter", "hochbehaelter", "wasserturm", "wasserspeicher", "pumpspeicherwerk", "stauanlage"], H, "Gebirge"),
  speicher("schwungrad", "Schwungrad", "n", ["schwungscheibe", "kreisel", "schwungmasse"], B, "Maschine"),
  speicher("warmwasserspeicher", "Warmwasserspeicher", "m", ["boiler", "wärmespeicher", "waermespeicher", "heißwasserspeicher", "durchlauferhitzer", "thermoskanne"], T, "Keller"),
];

/** Hauptziel bei Geräten mit mehreren Zielen (Modell der Lehrkraft); in Sätzen genügt es, dieses zu nennen */
const HAUPTZIEL: Record<string, EnergyForm> = { foehn: T, waschmaschine: B, lagerfeuer: T, heizstrahler: T };
/** Weitere zulässige Eingangsarten in Sätzen und Gerätefragen */
// Taschenlampe: die Lampe darin bekommt elektrische Energie, die ganze Taschenlampe nimmt chemische Energie aus der Batterie (Lehrkraft: beides gilt)
const EINGANG_AUCH: Record<string, EnergyForm[]> = { pumpe: [E], taschenlampe: [C] };

export const GERAETE: readonly Geraet[] = TABELLE.map((g) => (HAUPTZIEL[g.id] || EINGANG_AUCH[g.id]
  ? { ...g, ...(HAUPTZIEL[g.id] ? { hauptziel: HAUPTZIEL[g.id] } : {}), ...(EINGANG_AUCH[g.id] ? { eingangAuch: EINGANG_AUCH[g.id] } : {}) }
  : g));

const BY_ID = new Map(GERAETE.map((g) => [g.id, g]));

/** Gerät zu einer Kennung; sonst null */
export const geraetVonKennung = (id: string): Geraet | null => BY_ID.get(id) ?? null;

/** ist das Ding ein Speicher? */
export const istSpeicher = (g: { speicher?: EnergyForm }): boolean => g.speicher !== undefined;

/**
 * Vergleichsschlüssel: NFKC, Kleinschreibung, ß/ä/ö/ü als ss/ae/oe/ue, übrige Akzente weg,
 * Leerzeichen, Bindestriche und Unterstriche entfernt („E-Auto“, „e auto“ und „eauto“ ergeben dasselbe).
 */
export function normalisiere(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]/g, "");
}

/** Umlaut-Variante ohne e: „foehn“ → „fohn“, „tuerklingel“ → „turklingel“ (Kinder tippen oft ohne Umlautpunkte) */
const falte = (schluessel: string): string => schluessel.replace(/([aou])e/g, "$1");

const ARTIKEL = new Set(["ein", "eine", "einen", "einem", "der", "die", "das", "den", "dem", "mein", "meine", "so", "ne", "nen"]);

/** Levenshtein-Abstand, bricht ab, sobald er sicher über `max` liegt */
export function abstand(a: string, b: string, max = 2): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let vorher = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const aktuell = [i];
    let minimum = i;
    for (let j = 1; j <= b.length; j++) {
      const kosten = a[i - 1] === b[j - 1] ? 0 : 1;
      aktuell[j] = Math.min(vorher[j] + 1, aktuell[j - 1] + 1, vorher[j - 1] + kosten);
      minimum = Math.min(minimum, aktuell[j]);
    }
    if (minimum > max) return max + 1;
    vorher = aktuell;
  }
  return vorher[b.length];
}

interface Schluessel { roh: string; falt: string; id: string }
const SCHLUESSEL: Schluessel[] = [];
for (const g of GERAETE) {
  for (const text of new Set([g.name, g.id, ...g.varianten])) {
    const roh = normalisiere(text);
    if (roh) SCHLUESSEL.push({ roh, falt: falte(roh), id: g.id });
  }
}
const EXAKT = new Map<string, string>();
const EXAKT_FALT = new Map<string, string>();
for (const s of SCHLUESSEL) {
  if (!EXAKT.has(s.roh)) EXAKT.set(s.roh, s.id);
  if (!EXAKT_FALT.has(s.falt)) EXAKT_FALT.set(s.falt, s.id);
}

export interface GeraetTreffer {
  kennung: string;
  name: string;
  /** true, wenn der Text (bis auf Umlaut-Schreibung) genau eine Schreibweise der Tabelle war; false bei Tippfehler-Treffer */
  genau: boolean;
}

/**
 * Findet das Gerät zu einem getippten Text. Reihenfolge: genaue Schreibweise (auch ohne Umlautpunkte), dann Tippfehler
 * mit Abstand 1 bei Wörtern ab 5 Buchstaben. Mehrdeutige Tippfehler-Treffer (zwei verschiedene Geräte) ergeben null.
 * Führende Artikel („ein Föhn“) werden ignoriert.
 */
export function findeGeraet(text: string): GeraetTreffer | null {
  const woerter = text.normalize("NFKC").trim().split(/\s+/).filter(Boolean);
  while (woerter.length > 1 && ARTIKEL.has(woerter[0].toLowerCase())) woerter.shift();
  const roh = normalisiere(woerter.join(" "));
  if (!roh) return null;
  const falt = falte(roh);
  const genau = EXAKT.get(roh) ?? EXAKT_FALT.get(falt);
  if (genau) return { kennung: genau, name: BY_ID.get(genau)!.name, genau: true };
  if (roh.length < 5) return null;
  const treffer = new Set<string>();
  for (const s of SCHLUESSEL) {
    if (s.roh.length < 5) continue;
    if (abstand(falt, s.falt, 1) <= 1) treffer.add(s.id);
  }
  if (treffer.size !== 1) return null;
  const [kennung] = treffer;
  return { kennung, name: BY_ID.get(kennung)!.name, genau: false };
}

// ---------------------------------------------------------------- Lebensmittel

// Lebensmittel und Getränke mit Nährwert speichern chemische Energie (Lehrkraft: Schokoriegel zählt als Speicher). Nicht in GERAETE,
// damit Beispiele und Auswahlkarten der Übung gleich bleiben; geprüft wird mit lebensmittelDaten (ohne Artikel, Name wie getippt).
const LEBENSMITTEL = ["pizza", "nudeln", "brot", "brötchen", "kuchen", "apfel", "banane", "eis", "schokolade", "schoki", "pommes", "burger", "kartoffel",
  "kartoffeln", "wurst", "käse", "milch", "saft", "cola", "bonbon", "bonbons", "keks", "kekse", "suppe", "reis", "gemüse", "salat", "tomate", "ei", "eier",
  "butter", "joghurt", "pudding", "spaghetti", "döner", "chips", "gummibärchen", "limo", "limonade", "obst", "fleisch", "pasta", "nutella", "marmelade",
  "zucker", "riegel", "schokoriegel", "müsliriegel", "energieriegel", "proteinriegel", "müsli", "nüsse", "erdnüsse", "honig", "essen", "nahrung",
  "lebensmittel", "nahrungsmittel", "süßigkeiten", "süßigkeit", "snack", "pausenbrot", "brezel", "croissant", "waffel", "waffeln", "pfannkuchen",
  "speiseöl", "olivenöl", "öl", "fett", "margarine", "mehl", "traubenzucker", "birne", "orange", "mandarine", "erdbeere", "kirsche", "trauben", "mais",
  "popcorn", "lolli", "lutscher", "kaugummi", "smoothie", "kakao", "eistee", "energydrink", "sahne", "quark", "hamburger", "hotdog", "sandwich", "toast"];
const LEBENSMITTEL_ENDUNGEN = ["schokolade", "kuchen", "brötchen", "keks", "kekse", "bonbons", "nudeln", "chips", "burger", "pizza", "suppe", "saft", "joghurt", "müsli", "riegel"];
const LEBENSMITTEL_SCHLUESSEL = new Set(LEBENSMITTEL.map(normalisiere));
const LEBENSMITTEL_ENDE = LEBENSMITTEL_ENDUNGEN.map(normalisiere);
/** Ausnahmen bei den Endungen (kein Essen) */
const LEBENSMITTEL_NICHT = new Set(["tuerriegel", "fensterriegel", "schiebriegel", "riegelschloss"].map(normalisiere));

/** Daten eines Lebensmittels (Speicher für chemische Energie) zum getippten Text; sonst null */
export function lebensmittelDaten(text: string): GeraetDaten | null {
  const woerter = text.normalize("NFKC").trim().split(/\s+/).filter(Boolean);
  while (woerter.length > 1 && ARTIKEL.has(woerter[0].toLowerCase())) woerter.shift();
  const roh = normalisiere(woerter.join(" "));
  if (!roh || LEBENSMITTEL_NICHT.has(roh)) return null;
  const treffer = LEBENSMITTEL_SCHLUESSEL.has(roh) || LEBENSMITTEL_ENDE.some((e) => roh.length > e.length && roh.endsWith(e));
  return treffer ? { name: woerter.join(" "), eingang: null, ziel: [], umgebung: [], speicher: C } : null;
}

/** Rückmeldung, wenn das Genannte gar nicht passt (weder Gerät noch Speicher): sagt, was zur Frage gesucht ist */
export const textPasstNicht = (frage: Frage): string => frage.art === "speicher" ? "Darin ist keine Energie gespeichert, die man nutzen kann." : "Das ist kein Gerät.";

// ---------------------------------------------------------------- Offene Fälle

/** Namen, bei denen die App nicht entscheidet, sondern die Lehrkraft (kein Versuch für das Kind) */
export interface OffenerFall {
  /** Namen im Wortlaut (werden normalisiert verglichen) */
  namen: string[];
  /** nur bei dieser Umwandlungsfrage offen; fehlt es, bei jeder Frage */
  eingang?: EnergyForm;
  ziel?: EnergyForm;
  /** mehrdeutig: der Name meint verschiedene Geräte; grenzfall: die Einordnung hängt vom Modell der Lehrkraft ab */
  art: "mehrdeutig" | "grenzfall";
}

export const OFFENE_FAELLE: readonly OffenerFall[] = [
  // „Kocher“: Campingkocher mit Gas oder Wasserkocher mit Strom
  { namen: ["kocher"], art: "mehrdeutig" },
  // „Grill“: Elektrogrill oder Holzkohlegrill
  { namen: ["grill"], art: "mehrdeutig" },
  // „Strahler“ allein: Heizstrahler oder Lampe (Heizstrahler selbst steht jetzt als Gerät in der Tabelle)
  { namen: ["strahler"], art: "mehrdeutig" },
];

/** Offener Fall zum getippten Namen und zur Frage (Artikel am Anfang werden ignoriert); sonst null */
export function offenerFall(text: string, frage: Frage): OffenerFall | null {
  const woerter = text.normalize("NFKC").trim().split(/\s+/).filter(Boolean);
  while (woerter.length > 1 && ARTIKEL.has(woerter[0].toLowerCase())) woerter.shift();
  const roh = normalisiere(woerter.join(" "));
  if (!roh) return null;
  for (const f of OFFENE_FAELLE) {
    if (!f.namen.some((n) => normalisiere(n) === roh)) continue;
    if (f.eingang === undefined && f.ziel === undefined) return f;
    if (frage.art === "umwandlung" && (f.eingang === undefined || f.eingang === frage.eingang) && (f.ziel === undefined || f.ziel === frage.ziel)) return f;
  }
  return null;
}

// ---------------------------------------------------------------- Prüfen einer Frage

export type Frage =
  /** „Nenne ein Gerät, das <eingang> aufnimmt und bei dem <ziel> erwünscht ist“ */
  | { art: "umwandlung"; eingang: EnergyForm; ziel: EnergyForm }
  /** „Nenne einen Speicher für <energie>“ */
  | { art: "speicher"; energie: EnergyForm };

/** Daten, nach denen eine Frage geprüft wird (aus der Tabelle, der Wissensbasis oder einer KI-Einordnung) */
export interface GeraetDaten {
  name: string;
  /** nur bei Geräten der Tabelle, für Artikel in den Rückmeldungen */
  genus?: Genus;
  eingang: EnergyForm | null;
  ziel: EnergyForm[];
  umgebung: EnergyForm[];
  speicher?: EnergyForm;
  besonderheit?: string;
  /** Speicher, der auch umwandelt (Akku) */
  beides?: boolean;
  /** weitere zulässige Eingangsarten (Pumpe: auch elektrische Energie) */
  eingangAuch?: EnergyForm[];
}

export interface Pruefung {
  richtig: boolean;
  /** hart falsch: Verwechslung, die nicht diskutiert wird (z. B. Speicher bei der Umwandlungsfrage) */
  hart: boolean;
  /** typischer Stolperstein (Batterie bei elektrischer Energie) */
  stolperstein: boolean;
  /** Rückmeldung für das Kind */
  text: string;
}

const en = (form: EnergyForm): string => ENERGIEN[form].name;
const aufzaehlung = (formen: EnergyForm[]): string => {
  const namen = formen.map(en);
  return namen.length <= 1 ? (namen[0] ?? "") : `${namen.slice(0, -1).join(", ")} und ${namen[namen.length - 1]}`;
};
/** Name eines Geräts in den Fällen, die Rückmeldungen brauchen (klein geschrieben, am Satzanfang mit großem Anfangsbuchstaben verwenden) */
export interface Wortformen {
  /** „der Föhn“ */
  nom: string;
  /** „den Föhn“ */
  akk: string;
  /** „dem Föhn“ */
  dat: string;
  /** „beim Föhn“, „bei der Bohrmaschine“ */
  bei: string;
  /** „vom Föhn“, „von der Bohrmaschine“ */
  von: string;
  /** „in den Föhn“, „in die Bohrmaschine“, „in das Handy“ (hinein) */
  hinein: string;
  /** „im Föhn“, „in der Bohrmaschine“ (drin) */
  drin: string;
}

const NOM = { m: "der", f: "die", n: "das" } as const;
const AKK = { m: "den", f: "die", n: "das" } as const;
const DAT = { m: "dem", f: "der", n: "dem" } as const;

/** Wortformen mit richtigem Artikel und Fall zum Genus des Geräts. Ohne Genus steht der Name in Anführungszeichen ohne Artikel. */
export function wortformen(name: string, genus?: Genus): Wortformen {
  if (!genus) {
    const n = `„${name}“`;
    return { nom: n, akk: n, dat: n, bei: `bei ${n}`, von: `von ${n}`, hinein: `in ${n}`, drin: `in ${n}` };
  }
  return {
    nom: `${NOM[genus]} ${name}`,
    akk: `${AKK[genus]} ${name}`,
    dat: `${DAT[genus]} ${name}`,
    bei: genus === "f" ? `bei der ${name}` : `beim ${name}`,
    von: genus === "f" ? `von der ${name}` : `vom ${name}`,
    hinein: `in ${AKK[genus]} ${name}`,
    drin: genus === "f" ? `in der ${name}` : `im ${name}`,
  };
}

const grossAnfang = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const bei = (d: GeraetDaten): string => grossAnfang(wortformen(d.name, d.genus).bei);
const artikelGross = (d: GeraetDaten): string => d.genus ? grossAnfang(wortformen(d.name, d.genus).nom) : `„${d.name}“`;
const pronomen = (d: GeraetDaten): string => d.genus === "f" ? "Sie" : d.genus === "m" ? "Er" : "Es";

export function datenVon(g: Geraet): GeraetDaten {
  return { name: g.name, genus: g.genus, eingang: g.eingang, ziel: g.ziel, umgebung: g.umgebung, speicher: g.speicher, besonderheit: g.besonderheit, ...(g.beides ? { beides: true } : {}), ...(g.eingangAuch ? { eingangAuch: [...g.eingangAuch] } : {}) };
}

/** Prüft eine Frage gegen die Daten eines Geräts oder Speichers */
export function pruefeFrageDaten(frage: Frage, d: GeraetDaten): Pruefung {
  const hartFalsch = (text: string, stolperstein = false): Pruefung => ({ richtig: false, hart: true, stolperstein, text });
  const falsch = (text: string): Pruefung => ({ richtig: false, hart: false, stolperstein: false, text });

  if (frage.art === "speicher") {
    if (d.speicher === undefined) {
      return hartFalsch(`${artikelGross(d)} ist kein Speicher. ${pronomen(d)} wandelt Energie um.`);
    }
    if (d.speicher === frage.energie) return { richtig: true, hart: false, stolperstein: false, text: `${bei(d)} wird ${en(d.speicher)} gespeichert.` };
    if (frage.energie === "elektrisch") {
      return hartFalsch(`${bei(d)} wird ${en(d.speicher)} gespeichert, keine elektrische Energie. Elektrische Energie lässt sich nicht einfach aufbewahren, sie fließt nur, solange ein Stromkreis geschlossen ist.`, true);
    }
    return falsch(`${bei(d)} wird ${en(d.speicher)} gespeichert, nicht ${en(frage.energie)}.`);
  }

  if (d.speicher !== undefined) {
    // Akku (Lehrkraft: beides): speichert und wandelt beim Laden und Entladen um, hier ist aber das Gerät mit dem genannten Ziel gesucht
    if (d.beides) return falsch(`${artikelGross(d)} speichert ${en(d.speicher)} und wandelt beim Laden und Entladen auch um. Gesucht ist aber ein Gerät, bei dem ${en(frage.eingang)} hineinkommt und ${en(frage.ziel)} das Ziel ist.`);
    return hartFalsch(`${bei(d)} wird ${en(d.speicher)} gespeichert. Gesucht ist ein Gerät, das Energie umwandelt.`);
  }
  if (d.eingang !== frage.eingang && !d.eingangAuch?.includes(frage.eingang)) {
    const hinein = d.eingang ? `kommt ${en(d.eingang)} hinein` : "kommt keine passende Energie hinein";
    return falsch(`${bei(d)} ${hinein}. Gesucht ist ein Gerät, bei dem ${en(frage.eingang)} hineinkommt.`);
  }
  if (d.ziel.includes(frage.ziel)) {
    return { richtig: true, hart: false, stolperstein: false, text: `${bei(d)} kommt ${en(frage.eingang)} hinein, erwünscht ist ${aufzaehlung(d.ziel)}.` };
  }
  if (d.besonderheit) return falsch(d.besonderheit);
  if (d.umgebung.includes(frage.ziel)) {
    const mehrere = d.umgebung.length > 1;
    const erwuenscht = d.ziel.length ? `, erwünscht ist dort ${aufzaehlung(d.ziel)}` : "";
    return falsch(`${bei(d)} ${mehrere ? "strömen" : "strömt"} ${aufzaehlung(d.umgebung)} an die Umgebung${erwuenscht}. Gesucht ist ein Gerät, bei dem die ${en(frage.ziel)} erwünscht ist.`);
  }
  if (!d.ziel.length) return falsch(`${bei(d)} ist ${en(frage.ziel)} nicht das Ziel. Gesucht ist ein Gerät, bei dem die ${en(frage.ziel)} erwünscht ist.`);
  return falsch(`${bei(d)} ${d.ziel.length > 1 ? "sind" : "ist"} ${aufzaehlung(d.ziel)} erwünscht, nicht ${en(frage.ziel)}. Gesucht ist ein Gerät, bei dem die ${en(frage.ziel)} erwünscht ist.`);
}

/** Prüft eine Frage gegen ein Gerät der Tabelle (per Kennung). Unbekannte Kennung: Fehler */
export function pruefeFrage(frage: Frage, kennung: string): Pruefung {
  const g = geraetVonKennung(kennung);
  if (!g) throw new Error(`Unbekannte Gerätekennung: ${kennung}`);
  return pruefeFrageDaten(frage, datenVon(g));
}
