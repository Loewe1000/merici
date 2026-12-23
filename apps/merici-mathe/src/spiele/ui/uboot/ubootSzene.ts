// 3D-Darstellung der U-Boot-Jagd: Wasserquader, Meeresgrund, Sonarschiff, Sonar-Geraden, Echos und U-Boot.
import { BackSide, Box3, CapsuleGeometry, CylinderGeometry, DodecahedronGeometry, Group, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, Quaternion, SphereGeometry, TorusGeometry, BoxGeometry, ConeGeometry, Vector3 } from "three";
import {
  achsen, boden, bogenflug, disposeObject, fontaene, funken, gitter, gitterpunkte, koerper, leeren, linie, material, mathe, stab, text,
  type Buehne, type SzeneAufbau,
} from "@schule/luecken/src/ui/spiele3d/drei";
import { MEER, ausschnitt, type Bahn, type Echo, type Stufe, type V } from "../../uboot";

export interface UbootDaten {
  stufe: Stufe;
  /** Torpedo: Minute, in der er treffen soll (sonst null) */
  torpedo: number | null;
  /** Dauer des Pings bzw. der Torpedofahrt in ms */
  dauer: number;
  /** die eingestellte Gerade gestrichelt zeigen */
  zeigeGerade: boolean;
  /** Startpunkt und Richtung, die gerade eingestellt sind */
  p: V; v: V;
  echos: Echo[];
  /** Position des U-Boots, erst wenn es aufgedeckt ist */
  uboot: V | null;
  gefunden: boolean;
  bahn: Bahn | null;
  /** vermutete Stelle (Stufe 1 und 2) */
  marke: V | null;
}

const ort = (x: V) => mathe(x[0], x[1], x[2]);
const HOCH = new Vector3(0, 1, 0);

function unterseeboot(farbe: string) {
  const g = new Group();
  const rumpf = koerper(new CapsuleGeometry(0.36, 0.85, 8, 20), material(farbe, { roughness: 0.45, metalness: 0.15 }));
  rumpf.rotation.z = Math.PI / 2;
  const turm = koerper(new CylinderGeometry(0.17, 0.22, 0.34, 20), material(farbe, { roughness: 0.45 }), [0.08, 0.45, 0]);
  const rohr = koerper(new CylinderGeometry(0.035, 0.035, 0.34, 8), "#455a64", [0.1, 0.76, 0]);
  const sicht = koerper(new BoxGeometry(0.17, 0.07, 0.07), "#455a64", [0.17, 0.92, 0]);
  const streifen = koerper(new TorusGeometry(0.365, 0.035, 8, 28), "#e8553e", [-0.28, 0, 0]);
  streifen.rotation.y = Math.PI / 2;
  g.add(rumpf, turm, rohr, sicht, streifen);
  for (const x of [-0.05, 0.22, 0.49]) {
    for (const z of [-1, 1]) {
      const rand = koerper(new SphereGeometry(0.1, 12, 10), "#37474f", [x, 0.03, z * 0.3]);
      const glas = koerper(new SphereGeometry(0.068, 12, 10), material("#9be7ff", { emissive: "#2a8fb0" }), [x, 0.03, z * 0.355]);
      rand.scale.z = 0.6;
      g.add(rand, glas);
    }
  }
  const schraube = new Group();
  schraube.position.x = -0.86;
  for (let i = 0; i < 3; i++) {
    const blatt = koerper(new BoxGeometry(0.04, 0.32, 0.12), "#b0bec5", [0, 0, 0]);
    blatt.geometry.translate(0, 0.15, 0);
    blatt.rotation.x = (i * Math.PI * 2) / 3;
    schraube.add(blatt);
  }
  const flosse = koerper(new BoxGeometry(0.2, 0.55, 0.05), farbe, [-0.66, 0, 0]);
  g.add(flosse, schraube);
  g.userData.schraube = schraube;
  return g;
}

