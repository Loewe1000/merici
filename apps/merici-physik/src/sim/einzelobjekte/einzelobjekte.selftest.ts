// Selbsttest der neuen Teile des Kurses „einzelne Quantenobjekte“: Materiewellen (Neutronen, Moleküle), Einzelspalt, Messunsicherheit, Koinzidenz
// und die Messaufträge mit mehreren Zufallsdurchläufen.
import { auswerten, leereTabelle, uebernehmen } from "../kern/messtabelle";
import { levelStart, pruefeMusterloesung } from "../kern/kurs";
import type { SimZustand } from "../kern/typen";
import { H_PLANCK } from "../kern/welle";
import { EINZELOBJEKTE as DEF } from "./def";
import { EINZEL_LEVEL } from "./kurs";
import { K, Trefferliste, abstandAusTreffern, aufbau, histogrammSaeulen, normalisiere as N, streifenAbstand, unsicherheit, zaehlung, type EinzelZustand } from "./physik";

type Fail = (where: string, message: string) => void;
const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);
const W = "Einzelobjekte";

export function runEinzelobjekteSelftest(fail: Fail) {
  // Materiewellen: λ = h/(m·v), Abstand aus Treffern trifft die Rechnung bei allen Quellen und Geschwindigkeiten
  for (const quelle of [2, 3, 4]) for (const v of [100, 150, 250]) {
    const z = N({ quelle, v });
    if (rel(aufbau(z).lam, H_PLANCK / ((quelle === 2 ? K.neutron.masse : quelle === 3 ? K.molekuel.masseC60 : K.molekuel.masseX) * v)) > 1e-12) fail(W, `λ bei Quelle ${quelle}`);
    const L = new Trefferliste(z, histogrammSaeulen(z));
    L.add(8000);
    const d = abstandAusTreffern(z, L);
    if (!d.ok || rel(d.d, streifenAbstand(z)) > 0.05) fail(W, `Abstand aus Treffern, Quelle ${quelle}, v = ${v}: ${JSON.stringify(d)} statt ${streifenAbstand(z)}`);
  }
  // Unsicherheit: positiv und kleiner mit mehr Treffern (Mittel über mehrere Durchläufe)
  const mittel = (n: number) => {
    let s = 0;
    for (let lauf = 1; lauf <= 8; lauf++) { const z = N({ quelle: 4, v: 150, lauf }); const L = new Trefferliste(z, histogrammSaeulen(z)); L.add(n); s += unsicherheit(z, L) / streifenAbstand(z); }
    return s / 8;
  };
  const wenig = mittel(1500), viel = mittel(15000);
  if (!(viel > 0 && viel < wenig && viel < 0.02)) fail(W, `Unsicherheit: ${wenig} bei 1500, ${viel} bei 15000 Treffern`);
  // Messauftrag Masse und Unbestimmtheit: mit verschiedenen Zufallsdurchläufen und allen Geschwindigkeiten innerhalb der Toleranz
  for (const id of ["einzel-7-masse", "einzel-9-unschaerfe"]) {
    const l = EINZEL_LEVEL.find((x) => x.id === id)!;
    if (l.ziel.typ !== "ergebnis") continue;
    const p = pruefeMusterloesung(l, DEF);
    if (!p.ok) fail(W, `${id}: Musterlösung ${p.meldung}`);
    for (let lauf = 1; lauf <= 6; lauf++) {
      let tab = leereTabelle();
      for (const m of l.musterloesung.messreihe!) {
        const r = uebernehmen(DEF, DEF.normalisiere({ ...levelStart(DEF, l), ...m, lauf, ablesen: 0 }) as SimZustand, tab);
        if (r.fehler) fail(W, `${id}: ${r.fehler}`);
        tab = r.tabelle;
      }
      const e = auswerten(DEF.auswertungen.find((a) => a.id === (l.ziel as { auswertung: string }).auswertung)!, tab);
      if ("fehler" in e.ergebnis || rel(e.ergebnis.wert, l.ziel.wert) > l.ziel.relTol / 2) fail(W, `${id}, Durchlauf ${lauf}: ${JSON.stringify(e.ergebnis)}`);
    }
  }
  // Ablesen: die Zeile entsteht ohne Messgröße, Toleranz ist positiv
  const m = DEF.messen(DEF.normalisiere({ quelle: 4, v: 150, ablesen: 1 }));
  if (!m.ok || !m.ablesen?.d || !(m.ablesen.d.tol > 0)) fail(W, "Messen mit Ablesen liefert keine Toleranz");
  // Koinzidenz: Laser etwa wie zufällig, Photonenpaare weit darunter, bei allen Fenstern und Messzeiten
  for (const tau of [5, 10, 50]) for (const lauf of [1, 7]) {
    const laser = zaehlung(N({ versuch: 1, kq: 0, tor: 100, tau, lauf } as Partial<EinzelZustand>));
    const paar = zaehlung(N({ versuch: 1, kq: 1, tor: 100, tau, lauf } as Partial<EinzelZustand>));
    if (rel(laser.AB, laser.zufall) > 0.15) fail(W, `Laser: ${laser.AB} gegen ${laser.zufall}`);
    if (!(paar.AB < 0.15 * paar.zufall)) fail(W, `Paare: ${paar.AB} gegen ${paar.zufall}`);
  }
  // Ein Spalt: kein Weg-Detektor und keine Doppelspaltstreifen; Messen mit Doppelspalt-Photonen bleibt gesperrt
  if (DEF.kennzahlen(DEF.normalisiere({ quelle: 0, spalt: 1, detektor: true })).kontrast !== 0) fail(W, "Einzelspalt: Kontrast");
  if (!uebernehmen(DEF, DEF.normalisiere({ quelle: 0 }), leereTabelle()).fehler) fail(W, "Photonen am Doppelspalt dürfen nicht messen");
}
