// Selbsttest der Erweiterungen des Potenzialtopfs: Fotometer mit Bindungslänge, Nachweise (Topf, Atom, Würfel), Unbestimmtheit, Level.
import { pruefeMusterloesung, pruefeVorhersage, istErklaer } from "../kern/kurs";
import { H_PLANCK } from "../kern/welle";
import { POTENZIALTOPF } from "./def";
import { KURS, TOPF_LEVEL } from "./kurs";
import * as P from "./physik";

type Fail = (where: string, message: string) => void;

export function runPotenzialtopfSelftest(fail: Fail) {
  const w = "Potenzialtopf-Kurs";
  const nah = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol * Math.abs(b);
  // gemessene Cyanin-Wellenlängen (6, 8, 10, 12 π-Elektronen) ergeben etwa 0,131 nm je Bindung
  if (!nah(P.bindungGemessen(), 0.131e-9, 0.01)) fail(w, `Bindungslänge ${P.bindungGemessen()}`);
  // der genaue Weg (jeden Farbstoff einzeln nach d auflösen, dann mitteln) gilt auch
  const einzeln = P.FARBSTOFFE.map((f) => P.bindungAusSteigung((P.literaturLambda(f)! * 1e-9) / P.kettenX(P.bindungsZahl(f))));
  if (!nah(einzeln.reduce((a, b) => a + b, 0) / einzeln.length, P.bindungGemessen(), 0.02)) fail(w, `Bindungslänge einzeln ${einzeln.join()}`);
  for (const f of P.FARBSTOFFE) {
    const peak = P.literaturLambda(f)!;
    for (const d of [-20, 20]) if (!(P.extinktion(f, peak) > P.extinktion(f, peak + d))) fail(w, `Farbstoff ${f}: Maximum falsch`);
    if (!POTENZIALTOPF.messen(POTENZIALTOPF.normalisiere({ versuch: 2, farbstoff: f, lamP: peak + 8 })).ok) fail(w, `Farbstoff ${f}: eigener Messwert nahe am Maximum gilt nicht`);
    if (POTENZIALTOPF.messen(POTENZIALTOPF.normalisiere({ versuch: 2, farbstoff: f, lamP: peak < 450 ? peak + 100 : peak - 100 })).ok) fail(w, `Farbstoff ${f}: Stelle ohne Absorption gilt`);
  }
  // Nachweise: Zustand 2 hat in der Mitte fast keine, bei L/4 viele
  const h = P.nachweisKlassen(2, 3000, 20);
  if (!(h[9]! + h[10]! < (h[4]! + h[5]!) / 4)) fail(w, `Nachweise n = 2 ohne Lücke in der Mitte: ${h.join()}`);
  // Atom: mittlerer Abstand 1,5 / 6 / 5 Bohr-Radien; 2p dort, wo z groß ist
  const soll = [1.5, 6, 5];
  soll.forEach((r, o) => {
    let s = 0, z2 = 0, x2 = 0;
    for (let i = 0; i < 3000; i++) { const [x, y, z] = P.atomPunkt(o, i); s += Math.hypot(x, y, z); z2 += z * z; x2 += x * x; }
    if (!nah(s / 3000, r, 0.04)) fail(w, `mittlerer Abstand Orbital ${o}: ${s / 3000}`);
    if (o === 2 && !(z2 > 2 * x2)) fail(w, "2p-Keule nicht entlang z");
  });
  // Unbestimmtheit: Produkt über h/(4π)
  for (const n of [1, 2, 3]) if (!(P.deltaX(n, 1e-9) * P.deltaP(n, 1e-9) >= H_PLANCK / (4 * Math.PI))) fail(w, `Unbestimmtheit n = ${n}`);
  if (!nah(P.energieWuerfel({ nx: 1, ny: 1, nz: 1 }, 0.8e-9), 3 * 0.5876, 0.002)) fail(w, "Energie im Würfel nicht in eV");
  if (P.gleicheEnergie(6).length !== 3 || P.gleicheEnergie(3).length !== 1) fail(w, "Entartung im Würfel");
  // Level: Musterlösung löst, falsche Vorhersage-Begründung nicht
  for (const l of TOPF_LEVEL) {
    const p = pruefeMusterloesung(l, POTENZIALTOPF);
    if (!p.ok) fail(w, `${l.id}: ${p.meldung}`);
    if (l.ziel.typ === "vorhersage") {
      const z = l.ziel, m = l.musterloesung;
      const zs = POTENZIALTOPF.normalisiere({ ...POTENZIALTOPF.start, ...l.setup.start, ...m.zustand });
      if (pruefeVorhersage(l, POTENZIALTOPF, { zustand: zs, wahl: z.vorhersage.richtig, begruendung: (z.begruendung.richtig + 1) % z.begruendung.optionen.length }).ok) fail(w, `${l.id}: falsche Begründung gilt`);
      if (pruefeVorhersage(l, POTENZIALTOPF, { zustand: POTENZIALTOPF.normalisiere({ ...POTENZIALTOPF.start, ...l.setup.start }), wahl: z.vorhersage.richtig, begruendung: z.begruendung.richtig }).ok) fail(w, `${l.id}: ohne Ausprobieren geschafft`);
    }
  }
  // alle Level des Kurses stehen in TOPF_LEVEL
  for (const k of KURS.kapitel) for (const l of k.level) if (!istErklaer(l) && !TOPF_LEVEL.includes(l)) fail(w, `${l.id} fehlt in der Level-Liste`);
}
