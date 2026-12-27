// knobel-aehn-gulliver: Die große Schwester. Ein Dreieck mit derselben Form in anderer Größe, auf dem Gitter nur gekippt zu finden.
import { gleicherPunkt, knobelAufgabe } from "@schule/luecken/src/content/knobel";
import { doppelteGroesse, gleicheForm, type SchwesterBrett } from "@schule/luecken/src/content/knobel/art-schwester";
import type { Level, Rng } from "../../types";
import { GITTER, ort, type P, punkte } from "../knobel-k7-raetsel/gitterpunkte";
import { tippDrei } from "../knobel-k8-raetsel/tippdrei";
import { type Draft, fmt, pick, raetselBlock } from "../util-knobel5";
import { eintraege, spiegelung } from "./fassungen";

/** Stufe 1: Dreieck. Stufe 2: graues Dreieck und eine Lösung. Stufe 3: Vergrößerung der Fläche, graues Dreieck, feste Ecke */
const RAETSEL: Record<Level, string> = {
  1: `9395a4 040617 000220 8093a2 000240 022264 030423 103272 031427 5467a5 304393 424773 415664 031565 607592 444677 6084a2 313573 426695 203275 505172
    212532 414683 435596 326295 727487 334665 304573 8182a4 203261 424473 131637 4567a5 416483`,
  2: `333453425371 7677a6354662 040634335560 020342324176 525673324581 434563365476 121452264062 8196a4273261 5253a2263771 7186a3263177 101350235067
    103362227195 101340275487 020452224095 4476a5214596 323367142392 131466142396 212281213087 255587144190 6275a71052a1 3141941021a3 111461144196
    2024651054a1 4085a31014a1 2226721065a1 414581145094 4244a2143690 4043a01076a3`,
  3: `242577436 29294a732 214155684 251637247 214577587 25051a311 2718693a5 220335580 214157602 220325302 25075a210 24166a387 502042325 563648635 503172520
    581849590 5334564a7 523245616 512154310 523255482 510225101 502043595 58195a415 512153365 500021403 542466393 541647305 500143207 564779656 532364407
    503164407 541537490`,
};

/** Stufe 1: alle Dreiecke mit genau einer versetzten Ecke */
const versetzt = (d: P[]): P[][] => [0, 1, 2].flatMap((i) => GITTER.flatMap((p) => { const e = d.map((q, k): P => (k === i ? p : q)); return doppelteGroesse(e) && doppelteGroesse(e) !== doppelteGroesse(d) && gleicheForm(d, e) ? [e] : []; }));
/** Stufe 3: alle Paare weiterer Ecken */
function ergaenzt(grau: P[], fest: P, mal: number): P[][] {
  const soll = mal * doppelteGroesse(grau), out: P[][] = [];
  GITTER.forEach((p, i) => GITTER.slice(i + 1).forEach((q) => { const d = [fest, p, q]; if (doppelteGroesse(d) === soll && gleicheForm(grau, d)) out.push([p, q]); }));
  return out;
}

