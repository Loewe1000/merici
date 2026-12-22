/**
 * Antworten ohne Oberfläche: die richtige Antwort einer Aufgabe, eine sicher falsche und die Prüfung einer Eingabe. Gebraucht
 * für Tests (jede Aufgabe lösbar, falsche Antwort fällt durch) und für plausible Demo-Protokolle.
 */
import type { Aufgabe, Pruefung } from "./aufgaben";
import { pruefeAufgabe } from "./diagnose";
import { eingabeZellen, stellenSoll } from "./pruefen";
import type { Eingaben } from "./zusammenfassung";
import { zuBasis } from "./zahlen";

const ziffern = (text: string): number[] => text.split("").map(Number);

/** Prüft eine Eingabe mit den Regeln des Formats und den Rückmeldungen des Themas, genau wie die Ansicht (siehe diagnose.ts) */
export function pruefeEingaben(a: Aufgabe, e: Eingaben, fehlversuche = 0): Pruefung {
  return pruefeAufgabe(a, e, fehlversuche);
}

/** Die richtige Antwort, so wie die Ansicht sie sammelt */
export function richtigeAntwort(a: Aufgabe): Eingaben {
  switch (a.format) {
    case "Z":
      return { paare: { ...a.loesung } };
    case "E":
      if (a.geraet === "raster") return { pixel: [...(a.raster?.pixel ?? [])] };
      if (a.geraet === "lampen") return { lampen: (a.zielRgb ?? [0, 0, 0]).map((w) => (w > 0 ? 1 : 0)) };
      if (a.geraet === "farbe") return { farbe: [...(a.zielRgb ?? [0, 0, 0])] };
      if (a.zielPaare) return { folge: a.zielPaare.map((p) => [...p]) };
      if (a.zielZellen) return { folge: a.zielZellen.map((p) => [...p]) };
      if (a.zielCodes) return { folge: [...a.zielCodes] };
      if (a.geraet === "morse") return { morse: a.zielCode ?? "" };
      if (a.geraet === "braille") return { punkte: [...(a.zielPunkte ?? [])] };
      if (a.geraet === "winker") return { paar: [...(a.zielPaar ?? [0, 0])] };
      return {
        bits: ziffern(a.zielBits ?? zuBasis(a.ziel ?? 0, 2, a.stellen ?? 8)),
        ...(a.zahlAbfrage ? { schalterZahl: String(a.ziel) } : {}),
      };
    case "T":
      return { text: a.erwartet[0] };
    case "F":
      return { zeile: a.fehlerIndex };
    case "S":
      return a.richtigMehrere ? { wahlen: [...a.richtigMehrere] } : { wahl: a.richtig };
    case "O":
      return { reihenfolge: [...a.loesung] };
    case "K":
      return { zellen: Object.fromEntries(eingabeZellen(a).map((z) => [z.schluessel, z.erwartet[0]])) };
    case "R": {
      if (a.art === "stellen") return { stellenWerte: stellenSoll(a), stellenSumme: a.summe ? String(a.zahl) : "" };
      if (a.art === "farben") {
        const rgb = a.rgb ?? [0, 0, 0];
        return { farbRechen: rgb.map(() => ({ ergebnis: "", zeilenFertig: true })), farbErgebnis: `#${rgb.map((w) => zuBasis(w, 16, 2)).join("")}` };
      }
      return { rechen: { ergebnis: zuBasis(a.zahl!, a.basis!, a.basis === 16 ? 2 : 0), zeilenFertig: true } };
    }
    case "B":
      return { luecken: [...a.loesung] };
    case "P":
      return { programm: a.loesung };
  }
}

