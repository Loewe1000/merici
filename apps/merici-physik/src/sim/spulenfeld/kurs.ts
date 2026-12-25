// Kurs „Magnetfelder ausmessen“ am Magnetfeld-Labor: eine Untersuchung zur Frage, wie man ein Magnetfeld genau so stark baut, wie man es braucht.
//   1 Felder sichtbar machen: Kompass am Draht, Feldlinien und Faustregel, Spule als Magnet (auch mit Stabmagnet und Spänen)
//   2 Eine Zahl fürs Feld: Flussdichte und Hallsonde, Sonde abgleichen und ausrichten, Feld entlang der Achse
//   3 Was das Feld stark macht: B und I (Messauftrag), Feld auf Bestellung, Länge und Windungen, Eisenkern und Permeabilitätszahl
//   4 Das Feld berechnen (eA): Formel der langen Spule, 3 mT herstellen und nachmessen, Windungszahl der Spule X (Messauftrag)
//   5 Genau hinsehen (eA): kurze Spulen, magnetische Feldkonstante (Messauftrag)
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { K, MU0, TARA0, einstellungsKennung, spuleB } from "./physik";

/** Regler, die in den Messbank-Leveln feststehen */
const TISCHSPERRE = ["quelle"];

const L_DRAHT: KursLevel = {
  id: "spf-1-draht",
  titel: "Die Nadel neben dem Draht",
  sim: "spulenfeld",
  lernziel: "Du erkennst, dass ein stromdurchflossener Draht von einem Magnetfeld umgeben ist, das um ihn herumläuft (gA).",
  anknuepfung: "Ein Stabmagnet ist so stark, wie er nun einmal ist. Strom kann man dagegen einstellen. Macht auch Strom ein Magnetfeld?",
  aufgabe: "Ein Draht führt senkrecht durch den Tisch, daneben liegt eine Kompassnadel. Noch fließt kein Strom: Sie zeigt nach Norden. Was tut die Nadel, wenn du das Netzgerät einschaltest?",
  ablauf: {
    vermuten: "Ein Draht führt senkrecht durch den Tisch, daneben liegt eine Kompassnadel. Noch fließt kein Strom, sie zeigt nach Norden.",
    tun: [
      { titel: "Strom an", text: "Schalte das Netzgerät ein und beobachte die Nadel.", regler: ["strom"], bild: "sf-tisch", bis: [{ groesse: "strom", ist: true, beschreibung: "Schalte das Netzgerät ein" }] },
      { titel: "Nadel setzen", text: "Setze die Nadel an verschiedene Stellen rund um den Draht.", regler: ["kx", "kz"], bild: "sf-tisch" },
      { titel: "Probieren", text: "Pole die Anschlüsse um oder streue Feilspäne, wenn du magst. Beobachte, was sich ändert.", regler: ["umgepolt", "spaene"], bild: "sf-tisch" },
    ],
  },
  setup: { start: { versuch: 0, quelle: 1, strom: false, umgepolt: false, kx: 0, kz: 0.04, spaene: false }, gesperrt: TISCHSPERRE, schema: false, werkzeuge: [] },
  anzeigen: ["sf-tisch"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wohin zeigt die rote Spitze bei eingeschaltetem Strom ungefähr?",
      optionen: ["zum Draht hin, weil er sie anzieht", "längs eines Kreises, der um den Draht herumläuft", "weiter nach Norden, Kupfer ist ja unmagnetisch"],
      richtig: 1,
    },
    versuch: [{ groesse: "strom", ist: true, beschreibung: "Schalte das Netzgerät ein" }],
    begruendung: {
      frage: "Wie passt das zu dem, was du siehst? Setze die Nadel auch an andere Stellen rund um den Draht.",
      optionen: [
        "Der geladene Draht zieht die Nadel elektrisch an sich heran.",
        "Nur das Kupfer wird magnetisch, und die Nadel zeigt auf seine Mitte.",
        "Um den stromführenden Draht liegt ein Magnetfeld, das ringförmig um ihn läuft.",
      ],
      richtig: 2,
      rueckmeldungen: [
        "Setze die Nadel an mehrere Stellen rund um den Draht: Zeigt sie dort jeweils zu ihm hin?",
        "Ohne Strom lag der Draht auch da und die Nadel zeigte nach Norden. Was ist neu, und wohin zeigt die Spitze an verschiedenen Orten?",
        null,
      ],
      erklaerung: "Fließt Strom, entsteht um den Draht ein Magnetfeld. Die Nadel stellt sich an jedem Ort längs eines Kreises um den Draht ein. Mit Strom hat man also ein Magnetfeld, das man ein- und ausschalten kann.",
    },
  },
  tipps: [
    "Schalte das Netzgerät ein und beobachte die Nadel. Setze sie dann an verschiedene Stellen rund um den Draht.",
    "Vergleiche an jedem Ort die Richtung der roten Spitze mit der Verbindungslinie zum Draht.",
    "Setze die Nadel nacheinander vor, rechts, hinter und links vom Draht. Stelle dir die vier Spitzen als eine Bahn vor.",
  ],
  verstaendnis: {
    frage: "Du vertauschst die Anschlüsse am Netzgerät. Was passiert mit der Nadel?",
    optionen: ["Sie zeigt in die entgegengesetzte Richtung.", "Sie bleibt genau so stehen wie vorher.", "Sie zeigt nun zum Draht hin."],
    richtig: 0,
    erklaerung: "Fließt der Strom andersherum, läuft auch das Feld andersherum um den Draht. Probiere es mit dem Schalter aus.",
  },
  kriterien: "Fehlvorstellungen: Anziehung durch den Draht (elektrisch oder magnetisch), Kupfer als Magnet. Das Erdfeld dreht die Nadel nur wenig gegen den Kreis.",
  musterloesung: { zustand: { strom: true }, vorhersage: { wahl: 1, begruendung: 2 } },
};

const E_LINIEN: ErklaerLevel = {
  art: "erklaeren",
  id: "spf-e1-linien",
  titel: "Feldlinien und die rechte Faust",
  lernziel: "Du liest aus Feldlinienbildern Richtung und Stärke eines Magnetfelds und wendest die Rechte-Faust-Regel an (gA).",
  anknuepfung: "Die Nadel zeigt an jedem Ort eine andere Richtung. Ein Bild fasst alle diese Richtungen zusammen.",
  bloecke: [
    { typ: "text", text: "Eine Feldlinie folgt der Nadel: Sie zeigt an jedem Ort die Richtung, in die die Nordspitze zeigt. Wo die Linien dicht liegen, ist das Feld stark." },
    { typ: "bild", bild: "spulenfeld-linien", unterschrift: "Feldlinien von oben. Beim Draht fließt der Strom aus der Zeichnung heraus auf dich zu." },
    { typ: "text", text: "Beim Stabmagneten laufen die Linien außen vom Nordpol (N) zum Südpol (S). Eisenfeilspäne legen sich längs der Linien, zeigen aber nicht, in welche Richtung sie laufen. Den Stabmagneten untersuchst du im nächsten Versuch selbst." },
    { typ: "merke", text: "Rechte-Faust-Regel: Zeigt der Daumen der rechten Hand in die technische Stromrichtung (vom Pluspol zum Minuspol), so zeigen die gekrümmten Finger die Richtung der Feldlinien um den Draht." },
  ],
  fragen: [
    {
      frage: "Der Strom fließt in einem senkrechten Draht nach unten. Wie laufen die Feldlinien, wenn du von oben schaust?",
      optionen: ["im Uhrzeigersinn um den Draht", "gegen den Uhrzeigersinn um den Draht", "vom Draht weg nach außen"],
      richtig: 0,
      erklaerung: "Halte den rechten Daumen nach unten und schau von oben auf die Finger. Magnetfeldlinien beginnen nicht am Draht, sie laufen um ihn herum.",
    },
    {
      frage: "An welcher Stelle eines Feldlinienbilds ist das Magnetfeld am stärksten?",
      optionen: ["wo die Linien weit auseinander liegen", "wo die Linien dicht beieinander liegen", "überall gleich, die Linien zeigen nur die Richtung"],
      richtig: 1,
      erklaerung: "Die Dichte der Linien ist ein Maß für die Stärke. Nahe an den Polen und nahe am Draht liegen sie eng.",
    },
  ],
};

