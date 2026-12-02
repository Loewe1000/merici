// Abbildungen aus Typst/CeTZ zu SVG übersetzen (Erklär-Level und andere Lese-Seiten). Läuft beim Entwickeln, nicht im Server-Build:
// Die erzeugten SVGs liegen im Repo. Stil, Schriften und CeTZ: packages/kern/typst (README dort).
//
//   npx tsx ../../packages/kern/scripts/typst-bilder.ts <ordner-mit-typ> <ausgabe-ordner> [--pruefen] [--nur <name>]
//   npx tsx ../../packages/kern/scripts/typst-bilder.ts --alle src/sim [--pruefen]   (jeder <kurs>/typst → <kurs>/svg)
//
// Jede `name.typ` im Ordner wird zu `ausgabe/name.svg`. Liegt daneben `name.stufen.ts` (export const stufen = [{ schluessel, inputs }]),
// entsteht je Stufe `ausgabe/name/<schluessel>.svg`; die Werte kommen in Typst über sys.inputs an. Die Buchstaben (Glyphen) aller Stufen
// stehen einmal in `ausgabe/name/_glyphen.svg` (an TypstBild als `glyphen` übergeben), sonst wäre jede Stufe zehnmal so groß.
// Nachbearbeitung: Platzhalterfarben → CSS-Variablen (hell und dunkel), ids mit Präfix (mehrere Bilder auf einer Seite), Breite und Höhe
// raus (Größe über CSS), natürliche Breite in pt als data-breite. --pruefen schreibt nichts und meldet veraltete oder fehlende SVGs.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const KERN_TYPST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../typst");
const ROOT = path.resolve(KERN_TYPST, "../../..");

/** Platzhalterfarben aus bild.typ → CSS-Variablen der App */
export const FARBEN: Record<string, string> = {
  "#010203": "var(--ink)",
  "#040506": "var(--muted)",
  "#070809": "var(--line-strong)",
  "#0a0b0c": "var(--surface-2)",
  "#0d0e0f": "var(--surface)",
  "#101112": "var(--draw-1)",
  "#131415": "var(--good)",
  "#161718": "var(--hint)",
  "#191a1b": "var(--accent)",
  "#1c1d1e": "var(--accent)",
  "#1f2021": "var(--accent-2)",
};

export interface Stufe { schluessel: string; inputs: Record<string, string | number> }