function erzeuge(level: Level, rng: Rng): Draft {
  const eintrag = pick(rng, eintraege(RAETSEL[level])), um = spiegelung(rng, 10, 7), alle = punkte(level === 3 ? eintrag.slice(1) : eintrag).map(um), grau = alle.slice(0, 3), mal = level === 1 ? undefined : level === 2 ? 2 : Number(eintrag[0]), fest = level === 3 ? alle[3] : undefined;
  const brett: SchwesterBrett = { art: "schwester", xMax: 10, yMax: 7, grau, ...(mal ? { mal } : {}), ...(fest ? { fest } : {}) }, loesungen = level === 1 ? versetzt(grau) : level === 2 ? [alle.slice(3)] : ergaenzt(grau, fest!, mal!), eigen = loesungen[0], stand = (ecken: P[]) => ({ art: "schwester" as const, ecken });
  const wandert = (l: P[]) => grau.findIndex((p, i) => !gleicherPunkt(p, l[i])), naechste = (l: P[]) => l[0];
  const drei = level === 1 ? tippDrei(loesungen, eigen, stand, (l) => `Die Ecke bei ${ort(grau[wandert(l)])} wandert.`, (l) => `Bei einer Lösung wandert die Ecke bei ${ort(grau[wandert(l)])}.`)
    : level === 2 ? { tipp: `Bei einer Lösung liegen zwei Ecken bei ${ort(eigen[0])} und ${ort(eigen[1])}.`, mehr: {} }
      : tippDrei(loesungen, eigen, stand, (l) => `Eine weitere Ecke liegt bei ${ort(naechste(l))}.`, (l) => `Bei einer Lösung liegt eine weitere Ecke bei ${ort(naechste(l))}.`);
  const i = level === 1 ? wandert(eigen) : 0, wurzel = `√${mal}`, faktor = level === 1 ? doppelteGroesse(eigen) / doppelteGroesse(grau) : 0;
  return knobelAufgabe({
    frage: level === 1 ? "Versetze genau eine Ecke. Das neue Dreieck soll dieselbe Form haben wie vorher, aber eine andere Größe." : `Setze ein Dreieck mit derselben Form wie das graue, aber mit genau ${mal === 2 ? "doppelt" : "fünfmal"} so viel Fläche.${fest ? " Eine Ecke steht schon fest." : ""}`,
    regelzeile: "Drehen und Umklappen ändern die Form nicht.",
    brett, formeln: true, ablauf: { dauer: 2.6 }, regeln: [{ r: "schwester.passt" }], loesung: stand(eigen),
    ...(level === 1 ? {} : { anzeige: [{ name: "Deine Fläche", wert: { m: "schwester.mal" }, ziel: `${mal}-mal`, erst: "geprueft" as const }] }),
    tipps: [
      ["Eine Seite bleibt liegen. Muss sie im neuen Dreieck wieder dieselbe Seite sein?", "Was passiert mit der Fläche, wenn alle Seiten doppelt so lang werden?", "Welche Seiten hat das graue Dreieck als Schritte nach rechts und nach oben?"][level - 1],
      level === 1 ? "An der Seite, die bleibt, liegen zwei der drei Winkel. Im neuen Dreieck muss dort ein anderes Paar liegen."
        : mal === 2 ? `${level === 2 ? "Dein Dreieck muss schräg liegen. " : "Fläche mal 2 heißt Seiten mal √2. "}Welche schräge Strecke ist √2-mal so lang wie eine gerade?` : "Fläche mal 5 heißt Seiten mal √5, und √5 ist die Strecke 2 nach rechts und 1 nach oben. Kippe jede Seite so.",
      drei.tipp,
    ],
    ...drei.mehr,
    weg: level === 1 ? [
      { titel: "Eine Seite bleibt", text: "Nur eine Ecke wandert, also bleiben zwei Ecken und die Seite dazwischen liegen." },
      { titel: "Neue Rolle", text: "Behielte sie ihre Rolle, wäre das neue Dreieck genauso groß. Sie muss also eine andere werden, etwa aus der langen die kurze Seite." },
      { titel: "Eine Lösung", text: `Die Ecke bei ${ort(grau[i])} wandert nach ${ort(eigen[i])}. Das neue Dreieck hat ${Number.isInteger(faktor * 100) ? `${fmt(faktor)}-mal so viel Fläche` : "eine andere Größe"} und dieselbe Form.` },
    ] : [
      { titel: "Wie lang werden die Seiten?", text: `Doppelt so lange Seiten geben vierfache Fläche. Für ${mal === 2 ? "doppelte" : "fünffache"} Fläche wird jede Seite ${wurzel}-mal so lang.`, rechnung: [`${wurzel} · ${wurzel} = ${mal}`] },
      { titel: "Kippen", text: mal === 2 ? "Auf dem Gitter ist das die Diagonale. Aus 1 nach rechts wird 1 nach rechts und 1 nach oben, so verfährt man mit jeder Seite." : "Auf dem Gitter ist √5 die Strecke 2 nach rechts und 1 nach oben. Aus jedem Kästchen nach rechts wird dieser Schritt, aus jedem nach oben 1 nach links und 2 nach oben." },
      { titel: "Eine Lösung", text: `${fest ? `Mit der festen Ecke ${ort(fest)} passen ` : ""}${fest ? "" : "Die Ecken liegen bei "}${eigen.map(ort).join(" und ").replace(" und ", eigen.length > 2 ? ", " : " und ")}. Manchmal muss man das Dreieck dafür drehen oder umklappen.` },
    ],
    ueberraschung: ["Die Seite, die liegen bleibt, hat in beiden Dreiecken eine andere Rolle, sonst wären sie gleich groß.", "Genau dreimal so viel Fläche geht auf diesem Gitter nie, egal wie groß es ist.", "Fünfmal so viel Fläche geht mit genug Platz immer, sechsmal und siebenmal nie."][level - 1],
  });
}

export const schwester = raetselBlock("knobel-aehn-gulliver", erzeuge);
