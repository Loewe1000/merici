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
      return a.ziele ? { tasten: [...a.ziele] } : { taste: a.ziel };
    case "Z":
      return { paare: { ...a.loesung } };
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
      if (a.ziele) {
        // eine Taste der Folge ersetzen: Stelle wandert mit der Variante, die Ersatztaste liegt nahe und kommt sonst nicht vor
        const stelle = variante % a.ziele.length;
        const ziel = a.ziele[stelle];
        const kandidaten = [ziel + 2, ziel - 2, ziel + 1, ziel - 1, ziel + 5, ziel - 5]
          .filter((m) => m >= a.von && m <= a.bis && !a.ziele!.includes(m));
        const sortiert = [...kandidaten.filter((m) => !istSchwarz(m)), ...kandidaten.filter((m) => istSchwarz(m))];
        const ersatz = sortiert[Math.floor(variante / a.ziele.length) % Math.max(1, sortiert.length)] ?? (ziel === a.von ? a.bis : a.von);
        return { tasten: a.ziele.map((m, i) => (i === stelle ? ersatz : m)) };
      }
      const kandidaten = [a.ziel + 2, a.ziel - 2, a.ziel + 1, a.ziel - 1, a.ziel + 12, a.ziel - 12, a.ziel + 5]
        .filter((m) => m >= a.von && m <= a.bis && m !== a.ziel);
      // weiße Tasten zuerst, damit auch die Rückmeldung „Nachbartaste“ vorkommt
      const sortiert = [...kandidaten.filter((m) => !istSchwarz(m)), ...kandidaten.filter((m) => istSchwarz(m))];
      return { taste: sortiert[variante % sortiert.length] };
    }
    case "Z": {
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
 * Antworten, die genau zu einem `falsch`-Eintrag der Aufgabe gehören, samt dem erwarteten Fehlercode: Der Selbsttest prüft damit,
 * dass die gezielte Rückmeldung wirklich ankommt.
 */
export function gezielteAntworten(a: Aufgabe): { antwort: Eingaben; fehlercode: string }[] {
  switch (a.format) {
    case "S":
      return [];
    case "N":
      return (a.falsch ?? []).map((f) => ({ antwort: { ton: { ...f.ton } }, fehlercode: f.fehlercode }));
    case "K":
      return (a.falsch ?? []).map((f) => {
        if (!a.ziele) return { antwort: { taste: f.taste }, fehlercode: f.fehlercode };
        const stelle = f.schritt ?? Math.max(0, a.ziele.findIndex((z) => z !== f.taste));
        return { antwort: { tasten: a.ziele.map((m, i) => (i === stelle ? f.taste : m)) }, fehlercode: f.fehlercode };
      });
    case "Z":
      return (a.falsch ?? []).map((f) => {
        const paare = { ...a.loesung };
        const verdraengt = Object.keys(paare).find((l) => paare[l] === f.rechts);
        if (verdraengt) paare[verdraengt] = paare[f.links];
        paare[f.links] = f.rechts;
        return { antwort: { paare }, fehlercode: f.fehlercode };
      });
  }
}
