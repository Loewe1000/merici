// knobel-lin-tarife: Kundenfang. Eintrittskarten mit Beitrag und Preis je Besuch erfinden, die genau die richtigen Gäste anlocken.
import { knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { GAESTE, type Kartenfarbe, KARTENNAME, kosten, type Tarif } from "@schule/luecken/src/content/knobel/form-gaeste";
import type { Level, Rng } from "../../types";
import { type Draft, pick, raetselBlock } from "../util-knobel5";

/** „9.44.4:7.10:13.7“: Preis je Besuch bei Rot (kein Beitrag), Beitrag und Preis bei Blau; dann Stufe 1 erster und letzter Gast mit gelbem Ring, Stufe 2 Gäste je Farbe, Stufe 3 Ziel und größte Einnahme; dann Beitrag und Preis der Musterlösung */
const liste = (text: string) => text.trim().split(/\s+/).map((e) => { const [fremd, mitte, muster] = e.split(":"), [rot, ...blau] = fremd.split(".").map(Number); return { rot: [0, rot] as Tarif, blau: blau as unknown as Tarif, mitte, muster: muster.split(".").map(Number) }; });
const EINE = liste(`9.44.4:7.10:13.7 8.30.1:3.6:9.4 8.38.2:5.8:12.5 9.32.2:3.5:8.6 11.22.5:2.4:2.9 10.42.4:6.7:10.8 10.40.4:5.7:4.9 9.38.3:4.7:6.7 8.36.4:8.10:15.6 10.46.1:3.5:5.8 10.32.1:2.5:4.6 8.32.2:3.6:4.6 10.46.1:3.6:7.7 9.30.3:4.7:15.5
  12.28.4:3.6:14.6 11.42.2:2.5:2.9 12.32.5:2.5:3.10 7.30.2:5.7:8.5 12.48.3:5.8:30.5 11.24.4:2.5:3.8 7.18.2:3.4:4.5 11.48.4:6.9:28.6 9.18.4:3.5:6.6 8.36.1:4.5:6.6 12.22.5:3.4:8.8 11.28.3:3.5:12.6 7.40.2:8.9:30.3 12.48.5:5.7:8.10
  7.36.1:5.8:19.3 6.40.1:6.9:10.4`);
const ZWEI = liste(`11.56.2:2442:8.8.35.4 9.58.1:4323:9.7.39.3 11.53.3:2442:5.9.32.5 12.42.3:2253:10.8.23.5 12.41.3:2325:9.8.26.5 11.59.1:3423:16.6.31.4 9.44.1:2334:5.7.27.3 12.54.3:3342:14.8.33.5 12.43.1:2244:13.6.26.3 9.39.1:2235:7.6.16.4
  10.56.1:2532:10.6.25.4 9.49.1:3243:7.7.30.3 11.43.3:3225:10.8.21.6 12.52.3:3243:7.10.33.5 12.45.1:2325:13.6.30.3 9.58.1:3423:7.7.30.4 9.53.1:3324:7.7.27.4 11.53.3:4233:9.9.34.5 11.49.2:2235:5.9.18.6 10.59.1:2433:5.8.30.4
  10.55.1:2253:8.7.17.5 10.47.2:3225:7.8.24.5 10.57.1:2532:11.6.26.4 10.56.1:2433:7.7.27.4`);
const GELD = liste(`9.45.1:395.396:8.4 9.47.4:565.575:5.7 7.43.1:345.363:5.4 10.30.6:635.650:5.8 7.39.2:400.407:2.5 11.46.2:485.500:20.4 11.47.3:549.561:9.6 7.23.3:365.380:8.4 8.46.3:495.500:5.6 8.43.2:418.440:5.5 9.47.2:455.475:10.5
  6.26.2:315.324:1.4 10.36.6:638.650:5.8 11.29.6:636.660:4.8 10.56.3:572.595:7.7 10.49.3:550.560:11.6 10.60.3:590.605:8.7 12.55.6:790.803:3.10 9.42.2:440.441:17.4 10.53.1:455.460:16.4 7.34.2:360.380:8.4 10.35.6:638.650:5.8
  10.34.5:585.605:8.7 12.19.9:790.803:3.10 8.28.4:480.495:3.6 8.27.3:402.414:2.5 8.26.3:400.410:11.4 9.36.2:407.423:23.3 9.41.1:375.387:27.2 11.46.6:714.726:3.9`);

const REGEL = "Jeder zahlt Beitrag und Besuche.", GLEICH = "Bei gleichem Preis nimmt er Rot oder Blau.";
const preis = ([b, p]: Tarif, n: number) => `${b ? `${b} + ` : ""}${n} · ${p} = ${kosten([b, p], n)}`;
const karte = ([b, p]: Tarif) => (b ? `${b} € und ${p} € je Besuch` : `${p} € je Besuch`);

function erzeuge(level: Level, rng: Rng): Draft {
  const e = pick(rng, level === 1 ? EINE : level === 2 ? ZWEI : GELD), { rot, blau, muster } = e, gelb = muster.slice(0, 2) as unknown as Tarif, lila = muster.slice(2) as unknown as Tarif;
  const karten: [Kartenfarbe, Tarif, boolean][] = [["rot", rot, true], ["gelb", gelb, false], ...(level === 2 ? [["lila", lila, false] as [Kartenfarbe, Tarif, boolean]] : []), ["blau", blau, true]];
  const brettVon = (mehr: object) => ({
    art: "zahlen" as const, form: "gaeste" as const, gaeste: { karten: karten.map(([k]) => k), ...mehr },
    felder: karten.flatMap(([k, t, fest]) => [["b", "Beitrag", 60] as const, ["p", "je Besuch", 15] as const].map(([n, titel, bis], i) => ({ name: `${k[0]}${n}`, titel: `${KARTENNAME[k]}, ${titel}`, einheit: "€", stellen: 2, von: 0, bis, ...(fest ? { fest: String(t[i]) } : {}) }))),
  });
  const basis = { loesung: { art: "zahlen" as const, texte: karten.flatMap(([, t]) => t.map(String)) }, formeln: true, ablauf: { dauer: 2.8 } };
  if (level === 1) {
    const [von, bis] = e.mitte.split(".").map(Number), spart = rot[1]! - gelb[1]!, vor = von - 1;
    return knobelAufgabe({
      ...basis, brett: brettVon({ ringe: Array.from({ length: GAESTE }, (_, i) => (i + 1 >= von && i < bis ? 1 : null)) }), regeln: [{ r: "gaeste.ringe" }], regelzeile: `${REGEL} ${GLEICH}`,
      frage: "Jeder Gast nimmt die billigste Karte. Erfinde die gelbe Karte so, dass nur die Gäste mit gelbem Ring sie nehmen.",
      tipps: ["Was zahlen die Gäste an den Rändern der gelben Ringe bei Rot und bei Blau?", "Lege den Preis je Besuch zwischen Rot und Blau. Suche dann den Beitrag, bei dem der erste gelbe Gast gerade wechselt.", `Bei einer Lösung kostet die gelbe Karte ${gelb[1]} € je Besuch.`],
      weg: [
        { titel: "Der erste gelbe Gast", text: `Gast ${vor} zahlt bei Rot ${kosten(rot, vor)} €, Gast ${von} schon ${kosten(rot, von)} €. Dazwischen soll Gelb billiger werden.` },
        { titel: "Preis wählen", text: `Mit ${gelb[1]} € je Besuch ist Gelb jedes Mal ${spart} € billiger als Rot. Der Beitrag muss mindestens ${spart * vor} € sein und weniger als ${spart * von} €. ${gelb[0]} € passen.` },
        { titel: "Gegen Blau prüfen", text: `Gast ${bis} zahlt bei Gelb weniger als bei Blau`, rechnung: [preis(gelb, bis), preis(blau, bis)] },
        ...(bis < GAESTE ? [{ titel: "Der nächste Gast", text: `Für Gast ${bis + 1} lohnt sich Gelb nicht mehr`, rechnung: [preis(gelb, bis + 1), preis(blau, bis + 1)] }] : []),
      ],
      ueberraschung: "Eine Karte kann nie Gast 3 und Gast 7 anlocken und dabei Gast 5 verlieren.",
    });
  }
  if (level === 2) {
    const gruppen = [...e.mitte].map(Number), bis = gruppen.map((_, i) => gruppen.slice(0, i + 1).reduce((a, b) => a + b, 0)), namen = karten.map(([k]) => KARTENNAME[k]), alle = karten.map(([, t]) => t);
    return knobelAufgabe({
      ...basis, brett: brettVon({ ringe: gruppen.flatMap((n, k) => Array.from({ length: n }, () => k)) }), regeln: [{ r: "gaeste.ringe" }], regelzeile: REGEL,
      frage: "Jeder Gast nimmt die billigste Karte. Erfinde Gelb und Lila so, dass jeder die Farbe seines Rings nimmt.",
      tipps: ["Zwischen welchen zwei Gästen muss Gelb billiger werden als Rot? Kümmere dich erst nur darum.", "Bei 1 € Unterschied je Besuch landet der Gleichstand immer genau auf einem Gast. Nimm 2 € oder mehr.", `Bei einer Lösung kostet die gelbe Karte ${gelb[1]} € je Besuch.`],
      weg: [
        { titel: "Die Reihenfolge", text: "Von Rot über Gelb und Lila zu Blau muss der Preis je Besuch fallen und der Beitrag steigen." },
        ...[0, 1, 2].map((k) => {
          const [a, b] = [alle[k], alle[k + 1]], mehr = b[0]! - a[0]!, spart = a[1]! - b[1]!, g = bis[k];
          return { titel: `${namen[k]} und ${namen[k + 1]}`, text: `${k === 0 ? `Nimm Gelb mit ${karte(gelb)}. ` : k === 1 ? `Nimm Lila mit ${karte(lila)}. ` : ""}${namen[k + 1]} kostet ${mehr} € mehr Beitrag und je Besuch ${spart} € weniger. Bei ${g} ${g === 1 ? "Besuch" : "Besuchen"} spart man ${spart * g} €, zu wenig, bei ${g + 1} schon ${spart * (g + 1)} €.` };
        }),
      ],
      ueberraschung: "Je billiger der einzelne Besuch, desto höher der Beitrag. Sonst wäre eine andere Karte überflüssig.",
    });
  }
  const [ziel, bestes] = e.mitte.split(".").map(Number), kommt = Array.from({ length: GAESTE }, (_, i) => i + 1).filter((n) => kosten(gelb, n) < kosten(rot, n) && kosten(gelb, n) < kosten(blau, n)), besuche = kommt.reduce((a, b) => a + b, 0), weg = kommt[0] - 1, letzter = kommt.at(-1)!;
  return knobelAufgabe({
    ...basis, brett: brettVon({ ziel }), regeln: [{ r: "gaeste.einnahme" }], regelzeile: `Jeder Gast nimmt die billigste Karte. ${REGEL} ${GLEICH}`,
    frage: `Rot und Blau gehören der Konkurrenz. Erfinde die gelbe Karte so, dass du mindestens ${ziel} € einnimmst.`,
    verlauf: { titel: "Geprüft: Beitrag und Preis → Einnahme", hoechstens: 8, zeile: { m: "gaeste.zeile" }, erst: "geprueft" as const },
    tipps: ["Wie viel bringen dir die Gäste, die selten kommen? Musst du sie alle haben?", "Ein kleiner Beitrag vergrault höchstens die ersten Gäste. Die anderen zahlen ihn alle. Welcher Preis bleibt dann knapp unter Rot und Blau?", `Bei einer Lösung kostet deine Karte ${gelb[1]} € je Besuch.`],
    weg: [
      { titel: "Der letzte Gast", text: `Gast ${letzter} zahlt bei Rot ${kosten(rot, letzter)} € und bei Blau ${kosten(blau, letzter)} €. Gelb muss bei ihm darunter bleiben.` },
      { titel: "Möglichst knapp", text: `Mit ${gelb[0]} € Beitrag und ${gelb[1]} € je Besuch geht das`, rechnung: [preis(gelb, letzter)] },
      { titel: "Wer kommt", text: `${weg === 0 ? "Alle Gäste kommen." : weg === 1 ? "Nur Gast 1 geht verloren." : `Nur die ersten ${weg} Gäste gehen verloren.`} Es kommen ${kommt.length} Beiträge und ${besuche} Besuche zusammen`, rechnung: [`${kommt.length} · ${gelb[0]} + ${besuche} · ${gelb[1]} = ${kommt.length * gelb[0]! + besuche * gelb[1]!}`] },
    ],
    ueberraschung: `Mehr als ${bestes} € sind gegen diese Konkurrenz nicht zu holen.`, weiterspielen: true,
  });
}

export const tarife = raetselBlock("knobel-lin-tarife", erzeuge);
