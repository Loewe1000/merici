// Inventar aktiver Nutzerinhalte: Wo kann Inhalt von Nutzern als SVG, HTML oder XML unter unserer Domain landen?
// Prüft (1) die Dateiarten-Erkennung für Uploads, (2) dass jede Stelle im Quelltext, die Bytes mit gespeichertem Content-Type
// ausliefert, bekannt ist, (3) die Allowlist der Client-Senken (innerHTML und Verwandte) und (4) dass alle Apps den Schutzkopf setzen.
//   npx tsx --test ../../packages/kern/server/tests/mit-app/aktive-nutzerinhalte.test.ts   (in einer App; läuft in allen)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sniffAttachment } from "../../suggestion-attachments.ts";

// Die Werkstatt (luecken) gibt es nur in Mathe und Physik; in den anderen Apps lässt sich ihr Code nicht laden
type ImageSniffer = (bytes: Uint8Array) => string | null;
const sniffImage: ImageSniffer | null = await import("@schule/luecken/server/workshop-ai.ts").then((m) => m.sniffImage as ImageSniffer, () => null);

const wurzel = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");

const enc = (text: string) => new TextEncoder().encode(text);
const mitBom = (text: string) => new Uint8Array([0xef, 0xbb, 0xbf, ...enc(text)]);

const AKTIV: Record<string, Uint8Array> = {
  svg: enc('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>'),
  "svg mit xml-Kopf": enc('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
  html: enc("<!DOCTYPE html><html><body><script>alert(1)</script></body></html>"),
  "html ohne doctype": enc("<script>alert(1)</script><p>hallo hallo</p>"),
  xml: enc('<?xml version="1.0"?><?xml-stylesheet href="x.xsl"?><a>hallo</a>'),
  xhtml: enc('<html xmlns="http://www.w3.org/1999/xhtml"><body onload="alert(1)"></body></html>'),
  "mit BOM": mitBom("<svg onload=alert(1)></svg>"),
  "mit Leerraum davor": enc("\n\n   \t<svg onload=alert(1)></svg>"),
  javascript: enc("alert(document.cookie); alert(document.cookie);"),
  mathml: enc("<math><mtext>hallo hallo hallo</mtext></math>"),
};

test("Upload-Erkennung: SVG, HTML, XML und Skript werden nie als Anhang oder Bild erkannt", () => {
  for (const [name, bytes] of Object.entries(AKTIV)) {
    assert.equal(sniffAttachment(bytes), null, `Anhang: ${name}`);
    if (sniffImage) assert.equal(sniffImage(bytes), null, `Werkstatt-Bild: ${name}`);
  }
});

test("Upload-Erkennung: erkannt wird nur nach den ersten Bytes, ein Textanhang hinter echter Dateikennung bleibt harmlos", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, ...enc("<svg onload=alert(1)>")]);
  assert.equal(sniffAttachment(png), "image/png");
  if (sniffImage) assert.equal(sniffImage(png), "image/png");
  // wer als Bild durchgeht, wird mit dem erkannten Typ ausgeliefert, nie mit dem vom Gerät genannten (ausgeliefert: nosniff, CSP)
});

function quelltexte(wurzeln: string[], endungen: RegExp): { rel: string; text: string }[] {
  const aus: { rel: string; text: string }[] = [];
  const geh = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name === "dist" || e.name === "tests" || e.name.startsWith(".")) continue;
      const voll = path.join(dir, e.name);
      if (e.isDirectory()) geh(voll);
      else if (endungen.test(e.name) && !/\.(test|harness)\./.test(e.name)) aus.push({ rel: path.relative(wurzel, voll), text: fs.readFileSync(voll, "utf8") });
    }
  };
  for (const w of wurzeln) geh(path.join(wurzel, w));
  return aus;
}

const FAECHER_APPS = ["apps/merici-mathe", "apps/merici-physik", "apps/merici-informatik", "apps/merici-musik"];
const SERVER = ["packages/kern/server", "packages/luecken/server", "packages/kurse/server", ...FAECHER_APPS.map((a) => `${a}/server`)];

/** Stellen, die gespeicherte Bytes mit gespeichertem Content-Type ausliefern. Jede neue Stelle muss hier mit Begründung stehen. */
const AUSLIEFERUNG_MIT_GESPEICHERTEM_TYP: Record<string, string> = {
  "packages/kern/server/suggestion-attachments.ts":
    "Typ nur aus sniffAttachment (PDF, PNG, JPEG, WebP, GIF, HEIC), nosniff, Download für PDF und HEIC, Antwort mit Schutzkopf aus sicherheit.ts",
  "packages/luecken/server/workshop-ai.ts":
    "Typ nur aus sniffImage (PNG, JPEG, WebP), nosniff, eigener CSP-Kopf mit sandbox",
};

test("Inventar: Bytes mit gespeichertem Content-Type werden nur an bekannten Stellen ausgeliefert", () => {
  const funde = new Set<string>();
  for (const { rel, text } of quelltexte(SERVER, /\.ts$/)) {
    if (/["']?Content-Type["']?\s*:\s*(?!["'`])[A-Za-z_.\[\]]*\bmime\b/i.test(text) || /\.header\(\s*["']Content-Type["']\s*,\s*(?!["'`])[A-Za-z_.]*mime/i.test(text)) funde.add(rel);
  }
  assert.deepEqual([...funde].sort(), Object.keys(AUSLIEFERUNG_MIT_GESPEICHERTEM_TYP).sort(),
    "neue Stelle mit gespeichertem Typ: in AUSLIEFERUNG_MIT_GESPEICHERTEM_TYP eintragen und den Sniffer-Test oben erweitern");
});

