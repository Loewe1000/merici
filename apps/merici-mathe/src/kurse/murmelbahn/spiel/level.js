// Die Bahnen der vier Kurse, nur Daten: Kurskatalog und Server lesen sie mit. Kein DOM, keine Rechnung.
// ids stehen in Freigaben und Lernstand: nie ändern, nur ergänzen.
//
// start     hier fällt die Murmel aus dem Trichter, schub = Anschub nach rechts
// vorrat    Bauteile im Regal, anfang = was schon auf dem Brett liegt, neu = so liegt ein Teil beim Einlegen (ein, zwei Werte stimmen noch nicht)
// sperre    Werte, die auf dieser Bahn feststehen
// kurve     vorgegebene Kurve (kurve.js), an die eine Rampe angebaut wird: anfangT → loesungT. ohneAbleitung: f′ steht nicht dabei,
//           bisP: weiter rechts darf P nicht liegen (die Murmel flöge sonst über P hinweg und die Steigung der Rampe wäre egal)
// loesung   eine Musterlösung. murmelbahn.test.ts rechnet jede nach
// notiz     Satz zu einem neuen Bauteil (NOTIZEN in spiel.js)
// In text und tipp stehen Variablen zwischen Sternchen: *x*

const T = (typ, von, bis, p) => ({ typ, von, bis, p });
const gerade = (von, bis, m, b) => T("gerade", von, bis, { m, b });
const parabel = (von, bis, a, d, e) => T("parabel", von, bis, { a, d, e });
const sinus = (von, bis, a, d, e) => T("sinus", von, bis, { a, d, e });
const exp = (von, bis, a, b, e) => T("exp", von, bis, { a, b, e });
const HUEGEL = { a: [-1, 8], d: -6, e: 8, von: -7 };

/** Feste Übungsbahn der Einführung: mit b = 2 trifft die Murmel keinen Stern, mit b = 3 alle drei */
export const PROBEBAHN = {
  id: "probe", name: "Probebahn", text: "", tipp: "", start: [-7, 8.4], sterne: [[-4, 5], [0, 3], [4, 1]],
  vorrat: { gerade: 1 }, anfang: [gerade(-8, 6, 0, 1.5)], loesung: [gerade(-8, 6, -0.5, 3)],
};

