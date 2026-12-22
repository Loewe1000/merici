/**
 * Die Prüfung einer Aufgabe mit allen themenspezifischen Rückmeldungen an einer Stelle. Die Übersetzung ins gemeinsame Format (luecken.ts),
 * die Auswertung ohne Oberfläche (`pruefeEingaben` in antworten.ts: Tests, Demo-Protokolle, Server) und alle, die eine
 * Eingabe prüfen wollen, rufen dieselbe Funktion auf. Ob eine Antwort richtig ist, entscheidet allein `pruefen.ts`;
 * die Hilfen (Braille, Hex, Farbe, Winker, Unbekannte Kodierungen) machen nur Fehlercode und Hinweis einer falschen
 * Antwort genauer.
 */
import type { Aufgabe, AufgabeF, AufgabeT, Pruefung } from "./aufgaben";
import { pruefeBrailleBild, pruefeBrailleBits, pruefeBrailleE, pruefeBrailleF, pruefeBrailleNummern, pruefeBrailleS, pruefeBrailleZahl } from "./brailleHilfe";
import { pruefeMorseZiffern } from "./zifferHilfe";
import { BRAILLE_NUMMERN_ZUORDNEN, pruefeBrailleMuster, pruefeBrailleNummernZuordnen } from "./brailleHilfe3";
import { anzahlBHinweis, anzahlTHinweis } from "./anzahlHilfe";
import { bereichBHinweis, listeFHinweis, plusEinsEHinweis } from "./anzahlHilfe2";
import { pruefeMorseSatz } from "./morseSatzHilfe";
import { pruefeMorseDauer } from "./morseDauerHilfe";
import { farbeEHinweis, farbeRHinweis, farbeSHinweis, farbeTHinweis, grauZHinweis, lampenHinweis } from "./farbHinweise";
import { hexDiagnose, hexProgrammHinweis } from "./hexPruefen";
import { dreiBitZHinweis, farbenZaehlenHinweis, grauHexHinweis } from "./farbHinweise3";
import { pruefeB, pruefeE, pruefeF, pruefeK, pruefeO, pruefeR, pruefeRFarben, pruefeRStellen, pruefeS, pruefeSMehrfach, pruefeT, pruefeZ } from "./pruefen";
import { pruefeProgramm } from "./programm";
import { ckTHinweis } from "./unbekannteHilfen";
import { pruefeBildB, pruefeBildT, pruefeRasterE, pruefeRasterF, pruefeRasterT } from "./rasterHilfe";
import { istMehrzeichen, pruefeMehrzeichen } from "./mehrzeichen";
import { pruefeWinkerLesen, pruefeWinkerSatz, winkerFehlerHinweis, winkerSendeRueckmeldung } from "./winkerHilfe";
import { restZiffern } from "./zahlen";
import type { Eingaben } from "./zusammenfassung";

const umgekehrt = (text: string): string => [...text].reverse().join("");
const ohneFuehrendeNullen = (text: string): string => text.replace(/^0+(?=.)/, "");

const ziffernOhneLeerraum = (text: string): string => String(text ?? "").replace(/\s+/g, "");

/**
 * bi2-binaer-schreiben: Mit und ohne führende Nullen ist richtig, deshalb zählt die Länge ohne Nullen (nicht die der
 * Musterlösung mit acht Stellen). Der häufigste Fehler der Divisionsmethode, die Reste von oben nach unten gelesen,
 * bekommt einen eigenen Fehlercode und Hinweis.
 */