const L_SPULE: KursLevel = {
  id: "spf-2-spule",
  titel: "Viele Windungen werden ein Magnet",
  sim: "spulenfeld",
  lernziel: "Du erkennst, dass eine Spule außen wie ein Stabmagnet wirkt und dass die Feldlinien im Innern zurück zum Nordende laufen (gA).",
  anknuepfung: "Ein Draht gibt ein schwaches Feld im Kreis. Wickelst du ihn viele Male auf, addieren sich die Felder der Windungen.",
  aufgabe: "Eine Spule liegt halb im Tisch, die Nadel kommt auch hinein. Mit Strom wirkt die Spule außen wie ein Stabmagnet mit Nordende rechts. Wohin zeigt die rote Spitze innen?",
  ablauf: {
    vermuten: "Eine Spule liegt halb im Tisch. Mit Strom wirkt sie außen wie ein Stabmagnet mit Nordende rechts.",
    tun: [
      { titel: "Strom an", text: "Schalte das Netzgerät ein und beobachte die Nadel.", regler: ["strom"], bild: "sf-tisch", bis: [{ groesse: "strom", ist: true, beschreibung: "Schalte das Netzgerät ein" }] },
      { titel: "Nadel hinein", text: "Setze die Nadel mitten in die Spule. Schau, wohin die rote Spitze zeigt.", regler: ["kx", "kz"], bild: "sf-tisch" },
    ],
  },
  setup: { start: { versuch: 0, quelle: 2, strom: false, umgepolt: false, kx: 0, kz: 0.07, spaene: false }, schema: false, werkzeuge: [] },
  anzeigen: ["sf-tisch"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Außen an der Längsseite wird die Nadel nach links zeigen. Wohin zeigt sie in der Spule?",
      optionen: ["nach links, genau wie außen an der Seite", "nach rechts, zum Nordende hin", "nach Norden, innen heben sich die Windungen auf"],
      richtig: 1,
    },
    versuch: [
      { groesse: "strom", ist: true, beschreibung: "Schalte das Netzgerät ein" },
      { groesse: "kompassOrt", ist: "innen", beschreibung: "Setze die Nadel mitten in die Spule" },
    ],
    begruendung: {
      frage: "Wie erklärst du, was du gesehen hast?",
      optionen: [
        "Die Feldlinien sind geschlossen: Außen vom Nord- zum Südende, innen wieder zurück.",
        "Die Feldlinien beginnen am Nordende und enden am Südende, innen wie außen.",
        "Innen ist die Nadel so nah am Draht, dass sie zufällig irgendwohin zeigt.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Würden die Linien innen genauso laufen wie an der Seite, zeigte die Nadel innen wie außen. Vergleiche beide Stellen.",
        "Schiebe die Nadel im Innern hin und her. Ändert sich ihre Richtung dabei zufällig oder bleibt sie gleich?",
      ],
      erklaerung: "Magnetfeldlinien haben keinen Anfang und kein Ende. Außen laufen sie vom Nordende zum Südende, im Innern der Spule vom Südende zum Nordende zurück.",
    },
  },
  fragen: { nachher: "Schalte beim Aufbau auf den Stabmagneten um und streue Feilspäne. Wo gleicht sein Feld dem der Spule?" },
  tipps: [
    "Schalte das Netzgerät ein. Setze die Nadel zuerst rechts neben die Spule, dann an die Längsseite, dann ins Innere.",
    "Tippe in der Draufsicht zwischen die beiden Reihen der Kupferpunkte: Dort ist das Innere der Spule.",
    "Folge einer Linie: Rechts tritt sie aus der Spule aus, außen läuft sie nach links, links tritt sie wieder ein. Wohin geht sie dann?",
  ],
  verstaendnis: {
    frage: "Du vertauschst die Anschlüsse der Spule. Was ändert sich?",
    optionen: ["Nord- und Südende tauschen die Seiten.", "Das Feld wird nur innen umgekehrt.", "Das Feld wird schwächer."],
    richtig: 0,
    erklaerung: "Mit der Stromrichtung kehrt sich das ganze Feld um, innen und außen. Seine Stärke bleibt gleich, weil der Strom gleich groß ist.",
  },
  kriterien: "Fehlvorstellung: Feldlinien beginnen am Nordpol und enden am Südpol. Bei der Spule sieht man, dass sie im Innern weiterlaufen.",
  musterloesung: { zustand: { strom: true, kz: 0 }, vorhersage: { wahl: 1, begruendung: 0 } },
};

const E_FLUSSDICHTE: ErklaerLevel = {
  art: "erklaeren",
  id: "spf-e2-flussdichte",
  titel: "Spulenfeld, Flussdichte, Hallsonde",
  lernziel: "Du nennst die magnetische Flussdichte als Maß für die Stärke eines Feldes und weißt, was eine Hallsonde anzeigt (gA).",
  anknuepfung: "Nadel für Nadel hast du das Feld der Spule abgetastet. Wie sieht es im Ganzen aus, und wie stark ist es?",
  bloecke: [
    { typ: "bild", bild: "spulenfeld-spule", unterschrift: "Spule mit 16 Windungen: Feldlinien von oben, Stromrichtung von vorn." },
    { typ: "merke", text: "Feld einer Spule: Die Feldlinien sind geschlossen. Innen laufen sie parallel und dicht (das Feld ist gleichmäßig), außen wie beim Stabmagneten. Nordende mit der rechten Faust: Die gekrümmten Finger zeigen in die technische Stromrichtung der Windungen, dann zeigt der Daumen zum Nordende." },
    { typ: "text", text: "Die Stärke heißt magnetische Flussdichte $B$. Ihre Einheit ist das Tesla ($\\mathsf{T}$). Das Erdfeld hat etwa $0{,}05\\,\\mathsf{mT}$, ein kleiner Magnet am Pol etwa $100\\,\\mathsf{mT}$." },
    { typ: "text", text: "$B$ hat die Richtung der Feldlinien. Festgelegt ist $B$ über die Kraft $F$ auf ein Leiterstück der Länge $l$ (die Länge im Feld) quer zum Feld, in dem der Strom $I$ fließt:\n$B = \\frac{F}{I \\cdot l}$\n$I$ und $l$ gehören hier zum Leiterstück im Feld, nicht zur Spule. Die Kraft $F$ wächst mit beiden, deshalb hängt $B$ nicht davon ab. Messen kann man $F$ mit einer Stromwaage.\nDu misst $B$ mit einer Hallsonde, einem flachen Plättchen. Sie spürt nur den Anteil des Feldes, der senkrecht durch die Fläche geht." },
    { typ: "bild", bild: "spulenfeld-hall", unterschrift: "n ist die Senkrechte auf dem Plättchen." },
    { typ: "merke", text: "Flussdichte $B$: Stärke und Richtung eines Magnetfelds, Einheit $\\mathsf{T}$. Die Hallsonde zeigt den vollen Wert, wenn ihr Plättchen quer zu den Feldlinien steht. Schräg zeigt sie $B \\cdot \\cos(\\alpha)$, mit $\\alpha$ zwischen Feld und Senkrechter auf dem Plättchen. Vor dem Messen wird sie ohne Strom auf null gestellt (Nullabgleich)." },
  ],
  fragen: [
    {
      frage: "Das Plättchen liegt genau längs der Feldlinien. Was zeigt das Teslameter nach dem Nullabgleich?",
      optionen: ["den vollen Wert von $B$", "etwa die Hälfte von $B$", "ungefähr null"],
      richtig: 2,
      erklaerung: "Liegen die Feldlinien in der Ebene des Plättchens, geht keine Linie hindurch. Die Sonde misst nur den Anteil senkrecht zur Fläche.",
    },
    {
      frage: "Wozu dient der Nullabgleich?",
      optionen: [
        "Er zieht eine Anzeige ab, die die Sonde auch ohne Spulenfeld liefert.",
        "Er macht die Sonde empfindlicher, sodass sie schwache Felder erkennt.",
        "Er stellt den Spulenstrom auf null, damit die Sonde nicht heiß wird.",
      ],
      richtig: 0,
      erklaerung: "Die Sonde zeigt auch ohne Spulenfeld etwas an, etwa weil ihre Elektronik leicht daneben liegt. Diesen Wert zieht der Abgleich ab. Den Strom ändert er nicht.",
    },
  ],
};

