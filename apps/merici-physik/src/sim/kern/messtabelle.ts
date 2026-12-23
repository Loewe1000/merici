// Messtabelle: „Messwert übernehmen“ legt eine Zeile an; Auswertung mit dem Ausgleichsbaustein der Plattform (fit.ts).
// Die Tabelle ist reine Daten (JSON) und gehört zum Zustand einer Aufgabe oder eines Levels.
import { fitModel, type Fit } from "@schule/luecken/src/content/fit";
import { pruefeAblesung, type AbleseUrteil } from "./ablese";
import type { AbleseSoll, AuswertungDef, AuswertungErgebnis, Messtabelle, SimDef, SimZustand, SpaltenDef, Zeile } from "./typen";

export const leereTabelle = (): Messtabelle => ({ zeilen: [] });

/** Ablese-Spalten (SpaltenDef.modus „ablesen“) des aktuellen Aufbaus */
const ableseSpalten = (def: SimDef, z: SimZustand): readonly SpaltenDef[] => (def.spaltenFuer?.(z) ?? def.spalten).filter((s) => s.modus === "ablesen");

/** Zeile für den aktuellen Zustand anhängen; sonst der Grund, warum nichts abgelesen werden kann. Höchstens `max` Zeilen.
 *  Ohne Ablese-Spalten (SpaltenDef.modus) wie immer. Mit Ablese-Spalten entsteht die Zeile ohne diese Werte (`zeile.ablesen` hält Sollwert und
 *  Toleranz) und wartet auf `ablesungEintragen`; mit `eingabe` (Spalten-id → Wert in SI) wird sofort geprüft und der eingetippte Wert eingetragen.
 *  `zeile` ist die neue Zeile, `offen` die Ids der Ablese-Spalten, die noch fehlen.
 *  Mit `weiterfuehren` (so ruft die Oberfläche auf) wird eine Zeile dieses Aufbaus, die noch auf ihre Ablesung wartet, weitergeführt (`wartet`) oder durch die neue Messung ersetzt (`ersetzt`). */
export function uebernehmen(def: SimDef, z: SimZustand, tab: Messtabelle, max = 30, t?: number, eingabe?: Record<string, number>, weiterfuehren = false): { tabelle: Messtabelle; fehler?: string; zeile?: Zeile; offen?: string[]; urteil?: Record<string, AbleseUrteil>; /** die offene Zeile wartet schon auf diese Messung */ wartet?: boolean; /** eine offene Zeile wurde durch die neue ersetzt */ ersetzt?: boolean } {
  const m = def.messen(z, t);
  if (!m.ok) return { tabelle: tab, fehler: m.grund };
  if (tab.zeilen.length >= max && !(weiterfuehren && tab.zeilen.some((r) => offeneAblesungen(r).length > 0))) return { tabelle: tab, fehler: `Die Tabelle ist voll (${max} Zeilen).` };
  const kennung = def.aufbau?.(z);
  // Offene Zeilen dieses Aufbaus: Es wartet immer höchstens eine auf die Ablesung, die neue Messung führt sie weiter
  const offeneHier = weiterfuehren ? nurAufbau(tab, kennung).zeilen.filter((r) => offeneAblesungen(r).length > 0) : [];
  const hier = { zeilen: nurAufbau(tab, kennung).zeilen.filter((r) => !offeneHier.includes(r)) };
  // „doppelt“ vergleicht mit Sollwerten: offene Zeilen mit dem Soll der Ablese-Spalten füllen (das Kind sieht ihn nie)
  const dopp = def.doppelt?.(z, { zeilen: hier.zeilen.map(mitSoll) }, m.werte);
  if (dopp) return { tabelle: tab, fehler: dopp };
  const ab = ableseSpalten(def, z);
  const werte = { ...m.werte };
  let ablesen: Record<string, AbleseSoll> | undefined;
  let urteil: Record<string, AbleseUrteil> | undefined;
  if (ab.length > 0) {
    ablesen = {};
    urteil = {};
    for (const s of ab) {
      const soll = m.ablesen?.[s.id] ?? { soll: m.werte[s.id]!, tol: 0.5 * 10 ** -s.stellen / s.faktor };
      ablesen[s.id] = { soll: soll.soll, tol: soll.tol };
      delete werte[s.id];
      const e = eingabe?.[s.id];
      if (e === undefined) continue;
      const u = pruefeAblesung(soll.soll, soll.tol, e, s.ablesart);
      urteil[s.id] = u;
      if (!u.ok) return { tabelle: tab, fehler: u.hinweis, urteil };
      werte[s.id] = e;
    }
  }
  const neu: Zeile = { werte, ...(kennung === undefined ? {} : { aufbau: kennung }), einstellung: { ...z }, ...(ablesen ? { ablesen } : {}) };
  // Unveränderte Messung: die offene Zeile bleibt (mit dem, was schon eingetragen ist). Sonst ersetzt die neue sie: Ablesen ließe sich die alte nicht mehr.
  const gleich = offeneHier.find((r) => JSON.stringify([r.ablesen, r.einstellung]) === JSON.stringify([neu.ablesen, neu.einstellung]));
  if (gleich && !eingabe) return { tabelle: tab, zeile: gleich, offen: offeneAblesungen(gleich), wartet: true };
  const bleiben = tab.zeilen.filter((r) => !offeneHier.includes(r));
  const sp = def.sortiereNach;
  const wertFuer = (r: Zeile) => r.werte[sp!] ?? r.ablesen?.[sp!]?.soll ?? 0;
  const zeilen = sp ? [...bleiben, neu].sort((a, b) => wertFuer(a) - wertFuer(b)) : [...bleiben, neu];
  const offen = ab.map((s) => s.id).filter((id) => werte[id] === undefined);
  return { tabelle: { zeilen }, zeile: neu, ...(bleiben.length < tab.zeilen.length ? { ersetzt: true } : {}), ...(offen.length ? { offen } : {}), ...(urteil && Object.keys(urteil).length ? { urteil } : {}) };
}

