// Die Uhrwerkhalle: Ziegelwand mit Tür, Tafel mit Gitter, Lineale, Masten, Schienen, Fenster und Uhr. Feste Dinge ohne Ablauf.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { leinwand } from "../../spielwerk/welt.js";
import { FARBE, radForm } from "./figuren.js";

export const BODEN = -1.78, // Hallenboden
  LAGER = -1.3, // Höhe der Schiene, an der die nächsten Roboter warten
  MAST = -0.58, // hier steigen sie auf
  OBEN = 6.62, // Deckenträger, Unterkante
  LINKS = 1.98, // Rand der Bühne links und rechts neben den Achsen
  RECHTS = 1.9,
  WAND = -1,
  TAFEL = -0.92,
  BOGEN = 0.45; // Halbmesser der Kurve zur Tür
export const SCHIENE = [0xff6f42, 0x58b4ee], // Farben der einstellbaren Schienen, im Bedienfeld dunkler
  FEST = 0xa9b3b0;
const T = THREE,
  GUSS = new THREE.MeshStandardMaterial({ color: 0x6a4a34, roughness: 0.6, metalness: 0.3 });
const schlicht = (farbe, mehr) => new T.MeshStandardMaterial({ color: farbe, roughness: 0.85, ...mehr });

function ziegel() {
  const bild = leinwand(512, 512, (g, B, H) => {
    g.fillStyle = "#5c3329";
    g.fillRect(0, 0, B, H);
    const farben = ["#7d4637", "#784233", "#834b3b", "#743f31", "#804839", "#7a4435"];
    let s = 5;
    const z = () => (s = (s * 16807) % 2147483647) / 2147483647,
      h = H / 8,
      b = B / 4;
    for (let y = 0; y < 8; y++)
      for (let x = -1; x < 4; x++) {
        const f = farben[Math.floor(z() * 6)],
          q = (x + (y % 2) / 2) * b;
        for (const v of [0, B]) {
          g.fillStyle = f;
          g.fillRect(q + 3 + (q < 0 ? v : 0), y * h + 3, b - 6, h - 6);
          g.fillStyle = "#ffffff0c";
          g.fillRect(q + 3 + (q < 0 ? v : 0), y * h + 3, b - 6, 5);
        }
      }
  });
  bild.wrapS = bild.wrapT = T.RepeatWrapping;
  bild.repeat.set(1 / 2.4, 1 / 2.4);
  return bild;
}
/** Bogenform: Rechteck mit rundem Kopf, Mitte unten */
function bogen(b, h, form = new T.Shape()) {
  form.moveTo(-b, 0);
  form.lineTo(b, 0);
  form.lineTo(b, h - b);
  form.absarc(0, h - b, b, 0, Math.PI, false);
  form.lineTo(-b, 0);
  return form;
}
const glas = () =>
  leinwand(128, 256, (g, B, H) => {
    const v = g.createLinearGradient(0, 0, 0, H);
    v.addColorStop(0, "#fff0c2");
    v.addColorStop(0.6, "#ffd98c");
    v.addColorStop(1, "#f3b563");
    g.fillStyle = v;
    g.fillRect(0, 0, B, H);
  });

