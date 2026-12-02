// Die eine Geräte-Tabelle für alle Übungen zum Kapitel „Energie“ (Physik Klasse 7): was ein Wandler aufnimmt, was er abgibt
// und was nebenbei an die Umgebung geht. Grundlage ist das Spielmodell der Energiemaschine (docs/physik/MATERIAL-ENERGIE-7.md,
// 3.5 und 5.2). Alle Blöcke (util-energie.ts, energie-45-util.ts) leiten ihre Geräte von hier ab. Änderungen nur hier.
// Batterie, Akku, Feder, Stausee, Wasserturm … sind keine Wandler, sondern Speicher (siehe SPEICHER).
import type { EnergyForm } from "../types";

export interface GeraetDef {
  /** Name im Kästchen (Bild über den Namen, wo es eins gibt) */
  name: string;
  det: "der" | "die" | "das";
  /** aufgenommene Energieart */
  from: EnergyForm;
  /** abgegebene (nutzbare) Energieart */
  to: EnergyForm;
  /** Energie an die Umgebung (gestrichelte Pfeile) */
  env: EnergyForm[];
  /** zweiter erwünschter Ausgang (Kerze: Licht): in Ketten als Strahlungsenergie neben der thermischen Energie gezeichnet (Pfeilliste oder gestrichelt) */
  also?: EnergyForm[];
  /** Verb für das Geräusch („brummt“), nur wenn Schallenergie an die Umgebung geht */
  sound?: string;
  /** Bildkennung, "" = kein Bild; fehlt = aus dem Namen */
  picture?: string;
  /** Zusatz unter dem Namen („(Turbine)“) */
  sub?: string;
}

/**
 * Wandler. Umgebung nach Spielmodell: Lampe, Solarzelle, Lautsprecher, Muskel, Wasserrad, Pumpe, Heißluft-Windrädchen → thermisch; Gong, Glocke und Türklingel: nichts (reines Schallziel, im Spielmodell ohne Verluste);
 * Elektromotor, Generator, Dynamo, Ventilator, Automotor, Windkraftanlage → thermisch + Schall. Heiz-/Herdplatte: keine
 * (Wärme ist dort das Ziel). Pumpe: Bewegungsenergie → Höhenenergie (des Wassers); Wasserrad: Höhenenergie → Bewegungsenergie.
 */
