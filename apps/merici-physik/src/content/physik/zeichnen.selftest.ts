// Selbsttest der Zeichenformate „kraftpfeile“, „zeiger“, „feldlinien“ und „dreifinger-regel“ (kraft.ts, pfeile.ts, zeigercheck.ts, feldGeo.ts,
// feldcheck.ts, dreifinger.ts): Musterlösungen richtig, Toleranzen (Winkel, Länge, Angriffspunkt), Fehlerarten mit eigener Rückmeldung,
// Physik unabhängig nachgerechnet (Zerlegung, Rechte-Hand-Regel, Feldrichtung), Szenen im Bild, Texte ohne Gedankenstriche.
import { checkGap, collectGaps, solutionInput } from "../check";
import { ZEICHNEN_SAMPLE_SPECS } from "../../ui/physikSamplesZeichnen";
import { checkKraftGap, schiefeEbene } from "./kraft";
import { checkZeigerGap, intensitaetVerhaeltnis, zeigerKette, zeigerVektor } from "./zeigercheck";
import { loesungPfeil, vergleichePfeil, winkelAbstand, TOL_KRAFT } from "./pfeile";
import { checkFeldGap, bildGap, kompassGap, richtungGap } from "./feldcheck";
import { feldKoerper, feldLinien, feldWinkel, linienLaenge, linienMarke, FELD_B, FELD_H } from "./feldGeo";
import { checkDreifingerGap, dreifingerLoesung, RAUM_VEKTOR } from "./dreifinger";
import { RAUM_RICHTUNGEN } from "../types";
import type { Content, DreifingerGap, FeldQuelle, GapInput, KraftGap, PfeilEin, PfeilZiel, Step, ZeigerGap } from "../types";

type Fail = (where: string, message: string) => void;
const code = (v: { status: string; code?: string }) => (v.status === "ok" ? "ok" : `${v.status}:${v.code ?? ""}`);
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) <= eps;

export function runPhysikZeichnenSelftest(fail: Fail) {
  pfeileTest(fail);
  zerlegungTest(fail);
  paareTest(fail);
  zeigerTest(fail);
  feldTest(fail);
  dreifingerTest(fail);
  beispieleTest(fail);
}

// ---------------------------------------------------------------------------
// Pfeile vergleichen (Winkel, Länge, Angriffspunkt)

