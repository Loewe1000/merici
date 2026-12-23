// Gemeinsame Hilfen und Daten des Kapitels la6-1: Substantive (a- und o-Deklination), Verben (Präsens), Sätze.
import type { AufgabeS, Format, FalschWort, Schritt } from "@app/src/content/sprache/aufgaben";
import type { Kopf, OptionEntwurf } from "@app/src/content/sprache/bau";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import { zufall, type Zufall } from "@app/src/content/sprache/zufall";

export type Stufe = 1 | 2 | 3;
export type Tripel = readonly [string, string, string];

export const STATION = "Substantive und Verben";

/** Katalogeintrag: `bau` bekommt den Zufall und eine Funktion, die aus Auftrag, Tipps und Erklärung den Kopf der Aufgabe macht */
export function eintrag(
  id: string,
  format: Format,
  ort: string,
  titel: string,
  beschreibung: string,
  stufen: Katalogeintrag["stufen"],
  bau: (rng: Zufall, stufe: Stufe, kopf: (auftrag: string, tipps: Tripel, erklaerung: string) => Kopf) => ReturnType<Katalogeintrag["generator"]>,
): Katalogeintrag {
  return {
    id, format, ort, station: STATION, kompetenz: ort, titel, beschreibung, stufen,
    generator: (seed, stufe) =>
      bau(zufall(seed * 31 + stufe), stufe as Stufe, (auftrag, tipps, erklaerung) => ({ id, seed, station: STATION, kompetenz: ort, titel, auftrag, tipps, erklaerung })),
  };
}

export const gross = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Wortfeld: gezielte Fehleingaben ohne Doppelte und ohne richtige Schreibweisen */
export function fehleingaben(loesungen: readonly string[], liste: readonly FalschWort[]): FalschWort[] {
  const schon = new Set(loesungen.map((l) => l.toLowerCase()));
  return liste.filter((f) => {
    const k = f.eingabe.toLowerCase();
    if (schon.has(k)) return false;
    schon.add(k);
    return true;
  });
}

export const falsch = (eingabe: string, fehlercode: string, hinweis: string): FalschWort => ({ eingabe, fehlercode, hinweis });
export const option = (text: string, fehlercode: string, hinweis: string): OptionEntwurf => ({ text, fehlercode, hinweis });

/** Eine Auswahlaufgabe als Schritt einer Kette (ohne Kennung, Seed und Kapitel) */
export function alsSchritt(a: AufgabeS): Schritt {
  const { id: _i, seed: _s, station: _st, kompetenz: _k, ...rest } = a;
  return rest;
}

// ---------------------------------------------------------------- Substantive

/** a = a-Deklination, o = o-Deklination auf -us, er = puer, n = Neutrum auf -um */
export type Klasse = "a" | "o" | "er" | "n";

export interface Nomen {
  nom: string;
  akk: string;
  nomPl: string;
  akkPl: string;
  klasse: Klasse;
  /** deutsch: Nominativ Singular, Akkusativ Singular, Plural (Nominativ und Akkusativ gleich), jeweils mit Artikel */
  de: readonly [string, string, string];
}

const ENDUNGEN: Record<"a" | "o" | "n", readonly [string, string, string, string]> = {
  a: ["a", "am", "ae", "as"],
  o: ["us", "um", "i", "os"],
  n: ["um", "um", "a", "a"],
};

function nomen(klasse: "a" | "o" | "n", stamm: string, nom: string, akk: string, pl: string): Nomen {
  const [a, b, c, d] = ENDUNGEN[klasse];
  return { nom: stamm + a, akk: stamm + b, nomPl: stamm + c, akkPl: stamm + d, klasse, de: [nom, akk, pl] };
}

const fem = (stamm: string, ein: string, pl: string) => nomen("a", stamm, ein, ein, pl);
const mask = (stamm: string, nom: string, akk: string, pl: string) => nomen("o", stamm, nom, akk, pl);

const A_LISTE: readonly Nomen[] = [
  fem("puell", "das Mädchen", "die Mädchen"),
  fem("serv", "die Sklavin", "die Sklavinnen"),
  fem("domin", "die Herrin", "die Herrinnen"),
  fem("fili", "die Tochter", "die Töchter"),
  fem("amic", "die Freundin", "die Freundinnen"),
  fem("femin", "die Frau", "die Frauen"),
  fem("ancill", "die Magd", "die Mägde"),
  fem("discipul", "die Schülerin", "die Schülerinnen"),
  fem("magistr", "die Lehrerin", "die Lehrerinnen"),
  fem("avi", "die Großmutter", "die Großmütter"),
  fem("vill", "das Landhaus", "die Landhäuser"),
  fem("port", "das Tor", "die Tore"),
  fem("vi", "die Straße", "die Straßen"),
  fem("statu", "die Statue", "die Statuen"),
  fem("tabul", "die Tafel", "die Tafeln"),
  nomen("a", "mens", "der Tisch", "den Tisch", "die Tische"),
  fem("lucern", "die Lampe", "die Lampen"),
  nomen("a", "epistul", "der Brief", "den Brief", "die Briefe"),
  fem("fabul", "die Geschichte", "die Geschichten"),
  fem("columb", "die Taube", "die Tauben"),
  nomen("a", "sell", "der Stuhl", "den Stuhl", "die Stühle"),
  fem("fenestr", "das Fenster", "die Fenster"),
  nomen("a", "pil", "der Ball", "den Ball", "die Bälle"),
  fem("ros", "die Rose", "die Rosen"),
];

