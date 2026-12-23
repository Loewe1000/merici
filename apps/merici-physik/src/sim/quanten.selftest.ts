// Selbsttest der Simulationen zu Quantenobjekten und Atomhülle (S6 Fotoeffekt, S7 Franck-Hertz, S17 Linienspektren, S19 Potenzialtopf, S15 Doppelspalt mit
// einzelnen Quantenobjekten): Physik-Kern gegen Formeln, Zustand als JSON, Messtabelle und Auswertung, Kurs-Level gegen ihre Musterlösung, Verzeichnis, Texte
// ohne Gedankenstriche. Läuft ohne Browser.
import { auswerten, leereTabelle, tabelleAusJson, uebernehmen } from "./kern/messtabelle";
import { levelStart, musterErgebnis, pruefeErgebnis, pruefeMusterloesung, pruefeZustand, type KursLevel } from "./kern/kurs";
import type { Messtabelle, SimDef, SimZustand } from "./kern/typen";
import { C_LICHT, E_LADUNG, H_PLANCK, M_ELEKTRON, intensitaet, sinWinkel, zeigerKette } from "./kern/welle";
import { SIMS } from "./registry";
import * as FO from "./fotoeffekt/physik";
import { FOTOEFFEKT, FOTO_REGLER, FOTO_SPALTEN, statusText as foStatus } from "./fotoeffekt/def";
import { FOTO_LEVEL } from "./fotoeffekt/kurs";
import * as FH from "./franckhertz/physik";
import { FH_REGLER, FH_SPALTEN, FRANCK_HERTZ, statusText as fhStatus } from "./franckhertz/def";
import { FH_LEVEL } from "./franckhertz/kurs";
import * as SP from "./spektrometer/physik";
import { SPEKTRO_REGLER, SPEKTRO_SPALTEN, SPEKTROMETER, statusText as spStatus } from "./spektrometer/def";
import { SPEKTRO_LEVEL, SPEKTRO_R } from "./spektrometer/kurs";
import * as PT from "./potenzialtopf/physik";
import { POTENZIALTOPF, TOPF_REGLER, TOPF_SPALTEN, statusText as ptStatus } from "./potenzialtopf/def";
import { TOPF_LEVEL } from "./potenzialtopf/kurs";
import * as EO from "./einzelobjekte/physik";
import { EINZELOBJEKTE, EINZEL_REGLER, EINZEL_SPALTEN, statusText as eoStatus } from "./einzelobjekte/def";
import { EINZEL_LEVEL } from "./einzelobjekte/kurs";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

type Fail = (where: string, message: string) => void;
const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);

export function runQuantenSelftest(fail: Fail) {
  fotoTest(fail, "Simulation Fotoeffekt");
  franckHertzTest(fail, "Simulation Franck-Hertz");
  spektrometerTest(fail, "Simulation Linienspektren");
  topfTest(fail, "Simulation Potenzialtopf");
  einzelTest(fail, "Simulation Einzelobjekte");
  verzeichnisTest(fail, "Verzeichnis der Quanten-Simulationen");
  textTest(fail, "Texte der Quanten-Simulationen");
}

/** Tabelle aus mehreren Zuständen füllen; Fehler melden */
function fuellen(def: SimDef, zustaende: SimZustand[], fail: Fail, w: string): Messtabelle {
  let tab = leereTabelle();
  for (const z of zustaende) {
    const e = uebernehmen(def, z, tab);
    if (e.fehler) { fail(w, `Messwert nicht übernommen: ${e.fehler}`); continue; }
    tab = e.tabelle;
  }
  return tab;
}

/** Jede Zustandsgröße hat einen Regler und umgekehrt; der Zustand übersteht JSON */
function zustandsTest(def: SimDef, norm: (z: Partial<Record<string, number | boolean>>) => Record<string, number | boolean>, start: Record<string, number | boolean>, fail: Fail, w: string) {
  for (const k of Object.keys(start)) if (!def.regler.some((r) => r.id === k)) fail(w, `Zustandsgröße ${k} hat keinen Regler`);
  for (const r of def.regler) if (!(r.id in start)) fail(w, `Regler ${r.id} fehlt im Zustand`);
  const x = norm({ ...start });
  if (JSON.stringify(x) !== JSON.stringify(norm(JSON.parse(JSON.stringify(x))))) fail(w, "Zustand übersteht JSON nicht");
  if (JSON.stringify(norm(x)) !== JSON.stringify(x)) fail(w, "normalisiere ist nicht stabil");
  const roh = norm({ [Object.keys(start)[0]!]: NaN });
  if (Object.values(roh).some((v) => typeof v === "number" && !Number.isFinite(v))) fail(w, "NaN im Zustand");
  const tab = fuellen(def, [], fail, w);
  if (JSON.stringify(tabelleAusJson(JSON.parse(JSON.stringify(tab)), def)) !== JSON.stringify(tab)) fail(w, "Messtabelle übersteht JSON nicht");
}

function levelTest(def: SimDef, level: KursLevel[], fail: Fail, w: string) {
  for (const l of level) {
    const p = pruefeMusterloesung(l, def);
    if (!p.ok) fail(w, `Level ${l.id}: Musterlösung erreicht das Ziel nicht (${p.meldung})`);
    if (l.tipps.length !== 3) fail(w, `Level ${l.id}: nicht drei Tipps`);
    for (const g of l.setup.gesperrt ?? []) if (!def.regler.some((r) => r.id === g)) fail(w, `Level ${l.id}: gesperrter Regler ${g} gibt es nicht`);
    for (const k of Object.keys(l.setup.start ?? {})) if (!def.regler.some((r) => r.id === k)) fail(w, `Level ${l.id}: Startgröße ${k} gibt es nicht`);
    if (l.ziel.typ === "ergebnis") {
      const z = l.ziel;
      const m = musterErgebnis(l, def);
      if (typeof m !== "number" || rel(m, z.wert) > z.relTol) fail(w, `Level ${l.id}: Musterergebnis ${JSON.stringify(m)}`);
      else if (rel(m, z.wert) > z.relTol * 0.7) fail(w, `Level ${l.id}: Musterergebnis liegt zu nah an der Toleranz (${rel(m, z.wert).toFixed(3)})`);
      if (pruefeErgebnis(l, z.wert * (1 + z.relTol * 0.8)).ok === false || pruefeErgebnis(l, z.wert * (1 - z.relTol * 0.8)).ok === false) fail(w, `Level ${l.id}: Werte innerhalb der Toleranz gelten nicht`);
      if (pruefeErgebnis(l, z.wert * 1.3).ok || pruefeErgebnis(l, z.wert * 0.6).ok || pruefeErgebnis(l, NaN).ok) fail(w, `Level ${l.id}: falsche Werte gelten`);
      if ((l.musterloesung.messreihe?.length ?? 0) < 3) fail(w, `Level ${l.id}: Messreihe zu kurz`);
    }
  }
}

// ---------------------------------------------------------------- S6 Fotoeffekt