export function baueHalle() {
  const mauer = schlicht(0xffffff, { map: ziegel() }),
    fensterglas = new T.MeshBasicMaterial({ map: glas(), toneMapped: false });
  const immer = new T.Group();
  // Boden aus dunklen Dielen
  const dielen = leinwand(256, 256, (g, B, H) => {
    g.fillStyle = "#5d4030";
    g.fillRect(0, 0, B, H);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = ["#68493a", "#604333", "#6d4d3c", "#644636"][i];
      g.fillRect(0, i * 64 + 2, B, 60);
    }
  });
  dielen.wrapS = dielen.wrapT = T.RepeatWrapping;
  dielen.repeat.set(12, 2);
  const boden = new T.Mesh(new T.PlaneGeometry(60, 9), schlicht(0xffffff, { map: dielen }));
  boden.rotation.x = -Math.PI / 2;
  boden.position.set(6, BODEN, 3.4);
  boden.receiveShadow = true;
  const kante = new T.Mesh(new T.PlaneGeometry(60, 12), new T.MeshBasicMaterial({ color: 0x3a281f }));
  kante.position.set(6, BODEN - 6, 7.85);
  immer.add(boden, kante);
  const lager = new Bau();
  lager.kasten(1.5, 0.12, 0.1, FARBE.dunkelmessing, { p: [-1.3, LAGER, 0] });
  for (const x of [-1.95, -0.8]) lager.stange([x, BODEN, -0.05], [x, LAGER, -0.05], 0.05, FARBE.stahl, { n: 10 });
  // Rinne für den Fangwagen
  lager.kasten(40, 0.03, 0.07, FARBE.stahl, { p: [16, BODEN + 0.015, 1.27] }).kasten(40, 0.03, 0.07, FARBE.stahl, { p: [16, BODEN + 0.015, 0.63] });
  immer.add(lager.netz());

  // Uhr und Fenster oben (hochkant zu sehen), dazu blasse Räder
  const zeiger = [];
  function baueOben(mitte, breit) {
    const g = new T.Group(),
      b = new Bau(),
      R = 1.75;
    b.ring(R, 0.13, FARBE.dunkelmessing, { n: 60, m: 12 }).ring(R * 0.62, 0.03, FARBE.dunkel, { n: 50 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      b.kasten(i % 3 ? 0.07 : 0.13, 0.34, 0.05, FARBE.dunkel, { p: [Math.sin(a) * R * 0.8, Math.cos(a) * R * 0.8, 0], r: [0, 0, -a] });
    }
    b.kugel(0.13, FARBE.messing, { p: [0, 0, 0.14] });
    const scheibe = new T.Mesh(new T.CircleGeometry(R, 60), new T.MeshBasicMaterial({ color: 0xffe3a6, toneMapped: false }));
    scheibe.position.z = -0.05;
    const uhr = new T.Group();
    zeiger.length = 0;
    for (const [l, d] of [
      [1.3, 0.09],
      [0.85, 0.13],
    ]) {
      const z = new Bau();
      z.kasten(d, l, 0.05, FARBE.dunkel, { p: [0, l / 2 - 0.18, 0] });
      const m = z.netz();
      m.position.z = 0.06 + zeiger.length * 0.05;
      zeiger.push(m);
      uhr.add(m);
    }
    uhr.add(scheibe, b.netz());
    uhr.position.set(mitte, 10, WAND + 0.12);
    g.add(uhr);
    for (const [x, y, h] of [
      [mitte - 4.1, 8.1, 3.6],
      [mitte + 4.1, 8.1, 3.6],
      [-4.2, 1, 5],
      [breit + 4.6, 1, 5],
      [-7.4, 1, 5],
      [breit + 7.8, 1, 5],
    ]) {
      const f = new T.Mesh(new T.ShapeGeometry(bogen(1, h), 24), fensterglas),
        r = new Bau();
      const uv = f.geometry.attributes.uv,
        p = f.geometry.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 2 + 0.5, p.getY(i) / h);
      f.position.set(x, y, WAND + 0.02);
      for (const s of [-1, 0, 1]) r.kasten(s ? 0.14 : 0.07, h - (s ? 1 : 0), 0.12, 0x5a3a2c, { p: [s, (h - (s ? 1 : 0)) / 2, 0] });
      for (let y = 0.02; y < h - 0.8; y += 0.85) r.kasten(2, y < 0.1 ? 0.16 : 0.06, 0.1, 0x5a3a2c, { p: [0, y, 0] });
      r.ring(1, 0.07, 0x5a3a2c, { bogen: Math.PI, p: [0, h - 1, 0], n: 30 });
      const n = r.netz();
      n.position.set(x, y, WAND + 0.06);
      g.add(f, n);
    }
    return g;
  }

  /** Alles, was von der Lage abhängt. X: Zeit → Weltkoordinate, zahl: Schriftgröße der Lineale in Einheiten, jede: nur jede n-te Zeitangabe */
  function baueFeld(lage, X, zahl, jede) {
    const g = new T.Group(),
      ende = X(lage.T),
      tuerX = ende + 0.3 + BOGEN + 0.4,
      tafel = new T.Group(),
      H = 6;
    // Wand mit Türöffnung
    const w = new T.Shape(),
      loch = bogen(0.47, 1.24, new T.Path());
    w.moveTo(-18, BODEN - 1)
      .lineTo(ende + 18, BODEN - 1)
      .lineTo(ende + 18, 16)
      .lineTo(-18, 16)
      .lineTo(-18, BODEN - 1);
    w.holes.push(new T.Path(loch.getPoints(20).map((p) => new T.Vector2(p.x + tuerX, p.y + lage.tuer - 0.6))));
    const wand = new T.Mesh(new T.ExtrudeGeometry(w, { depth: 0.3, bevelEnabled: false }), mauer);
    wand.position.z = WAND - 0.3;
    wand.receiveShadow = true;
    g.add(wand);
    // Raum hinter der Tür und Rahmen
    const raum = new T.Mesh(new T.PlaneGeometry(4.5, 3), new T.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false }));
    raum.position.set(tuerX, lage.tuer, WAND - 2.2);
    const t = new Bau(),
      y0 = lage.tuer - 0.6;
    t.kasten(3, 0.06, 2, 0x8a5a34, { p: [tuerX, y0 - 0.03, WAND - 1.32] });
    for (const s of [-1, 1]) t.kasten(0.09, 0.77, 0.14, FARBE.messing, { p: [tuerX + s * 0.5, y0 + 0.385, WAND + 0.05] });
    t.ring(0.5, 0.05, FARBE.messing, { bogen: Math.PI, p: [tuerX, y0 + 0.77, WAND + 0.05], n: 30, s: [1, 1, 1.4] });
    t.kasten(1.2, 0.08, 0.3, FARBE.dunkelmessing, { p: [tuerX, y0 - 0.04, WAND + 0.12] });
    // Schiene um die Kurve in die Tür
    t.kasten(0.28, 0.14, 0.13, FARBE.messing, { p: [ende + 0.18, lage.tuer, 0] });
    t.dazu(kurve(), FARBE.messing, { p: [ende + 0.32, lage.tuer, -BOGEN] });
    t.kasten(0.13, 0.14, 1.75, FARBE.messing, { p: [ende + 0.32 + BOGEN, lage.tuer, -BOGEN - 0.875] });
    g.add(raum, t.netz());
    const lampe = new T.Mesh(
      new T.SphereGeometry(0.1, 18, 12),
      new T.MeshStandardMaterial({ color: 0xd8533a, emissive: 0xd8533a, emissiveIntensity: 0.6, roughness: 0.3 }),
    );
    lampe.position.set(tuerX, lage.tuer + 0.86, WAND + 0.12);
    g.add(lampe);

    // Tafel mit Gitter
    const b = new Bau(),
      M = ende / 2,
      rahmen = 0.11;
    b.kasten(ende + 0.5, H + 0.5, 0.05, 0x24493f, { p: [M, H / 2 + 0.03, TAFEL - 0.03], oben: 0x2b5549 });
    for (const y of [-0.22 - rahmen / 2 + 0.03, H + 0.28 + rahmen / 2])
      b.kasten(ende + 0.72, rahmen, 0.14, FARBE.dunkelmessing, { p: [M, y, TAFEL] });
    for (const x of [-0.31, ende + 0.31]) b.kasten(rahmen, H + 0.6, 0.14, FARBE.dunkelmessing, { p: [x, H / 2 + 0.03, TAFEL] });
    for (let t = 0; t <= lage.T; t++) b.kasten(t ? 0.018 : 0.03, H, 0.006, t ? 0x4c7466 : 0xcfd8c2, { p: [X(t), H / 2, TAFEL + 0.004] });
    for (let h = 0; h <= H; h++) b.kasten(ende, h ? 0.018 : 0.03, 0.006, h ? 0x4c7466 : 0xcfd8c2, { p: [M, h, TAFEL + 0.0065] });
    tafel.add(b.netz({ schatten: false }));
    // Lineale aus Emaille
    const lineal = (b, h, tu) => {
      const px = 150,
        m = new T.Mesh(
          new T.PlaneGeometry(b, h),
          new T.MeshStandardMaterial({
            roughness: 0.55,
            map: leinwand(Math.round(b * px), Math.round(h * px), (c) => {
              c.fillStyle = "#f8eed6";
              c.fillRect(0, 0, b * px, h * px);
              c.fillStyle = c.strokeStyle = "#2b2a24";
              c.textAlign = "center";
              c.textBaseline = "middle";
              c.lineWidth = 0.014 * px;
              tu(c, px, (t, x, y) => (c.fillText(t, x, y), c.strokeText(t, x, y))); // etwas kräftiger, sonst wirken die dünnen Striche klein blass
            }),
          }),
        );
      m.receiveShadow = true;
      return m;
    };
    const lb = ende + 0.95,
      unten = lineal(lb, 0.52, (c, px, schreib) => {
        const x = (t) => (X(t) + 0.32) * px;
        for (let t = 0; t <= lage.T; t++) c.fillRect(x(t) - 2.5, 0, 5, (t % jede ? 0.08 : 0.13) * px);
        c.font = `${zahl * px}px Mathe`;
        for (let t = 0; t <= lage.T; t += jede) schreib(String(t), x(t), 0.34 * px);
        c.font = `italic ${zahl * px}px Mathe`;
        c.textAlign = "right";
        schreib("t", (lb - 0.08) * px, 0.34 * px);
      });
    unten.position.set(-0.32 + lb / 2, -0.58, TAFEL + 0.1);
    const hb = 0.62,
      seite = lineal(hb, H + 0.75, (c, px, schreib) => {
        const y = (h) => (H + 0.45 - h) * px;
        for (let h = 0; h <= H; h++) c.fillRect((hb - 0.13) * px, y(h) - 2.5, 0.13 * px, 5);
        c.font = `${zahl * px}px Mathe`;
        for (let h = 0; h <= H; h++) schreib(String(h), 0.27 * px, y(h) + 1);
        c.font = `italic ${zahl * px}px Mathe`;
        schreib("h", 0.27 * px, 0.17 * px);
      });
    seite.position.set(-1.22, H / 2 + 0.075, TAFEL + 0.1);
    const lr = new Bau();
    lr.kasten(lb + 0.06, 0.58, 0.05, FARBE.dunkelmessing, { p: [-0.32 + lb / 2, -0.58, TAFEL + 0.06] });
    lr.kasten(hb + 0.06, H + 0.81, 0.05, FARBE.dunkelmessing, { p: [-1.22, H / 2 + 0.075, TAFEL + 0.06] });
    tafel.add(lr.netz(), unten, seite);
    g.add(tafel);
    // Getriebe unter der Tafel, läuft während der Fahrt
    const getriebe = [],
      form = radForm(0.47, 0.06, 14);
    for (let i = 0, x = 1.1; x < ende + 0.6; i++, x += 0.86) {
      const m = new T.Mesh(form, GUSS);
      m.position.set(x, -1.24 + (i % 2 ? 0.12 : -0.08), WAND + 0.045);
      m.userData.sinn = i % 2 ? -1 : 1;
      m.castShadow = m.receiveShadow = true;
      g.add(m);
      getriebe.push(m);
    }

    // Deckenträger, Masten, Umlenkrollen
    const d = new Bau();
    d.kasten(ende + 2.6, 0.24, 0.5, 0x4a5257, { p: [M - 0.1, OBEN + 0.12, -0.2], oben: 0x646e73 });
    d.kasten(ende + 2.7, 0.05, 0.62, 0x39403f, { p: [M - 0.1, OBEN, -0.2] }).kasten(ende + 2.7, 0.05, 0.62, 0x39403f, {
      p: [M - 0.1, OBEN + 0.25, -0.2],
    });
    for (let x = -1; x < ende + 1; x += 0.7) d.kugel(0.03, FARBE.messing, { p: [x, OBEN + 0.12, 0.06], n: 8, m: 6 });
    const masten = [MAST],
      rollen = [];
    lage.schienen.forEach((s, i) => masten.push(X(s.bis) - 0.2, ...(i + 1 < lage.schienen.length ? [X(s.bis) + 0.2] : [])));
    masten.forEach((x, i) => {
      const unten = i ? -0.2 : BODEN;
      d.rolle(0.07, 0.07, OBEN - unten, 0x8b979b, { p: [x, (OBEN + unten) / 2, -0.24], n: 14 });
      for (let y = unten + 0.15; y < OBEN - 0.2; y += 0.2) d.kasten(0.17, 0.05, 0.05, 0x707c80, { p: [x, y, -0.17] });
      if (i) d.kasten(0.3, 0.12, 0.3, FARBE.dunkelmessing, { p: [x, -0.24, -0.3] });
      const q = new Bau();
      q.rolle(0.17, 0.17, 0.07, FARBE.messing, { r: [Math.PI / 2, 0, 0], n: 24 }).rolle(0.05, 0.05, 0.12, FARBE.dunkel, {
        r: [Math.PI / 2, 0, 0],
        n: 10,
      });
      for (let k = 0; k < 5; k++) q.kugel(0.028, FARBE.dunkel, { p: [Math.cos(k * 1.2566) * 0.11, Math.sin(k * 1.2566) * 0.11, 0.035], n: 8, m: 6 });
      const m = q.netz();
      m.position.set(x, OBEN - 0.06, 0.03);
      g.add(m);
      rollen.push(m);
    });
    g.add(d.netz());
    const schienen = lage.schienen.map((s, i) => {
      const frei = Object.keys(s.fest).length < 4,
        farbe = frei ? SCHIENE[lage.schienen.length > 1 ? i : 0] : FEST,
        a = i ? X(s.von) + 0.03 : MAST - 0.12,
        e = X(s.bis) - 0.03;
      const q = new Bau(),
        l = e - a;
      q.kasten(l, 0.1, 0.12, farbe, { p: [a + l / 2, 0, 0] });
      for (const y of [-0.058, 0.058]) q.kasten(l, 0.022, 0.17, FARBE.creme, { p: [a + l / 2, y, 0] });
      for (const x of [a + 0.02, e - 0.02]) q.kasten(0.05, 0.19, 0.2, FARBE.messing, { p: [x, 0, 0] });
      for (const x of [i ? X(s.von) + 0.2 : MAST, X(s.bis) - 0.2])
        q.kasten(0.24, 0.4, 0.24, FARBE.dunkelmessing, { p: [x, 0, -0.22], oben: FARBE.messing });
      for (let x = a + 0.35; x < e - 0.2; x += 0.5) q.kugel(0.018, 0xfff4dc, { p: [x, 0, 0.06], n: 8, m: 6 });
      const ding = new T.Group();
      ding.add(q.netz());
      // Seile zur Umlenkrolle, ihre Länge folgt der Höhe
      const seile = [i ? X(s.von) + 0.2 : MAST, X(s.bis) - 0.2].map((x) => {
        const m = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 1, 6), schlicht(0x2f3437));
        m.geometry.translate(0, 0.5, 0);
        m.position.set(x, 0.15, -0.02);
        ding.add(m);
        return m;
      });
      g.add(ding);
      return {
        ding,
        farbe,
        stelle(y) {
          ding.position.y = y;
          for (const m of seile) m.scale.y = Math.max(0.05, OBEN - 0.1 - y - 0.15);
        },
      };
    });
    g.add(baueOben(M, ende));
    return { ding: g, tafel, schienen, rollen, getriebe, lampe, tuerX };
  }
  function kurve() {
    // Viertelbogen in der x-z-Ebene: von (0, Halbmesser) nach (Halbmesser, 0)
    const f = new T.Shape();
    f.absarc(0, 0, BOGEN + 0.065, 0, Math.PI / 2, false);
    f.absarc(0, 0, BOGEN - 0.065, Math.PI / 2, 0, true);
    const geo = new T.ExtrudeGeometry(f, { depth: 0.14, bevelEnabled: false, curveSegments: 14 });
    geo.rotateX(Math.PI / 2);
    geo.translate(0, 0.07, 0);
    return geo;
  }
  return { immer, baueFeld, zeiger };
}
