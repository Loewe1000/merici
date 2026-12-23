// Physik Jahrgang 11, Kapitel 4 „Akustik“, Abschnitte 4.1 „Die Entstehung von Schall“ und 4.2 „Schwingungen unter der Lupe“ (Katalog: catalog-physik11-akustik.ts).
// Schall wird nur über Schwingung, Periodendauer, Frequenz und Amplitude beschrieben (keine Wellenlehre).
import { symbolMath } from "../physik/formelLatex";
import { zahlGap, zahlText } from "../physik/formatkit";
import type { BlockDef, Content, Level, Rng, SkalaGeraet } from "../types";
import { block, mathify, pick, sample, schritt, shuffled, text, wahl, zg, type Gen } from "./phy11-util";

// ---------------------------------------------------------------------------
// Gemeinsame Bausteine

/** auf 10 gültige Ziffern, ohne Gleitkommareste */
const c = (n: number) => Number(n.toPrecision(10));
const z = (n: number) => zahlText(n);
const gn = (symbol: string) => symbolMath(symbol).slice(0, -1);

interface FeldExtra { abs?: number; fehler?: { value: number; message: string }[] }
/** Größenfeld mit Einheitenleiste (jede Einheit derselben Größe zählt) */
function groesse(symbol: string, einheit: string, units: string[], answer: number, extra: FeldExtra = {}): Content {
  const fehler = extra.fehler?.filter((f) => Math.abs(f.value - answer) > Math.abs(answer) * 0.02 + (extra.abs ?? 0));
  return {
    t: "groesse",
    draw: {
      gap: "groesse", answer: c(answer), unit: einheit, unitMode: "any", label: `${gn(symbol)} =$`, units,
      ...(extra.abs !== undefined ? { absTolerance: extra.abs } : {}),
      ...(fehler?.length ? { fehler: fehler.map((f) => ({ value: c(f.value), message: mathify(f.message) })) } : {}),
    },
  };
}
const ZEITEN = ["s", "ms", "Hz", "V"];
const FREQUENZEN = ["Hz", "kHz", "s", "ms"];

interface Graph { fn: string; color?: "accent" | "coral" | "muted"; dashed?: boolean }
const sinus = (A: number, T: number, verschiebung = 0) => `${A}*sin(2*pi*(x-${verschiebung})/${T})`;
const kosinus = (A: number, T: number) => `${A}*cos(2*pi*x/${T})`;

const U_IN_V = "$U$ in V";

/** Schwingungsbild als Koordinatensystem: x = Zeit in ms, y = Spannung am Mikrofon (bzw. Auslenkung).
 *  Rechts bleiben „frei“ Kästchen ohne Kurve, damit die Achsenbeschriftung nicht auf der Kurve liegt. */
function bild(spec: { xMax: number; xStep: number; yMax: number; yStep?: number; graphs: Graph[]; xLabelEvery?: number; yName?: string; yNumbers?: boolean; frei?: number; extra?: Partial<Extract<Content, { t: "coord" }>> }): Content {
  return {
    t: "coord", xMin: 0, xMax: c(spec.xMax + (spec.frei ?? 2) * spec.xStep), xStep: spec.xStep, yMin: -spec.yMax, yMax: spec.yMax, yStep: spec.yStep ?? 1,
    xLabel: "t in ms", yLabel: spec.yName ?? U_IN_V,
    ...(spec.xLabelEvery ? { xLabelEvery: spec.xLabelEvery } : {}),
    ...(spec.yNumbers === false ? { yNumbers: false } : {}),
    graphs: spec.graphs.map((g) => ({ ...g, domain: [0, spec.xMax] as [number, number] })),
    ...spec.extra,
  };
}

/** Schallquellen passend zur Periodendauer (in ms), im Genitiv: „das Schwingungsbild einer Flöte“ */
function quelleFuer(rng: Rng, T: number): string {
  if (T <= 2) return pick(rng, ["einer Stimmgabel", "einer Flöte", "eines Pfeiftons"]);
  if (T < 4) return pick(rng, ["einer Stimmgabel", "einer Flöte", "einer Geigensaite"]);
  if (T <= 5) return pick(rng, ["einer Stimmgabel", "eines Lautsprechers am Tongenerator", "einer Cellosaite"]);
  if (T <= 10) return pick(rng, ["eines Lautsprechers am Tongenerator", "einer Cellosaite", "einer Basssaite"]);
  return pick(rng, ["eines Lautsprechers am Tongenerator", "einer Basssaite"]);
}

// ===========================================================================
// 4.1 akus-schallquelle

// Still und klingend sind sprachlich gleich gebaut: Entscheidend ist, ob sich gerade etwas hin und her bewegt.
const SCHWINGEND: [string, string][] = [
  ["eine Gitarrensaite, die man eben gezupft und dann losgelassen hat", "Die gezupfte Gitarrensaite: Wer hätte sie seit dem Zupfen anhalten sollen?"],
  ["eine Stimmgabel, die man eben angeschlagen hat und am Stiel festhält", "Die Stimmgabel am Stiel: Können sich ihre Zinken dabei noch bewegen?"],
  ["eine Glocke, die man vor wenigen Sekunden angeschlagen hat", "Die angeschlagene Glocke: Was tut ihre Wand noch eine Weile nach dem Schlag?"],
  ["eine Handglocke, die man eben geläutet hat und am Griff festhält", "Die Handglocke am Griff: Berührt die Hand den Teil, der klingt?"],
  ["eine Trommel, auf deren Fell gerade ein Stock geschlagen hat", "Die Trommel nach dem Stockschlag: Ist ihr Fell sofort wieder in Ruhe?"],
  ["ein Lautsprecher, durch den gerade ein Lied läuft", "Der Lautsprecher mit Lied: Was macht seine Membran dabei?"],
  ["eine Klaviersaite, deren Taste man angeschlagen hat und noch drückt", "Die Klaviersaite bei gedrückter Taste: Hält irgendetwas die Saite an?"],
  ["die Stimmbänder, während du einen Ton singst", "Die Stimmbänder beim Singen: Was fühlst du dabei am Hals?"],
  ["die Luft in einer Blockflöte, die jemand gerade spielt", "Die Luft in der gespielten Flöte: Was geschieht mit ihr beim Hineinblasen?"],
  ["die Flügel einer Mücke, die gerade fliegt", "Die Flügel der fliegenden Mücke: Stehen sie im Flug still?"],
  ["ein Weinglas, dessen Rand man mit nassem Finger reibt", "Das geriebene Weinglas: Wird seine Wand durch das Reiben bewegt?"],
];
const RUHEND: [string, string][] = [
  ["eine Gitarrensaite, die man gezupft und dann mit dem Finger abgestoppt hat", "Die abgestoppte Gitarrensaite: Kann sie sich unter dem Finger noch hin und her bewegen?"],
  ["eine Stimmgabel, die man eben angeschlagen hat und an den Zinken festhält", "Die an den Zinken gehaltene Stimmgabel: Was macht die Hand mit den Zinken?"],
  ["eine Glocke, die man angeschlagen und dann mit beiden Händen umfasst hat", "Die umfasste Glocke: Kann ihre Wand zwischen den Händen weiter schwingen?"],
  ["eine Trommel, auf deren Fell gerade eine Hand aufliegt", "Die Trommel unter der Hand: Wird ihr Fell gerade angestoßen oder festgehalten?"],
  ["ein eingeschalteter Lautsprecher in der Pause zwischen zwei Liedern", "Der Lautsprecher in der Pause: Bekommt seine Membran gerade ein Signal?"],
  ["eine Klaviersaite, deren Taste man nach dem Anschlag losgelassen hat", "Die Klaviersaite bei losgelassener Taste: Was legt sich dann wieder auf die Saite?"],
  ["die Stimmbänder, während du durch die Nase atmest", "Die Stimmbänder beim Atmen: Fühlst du dabei am Hals ein Vibrieren?"],
  ["die Luft in einer Blockflöte, die jemand nur in der Hand trägt", "Die Luft in der getragenen Flöte: Bläst jemand hinein?"],
  ["die Flügel einer Mücke, die an der Wand sitzt", "Die Flügel der sitzenden Mücke: Bewegen sie sich gerade?"],
];

type Teil = "Saite" | "Luftsäule" | "Membran oder Fell" | "Stab oder Zunge";
const TEILE: Teil[] = ["Saite", "Luftsäule", "Membran oder Fell", "Stab oder Zunge"];
const INSTRUMENTE: [string, Teil][] = [
  ["Gitarre", "Saite"], ["Geige", "Saite"], ["Klavier", "Saite"], ["Harfe", "Saite"], ["Kontrabass", "Saite"],
  ["Blockflöte", "Luftsäule"], ["Orgelpfeife", "Luftsäule"], ["Querflöte", "Luftsäule"], ["Panflöte", "Luftsäule"],
  ["Pauke", "Membran oder Fell"], ["Tamburin ohne Schellen", "Membran oder Fell"], ["Lautsprecher", "Membran oder Fell"], ["kleine Trommel", "Membran oder Fell"],
  ["Stimmgabel", "Stab oder Zunge"], ["Xylofon", "Stab oder Zunge"], ["Mundharmonika", "Stab oder Zunge"], ["Triangel", "Stab oder Zunge"], ["Spieluhr", "Stab oder Zunge"],
];
const TEIL_GRUND: Record<Teil, string> = {
  "Saite": "Wird bei diesem Gerät etwas Dünnes, Gespanntes gezupft, angeschlagen oder gestrichen?",
  "Luftsäule": "Bläst man Luft in ein Rohr, sodass die Luft darin schwingt?",
  "Membran oder Fell": "Gibt es hier eine dünne, gespannte Fläche, die sich hin und her bewegt?",
  "Stab oder Zunge": "Schwingt hier ein steifes Teil, das nicht erst gespannt werden muss?",
};

