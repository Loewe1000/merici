// Manuelles Prüfskript: lässt den Testsatz (server/ki/testsatz.json) durch das Urteil laufen, gegen einen ECHTEN Anbieter.
// Nicht Teil der Tests. Aufruf im Ordner apps/merici-physik:
//   KI_ANBIETER=schul SCHUL_KI_URL=https://ki.example.de SCHUL_KI_KEY=… npx tsx scripts/ki-testsatz.ts [--ohne-liste] [--nur-ki]
//   KI_ANBIETER=openrouter OPENROUTER_KEY=… [OPENROUTER_MODELL=…] npx tsx scripts/ki-testsatz.ts --ohne-liste
// --ohne-liste: Liste und Wissensbasis überspringen, die KI wird bei jedem Fall allein gemessen (Vorfilter bleibt aktiv).
// --nur-ki: nur Fälle mit "nurKi" (Geräte, die nicht in der Liste stehen).
import { readFileSync } from "node:fs";
import { beurteile } from "../server/ki/urteil.ts";
import { SchulKiAnbieter } from "../server/ki/schul-ki.ts";
import { OpenRouterAnbieter } from "../server/ki/openrouter.ts";
import type { KiAnbieter } from "../server/ki/anbieter.ts";
import type { Frage } from "../src/content/physik/geraete-wissen.ts";

interface Fall { frage: Frage; antwort: string; soll: "richtig" | "falsch" | "hinweis"; notiz?: string; nurKi?: boolean }

const argumente = new Set(process.argv.slice(2));
const faelle = JSON.parse(readFileSync(new URL("../server/ki/testsatz.json", import.meta.url), "utf8")) as Fall[];

function anbieter(): KiAnbieter {
  const art = process.env.KI_ANBIETER ?? "schul";
  if (art === "openrouter") {
    const key = process.env.OPENROUTER_KEY;
    if (!key) throw new Error("OPENROUTER_KEY fehlt");
    return new OpenRouterAnbieter({ apiKey: key, modell: process.env.OPENROUTER_MODELL });
  }
  const url = process.env.SCHUL_KI_URL, key = process.env.SCHUL_KI_KEY;
  if (!url || !key) throw new Error("SCHUL_KI_URL und SCHUL_KI_KEY fehlen");
  return new SchulKiAnbieter({ url, apiKey: key });
}

const ki = anbieter();
const ausgewaehlt = faelle.filter((f) => !argumente.has("--nur-ki") || f.nurKi);
let treffer = 0, offen = 0, falschUrteil = 0, sicher = 0, ms = 0;
for (const fall of ausgewaehlt) {
  const u = await beurteile(fall.antwort, fall.frage, { ki, ohneListe: argumente.has("--ohne-liste") });
  const ist = u.ruling === null ? "hinweis" : u.ruling.v;
  const e = u.einordnung;
  if (e) { ms += e.ms; if (e.sicher) sicher++; }
  const ok = ist === fall.soll;
  if (ok) treffer++; else if (ist === "offen") offen++; else falschUrteil++;
  console.log(`${ok ? "ok    " : ist === "offen" ? "offen " : "FALSCH"} soll=${fall.soll.padEnd(8)} ist=${ist.padEnd(8)} quelle=${(u.ruling?.src ?? "-").padEnd(6)} ${JSON.stringify(fall.antwort)}${e ? ` sicher=${e.sicher} ${e.sicherheit ?? "-"} ${e.ms}ms` : ""}`);
}
const n = ausgewaehlt.length;
console.log(`\nAnbieter ${ki.name}: ${treffer}/${n} Treffer (${Math.round((100 * treffer) / n)} %), ${offen} offen (gehen an die Lehrkraft), ${falschUrteil} falsch beurteilt, ${sicher} als sicher eingestuft, mittlere KI-Zeit ${Math.round(ms / Math.max(1, n))} ms`);