test("Inventar: Auslieferung ohne SVG, HTML, XML im Typ (Quelltext der bekannten Stellen)", () => {
  for (const rel of Object.keys(AUSLIEFERUNG_MIT_GESPEICHERTEM_TYP)) {
    const text = fs.readFileSync(path.join(wurzel, rel), "utf8");
    assert.doesNotMatch(text, /image\/svg|text\/html|\/xml|xhtml/i, `${rel}: keine aktiven Dateiarten in der Erlaubnisliste`);
    assert.match(text, /nosniff/, `${rel}: X-Content-Type-Options nosniff`);
  }
});

/** Client-Senken (Text wird als HTML eingefügt). Erlaubt sind nur diese Dateien, jede mit der Quelle des Inhalts. */
const CLIENT_SENKEN: Record<string, string> = {
  "packages/kern/src/ui/TypstBild.tsx": "SVG aus dem Bau (Typst, im Repo eingecheckt), kein Nutzerinhalt",
  "packages/kern/src/ui/neueVersion.ts": "liest nur die eigenen Skript-Verweise der Seite (outerHTML wird gelesen, nie gesetzt)",
  "packages/kurse/src/ui/course/BlockEditor.tsx": "feste Beschriftungen des Editors, kein Nutzerinhalt",
  "packages/luecken/src/ui/workshop/visual/formula.tsx": "von KaTeX/MathLive gerenderte Formel (Quelle: Latex-Text, kein HTML)",
  "packages/luecken/src/ui/content/mathLive.tsx": "convertLatexToMarkup (MathLive) erzeugt das Markup",
  "packages/luecken/src/ui/content/formulaMath.tsx": "convertLatexToMarkup (MathLive) erzeugt das Markup",
  "packages/luecken/src/ui/content/unitMath.tsx": "convertLatexToMarkup (MathLive) erzeugt das Markup",
  "packages/luecken/src/ui/inputlab/InputLab.tsx": "Anzeige der eigenen Eingabe aus MathLive (Probierseite)",
  "packages/luecken/src/ui/content/MathView.tsx": "Markup aus MathLive in einen eigenen Container",
  "apps/merici-mathe/src/ui/handbuch/HandbuchPage.tsx": "Handbuchtexte aus dem Repo, kein Nutzerinhalt",
  "packages/luecken/src/ui/content/ContentView.tsx": "SVG-Markup aus den Inhaltsdateien im Repo",
  "apps/merici-physik/src/ui/content/flow.tsx": "SVG-Markup aus den Inhaltsdateien im Repo",
  "apps/merici-physik/src/sim/kursui/SpielAnsicht.tsx": "festes Seitengerüst des Lernspiels im Repo (energiemaschine/spiel); das Spiel fügt selbst nur feste Texte ein, gespeicherte Aufbauten dienen nur als Schlüssel zum Nachschlagen",
};

test("Inventar: Client-Senken (innerHTML und Verwandte) nur in der Allowlist", () => {
  const muster = /dangerouslySetInnerHTML|\.innerHTML\s*=|\.outerHTML\b|insertAdjacentHTML|document\.write\(|\beval\(|new Function\(|srcdoc|createContextualFragment/;
  const funde = new Set<string>();
  for (const { rel, text } of quelltexte(["packages", ...FAECHER_APPS.map((a) => `${a}/src`)], /\.(ts|tsx)$/)) {
    if (rel.includes("/server/") || rel.includes("/scripts/")) continue;
    if (muster.test(text)) funde.add(rel);
  }
  assert.deepEqual([...funde].sort(), Object.keys(CLIENT_SENKEN).sort(),
    "neue Senke: prüfen, dass der Inhalt kein Nutzerinhalt ist (oder bereinigt wird), und mit Begründung eintragen");
});

test("Schutzkopf: alle vier Apps hängen nichtHtmlSicherheit() vor die Auslieferung", () => {
  for (const app of FAECHER_APPS) {
    const text = fs.readFileSync(path.join(wurzel, app, "server/app.ts"), "utf8");
    assert.match(text, /nichtHtmlSicherheit\(\)/, app);
    assert.match(text, /@schule\/kern\/server\/sicherheit\.ts/, app);
  }
});

test("Herkunftsprüfung: keine eigene Kopie des Wächters mehr in den Apps", () => {
  for (const app of FAECHER_APPS) {
    const text = fs.readFileSync(path.join(wurzel, app, "server/api.ts"), "utf8");
    assert.match(text, /herkunftsPruefer\(/, `${app}: csrfGuard nutzt den Kernbaustein`);
    assert.doesNotMatch(text, /sec-fetch-site/i, `${app}: Sec-Fetch-Site wird nur in sicherheit.ts ausgewertet`);
  }
  const mcp = fs.readFileSync(path.join(wurzel, "packages/kern/server/mcp/http.ts"), "utf8");
  assert.match(mcp, /herkunftsPruefer\(/);
});
