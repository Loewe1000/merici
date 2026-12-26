// 3D-Bühne: drei Paare Bauplätze am Rand einer aufgeschnittenen Erdwand, Messlatte, Marder auf der Hebebühne. Kennt keine Regeln.
import * as THREE from "three";
import { KURVE, baueWelt, leinwand, matt } from "../../spielwerk/welt.js";
import { Bau } from "../../spielwerk/bau.js";
import { baueMarder } from "./figuren.js";
import { ERDE, FARBEN, FH, bauplatz, dach, erdStueck, erdTextur, fahne, hebebuehne, himmel, hinterhof, kruemel, messlatte, schachtRaum,
  schachtSohle, stadt, stockwerk } from "./modelle.js";

const PAAR = 3.55, // Abstand der Paare
  HALB = 0.86, // halber Abstand im Paar
  LOCH = 1.0, // Breite eines Schachts
  VORN = -0.16, // Vorderseite der Türme
  H1 = 0.5, // Höhe für den Wert 1
  KRUEMEL = 0.1, // Steinhöhe zum Wert 1/5
  AUGE = 1.35; // Höhe der Kamera über dem Boden
const ortX = (i) => ((i >> 1) - 1) * PAAR + (i & 1 ? HALB : -HALB);

export function baueSzene(r) {
  const w = baueWelt(r, {
    umgebung: 0.42,
    sonne: { farbe: 0xffdcb0, staerke: 2.5, ort: [-9, 13, 12] },
    licht: { oben: 0xe6dcff, unten: 0xb07a62, staerke: 0.95 },
    schatten: 13,
    oeffnung: 22,
  });
  const { szene } = w,
    { klang } = r;
  szene.background = himmel();
  w.renderer.localClippingEnabled = true;

  // Boden und Erdwand
  const erdMat = matt(0xffffff, 0.95, { map: erdTextur() }),
    boden = new THREE.Mesh(new THREE.PlaneGeometry(130, 60), matt(0xd3a27c, 0.95, { map: leinwand(512, 512, (g, b, h) => {
      g.fillStyle = "#fff";
      g.fillRect(0, 0, b, h);
      let s = 9;
      const z = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 260; i++) {
        g.fillStyle = z() < 0.5 ? "#e9d6c61e" : "#a9806a1e";
        g.beginPath();
        g.ellipse(z() * b, z() * h, 6 + z() * 30, 3 + z() * 9, 0, 0, 7);
        g.fill();
      }
    }) }));
  boden.material.map.wrapS = boden.material.map.wrapT = THREE.RepeatWrapping;
  boden.material.map.repeat.set(14, 7);
  boden.rotation.x = -Math.PI / 2;
  boden.position.z = -30;
  boden.receiveShadow = true;
  szene.add(boden, stadt(), hinterhof());
  let x = -ERDE.x;
  for (let i = 0; i < 6; i++) {
    szene.add(erdStueck(x, ortX(i) - LOCH / 2, erdMat));
    x = ortX(i) + LOCH / 2;
  }
  szene.add(erdStueck(x, ERDE.x, erdMat));
  // Betonsockel für die Tafeln
  const sockel = new Bau().kasten(60, 40, 0.5, 0xb3a8b6, { p: [0, -20, -0.13] }).kasten(60, 0.12, 0.62, 0xd2c8d0, { p: [0, -0.06, -0.09] }).netz();
  szene.add(sockel);

  // Türme
  const boxen = [0, 1].map(stockwerk),
    daecher = [0, 1].map(dach),
    raum = schachtRaum(LOCH),
    D = new THREE.Object3D();
  const tuerme = Array.from({ length: 6 }, (_, i) => {
    const wer = i & 1,
      g = new THREE.Group(),
      etagen = new THREE.InstancedMesh(boxen[wer].geometry, boxen[wer].material, 30),
      oben = daecher[wer].clone(),
      stein = kruemel(wer),
      flagge = fahne(wer),
      platz = bauplatz(wer),
      ebene = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0),
      pfropfen = erdStueck(ortX(i) - LOCH / 2, ortX(i) + LOCH / 2, erdMat.clone()),
      schacht = new THREE.Group(),
      sohle = schachtSohle(LOCH);
    g.position.set(ortX(i), 0, VORN);
    etagen.castShadow = etagen.receiveShadow = true;
    etagen.frustumCulled = false;
    platz.position.z = -VORN;
    stein.position.z = -0.42;
    flagge.position.z = -0.3;
    pfropfen.material.clippingPlanes = [ebene];
    pfropfen.position.z = 0;
    const loch = new THREE.Mesh(new THREE.PlaneGeometry(LOCH, 0.9), new THREE.MeshBasicMaterial({ color: 0x2a1a28 }));
    loch.rotation.x = -Math.PI / 2;
    loch.position.set(0, 0.03, -0.45);
    schacht.add(raum.clone(), sohle, loch);
    schacht.position.x = ortX(i);
    g.add(etagen, oben, stein, flagge);
    const p = new THREE.Group();
    p.position.set(ortX(i), 0, 0);
    platz.position.z = 0;
    p.add(platz);
    szene.add(g, p, pfropfen, schacht);
    return { g, etagen, oben, stein, flagge, ebene, schacht, sohle, platz, wert: null, k: 1, art: "leer", wackel: 0 };
  });

  // ---------- Höhen ----------
  let d = 0.8, // Höhe je Zehnerstufe
    mass = { oben: 5, unten: 0 };
  /** Gezeichnete Höhe zum Wert: bis 1 im richtigen Verhältnis, darüber je Zehnerstufe gleich viel */
  const hoehe = (v) => {
    const a = Math.abs(v),
      h = a <= 1 ? a * H1 : H1 + Math.log10(a) * d;
    return v < 0 ? -h : h;
  };
  /** Zeichnet Turm i. h > 0: Stockwerke, stein: Krümel statt Stockwerk, h < 0: Schacht */
  function zeichne(t, h, stein = false) {
    const da = h > 0 && !stein,
      n = da ? Math.min(30, Math.ceil(h / FH - 0.02)) : 0;
    for (let i = 0; i < n; i++) {
      const rest = Math.min(1, (h - i * FH) / FH);
      D.position.set(0, i * FH, 0);
      D.scale.set(1, Math.max(0.02, rest), 1);
      D.updateMatrix();
      t.etagen.setMatrixAt(i, D.matrix);
    }
    t.etagen.count = n;
    t.etagen.visible = n > 0;
    t.etagen.instanceMatrix.needsUpdate = true;
    t.oben.visible = da && h > 0.08;
    t.oben.position.y = h;
    t.stein.visible = stein && h > 0;
    if (t.stein.visible) {
      // bis 1/5 im richtigen Verhältnis, darunter langsamer kleiner, damit man auch 1/8 und 1/729 noch sieht und unterscheidet
      const g = h >= KRUEMEL ? h : KRUEMEL * (h / KRUEMEL) ** 0.22;
      t.stein.scale.set(g * 1.4, g, g * 1.4);
      t.stein.position.y = h < KRUEMEL ? 0.03 : 0; // sonst steckt er im Bauplatz
    }
    t.ebene.constant = h < 0 ? h : 1;
    t.schacht.visible = h < 0;
    t.sohle.position.y = h;
    t.platz.visible = h >= 0;
    t.jetzt = h;
    t.flagge.position.y = t.stein.visible ? 0.02 : h;
    t.flagge.position.z = h < 0 ? -0.2 : -0.35;
    t.flagge.position.x = t.stein.visible ? -0.34 : 0; // neben den Stein
  }
  const istStein = (v) => v > 0 && v < 1;
  /** sofort auf den Endstand; wert null: leerer Bauplatz */
  function setze(i, wert) {
    const t = tuerme[i];
    t.wert = wert;
    t.g.position.x = ortX(i);
    t.g.rotation.z = 0;
    zeichne(t, wert === null ? 0 : hoehe(wert), wert !== null && istStein(wert));
  }
  /** Turm wächst, schrumpft oder gräbt sich ein. Dauer in Sekunden */
  async function baue(i, wert, flott = 1) {
    const t = tuerme[i],
      ziel = hoehe(wert);
    t.wert = wert;
    let stufe = -1;
    const X = ortX(i),
      staub = (y, n = 16, farben = [0xe8cfb4, 0xc9a184, 0xf4e6d4]) => void w.funken([X, y, 0.15], farben,
        { n, tempo: 1.9, dauer: 0.5, groesse: 0.11, schwere: 3, hoch: 0.4 });
    if (wert < 0) {
      staub(0.05);
      await w.lauf((0.45 + Math.min(4, -ziel) * 0.25) * flott, (k) => {
        zeichne(t, Math.min(-0.001, hoehe(wert) * k));
        t.g.position.x = X;
        const s = Math.floor(k * 7);
        if (s !== stufe) {
          stufe = s;
          klang.rausch({ dauer: 0.16, staerke: 0.2, von: 500 - s * 45, art: "lowpass" });
          if (s && s < 7) staub(0.05, 7, [0x8a5a45, 0x6b4048, 0xb98a68]);
        }
      }, KURVE.sanft);
      klang.wumms();
      return;
    }
    const probe = istStein(wert) ? 1.15 : ziel,
      n = Math.max(1, Math.round(probe / FH));
    await w.lauf((0.3 + n * 0.055) * flott, (k) => {
      const ganz = Math.floor(k * n),
        rest = k * n - ganz,
        h = Math.min(probe, ((ganz + Math.min(1, rest * 1.6)) / n) * probe);
      zeichne(t, Math.max(0.01, istStein(wert) ? h : (h / probe) * hoehe(wert)));
      if (ganz !== stufe && ganz < n) {
        stufe = ganz;
        klang.ton(190 + ganz * 26, { dauer: 0.07, staerke: 0.09, art: "triangle" });
      }
    }, KURVE.gerade);
    if (!istStein(wert)) {
      klang.klack();
      if (wert >= 1000) staub(0.05, 22);
      return void (await w.lauf(0.18, (k) => (t.g.scale.set(1 + 0.05 * Math.sin(k * Math.PI), 1 - 0.03 * Math.sin(k * Math.PI), 1))));
    }
    // zu klein: Der Bau wackelt und fällt zum Krümel zusammen
    await w.lauf(0.34 * flott, (k) => (t.g.rotation.z = Math.sin(k * 21) * 0.05 * (0.4 + k)), KURVE.gerade);
    klang.rausch({ dauer: 0.5, staerke: 0.3, von: 900, bis: 160, art: "lowpass" });
    staub(0.7, 26, [FARBEN[i & 1].wand, 0xe8cfb4, FARBEN[i & 1].band]);
    await w.lauf(0.28 * flott, (k) => {
      t.g.rotation.z = 0.05 * (1 - k);
      zeichne(t, Math.max(0.01, probe * (1 - k)));
    }, KURVE.rein);
    staub(0.1, 14);
    t.g.rotation.z = 0;
    zeichne(t, hoehe(wert), true);
    klang.klack();
  }
  /** Fahnen auf den Türmen, die ihr Paar gewonnen haben: Liste von Nummern */
  let fahnen = new Set();
  function setzeFahnen(liste) {
    for (const i of liste) if (!fahnen.has(i)) void w.lauf(0.45, (k) => tuerme[i].flagge.scale.setScalar(Math.max(0.01, k)), KURVE.feder);
    fahnen = new Set(liste);
    tuerme.forEach((t, i) => (t.flagge.visible = fahnen.has(i)));
  }

  // ---------- Marder ----------
  const marder = baueMarder(),
    buehne = new THREE.Group();
  buehne.add(marder.g);
  szene.add(buehne);
  let lift = null,
    liftHoch = 0;
  function stelleLift(ort, h, gross) {
    buehne.position.set(...ort);
    buehne.scale.setScalar(gross);
    h /= gross;
    if (lift && Math.abs(h - liftHoch) < 0.01) return;
    liftHoch = h;
    if (lift) w.entsorge(lift);
    lift = hebebuehne(h);
    buehne.add(lift);
    marder.g.position.set(0, h, 0);
  }

  // ---------- Messlatte und Kamera ----------
  let latte = null,
    marken = [],
    lagePx = null;
  const linienMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, depthWrite: false }),
    linien = new THREE.Group();
  szene.add(linien);
  /** fuss: Höhe der Tafeln in Pixeln */
  function lege(fuss) {
    const f = r.frei(),
      breit = f.b >= 860 && f.b / f.h > 1.25,
      hoch = f.h / f.b > 0.95;
    const platz = f.b < 600 ? 54 : 92; // Pixel für die Zahlen an der Messlatte
    let xr = breit ? 7.3 : 5.36,
      xl = 0,
      links = -5.35, // Messlatte
      u, fussU, ganz;
    const luft = breit ? 0.75 : hoch ? 2.75 : 0.55,
      sockelOben = mass.unten ? 2 * H1 + 0.22 : H1 + 0.26;
    for (let i = 0; i < 12; i++) {
      u = (f.b - platz) / (xr - links);
      xl = links - platz / u;
      fussU = fuss / u;
      ganz = f.h / u;
      d = Math.min(1.2, (ganz - fussU - luft - sockelOben) / (mass.oben + mass.unten));
      if (d >= (mass.unten ? 0.36 : 0.5) || !breit) break;
      ((links -= 0.35), (xr += 0.5));
    }
    d = Math.max(0.16, d);
    const band = mass.unten ? -(H1 + mass.unten * d) - 0.22 : -0.26,
      y0 = band - fussU,
      y1 = y0 + ganz,
      weit = r.$("bild").clientHeight / u / 2 / Math.tan((11 * Math.PI) / 180);
    w.zeige({ min: [xl, y0, 0], max: [xr, y1, 0], richtung: [0, (AUGE - (y0 + y1) / 2) / weit, 1], rand: 0 });
    sockel.position.y = band;
    tuerme.forEach((t, i) => t.wert !== undefined && !t.laeuft && setze(i, t.wert));
    const oben = hoehe(10 ** mass.oben);
    if (breit) stelleLift([(5.6 + xr) / 2 + 0.02, 0, -1.1], 0.62, Math.min(1.12, (y1 - 0.9) / 2.2));
    else if (hoch) stelleLift([ortX(5) - 0.12, 0, -2.4], oben + 0.62, 0.95);
    else stelleLift([ortX(5) - 0.05, 0, -2.4], Math.max(0.6, y1 - 1.75), 0.8);
    // Latte und Linien
    const xL = links;
    marken = [];
    for (let n = 0; n <= Math.ceil(mass.oben) - 1; n++) marken.push({ n, y: hoehe(10 ** n), vor: 1 });
    marken.push({ n: null, y: 0, vor: 1 });
    if (mass.unten) for (let n = 0; n <= Math.floor(mass.unten); n++) marken.push({ n, y: -hoehe(10 ** n), vor: -1 });
    if (latte) w.entsorge(latte);
    latte = messlatte(mass.unten ? band : 0, oben, marken.map((m) => m.y));
    latte.position.set(xL, 0, mass.unten ? 0.05 : VORN);
    szene.add(latte);
    for (const l of [...linien.children]) (l.removeFromParent(), l.geometry.dispose());
    for (const m of marken) {
      if (!m.y) continue;
      const l = new THREE.Mesh(new THREE.PlaneGeometry(ortX(5) + 0.72 - xL, 1.6 / u), linienMat);
      l.position.set((ortX(5) + 0.72 + xL) / 2, m.y, m.y < 0 ? 0.015 : VORN - 0.03);
      linien.add(l);
    }
    for (const m of marken) m.xL = xL;
    const px = (i) => w.schirm([ortX(i), band, 0.12]);
    lagePx = { spalten: tuerme.map((_, i) => px(i).x), oben: px(0).y, breit: px(1).x - px(0).x, stufe: d * u, eins: H1 * u,
      marken: marken.map((m) => ({ ...m, ...w.schirm([m.xL, m.y, m.y < 0 || mass.unten ? 0.05 : VORN]) })) };
    return lagePx;
  }

  const abmelden = w.jeBild((dt, zeit) => {
    marder.tick(Math.min(dt, 0.05), zeit);
    if (!w.ruhig) for (const i of fahnen) tuerme[i].flagge.userData.tuch.rotation.y = Math.sin(zeit * 2.4 + i) * 0.35;
  });

  return {
    w,
    marder,
    setze,
    async baue(i, wert, flott) {
      tuerme[i].laeuft = true;
      await baue(i, wert, flott);
      tuerme[i].laeuft = false;
      setze(i, wert); // falls sich das Fenster gerade geändert hat
    },
    setzeFahnen,
    lege,
    /** Zehnerstufen, die das Level braucht: { oben, unten } */
    masse: (m) => (mass = m),
    raeume() {
      tuerme.forEach((t, i) => ((t.laeuft = false), t.g.scale.set(1, 1, 1), setze(i, null)));
      setzeFahnen([]);
    },
    /** Oberkante von Turm i in Pixeln */
    spitze: (i) => w.schirm([ortX(i), tuerme[i].jetzt, VORN]),
    /** Spalte unter einem Punkt der Bühne oder null */
    spalteBei(xPx) {
      const i = lagePx?.spalten.findIndex((s) => Math.abs(s - xPx) < lagePx.breit / 2) ?? -1;
      return i < 0 ? null : i;
    },
    beende() {
      abmelden();
      w.beende();
    },
  };
}
