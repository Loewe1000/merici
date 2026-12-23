// Selbsttest der Wellenoptik-Simulationen: Kern (Spalt- und Gitterfunktion, Zeigerkette, Bragg, de Broglie), Interferenz (Maxima gegen Gittergleichung,
// Messtabelle, Auswertung, Level) und Elektronenbeugung (Ringdurchmesser gegen Bragg, Magnet gegen den Teilchen-Integrator, Messtabelle, Level).
// Läuft ohne Browser.
import { E_LADUNG, M_ELEKTRON, integriere } from "./kern/teilchen";
import { auswerten, leereTabelle, tabelleAusJson, uebernehmen } from "./kern/messtabelle";
import { levelStart, musterErgebnis, pruefeErgebnis, pruefeLevel, pruefeZustand } from "./kern/kurs";
import {
  H_PLANCK, WEISSLICHT, braggWinkel, deBroglieElektron, gitterFunktion, hauptmaximumSin, intensitaet, schirmFarben, schirmLage, sinWinkel, sinc, spektralRgb, zeigerKette, C_LICHT,
  type Struktur,
} from "./kern/welle";
import { INTERFERENZ, INTERFERENZ_REGLER, INTERFERENZ_SPALTEN, statusText as interferenzStatus } from "./interferenz/def";
import { INTERFERENZ_LEVEL, LASER_X } from "./interferenz/kurs";
import { ordnungen, BLENDEN, K as IK, START as IS, aufbau, ausschnittHalb, hauptmaximumLage, kennzahlen as interferenzKenn, marken, naechsteMarke, normalisiere as iNorm, type InterferenzZustand } from "./interferenz/physik";
import { BEUGUNG_LEVEL } from "./beugung/kurs";
import { BEUGUNG_REGLER, BEUGUNG_SPALTEN, ELEKTRONENBEUGUNG, statusText as beugungStatus } from "./beugung/def";
import {
  K as BK, START as BS, glanzwinkel, normalisiere as bNorm, ringDurchmesser, ringKlein, ringSichtbar, schirmHelligkeit, schieberAblesen, schieberAmRing, verschiebung, wellenlaenge, type BeugungZustand,
} from "./beugung/physik";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

type Fail = (where: string, message: string) => void;
const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);

export function runWelleSelftest(fail: Fail) {
  const w = "Simulation Wellenoptik";
  kernTest(fail, w);
  interferenzTest(fail, w);
  interferenzTabelle(fail, w);
  interferenzLevel(fail, w);
  beugungTest(fail, w);
  beugungTabelle(fail, w);
  beugungLevel(fail, w);
  verzeichnisTest(fail, w);
  textTest(fail, w);
}

