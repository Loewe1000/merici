/**
 * Gemeinsame Hilfen der Dreiklang-Kapitel (jg7-3 „Dreiklänge“ und jg7-4 „Hauptdreiklänge und Kadenz“): Namen und Texte,
 * Anzeigen, Lage im Notensystem, Kandidatenlisten für Ablenker. Die Logik selbst (Aufbau, Ablenker-Regeln, Mengen) steht in
 * packages/noten/src/akkord.ts. Diese Datei nennt keine Übungs-id.
 */
import { grundname, midi, positionVon, type Schluessel, type Ton, type Vorzeichen } from "@schule/noten/src/tonhoehe";
import {
  MENGE_3,
  ablenkerPool,
  akkordName,
  akkordSymbol,
  dreiklang,
  dreiklangLage,
  dreiklangOderNichts,
  gegenart,
  namenAblenker,
  symbolAblenker,
  type Art,
  type DreiklangId,
  type DreiklangStufe,
  type Grundton,
  type Stellung,
} from "@schule/noten/src/akkord";
import type { Anzeige, Option } from "../aufgaben";
import type { Zufall } from "../zufall";

export type Falsch = Omit<Option, "id">;

export const nm = (t: Pick<Ton, "stamm" | "vz">) => grundname(t.stamm, t.vz);
export const gross = (s: string) => s[0].toUpperCase() + s.slice(1);
export const dk = (stamm: Ton["stamm"], vz: Vorzeichen, art: Art): DreiklangId => ({ grundton: { stamm, vz }, art });
export const dkName = (d: DreiklangId) => akkordName(d.grundton, d.art);
export const dkSymbol = (d: DreiklangId) => akkordSymbol(d.grundton, d.art);
export const dkToene = (d: DreiklangId, oktave = 4) => dreiklang(d.grundton, d.art, oktave);
export const tonListe = (toene: readonly Pick<Ton, "stamm" | "vz">[]) => toene.map(nm).join(", ");
export const dkListe = (d: DreiklangId) => tonListe(dkToene(d));
export const artWort = (a: Art) => (a === "dur" ? "Dur" : "Moll");
export const terzWort = (halbtoene: number) => (halbtoene === 4 ? "große Terz" : "kleine Terz");
export const halbtoeneVon = (a: Ton, b: Ton) => midi(b) - midi(a);
/** Zahl und Wort: „1 Halbton“, „4 Halbtöne“ */
export const halbtoeneText = (n: number) => `${n} ${n === 1 ? "Halbton" : "Halbtöne"}`;
export const liste = (xs: readonly string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} und ${xs[xs.length - 1]}`);

/** Tonhöhenklassen eines Dreiklangs, sortiert (für „nie dieselben Tasten“) */
export const tastenVon = (d: DreiklangId): string => {
  const t = dreiklangOderNichts(d.grundton, d.art);
  return t ? t.map((x) => ((midi(x) % 12) + 12) % 12).sort((a, b) => a - b).join(",") : "";
};

/** Satz für die Erklärung bei Dreiklängen auf b oder h (dort liegt die Verwechslung); nennt beide Dreiklänge derselben Art */
export function bSatz(d: DreiklangId): string {
  if (d.grundton.stamm !== "h") return "";
  const mitB = dreiklangOderNichts({ stamm: "h", vz: -1 }, d.art);
  const mitH = dreiklangOderNichts({ stamm: "h", vz: 0 }, d.art);
  if (!mitB || !mitH) return "";
  return ` Das deutsche b ist das erniedrigte h: ${akkordName({ stamm: "h", vz: -1 }, d.art)} besteht aus ${tonListe(mitB)}, ${akkordName({ stamm: "h", vz: 0 }, d.art)} aus ${tonListe(mitH)}.`;
}

export const akkordAnzeige = (toene: readonly Ton[], schluessel: Schluessel, name?: string): Anzeige => ({
  art: "akkord",
  schluessel,
  toene: toene.map((t) => ({ ...t })),
  ...(name ? { name } : {}),
});

/** Lage ohne mehr als eine Hilfslinie (Position −2 bis 10), damit nichts zu hoch oder zu tief zu lesen ist */
export const lageLesbar = (toene: readonly Ton[], schluessel: Schluessel) => {
  const pos = toene.map((t) => positionVon(t, schluessel));
  return Math.max(...pos) <= 10 && Math.min(...pos) >= -2;
};

/** Eine zufällige Lage für einen Dreiklang aus der Menge: erster mit lesbarer Lage in zufälliger Reihenfolge */
export function waehleMitLage(z: Zufall, menge: readonly DreiklangId[], schluessel: Schluessel, stellung: Stellung = 0): { dk: DreiklangId; toene: Ton[] } {
  for (const d of z.mischen(menge)) {
    const toene = dreiklangLage(d.grundton, d.art, stellung, schluessel);
    if (toene && lageLesbar(toene, schluessel)) return { dk: d, toene };
  }
  throw new Error("Keine Lage im Notensystem gefunden");
}

/** Eng gefasster Ausschnitt der Klaviatur um die Töne (weiße Tasten als Ränder), damit die Klaviatur in die Spalte passt */
export function tastenFenster(z: Zufall, midis: readonly number[]): { von: number; bis: number } {
  const weiss = (m: number) => ![1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
  let von = Math.min(...midis) - z.int(1, 2);
  while (!weiss(von)) von--;
  let bis = Math.max(...midis) + z.int(1, 2);
  while (!weiss(bis)) bis++;
  return { von, bis };
}

/**
 * Ausschnitt der Klaviatur für „fehlende Taste“: rechts und links der Töne liegen zufällig 1 bis 5 weiße Tasten (zusammen höchstens 7).
 * So verrät der Abstand der gesuchten Taste zum Rand nicht, wo sie liegt (bei tastenFenster läge eine fehlende Quinte immer
 * genau 2 Tasten vor dem rechten Rand).
 */
export function tastenFensterFrei(z: Zufall, midis: readonly number[]): { von: number; bis: number } {
  const weiss = (m: number) => ![1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
  const rechts = z.int(1, 5);
  const links = z.int(1, Math.min(5, 7 - rechts));
  let von = Math.min(...midis);
  for (let n = 0; n < links; ) if (weiss(--von)) n++;
  let bis = Math.max(...midis);
  for (let n = 0; n < rechts; ) if (weiss(++bis)) n++;
  return { von, bis };
}

/* ---------------------------------------------------------------------------------------------------------------
 * Kandidatenlisten für Ablenker
 * ------------------------------------------------------------------------------------------------------------- */

export interface DkKandidat {
  grundton: Grundton;
  art: Art;
  code: string;
  hinweis: string;
}

/**
 * Ablenker aus Dreiklangnamen: die ersten möglichen Kandidaten der Reihe nach. Ein Kandidat entfällt, wenn sein Name nicht im Pool
 * der Stufe liegt, er ein Doppelvorzeichen bräuchte oder dieselben Tasten wie die Lösung oder ein schon gewählter Ablenker hat.
 */
export function moeglicheDreiklaenge(loesung: DreiklangId, stufe: DreiklangStufe, kandidaten: readonly (DkKandidat | undefined)[], symbol = false): (DkKandidat & { text: string })[] {
  const pool = ablenkerPool(stufe, loesung);
  const belegt = new Set<string>([tastenVon(loesung)]);
  const texte = new Set<string>();
  const gewaehlt: (DkKandidat & { text: string })[] = [];
  for (const k of kandidaten) {
    if (!k) continue;
    const d: DreiklangId = { grundton: k.grundton, art: k.art };
    if (!pool.includes(dkName(d)) || !dreiklangOderNichts(k.grundton, k.art)) continue;
    const t = tastenVon(d);
    const text = symbol ? dkSymbol(d) : dkName(d);
    if (belegt.has(t) || texte.has(text)) continue;
    belegt.add(t);
    texte.add(text);
    gewaehlt.push({ ...k, text });
  }
  return gewaehlt;
}

export function ersteDreiklaenge(loesung: DreiklangId, stufe: DreiklangStufe, kandidaten: readonly (DkKandidat | undefined)[], anzahl = 3, symbol = false): Falsch[] {
  return moeglicheDreiklaenge(loesung, stufe, kandidaten, symbol)
    .slice(0, anzahl)
    .map((k) => ({ text: k.text, hinweis: k.hinweis, fehlercode: k.code }));
}

/** Wie ersteDreiklaenge, aber ausgewogen gewählt (Lösung nicht die „Mitte“ der Optionen) */
export function ausgewaehlteDreiklaenge(z: Zufall, loesung: DreiklangId, stufe: DreiklangStufe, kandidaten: readonly (DkKandidat | undefined)[], symbol = false): Falsch[] {
  const alle = moeglicheDreiklaenge(loesung, stufe, kandidaten, symbol);
  return ausgewogen(z, loesung, alle, merkmaleVon).map((k) => ({ text: k.text, hinweis: k.hinweis, fehlercode: k.code }));
}

/** Ablenker aus fertigen Texten: die ersten, die von der Lösung und voneinander verschieden sind */
export function ersteTexte(loesungText: string, kandidaten: readonly (Falsch | undefined)[], anzahl = 3): Falsch[] {
  const gesehen = new Set<string>([loesungText]);
  const gewaehlt: Falsch[] = [];
  for (const k of kandidaten) {
    if (!k || gewaehlt.length >= anzahl || gesehen.has(k.text)) continue;
    gesehen.add(k.text);
    gewaehlt.push(k);
  }
  return gewaehlt;
}

/** Zahl der Tonarten-Vorzeichen eines Tons in lesbarer Form („mit Kreuz“, „mit b“, „ohne Vorzeichen“) */
export const vorzeichenWort = (vz: Vorzeichen) => (vz === 1 ? "ein Kreuz" : vz === -1 ? "ein b" : "kein Vorzeichen");


/* ---------------------------------------------------------------------------------------------------------------
 * Ausgewogene Auswahl der Ablenker (Regel 4: die Lösung darf nicht die „Mitte“ der Optionen sein)
 * ------------------------------------------------------------------------------------------------------------- */

/**
 * Wählt `anzahl` Ablenker aus einer nach Rang geordneten Liste so, dass die Lösung weder die einzige Option mit den meisten
 * Gemeinsamkeiten ist noch in einem Merkmal allein dasteht, während die drei anderen gleich sind. Merkmale sind Texte der
 * Form „art:dur“. Unter den gültigen Dreiergruppen mit kleiner Rangsumme entscheidet der Zufall (deterministisch je Seed).
 */
/** Prüft eine fertige Optionsmenge nach den Regeln von `ausgewogen` */
export function ausgewogenOk<T, L>(loesung: L, falsche: readonly T[], merkmale: (x: T | L) => string[]): boolean {
  const gemeinsam = (a: string[], b: string[]) => a.filter((m) => b.includes(m)).length;
  const m = [merkmale(loesung), ...falsche.map(merkmale)];
  const sim = m.map((a, i) => m.reduce((s, b, j) => (i === j ? s : s + gemeinsam(a, b)), 0));
  if (sim[0] > Math.max(...sim.slice(1))) return false;
  // Pflichtmerkmale („!…“) der Lösung müssen auch bei einem Ablenker vorkommen (etwa die Endung -is)
  for (const p of m[0].filter((x) => x.startsWith("!"))) if (!m.slice(1).some((a) => a.includes(p))) return false;
  const arten = new Set(m[0].map((x) => x.split(":")[0]));
  for (const art of arten) {
    const werte = m.map((a) => a.find((x) => x.startsWith(`${art}:`)));
    const rest = werte.slice(1);
    if (!rest.includes(werte[0]) && rest.every((w) => w === rest[0])) return false;
  }
  return true;
}

export function ausgewogen<T, L>(z: Zufall, loesung: L, kandidaten: readonly T[], merkmale: (x: T | L) => string[], anzahl = 3, zusatz?: (gruppe: T[]) => boolean): T[] {
  if (kandidaten.length <= anzahl) return [...kandidaten];
  return ausgewogenOderNichts(z, loesung, kandidaten, merkmale, anzahl, zusatz) ?? kandidaten.slice(0, anzahl);
}

/** Wie ausgewogen, aber undefined statt eines Rückfalls, wenn keine Gruppe alle Regeln (und `zusatz`) erfüllt */
export function ausgewogenOderNichts<T, L>(z: Zufall, loesung: L, kandidaten: readonly T[], merkmale: (x: T | L) => string[], anzahl = 3, zusatz?: (gruppe: T[]) => boolean): T[] | undefined {
  const gruppen: number[][] = [];
  const bau = (start: number, so: number[]) => {
    if (so.length === anzahl) return void gruppen.push([...so]);
    for (let i = start; i < kandidaten.length; i++) bau(i + 1, [...so, i]);
  };
  bau(0, []);
  const gueltig = (g: number[]) => ausgewogenOk(loesung, g.map((i) => kandidaten[i]), merkmale) && (!zusatz || zusatz(g.map((i) => kandidaten[i])));
  const gut = gruppen.filter(gueltig);
  if (!gut.length) return undefined;
  const rang = (g: number[]) => g.reduce((s, i) => s + i, 0);
  const kleinste = Math.min(...gut.map(rang));
  const nah = gut.filter((g) => rang(g) <= kleinste + 4);
  return z.pick(nah).map((i) => kandidaten[i]);
}

export type Fassung = "noten" | "tonliste" | "tasten";
const FASSUNG_WORT: Record<Fassung, { untenDat: string; untenGen: string; untenAkk: string; mitteDat: string; untenNom: string; mitteNom: string }> = {
  noten: { untenDat: "der untersten Note", untenGen: "der untersten Note", untenAkk: "die unterste Note", mitteDat: "der mittleren Note", untenNom: "die unterste Note", mitteNom: "die mittlere Note" },
  tonliste: { untenDat: "dem ersten Ton der Liste", untenGen: "des ersten Tons der Liste", untenAkk: "den ersten Ton der Liste", mitteDat: "dem zweiten Ton der Liste", untenNom: "der erste Ton", mitteNom: "der zweite Ton" },
  tasten: { untenDat: "der tiefsten markierten Taste", untenGen: "der tiefsten markierten Taste", untenAkk: "die tiefste markierte Taste", mitteDat: "der mittleren markierten Taste", untenNom: "die tiefste markierte Taste", mitteNom: "die mittlere markierte Taste" },
};

/** Merkmale für die ausgewogene Auswahl. `v` ist die sichtbare Form: Grundtonname mit Endung (fis, es, as) oder ein Buchstabe (auch b) */
export const merkmaleVon = (d: DreiklangId) => [`s:${d.grundton.stamm}`, `a:${d.art}`, `v:${nm(d.grundton).length > 1}`];

interface NameKand extends DreiklangId {
  code: string;
}

/** Namen der Dreiklänge, die für die Lösung als Ablenker in Frage kommen (Rangfolge aus akkord.ts, danach Füller aus dem Pool) */
function nameKandidaten(z: Zufall, loesung: DreiklangId, stufe: DreiklangStufe, vorrang: readonly NameKand[]): NameKand[] {
  const pool = ablenkerPool(stufe, loesung);
  const belegt = new Set<string>([tastenVon(loesung), ...vorrang.map(tastenVon)]);
  const fueller: NameKand[] = [];
  for (const d of z.mischen(MENGE_3)) {
    if (!pool.includes(dkName(d)) || belegt.has(tastenVon(d))) continue;
    belegt.add(tastenVon(d));
    const gleichStamm = d.grundton.stamm === loesung.grundton.stamm;
    const code = gleichStamm ? (d.grundton.vz === loesung.grundton.vz ? "dur-moll-vertauscht" : "grundton-vorzeichen-falsch") : "grundton-buchstabe-daneben";
    fueller.push({ grundton: d.grundton, art: d.art, code });
  }
  return [...vorrang, ...fueller];
}

/** Hinweis zu einer gewählten Namensoption: nennt, was an genau dieser Wahl nicht passt, ohne die Lösung zu verraten */
function namenHinweis(a: NameKand, _loesung: DreiklangId, fassung: Fassung, stellung: Stellung): string {
  const w = FASSUNG_WORT[fassung];
  const name = dkName(a);
  const g = nm(a.grundton);
  const terz = a.art === "dur" ? 4 : 3;
  switch (a.code) {
    case "dur-moll-vertauscht":
    case "vorzeichen-uebersehen": {
      const vz = a.code === "vorzeichen-uebersehen" ? (fassung === "tasten" ? ", und achte auf Weiß und Schwarz" : ", und achte auf die Vorzeichen") : "";
      return stellung > 0
        ? `Bei ${name} müssten es ${terz} Halbtöne vom Grundton zur Terz sein. Ordne die Töne zuerst zum Terzturm und zähle dann nach${vz}.`
        : `Bei ${name} liegen ${terz} Halbtöne zwischen Grundton und Terz. Zähle zwischen ${w.untenDat} und ${w.mitteDat} nach${vz}.`;
    }
    case "b-h-verwechselt":
      return `${name} steht auf ${g}, und im Deutschen liegt b einen Halbton unter h. Prüfe, welcher der beiden Töne hier der Grundton ist.`;
    case "grundton-falsch":
      return `${g} ist hier der ${fassung === "tonliste" ? "zweite Ton" : fassung === "tasten" ? "mittlere Ton" : "mittlere Ton"}, nicht der unterste im Terzturm. Prüfe, wo der Turm beginnt.`;
    case "tiefster-ton-als-grundton":
      return `${g} ist der tiefste Ton im Bild, aber nicht automatisch der Grundton. Ordne die drei Töne zu einem Turm aus Terzen und prüfe, welcher unten steht.`;
    case "grundton-vorzeichen-falsch":
      if (stellung > 0) return `${name} hat einen Grundton ${a.grundton.vz === 0 ? "ohne" : "mit"} Vorzeichen. Ordne die Töne zum Terzturm und prüfe, ob der Grundton wirklich ${a.grundton.vz === 0 ? "keins" : "eins"} hat.`;
      if (fassung === "tasten") {
        return a.grundton.vz === 0
          ? `${name} hat einen Grundton ohne Vorzeichen. Prüfe, ob ${w.untenNom} wirklich weiß ist.`
          : `${name} hat einen Grundton mit Vorzeichen. Prüfe, ob ${w.untenNom} wirklich schwarz ist.`;
      }
      return a.grundton.vz === 0
        ? `${name} hat einen Grundton ohne Vorzeichen. Prüfe, ob vor ${w.untenDat} wirklich keins steht.`
        : `${name} hat einen Grundton mit Vorzeichen. Prüfe, ob vor ${w.untenDat} wirklich eins steht.`;
    default:
      if (stellung > 0) return `${name} hat den Grundton ${g}. Ordne die Töne zum Terzturm und prüfe den Buchstaben des Grundtons.`;
      return `${name} beginnt auf ${g}, aber ${w.untenNom} heißt anders. Lies ${fassung === "tonliste" ? "ihn" : "sie"} noch einmal genau ab.`;
  }
}

/** Mindestens ein Ablenker hat denselben Grundton und die andere Art, damit auch Dur oder Moll geprüft wird (nicht nur der Grundton) */
function mitGegenart<T extends NameKand>(z: Zufall, loesung: DreiklangId, gewaehlt: T[], kand: readonly T[], merkmale: (d: DreiklangId) => string[] = merkmaleVon): T[] {
  const gleichGrund = (k: DreiklangId) => k.grundton.stamm === loesung.grundton.stamm && k.grundton.vz === loesung.grundton.vz;
  if (gewaehlt.some(gleichGrund)) return gewaehlt;
  const dazu = kand.find((k) => gleichGrund(k) && k.art !== loesung.art);
  if (!dazu) return gewaehlt;
  // Ersetzen nur dort, wo die Auswahl ausgewogen bleibt (sonst stünde die Lösung z. B. als einzige mit Endung da)
  const stellen = gewaehlt.map((_, i) => i).filter((i) => ausgewogenOk(loesung, gewaehlt.map((g, j) => (j === i ? dazu : g)), merkmale));
  if (!stellen.length) return gewaehlt;
  const aus = [...gewaehlt];
  aus[z.pick(stellen)] = dazu;
  return aus;
}

/**
 * Zwilling ausgleichen: Steht der Dur/Moll-Zwilling der Lösung unter den Ablenkern (C-Dur neben c-Moll), sollen die zwei übrigen
 * Ablenker ebenfalls ein Zwillingspaar sein. Sonst wäre die Lösung schon daran zu erkennen, dass sie im einzigen Paar steht.
 */
export function zwillingAusgleich<T extends DreiklangId>(z: Zufall, loesung: DreiklangId, gewaehlt: T[], kand: readonly T[], merkmale: (d: DreiklangId) => string[] = merkmaleVon): T[] {
  const gleich = (a: DreiklangId, b: DreiklangId) => a.grundton.stamm === b.grundton.stamm && a.grundton.vz === b.grundton.vz;
  const ti = gewaehlt.findIndex((g) => gleich(g, loesung));
  if (ti < 0 || gewaehlt.length !== 3) return gewaehlt;
  const rest = [0, 1, 2].filter((i) => i !== ti);
  if (gleich(gewaehlt[rest[0]], gewaehlt[rest[1]])) return gewaehlt;
  const frei = (c: T, ohne: readonly T[]) => !gleich(c, loesung) && !ohne.some((g) => g === c || (gleich(g, c) && g.art === c.art));
  const versuche: T[][] = [];
  for (const [bleibt, weg] of [[rest[0], rest[1]], [rest[1], rest[0]]]) {
    const b = gewaehlt[bleibt];
    for (const c of kand) {
      if (!gleich(c, b) || c.art === b.art || !frei(c, gewaehlt)) continue;
      versuche.push(gewaehlt.map((g, j) => (j === weg ? c : g)));
    }
  }
  if (!versuche.length) {
    for (const x of kand) {
      if (!frei(x, [gewaehlt[ti]])) continue;
      const y = kand.find((c) => gleich(c, x) && c.art !== x.art);
      if (!y || x.art !== "dur") continue;
      versuche.push(gewaehlt.map((g, j) => (j === rest[0] ? x : j === rest[1] ? y : g)));
    }
  }
  const gut = versuche.filter((v) => ausgewogenOk(loesung, v, merkmale));
  return gut.length ? z.pick(gut) : gewaehlt;
}

/**
 * Ausgewogene Auswahl mit Gegenart und Zwillingsausgleich. Die Gegenart der Lösung (gleicher Grundton, andere Art) ist Pflicht:
 * Sonst könnte ein Kind allein am Grundton wählen, ohne Dur oder Moll zu prüfen. Sie kommt auch dann dazu, wenn sie nicht im Pool
 * der Stufe liegt. Unter den ausgewogenen Gruppen mit ihr wird gewählt; danach ergänzt der Zwillingsausgleich ein zweites Paar.
 * Stünde die Lösung danach als einzige mit ihrer Endung da (Fism neben Em, Fm, Es), wird neu gewählt, und die Endung zählt dann
 * als Pflichtmerkmal.
 */
function mitEndung<T extends NameKand>(z: Zufall, loesung: DreiklangId, kand: readonly T[], merk: (d: DreiklangId) => string[]): T[] {
  const gegen = { grundton: loesung.grundton, art: gegenart(loesung.art), code: "dur-moll-vertauscht" } as T;
  const gibtGegen = !!dreiklangOderNichts(loesung.grundton, gegen.art);
  const istGegen = (k: DreiklangId) => k.grundton.stamm === loesung.grundton.stamm && k.grundton.vz === loesung.grundton.vz && k.art !== loesung.art;
  const mitGegen = (k: readonly T[]) => (!gibtGegen || k.some(istGegen) ? k : [...k, gegen]);
  const waehle = (k0: readonly T[], m: (d: DreiklangId) => string[]) => {
    const k = mitGegen(k0);
    const pflicht = gibtGegen ? ausgewogenOderNichts(z, loesung, k, m, 3, (g) => g.some(istGegen)) : undefined;
    return zwillingAusgleich(z, loesung, pflicht ?? mitGegenart(z, loesung, ausgewogen(z, loesung, k, m), k, m), k, m);
  };
  const erste = waehle(kand, merk);
  const e = endung(loesung.grundton);
  const wahl = erste.some((f) => endung(f.grundton) === e) ? erste : waehle(kand, (d) => [...merk(d), endungMerkmal(d)]);
  // Letzte Sicherung: Ohne Gegenart könnte das Kind allein am Grundton wählen. Dann ersetzt sie den Ablenker mit dem schlechtesten Rang.
  if (gibtGegen && !wahl.some(istGegen)) return [...wahl.slice(0, -1), gegen];
  return wahl;
}

/** Ablenker für Optionen mit Dreiklangnamen: ausgewogen gewählt, Hinweise aus der gewählten Option gebildet */
export function namenOptionen(z: Zufall, loesung: DreiklangId, o: { stufe: DreiklangStufe; fassung: Fassung; stellung?: Stellung }): Falsch[] {
  const stellung = o.stellung ?? 0;
  const basis: NameKand[] = namenAblenker(loesung, { stufe: o.stufe, fassung: o.fassung, stellung, anzahl: 8 }).map((a) => ({ grundton: a.grundton, art: a.art, code: a.code }));
  const kand = nameKandidaten(z, loesung, o.stufe, basis);
  return mitEndung(z, loesung, kand, merkmaleVon).map((a) => ({ text: dkName(a), hinweis: namenHinweis(a, loesung, o.fassung, stellung), fehlercode: a.code }));
}

function symbolHinweis(a: NameKand, tonliste: boolean): string {
  const sym = dkSymbol(a);
  const g = nm(a.grundton);
  const unten = tonliste ? "dem Grundton im Terzturm" : "der untersten Note";
  switch (a.code) {
    case "m-zuviel":
    case "dur-moll-vertauscht":
      return a.art === "moll"
        ? `${sym} steht für Moll, die Terz hätte 3 Halbtöne. Zähle nach, wie groß die Terz über dem Grundton hier ist.`
        : `${sym} ohne m steht für Dur, die Terz hätte 4 Halbtöne. Zähle nach, wie groß die Terz über dem Grundton hier ist.`;
    case "m-vergessen":
      return `${sym} ohne m steht für Dur, die Terz hätte 4 Halbtöne. Zähle nach, wie groß die Terz über dem Grundton hier ist.`;
    case "b-h-verwechselt":
      return `${sym} hat den Grundton ${g}, und im Deutschen liegt b einen Halbton unter h. Prüfe, welcher der beiden Töne hier der Grundton ist.`;
    case "grundton-falsch":
      return `${g} ist hier nicht der Grundton im Terzturm. Prüfe, wo der Turm beginnt.`;
    case "vorzeichen-im-symbol-vergessen":
      return `${sym} hat im Grundton kein Vorzeichen. Prüfe bei ${unten}, ob ein -is oder -es zum Namen gehört.`;
    case "grundton-vorzeichen-falsch":
      return a.grundton.vz === 0 ? `${sym} hat im Grundton kein Vorzeichen. Prüfe, ob der Grundton eins hat.` : `${sym} hat im Grundton ein Vorzeichen. Prüfe, ob der Grundton wirklich eins hat.`;
    default:
      return tonliste
        ? `${sym} hat den Grundton ${g}. Ordne die Töne zuerst zu einem Terzturm und prüfe dann den Buchstaben des Grundtons.`
        : `${sym} beginnt auf ${g}, aber die unterste Note heißt anders. Lies sie noch einmal genau ab.`;
  }
}

/** Ablenker für Optionen mit Akkordsymbolen: ausgewogen gewählt, Hinweise aus der gewählten Option gebildet */
export function symbolOptionen(z: Zufall, loesung: DreiklangId, o: { stufe: DreiklangStufe; tonliste?: boolean }): Falsch[] {
  const basis: NameKand[] = symbolAblenker(loesung, { stufe: o.stufe, tonliste: o.tonliste, anzahl: 8 }).map((a) => ({ grundton: a.grundton, art: a.art, code: a.code }));
  const kand = nameKandidaten(z, loesung, o.stufe, basis);
  const merk = (d: DreiklangId) => [...merkmaleVon(d)];
  return mitEndung(z, loesung, kand, merk).map((a) => ({ text: dkSymbol(a), hinweis: symbolHinweis(a, !!o.tonliste), fehlercode: a.code }));
}

/** Halbtöne und Frage für Hinweise bei falschem Ton: „Von c bis es sind es 3 Halbtöne.“ */
export const abstandSatz = (von: Pick<Ton, "stamm" | "vz">, bis: Pick<Ton, "stamm" | "vz">, n: number) => `Von ${nm(von)} bis ${nm(bis)} sind es ${halbtoeneText(n)}.`;

/* ---------------------------------------------------------------------------------------------------------------
 * Form der Optionen (Regel 3): Die Lösung darf nicht an der Form erkennbar sein
 * ------------------------------------------------------------------------------------------------------------- */

/** Sichtbare Endung eines Tonnamens: „is“ (fis, cis), „es“ (es, as, des) oder keine (c, b, h) */
export const endung = (t: Pick<Ton, "stamm" | "vz">): string => {
  const s = nm(t);
  return s.length < 2 ? "" : s.endsWith("is") ? "is" : "es";
};

const tonKlasse = (t: Pick<Ton, "stamm" | "vz">) => (((midi({ ...t, oktave: 4 }) % 12) + 12) % 12);
const STAMM_FOLGE = ["c", "d", "e", "f", "g", "a", "h"] as const;

/**
 * Verrät die Form einzelner Tonoptionen die Lösung? Ja, wenn die Lösung zwischen zwei Halbton-Nachbarn unter den Optionen liegt
 * (as, a, b), wenn beide Nachbarbuchstaben dabei sind (b, c, d) oder wenn ihre Endung (-is, -es, keine) sonst nirgends vorkommt.
 */
export function tonFormVerraet(loesung: Pick<Ton, "stamm" | "vz">, falsche: readonly Pick<Ton, "stamm" | "vz">[], o: { buchstaben?: boolean; endung?: boolean } = {}): boolean {
  const p = tonKlasse(loesung);
  const ps = falsche.map(tonKlasse);
  if (ps.includes((p + 1) % 12) && ps.includes((p + 11) % 12)) return true;
  if (o.buchstaben !== false) {
    const i = STAMM_FOLGE.indexOf(loesung.stamm);
    const st = falsche.map((f) => f.stamm);
    if (st.includes(STAMM_FOLGE[(i + 1) % 7]) && st.includes(STAMM_FOLGE[(i + 6) % 7])) return true;
  }
  return o.endung !== false && !falsche.some((f) => endung(f) === endung(loesung));
}

/** Jede Endung (-is, -es, keine) kommt unter Lösung und Ablenkern mindestens zweimal vor */
export function endungenPaarweise(loesung: Pick<Ton, "stamm" | "vz">, falsche: readonly Pick<Ton, "stamm" | "vz">[]): boolean {
  const e = [endung(loesung), ...falsche.map(endung)];
  return e.every((x) => e.filter((y) => y === x).length >= 2);
}

export interface TonKand extends Falsch {
  ton: Pick<Ton, "stamm" | "vz">;
}

/**
 * Drei Ablenker aus einer Rangliste einzelner Töne, so gewählt, dass die Form die Lösung nicht verrät (tonFormVerraet).
 * `einmal`: Fehlercodes, die höchstens einmal vorkommen dürfen (etwa nur ein Halbton-Nachbar der Quinte).
 * Unter den gültigen Gruppen mit kleiner Rangsumme entscheidet der Zufall.
 */
export function waehleTonAblenker(z: Zufall, loesung: Pick<Ton, "stamm" | "vz">, kandidaten: readonly (TonKand | undefined)[], o: { einmal?: readonly string[]; anzahl?: number; endungPaarweise?: boolean } = {}): Falsch[] {
  const anzahl = o.anzahl ?? 3;
  const gesehen = new Set<string>([nm(loesung)]);
  const kand: TonKand[] = [];
  for (const k of kandidaten) {
    if (!k || gesehen.has(k.text) || kand.length >= (o.endungPaarweise ? 12 : 9)) continue;
    gesehen.add(k.text);
    kand.push(k);
  }
  const gruppen: number[][] = [];
  const bau = (start: number, so: number[]) => {
    if (so.length === anzahl) return void gruppen.push([...so]);
    for (let i = start; i < kand.length; i++) bau(i + 1, [...so, i]);
  };
  bau(0, []);
  const einmalOk = (g: number[]) => (o.einmal ?? []).every((c) => g.filter((i) => kand[i].fehlercode === c).length <= 1);
  const ohne = ({ ton: _t, ...f }: TonKand): Falsch => f;
  // endungPaarweise: keine Option steht mit ihrer Endung allein (sonst träfe „wähle eine Endung, die mehrfach vorkommt“ zu oft)
  const paarweise = (g: number[]) => endungenPaarweise(loesung, g.map((i) => kand[i].ton));
  const stufen: [boolean, boolean][] = o.endungPaarweise ? [[true, true], [true, false], [false, true], [false, false]] : [[true, false], [false, false]];
  for (const [buchstaben, paar] of stufen) {
    const gut = gruppen.filter((g) => einmalOk(g) && (!paar || paarweise(g)) && !tonFormVerraet(loesung, g.map((i) => kand[i].ton), { buchstaben }));
    if (!gut.length) continue;
    const rang = (g: number[]) => g.reduce((s, i) => s + i, 0);
    const kleinste = Math.min(...gut.map(rang));
    return z.pick(gut.filter((g) => rang(g) <= kleinste + 4)).map((i) => ohne(kand[i]));
  }
  const ersatz = gruppen.find(einmalOk) ?? gruppen[0] ?? kand.map((_, i) => i);
  return ersatz.map((i) => ohne(kand[i]));
}

/** Endung des Grundtons im Namen oder Symbol als Merkmal, das bei der Lösung nicht allein stehen darf („!“ = Pflichtmerkmal) */
export const endungMerkmal = (d: DreiklangId) => `!e:${endung(d.grundton)}`;
