// 3D-Bühne: Steine im Lavasee, Springerin, Drache, Edelsteine und ihre Bewegungen. Kennt keine Regeln.
import * as THREE from "three";
import { KURVE, baueWelt } from "../../spielwerk/welt.js";
import { zahl } from "../../spielwerk/satz.js";
import { EDEL, baueDrache, baueEdelstein, baueHeldin } from "./figuren.js";
import { OBEN, RADIUS, baueHimmel, baueLava, baueUfer, baueZeichen, steinForm } from "./see.js";

const D = 1.2, // Abstand der Steine
  GLUT = [0xffd35a, 0xff8a2a, 0xf2500f, 0xffb347],
  FUNKEL = [0x8ff4f8, 0x35d6e0, 0xffffff, 0x1fa9c9];

export function baueSzene(r) {
  const w = baueWelt(r, {
    himmel: 0x2a1c36,
    umgebung: 0.34,
    sonne: { farbe: 0xffd9b0, staerke: 2.1, ort: [-5, 13, 11] },
    licht: { oben: 0xcdb8e8, unten: 0xff7a33, staerke: 1.25 },
    schatten: 13,
    nebel: { farbe: 0x5b2338, von: 1.12, bis: 2.7, relativ: true },
  });
  const { szene } = w,
    schilder = r.$("schilder"),
    lava = baueLava(),
    himmel = baueHimmel(),
    zeichen = baueZeichen(),
    held = baueHeldin(),
    drache = baueDrache();
  szene.add(lava, himmel, held, drache);
  const h = held.userData,
    dr = drache.userData;
  // Blase vor der Nase des schlafenden Drachen
  const blase = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 18),
    new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.42, roughness: 0.05, clearcoat: 1, depthWrite: false }));
  dr.kopf.add(blase);

  let N = 0, // Anzahl der Steine
    steine = [], // { g, schild, weg }
    edel = new Map(),
    fliegend = new Set(), // Edelsteine auf dem Weg aus dem Bild
    ufer = null,
    hier = 0, // Stein der Heldin
    dStein = null, // Stein des Drachen, null: schläft am Ufer
    anfang = null, // Stein des Drachen zu Beginn
    links = 0,
    gross = 1, // Figuren am Handy größer
    zack = 0.16, // Versatz der Steine nach vorn und hinten
    drehZiel = 0.4,
    gefangen = false,
    bogen = null,
    rauch = 0,
    wahl = null, // Steine zur Auswahl beim Freisprung
    karte = 0; // so viele Pixel oben gehören gerade der Erklärkarte

  const ortX = (i) => i * D,
    ortZ = (i) => (Math.round(i) % 2 ? -1 : 1) * zack,
    ortZwischen = (i) => {
      const a = Math.floor(i), t = i - a;
      return ortZ(a) * (1 - t) + ortZ(a + 1) * t;
    },
    platz = (i) => [ortX(i), OBEN, Number.isInteger(i) ? ortZ(i) : ortZwischen(i)],
    drachenOrt = (d) => [ortX(d) - 0.12 * gross, d < 0 ? -0.32 : -0.02, ortZ(d) * 0.6 - 0.12];

  // ---------- Glut und Rauch ----------
  const FUNKEN = w.ruhig ? 0 : 46,
    fp = new Float32Array(Math.max(1, FUNKEN) * 3),
    fs = Array.from({ length: FUNKEN }, () => ({ x: Math.random(), z: Math.random(), t: Math.random() * 6, v: 0.35 + Math.random() * 0.5 })),
    fg = new THREE.BufferGeometry();
  fg.setAttribute("position", new THREE.BufferAttribute(fp, 3));
  const flug = new THREE.Points(fg, new THREE.PointsMaterial({ map: zeichen.schein, color: 0xffa347, size: 0.13, transparent: true, opacity: 0.85,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  flug.frustumCulled = false;
  if (FUNKEN) szene.add(flug);
  const puffStoff = new THREE.SpriteMaterial({ map: zeichen.schein, color: 0x4a3b48, transparent: true, opacity: 0.6, depthWrite: false });
  function puff(ort, { gr = 0.5, hoch = 1, dauer = 0.9, farbe = 0x5a4856, deck = 0.55 } = {}) {
    const s = new THREE.Sprite(puffStoff.clone());
    s.material.color.set(farbe);
    s.position.set(...ort);
    szene.add(s);
    const dx = (Math.random() - 0.5) * 0.5;
    void w.lauf(dauer, (k) => {
      s.position.set(ort[0] + dx * k, ort[1] + hoch * k, ort[2]);
      s.scale.setScalar(gr * (0.5 + k * 1.1));
      s.material.opacity = deck * (1 - k) * Math.min(1, k * 6);
    }, KURVE.raus, 0, true).then(() => (s.removeFromParent(), s.material.dispose()));
  }

  let puffZeit = 0;
  const v3 = new THREE.Vector3();
  w.jeBild((dt, zeit) => {
    lava.material.uniforms.zeit.value = zeit;
    if (ufer) {
      ufer.userData.fall.material.uniforms.zeit.value = zeit;
      ufer.userData.schein.material.opacity = 0.52 + Math.sin(zeit * 0.9) * 0.08;
    }
    h.lebe(dt, zeit);
    dr.lebe(dt, zeit);
    if (gefangen) {
      dr.maul.getWorldPosition(v3);
      held.position.set(v3.x + 0.26 * gross, v3.y - 0.95 * held.scale.y, v3.z + 0.1);
      held.rotation.z = Math.sin(zeit * 4.5) * 0.14;
    }
    held.rotation.y += (drehZiel - held.rotation.y) * Math.min(1, dt * 14);
    blase.visible = dStein === null;
    const a = 0.5 + 0.5 * Math.sin(zeit * 1.1);
    blase.scale.setScalar(0.35 + a * 0.85);
    blase.position.set(1.02 + a * 0.12, 0.2, 0.18);
    for (const s of steine) {
      if (!s.weg) s.g.position.y = Math.sin(zeit * 0.9 + s.i * 1.9) * 0.018;
      if (s.risse.visible) s.risse.material.opacity = 0.82 + Math.sin(zeit * 3.2) * 0.16;
      if (s.ring.visible) s.ring.scale.setScalar(1 + Math.sin(zeit * 3) * 0.04);
    }
    for (const [i, e] of edel)
      if (!e.userData.fliegt) {
        // steckt im Stein und blitzt ab und zu auf
        e.userData.stein.material.emissiveIntensity = 0.75 + 0.75 * Math.max(0, Math.sin(zeit * 0.9 + i * 2.1)) ** 24;
      }
    fs.forEach((f, i) => {
      f.t += dt * f.v;
      if (f.t > 5) ((f.t = 0), (f.x = Math.random()), (f.z = Math.random()));
      fp.set([-4 + f.x * (N * D + 8) + Math.sin(f.t * 2 + i) * 0.25, f.t * 0.95, -5.4 + f.z * 9], i * 3);
    });
    fg.attributes.position.needsUpdate = true;
    if (rauch > 0 && (puffZeit -= dt) < 0) {
      rauch -= 0.2;
      puffZeit = 0.2;
      puff([held.position.x - 0.1, held.position.y + 0.5 * gross, held.position.z - 0.1], { gr: 0.55 * gross, hoch: 1.1 * gross, dauer: 1.1 });
    }
    for (const s of steine) setzeSchild(s);
  });

  // ---------- Schilder: Sprungweite bis zu jedem Stein ----------
  function setzeSchild(s) {
    const p = w.schirm([s.g.position.x, 0.02, s.g.position.z + RADIUS * 0.86 * s.g.scale.z]),
      t = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,0)`;
    if (s.t !== t) s.schild.style.transform = s.t = t;
  }
  function beschrifte() {
    for (const s of steine) {
      s.schild.textContent = zahl(s.i - hier);
      s.schild.className = "weite" + (s.i === hier ? " null" : "") + (s.weg ? " weg" : "") + (wahl?.includes(s.i) ? " wahl" : "");
    }
  }

  // ---------- Aufbau ----------
  function masse() {
    const f = r.frei(),
      quer = f.b / Math.max(1, f.h);
    links = anfang === null ? -3.5 : Math.min(-2.2, ortX(anfang) - 3.05); // bleibt fest, auch wenn der Drache vorrückt
    const breite = (N - 1) * D + 1.1 - links,
      px = f.b / breite;
    gross = Math.min(1.8, Math.max(1.22, (quer < 1.7 ? 92 : 74) / (px * 1.55)));
    if (f.h < 300) gross = Math.min(gross, 1.55);
    zack = quer < 1.7 ? 0.8 : px < 40 ? 0.6 : 0.2;
    return { f, quer, px };
  }
  function kamera(dauer = 0) {
    const { f, quer } = masse(),
      oben = OBEN + 1.75 * gross + (karte ? 0.1 : quer > 1.7 ? 1.7 : 1.9);
    himmel.position.x = ortX((N - 1) / 2);
    return w.zeige({ min: [links, -0.25, -0.6 - zack], max: [ortX(N - 1) + 0.95, oben, 0.7 + zack], richtung: [0, quer > 1.7 ? 0.4 : 0.6, 1],
      rand: f.b < 560 || f.h < 340 ? [2 + karte, 4, 16, 4] : [10, 16, 30, 16] }, dauer);
  }
  /** alles an seinen Platz (Beginn, Größenwechsel) */
  function stelleAuf() {
    if (!N) return;
    void kamera();
    held.scale.setScalar(gross);
    drache.scale.setScalar(1.02 + (gross - 1) * 0.55);
    for (const s of steine) {
      s.g.position.x = ortX(s.i);
      s.g.position.z = ortZ(s.i);
      s.g.scale.set(...(zack > 0.5 ? [1.3, 1, 1.22] : [1.08, 1, 1.05]));
    }
    for (const [i, e] of edel) if (!e.userData.fliegt) setzeEdel(e, i);
    if (!lebtGerade) {
      if (!gefangen) held.position.set(...platz(hier));
      setzeDrache();
    }
  }
  /** aus der Liste nehmen, die Bewegung hinaus gehört dem Aufrufer */
  function nimmEdel(i) {
    const e = edel.get(i);
    if (!e) return null;
    edel.delete(i);
    fliegend.add(e);
    e.userData.fliegt = true;
    return e;
  }
  const fort = (e) => (fliegend.delete(e), w.entsorge(e));
  function setzeEdel(e, i) {
    const g = Math.min(1.5, gross) * 1.25;
    e.position.set(ortX(i), OBEN + 0.24 * g, ortZ(i));
    e.scale.setScalar(g);
    e.rotation.set(0.1, i * 1.3, i % 2 ? 0.12 : -0.1);
  }
  function setzeDrache() {
    if (dStein === null) (drache.position.set(-1.35, 0.1, -2.3), (drache.rotation.y = -0.1));
    else (drache.position.set(...drachenOrt(dStein)), (drache.rotation.y = 0));
  }
  let lebtGerade = 0; // eine Bewegung läuft: Größenwechsel darf ihr nicht dazwischenfunken
  const spiele = async (tu) => {
    lebtGerade++;
    await tu();
    lebtGerade--;
  };

  function neu({ steine: n, start, drache: d, edel: liste, saat = 1 }) {
    for (const s of steine) (s.g.removeFromParent(), s.schild.remove());
    for (const e of [...edel.values(), ...fliegend]) w.entsorge(e);
    fliegend.clear();
    if (ufer) w.entsorge(ufer);
    bogenWeg();
    lebtGerade = 0;
    N = n;
    hier = start;
    dStein = anfang = d;
    gefangen = false;
    wahl = null;
    rauch = 0;
    masse();
    steine = Array.from({ length: N }, (_, i) => {
      const g = new THREE.Group(),
        flach = (r0, farbe, karte, mehr) => {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(r0 * 2, r0 * 2), new THREE.MeshBasicMaterial({ map: karte, color: farbe, transparent: true,
            depthWrite: false, toneMapped: false, ...mehr }));
          m.rotation.x = -Math.PI / 2;
          return m;
        },
        schein = flach(0.98, 0xffb13d, zeichen.schein, { blending: THREE.AdditiveBlending, opacity: 0.62 }),
        risse = flach(RADIUS * 0.94, 0xffffff, zeichen.risse),
        ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.5, 40), new THREE.MeshBasicMaterial({ color: EDEL, toneMapped: false }));
      schein.position.y = 0.012;
      risse.position.y = OBEN + 0.014;
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = OBEN + 0.02;
      risse.visible = ring.visible = false;
      g.add(steinForm(i % 5), schein, risse, ring);
      g.children[0].rotation.y = i * 2.4;
      szene.add(g);
      const schild = document.createElement("span");
      schilder.append(schild);
      return { i, g, schild, risse, ring, weg: d !== null && i < d };
    });
    for (const s of steine) if (s.weg) (s.g.visible = false);
    edel = new Map(liste.map((i) => {
      const e = baueEdelstein();
      szene.add(e);
      return [i, e];
    }));
    ufer = baueUfer(ortX((N - 1) / 2), ortX(N - 1) / 2, saat);
    szene.add(ufer);
    dr.schlafe(d === null);
    dr.maulAuf(0);
    dr.schau(0.35);
    dr.stolz(0);
    h.russ.visible = false;
    h.miene("ruhig");
    h.haltung("steh");
    held.rotation.set(0, (drehZiel = 0.4), 0);
    zeigeNaechsten();
    beschrifte();
    stelleAuf();
  }
  /** der Stein, den der Drache nach dem nächsten Sprung nimmt, glüht */
  function zeigeNaechsten(an = true) {
    for (const s of steine) s.risse.visible = an && dStein !== null && s.i === dStein + 1;
  }

  // ---------- Bogen ----------
  function bogenWeg() {
    if (bogen) w.entsorge(bogen);
    bogen = null;
  }
  const bahn = (a, b, hoehe) => (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + hoehe * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k];
  function neuerBogen(f) {
    bogenWeg();
    const kurve = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => new THREE.Vector3(...f(i / 24)))),
      g = new THREE.TubeGeometry(kurve, 72, 0.035 * gross, 8);
    bogen = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xfff0c4, transparent: true, opacity: 0.95, toneMapped: false, fog: false }));
    bogen.frustumCulled = false;
    g.setDrawRange(0, 0);
    szene.add(bogen);
    return (k) => g.setDrawRange(0, Math.floor(72 * k) * 48);
  }
  async function fliege(von, nach, hoehe, dauer, male = true) {
    const f = bahn(von, nach, hoehe),
      strich = male ? neuerBogen(f) : null;
    let letzter = 0;
    await w.lauf(dauer, (k) => {
      held.position.set(...f(k));
      strich?.(k);
      if (male && k - letzter > 0.09) {
        letzter = k;
        void w.funken(held.position.toArray().map((x, i) => (i === 1 ? x + 0.4 * gross : x)), [0xfff0c4, 0xffd35a],
          { n: 4, tempo: 0.9, dauer: 0.5, groesse: 0.07 * gross, schwere: 3, hoch: 0 });
      }
    }, KURVE.gerade);
  }

  const wende = (nach) => (drehZiel = nach > hier ? 1.0 : nach < hier ? -1.0 : 0.4);
  const absprung = async () => {
    h.haltung("hocke");
    await w.warte(0.17);
    h.haltung("flug");
    r.klang.wusch();
  };
  const weite = (a, b) => Math.abs(a - b),
    zeitFuer = (n) => Math.min(1.05, 0.44 + 0.05 * n),
    hoeheFuer = (n) => Math.min(2.5, 0.85 + 0.2 * n) * (gross > 1.2 ? 1.2 : 1);
  async function setztAuf() {
    h.haltung("hocke");
    r.klang.klack();
    void w.funken([held.position.x, OBEN + 0.05, held.position.z + 0.2], [0xcfc4d0, 0x8d7c92], { n: 8, tempo: 1.4, dauer: 0.35, groesse: 0.07 });
    await w.warte(0.1);
    h.haltung("steh");
  }

  return {
    w,
    neu,
    /** auf einen Stein. holt: dort liegt ein Edelstein */
    springe: (nach, holt) =>
      spiele(async () => {
        wende(nach);
        h.miene("ruhig");
        await absprung();
        const n = weite(hier, nach);
        await fliege(platz(hier), platz(nach), hoeheFuer(n), zeitFuer(n));
        hier = nach;
        beschrifte();
        h.russ.visible = false;
        const e = holt && nimmEdel(nach);
        if (e) {
          h.miene("froh");
          r.klang.glocke(1046);
          const o = e.position.toArray();
          void w.funken([o[0], o[1] + 0.2, o[2]], FUNKEL, { n: 26, tempo: 3, dauer: 0.8, groesse: 0.1 * gross });
          void w.lauf(0.6, (k) => {
            e.position.set(o[0], o[1] + 1.5 * gross * k, o[2]);
            e.userData.stein.rotation.y += 0.3;
            e.scale.setScalar(gross * 1.1 * (1 - k * k * k));
          }).then(() => fort(e));
        }
        await setztAuf();
        drehZiel = 0.4;
      }),
    /** in die Lava und zurück. nach darf krumm sein oder neben dem Pfad liegen */
    bade: (nach) =>
      spiele(async () => {
        const hinter = dStein !== null && nach < 0, // über den Drachen hinweg
          zuSehen = hinter ? Math.min(dStein, 0) - 1.7 : Math.max(-1.25, Math.min(N - 1 + 0.75, nach)),
          stein = hier;
        wende(nach);
        h.miene("ruhig");
        await absprung();
        const n = weite(hier, zuSehen),
          z = [ortX(zuSehen), -0.42 * gross, hinter ? 1.7 : zuSehen === nach ? ortZwischen(nach) : 0],
          a = platz(stein);
        if (hinter) dr.schau(0.2, 0.5);
        await fliege(a, z, hoeheFuer(n) + (hinter ? 0.9 : 0), zeitFuer(n) + 0.05);
        h.miene("schreck");
        h.haltung("jubel");
        h.russ.visible = true;
        r.klang.platsch();
        r.klang.rausch({ dauer: 0.9, staerke: 0.16, von: 3800, bis: 1500, nach: 0.05 });
        void w.funken([z[0], 0.1, z[2]], GLUT, { n: 34, tempo: 4.2 * Math.sqrt(gross), dauer: 0.9, groesse: 0.15 * gross });
        for (let i = 0; i < 5; i++) puff([z[0] + (i - 2) * 0.16, 0.25, z[2]], { gr: 0.8 * gross, hoch: 1.4, dauer: 1.1, farbe: 0x7a5f66 });
        await w.warte(0.3);
        rauch = 2.2;
        h.haltung("flug");
        wende(stein - (nach - stein));
        await fliege(z, a, 1.3 * gross, 0.42 + 0.03 * n, false);
        await setztAuf();
        if (hinter) dr.schau(0.35);
        h.miene("grummel");
        drehZiel = 0.4;
      }),
    /** x = 0 oder keine Lösung */
    bleibe: (huepft) =>
      spiele(async () => {
        if (huepft) {
          await absprung();
          await fliege(platz(hier), platz(hier), 0.7 * gross, 0.42);
          await setztAuf();
        } else {
          h.haltung("hocke");
          await w.warte(0.25);
          h.haltung("schulter");
        }
        h.miene("grummel");
        await w.warte(0.35);
      }),
    /** direkt zum Drachen */
    zumDrachen: (nach) =>
      spiele(async () => {
        wende(nach);
        await absprung();
        h.miene("schreck");
        const n = weite(hier, nach);
        dr.schau(0.1, -0.12);
        dr.maulAuf(1);
        const m = dr.maul.getWorldPosition(new THREE.Vector3());
        await fliege(platz(hier), [m.x + 0.26 * gross, m.y - 0.95 * gross, m.z + 0.1], hoeheFuer(n) * 0.7, zeitFuer(n));
        schnapp();
        await w.warte(0.7);
      }),
    /** rückt um n Steine vor, frisst dabei Edelsteine */
    drache: (n) =>
      spiele(async () => {
        const schritt = n > 1 ? 0.32 : 0.42;
        for (let i = 0; i < n; i++) {
          const alt = steine[dStein],
            von = drache.position.toArray();
          dStein++;
          const neuer = steine[dStein];
          if (alt) {
            alt.weg = true;
            r.klang.rausch({ dauer: 0.5, staerke: 0.12, von: 500, bis: 160 });
            void w.lauf(0.45, (k) => ((alt.g.position.y = -0.95 * k), (alt.g.rotation.z = -0.3 * k)), KURVE.rein).then(() => (alt.g.visible = false));
          }
          beschrifte();
          const ziel = drachenOrt(dStein);
          await w.lauf(schritt, (k) => drache.position.set(von[0] + (ziel[0] - von[0]) * k,
            von[1] + (ziel[1] - von[1]) * k + Math.sin(k * Math.PI) * 0.12, von[2] + (ziel[2] - von[2]) * k));
          r.klang.ton(85, { dauer: 0.2, staerke: 0.24, bis: 48 });
          for (const s of [-1, 1]) puff([ziel[0] - 1.3 + s, 0.2, ziel[2] + 0.9], { gr: 0.6, hoch: 0.5, dauer: 0.6, farbe: 0xff8a3c, deck: 0.35 });
          const e = nimmEdel(dStein);
          if (e) {
            dr.schau(0.1, 0.42);
            dr.maulAuf(1);
            await w.warte(0.14);
            const m = dr.maul.getWorldPosition(new THREE.Vector3());
            await w.fahre(e, { ort: [m.x - 0.25, m.y, m.z], gross: 0.45, bogen: 0.35 }, 0.26);
            fort(e);
            dr.maulAuf(0);
            r.klang.klack();
            void w.funken([m.x, m.y, m.z + 0.25], FUNKEL, { n: 14, tempo: 1.8, dauer: 0.5, groesse: 0.08 * gross });
            await w.warte(0.12);
            dr.maulAuf(0.35);
            await w.warte(0.1);
            dr.maulAuf(0);
            dr.schau(0.35);
          }
          if (neuer) neuer.risse.visible = false;
        }
        zeigeNaechsten();
      }),
    /** der Drache steht auf dem Stein der Heldin */
    fang: () =>
      spiele(async () => {
        h.miene("schreck");
        h.haltung("jubel");
        dr.schau(0, 0.5);
        dr.maulAuf(1);
        await w.warte(0.28);
        schnapp();
        await w.warte(0.6);
      }),
    /** verloren, ohne gefangen zu sein */
    enttaeuscht() {
      h.miene("grummel");
      h.haltung("schulter");
      dr.stolz(1);
      if (dStein !== null) (dr.maulAuf(0.25), dr.schau(0.5, -0.15));
    },
    feiere: () =>
      spiele(async () => {
        h.miene("froh");
        h.haltung("jubel");
        drehZiel = 0.15;
        r.klang.jubel();
        if (dStein !== null) dr.schau(0.2, 0.3);
        const p = platz(hier);
        for (let i = 0; i < 2; i++) {
          void w.funken([p[0], p[1] + 1.7 * gross, p[2]], FUNKEL, { n: 40, tempo: 5, dauer: 1.3, groesse: 0.12 * gross, schwere: 6 });
          await w.lauf(0.4, (k) => (held.position.y = p[1] + Math.sin(k * Math.PI) * 0.5 * gross), KURVE.gerade);
        }
      }),
    /** Freisprung: liste der Steine zur Wahl oder null */
    waehle(liste) {
      wahl = liste;
      for (const s of steine) s.ring.visible = !!liste?.includes(s.i);
      beschrifte();
    },
    /** Stein unter dem Finger, auch knapp daneben */
    steinBei(e) {
      const q = r.$("bild").getBoundingClientRect(), x = e.clientX - q.left, y = e.clientY - q.top;
      let best = null;
      for (const s of steine) {
        if (s.weg) continue;
        const p = w.schirm([s.g.position.x, OBEN, s.g.position.z + 0.15]), d = Math.hypot(p.x - x, (p.y - y) * 0.8);
        if (d < Math.max(34, w.massstab() * 0.8) && (!best || d < best.d)) best = { d, i: s.i };
      }
      return best?.i ?? null;
    },
    bogenBlass: () => bogen && void w.lauf(0.3, (k) => bogen && (bogen.material.opacity = 0.95 - 0.6 * k)),
    /** Platz für die Erklärkarte am oberen Rand, 0: keine */
    karteUeber(px) {
      const neu = px && Math.max(px, karte); // während einer Einführung wächst er nur, sonst wandert die Bühne bei jedem Schritt
      if (neu === karte) return;
      karte = neu;
      if (N) void kamera(0.3);
    },
    schirm: (i, y = 0) => w.schirm([ortX(i), OBEN + y, ortZ(i)]),
    /** Rechteck um einen Stein mit dem, was darauf steht (Einführung) */
    feld(i, hoch = 0.9) {
      const a = w.schirm([ortX(i) - 0.55, OBEN + hoch * gross, ortZ(i)]), b = w.schirm([ortX(i) + 0.55, 0, ortZ(i) + 0.5]);
      return { x: a.x, y: a.y, b: b.x - a.x, h: b.y - a.y + 26 };
    },
    neuGemessen: stelleAuf,
    figuren: { held, drache },
    beende() {
      for (const s of steine) s.schild.remove();
      w.beende();
    },
  };
  function schnapp() {
    gefangen = true;
    h.haltung("haenge");
    h.miene("grummel");
    drehZiel = 0.5;
    dr.maulAuf(0.12);
    dr.stolz(1);
    dr.schau(0.45, -0.1);
    r.klang.klack();
    r.klang.ton(150, { dauer: 0.4, staerke: 0.2, bis: 80, art: "triangle" });
  }
}