function pfeileTest(fail: Fail) {
  const w = "Kraftpfeile: Vergleich";
  const ziel: PfeilZiel = { name: "F_G", von: [5, 3], dx: 0, dy: -4 };
  const gap: KraftGap = { gap: "kraftpfeile", modus: "zeichnen", ziele: [ziel], masstab: "1 Kästchen entspricht $2\\,\\mathsf{N}$" };
  const v = (p: PfeilEin | null) => checkKraftGap(gap, { kind: "kraftpfeile", pfeile: [p], wahl: [] });
  const falle: [string, PfeilEin | null, string][] = [
    ["genau", [5, 3, 5, -1], "ok"],
    ["Länge 0,5 Kästchen daneben", [5, 3, 5, -0.5], "ok"],
    ["Winkel 8° daneben", [5, 3, 5 + 4 * Math.sin((8 * Math.PI) / 180), 3 - 4 * Math.cos((8 * Math.PI) / 180)], "ok"],
    ["Angriffspunkt 0,5 daneben", [5.5, 3, 5.5, -1], "ok"],
    ["leer", null, "empty:"],
    ["Angriffspunkt weit daneben", [8, 3, 8, -1], "error:pfeil.angriff"],
    ["entgegengesetzt", [5, 3, 5, 7], "error:pfeil.gegen"],
    ["senkrecht dazu", [5, 3, 9, 3], "error:pfeil.senkrecht"],
    ["zu kurz", [5, 3, 5, 1], "error:pfeil.laenge"],
    ["zu lang", [5, 3, 5, -3], "error:pfeil.laenge"],
    ["25° gedreht", [5, 3, 5 + 4 * Math.sin((25 * Math.PI) / 180), 3 - 4 * Math.cos((25 * Math.PI) / 180)], "error:pfeil.richtung"],
    ["nur Anfang", [5, 3, 5, 3], "remark:pfeil.ohne-spitze"],
  ];
  for (const [name, p, want] of falle) { const got = code(v(p)); if (got !== want) fail(w, `${name}: ${got}, erwartet ${want}`); }
  // Drehsinn: die Meldung nennt die richtige Seite (Soll liegt links des gezeichneten Pfeils = gegen den Uhrzeigersinn drehen)
  const a = (25 * Math.PI) / 180;
  const rechts = v([5, 3, 5 + 4 * Math.sin(a), 3 - 4 * Math.cos(a)]) as { message?: string };
  const links = v([5, 3, 5 - 4 * Math.sin(a), 3 - 4 * Math.cos(a)]) as { message?: string };
  // Zeigt der Pfeil nach unten-rechts, liegt das Ziel (unten) im Uhrzeigersinn davon entfernt: im Uhrzeigersinn drehen
  if (!/im Uhrzeigersinn/.test(rechts.message ?? "") || /gegen den Uhrzeigersinn/.test(rechts.message ?? "")) fail(w, `Drehsinn rechts: „${rechts.message}“`);
  if (!/gegen den Uhrzeigersinn/.test(links.message ?? "")) fail(w, `Drehsinn links: „${links.message}“`);
  // Meldung nennt den Pfeil als Vektor und den Maßstab bei der Länge
  const kurz = v([5, 3, 5, 1]) as { message?: string };
  if (!kurz.message?.includes("\\vec{F}_{\\mathrm{G}}") || !kurz.message.includes("Maßstab")) fail(w, `Längenmeldung ohne Vektor oder Maßstab: „${kurz.message}“`);
  // eigener Fehler (Gegenstück zur Normalkraft) wird gemeldet, solange der Pfeil nicht ok ist
  const eigen: KraftGap = { ...gap, fehler: [{ pfeil: 0, dx: 4, dy: 0, message: "Das ist die falsche Achse." }] };
  const r = checkKraftGap(eigen, { kind: "kraftpfeile", pfeile: [[5, 3, 9, 3]], wahl: [] }) as { message?: string };
  if (r.message !== "Das ist die falsche Achse.") fail(w, `eigener Fehler wird nicht gemeldet: „${r.message}“`);
  // mehrere Pfeile: fehlender Pfeil ist nur eine Anmerkung, der erste falsche gewinnt
  const zwei: KraftGap = { ...gap, ziele: [ziel, { name: "F_N", von: [5, 3], dx: 0, dy: 4 }] };
  const z = (p1: PfeilEin | null, p2: PfeilEin | null) => code(checkKraftGap(zwei, { kind: "kraftpfeile", pfeile: [p1, p2], wahl: [] }));
  if (z([5, 3, 5, -1], null) !== "remark:pfeil.fehlt") fail(w, "fehlender zweiter Pfeil ist keine Anmerkung");
  if (z([5, 3, 5, -1], [5, 3, 5, 7]) !== "ok") fail(w, "zwei richtige Pfeile werden nicht angenommen");
  if (z([5, 3, 5, -1], [5, 3, 5, -1]) !== "error:pfeil.gegen") fail(w, "zweiter Pfeil verkehrt wird nicht gemeldet");
  // Länge kreis (Zeiger drehen) wird nicht geprüft
  if (!vergleichePfeil([0, 0, 0, 1], { name: "Z", von: [0, 0], dx: 0, dy: 3, fest: true, kreis: true }, TOL_KRAFT).ok) fail(w, "kreis: Länge darf nicht geprüft werden");
  // ausdrücklich enge Längentoleranz gilt auch unter einem halben Kästchen
  const eng = { ...TOL_KRAFT, tolLaenge: 0.05 };
  const vier: PfeilZiel = { name: "F", von: [0, 0], dx: 4, dy: 0, fest: true };
  if (!vergleichePfeil([0, 0, 4, 0], vier, eng).ok || vergleichePfeil([0, 0, 4.5, 0], vier, eng).ok || vergleichePfeil([0, 0, 3.5, 0], vier, eng).ok) fail(w, "enge Längentoleranz wirkt nicht");
  // Lösung zwischen den Rasterpunkten: der sauber gesetzte Pfeil zählt trotzdem
  const schraeg: PfeilZiel = { name: "Z", von: [0, 0], dx: 2.3, dy: 1.3, fest: true };
  if (!vergleichePfeil([0, 0, 2.5, 1.5], schraeg, eng).ok) fail(w, "gerasterter Pfeil fällt bei enger Toleranz durch");
  if (!near(winkelAbstand(350, 10), 20) || !near(winkelAbstand(0, 180), 180)) fail(w, "winkelAbstand falsch");
}

// ---------------------------------------------------------------------------
// Zerlegung auf der schiefen Ebene: unabhängig nachgerechnet