function kernTest(fail: Fail, w: string) {
  // Gitterfunktion: Hauptmaxima = 1, Nullstellen bei m/N, N − 2 Nebenmaxima zwischen zwei Hauptmaxima, Mittelwert 1/N
  for (const N of [2, 3, 5, 10, 100]) {
    for (const k of [0, 1, 2, 5]) if (Math.abs(gitterFunktion(N, 2 * Math.PI * k) - 1) > 1e-9) fail(w, `Gitterfunktion N = ${N}: Hauptmaximum k = ${k} ist nicht 1`);
    for (const m of [1, 2, N - 1]) if (m % N !== 0 && gitterFunktion(N, (2 * Math.PI * m) / N) > 1e-18) fail(w, `Gitterfunktion N = ${N}: keine Nullstelle bei ${m}/${N}`);
    const n = 40000;
    let summe = 0, nebenmax = 0, vorher = 0, vorher2 = 0;
    for (let i = 1; i < n; i++) {
      const v = gitterFunktion(N, (2 * Math.PI * i) / n);
      summe += v;
      if (i > 2 && vorher > vorher2 && vorher > v && vorher > 1e-9) nebenmax++;
      vorher2 = vorher; vorher = v;
    }
    if (rel(summe / n, 1 / N) > 6e-3) fail(w, `Gitterfunktion N = ${N}: Mittelwert ${summe / n} statt ${1 / N}`);
    if (nebenmax !== N - 2) fail(w, `Gitterfunktion N = ${N}: ${nebenmax} Nebenmaxima statt ${N - 2}`);
  }
  if (Math.abs(sinc(0) - 1) > 1e-12 || Math.abs(sinc(Math.PI)) > 1e-12) fail(w, "sinc");
  // Intensität: Hauptmaxima gegen die Gittergleichung g·sin(α_k) = k·λ (schmaler Spalt: Spaltfunktion 1), Dunkelheit dazwischen beim Doppelspalt
  for (const lam of [445e-9, 532e-9, 650e-9]) for (const g of [250e-6, 12.5e-6, 3.33e-6, 1.667e-6]) for (const N of [2, 3, 5, 10, 100]) {
    const st: Struktur = { N, g, b: 1e-13 };
    for (let k = 0; k < 6; k++) {
      const sin = hauptmaximumSin(g, lam, k);
      if (sin === null) { if (Math.abs((k * lam) / g) < 1) fail(w, "hauptmaximumSin lässt ein mögliches Maximum aus"); continue; }
      if (Math.abs(intensitaet(st, lam, sin) - 1) > 1e-6) fail(w, `Hauptmaximum k = ${k}, N = ${N}, g = ${g}: I = ${intensitaet(st, lam, sin)}`);
      // das Maximum ist ein Maximum: daneben ist es dunkler
      if (k > 0 && intensitaet(st, lam, sin * 1.0008) > intensitaet(st, lam, sin) + 1e-12) fail(w, `Maximum k = ${k} ist keins (N = ${N})`);
    }
    if (N === 2) {
      const sin = hauptmaximumSin(g, lam, 1);
      if (sin !== null && intensitaet(st, lam, (0.5 * lam) / g) > 1e-9) fail(w, "Doppelspalt: Minimum bei sin(α) = λ/(2g) nicht dunkel");
    }
  }
  // Einzelspalt: Minima bei b·sin(α_k) = k·λ
  for (const b of [50e-6, 100e-6, 200e-6]) for (let k = 1; k <= 4; k++) {
    const lam = 532e-9;
    if (intensitaet({ N: 1, g: 0, b }, lam, (k * lam) / b) > 1e-18) fail(w, `Einzelspalt b = ${b}: Minimum k = ${k} nicht dunkel`);
  }
  if (intensitaet({ N: 1, g: 0, b: 1e-4 }, 5e-7, 0) !== 1) fail(w, "Einzelspalt: Mitte ist nicht 1");
  // Zeigerkette: Länge² der Summe = Intensität, Kette hat N Zeiger gleicher Länge
  for (const N of [2, 3, 5, 10, 100]) for (const sin of [0, 0.0007, 0.0123, 0.2, -0.05]) {
    const st: Struktur = { N, g: 3.33e-6, b: 1.66e-6 };
    const k = zeigerKette(st, 6.5e-7, sin);
    if (k.punkte.length !== N + 1) fail(w, `Zeigerkette N = ${N}: ${k.punkte.length} Punkte`);
    if (Math.abs(k.betrag2 - intensitaet(st, 6.5e-7, sin)) > 1e-12) fail(w, `Zeigerkette N = ${N}, sin = ${sin}: Länge² ${k.betrag2} ≠ I ${intensitaet(st, 6.5e-7, sin)}`);
  }
  // Geometrie: Schirmpunkt ↔ sin(α) umkehrbar; exakt, nicht Kleinwinkel (bei 40° ist tan ≠ sin)
  for (const [s, a] of [[0.01, 2], [0.3, 1], [-0.45, 0.5], [0, 3]] as const) if (Math.abs(schirmLage(sinWinkel(s, a), a) - s) > 1e-12) fail(w, `Schirmpunkt ${s} bei a = ${a} nicht umkehrbar`);
  if (Math.abs(sinWinkel(0.5, 0.5) - Math.sin(Math.atan(1))) > 1e-12) fail(w, "sinWinkel 45°");
  // Farben: Weißlicht mischt in der Mitte zu Weiß, Rot liegt außen, Blau innen
  const g1 = 3.33e-6;
  const row = schirmFarben({ struktur: { N: 10, g: g1, b: g1 / 2 }, lam: WEISSLICHT, a: 0.5, halb: 0.4, n: 801, proben: 4 });
  const mitte = [row[400 * 3]!, row[400 * 3 + 1]!, row[400 * 3 + 2]!];
  if (mitte.some((c) => Math.abs(c - 1) > 0.04)) fail(w, `Weißlicht: Mitte nicht weiß (${mitte.map((c) => c.toFixed(2)).join(", ")})`);
  let iR = 0, iB = 0, mR = 0, mB = 0;
  for (let i = 430; i < 800; i++) { if (row[i * 3]! > mR && row[i * 3 + 2]! < 0.2) { mR = row[i * 3]!; iR = i; } if (row[i * 3 + 2]! > mB && row[i * 3]! < 0.2) { mB = row[i * 3 + 2]!; iB = i; } }
  if (!(iR > iB)) fail(w, `Spektrum 1. Ordnung: Rot (${iR}) liegt nicht außen von Blau (${iB})`);
  const spiegel = Array.from({ length: 800 }, (_, i) => Math.abs(row[i * 3]! - row[(800 - i) * 3]!)).reduce((m, v) => Math.max(m, v), 0);
  if (spiegel > 1e-6) fail(w, `Schirmbild nicht symmetrisch (${spiegel})`);
  for (const lam of [4.0e-7, 4.45e-7, 5.32e-7, 6.5e-7, 7.0e-7]) { const c = spektralRgb(lam); if (Math.max(...c) > 1.0001 || Math.min(...c) < 0) fail(w, `spektralRgb(${lam}) außerhalb 0 bis 1`); }
  const rot = spektralRgb(650e-9), blau = spektralRgb(445e-9), gruen = spektralRgb(532e-9);
  if (!(rot[0] > 0.9 && rot[2] < 0.1 && gruen[1] > 0.9 && blau[2] > 0.9)) fail(w, "spektralRgb: Rot, Grün, Blau erkennbar");
  // Bragg und de Broglie
  if (rel(deBroglieElektron(100), 122.64e-12) > 5e-4) fail(w, `de Broglie bei 100 V: ${deBroglieElektron(100)}`);
  if (rel(deBroglieElektron(100), H_PLANCK / Math.sqrt(2 * M_ELEKTRON * E_LADUNG * 100)) > 1e-12) fail(w, "de Broglie weicht von h/√(2·m·e·U) ab");
  const rk = deBroglieElektron(10000, true) / deBroglieElektron(10000);
  if (rel(rk, 1 / Math.sqrt(1 + (E_LADUNG * 10000) / (2 * M_ELEKTRON * C_LICHT ** 2))) > 1e-12 || !(rk < 0.996 && rk > 0.994)) fail(w, `relativistische Korrektur bei 10 kV: Faktor ${rk}`);
  const th = braggWinkel(213e-12, 20e-12, 1)!;
  if (Math.abs(2 * 213e-12 * Math.sin(th) - 20e-12) > 1e-24) fail(w, "Bragg-Bedingung 2·d·sin(θ) = λ verletzt");
  if (braggWinkel(100e-12, 300e-12) !== null) fail(w, "Bragg: unmögliche Reflexion ergibt einen Winkel");
}

// ---------------------------------------------------------------------------
// Interferenz

