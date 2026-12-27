// knobel-preisfalle: Preis-Achterbahn. Prozentkarten so legen, dass der Preis nie zu hoch steigt und nie zu tief fällt.
import { bruchrechnen, knobelAufgabe, type Bruch, type RegelAngabe, type Stand } from "@schule/luecken/src/content/knobel";
import { bahnBrett, bahnPreise, preisText, prozentListe, prozentText } from "@schule/luecken/src/content/knobel/bild-bahn";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";
import { merke } from "../knobel-k5-raetsel/suche";
import { reihenfolgen } from "../knobel-k5-raetsel/suche-c";

/** „Zahlen: Karten“ */
const liste = (text: string) => text.split("|").map((s) => { const [kopf, karten] = s.split(":"); return { kopf: kopf.trim(), karten: karten.trim() }; });
/** Preis, höchstens, mindestens */
const FUENF = liste(`160 180 85: 10 20 100 -40 -50 | 120 120 60: 10 100 -10 -40 -50 | 160 300 75: 25 50 60 -25 -75 | 200 400 200: 20 60 100 -20 -50
  | 60 90 35: 20 50 100 -20 -60 | 100 100 60: 20 50 -20 -25 -40 | 150 360 90: 20 60 100 -20 -75 | 120 240 120: 60 100 -10 -25 -50
  | 200 320 160: 10 50 60 -25 -50 | 60 120 60: 10 60 100 -10 -50 | 80 120 70: 10 25 50 -25 -40 | 160 270 65: 10 50 60 -25 -75
  | 40 70 15: 25 60 100 -10 -75 | 200 480 120: 50 60 100 -40 -75 | 120 150 75: 10 25 60 -10 -50 | 150 270 105: 20 50 60 -20 -60
  | 50 60 30: 10 25 100 -40 -50 | 160 160 60: 50 100 -10 -40 -60 | 160 260 125: 50 60 100 -40 -50 | 200 400 200: 20 50 100 -10 -50
  | 200 440 110: 10 50 100 -20 -75 | 60 110 25: 20 50 100 -20 -75 | 120 360 90: 50 60 100 -10 -75 | 100 120 30: 10 20 50 -10 -75
  | 80 120 60: 10 50 60 -10 -50 | 100 160 95: 20 50 60 -20 -40 | 60 110 40: 10 50 100 -10 -60 | 160 320 80: 10 20 100 -10 -75
  | 120 240 60: 20 60 100 -40 -75 | 200 200 100: 10 50 100 -40 -50 | 80 120 60: 20 60 100 -25 -50 | 150 200 95: 20 60 -10 -20 -50
  | 40 100 25: 25 50 100 -10 -75 | 200 250 150: 10 25 50 -10 -40 | 120 180 70: 20 50 100 -10 -60 | 150 180 105: 50 60 -10 -20 -40
  | 200 270 105: 10 25 50 -10 -60 | 200 520 200: 10 60 100 -20 -60 | 200 300 150: 20 50 60 -20 -50 | 100 110 55: 10 100 -10 -20 -50`);