function zerlegungTest(fail: Fail) {
  for (const alpha of [20, 30, 37, 40, 45]) for (const fg of [4, 6, 8]) {
    const w = `Schiefe Ebene ${alpha}° F_G=${fg}`;
    const e = schiefeEbene(alpha, fg, { je: 2, einheit: "N" });
    const [h, n] = [e.hangabtrieb, e.normal];
    const sum: [number, number] = [h[0] + n[0], h[1] + n[1]];
    if (!near(sum[0], 0, 0.01) || !near(sum[1], -fg, 0.01)) fail(w, `F_H + F_N ergibt (${sum}), nicht F_G`);
    if (!near(h[0] * n[0] + h[1] * n[1], 0, 0.02)) fail(w, "F_H und F_N stehen nicht senkrecht");
    const rad = (alpha * Math.PI) / 180;
    if (!near(Math.hypot(...h), fg * Math.sin(rad), 0.01) || !near(Math.hypot(...n), fg * Math.cos(rad), 0.01)) fail(w, "Beträge ≠ F_G·sin α bzw. F_G·cos α");
    // F_H liegt parallel zur Ebene (Steigung tan α, bergab nach links unten), F_N zeigt in die Ebene hinein (rechts unten)
    if (!(h[0] < 0 && h[1] < 0 && near(h[1] / h[0], Math.tan(rad), 0.01))) fail(w, "F_H nicht parallel zur Ebene bergab");
    if (!(n[0] > 0 && n[1] < 0)) fail(w, "F_N zeigt nicht in die Ebene");
    // alle Pfeile und die Ebene liegen im Raster; das gerasterte Zeichnen (Rastung 0,25) wird angenommen
    const s = e.szene;
    for (const z of e.ziele) {
      const sp: [number, number] = [z.von![0] + z.dx, z.von![1] + z.dy];
      if (sp[0] < 0 || sp[0] > s.breite || sp[1] < 0 || sp[1] > s.hoehe) fail(w, `Pfeil ${z.name} reicht aus dem Raster`);
      const gerastert: PfeilEin = [z.von![0], z.von![1], Math.round(sp[0] / 0.25) * 0.25, Math.round(sp[1] / 0.25) * 0.25];
      if (!vergleichePfeil(gerastert, z, TOL_KRAFT).ok) fail(w, `gerasterter Pfeil ${z.name} wird nicht angenommen (Länge ${Math.hypot(z.dx, z.dy).toFixed(2)})`);
    }
    const eb = s.ebene!;
    if (eb.x < 0 || eb.y < 0 || eb.x + eb.laenge * Math.cos(rad) > s.breite + 1e-9 || eb.y + eb.laenge * Math.sin(rad) > s.hoehe + 1e-9) fail(w, "Ebene liegt nicht im Raster");
  }
}

// ---------------------------------------------------------------------------
// Paare kennzeichnen

function paareTest(fail: Fail) {
  const w = "Kraftpfeile: Paare";
  const pfeile = [{ name: "F_G", koerper: 0, dx: 0, dy: -2 }, { name: "F_N", koerper: 0, dx: 0, dy: 2 }, { name: "F_D", koerper: 1, dx: 0, dy: -2 }];
  const mk = (art: "wechselwirkung" | "gleichgewicht", richtig: number[]): KraftGap => ({ gap: "kraftpfeile", modus: "waehlen", waehlen: { art, pfeile, richtig } });
  const ww = mk("wechselwirkung", [1, 2]), gw = mk("gleichgewicht", [0, 1]);
  const c = (g: KraftGap, wahl: number[]) => code(checkKraftGap(g, { kind: "kraftpfeile", pfeile: [], wahl }));
  const tab: [string, KraftGap, number[], string][] = [
    ["Wechselwirkung richtig", ww, [1, 2], "ok"], ["Wechselwirkung (Reihenfolge egal)", ww, [2, 1], "ok"],
    ["Wechselwirkung: F_G und F_N (selber Körper)", ww, [0, 1], "error:paar.selber-koerper"],
    ["Wechselwirkung: F_G und F_D (nicht entgegengesetzt)", ww, [0, 2], "error:paar.nicht-gleich"],
    ["Gleichgewicht richtig", gw, [0, 1], "ok"], ["Gleichgewicht: F_N und F_D (verschiedene Körper)", gw, [1, 2], "error:paar.verschiedene-koerper"],
    ["Gleichgewicht: F_G und F_D", gw, [0, 2], "error:paar.verschiedene-koerper"],
    ["leer", ww, [], "empty:"], ["ein Pfeil", ww, [1], "remark:paar.unfertig"],
  ];
  for (const [name, g, wahl, want] of tab) { const got = c(g, wahl); if (got !== want) fail(w, `${name}: ${got}, erwartet ${want}`); }
  const m = checkKraftGap(ww, { kind: "kraftpfeile", pfeile: [], wahl: [0, 1] }) as { message?: string };
  if (!/Kräftegleichgewicht, aber keine Wechselwirkung/.test(m.message ?? "")) fail(w, `Meldung nennt die Verwechslung nicht: „${m.message}“`);
}

// ---------------------------------------------------------------------------
// Zeiger