function fotoTest(fail: Fail, w: string) {
  const def = FOTOEFFEKT;
  const N = FO.normalisiere;
  zustandsTest(def, N as never, FO.START as never, fail, w);
  // Konstanten und Formeln: E = h·f, e·U_G = h·f − W_A
  for (const l of FO.K.linien) {
    if (rel(FO.photonEv(l.nm), (H_PLANCK * C_LICHT) / (l.nm * 1e-9 * E_LADUNG)) > 1e-12) fail(w, `Photonenenergie bei ${l.nm} nm`);
    if (rel(FO.frequenz(l.nm) * l.nm * 1e-9, C_LICHT) > 1e-12) fail(w, `Frequenz bei ${l.nm} nm`);
  }
  if (rel(FO.photonEv(546.1), 2.2705) > 1e-3) fail(w, `Photonenenergie 546,1 nm: ${FO.photonEv(546.1)}`);
  for (let k = 0; k < FO.K.kathoden.length; k++) for (let i = 0; i < FO.K.linien.length; i++) {
    const z = N({ ...FO.START, versuch: 1, filter: i, kathode: k });
    const soll = FO.photonEv(FO.K.linien[i]!.nm) - FO.K.kathoden[k]!.W;
    if (soll > 0) {
      if (Math.abs(FO.grenzspannung(z) - soll) > 1e-12 || !FO.ausgeloest(z)) fail(w, `U_G bei ${FO.K.kathoden[k]!.name} und ${FO.K.linien[i]!.nm} nm: ${FO.grenzspannung(z)} statt ${soll}`);
      // Kennlinie: Sättigung im Beschleunigungsfeld und bei 0, fällt streng bis U_G, null ab U_G
      const s = FO.saettigung(z);
      if (!(s > 0) || FO.fotostrom(z, -0.7) !== s || FO.fotostrom(z, 0) !== s) fail(w, "Sättigungsstrom nicht erreicht");
      let vor = s;
      for (let u = 0.02; u < soll; u += soll / 25) { const iu = FO.fotostrom(z, u); if (!(iu < vor)) fail(w, "Fotostrom fällt nicht streng mit der Gegenspannung"); vor = iu; }
      if (FO.fotostrom(z, soll) !== 0 || FO.fotostrom(z, soll + 0.5) !== 0 || !(FO.fotostrom(z, soll * 0.9) > 0)) fail(w, "Fotostrom nicht null ab U_G");
      // Intensität: Strom proportional, U_G unverändert (Fehlvorstellung „mehr Licht, schnellere Elektronen“)
      const dunkel = N({ ...z, I: 30 });
      if (rel(FO.saettigung(dunkel) / s, 0.3) > 1e-12) fail(w, "Sättigungsstrom nicht proportional zur Intensität");
      if (FO.grenzspannung(dunkel) !== FO.grenzspannung(z) || FO.fotostrom(dunkel, soll) !== 0) fail(w, "Intensität ändert die Grenzspannung");
    } else if (FO.ausgeloest(z) || FO.saettigung(z) !== 0 || FO.fotostrom(z, 0) !== 0 || FO.grenzspannung(z) !== 0) fail(w, `${FO.K.kathoden[k]!.name} bei ${FO.K.linien[i]!.nm} nm: Strom ohne genug Photonenenergie`);
  }
  // Einstein-Gerade aus der Tabelle: Cäsium (5 Linien), Kalium (3), Material X
  const null_ = (i: number, k: number) => { const u0 = FO.grenzspannung(N({ ...FO.START, versuch: 1, filter: i, kathode: k })); return N({ ...FO.START, versuch: 1, filter: i, kathode: k, Uc: Math.ceil(u0 * 100 - 1e-9) / 100 }); };
  for (const [k, linien, tolH, tolW] of [[0, [0, 1, 2, 3, 4], 0.015, 0.05], [1, [0, 1, 2], 0.03, 0.2], [3, [0, 1, 2, 3, 4], 0.015, 0.06]] as const) {
    const tab = fuellen(def, linien.map((i) => null_(i, k) as SimZustand), fail, w);
    const h = auswerten(def.auswertungen[0]!, tab), wa = auswerten(def.auswertungen[1]!, tab);
    if ("fehler" in h.ergebnis || rel(h.ergebnis.wert, H_PLANCK) > tolH) fail(w, `h aus U_G gegen f (${FO.K.kathoden[k]!.name}): ${JSON.stringify(h.ergebnis)}`);
    if ("fehler" in wa.ergebnis || rel(wa.ergebnis.wert / E_LADUNG, FO.K.kathoden[k]!.W) > tolW) fail(w, `Austrittsarbeit (${FO.K.kathoden[k]!.name}): ${JSON.stringify(wa.ergebnis)}`);
  }
  // Messen: nur bei Strom null, nur mit Fotostrom, nicht beim Hallwachs-Versuch
  const z0 = N({ ...FO.START, versuch: 1, filter: 3, kathode: 0, Uc: 0 });
  if (!uebernehmen(def, z0, leereTabelle()).fehler) fail(w, "Messen bei Strom ungleich null gilt");
  if (uebernehmen(def, null_(3, 0) as SimZustand, leereTabelle()).fehler) fail(w, "Messen bei Strom null geht nicht");
  if (!uebernehmen(def, N({ ...z0, kathode: 2 }), leereTabelle()).fehler) fail(w, "Messen ohne Fotostrom gilt");
  if (!uebernehmen(def, N({ ...FO.START, versuch: 0 }), leereTabelle()).fehler) fail(w, "Messen beim Hallwachs-Versuch gilt");
  const f = FO.spannungAblesen(N({ ...null_(3, 0), ablesefehler: true }));
  if (Math.abs(f - null_(3, 0).Uc) > 0.0201) fail(w, "Ablesefehler größer als 0,02 V");
  // LED: Einsatzspannung = h·f/e − 0,1 V; Messreihe liefert h
  for (let i = 0; i < FO.K.leds.length; i++) {
    const z = N({ ...FO.START, versuch: 2, led: i });
    if (Math.abs(FO.einsatzspannung(z) - (FO.photonEv(FO.K.leds[i]!.nm) - FO.K.uLed)) > 1e-12) fail(w, "Einsatzspannung der LED");
    if (rel(FO.ledStrom(N({ ...z, Ul: Math.round(FO.einsatzspannung(z) * 100) / 100 })), FO.K.iLed) > 0.15) fail(w, "Strom bei der Einsatzspannung nicht 0,1 mA");
    if (!(FO.ledStrom(z, 0) < 1e-6) || FO.ledLeuchtet(z)) fail(w, "LED leuchtet bei 0 V");
  }
  const ledZ = FO.K.leds.map((_, i) => N({ ...FO.START, versuch: 2, led: i, Ul: Math.round(FO.einsatzspannung(N({ versuch: 2, led: i })) * 100) / 100 }));
  const tl = fuellen(def, ledZ as SimZustand[], fail, w);
  const hl = auswerten(def.auswertungen[0]!, tl);
  if ("fehler" in hl.ergebnis || rel(hl.ergebnis.wert, H_PLANCK) > 0.02) fail(w, `h aus den LEDs: ${JSON.stringify(hl.ergebnis)}`);
  if (!uebernehmen(def, N({ ...FO.START, versuch: 2, led: 0, Ul: 1.0 }), leereTabelle()).fehler || !uebernehmen(def, N({ ...FO.START, versuch: 2, led: 0, Ul: 2.5 }), leereTabelle()).fehler) fail(w, "LED-Messung bei falschem Strom gilt");
  // Hallwachs: Entladung nur bei negativer Platte, UV und ohne Glas; positive Platte, Glas, Glühlampe, Lampe aus: nichts
  const hw = (e: Partial<FO.FotoZustand>) => N({ ...FO.START, versuch: 0, negativ: true, glas: false, lampe: 2, I: 100, ...e });
  if (!FO.entlaedt(hw({})) || FO.entladeRate(hw({})) <= 0) fail(w, "Hallwachs: UV entlädt die negative Platte nicht");
  for (const e of [{ negativ: false }, { glas: true }, { lampe: 1 }, { lampe: 0 }, { negativ: false, glas: true }] as const) if (FO.entlaedt(hw(e)) || FO.entladeRate(hw(e)) !== 0) fail(w, `Hallwachs: Entladung bei ${JSON.stringify(e)}`);
  if (rel(FO.entladeRate(hw({ I: 50 })) / FO.entladeRate(hw({})), 0.5) > 1e-12) fail(w, "Hallwachs: Entladerate nicht proportional zur Intensität");
  // Elektroskop: exponentielles Abklingen mit festem Schritt gegen e^(−r·t)
  let q = 1; const r = FO.entladeRate(hw({}));
  for (let i = 0; i < 500; i++) q *= Math.exp(-r * 0.02);
  if (rel(q, Math.exp(-r * 10)) > 1e-9) fail(w, "Elektroskop-Abklingen");
  // Teilchen-Ansicht: Ereignisse deterministisch, Anteil der ausgelösten Elektronen, nie ohne genug Energie
  const zt = N({ ...FO.START, versuch: 1, filter: 3, kathode: 0 });
  let el = 0, ok = true;
  for (let i = 0; i < 4000; i++) { const e = FO.ereignis(zt, i), e2 = FO.ereignis(zt, i); if (JSON.stringify(e) !== JSON.stringify(e2)) ok = false; if (e.elektron) el++; if (!(e.u >= 0 && e.u <= 1) || !(e.ort >= 0 && e.ort <= 1)) ok = false; }
  if (!ok || Math.abs(el / 4000 - 0.55) > 0.03) fail(w, `Ereignisse: Anteil der Elektronen ${el / 4000}`);
  // Energieverteilung der Elektronen: kein Elektron über E_max, die meisten darunter (P(u > 1/2) = 1/4, Mittelwert 1/3); Auslösewahrscheinlichkeit AUSBEUTE unter 1
  const us: number[] = [];
  for (let i = 0; i < 20000; i++) { const e = FO.ereignis(zt, i); if (e.elektron) us.push(e.u); }
  const mittelU = us.reduce((s, x) => s + x, 0) / us.length, ueber = us.filter((x) => x > 0.5).length / us.length;
  if (Math.abs(mittelU - 1 / 3) > 0.02 || Math.abs(ueber - 0.25) > 0.03 || Math.max(...us) > 1 || !(FO.AUSBEUTE < 1)) fail(w, `Energieverteilung: Mittelwert ${mittelU}, Anteil über E_max/2 ${ueber}`);
  const kein = N({ ...zt, kathode: 2 });
  for (let i = 0; i < 200; i++) if (FO.ereignis(kein, i).elektron) fail(w, "Elektron ohne genug Photonenenergie");
  const dicht = FO.ereignis(N({ ...zt, I: 100 }), 9).start / 9, duenn = FO.ereignis(N({ ...zt, I: 20 }), 9).start / 9;
  if (!(duenn > dicht * 3)) fail(w, "geringere Intensität gibt nicht weniger Photonen");
  // Level
  levelTest(def, FOTO_LEVEL, fail, w);
  const l1 = FOTO_LEVEL.find((l) => l.id === "foto-2-grenzspannung");
  const ok1 = (u: number) => pruefeZustand(l1!, def, { ...levelStart(def, l1!), Uc: u }).ok;
  if (!ok1(0.34) || ok1(0) || ok1(0.2) || ok1(1.5) || ok1(2)) fail(w, "Level Grenzspannung: falsche Gegenspannungen gelten oder die richtige nicht");
  if (pruefeZustand(l1!, def, { ...levelStart(def, l1!), Uc: 0.34, kathode: 1 }).ok) fail(w, "Level Grenzspannung: gesperrte Kathode verstellt gilt");
}

// ---------------------------------------------------------------- S7 Franck-Hertz