const GERADEN = [
  {
    name: "Eine Rampe", ziel: "Steigung und y-Achsenabschnitt bestimmen, wie die Rampe liegt.",
    bahnen: [
      {
        name: "Erste Rampe", text: "Baue die Rampe so, dass die Murmel alle drei Sterne trifft.",
        tipp: "Der Stern auf der y-Achse verrät dir die hintere Zahl.",
        start: [-7, 8.4], vorrat: { gerade: 1 }, anfang: [gerade(-8, 6, -0.25, 2)], loesung: [gerade(-8, 6, -0.5, 4)], sterne: [[-4, 6], [0, 4], [4, 2]],
      },
      {
        name: "Andere Richtung", text: "Diesmal startet die Murmel rechts.",
        tipp: "Nach links hinunter heißt: Von links nach rechts steigt die Rampe. Die Steigung ist also positiv.",
        start: [7, 8.6], vorrat: { gerade: 1 }, anfang: [gerade(-6, 8, -0.25, 3)], loesung: [gerade(-6, 8, 0.75, 2.5)], sterne: [[5, 6], [1, 3], [-3, 0.5]],
      },
      {
        name: "Bis zur x-Achse", text: "Der letzte Stern liegt auf der x-Achse.",
        tipp: "Gehe von Stern zu Stern: Um wie viel geht es nach unten, wenn du 1 nach rechts gehst?",
        start: [-3.5, 8.6], vorrat: { gerade: 1 }, anfang: [gerade(-5, 4, -0.5, 2)], loesung: [gerade(-5, 4, -1.5, 3)], sterne: [[-2, 6], [0, 3], [2, 0]],
      },
      {
        name: "Kurze Rampe", text: "Die letzten beiden Sterne hängen in der Luft. Dafür muss die Rampe rechtzeitig enden.",
        tipp: "Verschiebe das rechte Ende mit der weißen Kugel oder mit der Zahl hinter *x*.",
        start: [-7, 8.6], vorrat: { gerade: 1 }, anfang: [gerade(-8, 2, -0.5, 4)], loesung: [gerade(-8, 0, -0.5, 4)], sterne: [[-6, 7], [-2, 5], [3, 2], [4, 0.5]],
      },
    ],
  },
  {
    name: "Mehrere Rampen", ziel: "Eine Rampe fängt auf, was die andere abwirft.",
    bahnen: [
      {
        name: "Hin und her", text: "Fange die Murmel mit einer zweiten Rampe auf und schicke sie zurück.", notiz: "gerade",
        tipp: "Die zweite Rampe muss nach rechts steigen und weit genug rechts enden.",
        start: [-7, 8.4], vorrat: { gerade: 2 }, neu: { gerade: gerade(-3, 6, 0.25, 1) }, anfang: [gerade(-8, 2, -0.25, 5.5)],
        loesung: [gerade(-8, 2, -0.25, 5.5), gerade(-4, 8, 0.5, 1.5)], sterne: [[-4, 6.5], [0, 5.5], [3, 3], [-1, 1]],
      },
      {
        name: "Zwei Stockwerke", text: "Die Sterne liegen auf zwei parallelen Geraden.",
        tipp: "Parallele Rampen haben dieselbe Steigung.",
        start: [-7, 8.6], vorrat: { gerade: 2 }, neu: { gerade: gerade(1, 7, -0.25, 2) }, anfang: [gerade(-8, -1, -0.25, 3.5)],
        loesung: [gerade(-8, -2, -0.5, 4), gerade(-2, 7, -0.5, 3)], sterne: [[-6, 7], [-4, 6], [2, 2], [4, 1], [6, 0]],
      },
      {
        name: "Über die Lücke", text: "Hole Schwung und springe über die Lücke.",
        tipp: "Die ersten beiden Sterne zeigen dir, wie steil die erste Rampe sein muss. Lass die zweite weit genug links beginnen.",
        start: [-7.4, 8.6], vorrat: { gerade: 2 }, neu: { gerade: gerade(1, 8, -0.25, 1) }, anfang: [gerade(-8, -3, -0.5, 2.5)],
        loesung: [gerade(-8, -3, -0.75, 2.5), gerade(-1, 8, -0.25, 2)], sterne: [[-6, 7], [-4, 5.5], [-1.5, 4], [4, 1], [7, 0.5]],
      },
      {
        name: "Zickzack", text: "Drei Rampen, und die Murmel wechselt zweimal die Richtung.",
        tipp: "Baue von oben nach unten und lass nach jeder Rampe einmal rollen.",
        start: [-7, 8.8], vorrat: { gerade: 3 }, neu: { gerade: gerade(-4, 4, 0.25, 3) }, anfang: [],
        loesung: [gerade(-8, 1, -0.25, 6.5), gerade(-2, 8, 0.5, 2.5), gerade(-8, -1, -0.5, -0.5)], sterne: [[-6, 8], [-2, 7], [3, 4], [-1, 2], [-5, 2]],
      },
    ],
  },
];