function interferenzTest(fail: Fail, w: string) {
  // Zustand: Bereiche, Rastung, JSON-Rundreise, Reglerliste
  const z = iNorm({ licht: 9, blende: -3, N: 4, b: 70e-6, a: 99, s: 2, lambdaX: 1e-9 });
  if (z.licht !== 4 || z.blende !== 0 || z.N !== 3 || z.b !== 50e-6 || z.a !== 5 || z.s !== 0.5 || z.lambdaX !== 380e-9) fail(w, `normalisiere: ${JSON.stringify(z)}`);
  if (iNorm({ N: 7 }).N !== 5 && iNorm({ N: 7 }).N !== 10) fail(w, "N rastet nicht auf eine Auswahl");
  if (iNorm({ a: 2.013 }).a !== 2 || iNorm({ s: NaN }).s !== IS.s) fail(w, "normalisiere rastet nicht");
  const x = iNorm({ licht: 2, blende: 3, N: 100, a: 1.35, s: 0.1234 });
  if (JSON.stringify(x) !== JSON.stringify(iNorm(JSON.parse(JSON.stringify(x))))) fail(w, "Zustand übersteht JSON nicht");
  for (const k of Object.keys(IS)) if (k !== "lambdaX" && !INTERFERENZ_REGLER.some((r) => r.id === k)) fail(w, `Zustandsgröße ${k} hat keinen Regler`);
  for (const r of INTERFERENZ_REGLER) {
    if (!(r.id in IS)) fail(w, `Regler ${r.id} fehlt im Zustand`);
    if (r.art === "wahl" && (!r.optionen || r.optionen.length < 2)) fail(w, `Wahl ${r.id}: Optionen fehlen`);
    if (r.art === "wahl") for (const o of r.optionen!) if (iNorm({ [r.id]: o.wert })[r.id as keyof InterferenzZustand] !== o.wert) fail(w, `Wahl ${r.id}: Wert ${o.wert} wird verändert`);
    if (r.art === "regler" && (r.min === undefined || r.max === undefined || !r.schritt)) fail(w, `Regler ${r.id}: Bereich fehlt`);
  }
  if (BLENDEN.length !== (INTERFERENZ_REGLER.find((r) => r.id === "blende")!.optionen!.length)) fail(w, "Blendenrad und Auswahl passen nicht zusammen");
  // Maxima der Rechnung gegen die Gittergleichung und gegen die Intensität
  for (const licht of [0, 1, 2, 4]) for (const blende of [0, 1, 2, 3, 4]) for (const N of [2, 3, 5, 10, 100]) for (const a of [0.5, 2, 5]) {
    const zs = iNorm({ ...IS, licht, blende, N, a });
    const A = aufbau(zs);
    for (const m of marken(zs)) {
      // Gittergleichung: g·sin(α_k) = k·λ, α aus tan(α) = s/a
      const sinA = sinWinkel(m.s, a);
      if (rel(A.gMass * sinA, m.k * A.lam1) > 1e-9) fail(w, `Maximum ${m.k} (licht ${licht}, blende ${blende}): g·sin(α) ≠ k·λ`);
      // und es ist hell: Intensität dort mindestens so groß wie ein Stück daneben
      // (die Gitterfunktion hat dort ihr Hauptmaximum; das Produkt mit der Spaltfunktion kann an den Rändern der Spaltfunktion etwas verschoben sein)
      const i0 = intensitaet(A.struktur, A.lam1, sinA);
      const delta = (2 * Math.PI * A.struktur.g * sinA) / A.lam1;
      const nachbar = (2 * Math.PI * A.struktur.g * sinWinkel(m.s * 1.01, a)) / A.lam1;
      if (i0 < 0.002 || gitterFunktion(A.struktur.N, nachbar) > gitterFunktion(A.struktur.N, delta) + 1e-9) fail(w, `Maximum ${m.k} nicht hell/nicht lokal maximal (licht ${licht}, blende ${blende}, N ${N}, a ${a}): ${i0}`);
      if (m.s > IK.schirmHalb) fail(w, "Marke außerhalb des Schirms");
    }
    if (hauptmaximumLage(zs, 0) !== 0) fail(w, "Maximum 0. Ordnung nicht in der Mitte");
  }
  // Weißlicht hat keine Marken; Einzelspalt: Minima
  if (marken(iNorm({ ...IS, licht: 3 })).length !== 0) fail(w, "Weißlicht hat Marken");
  const ez = iNorm({ ...IS, blende: 5, a: 5, b: 50e-6 });
  for (const m of marken(ez)) { if (m.art !== "minimum") fail(w, "Einzelspalt: Marke ist kein Minimum"); if (intensitaet(aufbau(ez).struktur, 650e-9, sinWinkel(m.s, 5)) > 1e-12) fail(w, `Einzelspalt: Minimum ${m.k} nicht dunkel`); }
  if (marken(ez).length < 2) fail(w, "Einzelspalt: zu wenige Minima auf dem Schirm");
  // Ausschnitt: zeigt mindestens die ersten beiden Ordnungen, nie mehr als der Schirm
  for (const blende of [0, 1, 2, 3, 4, 5]) for (const a of [0.5, 2, 5]) {
    const zs = iNorm({ ...IS, blende, a });
    const h = ausschnittHalb(zs);
    if (!(h > 0 && h <= IK.schirmHalb)) fail(w, `Ausschnitt ${h} (blende ${blende}, a ${a})`);
    const m = marken(zs);
    if (m.length >= 2 && m[1]!.s > h * 1.001) fail(w, `Ausschnitt ${h} zeigt die 2. Ordnung (${m[1]!.s}) nicht (blende ${blende}, a ${a})`);
  }
  // Marken-Erkennung am Zeiger
  const dz = iNorm({ ...IS, licht: 0, blende: 0, N: 2, a: 5 });
  const s2 = hauptmaximumLage(dz, 2)!;
  if (naechsteMarke({ ...dz, s: s2 }) !== 2 || naechsteMarke({ ...dz, s: -s2 }) !== 2) fail(w, "Zeiger auf dem 2. Maximum wird nicht erkannt");
  if (naechsteMarke({ ...dz, s: (hauptmaximumLage(dz, 2)! + hauptmaximumLage(dz, 3)!) / 2 }) !== -1) fail(w, "Zeiger zwischen den Maxima gilt als Maximum");
  if (naechsteMarke({ ...dz, s: 0 }) !== -1) fail(w, "Maximum 0. Ordnung zählt als Messpunkt");
  const kz = interferenzKenn(iNorm({ ...IS, blende: 2, N: 100, a: 3.85 }));
  if (Math.abs((kz.d1 as number) - 0.2) > 0.002) fail(w, `Kennzahl d1 ${kz.d1}`);
  if (interferenzKenn(iNorm({ ...IS, blende: 2, N: 100, a: 5 })).d1 !== 0.26 && Math.abs((interferenzKenn(iNorm({ ...IS, blende: 2, N: 100, a: 5 })).d1 as number) - 0.26) > 0.01) fail(w, "Kennzahl d1 bei 5 m");

  // Texte stimmen mit der Rechnung überein (Hülle, Blendenart, fehlende Ordnungen)
  const dst = interferenzStatus(iNorm({ ...IS, licht: 0, blende: 0, N: 2, a: 2 }));
  if (/gleich hell/.test(dst) || !/schwächer/.test(dst) || !/Hülle/.test(dst)) fail(w, `Doppelspalt-Text: ${dst}`);
  const h = (k: number) => intensitaet({ N: 2, g: 250e-6, b: 50e-6 }, IK.lam.rot, (k * IK.lam.rot) / 250e-6);
  if (!(h(1) > h(2) && h(2) > h(3) && Math.abs(h(1) - 0.875) > 0.02 === false && Math.abs(h(2) - 0.572) < 0.02 && Math.abs(h(3) - 0.255) < 0.02)) fail(w, `Hüllenwerte 0,88/0,57/0,26 bei 50 µm: ${h(1)} ${h(2)} ${h(3)}`);
  if (IS.b !== 50e-6) fail(w, "Standard-Spaltbreite nicht 50 µm");
  const gst = interferenzStatus(iNorm({ ...IS, blende: 2, N: 2, a: 2 }));
  if (/^Doppelspalt/.test(gst) || !/^Gitter mit nur 2 /.test(gst) || !/Ordnung/.test(gst) || !/Viertel so breit/.test(gst) || /100/.test(gst)) fail(w, `Gitter mit N = 2 bekommt falschen Text: ${gst}`);
  const g80 = iNorm({ ...IS, blende: 2, N: 100, a: 1 });
  const o80 = ordnungen(g80);
  if (o80.marken.some((m) => m.k % 4 === 0) || !o80.marken.some((m) => m.k === 2) || o80.fehlend.length < 1 || o80.fehlend.some((k) => k % 4 !== 0)) fail(w, "Gitter: jede vierte Ordnung muss fehlen, die 2. sichtbar sein");
  if (!/4\./.test(interferenzStatus(g80)) || !/Viertel so breit/.test(interferenzStatus(g80))) fail(w, `Gitter-Text erklärt fehlende Ordnungen nicht: ${interferenzStatus(g80)}`);
  const dop = ordnungen(iNorm({ ...IS, blende: 0, N: 2, a: 2 }));
  if (dop.fehlend[0] !== 5 || !/einzelspalt/i.test(interferenzStatus(iNorm({ ...IS, blende: 0, N: 2, a: 2 })))) fail(w, "Doppelspalt b = 50 µm: 5. Ordnung muss fehlen und erklärt sein");
  const r = INTERFERENZ_REGLER;
  if (!r.find((x) => x.id === "b")!.wenn || [r.find((x) => x.id === "b")!.wenn!].flat()[0]!.in.includes(2)) fail(w, "Spaltbreite beim Gitter nicht ausgeblendet");
  if (!/Einzelspalt/.test(interferenzStatus(iNorm({ ...IS, blende: 5 }))) || /Gitter/.test(interferenzStatus(iNorm({ ...IS, blende: 5 })))) fail(w, "Einzelspalt-Text");
}