function zeigerTest(fail: Fail) {
  const w = "Zeiger";
  const z = zeigerKette([{ laenge: 3, phase: 0 }, { laenge: 3, phase: 90 }]);
  if (!near(z.laenge, 3 * Math.SQRT2, 1e-3) || !near(z.phase, 45, 1e-3)) fail(w, `Kette 3∠0° + 3∠90°: ${z.laenge}∠${z.phase}`);
  // gleich lange Zeiger in Phase: Länge 2L, Intensität das Vierfache; gegenphasig: null
  const inPhase = zeigerKette([{ laenge: 2, phase: 30 }, { laenge: 2, phase: 30 }]);
  if (!near(intensitaetVerhaeltnis(inPhase.laenge, 2), 4, 1e-3)) fail(w, "Intensität in Phase ist nicht das Vierfache");
  const gegen = zeigerKette([{ laenge: 2, phase: 30 }, { laenge: 2, phase: 210 }]);
  if (gegen.laenge > 1e-6) fail(w, "gegenphasige Zeiger löschen sich nicht aus");
  if (!near(intensitaetVerhaeltnis(z.laenge, 3), 2, 1e-3)) fail(w, "Intensitätsverhältnis der Beispielkette ist nicht 2");
  const vek = zeigerVektor(3, 120);
  if (!near(vek[0], -1.5, 1e-3) || !near(vek[1], 3 * Math.sin((120 * Math.PI) / 180), 1e-3)) fail(w, "zeigerVektor(3, 120°)");
  // Zeiger drehen: Spitze auf dem Kreis, Toleranz 10°, Rückmeldung spricht von Phase
  const gap: ZeigerGap = { gap: "zeiger", ziele: [{ name: "Z_1", von: [0, 0], dx: vek[0], dy: vek[1], fest: true, kreis: true }] };
  const run = (grad: number) => { const t = zeigerVektor(3, grad); return checkZeigerGap(gap, { kind: "zeiger", pfeile: [[0, 0, t[0], t[1]]] }) as { status: string; code?: string; message?: string }; };
  const tab: [number, string][] = [[120, "ok"], [128, "ok"], [135, "error:pfeil.richtung"], [105, "error:pfeil.richtung"], [300, "error:pfeil.gegen"], [30, "error:pfeil.senkrecht"]];
  for (const [g, want] of tab) { const got = code(run(g)); if (got !== want) fail(w, `Phase ${g}°: ${got}, erwartet ${want}`); }
  if (!/Phase/.test(run(135).message ?? "")) fail(w, "Zeiger-Rückmeldung spricht nicht von Phase");
  if (/senkrecht/.test(run(30).message ?? "")) fail(w, "Zeiger-Rückmeldung verrät die Lage zur Lösung");
  const frei: ZeigerGap = { gap: "zeiger", ziele: [{ name: "Z_1", von: [0, 0], dx: 3, dy: 0 }] };
  const daneben = checkZeigerGap(frei, { kind: "zeiger", pfeile: [[2, 2, 5, 2]] }) as { message?: string };
  if (!daneben.message || /Kraft|Körper/.test(daneben.message)) fail(w, `Anfang eines Zeigers: „${daneben.message}“`);
  // Länge wird beim Drehen nicht verlangt
  if (!checkZeigerGap(gap, { kind: "zeiger", pfeile: [[0, 0, vek[0] / 3, vek[1] / 3]] }).status.startsWith("ok")) fail(w, "Länge darf beim Drehen nicht geprüft werden");
  // resultierender Zeiger, Länge geprüft
  const res: ZeigerGap = { gap: "zeiger", ziele: [{ name: "Z_res", von: [0, 0], dx: 3, dy: 3, fest: true }] };
  const r = (p: PfeilEin) => code(checkZeigerGap(res, { kind: "zeiger", pfeile: [p] }));
  if (r([0, 0, 3, 3]) !== "ok" || r([0, 0, 1.5, 1.5]) !== "error:pfeil.laenge" || r([0, 0, 3, 0]) !== "error:pfeil.richtung" && r([0, 0, 3, 0]) !== "error:pfeil.senkrecht") fail(w, "resultierender Zeiger: Länge und Richtung");
}

// ---------------------------------------------------------------------------
// Feldlinien

