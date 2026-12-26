// Bühne der Inselkanone: Zahlenstrahl aus Bojen, Schiff, Kanonen, Kisten, Karten, Hai und Figuren. Kennt keine Regeln.
import * as THREE from "three";
import { Bau } from "../../spielwerk/bau.js";
import { baueWelt, KURVE } from "../../spielwerk/welt.js";
import { baueEffekte } from "./effekte.js";
import { baueKulisse } from "./insel.js";
import * as M from "./modelle.js";

const PI = Math.PI,
  V = (x, y, z) => new THREE.Vector3(x, y, z);
/** Anteil 0 bis 1 des Zahlenstrahls → x in der Welt */
export const strahlX = (a) => -10 + 20 * a;
const HAI_TIEF = -1.35,
  _weiss = new THREE.Color("#ffffff");

// Aufbau je Bildschirmform: [x, y, z, Größe, Drehung]. neig = Blickwinkel von oben, sicht = was ins Bild muss, fahrt = Fahrrinne (z) des Schiffs, frei hinter den Bojen
const PLAN = {
  quer: {
    neig: 0.8,
    sicht: { min: [-9.3, 0, -9.1], max: [9.3, 0.4, 8.9] },
    kisten: [-0.2, 0.5, 5.6, 1.2],
    kanone: [-6.85, 0.34, 5.5, 1.12, -0.12],
    wir: [-8.7, 0.4, 5.9, 1.4, 0.55],
    boot: [6.75, 0.1, 5.7, 1, 0.1],
    hai: [8.9, 0, 5.5, 1.15, -0.35],
    kisten2: [-0.1, 0.35, -6.15, 1],
    kanone2: [6.35, 0.3, -5, 1.12, PI - 0.1],
    sie: [8.1, 0.3, -4.95, 1.4, -0.35],
    boot2: [-6.8, 0.1, -4.7, 1, -0.05],
    zug: [-0.2, 1.2, 8.5, 1.15],
    schiff: 0.92,
    fahrt: -1.2,
  },
  hoch: {
    neig: 0.92,
    sicht: { min: [-9.2, 0, -11.2], max: [9.2, 0.5, 13.4] },
    kisten: [0, 0.8, 12.2, 1.9],
    kanone: [-7.2, 0.5, 7.3, 1.6, -0.1],
    wir: [-4, 0.55, 7.7, 2, 0.3],
    boot: [4.2, 0.45, 6.4, 1.1, 0.1],
    hai: [8.2, 0, 6.2, 1.5, -0.3],
    kisten2: [0, 0.75, -9.9, 1.6],
    kanone2: [6.4, 0.35, -5.6, 1.5, PI - 0.1],
    sie: [3.5, 0.32, -4.9, 1.6, -0.1],
    boot2: [-5.8, 0.1, -4.8, 1.3, -0.05],
    zug: [0.4, 2, 8.4, 1.8],
    schiff: 1.1,
    fahrt: -1.4,
  },
  flach: {
    neig: 0.86,
    sicht: { min: [-9.9, 0, -8.9], max: [9.9, 0.4, 10.9] },
    kisten: [-3.1, 0.6, 7, 1.42],
    kanone: [-6.1, 0.6, 10.5, 0.9, -0.1],
    wir: [-8.6, 0.6, 10.5, 1.25, 0.5],
    boot: [3.9, 0.6, 9.6, 1.05, 0.1],
    hai: [8.2, 0, 6.4, 1.5, -0.35],
    kisten2: [-1, 0.35, -6, 1.3],
    kanone2: [6.7, 0.3, -5.2, 1.2, PI - 0.1],
    sie: [8.8, 0.35, -4.9, 1.35, -0.35],
    boot2: [-8.6, 0.1, -4.8, 1, -0.05],
    zug: [-0.8, 1.7, 10.3, 1.5],
    schiff: 0.92,
    fahrt: -1.2,
  },
};

