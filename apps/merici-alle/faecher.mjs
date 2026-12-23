// Die Fächer des gemeinsamen Containers und die Umgebung, mit der jedes Fach läuft. Gemeinsam für verteiler.mjs (Server)
// und fach.mjs (Skripte wie admin-reset-password), damit beide dieselbe Datenbank und dieselbe Adresse sehen.

import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Die eine Datenbank aller Fächer (Tabellen <fach>__<name>, packages/kern/server/fach-db); die Einzeldateien in ALLE sind nur noch Quelle der Migration */
export const GESAMT = "merici.sqlite";

/** Erster interner Port, wenn nichts anderes verlangt ist (Mathe 8801, Physik 8802, Informatik 8803, Musik 8804, danach Deutsch, Englisch, Französisch, Spanisch, Latein bis 8809) */
export const FACH_PORT_BASIS_STANDARD = 8801;

/**
 * Basis der internen Fach-Ports: FACH_PORT_BASIS aus der Umgebung, sonst 8801. Die Fächer liegen in der Reihenfolge von ALLE direkt
 * hintereinander (Basis, Basis+1, …). Nur für Tests und Entwicklung gedacht: Mehrere Verteiler auf einem Rechner (parallele Testdateien)
 * brauchen verschiedene Blöcke. Im Betrieb bleibt der Wert ungesetzt. Ein ungültiger Wert bricht ab, er wird nie stillschweigend ersetzt.
 */
export function fachPortBasis(env = process.env, anzahl = 9) {
  const roh = env.FACH_PORT_BASIS?.trim();
  if (!roh) return FACH_PORT_BASIS_STANDARD;
  const n = Number(roh);
  if (!/^\d+$/.test(roh) || !Number.isInteger(n) || n < 1024 || n + anzahl - 1 > 65535) {
    throw new Error(`FACH_PORT_BASIS=${roh} ist ungültig (ganze Zahl von 1024 bis ${65535 - anzahl + 1} erwartet).`);
  }
  return n;
}

const BASIS = fachPortBasis();

/** Fach → Ordner, Datenbankdatei (alte Namen aus Kompatibilität, wie in den einzelnen Containern) und interner Port */
export const ALLE = {
  mathe: { app: "merici-mathe", db: "mericimathe.sqlite", port: BASIS },
  physik: { app: "merici-physik", db: "angelektron.sqlite", port: BASIS + 1 },
  informatik: { app: "merici-informatik", db: "nutrotto.sqlite", port: BASIS + 2 },
  musik: { app: "merici-musik", db: "mericimusik.sqlite", port: BASIS + 3 },
  deutsch: { app: "merici-deutsch", db: "mericideutsch.sqlite", port: BASIS + 4 },
  englisch: { app: "merici-englisch", db: "mericienglisch.sqlite", port: BASIS + 5 },
  franzoesisch: { app: "merici-franzoesisch", db: "mericifranzoesisch.sqlite", port: BASIS + 6 },
  spanisch: { app: "merici-spanisch", db: "mericispanisch.sqlite", port: BASIS + 7 },
  latein: { app: "merici-latein", db: "mericilatein.sqlite", port: BASIS + 8 },
};

/**
 * Quelle der Migration: die bisherige Einzeldatei eines Fachs. Früher konnte FACH__DATABASE_PATH sie verlegen (die Demo hält Mathe
 * so unter eigenem Namen); das gilt weiter, aber nur noch als Quelle. Gleiche Regel in packages/kern/server/merge/faecher.ts (quellDatei).
 */
export function einzelDatei(fach, datenOrdner, env = {}) {
  const eigen = env[`${fach.toUpperCase()}__DATABASE_PATH`]?.trim();
  if (eigen && path.resolve(datenOrdner, eigen) !== gesamtDatei(datenOrdner)) return path.resolve(datenOrdner, eigen);
  return path.join(datenOrdner, ALLE[fach].db);
}
/** Ziel: die Gesamtdatei */
export const gesamtDatei = (datenOrdner) => path.join(datenOrdner, GESAMT);
/** Ordner der App eines Fachs */
export const appOrdner = (fach) => path.join(REPO, "apps", ALLE[fach].app);

