/**
 * Prüfung der Musik-Aufgaben: reine Funktionen ohne Oberfläche (Browser, Selbsttest und Server nutzen sie).
 * Fehlercodes ohne Zahlen, damit „Häufige Fehler“ gleiche Fehler zusammenfasst.
 */
import { gleich, istSchwarz, midi, positionVon, tonAusMidi, tonName, type Schluessel, type Ton } from "@schule/noten/src/tonhoehe";
import { DUR_SCHRITTE } from "@schule/noten/src/tonleiter";
import { pruefeZuordnung } from "@schule/kern/src/zuordnen";
import type { AufgabeAlle, AufgabeC, AufgabeH, AufgabeK, AufgabeN, AufgabeS, AufgabeV, AufgabeZ, Eingaben, PaarStand, Pruefung } from "./aufgaben";
import { schrittAlsAufgabe } from "./kette";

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
  // gezielte Rückmeldung der Aufgabe vor den allgemeinen Regeln
  const gezielt = a.falsch?.find((f) => (a.nurName ? f.ton.stamm === ton.stamm && f.ton.vz === ton.vz : gleich(f.ton, ton)));
  if (gezielt) return { richtig: false, fehlercode: gezielt.fehlercode, hinweis: gezielt.hinweis };
  // eine feste Note im System noch einmal gesetzt
  if (a.gegeben?.some((g) => gleich(g, ton))) {
    return { richtig: false, fehlercode: "schon-gegeben", hinweis: "Diese Note steht schon im System. Gesucht ist die Note, die noch fehlt." };
  }
  // Note an der richtigen Stelle, nur das Vorzeichen stimmt nicht
  const stelleRichtig = ton.stamm === a.ziel.stamm && (a.nurName || ton.oktave === a.ziel.oktave);
  // Die Rückmeldungen nennen nie das gesuchte Zeichen, nur den fehlenden Denkschritt
  if (stelleRichtig && ton.vz !== a.ziel.vz) {
    const stimmt = a.nurName ? "Der Buchstabe stimmt" : "Die Stelle stimmt";
    if (ton.vz === 0) {
      return { richtig: false, fehlercode: "vorzeichen-fehlt", hinweis: `${stimmt}. Prüfe, ob der Name ein Vorzeichen verlangt.` };
    }
    if (a.ziel.vz === 0) {
      return { richtig: false, fehlercode: "vorzeichen-zuviel", hinweis: `${stimmt}, aber das Vorzeichen passt nicht. Prüfe, ob der Name überhaupt ein Vorzeichen verlangt.` };
    }
    return { richtig: false, fehlercode: "vorzeichen-falsch", hinweis: `${stimmt}, aber das Vorzeichen passt nicht. Prüfe, welches Zeichen die Endung des Namens verlangt.` };
  }
  const roh = stufen(ton, a.ziel, a.schluessel);
  // Zählt nur der Buchstabe, ist jede Oktave richtig: Abstand zur nächstgelegenen richtigen Lage messen.
  const d = a.nurName ? stufenNah(roh) : roh;
  if (!a.nurName && ton.stamm === a.ziel.stamm && ton.vz === a.ziel.vz) {
    return {
      richtig: false,
      fehlercode: "oktave",
      hinweis: "Der Buchstabe stimmt, aber die Oktave nicht. Achte auf die Striche am Namen: Sie zeigen, in welcher Oktave die Note steht.",
    };
  }
  if (Math.abs(d) === 1) {
    return {
      richtig: false,
      fehlercode: "eine-stufe",
      hinweis: "Deine Note steht auf einer anderen Linie oder in einem anderen Zwischenraum. Zähle noch einmal von einer Note aus, die du sicher kennst.",
    };
  }
  if (Math.abs(d) === 2) {
    return {
      richtig: false,
      fehlercode: "zwei-stufen",
      hinweis: "Deine Note steht an einer anderen Stelle. Linie und Zwischenraum wechseln sich ab: Zähle beide mit.",
    };
  }
  return {
    richtig: false,
    fehlercode: "ton-falsch",
    hinweis: a.hinweis ?? `Das ist eine andere Note. Zähle von einer Note aus, die du sicher kennst, zum Beispiel ${ankerNote(a.schluessel, a.ziel)}.`,
  };
}