interface Teilfrage { frage: string; richtig: string; falsche: [string, string][]; tipp: string; weg: string }
interface Fall extends Teilfrage { situation: string; folge?: Teilfrage }
const RESONANZ: Fall[] = [
  { situation: "Du schlägst eine Stimmgabel an und setzt den Stiel auf die Tischplatte. Der Ton wird deutlich lauter.", frage: "Warum wird der Ton lauter?", richtig: "Die Platte schwingt mit und bewegt viel mehr Luft.", falsche: [["Die Platte schwingt mit und erzeugt dabei neue Energie.", "Energie kann nicht neu entstehen. Was wird durch die große Fläche anders?"], ["Die Gabel schwingt auf der Platte nun viel schneller.", "Die Tonhöhe bleibt gleich. Was wird durch die Platte größer?"], ["Die Platte schwingt mit und speichert den Ton in sich.", "Gespeicherter Schall wäre nicht zu hören. Was tut die Platte mit ihrer Bewegung?"]], tipp: "Vergleiche die Größe der Zinken mit der Größe der Tischplatte. Was kann mehr Luft bewegen?", weg: "Der Stiel überträgt die Schwingung auf die Platte. Sie schwingt mit. Ihre große Fläche stößt viel mehr Luft an als die schmalen Zinken." },
  { situation: "Eine Stimmgabel, deren Stiel auf der Tischplatte steht, klingt lauter, hört aber schneller auf zu klingen.", frage: "Wie passt beides zusammen?", richtig: "Sie gibt ihre Energie schneller an die Luft ab.", falsche: [["Die Platte schwingt mit und schickt Energie in die Gabel zurück.", "Mit zusätzlicher Energie würde die Gabel länger klingen. Wohin fließt die Energie vor allem?"], ["Die Platte schwingt mit und liefert der Gabel Energie dazu.", "Die Platte hat keine eigene Energiequelle. Woher stammt die ganze Energie?"], ["Die Zinken schwingen langsamer, der Ton wird tiefer.", "Die Tonhöhe bleibt gleich. Was ändert sich beim Abgeben der Energie?"]], tipp: "Die Gabel hat nur die Energie vom Anschlag. Was passiert, wenn pro Sekunde mehr davon abgegeben wird?", weg: "Die mitschwingende Platte bewegt mehr Luft. Damit geht die Energie der Gabel schneller in Schall über. Die Gabel kommt früher zur Ruhe." },
  { situation: "Zwei gleiche Stimmgabeln stehen auf Resonanzkästen, die Öffnungen zueinander. Du schlägst eine an und hältst sie kurz darauf fest. Trotzdem ist der Ton noch zu hören.", frage: "Woher kommt der Ton?", richtig: "Die zweite Gabel schwingt mit, angeregt durch die erste.", falsche: [["Die erste Gabel schwingt durch deine Hand hindurch weiter.", "Die festgehaltene Gabel kann nicht mehr schwingen. Wer ist noch in Bewegung?"], ["Die Luft im Raum schwingt ganz allein noch lange mit.", "Ohne Anstoß kommt die Luft sofort zur Ruhe. Welches Teil kann noch schwingen?"], ["Die zweite Gabel schwingt von selbst, ganz ohne Anregung.", "Eine Gabel schwingt nur, wenn sie angestoßen wird. Was hat sie angestoßen?"]], tipp: "Die erste Gabel ist still. Welche Gabel könnte noch schwingen, und was hat sie angestoßen?", weg: "Die erste Gabel regt über die Luft die zweite an. Beide haben die gleiche Frequenz, deshalb schwingt die zweite kräftig mit (Resonanz)." },
  { situation: "Zwei Stimmgabeln mit verschieden hohen Tönen stehen auf Resonanzkästen nebeneinander. Du schlägst eine an und hältst sie kurz darauf fest. Danach ist nichts mehr zu hören.", frage: "Warum schwingt die zweite Gabel kaum mit?", richtig: "Ihre Eigenfrequenz passt nicht zur ersten Gabel.", falsche: [["Ihr Kasten lässt fremden Schall nicht an die Gabel.", "Der Schall erreicht die Gabel durch die Luft. Was muss zum Mitschwingen übereinstimmen?"], ["Sie schwingt mit, braucht dafür aber viel länger.", "Was bewirken Anstöße, die nicht im Takt der Gabel kommen, auch nach langer Zeit?"], ["Die Luft gibt immer nur den ersten Ton weiter.", "Die Luft leitet viele Töne. Was entscheidet, ob eine Gabel mitschwingt?"]], tipp: "Denke an eine Schaukel: Wann kommt sie durch Anstoßen in Schwung?", weg: "Mitschwingen gelingt stark nur, wenn die Anregung im Takt der Eigenfrequenz kommt. Hier stimmen die Frequenzen nicht überein." },
  { situation: "Eine Elektrogitarre ohne Verstärker ist sehr leise, eine akustische Gitarre dagegen laut.", frage: "Woran liegt der Unterschied?", richtig: "Der hohle Korpus schwingt mit und strahlt kräftig ab.", falsche: [["Die Saiten der Elektrogitarre schwingen überhaupt nicht.", "Du hörst die Elektrogitarre leise. Schwingen ihre Saiten also?"], ["Der hohle Korpus schwingt mit und macht die Saiten schneller.", "Die Tonhöhe hängt an den Saiten. Was leistet ein hohler Kasten?"], ["Der hohle Korpus schwingt mit und erzeugt neue Energie.", "Energie entsteht nicht neu. Wie kann dieselbe Anregung mehr Luft bewegen?"]], tipp: "Eine dünne Saite bewegt nur wenig Luft. Was an der Gitarre hat eine große Fläche?", weg: "Die Saite überträgt ihre Schwingung über den Steg auf die Decke des Korpus. Die große Fläche und die Luft im Inneren schwingen mit und bewegen viel Luft." },
  { situation: "Eine Spieluhr in der Hand ist leise. Stellst du sie auf eine leere Holzkiste, wird sie viel lauter.", frage: "Welche Erklärung ist richtig?", richtig: "Die Kiste schwingt mit und bewegt mehr Luft.", falsche: [["Die Kiste schwingt mit und macht die Zungen schneller.", "Die Töne bleiben gleich hoch. Was ändert sich also nur?"], ["Die Kiste sammelt den Ton innen und gibt ihn später ab.", "Du hörst den Ton sofort lauter. Was bewegt sich an der Kiste?"], ["Die Kiste schwingt mit und gibt eigene Energie dazu.", "Eine leere Kiste hat keine Energiequelle. Was tut sie mit der Schwingung?"]], tipp: "Welche Fläche kann nun mit der Spieluhr mitwackeln?", weg: "Die Spieluhr stößt die Kiste an. Die großen Flächen und die Luft darin schwingen mit und geben die Schwingung an viel Luft weiter.",
    folge: { frage: "Jetzt stellst du die Spieluhr auf ein dickes Kissen. Was hörst du?", richtig: "Es bleibt leise, das Kissen schwingt kaum mit.", falsche: [["Es wird so laut wie auf der Kiste, denn es liegt darunter.", "Entscheidend ist, ob die Unterlage mitbewegt wird. Kann ein weiches Kissen viel Luft anstoßen?"], ["Der Ton wird tiefer, weil das Kissen weich ist.", "Die Tonhöhe legen die Zungen der Spieluhr fest. Was kann eine Unterlage ändern?"]], tipp: "Was passiert mit einer Schwingung, wenn sie auf etwas Weiches trifft?", weg: "Das weiche Kissen dämpft. Es hat keine steife Fläche, die kräftig mitschwingt, also bleibt der Ton leise." } },
  { situation: "Bei lauter Musik mit tiefem Bass klirrt eine Fensterscheibe.", frage: "Warum klirrt die Scheibe?", richtig: "Der Schall regt sie zum Mitschwingen an.", falsche: [["Die Scheibe erzeugt selbst einen eigenen Basston.", "Die Scheibe hat keine eigene Energiequelle. Was versetzt sie in Bewegung?"], ["Der Bass erwärmt das Glas, bis es hörbar knackt.", "Das Klirren folgt sofort dem Takt. Was überträgt die Bewegung durch die Luft?"], ["Sie schwingt mit, weil sie dabei Energie erzeugt.", "Energie entsteht nicht neu. Woher bekommt die Scheibe ihre Energie?"]], tipp: "Die Luft vor dem Fenster bewegt sich im Takt hin und her. Was macht das mit dem Glas?", weg: "Die schwingende Luft drückt und zieht im Takt an der Scheibe. Sie schwingt mit und klirrt, besonders wenn die Frequenz zu ihr passt." },
  { situation: "Du hebst bei einem Klavier die Dämpfer an und singst laut einen Ton hinein. Danach klingen einige Saiten nach.", frage: "Was ist passiert?", richtig: "Saiten mit passender Frequenz schwingen mit.", falsche: [["Alle Saiten schwingen gleich stark mit.", "Manche Saiten bleiben fast still. Welche werden stärker angeregt?"], ["Die Saiten haben deine Stimme gespeichert.", "Saiten können keine Stimme aufnehmen. Was geschieht mit ihnen beim Singen?"], ["Das Holz wirft deine Stimme als Echo zurück.", "Du hörst Töne von den Saiten. Was bewegt sie?"]], tipp: "Jede Saite hat eine eigene Frequenz. Welche passt zu deinem Ton?", weg: "Dein Ton regt die Saiten an. Besonders die Saiten mit passender Frequenz schwingen mit und klingen weiter.",
    folge: { frage: "Nun singst du einen deutlich höheren Ton hinein. Was ändert sich?", richtig: "Jetzt schwingen andere Saiten mit.", falsche: [["Dieselben Saiten schwingen nun höher.", "Eine Saite hat ihre eigene Frequenz. Was passt jetzt zum neuen Ton?"], ["Jetzt schwingen alle Saiten stärker mit.", "Höher ist nicht lauter. Welche Saiten passen zum neuen Ton?"]], tipp: "Was muss übereinstimmen, damit eine Saite kräftig mitschwingt?", weg: "Der neue Ton hat eine andere Frequenz. Deshalb werden die Saiten angeregt, deren Frequenz dazu passt." } },
  { situation: "Ein Instrumentenbauer baut eine Gitarre mit sehr dicker, schwerer Decke. Sie klingt leise.", frage: "Warum ist sie leise?", richtig: "Die schwere Decke schwingt kaum mit.", falsche: [["Die Decke schwingt mit und macht die Saiten tiefer.", "Die Saiten bleiben gleich. Was muss die Decke tun, damit es laut wird?"], ["Die Saiten schwingen an schwerem Holz gar nicht.", "Du hörst die Gitarre leise. Schwingen die Saiten also?"], ["Die Decke hält die Luft in der Gitarre fest.", "Die Luft ist in jeder Gitarre innen. Was muss die Decke tun, damit viel Luft bewegt wird?"]], tipp: "Eine Decke kann nur dann viel Luft bewegen, wenn sie sich selbst bewegt. Wie leicht geht das bei hohem Gewicht?", weg: "Die Saiten übertragen nur wenig Kraft. Eine schwere, steife Decke wird davon kaum bewegt und gibt deshalb wenig Schall ab." },
  { situation: "Jemand singt neben einem Weinglas verschiedene Töne. Nur bei einem bestimmten Ton beginnt das Glas deutlich mitzuschwingen.", frage: "Warum gerade bei diesem Ton?", richtig: "Er passt zur Eigenfrequenz, mit der das Glas schwingt.", falsche: [["Er ist der einzige Ton, der durch die Luft bis zum Glas kommt.", "Die anderen Töne hörst du auch am Glas. Was passt nur bei diesem Ton zusammen?"], ["Er wird im Inneren des Glases gespeichert und dort verstärkt.", "Ein Glas speichert keinen Ton. Was bewirken Anstöße im richtigen Takt?"], ["Er ist der höchste Ton, und hohe Töne bewegen jedes Glas.", "Auch bei noch höheren Tönen bleibt das Glas ruhig. Worauf kommt es an?"]], tipp: "Klopfe in Gedanken an das Glas: Es klingt immer mit demselben Ton. Was hat das mit dem gesungenen Ton zu tun?", weg: "Das Glas hat eine Eigenfrequenz. Kommen die Anstöße der Luft in diesem Takt, schaukelt sich die Schwingung auf (Resonanz)." },
  { situation: "Du schiebst ein Kind auf der Schaukel an. Nur wenn du im richtigen Takt anschubst, schwingt die Schaukel immer höher.", frage: "Was entspricht diesem Takt beim Mitschwingen einer Stimmgabel?", richtig: "Die Anregung kommt mit der Eigenfrequenz der Gabel.", falsche: [["Die Anregung kommt mit möglichst großer Lautstärke an.", "Auch kräftiges Schubsen im falschen Takt hilft der Schaukel wenig. Was muss zusammenpassen?"], ["Die Anregung kommt von einer Quelle mit gleicher Farbe und Form.", "Aussehen spielt keine Rolle. Was entspricht dem Takt der Anstöße?"], ["Die Anregung kommt mit möglichst hoher Frequenz an.", "Sehr schnelles Schubsen bringt die Schaukel nicht in Schwung. Welche Frequenz braucht es?"]], tipp: "Die Schaukel hat ihre eigene Schwingungsdauer. Hat eine Stimmgabel so etwas auch?", weg: "Die Schaukel kommt in Schwung, wenn du in ihrem eigenen Takt anschubst. Eine Gabel schwingt stark mit, wenn die Anregung ihre Eigenfrequenz hat." },
  { situation: "Du hältst eine klingende Stimmgabel über ein hohes Glasrohr, in dem Wasser steht. Du änderst den Wasserstand. Bei einer bestimmten Höhe wird der Ton plötzlich laut.", frage: "Warum wird er dort laut?", richtig: "Die Luftsäule schwingt dann bei passender Länge mit.", falsche: [["Das Wasser schwingt dann mit und erzeugt neue Energie.", "Energie entsteht nicht neu. Was ändert sich mit dem Wasserstand im Rohr?"], ["Die Gabel schwingt dann mit und wird dabei schneller.", "Die Tonhöhe bleibt gleich. Was im Rohr ändert seine Länge?"], ["Das Wasser spiegelt den Ton dann und macht ihn höher.", "Du hörst denselben Ton, nur lauter. Was über dem Wasser kann mitschwingen?"]], tipp: "Über dem Wasser steht Luft im Rohr. Was ändert sich an ihr, wenn du Wasser nachfüllst?", weg: "Der Wasserstand legt fest, wie lang die Luftsäule ist. Bei passender Länge stimmt ihre Eigenfrequenz mit der Gabel überein, und sie schwingt kräftig mit." },
  { situation: "Auf dem Fell einer Trommel liegen Reiskörner. Jemand schlägt eine gleich gestimmte zweite Trommel daneben an, und die Körner hüpfen.", frage: "Warum hüpfen die Körner?", richtig: "Der Schall regt das Fell mit den Körnern zum Schwingen an.", falsche: [["Der Schall erwärmt das Fell und lässt die Körner springen.", "Die Körner hüpfen sofort beim Schlag. Was überträgt die Luft zum Fell?"], ["Die zweite Trommel schickt Wind, der die Körner hochbläst.", "Die Luft schwingt nur hin und her, sie strömt nicht weg. Was tut das Fell?"], ["Die Körner schwingen von selbst, sobald sie einen Ton hören.", "Körner haben keinen eigenen Antrieb. Worauf liegen sie?"]], tipp: "Die Körner werden von ihrer Unterlage geworfen. Was muss diese Unterlage tun, und wer stößt sie an?", weg: "Die schwingende Luft stößt das Fell der ersten Trommel im Takt an. Es schwingt mit und wirft die Körner hoch." },
  { situation: "Du spannst ein Gummiband über einen offenen Schuhkarton und zupfst es. Es klingt viel lauter, als wenn du es nur zwischen den Fingern spannst.", frage: "Woher kommt der Unterschied?", richtig: "Der Karton schwingt mit und bewegt dabei mehr Luft.", falsche: [["Der Karton schwingt mit und macht das Gummiband schneller.", "Die Lautstärke ändert sich, nicht in erster Linie der Takt des Bandes. Was leistet die große Fläche?"], ["Der Karton schwingt mit und stellt neue Energie her.", "Ein Karton hat keine Energiequelle. Woher stammt die Energie vom Zupfen?"], ["Der Karton fängt den Ton ein und hält ihn lange fest.", "Du hörst den Ton sofort lauter. Was wird durch den Karton bewegt?"]], tipp: "Ein dünnes Band trifft nur wenig Luft. Was ist am Karton anders?", weg: "Das Band überträgt seine Schwingung auf den Karton. Dessen große Flächen und die Luft darin bewegen viel mehr Luft als das schmale Band." },
  { situation: "Du tauchst die Zinken einer angeschlagenen Stimmgabel in eine Schale Wasser. Es spritzt.", frage: "Was zeigt das Spritzen?", richtig: "Die Zinken schwingen schnell und stoßen das Wasser an.", falsche: [["Die Zinken sind beim Anschlagen heiß genug geworden.", "Heißes Metall würde zischen, nicht in alle Richtungen spritzen. Was tun die Zinken?"], ["Der Ton selbst zieht das Wasser aus der Schale heraus.", "Ein Ton zieht nichts heraus. Was berührt das Wasser?"], ["Die Luft zwischen den Zinken bläst das Wasser fort.", "Zwischen den Zinken strömt kein Wind. Was bewegt sich hier hin und her?"]], tipp: "Eine klingende Gabel sieht fast still aus. Was könnte sie trotzdem tun?", weg: "Die Zinken schwingen viele Male pro Sekunde hin und her. Im Wasser wird diese Bewegung sichtbar, weil es weggeschleudert wird." },
  { situation: "Ein leichter Ball an einem Faden berührt eine angeschlagene Stimmgabel. Er wird immer wieder weggestoßen.", frage: "Was lernst du daraus?", richtig: "Die Gabel schwingt, auch wenn man es kaum sieht.", falsche: [["Die Gabel ist elektrisch geladen und stößt den Ball ab.", "Beim Anschlagen wird die Gabel nicht aufgeladen. Was tun ihre Zinken beim Klingen?"], ["Die Gabel bläst einen Luftstrom aus, der den Ball trifft.", "Eine Gabel pustet keine Luft aus. Womit stößt sie den Ball an?"], ["Die Gabel ist warm, und warme Luft treibt den Ball fort.", "Der Effekt hört auf, wenn man die Gabel anfasst. Was wird dabei gestoppt?"]], tipp: "Der Ball wird angestoßen. Was an der Gabel kann stoßen?", weg: "Die Zinken bewegen sich schnell hin und her und geben dem Ball immer neue Stöße. Schall entsteht durch diese Schwingung." },
  { situation: "Eine Maultrommel klingt in der Hand sehr leise. Hältst du sie an den geöffneten Mund, wird sie deutlich lauter.", frage: "Warum hilft der Mund?", richtig: "Die Luft im Mund schwingt mit und verstärkt den Klang.", falsche: [["Die Luft im Mund schwingt mit und erzeugt neue Energie.", "Energie entsteht nicht neu. Was kann ein Hohlraum mit einer Schwingung tun?"], ["Die Zähne halten die Zunge fest, sodass sie stärker tönt.", "Eine festgehaltene Zunge wäre still. Was liegt hinter den Zähnen?"], ["Der Atem wärmt das Metall, dadurch klingt es kräftiger.", "Der Klang ist sofort lauter. Was befindet sich im Mund?"]], tipp: "Der Mund ist ein Hohlraum, ähnlich wie der Korpus einer Gitarre. Was ist darin?", weg: "Die Zunge der Maultrommel regt die Luft in der Mundhöhle an. Sie schwingt mit (Resonanz), dadurch wird der Klang lauter." },
  { situation: "Bläst du quer über die Öffnung einer leeren Flasche, hörst du einen Ton.", frage: "Was schwingt hier vor allem?", richtig: "Die Luft in der Flasche schwingt und klingt.", falsche: [["Das Glas der Flasche schwingt und klingt.", "Du kannst die Flasche fest umfassen, der Ton bleibt. Was ist in der Flasche?"], ["Deine Lippen schwingen und klingen.", "Beim Pusten schwingen die Lippen nicht. Was regst du mit dem Luftstrom an?"], ["Der Boden der Flasche schwingt und klingt.", "Der Boden ist dick und steht fest. Was füllt die Flasche?"]], tipp: "Halte die Flasche in Gedanken mit beiden Händen fest: Der Ton bleibt. Was kann die Hand nicht festhalten?", weg: "Der Luftstrom an der Öffnung regt die Luftsäule in der Flasche an. Sie schwingt und sendet den Ton aus." },
  { situation: "Eine Waschmaschine wird beim Schleudern immer schneller. Bei einer bestimmten Drehzahl wackelt das Gehäuse stark, danach wird es wieder ruhiger.", frage: "Wie erklärt sich das?", richtig: "Dort passt die Drehung zur Eigenfrequenz des Gehäuses.", falsche: [["Dort dreht sich die Trommel schneller als je zuvor.", "Danach dreht sie noch schneller und wackelt weniger. Was passt nur an einer Stelle?"], ["Dort erzeugt das Gehäuse selbst zusätzliche Energie.", "Energie entsteht nicht neu. Wann werden Anstöße besonders wirksam?"], ["Dort ist die Wäsche für einen Moment besonders schwer.", "Die Masse der Wäsche ändert sich dabei kaum. Was ändert sich beim Anlaufen?"]], tipp: "Die Trommel stößt das Gehäuse bei jeder Umdrehung an. Wann wirkt regelmäßiges Anstoßen besonders stark?", weg: "Die Drehung regt das Gehäuse regelmäßig an. Trifft die Drehfrequenz die Eigenfrequenz, schwingt es stark mit. Darüber passt der Takt nicht mehr." },
  { situation: "Im Auto brummt eine lose Verkleidung nur bei einer bestimmten Motordrehzahl. Bei höherer und niedrigerer Drehzahl ist sie still.", frage: "Warum nur dort?", richtig: "Nur dort regt der Motor sie in ihrer Eigenfrequenz an.", falsche: [["Nur dort läuft der Motor mit seiner größten Lautstärke.", "Bei höherer Drehzahl ist der Motor eher lauter. Was passt nur an einer Stelle?"], ["Nur dort berührt der Motor die Verkleidung unmittelbar.", "Die Lage der Teile ändert sich mit der Drehzahl nicht. Was ändert sich?"], ["Nur dort entsteht in der Verkleidung neue Energie.", "Energie entsteht nicht neu. Wovon hängt ab, wie gut ein Teil sie aufnimmt?"]], tipp: "Die Drehzahl bestimmt, in welchem Takt das Teil angestoßen wird. Was hat das Teil selbst für einen Takt?", weg: "Die Verkleidung hat eine Eigenfrequenz. Stimmt der Takt der Anregung damit überein, schwingt sie kräftig mit und brummt." },
  { situation: "Singst du in einem gekachelten Bad, klingen manche Töne viel voller und lauter als andere.", frage: "Warum werden gerade diese Töne laut?", richtig: "Die Luft im Raum schwingt bei ihnen stark mit.", falsche: [["Die Kacheln erzeugen bei ihnen selbst zusätzliche Töne.", "Kacheln haben keine Energiequelle. Was füllt den Raum und kann mitschwingen?"], ["Die Stimme ist bei ihnen ganz von selbst viel kräftiger.", "Draußen fällt der Unterschied weg. Was gehört nur zum Bad?"], ["Die Kacheln halten diese Töne fest und sammeln sie.", "Wände speichern keine Töne. Was im Raum wird beim Singen angeregt?"]], tipp: "Ein Raum ist wie ein großer Resonanzkasten. Was darin kann schwingen?", weg: "Die Luft im Raum hat eigene Frequenzen. Trifft ein gesungener Ton eine davon, schwingt sie stark mit, und der Ton klingt lauter." },
  { situation: "Zwei gleiche Stimmgabeln stehen auf Resonanzkästen. Auf eine Zinke der zweiten Gabel klebst du etwas Knete. Nun schwingt sie kaum noch mit, wenn du die erste anschlägst.", frage: "Was hat die Knete bewirkt?", richtig: "Die Eigenfrequenzen der Gabeln passen nicht mehr.", falsche: [["Die Knete lässt keinen Schall an die zweite Gabel.", "Die Knete bedeckt nur eine kleine Stelle. Was ändert zusätzliche Masse an einer Zinke?"], ["Die Knete hält die zweite Gabel vollständig fest.", "Angeschlagen klingt die zweite Gabel noch. Was ist an ihrem Ton anders?"], ["Die Knete schluckt den Ton der ersten Gabel ganz.", "Die erste Gabel hörst du weiterhin. Was hat sich bei der zweiten geändert?"]], tipp: "Mit Knete ist die Zinke schwerer. Was passiert dann mit dem Ton der Gabel, wenn man sie anschlägt?", weg: "Die zusätzliche Masse senkt die Frequenz der zweiten Gabel. Die Anregung der ersten kommt nicht mehr in ihrem Takt, sie schwingt kaum mit." },
  { situation: "Ein Ton trifft auf dein Ohr. Im Ohr sitzt am Ende des Gehörgangs das Trommelfell.", frage: "Was macht das Trommelfell?", richtig: "Es schwingt im Takt der ankommenden Luft mit.", falsche: [["Es bleibt still und lässt den Ton nur hindurch.", "Ein stilles Häutchen könnte nichts weitergeben. Was bewirkt die schwingende Luft an ihm?"], ["Es erzeugt selbst den Ton, den du dann hörst.", "Der Ton kommt von außen. Was tut die Luft mit dem dünnen Häutchen?"], ["Es wird von der Luft einmal eingedrückt und bleibt so.", "Der Druck der Luft wechselt ständig. Was folgt für das Häutchen?"]], tipp: "Das Trommelfell ist dünn und gespannt, wie das Fell einer Trommel. Was macht schwingende Luft mit ihm?", weg: "Die Luft drückt abwechselnd stärker und schwächer auf das Trommelfell. Es schwingt im selben Takt mit und gibt die Schwingung weiter." },
  { situation: "Zwei Dosen sind durch eine gespannte Schnur verbunden. Was jemand in die eine Dose spricht, hörst du an der anderen.", frage: "Wie kommt die Sprache zu dir?", richtig: "Die Schnur leitet die Schwingung bis zur anderen Dose.", falsche: [["Die Schnur leitet elektrischen Strom bis zur anderen Dose.", "Eine Schnur aus Faden leitet keinen Strom. Was tut der Dosenboden beim Sprechen?"], ["Die Luft in der Schnur strömt bis zur anderen Dose.", "In einer Schnur strömt keine Luft. Was kann sie weitergeben?"], ["Die Schnur speichert die Wörter und gibt sie später ab.", "Du hörst die Wörter sofort. Was überträgt eine straffe Schnur?"]], tipp: "Beim Sprechen wackelt der Boden der Dose. Woran ist er befestigt?", weg: "Die Stimme versetzt den Dosenboden in Schwingung. Die straffe Schnur gibt sie an den zweiten Boden weiter, der die Luft an deinem Ohr anregt." },
  { situation: "Ein Orchester stimmt seine Instrumente. Eine Harfensaite beginnt leise mitzuklingen, obwohl niemand sie berührt.", frage: "Was ist die Ursache?", richtig: "Ein gespielter Ton passt zu ihrer Eigenfrequenz.", falsche: [["Ein gespielter Ton ist lauter als alle anderen.", "Auch lautere Töne lassen viele Saiten still. Was muss übereinstimmen?"], ["Ein Luftzug im Saal zupft die Saite immer wieder an.", "Ein Luftzug würde nicht nur eine Saite klingen lassen. Was verbindet sie mit den Instrumenten?"], ["Ein gespielter Ton wird in der Saite neu erzeugt.", "Die Saite hat keine eigene Energiequelle. Wann nimmt sie Energie aus dem Schall auf?"]], tipp: "Warum klingt nur diese eine Saite und nicht alle?", weg: "Der Schall stößt alle Saiten an. Kräftig schwingt nur die, deren Eigenfrequenz zum gespielten Ton passt." },
];