/** Ohne Angabe nur für Plattform-Admins sichtbar: die Sprachfächer, solange sie im Aufbau sind */
export const NUR_ADMIN_STANDARD = ["deutsch", "englisch", "franzoesisch", "spanisch", "latein"];

/**
 * Fächer, die nur Plattform-Admins sehen und erreichen (FAECHER_NUR_ADMIN, die Sperre sitzt im Verteiler, nur-admin.mjs). Nicht gesetzt:
 * NUR_ADMIN_STANDARD. Leer gesetzt: keine Sperre. Freigeben heißt, das Fach aus der Liste zu nehmen. Ein unbekanntes Fach wirft (ein
 * Tippfehler gäbe sonst ein Fach für alle frei).
 */
export function nurAdminFaecher(env = process.env) {
  if (env.FAECHER_NUR_ADMIN === undefined) return [...NUR_ADMIN_STANDARD];
  const liste = String(env.FAECHER_NUR_ADMIN).split(",").map((f) => f.trim().toLowerCase()).filter(Boolean);
  const unbekannt = liste.filter((f) => !Object.hasOwn(ALLE, f));
  if (unbekannt.length) throw new Error(`Unbekanntes Fach in FAECHER_NUR_ADMIN: ${unbekannt.join(", ")} (möglich: ${Object.keys(ALLE).join(", ")}).`);
  return [...new Set(liste)];
}

/**
 * Schalter, die für den ganzen Container gelten und deshalb kein Fach-Präfix haben dürfen (einheitliche Anmeldung): KONTO_SCHICHT, KONTO_ADMIN_UUIDS
 * (die Betreiberliste der Plattform-Admins: je Fach eine andere Liste machte die Rechte vom Fach abhängig) und die Schalter der Klassenleitung
 * KONTO_UEBERSICHT, KLASSENLEHRKRAFT_BESTAETIGUNG, KONTO_KLASSENGRUPPEN (die Rechte hängen nie am Fach). Dazu OIDC_GEMEINSAMER_CALLBACK (eine
 * Redirect-URI für alle Fächer, Paket 1C): Der Verteiler routet den Callback nach dem Fach im state, ein Fach allein mit anderem Wert bräche die Anmeldung.
 * Ein Fach-Präfix (MATHE__KONTO_SCHICHT) würde den geteilten Wert in genau diesem Fach überschreiben, das Konto liefe dann nur in
 * manchen Fächern (Schema, Identitätsabgleich und Löschkette müssen in allen gleich laufen). Liefert die verbotenen Variablen,
 * leer = in Ordnung. Der Verteiler und fach.mjs brechen mit einer Fehlerzeile ab, wenn die Liste nicht leer ist.
 */
export const GLOBALE_KONTO_SCHALTER = [
  "KONTO_SCHICHT", "KONTO_ADMIN_UUIDS", "KONTO_UEBERSICHT", "KLASSENLEHRKRAFT_BESTAETIGUNG", "KONTO_KLASSENGRUPPEN", "OIDC_GEMEINSAMER_CALLBACK",
  // Geheimnis der Codes für alle Fächer (Paket 15): für alle Fächer gleich, sonst gälte ein Code nur im ausstellenden Fach
  "KONTO_CODE_GEHEIMNIS",
  // Neu anmelden beim Anbieter nach dem Abmelden (konto/neu-anmelden.ts): das Merkmal-Cookie gilt für alle Fächer (Path=/)
  "OIDC_NACH_ABMELDEN",
  // Abmelden nach Inaktivität (konto/leerlauf.ts): eine Konto-Sitzung gilt für alle Fächer, also auch ihre Frist
  "KONTO_LEERLAUF_MINUTEN",
  // fachunabhängige Verwaltung an der Wurzel (Paket 17, wurzel-app.mjs): es gibt sie für den ganzen Container oder gar nicht
  "KONTO_VERWALTUNG",
  // Fächer nur für Plattform-Admins (nurAdminFaecher): die Sperre sitzt im Verteiler und gilt für den ganzen Container
  "FAECHER_NUR_ADMIN",
];