const L_SONDE: KursLevel = {
  id: "spf-3-sonde",
  titel: "Die Sonde richtig einsetzen",
  sim: "spulenfeld",
  lernziel: "Du stellst eine Hallsonde richtig ein: Nullabgleich ohne Strom, Ort und Ausrichtung des Plättchens (gA).",
  anknuepfung: "Jetzt hast du das Teslameter vor dir. So wie es hier steht, würde es dich belügen.",
  aufgabe: "Lange Spule, Sonde auf der Schiene: Richte alles her, sodass das Teslameter die Flussdichte in der Spulenmitte bei $2\\,\\mathsf{A}$ richtig anzeigt. Schau zuerst, was es ohne Strom anzeigt.",
  ablauf: {
    tun: [{ titel: "Einrichten", text: "Richte alles so ein, dass das Teslameter die Flussdichte in der Spulenmitte bei $2\\,\\mathsf{A}$ richtig anzeigt. Schau zuerst, was es ohne Strom zeigt.", regler: ["I", "x", "winkel"], bild: "sf-tesla" }],
  },
  setup: { start: { versuch: 1, spule: 0, N: 300, l: 0.4, I: 0, x: 0.1, winkel: 60, tara: 0 }, gesperrt: ["N", "l", "kern"], schema: false, werkzeuge: [] },
  anzeigen: ["sf-tesla"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "abgeglichen", ist: true, beschreibung: "Der Nullabgleich soll ohne Strom gemacht sein" },
      { groesse: "mitte", ist: true, beschreibung: "Die Sonde soll in der Spulenmitte sitzen (auf 2 cm)" },
      { groesse: "ausgerichtet", ist: true, beschreibung: "Das Plättchen soll quer zur Spulenachse stehen (auf 5° genau)" },
      { groesse: "I", wert: 2, tol: 0.01, beschreibung: "Der Spulenstrom soll 2 A sein" },
    ],
  },
  tipps: [
    "Ohne Strom hat die Spule kein Feld. Was das Teslameter dann anzeigt, ist ein Fehler der Sonde.",
    "Erst den Strom auf null und den Nullabgleich drücken, danach Ort und Drehung einstellen und den Strom hochregeln.",
    "Die Spulenmitte liegt bei $x = 0$. Quer zur Achse heißt Winkel $\\alpha = 0^{\\circ}$: Die Senkrechte des Plättchens zeigt dann längs der Spule.",
  ],
  fragen: { nachher: "Drehe die Sonde bei $2\\,\\mathsf{A}$ langsam von $0^{\\circ}$ bis $90^{\\circ}$ und beobachte die Anzeige. Welcher Wert gehört zu $60^{\\circ}$?" },
  verstaendnis: {
    frage: "Jemand drückt den Nullabgleich, während $2\\,\\mathsf{A}$ fließen. Was zeigt das Teslameter danach?",
    optionen: [
      "Bei $2\\,\\mathsf{A}$ null und ohne Strom einen negativen Wert.",
      "Bei $2\\,\\mathsf{A}$ den richtigen Wert und ohne Strom null.",
      "Bei $2\\,\\mathsf{A}$ den doppelten Wert und ohne Strom null.",
    ],
    richtig: 0,
    erklaerung: "Der Abgleich zieht den gerade angezeigten Wert ab, auch wenn er vom Spulenfeld stammt. Ohne Strom fehlt dann das Feld, und die Anzeige wird negativ.",
  },
  kriterien: "Häufige Fehler: Nullabgleich mit Strom, Plättchen schräg, Sonde am Spulenende.",
  musterloesung: { zustand: { I: 2, x: 0, winkel: 0, tara: TARA0 } },
};

const L_ACHSE: KursLevel = {
  id: "spf-4-achse",
  titel: "Vorhersage: Am Ende der Spule",
  sim: "spulenfeld",
  lernziel: "Du erkennst, dass das Feld im Innern einer langen Spule fast überall gleich ist und zu den Enden auf etwa die Hälfte sinkt (gA).",
  anknuepfung: "In der Mitte zeigt das Teslameter jetzt richtig. Aber ist das Feld überall in der Spule so?",
  aufgabe: "Die Spule reicht von $-20\\,\\mathsf{cm}$ bis $20\\,\\mathsf{cm}$, die Sonde sitzt bei $x = 0$. Du schiebst sie bis genau ans Spulenende. Schätze zuerst, miss dann.",
  ablauf: {
    vermuten: "Die Spule reicht von $-20\\,\\mathsf{cm}$ bis $20\\,\\mathsf{cm}$, die Sonde sitzt in der Mitte bei $x = 0$.",
    tun: [{ titel: "Schieben", text: "Lies den Wert in der Mitte ab. Schiebe die Sonde dann auf $x = 20\\,\\mathsf{cm}$, genau ans Spulenende.", regler: ["x"], bild: "sf-tesla" }],
  },
  setup: { start: { versuch: 1, spule: 0, N: 300, l: 0.4, I: 3, x: 0, winkel: 0, tara: TARA0 }, gesperrt: ["N", "l", "I", "winkel", "kern", "tara"], schema: false, werkzeuge: [] },
  anzeigen: ["sf-tesla"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Wie groß ist die Flussdichte genau am Spulenende, verglichen mit der Mitte?",
      optionen: ["etwa genauso groß wie in der Mitte", "etwa halb so groß wie in der Mitte", "praktisch null wie weit außerhalb"],
      richtig: 1,
    },
    versuch: [{ groesse: "x", wert: 0.2, tol: 0.006, beschreibung: "Schiebe die Sonde auf x = 20 cm" }],
    begruendung: {
      frage: "Warum? Fahre auch Stellen dazwischen und außerhalb an.",
      optionen: [
        "Am Ende wirken Windungen nur noch von einer Seite, die andere Hälfte fehlt.",
        "Am Ende hören die Feldlinien auf, deshalb gibt es dort nur noch wenige.",
        "Entlang der Wicklung wird der Strom schwächer, am Ende ist er halb so groß.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Feldlinien haben kein Ende, das hast du an der Spule auf dem Tisch gesehen. Überlege, welche Windungen an der Sonde noch ganz nah sind.",
        "In einem Draht ohne Abzweigung ist der Strom überall gleich groß. Überlege, welche Windungen an der Sonde noch ganz nah sind.",
      ],
      erklaerung: "In der Mitte liegen auf beiden Seiten nahe Windungen. Am Ende fehlt eine Seite, und es bleibt etwa die Hälfte. Im Innern, weit weg von den Enden, ist das Feld fast überall gleich (homogen).",
    },
  },
  tipps: [
    "Stelle den Ort der Sonde auf $20\\,\\mathsf{cm}$ und vergleiche die Anzeige mit dem Wert aus der Mitte.",
    "Fahre in Schritten von $5\\,\\mathsf{cm}$ von der Mitte nach außen. Wo ändert sich die Anzeige stark, wo fast nicht?",
    "Teile den Wert am Ende durch den Wert in der Mitte. Denke dir die Spule am Ende verlängert: Welcher Teil fehlt?",
  ],
  verstaendnis: {
    frage: "Du willst ein Teil in ein gleichmäßiges Magnetfeld legen. Wohin in der langen Spule?",
    optionen: ["in die Mitte, weit weg von beiden Enden", "an ein Ende, dort ist es gut zugänglich", "außen neben die Wicklung"],
    richtig: 0,
    erklaerung: "In der Mitte ändert sich $B$ über einige Zentimeter kaum. An den Enden fällt es ab, außen ist es sehr schwach.",
  },
  kriterien: "Aufgegriffene Fehlvorstellungen: Feldlinien enden am Spulenende, Strom wird in der Wicklung verbraucht.",
  musterloesung: { zustand: { x: 0.2 }, vorhersage: { wahl: 1, begruendung: 0 } },
};