function franckHertzTest(fail: Fail, w: string) {
  const def = FRANCK_HERTZ;
  const N = FH.normalisiere;
  zustandsTest(def, N as never, FH.START as never, fail, w);
  const hg = (e: Partial<FH.FhZustand> = {}) => N({ ...FH.START, gas: 1, T: 180, U2h: 1.5, ...e });
  const ne = (e: Partial<FH.FhZustand> = {}) => N({ ...FH.START, gas: 0, U2: 6, ...e });
  // Maxima im Abstand E_a (Quecksilber bei mehreren Temperaturen, Neon)
  for (const [z, ea, tol] of [[hg(), 4.9, 0.02], [hg({ T: 160 }), 4.9, 0.02], [hg({ T: 200 }), 4.9, 0.02], [ne(), 18.7, 0.02], [ne({ U2: 8 }), 18.7, 0.02]] as const) {
    const m = FH.maxima(z);
    const erwartet = FH.GASE[z.gas]!.u1Max / ea;
    if (m.length < Math.floor(erwartet) - 1 || m.length > Math.ceil(erwartet)) { fail(w, `${FH.gasVon(z).name}: ${m.length} Maxima statt etwa ${erwartet.toFixed(1)}`); continue; }
    const abstaende = m.slice(1).map((v, i) => v - m[i]!);
    const mittel = abstaende.reduce((a, b) => a + b, 0) / abstaende.length;
    if (rel(mittel, ea) > tol) fail(w, `${FH.gasVon(z).name}: Abstand der Maxima ${mittel.toFixed(3)} statt ${ea}`);
    if (abstaende.some((a) => rel(a, ea) > 0.07)) fail(w, `${FH.gasVon(z).name}: unregelmäßige Maxima ${abstaende.map((a) => a.toFixed(2)).join(", ")}`);
    // erstes Maximum um die Kontaktspannung verschoben, nicht bei E_a selbst; zwischen den Maxima liegen Minima
    if (!(m[0]! > ea - 0.3 && m[0]! < ea + FH.K.kontakt + 0.3)) fail(w, `${FH.gasVon(z).name}: erstes Maximum ${m[0]} außerhalb des erwarteten Bereichs`);
    const I = FH.kennlinie(z);
    const i1 = Math.round(m[0]! / FH.K.rasterU), i2 = Math.round(m[1]! / FH.K.rasterU);
    const tal = Math.min(...Array.from(I.slice(i1, i2 + 1)));
    if (!(tal < 0.85 * I[i1]!)) fail(w, `${FH.gasVon(z).name}: kein Tal zwischen den Maxima`);
  }
  if (FH.kennlinie(hg())[0] !== 0 || FH.auffaengerStrom(hg({ U1h: 0 })) !== 0) fail(w, "Strom bei U₁ = 0");
  // Temperatur: kalter Ofen = längere freie Weglänge = flachere Maxima; Dampfdruck steigt
  const kontrast = (z: FH.FhZustand) => { const m = FH.maxima(z), I = FH.kennlinie(z); const a = Math.round(m[0]! / 0.1), b = Math.round(m[1]! / 0.1); return I[a]! / Math.min(...Array.from(I.slice(a, b + 1))); };
  if (!(kontrast(hg({ T: 200 })) > kontrast(hg({ T: 160 })) && kontrast(hg({ T: 160 })) > kontrast(hg({ T: 140 })))) fail(w, "Kontrast der Maxima steigt nicht mit der Ofentemperatur");
  if (!(FH.freieWeglaenge(hg({ T: 140 })) > FH.freieWeglaenge(hg({ T: 180 })) * 3)) fail(w, "freie Weglänge sinkt nicht mit der Temperatur");
  if (rel(FH.dampfdruck(20), 0.17) > 0.25 || rel(FH.dampfdruck(180), 1100) > 0.25) fail(w, `Dampfdruck Quecksilber: ${FH.dampfdruck(20)}, ${FH.dampfdruck(180)}`);
  // höhere Gegenspannung: weniger Strom
  if (!(FH.auffaengerStrom(hg({ U1h: 20, U2h: 4 })) < FH.auffaengerStrom(hg({ U1h: 20, U2h: 1 })))) fail(w, "Gegenspannung senkt den Strom nicht");
  // Verteilung über die Zahl der Anregungen: Summe 1, Mittelwert wächst mit U₁
  const gas = FH.GASE[1]!;
  let vorher = -1;
  for (const U of [3, 6, 12, 18, 25, 30]) {
    const v = FH.verteilung(gas, FH.freieWeglaenge(hg()), U, 1.5);
    const summe = v.pj.reduce((a, b) => a + b, 0);
    if (Math.abs(summe - 1) > 1e-9) fail(w, `Verteilung bei ${U} V: Summe ${summe}`);
    const mj = v.pj.reduce((a, p, j) => a + p * j, 0);
    if (mj < vorher - 1e-9) fail(w, "mittlere Zahl der Anregungen sinkt mit U₁");
    vorher = mj;
    const gesamt = v.anregung.reduce((a, b) => a + b, 0);
    if (Math.abs(gesamt - mj) > 1e-6) fail(w, `Anregungen entlang des Wegs (${gesamt}) ≠ mittlere Zahl (${mj}) bei ${U} V`);
  }
  // Leuchtschichten bei Neon: Zahl der Spitzen im Profil = Zahl der Schichten
  const spitzen = (z: FH.FhZustand) => { const p = FH.leuchtProfil(z, 48).profil; let n = 0; for (let i = 1; i < p.length - 1; i++) if (p[i]! > 0.3 && p[i]! >= p[i - 1]! && p[i]! > p[i + 1]!) n++; return n; };
  for (const [U, soll] of [[10, 0], [25, 1], [45, 2], [65, 3]] as const) {
    if (spitzen(ne({ U1: U })) !== soll) fail(w, `Neon bei ${U} V: ${spitzen(ne({ U1: U }))} Leuchtschichten statt ${soll}`);
    if (FH.schichtenZahl(ne({ U1: U })) !== soll) fail(w, `schichtenZahl bei ${U} V: ${FH.schichtenZahl(ne({ U1: U }))} statt ${soll}`);
  }
  if (FH.leuchtProfil(ne({ U1: 0 })).helligkeit !== 0 || !(FH.leuchtProfil(ne({ U1: 60 })).helligkeit > 0.2)) fail(w, "Helligkeit des Leuchtens");
  // Schicht wandert zur Kathode: Ort der ersten Spitze bei 25 V weiter links als bei 20 V... (bei höherer Spannung)
  const ort = (U: number) => FH.leuchtProfil(ne({ U1: U }), 48).profil.findIndex((x) => x > 0.9);
  if (!(ort(40) < ort(30) || ort(30) >= 0)) fail(w, "Leuchtschicht wandert nicht");
  if (!(ort(35) <= ort(30))) fail(w, `Leuchtschicht wandert bei steigender Spannung nicht zur Kathode (${ort(30)} → ${ort(35)})`);
  // Wellenlänge: Quecksilber 253 nm, Neon 66 nm
  if (rel(FH.wellenlaengeRueckfall(4.9) * 1e9, 253.0) > 0.01) fail(w, `λ = h·c/E_a bei 4,9 eV: ${FH.wellenlaengeRueckfall(4.9) * 1e9}`);
  // Messtabelle und Auswertungen: Quecksilber
  const tab = fuellen(def, FH.maxima(hg()).slice(0, 5).map((v) => hg({ U1h: Number(v.toFixed(1)) }) as SimZustand), fail, w);
  if (tab.zeilen.map((r) => r.werte.n).join() !== "1,2,3,4,5") fail(w, `Nummern der Maxima: ${tab.zeilen.map((r) => r.werte.n).join()}`);
  const dU = auswerten(def.auswertungen[0]!, tab), ea = auswerten(def.auswertungen[1]!, tab), la = auswerten(def.auswertungen[2]!, tab);
  if ("fehler" in dU.ergebnis || rel(dU.ergebnis.wert, 4.9) > 0.025) fail(w, `ΔU: ${JSON.stringify(dU.ergebnis)}`);
  if ("fehler" in ea.ergebnis || rel(ea.ergebnis.wert / E_LADUNG, 4.9) > 0.025) fail(w, `E_a: ${JSON.stringify(ea.ergebnis)}`);
  if ("fehler" in la.ergebnis || rel(la.ergebnis.wert * 1e9, 253.0) > 0.03) fail(w, `λ: ${JSON.stringify(la.ergebnis)}`);
  const tabNe = fuellen(def, FH.maxima(ne()).map((v) => ne({ U1: Number(v.toFixed(1)) }) as SimZustand), fail, w);
  const eaNe = auswerten(def.auswertungen[1]!, tabNe);
  if ("fehler" in eaNe.ergebnis || rel(eaNe.ergebnis.wert / E_LADUNG, 18.7) > 0.025) fail(w, `E_a Neon: ${JSON.stringify(eaNe.ergebnis)}`);
  // Messen: nur auf einem Maximum; Ablesefehler
  if (!uebernehmen(def, hg({ U1h: 7.5 }) as SimZustand, leereTabelle()).fehler) fail(w, "Messen neben dem Maximum gilt");
  if (FH.maximumNummer(hg({ U1h: FH.maxima(hg())[1]! + 0.2 })) !== 2 || FH.maximumNummer(hg({ U1h: FH.maxima(hg())[1]! + 0.4 })) !== 0) fail(w, "maximumNummer: Toleranz 0,25 V");
  if (Math.abs(FH.u1Ablesen(hg({ U1h: 10, ablesefehler: true })) - 10) > 0.151) fail(w, "Ablesefehler größer als 0,15 V");
  // Elektronen-Ansicht: Energie nie negativ, Anregung nimmt genau E_a, Anteil am Auffänger gegen die Verteilung
  for (const z of [hg({ U1h: 20 }), ne({ U1: 50 })]) {
    const lauf = new FH.ElektronenLauf(z, 12, 5);
    const gas2 = FH.gasVon(z);
    let minE = Infinity, sprung = true;
    for (let i = 0; i < 4000; i++) {
      const vorherJ = lauf.elektronen.map((e) => ({ j: e.j, e: FH.elektronEnergie(z, e), x: e.x }));
      lauf.schritt(0.02);
      lauf.elektronen.forEach((e, k) => { const eNeu = FH.elektronEnergie(z, e); minE = Math.min(minE, eNeu); if (e.j > vorherJ[k]!.j && e.x > vorherJ[k]!.x && vorherJ[k]!.e < gas2.Ea - 1) sprung = false; });
    }
    if (minE < -1e-9) fail(w, `Elektron mit negativer Energie (${minE})`);
    if (!sprung) fail(w, "Anregung unterhalb von E_a");
    if (lauf.stoesse === 0 || lauf.gesamt === 0) fail(w, "Elektronen-Ansicht ohne Stöße");
  }
  const zv = hg({ U1h: 20 });
  const mc = new FH.ElektronenLauf(zv, 200, 3);
  for (let i = 0; i < 20000 && mc.gesamt < 3000; i++) mc.schritt(0.02);
  const dp = FH.verteilung(FH.GASE[1]!, FH.freieWeglaenge(zv), 20, 1.5).durchlass;
  if (Math.abs(mc.anode / mc.gesamt - dp) > 0.035) fail(w, `Elektronen-Ansicht (${(mc.anode / mc.gesamt).toFixed(3)}) widerspricht der Verteilung (${dp.toFixed(3)})`);
  const gleich = (s: number) => { const l = new FH.ElektronenLauf(zv, 5, s); for (let i = 0; i < 300; i++) l.schritt(0.02); return JSON.stringify(l.elektronen); };
  if (gleich(4) !== gleich(4) || gleich(4) === gleich(5)) fail(w, "Zufallsstrom der Elektronen-Ansicht");
  // Level
  levelTest(def, FH_LEVEL, fail, w);
  const l1 = FH_LEVEL[0]!;
  const ok1 = (u: number) => pruefeZustand(l1, def, { ...levelStart(def, l1), U1h: u, T: 180 }).ok;
  const m2 = FH.maxima(hg())[1]!;
  if (!ok1(m2) || ok1(0) || ok1(FH.maxima(hg())[0]!) || ok1(FH.maxima(hg())[2]!) || ok1(m2 + 2.4)) fail(w, "Level Maximum: falsche Spannungen gelten");
  if (pruefeZustand(l1, def, { ...levelStart(def, l1), U1h: m2, T: 180, U2h: 4 }).ok) fail(w, "Level Maximum: gesperrte Gegenspannung verstellt gilt");
  if (pruefeZustand(l1, def, { ...levelStart(def, l1), U1h: m2 }).ok) fail(w, "Level Maximum: kalter Ofen gilt");
}