/** Preis, höchstens, mindestens, Fähnchen nach so vielen Karten */
const STATION = liste(`120 120 30 2: 50 60 100 -40 -50 -75 | 40 60 15 2: 25 50 60 -20 -25 -75 | 80 130 60 3: 25 60 100 -25 -40 -50 | 160 160 40 2: 20 25 100 -10 -50 -75
  | 40 40 10 3: 25 60 100 -25 -60 -75 | 80 130 60 2: 20 25 60 -10 -20 -50 | 150 150 90 2: 20 25 60 -20 -25 -40 | 100 130 45 2: 10 25 100 -20 -40 -60
  | 80 130 60 3: 10 25 60 -10 -20 -50 | 50 50 25 3: 25 50 60 -25 -40 -50 | 50 80 20 4: 25 60 100 -20 -25 -75 | 120 120 30 2: 20 25 100 -20 -40 -75
  | 120 150 60 2: 25 50 100 -10 -50 -60 | 120 220 95 2: 25 50 100 -10 -20 -50 | 100 200 75 3: 25 60 100 -10 -25 -60 | 100 100 40 2: 50 60 100 -10 -50 -60
  | 50 70 25 2: 10 50 100 -10 -50 -60 | 120 150 75 4: 20 25 100 -20 -25 -50 | 150 230 110 2: 10 25 100 -20 -25 -40 | 50 100 40 3: 25 50 100 -20 -25 -60
  | 60 80 30 3: 20 25 100 -25 -40 -60 | 200 220 160 2: 10 20 25 -10 -20 -25 | 80 80 20 2: 25 60 100 -10 -50 -75 | 120 120 40 3: 10 25 60 -20 -50 -60
  | 120 150 70 4: 10 25 100 -20 -40 -50 | 80 80 25 3: 20 25 60 -25 -50 -60 | 150 240 95 3: 10 25 60 -20 -25 -50 | 160 320 80 2: 25 50 100 -10 -20 -75
  | 80 80 30 3: 25 50 60 -10 -50 -60 | 200 240 95 2: 20 50 100 -10 -50 -60 | 40 70 40 2: 10 25 60 -10 -20 -25 | 200 500 105 4: 25 60 100 -10 -40 -75
  | 100 100 40 2: 50 60 100 -25 -50 -60 | 60 60 15 3: 25 60 100 -20 -50 -75 | 150 240 60 2: 20 25 60 -10 -20 -75 | 100 150 35 2: 20 50 100 -10 -50 -75
  | 40 40 10 3: 25 60 100 -25 -50 -75 | 150 240 110 4: 25 60 100 -20 -25 -50 | 160 200 45 2: 10 60 100 -25 -50 -75 | 60 80 25 2: 20 60 100 -25 -50 -60`);
/** Preis, mindestens */
const FLACH = liste(`200 150: 50 60 100 -20 -25 -50 | 200 110: 20 25 50 -10 -20 -50 | 160 60: 20 60 100 -20 -25 -75 | 160 70: 20 25 60 -20 -25 -60
  | 150 70: 10 50 100 -25 -40 -60 | 40 30: 50 60 100 -10 -20 -75 | 80 60: 10 50 100 -20 -40 -50 | 50 30: 10 50 60 -10 -25 -50
  | 40 40: 25 60 100 -10 -25 -60 | 150 80: 10 20 100 -10 -20 -50 | 80 60: 20 60 100 -20 -25 -50 | 200 150: 20 25 60 -10 -20 -50
  | 100 40: 20 50 100 -10 -20 -75 | 200 150: 50 60 100 -10 -40 -60 | 200 110: 20 25 100 -10 -40 -50 | 60 30: 25 50 100 -10 -50 -60
  | 120 110: 25 50 60 -10 -25 -50 | 100 90: 50 60 100 -20 -40 -50 | 150 150: 50 60 100 -10 -20 -60 | 200 130: 10 60 100 -20 -25 -60
  | 200 160: 50 60 100 -10 -25 -75 | 160 90: 25 60 100 -25 -40 -50 | 40 40: 25 60 100 -10 -20 -60 | 160 100: 50 60 100 -25 -40 -50
  | 150 120: 10 60 100 -10 -25 -50 | 100 60: 10 20 100 -20 -25 -60 | 200 100: 25 60 100 -20 -50 -60 | 200 160: 10 20 25 -10 -20 -25
  | 200 180: 10 50 60 -20 -25 -40 | 120 90: 50 60 100 -10 -40 -50 | 200 90: 10 60 100 -10 -40 -75 | 150 80: 25 60 100 -25 -40 -60
  | 60 40: 10 50 100 -10 -25 -60 | 200 120: 10 20 100 -20 -40 -50 | 150 70: 25 50 60 -10 -25 -60 | 160 110: 10 25 100 -10 -20 -50
  | 200 110: 25 60 100 -20 -40 -60 | 80 60: 25 50 60 -10 -20 -60 | 100 70: 10 50 100 -20 -25 -60 | 60 60: 25 50 100 -10 -20 -60`);

