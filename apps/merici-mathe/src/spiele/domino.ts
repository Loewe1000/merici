// Spielbaustein „Domino-Kette“ (rein rechnerisch, ohne React; Oberfläche: ui/Domino.tsx). Im Kreis (Stufe 2 und 3) darf
// an beiden Enden angelegt werden.
//
// Ein Stein hat zwei Hälften. Die rechte Hälfte eines Steins muss zur linken Hälfte des nächsten passen: gleicher Wert,
// andere Darstellung. Jede Hälfte trägt dazu einen `wert` (Schlüssel des Werts, vom Spiel berechnet) und einen `text`
// (was das Kind sieht, darf $…$-Formeln enthalten). Zwei Hälften passen, wenn ihre `wert`-Schlüssel gleich sind.
//
// Ein Spiel liefert nur Paare: zwei verschiedene Darstellungen desselben Werts (a, b) und dazu Ablenker, die fast passen
// (typische Fehlvorstellungen, mit ihrem wahren Wert). Der Generator wählt Paare mit lauter verschiedenen Werten, legt
// sie als Kette (oder Kreis) und sorgt dafür, dass jede Hälfte zu genau einer anderen passt. Ablenker-Steine haben Hälften,
// deren wahrer Wert in der Kette nicht vorkommt, sie passen also nie.
import type { GegnerStufe } from "@schule/kern/src/spiele/types";

export interface Haelfte {
  text: string;
  /** Schlüssel des Werts: gleiche Schlüssel = die Hälften passen zusammen */
  wert: string;
  /** nur für Ablenker: kurzer Denkanstoß zum typischen Fehler dahinter (ohne die Lösung); wird an den Hinweis gehängt */
  grund?: string;
  /** nur für Ablenker: Texte der Kettenenden, zu denen `grund` gehört (setzt der Generator); fehlt er, gilt der Grund überall */
  grundBei?: string[];
}

export interface Paar {
  a: Haelfte;
  b: Haelfte;
  /** Hälften, die fast passen würden (anderer wahrer Wert); der Generator filtert Zufallstreffer heraus */
  ablenker?: Haelfte[];
  /** durch Hinsehen lösbar (gleiche Zeichen auf beiden Hälften); höchstens eines je Runde */
  leicht?: boolean;
  /** Paare derselben Gruppe sehen sich zum Verwechseln ähnlich (gleiche Ziffern, anderer Wert): sie kommen zu zweit oder zu dritt in die Kette */
  gruppe?: string;
  /** die Ablenker-Gründe gelten nur, wenn `a` (die Aufgabe) am Kettenende liegt, nicht bei `b` (dem Ergebnis) */
  grundNurBeiA?: boolean;
}

export interface Stein {
  id: number;
  links: Haelfte;
  rechts: Haelfte;
  ablenker?: boolean;
}

export const START: Haelfte = { text: "Start", wert: "§start" };
export const ZIEL: Haelfte = { text: "Ziel", wert: "§ziel" };

export interface DominoSpez {
  /** Anzahl Steine der Kette (mit Startstein, ohne Ablenker) */
  steine: number;
  /** true: letzte rechte Hälfte passt zur linken Hälfte des Startsteins (Kreis); false: offene Kette mit Start und Ziel */
  kreis: boolean;
  /** Anzahl Ablenker-Steine im Vorrat */
  ablenker: number;
}

export interface DominoRunde {
  start: Stein;
  /** alle Steine außer dem Startstein, gemischt, auch Ablenker */
  vorrat: Stein[];
  kreis: boolean;
  /** Ids der echten Steine in der richtigen Reihenfolge (ohne Startstein), nur für Tests */
  loesung: number[];
  /** Denkanstoß, warum `versuch` nicht an `ende` passt (verrät nie den richtigen Stein) */
  warum: (ende: Haelfte, versuch: Haelfte) => string;
}

export interface DominoSpiel {
  id: string;
  /** Pool von Paaren (mehr als nötig, mit lauter verschiedenen Werten wäre günstig; doppelte werden aussortiert) */
  paare: (rnd: () => number, stufe: GegnerStufe) => Paar[];
  spez: Record<GegnerStufe, DominoSpez & { runden: number; fehler: number }>;
  warum: (ende: Haelfte, versuch: Haelfte) => string;
  /** Umrechnung oder Umformung eines gerade angelegten Paars (darf $…$ enthalten); sonst „a = b“ */
  erklaere?: (a: Haelfte, b: Haelfte) => string;
}

