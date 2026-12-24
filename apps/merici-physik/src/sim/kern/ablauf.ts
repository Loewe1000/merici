// Ablauf eines Levels: Das Kind sieht immer nur den Schritt, der dran ist. Die Schritte folgen aus dem Zieltyp; `KursLevel.ablauf` teilt die Arbeit am Versuch
// weiter auf (möglichst ein Regler je Schritt) und gibt jedem Schritt einen kurzen Satz. Reine Logik ohne Oberfläche (die steht in kursui/LevelAnsicht.tsx).
import { angeboteneAuswertungen, bedingungsTeile, ergebnisMesswerte, levelStart, messBedingungErfuellt, messwerteFuerZiel, type Bedingung, type KursLevel, type MessBedingung, type TunSchritt } from "./kurs";
import { offeneAblesungen } from "./messtabelle";
import type { Messtabelle, ReglerDef, SimDef, SimZustand } from "./typen";

export type SchrittArt = "vermuten" | "planen" | "tun" | "auswerten" | "erklaeren" | "ursache";

export interface Schritt {
  art: SchrittArt;
  /** ein bis zwei Wörter für die Schrittleiste */
  titel: string;
  /** kurzer Satz; ohne Angabe steht der ganze Aufgabentext */
  text?: string;
  /** Regler, die der Schritt zeigt; ohne Angabe alle freien Hauptregler */
  regler?: readonly string[];
  /** Bild, das der Schritt zuerst zeigt: „buehne“, „auswertung“ oder die Id einer Karte */
  bild?: string;
  dazu?: string;
  ansicht?: string;
  /** muss erfüllt sein, bevor es weitergeht */
  bis?: readonly (Bedingung | MessBedingung)[];
  /** letzter Schritt am Versuch */
  letzter?: boolean;
}

const TITEL: Record<KursLevel["ziel"]["typ"], string> = { vorhersage: "Ausprobieren", ergebnis: "Messen", messreihe: "Messen", kontrollreihe: "Messen", zustand: "Einstellen", fehlersuche: "Fehler beheben" };

/** Muss für das Ergebnis erst gemessen werden? Sonst stehen Versuch und Eingabe in einem Schritt */
export const misstErst = (level: KursLevel): boolean => level.ziel.typ === "ergebnis" && !!level.ziel.mindest;

export function schritteVon(level: KursLevel): Schritt[] {
  const ziel = level.ziel;
  const eigene: TunSchritt[] = level.ablauf?.tun?.length ? level.ablauf.tun : [{ titel: TITEL[ziel.typ] }];
  const tun = eigene.map((s, i): Schritt => ({ art: "tun", ...s, ...(i === eigene.length - 1 ? { letzter: true } : {}) }));
  return [
    ...(ziel.typ === "vorhersage" ? [{ art: "vermuten", titel: "Vermuten", text: level.ablauf?.vermuten, bild: tun[0]!.bild, ansicht: tun[0]!.ansicht } satisfies Schritt] : []),
    ...(level.messplan ? [{ art: "planen", titel: "Planen", bild: tun[0]!.bild, ansicht: tun[0]!.ansicht } satisfies Schritt] : []),
    ...tun,
    ...(misstErst(level) ? [{ art: "auswerten", titel: "Auswerten", text: level.ablauf?.auswerten, regler: [], bild: "auswertung" } satisfies Schritt] : []),
    ...(ziel.typ === "vorhersage" ? [{ art: "erklaeren", titel: "Erklären", regler: tun[tun.length - 1]!.regler } satisfies Schritt] : []),
    ...(ziel.typ === "fehlersuche" ? [{ art: "ursache", titel: "Ursache", regler: [] } satisfies Schritt] : []),
  ];
}

const zahlVon = (z: SimZustand, id: string) => { const v = z[id]; return typeof v === "boolean" ? (v ? 1 : 0) : v; };
/** Gibt es den Regler in diesem Zustand (ReglerDef.wenn, versteckt)? */
export const reglerDa = (r: ReglerDef, z: SimZustand): boolean => !r.versteckt && (!r.wenn || [r.wenn].flat().every((w) => w.in.includes(zahlVon(z, w.id) as number)));