function schallquelle(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const nAn = rng() < 0.5 ? 3 : 4;
    const an = sample(rng, SCHWINGEND, nAn).map(([name, grund]) => ({ name, korb: 0, grund }));
    const aus = sample(rng, RUHEND, 7 - nAn).map(([name, grund]) => ({ name, korb: 1, grund }));
    const karten = shuffled(rng, [...an, ...aus]);
    const node: Content = {
      t: "match", layout: "bins", left: karten.map((k) => k.name), right: ["sendet jetzt Schall aus", "sendet jetzt keinen Schall aus"],
      answer: karten.map((k) => k.korb),
      mistakes: karten.map((k, left) => ({ left, right: 1 - k.korb, message: k.grund })),
    };
    return {
      intro: [],
      steps: [schritt("Was ist gerade eine Schallquelle und was nicht? Sortiere.", [node],
        "Eine Schallquelle schwingt. Frage dich bei jeder Karte: Bewegt sich hier gerade etwas schnell hin und her?",
        `Schall entsteht durch Schwingungen. Schall senden aus: ${an.map((k) => k.name).join("; ")}. Still sind: ${aus.map((k) => k.name).join("; ")}.`)],
      context: "Schallquelle erkennen",
    };
  }
  if (level === 2) {
    const teile = sample(rng, TEILE, 3);
    const gewaehlt: [string, Teil][] = teile.map((teil) => pick(rng, INSTRUMENTE.filter((i) => i[1] === teil)));
    const rest = INSTRUMENTE.filter((i) => !gewaehlt.some((g) => g[0] === i[0]));
    const karten = shuffled(rng, [...gewaehlt, ...sample(rng, rest, 3)]);
    const node: Content = {
      t: "match", layout: "bins", left: karten.map(([name]) => name), right: TEILE,
      answer: karten.map(([, teil]) => TEILE.indexOf(teil)),
      mistakes: karten.flatMap(([, teil], left) => TEILE.flatMap((t, right) => (t === teil ? [] : [{ left, right, message: TEIL_GRUND[t] }]))),
    };
    return {
      intro: [],
      steps: [schritt("Was schwingt hier und erzeugt den Ton? Sortiere.", [node],
        "Überlege bei jedem Instrument, was man anzupft, anschlägt, anbläst oder streicht.",
        karten.map(([name, teil]) => `${name}: ${teil}`).join(". ") + ".")],
      context: "Schwingende Teile",
    };
  }
  const f = pick(rng, RESONANZ);
  const frageSchritt = (q: Teilfrage) => schritt(q.frage, [wahl(rng, q.richtig, q.falsche.map(([t, g]) => ({ text: t, grund: g })))], q.tipp, q.weg);
  return {
    intro: text(f.situation),
    steps: [frageSchritt(f), ...(f.folge ? [frageSchritt(f.folge)] : [])],
    context: "Resonanz",
  };
}

