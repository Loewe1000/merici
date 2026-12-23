/**
 * Richtige und falsche Musterantworten je Aufgabe: für den Selbsttest, die Demo-Daten und Server-Tests.
 */
import type { AufgabeAlle, Eingaben } from "./aufgaben";
import { schrittAlsAufgabe } from "./kette";
import { ersterFehler, richtigeReihen } from "./pruefen";

export function richtigeAntwort(a: AufgabeAlle): Eingaben {
  switch (a.format) {
    case "C":
      return { schritte: a.schritte.map((_, i) => richtigeAntwort(schrittAlsAufgabe(a, i))) };
    case "S":
      return { wahl: a.richtig };
    case "W":
      return { text: a.loesungen[0] };
    case "R":
      return { reihe: [...a.loesung] };
    case "Z":
      return { paare: { ...a.loesung } };
  }
}

/** Ein Wort sicher falsch machen: eigener Text, der keiner Lösung nahekommt */
const ganzFalsch = ["xyz", "qqqqq", "zzzzzz"];

/** Eine falsche Antwort; `variante` wählt unter mehreren (0, 1, 2, …), damit verschiedene Rückmeldungen geprüft werden */
export function falscheAntwort(a: AufgabeAlle, variante: number): Eingaben {
  switch (a.format) {
    case "C": {
      const n = a.schritte.length;
      const stelle = variante % n;
      const schritte = a.schritte.map((_, i) => {
        const s = schrittAlsAufgabe(a, i);
        return i < stelle ? richtigeAntwort(s) : i === stelle ? falscheAntwort(s, Math.floor(variante / n)) : {};
      });
      return { schritte };
    }
    case "S": {
      const falsch = a.optionen.filter((o) => o.id !== a.richtig);
      return { wahl: falsch[variante % falsch.length].id };
    }
    case "W": {
      // gezielte Fehler zuerst, dann etwas ganz anderes
      const gezielt = a.falsch ?? [];
      if (variante < gezielt.length) return { text: gezielt[variante].eingabe };
      return { text: ganzFalsch[variante % ganzFalsch.length] };
    }
    case "R": {
      // zwei benachbarte Kärtchen der Lösung tauschen; die Stelle wandert mit der Variante (nur verschiedene Texte tauschen)
      const n = a.loesung.length;
      const falsch = (reihe: readonly number[]) => ersterFehler(a.teile, richtigeReihen(a), reihe) >= 0;
      for (let k = 0; k < n - 1; k++) {
        const i = (variante + k) % (n - 1);
        if (a.teile[a.loesung[i]] === a.teile[a.loesung[i + 1]]) continue;
        const reihe = [...a.loesung];
        [reihe[i], reihe[i + 1]] = [reihe[i + 1], reihe[i]];
        if (falsch(reihe)) return { reihe };
      }
      const umgekehrt = [...a.loesung].reverse();
      // mit `auchRichtig` können alle Nachbartausche richtig sein: dann die erste falsche Drehung
      const drehungen = a.loesung.map((_, k) => [...umgekehrt.slice(k), ...umgekehrt.slice(0, k)]);
      return { reihe: drehungen.find(falsch) ?? umgekehrt };
    }
    case "Z": {
      if (a.koerbe) {
        // eine Karte in einen anderen Korb legen
        const ids = a.links.map((k) => k.id);
        const l = ids[variante % ids.length];
        const andere = a.rechts.filter((r) => r.id !== a.loesung[l]);
        return { paare: { ...a.loesung, [l]: andere[Math.floor(variante / ids.length) % andere.length].id } };
      }
      // zwei Paare tauschen: so entstehen immer zwei falsche Paare
      const ids = a.links.map((k) => k.id);
      const i = variante % ids.length;
      const j = (i + 1 + Math.floor(variante / ids.length)) % ids.length;
      const k = i === j ? (i + 1) % ids.length : j;
      const paare = { ...a.loesung };
      [paare[ids[i]], paare[ids[k]]] = [paare[ids[k]], paare[ids[i]]];
      return { paare };
    }
  }
}

/**
 * Antworten, die genau zu einem gezielten Eintrag der Aufgabe gehören, samt dem erwarteten Fehlercode: Der Selbsttest prüft damit,
 * dass die gezielte Rückmeldung wirklich ankommt.
 */
export function gezielteAntworten(a: AufgabeAlle): { antwort: Eingaben; fehlercode: string }[] {
  switch (a.format) {
    case "C":
      return a.schritte.flatMap((_, stelle) => {
        const davor = a.schritte.slice(0, stelle).map((__, i) => richtigeAntwort(schrittAlsAufgabe(a, i)));
        return gezielteAntworten(schrittAlsAufgabe(a, stelle)).map((g) => ({ antwort: { schritte: [...davor, g.antwort] }, fehlercode: g.fehlercode }));
      });
    case "S":
      return a.optionen.filter((o) => o.id !== a.richtig && o.fehlercode).map((o) => ({ antwort: { wahl: o.id }, fehlercode: o.fehlercode! }));
    case "W":
      return (a.falsch ?? []).map((f) => ({ antwort: { text: f.eingabe }, fehlercode: f.fehlercode }));
    case "R":
      return (a.falsch ?? []).map((f) => ({ antwort: { reihe: [...f.reihe] }, fehlercode: f.fehlercode }));
    case "Z":
      return (a.falsch ?? []).map((f) => {
        const paare = { ...a.loesung };
        if (!a.koerbe) {
          const verdraengt = Object.keys(paare).find((l) => paare[l] === f.rechts);
          if (verdraengt) paare[verdraengt] = paare[f.links];
        }
        paare[f.links] = f.rechts;
        return { antwort: { paare }, fehlercode: f.fehlercode };
      });
  }
}