const PUER: Nomen = { nom: "puer", akk: "puerum", nomPl: "pueri", akkPl: "pueros", klasse: "er", de: ["der Junge", "den Jungen", "die Jungen"] };

const O_LISTE: readonly Nomen[] = [
  mask("amic", "der Freund", "den Freund", "die Freunde"),
  mask("domin", "der Herr", "den Herrn", "die Herren"),
  mask("serv", "der Sklave", "den Sklaven", "die Sklaven"),
  mask("fili", "der Sohn", "den Sohn", "die Söhne"),
  nomen("o", "equ", "das Pferd", "das Pferd", "die Pferde"),
  mask("hort", "der Garten", "den Garten", "die Gärten"),
  mask("nunti", "der Bote", "den Boten", "die Boten"),
  mask("medic", "der Arzt", "den Arzt", "die Ärzte"),
  mask("lup", "der Wolf", "den Wolf", "die Wölfe"),
  mask("asin", "der Esel", "den Esel", "die Esel"),
  mask("discipul", "der Schüler", "den Schüler", "die Schüler"),
  mask("av", "der Großvater", "den Großvater", "die Großväter"),
  nomen("o", "mur", "die Mauer", "die Mauer", "die Mauern"),
  nomen("o", "lud", "das Spiel", "das Spiel", "die Spiele"),
  nomen("o", "gladi", "das Schwert", "das Schwert", "die Schwerter"),
  nomen("o", "cib", "die Speise", "die Speise", "die Speisen"),
  mask("coqu", "der Koch", "den Koch", "die Köche"),
  nomen("o", "lect", "das Bett", "das Bett", "die Betten"),
];

const neutrum = (stamm: string, nom: string, akk: string, pl: string) => nomen("n", stamm, nom, akk, pl);

export const NEUTRA: readonly Nomen[] = [
  neutrum("for", "der Marktplatz", "den Marktplatz", "die Marktplätze"),
  neutrum("templ", "der Tempel", "den Tempel", "die Tempel"),
  neutrum("don", "das Geschenk", "das Geschenk", "die Geschenke"),
  neutrum("oppid", "die Stadt", "die Stadt", "die Städte"),
  neutrum("theatr", "das Theater", "das Theater", "die Theater"),
  neutrum("pocul", "der Becher", "den Becher", "die Becher"),
  neutrum("atri", "die Eingangshalle", "die Eingangshalle", "die Eingangshallen"),
  neutrum("cubicul", "das Schlafzimmer", "das Schlafzimmer", "die Schlafzimmer"),
  neutrum("scut", "der Schild", "den Schild", "die Schilde"),
  neutrum("monument", "das Denkmal", "das Denkmal", "die Denkmäler"),
  neutrum("aedifici", "das Gebäude", "das Gebäude", "die Gebäude"),
  neutrum("tect", "das Dach", "das Dach", "die Dächer"),
  neutrum("ov", "das Ei", "das Ei", "die Eier"),
];

/** a- und o-Deklination ohne Neutra */
export const NOMEN_AO: readonly Nomen[] = [...A_LISTE, ...O_LISTE, PUER];
export const NOMEN_ALLE: readonly Nomen[] = [...NOMEN_AO, ...NEUTRA];

/** Substantiv zu seinem Nominativ Singular */
export function n(nom: string): Nomen {
  const gefunden = NOMEN_ALLE.find((x) => x.nom === nom);
  if (!gefunden) throw new Error(`Substantiv fehlt: ${nom}`);
  return gefunden;
}

export type Kasus = "nom" | "akk";
export type Zahl = "sg" | "pl";
export const form = (x: Nomen, k: Kasus, z: Zahl): string => (k === "nom" ? (z === "sg" ? x.nom : x.nomPl) : z === "sg" ? x.akk : x.akkPl);
export const deutsch = (x: Nomen, k: Kasus, z: Zahl): string => (z === "pl" ? x.de[2] : k === "nom" ? x.de[0] : x.de[1]);
/** Musterreihe mit einem anderen Wort als dem gefragten: Nominativ, Akkusativ, dann beide im Plural */
export function musterReihe(klasse: Klasse, gefragt: string): string {
  if (klasse === "a") return gefragt === "porta" ? "villa, villam, villae, villas" : "porta, portam, portae, portas";
  if (klasse === "n") return gefragt === "forum" ? "templum, templum, templa, templa" : "forum, forum, fora, fora";
  return gefragt === "murus" ? "hortus, hortum, horti, hortos" : "murus, murum, muri, muros";
}

/** Zusatz zur Musterreihe: puer passt in der ersten Form nicht zur Reihe auf -us */
export const musterZusatz = (klasse: Klasse): string => (klasse === "er" ? " Beim gefragten Wort fehlt nur in der ersten Form das -us, sonst sind die Endungen gleich." : "");

export const KASUS_NAME: Record<Kasus, string> = { nom: "Nominativ", akk: "Akkusativ" };
export const ZAHL_NAME: Record<Zahl, string> = { sg: "Singular", pl: "Plural" };
export const KLASSE_NAME: Record<Klasse, string> = { a: "a-Deklination", o: "o-Deklination", er: "o-Deklination", n: "o-Deklination (Neutrum)" };
