// Prüfung eines gebauten Rätsels (Selbsttest, Tests): Ist es lösbar, ist nichts geschenkt, verraten die Tipps nicht alles?
import type { Task } from "../types";
import { eigeneArt, eigeneForm } from "./arten";
import { tippsVon, tippVerraet } from "./aufgabe";
import { gleicherStand, feldNamen, feldZahl, leererStand, naechsterWert, nurKnoepfe, plaetzeVon, standPasst, stellText } from "./brett";
import { raetselVon } from "./fach";
import { messwerte, pruefeVersuch, ueberraschungVon } from "./regeln";
import type { GrundStand, KnobelRaetsel, Stand } from "./typen";

const STRICH = /—| – /;

/** Mängel in Worten; leer = in Ordnung. Für Aufgaben ohne Knobelbrett immer leer. */
export function knobelMaengel(task: Pick<Task, "steps">): string[] {
  const knoten = task.steps.flatMap((step) => step.content.filter((node) => node.t === "knobel"));
  if (!knoten.length) return [];
  const raetsel = raetselVon(task);
  if (!raetsel || knoten.length !== 1) return ["Ein Rätsel hat genau einen Schritt mit genau einem Knobelbrett."];
  const step = task.steps[0], maengel: string[] = [];
  const { brett, loesung } = raetsel;
  if (!standPasst(brett, loesung)) return ["Die Musterlösung passt nicht zum Brett."];
  try {
    const befund = pruefeVersuch(raetsel, loesung);
    if (befund.status !== "ok") maengel.push(`Die Musterlösung gilt nicht als richtig: ${befund.meldung ?? befund.status}`);
    if (pruefeVersuch(raetsel, leererStand(brett)).status === "ok") maengel.push("Das leere Brett gilt schon als richtig.");
    if (messwerte(raetsel, loesung).some((zeile) => zeile.offen)) maengel.push("Ein Messwert der Musterlösung fehlt (Messung angemeldet? Daten richtig?).");
  } catch (fehler) { maengel.push(fehler instanceof Error ? fehler.message : String(fehler)); }
  // Karten mit eigenen Sätzen und Tipps je Lösung
  if (/\{\d+\}|(^|\s)\?/.test(raetsel.ueberraschungen ? ueberraschungVon(raetsel, loesung) ?? "" : "")) maengel.push("Der Satz nach dem Lösen hat eine Lücke (Messwert offen).");
  for (const eintrag of raetsel.tippJeLoesung ?? []) {
    if (!standPasst(brett, eintrag.loesung) || pruefeVersuch(raetsel, eintrag.loesung).status !== "ok") maengel.push("Eine Lösung in tippJeLoesung gilt nicht als richtig.");
    if (tippVerraet(brett, eintrag.loesung, eintrag.tipp)) maengel.push(`Der Tipp „${eintrag.tipp}“ verrät die ganze Lösung.`);
  }
  if (brett.art === "karten" && brett.schmal && plaetzeVon({ ...brett, teile: brett.schmal.teile }).length !== plaetzeVon(brett).length) maengel.push("Die Anordnung für schmale Bildschirme hat andere Plätze.");
  maengel.push(...(eigeneArt(brett.art)?.maengel?.(brett, loesung) ?? []), ...(eigeneForm(brett)?.maengel?.(brett, loesung) ?? []));
  if (!istStand(loesung)) maengel.push("Der Server würde die Musterlösung beim Melden ablehnen (istStand).");
  if (raetsel.ablauf && !(raetsel.ablauf.dauer > 0 && raetsel.ablauf.dauer <= 4)) maengel.push("Ein Ablauf nach dem Prüfen dauert höchstens 4 Sekunden.");
  if (!raetsel.formeln && ((brett.art === "karten" && brett.karten.some((k) => k.form === "term" || k.bruch)) || (brett.art === "zahlen" && !!brett.gruppen))) maengel.push("Bruchkarten, Terme und Bruchfelder brauchen formeln: true (sonst stehen Brüche in Meldungen mit Schrägstrich).");
  if (brett.art === "zahlen") {
    const namen = brett.felder.map((f) => f.name), drin = brett.gruppen?.flatMap(feldNamen);
    if (drin && (drin.length !== namen.length || namen.some((n) => !drin.includes(n)))) maengel.push("Jedes Feld kommt in gruppen genau einmal vor.");
    if (brett.felder.some((f) => f.vorn && (nurKnoepfe(f) || f.genau))) maengel.push("Ein Feld mit fester 0 vor dem Komma hat Tasten und keine feste Länge.");
  }
  // nach dem Speichern als JSON muss alles gleich sein (keine Funktionen, kein undefined in Listen)
  if (JSON.stringify(JSON.parse(JSON.stringify(raetsel))) !== JSON.stringify(raetsel) || !gleicherStand(loesung, JSON.parse(JSON.stringify(loesung)) as Stand)) maengel.push("Das Rätsel übersteht das Speichern nicht (nur reine Daten erlaubt).");
  const tipps = tippsVon(step);
  if (tipps.length !== 3) maengel.push(`Es braucht drei Tipps, hier sind ${tipps.length}.`);
  if (new Set(tipps).size !== tipps.length) maengel.push("Zwei Tipps sind gleich.");
  tipps.forEach((tipp, i) => { if (tippVerraet(brett, loesung, tipp)) maengel.push(`Tipp ${i + 1} verrät die ganze Lösung.`); });
  if ((step.worked?.length ?? 0) < 2) maengel.push("Der Weg zur Lösung braucht mindestens zwei Zeilen.");
  for (const text of [step.instruction, ...tipps, raetsel.ueberraschung ?? "", raetsel.regelzeile ?? "", ...(raetsel.ueberraschungen ?? []).map((u) => u.text), ...(raetsel.tippJeLoesung ?? []).map((t) => t.tipp), ...(step.worked ?? []).flatMap((zeile) => [zeile.title, zeile.text])]) if (typeof text === "string" && STRICH.test(text)) maengel.push(`Gedankenstrich in „${text}“.`);
  return maengel;
}