function sonarschiff() {
  const g = new Group();
  const rumpf = koerper(new CylinderGeometry(0.3, 0.2, 0.26, 4, 1), "#e8553e", [0, 0.14, 0]);
  rumpf.geometry.rotateY(Math.PI / 4);
  rumpf.scale.set(2.1, 1, 1.1);
  const deck = koerper(new BoxGeometry(0.78, 0.06, 0.42), "#f4f1e8", [0, 0.29, 0]);
  const haus = koerper(new BoxGeometry(0.34, 0.24, 0.3), "#ffffff", [-0.08, 0.44, 0]);
  const fenster = koerper(new BoxGeometry(0.36, 0.07, 0.32), "#3a86d6", [-0.08, 0.46, 0]);
  const mast = koerper(new CylinderGeometry(0.02, 0.02, 0.55, 8), "#455a64", [0.18, 0.6, 0]);
  const schale = koerper(new SphereGeometry(0.11, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), "#f0b400", [0.18, 0.9, 0]);
  schale.rotation.x = Math.PI * 0.7;
  const kopf = koerper(new SphereGeometry(0.09, 16, 12), material("#f0b400", { emissive: "#7a5a00" }), [0, 0, 0]);
  g.add(rumpf, deck, haus, fenster, mast, schale, kopf);
  return g;
}

/** Stab entlang der Geraden, nur im Meer */
function strahl(p: V, v: V, dicke: number, farbe: string, deckung = 1) {
  const a = ausschnitt(p, v);
  if (!a) return null;
  const s = stab(ort(a[0]), ort(a[1]), dicke, farbe);
  s.castShadow = false;
  if (deckung < 1) Object.assign(s.material as MeshBasicMaterial, { transparent: true, opacity: deckung, depthWrite: false });
  return s;
}

/** durchsichtige Röhre: alle Punkte mit genau diesem Abstand zur Sonar-Geraden */
function roehre(e: Echo, farbe: string, deckung: number) {
  const a = ausschnitt(e.p, e.v);
  if (!a || e.d < 0.3 || e.d > 3.5) return null;
  const von = ort(a[0]), nach = ort(a[1]), r = nach.clone().sub(von);
  const m = new Mesh(new CylinderGeometry(e.d, e.d, r.length(), 40, 1, true), new MeshBasicMaterial({ color: farbe, transparent: true, opacity: deckung, depthWrite: false, side: 2 }));
  m.position.copy(von).addScaledVector(r, 0.5);
  m.quaternion.copy(new Quaternion().setFromUnitVectors(HOCH, r.normalize()));
  m.userData.ohneEinpassen = true;
  return m;
}

/** senkrechter Ping: alle Stellen mit diesem Abstand liegen über einem Kreis, gezeichnet auf dem Meeresgrund */
function grundkreis(e: Echo, farbe: string, dicke: number) {
  const g = new Group();
  const n = 120;
  const bei = (i: number): V => [e.p[0] + e.d * Math.cos((i / n) * Math.PI * 2), e.p[1] + e.d * Math.sin((i / n) * Math.PI * 2), 0.04];
  const drin = (x: V) => x[0] >= -0.05 && x[0] <= MEER[0] + 0.05 && x[1] >= -0.05 && x[1] <= MEER[1] + 0.05;
  for (let i = 0; i < n; i++) {
    const a = bei(i), c = bei(i + 1);
    if (!drin(a) || !drin(c)) continue;
    const s = stab(ort(a), ort(c), dicke, farbe);
    s.castShadow = false;
    g.add(s);
  }
  return g;
}

function ring(farbe: string, radius = 0.3) {
  const m = new Mesh(new TorusGeometry(radius, radius * 0.09, 8, 32), new MeshBasicMaterial({ color: farbe, transparent: true, depthWrite: false }));
  m.userData.ohneEinpassen = true;
  return m;
}