/** Bekannte Note zum Abzählen; nie die gesuchte selbst (sonst stünde die Lösung im Hinweis) */
const ANKER: Record<Schluessel, readonly { ton: Ton; text: string }[]> = {
  violin: [
    { ton: { stamm: "g", oktave: 4, vz: 0 }, text: "g′ auf der 2. Linie" },
    { ton: { stamm: "h", oktave: 4, vz: 0 }, text: "h′ auf der 3. Linie" },
  ],
  bass: [
    { ton: { stamm: "f", oktave: 3, vz: 0 }, text: "f auf der 4. Linie" },
    { ton: { stamm: "d", oktave: 3, vz: 0 }, text: "d auf der 3. Linie" },
  ],
};
const ankerNote = (s: Schluessel, ziel: Ton) => (ANKER[s].find((x) => x.ton.stamm !== ziel.stamm || x.ton.oktave !== ziel.oktave) ?? ANKER[s][0]).text;

/** Prüfung einer einzelnen Taste gegen ein Ziel (Einzelaufgabe oder eine Stelle der Folge) */
function pruefeTaste(a: AufgabeK, taste: number, ziel: number, zielTon: Ton | undefined, schritt?: number, kurz = false): Pruefung {
  if (taste === ziel) return OK;
  const gezielt = a.falsch?.find((f) => f.taste === taste && (f.schritt === undefined || f.schritt === schritt));
  if (gezielt) return { richtig: false, fehlercode: gezielt.fehlercode, hinweis: gezielt.hinweis };
  const ton = zielTon ?? tonAusMidi(ziel);
  if (a.vorgabe?.includes(taste)) {
    return { richtig: false, fehlercode: "schon-vorgegeben", hinweis: "Diese Taste ist schon markiert. Gesucht ist die Taste, die noch fehlt." };
  }
  // Die Rückmeldungen beschreiben die getippte Taste und den fehlenden Denkschritt, nie die gesuchte Taste, ihre Lage oder Farbe
  if (ton.vz !== 0) {
    // schwarze (oder durch Vorzeichen verschobene) Taste: Stammton getippt oder in die falsche Richtung verschoben
    const stammTaste = ziel - ton.vz;
    if (taste === stammTaste) {
      return { richtig: false, fehlercode: "vorzeichen-vergessen", hinweis: "Du hast die Taste ohne Vorzeichen getippt. Überlege, wohin das Vorzeichen den Ton verschiebt." };
    }
    if (taste === stammTaste - ton.vz) {
      return { richtig: false, fehlercode: "vorzeichen-richtung", hinweis: "Prüfe die Richtung: Erhöht oder erniedrigt das Vorzeichen den Ton? Und liegen höhere Töne links oder rechts?" };
    }
  }
  if (istSchwarz(taste) && !istSchwarz(ziel)) {
    return { richtig: false, fehlercode: "schwarze-taste", hinweis: "Du hast eine schwarze Taste getippt. Prüfe, ob der Name ein Vorzeichen hat." };
  }
  if ((taste - ziel) % 12 === 0) {
    return {
      richtig: false,
      fehlercode: "oktave",
      hinweis: a.reiz?.art === "noten" ? "Der Buchstabe stimmt, aber die Oktave nicht. Prüfe, wie hoch die Note im System steht." : "Der Buchstabe stimmt, aber die Oktave nicht. Achte auf die Striche am Namen.",
    };
  }
  if (Math.abs(taste - ziel) <= 2) {
    const fehlercode = "nachbartaste";
    if (kurz) return { richtig: false, fehlercode, hinweis: "Orientiere dich an den Zweier- und Dreiergruppen der schwarzen Tasten." };
    return { richtig: false, fehlercode, hinweis: "Das ist eine andere Taste. Suche die Zweier- und Dreiergruppen der schwarzen Tasten und zähle von dort aus ab." };
  }
  return { richtig: false, fehlercode: "taste-falsch", hinweis: a.hinweis ?? "Das ist eine andere Taste. Bestimme zuerst den Namen der Note, dann suche die Taste." };
}

