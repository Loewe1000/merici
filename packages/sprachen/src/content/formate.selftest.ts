/// <reference types="node" />
// Prüfungen der Aufgabenformate Z (Zuordnen und Sortierkörbe), R (Reihenfolge), W (Wortfeld) und C (Kette). Zwei Teile:
//   · `formatBefunde(aufgabe)`: Regeln, die jede echte Aufgabe dieser Formate erfüllen muss (läuft im Selbsttest je Übung, Stufe, Seed).
//   · `pruefeFormate()`: Beispielaufgaben je Format mit Musterantwort (richtig), falschen Antworten (Fehlercode, Hinweis) und
//     gezielten Antworten; läuft einmal je Selbsttest, auch wenn keine Übung das Format nutzt.
import { zuordnungsFehler } from "@schule/kern/src/zuordnen";
import type { Aufgabe, AufgabeAlle, AufgabeC, AufgabeR, AufgabeS, AufgabeW, AufgabeZ } from "./sprache/aufgaben";
import { schrittAlsAufgabe } from "./sprache/kette";
import { falscheAntwort, gezielteAntworten, richtigeAntwort } from "./sprache/antworten";
import { ersterFehler, hinweisNenntFremdeKarte, pruefeAufgabe, pruefeW, richtigeReihen } from "./sprache/pruefen";
import { fehlerArt } from "./sprache/zusammenfassung";
import { spracheInhaltOf } from "./sprache/defs";
import { auswahl, koerbe, reihe, wort, zuordnen, type Kopf } from "./sprache/bau";
import { zufall } from "./sprache/zufall";

export interface FormatBefund {
  regel: string;
  beispiel: string;
  /** nur Warnung (kein Fehler im Selbsttest), z. B. ein Hinweis, den pruefeZ zur Laufzeit ohnehin überspringt */
  warnung?: boolean;
}

const KEBAB = /^[a-z]+(?:-[a-z]+)*$/;
const schlecht = (t: string) => /—| – |"|undefined|NaN|\[object/.test(t);