const L_STROM: KursLevel = {
  id: "spf-5-strom",
  titel: "Messauftrag: Flussdichte und Strom",
  sim: "spulenfeld",
  messauftrag: true,
  lernziel: "Du zeigst mit einer eigenen Messreihe, dass die Flussdichte in der Spule proportional zum Strom ist, und bestimmst, wie viel jedes Ampere bringt (gA).",
  anknuepfung: "In der Mitte ist das Feld gleichmäßig. Wie ändert es sich, wenn du am Netzgerät drehst?",
  aufgabe: "Wie hängt $B$ in der Spulenmitte vom Strom ab? Netzgerät und abgeglichene Hallsonde stehen bereit. Nimm mindestens vier Messwerte nach deinem Messplan. Gib dann an, wie viel Millitesla jedes Ampere bringt.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Miss mindestens viermal nach deinem Messplan. Tippe jedes Mal auf „Messwert übernehmen“ und trage die Zahl vom Teslameter ein.", regler: ["N", "l", "I"], bild: "sf-tesla" }],
    auswerten: "Lies an deiner Messung ab, wie viel Millitesla jedes Ampere bringt. Gib den Wert in $\\mathsf{\\frac{mT}{A}}$ ein.",
  },
  setup: { start: { versuch: 1, spule: 0, N: 300, l: 0.4, I: 0, x: 0, winkel: 0, tara: TARA0, ablesen: 1 }, gesperrt: ["x", "winkel", "kern", "tara"], schema: false, werkzeuge: ["tabelle", "auswertung"], auswertungen: ["B-I-s"], ergebnisVerbergen: true, steigungVerbergen: true },
  anzeigen: ["sf-tesla"],
  // Steigung der langen Spule bei 300 Windungen auf 40 cm, in T/A
  ziel: { typ: "ergebnis", groesse: "s", wert: spuleB(300, 0.4, 1, 0), relTol: 0.05, einheit: "T/A", anzeige: { einheit: "mT/A", faktor: 1000 }, auswertung: "B-I-s", mindest: 4 },
  messplan: [
    { frage: "Was veränderst du von Messung zu Messung?", optionen: ["den Strom $I$", "Strom und Windungszahl zugleich", "nichts, ich wiederhole nur"], richtig: 0, erklaerung: "Du brauchst eine Größe, die du gezielt änderst. Ändern sich zwei zugleich oder gar keine, erkennst du keinen Zusammenhang." },
    { frage: "Was hältst du dabei fest?", optionen: ["die Spule und den Ort der Sonde", "den Strom und die Spule", "nur die Länge der Spule"], richtig: 0, erklaerung: "Der Strom ist das, was du veränderst. Fest bleiben muss alles andere, was auf die Anzeige wirken kann." },
    { frage: "Was trägst du auf?", optionen: ["$B$ über $I$", "$B$ über der Nummer der Messung", "$I$ über der Nummer der Messung"], richtig: 0, erklaerung: "Im Diagramm sollen die beiden Größen stehen, deren Zusammenhang du suchst." },
  ],
  tipps: [
    "Stelle zuerst einen Strom ein, tippe auf „Messwert übernehmen“ und lies dann die Zahl am Teslameter ab.",
    "Nimm Ströme, die weit auseinander liegen, zum Beispiel ungefähr $1$, $2$, $3$ und $4\\,\\mathsf{A}$.",
    "Trage die Anzeige mit allen Ziffern ein. Lies dann an der Geraden ab: Sind es zum Beispiel bei $4\\,\\mathsf{A}$ genau $2{,}0\\,\\mathsf{mT}$, bringt jedes Ampere $0{,}50\\,\\mathsf{mT}$.",
  ],
  fragen: { nachher: "Die letzte Stelle am Teslameter ist auf etwa $0{,}01\\,\\mathsf{mT}$ unsicher. Bei welchem deiner Ströme macht das anteilig am meisten aus? Was folgt daraus für die Wahl der Ströme?" },
  verstaendnis: {
    frage: "Bei $2\\,\\mathsf{A}$ zeigt das Teslameter $1{,}9\\,\\mathsf{mT}$. Was zeigt es bei $3\\,\\mathsf{A}$ an derselben Stelle?",
    optionen: ["etwa $2{,}9\\,\\mathsf{mT}$", "etwa $3{,}8\\,\\mathsf{mT}$", "etwa $4{,}3\\,\\mathsf{mT}$"],
    richtig: 0,
    erklaerung: "$B$ ist proportional zum Strom: Das $1{,}5$-fache an Strom gibt das $1{,}5$-fache an Flussdichte.",
  },
  kriterien: "Messen am Gerät, Ursprungsgerade erkennen, Steigung bestimmen (auf 5 %). Messunsicherheit: Bei kleinen Strömen wiegt die letzte Stelle am meisten.",
  musterloesung: { messreihe: [{ I: 1 }, { I: 2 }, { I: 3 }, { I: 4 }] },
};

const L_EINSTELLEN: KursLevel = {
  id: "spf-11-einstellen",
  titel: "Ein Feld auf Bestellung",
  sim: "spulenfeld",
  lernziel: "Du liest aus deiner Messung ab, welcher Strom ein gewünschtes Feld erzeugt, stellst ihn ein und prüfst nach (gA).",
  anknuepfung: "Du weißt jetzt, wie viel Feld jedes Ampere bringt. Damit kannst du auch rückwärts gehen: vom gewünschten Feld zum Strom.",
  aufgabe: "Du brauchst in der Spulenmitte $2{,}5\\,\\mathsf{mT}$, mit derselben Spule wie eben. Bestimme aus deiner Messung den nötigen Strom und stelle ihn ein. Das Teslameter ist noch nicht angeschlossen. Prüfe zum Schluss mit „Nachmessen“.",
  ablauf: {
    tun: [{ titel: "Einstellen", text: "Du brauchst $2{,}5\\,\\mathsf{mT}$ in der Spulenmitte. Bestimme aus deiner Messung den Strom, stelle ihn ein und tippe auf „Nachmessen“.", regler: ["I"], bild: "sf-tesla" }],
  },
  setup: { start: { versuch: 1, spule: 0, N: 300, l: 0.4, I: 0, x: 0, winkel: 0, tara: TARA0, tesla: false }, gesperrt: ["N", "l", "x", "winkel", "kern", "tara"], schema: false, werkzeuge: [] },
  anzeigen: ["sf-tesla"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "B", wert: 0.0025, tol: 0.00004, beschreibung: "Das Feld soll 2,5 mT stark sein", zuViel: "Das Feld ist zu stark, stelle weniger Strom ein", zuWenig: "Das Feld ist zu schwach, stelle mehr Strom ein" },
      { groesse: "nachgemessen", ist: true, beschreibung: "Du sollst bei deiner Einstellung nachgemessen haben" },
    ],
  },
  tipps: [
    "Deine Steigung sagt, wie viel Millitesla jedes Ampere bringt. Weißt du sie nicht mehr, stelle $1\\,\\mathsf{A}$ ein und drücke „Nachmessen“.",
    "Frage dich, wie oft der Beitrag von einem Ampere in $2{,}5\\,\\mathsf{mT}$ passt.",
    "Ein Beispiel: Bringt jedes Ampere $0{,}50\\,\\mathsf{mT}$, braucht man für $2{,}0\\,\\mathsf{mT}$ genau $4\\,\\mathsf{A}$. Rechne so mit deiner Steigung und $2{,}5\\,\\mathsf{mT}$.",
  ],
  verstaendnis: {
    frage: "Wann darfst du den Strom nicht mehr aus deiner Geraden ablesen?",
    optionen: ["wenn die Sonde am Spulenende sitzt", "wenn du den Strom vorher nicht gemessen hast", "wenn du das Netzgerät neu eingeschaltet hast"],
    richtig: 0,
    erklaerung: "Die Gerade gilt für diese Spule und diesen Ort der Sonde. Zwischen den Messwerten darfst du ablesen, und Ausschalten ändert nichts.",
  },
  kriterien: "Die eigene Messung rückwärts nutzen, ohne Formel: Strom bestimmen, einstellen, nachmessen.",
  musterloesung: { zustand: { I: 2.65, nach: einstellungsKennung({ N: 300, l: 0.4, I: 2.65 }) } },
};

