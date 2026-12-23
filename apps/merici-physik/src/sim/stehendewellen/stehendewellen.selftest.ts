// Selbsttest des Wellen-Versuchs: bekannte Werte von Seil, Schall und Mikrowellen, Lage der Minima, Messreihen und Ablesefehler.
import { auswerten, uebernehmen, leereTabelle } from "../kern/messtabelle";
import { WELLEN } from "./def";
import { K, START, baeuche, feldAmplitude, grundfrequenz, lambdaMW, lambdaUS, minima, normalisiere, ortMitGang, seilAmplitude, seilC, seilLambda, seilY, gang, zweiZeiger } from "./physik";

type Fail = (where: string, message: string) => void;
const nahe = (a: number, b: number, rel: number) => Math.abs(a - b) <= rel * Math.abs(b);

export function runWellenSelftest(fail: Fail) {
  const w = "Wellen";
  const pruefe = (ok: boolean, text: string) => { if (!ok) fail(w, text); };
  // Seil
  pruefe(nahe(seilC(0.2), 24.02, 0.002), "Seilwelle bei 200 g: c");
  pruefe(nahe(grundfrequenz(0.2), 10, 0.002), "Grundfrequenz bei 200 g");
  pruefe(nahe(seilLambda({ ...START, f: 48 }), 0.5, 0.005), "Wellenlänge bei 48 Hz");
  pruefe(baeuche({ ...START, f: 30 }) === 3 && baeuche({ ...START, f: 33 }) === 0 && baeuche({ ...START, f: 30, ende: 1 }) === 0, "Zahl der Bäuche");
  const res = { ...START, f: 30 };
  pruefe(seilAmplitude(res, 0.2) > 6 * K.a0, "Resonanz: großer Bauch");
  pruefe(seilAmplitude(res, 0.4) < 0.25 * seilAmplitude(res, 0.2), "Resonanz: Knoten bei 40 cm");
  pruefe(seilAmplitude({ ...START, f: 35 }, 0.2) < 3 * K.a0, "Neben der Resonanz: kleine Bewegung");
  pruefe(Math.abs(seilY(res, K.L, 0.013)) < 1e-12, "Festes Ende ruht");
  pruefe(nahe(seilAmplitude(res, 0), K.a0, 0.01), "Erreger: Amplitude a0");
  // Schall und Mikrowellen
  pruefe(nahe(lambdaUS, 0.008603, 0.001) && nahe(lambdaMW, 0.03189, 0.001), "Wellenlängen");
  for (const [versuch, lambda] of [[1, lambdaUS], [3, lambdaMW]] as const) {
    const m = minima(versuch);
    pruefe(m.length >= 8, `Versuch ${versuch}: genug Minima`);
    const d = (m[m.length - 1]! - m[0]!) / (m.length - 1);
    pruefe(nahe(d, lambda / 2, 0.01), `Versuch ${versuch}: Minimaabstand λ/2`);
  }
  // Oszilloskop: 8 Kästchen zu 0,5 V, das Signal darf nirgends auf dem Fahrweg abgeschnitten werden
  for (const wand of [false, true]) for (let s = K.sMin; s <= K.sMax; s += K.sStep) pruefe(feldAmplitude({ ...START, versuch: 1, wand }, s) < 1.95, `Signal läuft aus dem Schirm bei ${s.toFixed(4)} m`);
  pruefe(K.USender < 1.95, "Sender-Kurve passt auf den Schirm");
  const min = minima(1)[5]!;
  const z = { ...START, versuch: 1 };
  pruefe(feldAmplitude(z, min) < 0.6 * feldAmplitude(z, min + lambdaUS / 4), "Ultraschall: deutliches Minimum");
  pruefe(Math.abs(feldAmplitude({ ...z, wand: false }, 0.19) - feldAmplitude({ ...z, wand: false }, 0.1946)) < 0.1, "Ohne Wand kaum Schwankung");
  // Zwei Sender
  const y1 = ortMitGang(1);
  pruefe(nahe(gang(y1), lambdaUS, 1e-6) && nahe(y1, 0.6 * Math.tan(Math.asin(lambdaUS / K.d)), 0.02), "erstes Nebenmaximum");
  const amp = (y: number) => Math.hypot(...zweiZeiger({ ...START, versuch: 2, y }));
  pruefe(amp(y1) > 4 * amp(ortMitGang(0.5)), "Maximum gegen Minimum");
  // Messreihe: ehrlich abgelesen (auf halbe Millimeter gerundet) führt zum Ziel
  for (const [versuch, c, tol] of [[1, K.cSchall, 0.025], [3, K.cLicht, 0.03]] as const) {
    let tab = leereTabelle();
    minima(versuch).slice(0, 6).forEach((s, nr) => {
      const zs = { ...START, versuch, ablesen: 1, nr, ...(versuch === 1 ? { s } : { sm: s }) };
      const n = normalisiere(zs);
      const ort = versuch === 1 ? n.s : n.sm;
      const e = uebernehmen(WELLEN, n as never, tab, 30, 0, { x: Math.round(ort * 2000) / 2000 });
      pruefe(!e.fehler, `Versuch ${versuch}: Ablesung abgelehnt (${e.fehler ?? ""})`);
      tab = e.tabelle;
    });
    const erg = auswerten(WELLEN.auswertungen[0]!, tab).ergebnis;
    pruefe(!("fehler" in erg) && nahe(erg.wert, c, tol), `Versuch ${versuch}: Ergebnis aus gerundeten Ablesungen`);
    pruefe(!!uebernehmen(WELLEN, normalisiere({ ...START, versuch, ablesen: 1, nr: 0 }) as never, tab).fehler, `Versuch ${versuch}: doppelte Nummer`);
  }
}
