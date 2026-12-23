/**
 * Bauhilfen für die Generatoren der Kapitel: Auswahl mit gemischten Optionen, Zuordnen und Sortierkörbe, Reihenfolge, Wortfeld.
 * Alle Hilfen sind deterministisch (Zufall aus dem Seed) und legen die ids so an, dass sie nichts über die Lösung verraten.
 */
import type { Anzeige, AufgabeR, AufgabeS, AufgabeW, AufgabeZ, Basis, FalschPaar, FalschReihe, Karte, Option, Schritt, Sprache } from "./aufgaben";
import type { Zufall } from "./zufall";

export { satzText } from "./satz";

/** Gemeinsame Felder jeder Aufgabe eines Eintrags */
export type Kopf = Pick<Basis, "id" | "seed" | "station" | "kompetenz" | "titel" | "auftrag" | "tipps" | "erklaerung" | "info" | "regel">;

/** Eine Option im Entwurf: Text, bei Ablenkern mit Fehlercode und Hinweis (nennt nie die Lösung) */
export interface OptionEntwurf {
  text: string;
  fehlercode?: string;
  hinweis?: string;
}

/**
 * Auswahl (S): die richtige Option und die Ablenker gemischt, ids „o1“, „o2“ … nach der gezeigten Reihenfolge.
 * Doppelte Optionstexte sind ein Fehler (der Selbsttest meldet sie).
 */
export function auswahl(rng: Zufall, kopf: Kopf, richtig: string, ablenker: readonly OptionEntwurf[], extra: Pick<AufgabeS, "reiz" | "hinweis"> = {}): AufgabeS {
  const alle: (OptionEntwurf & { r: boolean })[] = [{ text: richtig, r: true }, ...ablenker.map((a) => ({ ...a, r: false }))];
  const gemischt = rng.mischen(alle);
  const optionen: Option[] = gemischt.map((o, i) => ({
    id: `o${i + 1}`,
    text: o.text,
    ...(o.r ? {} : { ...(o.fehlercode ? { fehlercode: o.fehlercode } : {}), ...(o.hinweis ? { hinweis: o.hinweis } : {}) }),
  }));
  const r = gemischt.findIndex((o) => o.r);
  return { ...kopf, format: "S", ...extra, optionen, richtig: optionen[r].id };
}

export interface PaarEntwurf {
  links: string;
  rechts: string;
}

/** Angaben je Kartentext → je Karten-id (unbekannter Text ist ein Fehler) */
function jeKarte(wo: string, karten: readonly Karte[], jeText: Readonly<Record<string, string>>): Record<string, string> {
  return Object.fromEntries(Object.entries(jeText).map(([text, wert]) => {
    const k = karten.find((x) => x.text === text);
    if (!k) throw new Error(`${wo}: unbekannte Karte „${text}“`);
    return [k.id, wert];
  }));
}

/**
 * Zuordnen (Z): linke Karten in der gegebenen Reihenfolge, rechte gemischt (nie auf gleicher Höhe wie ihr Paar). ids sind Positionen
 * („a1“, „b1“). `falsch` nennt Paare über die Texte (links, rechts), nicht über ids. `hinweise`: linker Kartentext → Hinweis, wenn
 * ihr Paar falsch ist. `reiz`: Satz zur Aufgabe.
 */
