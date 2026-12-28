// knobel-bin-bernoulli: Die verbeulte Münze. Ergebnisse so verteilen, dass die Chancen bei jeder Verbeulung stimmen.
// Fassungen: Würfe vertauschen (je Farbe), Kopf und Zahl tauschen, Personen tauschen; bei den Rädern Zeilen, Spalten und beide Räder.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { ergebnisName, type FairlosBrett, fairlosLoesungen, gruppen } from "@schule/luecken/src/content/knobel/art-fairlos";
import type { Level, Rng } from "../../types";
import { coin, type Draft, pick, raetselBlock, retry, shuffle } from "../util-knobel5";
import { reihung, zahlwort } from "../knobel-k10-raetsel/fassungen";
import { teilTipp } from "../knobel-k10-raetsel/teil-tipp";
import { eintraege } from "../knobel-k9-raetsel/fassungen";
import { reiheTex } from "./reihe";

// Stufe 1: Anteile/freie Ergebnisse, Stufe 2: blaue Würfe von vier/Anteile/freie, Stufe 3: R Räder oder M Münzen und Zahl der Personen; dann je
// Ergebnis (KKK, KKZ, … bzw. A1, A2, …) der Anfangsbuchstabe dessen, der es schon hat
const LISTEN = [
  eintraege("11/4:....T.T. 111/2:.M....M. 21/2:..I..... 11/4:...I..T. 111/2:.T..MM.. 21/2:..I...I. 11/4:..I..... 111/2:.....T.. 21/2:...ITI.. 11/4:...TT... 111/2:...I..T. 21/2:....TI.. 11/4:...T.... 111/2:..I..... 21/2:..IT.... 11/4:.....I.. 111/2:.M.I..T. 111/2:...I.T.. 21/2:...TII.. 11/4:....T... 111/2:.M...MI. 21/2:.I...... 11/4:.T..I.T. 111/2:.I.MM... 21/2:.I..TT.. 11/4:.I...I.. 111/2:.....I.. 21/2:..TT.I.. 11/4:.I...... 111/2:...I...."),
  eintraege("2/11/4:......I..IT..... 3/11/8:.....IIT...I.... 3/111/4:.....M..T...I... 3/21/4:.......TI...I... 1/111/4:..T.M.T...M..... 2/11/4:.I...TII........ 3/11/8:.....T.II..TT... 3/111/4:.....M...I..M... 3/21/4:...I.....I..II.. 1/111/4:.T........TII... 2/11/4:..I....IT.T..... 3/11/8:...I...I.T...... 3/111/4:....T..T..TM.I.. 3/21/4:..I....IT...I... 1/111/4:.T.......T...IT. 2/11/4:....T..T...I.T.. 3/11/8:....I..TT...I... 3/111/4:..M...T..M...T.. 3/21/4:.....II......I.. 1/111/4:....M.....T.M... 2/11/4:.....T.IIT....T. 3/11/8:..I...T...IT.... 3/111/4:....MT...MT..... 3/21/4:....T......II... 1/111/4:..TMITI......... 2/11/4:..I...I.I..T.... 3/11/8:....T......II... 3/111/4:...T.....I..IM.. 3/21/4:..T..I.I...I.T.. 1/111/4:.T.M.T....M....."),
  eintraege("R4:BM......M.I...B. M2:...I.... M2:.......T M2:...I............ M2:..........T..... R2:IT....I...T..T.. R2:.T.......T.I..TI R2:.I..T......T.IT. R2:....T..IT.I..T.. R2:...I.T.T..T.T... R2:.......T.I..I..I R2:.I...TT.T....I.. R2:I.........ITTT.. R2:.T....T.T..T...I R2:TI....T...T...I. R2:I......T..I..I.. R4:..M.IT.....T.... R4:.T..M....M.B...M R4:.M.B.B.M......M. R4:.....MT.I..B..B. R4:.....I...MT.I... R4:...B.MB.T.M..... R4:.B...I..T..I.... R4:.B...TI.I....I.. R4:..TM.......I.I.. R4:TM..M.T......B.. R4:..TB..M....M.M.. R4:..BI.BT...M..... R4:...B.M..B.....I. R4:...B..T.T.....I."),
];
const NAMEN = ["Ida", "Tom", "Mia", "Ben"], MAL = ["", "einmal", "zweimal", "dreimal", "viermal"];
/** Muster, die man ohne Nachdenken probiert: Schachbrett und jede Zeile um eins weiter */
const zuEinfach = (l: readonly number[]): boolean => [1, 3].some((s) => l.every((w, i) => w === l[((i & 3) + s * (i >> 2)) % 4]));

