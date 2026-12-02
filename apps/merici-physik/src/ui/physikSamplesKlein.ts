// Beispiele für die schlanken Physik-Formate (rechenformate.ts, begriffsformate.ts, kernformate.ts) für die Entwickler-Vorschau (#/dev) und den
// Selbsttest „beispiele“. Noch keine Katalog-Blöcke; die Aufgaben stehen hier, bis die Kataloge sie nutzen.
// KLEIN_BAUER hält die Generatoren mit ihren Eingaben, damit der Selbsttest sie mit vielen Zufallswürfen prüfen kann.
import type { Rng } from "../content";
import type { SampleSpec } from "@schule/luecken/src/ui/devSamples";
import type { Aufgabe } from "../content/physik/formatkit";
import { einheitUmrechnen, einheitenCheck, messunsicherheit, schaetzen, zehnerpotenzVorsatz } from "../content/physik/rechenformate";
import { begriffKarten, entscheidungsmatrix, fachsprache, herleitung, modellDeuten, mondphase, poleMagnet, versuchPlanen } from "../content/physik/begriffsformate";
import { bahnkurve, bewegungsbild, energieniveau, interferenzOrdnungen, interferometerWeg, orbitalZuordnen, potenzialtopf, sankey, spektrum, stehendeWelle, zerfallGleichung, zerfallReihe, halbwertszeit } from "../content/physik/kernformate";
import { uMath } from "../content/physik/formatkit";

export interface KleinBauer { name: string; format: string; build: (rng: Rng) => Aufgabe }

const fest = (): Rng => { let x = 7; return () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; };
const nr = (nummer: number) => `Stufe ${nummer}`;
const B = (format: string, name: string, build: (rng: Rng) => Aufgabe): KleinBauer => ({ format, name, build });