const zaehlwort = (i: number) => `${i + 1}.`;

/**
 * Folge tippen: geprüft wird bis zur ersten falschen Taste. Die Rückmeldung nennt die Stelle (`stelle`), die richtigen
 * Tasten davor bleiben unberührt. Eine Taste, die an anderer Stelle der Folge richtig wäre, und die falsche Richtung haben eigene Codes.
 */
export function pruefeFolge(a: AufgabeK, tasten: readonly number[] | undefined): Pruefung {
  const ziele = a.ziele ?? [a.ziel];
  if (!tasten || tasten.length === 0) return { richtig: false, fehlercode: "leer", hinweis: "Tippe zuerst die Tasten." };
  const i = tasten.findIndex((t, k) => t !== ziele[k]);
  if (i < 0 && tasten.length === ziele.length) return OK;
  if (i < 0 && tasten.length < ziele.length) {
    return { richtig: false, fehlercode: "unvollstaendig", hinweis: `Tippe alle ${ziele.length} Tasten, bevor du prüfst.` };
  }
  const stelle = i < 0 ? ziele.length : i;
  if (stelle >= ziele.length) {
    return { richtig: false, fehlercode: "zu-viele-tasten", hinweis: `Es sind genau ${ziele.length} Tasten. Lösche die letzte.`, stelle };
  }
  const taste = tasten[stelle];
  const wo = zaehlwort(stelle);
  const gezielt = a.falsch?.find((f) => f.taste === taste && (f.schritt === undefined || f.schritt === stelle));
  if (gezielt) return { richtig: false, fehlercode: gezielt.fehlercode, hinweis: `Die ${wo} Taste stimmt nicht. ${gezielt.hinweis}`, stelle };
  if (stelle > 0) {
    const soll = Math.sign(ziele[stelle] - ziele[stelle - 1]);
    const ist = Math.sign(taste - tasten[stelle - 1]);
    if (soll !== 0 && ist !== soll) {
      return {
        richtig: false,
        fehlercode: "folge-richtung",
        hinweis: `Die ${wo} Taste stimmt nicht. Prüfe, ob die Folge von der ${zaehlwort(stelle - 1)} Taste aus aufwärts oder abwärts geht.`,
        stelle,
      };
    }
  }
  if (ziele.some((z, k) => k !== stelle && z === taste)) {
    return { richtig: false, fehlercode: "folge-reihenfolge", hinweis: `Die ${wo} Taste stimmt nicht: Diese Taste kommt erst an anderer Stelle dran. ${stelle > 0 ? `Welche Taste folgt auf die ${zaehlwort(stelle - 1)} Taste?` : "Welche Taste steht am Anfang?"}`, stelle };
  }
  const p = pruefeTaste(a, taste, ziele[stelle], a.zielToene?.[stelle], stelle, true);
  return { ...p, hinweis: `Die ${wo} Taste stimmt nicht. ${p.hinweis ?? ""}`.trim(), stelle };
}

export function pruefeK(a: AufgabeK, taste: number | undefined, tasten?: readonly number[]): Pruefung {
  if (a.ziele) return pruefeFolge(a, tasten);
  if (taste === undefined) return { richtig: false, fehlercode: "leer", hinweis: "Tippe zuerst auf eine Taste." };
  return pruefeTaste(a, taste, a.ziel, a.zielTon);
}

