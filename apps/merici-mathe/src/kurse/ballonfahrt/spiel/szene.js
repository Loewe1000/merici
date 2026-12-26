// 3D-Bühne: Turm, Seil, Ballon, Krähen, Fenster, Maus zur Zeit t. Kennt keine Regeln, nur Zeiten und Höhen.
import * as THREE from "three";
import { baueWelt, KURVE, leinwand } from "../../spielwerk/welt.js";
import { baueBallon, baueKraehe, baueMaus, baueNachbar, baueStern, baueUmriss, WER } from "./figuren.js";
import { hoehe } from "./regeln.js";
import { baueBottich, baueFenster, baueLand, baueTurm, baueSchild, baueUhr, baueWolken, BODEN, FENSTER, himmel, WAND } from "./turm.js";

const klemm = (x) => Math.max(0, Math.min(1, x)),
  weich = (x) => ((x = klemm(x)), x * x * (3 - 2 * x)),
  ANFLUG = 0.8,
  MAUS_X = 1.12,
  RECHTS = (maus) => (maus ? 1.46 : 0.82); // rechter Rand der Weltspalte
export const UNTEN = -0.95,
  RAND_OBEN = 8.75;

export function baueSzene(r) {
  const w = baueWelt(r, {
    himmel: 0xf0c090, umgebung: 0.42, schatten: 9, oeffnung: 18,
    sonne: { farbe: 0xffd9a0, staerke: 2.7, ort: [9, 13, 16] }, licht: { oben: 0xfff0dc, unten: 0xa08a68, staerke: 0.95 },
    nebel: { farbe: 0xf0c391, von: 1.1, bis: 4.2, relativ: true },
  });
  w.sonne.target.position.set(-1, 4, 0);
  w.szene.background = himmel();
  const uhr = baueUhr(),
    ballon = baueBallon(),
    wolken = baueWolken(),
    ferne = baueBallon();
  w.szene.add(baueLand(), baueTurm(), uhr.ding, baueBottich(), ballon.ding, wolken, ferne.ding);
  ferne.ding.scale.setScalar(1.5);
  const seil = (x) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 10.2, 8), new THREE.MeshStandardMaterial({ color: 0x8a6238, roughness: 0.9 }));
    m.position.set(x, BODEN + 5.1, -0.02);
    m.castShadow = true;
    return m;
  };
  w.szene.add(seil(0));
  const mausWelt = new THREE.Group(),
    maus = baueMaus();
  mausWelt.add(seil(MAUS_X), baueBottich(MAUS_X, 0.34), maus.ding);
  maus.ding.position.x = MAUS_X;
  mausWelt.visible = false;
  w.szene.add(mausWelt);
  // Geist: wo es passiert ist. Nur ein Umriss hinter der Krähe, damit man beide erkennt
  const geist = baueUmriss();
  geist.visible = false;
  w.szene.add(geist);
  const schild = baueSchild();
  w.szene.add(schild.ding);
  const zonenbild = leinwand(128, 192, (g, B, H) => {
    g.fillStyle = "#d63a2a";
    g.globalAlpha = 0.3;
    g.fillRect(0, 0, B, H);
    g.globalAlpha = 0.95;
    for (let x = 4; x < B; x += 25) (g.fillRect(x, 0, 15, 4), g.fillRect(x, H - 4, 15, 4));
  });

  let lage = null,
    fenster = [], // { h, bau, gast, sterne: [{ nr, von, bis, ding }] }
    kraehen = [],
    t = 0,
    fahrt = false,
    h = 0,
    hin = null, // Ballon frei unterwegs (Pfeifflug), dann stellt ihn die Bewegung
    hack = -1,
    nase = 0,
    froh = false,
    jubel = 0,
    genommen = new Set(),
    beschenkt = false;
  const stellen = new THREE.Group();
  w.szene.add(stellen);

  function baue(neu) {
    halt();
    for (const c of [...stellen.children]) w.entsorge(c);
    lage = neu;
    t = h = 0;
    fahrt = false;
    fenster = [];
    kraehen = [];
    const hoehen = [...new Set(lage.sterne.map((s) => s.h))];
    hoehen.forEach((y, i) => {
      const bau = baueFenster(y, [0x2f7f86, 0x3f6f9e, 0x5c7f4a, 0x9a5a78][i % 4]),
        gast = baueNachbar(WER[(i + (lage.saat ?? 0)) % WER.length]);
      gast.ding.scale.setScalar(0.98);
      bau.gast.add(gast.ding);
      const sterne = lage.sterne.flatMap((s, nr) => {
        if (s.h !== y) return [];
        const ding = new THREE.Group(),
          stern = baueStern(0.2),
          stab = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 0.42, 6).rotateZ(Math.PI / 2),
            new THREE.MeshStandardMaterial({ color: 0x7a4a26, roughness: 0.9 }));
        stab.position.set(-0.2, 0, -0.03);
        ding.add(stab, stern);
        ding.position.set(-0.74, y, -0.02);
        stellen.add(ding);
        return [{ nr, von: s.von, bis: s.bis, ding, stern }];
      });
      stellen.add(bau.ding);
      fenster.push({ bau, gast, sterne, nr: i });
    });
    lage.kraehen.forEach((k) => {
      const bau = baueKraehe(k.tabelle ? "grau" : "schwarz"),
        zone = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 2),
          new THREE.MeshBasicMaterial({ map: zonenbild, transparent: true, depthWrite: false, toneMapped: false }));
      zone.position.z = -0.3;
      stellen.add(bau.ding, zone);
      kraehen.push({ weg: k.weg, versteckt: !!k.tabelle, bau, zone });
    });
    mausWelt.visible = !!lage.maus;
    neueFahrt();
    ballon.flicken(0);
  }
  function neueFahrt() {
    genommen = new Set();
    beschenkt = false;
    froh = false;
    hin = null;
    hack = -1;
    h = 0;
    maus.stern.visible = false;
    ballon.beute(0);
    ballon.laune("ruhig");
    ballon.ding.visible = true;
    ballon.huelle.scale.setScalar(1);
    ballon.ding.rotation.set(0, 0, 0);
    ballon.ding.scale.setScalar(1);
    geist.visible = false;
    for (const f of fenster) for (const s of f.sterne) s.stern.visible = true;
  }
  function zeigeGeist(y) {
    geist.visible = true;
    geist.position.y = y;
  }
  function halt() {
    w.stopp();
    hin = null;
  }

  function stelleKraehe(k, T) {
    const a = k.weg[0][0],
      b = k.weg.at(-1)[0],
      d = k.bau.ding,
      da = !(k.versteckt && !fahrt) && t > a - ANFLUG && t < b + ANFLUG;
    d.visible = da;
    const amSeil = klemm((t - a) / 0.12 + 1) * klemm((b - t) / 0.12 + 1);
    k.zone.visible = (!k.versteckt || hack === kraehen.indexOf(k) || geist.visible) && amSeil > 0 && t > 0;
    k.zone.material.opacity = amSeil;
    if (!da && !k.zone.visible) return;
    const y = hoehe(k.weg, Math.max(a, Math.min(b, t)));
    k.zone.position.y = y;
    let flug = 0,
      dreh = 0;
    if (t < a) {
      const u = weich((t - a + ANFLUG) / ANFLUG);
      d.position.set((1 - u) * 2.6, y + (1 - u) * 1.3, 0.16 - (1 - u) * 0.6);
      flug = klemm((1 - u) * 5);
      dreh = -0.9 * flug;
    } else if (t > b) {
      const u = klemm((t - b) / ANFLUG);
      d.position.set(-u * u * 6.5, y + u * 2.6, 0.16 + u * 1.6);
      flug = klemm(u * 6);
      dreh = -0.9 * flug;
    } else {
      const steigt = k.weg.some((p) => p[1] !== k.weg[0][1]);
      d.position.set(0, y + (hack === kraehen.indexOf(k) ? nase * Math.sign(h - y) * 0.45 : 0), 0.16 + (hack >= 0 ? 0.3 * nase : 0));
      flug = steigt && t > a + 0.05 && t < b - 0.05 && fahrt ? 0.55 : 0;
    }
    k.bau.tick(T, flug, { duck: hin ? 0 : klemm(1.6 - Math.abs(h - y)) * (hack === kraehen.indexOf(k) ? 0 : 1),
      hack: hack === kraehen.indexOf(k) ? nase : 0, dreh });
  }
  w.jeBild((dt, T) => {
    if (!lage) return;
    uhr.stelle(t);
    for (const f of fenster) {
      let auf = 0;
      for (const s of f.sterne) {
        const k = klemm((t - s.von) / 0.22 + 1) * klemm((s.bis - t) / 0.22 + 1);
        auf = Math.max(auf, k);
        s.ding.visible = k > 0.4;
        s.ding.position.x = -0.74 - (1 - k) * 0.4;
        s.stern.rotation.y = Math.sin(T * 2.2 + s.nr) * 0.45;
        s.stern.visible = !genommen.has(s.nr);
      }
      if (froh) auf = Math.max(auf, klemm((T - jubel - f.nr * 0.12) / 0.3));
      f.bau.auf(weich(auf));
      f.gast.tick(T, froh);
    }
    for (const k of kraehen) stelleKraehe(k, T);
    if (lage.maus) {
      maus.ding.position.y = hoehe(lage.maus.weg, t);
      maus.tick(T, beschenkt);
    }
    ballon.tick(T);
    if (!hin) ballon.ding.position.set(0, h + (fahrt ? Math.sin(T * 2.4) * 0.012 : 0), 0.05);
    wolken.position.x = Math.sin(T * 0.02) * 2.5;
    ferne.ding.position.set(-11 + Math.sin(T * 0.03) * 1.5, 7.2 + Math.sin(T * 0.25) * 0.35, -22);
    ferne.tick(T + 2);
  });

  return {
    w,
    baue,
    halt,
    neueFahrt,
    /** Seite der Welt in Pixeln: Breite der Weltspalte, Höhenachse zwischen UNTEN und RAND_OBEN. rechts = Rand bis zum Papier */
    stelle(breite, rechts) {
      const f = r.frei(),
        unten = Math.min(UNTEN, (-39 * RAND_OBEN) / (f.h - 39)), // unter der Achse stehen Zahlen und „Zeit in s“
        px = f.h / (RAND_OBEN - unten),
        x1 = RECHTS(lage?.maus);
      void w.zeige({ min: [x1 - breite / px, unten, 0], max: [x1, RAND_OBEN, 0], richtung: [0, 0, 1], rand: [0, rechts, 0, 0] });
    },
    /** schmalste Weltspalte in m: Fenster, Seil, bei Bedarf Maus */
    mindest: () => RECHTS(lage?.maus) + 1.76,
    zeit(neu, unterwegs) {
      t = neu;
      fahrt = unterwegs;
    },
    hoehe(neu) {
      ballon.schau(Math.sign(Math.round((neu - h) * 1000)));
      h = neu;
    },
    async nimm(nr) {
      const s = fenster.flatMap((f) => f.sterne).find((x) => x.nr === nr);
      genommen.add(nr);
      const flug = baueStern(0.2);
      flug.position.set(-0.74, s.ding.position.y, 0.1);
      stellen.add(flug);
      void w.funken([-0.6, s.ding.position.y, 0.4], [0xf2b632, 0xfff0c0, 0xf7d06a], { n: 10, tempo: 1.6, dauer: 0.6, groesse: 0.07, schwere: 4 });
      const n = genommen.size;
      await w.lauf(0.45, (k) => {
        flug.position.set(-0.74 + 0.74 * k, s.ding.position.y * (1 - k) + (h - 0.55) * k + Math.sin(k * Math.PI) * 0.35, 0.1 + 0.55 * k);
        flug.scale.setScalar(1 - 0.7 * k);
        flug.rotation.z = k * 6;
      });
      w.entsorge(flug);
      ballon.beute(n);
    },
    async schenke() {
      beschenkt = true;
      const flug = baueStern(0.13),
        von = h;
      stellen.add(flug);
      await w.lauf(0.45, (k) => {
        flug.position.set(MAUS_X * k, von - 0.4 + (maus.ding.position.y - 0.2 - von + 0.4) * k + Math.sin(k * Math.PI) * 0.6, 0.6);
        flug.rotation.z = -k * 6;
      });
      w.entsorge(flug);
      maus.stern.visible = true;
    },
    /** Krähe nr hackt, der Ballon saust davon */
    async pikst(nr) {
      const von = h;
      hack = nr;
      ballon.laune("schreck");
      await w.lauf(0.22, (k) => (nase = Math.sin(k * Math.PI)));
      hack = -1;
      hin = true;
      void w.funken([0.1, von, 0.5], [0xd8503c, 0xfbeed3], { n: 12, tempo: 2, dauer: 0.7, groesse: 0.09 });
      await w.lauf(w.ruhig ? 0.5 : 1.35, (k) => {
        const a = k * 17;
        ballon.ding.position.set(-k * 2.2 + Math.sin(a) * 0.75 * (1 - k * 0.4), von + k * 3.4 + Math.cos(a * 0.8) * 0.55 * k, 0.1 + k * 3.5);
        ballon.ding.rotation.z = Math.sin(a + 1) * 0.9;
        ballon.huelle.scale.set(1 - 0.62 * k, 1 - 0.45 * k, 1 - 0.62 * k);
        ballon.ding.scale.setScalar(1 - 0.35 * k * k);
      }, KURVE.gerade);
      ballon.ding.visible = false;
    },
    /** Ersatzballon mit einem Flicken mehr, am Unfallort bleibt ein blasses Bild */
    zurueck(flicken, geistHoehe) {
      neueFahrt();
      ballon.flicken(flicken);
      ballon.ding.scale.setScalar(0.2);
      void w.fahre(ballon.ding, { gross: 1 }, 0.4, KURVE.feder);
      if (geistHoehe !== null) zeigeGeist(geistHoehe);
    },
    geist: zeigeGeist,
    ohneGeist: () => (geist.visible = false),
    feiere(gross) {
      froh = true;
      jubel = w.zeit();
      ballon.laune("froh");
      if (gross) for (const x of [-0.6, 0.5]) void w.funken([x, 0.4, 0.8], [0xd8503c, 0xf2b632, 0x2f7f86, 0xfff3d8],
        { n: 26, tempo: 4.2, dauer: 1.4, groesse: 0.11, schwere: 6 });
    },
    flicken: ballon.flicken,
    rekord: schild.zeige,
    /** Kasten um das Fenster in Höhe h auf dem Bildschirm */
    fenster(h) {
      const a = w.schirm([FENSTER - 0.62, h + 0.55, WAND]),
        b = w.schirm([FENSTER + 0.62, h - 0.55, WAND]);
      const x = Math.max(8, a.x); // hochkant schneidet der Rand den Turm an
      return { x, y: a.y, b: b.x - x, h: b.y - a.y };
    },
    /** Bildschirmhöhe der Höhe 0 und Pixel je Meter */
    achse() {
      const a = w.schirm([0, 0, 0]),
        b = w.schirm([0, 8, 0]);
      return { x0: a.x, y0: a.y, px: (a.y - b.y) / 8 };
    },
  };
}