/**
 * Geheimnis der Codes für alle Fächer (KONTO_CODE_GEHEIMNIS, packages/kern/server/konto/schalter.ts): aus der .env, sonst abgeleitet aus dem
 * gemeinsamen SESSION_SECRET (ohne Fach-Präfix; HMAC mit eigenem Zweck, der Wert selbst steht nirgends). Es liegt nie in der Datenbank, damit
 * eine Kopie von merici.sqlite keinen Code öffnet. Ohne beides: undefined, dann gibt es nur Codes je Fach. Ein Wechsel des SESSION_SECRET
 * macht die ausgegebenen Codes für alle Fächer ungültig.
 */
export function kontoCodeGeheimnisWert(env) {
  const eigen = String(env.KONTO_CODE_GEHEIMNIS ?? "").trim();
  if (eigen) return eigen;
  const sitzung = String(env.SESSION_SECRET ?? "").trim();
  return sitzung ? crypto.createHmac("sha256", sitzung).update("merici|konto-login-code").digest("hex") : undefined;
}

/** Mindestlänge des Geheimnisses (wie schalter.ts: kürzere Werte verwirft das Fach still) */
export const KONTO_CODE_GEHEIMNIS_MIN = 32;
const AN = ["an", "ein", "ja", "true", "1", "on"];
const istAn = (wert) => AN.includes(String(wert ?? "").trim().toLowerCase());

/**
 * Prüfung des Geheimnisses beim Start (Verteiler und fach.mjs). `fehler`: KONTO_CODE_GEHEIMNIS ist gesetzt, aber kürzer als 32 Zeichen (das
 * Fach verwürfe es still, es gäbe keine Codes für alle Fächer), oder es fehlt (samt gemeinsamem SESSION_SECRET), obwohl KONTO_SCHICHT und in
 * mindestens einem Fach KONTO_SITZUNG an sind: Start abbrechen. `warnung`: Konto-Schicht an, Konto-Sitzung überall aus, aber weder
 * KONTO_CODE_GEHEIMNIS noch ein gemeinsames SESSION_SECRET (Fach-Präfixe wie MATHE__SESSION_SECRET zählen dafür nicht): dann nur Codes je Fach.
 * Mit weniger als zwei Fächern in FAECHER läuft keine Konto-Schicht: Dann gibt es für ein fehlendes Geheimnis weder Abbruch noch Warnung.
 */