const L_LAENGE: KursLevel = {
  id: "spf-6-laenge",
  titel: "Vorhersage: Spule auseinanderziehen",
  sim: "spulenfeld",
  lernziel: "Du erkennst, dass es auf die Windungen je Länge ankommt, nicht auf die Windungszahl allein (gA).",
  anknuepfung: "Der Strom bestimmt das Feld. Aber auch die Spule selbst lässt sich verändern.",
  aufgabe: "Die Spule hat $300$ Windungen auf $20\\,\\mathsf{cm}$, der Strom ist fest. Du ziehst sie auf $40\\,\\mathsf{cm}$ auseinander: gleiche Windungen, gleicher Strom. Was macht die Flussdichte in der Mitte?",
  ablauf: {
    vermuten: "Die Spule hat $300$ Windungen auf $20\\,\\mathsf{cm}$, der Strom ist fest. Gleich ziehst du sie auf $40\\,\\mathsf{cm}$ auseinander.",
    tun: [
      { titel: "Auseinander", text: "Lies den Wert bei $20\\,\\mathsf{cm}$ Länge ab. Ziehe die Spule dann auf $40\\,\\mathsf{cm}$ und lies wieder ab.", regler: ["l"], bild: "sf-tesla", bis: [{ groesse: "l", wert: 0.4, tol: 0.001, beschreibung: "Ziehe die Spule auf 40 cm" }] },
      { titel: "Windungen", text: "Lass $40\\,\\mathsf{cm}$ Länge und stelle $100$ statt $300$ Windungen ein. Lies wieder ab.", regler: ["N"], bild: "sf-tesla" },
    ],
  },
  setup: { start: { versuch: 1, spule: 0, N: 300, l: 0.2, I: 2, x: 0, winkel: 0, tara: TARA0 }, gesperrt: ["I", "x", "winkel", "kern", "tara"], schema: false, werkzeuge: [] },
  anzeigen: ["sf-tesla"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Die Länge wird doppelt so groß. Die Flussdichte in der Mitte wird dann …",
      optionen: ["etwa halb so groß", "etwa gleich groß", "etwa doppelt so groß"],
      richtig: 0,
    },
    versuch: [
      { groesse: "l", wert: 0.4, tol: 0.001, beschreibung: "Ziehe die Spule auf 40 cm" },
      { groesse: "N", wert: 100, tol: 0.5, beschreibung: "Lies bei 40 cm den Wert ab und stelle dann 100 statt 300 Windungen ein" },
    ],
    begruendung: {
      frage: "Wie erklärst du, was beim Auseinanderziehen passiert ist?",
      optionen: [
        "Entscheidend ist die Windungszahl, und die ist gleich geblieben.",
        "Auf jedem Zentimeter liegen nur noch halb so viele Windungen.",
        "Die längere Spule hat mehr Platz, in dem sich das Feld verteilen muss.",
      ],
      richtig: 1,
      rueckmeldungen: [
        "Du hast gesehen, dass sich der Wert geändert hat, obwohl $N$ gleich blieb. Was liegt in der Nähe der Sonde jetzt anders?",
        null,
        "Das Feld ist kein Stoff, der sich auf ein Volumen verteilt. Überlege, wie viele Windungen nahe an der Sonde liegen.",
      ],
      erklaerung: "Zur Flussdichte tragen vor allem die Windungen nahe der Sonde bei. Zieht man die Spule auf die doppelte Länge, liegen je Zentimeter halb so viele Windungen, und $B$ halbiert sich. Mit 100 statt 300 Windungen auf derselben Länge bleibt ein Drittel: $B$ wächst mit den Windungen je Länge.",
    },
  },
  tipps: [
    "Stelle die Länge auf $40\\,\\mathsf{cm}$ und vergleiche die Anzeige mit dem Wert bei $20\\,\\mathsf{cm}$.",
    "Zähle in der Zeichnung beim Teslameter, wie dicht die Windungen vorher und nachher liegen.",
    "Rechne Windungen je Zentimeter aus: $\\frac{300}{20}$ und $\\frac{300}{40}$. Vergleiche das mit dem Verhältnis der beiden Messwerte.",
  ],
  verstaendnis: {
    frage: "Du verdoppelst Länge und Windungszahl zugleich, der Strom bleibt. Was macht $B$?",
    optionen: ["Es bleibt etwa gleich.", "Es wird etwa doppelt so groß.", "Es wird etwa viermal so groß."],
    richtig: 0,
    erklaerung: "Die Windungen je Länge bleiben gleich, also bleibt auch $B$ gleich.",
  },
  kriterien: "Fehlvorstellung: nur die Windungszahl zählt.",
  musterloesung: { zustand: { l: 0.4, N: 100 }, vorhersage: { wahl: 0, begruendung: 1 } },
};

const E_FORMEL: ErklaerLevel = {
  art: "erklaeren",
  id: "spf-e3-formel",
  titel: "Die Formel der langen Spule",
  lernziel: "Du berechnest die Flussdichte in einer langen Spule aus Strom, Windungszahl und Länge (eA).",
  anknuepfung: "Mehr Strom, mehr Feld. Weniger Windungen je Länge, weniger Feld. Das passt in eine Gleichung.",
  bloecke: [
    { typ: "text", text: "Du hast gesehen: $B$ ist proportional zu $I$. Und es kommt darauf an, wie dicht die Windungen liegen, also auf $\\frac{N}{l}$: Ein Drittel der Windungen gab ein Drittel des Felds." },
    { typ: "bild", bild: "spulenfeld-dichte", unterschrift: "Windungszahl und Länge bestimmen zusammen die Windungsdichte." },
    { typ: "formel", tex: "B = \\mu_{0} \\cdot \\frac{N \\cdot I}{l}", text: "Gilt in der Mitte einer langen, luftgefüllten Spule. $\\mu_{0} = 4\\pi \\cdot 10^{-7}\\,\\mathsf{\\frac{T \\cdot m}{A}}$ ist die magnetische Feldkonstante." },
    { typ: "text", text: "Setze $l$ in Meter und $I$ in Ampere ein, dann kommt $B$ in Tesla heraus. Beispiel: $N = 500$, $l = 0{,}5\\,\\mathsf{m}$, $I = 2\\,\\mathsf{A}$.\n$B = \\mu_{0} \\cdot \\frac{500 \\cdot 2\\,\\mathsf{A}}{0{,}5\\,\\mathsf{m}} \\approx 0{,}0025\\,\\mathsf{T} = 2{,}5\\,\\mathsf{mT}$" },
    { typ: "text", text: "Suchst du den Strom, stellst du nach $I$ um:\n$I = \\frac{B \\cdot l}{\\mu_{0} \\cdot N}$\nHier muss $B$ in Tesla stehen, zum Beispiel $2\\,\\mathsf{mT} = 0{,}002\\,\\mathsf{T}$. Den Durchmesser haben wir nicht verändert, laut Theorie zählt er bei langen Spulen nicht." },
    { typ: "merke", text: "In der Mitte einer langen Spule ist $B = \\mu_{0} \\cdot \\frac{N \\cdot I}{l}$: proportional zum Strom $I$ und zur Windungsdichte $\\frac{N}{l}$. Der Durchmesser spielt keine Rolle, solange die Spule viel länger als dick ist. Im Innern ist das Feld fast überall gleich, an den Enden nur etwa halb so groß." },
  ],
  fragen: [
    {
      frage: "Eine Spule mit $N = 200$ und $l = 0{,}4\\,\\mathsf{m}$ führt $1\\,\\mathsf{A}$. Wie groß ist $B$ in der Mitte?",
      optionen: ["etwa $0{,}63\\,\\mathsf{mT}$", "etwa $0{,}10\\,\\mathsf{mT}$", "etwa $63\\,\\mathsf{mT}$"],
      richtig: 0,
      erklaerung: "$\\frac{N}{l} = 500\\,\\frac{1}{\\mathsf{m}}$. Mit $\\mu_{0}$ und $1\\,\\mathsf{A}$ kommt man auf $6{,}3 \\cdot 10^{-4}\\,\\mathsf{T}$.",
    },
    {
      frage: "Zwei lange Spulen haben gleiche Windungsdichte und gleichen Strom, eine ist doppelt so dick. Wie verhalten sich die Flussdichten in der Mitte?",
      optionen: ["Sie sind etwa gleich.", "Die dicke Spule hat die doppelte.", "Die dicke Spule hat die halbe."],
      richtig: 0,
      erklaerung: "In der Formel steht kein Durchmesser. Er zählt erst, wenn die Spule kurz gegen ihre Dicke ist.",
    },
  ],
};