// ===========================================================================
// 4.1 akus-schwingungsgroessen

type Strecke = "Amplitude" | "Periodendauer" | "halbe Periodendauer" | "doppelte Amplitude";
const STRECKEN_GRUND: Record<Strecke, string> = {
  "Amplitude": "Die Amplitude reicht nur von der Mittellinie bis zum höchsten Punkt.",
  "Periodendauer": "Nach einer Periodendauer sieht die Kurve wieder gleich aus. Liegen die Enden an gleichen Stellen?",
  "halbe Periodendauer": "Nach einer halben Periode steht die Kurve an der entgegengesetzten Stelle. Trifft das hier zu?",
  "doppelte Amplitude": "Von ganz unten bis ganz oben sind es zwei Amplituden. Welche Strecke ist das?",
};

function groessenS1(rng: Rng): Gen {
  const T = pick(rng, [4, 8]), A = pick(rng, [2, 3]);
  const xMax = 2 * T;
  const namen: Strecke[] = sample(rng, ["Amplitude", "Periodendauer", "halbe Periodendauer", "doppelte Amplitude"] as Strecke[], 3);
  const punkte = (s: Strecke): [[number, number], [number, number]] => {
    switch (s) {
      case "Amplitude": return [[T / 4, 0], [T / 4, A]];
      case "Periodendauer": return [[T / 4, A + 1], [c(5 * T / 4), A + 1]];
      case "halbe Periodendauer": return [[c(3 * T / 4), -A - 1], [c(5 * T / 4), -A - 1]];
      case "doppelte Amplitude": return [[c(7 * T / 4), -A], [c(7 * T / 4), A]];
    }
  };
  const lines = namen.map((s, i) => ({ points: punkte(s), label: String(i + 1), color: "coral" as const }));
  const node: Content = bild({ xMax, xStep: T / 4, yMax: A + 2, graphs: [{ fn: sinus(A, T), color: "accent" }], yName: "y", yNumbers: false, extra: { lines } });
  const begriffe: Strecke[] = ["Amplitude", "Periodendauer", "halbe Periodendauer", "doppelte Amplitude"];
  const rechts = shuffled(rng, begriffe);
  const match: Content = {
    t: "match", left: namen.map((_, i) => `Strecke ${i + 1}`), right: rechts, answer: namen.map((s) => rechts.indexOf(s)),
    mistakes: namen.flatMap((s, left) => rechts.flatMap((r, right) => (r === s ? [] : [{ left, right, message: STRECKEN_GRUND[r] }]))),
  };
  return {
    intro: [{ t: "text", parts: ["Das Bild zeigt eine Schwingung. Drei Strecken sind nummeriert."] }, node],
    steps: [schritt("Welcher Begriff passt zu welcher Strecke? Ordne zu.", [match],
      "Waagerechte Strecken messen eine Zeit, senkrechte einen Ausschlag. Vergleiche, wo die Enden liegen.",
      namen.map((s, i) => `Strecke ${i + 1}: ${s}`).join(". ") + ".")],
    context: "Begriffe am Bild",
  };
}