const { vergleiche } = bruchrechnen;
const hoechster = (preise: readonly Bruch[]): Bruch => preise.reduce((a, b) => (vergleiche(b, a) > 0 ? b : a));
/** Alle Reihenfolgen, die nirgends anstoßen und (mit Fähnchen) dort wieder den Anfangspreis haben */
const erlaubte = merke((preis: number, hoechstens: number | null, mindestens: number, station: number | null, karten: string): number[][] =>
  reihenfolgen(karten.split(" ").map(Number), karten.split(" ").length, (anfang) => {
    const p = bahnPreise(preis, anfang)[anfang.length];
    return vergleiche(p, [mindestens, 1]) >= 0 && (hoechstens === null || vergleiche(p, [hoechstens, 1]) <= 0) && (anfang.length !== station || vergleiche(p, [preis, 1]) === 0);
  }));
/** davon die mit dem niedrigsten höchsten Preis */
const flachste = merke((preis: number, mindestens: number, karten: string): { oben: Bruch; reihen: number[][] } => {
  const alle = erlaubte(preis, null, mindestens, null, karten).map((r) => ({ r, oben: hoechster(bahnPreise(preis, r)) })), oben = alle.reduce((a, b) => (vergleiche(b.oben, a) < 0 ? b.oben : a), alle[0].oben);
  return { oben, reihen: alle.filter((x) => vergleiche(x.oben, oben) === 0).map((x) => x.r) };
});