function interferenzTabelle(fail: Fail, w: string) {
  const def = INTERFERENZ;
  // Messreihen mit Zeiger auf den Maxima, Auswertung liefert λ
  const faelle: { z: Partial<InterferenzZustand>; id: string; tol: number; lam: number }[] = [
    { z: { licht: 0, blende: 0, N: 2, a: 5 }, id: "sin-k", tol: 0.04, lam: IK.lam.rot },
    { z: { licht: 1, blende: 1, N: 2, a: 5 }, id: "sin-k", tol: 0.05, lam: IK.lam.gruen },
    { z: { licht: 2, blende: 2, N: 100, a: 2 }, id: "sin-k", tol: 0.01, lam: IK.lam.blau },
    { z: { licht: 0, blende: 3, N: 100, a: 0.5 }, id: "sin-k", tol: 0.02, lam: IK.lam.rot },
    { z: { licht: 0, blende: 4, N: 100, a: 0.5 }, id: "sin-k", tol: 0.02, lam: IK.lam.rot },
    { z: { licht: 4, lambdaX: LASER_X, blende: 0, N: 2, a: 5 }, id: "sin-k", tol: 0.04, lam: LASER_X },
    { z: { licht: 0, blende: 0, N: 5, a: 5 }, id: "d-k", tol: 0.04, lam: IK.lam.rot },
    { z: { licht: 0, blende: 5, a: 5, b: 50e-6 }, id: "sin-k", tol: 0.03, lam: IK.lam.rot },
    { z: { licht: 1, blende: 5, a: 5, b: 100e-6 }, id: "sin-k", tol: 0.03, lam: IK.lam.gruen },
  ];
  for (const f of faelle) {
    const z0 = iNorm({ ...IS, ...f.z });
    let tab = leereTabelle();
    const ms = marken(z0).slice(0, 5);
    if (ms.length < 1) { fail(w, `${JSON.stringify(f.z)}: kein Maximum auf dem Schirm`); continue; }
    // Gitter mit wenigen Ordnungen: die Messpunkte der anderen Seite zählen dazu (gleiche Ordnung, Betrag des Abstands)
    const punkte = ms.length >= 3 ? ms : [...ms, ...ms.map((m) => ({ ...m, s: -m.s })), ...ms];
    for (const { k, s } of punkte) {
      const e = uebernehmen(def, { ...z0, s }, tab);
      if (e.fehler) { fail(w, `${JSON.stringify(f.z)}: Messwert k = ${k} nicht übernommen (${e.fehler})`); continue; }
      tab = e.tabelle;
      if (tab.zeilen[tab.zeilen.length - 1]!.werte.k !== k) fail(w, `Ordnung k = ${k} falsch erkannt`);
    }
    const lauf = auswerten(def.auswertungen.find((x) => x.id === f.id)!, tab);
    if ("fehler" in lauf.ergebnis) { fail(w, `${JSON.stringify(f.z)}: Auswertung ${lauf.ergebnis.fehler}`); continue; }
    if (rel(lauf.ergebnis.wert, f.lam) > f.tol) fail(w, `${JSON.stringify(f.z)} (${f.id}): λ = ${lauf.ergebnis.wert} statt ${f.lam}`);
  }
  // Fehlerfälle
  const z0 = iNorm({ ...IS, licht: 0, blende: 0, N: 2, a: 5 });
  if (!uebernehmen(def, { ...z0, s: 0 }, leereTabelle()).fehler) fail(w, "Mitte als Messwert übernommen");
  if (!uebernehmen(def, { ...z0, s: (hauptmaximumLage(z0, 1)! + hauptmaximumLage(z0, 2)!) / 2 }, leereTabelle()).fehler) fail(w, "Stelle zwischen den Maxima als Messwert übernommen");
  if (!uebernehmen(def, { ...z0, licht: 3, s: 0.01 }, leereTabelle()).fehler) fail(w, "Weißlicht als Messwert übernommen");
  // Ablesen: auf 0,5 mm gerundet, Fehler höchstens 1 mm + Rundung, wiederholbar
  const mess = (zz: Partial<InterferenzZustand>) => { const m = def.messen(iNorm({ ...z0, ...zz })); return m.ok ? m.werte.d! : NaN; };
  const exakt = hauptmaximumLage(z0, 3)!;
  if (Math.abs(mess({ s: exakt }) - exakt) > 0.00026) fail(w, "Ablesen weicht um mehr als die Rundung ab");
  const f1 = mess({ s: exakt, ablesefehler: true }), f2 = mess({ s: exakt, ablesefehler: true });
  if (f1 !== f2) fail(w, "Ablesefehler nicht wiederholbar");
  for (let k = 1; k <= 4; k++) { const e = hauptmaximumLage(z0, k)!; if (Math.abs(mess({ s: e, ablesefehler: true }) - e) > 0.00126) fail(w, `Ablesefehler bei k = ${k} größer als 1 mm`); }
  // Einheiten der Spalten, JSON-Rundreise
  let tab = leereTabelle();
  for (let k = 1; k <= 4; k++) tab = uebernehmen(def, { ...z0, s: hauptmaximumLage(z0, k)! }, tab).tabelle;
  const rund = tabelleAusJson(JSON.parse(JSON.stringify(tab)), def);
  if (JSON.stringify(rund) !== JSON.stringify(tab) || tab.zeilen.length !== 4) fail(w, "Messtabelle übersteht JSON nicht");
  for (const s of INTERFERENZ_SPALTEN) if (typeof tab.zeilen[0]!.werte[s.id] !== "number") fail(w, `Spalte ${s.id} fehlt`);
  // gemischte Schirmabstände: d gegen k verweigert, sin gegen k geht
  const gem = uebernehmen(def, { ...iNorm({ ...z0, a: 2 }), s: hauptmaximumLage(iNorm({ ...z0, a: 2 }), 1)! }, tab).tabelle;
  if (!("fehler" in auswerten(def.auswertungen[1]!, gem).ergebnis)) fail(w, "d gegen k bei wechselndem Schirmabstand ausgewertet");
  if ("fehler" in auswerten(def.auswertungen[0]!, gem).ergebnis) fail(w, "sin(α) gegen k bei wechselndem Schirmabstand verweigert");
  // Stillstand: Zustand nach Messen bleibt gleich (messen verändert nichts)
  const vorher = JSON.stringify(z0);
  def.messen(z0);
  if (JSON.stringify(z0) !== vorher) fail(w, "messen verändert den Zustand");
}

