// Der Kurs „Schattenlabor“ als Daten: sechs Kapitel, je Level die Griffe (was man anfassen kann), Etappen mit Ziel und kurze Texte.
// Entwurf ohne Eintrag in kurse.ts, darum für Kinder nicht sichtbar. Zum Ausprobieren im Entwicklungsmodus: #/dev/schattenlabor.
import {
  BALLON_Z, HAUS, LAMPE_MITTE, LAMPE_Z, MAUER, MAUS_Z, SCHNEEMANN, fledermausPunkte, figurKoerper, figurPunkte, kanten, kugelSchatten, kugelZiel, lampeHaus, lichtanteil, raender, vergroesserung, vergroesserungSchirm, winkelDiff,
  type Kugel, type P3,
} from "./physik";

export type Werte = Record<string, number>;
export interface Achse { key: string; /** für Tastatur und Bildschirmleser */ name: string; min: number; max: number; schritt: number; start: number }
export interface Griff {
  id: string;
  /** quer (links, rechts), tief (zur Lampe, zum Schirm), flaeche (beides), drehen, bahn (um die Mitte) */
  art: "quer" | "tief" | "flaeche" | "drehen" | "bahn";
  achsen: Achse[];
  /** rastet am Ende genau in der Lösung ein */
  einrasten?: boolean;
}
export interface Etappe {
  auftrag: string;
  /** eine Stellung, die das Ziel erreicht */
  loesung: Werte;
  /** wie gut es passt, meist je Griff: 1 = passt, 0 = weit weg */
  passung: (w: Werte) => Record<string, number>;
}
export type Szene = "fledermaus" | "vampire" | "schneemann" | "maus" | "ballon" | "faeden" | "detektiv" | "dose" | "katze" | "ente" | "zweilampen" | "drei" | "chamaeleon" | "tag" | "mond" | "finsternis";
export interface SchattenLevel {
  id: Szene;
  titel: string;
  freiwillig?: boolean;
  /** Lampen, die man einzeln an- und ausschalten kann */
  schalter?: { name: string; farbe: string }[];
  /** Vorhersage: Erst der Knopf „Licht an“ prüft; Text, wenn es noch nicht stimmt */
  probe?: string;
  griffe: Griff[];
  etappen: Etappe[];
  tipps: string[];
  /** Überschrift und Einsicht, wenn es geschafft ist; **Fachwort** wird hervorgehoben, **Fachwort|raum** in der Farbe der Zone auf der Bühne */
  jubel: string;
  einsicht: string;
}
export interface SchattenKapitel { id: string; titel: string; level: SchattenLevel[] }

/** 1 innerhalb der Toleranz, danach linear auf 0 beim Vierfachen */
const naehe = (abweichung: number, tol: number) => Math.min(1, Math.max(0, 1 - (Math.abs(abweichung) - tol) / (3 * tol)));
const achse = (key: string, name: string, min: number, max: number, start: number, schritt = 0.1): Achse => ({ key, name, min, max, schritt, start });
const quer = (id: string, name: string, min: number, max: number, start: number, einrasten = false): Griff => ({ id, art: "quer", achsen: [achse(id, name, min, max, start)], einrasten });
const tief = (id: string, name: string, min: number, max: number, start: number): Griff => ({ id, art: "tief", achsen: [achse(id, name, min, max, start)], einrasten: true });
const teller = (start: number): Griff => ({ id: "teller", art: "drehen", achsen: [achse("teller", "Teller drehen", -180, 180, start, 3)], einrasten: true });
/** Figur, die überall auf dem Boden stehen darf */
const figur = (id: string, name: string, x: number, z: number): Griff => ({ id, art: "flaeche", achsen: [achse(`${id}X`, `${name}: links und rechts`, -4.2, 4.2, x), achse(`${id}Z`, `${name}: vor und zurück`, 0.5, 6, z)] });
const bahn = (start: number): Griff => ({ id: "mond", art: "bahn", achsen: [achse("mond", "Mond auf seiner Bahn", -180, 180, start, 2)], einrasten: true });