function erzeuge(level: Level, rng: Rng): Draft {
  const [kopf, roh] = pick(rng, LISTEN[level - 1]).split(":"), teile = kopf.split("/"), raeder = kopf[0] === "R", einer = kopf[0] === "M", wuerfe = raeder ? 0 : Math.log2(roh.length), blau = level === 2 ? Number(teile[0]) : 0;
  const an = level === 3 ? null : teile[level - 1], doppelt = an === "21", leute = level === 3 ? Number(kopf[1]) : an!.length, namen = NAMEN.slice(0, leute), frei = level === 3 ? 0 : Number(teile.at(-1));
  const { brett, alle } = retry(() => {
    const wer = doppelt ? [1, 2] : shuffle(rng, namen.map((_, i) => i + 1)), z = shuffle(rng, [0, 1, 2, 3]), s = shuffle(rng, [0, 1, 2, 3]), kipp = coin(rng), w = Array.from({ length: wuerfe }, (_, i) => i), stelle = level === 2 ? [...shuffle(rng, w.slice(0, blau)), ...shuffle(rng, w.slice(blau))] : shuffle(rng, w), um = level === 2 ? w.map((i) => i < blau) : w.map(() => true), a = coin(rng), b = coin(rng);
    const nach = (i: number) => { if (raeder) { const r = z[i >> 2], c = s[i & 3]; return kipp ? c * 4 + r : r * 4 + c; } return w.reduce((n, k) => n | ((((i >> (wuerfe - 1 - k)) & 1) ^ (um[k] ? (a ? 1 : 0) : b ? 1 : 0)) << (wuerfe - 1 - stelle[k])), 0); };
    const fest = Array.from({ length: roh.length }, () => ".");
    [...roh].forEach((x, i) => { if (x !== ".") fest[nach(i)] = String(wer["ITMB".indexOf(x)]); });
    const neu: FairlosBrett = { art: "fairlos", quelle: raeder ? "raeder" : einer ? "eine" : level === 2 ? "zwei" : "muenze", ...(raeder ? {} : { wuerfe }), ...(level === 2 ? { blau } : {}), namen, ...(doppelt ? { anteile: [2, 1] } : {}), frei, fest: fest.join("") }, l = fairlosLoesungen(neu);
    return raeder && l.some(zuEinfach) ? null : { brett: neu, alle: l };
  });
  const eigen = pick(rng, alle), name = (i: number) => (raeder ? ergebnisName(brett, i) : `**${ergebnisName(brett, i)}**`), alleinige = alle.length > 1 ? "Eine Lösung" : "Die Lösung";
  const { tipp, mehr } = teilTipp(rng, alle, eigen, (l) => ({ art: "fairlos", wem: l }), (l) => shuffle(rng, l.flatMap((w, i) => (w && brett.fest[i] === "." ? [i] : []))).map((i) => `bekommt ${namen[l[i] - 1]} ${raeder ? "das Ergebnis\u00a0" : ""}${name(i)}`));
  const plan = [...namen.map((q, p) => `${q}: ${eigen.flatMap((w, i) => (w === p + 1 ? [name(i)] : [])).join(", ")}`), ...(eigen.includes(0) ? [`frei: ${eigen.flatMap((w, i) => (w ? [] : [name(i)])).join(", ")}`] : [])].join("\n"), je = 4 / leute;
  const beispiel = [...brett.fest].map((_, i) => i).find((i) => { const k = [...ergebnisName(brett, i)].filter((x) => x === "K").length; return level === 1 && k === 2; }) ?? 0, soll = doppelt ? "Idas Chance genau doppelt so groß ist wie Toms" : `${reihung(namen)} genau gleiche Chancen haben`;
  return knobelAufgabe({
    frage: level === 1 ? `Eine verbeulte Münze wird dreimal geworfen. Verteile die Ergebnisse so, dass ${soll}, egal wie verbeult sie ist.` : level === 2 ? `Eine blaue und eine rote Münze sind verschieden verbeult. Verteile die Ergebnisse so, dass ${soll}, egal wie stark.` : raeder ? `Von zwei Rädern ist eines fair, das andere manipuliert, niemand weiß welches. Verteile die Ergebnisse so, dass ${soll}.` : `Von ${zahlwort(wuerfe)} Münzen ist nur eine fair, die anderen sind manipuliert, niemand weiß welche. Verteile die Ergebnisse so, dass ${soll}.`,
    regelzeile: level === 3 ? (raeder ? "Rad 1 gibt den Buchstaben, Rad 2 die Zahl. Kein Ergebnis bleibt frei." : "Alle Münzen werden einmal geworfen. Kein Ergebnis bleibt frei.") : level === 2 ? `Erst ${MAL[blau]} Blau, dann ${MAL[4 - blau]} Rot. Höchstens ${zahlwort(frei)} Ergebnisse bleiben frei, dann wird neu geworfen.` : `Höchstens ${zahlwort(frei)} Ergebnisse bleiben frei, dann wird neu geworfen.`,
    brett, regeln: [{ r: "fairlos.gerecht" }], loesung: { art: "fairlos", wem: eigen }, formeln: true, ablauf: { dauer: 4 },
    tipps: [
      raeder ? "Stell dir vor, das zweite Rad bleibt fast immer auf 1 stehen und das erste ist fair. Wer gewinnt dann?" : einer ? "Stell dir vor, alle Münzen bis auf die erste liegen fast immer auf Kopf. Welche Ergebnisse kommen dann noch vor?" : "Welche Ergebnisse sind bei jeder Verbeulung genau gleich wahrscheinlich?",
      raeder ? `In jeder Zeile und in jeder Spalte muss jeder genau ${je === 1 ? "eins" : "zwei"} der vier Ergebnisse bekommen.` : einer ? "Dreht man in einem Ergebnis eine einzige Münze um, muss es dem anderen gehören." : level === 1 ? `Es kommt nur darauf an, wie oft Kopf fällt, nicht wann. Teile jede solche Gruppe für sich ${doppelt ? "im richtigen Verhältnis" : "gerecht"} auf.` : "Zähle, wie oft Blau und wie oft Rot Kopf zeigt, aber jede Farbe für sich. Die beiden sind verschieden verbeult.",
      tipp,
    ],
    ...mehr,
    weg: [
      ...(raeder ? [
        { titel: "Schlimmster Fall", text: "Ist das manipulierte Rad festgefahren, zählt nur eine Zeile oder eine Spalte. In ihr muss schon alles gerecht sein." },
        { titel: "Beides zugleich", text: `Bekommt jeder in jeder Zeile und in jeder Spalte ${je === 1 ? "eins" : "zwei"} der vier Ergebnisse, dann hat jeder die Chance 1/${leute}, egal welches Rad fair ist und wie stark das andere manipuliert ist.` },
      ] : einer ? [
        { titel: "Schlimmster Fall", text: "Sind alle anderen Münzen festgefahren, entscheidet allein die faire. Ihre beiden Seiten müssen verschiedenen Leuten gehören." },
        { titel: "Immer abwechselnd", text: "Das gilt für jede Münze. Also wechselt der Besitzer, sobald sich eine Münze umdreht: Es kommt darauf an, ob die Zahl der Köpfe gerade ist." },
      ] : [
        level === 1 ? { titel: "Gleich wahrscheinlich", text: `Fällt Kopf mit der Wahrscheinlichkeit p, dann hat ${name(beispiel)} die Wahrscheinlichkeit`, rechnung: ["$p^2\\cdot (1-p)$"] } : { titel: "Gleich wahrscheinlich", text: "Gleich wahrscheinlich sind zwei Folgen nur, wenn beide Münzen gleich oft Kopf zeigen, jede für sich." },
        { titel: "Gruppen", text: `${level === 1 ? "Genauso wahrscheinlich ist jede andere Folge mit ebenso vielen Köpfen. " : ""}In jeder Gruppe bekommt ${doppelt ? "Ida doppelt so viele wie Tom" : "jeder gleich viele"}. Was nicht aufgeht, bleibt frei. Die Gruppen haben die Größen`, rechnung: [`$${reiheTex(gruppen(brett).map((g) => String(g.length)))}$`] },
      ]),
      { titel: alleinige, text: plan },
    ],
    ueberraschung: level === 3 ? `Selbst wenn du nie erfährst, ${raeder ? "welches" : "welche"} fair war: Eine einzige ehrliche Quelle genügt.` : doppelt ? `So lässt sich aus ${level === 1 ? "einer unbekannten Münze" : "unbekannten Münzen"} jedes gewünschte Verhältnis bauen.` : `Du hast aus ${level === 1 ? "einer Münze, der niemand traut" : "zwei Münzen, denen niemand traut"}, ein vollkommen gerechtes Los gemacht.`,
  });
}
export const verbeulteMuenze = raetselBlock("knobel-bin-bernoulli", erzeuge);