export function kontoCodeGeheimnisLage(env) {
  const eigen = String(env.KONTO_CODE_GEHEIMNIS ?? "").trim();
  if (eigen && eigen.length < KONTO_CODE_GEHEIMNIS_MIN) {
    return { fehler: `KONTO_CODE_GEHEIMNIS ist kürzer als ${KONTO_CODE_GEHEIMNIS_MIN} Zeichen: Damit gäbe es keine Codes für alle Fächer. Längeren Wert setzen oder die Zeile entfernen (dann aus dem gemeinsamen SESSION_SECRET).` };
  }
  // Mit weniger als zwei Fächern (FAECHER, Standard wie im Verteiler) wirkt die Konto-Schicht nicht: dann weder Abbruch noch Warnung
  const anzahl = String(env.FAECHER ?? "mathe,physik,informatik").split(",").map((f) => f.trim()).filter(Boolean).length;
  if (!kontoCodeGeheimnisWert(env) && istAn(env.KONTO_SCHICHT) && anzahl >= 2) {
    const nurPraefix = Object.keys(ALLE).filter((f) => String(env[`${f.toUpperCase()}__SESSION_SECRET`] ?? "").trim());
    const grund = "KONTO_CODE_GEHEIMNIS fehlt und es gibt kein gemeinsames SESSION_SECRET"
      + (nurPraefix.length ? ` (${nurPraefix.map((f) => `${f.toUpperCase()}__SESSION_SECRET`).join(", ")} gilt nur für das eine Fach)` : "");
    // Mit Konto-Sitzung in einem Fach fehlten sonst still die Codes für alle Fächer, /anmelden, die Merici-App an der Wurzel und ihre Mitteilungen
    // (der Schlüssel der Mitteilungen hängt an diesem Geheimnis): Start abbrechen statt nur warnen
    const sitzung = istAn(env.KONTO_SITZUNG) || Object.keys(ALLE).some((f) => istAn(env[`${f.toUpperCase()}__KONTO_SITZUNG`]));
    if (sitzung) return { fehler: `${grund}: Mit KONTO_SITZUNG=an gäbe es keine Codes für alle Fächer, kein /anmelden, keine Merici-App an der Wurzel und keine Mitteilungen über das Konto. KONTO_CODE_GEHEIMNIS setzen (mindestens 32 Zeichen, danach nie mehr ändern).` };
    return { warnung: `Keine Codes für alle Fächer: ${grund}. Es gibt nur Codes je Fach. Vor KONTO_SITZUNG=an KONTO_CODE_GEHEIMNIS setzen.` };
  }
  return {};
}
/**
 * Fächer ohne IServ aus der .env (Startwarnung des Verteilers): Die Konto-Schicht verknüpft nur Anmeldungen über den Anbieter aus der .env
 * (oidc.ts, provider.source === "env"). Fehlt einem Fach ISERV_URL oder OIDC_ISSUER, OIDC_CLIENT_ID oder OIDC_CLIENT_SECRET (mit Fach-Präfix
 * oder ohne, der Wert mit Präfix gewinnt wie in fachUmgebung), entsteht dort bei einer Anmeldung still keine Konto-Person, etwa wenn IServ nur in
 * der Verwaltung des Fachs eingerichtet ist. Nur mit KONTO_SCHICHT an und mindestens zwei Fächern, sonst leer.
 */
export function faecherOhneEnvIserv(env, faecher) {
  if (!istAn(env.KONTO_SCHICHT) || faecher.length < 2) return [];
  const wert = (fach, name) => String(env[`${fach.toUpperCase()}__${name}`] ?? env[name] ?? "").trim();
  return faecher.filter((f) => !((wert(f, "ISERV_URL") || wert(f, "OIDC_ISSUER")) && wert(f, "OIDC_CLIENT_ID") && wert(f, "OIDC_CLIENT_SECRET")));
}

export function kontoSchalterFehler(env) {
  const fehler = [];
  for (const fach of Object.keys(ALLE)) {
    // KONTO_INTERN (das Geheimnis der internen Kennzahlen-Routen) steht nicht in der Liste der Schalter: Es kommt nie aus der .env, der
    // Verteiler erzeugt es bei jedem Start (fachUmgebung). Mit Fach-Präfix gesetzt wäre es ein Versuch, es festzulegen: Start abbrechen.
    for (const name of [...GLOBALE_KONTO_SCHALTER, "KONTO_INTERN"]) {
      const schluessel = `${fach.toUpperCase()}__${name}`;
      if (env[schluessel] !== undefined) fehler.push(schluessel);
    }
  }
  return fehler;
}

/**
 * Das Fach, an das die Startseite einen Code schickt (Paket 15): eines, in dem Codes für alle Fächer gelten, also mit KONTO_SITZUNG an (je Fach,
 * MATHE__KONTO_SITZUNG vor KONTO_SITZUNG) und einem gültigen Geheimnis. Zuerst das Standardfach, dann die übrigen in der Reihenfolge von
 * FAECHER. Null: keine Anmeldung mit Code auf der Startseite (Konto-Schicht aus, weniger als zwei Fächer, kein Geheimnis, kein Fach mit
 * Konto-Sitzung). Sonst bekäme jeder Code für alle Fächer „Code passt nicht“, und der Fehlversuch zählte in der Drossel.
 */