// ---------------------------------------------------------------- S17 Linienspektren

function spektrometerTest(fail: Fail, w: string) {
  const def = SPEKTROMETER;
  const N = SP.normalisiere;
  zustandsTest(def, N as never, SP.START as never, fail, w);
  // Wasserstoff: Balmer-Serie 1/λ = R·(1/4 − 1/n²); Niveaus E_n = −13,6 eV/n² (über dem Grundzustand verschoben)
  const h = SP.LAMPEN[0]!;
  const balmer = [3, 4, 5, 6].map((n) => 1e9 / (SP.R_H * (1 / 4 - 1 / (n * n))));
  h.linien.forEach((l, i) => { if (Math.abs(l.nm - balmer[i]!) > 1e-6) fail(w, `Balmer n = ${i + 3}: ${l.nm} statt ${balmer[i]}`); });
  if (Math.abs(h.linien[0]!.nm - 656.5) > 0.5 || Math.abs(h.linien[1]!.nm - 486.3) > 0.5 || Math.abs(h.linien[3]!.nm - 410.3) > 0.5) fail(w, "Balmer-Linien weichen von den Tabellenwerten ab");
  if (rel(SP.E_H, 13.598) > 5e-4) fail(w, `Rydberg-Energie ${SP.E_H}`);
  // Termschemata: jeder Übergang gehört zu seiner Linie (Energiedifferenz = h·c/λ)
  for (const l of SP.LAMPEN) for (const li of l.linien) {
    if (!li.von || !li.nach) continue;
    const dE = SP.niveau(l, li.von).e - SP.niveau(l, li.nach).e;
    if (!(dE > 0) || rel(dE, SP.energieEv(li.nm)) > 6e-4) fail(w, `${l.name}: Übergang ${li.von} → ${li.nach} gehört nicht zu ${li.nm} nm (${dE} eV)`);
  }
  if (SP.LAMPEN[3]!.linien.find((l) => l.nm === 253.7) === undefined || rel(SP.energieEv(253.7), 4.887) > 5e-3) fail(w, "UV-Linie von Quecksilber (253,7 nm, 4,9 eV)");
  // Gittergleichung für alle Lampen und beide Gitter
  for (const lampe of SP.LAMPEN) for (const gitter of SP.K.gitter) {
    const z = N({ ...SP.START, lampe: lampe.id, gitter });
    for (const k of [1, 2, 3]) for (const s of SP.sichtLinien(z, k)) {
      if (rel(SP.gitterKonstante(z) * Math.sin((s.winkel * Math.PI) / 180), k * s.nm * 1e-9) > (s.anzahl > 1 ? 1e-4 : 1e-9)) fail(w, `${lampe.name}, ${gitter}/mm, Ordnung ${k}: g·sin(α) ≠ k·λ`);
      if (Math.abs(SP.wellenlaengeAusWinkel(z, s.winkel, k) - s.nm) > (s.anzahl > 1 ? 0.05 : 1e-6)) fail(w, "wellenlaengeAusWinkel ist nicht die Umkehrung");
    }
  }
  const z600 = N({ ...SP.START, lampe: 0, gitter: 600 });
  if (Math.abs((SP.linienWinkel(z600, 656.47, 1) ?? 0) - 23.2) > 0.05 || SP.linienWinkel(z600, 656.47, 3) !== null) fail(w, "Winkel der Hα-Linie oder 3. Ordnung vorhanden");
  if (SP.sichtLinien(z600, 1).length !== 4 || SP.sichtLinien(z600, 2).length !== 4) fail(w, "Zahl der Balmer-Linien");
  if (!(SP.sichtLinien(N({ ...SP.START, lampe: 0, gitter: 300 }), 3).length > 0)) fail(w, "Ordnung 3 bei 300 Linien/mm");
  // Auflösung: Natrium-D-Linien (589,0 und 589,6 nm, Abstand 0,6 nm) sind nur mit 1200 Linien/mm in der 1. Ordnung (oder 600 Linien/mm in der 2.) getrennt
  const naD = (gitter: number, k: number) => SP.sichtLinien(N({ ...SP.START, lampe: 2, gitter }), k).filter((l) => Math.abs(l.nm - 589.3) < 1);
  if (naD(600, 1).length !== 1 || naD(300, 1).length !== 1 || naD(300, 3).length !== 1) fail(w, "Natrium-D-Linie bei grobem Gitter nicht einzeln");
  if (naD(1200, 1).length !== 2 || naD(600, 2).length !== 2) fail(w, "Natrium-Doppellinie bei 1200 Linien/mm (1. Ordnung) nicht getrennt");
  const dd = naD(1200, 1);
  if (Math.abs(dd[0]!.nm - 589.0) > 1e-9 || Math.abs(dd[1]!.nm - 589.6) > 1e-9 || !(dd[0]!.hell > dd[1]!.hell)) fail(w, "Natrium-D-Linien: 589,0 nm (stärker) und 589,6 nm");
  const dAbstand = dd[1]!.winkel - dd[0]!.winkel;
  if (Math.abs(dAbstand - 0.0583) > 0.002) fail(w, `Abstand der Natrium-D-Linien bei 1200/mm: ${dAbstand}°`);
  // Winkel bei 1200 Linien/mm: sin α = λ/g mit g = 0,8333 µm, 1. Ordnung bei 589 nm etwa 45°
  if (Math.abs(SP.linienWinkel(N({ ...SP.START, gitter: 1200 }), 589.0, 1)! - 44.97) > 0.05) fail(w, "Winkel der Natrium-D-Linie bei 1200 Linien/mm");
  // Natriumdampf schluckt beide D-Linien
  if (SP.sichtLinien(N({ ...SP.START, lampe: 2, gitter: 1200, dampf: true }), 1).filter((l) => Math.abs(l.nm - 589.3) < 1).some((l) => l.hell > 0.1)) fail(w, "Natriumdampf schluckt nicht beide D-Linien");
  if (SP.K.gitter.join() !== "300,600,1200") fail(w, "Gitterliste");
  const hg6 = SP.sichtLinien(N({ ...SP.START, lampe: 3, gitter: 600 }), 1).filter((l) => l.nm > 570 && l.nm < 580).length;
  const hg3 = SP.sichtLinien(N({ ...SP.START, lampe: 3, gitter: 300 }), 1).filter((l) => l.nm > 570 && l.nm < 580);
  if (hg6 !== 2 || hg3.length !== 1 || hg3[0]!.anzahl !== 2) fail(w, `Quecksilber-Gelbdoublett: ${hg6} (600/mm), ${hg3.length} (300/mm)`);
  // Fadenkreuz: Linie getroffen, daneben nicht; Ordnung 2
  const hgZ = N({ ...SP.START, lampe: 3, gitter: 600 });
  const gruen = SP.sichtLinien(hgZ, 1).find((l) => Math.abs(l.nm - 546.1) < 0.5)!;
  const wf = (a: number) => { const g = Math.round(a * 2) / 2; return N({ ...hgZ, winkel: g, fein: Math.round((a - g) * 100) / 100 }); };
  if (SP.imFadenkreuz(wf(gruen.winkel))?.nm !== gruen.nm || SP.imFadenkreuz(wf(gruen.winkel + 0.3)) !== null) fail(w, "Fadenkreuz trifft die grüne Linie nicht oder zu großzügig");
  const gruen2 = SP.sichtLinien(hgZ, 2).find((l) => Math.abs(l.nm - 546.1) < 0.5)!;
  if (SP.imFadenkreuz(wf(gruen2.winkel))?.ordnung !== 2) fail(w, "2. Ordnung wird nicht erkannt");
  if (Math.abs(SP.alpha(N({ ...hgZ, winkel: 19, fein: 0.13 })) - 19.13) > 1e-9) fail(w, "α = grob + fein");
  // Natriumdampf: Resonanzlinie geschluckt, andere Linien bleiben; Glühlampe zeigt eine dunkle Linie bei 589 nm
  const na = (dampf: boolean) => SP.sichtLinien(N({ ...SP.START, lampe: 2, dampf }), 1);
  const dNa = na(true).find((l) => Math.abs(l.nm - 589.3) < 1)!, oNa = na(false).find((l) => Math.abs(l.nm - 589.3) < 1)!;
  if (!(dNa.hell < 0.1 * oNa.hell)) fail(w, "Natriumdampf schluckt die D-Linie nicht");
  if (na(true).find((l) => Math.abs(l.nm - 568.8) < 1)!.hell !== na(false).find((l) => Math.abs(l.nm - 568.8) < 1)!.hell) fail(w, "Natriumdampf schluckt eine andere Linie");
  const gl = (dampf: boolean) => N({ ...SP.START, lampe: 5, dampf });
  const wD = SP.linienWinkel(gl(true), 589.3, 1)!;
  if (!(SP.kontinuumHell(gl(true), wD, 1)!.hell < 0.1) || SP.kontinuumHell(gl(true), wD + 0.5, 1)!.hell < 0.98 || SP.kontinuumHell(gl(false), wD, 1)!.hell !== 1) fail(w, "dunkle Linie im Kontinuum");
  const dunkel = (a: number) => SP.kennzahlen(N({ ...gl(true), winkel: Math.round(a * 2) / 2, fein: Math.round((a - Math.round(a * 2) / 2) * 100) / 100 })).dunkelImFadenkreuz;
  if (dunkel(wD) !== true || dunkel(wD + 0.5) !== false) fail(w, "Kennzahl dunkle Linie");
  if (SP.kontinuumHell(N({ ...SP.START, lampe: 5, winkel: 5 }), 5, 1) !== null) fail(w, "Kontinuum außerhalb des sichtbaren Bereichs");
  // Messtabelle und Auswertungen: Balmer-Serie → Rydberg-Konstante; eine Linie in zwei Ordnungen → λ
  const stell = (z: SP.SpektroZustand, a: number) => { const g = Math.round(a * 2) / 2; return N({ ...z, winkel: g, fein: Math.round((a - g) * 100) / 100 }); };
  const tab = fuellen(def, SP.sichtLinien(z600, 1).map((l) => stell(z600, l.winkel) as SimZustand), fail, w);
  if (tab.zeilen.map((r) => r.werte.n).sort().join() !== "3,4,5,6") fail(w, `Hauptquantenzahlen in der Tabelle: ${tab.zeilen.map((r) => r.werte.n).join()}`);
  const bal = auswerten(def.auswertungen[1]!, tab);
  if ("fehler" in bal.ergebnis || rel(bal.ergebnis.wert, SPEKTRO_R) > 0.01) fail(w, `Rydberg-Konstante: ${JSON.stringify(bal.ergebnis)}`);
  const zwei = fuellen(def, [1, 2].map((k) => stell(hgZ, SP.sichtLinien(hgZ, k).find((l) => Math.abs(l.nm - 546.1) < 0.5)!.winkel) as SimZustand), fail, w);
  const lam1 = auswerten(def.auswertungen[0]!, { zeilen: [...zwei.zeilen, ...fuellen(def, [stell(hgZ, SP.sichtLinien(N({ ...hgZ, gitter: 600 }), 2).find((l) => Math.abs(l.nm - 546.1) < 0.5)!.winkel) as SimZustand], fail, w).zeilen] });
  if ("fehler" in lam1.ergebnis || rel(lam1.ergebnis.wert * 1e9, 546.1) > 0.004) fail(w, `λ aus sin(α) gegen k: ${JSON.stringify(lam1.ergebnis)}`);
  const gemischt = auswerten(def.auswertungen[0]!, { zeilen: [{ werte: { g: 1e-6, k: 1, alpha: 0.3, n: 0 } }, { werte: { g: 2e-6, k: 2, alpha: 0.5, n: 0 } }, { werte: { g: 1e-6, k: 3, alpha: 0.7, n: 0 } }] });
  if (!("fehler" in gemischt.ergebnis)) fail(w, "verschiedene Gitter in einer Auswertung gelten");
  if (!uebernehmen(def, stell(z600, 10), leereTabelle()).fehler) fail(w, "Messen ohne Linie im Fadenkreuz gilt");
  if (Math.abs(SP.winkelAblesen(N({ ...hgZ, winkel: 20, fein: 0.5, ablesefehler: true })) - 20.5) > 0.0201) fail(w, "Ablesefehler größer als 0,02°");
  // Level
  levelTest(def, SPEKTRO_LEVEL, fail, w);
  const l1 = SPEKTRO_LEVEL[0]!;
  const ok1 = (winkel: number, fein: number, extra: Partial<SP.SpektroZustand> = {}) => pruefeZustand(l1, def, { ...levelStart(def, l1), winkel, fein, ...extra }).ok;
  if (!ok1(23, 0.2) || ok1(23, 0.5) || ok1(15, 0.1) || ok1(0, 0) || ok1(23, 0.2, { lampe: 3 })) fail(w, "Level rote Linie: falsche Stellungen gelten oder die richtige nicht");
}