function feldTest(fail: Fail) {
  const quellen: FeldQuelle[] = [
    { art: "stab", nord: "links" }, { art: "stab", nord: "rechts" }, { art: "hufeisen", nord: "links" }, { art: "hufeisen", nord: "rechts" }, { art: "erde" },
    { art: "spule", vorne: "oben" }, { art: "spule", vorne: "unten" }, { art: "leiter", strom: "heraus" }, { art: "leiter", strom: "hinein" },
    { art: "kondensator", plus: "oben" }, { art: "kondensator", plus: "unten" },
    { art: "ladungen", ladungen: ["+"] }, { art: "ladungen", ladungen: ["-"] }, { art: "ladungen", ladungen: ["+", "-"] }, { art: "ladungen", ladungen: ["+", "+"] }, { art: "ladungen", ladungen: ["-", "-"] },
  ];
  for (const q of quellen) {
    const w = `Feldlinien ${JSON.stringify(q)}`;
    const linien = feldLinien(q);
    if (linien.length < 4) fail(w, `nur ${linien.length} Feldlinien`);
    if (!feldKoerper(q)) fail(w, "kein Körper");
    for (const [i, l] of linien.entries()) {
      if (l.pts.some((p) => p[0] < -1 || p[0] > FELD_B + 1 || p[1] < -1 || p[1] > FELD_H + 1)) fail(w, `Linie ${i + 1} verlässt die Zeichenfläche`);
      if (l.pts.some((p) => !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) fail(w, `Linie ${i + 1} mit ungültigen Punkten`);
      // gespeicherte Richtung × dir = Feldrichtung: Tangente an der Marke stimmt mit dem Feld überein (Abweichung unter 60°, Randlinien enden an den Polen)
      if (linienLaenge(l.pts) < 50) continue;
      const m = linienMarke(l.pts);
      const tang = ((Math.atan2(-m.ty * l.dir, m.tx * l.dir) * 180) / Math.PI + 360) % 360;
      const feld = feldWinkel(q, m.x, m.y);
      const innen = q.art === "stab" || q.art === "spule" ? linienLaenge(l.pts) < 160 && l.pts.length === 2 : false;
      if (!innen && winkelAbstand(tang, feld) > 60) fail(w, `Linie ${i + 1}: Tangente ${tang.toFixed(0)}° ≠ Feldrichtung ${feld.toFixed(0)}°`);
    }
    if (linien.filter((l) => l.dir === -1).length === 0) fail(w, "keine Linie ist umgekehrt gespeichert");
  }
  // Physik unabhängig: Rechte-Hand-Regel
  const f = (q: FeldQuelle, x: number, y: number) => feldWinkel(q, x, y);
  const heraus: FeldQuelle = { art: "leiter", strom: "heraus" }, hinein: FeldQuelle = { art: "leiter", strom: "hinein" };
  // I heraus (+z), B ∝ z × r: rechts vom Leiter nach oben, oben nach links, links nach unten, unten nach rechts
  const soll: [FeldQuelle, number, number, number][] = [
    [heraus, 275, 150, 90], [heraus, 200, 80, 180], [heraus, 125, 150, 270], [heraus, 200, 220, 0],
    [hinein, 275, 150, 270], [hinein, 200, 80, 0], [hinein, 125, 150, 90],
    [{ art: "stab", nord: "links" }, 200, 95, 0], [{ art: "stab", nord: "links" }, 90, 150, 180],
    [{ art: "spule", vorne: "oben" }, 200, 150, 180], [{ art: "spule", vorne: "unten" }, 200, 150, 0],
    [{ art: "erde" }, 110, 150, 90], [{ art: "erde" }, 290, 150, 90],
    [{ art: "kondensator", plus: "oben" }, 200, 150, 270], [{ art: "kondensator", plus: "unten" }, 200, 150, 90],
    [{ art: "ladungen", ladungen: ["+", "-"] }, 200, 150, 0],
  ];
  for (const [q, x, y, want] of soll) if (winkelAbstand(f(q, x, y), want) > 25) fail("Feldrichtung", `${JSON.stringify(q)} bei (${x}|${y}): ${f(q, x, y).toFixed(0)}° statt ${want}°`);

  // Richtung ergänzen
  for (const q of quellen) {
    const w = `Feldlinien Richtung ${q.art}`;
    const gap = richtungGap(q, 3);
    if (!gap.markiert?.length) { fail(w, "keine markierten Linien"); continue; }
    const marken = gap.markiert.map((k) => feldLinien(q)[k]!).map((l) => linienMarke(l.pts));
    marken.forEach((a, i) => marken.forEach((b, j) => { if (j > i && Math.hypot(a.x - b.x, a.y - b.y) < 55) fail(w, `Marken ${i + 1} und ${j + 1} liegen zu nah beieinander`); }));
    const ok = checkFeldGap(gap, { kind: "feldlinien", index: null, richtung: [...gap.soll!], winkel: [] });
    if (ok.status !== "ok") fail(w, "Musterlösung nicht richtig");
    const alleUm = checkFeldGap(gap, { kind: "feldlinien", index: null, richtung: gap.soll!.map((s) => (-s) as 1 | -1), winkel: [] });
    if (code(alleUm) !== "error:feld.alle-umgekehrt") fail(w, `alle umgekehrt: ${code(alleUm)}`);
    if (gap.soll!.length > 1) {
      const eine = gap.soll!.map((s, i) => (i === 0 ? ((-s) as 1 | -1) : s));
      if (code(checkFeldGap(gap, { kind: "feldlinien", index: null, richtung: eine, winkel: [] })) !== "error:feld.richtung") fail(w, "eine falsche Richtung wird nicht gemeldet");
      const offen = gap.soll!.map((s, i) => (i === 0 ? 0 : s)) as (0 | 1 | -1)[];
      if (code(checkFeldGap(gap, { kind: "feldlinien", index: null, richtung: offen, winkel: [] })) !== "remark:feld.unfertig") fail(w, "offene Marke ist keine Anmerkung");
    }
    if (checkFeldGap(gap, { kind: "feldlinien", index: null, richtung: gap.soll!.map(() => 0), winkel: [] }).status !== "empty") fail(w, "leer wird nicht erkannt");
    if (!gap.regel) fail(w, "keine Regel für die Rückmeldung");
  }

  // Kompassnadeln: nur magnetische Quellen sinnvoll
  for (const q of quellen.filter((x) => ["stab", "hufeisen", "erde", "spule", "leiter"].includes(x.art))) {
    const w = `Feldlinien Kompass ${q.art}`;
    const gap = kompassGap(q);
    const k = feldKoerper(q);
    gap.nadeln!.forEach((n, i) => {
      if (n.x < 30 || n.x > FELD_B - 30 || n.y < 40 || n.y > FELD_H - 30) fail(w, `Nadel ${i + 1} am Rand`);
      for (const r of k.rechtecke) if (n.x > r.x - 28 && n.x < r.x + r.b + 28 && n.y > r.y - 28 && n.y < r.y + r.h + 28 && q.art !== "spule") fail(w, `Nadel ${i + 1} überdeckt den Magneten`);
      if (k.kreis && Math.hypot(n.x - k.kreis.x, n.y - k.kreis.y) < k.kreis.r + 25) fail(w, `Nadel ${i + 1} überdeckt die Erde`);
      if (k.leiter && Math.hypot(n.x - k.leiter.x, n.y - k.leiter.y) < 45) fail(w, `Nadel ${i + 1} überdeckt den Leiter`);
      gap.nadeln!.forEach((m, j) => { if (j > i && Math.hypot(n.x - m.x, n.y - m.y) < 70) fail(w, `Nadeln ${i + 1} und ${j + 1} zu nah`); });
    });
    const sol = gap.sollWinkel!;
    const run = (d: number) => code(checkFeldGap(gap, { kind: "feldlinien", index: null, richtung: [], winkel: sol.map((s, i) => (i === 0 ? (s + d + 360) % 360 : s)) }));
    if (run(0) !== "ok" || run(25) !== "ok" || run(-25) !== "ok") fail(w, "Toleranz ±25° wird nicht angenommen");
    if (run(50) !== "error:kompass.richtung") fail(w, `50° daneben: ${run(50)}`);
    if (run(180) !== "error:kompass.umgekehrt") fail(w, `verkehrt herum: ${run(180)}`);
    if (checkFeldGap(gap, { kind: "feldlinien", index: null, richtung: [], winkel: sol.map(() => null) }).status !== "empty") fail(w, "leer wird nicht erkannt");
    if (sol.length > 1 && code(checkFeldGap(gap, { kind: "feldlinien", index: null, richtung: [], winkel: sol.map((s, i) => (i ? s : null)) })) !== "remark:kompass.unfertig") fail(w, "offene Nadel ist keine Anmerkung");
  }

  // Bild wählen
  const stabL: FeldQuelle = { art: "stab", nord: "links" };
  const bilder = [{ art: "hufeisen", nord: "links" } as const, { ...stabL, umgekehrt: true }, stabL, { art: "kondensator", plus: "oben" } as const];
  const bg = bildGap([...bilder], 2);
  const b = (i: number | null) => code(checkFeldGap(bg, { kind: "feldlinien", index: i, richtung: [], winkel: [] }));
  if (b(2) !== "ok" || b(null) !== "empty:" || b(1) !== "error:feld.richtung-umgekehrt" || b(0) !== "error:feld.andere-quelle" || b(3) !== "error:feld.andere-quelle") fail("Feldlinien Bild", `Bild wählen: ${[0, 1, 2, 3].map(b).join(", ")}`);
}

// ---------------------------------------------------------------------------
// Dreifinger-Regel

function dreifingerTest(fail: Fail) {
  const w = "Dreifinger-Regel";
  // von Hand nachgerechnet (rechte Hand, x rechts, y oben, z zu dir): Daumen v, Zeigefinger B, Mittelfinger F
  const idx = (name: (typeof RAUM_RICHTUNGEN)[number]) => RAUM_RICHTUNGEN.indexOf(name);
  const erwartet: [string, string, string][] = [
    ["rechts", "hinein", "oben"], ["oben", "heraus", "rechts"], ["oben", "rechts", "hinein"], ["rechts", "oben", "heraus"], ["heraus", "rechts", "oben"], ["hinein", "oben", "rechts"], ["unten", "links", "hinein"], ["links", "heraus", "oben"],
  ];
  for (const [v, b, f] of erwartet) {
    const g: DreifingerGap = { gap: "dreifinger", ladung: "positiv", gegeben: { strom: idx(v as never), feld: idx(b as never) }, gesucht: ["kraft"] };
    const l = dreifingerLoesung(g);
    if (RAUM_RICHTUNGEN[l.kraft] !== f) fail(w, `positiv: v ${v}, B ${b}: F ${RAUM_RICHTUNGEN[l.kraft]}, erwartet ${f}`);
    const gn: DreifingerGap = { ...g, ladung: "negativ" };
    const ln = dreifingerLoesung(gn);
    const gegenteil = RAUM_VEKTOR[l.kraft]!.map((c) => -c || 0);
    if (RAUM_VEKTOR[ln.kraft]!.some((c, i) => c !== gegenteil[i])) fail(w, `negativ: v ${v}, B ${b}: Kraft nicht entgegengesetzt zur positiven Ladung`);
  }
  // alle senkrechten Paare: drei Wege führen zum selben Tripel
  for (const ladung of ["positiv", "negativ"] as const) for (let a = 0; a < 6; a++) for (let c = 0; c < 6; c++) {
    const va = RAUM_VEKTOR[a]!, vc = RAUM_VEKTOR[c]!;
    if (va[0]! * vc[0]! + va[1]! * vc[1]! + va[2]! * vc[2]! !== 0) continue;
    const t = dreifingerLoesung({ gap: "dreifinger", ladung, gegeben: { strom: a, feld: c }, gesucht: ["kraft"] });
    const b2 = dreifingerLoesung({ gap: "dreifinger", ladung, gegeben: { strom: a, kraft: t.kraft }, gesucht: ["feld"] });
    const v2 = dreifingerLoesung({ gap: "dreifinger", ladung, gegeben: { feld: c, kraft: t.kraft }, gesucht: ["strom"] });
    if (b2.feld !== c || v2.strom !== a) fail(w, `${ladung}: Tripel (${a}, ${c}, ${t.kraft}) nicht umkehrbar`);
    // F steht senkrecht auf v und B
    const vf = RAUM_VEKTOR[t.kraft]!;
    if (va[0]! * vf[0]! + va[1]! * vf[1]! + va[2]! * vf[2]! !== 0 || vc[0]! * vf[0]! + vc[1]! * vf[1]! + vc[2]! * vf[2]! !== 0) fail(w, "Kraft nicht senkrecht");
  }
  // Rückmeldungen
  const pos: DreifingerGap = { gap: "dreifinger", ladung: "positiv", gegeben: { strom: 3, feld: 4 }, gesucht: ["kraft"] };
  const neg: DreifingerGap = { ...pos, ladung: "negativ" };
  const c = (g: DreifingerGap, wahl: (number | null)[]) => code(checkDreifingerGap(g, { kind: "dreifinger", wahl }));
  const tab: [string, DreifingerGap, (number | null)[], string][] = [
    ["richtig (oben)", pos, [0], "ok"], ["Elektron richtig (unten)", neg, [1], "ok"], ["leer", pos, [null], "empty:"],
    ["entgegengesetzt, positiv", pos, [1], "error:dreifinger.umgekehrt"], ["Elektron wie positiv", neg, [0], "error:dreifinger.negativ"],
    ["parallel zur Bewegung", pos, [3], "error:dreifinger.nicht-senkrecht"], ["parallel zum Feld", pos, [4], "error:dreifinger.nicht-senkrecht"],
  ];
  for (const [name, g, wahl, want] of tab) { const got = c(g, wahl); if (got !== want) fail(w, `${name}: ${got}, erwartet ${want}`); }
}

// ---------------------------------------------------------------------------
// Beispiele: Texte, Raster, Lösungen, gerastertes Zeichnen

const alleTexte = (steps: Step[]): string[] => {
  const out: string[] = [];
  for (const st of steps) {
    out.push(st.instruction, st.hint, st.explanation);
    for (const c of st.content) if (c.t === "text") out.push(...c.parts.filter((p): p is string => typeof p === "string"));
  }
  return out;
};

function beispieleTest(fail: Fail) {
  for (const spec of ZEICHNEN_SAMPLE_SPECS) {
    const w = `Zeichen-Beispiel „${spec.name}“`;
    const texte = alleTexte(spec.steps);
    for (const st of spec.steps) for (const node of st.content as Content[]) {
      if (node.t === "kraftpfeile") {
        const s = node.szene;
        const drin = (p: readonly number[]) => p[0]! >= -1e-9 && p[0]! <= s.breite + 1e-9 && p[1]! >= -1e-9 && p[1]! <= s.hoehe + 1e-9;
        for (const a of s.pfeile ?? []) if (!drin(a.von) || !drin([a.von[0] + a.dx, a.von[1] + a.dy])) fail(w, `gezeigter Pfeil ${a.name} reicht aus dem Raster`);
        for (const z of node.draw?.ziele ?? []) {
          if (z.von && !drin(z.von)) fail(w, `Anfang von ${z.name} außerhalb`);
          if (z.von && !drin([z.von[0] + z.dx, z.von[1] + z.dy])) fail(w, `Spitze von ${z.name} außerhalb des Rasters`);
          if (Math.hypot(z.dx, z.dy) < 2) fail(w, `Pfeil ${z.name} kürzer als zwei Kästchen (Winkel zu ungenau zu zeichnen)`);
          const snap = s.snap ?? 0.5;
          const l = loesungPfeil(z);
          const g: PfeilEin = [l[0], l[1], Math.round(l[2] / snap) * snap, Math.round(l[3] / snap) * snap];
          if (!vergleichePfeil(g, z, { ...TOL_KRAFT, tolWinkel: node.draw?.tolWinkel ?? TOL_KRAFT.tolWinkel }).ok) fail(w, `gerasterter Pfeil ${z.name} (Rastung ${snap}) wird nicht angenommen`);
        }
        if (node.draw?.ziele?.length) {
          // jede Kontrolleingabe: Gegenpfeil und gedrehter Pfeil geben eine Rückmeldung
          const gap = node.draw;
          const sol = solutionInput(gap) as Extract<GapInput, { kind: "kraftpfeile" }>;
          const gegen = { ...sol, pfeile: sol.pfeile.map((p, i) => (i === 0 && p ? ([p[0], p[1], p[0] - (p[2] - p[0]), p[1] - (p[3] - p[1])] as PfeilEin) : p)) };
          const r = checkGap(gap, gegen) as { status: string; message?: string };
          if (r.status !== "error" || !r.message) fail(w, "Gegenpfeil ohne Rückmeldung");
          else texte.push(r.message);
        }
        if (node.draw?.modus === "waehlen") {
          const n = node.draw.waehlen!.pfeile.length;
          if (n !== (s.pfeile ?? []).length) fail(w, "waehlen.pfeile und szene.pfeile verschieden lang");
          node.draw.waehlen!.pfeile.forEach((p, i) => { const a = s.pfeile![i]!; if (p.name !== a.name || p.dx !== a.dx || p.dy !== a.dy || p.koerper !== a.koerper) fail(w, `waehlen.pfeile[${i}] weicht von der Szene ab`); });
          for (const wahl of [[0, 1], [0, 2], [1, 2]]) { const r = checkGap(node.draw, { kind: "kraftpfeile", pfeile: [], wahl }) as { message?: string; status: string }; if (r.message) texte.push(r.message); }
        }
      }
      if (node.t === "zeiger") {
        for (const z of node.draw?.ziele ?? []) {
          const L = Math.hypot(z.dx, z.dy);
          if (z.kreis && L > node.szene.radius + 1e-3) fail(w, `Zeiger ${z.name} länger als der Kreis`);
          if (z.kreis) { const rast = node.szene.snapWinkel ?? 15, w2 = (Math.atan2(z.dy, z.dx) * 180) / Math.PI; if (Math.abs(w2 / rast - Math.round(w2 / rast)) > 1e-3) fail(w, `Phase von ${z.name} nicht in der Winkelrastung`); }
        }
        const R = Math.ceil(node.szene.radius) + 1;
        for (const a of [...(node.szene.pfeile ?? [])]) if (Math.abs(a.von[0] + a.dx) > R || Math.abs(a.von[1] + a.dy) > R) fail(w, `Zeiger ${a.name} außerhalb des Bildes`);
      }
    }
    for (const t of texte) {
      if (/[—–]/.test(t)) fail(w, `Gedankenstrich in „${t}“`);
      for (const m of t.matchAll(/\$([^$]*)\$/g)) if (m[1]!.includes("/")) fail(w, `Schrägstrich in gesetzter Formel: ${m[0]}`);
      if (/\b[A-Z][a-z]?_[0-9a-z]+\b/.test(t.replace(/\$[^$]*\$/g, ""))) fail(w, `Formelzeichen mit Index nicht gesetzt in „${t}“`);
    }
    for (const [i, st] of spec.steps.entries()) {
      const gaps = collectGaps(st);
      if (!gaps.length) fail(w, `Schritt ${i + 1} ohne Lücke`);
      for (const g of gaps) if (checkGap(g, solutionInput(g)).status !== "ok") fail(w, `Schritt ${i + 1}: Musterlösung nicht richtig`);
    }
  }
}
