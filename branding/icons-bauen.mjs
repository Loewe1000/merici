// Baut aus branding/faecher.mjs die Zeichen jeder Fach-App in apps/merici-<fach>/public:
// icon.svg, favicon.svg (Kürzel statt M), icon-192.png, icon-512.png, apple-touch-icon.png, Physik auch icon-maskable-512.png.
// Aufruf: node branding/icons-bauen.mjs (für die PNG braucht es Chrome oder Chromium; anderer Pfad über die Variable CHROME).

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FAECHER } from "./faecher.mjs";

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Merici-M mit Punkt, gleiche Maße wie packages/kern/src/ui/LogoMark.tsx (Zeichenfläche 512) */
export const M_PFAD = "M124 404V148L256 300L388 148V404";
export const M_STRICH = 68;
export const PUNKT = { cx: 256, cy: 420, r: 32 };
/** Verkleinerung für die PNG: So liegt das ganze Zeichen im sicheren Kreis maskierbarer Symbole (Radius 40 % der Kante) */
export const SICHER = 0.84;

/** Buchstaben der Kürzel als Linienzüge (Versalhöhe 100), damit keine Schriftart nötig ist: [Breite, Pfad] */
const GLYPHEN = {
  M: [92, "M11 89V11L46 58L81 11V89"],
  P: [64, "M11 89V11H34C61 11 61 55 34 55H11"],
  I: [50, "M11 11H39M25 11V89M11 89H39"],
  D: [74, "M11 11V89H27C77 89 77 11 27 11Z"],
  E: [58, "M50 11H11V89H50M11 49H44"],
  F: [56, "M50 11H11V89M11 49H43"],
  L: [54, "M11 11V89H46"],
  a: [64, "M14 43C27 31 53 32 53 52V89M53 62C35 57 11 61 11 75C11 93 43 94 53 78"],
  h: [64, "M11 11V89M11 54C24 33 53 34 53 58V89"],
  f: [48, "M24 89V27C24 13 33 9 43 12M11 42H40"],
  u: [64, "M11 41V70C11 94 41 94 53 74M53 41V89"],
  e: [66, "M11 63H55C55 30 11 30 11 63C11 93 38 96 53 82"],
  n: [64, "M11 41V89M11 55C24 33 53 34 53 58V89"],
  r: [46, "M11 41V89M11 58C17 42 28 38 38 41"],
  s: [58, "M46 44C35 36 12 38 13 52C14 67 46 59 46 76C46 92 20 94 11 84"],
};

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">';
const zeichenM = `<path d="${M_PFAD}" fill="none" stroke="#fff" stroke-width="${M_STRICH}" stroke-linecap="round" stroke-linejoin="round"/>`
  + `<circle cx="${PUNKT.cx}" cy="${PUNKT.cy}" r="${PUNKT.r}" fill="#fff"/>`;

/** App-Zeichen mit runden Ecken (icon.svg) */
export const iconSvg = (fach) => `${SVG}\n  <rect width="512" height="512" rx="112" fill="${fach.hell}"/>\n  ${zeichenM}\n</svg>\n`;

/** Vollflächig mit Zeichen im sicheren Kreis: Vorlage aller PNG (iOS und Android schneiden die Ecken selbst) */
export const flaechenSvg = (fach) => `${SVG}<rect width="512" height="512" fill="${fach.hell}"/>`
  + `<g transform="translate(256 256) scale(${SICHER}) translate(-256 -256)">${zeichenM}</g></svg>`;