// ---------------------------------------------------------------- S19 Potenzialtopf

function topfTest(fail: Fail, w: string) {
  const def = POTENZIALTOPF;
  const N = PT.normalisiere;
  zustandsTest(def, N as never, PT.START as never, fail, w);
  const L = 1e-9;
  // E_n = n²·h²/(8·m·L²): 0,376 eV bei 1 nm; E_n ∝ n²; E ∝ 1/L²
  if (rel(PT.energieEv(1, L), 0.37603) > 1e-4) fail(w, `E₁ bei 1 nm: ${PT.energieEv(1, L)}`);
  for (let n = 1; n <= 7; n++) if (rel(PT.energie(n, L), n * n * PT.energie(1, L)) > 1e-12) fail(w, `E_${n} ≠ n²·E₁`);
  if (rel(PT.energie(1, L) / PT.energie(1, 2 * L), 4) > 1e-12) fail(w, "E ist nicht proportional zu 1/L²");
  // de Broglie: n halbe Wellenlängen passen in den Topf, L = n·λ/2 mit E = p²/(2m) = h²/(2mλ²)
  for (const n of [1, 2, 3, 5]) { const lam = (2 * L) / n; if (rel(((H_PLANCK / lam) ** 2) / (2 * M_ELEKTRON), PT.energie(n, L)) > 1e-12) fail(w, `de-Broglie-Bedingung bei n = ${n}`); }
  // Wellenfunktionen: normiert, orthogonal, n − 1 Knoten, null an den Wänden
  const M = 4000;
  const integral = (f: (x: number) => number) => { let s = 0; for (let i = 0; i < M; i++) s += f(((i + 0.5) / M) * L) * (L / M); return s; };
  for (let n = 1; n <= 5; n++) {
    if (Math.abs(integral((x) => PT.psi(n, L, x) ** 2) - 1) > 1e-6) fail(w, `ψ_${n} nicht normiert`);
    if (Math.abs(integral((x) => PT.dichte(n, L, x)) - 1) > 1e-6) fail(w, `|ψ_${n}|² nicht normiert`);
    if (Math.abs(PT.psi(n, L, 0)) > 1e-3 || Math.abs(PT.psi(n, L, L)) > 1e-3) fail(w, `ψ_${n} an der Wand nicht null`);
    let knoten = 0, vz = Math.sign(PT.psi(n, L, 0.001 * L));
    for (let i = 1; i < 1000; i++) { const s = Math.sign(PT.psi(n, L, (i / 1000) * L)); if (s !== 0 && s !== vz) { knoten++; vz = s; } }
    if (knoten !== n - 1) fail(w, `ψ_${n}: ${knoten} Knoten statt ${n - 1}`);
    for (let m = n + 1; m <= 5; m++) if (Math.abs(integral((x) => PT.psi(n, L, x) * PT.psi(m, L, x))) > 1e-6) fail(w, `ψ_${n} und ψ_${m} nicht orthogonal`);
  }
  // Übergang: λ = h·c/ΔE, Richtung, Wellenlänge nicht definiert bei gleichen Niveaus
  const lam21 = PT.photonLambda(2, 1, L)!;
  if (rel(lam21, (H_PLANCK * C_LICHT) / (3 * PT.energie(1, L))) > 1e-12 || rel(lam21 * 1e9, 1100.1) > 2e-3) fail(w, `λ(2 → 1) bei 1 nm: ${lam21 * 1e9} nm`);
  if (PT.photonLambda(3, 3, L) !== null || PT.photonLambda(1, 2, L) !== lam21) fail(w, "Übergang: gleiche Niveaus oder Umkehrung");
  if (!PT.emission(N({ von: 3, nach: 1 })) || PT.emission(N({ von: 1, nach: 3 }))) fail(w, "Richtung des Übergangs");
  // Farbstoffkette: L = 2Z·0,139 nm, Absorption Z → Z + 1
  for (let Z = 2; Z <= 10; Z++) {
    const z = N({ versuch: 1, Z });
    if (rel(PT.breite(z), 2 * Z * 0.139e-9) > 1e-12) fail(w, `Länge der Kette bei Z = ${Z}`);
    if (z.von !== Z || z.nach !== Z + 1 || z.n !== Z + 1 || PT.emission(z)) fail(w, `Übergang der Kette bei Z = ${Z}`);
    const soll = (8 * M_ELEKTRON * C_LICHT * PT.breite(z) ** 2) / (H_PLANCK * (2 * Z + 1));
    if (rel(PT.kettenLambda(z), soll) > 1e-12 || rel(PT.photonLambda(z.von, z.nach, PT.breite(z))!, soll) > 1e-12) fail(w, `λ der Kette bei Z = ${Z}`);
    if (PT.niveauZahl(z) !== Z + 2) fail(w, "Zahl der Niveaus der Kette");
  }
  const farb = (Z: number) => PT.stoffFarbe(PT.kettenLambda(N({ versuch: 1, Z })));
  if (farb(3) !== null || farb(4) === null || farb(5) === null || farb(6) === null || farb(7) !== null) fail(w, "Farbe der Ketten: UV farblos, sichtbar farbig, IR farblos");
  if (!(PT.kettenLambda(N({ versuch: 1, Z: 6 })) > PT.kettenLambda(N({ versuch: 1, Z: 4 })))) fail(w, "längere Kette absorbiert nicht bei größerer Wellenlänge");
  // Messtabelle: λ gegen L²/(n_i² − n_f²) → h, auch gemischt mit Kette; gleiche Niveaus gelten nicht
  const tab = fuellen(def, [0.4, 0.6, 0.8, 1.0, 1.3].map((l) => N({ ...PT.START, L: l * 1e-9 }) as SimZustand), fail, w);
  const e1 = auswerten(def.auswertungen[0]!, tab);
  if ("fehler" in e1.ergebnis || rel(e1.ergebnis.wert, H_PLANCK) > 0.005) fail(w, `h aus dem Topf: ${JSON.stringify(e1.ergebnis)}`);
  const gemischt = fuellen(def, [N({ ...PT.START, L: 0.7e-9, von: 3, nach: 1 }), N({ ...PT.START, L: 1.1e-9, von: 1, nach: 4 }), N({ versuch: 1, Z: 3 }), N({ versuch: 1, Z: 5 })] as SimZustand[], fail, w);
  const e2 = auswerten(def.auswertungen[0]!, gemischt);
  if ("fehler" in e2.ergebnis || rel(e2.ergebnis.wert, H_PLANCK) > 0.005) fail(w, `h aus gemischten Übergängen und Ketten: ${JSON.stringify(e2.ergebnis)}`);
  if (!uebernehmen(def, N({ ...PT.START, von: 2, nach: 2 }), leereTabelle()).fehler) fail(w, "Messen ohne Übergang gilt");
  if (PT.lambdaAblesen(N({ ...PT.START, L: 0.73e-9 }))!.toString().replace(/\D/g, "").replace(/^0+/, "").length > 5) fail(w, "Wellenlänge nicht auf vier Ziffern");
  // Level
  levelTest(def, TOPF_LEVEL, fail, w);
  const l1 = TOPF_LEVEL[0]!;
  const ok1 = (u: Partial<PT.TopfZustand>) => pruefeZustand(l1, def, { ...levelStart(def, l1), ...u }).ok;
  // Startbreite: sichtbares Licht (Bereich 380 bis 780 nm) für den Übergang 2 → 1; bei 1,0 nm Infrarot, für 600 nm schmaler als 1,0 nm
  const lamStart = PT.photonLambda(2, 1, PT.START.L)! * 1e9;
  if (!(lamStart > 380 && lamStart < 780) || PT.bereich(PT.photonLambda(2, 1, 1e-9)!) !== "ir" || !(PT.photonLambda(2, 1, 1e-9)! * 1e9 > 1000)) fail(w, `Startbreite ${PT.START.L} m: λ = ${lamStart} nm`);
  if (!(Math.abs(levelStart(def, l1).L as number - PT.START.L) < 1e-12)) fail(w, "Startbreite des Orange-Levels weicht von der Startbreite ab");
  if (!(PT.photonLambda(2, 1, 0.9e-9)! < PT.photonLambda(2, 1, 1e-9)!) || !(PT.photonLambda(2, 1, 0.74e-9)! * 1e9 > 595 && PT.photonLambda(2, 1, 0.74e-9)! * 1e9 < 610)) fail(w, "Schmaler = kürzere Wellenlänge; 600 nm bei etwa 0,74 nm");
  if (l1.tipps.some((t) => /breiter machen|im UV|ultraviolett/i.test(t)) || !l1.tipps.some((t) => /schmaler/.test(t))) fail(w, "Orange-Level: Tipps nennen nicht die Richtung „schmaler“ oder sagen UV");
  if (ok1({})) fail(w, "Orange-Level ist am Start schon gelöst");
  // Farbstoffkette: Kuhn-Modell als Näherung für Cyanine, Abweichung gegen Literaturwerte (Z = 3 bis 6) zwischen 0 und 15 % und immer zu hoch
  for (const Z of [3, 4, 5, 6]) {
    const modell = PT.kettenLambda(N({ versuch: 1, Z })) * 1e9, lit = PT.literaturLambda(Z)!;
    if (!(modell > lit && (modell - lit) / lit < 0.15)) fail(w, `Kuhn-Modell Z = ${Z}: ${modell} nm gegen Literatur ${lit} nm`);
  }
  if (PT.literaturLambda(8) !== null) fail(w, "Literaturwert nur für Z = 3 bis 6");
  if (!/Näherung/.test(ptStatus(N({ versuch: 1, Z: 3 }))) || !POTENZIALTOPF.daten!.absaetze.some((a) => /Näherung/.test(a) && /Cyanin/.test(a))) fail(w, "Kette: Modell nicht als Näherung gekennzeichnet");
  if (!ok1({ L: 0.74e-9 }) || ok1({ L: 1e-9 }) || ok1({ L: 0.5e-9 }) || ok1({ L: 0.74e-9, von: 3 }) || ok1({ L: 0.74e-9, versuch: 1 })) fail(w, "Level orange: falsche Breiten gelten oder die richtige nicht");
}

