/**
 * Richtige und falsche Musterantworten je Aufgabe: für den Selbsttest, die Demo-Daten und Server-Tests.
 */
import { istSchwarz, positionVon, tonAn } from "@schule/noten/src/tonhoehe";
import type { Aufgabe, Eingaben } from "./aufgaben";

export function richtigeAntwort(a: Aufgabe): Eingaben {
  switch (a.format) {
    case "S":
      return { wahl: a.richtig };
    case "N":
      return { ton: { ...a.ziel } };
    case "K":
      return { taste: a.ziel };
  }
}

/** Eine falsche Antwort; `variante` wählt unter mehreren (0, 1, 2, …), damit verschiedene Rückmeldungen geprüft werden */
export function falscheAntwort(a: Aufgabe, variante: number): Eingaben {
  switch (a.format) {
    case "S": {
      const falsch = a.optionen.filter((o) => o.id !== a.richtig);
      return { wahl: falsch[variante % falsch.length].id };
    }
    case "N": {
      const pos = positionVon(a.ziel, a.schluessel);
      const versatz = [1, -1, 2, -3, 7, -7][variante % 6];
      // Bei „nur der Name zählt“ wäre eine Oktave richtig: dann eine Stufe daneben
      const v = a.nurName && Math.abs(versatz) === 7 ? 1 : versatz;
      return { ton: tonAn(pos + v, a.schluessel, 0) };
    }
    case "K": {
      const kandidaten = [a.ziel + 2, a.ziel - 2, a.ziel + 1, a.ziel - 1, a.ziel + 12, a.ziel - 12, a.ziel + 5]
        .filter((m) => m >= a.von && m <= a.bis && m !== a.ziel);
      // weiße Tasten zuerst, damit auch die Rückmeldung „Nachbartaste“ vorkommt
      const sortiert = [...kandidaten.filter((m) => !istSchwarz(m)), ...kandidaten.filter((m) => istSchwarz(m))];
      return { taste: sortiert[variante % sortiert.length] };
    }
  }
}
