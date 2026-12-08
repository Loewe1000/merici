/**
 * Prüfung der Musik-Aufgaben: reine Funktionen ohne Oberfläche (Browser, Selbsttest und Server nutzen sie).
 * Fehlercodes ohne Zahlen, damit „Häufige Fehler“ gleiche Fehler zusammenfasst.
 */
import { gleich, grundname, istSchwarz, midi, positionVon, tonAusMidi, type Schluessel, type Ton } from "@schule/noten/src/tonhoehe";
import type { Aufgabe, AufgabeK, AufgabeN, AufgabeS, Eingaben, Pruefung } from "./aufgaben";

const OK: Pruefung = { richtig: true };

export function pruefeS(a: AufgabeS, wahl: string | undefined): Pruefung {
  if (!wahl) return { richtig: false, fehlercode: "keine-auswahl", hinweis: "Wähle eine Antwort." };
  if (wahl === a.richtig) return OK;
  const o = a.optionen.find((x) => x.id === wahl);
  if (o?.hinweis) return { richtig: false, fehlercode: o.fehlercode ?? "antwort-falsch", hinweis: o.hinweis };
  return { richtig: false, fehlercode: o?.fehlercode ?? "antwort-falsch", hinweis: a.hinweis ?? "Das stimmt nicht. Schau dir das Bild noch einmal genau an." };
}

/** Stufen zwischen zwei Tönen im Notensystem (positiv = gesetzte Note zu hoch) */
const stufen = (gesetzt: Ton, ziel: Ton, s: Schluessel) => positionVon(gesetzt, s) - positionVon(ziel, s);

/** Kleinster Abstand modulo 7 (−3 bis 3): Entfernung zur nächstgelegenen Lage des gleichen Buchstabenabstands */
const stufenNah = (d: number) => {
  const m = ((d % 7) + 7) % 7;
  return m > 3 ? m - 7 : m;
};

export function pruefeN(a: AufgabeN, ton: Ton | undefined): Pruefung {
  if (!ton) return { richtig: false, fehlercode: "leer", hinweis: "Setze zuerst eine Note ins Notensystem." };
  if (a.nurName ? ton.stamm === a.ziel.stamm && ton.vz === a.ziel.vz : gleich(ton, a.ziel)) return OK;
  // Note an der richtigen Stelle, nur das Vorzeichen stimmt nicht
  const stelleRichtig = ton.stamm === a.ziel.stamm && (a.nurName || ton.oktave === a.ziel.oktave);
  if (stelleRichtig && ton.vz !== a.ziel.vz) {
    const name = grundname(a.ziel.stamm, a.ziel.vz);
    if (ton.vz === 0) {
      return { richtig: false, fehlercode: "vorzeichen-fehlt", hinweis: `Die Note steht an der richtigen Stelle, aber das Vorzeichen fehlt. ${name} braucht ${a.ziel.vz === 1 ? "ein Kreuz" : "ein b"}.` };
    }
    if (a.ziel.vz === 0) {
      return { richtig: false, fehlercode: "vorzeichen-zuviel", hinweis: `Die Note steht an der richtigen Stelle, aber ${name} braucht kein Vorzeichen.` };
    }
    return { richtig: false, fehlercode: "vorzeichen-falsch", hinweis: "Die Note steht an der richtigen Stelle, aber das Vorzeichen stimmt nicht. Die Endung -is heißt Kreuz, -es oder -s heißt b." };
  }
  const roh = stufen(ton, a.ziel, a.schluessel);
  // Zählt nur der Buchstabe, ist jede Oktave richtig: Abstand zur nächstgelegenen richtigen Lage messen.
  const d = a.nurName ? stufenNah(roh) : roh;
  if (!a.nurName && ton.stamm === a.ziel.stamm && ton.vz === a.ziel.vz) {
    return {
      richtig: false,
      fehlercode: "oktave",
      hinweis: `Der Buchstabe stimmt, aber die Note liegt eine Oktave zu ${d > 0 ? "hoch" : "tief"}. Achte auf die Striche am Namen.`,
    };
  }
  if (Math.abs(d) === 1) {
    return {
      richtig: false,
      fehlercode: "eine-stufe",
      hinweis: `Knapp daneben: Deine Note liegt eine Linie oder einen Zwischenraum zu weit ${d > 0 ? "oben" : "unten"}.`,
    };
  }
  if (Math.abs(d) === 2) {
    return {
      richtig: false,
      fehlercode: "zwei-stufen",
      hinweis: `Deine Note liegt zwei Schritte zu weit ${d > 0 ? "oben" : "unten"}. Linie und Zwischenraum wechseln sich ab: Zähle beide mit.`,
    };
  }
  return {
    richtig: false,
    fehlercode: "ton-falsch",
    hinweis: a.hinweis ?? `Das ist eine andere Note. Zähle von einer Note aus, die du sicher kennst, zum Beispiel ${a.schluessel === "bass" ? "f auf der 4. Linie" : "g′ auf der 2. Linie"}.`,
  };
}