/** Farbe für alles am Zahlenstrahl: steht im Bild genau senkrecht unter seiner Stelle, die Perspektive verschiebt nichts. */
function strahlFarbe(farbe) {
  const m = new THREE.MeshBasicMaterial({ color: farbe, toneMapped: false, transparent: true, depthWrite: false });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
      vec4 wo=modelMatrix*vec4(transformed,1.); wo.z=0.; wo.y=0.;
      vec4 oben=projectionMatrix*viewMatrix*wo; gl_Position.x=oben.x/oben.w*gl_Position.w;`,
    );
  };
  return m;
}
/** immer = liegt über Sand und Gras, nicht darunter */
const flaeche = (b, t, farbe, ordnung, immer = false) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(b, t), strahlFarbe(farbe));
  m.rotation.x = -PI / 2;
  m.renderOrder = ordnung;
  m.material.depthTest = !immer;
  return m;
};

export function baueSzene(r) {
  const w = baueWelt(r, {
    himmel: "#2b93b0",
    umgebung: 0,
    oeffnung: 30,
    schatten: 16,
    sonne: { farbe: "#ffdca3", staerke: 3.35, ort: [-13, 19, 9] },
    licht: { oben: "#cfeaff", unten: "#e2b67c", staerke: 1.65 },
  });
  w.renderer.toneMapping = THREE.NeutralToneMapping;
  w.renderer.toneMappingExposure = 1.05;
  w.sonne.shadow.radius = 5;
  const { szene, ruhig } = w,
    efx = baueEffekte(w),
    kulisse = baueKulisse(w, efx),
    klang = r.klang;

  // ---------- Zahlenstrahl ----------
  const teilung = (duenn) => {
    const b = new Bau(),
      strich = (br, t, x, z) => b.dazu(new THREE.PlaneGeometry(br, t).rotateX(-PI / 2), "#f6fbff", { p: [x, 0.1, z] });
    strich(20.06, 0.055, 0, 0.5);
    for (let i = 0; i <= 100; i++) {
      const l = i % 10 === 0 ? 0.4 : i % 5 === 0 ? 0.28 : 0.15;
      strich(i % 10 === 0 ? duenn * 2 : duenn, l, strahlX(i / 100), 0.5 + l / 2);
    }
    const n = b.netz({ schatten: false, empfang: false });
    n.material = strahlFarbe("#f6fbff");
    n.renderOrder = 3;
    szene.add(n);
    return n;
  };
  const striche = { quer: teilung(0.03), hoch: teilung(0.05) };
  const bojen = new THREE.InstancedMesh(M.bojeGeo(M.ROT).geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), 11),
    _o = new THREE.Object3D();
  bojen.castShadow = true;
  bojen.frustumCulled = false;
  szene.add(bojen);
  const band = flaeche(1, 1, M.WIR, 3),
    marke = new THREE.Group();
  band.visible = marke.visible = false;
  szene.add(band, marke);
  // Goldener Strich: hier liegt das Schiff genau. Die Zeile mit den Zahlen bleibt frei.
  const strichTeil = (m, von, bis) => {
    m.scale.y = Math.max(0.05, bis - von);
    m.position.set(0, 0.12, (von + bis) / 2);
  };
  marke.add(flaeche(0.12, 1, M.GOLD, 4), flaeche(0.12, 1, M.GOLD, 4));

  // ---------- Figuren und Geräte ----------
  const T = {
    kanone: M.kanone("#3f79b8"),
    kanone2: M.kanone("#b23a35"),
    wir: M.figur("waschbaer"),
    sie: M.figur("fuchs"),
    boot: M.boot(M.BLAU),
    boot2: M.boot(M.ROT),
    hai: M.hai(),
    schiff: M.schiff(),
    kisten: new THREE.Group(),
    kisten2: new THREE.Group(),
  };
  szene.add(...Object.values(T));
  const reihe = (grp, farbe) =>
    Array.from({ length: 7 }, () => {
      const k = M.kiste(farbe),
        s = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.56), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.8 }));
      s.position.set(0, 0.4, 0.66);
      s.rotation.x = -0.42;
      k.add(s);
      k.userData.schild = s;
      grp.add(k);
      return k;
    });
  const kisten = [reihe(T.kisten, "#2f6cb3"), reihe(T.kisten2, "#a83732")],
    gruppen = [T.kisten, T.kisten2];

  let form = "",
    P = PLAN.quer,
    n = 6,
    epoche = 0, // steigt mit jedem Aufräumen: laufende Bewegungen von vorher tun dann nichts mehr
    karten = [],
    lose = [], // Kugeln, Seile, fliegende Bootsteile
    haiSoll = HAI_TIEF,
    maul = 0,
    wackel = 0,
    nah = null,
    stelle = 0, // x des Schiffs auf dem Zahlenstrahl
    zeile = { schilder: 1.3, wir: 2.1, sie: 2.8, dick: 0.8 }; // Zeilen (z) unter dem Zahlenstrahl
  const kx = (i) => (i - (n - 1) / 2) * 1.5;
  const lauf = (dauer, tu, kurve = KURVE.sanft) => {
    const e = epoche;
    return w.lauf(dauer, (k) => e === epoche && tu(k), kurve);
  };
  const wackle = (k) => {
    if (!ruhig) wackel = k;
  };
  const masstab = (grp) => P[grp === T.kisten ? "kisten" : "kisten2"][3] * Math.min(1, (form === "flach" ? 6.4 : 6.05) / n);

  /** Das Schiff fährt hinter den Bojen. Es liegt so, dass es im Bild genau über seiner Stelle auf dem Strahl steht */
  function richteSchiff() {
    const c = w.kamera.position,
      tiefe = (z) => c.y * Math.sin(P.neig) + (c.z - z) * Math.cos(P.neig);
    T.schiff.position.set(c.x + ((stelle - c.x) * tiefe(P.fahrt)) / tiefe(0), 0, P.fahrt);
  }
  function stelleAuf() {
    const f = r.frei(),
      neu = f.b < f.h * 1.12 ? "hoch" : f.h < 400 ? "flach" : "quer";
    const andere = neu !== form;
    form = neu;
    P = PLAN[form];
    if (andere) {
      kulisse.form(form);
      marke.scale.x = form === "quer" ? 1 : 1.8;
      striche.quer.visible = form === "quer";
      striche.hoch.visible = form !== "quer";
      for (const k of ["kisten", "kanone", "wir", "boot", "hai", "kisten2", "kanone2", "sie", "boot2"]) {
        const [x, y, z, s, dr = 0] = P[k];
        T[k].position.set(x, y, z);
        T[k].scale.setScalar(s);
        T[k].rotation.y = dr;
      }
      // hochkant und am Handy steht das Schattenboot auf Sand und wäre sonst grau
      T.boot.userData.geist.forEach((k) => {
        const m = k.children[1].material;
        m.opacity = form === "quer" ? 0.6 : 0.85;
        m.color.set(M.BLAU).lerp(_weiss, form === "quer" ? 0.35 : 0);
      });
      T.schiff.scale.set(P.schiff * (Math.sign(T.schiff.scale.x) || 1), P.schiff, P.schiff);
      strichTeil(marke.children[0], P.fahrt + 0.4 * P.schiff, 0.92); // vom Rumpf bis unter den Strahl
      for (const g of gruppen) g.scale.setScalar(masstab(g));
      for (const k of karten) if (k.userData.soll) setz(k, k.userData.soll());
    }
    zeige(nah, 0);
  }
  /** Kamera: null zeigt alles, sonst Mitte und halbe Breite in Welteinheiten */
  function zeige(ausschnitt, dauer) {
    nah = ausschnitt;
    const { min, max } = P.sicht,
      richtung = [0, Math.sin(P.neig), Math.cos(P.neig)];
    if (!nah) return w.zeige({ min, max, richtung, rand: [2, 6, 4, 6] }, dauer);
    const { x, h } = nah;
    return w.zeige({ min: [x - h, 0, -3.2], max: [x + h, 1.5, 3.4], richtung, rand: [10, 10, 10, 10] }, dauer);
  }
  r.beiMass(stelleAuf);

  // ---------- Karten ----------
  const kistenPose = (i) => ({ p: V(kx(i), 1.16, -0.06), rx: -0.52, s: 0.98 }),
    zugPose = () => ({ p: V(...P.zug), rx: -P.neig, s: P.zug[3] });
  const setz = (k, o) => {
    k.userData.flug = (k.userData.flug ?? 0) + 1;
    k.position.copy(o.p);
    k.rotation.set(o.rx, 0, 0);
    k.scale.setScalar(o.s);
  };
  const pose = (k) => ({ p: k.position.clone(), rx: k.rotation.x, s: k.scale.x });
  function fliege(k, nach, dauer, hoch, kurve) {
    const nr = (k.userData.flug = (k.userData.flug ?? 0) + 1), // ein neuer Flug löst den alten ab
      von = pose(k);
    return lauf(
      dauer,
      (t) => {
        if (k.userData.flug !== nr) return;
        k.position.lerpVectors(von.p, nach.p, t);
        k.position.y += Math.sin(PI * t) * hoch;
        k.rotation.set(von.rx + (nach.rx - von.rx) * t, 0, ruhig ? 0 : Math.sin(PI * t) * 0.3);
        k.scale.setScalar(von.s + (nach.s - von.s) * t);
      },
      kurve,
    );
  }
  function neueKarte(ziffer, bei) {
    const k = M.karte(ziffer);
    k.position.copy(bei.position);
    k.position.y += 0.9 * bei.scale.x;
    k.scale.setScalar(0.3);
    k.rotation.x = -0.6;
    szene.add(k);
    karten.push(k);
    return k;
  }
  const winke = (f, arm) => {
    if (!ruhig) void lauf(0.45, (t) => (f.userData.arme[arm].rotation.x = -Math.sin(t * PI) * 2.6), KURVE.gerade);
  };
  /** Karte in Kiste ort der Seite (0 wir, 1 sie) */
  async function inKiste(k, seite, ort, dauer) {
    const grp = gruppen[seite],
      e = epoche;
    k.userData.soll = null;
    grp.attach(k);
    await fliege(k, kistenPose(ort), dauer, seite ? 0.7 : 0.9, (t) => t ** 1.6);
    if (e !== epoche) return;
    const kiste = kisten[seite][ort],
      m = kiste.getWorldPosition(V());
    efx.staub([m.x, m.y + 0.2, m.z + 0.4 * grp.scale.x], seite ? 0.7 : 1.1);
    if (!seite) wackle(0.05);
    if (!ruhig)
      void lauf(
        0.26,
        (t) => {
          const q = Math.sin(t * PI) * 0.16;
          kiste.scale.set(1 + q * 0.6, 1 - q, 1 + q * 0.6);
        },
        KURVE.gerade,
      );
  }
  async function zumHai(k, dauer) {
    const e = epoche,
      h = T.hai.position;
    k.userData.soll = null;
    szene.attach(k);
    maul = 1.9;
    await fliege(k, { p: V(h.x, 0.9, h.z + 0.4), rx: -1.4, s: k.scale.x * 0.55 }, dauer, 0.9, KURVE.gerade);
    k.removeFromParent();
    if (e !== epoche) return;
    klang.klack();
    maul = -0.6;
    efx.platsch([h.x, 0, h.z + 0.6], 0.7);
    wackle(0.1);
    void w.warte(0.35).then(() => {
      if (e !== epoche) return;
      haiSoll = HAI_TIEF * T.hai.scale.x;
      efx.ring([h.x, 0, h.z], 1.6);
    });
  }

  // ---------- Schuss ----------
  const los = (m, eigen = true) => {
    m.userData.eigen = eigen; // darf beim Aufräumen aus dem Speicher
    szene.add(m);
    lose.push(m);
    return m;
  };
  let kugelform = null;
  const kugel = (farbe) => {
    const m = new THREE.Mesh(
      (kugelform ??= new THREE.SphereGeometry(0.3, 16, 12)),
      new THREE.MeshStandardMaterial({ color: "#2d323b", roughness: 0.35, emissive: farbe, emissiveIntensity: 0.35 }),
    );
    m.castShadow = true;
    return los(m);
  };
  const flug = (m, a, b, hoch, dauer, spur) => {
    let i = 0;
    return lauf(
      dauer,
      (t) => {
        m.position.lerpVectors(a, b, t);
        m.position.y += Math.sin(PI * t) * hoch;
        if (spur && ++i % 2 === 0) efx.rauch(m.position.toArray(), [0, 0, 0], 1, 0.12);
      },
      KURVE.gerade,
    );
  };
  async function abschuss(seite, x) {
    const e = epoche,
      kan = seite ? T.kanone2 : T.kanone,
      [, , z0, , dr0] = P[seite ? "kanone2" : "kanone"],
      dreh = Math.atan2(kan.position.x - x, Math.abs(kan.position.z)) * 0.8,
      soll = seite ? PI - dreh : dreh,
      rohr = kan.userData.rohr;
    await lauf(0.4, (t) => {
      kan.rotation.y = dr0 + (soll - dr0) * t;
      rohr.rotation.x = 0.24 + 0.43 * t;
    });
    if (e !== epoche) return null;
    kan.updateMatrixWorld(true);
    const m = rohr.localToWorld(V(0, 0, -1.2)),
      v = m.clone().sub(kan.position).normalize();
    klang.wumms();
    wackle(0.2);
    efx.feuer(m.toArray(), 16, 0.3);
    efx.rauch(m.toArray(), [v.x * 5, 2, v.z * 5], 20, 0.22);
    void lauf(0.7, (t) => (kan.position.z = z0 + (seite ? -0.7 : 0.7) * Math.sin(PI * t ** 0.45)), KURVE.gerade).then(() =>
      lauf(0.5, (t) => {
        kan.position.z = z0;
        kan.rotation.y = soll + (dr0 - soll) * t;
        rohr.rotation.x = 0.67 - 0.43 * t;
      }),
    );
    return m;
  }

  // ---------- Ständige Bewegungen ----------
  const figuren = [T.wir, T.sie];
  w.jeBild((dt, t) => {
    for (let i = 0; i < 11; i++) {
      const x = strahlX(i / 10);
      _o.position.set(x, 0.05 + (ruhig ? 0 : Math.sin(t * 1.7 + x * 0.9) * 0.05), 0);
      _o.rotation.set(0, 0, ruhig ? 0 : Math.sin(t * 1.3 + x) * 0.07);
      _o.updateMatrix();
      bojen.setMatrixAt(i, _o.matrix);
    }
    bojen.instanceMatrix.needsUpdate = true;
    richteSchiff();
    const h = T.hai;
    h.position.y += (haiSoll - h.position.y) * Math.min(1, dt * 6);
    h.visible = h.position.y > HAI_TIEF * h.scale.x * 0.85;
    h.userData.ober.rotation.x = -(0.25 + 0.3 * maul + (ruhig ? 0 : Math.sin(t * 2) * 0.05));
    h.userData.unter.rotation.x = 0.08 * maul;
    wackel *= Math.exp(-6 * dt);
    szene.position.set(Math.sin(t * 61) * wackel, Math.sin(t * 53 + 1) * wackel, 0);
    if (ruhig) return;
    if (haiSoll > -0.3) h.rotation.z = Math.sin(t * 1.4) * 0.06;
    T.schiff.userData.flagge.userData.weh(t);
    T.schiff.rotation.z = Math.sin(t * 1.1) * 0.035 + (T.schiff.userData.kipp ?? 0);
    T.schiff.rotation.x = Math.sin(t * 0.8) * 0.04;
    figuren.forEach((f, o) => {
      const u = f.userData;
      u.leib.scale.y = 1 + Math.sin(t * 2.4 + o * 2) * 0.018;
      u.kopf.rotation.z = Math.sin(t * 0.9 + o * 2) * 0.06;
      u.kopf.position.y = 1.36 + Math.sin(t * 2.4 + o * 2) * 0.014;
      u.lider.visible = (t + o * 1.7) % 3.9 < 0.13;
    });
  });

  // ---------- Rechtecke in Pixeln ----------
  const _p = V(0, 0, 0);
  function umriss(punkte) {
    let a = 1e9,
      b = 1e9,
      c = -1e9,
      d = -1e9;
    for (const p of punkte) {
      const q = w.schirm(p);
      a = Math.min(a, q.x);
      b = Math.min(b, q.y);
      c = Math.max(c, q.x);
      d = Math.max(d, q.y);
    }
    return { x: a, y: b, b: c - a, h: d - b };
  }
  const s = {
    w,
    efx,
    form: () => form,
    /** Punkt im Bild unter der Stelle a (0 bis 1) des Strahls, in der Höhe der Zeile z */
    unter(a, z) {
      const x = strahlX(a);
      return { x: w.schirm(_p.set(x, 0, 0)).x, y: w.schirm(_p.set(x, 0, z)).y };
    },
    /** Zeilen (z) der Bojenzahlen, des Streifens und der Maßseile */
    zeile: () => zeile,
    /** Zeilen so legen, dass Schrift von `schilder` und `tafel` Pixeln Höhe hineinpasst */
    setzeZeilen(schilder, tafel) {
      const y = (z) => w.schirm([0, 0, z]).y,
        je = Math.max(1, y(2.5) - y(1.5)),
        a = schilder / je,
        b = Math.max(0.7, tafel / je);
      zeile = { schilder: 0.92 + a / 2, wir: 0.96 + a + b / 2, sie: 1.04 + a + b * 1.5, dick: b };
      strichTeil(marke.children[1], 0.96 + a, 1.04 + a + b * 2);
      band.position.z = zeile.wir;
      band.scale.y = b;
    },
    gezoomt: () => !!nah,
    kiste(i) {
      const g = T.kisten,
        k = g.scale.x,
        x = g.position.x + kx(i) * k,
        { y, z } = g.position;
      return umriss([
        [x - 0.75 * k, y + 1.55 * k, z],
        [x + 0.75 * k, y + 1.55 * k, z],
        [x - 0.75 * k, y - (form === "quer" ? 0 : 0.3), z + 0.7 * k],
        [x + 0.75 * k, y - (form === "quer" ? 0 : 0.3), z + 0.7 * k],
      ]);
    },
    hai() {
      const { x, z } = T.hai.position,
        k = T.hai.scale.x;
      return umriss([
        [x, 0, z + 1.5 * k],
        [x - 0.95 * k, 0, z],
        [x + 0.95 * k, 0, z],
        [x, 1.35 * k, z - 0.3 * k],
        [x, 0, z + 1.1 * k],
      ]);
    },
    karteOrt() {
      const { p, s: k } = zugPose(),
        q = w.schirm(p),
        m = w.massstab(P.zug.slice(0, 3)) * k;
      return { x: q.x - 0.6 * m, y: q.y - 0.67 * m, b: 1.2 * m, h: 1.34 * m };
    },
    schiff() {
      richteSchiff();
      const x = T.schiff.position.x,
        k = P.schiff;
      return umriss([
        [x - 1.6 * k, 0, P.fahrt + 0.5],
        [x + 1.7 * k, 3.4 * k, P.fahrt],
      ]);
    },
    bandOrt: () => {
      const { a, b } = band.userData;
      return { l: s.unter(a, zeile.wir), r: s.unter(b, zeile.wir) };
    },

    /** Kisten für diese Partie: namen (vorn die größte Stelle), hut 1 bis 3 */
    richte(namen, hut) {
      n = namen.length;
      kisten.forEach((reihe, k) =>
        reihe.forEach((kiste, i) => {
          kiste.visible = i < n;
          if (i >= n) return;
          kiste.position.x = kx(i);
          const m = kiste.userData.schild.material;
          m.map = M.schild(namen[i], k ? M.SIE : M.WIR);
          m.needsUpdate = true;
        }),
      );
      for (const g of gruppen) g.scale.setScalar(masstab(g));
      T.sie.userData.huete.forEach((h, i) => (h.visible = i === hut - 1));
    },
    /** Alles weg, was zu einem Schuss gehört. Laufende Bewegungen werden wirkungslos. */
    raeume() {
      epoche++;
      for (const k of karten) k.removeFromParent();
      for (const m of lose) {
        m.removeFromParent();
        if (m.userData.eigen) m.material.dispose();
      }
      karten = [];
      lose = [];
      band.visible = marke.visible = false;
      haiSoll = HAI_TIEF * T.hai.scale.x;
      maul = 0;
      s.raender(null);
      T.schiff.visible = false;
      T.schiff.userData.kipp = 0;
      for (const [k, dr] of [
        ["kanone", 0],
        ["kanone2", 0],
        ["wir", 0],
        ["sie", 0],
      ]) {
        T[k].position.fromArray(P[k]);
        T[k].rotation.y = P[k][4] + dr;
        if (T[k].userData.rohr) T[k].userData.rohr.rotation.x = 0.24;
      }
      for (const f of figuren) {
        f.userData.kopf.rotation.x = 0;
        f.userData.arme.forEach((a) => a.rotation.set(0, 0, 0));
      }
      for (const reihe of kisten) for (const k of reihe) k.scale.setScalar(1);
      if (nah) void zeige(null, 0.5);
    },
    /** Boote nach Spielstand: [wir, sie] */
    boote(stand) {
      [T.boot, T.boot2].forEach((b, k) => {
        b.scale.setScalar(P[k ? "boot2" : "boot"][3]);
        b.userData.teile.forEach((t, i) => (t.visible = i < stand[k]));
        b.userData.geist.forEach((t, i) => (t.visible = i >= stand[k]));
      });
    },
    /** Das Schiff segelt an die Stelle a */
    async schiffKommt(a, dauer) {
      const e = epoche,
        x1 = strahlX(a),
        x0 = x1 < 0 ? -15 : 15,
        dir = x0 < 0 ? 1 : -1;
      stelle = x0;
      T.schiff.visible = true;
      T.schiff.scale.set(P.schiff * dir, P.schiff, P.schiff);
      T.schiff.userData.flagge.scale.x = dir;
      haiSoll = 0;
      await lauf(ruhig ? 0.01 : dauer, (t) => (stelle = x0 + (x1 - x0) * t), KURVE.raus);
      if (e !== epoche) return;
      marke.position.x = x1;
      marke.visible = true;
      richteSchiff();
      efx.ring([T.schiff.position.x, 0, P.fahrt], 1.8);
    },
    async schiffFaehrt(dauer) {
      const x0 = stelle,
        x1 = T.schiff.scale.x > 0 ? 16 : -16;
      marke.visible = false;
      await lauf(ruhig ? 0.01 : dauer, (t) => (stelle = x0 + (x1 - x0) * t), KURVE.rein);
    },
    /** Neue Karte für das Kind, fliegt an ihren Platz vor den Kisten */
    async zieh(ziffer, dauer) {
      const k = neueKarte(ziffer, T.wir);
      k.userData.soll = zugPose;
      winke(T.wir, 1);
      await fliege(k, zugPose(), dauer, 0.8, KURVE.raus);
      return k;
    },
    /** Karte liegt schon in der Kiste, ohne Flug */
    liegt(seite, ort, ziffer) {
      const k = neueKarte(ziffer, seite ? T.sie : T.wir);
      gruppen[seite].add(k);
      setz(k, kistenPose(ort));
    },
    /** Die Piratin winkt und hüpft: sie spielt mit */
    gruss() {
      if (ruhig) return;
      const y0 = P.sie[1];
      winke(T.sie, 0);
      void lauf(0.9, (t) => (T.sie.position.y = y0 + Math.abs(Math.sin(t * PI * 2)) * 0.5), KURVE.gerade).then(() => winke(T.sie, 0));
    },
    /** Karte zurück an ihren Platz, nach einem abgebrochenen Ziehen */
    zurueck: (k) => fliege(k, zugPose(), 0.2, 0),
    /** Karte unter den Finger (Pixel der Bühne) */
    fuehre(k, e) {
      k.userData.flug = (k.userData.flug ?? 0) + 1;
      const p = zugPose().p,
        vor = w.kamera.getWorldDirection(V(0, 0, 0)).negate(),
        q = w.aufEbene(e, vor.dot(p), vor.toArray());
      if (q) k.position.copy(q);
    },
    /** Karte legen: ort = Kiste oder n für den Hai */
    lege: (k, ort, dauer) => (ort === n ? zumHai(k, dauer) : inKiste(k, 0, ort, dauer)),
    /** Die Piratin legt dieselbe Ziffer bei sich */
    async sieLegt(ziffer, ort, dauer) {
      const k = neueKarte(ziffer, T.sie),
        e = epoche;
      k.scale.setScalar(0.5);
      winke(T.sie, ort === n ? 1 : 0);
      if (ort < n) return inKiste(k, 1, ort, dauer);
      await fliege(k, { p: V(T.sie.position.x + 2.6, 0, T.sie.position.z + 3.2), rx: -2, s: 0.6 }, dauer * 1.3, 2.2, KURVE.gerade);
      k.removeFromParent();
      if (e === epoche) efx.platsch([k.position.x, 0, k.position.z], 0.5);
    },
    /** Rahmen auf den Kisten, in die gelegt werden darf. ueber = Kiste (oder Hai) unter dem Finger */
    raender(orte, ueber = null) {
      kisten[0].forEach((k, i) => {
        const m = k.userData.rand;
        m.visible = !!orte?.includes(i);
        m.material.color.set(i === ueber ? "#ffd23e" : "#ffffff");
      });
      if (orte) maul = ueber === n ? 1 : 0;
    },
    /** Streifen auf dem Wasser von a bis b, null räumt ihn weg */
    streifen(ab, dauer = 0.35) {
      if (!ab) return void (band.visible = false);
      const u = band.userData,
        von = band.visible ? [u.a, u.b] : ab;
      band.visible = true;
      [u.a, u.b] = ab;
      const nr = (u.nr = (u.nr ?? 0) + 1);
      void lauf(
        dauer,
        (t) => {
          if (u.nr !== nr) return;
          const a = von[0] + (ab[0] - von[0]) * t,
            b = von[1] + (ab[1] - von[1]) * t;
          band.scale.set(Math.max(0.12, 20 * (b - a)), zeile.dick, 1);
          band.position.set(strahlX((a + b) / 2), 0.1, zeile.wir);
        },
        KURVE.raus,
      );
    },
    jubelKurz: (ort) => {
      const m = kisten[0][ort].getWorldPosition(V(0, 0, 0));
      efx.funken([m.x, m.y + 1.6, m.z]);
    },
    /** Lunte brennt */
    async lunte() {
      const e = epoche,
        p = T.kanone.userData.rohr.localToWorld(V(0, 0.56, 0.5)).toArray();
      klang.rausch({ dauer: 0.45, staerke: 0.12, von: 3000, bis: 5200 });
      for (let i = 0; i < 3 && e === epoche; i++) {
        efx.funken(p, "#ffd23e", 6);
        await w.warte(0.12);
      }
    },
    /** Ein Schuss auf Stelle a, danach das Maßseil zum Schiff. Gibt die Kugel zurück. */
    async schuss(seite, a, beiEinschlag) {
      const e = epoche,
        z = seite ? zeile.sie : zeile.wir,
        x = strahlX(a),
        m = await abschuss(seite, x);
      if (!m) return null;
      const k = kugel(seite ? "#d13a2c" : "#1c6fd0");
      klang.ton(1100, { dauer: 1.1, staerke: 0.03, bis: 380, nach: 0.1 });
      await flug(k, m, V(x, 0, 0), 5.2, 1.25, true);
      if (e !== epoche) return null;
      k.visible = false;
      klang.platsch();
      efx.platsch([x, 0, 0], 1.15);
      wackle(0.1);
      beiEinschlag();
      const xs = stelle;
      if (Math.abs(x - xs) > 0.02) {
        const d = Math.abs(x - xs),
          dick = form === "quer" ? 1 : 1.5,
          // heller Rand unter der Farbe: hebt sich von Wasser und Sand ab
          teile = [
            ["#fffaf0", 0.09 * dick, 5],
            [seite ? M.SIE : M.WIR, 0, 6],
          ].map(([farbe, rand, ordnung]) => {
            const strich = (b, t, q) => {
              const g = los(flaeche(b, t, farbe, ordnung, true));
              g.position.set(q, 0.13, z);
              return g;
            };
            return { rand, seil: strich(1, 0.13 * dick + rand, x), enden: [x, xs].map((q) => strich(0.09 * dick + rand, 0.5 + rand, q)) };
          });
        for (const t of teile) t.enden[1].visible = false;
        await lauf(
          0.4,
          (t) => {
            for (const { seil, rand } of teile) {
              seil.scale.x = Math.max(0.02, d * t + rand);
              seil.position.x = x + ((xs - x) * t) / 2;
            }
          },
          KURVE.raus,
        );
        for (const t of teile) t.enden[1].visible = true;
      }
      return k;
    },
    /** Zusammenstoß in der Luft, wenn beide dieselbe Zahl haben */
    async zusammenstoss() {
      const xs = T.schiff.position.x,
        e = epoche,
        ms = await Promise.all([abschuss(0, xs), abschuss(1, xs)]);
      if (e !== epoche || !ms[0]) return;
      const ks = [kugel("#1c6fd0"), kugel("#d13a2c")];
      await Promise.all(ks.map((k, i) => flug(k, ms[i], V(xs + (i ? 0.3 : -0.3), 4.2, P.fahrt), 1.2, 0.9, true)));
      if (e !== epoche) return;
      ks.forEach((k) => (k.visible = false));
      klang.wumms();
      efx.stern([xs, 4.2, P.fahrt + 0.4], 2.6);
      efx.feuer([xs, 4.2, P.fahrt], 34, 0.22);
      efx.rauch([xs, 4.2, P.fahrt], [0, 1, 0], 26, 0.4);
      wackle(0.35);
    },
    /** Die nähere Kugel springt über das Wasser ins Schiff */
    async treffer(k) {
      const e = epoche,
        x = k.position.x,
        xs = T.schiff.position.x,
        zs = P.fahrt,
        h = Math.min(3, 1 + Math.floor(Math.abs(x - xs) / 2.2));
      k.visible = true;
      for (let i = 0; i < h; i++) {
        const letzter = i === h - 1,
          bis = V(x + ((xs - x) * (i + 1)) / h, letzter ? 0.75 : 0.1, letzter ? zs + 0.3 : (zs * (i + 1)) / h);
        await flug(k, k.position.clone(), bis, h === 1 ? 2.4 : 1.5, 0.36);
        if (e !== epoche) return;
        if (!letzter) efx.platsch([bis.x, 0, bis.z], 0.45);
      }
      k.visible = false;
      klang.wumms();
      klang.rausch({ dauer: 0.5, staerke: 0.2, von: 1400, bis: 300 });
      wackle(0.4);
      efx.stern([xs, 1.5, zs + 1], 2.5);
      efx.feuer([xs, 1, zs + 0.5], 30, 0.2);
      efx.splitter([xs, 1, zs + 0.5], 40);
      efx.rauch([xs, 1.2, zs + 0.4], [0, 1.5, 0], 20, 0.3);
      const dir = Math.sign(T.schiff.scale.x);
      void lauf(0.9, (t) => (T.schiff.userData.kipp = Math.sin(t * 9) * 0.32 * (1 - t) * dir), KURVE.gerade);
    },
    /** Aus dem Treffer wird ein Teil des eigenen Boots. seite 0 oder 1, nr = welches Teil */
    async teil(seite, nr) {
      const e = epoche,
        b = seite ? T.boot2 : T.boot,
        g = P[seite ? "boot2" : "boot"][3],
        fest = b.userData.teile[nr],
        k = los(fest.clone(), false),
        xs = T.schiff.position.x;
      k.visible = true;
      await lauf(0.7, (t) => {
        k.position.set(xs + (b.position.x - xs) * t, 1 + (b.position.y - 1) * t + Math.sin(PI * t) * 4.5, P.fahrt + (b.position.z - P.fahrt) * t);
        k.rotation.y = t * 2 * PI + b.rotation.y;
        k.scale.setScalar(g);
      });
      if (e !== epoche) return;
      k.removeFromParent();
      fest.visible = true;
      b.userData.geist[nr].visible = false;
      efx.funken([b.position.x, 1.4, b.position.z], seite ? "#ffb09a" : "#8fd0ff", 24);
      void lauf(0.35, (t) => b.scale.setScalar(g * (1 + Math.sin(t * PI) * 0.18)));
    },
    /** Freude der einen, Enttäuschung der anderen Seite */
    freue(seite, male = 3) {
      const e = epoche,
        f = figuren[seite],
        o = figuren[1 - seite].userData,
        y0 = P[seite ? "sie" : "wir"][1];
      void lauf(1.9, (t) => (o.kopf.rotation.x = 0.5 * Math.min(1, t * 6, (1 - t) * 5)), KURVE.gerade);
      void (async () => {
        f.userData.arme.forEach((a, k) => (a.rotation.z = (k ? 1 : -1) * 2.4));
        for (let i = 0; i < male && e === epoche; i++) {
          if (ruhig) await w.warte(0.4);
          else await lauf(0.36, (t) => (f.position.y = y0 + Math.sin(t * PI) * 0.75), KURVE.gerade);
        }
        if (e === epoche) f.userData.arme.forEach((a) => (a.rotation.z = 0));
      })();
    },
    feier(seite) {
      const b = seite ? T.boot2 : T.boot;
      for (const d of [-1.4, 1.4]) efx.konfetti([b.position.x + d, 1, b.position.z]);
      s.freue(seite, 6);
    },
    /** Kamera auf die Stellen a..b des Strahls, null zeigt wieder alles */
    fahre(ab, dauer) {
      if (ruhig) return Promise.resolve();
      if (!ab) return zeige(null, dauer);
      const x0 = strahlX(Math.min(...ab)),
        x1 = strahlX(Math.max(...ab)),
        h = Math.max(form === "hoch" ? 5.6 : 6.4, (x1 - x0) / 2 + 2.4);
      if (h > 9) return Promise.resolve();
      return zeige({ x: Math.max(-10.6 + h, Math.min(10.6 - h, (x0 + x1) / 2)), h }, dauer);
    },
    beende: () => w.beende(),
  };
  s.raeume();
  s.boote([0, 0]);
  return s;
}