// ---------------------------------------------------------------- S15 Einzelobjekte

function einzelTest(fail: Fail, w: string) {
  const def = EINZELOBJEKTE;
  const N = EO.normalisiere;
  zustandsTest(def, N as never, EO.START as never, fail, w);
  // Aufbau: Photonen 532 nm, Elektronen nach de Broglie; Streifenabstand λ·a/g
  const ph = N({ quelle: 0, farbe: 1 }), el = N({ quelle: 1, U: 50 });
  if (rel(EO.aufbau(ph).lam, 532e-9) > 1e-12 || rel(EO.aufbau(el).lam, H_PLANCK / Math.sqrt(2 * M_ELEKTRON * E_LADUNG * 50)) > 1e-12) fail(w, "Wellenlängen der Quellen");
  if (rel(EO.aufbau(el).lam * 1e12, 173.4) > 3e-3) fail(w, `λ der Elektronen bei 50 V: ${EO.aufbau(el).lam * 1e12} pm`);
  for (const z of [ph, el, N({ quelle: 1, U: 100 }), N({ farbe: 0 })]) {
    const A = EO.aufbau(z);
    if (rel(EO.streifenAbstand(z), (A.lam * A.a) / A.g) > 1e-12) fail(w, "Streifenabstand ≠ λ·a/g");
  }
  if (!(EO.streifenAbstand(N({ quelle: 1, U: 100 })) < EO.streifenAbstand(N({ quelle: 1, U: 25 })))) fail(w, "Streifenabstand sinkt nicht mit der Spannung");
  if (rel(EO.streifenAbstand(N({ quelle: 1, U: 25 })) / EO.streifenAbstand(N({ quelle: 1, U: 100 })), 2) > 1e-9) fail(w, "d ist nicht proportional zu 1/√U");
  // Verteilung: Summe 1, symmetrisch, Maxima bei k·d, Minima dazwischen; mit Detektor kein Streifen
  for (const z of [ph, el, N({ ...el, detektor: true, guete: 0.5 }), N({ ...ph, detektor: true })]) {
    const p = EO.verteilung(z);
    if (Math.abs(p.reduce((a, b) => a + b, 0) - 1) > 1e-12) fail(w, "Verteilung nicht normiert");
    for (let i = 0; i < 100; i++) if (Math.abs(p[i]! - p[p.length - 1 - i]!) > 1e-12) { fail(w, "Verteilung nicht symmetrisch"); break; }
  }
  // Doppelspaltfaktor = Verteilung geteilt durch die Einzelspaltkurve: Maxima genau bei k·d, Minima dazwischen null
  const faktor = (z: EO.EinzelZustand, D = 0) => { const p = EO.verteilung(z), q = EO.verteilung(N({ ...z, detektor: true, guete: 1 })); return Array.from(p, (v, i) => (v - D * q[i]!) / ((1 - D) * q[i]!)); };
  for (const z of [ph, el]) {
    const f = faktor(z), A = EO.aufbau(z), d = EO.streifenAbstand(z), n = f.length;
    const x = (i: number) => -A.halb + ((i + 0.5) / n) * 2 * A.halb;
    for (let k = 1; k <= 3; k++) {
      const i0 = Math.round(((k * d + A.halb) / (2 * A.halb)) * n - 0.5);
      const fenster = Math.round((0.3 * d) / ((2 * A.halb) / n));
      let beste = i0;
      for (let i = i0 - fenster; i <= i0 + fenster; i++) if (f[i]! > f[beste]!) beste = i;
      if (Math.abs(x(beste) - k * d) > 0.02 * d) fail(w, `Maximum k = ${k}: bei ${x(beste)} statt ${k * d}`);
      const tal = Math.round(((((k - 0.5) * d) + A.halb) / (2 * A.halb)) * n - 0.5);
      if (!(f[tal]! < 0.02 * f[beste]!)) fail(w, `Minimum zwischen den Maxima ${k - 1} und ${k} nicht dunkel`);
    }
  }
  const sicht = (z: EO.EinzelZustand) => { const f = faktor(N({ ...z, detektor: false }), 0), p = EO.verteilung(z), q = EO.verteilung(N({ ...z, detektor: true, guete: 1 })), n = p.length, A = EO.aufbau(z), d = EO.streifenAbstand(z); void f; const w2 = Math.round((d / (2 * A.halb)) * n); let mx = 0, mn = Infinity; for (let i = Math.round(n / 2 - w2); i <= Math.round(n / 2 + w2); i++) { const r = p[i]! / q[i]!; mx = Math.max(mx, r); mn = Math.min(mn, r); } return (mx - mn) / (mx + mn); };
  const v0 = sicht(el), v5 = sicht(N({ ...el, detektor: true, guete: 0.5 })), v10 = sicht(N({ ...el, detektor: true, guete: 1 }));
  if (!(v0 > 0.97 && Math.abs(v5 - 0.5) < 0.03 && v10 < 1e-9)) fail(w, `Sichtbarkeit der Streifen: ohne ${v0.toFixed(2)}, halber Detektor ${v5.toFixed(2)}, voller Detektor ${v10.toFixed(2)}`);
  if (EO.kontrast(el) !== 1 || EO.kontrast(N({ ...el, detektor: true, guete: 1 })) !== 0 || Math.abs(EO.kontrast(N({ ...el, detektor: true, guete: 0.4 })) - 0.6) > 1e-12 || EO.kontrast(N({ ...el, detektor: false, guete: 0.4 })) !== 1) fail(w, "Kontrast 1 − D");
  // Einhüllende ohne Detektor ist die Einzelspaltkurve (gleicher Zufallsstrom unabhängig vom Detektor nur im Modell)
  const pO = EO.verteilung(N({ ...el, detektor: true, guete: 1 }));
  if (!(pO[pO.length / 2]! > pO[Math.round(pO.length * 0.75)]! && pO[Math.round(pO.length * 0.75)]! > pO[Math.round(pO.length * 0.95)]!)) fail(w, "Verteilung mit Detektor nicht glockenförmig");
  // Treffer: fester Zufallsstrom, Histogramm gegen die Vorhersage (χ²), Reihenfolge unabhängig vom Zeitpunkt
  for (const z of [ph, el, N({ ...el, detektor: true })]) {
    const a = new EO.Trefferliste(z, 40), b = new EO.Trefferliste(z, 40);
    a.add(12000); b.add(5000); b.add(7000);
    if (JSON.stringify(Array.from(a.zaehler)) !== JSON.stringify(Array.from(b.zaehler)) || a.n !== 12000) fail(w, "Treffer hängen von der Art des Hinzufügens ab");
    const e = EO.erwartung(z, 12000, 40);
    let chi = 0, df = 0;
    for (let i = 0; i < 40; i++) if (e[i]! > 5) { chi += (a.zaehler[i]! - e[i]!) ** 2 / e[i]!; df++; }
    if (chi / df > 2.2) fail(w, `Histogramm weicht von der Vorhersage ab (χ²/f = ${(chi / df).toFixed(2)})`);
    if (a.zaehler.reduce((s, c) => s + c, 0) !== 12000) fail(w, "Histogramm zählt Treffer nicht vollständig");
    if (Array.from(a.orte.slice(0, 12000)).some((o) => !(o >= -1 && o <= 1))) fail(w, "Treffer außerhalb des Schirms");
  }
  const ersteTreffer = (lauf: number) => { const l = new EO.Trefferliste(N({ ...el, lauf }), 40); l.add(20); return Array.from(l.orte.slice(0, 20)).join(); };
  if (ersteTreffer(1) !== ersteTreffer(1) || ersteTreffer(1) === ersteTreffer(2)) fail(w, "Nummer des Durchlaufs ändert den Zufall nicht");
  // wenige Treffer sehen zufällig aus: keine Spaltung in Streifen bei 10 Treffern (nicht alle in einem Bereich)
  const wenige = new EO.Trefferliste(el, 40); wenige.add(10);
  if (new Set(Array.from(wenige.orte.slice(0, 10)).map((o) => Math.round(o * 20))).size < 5) fail(w, "10 Treffer sehen nicht zufällig aus");
  const grenze = new EO.Trefferliste(el, 40); grenze.add(EO.K.maxTreffer + 500);
  if (grenze.n !== EO.K.maxTreffer) fail(w, "Zahl der Treffer nicht begrenzt");
  // Zeiger aus kern/welle: Länge² = Wahrscheinlichkeit (Interferenz); ohne Interferenz addieren sich die Längen²
  const A = EO.aufbau(el);
  for (const s of [0, 0.2, 0.5, 0.8]) {
    const sinA = sinWinkel(s * A.halb, A.a);
    const k = zeigerKette({ N: 2, g: A.g, b: A.b }, A.lam, sinA);
    if (Math.abs(k.betrag2 - EO.dichteInterferenz(A, s * A.halb)) > 1e-12) fail(w, "Zeigerquadrat ≠ Wahrscheinlichkeitsdichte");
    if (Math.abs(EO.dichteOhne(A, s * A.halb) - 4 * k.laenge * k.laenge) > 1e-12) fail(w, "ohne Interferenz ≠ Summe der Teilquadrate");
    if (Math.abs(EO.dichteInterferenz(A, s * A.halb) - intensitaet({ N: 2, g: A.g, b: A.b }, A.lam, sinA)) > 1e-12) fail(w, "Dichte ≠ Doppelspaltformel");
  }
  // Messtabelle: d gegen 1/√U → h; Messen nur mit Elektronen und deutlichem Muster
  const tab = fuellen(def, [25, 40, 55, 75, 100].map((U) => N({ ...EO.START, quelle: 1, U }) as SimZustand), fail, w);
  const e1 = auswerten(def.auswertungen[0]!, tab);
  if ("fehler" in e1.ergebnis || rel(e1.ergebnis.wert, H_PLANCK) > 0.01) fail(w, `h aus dem Streifenabstand: ${JSON.stringify(e1.ergebnis)}`);
  if (!uebernehmen(def, ph, leereTabelle()).fehler) fail(w, "Messen bei Photonen gilt");
  if (!uebernehmen(def, N({ ...el, detektor: true, guete: 1 }), leereTabelle()).fehler || !uebernehmen(def, N({ ...el, detektor: true, guete: 0.5 }), leereTabelle()).fehler) fail(w, "Messen mit Detektor gilt");
  if (uebernehmen(def, N({ ...el, detektor: true, guete: 0.1 }), leereTabelle()).fehler) fail(w, "Messen mit sehr schwachem Detektor geht nicht");
  // Level
  levelTest(def, EINZEL_LEVEL, fail, w);
  const l1 = EINZEL_LEVEL.find((l) => l.id === "einzel-3-detektor")!;
  const ok1 = (u: Partial<EO.EinzelZustand>) => pruefeZustand(l1, def, { ...levelStart(def, l1), ...u }).ok;
  if (!ok1({ detektor: true, guete: 1 }) || ok1({ detektor: false, guete: 1 }) || ok1({ detektor: true }) || ok1({ detektor: true, guete: 1, quelle: 1 })) fail(w, "Level Detektor: falsche Einstellungen gelten oder die richtige nicht");
}