export const GERAETE_TABELLE = {
  gluehlampe: { name: "Glühlampe", det: "die", from: "elektrisch", to: "strahlung", env: ["thermisch"] },
  led: { name: "LED", det: "die", from: "elektrisch", to: "strahlung", env: ["thermisch"], picture: "led" },
  ventilator: { name: "Ventilator", det: "der", from: "elektrisch", to: "bewegung", env: ["thermisch", "schall"], sound: "rauscht" },
  motor: { name: "Elektromotor", det: "der", from: "elektrisch", to: "bewegung", env: ["thermisch", "schall"], sound: "brummt" },
  automotor: { name: "Automotor", det: "der", from: "chemisch", to: "bewegung", env: ["thermisch", "schall"], sound: "brummt", picture: "automotor" },
  muskel: { name: "Muskel", det: "der", from: "chemisch", to: "bewegung", env: ["thermisch"] },
  dynamo: { name: "Dynamo", det: "der", from: "bewegung", to: "elektrisch", env: ["thermisch", "schall"], sound: "surrt" },
  generator: { name: "Generator", det: "der", from: "bewegung", to: "elektrisch", env: ["thermisch", "schall"], sound: "surrt" },
  solarzelle: { name: "Solarzelle", det: "die", from: "strahlung", to: "elektrisch", env: ["thermisch"] },
  lautsprecher: { name: "Lautsprecher", det: "der", from: "elektrisch", to: "schall", env: ["thermisch"] },
  windkraft: { name: "Windkraftanlage", det: "die", from: "bewegung", to: "elektrisch", env: ["thermisch", "schall"], sound: "rauscht" },
  wasserrad: { name: "Wasserrad", det: "das", from: "hoehe", to: "bewegung", env: ["thermisch"], sub: "(Turbine)" },
  pumpe: { name: "Pumpe", det: "die", from: "bewegung", to: "hoehe", env: ["thermisch"] },
  heizplatte: { name: "Heizplatte", det: "die", from: "elektrisch", to: "thermisch", env: [] },
  herdplatte: { name: "Herdplatte", det: "die", from: "elektrisch", to: "thermisch", env: [] },
  kerze: { name: "Kerze", det: "die", from: "chemisch", to: "thermisch", env: [], also: ["strahlung"] },
  feder: { name: "Feder", det: "die", from: "spann", to: "bewegung", env: [] },
  glocke: { name: "Glocke", det: "die", from: "bewegung", to: "schall", env: [] },
  gong: { name: "Gong", det: "der", from: "bewegung", to: "schall", env: [] },
  tuerklingel: { name: "Türklingel", det: "die", from: "elektrisch", to: "schall", env: [], picture: "tuerklingel" },
  // Das Rädchen über der Kerze oder dem Wasserkocher: heiße Luft treibt es an. „Windrad“ heißt im Unterricht die Windkraftanlage (Bewegung → elektrisch).
  windrad: { name: "Heißluft-Windrädchen", det: "das", from: "thermisch", to: "bewegung", env: ["thermisch"], picture: "windrad" },
  windraedchen: { name: "Dampf-Windrädchen", det: "das", from: "thermisch", to: "bewegung", env: ["thermisch"], picture: "windrad" },
  // Alltagsgeräte und Unterrichtsstationen (Aufgaben „Welcher Wandler passt?“ und „Energiearten erkennen“); picture = Bildname in public/bilder
  foehn: { name: "Föhn", det: "der", from: "elektrisch", to: "thermisch", env: ["schall"], also: ["bewegung"], sound: "rauscht", picture: "foehn" },
  toaster: { name: "Toaster", det: "der", from: "elektrisch", to: "thermisch", env: [], picture: "toaster" },
  wasserkocher: { name: "Wasserkocher", det: "der", from: "elektrisch", to: "thermisch", env: [], picture: "wasserkocher" },
  buegeleisen: { name: "Bügeleisen", det: "das", from: "elektrisch", to: "thermisch", env: [], picture: "buegeleisen" },
  heizluefter: { name: "Heizlüfter", det: "der", from: "elektrisch", to: "thermisch", env: ["schall"], sound: "rauscht", picture: "heizluefter" },
  mixer: { name: "Mixer", det: "der", from: "elektrisch", to: "bewegung", env: ["thermisch", "schall"], sound: "brummt", picture: "mixer" },
  akkuschrauber: { name: "Akkuschrauber", det: "der", from: "elektrisch", to: "bewegung", env: ["thermisch", "schall"], sound: "surrt", picture: "akkuschrauber" },
  elektroauto: { name: "Elektroauto", det: "das", from: "elektrisch", to: "bewegung", env: ["thermisch", "schall"], sound: "summt", picture: "elektroauto" },
  taschenlampe: { name: "Taschenlampe", det: "die", from: "elektrisch", to: "strahlung", env: ["thermisch"], picture: "taschenlampe" },
  radio: { name: "Radio", det: "das", from: "elektrisch", to: "schall", env: ["thermisch"], picture: "radio" },
  fernseher: { name: "Fernseher", det: "der", from: "elektrisch", to: "strahlung", env: ["thermisch"], also: ["schall"], picture: "fernseher" },
  mikrofon: { name: "Mikrofon", det: "das", from: "schall", to: "elektrisch", env: ["thermisch"], picture: "mikrofon" },
  pflanze: { name: "Pflanze", det: "die", from: "strahlung", to: "chemisch", env: ["thermisch"], picture: "pflanze" },
  gasherd: { name: "Gasherd", det: "der", from: "chemisch", to: "thermisch", env: [], picture: "gasherd" },
  heizkessel: { name: "Heizkessel", det: "der", from: "chemisch", to: "thermisch", env: [], picture: "heizkessel" },
  rakete: { name: "Rakete", det: "die", from: "chemisch", to: "bewegung", env: ["thermisch", "schall"], sound: "dröhnt", picture: "feuerwerksrakete" },
  turbine: { name: "Turbine", det: "die", from: "thermisch", to: "bewegung", env: ["thermisch", "schall"], sound: "rauscht", picture: "turbine" },
  auto: { name: "Auto", det: "das", from: "bewegung", to: "hoehe", env: ["thermisch", "schall"], sub: "(fährt bergauf)", picture: "auto" },
} satisfies Record<string, GeraetDef>;
export type GeraetKey = keyof typeof GERAETE_TABELLE;

/**
 * Speicher: bewahren Energie in einer Art auf und geben sie später wieder ab (Wortlaut MATERIAL 2.2). `stored` ist die
 * gespeicherte Energieart. Batterie, Akku, Autobatterie und Powerbank speichern chemische Energie. Sie sind nie die Antwort
 * auf „Welcher Wandler passt?“.
 */
export const SPEICHER = {
  batterie: { name: "Batterie", det: "die", stored: "chemisch" },
  akku: { name: "Akku", det: "der", stored: "chemisch", picture: "batterie" },
  feder: { name: "Feder", det: "die", stored: "spann" },
  stausee: { name: "Stausee", det: "der", stored: "hoehe" },
  wasserturm: { name: "Wasserturm", det: "der", stored: "hoehe" },
  bogen: { name: "Bogen", det: "der", stored: "spann", picture: "bogen" },
  spieluhr: { name: "Spieluhr", det: "die", stored: "spann", picture: "" },
} satisfies Record<string, { name: string; det: "der" | "die" | "das"; stored: EnergyForm; picture?: string }>;

/** Der Merksatz für Tipps und Lösungswege (genau der Wortlaut aus dem Material) */
export const SPEICHER_SATZ = "Ein Energiespeicher bewahrt Energie in einer Art auf und gibt sie später wieder ab.";