function groessenS2(rng: Rng): Gen {
  const T = pick(rng, [2, 4, 6, 8, 10, 12]), A = pick(rng, [2, 3, 4, 5]);
  const hx = c(T / 4);
  const xMax = 2 * T;
  const coord = (extra: Partial<Extract<Content, { t: "coord" }>>): Content => bild({ xMax, xStep: T / 4, yMax: A + 1, graphs: [{ fn: sinus(A, T), color: "accent" }], extra: { yMin: -A, ...extra } });
  const punkt = coord({
    points: [{ at: [hx, A], label: "H", place: "nw" }],
    place: [
      {
        gap: "gridpoint", label: "Q", answer: [c(hx + T), A],
        mistakes: [
          { at: [c(hx + T / 2), -A], message: "Dort ist ein Tiefpunkt. Die Kurve ist noch nicht wieder wie bei H." },
          { at: [c(hx + T / 2), A], message: "An dieser Stelle liegt die Kurve nicht. Wo ist der nächste Hochpunkt?" },
          { at: [c(hx + T / 4), 0], message: "Q soll eine ganze Periode nach H liegen. Wo sieht die Kurve wieder genauso aus?" },
        ],
      },
      {
        gap: "gridpoint", label: "M", answer: [hx, 0],
        mistakes: [
          { at: [hx, -A], message: "Von dort bis H reicht die Kurve vom tiefsten bis zum höchsten Wert. Wie viele Amplituden sind das?" },
          { at: [0, 0], message: "Die Strecke von M nach H soll senkrecht stehen. Wo liegt der Punkt auf der Zeitachse genau unter H?" },
        ],
      },
    ],
  });
  const fT = [
    { value: T / 2, message: "Das ist die halbe Periode: Vom Hoch- zum Tiefpunkt ist die Kurve noch nicht wiederholt." },
    { value: c(hx + T), message: "Gezählt wird nur die Zeit von H bis Q, nicht ab dem Nullpunkt." },
  ];
  const fA = [{ value: 2 * A, message: "Du hast vom tiefsten bis zum höchsten Wert gemessen. Die Amplitude zählt ab der Mittellinie." }];
  return {
    intro: [{ t: "text", parts: [`Ein Mikrofon liefert das Schwingungsbild ${quelleFuer(rng, T)}. Der Punkt H liegt auf einem Hochpunkt.`] }],
    steps: [
      schritt("Setze Q eine Periodendauer nach H. Setze M so, dass die Strecke von M nach H die Amplitude zeigt.", [punkt],
        "Wo sieht die Kurve wieder genauso aus wie bei H? Von welcher Linie aus misst man einen Ausschlag?",
        `Die nächste gleiche Stelle nach H ist der nächste Hochpunkt bei ${z(c(hx + T))} ms. Die Amplitude zählt ab der Zeitachse, um die die Kurve schwingt. M liegt also bei (${z(hx)} | 0).`),
      schritt("Lies die Periodendauer $T$ und die Amplitude $A$ der Spannung ab.",
        [groesse("T", "ms", ZEITEN, T, { fehler: fT }), groesse("A", "V", ["V", "mV", "ms", "Hz"], A, { abs: 0.1, fehler: fA })],
        "$T$ ist der Abstand von H bis Q auf der Zeitachse. $A$ ist der Abstand von H bis M auf der Spannungsachse.",
        `$T$ ist ${zg(T, "ms")} (Abstand zwischen H und Q). $A$ ist ${zg(A, "V")} (Abstand zwischen H und M).`),
    ],
    context: "Periode und Amplitude markieren",
  };
}

const VERGLEICH = ["größer als bei Ton 1", "kleiner als bei Ton 1", "gleich groß wie bei Ton 1"];
function auswahl(rng: Rng, richtig: number, gruende: string[]): Extract<Content, { t: "text" }>["parts"][number] {
  const reihe = shuffled(rng, [0, 1, 2]);
  return { gap: "select", options: reihe.map((i) => VERGLEICH[i]!), answer: reihe.indexOf(richtig), mistakes: reihe.flatMap((i, option) => (i === richtig ? [] : [{ option, message: gruende[i]! }])) };
}
const faktor = (f: number) => (f > 1 ? 0 : f < 1 ? 1 : 2);

function groessenS3(rng: Rng): Gen {
  const T1 = pick(rng, [4, 8]), A1 = 2;
  let fA = 1, fT = 1;
  do { fA = pick(rng, [0.5, 1, 2]); fT = pick(rng, [0.5, 1, 2]); } while (fA === 1 && fT === 1);
  const T2 = T1 * fT, A2 = A1 * fA;
  const f1 = c(1000 / T1), f2 = c(1000 / T2);
  const node = bild({ xMax: 16, xStep: 1, xLabelEvery: 2, yMax: 5, graphs: [{ fn: sinus(A1, T1), color: "muted" }, { fn: sinus(A2, T2), color: "coral" }] });
  const gA = ["Vergleiche die höchsten Punkte: Welche Kurve geht weiter nach oben?", "Vergleiche die höchsten Punkte: Welche Kurve bleibt näher an der Mittellinie?", "Gleich groß heißt: Die Hochpunkte liegen gleich hoch. Ist das so?"];
  const gT = ["Größer heißt: Eine Schwingung dauert länger. Welche Kurve braucht für einen Durchgang mehr Zeit?", "Kleiner heißt: Eine Schwingung ist schneller fertig. Welche Kurve ist das?", "Gleich groß heißt: Beide Kurven sind nach derselben Zeit fertig. Ist das so?"];
  const gf = ["Frequenz heißt Schwingungen pro Zeit. Welche Kurve schwingt öfter?", "Welche Kurve schwingt in derselben Zeit seltener?", "Gleich groß heißt: gleich viele Schwingungen in derselben Zeit. Zähle nach."];
  const wort = (f: number) => VERGLEICH[faktor(f)]!;
  return {
    intro: [{ t: "text", parts: ["Zwei Töne wurden mit demselben Mikrofon aufgenommen: Ton 1 ist grau, Ton 2 ist orange."] }, node],
    steps: [
      schritt("Vergleiche Ton 2 mit Ton 1.", [{ t: "text", parts: ["Amplitude von Ton 2: ", auswahl(rng, faktor(fA), gA)] }, { t: "text", parts: ["Periodendauer von Ton 2: ", auswahl(rng, faktor(fT), gT)] }, { t: "text", parts: ["Frequenz von Ton 2: ", auswahl(rng, faktor(1 / fT), gf)] }],
        "Die Amplitude liest du an den höchsten Punkten ab, die Periodendauer an der Länge eines Durchgangs.",
        `Die Amplitude von Ton 2 ist ${wort(fA)}. Die Periodendauer ist ${wort(fT)}. Die Frequenz ist der Kehrwert der Periodendauer, sie ist also ${wort(1 / fT)}.`),
      schritt("Berechne die Frequenz von Ton 2.",
        [groesse("f_2", "Hz", FREQUENZEN, f2, { fehler: [{ value: f1, message: "Das ist die Frequenz von Ton 1. Lies die Periodendauer der orangen Kurve ab." }, { value: c(1 / T2), message: "Du hast mit Millisekunden gerechnet. Setze die Periodendauer in Sekunden ein." }] })],
        "Lies zuerst ab, wie lange eine Schwingung der orangen Kurve dauert.",
        `Eine Schwingung von Ton 2 dauert ${zg(T2, "ms")}, das sind ${zg(c(T2 / 1000), "s")}. Der Kehrwert ist ${zg(f2, "Hz")}.`),
    ],
    context: "Zwei Schwingungsbilder",
  };
}

function schwingungsgroessen(level: Level, rng: Rng): Gen {
  return level === 1 ? groessenS1(rng) : level === 2 ? groessenS2(rng) : groessenS3(rng);
}

// ===========================================================================
// 4.1 akus-frequenz-rechnen

const TOENE_1: { s: string; T: number[] }[] = [
  { s: "Die Zinken einer Stimmgabel schwingen.", T: [0.002, 0.0025, 0.004] },
  { s: "Eine Gitarrensaite wird gezupft.", T: [0.005, 0.01, 0.008] },
  { s: "Eine Hummel summt mit ihren Flügeln.", T: [0.005, 0.008] },
  { s: "Eine Mücke summt am Ohr.", T: [0.002, 0.0025] },
  { s: "Ein Lautsprecher gibt einen tiefen Ton wieder.", T: [0.02, 0.025] },
  { s: "Eine Trillerpfeife wird geblasen.", T: [0.0005, 0.0004] },
  { s: "Eine lange Orgelpfeife erklingt.", T: [0.02, 0.04] },
  { s: "Ein Tongenerator steuert einen Lautsprecher an.", T: [0.001, 0.002] },
];
const ANZAHL: { s: (n: string, t: string) => string; f: number[]; t: number[] }[] = [
  { s: (n, t) => `Eine Stimmgabel führt in ${t} genau ${n} Schwingungen aus.`, f: [440, 880], t: [0.5, 2] },
  { s: (n, t) => `Die Flügel einer Biene schlagen in ${t} genau ${n} Mal.`, f: [200, 230, 250], t: [2, 3] },
  { s: (n, t) => `Eine Kamera zählt bei einem Kolibri in ${t} genau ${n} Flügelschläge.`, f: [40, 50, 60], t: [2, 5] },
  { s: (n, t) => `Die tiefste Saite einer Gitarre schwingt in ${t} genau ${n} Mal.`, f: [82], t: [5, 10] },
  { s: (n, t) => `Die Membran eines Basslautsprechers schwingt in ${t} genau ${n} Mal.`, f: [40, 60, 80], t: [0.5, 1.5] },
  { s: (n, t) => `Eine Mücke schlägt in ${t} genau ${n} Mal mit den Flügeln.`, f: [400, 500, 600], t: [0.5, 2] },
  { s: (n, t) => `Die A-Saite einer Gitarre schwingt in ${t} genau ${n} Mal.`, f: [110], t: [2, 4] },
];