function interferenzLevel(fail: Fail, w: string) {
  const [l1, l2] = INTERFERENZ_LEVEL;
  const def = INTERFERENZ;
  const ok = (u: Partial<InterferenzZustand>) => pruefeZustand(l1!, def, { ...levelStart(def, l1!), ...u }).ok;
  if (!ok({ a: 3.85 })) fail(w, "Level Gitter: a = 3,85 m sollte reichen");
  if (!ok({ a: 3.9 }) || !ok({ a: 3.8 })) fail(w, "Level Gitter: ±5 cm sollte reichen");
  if (ok({ a: 3 }) || ok({ a: 5 }) || ok({ a: 1 })) fail(w, "Level Gitter: falsche Abstände gelten");
  if (ok({ a: 3.85, licht: 2 }) || ok({ a: 3.85, blende: 3 }) || ok({ a: 3.85, N: 2 })) fail(w, "Level Gitter: gesperrte Regler verstellt sollte nicht gelten");
  if (!pruefeZustand(l1!, def, { ...levelStart(def, l1!), a: 1 }).meldung.includes("20 cm")) fail(w, "Level Gitter: Meldung nennt die Bedingung nicht");
  const me = musterErgebnis(l2!, def);
  if (typeof me !== "number" || rel(me, LASER_X) > 0.05) fail(w, `Level Laser X: Musterergebnis ${JSON.stringify(me)}`);
  if (!pruefeErgebnis(l2!, 455e-9).ok || !pruefeErgebnis(l2!, 495e-9).ok) fail(w, "Level Laser X: ±4 % sollte reichen");
  if (pruefeErgebnis(l2!, 650e-9).ok || pruefeErgebnis(l2!, 0).ok) fail(w, "Level Laser X: falsche Werte gelten");
  if (pruefeLevel(l2!, def, { zustand: {} }).ok || pruefeLevel(l1!, def, { ergebnis: 473e-9 }).ok) fail(w, "Level: falscher Zieltyp gilt");
  if (l2!.musterloesung.messreihe!.length < 4) fail(w, "Level Laser X: Messreihe zu kurz");
  // fehlende Ordnung: beim Doppelspalt g = 0,25 mm und b = 0,10 mm fehlt die 5. Ordnung
  const dz = iNorm({ ...IS, licht: 0, blende: 0, N: 2, a: 5 });
  if (marken(dz).some((m) => m.k === 5) || !marken(dz).some((m) => m.k === 4)) fail(w, "Doppelspalt: 5. Ordnung sollte fehlen");
}