/** Eine Antwort, die garantiert nicht richtig ist (mehrere Versuche, geprüft mit den Regeln des Formats) */
export function falscheAntwort(a: Aufgabe, variante = 0): Eingaben {
  const richtig = richtigeAntwort(a);
  const kandidaten: Eingaben[] = [];
  switch (a.format) {
    case "Z": {
      const ids = a.links.map((k) => k.id);
      for (let i = 0; i < ids.length; i++) {
        const j = (i + 1 + (variante % Math.max(1, ids.length - 1))) % ids.length;
        if (i === j) continue;
        const paare = { ...a.loesung };
        [paare[ids[i]], paare[ids[j]]] = [paare[ids[j]], paare[ids[i]]];
        kandidaten.push({ paare });
      }
      break;
    }
    case "E":
      if (a.zielPaare) kandidaten.push({ folge: a.zielPaare.map((p, i) => (i === variante % a.zielPaare!.length ? [(p[0] + 1) % 8, p[1]] : [...p])) }, { folge: a.zielPaare.map(() => [0, 0]) });
      else if (a.zielZellen) kandidaten.push({ folge: a.zielZellen.map((p, i) => (i === variante % a.zielZellen!.length ? p.map((x, k) => (k === 0 ? 1 - x : x)) : [...p])) });
      else if (a.zielCodes) kandidaten.push({ folge: a.zielCodes.map((c, i) => (i === variante % a.zielCodes!.length ? `${c}.` : c)) });
      else if (a.geraet === "raster") {
        const p = a.raster?.pixel ?? [];
        const stufen = a.raster?.bitProPixel === 2 ? 4 : 2;
        for (let k = 0; k < p.length; k++) kandidaten.push({ pixel: p.map((w, i) => (i === (k + variante * 7) % p.length ? (w + 1) % stufen : w)) });
      } else if (a.geraet === "lampen") {
        const soll = richtig.lampen ?? [0, 0, 0];
        kandidaten.push(...[0, 1, 2].map((k) => ({ lampen: soll.map((x, i) => (i === (k + variante) % 3 ? 1 - x : x)) })), { lampen: [0, 0, 0] }, { lampen: [1, 1, 1] });
      } else if (a.geraet === "farbe") kandidaten.push({ farbe: (a.zielRgb ?? [0, 0, 0]).map((w) => (w + 128) % 256) }, { farbe: [0, 0, 0] }, { farbe: [255, 255, 255] });
      else if (a.geraet === "morse") kandidaten.push({ morse: ".-.-.-" }, { morse: "." });
      else if (a.geraet === "braille") kandidaten.push({ punkte: (a.zielPunkte ?? []).map((p, i) => (i === variante % 6 ? 1 - p : p)) }, { punkte: [1, 1, 1, 1, 1, 1] }, { punkte: [0, 0, 0, 0, 0, 0] });
      else if (a.geraet === "winker") kandidaten.push({ paar: [((a.zielPaar?.[0] ?? 0) + 1 + variante) % 8, a.zielPaar?.[1] ?? 0] }, { paar: [0, 0] }, { paar: [4, 4] });
      else {
        const bits = richtig.bits ?? [];
        for (let i = 0; i < bits.length; i++) {
          const flipped = bits.map((b, k) => (k === (i + variante) % bits.length ? 1 - b : b));
          kandidaten.push({ ...richtig, bits: flipped });
        }
        if (a.zahlAbfrage) kandidaten.push({ ...richtig, schalterZahl: String((a.ziel ?? 0) + 1) });
      }
      break;
    case "T":
      kandidaten.push({ text: (a.erwartet[0] + "X").slice(0, 20) }, { text: "?" }, { text: a.erwartet[0].split("").reverse().join("") });
      kandidaten.push({ text: a.erwartet[0].slice(0, -1) + (a.erwartet[0].endsWith("0") ? "1" : "0") });
      break;
    case "F":
      kandidaten.push({ zeile: (a.fehlerIndex + 1 + variante) % ((a.zeilen?.length ?? a.tokens?.length ?? 2) + (a.art === "sequenz" ? 0 : 1)) }, { zeile: a.fehlerIndex === 0 ? 1 : 0 });
      break;
    case "S":
      if (a.richtigMehrere) {
        const soll = [...a.richtigMehrere];
        const falsche = a.optionen.map((o) => o.id).filter((id) => !soll.includes(id));
        // zu wenig: eine richtige fehlt; zu viel: eine falsche kommt dazu; gemischt; nur falsche
        kandidaten.push({ wahlen: soll.filter((_, i) => i !== variante % soll.length) });
        if (falsche.length) {
          kandidaten.push({ wahlen: [...soll, falsche[variante % falsche.length]] });
          kandidaten.push({ wahlen: [...soll.slice(1), falsche[variante % falsche.length]] });
          kandidaten.push({ wahlen: [falsche[variante % falsche.length]] });
        }
      } else for (const o of a.optionen) if (o.id !== a.richtig) kandidaten.push({ wahl: o.id });
      break;
    case "O": {
      // zwei Nachbarn vertauscht, die Reihe umgekehrt, die Karten wie angezeigt
      const l = [...a.loesung];
      const i = variante % Math.max(1, l.length - 1);
      kandidaten.push({ reihenfolge: l.map((id, k) => (k === i ? l[i + 1] : k === i + 1 ? l[i] : id)) }, { reihenfolge: [...l].reverse() }, { reihenfolge: a.karten.map((k) => k.id) });
      break;
    }
    case "K": {
      const zellen = richtig.zellen ?? {};
      const schluessel = Object.keys(zellen);
      kandidaten.push(
        { zellen: { ...zellen, [schluessel[variante % schluessel.length]]: "§§" } },
        { zellen: Object.fromEntries(schluessel.map((k) => [k, "§§"])) },
      );
      break;
    }
    case "R":
      if (a.art === "stellen") {
        const werte = [...(richtig.stellenWerte ?? [])];
        kandidaten.push({ ...richtig, stellenWerte: werte.map((w, i) => (i === variante % werte.length ? w + "9" : w)) }, { ...richtig, stellenWerte: werte.map(() => "7") });
      } else if (a.art === "farben") kandidaten.push({ ...richtig, farbErgebnis: "#000000" }, { ...richtig, farbErgebnis: "#FFFFFF" });
      else kandidaten.push({ rechen: { ergebnis: "Q", zeilenFertig: true } }, { rechen: { ergebnis: (richtig.rechen?.ergebnis ?? "") + "1", zeilenFertig: true } });
      break;
    case "B": {
      const luecken = richtig.luecken ?? [];
      for (let i = 0; i < luecken.length; i++) {
        const stelle = (i + variante) % luecken.length;
        const anderes = a.wortliste.find((w) => w !== luecken[stelle]);
        if (anderes) kandidaten.push({ luecken: luecken.map((w, k) => (k === stelle ? anderes : w)) });
      }
      break;
    }
    case "P":
      // das Gerüst ohne den Kern der Lösung, mit einer Zeile mehr: Das unveränderte Gerüst ist noch keine Antwort
      kandidaten.push({ programm: `${a.starter.trimEnd()}\nprobe = 1\n` }, { programm: a.starter });
      break;
  }
  const falsch = kandidaten.filter((k) => !pruefeEingaben(a, k).richtig);
  // ein Programm, das läuft und nicht ans Ziel kommt: Was gar nicht läuft, zählt nicht als Versuch
  const gefunden = falsch.find((k) => !pruefeEingaben(a, k).laeuftNicht) ?? falsch[0];
  if (!gefunden) throw new Error(`Keine falsche Antwort gefunden: ${a.id}`);
  return gefunden;
}