export function codeZielFach(env, faecher, standard, gesperrt = []) {
  if (!istAn(env.KONTO_SCHICHT) || faecher.length < 2) return null;
  const geheim = kontoCodeGeheimnisWert(env);
  if (!geheim || geheim.length < KONTO_CODE_GEHEIMNIS_MIN) return null;
  const reihe = [...(faecher.includes(standard) ? [standard] : []), ...faecher.filter((f) => f !== standard)];
  return reihe.find((f) => !gesperrt.includes(f) && istAn(env[`${f.toUpperCase()}__KONTO_SITZUNG`] ?? env.KONTO_SITZUNG)) ?? null;
}

/**
 * Rückfall der Karten „Merici“ (Konto-Schicht an, Geheimnis da, aber kein Fach mit Konto-Sitzung, etwa nach dem schnellen Rückweg
 * KONTO_SITZUNG=aus): Der QR-Link /anmelden bleibt erreichbar und schickt den Code an das Standardfach. Dort gibt er eine Fach-Sitzung nur in
 * diesem Fach (login-codes.ts, kontoRueckfallHier). Null: kein Rückfall (dann gilt codeZielFach, oder es gibt keine Codes für alle Fächer).
 */
export function codeRueckfallFach(env, faecher, standard, gesperrt = []) {
  if (!istAn(env.KONTO_SCHICHT) || faecher.length < 2) return null;
  const geheim = kontoCodeGeheimnisWert(env);
  if (!geheim || geheim.length < KONTO_CODE_GEHEIMNIS_MIN) return null;
  if (codeZielFach(env, faecher, standard, gesperrt) !== null) return null;
  return faecher.includes(standard) ? standard : (faecher.find((f) => !gesperrt.includes(f)) ?? null);
}

/**
 * Fächer mit Konto-Sitzung (KONTO_SITZUNG an, je Fach vor gemeinsam): nur in diese springt die Startseite nach der Anmeldung mit Code direkt
 * (Meta „merici-konto-faecher“). Ein Fach ohne Konto-Sitzung zeigte dem Kind nur wieder seine Anmeldeseite.
 */
export function kontoSitzungFaecher(env, faecher) {
  return faecher.filter((f) => istAn(env[`${f.toUpperCase()}__KONTO_SITZUNG`] ?? env.KONTO_SITZUNG));
}

/** Gibt es die Anmeldung mit Code auf der Startseite (/anmelden)? Siehe codeZielFach. */
export const codeAnmeldungAn = (env, faecher, standard = faecher[0]) => codeZielFach(env, faecher, standard) !== null;

/**
 * Startseite mit dem Ziel-Fach der Code-Anmeldung (`codeFach`, Meta „merici-code-fach“ für code.js) und den Fächern mit Konto-Sitzung
 * (`sitzungFaecher`, Meta „merici-konto-faecher“, siehe kontoSitzungFaecher), ohne Ziel-Fach ohne die Teile der Code-Anmeldung (Formular,
 * Verweis, Skript)
 */
export function startseiteCodeTeile(html, codeFach, sitzungFaecher = codeFach ? [codeFach] : []) {
  if (codeFach) {
    return html.replace(
      /(<meta name="merici-standard"[^>]*>)/,
      `$1\n    <meta name="merici-code-fach" content="${codeFach}" />\n    <meta name="merici-konto-faecher" content="${sitzungFaecher.join(",")}" />`,
    );
  }
  return html
    .replace(/\s*<script src="code\.js" defer><\/script>/, "")
    .replace(/\s*<form id="code-anmeldung"[\s\S]*?<\/form>/, "")
    .replace(/\s*<p class="code-link">[\s\S]*?<\/p>/, "");
}