/** SVG von Typst für die App aufbereiten (praefix null: ids bleiben, so bei den gemeinsamen Glyphen) */
export function nachbearbeiten(svg: string, praefix: string | null): string {
  let out = svg.replace(/<\?xml[^>]*>\s*/, "");
  // Zahlen kürzen (Typst schreibt 9 Nachkommastellen): ab 1 zwei Nachkommastellen, darunter 3 gültige Ziffern (Skalierung der Glyphen)
  out = out.replace(/-?\d*\.\d{3,}/g, (z) => {
    const v = Number(z);
    const r = Math.abs(v) >= 1 ? Math.round(v * 100) / 100 : Number(v.toPrecision(3));
    return String(r);
  });
  // halbtransparente Farben (#rrggbbaa, aus transparentize): Farbe als Variable, Deckkraft als eigenes Attribut
  out = out.replace(/\b(fill|stroke)="#([0-9a-fA-F]{6})([0-9a-fA-F]{2})"/g, (m, attr: string, hex: string, alpha: string) => {
    const farbe = FARBEN[`#${hex.toLowerCase()}`];
    return farbe ? `${attr}="${farbe}" ${attr}-opacity="${Math.round((parseInt(alpha, 16) / 255) * 100) / 100}"` : m;
  });
  // Farben (Typst schreibt #rrggbb klein); unbekannte dunkle Farben bleiben, das fällt im Test auf
  out = out.replace(/#[0-9a-fA-F]{6}\b/g, (hex) => FARBEN[hex.toLowerCase()] ?? hex);
  // ids eindeutig machen
  const ids = new Set<string>();
  out.replace(/\sid="([^"]+)"/g, (_m, id: string) => { ids.add(id); return ""; });
  if (ids.size && praefix) {
    out = out.replace(/(\sid="|href="#|url\(#)([^")]+)/g, (m, vor: string, id: string) => (ids.has(id) ? `${vor}${praefix}-${id}` : m));
  }
  // Größe über CSS: width/height am Wurzelelement entfernen, natürliche Breite merken
  out = out.replace(/<svg\b([^>]*)>/, (_m, attrs: string) => {
    const breite = /\swidth="([\d.]+)pt"/.exec(attrs)?.[1] ?? "";
    const rest = attrs.replace(/\s(width|height)="[^"]*"/g, "").replace(/\sclass="[^"]*"/, "");
    return `<svg${rest} class="typst-bild" data-breite="${breite}" aria-hidden="true" focusable="false">`;
  });
  return out.trim() + "\n";
}

/**
 * Glyphen (Buchstaben als <symbol>, id = Hash der Form) aus einer Stufe herausnehmen: Sie sind in allen Stufen gleich und machen den
 * Großteil der Datei aus. Die Stufe verweist danach auf `<name>-g…`; die gesammelten Symbole schreibt das Skript einmal nach
 * `name/_glyphen.svg`, TypstBild bettet sie einmal ein (Prop `glyphen`).
 */
export function glyphenAuslagern(svg: string, name: string, sammlung: Map<string, string>): string {
  let out = svg.replace(/<symbol id="(g[0-9A-Fa-f]+)"([^>]*)>([\s\S]*?)<\/symbol>/g, (_m, id: string, attrs: string, inhalt: string) => {
    sammlung.set(`${name}-${id}`, `<symbol id="${name}-${id}"${attrs}>${inhalt}</symbol>`);
    return "";
  });
  out = out.replace(/href="#(g[0-9A-Fa-f]+)"/g, (_m, id: string) => `href="#${name}-${id}"`);
  return out.replace(/<defs>\s*<\/defs>/g, "");
}

/** Gemeinsame Glyphen einer Abbildung als unsichtbares SVG (nur Symbole) */
export function glyphenSvg(sammlung: Map<string, string>): string {
  const symbole = [...sammlung.keys()].sort().map((k) => sammlung.get(k)!).join("");
  return nachbearbeiten(`<svg xmlns="http://www.w3.org/2000/svg" width="0pt" height="0pt"><defs>${symbole}</defs></svg>`, null)
    .replace(/ class="typst-bild" data-breite="[^"]*"/, ' class="typst-glyphen"');
}

function typst(datei: string, ziel: string, inputs: Stufe["inputs"] = {}) {
  const args = [
    "compile", "--root", ROOT, "--ignore-system-fonts", "--font-path", path.join(KERN_TYPST, "fonts"),
    "--package-path", path.join(KERN_TYPST, "packages"), "--package-cache-path", path.join(KERN_TYPST, "packages"),
    ...Object.entries(inputs).flatMap(([k, v]) => ["--input", `${k}=${v}`]),
    datei, ziel,
  ];
  execFileSync(process.env.TYPST_BIN || "typst", args, { stdio: ["ignore", "ignore", "pipe"] });
}

async function main() {
  const args = process.argv.slice(2);
  const pruefen = args.includes("--pruefen");
  const nurIdx = args.indexOf("--nur");
  const nur = nurIdx >= 0 ? args[nurIdx + 1] : undefined;
  const alleIdx = args.indexOf("--alle");
  const wurzel = alleIdx >= 0 ? args[alleIdx + 1] : undefined;
  const frei = args.filter((a, i) => !a.startsWith("--") && !(nurIdx >= 0 && i === nurIdx + 1) && !(alleIdx >= 0 && i === alleIdx + 1));
  // --alle <wurzel>: jeder Unterordner mit typst/ wird zu seinem svg/ übersetzt (z. B. src/sim/<kurs>/typst → src/sim/<kurs>/svg)
  const paare: [string, string][] = wurzel
    ? readdirSync(wurzel).filter((d) => existsSync(path.join(wurzel, d, "typst"))).sort().map((d) => [path.join(wurzel, d, "typst"), path.join(wurzel, d, "svg")])
    : frei.length === 2 ? [[frei[0]!, frei[1]!]] : [];
  if (!paare.length) {
    console.error("Aufruf: typst-bilder.ts <ordner-mit-typ> <ausgabe-ordner> | --alle <wurzel>  [--pruefen] [--nur <name>]");
    process.exit(2);
  }
  const tmp = mkdtempSync(path.join(tmpdir(), "typst-bilder-"));
  const fehler: string[] = [];
  let anzahl = 0;
  const vergleiche = (ziel: string, inhalt: string) => {
    anzahl++;
    if (pruefen) {
      if (!existsSync(ziel)) fehler.push(`fehlt: ${path.relative(process.cwd(), ziel)}`);
      else if (readFileSync(ziel, "utf8") !== inhalt) fehler.push(`veraltet: ${path.relative(process.cwd(), ziel)}`);
    } else {
      mkdirSync(path.dirname(ziel), { recursive: true });
      writeFileSync(ziel, inhalt);
    }
  };
  try {
    for (const [quelle, ausgabe] of paare) {
    const dateien = readdirSync(quelle).filter((f) => f.endsWith(".typ") && !f.startsWith("_")).sort();
    for (const f of dateien) {
      const name = f.slice(0, -4);
      if (nur && name !== nur) continue;
      const typ = path.resolve(quelle, f);
      const stufenDatei = path.resolve(quelle, `${name}.stufen.ts`);
      if (existsSync(stufenDatei)) {
        const { stufen } = (await import(pathToFileURL(stufenDatei).href)) as { stufen: Stufe[] };
        const ordner = path.resolve(ausgabe, name);
        const erwartet = new Set<string>(["_glyphen.svg"]);
        const glyphen = new Map<string, string>();
        for (const s of stufen) {
          if (!/^[\w.-]+$/.test(s.schluessel)) throw new Error(`${name}: Schlüssel „${s.schluessel}“ nur aus Buchstaben, Ziffern, Punkt, Minus`);
          const roh = path.join(tmp, `${name}-${s.schluessel}.svg`);
          typst(typ, roh, s.inputs);
          const ohneGlyphen = glyphenAuslagern(readFileSync(roh, "utf8"), name, glyphen);
          vergleiche(path.join(ordner, `${s.schluessel}.svg`), nachbearbeiten(ohneGlyphen, `${name}-${s.schluessel}`.replace(/\./g, "_")));
          erwartet.add(`${s.schluessel}.svg`);
        }
        vergleiche(path.join(ordner, "_glyphen.svg"), glyphenSvg(glyphen));
        if (existsSync(ordner)) {
          for (const alt of readdirSync(ordner)) {
            if (erwartet.has(alt)) continue;
            if (pruefen) fehler.push(`überzählig: ${path.relative(process.cwd(), path.join(ordner, alt))}`);
            else rmSync(path.join(ordner, alt));
          }
        }
      } else {
        const roh = path.join(tmp, `${name}.svg`);
        typst(typ, roh);
        vergleiche(path.resolve(ausgabe, `${name}.svg`), nachbearbeiten(readFileSync(roh, "utf8"), name));
      }
    }
    }
  } catch (err) {
    const e = err as { stderr?: Buffer; message: string };
    console.error(e.stderr?.toString() || e.message);
    process.exit(1);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  if (fehler.length) {
    console.error(`✗ ${fehler.length} Abbildung(en) passen nicht zur .typ-Datei. Neu erzeugen ohne --pruefen.\n  ${fehler.join("\n  ")}`);
    process.exit(1);
  }
  console.log(`✓ ${anzahl} SVG${pruefen ? " geprüft" : " erzeugt"}.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