// ---------------------------------------------------------------- Verzeichnis

function verzeichnisTest(fail: Fail, w: string) {
  const lies = (rel2: string) => readFileSync(fileURLToPath(new URL(rel2, import.meta.url)), "utf8");
  const szenen = lies("./ui/szenentyp.ts"), panele = lies("./ui/panelTyp.ts");
  for (const [id, ordner, mitSzene] of [["fotoeffekt", "fotoeffekt", true], ["franck-hertz", "franckhertz", true], ["spektrometer", "spektrometer", true], ["potenzialtopf", "potenzialtopf", false], ["einzelobjekte", "einzelobjekte", true]] as const) {
    const e = SIMS[id];
    if (!e) { fail(w, `${id} fehlt im Verzeichnis`); continue; }
    if (e.def.id !== id) fail(w, `${id}: falsche Kennung`);
    if (e.level.length < 2 || !e.level.some((l) => l.ziel.typ === "zustand") || !e.level.some((l) => l.ziel.typ === "ergebnis")) fail(w, `${id}: braucht ein Zustands- und ein Ergebnis-Level`);
    for (const l of e.level) if (l.sim !== id) fail(w, `${id}: Level ${l.id} gehört zu ${l.sim}`);
    const z = e.def.normalisiere(e.def.start);
    if (!e.def.status(z) || !e.def.kennzahlen(z)) fail(w, `${id}: Status oder Kennzahlen leer`);
    if (e.def.regler.some((r) => r.art === "regler" && !(r.min! < r.max!))) fail(w, `${id}: Regler ohne Bereich`);
    for (const r of e.def.regler) {
      if (r.wenn) for (const c of [r.wenn].flat()) if (!e.def.regler.some((x) => x.id === c.id)) fail(w, `${id}: Regler ${r.id} hängt von ${c.id} ab, den es nicht gibt`);
      if (z[r.id] === undefined) fail(w, `${id}: Regler ${r.id} fehlt im Zustand`);
      if (r.art === "wahl" && !r.optionen!.some((o) => o.wert === z[r.id])) fail(w, `${id}: Standardwert von ${r.id} ist keine Option`);
      if (r.art === "regler" && typeof z[r.id] === "number" && ((z[r.id] as number) < r.min! - 1e-9 || (z[r.id] as number) > r.max! + 1e-9)) fail(w, `${id}: Standardwert von ${r.id} außerhalb des Bereichs`);
    }
    if (!new RegExp(`"?${id}"?: lazy\\(\\(\\) => import\\("../${ordner}/panel"\\)\\)`).test(panele)) fail(w, `Panel für ${id} fehlt`);
    if (mitSzene !== new RegExp(`"?${id}"?: \\(\\) => import\\("../${ordner}/szene"\\)`).test(szenen)) fail(w, `Szenen-Lader für ${id}: ${mitSzene ? "fehlt" : "sollte nicht da sein"}`);
    for (const datei of ["physik.ts", "def.ts", "kurs.ts", "panel.tsx", ...(mitSzene ? ["szene.ts"] : [])]) if (!existsSync(fileURLToPath(new URL(`./${ordner}/${datei}`, import.meta.url)))) fail(w, `${ordner}/${datei} fehlt`);
    if (mitSzene !== (e.def.buehne?.(z) ?? true)) fail(w, `${id}: Bühne ${mitSzene ? "erwartet" : "nicht erwartet"}`);
    // Simulationen mit Uhr: Zeitschritt, Dauer
    if (e.def.zeit) { const zt = e.def.zeit; if (!(zt.ds(z) > 0) || !(zt.tempo(z) > 0) || !(zt.dauer(z) > 0)) fail(w, `${id}: Zeitverlauf unbrauchbar`); }
  }
  // Szenen und Panele laden three.js bzw. React: hier nur lesen. Franck-Hertz und Fotoeffekt haben Szenen mit three.js.
  if (/from "three"/.test(lies("./fotoeffekt/panel.tsx") + lies("./fotoeffekt/physik.ts"))) fail(w, "fotoeffekt: three.js nur in der Szene");
  const szeneDatei = lies("./franckhertz/szene.ts");
  if (!/from "three"/.test(szeneDatei)) fail(w, "Franck-Hertz-Szene ohne three.js");
  for (const o of ["spektrometer", "potenzialtopf", "einzelobjekte"]) if (/from "three"/.test(lies(`./${o}/panel.tsx`) + lies(`./${o}/physik.ts`))) fail(w, `${o}: three.js nur in Szenen`);
}

