// Zeichen und Farben der Fächer: Die Dateien der Apps und ihre theme.css passen zur Liste branding/faecher.mjs, und die Farben des
// gemeinsamen Themas (src/ui/thema.css) sind lesbar.
// npx tsx --test packages/kern/server/tests/fach-zeichen.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
// @ts-expect-error reines JavaScript ohne Typen
import { BEDIENUNG, FAECHER, MERICI_BLAU } from "../../../../branding/faecher.mjs";
// @ts-expect-error reines JavaScript ohne Typen
import { M_PFAD, M_STRICH, PUNKT, SICHER, faviconSvg, iconSvg, pngDateien, publicOrdner } from "../../../../branding/icons-bauen.mjs";
// @ts-expect-error reines JavaScript ohne Typen
import { ALLE } from "../../../../apps/merici-alle/faecher.mjs";

interface Fach { key: string; name: string; kuerzel: string; hell: string; dunkel: string; feld: string }
const faecher = FAECHER as Fach[];
const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const lies = (...teile: string[]) => fs.readFileSync(path.join(WURZEL, ...teile), "utf8");

/** Breite, Höhe und erster Bildpunkt eines PNG (in der ersten Zeile gibt jeder Filter den ersten Punkt unverändert wieder) */
function png(datei: string) {
  const b = fs.readFileSync(datei);
  const teile: Buffer[] = [];
  for (let i = 8; i < b.length; i += 12 + b.readUInt32BE(i)) if (b.toString("latin1", i + 4, i + 8) === "IDAT") teile.push(b.subarray(i + 8, i + 8 + b.readUInt32BE(i)));
  const roh = zlib.inflateSync(Buffer.concat(teile));
  return { breite: b.readUInt32BE(16), hoehe: b.readUInt32BE(20), ecke: "#" + roh.subarray(1, 4).toString("hex") };
}

test("die Liste nennt genau die Fächer des gemeinsamen Containers, mit eindeutigen Kürzeln und Farben", () => {
  assert.deepEqual(faecher.map((f) => f.key), Object.keys(ALLE));
  for (const feld of ["kuerzel", "hell", "dunkel"] as const) assert.equal(new Set(faecher.map((f) => f[feld])).size, faecher.length, feld);
});

test("Zeichen jeder App wie von branding/icons-bauen.mjs (sonst: node branding/icons-bauen.mjs)", () => {
  for (const f of faecher) {
    const ordner = publicOrdner(f) as string;
    assert.equal(fs.readFileSync(path.join(ordner, "icon.svg"), "utf8"), iconSvg(f), `${f.key}/icon.svg`);
    assert.equal(fs.readFileSync(path.join(ordner, "favicon.svg"), "utf8"), faviconSvg(f), `${f.key}/favicon.svg`);
    for (const [name, kante] of Object.entries(pngDateien(f) as Record<string, number>)) {
      assert.deepEqual(png(path.join(ordner, name)), { breite: kante, hoehe: kante, ecke: f.hell }, `${f.key}/${name}: Größe und Fachfarbe bis in die Ecke`);
    }
    assert.match(lies("apps", `merici-${f.key}`, "index.html"), /<link rel="icon" href="\/favicon\.svg" type="image\/svg\+xml" \/>/, f.key);
  }
});