/** Zeile mit eingesetztem Sollwert für Ablese-Spalten, die noch fehlen (nur zum internen Vergleichen) */
const mitSoll = (z: Zeile): Zeile => (z.ablesen ? { ...z, werte: { ...Object.fromEntries(Object.entries(z.ablesen).map(([id, a]) => [id, a.soll])), ...z.werte } } : z);

/** Ids der Ablese-Spalten, die in der Zeile noch auf die Ablesung des Kindes warten */
export const offeneAblesungen = (z: Zeile): string[] => (z.ablesen ? Object.keys(z.ablesen).filter((id) => !(typeof z.werte[id] === "number" && Number.isFinite(z.werte[id]))) : []);

/** Ablesung des Kindes für eine offene Spalte der Zeile `zeile` eintragen. `eingabe` in SI (die Oberfläche rechnet mit `SpaltenDef.faktor` um).
 *  Ist sie gültig, steht sie in der neuen Tabelle (die Zeile zählt dann für Auswertung und Kurs-Ziele); sonst bleibt die Tabelle gleich und `urteil.hinweis` nennt die Art des Fehlers (nie den Sollwert). */
export function ablesungEintragen(def: SimDef, tab: Messtabelle, zeile: Zeile, spalte: string, eingabe: number): { tabelle: Messtabelle; urteil: AbleseUrteil } {
  const a = zeile.ablesen?.[spalte];
  // Spalten wie beim Messen (spaltenFuer mit dem Zustand der Zeile): dort steht die Art der Ablesung
  const s = (def.spaltenFuer && zeile.einstellung ? def.spaltenFuer(zeile.einstellung as SimZustand) : def.spalten).find((x) => x.id === spalte) ?? def.spalten.find((x) => x.id === spalte);
  if (!a || !tab.zeilen.includes(zeile)) return { tabelle: tab, urteil: { ok: false, fehler: "keine-zahl", hinweis: "Für diese Zeile gibt es nichts abzulesen." } };
  const urteil = pruefeAblesung(a.soll, a.tol, eingabe, s?.ablesart);
  if (!urteil.ok) return { tabelle: tab, urteil };
  const neu: Zeile = { ...zeile, werte: { ...zeile.werte, [spalte]: eingabe } };
  return { tabelle: { zeilen: tab.zeilen.map((r) => (r === zeile ? neu : r)) }, urteil };
}

/** Zeilen, die zum Aufbau `kennung` gehören (Zeilen ohne Kennung zählen immer); ohne Kennung bleibt die Tabelle unverändert */
export const nurAufbau = (tab: Messtabelle, kennung: string | undefined): Messtabelle =>
  kennung === undefined ? tab : { zeilen: tab.zeilen.filter((z) => z.aufbau === undefined || z.aufbau === kennung) };

export const zeileLoeschen = (tab: Messtabelle, i: number): Messtabelle => ({ zeilen: tab.zeilen.filter((_, k) => k !== i) });

/** JSON-sicher einlesen (aus Speicher oder Link); Unbrauchbares fällt weg. Alte Tabellen (ohne `einstellung` und `ablesen`) laden unverändert;
 *  Zeilen, die auf die Ablesung einer Ablese-Spalte warten (`ablesen` mit Sollwert, Wert fehlt), bleiben erhalten. */
