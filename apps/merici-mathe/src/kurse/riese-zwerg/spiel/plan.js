// Der Garten von oben, in dem geplant wird: Start, Lücken für die Bögen, Hindernisse, Ziel. Alle Hindernisse sind hier gleich groß gezeichnet.
import * as THREE from "three";
import { baueBand, baueBogen, baueKirsche, baueLoch, baueLuecke, baueMauer, baueTeich, baueZiel } from "./stationen.js";
import { netzAus } from "./natur.js";
import { wuerfel } from "../../spielwerk/zufall.js";
import { lies, wert } from "./regeln.js";

const ZELLE = 3.9;

export function bauePlan(r, w, wichtel) {
  const gruppe = new THREE.Group();
  w.szene.add(gruppe);
  let garten = null,
    spalten = 0,
    REIHE = 3.5, // Abstand der Reihen, hochkant mehr
    luecken = [],
    stationen = [],
    start = [0, 0],
    masse = null,
    gewaehlt = -1,
    gebaut = 0,
    folge = [];
  const boegen = [];

  function wieViele(n) {
    const f = r.frei();
    let best = 1,
      wie = 0;
    for (let c = 1; c <= n; c++) {
      if (c === 3 && n === 4) continue; // eine Station allein in der zweiten Reihe sieht verloren aus
      const z = Math.ceil(n / c),
        k = Math.min(f.b / (c * ZELLE + 2.2), f.h / (z * 2.5 + 1.5));
      if (k > wie || (c > best && k > wie * 0.86)) ((wie = k), (best = c));
    }
    return best;
  }
  function leere() {
    for (const k of [...gruppe.children]) if (!wichtel.some((x) => x.ding === k)) (k.isInstancedMesh && k.dispose(), w.entsorge(k));
    boegen.length = 0;
  }
  function baue(g) {
    garten = g;
    leere();
    const n = g.stationen.length;
    spalten = wieViele(n);
    const reihen = Math.ceil(n / spalten),
      f = r.frei();
    gebaut = f.h / f.b;
    REIHE = Math.max(3.85, Math.min(5.4, ((f.h / f.b) * (spalten * ZELLE + 2.2) - 1.9) / reihen / 0.652));
    const ort = (i) => {
      const z = Math.floor(i / spalten),
        s = i % spalten,
        hin = z % 2 === 0;
      return { x: ((hin ? s : spalten - 1 - s) - (spalten - 1) / 2) * ZELLE, z: (z - (reihen - 1) / 2) * REIHE, hin };
    };
    luecken = [];
    stationen = [];
    const weg = [];
    g.stationen.forEach(([art, a], i) => {
      const o = ort(i),
        v = o.hin ? 1 : -1,
        l = new THREE.Vector3(o.x - v * 1.0, 0, o.z),
        s = new THREE.Vector3(o.x + v * 0.85, 0, o.z);
      if (i === 0) ((start = [l.x - 1.75, l.z]), weg.push([start[0] - 14, l.z], [start[0], l.z]));
      weg.push([l.x, l.z], [s.x, s.z]);
      if (i < n - 1 && ort(i + 1).hin !== o.hin)
        weg.push([o.x + v * (ZELLE / 2 + 0.15), o.z + REIHE * 0.18], [o.x + v * (ZELLE / 2 + 0.15), o.z + REIHE * 0.82]);
      const leer = baueLuecke();
      leer.ding.position.copy(l);
      leer.ding.scale.setScalar(0.95);
      leer.ding.rotation.y = v * -0.6;
      gruppe.add(leer.ding);
      luecken.push({ ort: l, ...leer, v });
      const m = wert(lies(a));
      let ding, hoch;
      if (art === "mauer") [ding, hoch] = [baueMauer(m, 1.55), 1.4];
      else if (art === "loch") [ding, hoch] = [baueLoch(m, 1.5), 0.92];
      else if (art === "teich") [ding, hoch] = [baueTeich().ding, 0.66];
      else [ding, hoch] = [baueKirsche().ding, 1.05];
      ding.position.set(s.x - (art === "loch" ? v * 0.6 : 0), 0, s.z);
      ding.scale.set(hoch * v, hoch, hoch);
      gruppe.add(ding);
      stationen.push({
        ort: s,
        oben: new THREE.Vector3(
          s.x,
          art === "mauer" ? 1.5 : art === "loch" ? 1.5 : art === "teich" ? 0.95 : 1.62,
          s.z - (art === "teich" ? 0.5 : art === "loch" ? 0.3 : 0.15),
        ),
      });
    });
    const letzte = ort(n - 1),
      v = letzte.hin ? 1 : -1,
      zx = letzte.x + v * (ZELLE / 2 + 0.75);
    weg.push([zx, letzte.z], [zx + v * 14, letzte.z]);
    const ziel = baueZiel();
    ziel.position.set(zx, 0, letzte.z);
    if (v < 0) ziel.rotation.y *= -1;
    ziel.scale.setScalar(0.85);
    gruppe.add(ziel);
    gruppe.add(baueBand(weg, 0.52, 0xf0dcb0, 0.012), baueBand(weg, 0.6, 0xd9c48d, 0.007));
    // Wichtel am Start
    wichtel.forEach((x, i) => {
      if (!g.start[i]) return void (x.ding.visible = false);
      gruppe.add(x.ding);
      x.ding.visible = true;
      x.ding.position.set(start[0] - i * 0.62, 0.012, start[1] + i * 0.22);
      x.ding.rotation.set(0, 0.5, 0);
      x.ding.scale.setScalar(i ? 0.95 : 1.3);
      x.pose = {};
      x.miene("froh");
    });
    const B = (spalten * ZELLE) / 2,
      T = (reihen * REIHE) / 2,
      links = Math.min(-B, start[0] - (g.start[1] ? 1.05 : 0.5)),
      rechts = Math.max(B, zx + 0.3);
    masse = { min: [links, 0, -T + REIHE / 2 - 0.3], max: [rechts, 1.55, T - REIHE / 2 + 1] };
    pflanze(weg, B, T);
    setze(folge);
    markiere(gewaehlt);
  }
  /** Blumen und Büsche abseits des Wegs, damit hinter Zahlen Ruhe ist */
  function pflanze(weg, B, T) {
    const z = wuerfel(garten.stationen.length * 31 + spalten),
      fern = (x, y, d) =>
        weg.every(([a, b], i) => !i || abstand(x, y, weg[i - 1], [a, b]) > d) &&
        stationen.every((s) => Math.hypot(s.ort.x - x, s.ort.z - 0.4 - y) > d * 1.25);
    for (const [art, n, von, bis, d] of [
      ["gras", 90, 0.14, 0.26, 0.85],
      ["gaensebluemchen", 26, 0.2, 0.32, 0.95],
      ["tulpe", 12, 0.35, 0.5, 1.15],
      ["pilz", 7, 0.25, 0.42, 1.15],
      ["stein", 9, 0.14, 0.26, 0.95],
    ]) {
      const orte = [];
      for (let i = 0; i < n * 4 && orte.length < n; i++) {
        const x = (z.zahl() * 2 - 1) * (B + 6),
          y = (z.zahl() * 2 - 1) * (T + 3);
        if (fern(x, y, d)) orte.push([x, 0, y, von + z.zahl() * (bis - von)]);
      }
      gruppe.add(schatten(netzAus(art, orte)));
    }
    // Beete am vorderen Rand, sonst liegt dort nur leere Wiese
    for (const [art, n, von, bis] of [
      ["tulpe", 34, 0.4, 0.62],
      ["glockenblume", 22, 0.4, 0.6],
      ["gaensebluemchen", 24, 0.25, 0.36],
      ["pilz", 5, 0.35, 0.55],
    ]) {
      const orte = [];
      for (let i = 0; i < n; i++) {
        const beet = i % 5;
        orte.push([
          (beet - 2) * (B * 0.62 + 0.6) + (z.zahl() + z.zahl() - 1) * 1.5,
          0,
          T + 0.55 + (beet % 2) * 0.6 + z.zahl() * 1.6,
          von + z.zahl() * (bis - von),
        ]);
      }
      gruppe.add(schatten(netzAus(art, orte)));
    }
    for (const [art, n, von, bis] of [
      ["busch", 26, 0.9, 1.5],
      ["baum", 16, 2.2, 3.2],
      ["tanne", 9, 2.4, 3.4],
    ]) {
      const orte = [];
      for (let i = 0; i < n; i++)
        orte.push([
          (z.zahl() * 2 - 1) * (B + 11),
          0,
          -T - (art === "busch" ? 1 : 2.2) - z.zahl() * (art === "busch" ? 2.2 : 7),
          von + z.zahl() * (bis - von),
        ]);
      gruppe.add(schatten(netzAus(art, orte)));
    }
  }
  const schatten = (n) => ((n.castShadow = true), n);

  /** folge: Bogen je Lücke oder null */
  function setze(neu, pop = -1) {
    folge = [...neu];
    luecken.forEach((l, i) => {
      if (folge[i] && !boegen[i]) {
        const b = baueBogen();
        b.ding.position.copy(l.ort);
        b.ding.rotation.y = l.v * -0.6;
        b.ding.scale.setScalar(0.95);
        gruppe.add(b.ding);
        boegen[i] = b;
        if (i === pop) {
          b.ding.scale.set(0.95, 0.01, 0.95);
          void w.fahre(b.ding, { gross: 0.95 }, 0.35, (t) => (t >= 1 ? 1 : 1 - 2 ** (-9 * t) * Math.cos(t * 13)));
        }
      } else if (!folge[i] && boegen[i]) {
        w.entsorge(boegen[i].ding);
        boegen[i] = null;
      }
      l.kreis.visible = !folge[i];
    });
  }
  function markiere(i) {
    gewaehlt = i;
    luecken.forEach((l, k) => {
      l.kreis.material.opacity = k === i ? 1 : 0.35;
      l.kreis.scale.setScalar(k === i ? 1.12 : 0.9);
    });
  }
  const p = {
    gruppe,
    baue(g, f, i) {
      folge = f;
      gewaehlt = i;
      baue(g);
    },
    setze,
    markiere,
    leere,
    /** Drehen des Geräts: andere Zahl von Reihen? */
    passe() {
      if (!garten || !gruppe.visible) return;
      const f = r.frei(),
        form = f.h / f.b;
      if (wieViele(garten.stationen.length) === spalten && Math.abs(form - gebaut) < 0.12) return;
      baue(garten);
      void p.zeige();
    },
    zeige(dauer = 0) {
      const quer = r.frei().b > 700;
      return w.zeige({ ...masse, richtung: [0, 0.86, 1], rand: quer ? [34, 26, 18, 26] : [26, 8, 16, 8] }, dauer);
    },
    /** Kamera zum Wichtel, bevor er losläuft */
    naeher: (dauer) =>
      w.zeige({ min: [start[0] - 0.9, 0, start[1] - 0.3], max: [start[0] + 1.1, 1.5, start[1] + 0.3], richtung: [-0.2, 0.4, 1], rand: 10 }, dauer),
    lueckeOrt: (i) => luecken[i].ort.clone().setY(0.62),
    /** Schild des großen Wichtels über dem Hut, das des kleinen vor den Füßen */
    kopfOrt: (i) =>
      i
        ? new THREE.Vector3(start[0] - 0.75, 0, start[1] + 1)
        : new THREE.Vector3(0, 1.1, 0).applyMatrix4((wichtel[i].ding.updateWorldMatrix(true, false), wichtel[i].ding.matrixWorld)),
    stationOrt: (i) => stationen[i].oben,
    /** Plätze für die Rechnung: vor dem Weg zwischen Bogen und Hindernis, sonst weiter zum Hindernis oder zum Bogen hin */
    rechnungOrte(i) {
      const l = luecken[i].ort,
        x = stationen[i].ort.x,
        eng = reihenZahl() > 1;
      return [0.5, 0.75, 1, 1.25, 0.2, 0, -0.25].flatMap((k) =>
        (eng ? [0.92, 0.8, 1.05, 0.62] : [1.05]).map((z) => new THREE.Vector3(l.x * (1 - k) + x * k, 0, l.z + z)),
      );
    },
    /** Rechteck der Lücke auf dem Schirm */
    flaeche(i) {
      const m = w.schirm(luecken[i].ort.clone().setY(0.75)),
        s = Math.max(48, w.massstab(luecken[i].ort.toArray()) * 1.7);
      return { x: m.x - s / 2, y: m.y - s / 2, b: s, h: s };
    },
    stationFlaeche(i) {
      const m = w.schirm(stationen[i].ort.clone().setY(0.95)),
        s = w.massstab(stationen[i].ort.toArray()) * 2.5;
      return { x: m.x - s / 2, y: m.y - s / 2, b: s, h: s };
    },
    /** Lücke unter dem Punkt (Pixel der Bühne) oder -1 */
    lueckeBei(x, y, weit = 1) {
      let best = -1,
        wie = 1e9;
      luecken.forEach((_, i) => {
        const f = p.flaeche(i),
          d = Math.hypot(x - f.x - f.b / 2, y - f.y - f.h / 2);
        if (d < f.b * 0.62 * weit && d < wie) ((wie = d), (best = i));
      });
      return best;
    },
  };
  const reihenZahl = () => Math.ceil(garten.stationen.length / spalten);
  return p;
}
function abstand(x, y, [ax, ay], [bx, by]) {
  const l = (bx - ax) ** 2 + (by - ay) ** 2,
    t = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)) : 0;
  return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
}
