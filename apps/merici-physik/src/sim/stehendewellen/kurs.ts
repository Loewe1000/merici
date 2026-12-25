// Kurs „Wellen und stehende Wellen“: eine Untersuchung zur Frage, wie eine Welle auf der Stelle stehen kann und was das über ihre Wellenlänge verrät.
//   1 Seil mit Dämpfer: Wellenlänge und Frequenz, c = λ·f, transversal und longitudinal
//   2 Seil mit festem Ende: Reflexion, Überlagerung und Zeiger, Knoten und Bäuche, Eigenfrequenzen
//   3 Ultraschall: laufende und stehende Schallwelle, Wellenlänge und Schallgeschwindigkeit (Messauftrag)
//   4 (eA) zwei Sender, stehende Welle rechnerisch, Mikrowellen (Messauftrag)
import type { ErklaerLevel, KursDef, KursLevel } from "../kern/kurs";
import { K, lambdaUS, minima, ortMitGang } from "./physik";

const SIM = "stehendewellen";
const runde = (v: number) => Number(v.toFixed(4));

const L_FREQUENZ: KursLevel = {
  id: "wellen-1-frequenz",
  titel: "Vorhersage: Schneller rütteln",
  sim: SIM,
  lernziel: "Du erkennst, dass bei gleichem Seil eine höhere Frequenz eine kürzere Welle erzeugt.",
  anknuepfung: "Bevor eine Welle stehen kann, muss sie erst einmal laufen. Schau dir an, was ein Motor mit einem Seil macht.",
  aufgabe: "Links rüttelt ein Motor das Seil mit $20\\,\\mathsf{Hz}$, rechts schluckt ein Dämpfer die Welle. Unten liegt ein Maßstab. Was passiert mit dem Abstand zweier Wellenberge, wenn du auf $40\\,\\mathsf{Hz}$ verdoppelst? Lege dich fest, probiere es aus und begründe.",
  ablauf: {
    vermuten: "Ein Motor rüttelt das Seil mit $20\\,\\mathsf{Hz}$, rechts schluckt ein Dämpfer die Welle. Gleich verdoppelst du auf $40\\,\\mathsf{Hz}$.",
    tun: [{ titel: "Verdoppeln", text: "Merke dir am Maßstab den Abstand zweier Wellenberge. Stelle dann $40\\,\\mathsf{Hz}$ ein und vergleiche.", regler: ["f"], bild: "sw-seil" }],
  },
  setup: { start: { versuch: 0, f: 20, m: 0.05, ende: 1, zeitlupe: 1 }, gesperrt: ["versuch", "m", "ende", "zeitlupe"], werkzeuge: [] },
  anzeigen: ["sw-seil"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was passiert mit dem Abstand zweier benachbarter Wellenberge?",
      optionen: ["Er wird halb so groß.", "Er wird doppelt so groß.", "Er bleibt gleich groß."],
      richtig: 0,
    },
    versuch: [{ groesse: "f", wert: 40, tol: 0.1, beschreibung: "Stelle die Frequenz auf 40 Hz" }],
    begruendung: {
      frage: "Wie erklärst du das?",
      optionen: [
        "Die Welle läuft gleich schnell und kommt in der halben Zeit nur halb so weit.",
        "Der Motor gibt mehr Schwung, deshalb läuft die Welle doppelt so schnell davon.",
        "Die Spannkraft des Seils bestimmt den Abstand, die Frequenz ändert daran nichts.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Schau, wie schnell ein Berg nach rechts wandert, bei $20\\,\\mathsf{Hz}$ und bei $40\\,\\mathsf{Hz}$. Ändert sich daran etwas?",
        "Vergleiche die Bilder bei $20$ und $40\\,\\mathsf{Hz}$ am Maßstab. Sie sehen nicht gleich aus.",
      ],
      erklaerung: "Wie schnell die Welle läuft, legt das Seil fest. Eine Schwingung dauert bei doppelter Frequenz nur halb so lang.",
    },
  },
  tipps: [
    "Merke dir, wo zwei benachbarte Berge am Maßstab liegen, und halte dazu die Zeit an.",
    "Vergleiche auch, wie schnell ein Berg nach rechts wandert.",
    "Bei $20\\,\\mathsf{Hz}$ dauert eine Schwingung $\\frac{1}{20}$ Sekunde. Wie lange dauert sie bei $40\\,\\mathsf{Hz}$, und wie weit kommt die Welle in dieser Zeit?",
  ],
  verstaendnis: {
    frage: "Ein Korken liegt auf einer Wasserwelle, die an ihm vorbeiläuft. Was macht er?",
    optionen: ["Er hebt und senkt sich etwa an seinem Ort.", "Er reist mit dem Wellenberg bis zum Ufer.", "Er bleibt völlig in Ruhe auf der Stelle."],
    richtig: 0,
    erklaerung: "Eine Welle trägt eine Bewegung und Energie weiter, nicht den Stoff selbst. Jedes Teilchen schwingt um seinen Platz.",
  },
  kriterien: "Fehlvorstellung: Die Welle nimmt das Material mit. Auch: Höhere Frequenz bedeute höhere Ausbreitungsgeschwindigkeit.",
  musterloesung: { zustand: { f: 40 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const E_GROESSEN: ErklaerLevel = {
  art: "erklaeren",
  id: "wellen-e1-groessen",
  titel: "Die Größen einer Welle",
  lernziel: "Du benennst Auslenkung, Amplitude, Periode, Frequenz und Wellenlänge und verwendest c = λ · f.",
  anknuepfung: "Doppelte Frequenz, halb so langer Abstand. Damit du das als Gleichung schreiben kannst, brauchst du Namen für das, was du gesehen hast.",
  bloecke: [
    { typ: "text", text: "Jedes Teilchen des Seils schwingt. Wie weit es gerade von der Ruhelage weg ist, heißt Auslenkung $y$. Die größte Auslenkung heißt Amplitude $\\hat{y}$.\nEine volle Schwingung dauert die Periode $T$. Die Frequenz $f = \\frac{1}{T}$ zählt die Schwingungen je Sekunde. Die Wellenlänge $\\lambda$ ist der kleinste Abstand zweier Teilchen, die im gleichen Takt schwingen." },
    { typ: "bild", bild: "wellen-groessen", unterschrift: "Oben alle Orte zur selben Zeit, unten ein Ort im Lauf der Zeit." },
    { typ: "formel", tex: "c = \\frac{\\lambda}{T} = \\lambda \\cdot f", text: "In einer Periode $T$ rückt die Welle genau um eine Wellenlänge $\\lambda$ weiter. $c$ ist die Ausbreitungsgeschwindigkeit." },
    { typ: "text", text: "Jede Schwingung kann man mit einem Zeiger beschreiben, einem Pfeil, der sich einmal je Periode dreht. Seine Höhe ist die Auslenkung, seine Richtung heißt Phase.\nDie Zeiger drehen sich gegen den Uhrzeigersinn. Läuft die Welle nach rechts, hängt ein Zeiger weiter rechts hinterher. Teilchen im Abstand $\\lambda, 2\\lambda, 3\\lambda, \\ldots$ haben die gleiche Phase." },
    { typ: "bild", bild: "wellen-phase", unterschrift: "Über eine Wellenlänge sind die Zeiger um eine ganze Umdrehung zurückgedreht." },
    { typ: "merke", text: "Für jede Welle gilt $c = \\lambda \\cdot f$: Ausbreitungsgeschwindigkeit $c$, Wellenlänge $\\lambda$, Frequenz $f = \\frac{1}{T}$ (Periode $T$). Die Frequenz gibt der Erreger vor, $c$ das Medium (hier das gespannte Seil). $\\lambda$ ist der kleinste Abstand zweier Teilchen im gleichen Takt, $\\hat{y}$ die größte Auslenkung. Die Phase ist die Richtung des Zeigers: Teilchen im Abstand $\\lambda, 2\\lambda, 3\\lambda, \\ldots$ haben die gleiche Phase." },
  ],
  fragen: [
    {
      frage: "Eine Welle hat $\\lambda = 0{,}80\\,\\mathsf{m}$ bei $f = 15\\,\\mathsf{Hz}$. Wie schnell läuft sie?",
      optionen: ["$12\\,\\mathsf{\\frac{m}{s}}$", "$19\\,\\mathsf{\\frac{m}{s}}$", "$0{,}053\\,\\mathsf{\\frac{m}{s}}$"],
      richtig: 0,
      erklaerung: "Geschwindigkeit ist Wellenlänge mal Frequenz. Teilen ergibt die Einheit $\\mathsf{m \\cdot s}$, das ist keine Geschwindigkeit.",
    },
    {
      frage: "Zwei Orte einer laufenden Welle liegen $\\frac{\\lambda}{2}$ auseinander. Wie stehen ihre Zeiger zueinander?",
      optionen: ["entgegengesetzt", "gleich gerichtet", "senkrecht zueinander"],
      richtig: 0,
      erklaerung: "Über eine ganze Wellenlänge dreht sich der Zeiger einmal ganz herum. Überlege, welcher Teil der Umdrehung zum halben Abstand gehört.",
    },
  ],
  kriterien: "Amplitude und Auslenkung unterscheiden. Die Frequenz ändert sich beim Wechsel des Mediums nicht. Phase: Orte im Abstand λ schwingen gleich, im Abstand λ/2 entgegengesetzt.",
};

const L_LAMBDA: KursLevel = {
  id: "wellen-2-lambda",
  titel: "Eine Wellenlänge nach Maß",
  sim: SIM,
  zusatz: true,
  lernziel: "Du bestimmst die Ausbreitungsgeschwindigkeit am Seil und berechnest daraus die passende Frequenz.",
  anknuepfung: "Mit $c = \\lambda \\cdot f$ kannst du planen, statt nur zu probieren.",
  aufgabe: "Die Welle auf dem Seil soll genau $\\lambda = 50\\,\\mathsf{cm}$ lang sein. Miss zuerst bei einer Frequenz deiner Wahl, wie lang die Welle ist, berechne daraus $c$ und dann die passende Frequenz. Stelle sie ein.",
  ablauf: {
    tun: [
      { titel: "Messen", text: "Wähle eine Frequenz, halte die Zeit an und miss, wie lang eine Welle ist.", regler: ["f", "zeitlupe"], bild: "sw-seil" },
      { titel: "Einstellen", text: "Berechne aus deiner Messung $c$ und dann die Frequenz für $\\lambda = 50\\,\\mathsf{cm}$. Stelle sie ein.", regler: ["f"], bild: "sw-seil" },
    ],
  },
  setup: { start: { versuch: 0, f: 20, m: 0.2, ende: 1, zeitlupe: 1 }, gesperrt: ["versuch", "m", "ende"], werkzeuge: [] },
  anzeigen: ["sw-seil"],
  ziel: { typ: "zustand", bedingungen: [
    { groesse: "lambda", mindest: 0.493, beschreibung: "Die Welle darf nicht kürzer als 50 cm sein" },
    { groesse: "minusLambda", mindest: -0.507, beschreibung: "Die Welle darf nicht länger als 50 cm sein" },
  ] },
  tipps: [
    "Stelle eine hohe Frequenz ein, etwa $40\\,\\mathsf{Hz}$. Halte die Zeit an und miss von einem Wellenberg bis zum nächsten.",
    "Aus $\\lambda$ und $f$ folgt $c = \\lambda \\cdot f$. Mit diesem $c$ ist $f = \\frac{c}{\\lambda}$. Rechne in Metern.",
    "Beispiel mit anderen Zahlen: $\\lambda = 80\\,\\mathsf{cm}$ bei $15\\,\\mathsf{Hz}$ ergibt $c = 0{,}80 \\cdot 15 = 12\\,\\mathsf{\\frac{m}{s}}$.",
  ],
  verstaendnis: {
    frage: "Du hängst mehr Gewicht an das Seil, die Frequenz bleibt. Die Welle wird länger. Was folgt?",
    optionen: ["Die Welle läuft auf dem straffen Seil schneller.", "Der Motor schüttelt jetzt mit höherer Frequenz.", "Die Welle läuft auf dem straffen Seil langsamer."],
    richtig: 0,
    erklaerung: "Bei gleichem $f$ und $c = \\lambda \\cdot f$ gehört eine längere Welle zu einer größeren Geschwindigkeit. Die Frequenz ist am Motor unverändert.",
  },
  kriterien: "Planen mit c = λ·f: c ≈ 24 m/s, f ≈ 48 Hz. Halbe oder doppelte Abstände (Berg zu Tal) führen zu falschem c.",
  musterloesung: { zustand: { f: 48 } },
};

const E_RICHTUNG: ErklaerLevel = {
  art: "erklaeren",
  id: "wellen-e2-richtung",
  titel: "Quer oder längs",
  lernziel: "Du unterscheidest transversale und longitudinale Wellen.",
  anknuepfung: "Beim Seil schwingt jeder Punkt quer zur Laufrichtung. Das ist nicht bei jeder Welle so.",
  bloecke: [
    { typ: "bild", bild: "wellen-richtung", unterschrift: "Verfolge das orange Teilchen: Es bleibt an seinem Platz und pendelt nur." },
    { typ: "text", text: "Bei einer transversalen Welle schwingen die Teilchen senkrecht zur Ausbreitung, wie beim Seil." },
    { typ: "text", text: "Bei einer longitudinalen Welle schwingen sie in Ausbreitungsrichtung. Es entstehen dichte und dünne Stellen. So läuft Schall durch Luft." },
    { typ: "merke", text: "Transversalwelle: Die Schwingung steht senkrecht zur Ausbreitungsrichtung (Seil, Licht). Longitudinalwelle: Die Schwingung liegt in Ausbreitungsrichtung (Schall in Luft). In beiden Fällen wandert die Störung, die Teilchen bleiben an ihrem Platz." },
  ],
  fragen: [
    {
      frage: "Du stößt eine lange Schraubenfeder an einem Ende in Längsrichtung an. Welche Welle läuft?",
      optionen: ["eine Längswelle", "eine Querwelle", "gar keine Welle"],
      richtig: 0,
      erklaerung: "Die Windungen pendeln in dieselbe Richtung, in die die Störung läuft.",
    },
  ],
  kriterien: "Schall in Luft ist longitudinal, Licht und Mikrowellen transversal.",
};

const L_FEST: KursLevel = {
  id: "wellen-3-fest",
  titel: "Vorhersage: Das Ende festbinden",
  sim: SIM,
  lernziel: "Du beschreibst, was aus der Überlagerung von hinlaufender und reflektierter Welle entsteht.",
  anknuepfung: "Bisher hat der Dämpfer die Welle geschluckt. Ein festes Ende schickt sie dagegen zurück.",
  aufgabe: "Die Frequenz ist $30\\,\\mathsf{Hz}$. Du ersetzt den Dämpfer durch eine feste Rolle. Wie bewegt sich das Seil dann? Lege dich fest, stelle das Ende um und begründe.",
  ablauf: {
    vermuten: "Das Seil wird mit $30\\,\\mathsf{Hz}$ gerüttelt, rechts schluckt ein Dämpfer die Welle. Gleich ersetzt du ihn durch eine feste Rolle.",
    tun: [{ titel: "Festbinden", text: "Stelle das rechte Ende auf „fest“. Beobachte, wie sich das Seil bewegt.", regler: ["ende", "zeitlupe"], bild: "sw-seil" }],
  },
  setup: { start: { versuch: 0, f: 30, m: 0.2, ende: 1, zeitlupe: 1 }, gesperrt: ["versuch", "m", "f"], werkzeuge: [] },
  anzeigen: ["sw-seil"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was siehst du am festen Ende?",
      optionen: [
        "Manche Stellen ruhen immer, dazwischen schwingt das Seil stark.",
        "Die Welle läuft weiter nach rechts, nur mit doppelter Höhe.",
        "Hin und zurück heben sich auf, das ganze Seil liegt still.",
      ],
      richtig: 0,
    },
    versuch: [{ groesse: "ende", wert: 0, tol: 0, beschreibung: "Stelle das rechte Ende auf „fest“" }],
    begruendung: {
      frage: "Wie erklärst du das?",
      optionen: [
        "Hinlaufende und zurücklaufende Welle addieren sich, an festen Orten zu null.",
        "Das feste Ende hält die Welle an, sodass sie nicht mehr weiterlaufen kann.",
        "Die zurücklaufende Welle bremst die hinlaufende, bis beide zur Ruhe kommen.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Die Welle wird nicht angehalten: Sie wird zurückgeworfen und läuft in die andere Richtung weiter.",
        "Wellen bremsen sich nicht. Sie laufen durcheinander hindurch, und ihre Auslenkungen addieren sich.",
      ],
      erklaerung: "Das Ende wirft die Welle zurück. Jetzt laufen zwei Wellen gleichzeitig über das Seil.",
    },
  },
  tipps: [
    "Halte die Zeit an und lass sie in kleinen Schritten weiterlaufen. Gibt es Punkte, die sich nie bewegen?",
    "Am festen Ende wird die Welle zurückgeworfen. Dann sind zwei Wellen unterwegs, und jede Stelle spürt beide.",
    "Vergleiche mehrere Stellen über die ganze Länge, während die Zeit läuft: Bewegen sich alle gleich weit?",
  ],
  verstaendnis: {
    frage: "Jetzt laufen zwei gleich starke Wellen gegeneinander, jede trägt Energie in ihre Richtung. Wie viel Energie wandert im Mittel nach rechts?",
    optionen: ["Keine: Hin und zurück gleichen sich aus.", "Die ganze Energie des Motors je Sekunde.", "Genau die Hälfte der Energie des Motors."],
    richtig: 0,
    erklaerung: "Die beiden Wellen tragen gleich viel Energie in entgegengesetzte Richtungen. Deshalb steht das Muster.",
  },
  kriterien: "Phänomen stehende Welle: ortsfeste Knoten. Fehlvorstellung: Die Welle bleibe am Ende stecken.",
  musterloesung: { zustand: { ende: 0 }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const E_UEBERLAGERUNG: ErklaerLevel = {
  art: "erklaeren",
  id: "wellen-e3-ueberlagerung",
  titel: "Zwei Wellen am selben Ort",
  lernziel: "Du erklärst die stehende Welle als Überlagerung zweier gegenläufiger Wellen und deutest Knoten und Bäuche.",
  anknuepfung: "Zwei Wellen laufen durcheinander. Wie rechnet man zusammen, was ein Punkt dabei tut?",
  bloecke: [
    { typ: "text", text: "Wo sich Wellen treffen, addieren sich ihre Auslenkungen. Jede läuft danach unverändert weiter. Das heißt Überlagerung oder Superposition.\nEin Zeiger ist ein Pfeil, der sich einmal je Periode im Kreis dreht. Seine Länge ist die Amplitude, die Höhe seiner Spitze ist die Auslenkung in diesem Moment." },
    { typ: "bild", bild: "wellen-ueberlagerung", unterschrift: "Jede Welle hat an der Stelle einen Zeiger. Die Zeiger hängt man aneinander, ihre Höhe ist die Auslenkung." },
    { typ: "text", text: "Zeigen die beiden Zeiger gegeneinander, ist die Summe null. Liegen sie in einer Richtung, ist sie doppelt so groß." },
    { typ: "bild", bild: "wellen-knoten", unterschrift: "Das Seil schwingt zwischen der durchgezogenen und der gestrichelten Kurve." },
    { typ: "merke", text: "Laufen zwei gleiche Wellen gegeneinander, entsteht eine stehende Welle. An den Knoten ist die Auslenkung immer null, an den Bäuchen ist die Amplitude am größten. Benachbarte Knoten haben den Abstand $\\frac{\\lambda}{2}$." },
  ],
  fragen: [
    {
      frage: "Bei einer stehenden Welle liegen zwei Knoten $15\\,\\mathsf{cm}$ voneinander. Wie lang ist die Welle?",
      optionen: ["$30\\,\\mathsf{cm}$", "$15\\,\\mathsf{cm}$", "$7{,}5\\,\\mathsf{cm}$"],
      richtig: 0,
      erklaerung: "Von Knoten zu Knoten liegt nur eine halbe Wellenlänge. Eine ganze Welle braucht einen Berg und ein Tal.",
    },
    {
      frage: "Alle Punkte zwischen zwei benachbarten Knoten schwingen …",
      optionen: ["gleichzeitig nach oben und unten, verschieden weit.", "nacheinander, so wie bei einer laufenden Welle.", "gleich weit, nur zu verschiedenen Zeiten."],
      richtig: 0,
      erklaerung: "Zwischen zwei Knoten erreichen alle Punkte ihren höchsten Stand zur selben Zeit. Die Höhe hängt vom Ort ab.",
    },
  ],
  kriterien: "Zeigeraddition; Fehlvorstellung „in der stehenden Welle bewegt sich nichts“.",
};

const L_BAEUCHE: KursLevel = {
  id: "wellen-4-baeuche",
  titel: "Vier Bäuche",
  sim: SIM,
  lernziel: "Du berechnest die Frequenz, bei der auf einem Seil fester Länge eine bestimmte stehende Welle entsteht.",
  anknuepfung: "Knoten liegen im Abstand $\\frac{\\lambda}{2}$. Aber nicht jede Frequenz passt zur Länge des Seils.",
  aufgabe: "Jetzt hängen $100\\,\\mathsf{g}$ am Seil. Stelle eine Frequenz ein, bei der das fest eingespannte Seil mit genau vier Bäuchen kräftig schwingt. Die Länge des Seils beträgt $1{,}20\\,\\mathsf{m}$.",
  ablauf: {
    tun: [{ titel: "Einstellen", text: "Stelle eine Frequenz ein, bei der das fest eingespannte, $1{,}20\\,\\mathsf{m}$ lange Seil mit genau vier Bäuchen kräftig schwingt.", regler: ["f", "ende", "zeitlupe"], bild: "sw-seil" }],
  },
  messplan: [{
    frage: "Vier Bäuche passen auf $1{,}20\\,\\mathsf{m}$. Wie lang ist dann eine ganze Welle?",
    optionen: ["$60\\,\\mathsf{cm}$", "$30\\,\\mathsf{cm}$", "$120\\,\\mathsf{cm}$"],
    richtig: 0,
    erklaerung: "Zähle nach: Ein Bauch reicht von Knoten zu Knoten. Wie viele Bäuche braucht eine ganze Welle, also ein Berg und ein Tal?",
  }],
  setup: { start: { versuch: 0, f: 12, m: 0.1, ende: 0, zeitlupe: 1 }, gesperrt: ["versuch", "m"], werkzeuge: [] },
  anzeigen: ["sw-seil"],
  ziel: { typ: "zustand", bedingungen: [
    { groesse: "baeuche", wert: 4, tol: 0, beschreibung: "Das Seil soll mit vier Bäuchen kräftig schwingen" },
    { groesse: "halbwellen", mindest: 3.93, beschreibung: "Die Welle darf für vier Bäuche nicht zu lang sein" },
    { groesse: "minusHalbwellen", mindest: -4.07, beschreibung: "Die Welle darf für vier Bäuche nicht zu kurz sein" },
  ] },
  tipps: [
    "Vier Bäuche auf $1{,}20\\,\\mathsf{m}$: Wie breit ist ein Bauch, und wie viele Bäuche hat eine Wellenlänge?",
    "$\\lambda$ folgt aus der Zahl der Bäuche. Die Geschwindigkeit $c$ auf diesem Seil kennst du noch nicht: Miss sie mit dem Dämpfer oder suche die Grundschwingung.",
    "Bei der Grundschwingung (ein Bauch) ist $\\lambda = 2{,}40\\,\\mathsf{m}$. Vier Bäuche heißt: viermal so viele Halbwellen auf derselben Länge.",
  ],
  verstaendnis: {
    frage: "Auf einem anderen Seil gibt es bei $12\\,\\mathsf{Hz}$ zwei Bäuche. Bei welcher Frequenz entstehen drei?",
    optionen: ["$18\\,\\mathsf{Hz}$", "$24\\,\\mathsf{Hz}$", "$15\\,\\mathsf{Hz}$"],
    richtig: 0,
    erklaerung: "Die Frequenzen sind Vielfache der Grundfrequenz: $12\\,\\mathsf{Hz}$ für zwei Bäuche heißt $6\\,\\mathsf{Hz}$ je Bauch.",
  },
  kriterien: "Eigenfrequenzen $f_n = n \\cdot \\frac{c}{2 L}$. Mehrere Wege: c messen mit Dämpfer oder Grundfrequenz suchen.",
  musterloesung: { zustand: { f: 28.5 } },
};

const E_EIGEN: ErklaerLevel = {
  art: "erklaeren",
  id: "wellen-e8-eigen",
  titel: "Welche Frequenzen passen?",
  lernziel: "Du erklärst die Reflexion am festen und losen Ende und berechnest die Eigenfrequenzen eines Seils.",
  anknuepfung: "Vier Bäuche entstehen nur bei ganz bestimmter Frequenz. Welche Frequenzen passen, kann man vorher ausrechnen.",
  bloecke: [
    { typ: "bild", bild: "wellen-reflexion", unterschrift: "Ein einzelner Wellenberg läuft gegen das Ende und kommt zurück." },
    { typ: "text", text: "Ein festes Ende kann sich nicht bewegen. Hinlaufende und reflektierte Welle müssen sich dort immer zu null addieren, deshalb kommt ein Berg als Tal zurück (Phasensprung).\nAm losen Ende kommt ein Berg als Berg zurück. Dort liegt ein Bauch." },
    { typ: "bild", bild: "wellen-eigen", unterschrift: "Zwischen zwei festen Enden passen nur ganze halbe Wellen." },
    { typ: "formel", tex: "L = n \\cdot \\frac{\\lambda}{2} \\quad \\Rightarrow \\quad f_{n} = \\frac{c}{\\lambda} = n \\cdot \\frac{c}{2L}", text: "An beiden festen Enden liegt ein Knoten, also ist die Seillänge $L$ ein Vielfaches $n = 1, 2, 3, \\ldots$ von $\\frac{\\lambda}{2}$. Die Frequenz für $n = 1$ heißt Grundfrequenz." },
    { typ: "merke", text: "Am festen Ende wird eine Welle mit Phasensprung reflektiert (Berg wird Tal), dort liegt ein Knoten. Am losen Ende gibt es keinen Phasensprung, dort liegt ein Bauch.\nEin an beiden Enden festes Seil der Länge $L$ schwingt nur bei den Eigenfrequenzen $f_{n} = n \\cdot \\frac{c}{2L}$ kräftig (Resonanz). $c$ ist die Ausbreitungsgeschwindigkeit, $n$ die Zahl der Bäuche." },
  ],
  fragen: [
    {
      frage: "Ein $0{,}90\\,\\mathsf{m}$ langes Seil ist an beiden Enden fest, $c = 18\\,\\mathsf{\\frac{m}{s}}$. Was ist seine Grundfrequenz?",
      optionen: ["$10\\,\\mathsf{Hz}$", "$20\\,\\mathsf{Hz}$", "$5\\,\\mathsf{Hz}$"],
      richtig: 0,
      erklaerung: "Bei der Grundschwingung passt genau ein Bauch auf das Seil, das ist eine halbe Welle. Prüfe, welche Wellenlänge dazu gehört, und rechne dann $f = \\frac{c}{\\lambda}$.",
    },
    {
      frage: "Das Seil endet mit einem Ring, der an einer Stange frei gleitet. Ein Wellenberg läuft darauf zu. Was passiert?",
      optionen: ["Er kommt als Wellenberg zurück.", "Er kommt als Wellental zurück.", "Er bleibt am Ring stecken."],
      richtig: 0,
      erklaerung: "Der Ring ist nicht festgehalten, es muss sich dort also nichts zu null addieren. Stecken bleibt die Welle auch nicht, denn ihre Energie muss weiter.",
    },
  ],
  kriterien: "Phasensprung am festen Ende, Eigenfrequenzen f_n = n·c/(2L), Resonanz. Fehlvorstellung: Jede Frequenz gebe eine stehende Welle.",
};

const E_AUSBREITUNG: ErklaerLevel = {
  art: "erklaeren",
  id: "wellen-e9-ausbreitung",
  titel: "Zurück, geknickt, um die Ecke",
  lernziel: "Du beschreibst Reflexion, Brechung und Beugung als Erscheinungen, die bei jeder Wellenausbreitung auftreten.",
  anknuepfung: "Am festen Ende kam die Welle zurück. Was Wellen an Hindernissen noch tun, sieht man erst auf einer Wasserfläche.",
  bloecke: [
    { typ: "text", text: "In der Wellenwanne siehst du Wasserwellen von oben. Die Linien sind Wellenberge, sie heißen Wellenfronten." },
    { typ: "bild", bild: "wellen-wanne", unterschrift: "Von oben: Reflexion an einer Wand, Brechung am Übergang ins flache Wasser, Beugung an einem Spalt." },
    { typ: "text", text: "Bei der Reflexion wirft ein Hindernis die Welle zurück, unter dem gleichen Winkel wie beim Auftreffen. Im flachen Wasser läuft sie langsamer. Die Frequenz bleibt, also wird die Wellenlänge kürzer, und schräg ankommende Fronten knicken ab: Das ist Brechung." },
    { typ: "text", text: "Hinter einem schmalen Spalt läuft die Welle auch in den Bereich hinter den Wänden. Das ist Beugung. Sie ist stark, wenn der Spalt nicht viel breiter als die Wellenlänge ist." },
    { typ: "merke", text: "Reflexion: Die Welle wird zurückgeworfen, Einfallswinkel gleich Ausfallswinkel. Brechung: Ändert sich die Ausbreitungsgeschwindigkeit $c$, bleibt die Frequenz $f$ gleich, die Wellenlänge $\\lambda$ ändert sich und schräge Wellen ändern ihre Richtung. Beugung: An Spalten und Kanten läuft die Welle auch in den Schattenraum." },
  ],
  fragen: [
    {
      frage: "Eine Wasserwelle läuft ins flache Wasser und wird dort langsamer. Was bleibt gleich?",
      optionen: ["die Frequenz", "die Wellenlänge", "die Geschwindigkeit"],
      richtig: 0,
      erklaerung: "An der Grenze kommt in jeder Sekunde dieselbe Zahl von Bergen an, wie weiterläuft. Nach $c = \\lambda \\cdot f$ muss sich dann etwas anderes mit ändern.",
    },
    {
      frage: "Du hörst jemanden hinter einer offenen Tür sprechen, ohne die Person zu sehen. Welche Erscheinung hilft dabei vor allem?",
      optionen: ["Beugung", "Brechung", "Auslöschung"],
      richtig: 0,
      erklaerung: "Die Luft ist auf beiden Seiten der Tür gleich, die Geschwindigkeit $c$ ändert sich also nicht. Auslöschung würde den Schall nur leiser machen, nicht um die Ecke bringen.",
    },
  ],
  kriterien: "Phänomene nur beschreiben. Fehlvorstellung: Bei der Brechung ändere sich die Frequenz.",
};

const L_LAUF: KursLevel = {
  id: "wellen-5-lauf",
  titel: "Schall sichtbar machen",
  sim: SIM,
  lernziel: "Du liest am Oszilloskop eine laufende Schallwelle und verschiebst das Mikrofon um eine bekannte Zahl von Wellenlängen.",
  anknuepfung: "Auch Schall wird an Wänden zurückgeworfen. Seine Welle siehst du aber nicht, ein Mikrofon und ein Oszilloskop helfen.",
  aufgabe: "Ein Sender strahlt Ultraschall ab (zu hoch zum Hören). Das Oszilloskop zeigt die Signale über der Zeit, nicht über dem Ort: gelb das Mikrofon, blau den Sender. Jetzt sind sie im Gleichtakt (gleiche Phase): Berge liegen über Bergen, die Höhe darf verschieden sein. Schiebe das Mikrofon weg bis zum zweiten neuen Gleichtakt.",
  ablauf: {
    tun: [{ titel: "Schieben", text: "Jetzt sind Mikrofon (gelb) und Sender (blau) im Gleichtakt. Schiebe das Mikrofon weg bis zum zweiten neuen Gleichtakt. Die Höhe darf anders sein.", regler: ["s"], bild: "sw-oszi" }],
  },
  setup: { start: { versuch: 1, s: 0.18, wand: false, ref: true }, gesperrt: ["versuch", "wand", "ref", "nr"], werkzeuge: [] },
  anzeigen: ["sw-oszi", "sw-skala"],
  ziel: { typ: "zustand", bedingungen: [{ groesse: "s", wert: K.sRef + 2 * lambdaUS, tol: 0.0006, beschreibung: "Die Kurven sollen zum zweiten Mal wieder im Gleichtakt sein" }] },
  tipps: [
    "Schieb langsam und beobachte, wie die Berge der gelben Kurve gegenüber den blauen wandern.",
    "Liegen die Berge wieder genau übereinander, ist das Mikrofon eine Wellenlänge weiter. Du willst zwei davon. Die Höhe zählt dabei nicht.",
    "Lies beim ersten neuen Gleichtakt den Ort am Maßstab ab. Vom Start bis dahin ist es ein Schritt, bis zum zweiten Gleichtakt noch einmal derselbe.",
  ],
  fragen: { nachher: "Wie lang ist also eine Welle? Schreib deinen Wert auf, du brauchst ihn gleich." },
  verstaendnis: {
    frage: "Die gelbe Kurve ist zur blauen um eine halbe Periode verschoben. Wie weit ist das Mikrofon von der Ausgangsstelle weg?",
    optionen: ["Eine halbe Wellenlänge, oder eine ganze Zahl mehr dazu.", "Genau eine ganze Wellenlänge, sonst nichts.", "Ein Viertel der Wellenlänge, oder mehr dazu."],
    richtig: 0,
    erklaerung: "Eine Wellenlänge verschiebt die Kurve um eine volle Periode, eine halbe Wellenlänge um eine halbe Periode. Ganze Wellenlängen dazu ändern das Bild nicht.",
  },
  kriterien: "Phasenverschiebung und Wellenlänge bei laufender Welle. Ein Kästchen sind 5 µs, eine Periode 25 µs.",
  musterloesung: { zustand: { s: runde(K.sRef + 2 * lambdaUS) } },
};

const L_WAND: KursLevel = {
  id: "wellen-6-wand",
  titel: "Vorhersage: Ein Reflektor kommt dazu",
  sim: SIM,
  lernziel: "Du erkennst, dass auch bei Schall eine stehende Welle entsteht, deren Minima eine halbe Wellenlänge auseinanderliegen.",
  anknuepfung: "Ohne Hindernis verschiebt sich die Kurve nur. Jetzt kommt ein Reflektor hinter das Mikrofon, eine harte Platte, die den Schall zurückwirft.",
  aufgabe: "Was passiert mit der Höhe der gelben Kurve, wenn du das Mikrofon mit aufgestelltem Reflektor verschiebst? Lege dich fest, stelle ihn auf, schiebe und begründe.",
  ablauf: {
    vermuten: "Das Mikrofon empfängt den Ultraschall des Senders. Gleich stellst du einen Reflektor dahinter, eine harte Platte, und verschiebst das Mikrofon.",
    tun: [{ titel: "Reflektor", text: "Stelle den Reflektor auf. Verschiebe das Mikrofon und beobachte die Höhe der gelben Kurve.", regler: ["wand", "s"], bild: "sw-oszi" }],
  },
  setup: { start: { versuch: 1, s: 0.2, wand: false, ref: false }, gesperrt: ["versuch", "ref", "nr"], werkzeuge: [] },
  anzeigen: ["sw-oszi", "sw-skala"],
  ziel: {
    typ: "vorhersage",
    vorhersage: {
      frage: "Was zeigt das Oszilloskop beim Verschieben?",
      optionen: [
        "Die Höhe schwankt, Minima liegen eine halbe Wellenlänge auseinander.",
        "Die Höhe schwankt, Minima liegen eine ganze Wellenlänge auseinander.",
        "Die Höhe bleibt überall gleich, sie ist nur größer als ohne Reflektor.",
      ],
      richtig: 0,
    },
    versuch: [{ groesse: "wand", ist: true, beschreibung: "Stelle den Reflektor auf" }],
    begruendung: {
      frage: "Wie erklärst du das?",
      optionen: [
        "Der Hinweg wächst und der Rückweg schrumpft, ihr Unterschied ändert sich doppelt.",
        "Nur der Hinweg ändert sich, deshalb wiederholt sich alles nach einer ganzen Welle.",
        "Der Reflektor wirft den Schall überall gleich zurück, deshalb gibt es keine Orte.",
      ],
      richtig: 0,
      rueckmeldungen: [
        null,
        "Auch die zurückgeworfene Welle hat einen Weg zum Mikrofon. Was passiert mit ihm beim Verschieben?",
        "Schau auf das Oszilloskop: Die Höhe ist nicht an allen Orten dieselbe.",
      ],
      erklaerung: "Verschiebst du um $\\Delta x$, wird der Weg der einen Welle um $\\Delta x$ länger und der der anderen um $\\Delta x$ kürzer.",
    },
  },
  tipps: [
    "Schiebe in kleinen Schritten und achte nur auf die Höhe der gelben Kurve.",
    "Die Welle läuft zum Reflektor und zurück, dann läuft sie gegen die ankommende. Kennst du das vom Seil?",
    "Lies am Maßstab den Ort zweier benachbarter kleinster Ausschläge ab. Vergleiche ihren Abstand mit der Wellenlänge: Im letzten Level war sie halb so lang wie dein ganzer Schiebeweg.",
  ],
  verstaendnis: {
    frage: "Warum werden die Ausschläge an den Minima nicht ganz null?",
    optionen: [
      "Die zurücklaufende Welle ist schwächer als die hinlaufende.",
      "Das Mikrofon nimmt nur die hinlaufende Welle wahr.",
      "Die beiden Wellen haben verschiedene Frequenzen.",
    ],
    richtig: 0,
    erklaerung: "Der Reflektor schluckt etwas, und die Welle wird mit dem Weg schwächer. Zwei ungleich große Wellen löschen sich nie vollständig aus.",
  },
  kriterien: "Typische Fehlvorstellung: Minimaabstand λ statt λ/2; an den Knoten einer echten Messung sei das Signal genau null.",
  musterloesung: { zustand: { wand: true }, vorhersage: { wahl: 0, begruendung: 0 } },
};

const E_MESSEN: ErklaerLevel = {
  art: "erklaeren",
  id: "wellen-e4-messen",
  titel: "Aus Knoten wird die Wellenlänge",
  lernziel: "Du planst, wie man aus Minima die Wellenlänge und die Schallgeschwindigkeit bestimmt.",
  anknuepfung: "Auch Schall steht: Zwischen Sender und Reflektor liegen Orte, an denen es fast still ist. Daraus lässt sich die Wellenlänge gewinnen.",
  bloecke: [
    { typ: "bild", bild: "wellen-wand", unterschrift: "Die Luftteilchen pendeln, die Stellen starker und schwacher Signale bleiben am Ort." },
    { typ: "text", text: "Direkt am harten Reflektor können die Teilchen nicht pendeln: Dort ist ein Bewegungsknoten. Gerade dort schwankt aber der Druck am stärksten, ein Druckbauch. Das Mikrofon misst den Druck." },
    { typ: "text", text: "Ein einzelner Abstand zweier Minima ist klein. Ein Ablesefehler von $0{,}5\\,\\mathsf{mm}$ wäre dabei mehr als ein Zehntel." },
    { typ: "text", text: "Besser zählt man mehrere Minima ab. Trägt man den Ort $x$ gegen die Nummer $k$ auf, ist die Steigung $s$ der Abstand eines Minimums zum nächsten." },
    { typ: "formel", tex: "s = \\frac{\\lambda}{2} \\quad \\Rightarrow \\quad \\lambda = 2 \\cdot s \\qquad c = \\lambda \\cdot f", text: "$s$ ist der Abstand benachbarter Minima, $f$ die Frequenz des Senders." },
    { typ: "merke", text: "Benachbarte Minima einer stehenden Welle haben den Abstand $\\frac{\\lambda}{2}$. Misst du viele davon, wird der Fehler je Abstand klein. Aus $\\lambda$ und der Frequenz $f$ folgt die Ausbreitungsgeschwindigkeit $c = \\lambda \\cdot f$." },
  ],
  fragen: [
    {
      frage: "Unter Wasser: Vom ersten bis zum elften Minimum sind es $60\\,\\mathsf{mm}$. Der Sender hat $120\\,\\mathsf{kHz}$. Wie schnell läuft die Welle?",
      optionen: ["$1440\\,\\mathsf{\\frac{m}{s}}$", "$720\\,\\mathsf{\\frac{m}{s}}$", "$1309\\,\\mathsf{\\frac{m}{s}}$"],
      richtig: 0,
      erklaerung: "Vom ersten bis zum elften sind es $10$ Abstände, nicht $11$. Ein Abstand ist $6{,}0\\,\\mathsf{mm}$, die Welle also $12\\,\\mathsf{mm}$ lang.",
    },
    {
      frage: "An einem harten Reflektor ruhen die Luftteilchen. Was zeigt ein Mikrofon direkt davor?",
      optionen: ["ein großes Signal, weil der Druck stark schwankt", "kein Signal, weil sich die Teilchen nicht bewegen", "immer dasselbe Signal wie ohne den Reflektor"],
      richtig: 0,
      erklaerung: "Das Mikrofon reagiert auf Druckschwankungen, nicht auf den Weg der Teilchen. Und die reflektierte Welle ändert das Signal sehr wohl.",
    },
  ],
  kriterien: "Zaunpfahlfehler (n Minima, n−1 Abstände) und Faktor 2. Druckbauch gegen Bewegungsknoten am harten Reflektor.",
};

const L_SCHALL: KursLevel = {
  id: "wellen-7-schall",
  titel: "Selbst messen: Wie schnell ist Schall?",
  sim: SIM,
  lernziel: "Du bestimmst die Schallgeschwindigkeit aus einer eigenen Messreihe an der stehenden Ultraschallwelle.",
  anknuepfung: "Jetzt hast du das Verfahren. Du misst, wie schnell Schall in diesem Raum läuft.",
  aufgabe: "Wie schnell läuft Ultraschall durch die Luft? Sender $40{,}0\\,\\mathsf{kHz}$, Mikrofon, Reflektor, Maßstab und Zählwerk stehen bereit. Am Zählwerk stellst du selbst die Nummer jedes Minimums ein: 0, 1, 2 und so weiter. Nimm eine Messreihe auf, werte sie aus und gib $c$ an.",
  ablauf: {
    tun: [
      { titel: "Aufbau", text: "Stelle Reflektor und Sendersignal so ein, wie du sie zum Messen brauchst.", regler: ["wand", "ref"], bild: "sw-oszi" },
      { titel: "Messen", text: "Suche mindestens sechs Minima nacheinander. Stelle je die Nummer (0, 1, 2 …) ein, tippe „Messwert übernehmen“ und lies den Ort am Maßstab in $\\mathsf{mm}$ ab.", regler: ["s", "nr"], bild: "sw-oszi" },
    ],
    auswerten: "Bestimme die Schallgeschwindigkeit $c$ mit der Steigung der Geraden. Der Sender arbeitet bei $40{,}0\\,\\mathsf{kHz}$. Gib $c$ in $\\mathsf{m/s}$ ein.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Was änderst du zwischen zwei Messungen?",
      optionen: ["Ich schiebe das Mikrofon zum nächsten Minimum.", "Ich ändere die Frequenz des Senders etwas.", "Ich verschiebe Reflektor und Mikrofon zugleich."],
      richtig: 0,
      erklaerung: "Du brauchst Orte, die durch die Welle selbst festgelegt sind, bei sonst gleichem Aufbau. Der Sender arbeitet bei einer festen Frequenz.",
    },
    {
      frage: "Was trägst du auf, um $\\lambda$ zu bekommen?",
      optionen: ["Den Ort $x$ gegen die Nummer $k$ des Minimums.", "Die Höhe der Kurve gegen die Nummer $k$.", "Den Ort $x$ gegen die Zeit der Ablesung."],
      richtig: 0,
      erklaerung: "Die Steigung der Orte über der Nummer ist der Abstand von Minimum zu Minimum. Die Höhe der Kurve sagt nichts über Längen.",
    },
  ],
  setup: { start: { versuch: 1, s: 0.2, wand: true, ref: false, nr: 0, ablesen: 1 }, gesperrt: ["versuch"], werkzeuge: ["tabelle", "auswertung"], auswertungen: ["x-k"], ergebnisVerbergen: true },
  anzeigen: ["sw-oszi", "sw-skala"],
  ziel: { typ: "ergebnis", groesse: "c", wert: K.cSchall, relTol: 0.025, einheit: "m/s", auswertung: "x-k", mindest: 6 },
  tipps: [
    "Suche ein Minimum (kleinste Kurve), stelle das Zählwerk auf $0$ und übernimm den Ort. Schiebe zum nächsten, zähle eins weiter.",
    "Die Steigung $s$ ist der Abstand zweier Minima. Dann ist $\\lambda = 2 \\cdot s$ und $c = \\lambda \\cdot f$.",
    "Rechne in Metern und Hertz. Beispiel für Wasser: $s = 18{,}5\\,\\mathsf{mm}$ und $f = 40\\,\\mathsf{kHz}$ geben $c = 2 \\cdot 0{,}0185 \\cdot 40\\,000 = 1480\\,\\mathsf{\\frac{m}{s}}$.",
  ],
  fragen: { nachher: "Welcher Fehler wäre schlimmer: ein Minimum überspringen oder den Ort um $0{,}5\\,\\mathsf{mm}$ falsch lesen?" },
  verstaendnis: {
    frage: "An einem warmen Tag läuft Schall schneller. Der Sender bleibt bei $40\\,\\mathsf{kHz}$. Was siehst du?",
    optionen: ["Die Minima liegen weiter auseinander.", "Die Minima liegen dichter beieinander.", "Die Minima liegen an denselben Orten."],
    richtig: 0,
    erklaerung: "Bei gleicher Frequenz gehört zu einer größeren Geschwindigkeit eine längere Welle, also auch ein größerer Abstand.",
  },
  kriterien: "Ergebnis auf 2,5 % genau (Luft bei 21 °C: 344 m/s). Größter Fehler: ein Minimum zu viel oder zu wenig zählen; er verschiebt die Gerade sichtbar.",
  musterloesung: { messreihe: minima(1).slice(0, 7).map((s, i) => ({ s: runde(s), nr: i })) },
};

// ---- eA ----

const E_GANG: ErklaerLevel = {
  art: "erklaeren",
  id: "wellen-e5-gang",
  titel: "Zwei Sender: der Gangunterschied",
  lernziel: "Du sagst aus dem Gangunterschied voraus, wo sich zwei Wellen verstärken oder auslöschen.",
  anknuepfung: "Beim Reflektor stammen beide Wellen von einem Sender. Zwei Sender im gleichen Takt können das auch.",
  bloecke: [
    { typ: "text", text: "Zwei Sender schwingen im gleichen Takt. An einem Punkt kommt die Welle mit dem längeren Weg später an. Der Unterschied der Wege heißt Gangunterschied $\\Delta s$." },
    { typ: "bild", bild: "wellen-gang", unterschrift: "Die Wege, die Zeiger und ihre Summe. Die Wellenlänge ist hier stark vergrößert." },
    { typ: "formel", tex: "\\Delta s = k \\cdot \\lambda \\qquad \\Delta s = \\left(k + \\frac{1}{2}\\right) \\cdot \\lambda", text: "Links Verstärkung (Zeiger gleich gerichtet), rechts Auslöschung (Zeiger entgegen), mit $k = 0, 1, 2, \\ldots$" },
    { typ: "bild", bild: "wellen-fernfeld", unterschrift: "Weit weg laufen beide Wege fast parallel. Das Lot von Sender 1 auf den anderen Weg schneidet $\\Delta s$ ab. Der Winkel $\\alpha$ zwischen Lot und $d$ ist derselbe wie zwischen Mittelachse und Weg, denn ihre Schenkel stehen paarweise senkrecht." },
    { typ: "formel", tex: "\\sin(\\alpha) = \\frac{\\Delta s}{d} \\qquad y = a \\cdot \\tan(\\alpha)", text: "Weit weg von den Sendern (Abstand $a$ viel größer als ihr Abstand $d$): $\\alpha$ ist der Winkel zur Mitte, $y$ der Abstand von der Mitte." },
    { typ: "merke", text: "Zwei Sender im gleichen Takt: Wo der Gangunterschied $\\Delta s = k \\cdot \\lambda$ ist, verstärken sich die Wellen. Wo $\\Delta s = (k + \\frac{1}{2}) \\cdot \\lambda$ ist, löschen sie sich aus. Das Muster heißt Interferenz." },
  ],
  fragen: [
    {
      frage: "$\\lambda = 2\\,\\mathsf{cm}$, ein Punkt ist $31\\,\\mathsf{cm}$ und $36\\,\\mathsf{cm}$ von den beiden Sendern entfernt. Was gilt?",
      optionen: ["Auslöschung, weil $\\Delta s = 2{,}5 \\cdot \\lambda$.", "Verstärkung, weil $\\Delta s = 2 \\cdot \\lambda$.", "Verstärkung, weil $\\Delta s = 5 \\cdot \\lambda$."],
      richtig: 0,
      erklaerung: "Der Gangunterschied ist $5\\,\\mathsf{cm}$, das sind zweieinhalb Wellenlängen. Die Zeiger zeigen dann gegeneinander.",
    },
  ],
  kriterien: "Gangunterschied und Phasendifferenz, Fernfeldnäherung.",
};

const Y1 = ortMitGang(1);
const L_ZWEI: KursLevel = {
  id: "wellen-8-zwei",
  titel: "Das erste Maximum neben der Mitte",
  sim: SIM,
  lernziel: "Du berechnest die Lage des ersten Nebenmaximums und findest es am Versuch.",
  anknuepfung: "Du kannst jetzt voraussagen, wo es laut ist. Prüfe es am Aufbau.",
  aufgabe: "Zwei Ultraschallsender ($\\lambda = 8{,}6\\,\\mathsf{mm}$) stehen $d = 5{,}0\\,\\mathsf{cm}$ auseinander, das Mikrofon fährt quer im Abstand $a = 60\\,\\mathsf{cm}$. Berechne, bei welchem $y$ das erste Maximum neben der Mitte liegt, und stelle das Mikrofon dorthin (positive $y$). Rechne zuerst. Danach kannst du das Oszilloskop zur Kontrolle einschalten.",
  ablauf: {
    tun: [{ titel: "Hinschieben", text: "Berechne das $y$ des ersten Maximums neben der Mitte ($\\lambda = 8{,}6\\,\\mathsf{mm}$, $d = 5{,}0\\,\\mathsf{cm}$, $a = 60\\,\\mathsf{cm}$). Stelle das Mikrofon dorthin, bei positivem $y$.", regler: ["y"] }],
  },
  setup: { start: { versuch: 2, y: 0, s2: true }, gesperrt: ["versuch", "s2"], werkzeuge: [] },
  anzeigen: ["sw-skala"],
  ziel: { typ: "zustand", bedingungen: [{ groesse: "y", wert: Y1, tol: 0.005, beschreibung: "Stelle das Mikrofon auf das erste Maximum bei positivem y" }] },
  tipps: [
    "Das erste Maximum neben der Mitte gehört zu $k = 1$, also zu $\\Delta s = \\lambda$.",
    "$\\sin(\\alpha) = \\frac{\\lambda}{d}$ und $y = a \\cdot \\tan(\\alpha)$. Längen in gleicher Einheit.",
    "$\\sin(\\alpha) = \\frac{0{,}86\\,\\mathsf{cm}}{5{,}0\\,\\mathsf{cm}} = 0{,}172$. Berechne $\\alpha$ und dann $y$.",
  ],
  verstaendnis: {
    frage: "Du vergrößerst den Abstand $d$ der Sender. Wie verändert sich das Muster auf der Schiene?",
    optionen: ["Die Maxima rücken zusammen.", "Die Maxima rücken auseinander.", "Die Maxima bleiben, wo sie sind."],
    richtig: 0,
    erklaerung: "Für $\\Delta s = \\lambda$ genügt bei größerem $d$ ein kleinerer Winkel: $\\sin(\\alpha) = \\frac{\\lambda}{d}$.",
  },
  kriterien: "Erstes Nebenmaximum bei etwa 105 mm. Die Fernfeldnäherung weicht vom exakten Wert um weniger als 1 mm ab.",
  musterloesung: { zustand: { y: Number(Y1.toFixed(3)) } },
};

const E_RECHNEN: ErklaerLevel = {
  art: "erklaeren",
  id: "wellen-e6-rechnen",
  titel: "Die stehende Welle rechnen",
  lernziel: "Du leitest die Gleichung der stehenden Welle aus zwei gegenläufigen Wellen her.",
  anknuepfung: "Die Zeiger haben gezeigt, dass Knoten an festen Orten liegen. Eine Gleichung sagt, wo genau.",
  bloecke: [
    { typ: "text", text: "Am Ursprung schwingt eine laufende Welle mit $y = \\hat{y} \\sin(\\frac{2\\pi t}{T})$. Die Stelle $x$ macht dasselbe später, um die Laufzeit $\\frac{x}{c}$.\nMit $c = \\frac{\\lambda}{T}$ steht dann $\\frac{t}{T} - \\frac{x}{\\lambda}$ in der Klammer. Läuft die Welle nach links, kommt sie dort früher an: Aus dem Minus wird ein Plus." },
    { typ: "formel", tex: "y_{1} = \\hat{y} \\sin\\left(2\\pi\\left(\\frac{t}{T} - \\frac{x}{\\lambda}\\right)\\right) \\qquad y_{2} = \\hat{y} \\sin\\left(2\\pi\\left(\\frac{t}{T} + \\frac{x}{\\lambda}\\right)\\right)" },
    { typ: "formel", tex: "y = y_{1} + y_{2} = 2\\hat{y} \\cos\\left(\\frac{2\\pi x}{\\lambda}\\right) \\sin\\left(\\frac{2\\pi t}{T}\\right)", text: "Mit dem Additionssatz $\\sin(\\alpha - \\beta) + \\sin(\\alpha + \\beta) = 2 \\sin(\\alpha) \\cos(\\beta)$. Der Kosinus gibt jedem Ort seine Amplitude, der Sinus den gemeinsamen Takt." },
    { typ: "bild", bild: "wellen-knoten-bauch", unterschrift: "Die Amplitude dieser Gleichung über dem Ort: Bei $x = 0$ liegt ein Bauch." },
    { typ: "text", text: "Liegt bei $x = 0$ ein festes Ende, kommt die reflektierte Welle mit Minuszeichen zurück. Dann tauschen Sinus und Kosinus die Plätze:\n$y = 2\\hat{y} \\sin(\\frac{2\\pi x}{\\lambda}) \\cos(\\frac{2\\pi t}{T})$\nBei $x = 0$ liegt ein Knoten." },
    { typ: "merke", text: "Die stehende Welle $y = 2\\hat{y} \\cos(\\frac{2\\pi x}{\\lambda}) \\sin(\\frac{2\\pi t}{T})$ hat Knoten, wo der Kosinus null ist, also bei $x = \\frac{\\lambda}{4} + n \\cdot \\frac{\\lambda}{2}$. Die Amplitude hängt vom Ort ab, der Takt ist zwischen zwei Knoten überall gleich." },
  ],
  fragen: [
    {
      frage: "Die Welle $y_{1}$ läuft nach rechts. Wie viel später als der Ursprung schwingt die Stelle $x = \\frac{\\lambda}{4}$?",
      optionen: ["um eine Viertelperiode", "um eine halbe Periode", "um vier Perioden"],
      richtig: 0,
      erklaerung: "In einer Periode kommt die Welle eine ganze Wellenlänge weit. Für einen Bruchteil der Länge braucht sie denselben Bruchteil der Zeit.",
    },
    {
      frage: "In dieser Gleichung: Wie groß ist die Amplitude bei $x = \\frac{\\lambda}{6}$?",
      optionen: ["$\\hat{y}$", "$2\\hat{y}$", "null"],
      richtig: 0,
      erklaerung: "Es ist $\\cos(\\frac{2\\pi}{6}) = \\cos(60^{\\circ}) = 0{,}5$. Die Amplitude ist $2\\hat{y} \\cdot 0{,}5$.",
    },
  ],
  kriterien: "Zeit- und Ortsanteil trennen; Knoten aus den Nullstellen.",
};

const L_MIKRO: KursLevel = {
  id: "wellen-9-mikro",
  titel: "Selbst messen: Mikrowellen",
  sim: SIM,
  lernziel: "Du bestimmst die Ausbreitungsgeschwindigkeit von Mikrowellen aus einer stehenden Welle vor einer Metallplatte.",
  anknuepfung: "Das Verfahren braucht nur Sender, Reflektor und Empfänger. Es passt also auch zu einer ganz anderen Welle.",
  aufgabe: "Wie schnell laufen Mikrowellen? Der Sender arbeitet bei $9{,}40\\,\\mathsf{GHz}$, eine Metallplatte wirft die Welle zurück, der Empfänger zeigt eine Spannung. Nimm eine Messreihe auf und gib $c$ an.",
  ablauf: {
    tun: [{ titel: "Messen", text: "Suche mindestens fünf Minima nacheinander. Stelle je die Nummer (0, 1, 2 …) ein, tippe „Messwert übernehmen“ und lies den Ort am Maßstab in $\\mathsf{mm}$ ab.", regler: ["sm", "wand", "nr"], bild: "sw-skala" }],
    auswerten: "Bestimme die Geschwindigkeit $c$ der Mikrowellen mit der Steigung der Geraden. Der Sender arbeitet bei $9{,}40\\,\\mathsf{GHz}$. Gib $c$ in $\\mathsf{m/s}$ ein.",
  },
  messauftrag: true,
  messplan: [
    {
      frage: "Was verrät dir, dass du an einem Knoten bist?",
      optionen: ["Die angezeigte Spannung ist dort am kleinsten.", "Die angezeigte Spannung ist dort am größten.", "Die angezeigte Spannung ändert sich dort nicht."],
      richtig: 0,
      erklaerung: "An Knoten heben sich die Wellen auf. Der größte Wert gehört zu einem Bauch, ein gleichbleibender Wert zu einer laufenden Welle.",
    },
  ],
  setup: { start: { versuch: 3, sm: 0.35, wand: true, nr: 0, ablesen: 1 }, gesperrt: ["versuch"], werkzeuge: ["tabelle", "auswertung"], auswertungen: ["x-k"], ergebnisVerbergen: true },
  anzeigen: ["sw-mv", "sw-skala"],
  ziel: { typ: "ergebnis", groesse: "c", wert: K.cLicht, relTol: 0.03, einheit: "m/s", auswertung: "x-k", mindest: 5 },
  tipps: [
    "Schiebe den Empfänger, bis die Spannung am kleinsten ist. Das ist der Ort, den du übernimmst. Dann zum nächsten.",
    "Die Steigung $s$ ist der Abstand von Minimum zu Minimum. Es gilt $c = 2 \\cdot s \\cdot f$.",
    "$9{,}40\\,\\mathsf{GHz}$ sind $9{,}40 \\cdot 10^{9}\\,\\mathsf{Hz}$. Die Steigung in Meter umrechnen. Gib das Ergebnis in $\\mathsf{\\frac{m}{s}}$ ein, etwa als 2,5e8.",
  ],
  fragen: { nachher: "Vergleiche dein $c$ mit einer Geschwindigkeit, die du schon kennst. Was vermutest du?" },
  verstaendnis: {
    frage: "Die Frequenz wird verdoppelt. Was ändert sich am Muster vor der Platte?",
    optionen: ["Die Minima rücken auf den halben Abstand zusammen.", "Die Minima rücken auf den doppelten Abstand auseinander.", "Die Minima bleiben an ihren Orten, nur schwingt es schneller."],
    richtig: 0,
    erklaerung: "Die Geschwindigkeit bleibt. Doppelte Frequenz heißt halbe Wellenlänge und damit halben Abstand der Minima.",
  },
  kriterien: "c auf 3 % genau, also die Lichtgeschwindigkeit. Faktor 2 (Minimaabstand λ/2) ist die häufigste Fehlerquelle.",
  musterloesung: { messreihe: minima(3).slice(0, 6).map((s, i) => ({ sm: runde(s), nr: i })) },
};

const E_EM: ErklaerLevel = {
  art: "erklaeren",
  id: "wellen-e7-em",
  titel: "Eine Welle ohne Stoff",
  lernziel: "Du erklärst Mikrowellen als elektromagnetische Welle und unterscheidest sie vom Schall.",
  anknuepfung: "Dein Wert liegt bei rund $3 \\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}$. Das ist die Geschwindigkeit des Lichts.",
  bloecke: [
    { typ: "text", text: "Mikrowellen sind elektromagnetische Wellen, wie Licht und Funk. Es schwingen keine Teilchen, sondern ein elektrisches und ein magnetisches Feld." },
    { typ: "bild", bild: "wellen-em", unterschrift: "Beide Felder stehen senkrecht zur Ausbreitung: eine Transversalwelle." },
    { typ: "text", text: "Sie braucht kein Medium und läuft auch durch den leeren Raum. An einer Metallplatte wird sie zurückgeworfen, dort liegt ein Knoten des elektrischen Feldes." },
    { typ: "merke", text: "Elektromagnetische Wellen sind Transversalwellen aus schwingenden elektrischen und magnetischen Feldern. Sie laufen im Vakuum mit $c \\approx 3{,}0 \\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}$ und brauchen kein Medium. Auch bei ihnen gilt $c = \\lambda \\cdot f$." },
  ],
  fragen: [
    {
      frage: "Funk im UKW-Band hat $100\\,\\mathsf{MHz}$. Wie lang ist die Welle?",
      optionen: ["$3{,}0\\,\\mathsf{m}$", "$30\\,\\mathsf{m}$", "$0{,}33\\,\\mathsf{m}$"],
      richtig: 0,
      erklaerung: "$\\lambda = \\frac{c}{f}$ mit $c = 3{,}0 \\cdot 10^{8}\\,\\mathsf{\\frac{m}{s}}$ und $f = 1{,}0 \\cdot 10^{8}\\,\\mathsf{Hz}$.",
    },
  ],
  kriterien: "Schall braucht ein Medium, elektromagnetische Wellen nicht.",
};

export const KURS: KursDef = {
  beschreibung: "Laufende und stehende Wellen am Seil, mit Ultraschall und mit Mikrowellen.",
  leitfrage: "Wie kann eine Welle auf der Stelle stehen, und was verrät das über ihre Wellenlänge?",
  antwort: "Eine stehende Welle entsteht, wenn eine Welle und ihre Reflexion sich überlagern: An manchen Orten heben sie sich immer auf (Knoten), dazwischen schwingt es stark (Bäuche). Benachbarte Knoten haben den Abstand $\\frac{\\lambda}{2}$. Kennt man diesen Abstand und die Frequenz, folgt die Geschwindigkeit $c = \\lambda \\cdot f$.",
  kapitel: [
    { id: "wellen-laeuft", titel: "Eine Welle läuft", lernziel: "Du beschreibst eine laufende Welle mit ihren Größen.", frage: "Was breitet sich aus, wenn eine Welle läuft?", fazit: "Es läuft eine Störung, die Teilchen bleiben an ihrem Platz. Es gilt $c = \\lambda \\cdot f$. Offen ist, was passiert, wenn die Welle am Ende zurückkommt.", level: [L_FREQUENZ, E_GROESSEN, L_LAMBDA, E_RICHTUNG] },
    { id: "wellen-zurueck", titel: "Die Welle kommt zurück", lernziel: "Du erklärst die stehende Welle auf dem Seil.", frage: "Warum bleiben auf einem festgebundenen Seil manche Stellen in Ruhe?", fazit: "Hin und zurück überlagern sich zu Knoten und Bäuchen, Knoten im Abstand $\\frac{\\lambda}{2}$. Offen ist, ob auch Schall so stehen kann.", level: [L_FEST, E_UEBERLAGERUNG, L_BAEUCHE, E_EIGEN, E_AUSBREITUNG] },
    { id: "wellen-schall", titel: "Schall vermessen", lernziel: "Du bestimmst Wellenlänge und Schallgeschwindigkeit mit Ultraschall.", frage: "Steht auch der Schall still?", fazit: "Auch Schall bildet vor einem Reflektor eine stehende Welle. Aus dem Abstand der Minima folgen $\\lambda$ und $c$.", level: [L_LAUF, L_WAND, E_MESSEN, L_SCHALL] },
    { id: "wellen-ea", titel: "Zwei Sender und Mikrowellen", niveau: "eA", lernziel: "Du berechnest Interferenz und stehende Wellen und übertragst das auf elektromagnetische Wellen.", frage: "Wie rechnet man das, und gilt es auch für Wellen ohne Stoff?", fazit: "Gangunterschied und gegenläufige Wellen erklären jedes Muster. Auch Mikrowellen folgen $c = \\lambda \\cdot f$, mit der Lichtgeschwindigkeit.", level: [E_GANG, L_ZWEI, E_RECHNEN, L_MIKRO, E_EM] },
  ],
};

export const WELLEN_LEVEL: KursLevel[] = [L_FREQUENZ, L_LAMBDA, L_FEST, L_BAEUCHE, L_LAUF, L_WAND, L_SCHALL, L_ZWEI, L_MIKRO];