// ---------------------------------------------------------------------------
// Elektronenbeugung

function beugungTest(fail: Fail, w: string) {
  const z = bNorm({ U: 99999, Bm: 5, D1: -1, D2: 9, rel: "x" as unknown as boolean });
  if (z.U !== 10000 || z.Bm !== BK.bMax || z.D1 !== 0 || z.D2 !== BK.schieberMax || z.rel !== BS.rel) fail(w, `normalisiere: ${JSON.stringify(z)}`);
  if (bNorm({ U: 4140 }).U !== 4100 || bNorm({ U: NaN }).U !== BS.U) fail(w, "normalisiere rastet nicht");
  const x: BeugungZustand = bNorm({ U: 6200, Bm: -0.0007, D1: 0.0123, rel: true, ablesefehler: true });
  if (JSON.stringify(x) !== JSON.stringify(bNorm(JSON.parse(JSON.stringify(x))))) fail(w, "Zustand übersteht JSON nicht");
  // „zahlen“ (Zahlen zu λ, θ, D im Panel) setzt nur das Level, ein Regler dafür wäre falsch: Standard an, in den Messlevels aus
  for (const k of Object.keys(BS)) if (k !== "zahlen" && !BEUGUNG_REGLER.some((r) => r.id === k)) fail(w, `Zustandsgröße ${k} hat keinen Regler`);
  if (BEUGUNG_REGLER.some((r) => r.id === "zahlen") || BS.zahlen !== true || bNorm({ zahlen: false }).zahlen !== false || bNorm({}).zahlen !== true) fail(w, "Beugung: Zustandsfeld zahlen (ohne Regler, Standard an)");
  if (!BEUGUNG_LEVEL.some((l) => l.setup.start?.zahlen === false)) fail(w, "Beugung: kein Level blendet die Zahlen aus (zahlen: false)");
  for (const r of BEUGUNG_REGLER) if (!(r.id in BS)) fail(w, `Regler ${r.id} fehlt im Zustand`);
  // Ringdurchmesser gegen Bragg: 2·d·sin(θ) = λ, D = 2·L·tan(2θ), Kleinwinkelnäherung D ≈ 2·L·λ/d
  for (const U of [2000, 3500, 5000, 7500, 10000]) for (const rl of [false, true]) for (const d of [BK.d1, BK.d2]) {
    const zs = bNorm({ ...BS, U, rel: rl });
    const lam = wellenlaenge(zs);
    const th = glanzwinkel(zs, d);
    if (Math.abs(2 * d * Math.sin(th) - lam) > 1e-6 * lam) fail(w, `Bragg bei ${U} V: 2·d·sin(θ) ≠ λ`);
    const D = ringDurchmesser(zs, d);
    if (rel(D, 2 * BK.L * Math.tan(2 * th)) > 1e-12) fail(w, "Ringdurchmesser ≠ 2·L·tan(2θ)");
    const klein = ringKlein(zs, d);
    if (rel(klein, D) > 0.025 || klein > D) fail(w, `Kleinwinkelnäherung bei ${U} V, d = ${d}: ${klein} vs ${D}`);
    if (D > 2 * BK.schirmR + 1e-9 && d === BK.d2 && U === 2000) fail(w, "äußerer Ring bei 2 kV nicht auf dem Schirm");
  }
  // Physik: kleinere Spannung gibt größere Ringe; der äußere Ring gehört zum kleineren d; D ~ 1/√U bei kleinen Winkeln
  const d1 = (U: number) => ringDurchmesser(bNorm({ ...BS, U }), BK.d1);
  if (!(d1(2000) > d1(4000) && d1(4000) > d1(8000))) fail(w, "Ringe werden nicht kleiner bei größerer Spannung");
  if (!(ringDurchmesser(BS, BK.d2) > ringDurchmesser(BS, BK.d1))) fail(w, "äußerer Ring nicht größer");
  if (rel(d1(2500) * Math.sqrt(2500), d1(10000) * Math.sqrt(10000)) > 0.008) fail(w, "D·√U nicht konstant");
  if (!(ringDurchmesser(bNorm({ ...BS, rel: true }), BK.d1) < ringDurchmesser(bNorm({ ...BS, rel: false }), BK.d1))) fail(w, "relativistische Korrektur macht den Ring nicht kleiner");
  // Schirmbild: Ringe liegen auf den berechneten Radien (Maximum der Helligkeit entlang der Achse), Verschiebung folgt dem Magneten
  for (const U of [3000, 6000, 9000]) {
    const zs = bNorm({ ...BS, U });
    for (const d of [BK.d1, BK.d2]) {
      const R = ringDurchmesser(zs, d) / 2;
      let beste = -1, rBeste = 0;
      for (let r = R - 0.004; r <= R + 0.004; r += 0.00005) { const h = schirmHelligkeit(zs, r, 0); if (h > beste) { beste = h; rBeste = r; } }
      if (Math.abs(rBeste - R) > 0.0003) fail(w, `Ringmaximum bei ${U} V, d = ${d}: ${rBeste} statt ${R}`);
    }
    if (!(schirmHelligkeit(zs, 0, 0) > 0.99)) fail(w, "Mittelpunkt nicht hell");
    if (!(schirmHelligkeit(zs, (ringDurchmesser(zs, BK.d1) + ringDurchmesser(zs, BK.d2)) / 4, 0) < 0.15)) fail(w, "Zwischen den Ringen nicht dunkel");
  }
  if (verschiebung(BS) !== 0 || verschiebung(bNorm({ ...BS, Bm: 0.001 })) <= 0 || Math.abs(verschiebung(bNorm({ ...BS, Bm: 0.001 })) + verschiebung(bNorm({ ...BS, Bm: -0.001 }))) > 1e-12) fail(w, "Verschiebung: Vorzeichen oder Null");
  const v1 = verschiebung(bNorm({ ...BS, Bm: 0.0005 })), v2 = verschiebung(bNorm({ ...BS, Bm: 0.001 }));
  if (!(v2 > v1)) fail(w, "Verschiebung wächst nicht mit dem Feld");
  if (!(verschiebung(bNorm({ ...BS, U: 3000, Bm: 0.001 })) > verschiebung(bNorm({ ...BS, U: 9000, Bm: 0.001 })))) fail(w, "Verschiebung fällt nicht mit der Spannung");
  // Magnet gegen den Teilchen-Integrator (Boris): Elektron durch das Querfeld, z an der Schirmebene
  for (const [U, Bm] of [[3000, 0.0005], [5000, 0.001], [8000, -0.0015], [2000, 0.0003]] as const) {
    const zs = bNorm({ ...BS, U, Bm });
    const v0 = Math.sqrt((2 * E_LADUNG * U) / M_ELEKTRON);
    const bahn = integriere({
      ladung: -E_LADUNG, masse: M_ELEKTRON, ort: [0, 0, 0], v: [v0, 0, 0], dt: 2e-12, maxSchritte: 200000,
      feld: (xx, _y, _z, out) => { out.E = [0, 0, 0]; out.B = xx >= BK.magnet.ab && xx <= BK.magnet.ab + BK.magnet.laenge ? [0, Bm, 0] : [0, 0, 0]; },
      stopp: (xx, _y, _z, xa) => (xx >= BK.L ? { grund: "schirm", t: (BK.L - xa) / (xx - xa) } : null),
    });
    const zEnde = bahn.punkte[bahn.punkte.length - 1]!;
    // Boris-Bahn: B in +y lenkt Elektronen nach −z (rechts im Blick auf den Schirm), die Verschiebung nach rechts ist positiv
    if (rel(-zEnde, verschiebung(zs)) > 0.01) fail(w, `Verschiebung bei ${U} V, ${Bm * 1000} mT: ${verschiebung(zs)} statt ${-zEnde} (Integrator)`);
  }
  void ringSichtbar;
}