function binaerSchreiben(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung {
  if (basis.richtig || basis.fehlercode === "leer") return basis;
  const soll = ohneFuehrendeNullen(String(a.erwartet[0] ?? ""));
  const ist = ziffernOhneLeerraum(eingabe).replace(/^0[bB](?=[01])/, "");
  if (!/^[01]+$/.test(ist))
    return { richtig: false, fehlercode: "bit-zeichen", hinweis: "Eine Binärzahl besteht nur aus Nullen und Einsen." };
  const ohne = ohneFuehrendeNullen(ist);
  const gespiegelt = umgekehrt(soll);
  if (gespiegelt !== soll && ohne === ohneFuehrendeNullen(gespiegelt))
    return { richtig: false, fehlercode: "reste-umgekehrt", hinweis: "Fast: Du hast die Reste von oben nach unten gelesen. Der erste Rest gehört ganz nach rechts. Lies die Reste von unten nach oben." };
  if (ohne.length !== soll.length)
    return { richtig: false, fehlercode: "laenge-falsch", hinweis: "Die Zahl der Stellen stimmt nicht. Jede Teilung durch 2 liefert genau einen Rest, also eine Stelle. Teile weiter, bis 0 herauskommt." };
  const richtige = [...ohne].filter((z, i) => z === soll[i]).length;
  const erste = [...ohne].findIndex((z, i) => z !== soll[i]);
  // Die Stelle nennen wir nur, wenn das Kind ohne vordere Nullen geschrieben hat (sonst verschiebt sich das Zählen)
  const stelle =
    ohne !== ist || richtige === 0
      ? ""
      : richtige === soll.length - 1
        ? ` Die ${erste + 1}. Stelle von links stimmt nicht.`
        : ` Die erste falsche Stelle ist die ${erste + 1}. von links.`;
  return { richtig: false, fehlercode: "inhalt-falsch", hinweis: `${richtige} von ${soll.length} Stellen stimmen.${stelle} Teile durch 2 und lies die Reste von unten nach oben.` };
}

/**
 * bi1-bitreihe-lesen: Eine Zahl, die aus einem typischen Denkfehler entsteht, bekommt ihren Hinweis. Die Länge der Zahl
 * wird nicht genannt (sie verriete das Ergebnis), anders als bei Wörtern und Bitreihen.
 */
function bitreiheLesen(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung {
  const reiz = a.reiz[0];
  if (basis.richtig || basis.fehlercode === "leer" || reiz?.art !== "bits") return basis;
  const bin = reiz.bits.join("");
  const zahl = parseInt(bin, 2);
  const ist = ziffernOhneLeerraum(eingabe).replace(/[.,;]+$/, "");
  if (!/^\d+$/.test(ist)) return { richtig: false, fehlercode: "inhalt-falsch", hinweis: "Tippe nur eine Dezimalzahl, zum Beispiel 25." };
  const wert = Number(ist);
  const spiegel = parseInt([...bin].reverse().join(""), 2);
  const einsen = [...bin].filter((b) => b === "1").length;
  if (/^[01]{2,}$/.test(ist) && ohneFuehrendeNullen(ist) === ohneFuehrendeNullen(bin))
    return { richtig: false, fehlercode: "bitreihe-abgeschrieben", hinweis: "Das sind die Nullen und Einsen der Reihe. Gesucht ist die Dezimalzahl, die darin steckt. Addiere die Stellenwerte der Einsen." };
  if (wert === spiegel && spiegel !== zahl)
    return { richtig: false, fehlercode: "bitreihe-gespiegelt", hinweis: "Du hast die Reihe von rechts nach links gelesen. Der größte Stellenwert steht links, der kleinste rechts." };
  if (wert === 2 ** bin.length - 1 - zahl)
    return { richtig: false, fehlercode: "nullen-gezaehlt", hinweis: "Du hast die Stellenwerte der Nullen addiert. Nur die Einsen zählen, die Nullen tragen nichts bei." };
  if (wert === einsen && einsen !== zahl)
    return { richtig: false, fehlercode: "einsen-gezaehlt", hinweis: "Du hast gezählt, wie viele Einsen es sind. Jede Eins ist so viel wert wie ihr Stellenwert, nicht 1." };
  if ([...bin].some((_, k) => (zahl ^ (1 << k)) === wert))
    return { richtig: false, fehlercode: "stellenwert-verrutscht", hinweis: "Fast: Ein Stellenwert fehlt oder ist zu viel. Gehe die Reihe Stelle für Stelle durch und prüfe jede Eins." };
  return { richtig: false, fehlercode: "inhalt-falsch", hinweis: "Das ist noch nicht die Zahl. Schreibe die Stellenwerte der Einsen auf und addiere sie noch einmal." };
}

/**
 * bi3-null-anhaengen: Typische Denkfehler sind die alte Zahl noch einmal zu nennen, die Null an die Dezimalzahl statt an
 * die Bitreihe zu hängen und die Bitreihe abzuschreiben. Sonst ein Hinweis ohne die Länge der Zahl.
 */
function nullAnhaengen(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung {
  const [vorher, nachher] = a.reiz;
  if (basis.richtig || basis.fehlercode === "leer" || vorher?.art !== "bits" || nachher?.art !== "bits") return basis;
  const alt = String(parseInt(vorher.bits.join(""), 2));
  const neuBin = nachher.bits.join("");
  const ist = ziffernOhneLeerraum(eingabe).replace(/[.,;]+$/, "");
  if (!/^\d+$/.test(ist)) return { richtig: false, fehlercode: "inhalt-falsch", hinweis: "Tippe nur eine Dezimalzahl, zum Beispiel 25." };
  if (ist === alt)
    return { richtig: false, fehlercode: "null-ohne-wirkung", hinweis: "Das ist die Zahl von vorher. Die neue Reihe zeigt eine andere Zahl, denn jede Eins steht jetzt eine Stelle weiter links." };
  if (ist === `${alt}0`)
    return { richtig: false, fehlercode: "null-an-dezimalzahl", hinweis: "Die Null kommt an die Bitreihe, nicht an die Dezimalzahl. Lies die neue Reihe als Dezimalzahl." };
  if (/^[01]{2,}$/.test(ist) && ohneFuehrendeNullen(ist) === neuBin)
    return { richtig: false, fehlercode: "bitreihe-abgeschrieben", hinweis: "Das sind die Nullen und Einsen der neuen Reihe. Gesucht ist die Dezimalzahl, die darin steckt." };
  return { richtig: false, fehlercode: "inhalt-falsch", hinweis: "Das ist noch nicht die Zahl der neuen Reihe. Rechne sie mit den Stellenwerten aus. Oder überlege: Was macht die Null am Ende mit dem Wert jeder Eins?" };
}

/** Die Hinweise der Schalterreihen-Übungen zum Eintippen (nach Übung getrennt) */
function binaerT(a: AufgabeT, eingabe: string, basis: Pruefung): Pruefung {
  if (a.id === "bi2-binaer-schreiben") return binaerSchreiben(a, eingabe, basis);
  if (a.id === "bi1-bitreihe-lesen") return bitreiheLesen(a, eingabe, basis);
  if (a.id === "bi3-null-anhaengen") return nullAnhaengen(a, eingabe, basis);
  return anzahlTHinweis(a, eingabe, basis);
}

/**
 * bi2-fehler-finden: Wer eine Zeile antippt, deren Probe aufgeht, erfährt das (und sieht dabei die Probe). Wer das
 * Ergebnis antippt, obwohl es zu den gezeigten Resten passt, erfährt auch das. So lernt das Kind beim zweiten Versuch
 * etwas, ohne dass die Fehlstelle verraten wird.
 */
function binaerFehler(a: AufgabeF, gewaehlt: number | undefined, basis: Pruefung): Pruefung {
  if (basis.richtig || gewaehlt === undefined || a.id !== "bi2-fehler-finden" || !a.zeilen) return basis;
  const zeilen = a.zeilen;
  if (gewaehlt < zeilen.length) {
    const z = zeilen[gewaehlt];
    if (z.quotient * z.divisor + z.rest === z.dividend && z.rest < z.divisor)
      return { ...basis, hinweis: `Zeile ${gewaehlt + 1} stimmt, die Probe geht auf:\n${z.quotient} · ${z.divisor} + ${z.rest} = ${z.dividend}\nSuche weiter.` };
  } else if (gewaehlt === zeilen.length && a.ergebnis === restZiffern(zeilen)) {
    return { ...basis, hinweis: "Das Ergebnis passt zu den Resten der Zeilen, von unten nach oben gelesen. Sieh dir die Zeilen genauer an." };
  }
  return basis;
}

/** Prüft eine Eingabe mit den Regeln des Formats und den Rückmeldungen des Themas (wie die Ansicht) */
export function pruefeAufgabe(a: Aufgabe, e: Eingaben, fehlversuche = 0): Pruefung {
  switch (a.format) {
    case "Z":
      if (a.id === "zc3-braille-bild-zuordnen") return pruefeBrailleBild(a, e.paare ?? {});
      if (a.id === "rg1-drei-bit-pixel") return dreiBitZHinweis(a, e.paare ?? {}, pruefeZ(a, e.paare ?? {}, fehlversuche));
      if (a.id === BRAILLE_NUMMERN_ZUORDNEN) return pruefeBrailleNummernZuordnen(a, e.paare ?? {});
      return grauZHinweis(a, e.paare ?? {}, hexDiagnose(a, e, pruefeZ(a, e.paare ?? {}, fehlversuche)));
    case "E": {
      if (istMehrzeichen(a)) return pruefeMehrzeichen(a, e.folge ?? []);
      if (a.geraet === "raster") return pruefeRasterE(a, e.pixel ?? [], pruefeE(a, e.pixel ?? []));
      if (a.geraet === "lampen") return lampenHinweis(a, e.lampen ?? [], pruefeE(a, e.lampen ?? []));
      if (a.geraet === "farbe") return farbeEHinweis(a, e.farbe ?? [], pruefeE(a, e.farbe ?? []));
      if (a.geraet === "morse") return pruefeE(a, e.morse ?? "");
      if (a.geraet === "braille") {
        const punkte = (e.punkte ?? []) as (0 | 1)[];
        if (a.id === "zc1-braille-nummern-einstellen") return pruefeBrailleNummern(a, punkte);
        if (a.id === "zc3-braille-bitfolge-einstellen") return pruefeBrailleBits(a, punkte);
        return pruefeBrailleE(a, punkte);
      }
      if (a.geraet === "winker") {
        const paar = e.paar ?? [];
        return winkerSendeRueckmeldung(pruefeE(a, paar), a, paar);
      }
      return hexDiagnose(a, e, plusEinsEHinweis(a, e.bits ?? [], pruefeE(a, e.bits ?? [], e.schalterZahl)));
    }
    case "T": {
      const text = e.text ?? "";
      if (a.id === "zc2-winker-lesen") return pruefeWinkerLesen(a, text);
      if (a.id === "zc2-winker-satz") return pruefeWinkerSatz(a, text);
      if (a.id === "zc2-morse-ziffern-lesen") return pruefeMorseZiffern(a, text, pruefeT(a, text));
      if (a.id === "zc2-morse-satz-lesen") return pruefeMorseSatz(a, text, pruefeT(a, text));
      if (a.id === "zc3-morse-dauer") return pruefeMorseDauer(a, text, pruefeT(a, text));
      if (a.id === "zc2-braille-zahlen-lesen") return pruefeBrailleZahl(a, text, pruefeT(a, text));
      if (a.id === "rg1-wie-viele-farben") return farbenZaehlenHinweis(a, text, pruefeT(a, text));
      if (a.id === "rg3-grau-als-hex") return grauHexHinweis(a, text, pruefeT(a, text));
      if (a.eingabe.art === "bitzeilen") return pruefeRasterT(a, text, pruefeT(a, text));
      if (a.id === "bk3-bildgroesse-bits") return pruefeBildT(a, text, pruefeT(a, text));
      return hexDiagnose(a, e, binaerT(a, text, ckTHinweis(a, text, farbeTHinweis(a, text, pruefeT(a, text)))));
    }
    case "F":
      if (a.id === "bk1-zeile-fehler") return pruefeRasterF(a, e.zeile, pruefeF(a, e.zeile));
      if (a.id === "zc2-winker-fehler") return winkerFehlerHinweis(a, e.zeile, pruefeF(a, e.zeile));
      return a.punkte ? pruefeBrailleF(a, e.zeile) : hexDiagnose(a, e, listeFHinweis(a, e.zeile, binaerFehler(a, e.zeile, pruefeF(a, e.zeile))));
    case "S":
      if (a.richtigMehrere) return pruefeSMehrfach(a, e.wahlen);
      return a.id === "zc1-braille-waehlen" ? pruefeBrailleS(a, e.wahl) : farbeSHinweis(a, e.wahl, pruefeS(a, e.wahl));
    case "R": {
      if (a.art === "stellen") return hexDiagnose(a, e, pruefeRStellen(a, e.stellenWerte ?? [], e.stellenSumme ?? ""));
      if (a.art === "farben") {
        const ergebnis = e.farbErgebnis ?? "";
        return farbeRHinweis(a, ergebnis, pruefeRFarben(a, e.farbRechen ?? [], ergebnis));
      }
      return hexDiagnose(a, e, pruefeR(a, e.rechen?.ergebnis ?? "", e.rechen?.zeilenFertig ?? false));
    }
    case "B":
      return pruefeBildB(a, e.luecken ?? [], hexDiagnose(a, e, pruefeBrailleMuster(a, e.luecken ?? [], bereichBHinweis(a, e.luecken ?? [], anzahlBHinweis(a, e.luecken ?? [], pruefeB(a, e.luecken ?? []))))));
    case "O":
      return pruefeO(a, e.reihenfolge);
    case "K":
      return pruefeK(a, e.zellen);
    case "P": {
      const p = pruefeProgramm(a, e.programm ?? "");
      return p.hinweis ? { ...p, hinweis: hexProgrammHinweis(a.id, p.hinweis) } : p;
    }
  }
}