const PARABELN = [
  {
    name: "Scheitel und Öffnung", ziel: "Jede Zahl im Term bewegt die Parabel auf ihre Art.",
    bahnen: [
      {
        name: "Die Schüssel", text: "Schiebe die Parabel so, dass die Murmel rechts wieder hochrollt.", notiz: "parabel",
        tipp: "Der tiefste Stern liegt am Scheitel *S*. Lies seine beiden Koordinaten ab.",
        start: [-4.5, 8.6], vorrat: { parabel: 1 }, sperre: { parabel: ["a"] }, anfang: [parabel(-6, 6, 0.2, -1, 2)], loesung: [parabel(-6, 7, 0.2, 1, 1)], sterne: [[-3, 4], [1, 1], [4, 3], [6, 6]],
      },
      {
        name: "Weit oder eng", text: "Der Scheitel stimmt schon. Wie eng muss die Parabel sein?",
        tipp: "Der Stern ganz rechts liegt 3 neben und 3,5 über dem Scheitel. Teile 3,5 durch 3² und runde.",
        start: [-4, 8.7], vorrat: { parabel: 1 }, sperre: { parabel: ["d", "e"] }, anfang: [parabel(-6, 6, 0.1, 0, 1)], loesung: [parabel(-6, 6, 0.4, 0, 1)], sterne: [[-3, 4.5], [0, 1], [2, 2.5], [3, 4.5]],
      },
      {
        name: "Alles auf einmal", text: "Jetzt stellst du alle drei Zahlen selbst ein.",
        tipp: "Zuerst den Scheitel auf den tiefsten Stern legen, danach den Faktor vorn anpassen.",
        start: [-6.5, 8.7], vorrat: { parabel: 1 }, anfang: [parabel(-8, 4, 0.1, 0, 3)], loesung: [parabel(-8, 4, 0.3, -2, 1.5)], sterne: [[-6, 6.5], [-2, 1.5], [0, 3], [1.5, 5]],
      },
      {
        name: "Über den Hügel", text: "Baue einen Hügel, über den die Murmel nach rechts hinunterrollt.",
        tipp: "Der Faktor vorn muss negativ sein. Der Scheitel ist dann der höchste Punkt. Lege ihn links vom Start der Murmel.",
        start: [-4.5, 7.8], schub: 0.5, vorrat: { parabel: 1 }, anfang: [parabel(-7, 3, 0.2, -3, 4)], loesung: [parabel(-7, 3, -0.2, -5, 7)], sterne: [[-3, 6.5], [-1.5, 4.5], [0, 2], [1, 0]],
      },
    ],
  },
  {
    name: "Springen und fangen", ziel: "Parabeln als Schanze, als Fang und als Achterbahn.",
    bahnen: [
      {
        name: "Sprungschanze", text: "Hole Schwung und fange die Sterne im Flug. Du brauchst nicht jedes Teil.",
        tipp: "Lass die Parabel erst 2 bis 3 Einheiten rechts vom Scheitel enden. Dort geht es steil genug nach oben.",
        start: [-6.5, 8.6], vorrat: { parabel: 1, gerade: 1 }, neu: { parabel: parabel(-8, -1, 0.2, -4, 1.5) }, anfang: [], loesung: [parabel(-7.5, -0.5, 0.4, -3, 1.5)], sterne: [[-6, 5], [-3, 1.5], [0, 5.5], [3, 7], [5.5, 3.5]],
      },
      {
        name: "Anlauf nehmen", text: "Setze Rampe und Parabel aneinander.", notiz: "naht",
        tipp: "Am Übergang brauchen beide Teile ungefähr dieselbe Höhe und dieselbe Richtung.",
        start: [-7.4, 8.7], vorrat: { gerade: 1, parabel: 1 }, neu: { parabel: parabel(-3, 5, 0.2, 1, 3) }, anfang: [gerade(-8, -4, -1, 0.5)],
        loesung: [gerade(-8, -4, -1, 0.5), parabel(-4, 6, 0.2, -1.5, 3.5)], sterne: [[-6, 6.5], [-1.5, 3.5], [1, 5], [2, 6]],
      },
      {
        name: "Zwei Schüsseln", text: "Die erste Parabel wirft, die zweite fängt.",
        tipp: "Die zweite Parabel fängt weich, wenn ihr linker Rand in Flugrichtung liegt.",
        start: [-7, 8.7], vorrat: { parabel: 2 }, neu: { parabel: parabel(1, 7, 0.2, 5, 2) }, anfang: [parabel(-8, -2.5, 0.3, -4, 3)],
        loesung: [parabel(-8, -2, 0.4, -4, 3), parabel(0, 8, 0.2, 4, 1)], sterne: [[-6, 5], [-4, 3], [0, 7], [3, 5.5], [4, 1]],
      },
      {
        name: "Achterbahn", text: "Tal, Berg, Tal: Baue eine Achterbahn aus drei Parabeln.",
        tipp: "Der Berg in der Mitte ist nach unten geöffnet. Das rechte Tal ist das Spiegelbild des linken.",
        start: [-7, 6], vorrat: { parabel: 3 }, neu: { parabel: parabel(-3, 3, 0.2, 0, 3) }, anfang: [parabel(-8, -3, 0.3, -5, 1)],
        loesung: [parabel(-8, -3, 0.3, -5, 1), parabel(-3, 3, -0.2, 0, 4), parabel(3, 8, 0.3, 5, 1)], sterne: [[-5, 1], [-2.5, 3], [0, 4], [5, 1], [7, 2.5]],
      },
    ],
  },
];