function beugungTabelle(fail: Fail, w: string) {
  const def = ELEKTRONENBEUGUNG;
  const gesetzt = (U: number, extra: Partial<BeugungZustand> = {}) => {
    const z0 = bNorm({ ...BS, U, ...extra });
    return bNorm({ ...z0, D1: ringDurchmesser(z0, BK.d1), D2: ringDurchmesser(z0, BK.d2) });
  };
  let tab = leereTabelle();
  for (const U of [2000, 3000, 4500, 6000, 8000, 10000]) {
    const e = uebernehmen(def, gesetzt(U), tab);
    if (e.fehler) { fail(w, `Messwert ${U} V nicht übernommen: ${e.fehler}`); continue; }
    tab = e.tabelle;
  }
  if (tab.zeilen.length !== 6) fail(w, `Tabelle hat ${tab.zeilen.length} Zeilen`);
  for (const s of BEUGUNG_SPALTEN) if (typeof tab.zeilen[0]!.werte[s.id] !== "number") fail(w, `Spalte ${s.id} fehlt`);
  for (const [i, id] of [[0, "D1-U"], [1, "D2-U"]] as const) {
    const lauf = auswerten(def.auswertungen[i]!, tab);
    if (def.auswertungen[i]!.id !== id) fail(w, `Auswertung ${i} ist ${def.auswertungen[i]!.id}`);
    if ("fehler" in lauf.ergebnis) fail(w, `Auswertung ${id}: ${lauf.ergebnis.fehler}`);
    else if (rel(lauf.ergebnis.wert, H_PLANCK) > 0.015) fail(w, `h aus ${id}: ${lauf.ergebnis.wert}`);
  }
  // Messschieber nicht am Ring, falscher Ring, Ablesefehler
  if (!uebernehmen(def, bNorm({ ...BS, U: 3000 }), leereTabelle()).fehler) fail(w, "Messschieber daneben als Messwert übernommen");
  const ok = gesetzt(5000);
  if (!uebernehmen(def, { ...ok, D1: ok.D1 + 0.004 }, leereTabelle()).fehler) fail(w, "Messschieber 4 mm daneben gilt");
  if (!uebernehmen(def, { ...ok, D1: ok.D1 + 0.0015 }, leereTabelle()).fehler) fail(w, "Messschieber 1,5 mm daneben gilt");
  if (uebernehmen(def, { ...ok, D1: ok.D1 + 0.0004 }, leereTabelle()).fehler) fail(w, "Messschieber 0,4 mm daneben sollte noch gelten");
  if (!schieberAmRing(ok, 1) || !schieberAmRing(ok, 2)) fail(w, "Messschieber am Ring nicht erkannt");
  const a1 = schieberAblesen(bNorm({ ...ok, ablesefehler: true }), 1), a2 = schieberAblesen(bNorm({ ...ok, ablesefehler: true }), 1);
  if (a1 !== a2 || Math.abs(a1 - ok.D1) > 0.00061) fail(w, `Ablesefehler: ${a1} vs ${ok.D1}`);
  // Magnet verschiebt, aber nicht die Durchmesser
  const mit = gesetzt(5000, { Bm: 0.001 });
  if (rel(ringDurchmesser(mit, BK.d1), ringDurchmesser(ok, BK.d1)) > 1e-12) fail(w, "Magnet verändert den Ringdurchmesser");
  if (uebernehmen(def, mit, leereTabelle()).fehler) fail(w, "Messen mit Magnet geht nicht");
  const rund = tabelleAusJson(JSON.parse(JSON.stringify(tab)), def);
  if (JSON.stringify(rund) !== JSON.stringify(tab)) fail(w, "Messtabelle übersteht JSON nicht");
  const klein = auswerten(def.auswertungen[0]!, { zeilen: tab.zeilen.slice(0, 2) });
  if (!("fehler" in klein.ergebnis)) fail(w, "Auswertung mit zwei Zeilen");
}