/**
 * Fachknöpfe der Startseite (start/index.html) je nach Person: Knöpfe nicht laufender Fächer fallen weg, die aus `gesperrt` (FAECHER_NUR_ADMIN)
 * auch für alle außer Plattform-Admins (`admin`), sodass nichts davon im HTML steht; Fächer aus `imAufbau` werden kleine Verweise im Fuß.
 * Leere Gruppen fallen weg, die übrigen zählen als Spalten (--n). Admins sehen bei gesperrten Fächern „Nur für dich sichtbar“: einmal im
 * Gruppenkopf, wenn die ganze Gruppe gesperrt ist, sonst am Fach. Die Überschrift nennt Mathe nur, wenn Mathe in der Gruppe steht
 */
export function startseiteFaecherTeile(html, { faecher, gesperrt = [], imAufbau = [], admin = false }) {
  const knopf = (fach) => new RegExp(`\\s*<li data-fach="${fach}">.*?</li>`, "s");
  for (const f of Object.keys(ALLE)) if (!faecher.includes(f) || (!admin && gesperrt.includes(f))) html = html.replace(knopf(f), "");
  let aufbau = "";
  for (const f of imAufbau) {
    const treffer = html.match(knopf(f));
    if (!treffer) continue;
    html = html.replace(treffer[0], "");
    const farbe = treffer[0].match(/style="([^"]*)"/)[1];
    const name = treffer[0].match(/<strong>(.*?)<\/strong>/)[1];
    aufbau += ` <a href="${f}/"><span class="farbe" style="${farbe}" aria-hidden="true"></span>${name}</a>`;
  }
  let spalten = 0;
  html = html.replace(/\s*<section class="gruppe"[\s\S]*?<\/section>/g, (gruppe) => {
    const drin = [...gruppe.matchAll(/<li data-fach="([a-z]+)">/g)].map((m) => m[1]);
    if (!drin.length) return "";
    spalten++;
    if (!drin.includes("mathe")) {
      const titel = [drin.includes("physik") && "Naturwissenschaften", drin.includes("informatik") && "Informatik"].filter(Boolean).join(" und ");
      gruppe = gruppe.replace("Mathe und Naturwissenschaften", titel);
    }
    const eigene = drin.filter((f) => gesperrt.includes(f));
    if (eigene.length === drin.length) return gruppe.replace("</h2>", "</h2>\n            <p>Nur für dich sichtbar</p>");
    for (const f of eigene) gruppe = gruppe.replace(knopf(f), (k) => k.replace("</strong>", '</strong><span class="hinweis">Nur für dich sichtbar</span>'));
    return gruppe;
  });
  if (!spalten) html = html.replace(/\s*<div class="gruppen">\s*<\/div>/, "");
  html = html.replace('style="--n:3"', `style="--n:${Math.max(spalten, 1)}"`);
  return aufbau ? html.replace("Im Aufbau:{{AUFBAU}}", `Im Aufbau:${aufbau}`) : html.replace(/\s*<footer class="aufbau">.*?<\/footer>/s, "");
}

/**
 * Ist das ein Pfad zu den internen Kennzahlen-Routen (/api/konto/kennzahlen/…) oder den internen Routen der Verwaltung (/api/konto/intern/…), mit oder ohne Fach-Präfix? Browser-Anfragen dorthin leitet der
 * Verteiler nie weiter (404), weder über den Pfad mit Fach (/mathe/api/konto/kennzahlen/…) noch über den Referer-Rückfall mit absolutem Pfad.
 * Der Pfad wird vorher so gelesen, wie der Fach-Server ihn lesen würde: Prozentkodierung aufgelöst (auch mehrfach), Rückwärts-Schrägstriche und
 * doppelte Schrägstriche zusammengefasst, Punkt-Segmente aufgelöst, Groß- und Kleinschreibung ignoriert. Ein nicht lesbarer Pfad, der das Wort
 * enthält, gilt als gesperrt.
 */