const L_NACH_MASS: KursLevel = {
  id: "spf-7-nach-mass",
  titel: "Genau 3 mT bitte",
  sim: "spulenfeld",
  lernziel: "Du stellst eine gewünschte Flussdichte her, indem du zuerst rechnest und dann Spule und Strom einstellst (eA).",
  anknuepfung: "Mit der Formel kannst du die Frage umdrehen: Welche Einstellung liefert das Feld, das du willst?",
  aufgabe: "Ein Sensor soll in der Spulenmitte bei $3{,}00\\,\\mathsf{mT}$ geprüft werden. Wähle $N$ und $l$, berechne den Strom und stelle ihn ein. Das Teslameter ist noch nicht angeschlossen. Prüfe deine Rechnung zum Schluss mit „Nachmessen“.",
  ablauf: {
    tun: [
      { titel: "Spule wählen", text: "Du brauchst $3{,}00\\,\\mathsf{mT}$ in der Spulenmitte. Wähle die Windungszahl $N$ und die Länge $l$.", regler: ["N", "l"], bild: "sf-tesla" },
      { titel: "Strom", text: "Berechne den Strom für $3{,}00\\,\\mathsf{mT}$ und stelle ihn ein. Prüfe mit „Nachmessen“.", regler: ["I"], bild: "sf-tesla" },
    ],
  },
  setup: { start: { versuch: 1, spule: 0, N: 100, l: 0.6, I: 1, x: 0, winkel: 0, tara: TARA0, tesla: false }, gesperrt: ["x", "winkel", "kern", "tara"], schema: false, werkzeuge: [] },
  anzeigen: ["sf-tesla"],
  ziel: {
    typ: "zustand",
    bedingungen: [
      { groesse: "bFormel", mindest: 0.002955, beschreibung: "Das Feld soll mindestens 2,96 mT stark sein" },
      { groesse: "nichtZuStark", ist: true, beschreibung: "Das Feld soll höchstens 3,04 mT stark sein" },
      { groesse: "nachgemessen", ist: true, beschreibung: "Du sollst bei deiner Einstellung nachgemessen haben" },
    ],
  },
  tipps: [
    "Gesucht ist eine Kombination aus $N$, $l$ und $I$. Wähle $N$ und $l$ und rechne den Strom aus.",
    "Stelle um: $I = \\frac{B \\cdot l}{\\mu_{0} \\cdot N}$, mit $B$ in Tesla und $l$ in Meter. Der Strom darf höchstens $5\\,\\mathsf{A}$ sein.",
    "Zum Beispiel bei $N = 200$ und $l = 0{,}6\\,\\mathsf{m}$ wäre für $2\\,\\mathsf{mT}$ etwa $4{,}8\\,\\mathsf{A}$ nötig. Rechne genauso für dein Ziel.",
  ],
  messplan: [
    {
      frage: "Rechne zur Probe: Welcher Strom gibt $2{,}0\\,\\mathsf{mT}$ bei $N = 100$ und $l = 0{,}2\\,\\mathsf{m}$?",
      optionen: ["etwa $3{,}2\\,\\mathsf{A}$", "etwa $0{,}31\\,\\mathsf{A}$", "etwa $1{,}3\\,\\mathsf{A}$"],
      richtig: 0,
      erklaerung: "Stelle die Formel nach $I$ um: Feld mal Länge, geteilt durch $\\mu_{0}$ und $N$. Setze $B$ in Tesla und $l$ in Meter ein.",
    },
  ],
  fragen: { vorher: "Geht es mit jeder Kombination aus $N$ und $l$, wenn das Netzgerät höchstens $5\\,\\mathsf{A}$ liefert?", nachher: "Berechne mit der Formel, welches $B$ zu deinem Strom gehört, und vergleiche mit der Anzeige. Welcher Teil der Abweichung von $3{,}00\\,\\mathsf{mT}$ kommt vom Runden des Stroms, welcher von den Enden der Spule?" },
  verstaendnis: {
    frage: "Du brauchst morgen $2{,}4\\,\\mathsf{mT}$ statt $3\\,\\mathsf{mT}$. Was ist am einfachsten?",
    optionen: ["den Strom auf das $0{,}8$-fache stellen", "eine neue Spule mit anderer Länge wickeln", "die Sonde weiter ans Spulenende schieben"],
    richtig: 0,
    erklaerung: "Der Strom lässt sich stufenlos einstellen und geht proportional ein. Am Spulenende wäre das Feld nicht mehr gleichmäßig.",
  },
  kriterien: "Erst rechnen, dann einstellen. Mehrere Lösungen möglich; die Näherungsformel wird geprüft, damit kurze Spulen nicht benachteiligt sind.",
  musterloesung: { zustand: { N: 300, l: 0.4, I: 3.2, nach: einstellungsKennung({ N: 300, l: 0.4, I: 3.2 }) } },
};

const L_KERN: KursLevel = {
  id: "spf-8-eisen",
  titel: "Vorhersage: Mit Eisenkern",
  sim: "spulenfeld",
  lernziel: "Du erkennst, dass ein Eisenkern die Flussdichte vervielfacht, weil das Eisen selbst magnetisch wird (gA).",
  anknuepfung: "Mehr als 5 A gibt das Netzgerät nicht her. Lässt sich die Spule auch anders verändern, ohne sie neu zu wickeln?",
  aufgabe: "Die Sonde sitzt knapp vor dem Spulenende, $3\\,\\mathsf{A}$ fließen. Jetzt kommt ein Eisenstab in die Spule. Was zeigt das Teslameter?",
  ablauf: {
    vermuten: "Die Sonde sitzt knapp vor dem Spulenende, $3\\,\\mathsf{A}$ fließen. Gleich kommt ein Eisenstab in die Spule.",
    tun: [{ titel: "Eisenkern", text: "Lies den Wert am Teslameter ab. Schiebe dann den Eisenkern in die Spule und lies wieder ab.", regler: ["kern"], bild: "sf-tesla" }],
  },
  setup: { start: { versuch: 1, spule: 0, N: 300, l: 0.4, I: 3, x: 0.21, winkel: 0, tara: TARA0 }, gesperrt: ["N", "l", "I", "x", "winkel", "tara"], schema: false, werkzeuge: [] },
  anzeigen: ["sf-tesla"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Mit Eisenkern wird die Flussdichte an dieser Stelle …",
      optionen: ["gleich bleiben", "etwa ein Zehntel größer", "mehr als fünfmal so groß"],
      richtig: 2,
    },
    versuch: [{ groesse: "kern", ist: true, beschreibung: "Schiebe den Eisenkern in die Spule" }],
    begruendung: {
      frage: "Woher kommt das zusätzliche Feld?",
      optionen: [
        "Das Eisen wird im Spulenfeld selbst zum Magneten, sein Feld kommt dazu.",
        "Das Eisen leitet den Strom besser, deshalb fließen mehr Ampere durch die Spule.",
        "Das Eisen drückt nur die vorhandenen Feldlinien enger zusammen, ohne eigenes Feld.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Der Strom ist fest eingestellt und das Eisen gehört nicht zum Stromkreis. Woher sollte sonst ein zusätzliches Feld kommen?",
        "Zusammendrücken allein erklärt nicht, warum ein Vielfaches herauskommt. Was passiert mit Eisen neben einem Magneten?",
      ],
      erklaerung: "Im Eisen richten sich viele winzige Magnetbereiche im Spulenfeld aus. Ihr Feld kommt hinzu, die Flussdichte wird vielfach größer. Bei viel stärkeren Feldern als hier sind fast alle ausgerichtet, dann sättigt das Eisen.",
    },
  },
  tipps: [
    "Schalte den Eisenkern ein und vergleiche die Anzeige mit dem Wert ohne Kern.",
    "Denk an eine Büroklammer in der Nähe eines Magneten: Sie wird selbst magnetisch.",
    "Teile den Wert mit Kern durch den Wert ohne Kern. Überlege, was dieses Vielfache erzeugt, wenn der Strom gleich bleibt.",
  ],
  verstaendnis: {
    frage: "Warum hat ein Schrottkran einen Eisenkern in der Spule und keinen Dauermagneten?",
    optionen: [
      "Weil er viel stärker wird als Luftspulen und sich abschalten lässt.",
      "Weil Eisen den Strom spart, den die Spule sonst verbrauchen würde.",
      "Weil ein Dauermagnet keine Feldlinien im Innern besitzt.",
    ],
    richtig: 0,
    erklaerung: "Der Eisenkern verstärkt das Feld, und ohne Strom lässt es fast ganz nach. So kann der Kran die Last wieder fallen lassen.",
  },
  kriterien: "Der Faktor hängt von Form und Material des Kerns ab; die einfache Formel der langen Spule gilt mit Eisen nicht.",
  musterloesung: { zustand: { kern: true }, vorhersage: { wahl: 2, begruendung: 0 } },
};

