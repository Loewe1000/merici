// Manuelles Prüfskript: lässt den Testsatz der Sätze (server/ki/testsatz-satz.json, A und B) gegen einen ECHTEN Anbieter laufen: Die KI liefert Merkmale,
// der Vergleich mit der Musterlösung ist deterministisch. Gezählt wird, wie oft das Urteil dem erwarteten entspricht und wie oft die Antwort unbrauchbar war
// (unklar). Nicht Teil der Tests. Aufruf im Ordner apps/merici-physik:
//   KI_ANBIETER=schul SCHUL_KI_URL=https://ki.example.de SCHUL_KI_KEY=… npx tsx scripts/ki-testsatz-satz.ts
//   KI_ANBIETER=openrouter OPENROUTER_KEY=… [OPENROUTER_MODELL=a,b,c] npx tsx scripts/ki-testsatz-satz.ts
import { readFileSync } from "node:fs";
import { SatzOpenRouterAnbieter, SatzSchulKiAnbieter, type SatzAnbieter } from "../server/ki/satz-anbieter.ts";
import { aufgabeGueltig, vergleiche, type SatzAufgabe } from "../src/content/physik/satz-wissen.ts";

interface Fall { aufgabe: SatzAufgabe; text: string; soll: "richtig" | "falsch"; grund?: string }
const satz = JSON.parse(readFileSync(new URL("../server/ki/testsatz-satz.json", import.meta.url), "utf8")) as { wandler: Fall[]; erhaltung: Fall[] };

function anbieter(): SatzAnbieter {
  if ((process.env.KI_ANBIETER ?? "schul") === "openrouter") {
    const key = process.env.OPENROUTER_KEY;
    if (!key) throw new Error("OPENROUTER_KEY fehlt");
    return new SatzOpenRouterAnbieter({ apiKey: key, modell: process.env.OPENROUTER_MODELL, url: "https://openrouter.ai/api/v1/chat/completions", zeitlimitMs: 12000, gesamtMs: 45000 });
  }
  const url = process.env.SCHUL_KI_URL, key = process.env.SCHUL_KI_KEY;
  if (!url || !key) throw new Error("SCHUL_KI_URL und SCHUL_KI_KEY fehlen");
  return new SatzSchulKiAnbieter({ url, apiKey: key, zeitlimitMs: 20000 });
}

const ki = anbieter();
for (const art of ["wandler", "erhaltung"] as const) {
  let treffer = 0, unklar = 0, falsch = 0, ms = 0;
  for (const fall of satz[art]) {
    const aufgabe = aufgabeGueltig(fall.aufgabe)!;
    const e = await ki.merkmale(art, fall.text);
    ms += e.ms;
    const ist = e.status === "ok" && e.merkmale ? vergleiche(aufgabe, e.merkmale).v : "unklar";
    const ok = ist === fall.soll;
    if (ok) treffer++; else if (ist === "unklar") unklar++; else falsch++;
    console.log(`${ok ? "ok    " : ist === "unklar" ? "unklar" : "FALSCH"} ${art.padEnd(9)} soll=${fall.soll.padEnd(7)} ist=${ist.padEnd(7)} ${e.ms}ms ${JSON.stringify(fall.text)}${e.status !== "ok" ? ` (${e.diagnose?.ursache ?? e.grund})` : ""}`);
  }
  const n = satz[art].length;
  console.log(`\n${art} (${ki.name}): ${treffer}/${n} Treffer (${Math.round((100 * treffer) / n)} %), ${unklar} unklar (kein Versuch), ${falsch} falsch beurteilt, mittlere KI-Zeit ${Math.round(ms / n)} ms\n`);
}