const passtKugel = (id: Kugel, z: number) => naehe(kugelSchatten(z) / SCHNEEMANN[id].r - 1, 0.07);
const passtWinkel = (soll: number, tol: number, periode = 360) => (w: Werte) => {
  const d = Math.min(...[-1, 0, 1].map((k) => Math.abs(winkelDiff(w.teller! - soll + k * periode))));
  return { teller: naehe(d, tol) };
};
/** Licht jeder Lampe an der Figur; die Mauer und die anderen Figuren halten es auf */
const lichtAn = (w: Werte, id: string, lampen: readonly P3[], andere: readonly string[] = []) => {
  const koerper = andere.filter((a) => a !== id).map((a) => figurKoerper(w[`${a}X`]!, w[`${a}Z`]!));
  return lampen.map((l) => lichtanteil(figurPunkte(w[`${id}X`]!, w[`${id}Z`]!), l, MAUER, ...koerper));
};

export const VAMPIRE = ["a", "b", "c"] as const;
export const LAMPE_VAMPIRE = lampeHaus(1.6);
export const LAMPE_FAEDEN = lampeHaus(-1.3);
export const FADEN_ZIEL = raender(kanten(MAUER, 1), LAMPE_FAEDEN);
export const LAMPEN_ZWEI = [lampeHaus(-1.8), lampeHaus(1.8)] as const;
/** rot, grün, blau */
export const LAMPEN_BUNT = [lampeHaus(-2.5), lampeHaus(0), lampeHaus(2.5)] as const;
export const DETEKTIV = { x: 1.6, z: 7.2 };
const DETEKTIV_RAND = raender(kanten(HAUS), lampeHaus(DETEKTIV.x, DETEKTIV.z));
export const MAUS_LAMPE = 4.75;
export const BALLON_SCHIRM = 0.6;
/** nur die Lampen in `soll` treffen das Chamäleon */
const nurFarben = (soll: readonly [number, number, number]) => (w: Werte) => ({ tier: Math.min(1, (1 - lichtAn(w, "tier", LAMPEN_BUNT).reduce((s, a, i) => s + Math.abs(a - soll[i]!), 0) / 3) / 0.93) });