/** Ring wird größer und verschwindet */
function welle(b: Buehne, gruppe: Group, bei: Vector3, farbe: string, richtung: Vector3, ms = 700, warte = 0, weit = 3) {
  if (b.ruhig) return;
  const m = ring(farbe);
  m.position.copy(bei);
  m.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), richtung);
  m.visible = false;
  gruppe.add(m);
  void b.tween(ms, (t) => {
    m.visible = true;
    m.scale.setScalar(0.3 + t * weit);
    (m.material as MeshBasicMaterial).opacity = 1 - t;
  }, { warte }).then((ok) => {
    if (!ok) return;
    gruppe.remove(m);
    disposeObject(m);
    b.rendern();
  });
}

const imMeer = (x: V) => x.every((k, i) => k >= 0 && k <= MEER[i]);
const torpedoOrt = (p: V, v: V, t: number): V => [p[0] + t * v[0], p[1] + t * v[1], p[2] + t * v[2]];

/** Torpedo, Spitze in Richtung +x */
function torpedo() {
  const g = new Group();
  const rumpf = koerper(new CapsuleGeometry(0.11, 0.5, 6, 14), "#37474f");
  rumpf.rotation.z = Math.PI / 2;
  const kopf = koerper(new SphereGeometry(0.115, 14, 10), material("#e8553e", { emissive: "#7a2015" }), [0.27, 0, 0]);
  g.add(rumpf, kopf, koerper(new BoxGeometry(0.14, 0.34, 0.03), "#f0b400", [-0.3, 0, 0]), koerper(new BoxGeometry(0.14, 0.03, 0.34), "#f0b400", [-0.3, 0, 0]));
  return g;
}

/** kleiner Fisch, Kopf in Richtung +x */
function fisch(farbe: string) {
  const g = new Group();
  const leib = koerper(new SphereGeometry(0.13, 12, 10), farbe);
  leib.scale.set(1.5, 0.85, 0.55);
  const schwanz = koerper(new ConeGeometry(0.11, 0.16, 4), farbe, [-0.24, 0, 0]);
  schwanz.rotation.z = -Math.PI / 2;
  schwanz.scale.z = 0.3;
  const auge = koerper(new SphereGeometry(0.03, 8, 6), "#1d2b2f", [0.12, 0.03, 0.055]);
  g.add(leib, schwanz, auge, auge.clone());
  g.children[3].position.z = -0.055;
  g.traverse((o) => { o.castShadow = false; });
  return g;
}