// ---------------------------------------------------------------------------------------------------------------
// Kleine Helfer für die Spiele

export const NBSP = " ";

/** Zufallszahl von von bis bis (einschließlich) */
export const ganz = (rnd: () => number, von: number, bis: number) => von + Math.floor(rnd() * (bis - von + 1));
export const waehle = <T,>(rnd: () => number, xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
export function mische<T>(rnd: () => number, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Ganzzahl mit Tausenderabstand wie in der App (ab fünf Ziffern) */
export function ganzText(n: number): string {
  const s = String(Math.abs(n));
  const g = s.length > 4 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : s;
  return (n < 0 ? "−" : "") + g;
}

/** Dezimalzahl aus ganzzahligem Wert: `wert` Einheiten der letzten Stelle, `stellen` Nachkommastellen (mit Komma, Nullen bleiben) */
export function dezText(wert: number, stellen: number): string {
  const neg = wert < 0;
  const s = String(Math.abs(wert)).padStart(stellen + 1, "0");
  const ganzTeil = s.slice(0, s.length - stellen), rest = s.slice(s.length - stellen);
  return (neg ? "−" : "") + ganzText(Number(ganzTeil)) + (stellen > 0 ? "," + rest : "");
}

export const ggT = (a: number, b: number): number => (b === 0 ? Math.abs(a) : ggT(b, a % b));

// ---------------------------------------------------------------------------------------------------------------
// Spiellogik

export const passt = (ende: Haelfte, links: Haelfte) => ende.wert === links.wert;

/**
 * Runde aus Paaren bauen. null, wenn die Paare nicht reichen (mehr Paare liefern). Die Paare werden gemischt; Paare mit
 * schon benutztem Wert oder Text werden übersprungen.
 */
export function baueRunde(paare: readonly Paar[], spez: DominoSpez, rnd: () => number, warum: DominoRunde["warum"]): DominoRunde | null {
  const m = spez.kreis ? spez.steine : spez.steine - 1;
  const werte = new Set<string>(), texte = new Set<string>();
  const gewaehlt: Paar[] = [];
  let leichte = 0;
  const geht = (p: Paar) => !gewaehlt.includes(p) && !(p.leicht && leichte >= 1) && p.a.wert === p.b.wert && p.a.text !== p.b.text
    && !werte.has(p.a.wert) && !texte.has(p.a.text) && !texte.has(p.b.text);
  const nimm = (p: Paar) => {
    if (p.leicht) leichte++;
    werte.add(p.a.wert); texte.add(p.a.text); texte.add(p.b.text);
    gewaehlt.push(p);
  };
  const reihe = mische(rnd, paare);
  // erst Paare mit Gruppe zu zweit oder zu dritt (sonst verrät das Ziffernbild den Nachfolger), dann auffüllen
  const partner = (p: Paar) => reihe.find((q) => q.gruppe === p.gruppe && geht(q));
  for (const p of reihe) {
    if (gewaehlt.length >= m) break;
    if (!geht(p)) continue;
    if (!p.gruppe) { nimm(p); continue; }
    if (m - gewaehlt.length < 2 || !reihe.some((q) => q.gruppe === p.gruppe && q.a.wert !== p.a.wert && geht(q))) continue;
    nimm(p);
    for (let i = 0; i < 2 && gewaehlt.length < m; i++) { const q = partner(p); if (q) nimm(q); }
  }
  for (const p of reihe) if (gewaehlt.length < m && geht(p)) nimm(p);
  if (gewaehlt.length < m) return null;
  // Zwillinge sollen in der Kette nicht immer nebeneinander liegen
  if (gewaehlt.some((p) => p.gruppe)) gewaehlt.splice(0, gewaehlt.length, ...mische(rnd, gewaehlt));

  // Ablenker: links eine Hälfte, die fast passt (anderer wahrer Wert, neuer Text). Rechts eine Hälfte aus einem nicht
  // benutzten Paar, damit der Stein wie ein echter aussieht und sich nicht ohne Rechnen aussortieren lässt.
  // Die rechte Hälfte von Paar 0 schließt im Kreis nur noch den Ring und liegt nie offen: Von ihm kommt kein Fangstein.
  const belegt = new Set(texte);
  const jePaar = gewaehlt.map((p, i) => (spez.kreis && i === 0 ? [] : mische(rnd, p.ablenker ?? [])).flatMap((h) => {
    if (werte.has(h.wert) || belegt.has(h.text)) return [];
    belegt.add(h.text);
    return [{ i, h: { ...h, grundBei: p.grundNurBeiA ? [p.a.text] : [p.a.text, p.b.text] } }];
  }));
  const ab: Haelfte[] = jePaar.flat().map((x) => x.h);
  // möglichst jeder Fangstein zu einem anderen Paar
  const wahl = [...mische(rnd, jePaar.flatMap((x) => x.slice(0, 1))), ...mische(rnd, jePaar.flatMap((x) => x.slice(1)))].slice(0, spez.ablenker);
  const links: Haelfte[] = wahl.map((x) => x.h);

  // je Paar: welche Darstellung steht links auf „ihrem“ Stein (L), welche rechts auf dem Stein davor (R). Gilt der Grund
  // eines Fangsteins nur für die Aufgabe `a`, muss sie rechts stehen: Sonst liegt sie nie am Kettenende.
  const aufgabeOffen = new Set(wahl.filter((x) => gewaehlt[x.i].grundNurBeiA).map((x) => x.i));
  const L: Haelfte[] = [], R: Haelfte[] = [];
  gewaehlt.forEach((p, i) => { const t = !aufgabeOffen.has(i) && rnd() < 0.5; L.push(t ? p.a : p.b); R.push(t ? p.b : p.a); });

  const echte: Omit<Stein, "id">[] = [];
  if (spez.kreis) {
    for (let i = 0; i < m; i++) echte.push({ links: L[i], rechts: R[(i + 1) % m] });
  } else {
    for (let i = 0; i <= m; i++) echte.push({ links: i === 0 ? START : L[i - 1], rechts: i === m ? ZIEL : R[i] });
  }

  const abWerte = new Set(links.map((h) => h.wert));
  const abSteine: Omit<Stein, "id">[] = [];
  const uebrig = reihe.filter((p) => !gewaehlt.includes(p));
  for (const x of links) {
    const frei = uebrig.flatMap((p) => (rnd() < 0.5 ? [p.a, p.b] : [p.b, p.a])).find((h) => !werte.has(h.wert) && !abWerte.has(h.wert) && !belegt.has(h.text));
    // Notfall (kleiner Vorrat an Paaren): eine zweite Fast-Hälfte
    const y = frei ?? ab.find((h) => !links.includes(h) && !abSteine.some((t) => t.rechts.text === h.text));
    if (!y) break;
    belegt.add(y.text);
    abSteine.push({ links: x, rechts: { text: y.text, wert: y.wert }, ablenker: true });
  }

  const alle = mische(rnd, [...echte.map((s, i) => ({ s, i })), ...abSteine.map((s) => ({ s, i: -1 }))]);
  // Ids nach dem Mischen vergeben (Reihenfolge verrät nichts), echte Steine merken sich ihre Stelle in der Kette
  const stellen = new Map<number, number>();
  const steine: Stein[] = alle.map(({ s, i }, id) => { if (i >= 0) stellen.set(i, id); return { ...s, id }; });
  const start = steine.find((s) => stellen.get(0) === s.id)!;
  const loesung = echte.map((_, i) => stellen.get(i)!).slice(1);
  return { start, vorrat: steine.filter((s) => s.id !== start.id), kreis: spez.kreis, loesung, warum };
}

/** Alle Probleme einer Runde (leer = gut): Eindeutigkeit, Ablenker, Kreis, doppelte Texte */
export function pruefeRunde(r: DominoRunde, spez: DominoSpez): string[] {
  const fehler: string[] = [];
  const echt = r.vorrat.filter((s) => !s.ablenker);
  const abl = r.vorrat.filter((s) => s.ablenker);
  if (echt.length + 1 !== spez.steine) fehler.push(`echte Steine ${echt.length + 1} statt ${spez.steine}`);
  if (abl.length !== spez.ablenker) fehler.push(`Ablenker ${abl.length} statt ${spez.ablenker}`);

  const texte = [r.start, ...r.vorrat].flatMap((s) => [s.links.text, s.rechts.text]);
  if (new Set(texte).size !== texte.length) fehler.push("doppelter Text auf zwei Hälften");
  for (const s of [r.start, ...r.vorrat]) if (s.links.text === s.rechts.text) fehler.push("Stein mit zwei gleichen Hälften");

  // Weg entlang der Lösung: an jeder Stelle passt genau ein echter Stein, kein Ablenker
  let ende = r.start.rechts;
  const frei = new Map(r.vorrat.map((s) => [s.id, s]));
  for (const id of r.loesung) {
    const passend = [...frei.values()].filter((s) => passt(ende, s.links));
    if (passend.length !== 1) fehler.push(`an „${ende.text}“ passen ${passend.length} Steine`);
    if (passend[0]?.id !== id) fehler.push("Lösung stimmt nicht mit dem einzig passenden Stein überein");
    const s = frei.get(id)!;
    if (s.ablenker) fehler.push("Ablenker in der Lösung");
    frei.delete(id);
    ende = s.rechts;
  }
  if ([...frei.values()].some((s) => !s.ablenker)) fehler.push("echter Stein übrig");
  if (r.kreis) { if (!passt(ende, r.start.links)) fehler.push("Kreis schließt nicht"); }
  else if (ende.wert !== ZIEL.wert) fehler.push("offene Kette endet nicht am Ziel");

  // jede Hälfte passt zu höchstens einer anderen (rechts ↔ links)
  const alleSteine = [r.start, ...r.vorrat];
  for (const s of alleSteine) {
    const n = alleSteine.filter((t) => t !== s && passt(s.rechts, t.links)).length;
    if (n > 1) fehler.push(`rechte Hälfte „${s.rechts.text}“ passt zu ${n} Steinen`);
  }
  // Ablenker passen nirgends
  for (const s of abl) {
    if (alleSteine.some((t) => t !== s && (passt(s.rechts, t.links) || passt(t.rechts, s.links)))) fehler.push(`Ablenker „${s.links.text}“ passt irgendwo`);
  }
  return fehler;
}

/** Runde für ein Spiel und eine Stufe erzeugen (wiederholt, bis eine saubere Runde herauskommt) */
export function erzeugeRunde(spiel: DominoSpiel, stufe: GegnerStufe, rnd: () => number, spez: DominoSpez = spiel.spez[stufe]): DominoRunde {
  for (let versuch = 0; versuch < 60; versuch++) {
    const r = baueRunde(spiel.paare(rnd, stufe), spez, rnd, spiel.warum);
    if (r && pruefeRunde(r, spez).length === 0) return r;
  }
  throw new Error(`Domino ${spiel.id} Stufe ${stufe}: keine saubere Runde gefunden`);
}

// ---------------------------------------------------------------------------------------------------------------
// Stand einer Runde (Ids der angelegten Steine, ohne Startstein)

/** `ids`: rechts angelegt (vom Startstein aus), `links`: links angelegt (nur im Kreis) */
export interface DominoStand { ids: number[]; links?: number[] }
export const neuerStand = (): DominoStand => ({ ids: [], links: [] });

const finde = (r: DominoRunde, id: number) => r.vorrat.find((x) => x.id === id)!;
export const kette = (r: DominoRunde, s: DominoStand): Stein[] =>
  [...[...(s.links ?? [])].reverse().map((id) => finde(r, id)), r.start, ...s.ids.map((id) => finde(r, id))];
export const vorratRest = (r: DominoRunde, s: DominoStand): Stein[] => r.vorrat.filter((x) => !s.ids.includes(x.id) && !(s.links ?? []).includes(x.id));
/** rechtes Ende der Kette */
export const endeHaelfte = (r: DominoRunde, s: DominoStand): Haelfte => { const k = kette(r, s); return k[k.length - 1].rechts; };
/** linkes Ende der Kette */
export const anfangHaelfte = (r: DominoRunde, s: DominoStand): Haelfte => kette(r, s)[0].links;

export type Anlegen = { ok: true; stand: DominoStand; fertig: boolean; seite: "rechts" | "links" } | { ok: false; hinweis: string };

/** Stein antippen: anlegen, wenn er an ein Ende passt (im Kreis beide Enden); sonst ein Hinweis, warum nicht */
export function lege(r: DominoRunde, s: DominoStand, id: number): Anlegen {
  const stein = vorratRest(r, s).find((x) => x.id === id);
  if (!stein) return { ok: false, hinweis: "" };
  const ende = endeHaelfte(r, s), anfang = anfangHaelfte(r, s);
  const seite = passt(ende, stein.links) ? "rechts" : r.kreis && passt(stein.rechts, anfang) ? "links" : null;
  if (!seite) {
    // Der Grund eines Fangsteins beschreibt einen Fehler bei einer bestimmten Aufgabe: nur dort nennen
    const { grund, grundBei } = stein.links;
    const offen = !grundBei || grundBei.includes(ende.text) || (r.kreis && grundBei.includes(anfang.text));
    const dazu = offen ? grund : undefined;
    if (!r.kreis) return { ok: false, hinweis: [r.warum(ende, stein.links), dazu].filter(Boolean).join(" ") };
    // im Ring beide Enden nennen: Das Kind wollte vielleicht vorn anlegen
    let hinten = r.warum(ende, stein.links);
    const vorn = r.warum(anfang, stein.rechts);
    const rat = vorn.slice(vorn.indexOf(". ") + 2);
    if (vorn.includes(". ") && hinten.endsWith(" " + rat)) hinten = hinten.slice(0, -rat.length - 1);
    return { ok: false, hinweis: ["Passt an keines der beiden Enden.", "Hinten: " + hinten, "Vorn: " + vorn, dazu].filter(Boolean).join("\n") };
  }
  const neu: DominoStand = seite === "rechts" ? { ids: [...s.ids, id], links: s.links ?? [] } : { ids: s.ids, links: [...(s.links ?? []), id] };
  return { ok: true, stand: neu, seite, fertig: vorratRest(r, neu).every((x) => x.ablenker) };
}

/** letzten rechts angelegten Stein zurücknehmen (der Startstein bleibt) */
export const zurueck = (s: DominoStand): DominoStand => ({ ids: s.ids.slice(0, -1), links: s.links ?? [] });

// ---------------------------------------------------------------------------------------------------------------
// Duell gegen den Automaten: Ring, jeder hat Steine auf der Hand, der Rest liegt auf dem Stapel. Wer dran ist, legt einen
// passenden Stein an eines der Enden oder zieht (Zug vorbei). Wer zuerst keinen Stein mehr hat, gewinnt.

export interface Duell { stand: DominoStand; hand: number[]; app: number[]; stapel: number[] }

export function teileAus(r: DominoRunde, karten: number, rnd: () => number): Duell {
  const ids = mische(rnd, r.vorrat.filter((s) => !s.ablenker).map((s) => s.id));
  return { stand: neuerStand(), hand: ids.slice(0, karten), app: ids.slice(karten, 2 * karten), stapel: ids.slice(2 * karten) };
}

/** Steine aus `ids`, die an eines der beiden Enden passen */
export const passende = (r: DominoRunde, s: DominoStand, ids: readonly number[]): number[] => ids.filter((id) => lege(r, s, id).ok);

/** Steine eines Spielers nach dem Anlegen oder Ziehen */
export const ziehe = (d: Duell, wer: "hand" | "app"): Duell =>
  d.stapel.length ? { ...d, [wer]: [...d[wer], d.stapel[0]], stapel: d.stapel.slice(1) } : d;

export function legeImDuell(r: DominoRunde, d: Duell, wer: "hand" | "app", id: number): Duell | null {
  const res = lege(r, d.stand, id);
  return res.ok && d[wer].includes(id) ? { ...d, stand: res.stand, [wer]: d[wer].filter((x) => x !== id) } : null;
}

/** wie oft der Automat einen passenden Stein übersieht und lieber zieht */
export const UEBERSEHEN: Record<GegnerStufe, number> = { 1: 0.45, 2: 0.25, 3: 0.1 };

/** Ende der Kette: „links“ = vorn, „rechts“ = hinten */
export type Seite = "links" | "rechts";

/** Passt der Stein an ein Ende, das nicht gesperrt ist? */
export function darf(r: DominoRunde, s: DominoStand, id: number, gesperrt: Seite | null): boolean {
  const res = lege(r, s, id);
  return res.ok && res.seite !== gesperrt;
}

/** Stein, den der Automat legt, oder null (er zieht oder passt). Bei leerem Stapel übersieht er nichts (sonst stünde alles).
 *  `gesperrt`: Dieses Ende darf er in diesem Zug nicht benutzen. */
export function appWahl(r: DominoRunde, d: Duell, stufe: GegnerStufe, rnd: () => number, gesperrt: Seite | null = null): number | null {
  const gehen = d.app.filter((id) => darf(r, d.stand, id, gesperrt));
  if (!gehen.length || (d.stapel.length && rnd() < UEBERSEHEN[stufe])) return null;
  return gehen[Math.floor(rnd() * gehen.length)];
}

/** Ringgröße und Steine je Hand im Duell */
export const DUELL: Record<GegnerStufe, { steine: number; karten: number }> = { 1: { steine: 9, karten: 3 }, 2: { steine: 11, karten: 4 }, 3: { steine: 11, karten: 4 } };
export const duellSpez = (stufe: GegnerStufe): DominoSpez => ({ steine: DUELL[stufe].steine, kreis: true, ablenker: 0 });