function beugungLevel(fail: Fail, w: string) {
  const [l1, l2] = BEUGUNG_LEVEL;
  const def = ELEKTRONENBEUGUNG;
  const ok = (u: Partial<BeugungZustand>) => pruefeZustand(l1!, def, { ...levelStart(def, l1!), ...u }).ok;
  if (!ok({ U: 2700 })) fail(w, "Level Ring: 2,7 kV sollte reichen");
  if (ok({ U: 5000 }) || ok({ U: 2000 }) || ok({ U: 4000 })) fail(w, "Level Ring: falsche Spannungen gelten");
  if (ok({ U: 2700, Bm: 0.001 }) || ok({ U: 2700, rel: true })) fail(w, "Level Ring: gesperrte Regler verstellt sollte nicht gelten");
  if (!pruefeZustand(l1!, def, { ...levelStart(def, l1!), U: 5000 }).meldung.includes("30 mm")) fail(w, "Level Ring: Meldung nennt die Bedingung nicht");
  const me = musterErgebnis(l2!, def);
  if (typeof me !== "number" || rel(me, H_PLANCK) > 0.05) fail(w, `Level h: Musterergebnis ${JSON.stringify(me)}`);
  if (!pruefeErgebnis(l2!, 6.9e-34).ok || !pruefeErgebnis(l2!, 6.4e-34).ok) fail(w, "Level h: ±4 % sollte reichen");
  if (pruefeErgebnis(l2!, 7.5e-34).ok || pruefeErgebnis(l2!, 9.1e-31).ok) fail(w, "Level h: falsche Werte gelten");
  if (l2!.musterloesung.messreihe!.length < 5) fail(w, "Level h: Messreihe zu kurz");
}

function verzeichnisTest(fail: Fail, w: string) {
  // Szenen-Lader und Panel stehen in Dateien mit three.js bzw. Browser-Zugriff: hier nur lesen, nicht importieren (der Selbsttest läuft in Node)
  const lies = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
  const szenen = lies("./ui/szenentyp.ts"), panele = lies("./ui/panelTyp.ts");
  for (const [id, ordner] of [["interferenz", "interferenz"], ["elektronenbeugung", "beugung"]] as const) {
    if (!new RegExp(`${id}: \\(\\) => import\\("../${ordner}/szene"\\)`).test(szenen)) fail(w, `Szenen-Lader für ${id} fehlt`);
    if (!new RegExp(`${id}: lazy\\(\\(\\) => import\\("../${ordner}/panel"\\)\\)`).test(panele)) fail(w, `Panel für ${id} fehlt`);
    for (const datei of ["szene.ts", "panel.tsx"]) if (!existsSync(fileURLToPath(new URL(`./${ordner}/${datei}`, import.meta.url)))) fail(w, `${ordner}/${datei} fehlt`);
  }
}

function textTest(fail: Fail, w: string) {
  const texte: string[] = [];
  for (const r of [...INTERFERENZ_REGLER, ...BEUGUNG_REGLER]) texte.push(r.name, r.an ?? "", r.aus ?? "", ...(r.optionen ?? []).map((o) => o.name));
  for (const s of [...INTERFERENZ_SPALTEN, ...BEUGUNG_SPALTEN]) texte.push(s.name);
  for (const d of [INTERFERENZ, ELEKTRONENBEUGUNG]) {
    for (const a of d.auswertungen) texte.push(a.titel, a.hinweis);
    texte.push(d.titel, d.daten?.titel ?? "", ...(d.daten?.absaetze ?? []));
  }
  for (const l of [...INTERFERENZ_LEVEL, ...BEUGUNG_LEVEL]) texte.push(l.titel, l.aufgabe, ...l.tipps, l.fragen?.vorher ?? "", l.fragen?.nachher ?? "", l.kriterien ?? "");
  for (let licht = 0; licht <= 4; licht++) for (let blende = 0; blende <= 5; blende++) for (const N of [2, 3, 100]) for (const a of [0.5, 5]) texte.push(interferenzStatus(iNorm({ ...IS, licht, blende, N, a })));
  for (const U of [2000, 10000]) for (const Bm of [0, 0.001, -0.002]) texte.push(beugungStatus(bNorm({ ...BS, U, Bm })));
  for (const t of texte) {
    if (/[—–]/.test(t) || / - /.test(t)) fail(w, `Gedankenstrich im Text: ${t}`);
    if (t && /"/.test(t)) fail(w, `gerades Anführungszeichen im Text: ${t}`);
    // Funktionen immer mit Klammern: sin(α), nicht sin α
    if (/\\(sin|cos|tan|ln) ?\\?[a-zA-Z]/.test(t) || /(?<![\\a-zA-Z])(sin|cos|tan|ln) [a-zA-Zα-ω]/.test(t)) fail(w, `Funktion ohne Klammern im Text: ${t}`);
  }
  // Der Status verrät weder die Wellenlänge noch einen Abstand als Zahl
  for (let licht = 0; licht <= 4; licht++) for (let blende = 0; blende <= 5; blende++) if (/\d,?\d*\s*(nm|mm|cm|µm)/.test(interferenzStatus(iNorm({ ...IS, licht, blende })))) fail(w, `Status nennt eine Länge: ${interferenzStatus(iNorm({ ...IS, licht, blende }))}`);
}