const aufbau: SzeneAufbau<UbootDaten> = (b) => {
  const f = b.farben;
  const [X1, X2, X3] = MEER;
  const wasser = b.dunkel ? "#1d6fa5" : "#2f9fd6";
  const sand = b.dunkel ? "#6d5f43" : "#e6cd92";

  // Meer: nur die hinteren Wände sichtbar, damit man hineinsieht
  const meer = new Mesh(new BoxGeometry(X2, X3, X1), new MeshBasicMaterial({ color: wasser, side: BackSide, transparent: true, opacity: b.dunkel ? 0.22 : 0.17, depthWrite: false }));
  meer.position.copy(mathe(X1 / 2, X2 / 2, X3 / 2));
  const grund = boden(X2 + 1.4, X1 + 1.4, sand, [X2 / 2, -0.02, X1 / 2]);
  const oben = new Mesh(new PlaneGeometry(X2, X1), new MeshBasicMaterial({ color: "#7fd4ff", transparent: true, opacity: 0.1, depthWrite: false, side: 2 }));
  oben.rotation.x = -Math.PI / 2;
  oben.position.copy(mathe(X1 / 2, X2 / 2, X3));
  b.inhalt.add(grund, gitter([0, X2], [0, X1], { farbe: b.dunkel ? "#c8b788" : "#8a6f3a", y: 0.005, deckung: 0.55 }), meer, oben);

  // Kanten des Quaders und Tiefenmarken an den hinteren Wänden
  const k = b.dunkel ? "#8fd0f0" : "#2a7ea8";
  const ecke = (a: number, c: number, h: number) => mathe(a, c, h);
  for (const h of [0, X3]) b.inhalt.add(linie([ecke(0, 0, h), ecke(X1, 0, h), ecke(X1, X2, h), ecke(0, X2, h), ecke(0, 0, h)], k, 0.7));
  for (const [a, c] of [[0, 0], [X1, 0], [X1, X2], [0, X2]]) b.inhalt.add(linie([ecke(a, c, 0), ecke(a, c, X3)], k, 0.7));
  for (let h = 1; h < X3; h++) b.inhalt.add(linie([ecke(X1, 0, h), ecke(0, 0, h), ecke(0, X2, h)], k, 0.28));
  for (let i = 1; i < X2; i++) b.inhalt.add(linie([ecke(0, i, 0), ecke(0, i, X3)], k, 0.2));
  for (let i = 1; i < X1; i++) b.inhalt.add(linie([ecke(i, 0, 0), ecke(i, 0, X3)], k, 0.2));

  // Felsen und Tang am Rand
  const deko = new Group();
  const fels = (x1: number, x2: number, r: number) => {
    const m = koerper(new DodecahedronGeometry(r), b.dunkel ? "#4f5a66" : "#8d99a6", [x2, r * 0.5, x1]);
    m.scale.y = 0.7;
    m.rotation.y = x1 * 2 + x2;
    deko.add(m);
  };
  fels(-0.45, 2.3, 0.3); fels(-0.4, 2.8, 0.18); fels(-0.45, 6.6, 0.24); fels(3.4, -0.45, 0.22); fels(6.8, 8.45, 0.3);
  for (const [x1, x2, n] of [[-0.45, 5, 4], [2, -0.45, 3], [5.6, -0.45, 4], [4, 8.45, 3]]) {
    for (let i = 0; i < n; i++) {
      const h = 0.55 + ((i * 7) % 5) * 0.14;
      const halm = koerper(new ConeGeometry(0.07, h, 8), i % 2 ? "#2f9a6a" : "#3fb37f", [x2 + i * 0.13 - 0.2, h / 2, x1 + ((i * 3) % 2) * 0.12]);
      halm.rotation.z = (i - n / 2) * 0.09;
      deko.add(halm);
    }
  }
  b.inhalt.add(deko);

  b.inhalt.add(achsen({ bis: [X1, X2, X3], farbe: f.tinte, px: 15 }));

  // antippbare Wasseroberfläche
  const punkte = [];
  for (let x1 = 0; x1 <= X1; x1++) for (let x2 = 0; x2 <= X2; x2++) punkte.push(mathe(x1, x2, X3));
  b.inhalt.add(gitterpunkte(punkte, { radius: 0.055, farbe: b.dunkel ? "#bfe9ff" : "#1f6f96", wert: (p) => ({ x1: Math.round(p.z), x2: Math.round(p.x) }) }));

  // Fischschwarm, der ruhig seine Runden zieht und bei Fehlschüssen auseinanderstiebt
  const schwarm = new Group();
  schwarm.userData.ohneEinpassen = true;
  const fische = Array.from({ length: 9 }, (_, i) => {
    const m = fisch(["#ff9f43", "#ffd54a", "#ff6b81"][i % 3]);
    schwarm.add(m);
    return m;
  });
  let schreck = 0, uhrzeit = 2;
  const schwimme = () => {
    fische.forEach((m, i) => {
      const gruppe = i % 2;
      const w = uhrzeit * (gruppe ? -0.22 : 0.28) + i * 0.23 + gruppe * 3;
      const weit = 1 + schreck * (0.5 + (i % 4) * 0.22);
      const x1 = 4 + Math.sin(w) * (2.6 + (i % 3) * 0.25) * weit;
      const x2 = 4 + Math.cos(w) * (3 + (i % 3) * 0.25) * weit;
      const da = mathe(Math.min(7.7, Math.max(0.3, x1)), Math.min(7.7, Math.max(0.3, x2)), (gruppe ? 4.6 : 0.9) + (i % 3) * 0.25);
      const vor = gruppe ? -1 : 1;
      m.position.copy(da);
      m.rotation.y = Math.atan2(Math.sin(w) * vor, Math.cos(w) * vor);
    });
  };
  schwimme();
  b.takt((dt) => {
    uhrzeit += dt * (1 + schreck * 5);
    schreck = Math.max(0, schreck - dt * 0.6);
    schwimme();
  });
  const flucht = () => { schreck = 1; };
  b.inhalt.add(schwarm);

  const spur = new Group(), schiffG = new Group(), bootG = new Group(), effekte = new Group();
  effekte.userData.ohneEinpassen = true;
  const schiff = sonarschiff();
  schiffG.add(schiff);
  b.inhalt.add(spur, schiffG, bootG, effekte);
  b.einpassen(new Box3(new Vector3(0, 0, 0), new Vector3(X2 + 0.3, X3 + 0.5, X1 + 0.3)), { blick: [0.42, 0.55, 1], rand: 0.035 });

  // kurzer Schwenk und Zoom auf das gefundene U-Boot, danach steht die Kamera wieder wie vorher
  let zurueck: (() => void) | null = null;
  const schwenk = (ziel: Vector3) => {
    if (b.ruhig) return;
    const k = b.kamera, q0 = k.quaternion.clone(), z0 = k.zoom;
    k.lookAt(ziel);
    const q1 = k.quaternion.clone();
    k.quaternion.copy(q0);
    zurueck = () => { k.quaternion.copy(q0); k.zoom = z0; k.updateProjectionMatrix(); zurueck = null; };
    void b.tween(2200, (t) => {
      const s = Math.min(1, Math.sin(Math.PI * t) * 1.6);
      k.quaternion.slerpQuaternions(q0, q1, s);
      k.zoom = z0 * (1 + 0.7 * s);
      k.updateProjectionMatrix();
    }, { kurve: (t) => t }).then((ok) => { if (ok) { zurueck?.(); b.rendern(); } });
  };

  return (d, vorher) => {
    b.abbrechen();
    zurueck?.();
    leeren(spur); leeren(bootG); leeren(effekte);
    const neuesEcho = vorher !== undefined && d.echos.length > vorher.echos.length;
    const n = d.echos.length;

    // Sonarschiff: fährt zum neuen Startpunkt
    const ziel = ort(d.p);
    if (vorher && !neuesEcho && schiff.position.distanceTo(ziel) > 0.01) void bogenflug(b, schiff, schiff.position.clone(), ziel, { hoehe: 0.5, ms: 300 });
    else schiff.position.copy(ziel);

    // eingestellte Sonar-Gerade (gestrichelt)
    const a = ausschnitt(d.p, d.v);
    if (a && !d.gefunden && d.zeigeGerade) {
      const von = ort(a[0]), nach = ort(a[1]), teile = Math.max(2, Math.round(von.distanceTo(nach) / 0.45));
      for (let i = 0; i < teile; i++) {
        const s = stab(von.clone().lerp(nach, i / teile), von.clone().lerp(nach, (i + 0.55) / teile), 0.06, f.stern);
        s.castShadow = false;
        spur.add(s);
      }
      if (d.torpedo && imMeer(torpedoOrt(d.p, d.v, d.torpedo))) {
        const t = ort(torpedoOrt(d.p, d.v, d.torpedo));
        const r = ring(f.stern, 0.28);
        r.position.copy(t);
        r.rotation.x = Math.PI / 2;
        spur.add(r, text(`T: Minute ${d.torpedo}`, t.clone().add(new Vector3(0, -0.75, 0)), { px: 13, grund: f.flaeche, farbe: f.tinte }));
      }
    }

    // Bahn des fahrenden U-Boots mit den zwei Sichtungen
    if (d.bahn) {
      const h = strahl(d.bahn.a, d.bahn.w, 0.05, f.violett, 0.85);
      if (h) spur.add(h);
      for (const [x, t] of [[d.bahn.a, "Minute 0"], [d.bahn.b, "Minute 2"]] as const) {
        const geist = koerper(new SphereGeometry(0.17, 16, 12), material(f.violett), [0, 0, 0]);
        geist.position.copy(ort(x));
        spur.add(geist, stab(ort(x), ort([x[0], x[1], 0]), 0.02, f.violett), text(t, ort(x).add(new Vector3(0, 0.5, 0)), { px: 14, grund: f.flaeche, farbe: f.tinte }));
      }
    }

    // alte Peilungen
    let letzte: Object3D[] = [];
    d.echos.forEach((e, i) => {
      const neu = i === n - 1;
      const farbe = e.treffer ? f.gut : f.orange;
      const teile: Object3D[] = [];
      const s = strahl(e.p, e.v, neu ? 0.09 : 0.045, farbe, neu || e.treffer ? 1 : 0.55);
      if (s) teile.push(s);
      // Stufe 2: erst nach dem Bergen die Auflösung: senkrecht gepeilt = Kreis am Grund, schräg = Röhre mit Radius d
      if (d.stufe === 2 && d.uboot && !e.treffer) {
        const ton = [f.blau, f.violett, f.schlecht][i % 3];
        if (e.v[0] === 0 && e.v[1] === 0) teile.push(grundkreis(e, ton, 0.07));
        else if (i >= n - 1) { const r = roehre(e, ton, 0.12); if (r) teile.push(r); }
      }
      // Stufe 1: Lotfußpunkt F der letzten Peilung und der Ring aller Stellen im rechten Winkel mit Abstand d
      if (d.stufe === 1 && !d.uboot && !e.treffer && neu) {
        const F = ort(e.F);
        const kn = koerper(new SphereGeometry(0.15, 16, 12), material(f.blau));
        kn.position.copy(F);
        teile.push(kn, text("F", F.clone().add(new Vector3(0, 0.45, 0)), { px: 15, grund: f.flaeche, farbe: f.tinte }));
        if (e.d <= 5) {
          const r = new Mesh(new TorusGeometry(e.d, 0.035, 8, 72), new MeshBasicMaterial({ color: f.blau, transparent: true, opacity: 0.8, depthWrite: false }));
          r.userData.ohneEinpassen = true;
          r.position.copy(F);
          r.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), mathe(...e.v).normalize());
          teile.push(r);
        }
      }
      // nach dem Fund: das Lot von F zum U-Boot
      if (d.stufe !== 3 && d.uboot && !e.treffer && i >= n - 4) {
        const F = ort(e.F);
        const kn = koerper(new SphereGeometry(0.11, 14, 10), material(f.blau));
        kn.position.copy(F);
        teile.push(kn, stab(F, ort(d.uboot), 0.035, f.blau), text(`F${i + 1}`, F.clone().add(new Vector3(0, 0.38, 0)), { px: 12, grund: f.flaeche, farbe: f.tinte }));
      }
      if (teile.length) spur.add(...teile);
      if (neu) letzte = teile;
    });

    // vermutete Stelle
    if (d.marke && !d.gefunden) {
      const m = ort(d.marke);
      const boje = koerper(new SphereGeometry(0.2, 20, 14), material(f.schlecht, { transparent: true, opacity: 0.85 }));
      boje.position.copy(m);
      const r1 = ring(f.schlecht, 0.4), r2 = ring(f.schlecht, 0.4);
      r1.position.copy(m); r2.position.copy(m); r1.rotation.x = Math.PI / 2;
      spur.add(boje, r1, r2, stab(m, ort([d.marke[0], d.marke[1], 0]), 0.03, f.schlecht), stab(ort([d.marke[0], 0, 0]), ort([d.marke[0], d.marke[1], 0]), 0.025, f.schlecht), stab(ort([0, d.marke[1], 0]), ort([d.marke[0], d.marke[1], 0]), 0.025, f.schlecht));
    }

    // das U-Boot
    if (d.uboot) {
      const boot = unterseeboot(d.gefunden ? "#f4c20d" : "#90a4ae");
      const da = ort(d.uboot);
      boot.position.copy(da);
      if (d.bahn) boot.quaternion.setFromUnitVectors(new Vector3(1, 0, 0), mathe(...d.bahn.w).setY(0).normalize());
      bootG.add(boot, stab(da, ort([d.uboot[0], d.uboot[1], 0]), 0.025, f.tinte), text(`U(${d.uboot.join(" | ")})`, da.clone().add(new Vector3(0, 1.25, 0)), { px: 16, grund: f.flaeche, farbe: f.tinte }));
    }

    const neuDa = vorher !== undefined && d.uboot !== null && vorher.uboot === null;
    const treffer = d.gefunden && vorher !== undefined && !vorher.gefunden;
    const auftauchen = () => {
      const boot = bootG.children[0];
      if (!boot || !d.uboot) return;
      bootG.visible = true;
      const da = ort(d.uboot);
      const dreh = boot.userData.schraube as Object3D;
      if (d.bahn && d.gefunden) {
        const start = ort(d.bahn.a);
        void b.tween(d.torpedo ? d.dauer : 1300, (t) => { boot.position.lerpVectors(start, da, t); dreh.rotation.x = t * 30; }, { kurve: (t) => t });
      } else {
        void b.tween(500, (t) => { boot.scale.setScalar(Math.max(0.01, t + 0.25 * Math.sin(Math.PI * t))); dreh.rotation.x = t * 14; });
      }
      if (d.gefunden) {
        const warte = d.torpedo ? d.dauer : 0;
        void b.tween(warte, () => undefined).then((ok) => {
          if (!ok) return;
          void fontaene(b, plus3(da, 0.4), { farben: ["#ffffff", "#9be7ff", "#4fc3f7"], tempo: 3, schwere: 2, ms: 1500, anzahl: 90 });
          void funken(b, da, { anzahl: 40 });
          schwenk(da);
        });
      }
    };
    bootG.visible = true;

    if (neuesEcho && a) {
      const e = d.echos[n - 1];
      // ein Torpedo, der über das Meer hinausschießen würde, endet am Rand
      const T = d.torpedo ? torpedoOrt(e.p, e.v, d.torpedo) : null;
      const von = ort(d.torpedo ? e.p : a[0]), nach = ort(T && imMeer(T) ? T : a[1]);
      const richtung = nach.clone().sub(von).normalize();
      if (neuDa || treffer) bootG.visible = false;
      letzte.forEach((o) => { o.visible = false; });
      let geschoss: Object3D;
      if (d.torpedo) {
        geschoss = torpedo();
        geschoss.quaternion.setFromUnitVectors(new Vector3(1, 0, 0), richtung);
      } else geschoss = koerper(new SphereGeometry(0.16, 16, 12), material("#ffffff", { emissive: "#4fc3f7" }));
      effekte.add(geschoss);
      const wellen = d.torpedo ?? 4;
      for (let i = 0; i < wellen; i++) welle(b, effekte, von.clone().lerp(nach, (i + 0.5) / wellen), "#4fc3f7", richtung, 500, (i * d.dauer) / (wellen + 1), 2.2);
      // bei einem Treffer mit Torpedo fährt das U-Boot gleichzeitig: beide kommen zur selben Zeit an
      if (d.torpedo && d.gefunden) auftauchen();
      void b.tween(d.dauer, (t) => geschoss.position.lerpVectors(von, nach, t), { kurve: (t) => t }).then((ok) => {
        if (!ok) return;
        geschoss.visible = false;
        letzte.forEach((o) => { o.visible = true; });
        if (!e.treffer) {
          // Fehlschuss: Blasen steigen auf, der Fischschwarm flieht
          welle(b, effekte, nach, f.orange, new Vector3(0, 1, 0), 800, 0, 5);
          void funken(b, nach, { farben: ["#ffffff", "#bfe9ff", "#7fd4ff"], tempo: 1.1, schwere: -2.2, ms: 1300, anzahl: 45 });
          flucht();
        }
        if ((neuDa || treffer) && !(d.torpedo && d.gefunden)) auftauchen();
        b.rendern();
      });
    } else if (neuDa || treffer) auftauchen();
  };
};

const plus3 = (p: Vector3, y: number) => p.clone().add(new Vector3(0, y, 0));

export default aufbau;
