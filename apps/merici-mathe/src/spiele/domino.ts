// Spielbaustein „Domino-Kette“ (rein rechnerisch, ohne React; Oberfläche: ui/Domino.tsx).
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
}

export interface Paar {
  a: Haelfte;
  b: Haelfte;
  /** Hälften, die fast passen würden (anderer wahrer Wert); der Generator filtert Zufallstreffer heraus */
  ablenker?: Haelfte[];
  /** durch Hinsehen lösbar (gleiche Zeichen auf beiden Hälften); höchstens eines je Runde */
  leicht?: boolean;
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
  for (const p of mische(rnd, paare)) {
    if (gewaehlt.length >= m) break;
    if (p.leicht && leichte >= 1) continue;
    if (p.leicht) leichte++;
    if (p.a.wert !== p.b.wert || p.a.text === p.b.text) continue;
    if (werte.has(p.a.wert) || texte.has(p.a.text) || texte.has(p.b.text)) continue;
    werte.add(p.a.wert); texte.add(p.a.text); texte.add(p.b.text);
    gewaehlt.push(p);
  }
  if (gewaehlt.length < m) return null;

  // je Paar: welche Darstellung steht links auf „ihrem“ Stein (L), welche rechts auf dem Stein davor (R)
  const L: Haelfte[] = [], R: Haelfte[] = [];
  gewaehlt.forEach((p) => { const t = rnd() < 0.5; L.push(t ? p.a : p.b); R.push(t ? p.b : p.a); });

  const echte: Omit<Stein, "id">[] = [];
  if (spez.kreis) {
    for (let i = 0; i < m; i++) echte.push({ links: L[i], rechts: R[(i + 1) % m] });
  } else {
    for (let i = 0; i <= m; i++) echte.push({ links: i === 0 ? START : L[i - 1], rechts: i === m ? ZIEL : R[i] });
  }

  // Ablenker: Hälften mit anderem wahren Wert und neuem Text; je Stein zwei Hälften von verschiedenen Paaren
  const ab: { h: Haelfte; von: number }[] = [];
  const belegt = new Set(texte);
  gewaehlt.forEach((p, i) => {
    for (const h of mische(rnd, p.ablenker ?? [])) {
      if (werte.has(h.wert) || belegt.has(h.text)) continue;
      belegt.add(h.text);
      ab.push({ h, von: i });
    }
  });
  const abSteine: Omit<Stein, "id">[] = [];
  const rest = mische(rnd, ab);
  while (abSteine.length < spez.ablenker && rest.length >= 2) {
    const x = rest.shift()!;
    const j = rest.findIndex((y) => y.von !== x.von);
    if (j < 0) break;
    const [y] = rest.splice(j, 1);
    abSteine.push({ links: x.h, rechts: y.h, ablenker: true });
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
export function erzeugeRunde(spiel: DominoSpiel, stufe: GegnerStufe, rnd: () => number): DominoRunde {
  const spez = spiel.spez[stufe];
  for (let versuch = 0; versuch < 60; versuch++) {
    const r = baueRunde(spiel.paare(rnd, stufe), spez, rnd, spiel.warum);
    if (r && pruefeRunde(r, spez).length === 0) return r;
  }
  throw new Error(`Domino ${spiel.id} Stufe ${stufe}: keine saubere Runde gefunden`);
}

// ---------------------------------------------------------------------------------------------------------------
// Stand einer Runde (Ids der angelegten Steine, ohne Startstein)

export interface DominoStand { ids: number[] }
export const neuerStand = (): DominoStand => ({ ids: [] });

export const kette = (r: DominoRunde, s: DominoStand): Stein[] => [r.start, ...s.ids.map((id) => r.vorrat.find((x) => x.id === id)!)];
export const vorratRest = (r: DominoRunde, s: DominoStand): Stein[] => r.vorrat.filter((x) => !s.ids.includes(x.id));
export const endeHaelfte = (r: DominoRunde, s: DominoStand): Haelfte => { const k = kette(r, s); return k[k.length - 1].rechts; };

export type Anlegen = { ok: true; stand: DominoStand; fertig: boolean } | { ok: false; hinweis: string };

/** Stein antippen: anlegen, wenn er passt; sonst ein Hinweis, warum die Hälften nicht gleich sind */
export function lege(r: DominoRunde, s: DominoStand, id: number): Anlegen {
  const stein = vorratRest(r, s).find((x) => x.id === id);
  if (!stein) return { ok: false, hinweis: "" };
  const ende = endeHaelfte(r, s);
  if (!passt(ende, stein.links)) return { ok: false, hinweis: [r.warum(ende, stein.links), stein.links.grund].filter(Boolean).join(" ") };
  const neu = { ids: [...s.ids, id] };
  return { ok: true, stand: neu, fertig: vorratRest(r, neu).every((x) => x.ablenker) };
}

/** letzten Stein zurücknehmen (der Startstein bleibt) */
export const zurueck = (s: DominoStand): DominoStand => ({ ids: s.ids.slice(0, -1) });