function erzeuge(level: Level, rng: Rng): Draft {
  const { kopf, karten: text } = pick(rng, level === 1 ? FUENF : level === 2 ? STATION : FLACH), [preis, a, b, station] = kopf.split(" ").map(Number), karten = text.split(" ").map(Number);
  const hoechstens = level === 3 ? undefined : a, mindestens = level === 3 ? a : b, flach = level === 3 ? flachste(preis, mindestens, text) : null;
  const reihen = flach ? flach.reihen : erlaubte(preis, hoechstens!, mindestens, station ?? null, text), muster = reihen[0], preise = bahnPreise(preis, muster), stark = Math.max(...karten), stelle = muster.indexOf(stark);
  const brett = bahnBrett(karten, { start: preis, mindestens, ...(hoechstens === undefined ? { skala: Math.ceil((bruchrechnen.alsZahl(flach!.oben) * 1.45) / 10) * 10 } : { hoechstens }), ...(station ? { station } : {}) });
  const legung = (reihe: readonly number[]): Stand => { const frei = karten.map((_, i) => i); return { art: "karten", plaetze: reihe.map((k) => frei.splice(frei.findIndex((i) => karten[i] === k), 1)[0]) }; };
  const regeln: RegelAngabe[] = [
    { r: "bahn.grenzen", start: preis, mindestens, ...(hoechstens === undefined ? {} : { hoechstens }) },
    ...(station ? [{ r: "bahn.station", start: preis, nach: station }] : []),
    ...(flach ? [{ r: "bahn.flach", start: preis, ziel: Math.round(bruchrechnen.alsZahl(flach.oben) * 100), weiter: true }] : []),
  ];
  // so viel darf das Rad vor der stärksten Karte höchstens kosten
  const davor = bruchrechnen.durch([hoechstens ?? 0, 1], [100 + stark, 100])!, ganz = preisText(davor), grenze = ganz.startsWith("≈") ? `etwa ${ganz.slice(2)}` : ganz;
  const verrat = (r: readonly number[]) => (flach ? `Bei einer besten Lösung liegt ${prozentText(stark)} an ${r.indexOf(stark) + 1}. Stelle.` : `Bei einer Lösung liegen vorn erst ${prozentText(r[0])} und dann ${prozentText(r[1])}.`);
  const alle = preise.map((p) => preisText(p)).join("; "), starkeKarte = stelle ? `Bei einer Lösung ${stelle > 1 ? "liegen" : "liegt"} vorher ${prozentListe(muster.slice(0, stelle))}. Dann kostet das Rad ${preisText(preise[stelle])}.` : "Am Anfang ist das Rad billig genug. Die Karte kann gleich als erste liegen.";
  return knobelAufgabe({
    frage: level === 1 ? `Ein Rad kostet ${preis} €. Lege alle fünf Karten so, dass der Preis nie über ${hoechstens} € und nie unter ${mindestens} € kommt.`
      : level === 2 ? `Ein Rad kostet ${preis} €. Lege alle sechs Karten so, dass der Preis nie über ${hoechstens} € und nie unter ${mindestens} € kommt. Nach der ${station}. Karte soll er wieder genau ${preis} € sein.`
        : `Ein Rad kostet ${preis} €. Lege alle sechs Karten so, dass der Preis nie unter ${mindestens} € fällt. Sein höchster Stand soll so niedrig wie möglich sein.`,
    brett, regeln, loesung: legung(muster), formeln: true, weiterspielen: true,
    regelzeile: `Jede Karte rechnet mit dem Preis, der gerade dasteht. Genau ${hoechstens === undefined ? "" : `${hoechstens} € und genau `}${mindestens} € ${hoechstens === undefined ? "ist" : "sind"} erlaubt.`,
    ...(flach ? { anzeige: [{ name: "Höchster Preis", wert: { m: "bahn.hoechster", start: preis }, einheit: "€", bisher: "klein" as const }] } : {}),
    ablauf: { dauer: 3.6, wann: "geloest" },
    tipps: [
      level === 1 ? "Welche Karte bewegt den Preis am stärksten? Wann passt sie überhaupt?" : level === 2 ? `Welche ${station === 2 ? "zwei" : station === 3 ? "drei" : "vier"} Karten führen zusammen genau zurück? Rechne mit 100 €.` : "Lege erst irgendeine Reihe, die nie zu tief fällt. Welche Karte macht den höchsten Berg?",
      flach ? "Leg diese Karte dorthin, wo das Rad gerade billig ist. Pass auf, dass danach noch alle Karten passen." : `Vor der Karte ${prozentText(stark)} darf das Rad höchstens ${grenze} kosten.`,
      verrat(muster),
    ],
    tippJeLoesung: reihen.map((r) => ({ loesung: legung(r), tipp: verrat(r) })),
    weg: [
      ...(station ? [{ titel: "Genau zurück", text: `Aus 100 € werden mit ${prozentListe(muster.slice(0, station))} wieder 100 €.`, rechnung: muster.slice(0, station).map((_, i) => { const p = bahnPreise(100, muster); return `${preisText(p[i])} → ${preisText(p[i + 1])}`; }) }] : []),
      { titel: "Die stärkste Karte", text: flach ? `${prozentText(stark)} ist die stärkste Karte. Sie soll starten, wenn der Preis tief ist.` : `Vor ${prozentText(stark)} darf das Rad höchstens ${grenze} kosten. Sonst steigt der Preis über ${hoechstens} €.` },
      { titel: "Die Karten davor", text: starkeKarte },
      { titel: "Alle Preise", text: `Der Reihe nach: ${alle}.` },
    ],
    ueberraschung: "Am Ende steht immer derselbe Preis, egal wie du die Karten legst.",
    ...(station ? { ueberraschungen: [{ text: "{1} heben sich genau auf, in jeder Reihenfolge.", werte: [{ m: "bahn.vorn", nach: station }] }] } : {}),
  });
}

export const preisAchterbahn = raetselBlock("knobel-preisfalle", erzeuge);
