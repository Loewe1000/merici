// Tests: QR-Karten für Anmeldecodes (src/ui/qr-svg.ts) und Übernahme des Codes aus dem Link (src/ui/loginCodeFragment.ts)
// npx tsx --test server/tests/login-qr.test.ts
// Der QR-Code wird mit einem kleinen eigenen Decoder (Byte-Modus, Version 1 bis 6, Stufe M) zurückgelesen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { appBaseUrl, loginCodeUrl, qrShape, qrSvg, QR_QUIET } from "../../src/ui/qr-svg.ts";
import { formatCodeInput, parseCodeFragment, takeCodeFragment, zurStartseiteNachCode } from "../../src/ui/loginCodeFragment.ts";

// ---------------------------------------------------------------------------
// Minimaler QR-Decoder für saubere Matrizen (ohne Fehlerkorrektur)

const ALIGN: Record<number, number[]> = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34] };
/** Stufe M: [Blöcke, Datenbytes je Block] */
const BLOCKS_M: Record<number, [number, number]> = { 1: [1, 16], 2: [1, 28], 3: [1, 44], 4: [2, 32], 5: [2, 43], 6: [4, 27] };
const MASKS: ((i: number, j: number) => boolean)[] = [
  (i, j) => (i + j) % 2 === 0,
  (i) => i % 2 === 0,
  (_i, j) => j % 3 === 0,
  (i, j) => (i + j) % 3 === 0,
  (i, j) => (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0,
  (i, j) => ((i * j) % 2) + ((i * j) % 3) === 0,
  (i, j) => (((i * j) % 2) + ((i * j) % 3)) % 2 === 0,
  (i, j) => (((i * j) % 3) + ((i + j) % 2)) % 2 === 0,
];

function formatBits(data5: number): number {
  let d = data5 << 10;
  for (let bit = 14; bit >= 10; bit--) if (d & (1 << bit)) d ^= 0x537 << (bit - 10);
  return ((data5 << 10) | d) ^ 0x5412;
}

function decodeQr(m: boolean[][]): string {
  const n = m.length;
  const version = (n - 17) / 4;
  assert.ok(Number.isInteger(version) && version >= 1 && version <= 6, `Version ${version} wird vom Test-Decoder nicht gelesen`);
  // Formatinformation (senkrechter Teil neben dem Suchmuster oben links)
  let read = 0;
  for (let i = 0; i < 15; i++) {
    const row = i < 6 ? i : i < 8 ? i + 1 : n - 15 + i;
    if (m[row][8]) read |= 1 << i;
  }
  let level = -1, mask = -1;
  for (let data = 0; data < 32; data++) if (formatBits(data) === read) { level = data >> 3; mask = data & 7; }
  assert.equal(level, 0, "Fehlerkorrektur-Stufe M erwartet");
  // Funktionsmuster markieren
  const fn = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const box = (r0: number, c0: number, r1: number, c1: number) => {
    for (let r = Math.max(0, r0); r <= Math.min(n - 1, r1); r++) for (let c = Math.max(0, c0); c <= Math.min(n - 1, c1); c++) fn[r][c] = true;
  };
  box(0, 0, 8, 8); box(0, n - 8, 8, n - 1); box(n - 8, 0, n - 1, 8);
  box(6, 0, 6, n - 1); box(0, 6, n - 1, 6);
  const pos = ALIGN[version];
  for (const r of pos) for (const c of pos) if (!fn[r][c]) box(r - 2, c - 2, r + 2, c + 2);
  // Daten im Zickzack lesen
  const bits: number[] = [];
  let upward = true;
  for (let right = n - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let k = 0; k < n; k++) {
      const row = upward ? n - 1 - k : k;
      for (const col of [right, right - 1]) {
        if (fn[row][col]) continue;
        bits.push(m[row][col] !== MASKS[mask](row, col) ? 1 : 0);
      }
    }
    upward = !upward;
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  // Datenbytes aus den verschränkten Blöcken
  const [blocks, perBlock] = BLOCKS_M[version];
  const data: number[] = [];
  for (let b = 0; b < blocks; b++) for (let i = 0; i < perBlock; i++) data.push(bytes[i * blocks + b]);
  const stream = data.flatMap((byte) => Array.from({ length: 8 }, (_, i) => (byte >> (7 - i)) & 1));
  const take = (start: number, len: number) => stream.slice(start, start + len).reduce((a, b) => (a << 1) | b, 0);
  assert.equal(take(0, 4), 0b0100, "Byte-Modus erwartet");
  const count = take(4, 8);
  const out = Array.from({ length: count }, (_, i) => take(12 + 8 * i, 8));
  return new TextDecoder().decode(new Uint8Array(out));
}

// ---------------------------------------------------------------------------

test("Link der Karte: Code im Fragment, nie in der Query", () => {
  assert.equal(loginCodeUrl("https://mathe.example.de/", "ACDE-FH34-KMNP"), "https://mathe.example.de/#code=ACDE-FH34-KMNP");
  assert.equal(loginCodeUrl("https://mathe.example.de/app/?x=1#/lehrkraft", "ACDE-FH34"), "https://mathe.example.de/app/#code=ACDE-FH34");
  assert.equal(appBaseUrl({ origin: "https://physik.example.de", pathname: "/" }), "https://physik.example.de/");
  // PUBLIC_URL des Servers hat Vorrang vor der Adresse im Browser; leer oder unbrauchbar: Adresse im Browser
  assert.equal(appBaseUrl({ origin: "http://192.168.1.5:3000", pathname: "/" }, "https://mathe.example.de/"), "https://mathe.example.de/");
  assert.equal(appBaseUrl({ origin: "http://192.168.1.5:3000", pathname: "/" }, "https://mathe.example.de"), "https://mathe.example.de/");
  assert.equal(appBaseUrl({ origin: "https://physik.example.de", pathname: "/" }, ""), "https://physik.example.de/");
  assert.equal(appBaseUrl({ origin: "https://physik.example.de", pathname: "/" }, "kaputt"), "https://physik.example.de/");
  assert.ok(!loginCodeUrl("https://a.example/", "ACDE-FH34").includes("?"));
});

test("QR-Code lässt sich zurücklesen und enthält die URL mit Fragment", () => {
  for (const url of [
    "http://localhost:5173/#code=ACDE-FH34",
    "https://mathe.merici.example.de/#code=ACDE-FH34-KMNP",
    "https://informatik.schule.example.de/merici/#code=34679-ACDE-FHJK",
  ]) {
    const shape = qrShape(url);
    assert.equal(decodeQr(shape.modules), url);
  }
});

test("SVG: weiße Ruhezone von 4 Modulen, Pfad passt zu den Modulen", () => {
  const url = loginCodeUrl("https://mathe.example.de/", "ACDE-FH34-KMNP");
  const shape = qrShape(url);
  const n = shape.modules.length;
  assert.equal(shape.size, n + 2 * QR_QUIET);
  // Pfad zurück in Module übersetzen
  const back = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  for (const [, x, y] of shape.path.matchAll(/M(\d+) (\d+)h1v1h-1z/g)) back[Number(y) - QR_QUIET][Number(x) - QR_QUIET] = true;
  assert.deepEqual(back, shape.modules);
  assert.equal(decodeQr(back), url);
  const svg = qrSvg(url);
  assert.match(svg, new RegExp(`viewBox="0 0 ${shape.size} ${shape.size}"`));
  assert.match(svg, /<rect width="\d+" height="\d+" fill="#fff"\/>/);
});

test("Fragment lesen: Code formatiert, sonst nichts", () => {
  assert.equal(parseCodeFragment("#code=ACDE-FH34-KMNP"), "ACDE-FH34-KMNP");
  assert.equal(parseCodeFragment("#code=acdefh34"), "ACDE-FH34");
  assert.equal(parseCodeFragment("#code=ACDE%2DFH34"), "ACDE-FH34");
  assert.equal(parseCodeFragment("#code="), null);
  assert.equal(parseCodeFragment("#/lehrkraft"), null);
  assert.equal(formatCodeInput("ac de fh34 kmnp xyz"), "ACDE-FH34-KMNP");
});

test("Fragment wird sofort aus der Adresse entfernt (replaceState, kein neuer Eintrag)", () => {
  const calls: { state: unknown; url?: string }[] = [];
  const history = { state: { navPos: 3 }, replaceState(state: unknown, _unused: string, url?: string) { calls.push({ state, url }); } };
  const code = takeCodeFragment({ hash: "#code=ACDE-FH34-KMNP", pathname: "/", search: "" }, history);
  assert.equal(code, "ACDE-FH34-KMNP");
  assert.deepEqual(calls, [{ state: { navPos: 3 }, url: "/" }]);

  calls.length = 0;
  assert.equal(takeCodeFragment({ hash: "#/lehrkraft", pathname: "/", search: "" }, history), null);
  assert.equal(calls.length, 0, "andere Adressen bleiben unberührt");

  // auch ein kaputter Code verschwindet aus der Adresse
  assert.equal(takeCodeFragment({ hash: "#code=%E0", pathname: "/app/", search: "?x=1" }, history), "E0");
  assert.deepEqual(calls, [{ state: { navPos: 3 }, url: "/app/?x=1" }]);
});

test("Anmeldeseite eines Fachs: Code für alle Fächer ohne Zugang hier (hier = false) führt zur Startseite, sonst bleibt es im Fach", () => {
  assert.equal(zurStartseiteNachCode({ hier: false }), true);
  assert.equal(zurStartseiteNachCode({ hier: true }), false);
  assert.equal(zurStartseiteNachCode({}), false, "Code nur für dieses Fach (ohne Konto)");
  assert.equal(zurStartseiteNachCode(null), false);
});