export function tabelleAusJson(roh: unknown, def: SimDef): Messtabelle {
  const zeilen = (roh as { zeilen?: unknown })?.zeilen;
  if (!Array.isArray(zeilen)) return leereTabelle();
  const zahl = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
  const out: Messtabelle["zeilen"] = [];
  for (const z of zeilen.slice(0, 30)) {
    const w = (z as { werte?: Record<string, unknown> })?.werte;
    if (!w || typeof w !== "object") continue;
    const rohE = (z as { einstellung?: unknown }).einstellung;
    let einstellung: Record<string, number | boolean> | undefined;
    if (rohE && typeof rohE === "object" && !Array.isArray(rohE)) {
      const e = Object.entries(rohE as Record<string, unknown>).filter((kv): kv is [string, number | boolean] => typeof kv[1] === "boolean" || zahl(kv[1]));
      if (e.length > 0) einstellung = Object.fromEntries(e);
    }
    // Spalten wie beim Messen: Welche abgelesen werden, hängt von der Einstellung der Zeile ab (spaltenFuer)
    const spalten = einstellung ? def.spaltenFuer?.(def.normalisiere({ ...def.start, ...einstellung })) ?? def.spalten : def.spalten;
    const ids = spalten.map((s) => s.id);
    const ableseIds = spalten.filter((s) => s.modus === "ablesen").map((s) => s.id);
    // Soll und Toleranz der Ablese-Spalten
    const rohAb = (z as { ablesen?: unknown }).ablesen;
    const ablesen: Record<string, AbleseSoll> = {};
    if (rohAb && typeof rohAb === "object") {
      for (const id of ableseIds) {
        const a = (rohAb as Record<string, { soll?: unknown; tol?: unknown } | undefined>)[id];
        if (a && zahl(a.soll) && zahl(a.tol)) ablesen[id] = { soll: a.soll, tol: a.tol };
      }
    }
    // Ohne Ablese-Daten muss jede Spalte da sein; mit ihnen darf eine Ablese-Spalte noch fehlen (offene Zeile)
    if (ids.some((id) => !zahl(w[id]) && !(ablesen[id] && w[id] === undefined))) continue;
    const aufbau = (z as { aufbau?: unknown }).aufbau;
    out.push({
      // alle Zahlen behalten, auch die ohne eigene Spalte (messen() legt dort ab, was die Auswertung braucht, z. B. U0 oder die Schalterstellung)
      werte: Object.fromEntries(Object.entries(w).filter((kv): kv is [string, number] => /^\w{1,24}$/.test(kv[0]) && zahl(kv[1])).slice(0, 40)),
      ...(typeof aufbau === "string" ? { aufbau } : {}),
      ...(einstellung ? { einstellung } : {}),
      ...(Object.keys(ablesen).length > 0 ? { ablesen } : {}),
    });
  }
  return { zeilen: out };
}

/** Eine Zeile zählt nur, wenn zu jeder Spalte (falls angegeben) eine endliche Zahl da ist: leere, fremde und noch nicht abgelesene Zeilen werden nie ausgewertet */
export const zeileGueltig = (z: { werte: Record<string, number>; ablesen?: Record<string, unknown> }, spalten?: readonly { id: string }[]): boolean => {
  const ids = spalten ? spalten.map((s) => s.id) : Object.keys(z.werte);
  const offen = z.ablesen ? Object.keys(z.ablesen).some((id) => !(typeof z.werte[id] === "number" && Number.isFinite(z.werte[id]))) : false;
  return !offen && ids.length > 0 && ids.every((id) => typeof z.werte[id] === "number" && Number.isFinite(z.werte[id]));
};

export interface AuswertungLauf {
  def: AuswertungDef;
  punkte: [number, number][];
  fit: Fit | null;
  /** weniger als drei Messpunkte: noch keine Auswertung (neutraler Hinweis, kein Fehler) */
  zuWenig?: boolean;
  /** modell „punkte“: Das Ergebnis liest das Kind selbst ab, die Oberfläche zeigt weder Gerade noch Meldung dazu */
  nurPunkte?: boolean;
  ergebnis: AuswertungErgebnis | { fehler: string };
}