const E_EISEN: ErklaerLevel = {
  art: "erklaeren",
  id: "spf-e5-eisen",
  titel: "Wovon das Feld abhängt",
  lernziel: "Du beschreibst, wie die Flussdichte von Strom, Windungszahl, Länge und Material in der Spule abhängt (gA).",
  anknuepfung: "Derselbe Strom, dieselbe Spule, aber ein Vielfaches an Feld. Wie viel, das hängt vom Material ab.",
  bloecke: [
    { typ: "text", text: "Wie stark ein Material das Feld vervielfacht, sagt seine Permeabilitätszahl $\\mu_{r}$. Luft hat $\\mu_{r} = 1$, Eisen je nach Sorte einige Hundert bis viele Tausend." },
    { typ: "formel", tex: "B = \\mu_{r} \\cdot B_{0}", text: "$B_{0}$ ist die Flussdichte derselben Spule ohne Kern. Die Gleichung gilt, wenn das Material den ganzen Weg der Feldlinien ausfüllt, etwa in einem geschlossenen Eisenring." },
    { typ: "text", text: "Dein gerader Stab brachte viel weniger: Die Feldlinien müssen außen durch die Luft zurück. Deshalb haben starke Elektromagnete einen fast geschlossenen Kern." },
    { typ: "merke", text: "In der langen Spule wächst $B$ mit dem Strom $I$ und der Windungszahl $N$ und sinkt mit der Länge $l$: $B \\sim I$, $B \\sim N$, $B \\sim \\frac{1}{l}$.\nEin Eisenkern wird selbst magnetisch und vervielfacht $B$, bei geschlossenem Kern um die Permeabilitätszahl $\\mu_{r}$. Bei starken Feldern sättigt Eisen." },
  ],
  fragen: [
    {
      frage: "Eine Spule erzeugt ohne Kern $2\\,\\mathsf{mT}$. Ein geschlossener Kern mit $\\mu_{r} = 500$ kommt hinein, ohne zu sättigen. Wie groß ist $B$?",
      optionen: ["etwa $1\\,\\mathsf{T}$", "etwa $2{,}5\\,\\mathsf{mT}$", "etwa $0{,}25\\,\\mathsf{T}$"],
      richtig: 0,
      erklaerung: "$\\mu_{r}$ ist ein Faktor: Das Feld mit Kern ist $\\mu_{r}$ mal so groß wie ohne. Es wird weder dazugezählt noch geteilt.",
    },
  ],
};

const L_WINDUNGEN: KursLevel = {
  id: "spf-9-windungen",
  titel: "Wie viele Windungen hat Spule X?",
  sim: "spulenfeld",
  lernziel: "Du bestimmst mit einer eigenen Messreihe und der Spulenformel eine unbekannte Windungszahl (eA).",
  anknuepfung: "Ohne Kern kannst du aus Windungen und Strom das Feld berechnen. Umgekehrt verrät das Feld, wie viele Windungen in der Spule stecken.",
  aufgabe: "Spule X ist $40\\,\\mathsf{cm}$ lang, ihre Windungszahl steht nirgends. Bestimme $N$ mit mindestens fünf eigenen Messungen und gib die Zahl an. Prüfe zuerst, ob die Sonde richtig steht.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Prüfe zuerst, ob die Sonde richtig steht. Miss dann mindestens fünfmal. Tippe auf „Messwert übernehmen“ und trage die Zahl vom Teslameter ein.", regler: ["I", "x", "winkel"], bild: "sf-tesla" }],
    auswerten: "Bestimme aus deiner Messung die Windungszahl $N$ von Spule X. Sie ist $40\\,\\mathsf{cm}$ lang.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Was veränderst du von Messung zu Messung?",
      optionen: ["den Spulenstrom $I$", "den Ort der Sonde", "die Drehung der Sonde"],
      richtig: 0,
      erklaerung: "Den Zusammenhang zwischen $B$ und $I$ kennst du. Ort und Drehung der Sonde müssen fest bleiben, sonst misst du jedes Mal etwas anderes.",
    },
    {
      frage: "Wie muss die Sonde vor dem ersten Messwert stehen?",
      optionen: ["abgeglichen, in der Mitte, Plättchen quer zur Achse", "am Spulenende, wo man die Sonde gut sehen kann", "abgeglichen bei Strom, damit die Anzeige auf null steht"],
      richtig: 0,
      erklaerung: "Die Formel gilt nur in der Mitte und für das ganze Feld. Ein Nullabgleich mit Strom zieht das Spulenfeld selbst ab.",
    },
    {
      frage: "Was trägst du auf, damit die Steigung dir hilft?",
      optionen: ["$B$ gegen $I$", "$B$ gegen $\\frac{1}{I}$", "$I$ gegen $x$"],
      richtig: 0,
      erklaerung: "$B$ ist proportional zu $I$: Die Punkte liegen auf einer Ursprungsgeraden, ihre Steigung enthält $N$.",
    },
  ],
  setup: { start: { versuch: 1, spule: 1, I: 1, x: 0.15, winkel: 35, tara: 0, ablesen: 1 }, gesperrt: ["kern"], schema: false, werkzeuge: ["tabelle", "geraetedaten", "auswertung"], auswertungen: ["B-I"], ergebnisVerbergen: true },
  anzeigen: ["sf-tesla"],
  ziel: { typ: "ergebnis", groesse: "N", wert: K.spuleX.N, relTol: 0.05, einheit: "", auswertung: "B-I", mindest: 5 },
  tipps: [
    "Stelle die Sonde erst richtig ein. Nimm dann Werte bei verschiedenen Strömen auf und lies $B$ am Teslameter ab.",
    "Die Steigung der Geraden ist $s = \\mu_{0} \\cdot \\frac{N}{l}$. Stelle nach $N$ um.",
    "$N = \\frac{s \\cdot l}{\\mu_{0}}$ mit $s$ in $\\mathsf{\\frac{T}{A}}$ und $l = 0{,}4\\,\\mathsf{m}$. Aus $2\\,\\mathsf{\\frac{mT}{A}}$ wird zum Beispiel $0{,}002\\,\\mathsf{\\frac{T}{A}}$.",
  ],
  fragen: { nachher: "Du liest $0{,}01\\,\\mathsf{mT}$ falsch ab. Wann stört das mehr, bei $1\\,\\mathsf{A}$ oder bei $5\\,\\mathsf{A}$?" },
  verstaendnis: {
    frage: "Welcher Fehler verschiebt alle deine Messwerte um denselben Betrag?",
    optionen: ["ein vergessener Nullabgleich", "ein schräg stehendes Plättchen", "eine Sonde etwas neben der Mitte"],
    richtig: 0,
    erklaerung: "Der Nullpunktfehler ist eine feste Zahl, die zu jedem Wert dazukommt. Schräge und Ort verkleinern jeden Wert um denselben Faktor: Sie machen die Gerade flacher. Der Nullpunktfehler schiebt sie nach oben oder unten.",
  },
  kriterien: "Ergebnis innerhalb von 5 % von 420. Ohne Nullabgleich liegt die Ursprungsgerade schief.",
  musterloesung: { messreihe: [1, 2, 3, 4, 5].map((I) => ({ I, x: 0, winkel: 0, tara: TARA0 })) },
};

const E_KURZ: ErklaerLevel = {
  art: "erklaeren",
  id: "spf-e4-kurz",
  titel: "Wie lang ist lang?",
  lernziel: "Du beurteilst, wann die Formel der langen Spule gilt (eA).",
  anknuepfung: "Am Spulenende war nur noch die Hälfte da. Wie nah rückt das Ende an die Mitte, wenn die Spule kurz wird?",
  bloecke: [
    { typ: "text", text: "Die Formel $B = \\mu_{0} \\cdot \\frac{N \\cdot I}{l}$ setzt voraus, dass die Enden weit weg sind. Vergleiche dazu die Länge mit dem Durchmesser der Spule, hier $4\\,\\mathsf{cm}$." },
    { typ: "bild", bild: "spulenfeld-kurz", unterschrift: "Flussdichte entlang der Achse, gestrichelt der Wert der Formel." },
    { typ: "formel", tex: "B_{\\mathsf{Mitte}} = \\frac{\\mu_{0} \\cdot N \\cdot I}{\\sqrt{l^{2} + d^{2}}}", text: "Genauer Wert in der Mitte einer Spule mit Durchmesser $d$. Für $l$ viel größer als $d$ wird daraus die einfache Formel." },
    { typ: "merke", text: "Die Formel der langen Spule gilt in der Mitte gut, wenn die Spule mindestens etwa fünfmal so lang wie dick ist. Bei kürzeren Spulen ist das Feld kleiner als berechnet." },
  ],
  fragen: [
    {
      frage: "Eine Spule ist so lang wie dick. Was liefert die Formel der langen Spule?",
      optionen: ["einen zu großen Wert", "einen zu kleinen Wert", "den genauen Wert"],
      richtig: 0,
      erklaerung: "Die Enden liegen nah an der Mitte, dort fehlen Windungen, die die Formel mitzählt.",
    },
  ],
};