/** Browser-Tab: das Kürzel statt des M, so groß wie möglich (bei 16 px lesbar) */
export function faviconSvg(fach) {
  const luecke = 12;
  const zeichen = [...fach.kuerzel].map((c) => {
    if (!GLYPHEN[c]) throw new Error(`Für „${c}“ (${fach.name}) fehlt ein Buchstabe in branding/icons-bauen.mjs.`);
    return GLYPHEN[c];
  });
  const breite = zeichen.reduce((summe, [b]) => summe + b, 0) + luecke * (zeichen.length - 1);
  const s = Math.min(2.9, 440 / breite);
  const r = (n) => Math.round(n * 1000) / 1000;
  let x = 256 - (breite * s) / 2;
  const pfade = zeichen.map(([b, d]) => {
    const pfad = `  <path transform="translate(${r(x)} ${r(256 - 50 * s)}) scale(${r(s)})" d="${d}"/>`;
    x += (b + luecke) * s;
    return pfad;
  });
  return `${SVG}\n  <rect width="512" height="512" rx="96" fill="${fach.hell}"/>\n`
    + `  <g fill="none" stroke="#fff" stroke-width="23" stroke-linecap="round" stroke-linejoin="round">\n${pfade.join("\n")}\n  </g>\n</svg>\n`;
}

/** PNG-Dateien eines Fachs: Name → Kantenlänge */
export const pngDateien = (fach) => ({
  "icon-192.png": 192,
  "icon-512.png": 512,
  "apple-touch-icon.png": 180,
  ...(fach.key === "physik" ? { "icon-maskable-512.png": 512 } : {}),
});

export const publicOrdner = (fach) => path.join(WURZEL, "apps", `merici-${fach.key}`, "public");

function chromePfad() {
  const kandidaten = [
    process.env.CHROME,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ];
  const da = kandidaten.find((p) => p && fs.existsSync(p));
  if (!da) throw new Error("Kein Chrome gefunden. Pfad in der Variablen CHROME angeben.");
  return da;
}

/** Alle PNG in einem einzigen Chrome-Lauf: die Seite zeichnet jedes SVG auf ein Canvas genauer Größe */
function zeichnePngs(auftraege) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "merici-icons-"));
  try {
    const seite = path.join(tmp, "seite.html");
    fs.writeFileSync(seite, `<!doctype html><meta charset="utf-8"><pre id="aus"></pre><script>
const auftraege = ${JSON.stringify(auftraege).replaceAll("<", "\\u003c")};
Promise.all(auftraege.map(async ({ svg, kante }) => {
  const bild = new Image();
  bild.src = "data:image/svg+xml," + encodeURIComponent(svg.replace("<svg ", '<svg width="' + kante + '" height="' + kante + '" '));
  await bild.decode();
  const c = document.createElement("canvas"); c.width = c.height = kante;
  c.getContext("2d").drawImage(bild, 0, 0, kante, kante);
  return c.toDataURL("image/png").split(",")[1];
})).then((daten) => { document.getElementById("aus").textContent = "FERTIG:" + daten.join(",") + ":ENDE"; });
</script>`);
    const dom = execFileSync(chromePfad(), [
      "--headless=new", "--disable-gpu", "--no-first-run", `--user-data-dir=${path.join(tmp, "profil")}`,
      "--virtual-time-budget=30000", "--dump-dom", pathToFileURL(seite).href,
    ], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 180_000, stdio: ["ignore", "pipe", "ignore"] });
    const treffer = dom.match(/FERTIG:([A-Za-z0-9+/=,]+):ENDE/);
    if (!treffer) throw new Error("Chrome hat keine Bilder geliefert.");
    return treffer[1].split(",").map((b) => Buffer.from(b, "base64"));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

function baue() {
  const auftraege = [];
  for (const fach of FAECHER) {
    const ordner = publicOrdner(fach);
    fs.writeFileSync(path.join(ordner, "icon.svg"), iconSvg(fach));
    fs.writeFileSync(path.join(ordner, "favicon.svg"), faviconSvg(fach));
    for (const [name, kante] of Object.entries(pngDateien(fach))) auftraege.push({ ziel: path.join(ordner, name), kante, svg: flaechenSvg(fach) });
  }
  const bilder = zeichnePngs(auftraege.map(({ svg, kante }) => ({ svg, kante })));
  auftraege.forEach((a, i) => fs.writeFileSync(a.ziel, bilder[i]));
  console.log(`${FAECHER.length} Fächer: SVG und ${auftraege.length} PNG geschrieben.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) baue();