test("maskierbar: das ganze Zeichen liegt im sicheren Kreis (Radius 40 % der Kante)", () => {
  const ecken = [...(M_PFAD as string).matchAll(/(\d+) (\d+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  ecken.push([124, 404], [388, 404]);
  const abstand = (x: number, y: number) => Math.hypot(x - 256, y - 256);
  const weitester = Math.max(...ecken.map(([x, y]) => abstand(x, y) + M_STRICH / 2), abstand(PUNKT.cx, PUNKT.cy) + PUNKT.r);
  assert.ok(weitester * SICHER <= 0.4 * 512, String(weitester * SICHER));
});

test("LogoMark zeichnet dasselbe M mit Punkt", () => {
  const tsx = lies("packages/kern/src/ui/LogoMark.tsx");
  for (const teil of [`d="${M_PFAD}"`, `strokeWidth="${M_STRICH}"`, `cx="${PUNKT.cx}" cy="${PUNKT.cy}" r="${PUNKT.r}"`]) assert.ok(tsx.includes(teil), teil);
});

test("theme.css jeder App setzt ihre Fachfarbe: einmal hell, zweimal dunkel", () => {
  for (const f of faecher) {
    const css = lies("apps", `merici-${f.key}`, "src/theme.css");
    const werte = [...css.matchAll(/--fach:\s*(#[0-9a-f]{6})\s*;/g)].map((m) => m[1]);
    assert.deepEqual(werte, [f.hell, f.dunkel, f.dunkel], f.key);
  }
});

type Farben = Record<string, string>;
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const helligkeit = (farbe: number[]) => farbe.map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  .reduce((summe, c, i) => summe + c * [0.2126, 0.7152, 0.0722][i], 0);
const kontrast = (a: number[], b: number[]) => {
  const [x, y] = [helligkeit(a), helligkeit(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

test("gemeinsames Thema: Text mit 4,5:1, Zeichen auf der Fachfarbe mit 3:1, hell und dunkel", () => {
  const css = lies("packages/kern/src/ui/thema.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const bloecke = [...css.matchAll(/(:root[^{]*)\{([^{}]*)\}/g)].map((m) => Object.fromEntries([...m[2].matchAll(/--([\w-]+):\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()])) as Farben);
  assert.equal(bloecke.length, 3);
  const [hell, system, manuell] = bloecke;
  assert.deepEqual(system, manuell, "beide Dunkelblöcke gleich");
  assert.equal(hell.accent, MERICI_BLAU.hell);
  assert.equal(manuell.accent, MERICI_BLAU.dunkel);
  const paare: [string, string[]][] = [
    ["ink", ["bg", "surface", "surface-2", "accent-soft"]], ["muted", ["bg", "surface", "surface-2"]],
    ["accent", ["bg", "surface", "accent-soft"]], ["accent-strong", ["surface", "accent-soft"]], ["on-accent", ["accent"]],
    ["good", ["surface"]], ["good-strong", ["good-soft", "surface"]], ["bad", ["surface", "bad-soft"]], ["on-bad", ["bad"]],
    ["hint", ["surface", "hint-soft"]], ["accent-2-strong", ["accent-2-soft"]], ["ink", ["lv2-soft", "lv3-soft"]], ["lv2-strong", ["lv2-soft"]], ["lv3-strong", ["lv3-soft"]],
  ];
  for (const [modus, t] of [["hell", hell], ["dunkel", { ...hell, ...manuell }]] as const) {
    for (const [vorn, gruende] of paare) for (const grund of gruende) {
      const k = kontrast(rgb(t[vorn]), rgb(t[grund]));
      assert.ok(k >= 4.5, `${modus}: --${vorn} auf --${grund} nur ${k.toFixed(2)}`);
    }
    const anteil = parseFloat(t["fach-anteil"]) / 100;
    for (const f of faecher) {
      const fach = rgb(modus === "hell" ? f.hell : f.dunkel);
      const kopf = rgb(t.surface).map((c, i) => c * (1 - anteil) + fach[i] * anteil);
      const strong = BEDIENUNG[f.key][modus].strong;
      for (const [text, farbe] of [["ink", t.ink], ["accent-strong", strong]]) assert.ok(kontrast(rgb(farbe), kopf) >= 4.5, `${modus}: --${text} auf der Kopfzeile ${f.key}`);
      assert.ok(kontrast(rgb(t["on-fach"]), fach) >= 3, `${modus}: Zeichen auf ${f.key}`);
    }
  }
});

test("Bedienung in der Fachfarbe: theme.css und Mails wie in der Liste, Schrift mit 4,5:1, hell und dunkel", () => {
  const grund = { hell: ["#ffffff", "#f6f5f2"], dunkel: ["#222523", "#171917", "#2c302d"] };
  for (const f of faecher) {
    const b = BEDIENUNG[f.key];
    const css = lies("apps", `merici-${f.key}`, "src/theme.css");
    const wert = (name: string) => [...css.matchAll(new RegExp(`--${name}: (#[0-9a-f]{6});`, "g"))].map((m) => m[1]);
    for (const [name, feld] of [["brand", "accent"], ["accent", "accent"], ["accent-strong", "strong"], ["accent-soft", "soft"], ["on-accent", "on"], ["focus", "strong"]] as const) {
      assert.deepEqual(wert(name), [b.hell[feld], b.dunkel[feld], b.dunkel[feld]], `${f.key}: --${name}`);
    }
    assert.ok(lies("apps", `merici-${f.key}`, "src/profil.app.ts").includes(`mailFarben: { kraeftig: "${b.hell.strong}", hell: "${b.hell.soft}" }`), `${f.key}: Farben der Mails`);
    for (const modus of ["hell", "dunkel"] as const) {
      const v = b[modus];
      for (const [vorn, hinten] of [[v.on, v.accent], [v.on, v.strong], [v.accent, v.soft], [v.strong, v.soft], ...grund[modus].map((g) => [v.accent, g])]) {
        const k = kontrast(rgb(vorn), rgb(hinten));
        assert.ok(k >= 4.5, `${f.key} ${modus}: ${vorn} auf ${hinten} nur ${k.toFixed(2)}`);
      }
    }
  }
});

test("Startseite: jedes Fach in genau einer Gruppe, Name und Knopffarbe wie in der Liste, Weiß darauf mit 4,5:1", () => {
  const html = lies("apps/merici-alle/start/index.html");
  const gruppen = [...html.matchAll(/<section class="gruppe"[\s\S]*?<\/section>/g)].map((m) => m[0]);
  const knoepfe = gruppen.flatMap((g) => [...g.matchAll(/<li data-fach="([a-z]+)"><a class="fach" href="\1\/" style="--f:(#[0-9a-f]{6});--fd:(#[0-9a-f]{6})"><strong>(.*?)<\/strong><\/a><\/li>/g)]);
  assert.equal(html.match(/<li data-fach=/g)!.length, knoepfe.length, "kein Knopf außerhalb der Gruppen");
  assert.deepEqual(knoepfe.map((k) => k[1]).sort(), faecher.map((f) => f.key).sort());
  for (const [, key, feld, dunkel, name] of knoepfe) {
    const f = faecher.find((x) => x.key === key)!;
    assert.deepEqual([name, feld, dunkel], [f.name, f.feld, f.dunkel], key);
    assert.ok(kontrast(rgb("#ffffff"), rgb(feld!)) >= 4.5, `${key}: Weiß auf ${feld} nur ${kontrast(rgb("#ffffff"), rgb(feld!)).toFixed(2)}`);
  }
});