/** Auswertung rechnen: Punkte, Ausgleichsgerade (durch den Ursprung oder frei), Ergebnisgröße */
const ZAHLWORT = ["null", "eine", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"];

/** Auswertungs-Wächter: Meldung, wenn sich eine Größe aus `konstant` zwischen den Zeilen ändert (Spalten aus `werte`, Regler aus `einstellung`); Zeilen ohne Angabe (alte Tabellen) zählen nicht */
export function konstanzFehler(konstant: readonly string[], zeilen: readonly Zeile[], namen?: Record<string, string>): string | null {
  const name = (id: string) => namen?.[id] ?? id;
  const liste = (ids: string[]) => (ids.length <= 1 ? ids.map(name).join("") : `${ids.slice(0, -1).map(name).join(", ")} und ${name(ids[ids.length - 1]!)}`);
  const geaendert = konstant.filter((id) => {
    const v = zeilen.map((z) => (typeof z.werte[id] === "number" ? z.werte[id]! : z.einstellung?.[id])).filter((x): x is number | boolean => x !== undefined);
    if (v.length < 2) return false;
    return v.some((x) => (typeof x === "boolean" || typeof v[0] === "boolean" ? x !== v[0] : Math.abs(x - (v[0] as number)) > 1e-6 * Math.max(Math.abs(x), Math.abs(v[0] as number), 1e-300)));
  });
  if (geaendert.length === 0) return null;
  return `Für diese Auswertung muss ${liste([...konstant])} bei allen Messungen gleich sein. In deiner Tabelle ${geaendert.length === 1 ? "ändert sich" : "ändern sich"} ${liste(geaendert)}.`;
}

/** `mindest`: Zahl der Messungen, die das Level verlangt; gerechnet wird ab so vielen Punkten, mindestens aber ab drei */
export function auswerten(def: AuswertungDef, tab: Messtabelle, mindest = 3, namen?: Record<string, string>): AuswertungLauf {
  const zeilen = tab.zeilen.filter((z) => zeileGueltig(z));
  const punkte = def.punkte(zeilen).filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
  if (def.modell === "punkte") {
    const w = def.konstant ? konstanzFehler(def.konstant, zeilen, namen) : null;
    return w ? { def, punkte, fit: null, ergebnis: { fehler: w } } : { def, punkte, fit: null, nurPunkte: true, ergebnis: { fehler: "" } };
  }
  const noetig = Math.max(3, mindest);
  if (punkte.length < noetig) return { def, punkte, fit: null, zuWenig: true, ergebnis: { fehler: `Bisher ${punkte.length === 1 ? "1 Messung" : punkte.length + " Messungen"}. Für die Auswertung brauchst du ${ZAHLWORT[noetig] ?? noetig} oder mehr.` } };
  const wechsel = def.konstant ? konstanzFehler(def.konstant, zeilen, namen) : null;
  if (wechsel) return { def, punkte, fit: null, ergebnis: { fehler: wechsel } };
  const fit = def.modell === "kurve" ? def.kurve?.(punkte, zeilen) ?? null : fitModel(def.modell, punkte);
  if (!fit) return { def, punkte, fit: null, ergebnis: { fehler: "Die Messwerte lassen sich nicht auswerten." } };
  const ergebnis = def.ergebnis?.(fit, zeilen) ?? { fehler: "" };
  // Ohne gültiges Ergebnis keine Gerade und keine Steigung (die Punkte bleiben sichtbar)
  return { def, punkte, fit: "fehler" in ergebnis && ergebnis.fehler ? null : fit, ergebnis };
}

/** Zahl als „1,76 · 10¹¹“ in LaTeX: Mantisse mit Komma, Zehnerpotenz */
export function wissenschaftlichTex(wert: number, stellen = 3): string {
  if (wert === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(wert)));
  const m = wert / 10 ** e;
  const mt = m.toFixed(Math.max(0, stellen - 1)).replace(".", "{,}");
  return e === 0 ? mt : `${mt} \\cdot 10^{${e}}`;
}

/** Zahl in Anzeigeform mit `stellen` gültigen Ziffern, Komma; sehr große und kleine Beträge als Zehnerpotenz in LaTeX (sonst gewöhnliche Schreibweise) */
export function zahlTex(wert: number, stellen = 3): string {
  if (wert === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(wert)));
  if (e < -3 || e > 5) return wissenschaftlichTex(wert, stellen);
  const nachKomma = Math.max(0, stellen - 1 - e);
  return wert.toFixed(nachKomma).replace(".", "{,}").replace("-", "−");
}

/** Gewöhnlicher Text mit `stellen` gültigen Ziffern (Komma, Minus); bei sehr kleinen oder großen Beträgen „1,23·10⁻⁴“ */
export function zahlText(wert: number, stellen = 3): string {
  if (!Number.isFinite(wert)) return "–";
  if (wert === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(wert)));
  if (e < -3 || e > 5) {
    const m = (wert / 10 ** e).toFixed(Math.max(0, stellen - 1)).replace(".", ",").replace("-", "−");
    const hoch = String(e).replace("-", "⁻").replace(/\d/g, (c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)]!);
    return `${m}·10${hoch}`;
  }
  return wert.toFixed(Math.max(0, stellen - 1 - e)).replace(".", ",").replace("-", "−");
}