/** Lage der weißen Taste an den schwarzen Tasten (für die Nachbartasten-Rückmeldung) */
const TASTEN_LAGE: Record<string, string> = {
  c: "c liegt links neben der Zweiergruppe der schwarzen Tasten.",
  d: "d liegt in der Mitte der Zweiergruppe, zwischen den beiden schwarzen Tasten.",
  e: "e liegt rechts neben der Zweiergruppe der schwarzen Tasten.",
  f: "f liegt links neben der Dreiergruppe der schwarzen Tasten.",
  g: "g liegt in der Dreiergruppe zwischen der 1. und 2. schwarzen Taste.",
  a: "a liegt in der Dreiergruppe zwischen der 2. und 3. schwarzen Taste.",
  h: "h liegt rechts neben der Dreiergruppe der schwarzen Tasten.",
};

export function pruefeK(a: AufgabeK, taste: number | undefined): Pruefung {
  if (taste === undefined) return { richtig: false, fehlercode: "leer", hinweis: "Tippe zuerst auf eine Taste." };
  if (taste === a.ziel) return OK;
  const zielTon = a.zielTon ?? tonAusMidi(a.ziel);
  const zielName = grundname(zielTon.stamm, zielTon.vz);
  if (a.vorgabe?.includes(taste)) {
    return { richtig: false, fehlercode: "schon-vorgegeben", hinweis: "Diese Taste ist schon markiert. Gesucht ist die Taste, die noch fehlt." };
  }
  if (zielTon.vz !== 0) {
    // schwarze (oder durch Vorzeichen verschobene) Taste: Stammton getippt oder in die falsche Richtung verschoben
    const stammTaste = a.ziel - zielTon.vz;
    const richtung = zielTon.vz === 1 ? "rechts" : "links";
    if (taste === stammTaste) {
      return { richtig: false, fehlercode: "vorzeichen-vergessen", hinweis: `Das ist die Taste ${zielTon.stamm}. ${zielTon.vz === 1 ? "Ein Kreuz erhöht" : "Ein b erniedrigt"} sie um einen Halbton: Die gesuchte Taste liegt direkt ${richtung} daneben.` };
    }
    if (taste === stammTaste - zielTon.vz) {
      return { richtig: false, fehlercode: "vorzeichen-richtung", hinweis: `Falsche Richtung. ${zielTon.vz === 1 ? "Ein Kreuz erhöht, die Taste liegt rechts" : "Ein b erniedrigt, die Taste liegt links"} von ${zielTon.stamm}.` };
    }
  }
  if (istSchwarz(taste) && !istSchwarz(a.ziel)) {
    return { richtig: false, fehlercode: "schwarze-taste", hinweis: "Die gesuchte Taste ist weiß. Du hast eine schwarze Taste getippt." };
  }
  if ((taste - a.ziel) % 12 === 0) {
    return {
      richtig: false,
      fehlercode: "oktave",
      hinweis: `Die Taste heißt zwar ${zielName}, liegt aber eine Oktave zu ${taste > a.ziel ? "hoch" : "tief"}. Achte auf die Striche am Namen.`,
    };
  }
  if (Math.abs(taste - a.ziel) <= 2) {
    const lage = istSchwarz(a.ziel) ? "Wo liegt die Zweiergruppe, wo die Dreiergruppe?" : TASTEN_LAGE[zielTon.stamm];
    return {
      richtig: false,
      fehlercode: "nachbartaste",
      hinweis: `Knapp daneben, das ist eine Nachbartaste. Orientiere dich an den schwarzen Tasten: ${lage}`,
    };
  }
  return { richtig: false, fehlercode: "taste-falsch", hinweis: a.hinweis ?? "Das ist eine andere Taste. Bestimme zuerst den Namen der Note, dann suche die Taste." };
}

export function pruefeAufgabe(a: Aufgabe, e: Eingaben): Pruefung {
  switch (a.format) {
    case "S":
      return pruefeS(a, e.wahl);
    case "N":
      return pruefeN(a, e.ton);
    case "K":
      return pruefeK(a, e.taste);
  }
}

/** MIDI-Nummer des Ziels einer Note-setzen-Aufgabe (für Klang und Zusammenfassung) */
export const zielMidi = (a: AufgabeN) => midi(a.ziel);