export const KAPITEL: SchattenKapitel[] = [
  {
    id: "wo", titel: "Wo ist Schatten?",
    level: [
      {
        id: "fledermaus", titel: "Schlaf gut!",
        griffe: [quer("lampe", "Lampe nach links oder rechts", -3.8, 3.8, 1.6)],
        etappen: [{ auftrag: "Die Fledermaus will schlafen, aber das Licht stört sie. Schiebe die Lampe, bis die Fledermaus im Schatten hängt.", loesung: { lampe: -3.2 }, passung: (w) => ({ lampe: 1 - lichtanteil(fledermausPunkte, lampeHaus(w.lampe!), HAUS) }) }],
        tipps: ["Schiebe die Lampe hin und her. In welche Richtung wandert der Schatten?", "Der Schatten soll nach rechts. Dann muss die Lampe nach links."],
        jubel: "Psst, sie schläft!",
        einsicht: "Licht läuft geradeaus. Hinter dem Haus kommt keins an: Dort ist **Schatten**, immer auf der Seite gegenüber der Lampe.",
      },
      {
        id: "vampire", titel: "Drei kleine Vampire",
        griffe: [figur("a", "Erster Vampir", -3.4, 5.4), figur("b", "Zweiter Vampir", 3.2, 2.2), figur("c", "Dritter Vampir", 0.4, 5.6)],
        etappen: [{ auftrag: "Vampire vertragen kein Licht. Schiebe alle drei dorthin, wo es dunkel ist.", loesung: { aX: -0.9, aZ: 2.2, bX: -1.7, bZ: 1.2, cX: -0.8, cZ: 1.2 }, passung: (w) => Object.fromEntries(VAMPIRE.map((v) => [v, 1 - lichtAn(w, v, [LAMPE_VAMPIRE], VAMPIRE)[0]!])) }],
        tipps: ["Schau auf den Boden hinter der Mauer. Wo ist er dunkel?", "Der dunkle Streifen reicht von der Mauer bis zur Leinwand. Darin ist Platz für alle drei."],
        jubel: "Alle in Sicherheit!",
        einsicht: "Schatten ist nicht nur ein Fleck an der Wand. Der ganze dunkle Raum hinter der Mauer heißt **Schattenraum|raum**. Der dunkle Fleck auf der Leinwand heißt **Schattenbild|bild**.",
      },
    ],
  },
  {
    id: "gross", titel: "Groß und klein",
    level: [
      {
        id: "schneemann", titel: "Zwei gleiche Kugeln",
        griffe: [tief("bauch", "Untere Kugel zur Lampe oder zum Schirm", 1.2, 7, 2), tief("kopf", "Obere Kugel zur Lampe oder zum Schirm", 1.2, 7, 6)],
        etappen: [{ auftrag: "Die beiden Kugeln sind gleich groß. Mach aus ihren Schatten einen Schneemann.", loesung: { bauch: kugelZiel("bauch"), kopf: kugelZiel("kopf") }, passung: (w) => ({ bauch: passtKugel("bauch", w.bauch!), kopf: passtKugel("kopf", w.kopf!) }) }],
        tipps: ["Schiebe die untere Kugel langsam zur Lampe. Was macht ihr Schatten?", "Der Bauch ist groß: Die untere Kugel muss nah an die Lampe. Der Kopf ist kleiner: Die obere Kugel bleibt weiter weg."],
        jubel: "Der Schneemann ist wach!",
        einsicht: "Nah an der Lampe hält eine Kugel viel Licht auf, und ihr Schattenbild wird groß. Nah an der Leinwand wird es klein.",
      },
      {
        id: "maus", titel: "Riesenmaus",
        griffe: [tief("lampe", "Lampe zur Maus oder von ihr weg", 4.3, 10, 9.2)],
        etappen: [{ auftrag: "Die Maus will den Kater erschrecken. Sie bleibt stehen. Mach ihren Schatten mit der Lampe riesig!", loesung: { lampe: MAUS_LAMPE }, passung: (w) => ({ lampe: naehe(vergroesserung(MAUS_Z, w.lampe!) / vergroesserung(MAUS_Z, MAUS_LAMPE) - 1, 0.07) }) }],
        tipps: ["Schiebe die Lampe vor und zurück. Wann wächst der Schatten?", "Die Lampe muss ganz nah an die Maus. Mach langsam: Kurz vor der Maus wächst der Schatten sehr schnell."],
        jubel: "Buh!",
        einsicht: "Auch wenn nur die Lampe wandert, ändert sich das Schattenbild. Je näher die Lampe am Gegenstand, desto größer sein Schatten.",
      },
      {
        id: "ballon", titel: "Der Ballon hebt ab",
        griffe: [tief("schirm", "Leinwand vor oder zurück", 0, 4.4, 4)],
        etappen: [{ auftrag: "Jetzt sind Lampe und Ballon fest. Verschiebe die Leinwand, bis der Schatten genau in die Linie passt.", loesung: { schirm: BALLON_SCHIRM }, passung: (w) => ({ schirm: naehe(vergroesserungSchirm(BALLON_Z, LAMPE_MITTE.z, w.schirm!) / vergroesserungSchirm(BALLON_Z, LAMPE_MITTE.z, BALLON_SCHIRM) - 1, 0.04) }) }],
        tipps: ["Fass die Leinwand unten am Rahmen an.", "Der Schatten ist noch zu klein. Weiter hinten hat das Licht mehr Platz, um auseinanderzulaufen."],
        jubel: "Gute Fahrt!",
        einsicht: "Das Licht läuft hinter dem Ballon immer weiter auseinander. Je weiter weg die Leinwand steht, desto größer wird das Schattenbild.",
      },
    ],
  },
  {
    id: "rand", titel: "Randstrahlen",
    level: [
      {
        id: "faeden", titel: "Schatten vorhersagen",
        probe: "Noch nicht ganz. Vergleiche: Wo enden deine Fäden und wo ist der Schatten? Dann zieh weiter.",
        griffe: [quer("links", "Linker Faden", -4.8, 4.8, -4.4, true), quer("rechts", "Rechter Faden", -4.8, 4.8, 4.4, true)],
        etappen: [{ auftrag: "Wo wird der Schatten auf der Leinwand anfangen und wo aufhören? Ziehe die beiden Fäden dorthin und mach dann das Licht an.", loesung: { links: FADEN_ZIEL[0], rechts: FADEN_ZIEL[1] }, passung: (w) => ({ links: naehe(w.links! - FADEN_ZIEL[0], 0.3), rechts: naehe(w.rechts! - FADEN_ZIEL[1], 0.3) }) }],
        tipps: ["Licht läuft geradeaus, so wie ein gespannter Faden. Welche Fäden kommen an der Mauer vorbei?", "Der linke Faden streift die linke Ecke der Mauer, der rechte Faden die rechte Ecke."],
        jubel: "Licht an: Stimmt genau!",
        einsicht: "Strahlen, die gerade noch am Rand vorbeikommen, heißen **Randstrahlen**. Zwischen ihnen liegt der Schatten. So kannst du ihn zeichnen, ohne die Lampe anzuschalten.",
      },
      {
        id: "detektiv", titel: "Lampe gesucht",
        griffe: [{ id: "lampe", art: "flaeche", achsen: [achse("lampeX", "Lampe nach links oder rechts", -3.8, 3.8, -2.4), achse("lampeZ", "Lampe zum Haus oder von ihm weg", 6, 10, 9.4)], einrasten: true }],
        etappen: [{ auftrag: "Jemand hat den Umriss eines Schattens nachgemalt. Wo stand die Lampe? Du kannst sie überallhin schieben.", loesung: { lampeX: DETEKTIV.x, lampeZ: DETEKTIV.z }, passung: (w) => { const r = raender(kanten(HAUS), lampeHaus(w.lampeX!, w.lampeZ!)); return { lampe: Math.min(naehe(r[0] - DETEKTIV_RAND[0], 0.17), naehe(r[1] - DETEKTIV_RAND[1], 0.17)) }; } }],
        tipps: ["Schiebe die Lampe erst zur Seite, bis der Schatten an der richtigen Stelle liegt.", "Stimmt die Stelle, aber nicht die Größe? Dann muss die Lampe näher heran oder weiter weg."],
        jubel: "Fall gelöst!",
        einsicht: "Auch rückwärts klappt es: Zieh Linien vom Rand des Schattenbilds am Rand des Hauses vorbei. Wo sie sich treffen, steht die Lampe.",
      },
    ],
  },
  {
    id: "form", titel: "Welche Form hat ein Schatten?",
    level: [
      {
        id: "dose", titel: "Ein Ding, zwei Schatten",
        griffe: [teller(40)],
        etappen: [
          { auftrag: "Drehe die Dose, bis ihr Schatten ein Kreis ist.", loesung: { teller: 90 }, passung: passtWinkel(90, 7, 180) },
          { auftrag: "Und jetzt mach aus derselben Dose ein Rechteck.", loesung: { teller: 0 }, passung: passtWinkel(0, 7, 180) },
        ],
        tipps: ["Drehe langsam und schau auf die Leinwand.", "Für den Kreis muss der Deckel zur Lampe zeigen. Für das Rechteck muss die Dose quer liegen."],
        jubel: "Beides geschafft!",
        einsicht: "Die Form des Schattens hängt davon ab, von welcher Seite das Licht kommt. Ein einziger Schatten verrät dir also nicht, wie der Gegenstand aussieht.",
      },
      {
        id: "katze", titel: "Gerümpel mit Geheimnis",
        griffe: [teller(128)],
        etappen: [{ auftrag: "In diesem Gerümpel steckt ein Tier. Drehe den Teller, bis du seinen Schatten siehst.", loesung: { teller: 0 }, passung: passtWinkel(0, 6) }],
        tipps: ["Schau beim Drehen nur auf die Leinwand, nicht auf das Gerümpel.", "Das Kupferrohr ist der Schwanz. Drehe, bis es im Schatten rechts neben dem blauen Ei steht."],
        jubel: "Miau!",
        einsicht: "Ein Schatten zeigt nur den Umriss. Was vorne und was hinten steht, siehst du ihm nicht an.",
      },
      {
        id: "ente", titel: "Noch mehr Gerümpel", freiwillig: true,
        griffe: [teller(-105)],
        etappen: [{ auftrag: "Hier hat sich noch ein Tier versteckt. Findest du es?", loesung: { teller: 0 }, passung: passtWinkel(0, 6) }],
        tipps: ["Der orange Kegel ist der Schnabel.", "Drehe, bis der Schnabel im Schatten rechts am Kopf sitzt."],
        jubel: "Quak!",
        einsicht: "Aus ganz verschiedenen Dingen kann derselbe Schatten entstehen. Schattenkünstler nutzen genau das aus.",
      },
    ],
  },
  {
    id: "zwei", titel: "Mehrere Lampen",
    level: [
      {
        id: "zweilampen", titel: "Zu viel Licht",
        griffe: [quer("eins", "Vordere Lampe", -3.8, 3.8, 1), quer("zwei", "Hintere Lampe", -3.8, 3.8, 3)],
        etappen: [{ auftrag: "Zwei Lampen stören die Fledermaus. Schiebe beide so, dass sie im Dunkeln hängt.", loesung: { eins: -3.3, zwei: -3.7 }, passung: (w) => ({ eins: 1 - lichtanteil(fledermausPunkte, lampeHaus(w.eins!), HAUS), zwei: 1 - lichtanteil(fledermausPunkte, lampeHaus(w.zwei!, LAMPE_Z + 1.3), HAUS) }) }],
        tipps: ["Jede Lampe macht ihren eigenen Schatten. Bewege erst nur eine und schau, welcher Schatten mitwandert.", "Beide Schatten müssen auf der Fledermaus liegen. Also müssen beide Lampen nach links."],
        jubel: "Endlich Ruhe!",
        einsicht: "Zwei Lampen machen zwei Schatten. Wo beide übereinanderliegen, ist es am dunkelsten.",
      },
      {
        id: "drei", titel: "Ein Platz für jeden",
        griffe: [figur("vampir", "Vampir", -3.4, 5.6), figur("eule", "Eule", 3.4, 5.2), figur("blume", "Sonnenblume", 0, 1.9)],
        etappen: [{
          auftrag: "Der Vampir will gar kein Licht. Die Eule mag das Licht von genau einer Lampe. Die Sonnenblume braucht beide.",
          loesung: { vampirX: 0, vampirZ: 2.3, euleX: 1.6, euleZ: 1.4, blumeX: -3.4, blumeZ: 4 },
          passung: (w) => {
            const [v, e, b] = ["vampir", "eule", "blume"].map((id, _, alle) => lichtAn(w, id, LAMPEN_ZWEI, alle)) as [number[], number[], number[]];
            return { vampir: 1 - (v[0]! + v[1]!) / 2, eule: Math.abs(e[0]! - e[1]!), blume: (b[0]! + b[1]!) / 2 };
          },
        }],
        tipps: ["Auf dem Boden siehst du drei Helligkeiten: hell, halbdunkel und ganz dunkel.", "Ganz dunkel ist es direkt hinter der Mauer. Daneben liegt links und rechts je ein halbdunkler Streifen für die Eule."],
        jubel: "Alle sind zufrieden!",
        einsicht: "Kommt von keiner Lampe Licht an, bist du im **Kernschatten|kern**. Kommt nur von einer Lampe Licht an, bist du im **Halbschatten|halb**.",
      },
      {
        id: "chamaeleon", titel: "Bunte Schatten", freiwillig: true,
        schalter: [{ name: "Rot", farbe: "#ff3b30" }, { name: "Grün", farbe: "#1fe038" }, { name: "Blau", farbe: "#3f63ff" }],
        griffe: [figur("tier", "Chamäleon", 0, 5.8)],
        etappen: [
          { auftrag: "Rote, grüne und blaue Lampen ergeben zusammen weißes Licht. Das weiße Chamäleon will rot werden. Wohin muss es?", loesung: { tierX: -1, tierZ: 1.2 }, passung: nurFarben([1, 0, 0]) },
          { auftrag: "Jetzt will es blau werden.", loesung: { tierX: 1, tierZ: 1.2 }, passung: nurFarben([0, 0, 1]) },
          { auftrag: "Und nun gelb! Dafür braucht es das Licht von zwei Lampen: rot und grün.", loesung: { tierX: -2.1, tierZ: 1.4 }, passung: nurFarben([1, 1, 0]) },
        ],
        tipps: ["Schalte erst nur eine Lampe an. Wo ist ihr Schatten? Für Rot muss die Mauer das grüne und das blaue Licht aufhalten.", "Probiere die Stellen dicht hinter der Mauer aus: etwas links, etwas rechts und weiter außen."],
        jubel: "Kunterbunt!",
        einsicht: "Jede Lampe macht ihren eigenen Schatten. Im gelben Feld hält die Mauer nur das blaue Licht auf: Rot und Grün kommen an und ergeben zusammen Gelb.",
      },
    ],
  },
  {
    id: "himmel", titel: "Schatten am Himmel",
    level: [
      {
        id: "tag", titel: "Gute Nacht, Erde",
        griffe: [{ id: "erde", art: "drehen", achsen: [achse("erde", "Erde drehen", -180, 180, 150, 3)] }],
        etappen: [
          { auftrag: "Drehe die Erde, bis es beim roten Haus Nacht ist.", loesung: { erde: 0 }, passung: (w) => ({ erde: naehe(winkelDiff(w.erde!), 48) }) },
          { auftrag: "Jetzt soll dort Mittag sein: Das Haus zeigt genau zur Sonne.", loesung: { erde: 180 }, passung: (w) => ({ erde: naehe(winkelDiff(w.erde! - 180), 14) }) },
        ],
        tipps: ["Die Sonne ist die Lampe. Welche Seite der Erde bekommt kein Licht?", "Nacht ist auf der Seite, die von der Sonne weg zeigt."],
        jubel: "Ein ganzer Tag!",
        einsicht: "Nachts bist du im Schatten der Erde. Die Erde dreht sich in 24 Stunden einmal, darum wechseln sich Tag und Nacht ab.",
      },
      {
        id: "mond", titel: "Mond bestellt",
        griffe: [bahn(-38)],
        etappen: [
          { auftrag: "Schiebe den Mond um die Erde. Links siehst du ihn von der Erde aus. Mach einen Vollmond!", loesung: { mond: 180 }, passung: (w) => ({ mond: naehe(winkelDiff(w.mond! - 180), 13) }) },
          { auftrag: "Jetzt bitte einen Halbmond.", loesung: { mond: 90 }, passung: (w) => ({ mond: naehe(Math.abs(winkelDiff(w.mond!)) - 90, 8) }) },
          { auftrag: "Und zum Schluss eine schmale Sichel.", loesung: { mond: 40 }, passung: (w) => ({ mond: naehe(Math.abs(winkelDiff(w.mond!)) - 40, 11) }) },
        ],
        tipps: ["Die Sonne beleuchtet immer nur die Hälfte des Mondes, die zu ihr zeigt.", "Beim Vollmond steht die Erde zwischen Sonne und Mond. Bei der Sichel steht der Mond fast in Richtung Sonne."],
        jubel: "Bestellung fertig!",
        einsicht: "Die Sonne beleuchtet immer eine Hälfte des Mondes. Von der Erde aus siehst du davon mal mehr, mal weniger: Das sind die **Mondphasen**. Mit dem Schatten der Erde haben sie nichts zu tun.",
      },
      {
        id: "finsternis", titel: "Finsternis!",
        griffe: [bahn(120)],
        etappen: [
          { auftrag: "Heute stehen Sonne, Erde und Mond ganz genau in einer Ebene. Schiebe den Mond in den Schatten der Erde.", loesung: { mond: 180 }, passung: (w) => ({ mond: naehe(winkelDiff(w.mond! - 180), 7) }) },
          { auftrag: "Jetzt andersherum: Der Schatten des Mondes soll auf die Erde fallen.", loesung: { mond: 0 }, passung: (w) => ({ mond: naehe(winkelDiff(w.mond!), 7) }) },
        ],
        tipps: ["Der Schatten der Erde liegt auf der Seite, die von der Sonne weg zeigt.", "Damit der Schatten des Mondes die Erde trifft, muss der Mond zwischen Sonne und Erde stehen."],
        jubel: "Himmlisch!",
        einsicht: "Mond im Schatten der Erde: **Mondfinsternis**. Erde im Schatten des Mondes: **Sonnenfinsternis**. Beides ist selten, denn meistens zieht der Mond etwas darüber oder darunter vorbei.",
      },
    ],
  },
];

export const SCHATTEN_LEVEL: SchattenLevel[] = KAPITEL.flatMap((k) => k.level);
export const achsen = (l: Pick<SchattenLevel, "griffe">): Achse[] => l.griffe.flatMap((g) => g.achsen);
export const startWerte = (l: Pick<SchattenLevel, "griffe">): Werte => Object.fromEntries(achsen(l).map((a) => [a.key, a.start]));
export const passt = (e: Etappe, w: Werte): boolean => Object.values(e.passung(w)).every((p) => p >= 0.999);