const KURVEN = [
  {
    name: "Exponentialkurven", ziel: "Erst steil, dann flach, oder umgekehrt.",
    bahnen: [
      {
        name: "Steile Rutsche", text: "Diese Kurve fällt erst steil und wird dann flach.", notiz: "exp",
        tipp: "Stelle zuerst die letzte Zahl ein. Auf dieser Höhe läuft die Kurve rechts aus.",
        start: [-3.5, 8.6], vorrat: { exp: 1 }, sperre: { exp: ["a"] }, anfang: [exp(-4.5, 6, 1, 0.8, 2)], loesung: [exp(-4.5, 6, 1, 0.6, 1)], sterne: [[-3, 5.5], [0, 2], [4, 1]],
      },
      {
        name: "Nach links", text: "Jetzt soll es nach links hinuntergehen.",
        tipp: "Ist die Basis größer als 1, wächst die Kurve nach rechts.",
        start: [3.4, 8.7], vorrat: { exp: 1 }, sperre: { exp: ["a"] }, anfang: [exp(-7, 5, 1, 0.8, 1)], loesung: [exp(-7, 5, 1, 1.7, 1)], sterne: [[2.5, 5], [0, 2], [-4, 1]],
      },
      {
        name: "Der Faktor vorn", text: "Der Stern auf der y-Achse hilft dir beim Faktor vorn.",
        tipp: "Bei *x* = 0 ist die Potenz 1. Dort liegt die Kurve um genau den Faktor vorn über der gestrichelten Linie.",
        start: [-1.7, 8.7], vorrat: { exp: 1 }, anfang: [exp(-3, 8, 1, 0.7, 2)], loesung: [exp(-3, 8, 4, 0.7, 0.5)], sterne: [[-1, 6.5], [0, 4.5], [2, 2.5], [6, 1]],
      },
      {
        name: "Über die Kante", text: "Oben ist es fast eben, dann geht es immer steiler hinunter.",
        tipp: "Mit einem negativen Faktor vorn liegt die Kurve unter der gestrichelten Linie.",
        start: [-6.5, 7.9], schub: 1.5, vorrat: { exp: 1 }, anfang: [exp(-8, 5, 1, 1.5, 4)], loesung: [exp(-8, 5, -1, 1.5, 7)], sterne: [[-5, 7], [0, 6], [2.5, 4.5], [4, 2.5]],
      },
    ],
  },
  {
    name: "Wellen und Kombis", ziel: "Die Sinuskurve kommt dazu, und die Teile arbeiten zusammen.",
    bahnen: [
      {
        name: "Wellenritt", text: "Nimm Anlauf und rolle über die Wellen.", notiz: "sinus",
        tipp: "Die letzte Zahl ist die Höhe der Mittellinie, die Zahl vorn der Ausschlag nach oben und unten.",
        start: [-7.4, 8.6], vorrat: { gerade: 1, sinus: 1 }, neu: { sinus: sinus(-5, 8, 0.5, 1, 2) }, anfang: [gerade(-8, -5, -1, -1)],
        loesung: [gerade(-8, -5, -1, -1), sinus(-5, 8, 0.5, 0, 3)], sterne: [[-7, 6], [-1.5, 2.5], [1.5, 3.5], [7.5, 3.5]],
      },
      {
        name: "Rutsche und Welle", text: "Die Rutsche bringt den Schwung für die Welle.",
        tipp: "Verschiebe die Welle so, dass sie links abwärts beginnt. Dann rollt die Murmel weich hinein.",
        start: [-7.2, 8.8], vorrat: { exp: 1, sinus: 1 }, neu: { exp: exp(-8, -2, 1, 0.9, 3), sinus: sinus(-2, 8, 0.75, -2, 3) }, anfang: [],
        loesung: [exp(-8, -2, 1, 0.8, 3), sinus(-2, 8, 0.75, -4, 4)], sterne: [[-6, 7], [-4, 5.5], [1, 3.5], [4, 5]],
      },
      {
        name: "Große Kombi", text: "Drei Bauteile, fünf Sterne. Es gibt viele Wege.",
        tipp: "Fange links an und lass nach jedem Teil einmal rollen.",
        start: [-7.4, 8.6], vorrat: { exp: 2, sinus: 1 }, anfang: [],
        loesung: [exp(-8, -3, 1, 0.8, 2), sinus(-3, 3.5, 0.5, -0.5, 3), exp(4, 8, 4, 0.6, 1)], sterne: [[-7, 7], [-4, 4.5], [-0.5, 3.5], [3, 3], [6.5, 1.5]],
      },
    ],
  },
];