function frequenzRechnen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const x = pick(rng, TOENE_1);
    const T = pick(rng, x.T), f = c(1 / T);
    const faktorT = pick(rng, [2, 4]);
    const fNeu = c(f / faktorT);
    return {
      intro: text(`${x.s} Die Periodendauer beträgt ${zg(T, "s")}.`),
      steps: [
        schritt("Berechne die Frequenz $f$.", [groesse("f", "Hz", FREQUENZEN, f, { fehler: [
          { value: T, message: "Die Frequenz ist der Kehrwert der Periodendauer. Du hast die Periodendauer selbst eingetragen." },
          ...[c(f / 1000), c(f / 100), c(f / 10), c(f * 10), c(f * 100), c(f * 1000)].map((value) => ({ value, message: `Prüfe die Zehnerpotenz: Wie oft passen ${zg(T, "s")} in 1 s?` })),
        ] })],
          "Die Frequenz gibt an, wie viele Schwingungen in einer Sekunde stattfinden.", `$f = \\frac{1}{T}$, also ${zg(f, "Hz")}.`,
          { hintRetry: mathify(`Wie oft passen ${zg(T, "s")} in eine Sekunde?`) }),
        schritt(`Ein anderer Ton hat die ${faktorT === 2 ? "doppelte" : "vierfache"} Periodendauer. Welche Frequenz hat er?`,
          [groesse("f", "Hz", FREQUENZEN, fNeu, { fehler: [
            { value: f, message: "Ändert sich die Periodendauer, ändert sich auch die Frequenz." },
            { value: c(f * faktorT), message: "Längere Periodendauer heißt weniger Schwingungen in einer Sekunde. Wird $f$ dann größer oder kleiner?" },
            { value: c(f / (faktorT * faktorT)), message: "Die Frequenz ändert sich im selben Verhältnis wie die Periodendauer, nur umgekehrt. Du hast den Faktor zweimal angewendet." },
          ] })],
          "Dauert eine Schwingung länger, passen weniger Schwingungen in eine Sekunde.",
          `Bei ${faktorT === 2 ? "doppelter" : "vierfacher"} Periodendauer ist die Frequenz ${faktorT === 2 ? "halb" : "ein Viertel"} so groß: ${zg(fNeu, "Hz")}.`),
      ],
      context: "Frequenz aus Periodendauer",
    };
  }
  if (level === 2) {
    if (rng() < 0.5) {
      const x = pick(rng, [{ s: "Eine Stimmgabel", ms: [2, 2.5, 4] }, { s: "Eine Gitarrensaite", ms: [5, 8, 10] }, { s: "Eine Pfeife", ms: [0.2, 0.25, 0.5] }, { s: "Ein Lautsprecher", ms: [1, 2, 20] }, { s: "Eine Mücke mit ihren Flügeln", ms: [2, 2.5] }]);
      const ms = pick(rng, x.ms), T = c(ms / 1000), f = c(1000 / ms);
      return {
        intro: text(`${x.s} schwingt mit der Periodendauer ${zg(ms, "ms")}.`),
        steps: [
          schritt("Wandle die Periodendauer in Sekunden um.", [{ t: "text", parts: ["$T =$ ", zahlGap(T, { decimal: true, unit: "s", fehler: [{ wert: c(ms * 1000), frage: "Eine Millisekunde ist viel kleiner als eine Sekunde. Wird die Zahl dann größer oder kleiner?" }, { wert: c(ms / 100), frage: "Wie viele Millisekunden sind eine Sekunde?" }] })] }],
            "1 ms ist der tausendste Teil einer Sekunde.", `${zg(ms, "ms")} sind ${zg(T, "s")}, denn man teilt durch 1000.`),
          schritt("Berechne die Frequenz $f$.", [groesse("f", "Hz", FREQUENZEN, f, { fehler: [{ value: 1 / ms, message: "Du hast mit Millisekunden gerechnet. Setze die Periodendauer in Sekunden ein." }] })],
            "Die Frequenz ist der Kehrwert der Periodendauer in Sekunden.", `$f = \\frac{1}{T}$, also ${zg(f, "Hz")}.`),
        ],
        context: "Millisekunden",
      };
    }
    const khz = pick(rng, [0.5, 1, 1.25, 2, 2.5, 4, 5, 8]);
    const f = c(khz * 1000), Tms = c(1 / khz);
    return {
      intro: text(`Ein Tongenerator gibt einen Ton mit der Frequenz ${zg(khz, "kHz")} aus.`),
      steps: [
        schritt("Wandle die Frequenz in Hertz um.", [{ t: "text", parts: ["$f =$ ", zahlGap(f, { decimal: true, unit: "Hz", fehler: [{ wert: c(khz / 1000), frage: "Ein Kilohertz sind viele Hertz. Wird die Zahl dann größer oder kleiner?" }] })] }],
          "Die Vorsilbe k bedeutet tausend.", `${zg(khz, "kHz")} sind ${zg(f, "Hz")}.`),
        schritt("Berechne die Periodendauer $T$.", [groesse("T", "ms", ZEITEN, Tms, { fehler: [{ value: f, message: "Die Periodendauer ist der Kehrwert der Frequenz." }, { value: khz, message: "Du hast die Frequenz eingetragen. Bilde den Kehrwert." }] })],
          "Die Periodendauer ist der Kehrwert der Frequenz. Setze die Frequenz in Hertz ein, dann erhältst du Sekunden.",
          `$T = \\frac{1}{f}$, also ${zg(c(1 / f), "s")} = ${zg(Tms, "ms")}.`),
      ],
      context: "Kilohertz",
    };
  }
  const x = pick(rng, ANZAHL);
  const f = pick(rng, x.f), t = pick(rng, x.t);
  const n = c(f * t);
  const Tms = Number((1000 / f).toPrecision(3));
  return {
    intro: text(x.s(z(n), zg(t, "s"))),
    steps: [
      schritt("Berechne die Frequenz $f$.", [groesse("f", "Hz", FREQUENZEN, f, { fehler: [{ value: n, message: "Das ist die Anzahl der Schwingungen in der ganzen Zeit. Wie viele sind es in einer Sekunde?" }, { value: c(n * t), message: "Du hast multipliziert. Die Frequenz ist Anzahl geteilt durch Zeit." }, { value: c(t / n), message: "Das ist die Zeit für eine Schwingung. Gesucht ist die Anzahl pro Sekunde." }] })],
        "Die Frequenz ist die Anzahl der Schwingungen geteilt durch die Zeit.", `$f = \\frac{n}{t}$, also ${zg(f, "Hz")}.`),
      schritt("Wie lange dauert eine einzige Schwingung? Runde auf 3 gültige Ziffern.", [groesse("T", "ms", ZEITEN, Tms, { fehler: [{ value: f, message: "Die Periodendauer ist der Kehrwert der Frequenz." }, { value: c(t * 1000), message: "Das ist die gesamte Messzeit. Gesucht ist die Zeit für eine Schwingung." }] })],
        "Wie viel Zeit bleibt für eine Schwingung, wenn so viele in eine Sekunde passen?",
        `$T = \\frac{1}{f}$, also ${Math.abs(Tms - 1000 / f) < 1e-9 ? "" : "ungefähr "}${zg(Tms, "ms")}.`),
    ],
    context: "Schwingungen zählen",
  };
}

// ===========================================================================
// 4.2 akus-oszillogramm-lesen

const skalaBild = (zeit: number, volt: number, periode: number, amplitude: number): Content => {
  const geraet: SkalaGeraet = { art: "oszilloskop", zeit: c(zeit / 1000), spannung: volt, zeitText: `${z(zeit)} ms`, spannungText: `${z(volt)} V`, kurve: { form: "sinus", amplitude, periode, phase: 0 } };
  return { t: "skala", geraet };
};
const boxenFeld = (answer: number, fehler: { wert: number; frage: string }[]): Content => ({ t: "text", parts: ["Länge in Kästchen: ", zahlGap(answer, { decimal: true, tolerance: 0.05, fehler: fehler.filter((f) => Math.abs(f.wert - answer) > 0.5) })] });

function oszilloLesen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const p = pick(rng, [2, 4, 5]), zeit = pick(rng, [0.5, 2, 5]), A = pick(rng, [2, 3]);
    const T = c(p * zeit);
    const quelle = quelleFuer(rng, T);
    return {
      intro: [{ t: "text", parts: [`Ein Oszilloskop zeigt das Schwingungsbild ${quelle}.`] }, skalaBild(zeit, 1, p, A)],
      steps: [
        schritt("Wie viele Kästchen ist eine Periode lang?", [boxenFeld(p, [{ wert: p / 2, frage: "Nach einer halben Periode ist die Kurve noch nicht wieder so wie am Anfang. Wo sieht sie wieder gleich aus?" }])],
          "Beginne an einer Stelle, an der die Kurve durch die Mitte nach oben läuft. Wo passiert das wieder?",
          `Eine Periode ist ${z(p)} Kästchen lang.`),
        schritt("Lies die Periodendauer $T$ ab.", [groesse("T", "ms", ZEITEN, T, { fehler: [{ value: p, message: "Ein Kästchen steht nicht für 1 ms. Lies die Zeit je Kästchen unter dem Schirm ab." }] })],
          "Multipliziere die Zahl der Kästchen mit der Zeit je Kästchen.", `${z(p)} Kästchen mal ${zg(zeit, "ms")} je Kästchen ergibt ${zg(T, "ms")}.`),
      ],
      context: "Eine Periode",
    };
  }
  if (level === 2) {
    const [p, n] = pick(rng, [[2, 3], [2, 4], [2, 5], [2.5, 2], [2.5, 3], [2.5, 4], [4, 2], [5, 2]] as const);
    const zeit = pick(rng, [0.5, 1, 2]), A = pick(rng, [2, 3]);
    const T = c(p * zeit), f = c(1000 / T), l = c(n * p);
    return {
      intro: [{ t: "text", parts: ["Ein Mikrofon nimmt einen Ton auf, das Oszilloskop zeigt sein Schwingungsbild."] }, skalaBild(zeit, 0.5, p, A)],
      steps: [
        schritt(`Wie viele Kästchen sind ${n} Perioden zusammen lang?`, [boxenFeld(l, [{ wert: p, frage: `Du hast nur eine Periode gemessen. Gefragt sind ${n}.` }, { wert: 10, frage: `Der ganze Schirm ist 10 Kästchen breit. Passen genau ${n} Perioden hinein?` }])],
          "Zähle Stellen ab, an denen die Kurve durch die Mitte nach oben läuft. Jede Strecke dazwischen ist eine Periode.",
          `${n} Perioden sind ${z(l)} Kästchen lang.`),
        schritt("Bestimme daraus die Periodendauer $T$.", [groesse("T", "ms", ZEITEN, T, { fehler: [{ value: c(l * zeit), message: `Das ist die Zeit für ${n} Perioden. Teile durch die Zahl der Perioden.` }, { value: p, message: "Rechne die Kästchen noch mit der Zeit je Kästchen in Millisekunden um." }] })],
          "Rechne die Länge in eine Zeit um und teile durch die Zahl der Perioden.",
          `${z(l)} Kästchen · ${zg(zeit, "ms")} = ${zg(c(l * zeit), "ms")}. Durch ${n} geteilt ergibt ${zg(T, "ms")}.`),
        schritt("Berechne die Frequenz $f$.", [groesse("f", "Hz", FREQUENZEN, f, { fehler: [{ value: c(1 / T), message: "Du hast mit Millisekunden gerechnet. Setze die Periodendauer in Sekunden ein." }] })],
          "Die Frequenz ist der Kehrwert der Periodendauer in Sekunden.", `$f = \\frac{1}{T}$ mit $T$ in Sekunden, also ${zg(f, "Hz")}.`),
      ],
      context: "Mehrere Perioden",
    };
  }
  const p = pick(rng, [2, 4, 5]), zeit = pick(rng, [0.5, 2, 5]), volt = pick(rng, [0.5, 1, 2]), A = pick(rng, [2, 3]), y0 = 4 + pick(rng, [-1, 1]);
  const T = c(p * zeit), f = c(1000 / T), U = c(A * volt);
  const node: Content = {
    t: "coord", xMin: 0, xMax: 12, xStep: 1, yMin: 0, yMax: 8, yStep: 1, xLabel: "x in cm", yLabel: "y in cm", yNumbers: false,
    hlines: [{ y: y0, label: "Nulllinie", color: "coral", solid: false }],
    graphs: [{ fn: `${y0}+${sinus(A, p)}`, color: "accent", domain: [0, 10] }],
  };
  return {
    intro: [...text(`Jedes Kästchen ist 1 cm groß. Zeitablenkung: ${z(zeit)} ms je cm. Empfindlichkeit: ${z(volt)} V je cm. Die gestrichelte Linie ist die Nulllinie des Signals.`), node],
    steps: [
      schritt("Bestimme die Periodendauer $T$.", [groesse("T", "ms", ZEITEN, T, { fehler: [{ value: p, message: "Ein Zentimeter steht für mehr oder weniger als 1 ms. Nutze die Zeitablenkung." }, { value: c(T / 2), message: "Das ist nur die halbe Periode." }] })],
        "Miss die Länge einer Periode in cm und rechne mit der Zeitablenkung in eine Zeit um.", `Eine Periode ist ${z(p)} cm lang. Mal ${zg(zeit, "ms")} je cm ergibt ${zg(T, "ms")}.`),
      schritt("Berechne die Frequenz $f$.", [groesse("f", "Hz", FREQUENZEN, f, { fehler: [{ value: c(1 / T), message: "Du hast mit Millisekunden gerechnet. Setze die Periodendauer in Sekunden ein." }] })],
        "Die Frequenz ist der Kehrwert der Periodendauer in Sekunden.", `$f = \\frac{1}{T}$ mit $T$ in Sekunden, also ${zg(f, "Hz")}.`),
      schritt("Bestimme die Amplitude $U_0$ der Spannung.", [groesse("U_0", "V", ["V", "mV", "ms", "Hz"], U, { abs: c(0.15 * volt), fehler: [{ value: c(Math.abs(y0 + A - 4) * volt), message: "Du hast von der Bildmitte gemessen. Die Amplitude zählt ab der Nulllinie des Signals." }, { value: c(2 * U), message: "Du hast vom tiefsten bis zum höchsten Punkt gemessen. Die Amplitude zählt ab der Nulllinie." }] })],
        "Zähle die Kästchen von der Nulllinie bis zu einem Hochpunkt und rechne mit der Empfindlichkeit.", `Vom Hochpunkt zur Nulllinie sind es ${z(A)} cm. Mal ${zg(volt, "V")} je cm ergibt ${zg(U, "V")}.`),
    ],
    context: "Zeitablenkung und Nulllinie",
  };
}