/** Freie Regler eines Levels im Startzustand; mit `alle` auch Zusatzregler und Fehlerquellen */
export function freieRegler(def: SimDef, level: KursLevel, alle = false): ReglerDef[] {
  const z = levelStart(def, level);
  return def.regler.filter((r) => reglerDa(r, z) && r.id !== def.bildRegler?.id && !(level.setup.gesperrt ?? []).includes(r.id) && (alle || (r.gruppe ?? "haupt") === "haupt" || (r.gruppe === "fehler" && level.ziel.typ === "fehlersuche")));
}

/** Messwerte: wie viele da sind und wie viele das Level verlangt (null: keine Mindestzahl) */
export function messStand(level: KursLevel, def: SimDef, tabelle: Messtabelle): { da: number; soll: number } | null {
  const ziel = level.ziel;
  if (ziel.typ === "messreihe" || ziel.typ === "kontrollreihe") return { da: messwerteFuerZiel(ziel, tabelle), soll: ziel.n };
  if (ziel.typ === "ergebnis" && ziel.mindest) return { da: Math.max(0, ...angeboteneAuswertungen(level, def).map((a) => ergebnisMesswerte(a, tabelle))), soll: ziel.mindest };
  return null;
}

/** Wartet der Schritt auf Messwerte? Dann ist „Messwert übernehmen“ der Hauptknopf; sind genug Zeilen da, geht es weiter (ob sie passen, sagt `fehltNoch`) */
export function wartetAufMessung(level: KursLevel, def: SimDef, s: Schritt, tabelle: Messtabelle): boolean {
  if (s.art !== "tun") return false;
  const n = tabelle.zeilen.filter((z) => !offeneAblesungen(z).length).length;
  const liste = [...(s.bis ?? []), ...(s.letzter && level.ziel.typ === "vorhersage" ? level.ziel.versuch ?? [] : [])];
  if (liste.some((b) => "messung" in b && n < b.messung.n && !messBedingungErfuellt(b, tabelle))) return true;
  const st = s.letzter ? messStand(level, def, tabelle) : null;
  return !!st && st.da < st.soll && n < st.soll;
}

const satz = (t: string) => (/[.!?]$/.test(t) ? t : t + ".");

/** Was fehlt noch, bevor der Schritt fertig ist? Leer = es kann weitergehen */
export function fehltNoch(level: KursLevel, def: SimDef, s: Schritt, z: SimZustand, tabelle: Messtabelle): string {
  if (s.art !== "tun") return "";
  const ziel = level.ziel;
  const liste: (Bedingung | MessBedingung)[] = [...(s.bis ?? [])];
  if (s.letzter && ziel.typ === "vorhersage") liste.push(...(ziel.versuch ?? []));
  if (s.letzter && ziel.typ === "fehlersuche") liste.push(...ziel.bedingungen);
  const offen = liste.flatMap((b) => {
    if ("messung" in b) return messBedingungErfuellt(b, tabelle) ? [] : [satz(b.offen ?? `Noch offen: ${b.beschreibung}`)];
    return bedingungsTeile(def, z, [b]).filter((t) => !t.ok).map((t) => satz(t.meldung ?? `Noch offen: ${t.text}`));
  });
  if (offen.length) return [...new Set(offen)].join(" ");
  const st = s.letzter ? messStand(level, def, tabelle) : null;
  if (st && ziel.typ === "ergebnis" && st.da < st.soll) {
    const fehlt = st.soll - st.da, art = angeboteneAuswertungen(level, def)[0]?.x.symbol === "t" ? "zu verschiedenen Zeiten" : "mit verschiedenen Einstellungen";
    return `Dir ${fehlt === 1 ? "fehlt noch 1 Messwert" : `fehlen noch ${fehlt} Messwerte`} ${art} (${st.da} von ${st.soll}).`;
  }
  return "";
}
