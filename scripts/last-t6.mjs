// Lastskript für T6 (Plan einheitliche Anmeldung, Paket 12b, Übersichten Runde 3, Nr. 22): misst die Antwortzeiten der Schulübersicht am Koordinator
// und prüft die Annahme, dass Anmeldungen und Schreibzugriffe die Kennzahlen-Schicht NICHT leeren (cache.ts: invalidateAll bei schreibenden
// Anfragen, aber die Kennzahlen-Schicht hängt an eigenen Tags und einer Zeit-Frist). Läuft nur gegen ein TESTSYSTEM, nie gegen die Produktion.
//
//   T6_URL=https://<testsystem> T6_COOKIE='<Konto-Cookie einer Plattform-Administration>' T6_LIMITS_OK=1 node scripts/last-t6.mjs [--trocken]
//
// Einstellungen (Umgebung, nie als Argument; Cookie-Werte werden nie ausgegeben):
//   T6_URL          Adresse des Testsystems (Pflicht). Erlaubt: localhost, 127.0.0.1, [::1] oder ein Name mit einem Teil „test“, „staging“,
//                   „dev“ oder „qa“ (getrennt durch Punkt oder Bindestrich). Alles andere wird abgelehnt, ebenso der Pfad der Produktion.
//   T6_COOKIE       Cookie der Konto-Sitzung einer Plattform-Administration im Testsystem (Pflicht; nur diese sieht die Stufe 2)
//   T6_LIMITS_OK=1  Bestätigung, dass der Testcontainer Limits trägt (cpus, mem_limit; Paket 0) und außerhalb der Schulzeit gemessen wird (Pflicht)
//   T6_STOERER      optional: Pfad zu einer JSON-Datei mit Aufrufen, die zwischen den Messungen laufen (Anmeldungen und Schreibzugriffe
//                   des Testsystems): [{ "methode": "POST", "pfad": "/mathe/api/…", "body": {…}, "cookieEnv": "T6_COOKIE_KIND" }, …].
//                   Die Cookies stehen in den benannten Umgebungsvariablen. Ohne Datei wird nur die Zeit-Frist geprüft.
//   T6_RUNDEN       Wiederholungen der warmen Messung (Standard 5, höchstens 20)
//   T6_MAX_SEKUNDEN Gesamtdauer, danach Abbruch (Standard 300, höchstens 900)
// Ausgang 0: Zielzeiten und Annahme erfüllt; 1: verfehlt; 2: Aufruf abgelehnt (nichts gesendet).
// Zielzeiten (Plan 8.2): Schule kalt unter 10 s bis „alle Teile da“ (die erste Antwort darf früher mit `wird-gerechnet` kommen), warm unter 1 s.
// Last: ein Aufruf nach dem anderen (kein paralleler Ansturm), Störer nacheinander, Pause 200 ms. Nie mehr als T6_RUNDEN * (1 + Störer) Aufrufe.

import { fertig } from "./last-t6-fertig.mjs";

const trocken = process.argv.includes("--trocken");
const abbruch = (text) => { console.error(`T6 abgelehnt: ${text}`); process.exit(2); };

const roh = process.env.T6_URL ?? "";
let basis;
try { basis = new URL(roh); } catch { abbruch("T6_URL fehlt oder ist keine Adresse."); }
if (!/^https?:$/.test(basis.protocol)) abbruch("nur http und https.");
const host = basis.hostname.toLowerCase();
const lokal = ["localhost", "127.0.0.1", "[::1]", "::1"].includes(host) || host.endsWith(".localhost");
const testName = /(^|[.-])(test|staging|dev|qa)([.-]|$)/.test(host);
if (!lokal && !testName) abbruch("T6 läuft nur gegen ein Testsystem (localhost oder ein Name mit test, staging, dev oder qa).");
if (process.env.T6_LIMITS_OK !== "1") abbruch("T6_LIMITS_OK=1 fehlt: Limits des Testcontainers (cpus, mem_limit) setzen und außerhalb der Schulzeit messen.");
const cookie = process.env.T6_COOKIE ?? "";
if (!cookie) abbruch("T6_COOKIE fehlt (Konto-Sitzung einer Plattform-Administration im Testsystem).");

const runden = Math.min(20, Math.max(1, Number(process.env.T6_RUNDEN ?? 5) || 5));
const maxMs = Math.min(900, Math.max(30, Number(process.env.T6_MAX_SEKUNDEN ?? 300) || 300)) * 1000;
let stoerer = [];
if (process.env.T6_STOERER) {
  const fs = await import("node:fs");
  try { stoerer = JSON.parse(fs.readFileSync(process.env.T6_STOERER, "utf8")); } catch { abbruch("T6_STOERER ist nicht lesbar oder kein JSON."); }
  if (!Array.isArray(stoerer) || stoerer.length > 20) abbruch("T6_STOERER: eine Liste mit höchstens 20 Aufrufen.");
  for (const s of stoerer) {
    if (!/^(GET|POST|PUT|PATCH|DELETE)$/.test(s?.methode) || typeof s?.pfad !== "string" || !s.pfad.startsWith("/") || s.pfad.includes("..")) abbruch("T6_STOERER: Aufruf ohne gültige Methode oder Pfad.");
    if (s.cookieEnv !== undefined && (!/^[A-Z0-9_]+$/.test(s.cookieEnv) || !process.env[s.cookieEnv])) abbruch("T6_STOERER: cookieEnv nennt keine gesetzte Umgebungsvariable.");
  }
}