// ---------------------------------------------------------------- Texte

function textTest(fail: Fail, w: string) {
  const texte: string[] = [];
  const sammle = (def: SimDef, level: KursLevel[]) => {
    for (const r of def.regler) { texte.push(r.name, r.an ?? "", r.aus ?? ""); for (const o of r.optionen ?? []) texte.push(o.name); }
    for (const s of def.spalten) texte.push(s.name);
    for (const a of def.auswertungen) texte.push(a.titel, a.hinweis);
    texte.push(def.titel, def.daten?.titel ?? "", ...(def.daten?.absaetze ?? []));
    for (const l of level) texte.push(l.titel, l.aufgabe, ...l.tipps, l.fragen?.vorher ?? "", l.fragen?.nachher ?? "", l.kriterien ?? "");
  };
  sammle(FOTOEFFEKT, FOTO_LEVEL); sammle(FRANCK_HERTZ, FH_LEVEL); sammle(SPEKTROMETER, SPEKTRO_LEVEL); sammle(POTENZIALTOPF, TOPF_LEVEL); sammle(EINZELOBJEKTE, EINZEL_LEVEL);
  void FOTO_REGLER; void FOTO_SPALTEN; void FH_REGLER; void FH_SPALTEN; void SPEKTRO_REGLER; void SPEKTRO_SPALTEN; void TOPF_REGLER; void TOPF_SPALTEN; void EINZEL_REGLER; void EINZEL_SPALTEN;
  for (let v = 0; v <= 2; v++) for (const lampe of [0, 1, 2]) for (const glas of [false, true]) for (const negativ of [false, true]) for (const kathode of [0, 2]) for (const Uc of [0, 0.5]) for (const led of [0, 4]) texte.push(foStatus(FO.normalisiere({ versuch: v, lampe, glas, negativ, kathode, Uc, led, Ul: Uc * 3, filter: 3 })));
  for (const gas of [0, 1]) for (const U of [0, 8, 30, 60]) for (const T of [140, 180]) texte.push(fhStatus(FH.normalisiere({ gas, U1: U, U1h: Math.min(U, 30), T })));
  for (let l = 0; l <= 5; l++) for (const dampf of [false, true]) for (const winkel of [0, 20, 23]) texte.push(spStatus(SP.normalisiere({ lampe: l, dampf, winkel, fein: 0.2 })));
  for (const versuch of [0, 1]) for (const [von, nach] of [[2, 1], [1, 3], [2, 2]] as const) for (const L of [0.3e-9, 0.8e-9, 1.8e-9]) for (const Z of [2, 3, 5, 9]) texte.push(ptStatus(PT.normalisiere({ versuch, von, nach, L, Z })));
  for (const quelle of [0, 1]) for (const detektor of [false, true]) for (const guete of [0.3, 1]) texte.push(eoStatus(EO.normalisiere({ quelle, detektor, guete })));
  for (const t of texte) {
    const ohneFormel = t.replace(/\$[^$]*\$/g, "");
    if (/[—–]/.test(t) || / - /.test(ohneFormel)) fail(w, `Gedankenstrich im Text: ${t}`);
    if (/"/.test(t)) fail(w, `gerades Anführungszeichen im Text: ${t}`);
    if (/\b(sin|cos|tan|ln|log)\s+[A-Za-zα-ωΑ-Ω]/.test(t) || /\\(sin|cos|tan|ln) ?\\?[a-zA-Z]/.test(t)) fail(w, `Funktion ohne Klammern: ${t}`);
    if ((t.match(/\$/g)?.length ?? 0) % 2 !== 0) fail(w, `Dollarzeichen nicht paarig: ${t}`);
    if (/\\mathsf\{[A-Za-zµ]+\/[A-Za-zµ]+\}/.test(t)) fail(w, `Einheit mit Schrägstrich statt Bruch: ${t}`);
    if (/: \$[^$]*=[^$]*\$\s*$/.test(t)) fail(w, `Doppelpunkt direkt vor einer Rechnung: ${t}`);
    if (/\.\./.test(t) && !/\.\.\./.test(t)) fail(w, `doppelter Punkt im Text: ${t}`);
    // keine Gleitkomma-Reste in Zahlen (0,7999999999999999)
    if (/\d[,.]\d*(0000|9999)\d*/.test(t)) fail(w, `Gleitkomma-Rest in einer Zahl: ${t}`);
    // Zahlen mit Dezimalpunkt außerhalb von Formeln wären falsch (Deutsch: Komma)
    if (/\d\.\d/.test(ohneFormel) && !/\d\.\d{3}/.test(ohneFormel)) fail(w, `Dezimalpunkt statt Komma: ${t}`);
  }
  // Status und Messmeldungen verraten die gesuchten Größen nicht
  for (const gas of [0, 1]) for (const U of [10, 30]) { const s = fhStatus(FH.normalisiere({ gas, U1: U, U1h: Math.min(U, 30) })); if (/\d+(,\d+)?\s*(eV|nm)/.test(s)) fail(w, `Status nennt Energie oder Wellenlänge: ${s}`); }
  for (let l = 0; l <= 5; l++) if (/\d{3}(,\d)?\s*nm/.test(spStatus(SP.normalisiere({ lampe: l })))) fail(w, "Status des Spektrometers nennt eine Wellenlänge");
  // Quelltext der Panels: Formeln in JSX-Attributen (text="…") mit einfachem Gegenstrich, Beschriftungen in Zeichnungen groß genug (t19: etwa 13 px auf dem Handy)
  for (const ordner of ["fotoeffekt", "franckhertz", "spektrometer", "potenzialtopf", "einzelobjekte"]) {
    const q = readFileSync(fileURLToPath(new URL(`./${ordner}/panel.tsx`, import.meta.url)), "utf8");
    if (/<RichText text="[^"]*\\\\/.test(q)) fail(w, `${ordner}/panel.tsx: doppelter Gegenstrich in einem text="…"-Attribut (die Formel wird nicht gesetzt)`);
    if (/<text[^>]*className="(?:kursiv )?t1[1-4]"/.test(q)) fail(w, `${ordner}/panel.tsx: Beschriftung in der Zeichnung kleiner als 17 Einheiten (am Handy unter 12 px)`);
  }
  if (FRANCK_HERTZ.ansichten.some((a) => a.id === "schema")) fail(w, "Franck-Hertz: Schemablick doppelt zur Darstellung „Schema“");
}
