/**
 * Richtige und falsche Musterantworten je Aufgabe: für den Selbsttest, die Demo-Daten und Server-Tests.
 */
import { istSchwarz, positionVon, tonAn } from "@schule/noten/src/tonhoehe";
import type { AufgabeAlle, Eingaben } from "./aufgaben";
import { schrittAlsAufgabe } from "./kette";

export function richtigeAntwort(a: AufgabeAlle): Eingaben {
  switch (a.format) {
    case "H":
      return { luecken: [...a.halbtoene] };
    case "V":
      return { zeichen: [...a.ziel] };
    case "C":
      return { schritte: a.schritte.map((_, i) => richtigeAntwort(schrittAlsAufgabe(a, i))) };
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
export function falscheAntwort(a: AufgabeAlle, variante: number): Eingaben {
  switch (a.format) {
    case "H": {
      // eine richtige Lücke durch eine andere ersetzen; die Stelle wandert mit der Variante
      const n = a.halbtoene.length;
      const stelle = variante % n;
      const andere = a.toene.map((_, k) => k).slice(0, -1).filter((k) => !a.halbtoene.includes(k));
      const ersatz = andere[Math.floor(variante / n) % andere.length];
      return { luecken: a.halbtoene.map((k, i) => (i === stelle ? ersatz : k)) };
    }
    case "V": {
      // ein Zeichen ändern; Stelle und neues Zeichen wandern mit der Variante
      const stelle = variante % a.toene.length;
      const moegliche = [-1, 0, 1].filter((x) => x !== a.ziel[stelle]);
      const neu = moegliche[Math.floor(variante / a.toene.length) % moegliche.length];
      return { zeichen: a.ziel.map((x, i) => (i === stelle ? neu : x)) };
    }
    case "C": {
      // der Schritt wandert mit der Variante, die Schritte davor stimmen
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
export function gezielteAntworten(a: AufgabeAlle): { antwort: Eingaben; fehlercode: string }[] {
  switch (a.format) {
    case "S":
    case "H":
    case "V":
      return [];
    case "C":
      return a.schritte.flatMap((_, stelle) => {
        const davor = a.schritte.slice(0, stelle).map((__, i) => richtigeAntwort(schrittAlsAufgabe(a, i)));
        return gezielteAntworten(schrittAlsAufgabe(a, stelle)).map((g) => ({ antwort: { schritte: [...davor, g.antwort] }, fehlercode: g.fehlercode }));
      });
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