export function istKennzahlenPfad(pfad) {
  let p = String(pfad ?? "");
  for (let i = 0; i < 4; i++) {
    try {
      const d = decodeURIComponent(p);
      if (d === p) break;
      p = d;
    } catch {
      return /kennzahlen|konto\/intern|konto%2fintern|mcp-gesamt/i.test(p);
    }
  }
  const segmente = [];
  for (const teil of p.replace(/\\/g, "/").split("/")) {
    if (teil === "" || teil === ".") continue;
    if (teil === "..") segmente.pop(); else segmente.push(teil.toLowerCase());
  }
  const text = segmente.join("/");
  // ebenso die internen Routen der Verwaltung (/api/konto/intern/…, Paket 17): nur Fach zu Fach mit x-konto-intern
  const gesperrt = (basis) => text === basis || text.startsWith(basis + "/") || text.includes("/" + basis + "/") || text.endsWith("/" + basis);
  // der gemeinsame MCP-Server hängt im Wurzel-Fach unter /mcp-gesamt (Paket 17.6), von außen gibt es ihn nur als <Wurzel>/mcp (verteiler.mjs)
  return gesperrt("api/konto/kennzahlen") || gesperrt("api/konto/intern") || gesperrt("mcp-gesamt");
}

/**
 * Interne Ports der laufenden Fächer als FACH_PORTS-Wert: „fach:port“, kommagetrennt, in der Reihenfolge von `faecher`
 * (z. B. „mathe:8801,physik:8802“). Nur Fächer aus ALLE. Ein Worker erreicht ein anderes Fach darüber auf 127.0.0.1 (spätere
 * fachübergreifende Übersichten); heute liest nichts den Wert.
 */
export const fachPortsWert = (faecher) => faecher.filter((f) => ALLE[f]).map((f) => `${f}:${ALLE[f].port}`).join(",");

/**
 * Umgebung eines Fachs: alle gemeinsamen Variablen, dazu FACH__XYZ als XYZ (Variablen anderer Fächer fallen weg).
 * PUBLIC_URL endet auf das Fach, PORT und TRUST_PROXY_HOPS gelten für den Weg über den Verteiler.
 * `faecher` (die Fächer, die laufen): wird als FAECHER in jede Worker-Umgebung geschrieben, denn ein Worker kennt die Liste sonst nicht
 * (der Standard gilt nur im Verteiler); das gemeinsame Konto legt sein Schema nur bei mindestens zwei Fächern an. Ohne Angabe bleibt FAECHER
 * wie in der .env. Mit `faecher` steht auch FACH_PORTS (ohne Fach-Präfix, für alle Fächer gleich, siehe fachPortsWert) in der Umgebung; ein
 * Fach-Präfix oder ein Wert aus der .env überschreibt ihn nie. Ebenso KONTO_SITZUNG_FAECHER: die laufenden Fächer mit Konto-Sitzung (siehe
 * kontoSitzungFaecher), damit „Mein Konto“ nur Fächer anbietet, die die Benachrichtigungen für alle Fächer auch lesen. `kontoIntern` (zusammen mit `faecher`): das Zufallsgeheimnis des Verteilers für die
 * internen Kennzahlen-Routen, für alle Fächer gleich als KONTO_INTERN; auch ihn überschreibt weder die .env noch ein Fach-Präfix.
 * Mit `faecher` steht außerdem FAECHER_NUR_ADMIN aufgelöst in der Umgebung (auch ohne Angabe in der .env, dann mit dem Standard): So sieht
 * jeder Worker dieselbe Liste wie der Verteiler; ohne Verteiler (npm run dev) fehlt sie.
 * Fest: alle Fächer nutzen die Gesamtdatei (DATABASE_PATH aus der .env gilt nicht mehr), MERICI_FACH wählt den Namensraum,
 * MERICI_APP_DIR und TSX_TSCONFIG_PATH ersetzen das Arbeitsverzeichnis (Fach-Worker teilen sich eines, process.chdir gibt es dort nicht).
 */