export const KLEIN_BAUER: KleinBauer[] = [
  // Rechnen mit Größen
  B("einheit-umrechnen", `Einheit umrechnen: mA in A, ${nr(1)}`, (r) => einheitUmrechnen({ stufe: 1, wert: 250, von: "mA", nach: "A", symbol: "I", kette: [{ zaehler: "1 A", nenner: "1000 mA" }] }, r)),
  B("einheit-umrechnen", `Einheit umrechnen: km/h in m/s mit Umrechnungskette, ${nr(2)}`, (r) => einheitUmrechnen({ stufe: 2, wert: 72, von: "km/h", nach: "m/s", symbol: "v", kette: [{ zaehler: "1000 m", nenner: "1 km" }, { zaehler: "1 h", nenner: "3600 s" }] }, r)),
  B("einheit-umrechnen", `Einheit umrechnen: g/cm³ in kg/m³, ${nr(3)}`, (r) => einheitUmrechnen({ stufe: 3, wert: 2.5, von: "g/cm³", nach: "kg/m³", symbol: "ρ", kette: [{ zaehler: "1 kg", nenner: "1000 g" }, { zaehler: "1000000 cm³", nenner: "1 m³" }] }, r)),
  B("einheit-umrechnen", `Einheit umrechnen: mm² in m², ${nr(3)}`, (r) => einheitUmrechnen({ stufe: 3, wert: 350, von: "mm²", nach: "m²", symbol: "A", kette: [{ zaehler: "1 m²", nenner: "1000000 mm²" }] }, r)),
  B("zehnerpotenz-vorsatz", "Vorsätze den Zehnerpotenzen zuordnen", (r) => zehnerpotenzVorsatz({ art: "vorsaetze", vorsaetze: ["k", "M", "G", "m", "µ", "n"] }, r)),
  B("zehnerpotenz-vorsatz", "Schreibweise wechseln: 0,00025 A", (r) => zehnerpotenzVorsatz({ art: "schreibweise", wert: 0.00025, einheit: "A", vorsatz: "µ" }, r)),
  B("zehnerpotenz-vorsatz", "Größenordnungen vergleichen: Stromstärken ordnen", (r) => zehnerpotenzVorsatz({ art: "vergleich", werte: [{ wert: 3, einheit: "mA" }, { wert: 0.5, einheit: "A" }, { wert: 800, einheit: "µA" }, { wert: 0.002, einheit: "kA" }] }, r)),
  B("einheiten-check", "Dimensionsprobe: Welche Formel kann für die Geschwindigkeit stimmen?", (r) => einheitenCheck({
    art: "formel", gesucht: "m/s",
    frage: `Welche Formel kann für die Geschwindigkeit $v$ stimmen? Der Weg $s$ ist in ${uMath("m")}, die Zeit $t$ in ${uMath("s")} und die Beschleunigung $a$ in ${uMath("m/s²")} angegeben.`,
    kandidaten: [{ gleichung: "v = s : t", symbole: ["v", "s", "t"], einheit: "m/s" }, { gleichung: "v = s · t", symbole: ["v", "s", "t"], einheit: "m·s" }, { gleichung: "v = a · t²", symbole: ["v", "a", "t"], einheit: "m" }, { gleichung: "v = a : t", symbole: ["v", "a", "t"], einheit: "m/s³" }],
  }, r)),
  B("einheiten-check", "Dimensionsprobe: N mal m", (r) => einheitenCheck({ art: "einheit", frage: `Welche Einheit ergibt ${uMath("N·m")}?`, ausdruck: "N·m", ergebnis: "J", falsche: ["W", "N", "Pa"] }, r)),
  B("einheiten-check", "Dimensionsprobe: Einheit einer Steigung", (r) => einheitenCheck({ art: "einheit", frage: `Im Diagramm steht der Weg in ${uMath("m")} nach oben und die Zeit in ${uMath("s")} nach rechts. Welche Einheit hat die Steigung?`, ausdruck: "m/s", ergebnis: "m/s", falsche: ["m·s", "s/m", "m"] }, r)),
  B("schaetzen", `Schätzen: Größenordnung der Masse einer Tafel Schokolade, ${nr(1)}`, (r) => schaetzen({ stufe: 1, frage: "Wie schwer ist eine Tafel Schokolade?", wert: 100, einheit: "g", vergleich: "Eine Tafel Schokolade wiegt etwa 100 g." }, r)),
  B("schaetzen", `Schätzen: Leistung einer Glühlampe mit Vergleichswerten, ${nr(2)}`, (r) => schaetzen({ stufe: 2, frage: "Welche Leistung hat eine Haushalts-Glühlampe?", wert: 60, einheit: "W", bezug: [{ name: "Handy-Ladegerät", wert: 10, einheit: "W" }, { name: "Wasserkocher", wert: 2000, einheit: "W" }], vergleich: "Eine Glühlampe hat etwa 60 W, ein Wasserkocher dagegen 2000 W." }, r)),
  B("schaetzen", `Schätzen: Höhe eines Zimmers, ${nr(3)}`, (r) => schaetzen({ stufe: 3, frage: "Wie hoch ist ein Wohnzimmer?", wert: 2.5, einheit: "m", vergleich: "Eine Zimmertür ist etwa 2 m hoch, die Decke noch etwas höher." }, r)),
  B("messunsicherheit", "Messunsicherheit: Fallzeit aus fünf Messungen", (r) => messunsicherheit({
    stufe: 3, aufgabe: "Eine Kugel fällt aus 3 m Höhe. Du stoppst die Fallzeit fünfmal.", symbol: "t", name: "Fallzeit", einheit: "s",
    werte: [2.41, 2.55, 2.48, 2.44, 2.5], skalenteil: 0.1, literatur: 2.45,
    quellen: [{ text: "Die Stoppuhr geht immer etwas nach.", art: "systematisch" }, { text: "Du drückst die Stoppuhr mal früher, mal später.", art: "zufällig" }, { text: "Der Nullpunkt des Maßbands ist abgeschnitten.", art: "systematisch" }, { text: "Die Kugel wird jedes Mal etwas anders losgelassen.", art: "zufällig" }],
  }, r)),
  // Sprache und Denken
  B("versuch-planen", "Versuch planen: Fadenpendel", (r) => versuchPlanen({
    frage: "Hängt die Schwingungsdauer eines Fadenpendels von der Länge des Fadens ab?",
    phasen: ["Frage: Hängt die Schwingungsdauer von der Fadenlänge ab?", "Vermutung: Ein längerer Faden schwingt langsamer.", "Aufbau: Eine Kugel hängt an einem Faden, den du verkürzen kannst.", "Durchführung: Für jede Fadenlänge stoppst du die Zeit für zehn Schwingungen.", "Auswertung: Du trägst die Schwingungsdauer gegen die Länge in ein Diagramm."],
    veraendern: "die Fadenlänge", messen: "die Schwingungsdauer", gleich: ["die Masse der Kugel", "der Auslenkwinkel", "der Ort des Versuchs"],
    geraete: [{ groesse: "Fadenlänge", geraet: "Maßband" }, { groesse: "Schwingungsdauer", geraet: "Stoppuhr" }, { groesse: "Masse der Kugel", geraet: "Waage" }], extraGeraete: ["Thermometer", "Federkraftmesser"],
  }, r)),
  B("modell-deuten", "Modell deuten: Teilchenmodell von Wasser", (r) => modellDeuten({
    phaenomen: "Wasser fließt und nimmt die Form des Gefäßes an. Man kann es aber kaum zusammendrücken.",
    modelle: ["Die Teilchen sitzen fest an ihrem Platz und schwingen nur ein wenig.", "Die Teilchen bewegen sich frei und sind weit auseinander.", "Die Teilchen berühren sich, können aber aneinander vorbeigleiten."], richtig: 2,
    begruendung: { richtig: "Die Teilchen liegen dicht beisammen, deshalb lässt sich Wasser kaum zusammendrücken. Sie gleiten aneinander vorbei, deshalb fließt es.", falsch: [
      { text: "Die Teilchen sind weit auseinander, deshalb fließt Wasser.", grund: "Wären die Teilchen weit auseinander, könnte man Wasser leicht zusammendrücken." },
      { text: "Die Teilchen sind aneinander festgeklebt, deshalb nimmt Wasser die Form des Gefäßes an.", grund: "Fest verbundene Teilchen würden ihre Form behalten, wie bei einem Stein." },
    ] },
    hint: "Achte auf beide Beobachtungen: Es fließt, und es lässt sich kaum zusammendrücken.",
  }, r)),
  B("fachsprache", "Fachsprache: Der Ball hat viel Kraft", (r) => fachsprache({
    satz: ["Der", "Ball", "hat", "viel", "Kraft."], fehler: 4,
    ersatz: { richtig: "Bewegungsenergie", falsch: [{ text: "Leistung", grund: "Leistung ist Energie pro Zeit. Ein Körper hat sie nicht gespeichert." }, { text: "Wärme", grund: "Der Ball ist schnell, nicht warm." }] },
    begruendung: "Ein Körper hat Energie. Eine Kraft hat er nicht, sie wirkt zwischen Körpern.",
  }, r)),
  B("fachsprache", "Fachsprache: Kilo ist die Einheit der Masse", (r) => fachsprache({
    satz: ["Die", "Einheit", "der", "Masse", "ist", "Kilo."], fehler: 5,
    ersatz: { richtig: "Kilogramm", falsch: [{ text: "Kilowatt", grund: "Kilowatt ist die Einheit der Leistung." }, { text: "Kiloliter", grund: "Kiloliter misst ein Volumen." }] },
    begruendung: "Kilo ist nur ein Vorsatz und bedeutet tausend. Die Einheit der Masse ist Kilogramm.",
  }, r)),
  B("begriff-karten", "Begriff-Karten: Elektrizität", (r) => begriffKarten([
    { begriff: "Leistung", definition: "Energie, die pro Zeit umgesetzt wird", symbol: "P", einheit: "W" },
    { begriff: "Spannung", definition: "Maß dafür, wie stark die Quelle die Ladungen antreibt", symbol: "U", einheit: "V" },
    { begriff: "Stromstärke", definition: "Ladung, die pro Zeit durch den Leiter fließt", symbol: "I", einheit: "A" },
    { begriff: "Widerstand", definition: "Maß dafür, wie stark ein Bauteil den Strom hemmt", symbol: "R", einheit: "Ω" },
  ], 3, r)),
  B("herleitung", "Herleitung: Leistung am Widerstand", (r) => herleitung({
    aufgabe: "Leite her, wie die Leistung an einem Widerstand von der Stromstärke abhängt.",
    zeilen: [
      { tex: "$P = U \\cdot I$", grund: "Ausgangsformel für die elektrische Leistung" },
      { tex: "$U = R \\cdot I$", grund: "Das ohmsche Gesetz sagt, wie groß die Spannung am Widerstand ist" },
      { tex: "$P = R \\cdot I \\cdot I$", grund: "In der ersten Formel wird $U$ durch $R \\cdot I$ ersetzt" },
      { tex: "$P = R \\cdot I^{2}$", grund: "$I \\cdot I$ wird zu $I^{2}$ zusammengefasst" },
    ],
  }, r)),
  B("pole-magnet", "Pole von Magneten", () => poleMagnet()),
  B("mondphase", "Mondphasen und Stellung von Sonne, Erde, Mond", (r) => mondphase(r)),
  B("entscheidungsmatrix", "Entscheidungsmatrix: Schulweg", (r) => entscheidungsmatrix({
    aufgabe: "Wie kommst du am besten zur Schule? Bewerte jede Möglichkeit mit Noten von 1 (schlecht) bis 5 (sehr gut).",
    kriterien: [{ name: "Kosten", gewicht: 2 }, { name: "Zeit", gewicht: 3 }, { name: "Umwelt", gewicht: 3 }],
    optionen: [{ name: "Fahrrad", noten: [4, 4, 5] }, { name: "Bus", noten: [2, 3, 3] }, { name: "zu Fuß", noten: [5, 2, 5] }],
  }, r)),
  // Kern, Atom, Wellen, Bewegung
  B("zerfall-nuklid", `Zerfallsgleichung: Uran 238, α-Zerfall, ${nr(1)}`, (r) => zerfallGleichung({ stufe: 1, mutter: { A: 238, Z: 92 }, art: "alpha" }, r)),
  B("zerfall-nuklid", `Zerfallsgleichung: Cobalt 60, β⁻-Zerfall, ${nr(2)}`, (r) => zerfallGleichung({ stufe: 2, mutter: { A: 60, Z: 27 }, art: "beta-" }, r)),
  B("zerfall-nuklid", `Zerfallsgleichung: Stickstoff 13, β⁺-Zerfall, ${nr(3)}`, (r) => zerfallGleichung({ stufe: 3, mutter: { A: 13, Z: 7 }, art: "beta+" }, r)),
  B("zerfall-nuklid", "Zerfallsreihe von Uran 238 nachfahren", (r) => zerfallReihe({ start: { A: 238, Z: 92 }, folge: ["alpha", "beta-", "beta-", "alpha", "alpha", "alpha"] }, r)),
  B("zerfall-nuklid", "Halbwertszeit aus der Messtabelle", (r) => halbwertszeit({ a0: 800, aEinheit: "Bq", T: 8, tEinheit: "d", zeilen: 7 }, r)),
  B("energieniveau", `Energieniveaus: Wasserstoff 4 nach 2, ${nr(1)}`, (r) => energieniveau({ stufe: 1, niveaus: [-13.6, -3.4, -1.51, -0.85], von: 4, nach: 2 }, r)),
  B("energieniveau", `Energieniveaus: Wasserstoff 3 nach 2, ${nr(2)}`, (r) => energieniveau({ stufe: 2, niveaus: [-13.6, -3.4, -1.51, -0.85], von: 3, nach: 2 }, r)),
  B("energieniveau", `Energieniveaus: Wasserstoff 2 nach 1, ${nr(3)}`, (r) => energieniveau({ stufe: 3, niveaus: [-13.6, -3.4, -1.51, -0.85], von: 2, nach: 1 }, r)),
  B("spektrum", "Spektrum: Balmer-Linien des Wasserstoffs", (r) => spektrum({ stufe: 3, nf: 2, ni: [3, 4, 5, 6] }, r)),
  B("bewegungsbild", `Bewegungsbild: gleichförmig, ${nr(2)}`, (r) => bewegungsbild({ stufe: 2, aufgabe: "Ein Wagen fährt über den Tisch. Eine Kamera macht alle 0,2 s ein Bild. Du misst den Ort des Wagens auf jedem Bild.", dt: 0.2, einheit: "cm", orte: [0, 12, 24, 36, 48, 60] }, r)),
  B("bewegungsbild", `Bewegungsbild: beschleunigt mit Tabelle, ${nr(3)}`, (r) => bewegungsbild({ stufe: 3, aufgabe: "Eine Kugel rollt eine Rampe hinab. Alle 0,1 s entsteht ein Bild. Du misst den Ort der Kugel.", dt: 0.1, einheit: "cm", orte: [0, 2, 8, 18, 32, 50] }, r)),
  B("bewegungsbild", `Bewegungsbild: verzögert, ${nr(1)}`, (r) => bewegungsbild({ stufe: 1, aufgabe: "Ein Wagen rollt auf einen Teppich und wird langsamer. Alle 0,1 s entsteht ein Bild.", dt: 0.1, einheit: "cm", orte: [0, 18, 32, 42, 48, 50] }, r)),
  B("bahnkurve", "Bahnkurve: Elektron im Magnetfeld", (r) => bahnkurve({ art: "b-feld", teilchen: "Elektron", v: { wert: 2e7, einheit: "m/s" }, B: { wert: 1, einheit: "mT" } }, r)),
  B("bahnkurve", "Bahnkurve: waagerechter Wurf", (r) => bahnkurve({ art: "wurf", v0: { wert: 4, einheit: "m/s" }, h: { wert: 1.25, einheit: "m" } }, r)),
  B("bahnkurve", "Bahnkurve: Elektron im Plattenkondensator", (r) => bahnkurve({ art: "e-feld", teilchen: "Elektron", U: { wert: 100, einheit: "V" }, d: { wert: 2, einheit: "cm" }, v0: { wert: 2e7, einheit: "m/s" }, l: { wert: 5, einheit: "cm" } }, r)),
  B("interferenz-ordnungen", "Interferenz: Maxima am Doppelspalt", (r) => interferenzOrdnungen({ stufe: 2, lambda: 600, g: 100, e: 2 }, r)),
  B("sankey", "Energiefluss in Zahlen: Glühlampe", (r) => sankey({ geraet: "eine Glühlampe", zufuhr: { wert: 100, einheit: "J" }, nutz: { name: "Licht", wert: 5 }, andere: [] }, r)),
  B("sankey", "Energiefluss in Zahlen: Elektromotor", (r) => sankey({ geraet: "einen Elektromotor", zufuhr: { wert: 200, einheit: "J" }, nutz: { name: "Bewegung", wert: 150 }, andere: [{ name: "Schall", wert: 10 }] }, r)),
  B("stehende-welle", "Stehende Welle auf einem Seil", () => stehendeWelle({ stufe: 2, L: 1.2, n: 3, c: 24 })),
  B("interferometer-weg", "Michelson-Interferometer: Weg des Spiegels", (r) => interferometerWeg({ lambda: 633, N: 100 }, r)),
  B("potenzialtopf-zustand", "Potenzialtopf: Energie des Elektrons", (r) => potenzialtopf({ stufe: 2, L: 1, n: 3 }, r)),
  B("orbital-zuordnen", "Orbitale: Form und Anzahl", (r) => orbitalZuordnen(r)),
];

export const KLEIN_SAMPLE_SPECS: SampleSpec[] = KLEIN_BAUER.map((b) => { const a = b.build(fest()); return { name: b.name, intro: a.intro, steps: a.steps }; });
