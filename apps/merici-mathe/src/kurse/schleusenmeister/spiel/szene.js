// Bergkanal am Morgen. Kennt keine Regeln: bekommt Höhen in dm und zeigt sie.
import * as THREE from "three";
import { baueWelt, KURVE } from "../../spielwerk/welt.js";
import { ente, otterboot } from "./figuren.js";
import { berge, FARBEN, himmel, kanalbau, masse, wolke } from "./modelle.js";

const BLASEN = 200;

export function baueSzene(r) {
  const w = baueWelt(r, {
    himmel: 0xbcdcdc,
    umgebung: 0.36,
    oeffnung: 24,
    schatten: 15,
    nebel: { farbe: 0xf3dcc0, von: 1.5, bis: 8, relativ: true },
    sonne: { farbe: 0xffe2b8, staerke: 2.6, ort: [-9, 17, 13] },
    licht: { oben: 0xe6f1ff, unten: 0x9a8468, staerke: 1.0 },
  });
  w.szene.background = himmel();
  w.sonne.shadow.radius = 3;
  const kulisse = new THREE.Group(),
    wolken = [
      [-15, 15.5, -36, 1.5],
      [9, 18, -40, 1.9],
      [26, 14.5, -34, 1.2],
    ].map(([x, y, z, g]) => {
      const n = wolke();
      n.position.set(x, y, z);
      n.scale.setScalar(g);
      kulisse.add(n);
      return n;
    });
  kulisse.add(berge());
  w.szene.add(kulisse);

  const otter = otterboot(),
    schaum = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 10, 8),
      new THREE.MeshBasicMaterial({ color: FARBEN.schaum, toneMapped: false, transparent: true, opacity: 0.92 }),
      BLASEN,
    ),
    blasen = Array.from({ length: BLASEN }, () => ({ t: 1, d: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, g: 0 })),
    puppe = new THREE.Object3D();
  schaum.frustumCulled = false;
  schaum.renderOrder = 7;
  w.szene.add(schaum);
  w.szene.add(otter.gruppe);

  let k = null, // Kanal
    m = masse(false),
    bau = null,
    saat = 1,
    hoehen = [], // dm
    wellen = [], // je Becken { a: Ausschlag, t: Zeit, seite }
    linien = null, // alte Wasserlinien
    linienWerte = [],
    fuge = null, // gestrichelte Linie auf der gemeinsamen Höhe
    zufluss = null, // { x, richtung, staerke }
    unterwegs = null, // das Boot fährt: { x, y, z, dreh } statt zu schwimmen
    naechste = 0,
    tor = 0, // Flügel des Torhauses, 0 zu, 1 offen
    enten = [],
    luft = 0; // Pixel, die oben für die Erklärkarte frei bleiben
  /** Welche Bauform füllt die freie Fläche besser: breite oder schmale, hohe Becken? */
  const hochkant = () => {
    const f = r.frei(),
      einheiten = k.h.reduce((a, _, i) => a + (k.breit?.[i] ?? 1), 0),
      [quer, hoch] = [false, true].map((x) => {
        const p = masse(x),
          g = Math.min(f.b / (einheiten * p.B + 2.2), (f.h - luft) / (p.H + 2.4));
        return g * g * p.B * p.D;
      });
    return hoch > quer;
  };

  function stelleKanal(neu, neueSaat) {
    k = neu;
    saat = neueSaat;
    if (bau) w.entsorge(bau.gruppe);
    m = masse(hochkant());
    bau = kanalbau(k, m, saat);
    w.szene.add(bau.gruppe);
    linien = fuge = null;
    zufluss = null;
    kulisse.position.y = m.H - 6.8;
    otter.gruppe.scale.setScalar(m.B * 0.36);
    enten = [];
    const frei = k.h.findIndex((h, i) => i !== k.boot && h === Math.max(...k.h.filter((_, j) => j !== k.boot)));
    if (!w.ruhig && frei >= 0) {
      const e = ente();
      e.scale.setScalar(m.B * 0.3);
      bau.gruppe.add(e);
      enten.push({ e, i: frei });
    }
    if (linienWerte.length) zeichneLinien();
    bau.haus.oeffne(tor);
  }
  function blick() {
    if (!bau) return;
    const x = bau.lang / 2 + 0.55;
    w.zeige({ min: [-x, -0.3, -1.2], max: [x, m.H + 1.95, 1.2], richtung: [0, 0.2, 1], rand: [6 + luft, 10, 6, 10] });
  }
  function passeAn() {
    if (!bau) return;
    if (m.B !== masse(hochkant()).B) stelleKanal(k, saat);
    blick();
  }
  r.beiMass(passeAn);

  // ---------- Wasser ----------
  const flaeche = (i, u) => {
    const s = wellen[i],
      ruhe = Math.sin(w.zeit() * 1.3 + i * 1.7 + u * 5) * 0.018;
    if (!s || !s.a) return hoehen[i] * m.D + ruhe;
    const v = s.seite > 0 ? 1 - u : u, // 0 am offenen Tor
      ab = Math.exp(-s.t * 2.1);
    return hoehen[i] * m.D + ruhe + s.a * ab * (Math.cos(v * Math.PI - 0) * Math.cos(s.t * 9) * 0.7 + Math.sin(v * 13 - s.t * 17) * 0.22);
  };
  w.jeBild((dt, zeit) => {
    wolken.forEach((n, i) => (n.position.x += dt * 0.12 * (i + 1)) > 44 && (n.position.x = -44));
    otter.jeBild(dt, zeit);
    if (bau) {
      hoehen.forEach((_, i) => {
        if (wellen[i]) wellen[i].t += dt;
        bau.becken[i].wasser.setze((u) => flaeche(i, u));
      });
      const b = bau.becken[k.boot],
        g = bau.gruppe.position,
        l = 0.12,
        y0 = flaeche(k.boot, 0.5 - l),
        y1 = flaeche(k.boot, 0.5 + l);
      if (unterwegs) {
        otter.gruppe.position.set(g.x + b.mitte + unterwegs.x, y0 + unterwegs.y, unterwegs.z);
        otter.gruppe.rotation.set(0, unterwegs.dreh, 0);
      } else {
        otter.gruppe.position.set(g.x + b.mitte, (y0 + y1) / 2, 0.1);
        otter.gruppe.rotation.set(0, 0, Math.max(-0.3, Math.min(0.3, Math.atan2(y1 - y0, 2 * l * b.b))));
      }
      bau.haus.wasserstand(hoehen[k.boot] * m.D);
      for (const { e, i } of enten) {
        const u = 0.5 + Math.sin(zeit * 0.35) * 0.22;
        e.position.set(bau.becken[i].x0 + u * bau.becken[i].b, flaeche(i, u) - 0.02, -0.2);
        e.rotation.y = Math.cos(zeit * 0.35) > 0 ? 0 : Math.PI;
      }
    }
    sprudel(dt);
  });
  function sprudel(dt) {
    if (zufluss && bau) {
      naechste += dt * 130 * zufluss.staerke;
      for (; naechste >= 1; naechste--) {
        const b = blasen.find((x) => x.t >= x.d);
        if (!b) break;
        const oben = Math.random() < 0.3;
        Object.assign(b, {
          t: 0,
          d: 0.45 + Math.random() * 0.6,
          i: zufluss.nach,
          x: zufluss.x + zufluss.richtung * (0.32 + Math.random() * 0.3),
          y: oben ? hoehen[zufluss.nach] * m.D : 0.1 + Math.random() * m.D * 2,
          z: (Math.random() - 0.3) * m.Z * 0.8,
          vx: zufluss.richtung * (1.6 + Math.random() * 5) * (oben ? 0.6 : 1),
          vy: oben ? 0.6 + Math.random() * 1.2 : Math.random() * 1.2,
          g: 0.05 + Math.random() * 0.11,
        });
      }
    }
    blasen.forEach((b, i) => {
      if (b.t < b.d && bau) {
        b.t += dt;
        const q = bau.becken[b.i],
          spiegel = hoehen[b.i] * m.D;
        b.x += b.vx * dt;
        b.vx *= 1 - dt * 1.6;
        b.vy += (b.y < spiegel ? 5 : -7) * dt;
        b.y += b.vy * dt;
        if (q && (b.x < q.x0 + 0.1 || b.x > q.x1 - 0.1)) b.vx *= -0.4;
        if (q) b.x = Math.max(q.x0 + 0.08, Math.min(q.x1 - 0.08, b.x));
        puppe.position.set(b.x + bau.gruppe.position.x, Math.max(0.05, b.y), b.z);
        puppe.scale.setScalar(b.g * Math.sin(Math.PI * Math.min(1, b.t / b.d) ** 0.7) * (m.B / 3 + 0.2));
      } else puppe.scale.setScalar(0);
      puppe.updateMatrix();
      schaum.setMatrixAt(i, puppe.matrix);
    });
    schaum.instanceMatrix.needsUpdate = true;
  }

  function linie(x0, x1, y, dick, farbe, deck, strich, ordnung = 7) {
    const n = strich ? Math.max(2, Math.round((x1 - x0) / 0.3)) : 1,
      g = new THREE.Group(),
      stoff = new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: deck, toneMapped: false, depthWrite: false });
    for (let i = 0; i < n; i++) {
      const b = (x1 - x0) / n,
        q = new THREE.Mesh(new THREE.PlaneGeometry(strich ? b * 0.6 : b, dick), stoff);
      q.position.set(x0 + b * (i + 0.5), y, m.Z / 2 + 0.05);
      q.renderOrder = ordnung;
      g.add(q);
    }
    return g;
  }
  function zeichneLinien() {
    if (linien) w.entsorge(linien);
    linien = new THREE.Group();
    for (const { i, h } of linienWerte) {
      const b = bau.becken[i];
      linien.add(linie(b.x0 + (i === k.boot ? 0.3 : 0.04), b.x1 - 0.04, h * m.D, 0.035, 0xfff3c9, 0.85, true));
    }
    bau.gruppe.add(linien);
  }

  const s = {
    w,
    otter,
    /** neuer Kanal, sofort da */
    kanal(neu, neueSaat) {
      unterwegs = null;
      tor = 0;
      linienWerte = [];
      hoehen = [...neu.h];
      wellen = [];
      stelleKanal(neu, neueSaat);
      otter.stimmung("ruhig");
      otter.schau(0, 0);
      blick();
    },
    /** Kanal gleitet von rechts herein, der alte nach links hinaus; das Boot kommt aus dem Tor */
    async weiter(neu, neueSaat) {
      const alt = bau,
        weg = alt.lang / 2 + 20;
      bau = null;
      otter.gruppe.visible = false;
      const von = kulisse.position.x;
      await w.lauf(0.55, (t) => ((alt.gruppe.position.x = -weg * t), (kulisse.position.x = von - 1.5 * t)), KURVE.rein);
      w.entsorge(alt.gruppe);
      s.kanal(neu, neueSaat);
      tor = 1;
      bau.haus.oeffne(1);
      unterwegs = { x: 0, y: 0, z: -3.2, dreh: -Math.PI / 2 };
      const da = bau;
      da.gruppe.position.x = 26;
      await w.lauf(0.6, (t) => ((da.gruppe.position.x = 26 * (1 - t)), (kulisse.position.x = von - 1.5 - 1.5 * t)), KURVE.raus);
      otter.gruppe.visible = true;
      await w.lauf(0.75, (t) => ((unterwegs.z = -3.2 + 3.3 * t), (unterwegs.dreh = (-Math.PI / 2) * (1 - Math.max(0, t - 0.55) / 0.45))), KURVE.raus);
      unterwegs = null;
      await w.lauf(0.25, (t) => bau.haus.oeffne((tor = 1 - t)));
    },
    /** Höhen ohne Umweg setzen (nach einem Lauf zurück auf den Anfang) */
    async zurueck(ziel, dauer = 0.6) {
      const von = [...hoehen];
      otter.stimmung("ruhig");
      await w.lauf(dauer, (t) => (hoehen = von.map((h, i) => h + (ziel[i] - h) * t)));
    },
    /** Tor t öffnen: das Wasser gleicht sich auf nachher aus, ruhig() meldet, wenn es steht. eile > 1 ist schneller, halt: Sekunden danach */
    async oeffne(t, nachher, { eile = 1, halt = 1, ruhig = () => {} } = {}) {
      const von = [...hoehen],
        hoch = von[t] > von[t + 1] ? t : t + 1,
        nach = hoch === t ? t + 1 : t,
        richtung = nach > hoch ? 1 : -1,
        wucht = Math.min(1, Math.abs(von[t] - von[t + 1]) / 9),
        a = bau.becken[t],
        c = bau.becken[t + 1];
      fuge = linie(a.x0, c.x1, nachher[t] * m.D, 0.05, 0xffffff, 0.95, true, 9);
      bau.gruppe.add(fuge);
      otter.schau(Math.sign(a.x1 - bau.becken[k.boot].mitte) * 0.7, 0);
      await w.lauf(0.22 / eile, (x) => bau.tore[t].heb(x), KURVE.raus);
      const betrifft = t === k.boot || t + 1 === k.boot;
      if (betrifft && wucht) otter.stimmung("wirbel");
      zufluss = wucht ? { x: bau.tore[t].x, richtung, nach, staerke: 0.35 + wucht * 0.75 } : null;
      wellen[nach] = { a: wucht * 0.85, t: 0, seite: richtung > 0 ? -1 : 1 };
      wellen[hoch] = { a: -wucht * 0.35, t: 0, seite: richtung > 0 ? 1 : -1 };
      await w.lauf(
        (0.55 + 0.35 * wucht) / eile,
        (x) => {
          hoehen = von.map((h, i) => h + (nachher[i] - h) * x);
          if (zufluss) zufluss.staerke *= 0.985;
        },
        (x) => 1 - (1 - x) ** 2.4,
      );
      hoehen = [...nachher];
      zufluss = null;
      ruhig();
      otter.stimmung("ruhig");
      await w.lauf(0.2 / eile, (x) => bau.tore[t].heb(1 - x));
      await w.warte(halt);
      const f = fuge;
      fuge = null;
      if (f) w.entsorge(f);
    },
    /** kurzes Zucken beim Antippen */
    ruettle: (t) => void w.lauf(0.22, (x) => bau?.tore[t]?.heb(0.16 * Math.sin(Math.PI * x)), KURVE.gerade),
    /** Merklinien des letzten Laufs: [{ i: Becken, h: dm }] */
    linien(liste) {
      linienWerte = liste;
      zeichneLinien();
    },
    /** Tor hinten auf, das Boot fährt hinaus */
    async hinaus() {
      bau.haus.lampe(true);
      otter.stimmung("froh");
      await w.lauf(0.35, (x) => bau.haus.oeffne((tor = x)));
      unterwegs = { x: 0, y: 0, z: 0.1, dreh: 0 };
      await w.lauf(0.3, (x) => (unterwegs.dreh = (Math.PI / 2) * x));
      bau.zone.visible = false;
      await w.lauf(0.6, (x) => (unterwegs.z = 0.1 - 3.6 * x), KURVE.rein);
      otter.gruppe.visible = false;
      await w.lauf(0.2, (x) => bau.haus.oeffne((tor = 1 - x)));
    },
    /** letzte Schleuse geschafft: das Boot bleibt im Bild und jubelt */
    async jubel() {
      bau.haus.lampe(true);
      otter.stimmung("froh");
      otter.schau(0, 0.2);
      const b = bau.becken[k.boot];
      void w.funken([b.mitte, m.H + 0.6, 0.9], [0xf6cf62, 0xe0624f, 0x4cc274, 0x4aa8c8, 0xffffff], { n: 60, tempo: 5, dauer: 1.6, groesse: 0.16 });
      await w.lauf(0.4, (x) => bau.haus.oeffne((tor = x)));
    },
    /** zurück aus einem abgebrochenen Ablauf */
    ruhe() {
      unterwegs = null;
      zufluss = null;
      otter.gruppe.visible = true;
      if (fuge) w.entsorge(fuge);
      fuge = null;
      bau?.tore.forEach((t) => t.heb(0));
    },
    luft(px) {
      if (px === luft) return;
      luft = px;
      passeAn();
    },
    // ---------- Orte für Schilder, Pixel der Bühne ----------
    amBecken: (i, h, u = 0.5) => w.schirm([bau.gruppe.position.x + bau.becken[i].x0 + bau.becken[i].b * u, h * m.D, m.Z / 2]),
    amTor: (t, dy = 0) => w.schirm([bau.gruppe.position.x + bau.tore[t].x, m.H + 0.62 + dy, m.Z / 2 + 0.24]),
    beckenrechteck(i) {
      const a = w.schirm([bau.becken[i].x0, m.H, m.Z / 2]),
        b = w.schirm([bau.becken[i].x1, 0, m.Z / 2]);
      return { x: a.x, y: a.y, b: b.x - a.x, h: b.y - a.y };
    },
    /** Pixel je dm und je Becken */
    pixel: () => ({ dm: w.massstab([0, m.H / 2, m.Z / 2]) * m.D, becken: w.massstab([0, m.H / 2, m.Z / 2]) * m.B }),
    steht: () => !!bau,
    hoehen: () => hoehen,
    beende: () => w.beende(),
  };
  return s;
}