const ziel = (pfad) => new URL(pfad, basis).toString();
const jetzt = () => performance.now();
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = jetzt();
const ueberzeit = () => jetzt() - t0 > maxMs;

async function ruf(methode, pfad, o = {}) {
  const start = jetzt();
  const antwort = await fetch(ziel(pfad), {
    method: methode,
    headers: { ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.body !== undefined ? { "content-type": "application/json", origin: basis.origin } : {}) },
    body: o.body !== undefined ? JSON.stringify(o.body) : undefined,
    redirect: "manual",
  });
  let json = null;
  try { json = await antwort.json(); } catch { /* keine JSON-Antwort */ }
  return { status: antwort.status, ms: jetzt() - start, json };
}
const schule = (nachfrage) => ruf("GET", `/api/konto/uebersicht/schule${nachfrage ? "?nachfrage=1" : ""}`, { cookie });
const sek = (ms) => `${(ms / 1000).toFixed(2)} s`;
const median = (z) => { const s = [...z].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };

console.log(`T6 gegen ${basis.origin}: ${runden} Runden, ${stoerer.length} Störer, höchstens ${maxMs / 1000} s${trocken ? " (trocken: es wird nichts gesendet)" : ""}`);
if (trocken) process.exit(0);

let fehler = 0;
const fehl = (text) => { console.log(`  verfehlt: ${text}`); fehler++; };

// 1. Kalt: die erste Anfrage nach dem Start der Messung, dann Nachfragen (zählen nicht) bis „alle Teile da“
const erste = await schule(false);
console.log(`kalt, erste Antwort: HTTP ${erste.status} nach ${sek(erste.ms)}`);
if (erste.status !== 200) { console.log("  Antwort nicht 200, Messung abgebrochen."); process.exit(1); }
let bisFertig = erste.ms;
let stand = erste.json?.stand;
let vollstaendig = fertig(erste.json);
while (!vollstaendig && !ueberzeit() && jetzt() - t0 < 120_000) {
  await pause(1000);
  const nach = await schule(true);
  bisFertig = jetzt() - t0;
  if (nach.status === 200) { vollstaendig = fertig(nach.json); stand = nach.json?.stand ?? stand; }
}
console.log(`kalt, bis alle Teile da: ${vollstaendig ? sek(bisFertig) : "nicht erreicht"}`);
if (!vollstaendig) fehl("Stufe 2 wurde nicht fertig");
else if (bisFertig > 10_000) fehl(`Schule kalt über 10 s (${sek(bisFertig)})`);

// 2. Warm: gleiche Anfrage wiederholt, dazwischen die Störer (Anmeldungen, Schreibzugriffe). Der Stand darf sich nicht ändern.
const zeiten = [];
let standGeaendert = 0;
for (let i = 0; i < runden && !ueberzeit(); i++) {
  for (const s of stoerer) {
    await ruf(s.methode, s.pfad, { cookie: s.cookieEnv ? process.env[s.cookieEnv] : undefined, body: s.body }).catch(() => null);
    await pause(200);
  }
  const r = await schule(true);
  zeiten.push(r.ms);
  if (r.status !== 200) fehl(`Runde ${i + 1}: HTTP ${r.status}`);
  else if (r.json?.stand !== undefined && stand !== undefined && r.json.stand !== stand) { standGeaendert++; stand = r.json.stand; }
  await pause(200);
}
console.log(`warm: ${zeiten.length} Aufrufe, Median ${sek(median(zeiten))}, längster ${sek(Math.max(0, ...zeiten))}`);
if (median(zeiten) > 1000) fehl(`Schule warm über 1 s (Median ${sek(median(zeiten))})`);
if (stoerer.length) {
  console.log(`Annahme „Anmeldungen und Schreibzugriffe leeren die Kennzahlen nicht“: Stand in ${standGeaendert} von ${zeiten.length} Runden neu gerechnet`);
  if (standGeaendert > 0) fehl("die Kennzahlen-Schicht wurde durch Störer neu gerechnet (Frist von 15 Minuten nicht abgewartet?)");
}
if (ueberzeit()) fehl("Zeitbudget aufgebraucht");
console.log(fehler ? `T6: ${fehler} Zielzeit(en) oder Annahme(n) verfehlt` : "T6: Zielzeiten und Annahme erfüllt");
process.exit(fehler ? 1 : 0);