export function zuordnen(
  rng: Zufall,
  kopf: Kopf,
  paare: readonly PaarEntwurf[],
  extra: { sprache?: Sprache; reiz?: Anzeige; koepfe?: readonly [string, string]; falsch?: readonly { links: string; rechts: string; fehlercode: string; hinweis: string }[]; hinweise?: Readonly<Record<string, string>>; hinweis?: string } = {},
): AufgabeZ {
  const n = paare.length;
  let reihe = rng.mischen(paare.map((_, i) => i));
  for (let v = 0; v < 40 && reihe.some((p, i) => p === i); v++) reihe = rng.mischen(paare.map((_, i) => i));
  if (reihe.some((p, i) => p === i)) reihe = [...reihe.slice(1), reihe[0]];
  const links: Karte[] = paare.map((p, i) => ({ id: `a${i + 1}`, text: p.links, ...(extra.sprache ? { sprache: extra.sprache } : {}) }));
  const rechts: Karte[] = reihe.map((p, i) => ({ id: `b${i + 1}`, text: paare[p].rechts }));
  const loesung: Record<string, string> = {};
  reihe.forEach((p, i) => { loesung[links[p].id] = rechts[i].id; });
  if (Object.keys(loesung).length !== n) throw new Error("zuordnen: Lösung unvollständig");
  const falsch: FalschPaar[] = (extra.falsch ?? []).flatMap((f) => {
    const l = links.find((k) => k.text === f.links);
    const r = rechts.find((k) => k.text === f.rechts);
    return l && r && loesung[l.id] !== r.id ? [{ links: l.id, rechts: r.id, fehlercode: f.fehlercode, hinweis: f.hinweis }] : [];
  });
  const hinweise = extra.hinweise ? jeKarte("zuordnen", links, extra.hinweise) : undefined;
  return {
    ...kopf, format: "Z", links, rechts, loesung,
    ...(extra.reiz ? { reiz: extra.reiz } : {}),
    ...(hinweise ? { hinweise } : {}),
    ...(extra.koepfe ? { koepfe: extra.koepfe } : {}),
    ...(falsch.length ? { falsch } : {}),
    ...(extra.hinweis ? { hinweis: extra.hinweis } : {}),
  };
}

/**
 * Sortierkörbe (Z mit `koerbe`): `karten` sind (Text, Korbname); die Körbe stehen in der gegebenen Reihenfolge, die Kärtchen gemischt.
 * `hinweiseKorb`: Hinweis, wenn ein Kärtchen falsch in diesem Korb liegt (Korbname → Text; spricht nur über diesen Korb).
 * `falsch`: gezielte Rückmeldung für ein bestimmtes Kärtchen im falschen Korb (Kärtchentext, Korbname).
 * `hinweise`: Kärtchentext → Hinweis, wenn es falsch liegt und weder `falsch` noch `hinweiseKorb` passt. `reiz`: Satz zur Aufgabe.
 */
export function koerbe(
  rng: Zufall,
  kopf: Kopf,
  koerbeNamen: readonly string[],
  karten: readonly { text: string; korb: string }[],
  extra: { sprache?: Sprache; reiz?: Anzeige; hinweise?: Readonly<Record<string, string>>; hinweiseKorb?: Readonly<Record<string, string>>; falsch?: readonly { text: string; korb: string; fehlercode: string; hinweis: string }[]; hinweis?: string } = {},
): AufgabeZ {
  const rechts: Karte[] = koerbeNamen.map((k, i) => ({ id: `b${i + 1}`, text: k }));
  const gemischt = rng.mischen(karten);
  const links: Karte[] = gemischt.map((k, i) => ({ id: `a${i + 1}`, text: k.text, ...(extra.sprache ? { sprache: extra.sprache } : {}) }));
  const korbId = (name: string) => {
    const r = rechts.find((k) => k.text === name);
    if (!r) throw new Error(`koerbe: unbekannter Korb „${name}“`);
    return r.id;
  };
  const loesung: Record<string, string> = {};
  gemischt.forEach((k, i) => { loesung[links[i].id] = korbId(k.korb); });
  const falsch: FalschPaar[] = (extra.falsch ?? []).flatMap((f) => {
    const l = links.find((k) => k.text === f.text);
    const r = rechts.find((k) => k.text === f.korb);
    return l && r && loesung[l.id] !== r.id ? [{ links: l.id, rechts: r.id, fehlercode: f.fehlercode, hinweis: f.hinweis }] : [];
  });
  const hinweiseRechts = extra.hinweiseKorb ? Object.fromEntries(Object.entries(extra.hinweiseKorb).map(([name, text]) => [korbId(name), text])) : undefined;
  const hinweise = extra.hinweise ? jeKarte("koerbe", links, extra.hinweise) : undefined;
  return {
    ...kopf, format: "Z", koerbe: true, links, rechts, loesung,
    ...(extra.reiz ? { reiz: extra.reiz } : {}),
    ...(hinweise ? { hinweise } : {}),
    ...(falsch.length ? { falsch } : {}),
    ...(hinweiseRechts ? { hinweiseRechts } : {}),
    ...(extra.hinweis ? { hinweis: extra.hinweis } : {}),
  };
}