/** Kurze Kartentexte, die zugleich gewöhnliche Wörter sind („des“ Namens, „es“ regnet): im Hinweis nicht als Karte gezählt */
const KURZ_GEWOEHNLICH = new Set(["des", "es", "das", "der", "die", "ein"]);

/** Ganzes Wort (nicht Teil eines längeren Wortes) */
const alsWort = (text: string, flags: string) => {
  const esc = text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^\\p{L}\\p{N}])${esc}(?=$|[^\\p{L}\\p{N}])`, flags);
};

/**
 * Steht der Kartentext als ganzes Wort im Hinweis? Lange Texte ohne Rücksicht auf Groß- und Kleinschreibung, kurze (2 bis 3 Zeichen,
 * z. B. pp, fis) nur genau so geschrieben; einzelne Buchstaben und gewöhnliche Wörter zählen nicht.
 */
function nenntKarte(hinweis: string, text: string): boolean {
  const t = text.trim();
  if (t.length < 2 || KURZ_GEWOEHNLICH.has(t.toLowerCase())) return false;
  return alsWort(t, t.length <= 3 ? "u" : "iu").test(hinweis);
}

/**
 * Nennt der Hinweis zum Paar (links, rechts) eine Karte, die nicht zu diesem Paar gehört? Dann verriete er die Lösung: den
 * richtigen Partner der linken Karte oder den Partner einer anderen Zeile. Erlaubt sind nur die beiden Karten des Paares; ihre
 * Texte werden vorher aus dem Hinweis genommen (sonst zählte „Viertelnote“ in „punktierte Viertelnote“ als fremde Karte).
 */
export function hinweisNenntFremdeKarte(a: AufgabeZ, hinweis: string, links: string, rechts: string): boolean {
  let rest = hinweis;
  for (const k of [...a.links, ...a.rechts]) {
    if ((k.id === links || k.id === rechts) && k.text.trim().length >= 2) rest = rest.replace(new RegExp(alsWort(k.text.trim(), "giu").source, "giu"), "$1 ");
  }
  return [...a.links.filter((k) => k.id !== links), ...a.rechts.filter((k) => k.id !== rechts)].some((k) => nenntKarte(rest, k.text));
}

/**
 * Zuordnen: Erst wenn alle linken Karten ein Paar haben, wird geprüft. Je falschem Paar steht ein Hinweis da, in dieser Reihenfolge:
 * der gezielte `falsch`-Eintrag der Fehlpaarung, der Hinweis der gewählten rechten Karte (`hinweiseRechts`), der Hinweis der linken
 * Karte (`hinweise`), sonst ein allgemeiner Satz ohne Lösung. Ein Hinweis, der eine Karte außerhalb des Paares nennt, wird
 * übersprungen (er verriete den Partner einer anderen Zeile).
 */
export function pruefeZ(a: AufgabeZ, paare: Readonly<Record<string, string>> | undefined): Pruefung {
  const gewaehlt = paare ?? {};
  if (Object.keys(gewaehlt).length === 0) return { richtig: false, fehlercode: "leer", hinweis: "Ordne zuerst die Karten zu." };
  const e = pruefeZuordnung(a.links.map((k) => k.id), a.loesung, gewaehlt);
  if (!e.vollstaendig) return { richtig: false, fehlercode: "unvollstaendig", hinweis: "Ordne zuerst alle Karten zu." };
  if (e.richtig) return OK;
  const karte = (id: string) => a.links.find((k) => k.id === id);
  const rechtsKarte = (id: string) => a.rechts.find((k) => k.id === id);
  const stand: PaarStand[] = e.stand.map((s) => {
    if (s.richtig) return { links: s.links, richtig: true };
    const rechts = gewaehlt[s.links];
    const sauber = (h: string | undefined): h is string => !!h && !hinweisNenntFremdeKarte(a, h, s.links, rechts);
    const gezielt = a.falsch?.find((f) => f.links === s.links && f.rechts === rechts);
    if (gezielt && sauber(gezielt.hinweis)) return { links: s.links, richtig: false, fehlercode: gezielt.fehlercode, hinweis: gezielt.hinweis };
    const kandidaten = [a.hinweiseRechts?.[rechts], a.hinweise?.[s.links]];
    return {
      links: s.links,
      richtig: false,
      fehlercode: gezielt?.fehlercode ?? "paar-falsch",
      hinweis: kandidaten.find(sauber) ?? `„${karte(s.links)?.text ?? ""}“ gehört nicht zu „${rechtsKarte(rechts)?.text ?? ""}“. Lies beide Karten noch einmal genau.`,
    };
  });
  const falsche = stand.filter((s) => !s.richtig);
  const n = falsche.length;
  const erster = falsche[0];
  return {
    richtig: false,
    fehlercode: erster.fehlercode,
    fehlercodes: falsche.map((s) => s.fehlercode ?? "paar-falsch"),
    hinweis: n === 1 ? erster.hinweis : `${n} von ${a.links.length} Paaren passen nicht. ${erster.hinweis}`,
    paare: stand,
  };
}

// ---------------------------------------------------------------- H: Halbtonschritte markieren

const ZAHLWORT = ["keine", "eine", "zwei", "drei", "vier", "fünf"] as const;

/** Lücken, in denen die Stammtöne der Reihe wirklich einen Halbton auseinanderliegen (e–f, h–c) */
function stammHalbtonLuecken(toene: readonly Ton[]): number[] {
  const luecken: number[] = [];
  for (let k = 0; k < toene.length - 1; k++) if (midi({ ...toene[k + 1], vz: 0 }) - midi({ ...toene[k], vz: 0 }) === 1) luecken.push(k);
  return luecken;
}

/**
 * Halbtonschritte markieren: Es müssen genau so viele Lücken markiert sein, wie die Lösung hat. Die Rückmeldung nennt die erste
 * falsch markierte Stelle („zwischen Ton 5 und 6“) und verweist auf den Bauplan, nie auf die richtige Stelle. Wer die Lücken
 * markiert, in denen die Stammtöne der Reihe wirklich einen Halbton auseinanderliegen (e–f, h–c), statt dem Bauplan zu folgen,
 * bekommt einen eigenen Fehlercode.
 */
export function pruefeH(a: AufgabeH, luecken: readonly number[] | undefined): Pruefung {
  const n = a.halbtoene.length;
  const m = [...new Set(luecken ?? [])].sort((x, y) => x - y);
  if (m.length === 0) return { richtig: false, fehlercode: "leer", hinweis: "Tippe zuerst auf die Stellen zwischen den Noten." };
  if (m.length < n) return { richtig: false, fehlercode: "unvollstaendig", hinweis: `Markiere ${ZAHLWORT[n] ?? n} Stellen, bevor du prüfst.` };
  if (m.length > n) return { richtig: false, fehlercode: "zu-viele-markiert", hinweis: `Es sind genau ${ZAHLWORT[n] ?? n} Stellen. Nimm eine Markierung wieder weg.` };
  if (m.every((k, i) => k === a.halbtoene[i])) return OK;
  const falsch = m.filter((k) => !a.halbtoene.includes(k));
  const stelle = `zwischen Ton ${falsch[0] + 1} und ${falsch[0] + 2}`;
  const stamm = stammHalbtonLuecken(a.toene);
  if (falsch.every((k) => stamm.includes(k))) {
    return { richtig: false, fehlercode: "stammton-halbtoene", hinweis: `Die Halbtonschritte stehen in jeder Dur-Tonleiter an festen Stellen, nicht dort, wo zufällig e und f oder h und c stehen. Prüfe die Markierung ${stelle}.` };
  }
  return { richtig: false, fehlercode: "halbton-stelle-falsch", hinweis: a.hinweis ?? `Die Markierung ${stelle} passt nicht zu den Halbtonschritten der Dur-Tonleiter. Prüfe sie noch einmal.` };
}

// ---------------------------------------------------------------- V: Vorzeichen setzen

/**
 * Vorzeichen setzen: Die Reihe wird als Ganzes geprüft. Die Rückmeldung nennt den ersten Schritt von Ton zu Ton, der nicht zum
 * Bauplan passt, und verweist auf die Klaviatur; sie sagt nie, ob dort ein Halbton oder ein Ganzton hingehört, und nie, welcher
 * Ton ein Zeichen braucht. Passen alle Schritte, aber nicht der Grundton (z. B. h statt b), hat das einen eigenen Fehlercode.
 */
export function pruefeV(a: AufgabeV, zeichen: readonly number[] | undefined): Pruefung {
  if (!zeichen) return { richtig: false, fehlercode: "leer", hinweis: "Tippe zuerst auf die Noten, die ein Zeichen brauchen." };
  const z = a.toene.map((_, i) => zeichen[i] ?? 0);
  if (z.every((x, i) => x === a.ziel[i])) return OK;
  const hoehe = (i: number) => midi({ ...a.toene[i], vz: z[i] as -1 | 0 | 1 });
  const name = (i: number) => tonName({ ...a.toene[i], vz: z[i] as -1 | 0 | 1 });
  let j = -1;
  for (let k = 0; k < a.toene.length - 1 && j < 0; k++) if (hoehe(k + 1) - hoehe(k) !== DUR_SCHRITTE[k]) j = k;
  if (j < 0) {
    return {
      richtig: false,
      fehlercode: "grundton-vorzeichen-falsch",
      hinweis: "Die Schritte passen, aber der Grundton gehört nicht so zur Tonart. Lies den Namen der Tonart noch einmal.",
    };
  }
  const schuldig = [j, j + 1].find((i) => z[i] !== a.ziel[i]) ?? z.findIndex((x, i) => x !== a.ziel[i]);
  const fehlercode = z[schuldig] === 0 ? "vorzeichen-fehlt" : a.ziel[schuldig] === 0 ? "vorzeichen-zuviel" : "vorzeichen-falsch";
  return { richtig: false, fehlercode, hinweis: a.hinweis ?? `Der Schritt von ${name(j)} zu ${name(j + 1)} passt nicht zur Dur-Tonleiter. Prüfe ihn an der Klaviatur.` };
}

// ---------------------------------------------------------------- C: Kette

/** Prüfung eines Schritts (0 = erster) mit seiner eigenen Eingabe; `schritt` nennt den Schritt */
export function pruefeSchritt(a: AufgabeC, i: number, e: Eingaben | undefined): Pruefung {
  const p = pruefeAufgabe(schrittAlsAufgabe(a, i), e ?? {});
  return p.richtig ? p : { ...p, schritt: i };
}

/** Kette: richtig nur, wenn alle Schritte stimmen; sonst die Prüfung des ersten Schritts, der nicht stimmt (mit `schritt`) */
export function pruefeKette(a: AufgabeC, schritte: readonly (Eingaben | undefined)[] | undefined): Pruefung {
  for (let i = 0; i < a.schritte.length; i++) {
    const p = pruefeSchritt(a, i, schritte?.[i]);
    if (!p.richtig) return p;
  }
  return OK;
}

export function pruefeAufgabe(a: AufgabeAlle, e: Eingaben): Pruefung {
  switch (a.format) {
    case "S":
      return pruefeS(a, e.wahl);
    case "N":
      return pruefeN(a, e.ton);
    case "K":
      return pruefeK(a, e.taste, e.tasten);
    case "Z":
      return pruefeZ(a, e.paare);
    case "H":
      return pruefeH(a, e.luecken);
    case "V":
      return pruefeV(a, e.zeichen);
    case "C":
      return pruefeKette(a, e.schritte);
  }
}

/** MIDI-Nummer des Ziels einer Note-setzen-Aufgabe (für Klang und Zusammenfassung) */
export const zielMidi = (a: AufgabeN) => midi(a.ziel);
