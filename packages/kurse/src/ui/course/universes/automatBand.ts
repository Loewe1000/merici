import * as THREE from "three";
import { Bau, FARBE, klemme, Q, schein } from "../welt";
import { maleText, type Kunst } from "./automatArt";
import { LEISTE } from "./automatRaum";

/**
 * Eingabeband: ein Papierband zwischen zwei Holzspulen, auf dem je Zeichen eine Karte klebt. Es läuft von rechts nach links durch den
 * Lesekopf aus Messing (x = 0). Gelesene Karten sind matt, die Karte im Lesekopf leuchtet. Band und Karten lehnen sich
 * zur Kamera zurück; sie liegen in einer Ebene quer zum Blick, deshalb sind alle Karten gleich breit.
 */
const SICHT = 3.3; // dahinter läuft das Band in die Spule
const KARTE = 0.86;
const HOEHE = 1.06;
const GELBLICHT = "#ffd35c";

export interface Band {
  /** Neues Wort aufspannen */
  lege(wort: string): void;
  /** `weit` Karten sind am Lesekopf angekommen (Karte `weit` − 1 liegt darin) */
  stelle(weit: number): void;
  /** Lesekopf drückt zu (0 bis 1) */
  drueck(k: number): void;
  /** Insgesamt gelaufene Strecke (treibt die Wandräder an) */
  readonly strecke: number;
}