export function fachUmgebung(fach, env, { publicUrl, hops, datenOrdner, faecher, kontoIntern, warn = () => {} }) {
  const { port: innen } = ALLE[fach];
  const eigene = {};
  const praefix = fach.toUpperCase() + "__";
  for (const [k, v] of Object.entries(env)) if (k.startsWith(praefix)) eigene[k.slice(praefix.length)] = v;
  const fremd = Object.keys(ALLE).map((f) => f.toUpperCase() + "__");
  const geteilt = Object.fromEntries(Object.entries(env).filter(([k]) => !fremd.some((p) => k.startsWith(p))));
  const ziel = gesamtDatei(datenOrdner);
  const gesetzt = eigene.DATABASE_PATH ?? geteilt.DATABASE_PATH;
  if (gesetzt && path.resolve(gesetzt) !== ziel) warn(`${fach}: DATABASE_PATH=${gesetzt} gilt nur noch als Quelle der Übernahme, alle Fächer nutzen ${ziel}.`);
  const app = appOrdner(fach);
  // globale Konto-Schalter gelten für alle Fächer gleich: ein Fach-Präfix gewinnt hier nie (der Verteiler lehnt es ohnehin ab)
  const global = {};
  delete eigene.FACH_PORTS;
  // KONTO_SITZUNG_FAECHER setzt nur der Verteiler (aus den Schaltern aller Fächer), nie die .env oder ein Fach-Präfix
  delete eigene.KONTO_SITZUNG_FAECHER;
  delete geteilt.KONTO_SITZUNG_FAECHER;
  // KONTO_INTERN kommt nie aus der .env und nie mit Fach-Präfix: nur der Verteiler setzt es (`kontoIntern`, bei jedem Start neu). Ohne die
  // Option bleibt es ungesetzt, und die internen Kennzahlen-Routen antworten dann immer mit 404 (Standard geschlossen).
  delete eigene.KONTO_INTERN;
  delete geteilt.KONTO_INTERN;
  for (const name of GLOBALE_KONTO_SCHALTER) {
    delete eigene[name];
    if (geteilt[name] !== undefined) global[name] = geteilt[name];
  }
  const codeGeheimnis = kontoCodeGeheimnisWert(geteilt);
  if (codeGeheimnis) global.KONTO_CODE_GEHEIMNIS = codeGeheimnis;
  return {
    ...geteilt,
    NODE_ENV: env.NODE_ENV ?? "production",
    ...eigene,
    ...global,
    ...(faecher ? { FAECHER: faecher.join(","), FACH_PORTS: fachPortsWert(faecher), KONTO_SITZUNG_FAECHER: kontoSitzungFaecher(env, faecher).join(",") } : {}),
    ...(faecher ? { FAECHER_NUR_ADMIN: nurAdminFaecher(env).join(",") } : {}),
    ...(faecher && kontoIntern ? { KONTO_INTERN: kontoIntern } : {}),
    DATABASE_PATH: ziel,
    MERICI_FACH: fach,
    MERICI_LAYOUT: "2",
    MERICI_APP_DIR: app,
    TSX_TSCONFIG_PATH: path.join(app, "tsconfig.json"),
    // fest: der Verteiler spricht die Fach-Server intern an, nur über die Loopback-Schnittstelle (auch in fremden Docker-Netzen
    // wie dem der KI-Schnittstelle ist so nur der Verteiler auf 8787 erreichbar)
    PORT: String(innen),
    LISTEN_HOST: "127.0.0.1",
    PUBLIC_URL: `${publicUrl}/${fach}`,
    TRUST_PROXY_HOPS: String(hops + 1),
  };
}