// ===========================================================================
// 4.2 akus-tonhoehe-lautstaerke

/** kleines Bild für Karten: grobes Raster, damit die Achsen auch auf der Karte lesbar bleiben; optional mit dem Vergleichston in Grau */
const karte = (A: number, T: number, vergleichT?: number): Content =>
  bild({ xMax: 16, xStep: 4, xLabelEvery: 8, yMax: 4, yStep: 2, frei: 1, yName: "U", yNumbers: false,
    graphs: [...(vergleichT ? [{ fn: sinus(2, vergleichT), color: "muted" as const, dashed: true }] : []), { fn: sinus(A, T), color: "accent" }] });

const BILD = ["A", "B", "C", "D"];

function tonhoeheS1(rng: Rng): Gen {
  const Ts = sample(rng, [2, 4, 8, 16], 4);
  const As = Ts.map(() => pick(rng, [1.5, 2.5, 3.5]));
  const hoch = rng() < 0.5;
  const ziel = hoch ? Math.min(...Ts) : Math.max(...Ts);
  const richtig = Ts.indexOf(ziel);
  const node: Content = {
    t: "choice", options: BILD.map((n) => `Bild ${n}`), answer: [richtig], cards: Ts.map((T, i) => karte(As[i]!, T)),
    mistakes: Ts.flatMap((_, option) => (option === richtig ? [] : [{ option, message: `In Bild ${BILD[option]} ${hoch ? "schwingt die Kurve nicht am häufigsten" : "schwingt die Kurve nicht am seltensten"}. Zähle die Schwingungen, die Höhe der Ausschläge zeigt nur die Lautstärke.` }])),
  };
  return {
    intro: text("Vier Töne wurden mit demselben Mikrofon und gleichen Achsen aufgenommen."),
    steps: [schritt(`Welches Bild zeigt den ${hoch ? "höchsten" : "tiefsten"} Ton?`, [node], "Zähle, wie oft sich die Kurve in der gleichen Zeit wiederholt.",
      `Bild ${BILD[richtig]} schwingt in derselben Zeit am ${hoch ? "häufigsten" : "seltensten"}: Seine Periodendauer ist ${zg(ziel, "ms")}. ${hoch ? "Die größte Frequenz bedeutet den höchsten Ton." : "Die kleinste Frequenz bedeutet den tiefsten Ton."}`)],
    context: hoch ? "Höchster Ton" : "Tiefster Ton",
  };
}

const KOMBIS = [
  { name: "lauter und höher", A: 3.5, fT: 0.5 },
  { name: "lauter und tiefer", A: 3.5, fT: 2 },
  { name: "leiser und höher", A: 1, fT: 0.5 },
  { name: "leiser und tiefer", A: 1, fT: 2 },
];
function tonhoeheS2(rng: Rng): Gen {
  const T0 = pick(rng, [4, 8]);
  const reihe = shuffled(rng, KOMBIS);
  const ziel = pick(rng, KOMBIS);
  const richtig = reihe.indexOf(ziel);
  const node: Content = {
    t: "choice", options: BILD.map((n) => `Bild ${n}`), answer: [richtig], cards: reihe.map((k) => karte(k.A, c(T0 * k.fT), T0)),
    mistakes: reihe.flatMap((k, option) => (option === richtig ? [] : [{ option, message: (k.A > 2) !== (ziel.A > 2)
      ? `Bild ${BILD[option]}: Vergleiche die Höhe der blauen Kurve mit der grauen. Ist dieser Ton lauter oder leiser als R?`
      : `Bild ${BILD[option]}: Zähle die Schwingungen der blauen und der grauen Kurve. Ist dieser Ton höher oder tiefer als R?` }])),
  };
  return {
    intro: text("In jedem Bild ist der Vergleichston R grau gestrichelt eingezeichnet, der neue Ton blau."),
    steps: [schritt(`Welches Bild zeigt einen Ton, der ${ziel.name} ist als R?`, [node],
      "Lautstärke siehst du an der Amplitude, Tonhöhe an der Zahl der Schwingungen in derselben Zeit.",
      `Bild ${BILD[richtig]}: Die Ausschläge sind ${ziel.A > 2 ? "größer" : "kleiner"} als bei R und die Kurve schwingt in derselben Zeit ${ziel.fT < 1 ? "öfter" : "seltener"}.`)],
    context: "Mit dem Vergleichston",
  };
}

const LAUT = ["lauter", "leiser", "genauso laut"];
const HOCHTON = ["höher", "tiefer", "genauso hoch"];
function sel(rng: Rng, opts: string[], richtig: number, grund: string[]): Extract<Content, { t: "text" }>["parts"][number] {
  const reihe = shuffled(rng, [0, 1, 2]);
  return { gap: "select", options: reihe.map((i) => opts[i]!), answer: reihe.indexOf(richtig), mistakes: reihe.flatMap((i, option) => (i === richtig ? [] : [{ option, message: grund[i]! }])) };
}
function tonhoeheS3(rng: Rng): Gen {
  const T0 = pick(rng, [4, 8]), A0 = 2;
  // gehörte Änderung (vorher grau, nachher blau) und die andere Änderung zum Zeichnen
  let fa = 1, ff = 1;
  do { fa = pick(rng, [0.5, 1, 2]); ff = pick(rng, [0.5, 1, 2]); } while (fa === 1 && ff === 1);
  let za = 1, zf = 1;
  do { za = pick(rng, [0.5, 1, 2]); zf = pick(rng, [0.5, 2]); } while (za === fa && zf === ff);
  const T1 = c(T0 / ff), A1 = c(A0 * fa), Tz = c(T0 / zf), Az = c(A0 * za);
  const node = bild({ xMax: 16, xStep: 1, xLabelEvery: 2, yMax: 5, graphs: [{ fn: sinus(A0, T0), color: "muted" }, { fn: sinus(A1, T1), color: "accent" }] });
  const zeichnen: Content = {
    t: "coord", xMin: 0, xMax: 18, xStep: 1, xLabelEvery: 2, yMin: -5, yMax: 5, yStep: 1, xLabel: "t in ms", yLabel: U_IN_V,
    graphs: [{ fn: sinus(A0, T0), color: "muted", dashed: true, domain: [0, 16] }],
    draw: [{ gap: "curve", kind: "sin", snap: 0.5, snapY: 0.5, answer: { a: Az, b: c(2 * Math.PI / Tz), d: 0, e: 0 } }],
  };
  const vergleich = (was: string, f: number, g: string, k: string, neu: number, alt: number, einheit: string) =>
    f === 1 ? `${was} bleibt ${zg(alt, einheit)}.` : `${was} ist ${f > 1 ? g : k}: ${zg(neu, einheit)} statt ${zg(alt, einheit)}.`;
  const faktorText = (f: number, n: string) => (f === 2 ? `die doppelte ${n}` : f === 0.5 ? `die halbe ${n}` : `dieselbe ${n}`);
  return {
    intro: [{ t: "text", parts: ["Ein Ton ändert sich: Grau ist sein Schwingungsbild vorher, blau nachher."] }, node],
    steps: [
      schritt("Beschreibe, wie sich der Ton geändert hat.", [
        { t: "text", parts: ["Der Ton ist jetzt ", sel(rng, LAUT, faktor(fa), ["Vergleiche die Hochpunkte: Ist die blaue Kurve höher als die graue?", "Vergleiche die Hochpunkte: Ist die blaue Kurve niedriger als die graue?", "Gleich laut heißt gleiche Amplitude. Liegen die Hochpunkte gleich hoch?"]), " und ", sel(rng, HOCHTON, faktor(ff), ["Höher heißt mehr Schwingungen in derselben Zeit. Trifft das auf die blaue Kurve zu?", "Tiefer heißt weniger Schwingungen in derselben Zeit. Trifft das auf die blaue Kurve zu?", "Gleich hoch heißt gleiche Periodendauer. Zähle die Schwingungen nach."]), "."] },
      ], "Die Lautstärke hängt an der Amplitude, die Tonhöhe an der Frequenz. Vergleiche beides getrennt.",
        `${vergleich("Die Amplitude", fa, "größer", "kleiner", A1, A0, "V")} ${vergleich("Die Periodendauer", ff, "kürzer", "länger", T1, T0, "ms")}`),
      schritt(`Zeichne jetzt umgekehrt: Der Ton vorher (grau) soll ${faktorText(zf, "Frequenz")} und ${faktorText(za, "Amplitude")} bekommen. Die neue Kurve startet bei $t$ = 0 auf der Mittellinie nach oben.`, [zeichnen],
        "Überlege zuerst, wie sich die Periodendauer ändert, wenn sich die Frequenz ändert. Setze dann N auf den Start und H auf den ersten Hochpunkt danach.",
        `Neue Periodendauer: ${zg(Tz, "ms")}. Neue Amplitude: ${zg(Az, "V")}. Der erste Hochpunkt liegt bei ${zg(c(Tz / 4), "ms")}.`),
    ],
    context: "Beschreiben und zeichnen",
  };
}