const L_MU0: KursLevel = {
  id: "spf-10-mu0",
  titel: "Die Feldkonstante messen",
  sim: "spulenfeld",
  lernziel: "Du bestimmst die magnetische Feldkonstante aus einer eigenen Messreihe über die Windungsdichte (eA).",
  anknuepfung: "Du hast $\\mu_{0}$ bisher aus der Formelsammlung genommen. Man kann sie selbst messen.",
  aufgabe: "Bestimme $\\mu_{0}$ mit mindestens fünf eigenen Messungen an den Versuchsspulen. Prüfe zuerst, ob die Sonde richtig steht.",
  ablauf: {
    tun: [
      { titel: "Sonde prüfen", text: "Prüfe zuerst, ob die Sonde richtig steht.", regler: ["x", "winkel", "I"], bild: "sf-tesla" },
      { titel: "Messen", text: "Miss mindestens fünfmal nach deinem Messplan. Tippe jedes Mal auf „Messwert übernehmen“ und trage die Zahl vom Teslameter ein.", regler: ["N", "l", "I"], bild: "sf-tesla" },
    ],
    auswerten: "Bestimme aus deiner Messung die Feldkonstante $\\mu_{0}$. Gib sie in $\\mathsf{\\frac{T \\cdot m}{A}}$ ein.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Du willst die Windungsdichte verändern. Was musst du dabei auf jeden Fall gleich halten?",
      optionen: ["den Spulenstrom $I$", "die Windungszahl $N$", "die Länge $l$"],
      richtig: 0,
      erklaerung: "Du veränderst die Windungsdichte $\\frac{N}{l}$, dafür müssen sich $N$ oder $l$ ändern dürfen. Fest bleibt der Strom.",
    },
    {
      frage: "Welche Längen eignen sich für das genaueste Ergebnis?",
      optionen: ["möglichst lange, kurze nur für mehr Punkte", "möglichst kurze, ihr Feld ist am stärksten", "alle gleich gut, die Formel gilt immer exakt"],
      richtig: 0,
      erklaerung: "Die Formel gilt umso besser, je länger die Spule ist. Kurze Spulen liefern etwas zu kleine Werte, bei $20\\,\\mathsf{cm}$ etwa $2$ Prozent.",
    },
  ],
  setup: { start: { versuch: 1, spule: 0, N: 100, l: 0.4, I: 3, x: 0.1, winkel: 30, tara: 0, ablesen: 1, ohneMu0: 1 }, gesperrt: ["kern"], schema: false, werkzeuge: ["tabelle", "geraetedaten", "auswertung"], auswertungen: ["B-n", "B-I"], ergebnisVerbergen: true },
  anzeigen: ["sf-tesla"],
  ziel: { typ: "ergebnis", groesse: "μ_0", wert: MU0, relTol: 0.05, einheit: "T·m/A", auswertung: "B-n", mindest: 5 },
  tipps: [
    "Stelle die Sonde erst richtig ein. Nimm dann fünf verschiedene Kombinationen aus $N$ und $l$ bei gleichem Strom.",
    "Trage $B$ gegen $\\frac{N}{l}$ auf. Die Steigung der Geraden ist $s = \\mu_{0} \\cdot I$.",
    "$\\mu_{0} = \\frac{s}{I}$ mit $s$ in $\\mathsf{T \\cdot m}$. Aus $0{,}002\\,\\mathsf{mT \\cdot m}$ wird zum Beispiel $2 \\cdot 10^{-6}\\,\\mathsf{T \\cdot m}$.",
  ],
  fragen: { nachher: "Vergleiche deinen Wert mit $4\\pi \\cdot 10^{-7}\\,\\mathsf{\\frac{T \\cdot m}{A}}$. Um wie viel Prozent weicht er ab? Ist das mehr, als die letzte Stelle des Teslameters erklärt?" },
  verstaendnis: {
    frage: "Du misst nur mit kurzen Spulen. Wie fällt $\\mu_{0}$ aus?",
    optionen: ["etwas zu klein", "etwas zu groß", "genau richtig"],
    richtig: 0,
    erklaerung: "Kurze Spulen haben in der Mitte weniger Feld, als die Formel der langen Spule sagt. Die Gerade wird flacher.",
  },
  kriterien: "Toleranz 5 %. Systematische Abweichung nach unten durch die endliche Länge (bei 20 cm etwa 2 %).",
  musterloesung: {
    messreihe: [[100, 0.4], [200, 0.4], [300, 0.4], [300, 0.3], [300, 0.2]].map(([N, l]) => ({ N: N!, l: l!, x: 0, winkel: 0, tara: TARA0 })),
    reihen: { "B-I": [1, 2, 3, 4, 5].map((I) => ({ N: 300, l: 0.4, I, x: 0, winkel: 0, tara: TARA0 })) },
  },
};

export const KURS: KursDef = {
  beschreibung: "Kompass, Feilspäne und Hallsonde: Magnetfelder sichtbar machen, messen und nach Maß herstellen.",
  leitfrage: "Wie baut man ein Magnetfeld genau so stark, wie man es braucht?",
  antwort: "Man nimmt eine lange Spule: In ihrer Mitte ist das Feld gleichmäßig. Die Flussdichte $B$ wächst mit dem Strom und der Windungszahl und sinkt mit der Länge, die genaue Stärke stellt man am Netzgerät ein und prüft sie mit der Hallsonde. Für viel stärkere Felder kommt ein Eisenkern hinein.",
  kapitel: [
    {
      id: "spulenfeld-felder",
      titel: "Felder sichtbar machen",
      lernziel: "Du erkennst Richtung und Verlauf der Magnetfelder von Draht, Stabmagnet und Spule.",
      frage: "Wie sieht das Feld aus, das man nicht sehen kann?",
      fazit: "Strom erzeugt Magnetfelder: kreisförmig um einen Draht, wie beim Stabmagneten um eine Spule. Offen ist noch, wie stark sie sind.",
      level: [L_DRAHT, E_LINIEN, L_SPULE],
    },
    {
      id: "spulenfeld-messen",
      titel: "Eine Zahl fürs Feld",
      lernziel: "Du misst die Flussdichte mit der Hallsonde und erkennst, wo das Feld in der Spule gleichmäßig ist.",
      frage: "Wie macht man aus der Stärke eines Feldes eine Zahl?",
      fazit: "Die Hallsonde zeigt die Flussdichte $B$, wenn sie abgeglichen ist und richtig steht. Im Innern der langen Spule ist sie überall fast gleich. Offen ist, wovon ihr Wert abhängt.",
      level: [E_FLUSSDICHTE, L_SONDE, L_ACHSE],
    },
    {
      id: "spulenfeld-mass",
      titel: "Was das Feld stark macht",
      lernziel: "Du beschreibst, wie die Flussdichte von Strom, Windungszahl, Länge und Eisenkern abhängt (gA).",
      frage: "Wovon hängt ab, wie stark das Feld in der Spule ist?",
      fazit: "$B$ wächst mit dem Strom und der Windungszahl, sinkt mit der Länge, und ein Eisenkern vervielfacht es. So stellst du ein Feld passend ein.",
      level: [L_STROM, L_EINSTELLEN, L_LAENGE, L_KERN, E_EISEN],
    },
    {
      id: "spulenfeld-formel",
      titel: "Das Feld berechnen",
      lernziel: "Du berechnest die Flussdichte in der schlanken Spule und planst damit Felder (eA).",
      frage: "Wie rechnest du das Feld der Spule vorher aus?",
      fazit: "In der langen Spule gilt $B = \\mu_{0} \\cdot \\frac{N \\cdot I}{l}$. Damit planst du Felder und bestimmst Windungszahlen. Offen ist, wie weit die Formel reicht.",
      niveau: "eA",
      level: [E_FORMEL, L_NACH_MASS, L_WINDUNGEN],
    },
    {
      id: "spulenfeld-konstante",
      titel: "Genau hinsehen",
      lernziel: "Du prüfst die Grenzen der Spulenformel und bestimmst die magnetische Feldkonstante.",
      frage: "Wie genau gilt die Formel, und welche Konstante steckt darin?",
      fazit: "Bei kurzen Spulen ist das Feld kleiner als nach der einfachen Formel. Die Feldkonstante $\\mu_{0}$ lässt sich aus einer Messreihe über die Windungsdichte bestimmen.",
      niveau: "eA",
      level: [E_KURZ, L_MU0],
    },
  ],
};

export const SPULENFELD_LEVEL: KursLevel[] = [L_DRAHT, L_SPULE, L_SONDE, L_ACHSE, L_STROM, L_EINSTELLEN, L_LAENGE, L_NACH_MASS, L_KERN, L_WINDUNGEN, L_MU0];