export function baueBand(kunst: Kunst, wurzel: THREE.Group): Band {
  const alles = new THREE.Group();
  alles.position.set(0, LEISTE + 0.04, 1.72);
  alles.rotation.x = -0.3;
  wurzel.add(alles);
  const b = new Bau();
  // Pult: Brett mit Messingschienen
  b.quader(7.6, HOEHE + 0.3, 0.14, FARBE.holzDunkel, { p: [0, HOEHE / 2 + 0.05, -0.12] }, 0.05).quader(7.5, 0.09, 0.2, FARBE.messing, { p: [0, -0.02, 0.0] }, 0.03).quader(7.5, 0.07, 0.14, FARBE.messing, { p: [0, HOEHE + 0.1, -0.02] }, 0.03);
  for (const x of [-1, 1]) b.rohr(0.46, 0.46, 0.07, FARBE.holzHell, { p: [x * 3.74, -0.04, 0.06] }, 26).rohr(0.46, 0.46, 0.07, FARBE.holzHell, { p: [x * 3.74, HOEHE + 0.12, 0.06] }, 26).rohr(0.09, 0.09, 0.16, FARBE.messing, { p: [x * 3.74, HOEHE + 0.2, 0.06] }, 14);
  const pult = b.netz(kunst.mat);
  alles.add(pult);

  // Papierband mit Lochrand; das Muster wandert mit
  const streifen = kunst.tafel(1, HOEHE, (g, w, h) => {
    g.fillStyle = "#f4e3bd";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#e6cf9d";
    g.fillRect(0, 0, w, h * 0.13);
    g.fillRect(0, h * 0.87, w, h * 0.13);
    g.fillStyle = "#7b5532";
    for (let i = 0; i < 4; i++) for (const y of [0.065, 0.935]) { g.beginPath(); g.roundRect(w * (0.08 + i * 0.25), h * y - h * 0.03, w * 0.09, h * 0.06, h * 0.02); g.fill(); }
    g.strokeStyle = "rgba(151, 98, 58, .35)";
    g.lineWidth = h * 0.012;
    g.beginPath(); g.moveTo(w - 1, h * 0.16); g.lineTo(w - 1, h * 0.84); g.stroke();
  }).netz;
  streifen.geometry = kunst.teile(new THREE.PlaneGeometry(7, HOEHE));
  streifen.position.set(0, HOEHE / 2 + 0.02, -0.03);
  streifen.renderOrder = 0;
  const muster = streifen.material.map!;
  muster.wrapS = THREE.RepeatWrapping;
  muster.repeat.x = 7;
  streifen.material.transparent = false;
  alles.add(streifen);
  const spulen = [-1, 1].map((s) => {
    const r = new Bau().rohr(0.33, 0.33, HOEHE, "#f4e3bd", {}, 26);
    for (let i = 0; i < 3; i++) r.quader(0.03, HOEHE, 0.03, "#d8bd85", { p: [Math.sin((i * 2 * Math.PI) / 3) * 0.33, 0, Math.cos((i * 2 * Math.PI) / 3) * 0.33] }, 0);
    const m = r.netz(kunst.mat);
    m.position.set(s * 3.74, HOEHE / 2 + 0.03, 0.06);
    alles.add(m);
    return m;
  });

  // Karten: ein flacher Kasten, dessen Vorderseite das Zeichen trägt; Seiten nehmen die Farbe des Kartenrands
  const form = kunst.teile(new THREE.BoxGeometry(KARTE, KARTE, 0.07));
  const uv = form.attributes.uv;
  for (let i = 0; i < uv.count; i++) if (i < 16 || i >= 20) uv.setXY(i, 0.5, 0.06);
  type Lage = "wartet" | "liest" | "fertig";
  const GRUND: Record<Lage, [string, string, string]> = { wartet: ["#fffaf0", "#d9b98a", FARBE.tinteBlau], liest: ["#ffe08a", "#e2912a", "#7a2c14"], fertig: ["#d9c7a6", "#bfa67c", "#85704f"] };
  const farben = new Map<string, THREE.MeshBasicMaterial>();
  const kartenbild = (z: string, lage: Lage) => {
    const k = z + lage;
    let m = farben.get(k);
    if (!m) {
      const [grund, rand, schrift] = GRUND[lage];
      const t = kunst.tafel(KARTE, KARTE, (g, w, h) => {
        g.fillStyle = grund;
        g.fillRect(0, 0, w, h);
        g.strokeStyle = rand;
        g.lineWidth = h * 0.05;
        g.strokeRect(h * 0.025, h * 0.025, w - h * 0.05, h - h * 0.05);
        maleText(g, z, 0, 0, w, h, { gewicht: 800, gross: 0.8, luft: 0.08, farbe: schrift });
      }).netz;
      m = kunst.teile(t.material);
      kunst.teile(m.map!);
      m.transparent = false;
      farben.set(k, m);
    }
    return m;
  };
  let karten: THREE.Group | null = null;
  let reihe: { m: THREE.Mesh; z: string }[] = [];

  const mehr = [-1, 1].map((s) => {
    const t = kunst.text("…", 0.4, 0.4, { grund: "#fff7e2", rand: FARBE.holz, gewicht: 800, gross: 0.9, rund: 0.5, luft: 0 }, [s * 3.74, HOEHE / 2, 0.44]);
    t.visible = false;
    alles.add(t);
    return t;
  });

  // Lesekopf: Messingrahmen, oben ein Gehäuse mit Zeiger, daran ein Schlauch zur Maschine
  const k = new Bau();
  const innen = KARTE / 2 + 0.06;
  for (const x of [-1, 1]) k.quader(0.1, HOEHE + 0.1, 0.16, FARBE.messing, { p: [x * (innen + 0.05), HOEHE / 2, 0] }, 0.04);
  k.quader(innen * 2 + 0.2, 0.1, 0.16, FARBE.messing, { p: [0, -0.02, 0] }, 0.04).quader(innen * 2 + 0.36, 0.26, 0.26, FARBE.rot, { p: [0, HOEHE + 0.1, 0] }, 0.07).quader(innen * 2 + 0.4, 0.06, 0.29, FARBE.messing, { p: [0, HOEHE + 0.21, 0] }, 0.02).platte([[-0.12, 0.05], [0.12, 0.05], [0, -0.09]], 0.05, FARBE.rot, { p: [0, HOEHE - 0.06, 0.08] });
  for (const x of [-1, 1]) k.kugel(0.04, "#fff0c0", { p: [x * (innen + 0.05), 0.08, 0.08] }, 8).kugel(0.04, "#fff0c0", { p: [x * (innen + 0.05), HOEHE - 0.14, 0.08] }, 8);
  const kopf = k.netz(kunst.mat);
  kopf.position.z = 0.12;
  alles.add(kopf);
  const glut = schein("#ffc24d", 0.95, 0);
  glut.position.set(0, HOEHE / 2, 0.1);
  alles.add(glut);
  const auge = kunst.lampe(0.075, [0, HOEHE + 0.1, 0.14]);
  kopf.add(auge);
  const schlauch = new Bau().schlauch([[0, LEISTE + 1.24, 1.5], [0, LEISTE + 1.5, 1.15], [0, 0.2, 0.75], [0, 0.12, 0.3]], 0.075, FARBE.dunkel).rohr(0.13, 0.13, 0.12, FARBE.messing, { p: [0, 0.12, 0.34], r: [Q, 0, 0] }, 14).netz(kunst.mat);
  wurzel.add(schlauch);

  let strecke = 0;
  let alt = 0;
  return {
    get strecke() { return strecke; },
    lege(wort) {
      kunst.frei(karten);
      karten = new THREE.Group();
      reihe = [...wort].map((z) => {
        const m = new THREE.Mesh(form, kartenbild(z, "wartet"));
        karten!.add(m);
        return { m, z };
      });
      alles.add(karten);
      this.stelle(0);
    },
    stelle(weit) {
      let [davor, danach, liest] = [false, false, false];
      reihe.forEach(({ m, z }, i) => {
        const x = i - weit + 1;
        const rand = Math.abs(x);
        m.visible = rand < SICHT;
        if (x <= -SICHT) davor = true;
        if (x >= SICHT) danach = true;
        if (!m.visible) return;
        const lage: Lage = rand < 0.5 ? "liest" : x < 0 ? "fertig" : "wartet";
        if (lage === "liest") liest = true;
        m.material = kartenbild(z, lage);
        m.position.set(x, HOEHE / 2 + 0.02, 0.03);
        m.scale.setScalar(klemme((SICHT - rand) / 0.4, 0.05, 1));
      });
      mehr[0].visible = davor;
      mehr[1].visible = danach;
      glut.material.opacity = liest ? 0.3 : 0;
      if (auge.userData.an !== liest) kunst.stelle(auge, GELBLICHT, (auge.userData.an = liest));
      strecke += Math.max(0, weit - alt);
      alt = weit;
      muster.offset.x = weit;
      spulen.forEach((s) => (s.rotation.y = -weit * 1.4));
    },
    drueck(k2) {
      kopf.position.z = 0.12 - 0.05 * k2;
      kopf.scale.setScalar(1 - 0.05 * k2);
    },
  };
}