/** Kommt `wort` als ganzes Wort im Text vor (ohne Rücksicht auf Groß- und Kleinschreibung)? */
const nennt = (text: string, wort: string): boolean =>
  new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${wort.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{M}\\p{N}])`, "iu").test(text);

/**
 * Hinweise und Tipps einer Auswahl oder eines Wortfelds, die die Lösung nennen. Lösungen unter 4 Zeichen zählen nicht, auch nicht
 * solche, die schon im Satz oder Wort zur Aufgabe stehen.
 */
function verraeteneLoesung(a: AufgabeS | AufgabeW): string[] {
  const loesungen = a.format === "W" ? a.loesungen : a.optionen.filter((o) => o.id === a.richtig).map((o) => o.text);
  const reiz = (a.reiz?.text ?? "").replace(/\*\*/g, "");
  const geheim = loesungen.map((l) => l.replace(/\*\*/g, "").trim()).filter((l) => [...l].length >= 4 && !nennt(reiz, l));
  const hinweise = a.format === "W" ? (a.falsch ?? []).map((f) => f.hinweis) : a.optionen.filter((o) => o.id !== a.richtig).map((o) => o.hinweis);
  return [...hinweise, a.hinweis, ...a.tipps].filter((t): t is string => !!t && geheim.some((l) => nennt(t, l)));
}

/** Regeln für Aufgaben der Formate Z, R, W und C; bei W und S außerdem die verratene Lösung */
export function formatBefunde(a: AufgabeAlle): FormatBefund[] {
  const out: FormatBefund[] = [];
  const f = (regel: string, beispiel = "") => out.push({ regel, beispiel });
  const w = (regel: string, beispiel = "") => out.push({ regel, beispiel, warnung: true });
  const falschEintrag = (code: string, hinweis: string) => {
    if (!KEBAB.test(code)) f("Fehlercode nicht in Kebab-Schreibweise ohne Zahlen", code);
    if (!hinweis.trim()) f("gezielter Hinweis leer", code);
    if (schlecht(hinweis)) f("gezielter Hinweis mit Gedankenstrich, geraden Anführungszeichen oder undefined", hinweis);
    if (hinweis.length > 220) f("gezielter Hinweis länger als zwei Sätze (über 220 Zeichen)", hinweis);
  };

  if (a.format === "Z") {
    const lIds = a.links.map((k) => k.id);
    const rIds = a.rechts.map((k) => k.id);
    if ([...a.links, ...a.rechts].some((k) => !k.text.trim())) f("Zuordnen: Karte ohne Text");
    const fremd = (h: string, links: string, rechts: string) => hinweisNenntFremdeKarte(a, h, links, rechts);
    if (a.koerbe) {
      if (a.rechts.length < 2 || a.rechts.length > 4) f("Körbe: nicht 2 bis 4 Körbe", String(a.rechts.length));
      if (a.links.length < 4 || a.links.length > 10) f("Körbe: nicht 4 bis 10 Kärtchen", String(a.links.length));
      if (!lIds.every((l) => rIds.includes(a.loesung[l]))) f("Körbe: Kärtchen ohne gültigen Korb");
      for (const r of rIds) if (!lIds.some((l) => a.loesung[l] === r)) f("Körbe: leerer Korb", a.rechts.find((k) => k.id === r)?.text ?? r);
      const texte = a.links.map((k) => k.text);
      if (new Set(texte).size !== texte.length) f("Körbe: zwei Kärtchen mit gleichem Text", texte.join(" | "));
    } else {
      for (const t of zuordnungsFehler(lIds, rIds, a.loesung)) f(`Zuordnen: ${t}`);
      if (a.links.length < 3 || a.links.length > 6) f("Zuordnen: nicht 3 bis 6 Paare", String(a.links.length));
      if (a.rechts.length < a.links.length || a.rechts.length > a.links.length + 2) f("Zuordnen: Zahl der rechten Karten unpassend", String(a.rechts.length));
      const texte = [...a.links.map((k) => `l:${k.text}`), ...a.rechts.map((k) => `r:${k.text}`)];
      if (new Set(texte).size !== texte.length) f("Zuordnen: zwei Karten einer Seite mit gleichem Text", texte.join(" | "));
      if (a.links.some((k, i) => a.rechts[i]?.id === a.loesung[k.id])) f("Zuordnen: ein Paar steht auf gleicher Höhe");
    }
    for (const fe of a.falsch ?? []) {
      if (!lIds.includes(fe.links) || !rIds.includes(fe.rechts)) f("Zuordnen: falsch-Eintrag mit unbekannter Karte", `${fe.links}/${fe.rechts}`);
      else if (a.loesung[fe.links] === fe.rechts) f("Zuordnen: falsch-Eintrag beschreibt das richtige Paar", fe.links);
      else if (fremd(fe.hinweis, fe.links, fe.rechts)) w("Zuordnen: falsch-Hinweis nennt eine Karte außerhalb seines Paares (wird übersprungen)", fe.hinweis);
      falschEintrag(fe.fehlercode, fe.hinweis);
    }
    for (const [id, h] of Object.entries(a.hinweiseRechts ?? {})) {
      if (!rIds.includes(id)) f("Zuordnen: Hinweis für unbekannte rechte Karte", id);
      if (schlecht(h) || !h.trim()) f("Zuordnen: Hinweis leer oder mit Gedankenstrich", h);
    }
    for (const [id, h] of Object.entries(a.hinweise ?? {})) {
      if (!lIds.includes(id)) f("Zuordnen: Hinweis für unbekannte Karte", id);
      if (schlecht(h) || !h.trim()) f("Zuordnen: Hinweis leer oder mit Gedankenstrich", h);
      const richtig = a.rechts.find((r) => r.id === a.loesung[id])?.text;
      if (richtig && richtig.length >= 3 && h.includes(richtig)) f("Zuordnen: Hinweis nennt die Lösung", `${id}: ${h}`);
    }
  }

  if (a.format === "R") {
    const n = a.teile.length;
    if (n < 3 || n > 9) f("Reihenfolge: nicht 3 bis 9 Kärtchen", String(n));
    if (a.loesung.length !== n || new Set(a.loesung).size !== n || a.loesung.some((i) => i < 0 || i >= n)) f("Reihenfolge: Lösung ist keine Anordnung aller Kärtchen", JSON.stringify(a.loesung));
    if (a.loesung.every((p, i) => p === i)) f("Reihenfolge: Kärtchen stehen schon richtig");
    if (a.teile.some((t) => !t.trim())) f("Reihenfolge: Kärtchen ohne Text");
    const anordnung = (r: readonly number[]) => r.length === n && new Set(r).size === n && r.every((i) => i >= 0 && i < n);
    for (const auch of a.auchRichtig ?? []) {
      if (!anordnung(auch)) f("Reihenfolge: auchRichtig ist keine Anordnung aller Kärtchen", JSON.stringify(auch));
      else if (!pruefeAufgabe(a, { reihe: [...auch] }).richtig) f("Reihenfolge: auchRichtig gilt nicht als richtig", JSON.stringify(auch));
    }
    if (ersterFehler(a.teile, richtigeReihen(a), a.teile.map((_, i) => i)) < 0) f("Reihenfolge: Kärtchen stehen schon richtig (auchRichtig)");
    for (const fe of a.falsch ?? []) {
      if (!anordnung(fe.reihe)) f("Reihenfolge: falsch-Eintrag ist keine vollständige Anordnung", JSON.stringify(fe.reihe));
      else if (ersterFehler(a.teile, richtigeReihen(a), fe.reihe) < 0) f("Reihenfolge: falsch-Eintrag ist eine Lösung");
      falschEintrag(fe.fehlercode, fe.hinweis);
    }
  }

  if (a.format === "W") {
    if (!a.loesungen.length || a.loesungen.some((l) => !l.trim())) f("Wortfeld: keine oder leere Lösung");
    for (const l of a.loesungen) if (!pruefeW(a, l).richtig) f("Wortfeld: Lösung gilt nicht als richtig", l);
    if (a.loesungen.some((l) => [...l].length > 40)) f("Wortfeld: Lösung länger als 40 Zeichen (kein Wortfeld mehr)", a.loesungen[0]);
    for (const fe of a.falsch ?? []) {
      if (pruefeW({ ...a, falsch: undefined }, fe.eingabe).richtig) f("Wortfeld: falsch-Eintrag gilt als richtig", fe.eingabe);
      falschEintrag(fe.fehlercode, fe.hinweis);
    }
  }

  if (a.format === "C") {
    if (a.schritte.length < 2) f("Kette: weniger als zwei Schritte");
    a.schritte.forEach((_, i) => {
      const schritt = schrittAlsAufgabe(a, i);
      // der Satz der Kette steht über jedem Schritt und zählt als „in der Aufgabe“
      const mitReiz = schritt.format !== "Z" && !schritt.reiz && a.reiz ? { ...schritt, reiz: a.reiz } : schritt;
      for (const b of formatBefunde(mitReiz)) out.push({ ...b, regel: `Schritt ${i + 1}: ${b.regel}` });
    });
  }

  if (a.format === "S" || a.format === "W") for (const t of verraeteneLoesung(a)) w("Hinweis oder Tipp nennt die Lösung", t);

  // gezielte Antworten kommen mit ihrem Fehlercode an
  if (a.format !== "S") {
    for (const g of gezielteAntworten(a)) {
      const p = pruefeAufgabe(a, g.antwort);
      const codes = p.fehlercodes ?? [p.fehlercode];
      if (p.richtig || !codes.includes(g.fehlercode)) f("gezielte Rückmeldung kommt nicht an", `erwartet ${g.fehlercode}, bekommen ${p.richtig ? "richtig" : p.fehlercode}`);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Beispielaufgaben

const kopf = (id: string, seed: number): Kopf => ({ id, seed, station: "Test", kompetenz: "test-format", titel: "Test", auftrag: "Test.", tipps: ["a", "b", "c"], erklaerung: "Erklärung." });

function beispielZ(seed: number): AufgabeZ {
  return zuordnen(zufall(seed), kopf("test-z", seed), [
    { links: "the dog", rechts: "der Hund" },
    { links: "the cat", rechts: "die Katze" },
    { links: "the house", rechts: "das Haus" },
    { links: "the tree", rechts: "der Baum" },
  ], { sprache: "en", falsch: [{ links: "the cat", rechts: "der Hund", fehlercode: "tier-verwechselt", hinweis: "Welches Tier miaut?" }] });
}

function beispielKoerbe(seed: number): AufgabeZ {
  return koerbe(zufall(seed), kopf("test-k", seed), ["Nomen", "Verb"], [
    { text: "Haus", korb: "Nomen" }, { text: "laufen", korb: "Verb" }, { text: "Baum", korb: "Nomen" }, { text: "singen", korb: "Verb" },
  ], { sprache: "de", falsch: [{ text: "laufen", korb: "Nomen", fehlercode: "verb-als-nomen", hinweis: "Kannst du „laufen“ in eine andere Zeitform setzen?" }] });
}

function beispielR(seed: number): AufgabeR {
  return reihe(zufall(seed), kopf("test-r", seed), ["Yesterday", "I", "played", "football"], {
    sprache: "en",
    falsch: [{ reihe: ["I", "played", "football", "Yesterday"], fehlercode: "zeit-am-ende", hinweis: "Das geht auch, aber hier steht die Zeitangabe vorn. Sie hat einen Großbuchstaben." }],
  });
}

function beispielW(): AufgabeW {
  return wort(kopf("test-w", 1), "fr", ["l'école"], { falsch: [{ eingabe: "le école", fehlercode: "elision-fehlt", hinweis: "Vor einem Vokal wird le zu l’." }] });
}

function beispielKette(seed: number): AufgabeC {
  const rng = zufall(seed);
  const s1 = auswahl(rng, kopf("s1", seed), "regelmäßig", [{ text: "unregelmäßig", fehlercode: "regel-verkannt" }]);
  const s2 = wort(kopf("s2", seed), "en", ["played"], { falsch: [{ eingabe: "plaied", fehlercode: "y-zu-i", hinweis: "Nach einem Vokal bleibt das y." }] });
  const teil = <T extends { format: string }>(s: T) => {
    const { id: _i, seed: _s, station: _st, kompetenz: _k, ...rest } = s as T & Kopf;
    return rest;
  };
  return { ...kopf("test-c", seed), format: "C", schritte: [teil(s1), teil(s2)] as AufgabeC["schritte"] };
}

export function pruefeFormate(): string[] {
  const fehler: string[] = [];
  const t = (bedingung: boolean, text: string) => {
    if (!bedingung) fehler.push(`Formate: ${text}`);
  };
  const beispiele: Aufgabe[] = [...[1, 2, 3, 4].map(beispielZ), ...[1, 2, 3].map(beispielKoerbe), ...[1, 2, 3, 4].map(beispielR), beispielW(), ...[1, 2].map(beispielKette)];

  for (const a of beispiele) {
    const ort = `${a.id} (Seed ${a.seed})`;
    for (const b of formatBefunde(a)) if (!b.warnung) fehler.push(`Formate: ${ort}: ${b.regel}${b.beispiel ? ` (${b.beispiel})` : ""}`);
    t(pruefeAufgabe(a, richtigeAntwort(a)).richtig, `${ort}: Musterantwort nicht richtig`);
    for (let v = 0; v < 4; v++) {
      const p = pruefeAufgabe(a, falscheAntwort(a, v));
      t(!p.richtig, `${ort}: falsche Antwort Variante ${v} als richtig erkannt`);
      t(!!p.fehlercode && !!p.hinweis, `${ort}: falsche Antwort Variante ${v} ohne Fehlercode oder Hinweis`);
      t(!!fehlerArt(a, p), `${ort}: Fehlercode ${p.fehlercode} ohne Fehlerart`);
      if (p.hinweis && schlecht(p.hinweis)) fehler.push(`Formate: ${ort}: Hinweis mit Gedankenstrich oder geraden Anführungszeichen: ${p.hinweis}`);
    }
  }

  // Z: leer, unvollständig, Inhalt unabhängig von der Reihenfolge
  const z = beispielZ(3);
  const ids = z.links.map((k) => k.id);
  t(pruefeAufgabe(z, {}).fehlercode === "leer", "Z ohne Paare ist „leer“");
  t(pruefeAufgabe(z, { paare: { [ids[0]]: z.loesung[ids[0]] } }).fehlercode === "unvollstaendig", "Z mit einem Paar ist „unvollstaendig“");
  const gemischt = { ...z, links: [...z.links].reverse(), rechts: [...z.rechts].reverse() };
  t(JSON.stringify(spracheInhaltOf(z)) === JSON.stringify(spracheInhaltOf(gemischt)), "Z: Inhalt (contentKey) hängt nicht von der Reihenfolge der Karten ab");

  // R: Stelle des ersten Fehlers, leer, unvollständig
  const r = beispielR(2);
  t(pruefeAufgabe(r, { reihe: [] }).fehlercode === "leer", "R ohne Kärtchen ist „leer“");
  t(pruefeAufgabe(r, { reihe: r.loesung.slice(0, 2) }).fehlercode === "unvollstaendig", "R mit zwei Kärtchen ist „unvollstaendig“");
  const spaet = [...r.loesung];
  [spaet[2], spaet[3]] = [spaet[3], spaet[2]];
  const ps = pruefeAufgabe(r, { reihe: spaet });
  t(ps.fehlercode === "reihenfolge-falsch" && ps.stelle === 2, `R: erster Fehler an der 3. Stelle (${ps.fehlercode}, ${ps.stelle})`);

  // W: Großschreibung, Akzente, Tippfehler, Apostroph
  const w = beispielW();
  t(pruefeW(w, "l’école").richtig, "W: typografischer Apostroph gilt");
  t(pruefeW(w, "  l'école. ").richtig, "W: Leerzeichen und Satzzeichen am Rand zählen nicht");
  t(pruefeW(w, "l'ecole").fehlercode === "akzent-fehlt", `W: fehlender Akzent (${pruefeW(w, "l'ecole").fehlercode})`);
  t(pruefeW(w, "l'ècole").fehlercode === "akzent-falsch", `W: falscher Akzent (${pruefeW(w, "l'ècole").fehlercode})`);
  t(pruefeW(w, "l'écoel").fehlercode === "schreibfehler", `W: Buchstabendreher (${pruefeW(w, "l'écoel").fehlercode})`);
  t(pruefeW(w, "le école").fehlercode === "elision-fehlt", "W: gezielter Fehler geht vor");
  t(pruefeW(w, "").fehlercode === "leer", "W: leer");
  const de = wort(kopf("de", 1), "de", ["Hund"]);
  t(pruefeW(de, "hund").fehlercode === "gross-klein", "W Deutsch: Kleinschreibung eines Nomens wird gemeldet");
  const en = wort(kopf("en", 1), "en", ["dog"]);
  t(pruefeW(en, "Dog").richtig, "W Englisch: Großschreibung zählt nicht");
  const la = wort(kopf("la", 1), "la", ["puella"]);
  t(pruefeW(la, "puellā").richtig, "W Latein: Längenzeichen zählen nicht");
  t(pruefeW(wort(kopf("es", 1), "es", ["niño"]), "nino").fehlercode === "akzent-fehlt", "W Spanisch: ñ ohne Tilde wird gemeldet");

  // verratene Lösung: ganzes Wort in Hinweis oder Tipp, nicht wenn es schon in der Aufgabe steht
  const verraten = (x: AufgabeW) => formatBefunde(x).some((b) => b.warnung && b.regel === "Hinweis oder Tipp nennt die Lösung");
  const haus = wort(kopf("verraten", 1), "de", ["Haus"]);
  t(verraten({ ...haus, tipps: ["Denk an Haus.", "b", "c"] }), "Tipp mit der Lösung wird gemeldet");
  t(!verraten({ ...haus, tipps: ["Denk an Hausboot.", "b", "c"] }), "Lösung als Wortteil zählt nicht");
  t(!verraten({ ...haus, reiz: { art: "text", text: "Das **Haus** ist alt." }, tipps: ["Such Haus.", "b", "c"] }), "Lösung, die in der Aufgabe steht, zählt nicht");

  // Kette: Prüfung je Schritt, Fehlercode mit Schritt
  const k = beispielKette(1);
  const gut = richtigeAntwort(k);
  t(pruefeAufgabe(k, gut).richtig, "Kette: Musterantwort richtig");
  const zweiter = pruefeAufgabe(k, { schritte: [gut.schritte![0], { text: "plaied" }] });
  t(zweiter.schritt === 1 && zweiter.fehlercode === "y-zu-i", `Kette: Fehler im zweiten Schritt (${zweiter.fehlercode})`);
  const art = fehlerArt(k, zweiter);
  t(art?.code === "sprache.test-format.s2-y-zu-i" && art.tag.startsWith("Schritt 2: "), `Kette: Fehlercode und Stichwort nennen den Schritt (${art?.code})`);
  return fehler;
}
