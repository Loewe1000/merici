// Beispiel-Szene (Vorlage für Spiele): Gitterpunkte antippen, Kugel fliegt im Bogen hin, Funken, Würfel wächst.
import { Box3, Group, Vector3 } from "three";
import { achsen, antippbar, boden, bogenflug, funken, gitter, gitterpunkte, kanten, kugel, leeren, mathe, quader, text, type SzeneAufbau } from "./drei";

export interface BeispielDaten {
  /** angetippte Punkte (x1, x2) in Reihenfolge */
  zuege: [number, number][];
}

const aufbau: SzeneAufbau<BeispielDaten> = (b) => {
  const f = b.farben;
  const punkte = [];
  for (let x1 = 1; x1 <= 4; x1++) for (let x2 = 1; x2 <= 5; x2++) punkte.push(mathe(x1, x2, 0));
  const tuerme = new Group();
  const ball = kugel(0.22, f.orange);
  ball.visible = false;
  b.inhalt.add(
    boden(14, 14),
    gitter([0, 5], [0, 4], { farbe: f.leise }),
    achsen({ bis: [4, 5, 3], farbe: f.tinte }),
    gitterpunkte(punkte, { farbe: f.blau, wert: (p) => ({ x1: p.z, x2: p.x }) }),
    tuerme,
    ball,
  );
  b.einpassen(new Box3(new Vector3(-0.5, 0, -0.5), new Vector3(6, 3.6, 5)), { blick: [0.55, 0.75, 1] });

  return (daten, vorher) => {
    b.abbrechen();
    leeren(tuerme);
    ball.visible = false;
    const hoch = new Map<string, number>();
    const neu = vorher !== undefined && daten.zuege.length > vorher.zuege.length;
    daten.zuege.forEach(([x1, x2], i) => {
      const n = hoch.get(`${x1},${x2}`) ?? 0;
      hoch.set(`${x1},${x2}`, n + 1);
      const w = kanten(quader(0.6, 0.6, 0.6, f.akzent), f.tinte);
      w.position.copy(mathe(x1, x2, 0.3 + n * 0.6));
      antippbar(w, { x1, x2 });
      tuerme.add(w);
      const schild = text(`(${x1}|${x2})`, mathe(x1, x2, 0.95 + n * 0.6), { grund: f.flaeche, farbe: f.tinte, px: 16 });
      if (i === daten.zuege.length - 1) tuerme.add(schild);
      if (neu && i === daten.zuege.length - 1) {
        const ziel = w.position.clone();
        w.visible = schild.visible = false;
        ball.visible = true;
        void bogenflug(b, ball, mathe(4.5, 0, 1), ziel).then((ok) => {
          if (!ok) return;
          ball.visible = false;
          w.visible = schild.visible = true;
          void funken(b, ziel);
        });
      }
    });
  };
};

export default aufbau;