/** Stände, die ein Zug von der Musterlösung entfernt sind (für Beispielprotokolle und Tests) */
export function nachbarn(raetsel: KnobelRaetsel): Stand[] {
  const brett = raetsel.brett, eigen = eigeneArt(brett.art);
  if (eigen) return eigen.nachbarn(brett, raetsel.loesung);
  const s = raetsel.loesung as GrundStand;
  switch (s.art) {
    case "karten": if (brett.art === "karten" && brett.schalter) return s.plaetze.map((k, i) => ({ ...s, plaetze: s.plaetze.map((q, j) => (j === i ? (k === null ? i : null) : q)) }));
      return [
        ...s.plaetze.slice(1).map((_, i) => ({ ...s, plaetze: s.plaetze.map((k, j) => (j === i ? s.plaetze[i + 1] : j === i + 1 ? s.plaetze[i] : k)) })),
        // eine gelegte Karte gegen eine unbenutzte
        ...(brett.art === "karten" ? brett.karten.flatMap((_, neu) => (s.plaetze.includes(neu) ? [] : s.plaetze.flatMap((k, i) => (k === null ? [] : [{ ...s, plaetze: s.plaetze.map((q, j) => (j === i ? neu : q)) }])))) : []),
      ];
    case "faerben": return s.farben.flatMap((f, i) => (f === 0 || (brett.art === "faerben" && brett.fest?.some(([x, y]) => y * brett.spalten + x === i)) ? [] : [{ ...s, farben: s.farben.map((q, j) => (j === i ? 0 : q)) }]));
    case "punkte": return s.punkte.length > 1 ? s.punkte.map((_, i) => ({ ...s, punkte: s.punkte.filter((_, j) => j !== i) })) : s.punkte.map(([x, y]): Stand => ({ ...s, punkte: [[x > 0 ? x - 1 : x + 1, y]] }));
    case "bauen": return s.hoehen.flatMap((h, i) => (h === 0 || (brett.art === "bauen" && brett.fest?.some(([x, y]) => y * brett.spalten + x === i)) ? [] : [{ ...s, hoehen: s.hoehen.map((q, j) => (j === i ? h - 1 : q)) }]));
    // Kommafelder und Felder mit Schloss
    case "zahlen": if (brett.art === "zahlen" && brett.felder.some((f) => f.komma || f.fest !== undefined || f.vorzeichen)) return brett.felder.flatMap((f, i) => { const wert = feldZahl(s.texte[i]); return f.fest !== undefined || wert === null ? [] : ([1, -1] as const).map((um) => ({ ...s, texte: s.texte.map((q, j) => (j === i ? stellText(f, naechsterWert(f, q, um)) : q)) })); });
      return s.texte.flatMap((t, i) => (/^-?\d+$/.test(t) ? [1, -1].map((um) => ({ ...s, texte: s.texte.map((q, j) => (j === i ? String(Math.max(0, Number(t) + um)).padStart(brett.art === "zahlen" && brett.felder[i]?.genau ? t.length : 1, "0") : q)) })) : []));
  }
}
/** nahe an der Musterlösung und wirklich falsch (bei „so klein wie möglich“: noch nicht der beste Wert); keiner gefunden = null */
export const fastRichtig = (raetsel: KnobelRaetsel, zufall: () => number): Stand | null => {
  const passend = nachbarn(raetsel).filter((stand) => standPasst(raetsel.brett, stand)), mit = (status: string) => passend.filter((stand) => pruefeVersuch(raetsel, stand).status === status);
  const falsch = mit("falsch"), auswahl = falsch.length ? falsch : mit("mehr");
  return auswahl.length ? auswahl[Math.floor(zufall() * auswahl.length)] : null;
};

const kurz = (n: unknown, bis = 1000): boolean => typeof n === "number" && Number.isInteger(n) && Math.abs(n) <= bis;
/** Sieht ein Wert von außen aus wie der Stand eines Bretts? (Meldungen: ohne die Aufgabe daneben) */
export function istStand(wert: unknown): wert is Stand {
  const s = wert as Record<string, unknown> | null;
  if (!s || typeof s !== "object" || Array.isArray(s)) return false;
  const reihe = (liste: unknown, gut: (x: unknown) => boolean) => Array.isArray(liste) && liste.length <= 900 && liste.every(gut);
  switch (s.art) {
    case "karten": return reihe(s.plaetze, (k) => k === null || kurz(k));
    case "faerben": return reihe(s.farben, (f) => kurz(f, 3));
    case "punkte": return reihe(s.punkte, (p) => Array.isArray(p) && p.length === 2 && p.every((x) => kurz(x))) && (s.gestrichen === undefined || reihe(s.gestrichen, (i) => kurz(i, 20)));
    case "bauen": return reihe(s.hoehen, (h) => kurz(h, 20));
    case "zahlen": return reihe(s.texte, (t) => typeof t === "string" && t.length <= 12);
    default: return typeof s.art === "string" && JSON.stringify(s).length <= 8000 && (eigeneArt(s.art)?.istStand(s) ?? false);
  }
}
