// Bergkanal am Morgen. Kennt keine Regeln: bekommt Höhen in dm und zeigt sie.
import * as THREE from "three";
import { baueWelt, KURVE } from "../../spielwerk/welt.js";
import { ente, otterboot } from "./figuren.js";
import { berge, FARBEN, himmel, kanalbau, laenge, masse, wolke } from "./modelle.js";

const BLASEN = 200;
const FLUG = 2.7; // Sekunden für die Fahrt zur nächsten Schleuse

export function baueSzene(r) {
  const w = baueWelt(r, {
    himmel: 0xbcdcdc,
    umgebung: 0.36,
    oeffnung: 24,
    schatten: 15,
    nebel: { farbe: 0xcfe4e4, von: 1.35, bis: 4.2, relativ: true },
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
    alt = null, // die verlassene Schleuse, während das Land vor der neuen versinkt
    danach = [], // die nächsten Schleusen [{ k, saat, mehr }]: Man sieht sie am Ende des Kanals. mehr: dahinter kommt noch eine
    mehr = false,
    flug = false,
    weit = 36, // Abstand der Schleusen, wächst mit dem Abstand der Kamera
    klar = 0, // Morgendunst: 0 verbirgt die nächste Schleuse, solange man hier rechnet, 1 gibt den Blick frei
    saat = 1,
    hoehen = [], // dm
    wellen = [], // je Becken { a: Ausschlag, t: Zeit, seite }
    linien = null, // alte Wasserlinien
    linienWerte = [],
    fuge = null, // gestrichelte Linie auf der gemeinsamen Höhe
    zufluss = null, // { x, richtung, staerke }
    unterwegs = null, // das Boot fährt: { x, z, dreh } in der Schleuse, statt nur zu schwimmen
    naechste = 0,
    tor = 0, // Flügel des Torhauses, 0 zu, 1 offen
    luft = 0; // Pixel, die oben für die Erklärkarte frei bleiben
  /** Welche Bauform füllt die freie Fläche besser: breite oder schmale, hohe Becken? */
  const hochkant = (k) => {
    const f = r.frei(),
      einheiten = k.h.reduce((a, _, i) => a + (k.breit?.[i] ?? 1), 0),
      [quer, hoch] = [false, true].map((x) => {
        const p = masse(x),
          g = Math.min(f.b / (einheiten * p.B + 2.2), (f.h - luft) / (p.H + 2.4));
        return g * g * p.B * p.D;
      });
    return hoch > quer;
  };

  /** Eine Schleuse mit Ente. dann: die Schleusen dahinter, sie hängen am Ende des Kanals */
  function baue({ k, saat, mehr }, dann, tiefe = 0) {
    const m = masse(hochkant(k)),
      n = dann[0],
      b = kanalbau(k, m, saat, n ? masse(hochkant(n.k)).B * (n.k.breit?.[n.k.boot] ?? 1) : mehr ? m.B : null, weit);
    Object.assign(b, { k, m, saat, enten: [] });
    const frei = k.h.findIndex((h, i) => i !== k.boot && h === Math.max(...k.h.filter((_, j) => j !== k.boot)));
    if (!w.ruhig && frei >= 0) {
      const e = ente();
      e.scale.setScalar(m.B * 0.3);
      b.gruppe.add(e);
      b.enten.push({ e, i: frei });
    }
    b.becken.forEach((q, i) => q.wasser.setze(() => k.h[i] * m.D));
    b.haus.wasserstand(k.h[k.boot] * m.D);
    if (tiefe) b.zone.visible = false;
    if (tiefe > 1) b.lauf.gruppe.visible = false; // ganz hinten endet das Land
    b.nach = n && tiefe < 2 ? baue(n, dann.slice(1), tiefe + 1) : null;
    if (b.nach) (b.gruppe.add(b.nach.gruppe), haengeAn(b, k.ziel.h * m.D));
    return b;
  }
  /** Wasser im Kanal hinter dem Tor auf y, die nächste Schleuse liegt so hoch, dass ihr Boot dort schwimmt */
  function haengeAn(b, y) {
    b.lauf.wasserstand(y);
    const n = b.nach;
    if (n) n.gruppe.position.set(b.becken[b.k.boot].mitte + b.lauf.versatz - n.becken[n.k.boot].mitte, y - n.k.h[n.k.boot] * n.m.D, -weit);
  }
  function stelleKanal(neu, neueSaat) {
    k = neu;
    saat = neueSaat;
    if (bau) w.entsorge(bau.gruppe);
    m = masse(hochkant(k));
    blick();
    weit = abstand();
    kulisse.scale.setScalar((1.4 * weit) / 36);
    kulisse.position.z = (-16 * weit) / 36;
    uebernimm(baue({ k, saat, mehr }, danach));
    w.szene.add(bau.gruppe);
    if (linienWerte.length) zeichneLinien();
    bau.haus.oeffne(tor);
  }
  function uebernimm(neu) {
    bau = neu;
    m = bau.m;
    linien = fuge = null;
    zufluss = null;
    kulisse.position.y = m.H - (13 * weit) / 36;
    otter.gruppe.scale.setScalar(m.B * 0.36);
  }
  const abstand = () => Math.max(36, Math.round(w.kamera.position.z * 1.3));
  function blick(dauer = 0, zu = { k, m }) {
    const x = laenge(zu.k, zu.m) / 2 + 0.55;
    void w.zeige({ min: [-x, -0.3, -1.2], max: [x, zu.m.H + 1.95, 1.2], richtung: [0, 0.2, 1], rand: [6 + luft, 10, 6, 10] }, dauer);
  }
  function passeAn() {
    if (!bau || flug) return;
    blick();
    if (m.B !== masse(hochkant(k)).B || Math.abs(abstand() / weit - 1) > 0.25) stelleKanal(k, saat);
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
    w.szene.fog.far = w.szene.fog.near * (1.85 + 1.3 * klar);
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
        otter.gruppe.position.set(g.x + b.mitte + unterwegs.x, g.y + hoehen[k.boot] * m.D + Math.sin(zeit * 3) * 0.02, g.z + unterwegs.z);
        otter.gruppe.rotation.set(0, unterwegs.dreh, 0);
      } else {
        otter.gruppe.position.set(g.x + b.mitte, g.y + (y0 + y1) / 2, g.z + 0.1);
        otter.gruppe.rotation.set(0, 0, Math.max(-0.3, Math.min(0.3, Math.atan2(y1 - y0, 2 * l * b.b))));
      }
      bau.haus.wasserstand(hoehen[k.boot] * m.D);
      bau.lauf.jeBild(zeit);
      for (const { e, i } of bau.enten) {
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
    /** neuer Kanal { k, saat, mehr }, sofort da. dann: die Schleusen dahinter */
    kanal(neu, dann = []) {
      mehr = neu.mehr;
      unterwegs = null;
      flug = false;
      klar = 0;
      if (alt) w.entsorge(alt.gruppe);
      alt = null;
      danach = dann;
      tor = 0;
      linienWerte = [];
      hoehen = [...neu.k.h];
      wellen = [];
      stelleKanal(neu.k, neu.saat);
      otter.stimmung("ruhig");
      otter.schau(0, 0);
      otter.fahrt(0);
      blick();
    },
    /**
     * Tor hinten auf, das Boot fährt den Kanal entlang, die Kamera fliegt hinterher. Die Schleuse am Ende (danach[0]) wird die neue,
     * dann versinkt das Land davor und gibt den Blick in ihre Becken frei. dann: was hinter ihr kommt
     */
    async weiter(dann) {
      const neu = danach[0];
      if (w.ruhig) {
        bau.haus.lampe(true);
        await w.lauf(0.35, (x) => bau.haus.oeffne(x));
        return s.kanal(neu, dann);
      }
      flug = true;
      bau.haus.lampe(true);
      otter.stimmung("froh");
      haengeAn(bau, hoehen[k.boot] * m.D);
      bau.zone.visible = false;
      unterwegs = { x: 0, z: 0.1, dreh: 0 };
      await Promise.all([
        w.lauf(0.4, (x) => (bau.haus.oeffne((tor = x)), (klar = x))),
        w.lauf(0.35, (x) => (unterwegs.dreh = (Math.PI / 2) * x), KURVE.sanft, 0.15),
      ]);
      const da = bau,
        n = da.nach,
        ziel = n.gruppe.position.clone(),
        ab = da.becken[k.boot].mitte,
        berg = kulisse.position.y,
        gross = [m.B * 0.36, n.m.B * 0.36],
        zeitAnteil = (t, a, b) => KURVE.sanft(Math.max(0, Math.min(1, (t - a) / (b - a))));
      blick(FLUG, n);
      await w.lauf(
        FLUG,
        (t) => {
          const e = zeitAnteil(t, 0.17, 1), // Kamera
            b = zeitAnteil(t, 0, 0.84), // Boot
            hoch = 6.2 * Math.sin(Math.PI * zeitAnteil(t, 0.04, 1) ** 1.25),
            z = 0.1 - weit * b,
            p = da.lauf.bahn(z),
            an = zeitAnteil(t, 0.8, 0.95);
          da.gruppe.position.set(-ziel.x * e, -ziel.y * e - hoch, -ziel.z * e);
          kulisse.position.y = berg - hoch;
          unterwegs.z = z;
          unterwegs.x = p.x - ab;
          unterwegs.dreh = p.dreh * (1 - an);
          otter.fahrt(Math.min(1, b * 12) * (1 - zeitAnteil(t, 0.7, 0.84)));
          otter.gruppe.scale.setScalar(gross[0] + (gross[1] - gross[0]) * b);
        },
        KURVE.gerade,
      );
      // angekommen: die neue Schleuse steht jetzt in der Mitte der Welt
      w.szene.attach(n.gruppe);
      n.gruppe.position.set(0, 0, 0);
      da.nach = null;
      alt = da;
      ({ k, saat, mehr } = neu);
      danach = dann;
      tor = 0;
      linienWerte = [];
      hoehen = [...k.h];
      wellen = [];
      unterwegs = null;
      uebernimm(n);
      otter.stimmung("ruhig");
      n.lauf.gruppe.visible = true;
      n.zone.visible = true;
      const y = da.gruppe.position.y;
      await w.lauf(0.45, (t) => ((da.gruppe.position.y = y - 13 * t), (klar = 1 - t)), KURVE.rein);
      w.entsorge(da.gruppe);
      alt = null;
      if (n.nach) n.nach.lauf.gruppe.visible = true;
      else if (dann[0]) ((n.nach = baue(dann[0], dann.slice(1), 1)), n.gruppe.add(n.nach.gruppe), haengeAn(n, k.ziel.h * m.D));
      if (dann[1] && n.nach && !n.nach.nach) {
        const q = n.nach;
        q.nach = baue(dann[1], [], 2);
        q.gruppe.add(q.nach.gruppe);
        haengeAn(q, q.k.ziel.h * q.m.D);
      }
      flug = false;
      passeAn();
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
    /** Merklinien des letzten Laufs: [{ i: Becken, h: dm }] */
    linien(liste) {
      linienWerte = liste;
      zeichneLinien();
    },
    /** letzte Schleuse geschafft: das Boot jubelt und fährt hinaus auf den See. Kommt noch etwas (danach), bleibt es liegen */
    async jubel() {
      bau.haus.lampe(true);
      otter.stimmung("froh");
      otter.schau(0, 0.2);
      const b = bau.becken[k.boot];
      haengeAn(bau, hoehen[k.boot] * m.D);
      void w.funken([b.mitte, m.H + 0.6, 0.9], [0xf6cf62, 0xe0624f, 0x4cc274, 0x4aa8c8, 0xffffff], { n: 60, tempo: 5, dauer: 1.6, groesse: 0.16 });
      await w.lauf(0.4, (x) => bau.haus.oeffne((tor = x)));
      if (!bau.lauf.see) return;
      const da = bau;
      da.zone.visible = false;
      unterwegs = { x: 0, z: 0.1, dreh: 0 };
      await w.lauf(0.4, (x) => (unterwegs.dreh = (Math.PI / 2) * x));
      await w.lauf(5, (x) => {
        const p = da.lauf.bahn((unterwegs.z = 0.1 - 17 * x));
        unterwegs.x = p.x - b.mitte;
        unterwegs.dreh = p.dreh;
        otter.fahrt(Math.min(1, x * 8) * (1 - x));
      });
    },
    /** zurück aus einem abgebrochenen Ablauf */
    ruhe() {
      unterwegs = null;
      zufluss = null;
      flug = false;
      klar = 0;
      otter.fahrt(0);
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