function tonhoehe(level: Level, rng: Rng): Gen {
  return level === 1 ? tonhoeheS1(rng) : level === 2 ? tonhoeheS2(rng) : tonhoeheS3(rng);
}

// ===========================================================================
// 4.2 akus-frequenz-bestimmen

function bestimmenS1(rng: Rng): Gen {
  const T = pick(rng, [2, 2.5, 4, 5, 8, 10, 16, 20]), A = pick(rng, [2, 3]);
  const form = pick(rng, ["sinus", "kosinus"] as const);
  const node = bild({ xMax: 2 * T, xStep: T / 4, xLabelEvery: T / 2, yMax: 4, graphs: [{ fn: form === "sinus" ? sinus(A, T) : kosinus(A, T), color: "accent" }] });
  const f = c(1000 / T);
  const quelle = quelleFuer(rng, T);
  return {
    intro: [{ t: "text", parts: [`Ein Mikrofon nimmt den Ton ${quelle} auf.`] }, node],
    steps: [
      schritt("Lies die Periodendauer $T$ aus dem Bild ab.", [groesse("T", "ms", ZEITEN, T, { fehler: [{ value: T / 2, message: "Nach der halben Periode ist die Kurve noch nicht wieder wie am Anfang." }, { value: 2 * T, message: "Im Bild sind zwei Perioden zu sehen. Gefragt ist eine." }] })],
        "Suche zwei gleiche Stellen der Kurve, die direkt nacheinander kommen.", `Die Kurve wiederholt sich nach ${zg(T, "ms")}.`),
      schritt("Berechne die Frequenz $f$.", [groesse("f", "Hz", FREQUENZEN, f, { fehler: [{ value: c(1 / T), message: "Du hast mit Millisekunden gerechnet. Setze die Periodendauer in Sekunden ein." }] })],
        "Die Frequenz ist der Kehrwert der Periodendauer in Sekunden.", `$T$ = ${zg(c(T / 1000), "s")}, also $f = \\frac{1}{T}$ = ${zg(f, "Hz")}.`),
    ],
    context: "Frequenz aus Periodendauer",
  };
}

/** Messdaten: Zeitpunkte aufeinanderfolgender Hochpunkte. Die inneren Werte schwanken symmetrisch (Wert i wie Wert n − i),
 * erster und letzter Wert stimmen: Randwerte und Ausgleichsgerade ergeben so beide genau T. */
function bestimmenS2(rng: Rng): Gen {
  const T = pick(rng, [2, 2.5, 4, 5, 8]), n = pick(rng, [4, 5, 6]), t0 = pick(rng, [0.8, 1.2, 2.3, 3.4]);
  const halb = Array.from({ length: Math.floor(n / 2) }, (_, i) => pick(rng, i === 0 ? [-0.2, 0.2] : [-0.2, 0, 0.2]));
  const zeiten = Array.from({ length: n + 1 }, (_, i) => c(t0 + i * T + (i === 0 || i === n ? 0 : halb[Math.min(i, n - i) - 1]!)));
  const ende = zeiten[n]!, dt = c(ende - t0), f = c(1000 / T);
  const tabelle: Content = { t: "table", head: [["Hochpunkt Nr."], ["$t$ in ms"]], rows: zeiten.map((t, i) => [[String(i + 1)], [z(t)]]) };
  return {
    intro: [{ t: "text", parts: ["Eine Software notiert bei einem Ton, wann die Hochpunkte auftreten. Die Messwerte schwanken etwas."] }, tabelle],
    steps: [
      schritt("Bestimme die Periodendauer $T$ möglichst genau aus allen Messwerten.", [groesse("T", "ms", ZEITEN, T, { fehler: [
        { value: c(zeiten[1]! - t0), message: "Du hast nur einen Abstand genommen. Einzelne Werte schwanken, nutze die ganze Messung." },
        { value: c(dt / (n + 1)), message: "Du hast durch die Zahl der Hochpunkte geteilt. Wie viele Abstände liegen dazwischen?" },
        { value: c(ende / n), message: "Die Messung beginnt nicht bei 0 ms. Ziehe den ersten Zeitpunkt ab." },
        { value: dt, message: "Das ist die Zeit für die ganze Messung. Wie viele Perioden liegen darin?" },
      ] })],
        "Wie viel Zeit liegt zwischen dem ersten und dem letzten Hochpunkt, und wie viele Perioden passen dazwischen?",
        `Vom ersten bis zum letzten Hochpunkt vergehen ${zg(ende, "ms")} − ${zg(t0, "ms")} = ${zg(dt, "ms")}. Das sind ${n} Perioden, also ${zg(T, "ms")} je Periode.`),
      schritt("Berechne die Frequenz $f$.", [groesse("f", "Hz", FREQUENZEN, f, { fehler: [{ value: c(1 / T), message: "Du hast mit Millisekunden gerechnet. Setze die Periodendauer in Sekunden ein." }] })],
        "Die Frequenz ist der Kehrwert der Periodendauer in Sekunden.", `$f = \\frac{1}{T}$ mit $T$ in Sekunden, also ${zg(f, "Hz")}.`),
    ],
    context: "Messdaten auswerten",
  };
}

/** Frequenzvergleich: Ton 1 aus dem Bild, Ton 2 nur als Frequenz; Ton 2 selbst zeichnen */
function bestimmenS3(rng: Rng): Gen {
  const T1 = pick(rng, [2, 4, 8, 16]);
  const T2 = pick(rng, [2, 4, 8, 16].filter((t) => t !== T1));
  const A = pick(rng, [2, 3]);
  const f1 = c(1000 / T1), f2 = c(1000 / T2), k = c(f2 / f1);
  const node = bild({ xMax: 16, xStep: 1, xLabelEvery: 2, yMax: 4, graphs: [{ fn: sinus(A, T1), color: "accent" }] });
  const zeichnen: Content = {
    t: "coord", xMin: 0, xMax: 18, xStep: 1, xLabelEvery: 2, yMin: -4, yMax: 4, yStep: 1, xLabel: "t in ms", yLabel: U_IN_V,
    graphs: [{ fn: sinus(A, T1), color: "muted", dashed: true, domain: [0, 16] }],
    draw: [{ gap: "curve", kind: "sin", snap: 0.5, snapY: 0.5, answer: { a: A, b: c(2 * Math.PI / T2), d: 0, e: 0 } }],
  };
  return {
    intro: [{ t: "text", parts: [`Das Bild zeigt Ton 1. Ton 2 hat die Frequenz ${zg(f2, "Hz")}.`] }, node],
    steps: [
      schritt("Bestimme die Frequenz von Ton 1.", [{ t: "text", parts: ["$f_{1}$ = ", zahlGap(f1, { decimal: true, unit: "Hz", fehler: [{ wert: c(1 / T1), frage: "Die Periodendauer steht in Millisekunden. Rechne sie zuerst in Sekunden um." }, { wert: T1, frage: "Die Frequenz ist der Kehrwert der Periodendauer, nicht die Periodendauer." }, { wert: c(16 / T1), frage: "Das ist die Zahl der Perioden im Bild. Wie viele passen in eine ganze Sekunde?" }].filter((x, i, alle) => alle.findIndex((y) => y.wert === x.wert) === i) })] }],
        "Lies die Periodendauer ab. Wie oft passt sie in eine Sekunde?",
        `Ton 1 hat die Periodendauer ${zg(T1, "ms")}, also ${zg(f1, "Hz")}.`),
      schritt("Wie viel Mal so groß wie die Frequenz von Ton 1 ist die Frequenz von Ton 2?", [{ t: "text", parts: ["Faktor ", zahlGap(k, { decimal: true, fehler: [{ wert: c(1 / k), frage: "Du hast falsch herum geteilt. Welche Frequenz steht im Zähler?" }, { wert: c(Math.abs(f2 - f1)), frage: "Das ist der Unterschied in Hertz. Gefragt ist, wie viel Mal so groß." }] })] }],
        "Teile die Frequenz von Ton 2 durch die von Ton 1.",
        `Faktor = ${zg(f2, "Hz")} : ${zg(f1, "Hz")} = ${z(k)}.`),
      schritt("Zeichne Ton 2 mit derselben Amplitude wie Ton 1. Er startet bei $t$ = 0 auf der Mittellinie nach oben.", [zeichnen],
        "Wie lange dauert eine Schwingung von Ton 2? Setze N auf den Start und H auf den ersten Hochpunkt danach.",
        `Ton 2 hat die Periodendauer ${zg(T2, "ms")}. Der erste Hochpunkt liegt bei ${zg(c(T2 / 4), "ms")}, die Amplitude ist ${zg(A, "V")}.`),
    ],
    context: "Frequenzen vergleichen",
  };
}

function frequenzBestimmen(level: Level, rng: Rng): Gen {
  return level === 1 ? bestimmenS1(rng) : level === 2 ? bestimmenS2(rng) : bestimmenS3(rng);
}

// ---------------------------------------------------------------------------

export const phy11AkustikABlocks: BlockDef[] = [
  block("akus-schallquelle", schallquelle),
  block("akus-schwingungsgroessen", schwingungsgroessen, { 3: "wtr" }),
  block("akus-frequenz-rechnen", frequenzRechnen, { 1: "wtr", 2: "wtr", 3: "wtr" }),
  block("akus-oszillogramm-lesen", oszilloLesen, { 2: "wtr", 3: "wtr" }),
  block("akus-tonhoehe-lautstaerke", tonhoehe),
  block("akus-frequenz-bestimmen", frequenzBestimmen, { 1: "wtr", 2: "wtr", 3: "wtr" }),
];
