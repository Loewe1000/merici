// Selbsttest „Schall messen“: bekannte Werte von Schall und Signal, Ablesen am Schirm, Laufzeitreihe mit ehrlichen Ablesewerten.
import { auswerten, leereTabelle, uebernehmen } from "../kern/messtabelle";
import { AKUSTIK } from "./def";
import { START, amplitude, ausKennung, kennung, laufzeit, normalisiere, pegel, schallgeschwindigkeit, schirm, spektrum, signal } from "./physik";

type Fail = (where: string, message: string) => void;
const nahe = (a: number, b: number, rel: number) => Math.abs(a - b) <= rel * Math.abs(b);

export function runAkustikSelftest(fail: Fail) {
  const w = "Akustik";
  const pruefe = (ok: boolean, text: string) => { if (!ok) fail(w, text); };
  pruefe(nahe(schallgeschwindigkeit(0, 0), 331.3, 1e-4) && nahe(schallgeschwindigkeit(0, 20), 343.2, 1e-3), "Schallgeschwindigkeit in Luft");
  const z = normalisiere({ ...START, quelle: 1, f: 500, u: 40 });
  pruefe(nahe(amplitude(z), 0.4, 1e-9) && nahe(signal(z)(0.0005), 0.4, 1e-9), "Sinus: Viertel der Periode ist der Höchstwert");
  pruefe(nahe(pegel({ ...z, u: 80 }) - pegel(z), 6.02, 1e-3), "Doppelte Amplitude sind 6 dB mehr");
  pruefe(spektrum(normalisiere({ quelle: 3 })).every(([f], i) => f === 440 * (i + 1)), "Geige: Obertöne sind Vielfache");
  // Schirm startet beim Nulldurchgang nach oben und bleibt im Raster
  for (let quelle = 0; quelle < 6; quelle++) {
    const p = schirm(normalisiere({ quelle }));
    pruefe(p.every(([x, y]) => x >= 0 && x <= 10 && Math.abs(y) <= 4), `Schirm ${quelle}: außerhalb des Rasters`);
    if (quelle < 2) pruefe(Math.abs(p[0]![1]) < 0.15 && p[10]![1] > p[0]![1], `Schirm ${quelle}: kein Start beim Nulldurchgang`);
  }
  // Frequenz aus drei ehrlich auf 0,2 Kästchen gerundeten Ablesungen
  let tab = leereTabelle();
  for (const n of [1, 2, 3]) {
    const zs = normalisiere({ quelle: 0, gabel: 1, anschlag: 1, tb: 1, vd: 0.2, ablesen: 1, n });
    const soll = n / (349 * 0.001);
    const r = uebernehmen(AKUSTIK, zs, tab, 30, undefined, { x: Math.round(soll * 5) / 5 });
    pruefe(!r.fehler, `Ablesung n=${n}: ${r.fehler}`);
    tab = r.tabelle;
  }
  const f = auswerten(AKUSTIK.auswertungen[0]!, tab).ergebnis;
  pruefe(!("fehler" in f) && nahe(f.wert, 349, 0.03), "Frequenz der Gabel X aus den Ablesungen");
  // angezeigte Steigung passt zur genannten Einheit (Zeit je Schwingung in ms)
  const [tn, st] = [AKUSTIK.auswertungen[0]!, AKUSTIK.auswertungen[1]!];
  const angezeigt = (def: typeof tn, t: typeof tab) => (auswerten(def, t).fit!.params[0]! * def.y.faktor) / def.x.faktor;
  pruefe(tn.steigungEinheit === "ms" && nahe(angezeigt(tn, tab), 1000 / 349, 0.03), "Steigung t-n wird nicht in ms angezeigt");
  pruefe(Math.max(...schirm(normalisiere({ quelle: 5, vd: 0.2 })).map(([, y]) => Math.abs(y))) < 3.9, "Knall ist abgeschnitten");
  // Schallgeschwindigkeit: auch über viele Durchgänge und Temperaturen innerhalb von 2 %
  for (const temp of [0, 20, 40]) for (let lauf = 1; lauf < 40; lauf += 4) {
    let t = leereTabelle();
    for (const [i, s] of [0.5, 1, 1.5, 2].entries()) {
      const zs = normalisiere({ versuch: 1, s, temp, lauf: lauf + i });
      t = uebernehmen(AKUSTIK, { ...zs, gemessen: kennung(zs) }, t).tabelle;
    }
    const c = auswerten(AKUSTIK.auswertungen[1]!, t).ergebnis;
    pruefe(!("fehler" in c) && nahe(c.wert, schallgeschwindigkeit(0, temp), 0.02), `Messreihe bei ${temp} °C, Lauf ${lauf}`);
    pruefe(st.steigungEinheit === "m/s" && nahe(angezeigt(st, t), schallgeschwindigkeit(0, temp), 0.02), `Steigung s-t wird nicht in m/s angezeigt (${temp} °C)`);
  }
  const frueher = normalisiere({ versuch: 1, s: 1.35, medium: 0, temp: 7, lauf: 9 });
  pruefe(laufzeit(ausKennung(kennung(frueher), 9)) === laufzeit(frueher), "Messung davor lässt sich nicht wiederherstellen");
  pruefe(!AKUSTIK.messen(normalisiere({ versuch: 1 })).ok, "Ohne Klappe keine Laufzeit");
  pruefe(nahe(laufzeit(normalisiere({ versuch: 1, s: 1.5, medium: 1 })), 1.5 / 1482, 0.02), "Laufzeit in Wasser");
  pruefe(!AKUSTIK.messen(normalisiere({ quelle: 4, ablesen: 1 })).ok, "Geräusch hat keine Periodendauer");
}