const TANGENTEN = [
  {
    name: "Ohne Knick", ziel: "Die Rampe an der Kurve braucht die Steigung der Kurve.",
    bahnen: [
      {
        name: "Glatt weiter", text: "Die Kurve endet bei *P*. Baue dort eine Rampe mit derselben Steigung an.", notiz: "tangente",
        tipp: "Setze *x0* in *f*′(*x*) ein. Das Ergebnis ist die Steigung der Rampe. Trifft sie die letzten Sterne nicht, verschiebe *P*.",
        start: [-5.2, 8.7], kurve: { k: [1, 0, [1, 4]], von: -5.6 }, vorrat: {}, anfangT: { x0: 4, m: 0, bis: 8 }, loesungT: { x0: 2, m: 1, bis: 8 }, sterne: [[-4, 5], [0, 1], [4, 4], [6, 6]],
      },
      {
        name: "Vom Hügel", text: "Wo muss die Murmel den Hügel verlassen? Baue bei *P* ohne Knick an.", notiz: "knick",
        tipp: "Lies die Steigung aus den letzten drei Sternen ab und suche die Stelle, an der *f*′ diesen Wert hat.",
        start: [-5.5, 8.6], schub: 0.6, kurve: HUEGEL, vorrat: {}, anfangT: { x0: 1, m: 0, bis: 8 }, loesungT: { x0: -2, m: -1, bis: 8 }, sterne: [[-4, 7.5], [0, 4], [2, 2], [3, 1]],
      },
      {
        name: "Der Sattel", text: "Die Kurve fällt, wird flach und fällt wieder.",
        tipp: "Die Rampe am Ende fällt nur sanft. Wo hat *f* genau diese Steigung?",
        start: [-4.3, 5.8], kurve: { k: [3, 0, 0, [-1, 48]], von: -5 }, vorrat: {}, anfangT: { x0: 5, m: 0, bis: 8 }, loesungT: { x0: 2, m: -0.25, bis: 8 }, sterne: [[-3, 3.5], [0, 3], [5, 2], [7, 1.5]],
      },
      {
        name: "Hügel und Tal", text: "Baue am Hügel ohne Knick an und fange die Murmel mit der Parabel.",
        tipp: "Erst die Rampe am Hügel, dann die Parabel. Lass dazwischen einmal rollen.",
        start: [-5.5, 8.6], schub: 0.6, kurve: HUEGEL, vorrat: { parabel: 1 }, neu: { parabel: parabel(1, 6, 0.3, 4, 1) }, anfangT: { x0: 1, m: 0, bis: 3 }, loesungT: { x0: -3, m: -0.75, bis: 0.5 },
        loesung: [parabel(0.5, 5.5, 0.3, 3, 1.5)], sterne: [[-3, 7], [0, 5], [3, 1.5], [5, 3]],
      },
    ],
  },
  {
    name: "Selbst ableiten", ziel: "Jetzt steht nur noch f da.",
    bahnen: [
      {
        name: "Ohne Hilfe", text: "Leite *f* selbst ab und baue bei *P* ohne Knick an.", ohneAbleitung: true,
        tipp: "Leite jedes Glied einzeln ab. Aus *x*² wird 2*x*, aus *x* wird 1, die Zahl am Ende fällt weg. Die letzten beiden Sterne zeigen, wie steil die Rampe wird.",
        start: [-5, 8.8], kurve: { k: [2, [-1, 2], [1, 8]], von: -5.6 }, vorrat: {}, anfangT: { x0: 6, m: 0, bis: 8 }, loesungT: { x0: 4, m: 0.5, bis: 8 }, sterne: [[-4, 6], [0, 2], [6, 3], [7, 3.5]],
      },
      {
        name: "Dritter Grad", text: "Leite *f* ab. Die letzten Sterne zeigen, wie steil die Rampe wird.", ohneAbleitung: true,
        tipp: "Aus *x*³ wird 3*x*². Kürze danach den Bruch vor *x*².",
        start: [-6, 8.8], kurve: { k: [4, 0, [-1, 8], [-1, 48]], von: -7.5 }, bisP: 3, vorrat: {}, anfangT: { x0: 1, m: 0, bis: 8 }, loesungT: { x0: 2, m: -0.75, bis: 8 }, sterne: [[-4, 3.5], [0, 4], [3, 2.5], [5, 1]],
      },
      {
        name: "Großes Finale", text: "Leite ab, baue ohne Knick an und nimm die Parabel als Schanze.", ohneAbleitung: true,
        tipp: "Die Murmel rollt weich in die Parabel, wenn beide am Übergang gleich steil sind.",
        start: [-3.6, 8.6], schub: 0.5, kurve: { k: [[7, 2], -1, [-1, 8]], von: -7.5 }, vorrat: { parabel: 1 }, neu: { parabel: parabel(1, 5, 0.3, 4, 1) }, anfangT: { x0: 2, m: 0, bis: 3 }, loesungT: { x0: 0, m: -1, bis: 1 },
        loesung: [parabel(1, 4.5, 0.3, 2.5, 1.5)], sterne: [[-2, 5], [0, 3.5], [2.5, 1.5], [4.5, 3], [7, 4]],
      },
    ],
  },
];

/** Ordner je Kurs: id-Vorsatz, Kapitel mit Bahnen, zuletzt die Zufallsbahnen */
const kurs = (vorsatz, kapitel) => {
  let nr = 0;
  const fertig = kapitel.map((k) => ({ ...k, bahnen: k.bahnen.map((b) => ({ id: `${vorsatz}-${(nr += 1)}`, ...b })) }));
  fertig.at(-1).bahnen.push({ id: `${vorsatz}-zufall`, name: "Zufallsbahn", zufall: vorsatz, text: "Diese Bahn gibt es nur einmal. Findest du einen Weg?", tipp: "Baue von links nach rechts und lass nach jedem Teil einmal rollen.", start: [-7.4, 8.6], sterne: [], vorrat: {} });
  return fertig;
};
export const KAPITEL = {
  geraden: kurs("murmel-geraden", GERADEN),
  parabeln: kurs("murmel-parabeln", PARABELN),
  kurven: kurs("murmel-kurven", KURVEN),
  tangenten: kurs("murmel-tangenten", TANGENTEN),
};
export const BAHNEN = Object.values(KAPITEL).flatMap((kapitel) => kapitel.flatMap((k) => k.bahnen));
