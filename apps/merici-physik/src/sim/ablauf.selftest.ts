// Selbsttest der Schritte (KursLevel.ablauf): Regler und Bilder gibt es, zusammen kommen alle freien Regler vor, Bedingungen erfüllt die Musterlösung,
// jeder Schritt hat einen kurzen Text ohne Gedankenstrich.
import { freieRegler, schritteVon } from "./kern/ablauf";
import { bedingungsTeile, istErklaer, levelStart, messBedingungErfuellt, musterTabelle, type KursLevel } from "./kern/kurs";
import { KURSE } from "./kurse";
import { SIMS } from "./registry";
import type { SimDef } from "./kern/typen";

const STRICH = /\s[–—]\s|—/;
/** Länge ohne LaTeX-Befehle */
const laenge = (t: string) => t.replace(/\\(mathsf|text|frac|cdot|,)/g, "").replace(/[\\{}$]/g, "").length;

export function ablaufFehler(level: KursLevel, def: SimDef): string[] {
  const f: string[] = [];
  const a = level.ablauf;
  const text = (wo: string, t: string | undefined, max: number, noetig = false) => {
    if (!t) { if (noetig) f.push(`${wo}: kurzer Text fehlt`); return; }
    if (laenge(t) > max) f.push(`${wo}: ${laenge(t)} Zeichen, höchstens ${max}`);
    if (STRICH.test(t)) f.push(`${wo}: Gedankenstrich`);
  };
  const arten = new Set(schritteVon(level).map((s) => s.art));
  text("vermuten", a?.vermuten, 200, arten.has("vermuten"));
  text("auswerten", a?.auswerten, 170, arten.has("auswerten"));
  if (a?.vermuten && !arten.has("vermuten")) f.push("vermuten: Das Level hat keine Vorhersage");
  if (a?.auswerten && !arten.has("auswerten")) f.push("auswerten: Das Level hat keinen eigenen Auswerten-Schritt");
  const tun = a?.tun ?? [];
  if (!tun.length) return [...f, "tun fehlt"];
  if (tun.length > 4) f.push("höchstens vier Schritte am Versuch");
  const frei = freieRegler(def, level).map((r) => r.id), alle = freieRegler(def, level, true).map((r) => r.id);
  // Regler mit `wenn` tauchen erst durch andere Regler auf: Sie müssen frei, aber nicht im Start sichtbar sein
  const frei2 = def.regler.filter((r) => !r.versteckt && !(level.setup.gesperrt ?? []).includes(r.id)).map((r) => r.id);
  const genannt = new Set(tun.flatMap((s) => s.regler ?? frei));
  const start = levelStart(def, level), ende = def.normalisiere({ ...start, ...level.musterloesung.zustand });
  const tab = musterTabelle(level, def);
  // Was kein Schritt nennt, steht unter „Mehr“: Die Musterlösung darf es nicht verstellen
  const muster = [level.musterloesung.zustand ?? {}, ...(level.musterloesung.messreihe ?? [])];
  for (const id of frei) if (!genannt.has(id) && muster.some((m) => m[id] !== undefined && m[id] !== start[id])) f.push(`Regler ${id} kommt in keinem Schritt vor, die Musterlösung braucht ihn`);
  tun.forEach((s, i) => {
    const wo = `Schritt ${i + 1} (${s.titel})`;
    if (!s.titel || s.titel.length > 16) f.push(`${wo}: Titel fehlt oder ist länger als 16 Zeichen`);
    if (STRICH.test(s.titel)) f.push(`${wo}: Gedankenstrich im Titel`);
    text(wo, s.text, 170, true);
    for (const id of s.regler ?? []) if (!alle.includes(id) && !frei2.includes(id)) f.push(`${wo}: Regler ${id} gibt es nicht oder er ist gesperrt`);
    if (level.ziel.typ !== "fehlersuche" && (s.regler ?? frei).length > 3) f.push(`${wo}: mehr als drei Regler, auf Schritte aufteilen`);
    if (s.bild && s.bild !== "buehne" && s.bild !== "auswertung" && !level.anzeigen?.includes(s.bild)) f.push(`${wo}: Bild ${s.bild} steht nicht in anzeigen`);
    if (s.dazu && !level.anzeigen?.includes(s.dazu)) f.push(`${wo}: Karte ${s.dazu} steht nicht in anzeigen`);
    if (s.bild === "auswertung" && !level.setup.werkzeuge?.includes("auswertung")) f.push(`${wo}: Das Level hat keine Auswertung`);
    if (s.ansicht && !def.ansichten.some((x) => x.id === s.ansicht)) f.push(`${wo}: Ansicht ${s.ansicht} gibt es nicht`);
    for (const b of s.bis ?? []) {
      if ("messung" in b) { if ("fehler" in tab || !messBedingungErfuellt(b, tab)) f.push(`${wo}: Die Musterlösung erfüllt „${b.beschreibung}“ nicht`); }
      else if (!bedingungsTeile(def, ende, [b]).every((t) => t.ok)) f.push(`${wo}: Die Musterlösung erfüllt „${b.beschreibung}“ nicht`);
    }
  });
  return f;
}

export function runAblaufSelftest(fail: (where: string, message: string) => void): void {
  const fertig = new Set<string>();
  const pruefe = (l: KursLevel) => { if (fertig.has(l.id)) return; fertig.add(l.id); for (const m of ablaufFehler(l, SIMS[l.sim]!.def)) fail(`Ablauf ${l.id}`, m); };
  for (const k of KURSE) for (const l of k.kapitel.flatMap((c) => c.level)) if (!istErklaer(l)) pruefe(l);
  for (const s of Object.values(SIMS)) for (const l of s.level) pruefe(l);
}