/**
 * Reihenfolge (R): `satz` sind die Kärtchen in der richtigen Reihenfolge; gezeigt werden sie gemischt (nie schon richtig).
 * `falsch` nennt typische falsche Reihenfolgen als Liste der Kärtchentexte. `auchRichtig`: weitere richtige Reihenfolgen, ebenso als
 * Texte; die gezeigte Mischung ist keine davon.
 */
export function reihe(
  rng: Zufall,
  kopf: Kopf,
  satz: readonly string[],
  extra: { sprache?: Sprache; richtung?: string; reiz?: AufgabeR["reiz"]; falsch?: readonly { reihe: readonly string[]; fehlercode: string; hinweis: string }[]; auchRichtig?: readonly (readonly string[])[]; hinweis?: string } = {},
): AufgabeR {
  if (new Set(satz).size !== satz.length) throw new Error("reihe: Kärtchen mit gleichem Text");
  const schluessel = (r: readonly string[]) => JSON.stringify(r);
  const richtige = new Set([schluessel(satz)]);
  const weitere = (extra.auchRichtig ?? []).filter((r) => {
    if (r.length !== satz.length || new Set(r).size !== r.length || r.some((t) => !satz.includes(t))) throw new Error(`reihe: auchRichtig nutzt nicht genau die Kärtchen (${r.join(" | ")})`);
    if (richtige.has(schluessel(r))) return false;
    richtige.add(schluessel(r));
    return true;
  });
  const schonRichtig = (o: readonly number[]) => richtige.has(schluessel(o.map((p) => satz[p])));
  let ordnung = rng.mischen(satz.map((_, i) => i));
  for (let v = 0; v < 40 && schonRichtig(ordnung); v++) ordnung = rng.mischen(satz.map((_, i) => i));
  for (let v = 0; v < satz.length && schonRichtig(ordnung); v++) ordnung = [...ordnung.slice(1), ordnung[0]];
  if (schonRichtig(ordnung)) ordnung = [ordnung[1], ordnung[0], ...ordnung.slice(2)];
  if (schonRichtig(ordnung)) throw new Error("reihe: keine falsche Mischung möglich");
  const teile = ordnung.map((p) => satz[p]);
  const idx = (text: string) => teile.indexOf(text);
  const loesung = satz.map(idx);
  const falsch: FalschReihe[] = (extra.falsch ?? []).filter((f) => f.reihe.length === satz.length && !richtige.has(schluessel(f.reihe))).map((f) => ({ reihe: f.reihe.map(idx), fehlercode: f.fehlercode, hinweis: f.hinweis }));
  return {
    ...kopf, format: "R", teile, loesung,
    ...(weitere.length ? { auchRichtig: weitere.map((r) => r.map(idx)) } : {}),
    richtung: extra.richtung ?? "Satzanfang → Satzende",
    ...(extra.sprache ? { sprache: extra.sprache } : {}),
    ...(extra.reiz ? { reiz: extra.reiz } : {}),
    ...(falsch.length ? { falsch } : {}),
    ...(extra.hinweis ? { hinweis: extra.hinweis } : {}),
  };
}

/** Wortfeld (W) */
export function wort(kopf: Kopf, sprache: Sprache, loesungen: readonly string[], extra: Partial<Pick<AufgabeW, "reiz" | "gross" | "ohneAkzente" | "vor" | "nach" | "falsch" | "hinweis">> = {}): AufgabeW {
  return { ...kopf, format: "W", sprache, loesungen: [...loesungen], ...extra };
}

/**
 * Eine Aufgabe S, W oder R (aus auswahl, wort, reihe) als Schritt einer Kette: Kennung, Seed, Kapitel, Info und Regel fallen weg
 * (sie gehören der Kette). `extra` überschreibt Überschrift (`titel`) und Frage (`auftrag`) des Schritts.
 *   { ...kopf, format: "C", schritte: [schritt(auswahl(…), { titel: "Kasus" }), schritt(wort(…))] }
 */
export function schritt(a: AufgabeS | AufgabeW | AufgabeR, extra: Partial<Pick<Basis, "titel" | "auftrag">> = {}): Schritt {
  const { id: _id, seed: _seed, station: _station, kompetenz: _kompetenz, info: _info, regel: _regel, ...rest } = a;
  return { ...rest, ...extra } as Schritt;
}

/** Tipps als Tripel (der Typ verlangt genau drei) */
export const drei = (a: string, b: string, c: string): readonly [string, string, string] => [a, b, c];
